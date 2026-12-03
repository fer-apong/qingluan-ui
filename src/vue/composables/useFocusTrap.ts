import { nextTick, onBeforeUnmount, onMounted, watch, type Ref } from "vue";

/* ============================================================
   useFocusTrap —— 焦点锁在容器内
   ─────────────────────────────────────────────────────────
   模态、抽屉打开时必须用，否则键盘用户 Tab 一下就跑到了
   背后的页面上 —— 视觉上看不见焦点停在哪，等于操作丢失。

   三件事必须都做：
     1. 打开时把焦点移进来（第一个可聚焦元素，或容器本身）
     2. Tab / Shift+Tab 在首尾之间循环
     3. 关闭时把焦点还原到打开前的元素

   第 3 条最常被漏掉：用户关掉弹窗后焦点跑到 body，
   接下来按 Tab 会从页面最开头重新走一遍。

   SSR：onMounted 之后才碰 DOM。
   ============================================================ */

const FOCUSABLE = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "iframe",
  "object",
  "embed",
  "[contenteditable]",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

function focusableIn(root: HTMLElement): HTMLElement[] {
  const nodes = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE));
  return nodes.filter((el) => {
    if (el.hasAttribute("hidden")) return false;
    if (el.getAttribute("aria-hidden") === "true") return false;
    // 不可见元素不可聚焦（getClientRects 比 offsetParent 可靠，
    // 因为 position: fixed 的元素 offsetParent 恒为 null）
    if (el.getClientRects().length === 0) return false;
    return true;
  });
}

export interface UseFocusTrapOptions {
  /** 是否启用，默认 true */
  enabled?: Ref<boolean> | boolean;
  /**
   * 打开时焦点的落点。返回 null 时退回默认规则（第一个可聚焦元素）。
   * 用于表单弹窗：焦点应落在第一个输入框，而不是右上角的关闭按钮。
   */
  initialFocus?: () => HTMLElement | null;
  /**
   * 是否由本 composable 负责「打开时移入焦点」，默认 true。
   *
   * 置 false 用于内容异步渲染的容器（弹窗要先 showModal、再等内容插入）：
   * 那时在这里查 DOM 还查不到，会退回「第一个可聚焦元素」——表现为
   * 焦点落在右上角的关闭按钮上。改为由调用方在内容就绪后自己移焦。
   * Tab 拦截与关闭后还原不受影响。
   */
  autoFocus?: boolean;
  /** 关闭时是否把焦点还原到打开前的元素，默认 true */
  restoreFocus?: boolean;
}

/* ============================================================
   陷阱栈
   ------------------------------------------------------------
   嵌套时必须只有最上面那一层拦截 Tab。每个陷阱自行监听 document、
   又只要「焦点不在自己里面」就把 Tab 抢回头部的话，在弹窗 A 里
   再开弹窗 B，按 Tab 会被 A 抢回去 —— B 里的键盘操作整个失效。

   用栈而不是「谁后激活谁赢」的单一变量：关掉 B 之后 A 要自动
   恢复拦截，栈退一格即可。
   ============================================================ */
const trapStack: object[] = [];

function pushTrap(token: object): void {
  removeTrap(token);
  trapStack.push(token);
}

function removeTrap(token: object): void {
  const index = trapStack.indexOf(token);
  if (index !== -1) trapStack.splice(index, 1);
}

/**
 * 把焦点锁在 container 内。
 *
 * @param container 需要锁定焦点的容器
 * @param options.enabled 可选的开关（通常绑定到 open 状态）
 */
export function useFocusTrap(
  container: Ref<HTMLElement | null | undefined>,
  options: UseFocusTrapOptions = {},
): void {
  const enabled = options.enabled;
  let previouslyFocused: HTMLElement | null = null;

  /* 每个陷阱一个身份标记 —— 栈里用它判断自己是不是最上层 */
  const token = {};

  const isEnabled = (): boolean =>
    typeof enabled === "boolean" ? enabled : (enabled?.value ?? true);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Tab") return;
    /* 嵌套时只有最上层拦 Tab；下层保持沉默，等上层关掉再恢复 */
    if (trapStack[trapStack.length - 1] !== token) return;
    const root = container.value;
    if (!root) return;

    const items = focusableIn(root);
    if (items.length === 0) {
      // 没有可聚焦元素时把焦点留在容器上，别让 Tab 跑出去
      event.preventDefault();
      root.focus();
      return;
    }

    const first = items[0]!;
    const last = items[items.length - 1]!;
    const active = document.activeElement as HTMLElement | null;

    if (event.shiftKey) {
      if (active === first || !root.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !root.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  };

  const activate = async () => {
    const root = container.value;
    if (!root) return;

    previouslyFocused = document.activeElement as HTMLElement | null;

    /* 陷阱（Tab 拦截）立刻挂上，与移焦分开：内容还没渲染完时也要拦住
       Tab，否则用户能在面板出现前把焦点跑到背景页。 */
    pushTrap(token);
    document.addEventListener("keydown", onKeyDown, true);

    if (options.autoFocus === false) return;

    // 等 DOM 更新完再找可聚焦元素
    await nextTick();

    /* 优先用调用方指定的落点（表单弹窗应该落在第一个输入框，
       而不是右上角的关闭按钮 —— 否则打开后还要 Tab 一下才能输入）。 */
    const preferred = options.initialFocus?.();
    if (preferred) {
      preferred.focus();
    } else {
      const items = focusableIn(root);
      if (items.length > 0) {
        items[0]!.focus();
      } else {
        if (!root.hasAttribute("tabindex")) root.setAttribute("tabindex", "-1");
        root.focus();
      }
    }
  };

  const deactivate = () => {
    document.removeEventListener("keydown", onKeyDown, true);
    removeTrap(token);
    const target = previouslyFocused;
    previouslyFocused = null;
    if (options.restoreFocus === false) return;
    if (target && document.contains(target)) target.focus();
  };

  onMounted(() => {
    if (isEnabled()) void activate();
  });

  // enabled 变化时同步开关（通常绑定到 open）
  let stopWatch: (() => void) | null = null;
  if (typeof enabled !== "boolean" && enabled) {
    stopWatch = watch(
      enabled,
      (on) => {
        if (on) void activate();
        else deactivate();
      },
      { flush: "post" },
    );
  }

  onBeforeUnmount(() => {
    stopWatch?.();
    deactivate();
  });
}
