import { onBeforeUnmount, onMounted, watch, type Ref } from "vue";

/* ============================================================
   useScrollLock —— 锁定页面滚动
   ─────────────────────────────────────────────────────────
   用于模态、抽屉、全屏菜单打开时，防止背景跟着滚。

   为什么不用 `position: fixed`：
   那会把页面跳回顶部（除非手动补偿 scrollY），而且恢复时
   滚动位置容易错。`overflow: hidden` 保持当前位置不变。

   滚动条补偿：锁定后可用宽度会变大（滚动条消失），页面会
   横向抖一下。这里量一次实际滚动条宽度，用 padding-right 补上。

   嵌套：用计数器，内层关闭不会提前解锁。
   SSR：setup 顶层不碰 document，全部在 onMounted 之后。
   ============================================================ */

let lockCount = 0;
let savedPaddingRight = "";
let savedOverflow = "";

function applyLock(): void {
  const body = document.body;
  const scrollbar = window.innerWidth - document.documentElement.clientWidth;

  savedOverflow = body.style.overflow;
  savedPaddingRight = body.style.paddingRight;

  body.style.overflow = "hidden";
  if (scrollbar > 0) {
    const current = parseFloat(getComputedStyle(body).paddingRight) || 0;
    body.style.paddingRight = `${current + scrollbar}px`;
  }
}

function releaseLock(): void {
  const body = document.body;
  body.style.overflow = savedOverflow;
  body.style.paddingRight = savedPaddingRight;
}

/** 增加一层锁定 */
export function lockScroll(): void {
  if (typeof document === "undefined") return;
  if (lockCount === 0) applyLock();
  lockCount += 1;
}

/** 解除一层锁定 */
export function unlockScroll(): void {
  if (typeof document === "undefined") return;
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount === 0) releaseLock();
}

/** 仅供测试与诊断：当前锁定层数 */
export function getScrollLockCount(): number {
  return lockCount;
}

/**
 * 响应式版本的滚动锁。
 *
 * @param active 是否锁定；变化时自动加锁/解锁
 *
 * @example
 * const open = ref(false)
 * useScrollLock(open)
 */
export function useScrollLock(active: Ref<boolean>): void {
  let locked = false;

  const sync = (on: boolean) => {
    if (on && !locked) {
      locked = true;
      lockScroll();
    } else if (!on && locked) {
      locked = false;
      unlockScroll();
    }
  };

  onMounted(() => sync(active.value));

  const stop = watch(active, (on) => sync(on), { flush: "post" });

  onBeforeUnmount(() => {
    stop();
    sync(false);
  });
}
