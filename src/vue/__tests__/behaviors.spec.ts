import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";
import { mount } from "@vue/test-utils";
import { useDismiss } from "../composables/useDismiss";
import { useScrollLock, lockScroll, unlockScroll, getScrollLockCount } from "../composables/useScrollLock";

describe("useDismiss", () => {
  beforeEach(() => {
    // jsdom/happy-dom 下 requestAnimationFrame 需要打桩
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      cb(0);
      return 0;
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
  });

  function setup() {
    const onDismiss = vi.fn();
    const Host = defineComponent({
      setup() {
        const floating = ref<HTMLElement | null>(null);
        const reference = ref<HTMLElement | null>(null);
        useDismiss({ floating, reference, onDismiss });
        return () =>
          h("div", null, [
            h("button", { ref: reference, id: "trigger" }, "打开"),
            h("div", { ref: floating, id: "panel" }, "面板"),
          ]);
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    return { wrapper, onDismiss };
  }

  it("按 Esc 触发关闭", async () => {
    const { onDismiss } = setup();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await nextTick();
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("点击外部关闭", async () => {
    const { onDismiss } = setup();
    const outside = document.createElement("div");
    document.body.appendChild(outside);
    outside.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await nextTick();
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("点击浮层内部不关闭", async () => {
    const { onDismiss } = setup();
    const panel = document.getElementById("panel")!;
    panel.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await nextTick();
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("点击触发器不关闭", async () => {
    const { onDismiss } = setup();
    const trigger = document.getElementById("trigger")!;
    trigger.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await nextTick();
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("其他键不触发关闭", async () => {
    const { onDismiss } = setup();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }));
    await nextTick();
    expect(onDismiss).not.toHaveBeenCalled();
  });
});

describe("useScrollLock", () => {
  afterEach(() => {
    // 清掉可能残留的锁定
    while (getScrollLockCount() > 0) unlockScroll();
    document.body.style.overflow = "";
    document.body.style.paddingRight = "";
    document.body.innerHTML = "";
  });

  it("锁定后 body overflow 为 hidden", async () => {
    const open = ref(false);
    const Host = defineComponent({
      setup() {
        useScrollLock(open);
        return () => h("div", "x");
      },
    });
    mount(Host, { attachTo: document.body });

    open.value = true;
    await nextTick();
    await nextTick();

    expect(document.body.style.overflow).toBe("hidden");
  });

  it("嵌套锁定时，内层关闭不会提前解锁", () => {
    const base = getScrollLockCount();

    lockScroll();
    lockScroll();
    expect(getScrollLockCount()).toBe(base + 2);

    unlockScroll();
    expect(getScrollLockCount()).toBe(base + 1);

    unlockScroll();
    expect(getScrollLockCount()).toBe(base);
  });
});
