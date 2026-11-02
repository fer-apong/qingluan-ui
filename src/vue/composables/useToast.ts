import { readonly, ref, type Ref } from "vue";

/* ============================================================
   useToast —— 轻提示队列
   ─────────────────────────────────────────────────────────
   为什么做成「全局队列」而不是每个组件各管各的：
   同时出现两条 Toast 时会互相遮挡，而且位置会跳。统一到一个
   容器里按顺序排，最多同时 3 条。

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
const timers = new Map<number, ReturnType<typeof setTimeout>>();

function clearTimer(id: number): void {
  const timer = timers.get(id);
  if (timer !== undefined) {
    clearTimeout(timer);
    timers.delete(id);
  }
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
    timers.set(
      id,
      setTimeout(() => remove(id), duration),
    );
  }

  return id;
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
    clear: () => {
      for (const item of items.value) clearTimer(item.id);
      items.value = [];
    },
  };
}

/** 仅供测试：重置内部状态 */
export function __resetToasts(): void {
  for (const timer of timers.values()) clearTimeout(timer);
  timers.clear();
  items.value = [];
  nextId = 1;
}
