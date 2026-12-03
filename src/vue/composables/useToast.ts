import { computed, onScopeDispose, readonly, ref, type Ref } from "vue";

/* ============================================================
   useToast —— 轻提示队列
   ─────────────────────────────────────────────────────────
   为什么做成「全局队列」而不是每个组件各管各的：
   同时出现两条 Toast 时会互相遮挡，而且位置会跳。统一到一个
   容器里按顺序排，最多同时 3 条。

   容器（<UiToast>）挂多个时队列只渲染一份 —— 谁渲染由本模块的
   容器注册表决定（见下方「容器注册」），推荐仍是整页放一个。

   用法：
     const toast = useToast()
     toast.success('已保存')
     toast.error('保存失败', { duration: 0 })   // 0 = 不自动关闭

   SSR：这里只维护状态，不碰 DOM。渲染由 <UiToast> 负责，
        它把容器 Teleport 到 body，并且只在挂载后渲染。
   ============================================================ */

export type ToastTone = "info" | "success" | "warning" | "error";

export interface ToastItem {
  id: number;
  /** 短标题，一行说清发生了什么 */
  message: string;
  /** 可选的一句说明，回答「为什么 / 接下来怎么办」 */
  description?: string;
  tone: ToastTone;
  /** 毫秒；0 表示不自动关闭 */
  duration: number;
}

export interface ToastOptions {
  /** 自动关闭时间（毫秒），默认 4000；传 0 表示不自动关闭 */
  duration?: number;
  /**
   * 可选的一句说明，渲染在 message 下方。
   * 只写「提交失败」用户不知道该怎么办 —— 需要补一句原因或下一步时用它，
   * 组件会渲染成两段式（短标题 + 说明）。
   */
  description?: string;
}

/** 同时最多保留几条，超出时移除最早的一条 */
const MAX_VISIBLE = 3;

const items = ref<ToastItem[]>([]);
let nextId = 1;

/* ---------- 定时器与悬停暂停 ----------

   ⚠️ 悬停暂停必须在**这里**做，不能放在 UiToast 里：
      定时器由本模块持有，组件拿不到它，只能在 DOM 上假装暂停。

   实现方式是「剩余毫秒数」而不是「暂停 / 恢复同一个 setTimeout」：
   setTimeout 一旦启动就没法读还剩多久，pause 时只能整个清掉、
   resume 时用完整的 duration 重开 —— 那会让「悬停 3.9 秒后移开」
   又多出 4 秒，读者以为它坏了。

   所以每条提示记两个数：
     deadline  本段计时的截止时间戳（没有计时时为 null）
     remaining 距离自动关闭还剩多少毫秒（暂停时更新）
*/
interface ToastTimer {
  handle: ReturnType<typeof setTimeout> | null;
  remaining: number;
  /** 本段计时的开始时间戳；暂停时用来算已过去多少 */
  startedAt: number;
}

const timers = new Map<number, ToastTimer>();

function clearTimer(id: number): void {
  const timer = timers.get(id);
  if (!timer) return;
  if (timer.handle !== null) clearTimeout(timer.handle);
  timers.delete(id);
}

/** 按剩余毫秒数排下一次关闭 */
function schedule(id: number): void {
  const timer = timers.get(id);
  if (!timer || timer.remaining <= 0) return;
  if (timer.handle !== null) clearTimeout(timer.handle);
  timer.startedAt = Date.now();
  timer.handle = setTimeout(() => remove(id), timer.remaining);
}

/** 暂停：把「还剩多少」算出来并清掉这一段的定时器 */
function pause(id: number): void {
  const timer = timers.get(id);
  if (!timer || timer.handle === null) return;
  const elapsed = Date.now() - timer.startedAt;
  timer.remaining = Math.max(0, timer.remaining - elapsed);
  clearTimeout(timer.handle);
  timer.handle = null;
}

/** 恢复：按剩余毫秒数重排。剩余为 0 时立刻关（悬停期间本来该关了） */
function resume(id: number): void {
  const timer = timers.get(id);
  if (!timer || timer.handle !== null) return;
  if (timer.remaining <= 0) {
    remove(id);
    return;
  }
  schedule(id);
}

function remove(id: number): void {
  clearTimer(id);
  items.value = items.value.filter((item) => item.id !== id);
}

function push(message: string, tone: ToastTone, options: ToastOptions = {}): number {
  const id = nextId++;
  const duration = options.duration ?? 4000;

  items.value = [...items.value, { id, message, description: options.description, tone, duration }];

  // 超出上限时移除最早的（并清掉它的定时器，避免它稍后再触发一次 remove）
  while (items.value.length > MAX_VISIBLE) {
    const oldest = items.value[0];
    if (!oldest) break;
    remove(oldest.id);
  }

  if (duration > 0) {
    timers.set(id, { handle: null, remaining: duration, startedAt: 0 });
    schedule(id);
  }

  return id;
}

/* ---------- 容器注册 ----------
   队列是模块级单例，容器却可能挂多个。此前每个容器都把整个队列
   渲染一遍 —— 文档站一页 4 个演示岛各挂一个容器时，点一次按钮
   出来 3 条一模一样的提示，而代码里只调了一次 success()。

   规则：只有**最早挂载且仍在**的容器渲染队列（挂载顺序数组的
   第一个，computed 挂在它身上）；它卸载时下一个自动顶上，最后
   一个也卸载时清空队列。「整页一个容器、放根布局」仍是推荐用法
   —— 多容器并存不再渲染多份，只是提示只从最早的那个里出来。

   ⚠️ 末容器卸载必须清空队列（连同定时器）：提示是几秒钟的界面
      反馈，不该活在容器之外 —— 否则软导航切页后残留的提示，会在
      下一个容器挂载时突然冒出来。清定时器是防稍后再触发一次
      remove（虽然 filter 找不到目标时无害，但 Map 会留到那时）。 */
const containerIds = ref<number[]>([]);
let nextContainerId = 1;

export interface ToastContainerHandle {
  /** 本容器是否是当前的渲染者。多容器并存时只有一个为 true */
  isActive: Readonly<Ref<boolean>>;
}

/** 仅供 <UiToast> 内部使用：登记一个渲染容器，作用域销毁时自动注销 */
export function useToastContainer(): ToastContainerHandle {
  const id = nextContainerId++;
  containerIds.value = [...containerIds.value, id];
  const isActive = computed(
    () =>
      /* SSR（无 document）时不参与竞选、照常渲染 —— 竞选只在浏览器
         里进行，服务端的渲染行为与引入注册表之前一致 */
      typeof document === "undefined" || containerIds.value[0] === id,
  );
  onScopeDispose(() => {
    containerIds.value = containerIds.value.filter((x) => x !== id);
    /* 我是最后一个容器：队列与定时器一起清 */
    if (containerIds.value.length === 0) {
      for (const timer of timers.values()) {
        if (timer.handle !== null) clearTimeout(timer.handle);
      }
      timers.clear();
      items.value = [];
    }
  });
  return { isActive };
}

export interface UseToastReturn {
  /** 当前展示中的提示（只读） */
  items: Readonly<Ref<ToastItem[]>>;
  show: (message: string, options?: ToastOptions & { tone?: ToastTone }) => number;
  success: (message: string, options?: ToastOptions) => number;
  warning: (message: string, options?: ToastOptions) => number;
  error: (message: string, options?: ToastOptions) => number;
  info: (message: string, options?: ToastOptions) => number;
  dismiss: (id: number) => void;
  /** 暂停某一条的自动关闭计时（鼠标悬停时用） */
  pause: (id: number) => void;
  /** 恢复某一条的计时。剩余时间为 0 时立刻关闭 */
  resume: (id: number) => void;
  clear: () => void;
}

export function useToast(): UseToastReturn {
  return {
    items: readonly(items) as Readonly<Ref<ToastItem[]>>,
    show: (message, options = {}) => push(message, options.tone ?? "info", options),
    success: (message, options) => push(message, "success", options),
    warning: (message, options) => push(message, "warning", options),
    error: (message, options) => push(message, "error", options),
    info: (message, options) => push(message, "info", options),
    dismiss: (id) => remove(id),
    pause,
    resume,
    clear: () => {
      for (const item of items.value) clearTimer(item.id);
      items.value = [];
    },
  };
}

/** 仅供测试：重置内部状态 */
export function __resetToasts(): void {
  for (const timer of timers.values()) {
    if (timer.handle !== null) clearTimeout(timer.handle);
  }
  timers.clear();
  items.value = [];
  nextId = 1;
  containerIds.value = [];
  nextContainerId = 1;
}
