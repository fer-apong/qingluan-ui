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

  const isEnabled = (): boolean =>
    typeof enabled === "boolean" ? enabled : (enabled?.value ?? true);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Tab") return;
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

    // 等 DOM 更新完再找可聚焦元素
    await nextTick();

    const items = focusableIn(root);
    if (items.length > 0) {
      items[0]!.focus();
    } else {
      if (!root.hasAttribute("tabindex")) root.setAttribute("tabindex", "-1");
      root.focus();
    }

    document.addEventListener("keydown", onKeyDown, true);
  };

  const deactivate = () => {
    document.removeEventListener("keydown", onKeyDown, true);
    const target = previouslyFocused;
    previouslyFocused = null;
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
