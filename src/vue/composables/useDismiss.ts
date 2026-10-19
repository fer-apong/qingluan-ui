import { onBeforeUnmount, onMounted, type Ref } from "vue";

/* ============================================================
   useDismiss —— 点击外部 / 按 Esc 关闭浮层
   ─────────────────────────────────────────────────────────
   浮层类组件（下拉、气泡、菜单）的公共关闭逻辑。

   三个必须同时处理的场景，缺一个都会让用户觉得「关不掉」：
     1. 点击浮层外部
     2. 按 Esc
     3. 焦点离开（可选，默认关闭 —— 键盘用户 Tab 走后浮层仍开着很怪）

   ⚠️ 用 click 而不是 mousedown：mousedown 在移动端触摸时可能
      先于 click 触发，导致刚打开就关掉（同一个事件被两边处理）。
      用 pointerdown 更稳，但要排除刚打开那一帧。

   SSR：所有监听都在 onMounted 里注册。
   ============================================================ */

export interface UseDismissOptions {
  /** 参照元素（触发器）。点击它内部不算「外部」，避免开→关→开抖动 */
  reference?: Ref<HTMLElement | null | undefined>;
  /** 浮层元素本身 */
  floating: Ref<HTMLElement | null | undefined>;
  /** 触发关闭时调用 */
  onDismiss: () => void;
  /** 是否响应 Esc，默认 true */
  escape?: boolean;
  /** 是否响应外部点击，默认 true */
  outside?: boolean;
  /**
   * 是否在焦点移出时关闭，默认 false。
   * 下拉菜单建议开；点击类气泡通常不开（用户可能想去读别处再回来）。
   */
  focusOut?: boolean;
}

export function useDismiss(options: UseDismissOptions): void {
  const { reference, floating, onDismiss, escape = true, outside = true, focusOut = false } = options;

  // 记录打开时的指针状态：打开动作本身的那次事件不应立刻触发关闭
  let armed = false;

  const onPointerDown = (event: PointerEvent) => {
    if (!armed || !outside) return;
    const target = event.target as Node | null;
    if (!target) return;

    const inFloating = floating.value?.contains(target) ?? false;
    const inReference = reference?.value?.contains(target) ?? false;
    if (inFloating || inReference) return;

    onDismiss();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (!escape || event.key !== "Escape") return;
    onDismiss();
  };

  const onFocusIn = (event: FocusEvent) => {
    if (!focusOut) return;
    const target = event.target as Node | null;
    if (!target) return;
    const inFloating = floating.value?.contains(target) ?? false;
    const inReference = reference?.value?.contains(target) ?? false;
    if (!inFloating && !inReference) onDismiss();
  };

  onMounted(() => {
    // 延到下一帧再武装，避免「点击打开」的同一次事件把自己关掉
    requestAnimationFrame(() => {
      armed = true;
    });

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", onFocusIn);
  });

  onBeforeUnmount(() => {
    document.removeEventListener("pointerdown", onPointerDown, true);
    document.removeEventListener("keydown", onKeyDown);
    document.removeEventListener("focusin", onFocusIn);
  });
}
