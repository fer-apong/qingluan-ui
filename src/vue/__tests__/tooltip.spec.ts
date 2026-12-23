import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiTooltip from "../components/UiTooltip.vue";

/* ============================================================
   UiTooltip 的触发节奏与可访问性
   ------------------------------------------------------------
   定位与翻转是布局行为，happy-dom 算不出来 —— 由浏览器实测覆盖。
   这里守的是三件容易回归的事：

     · 聚焦立即出现（不等 delay），悬停要等
     · 悬停与聚焦各记一份状态，任一成立就显示
     · aria-describedby 挂在插槽里真正的触发元素上，而不是包裹盒
   ============================================================ */

const mounted: VueWrapper[] = [];

function track<T extends VueWrapper>(wrapper: T): T {
  mounted.push(wrapper);
  return wrapper;
}

/* floating-ui 要 requestAnimationFrame；happy-dom 有，但回调时机不定，
   统一换成同步实现，断言就不用等真实帧。 */
function stubRaf() {
  let id = 0;
  globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
    id += 1;
    cb(0);
    return id;
  }) as typeof requestAnimationFrame;
  globalThis.cancelAnimationFrame = (() => {}) as typeof cancelAnimationFrame;
}

function mountTip(props: Record<string, unknown> = {}) {
  const Host = defineComponent({
    setup: () => () =>
      h(
        UiTooltip,
        { content: "提示文字", ...props },
        {
          default: () =>
            h("button", { class: "trigger", type: "button" }, "触发"),
        },
      ),
  });
  return track(mount(Host, { attachTo: document.body }));
}

/* 两次状态变化（如 focusin + focusout）在同一 tick 里发生，
   组件要再走一轮调度才提交 DOM —— 统一等两拍。 */
async function settle(): Promise<void> {
  await nextTick();
  await nextTick();
}

function tipInBody(): Element | null {
  return document.body.querySelector(".tooltip");
}

beforeEach(() => {
  stubRaf();
  vi.useFakeTimers();
});

afterEach(() => {
  while (mounted.length > 0) mounted.pop()?.unmount();
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("UiTooltip 触发", () => {
  it("聚焦立即出现，不等 delay", async () => {
    const wrapper = mountTip({ delay: 5000 });
    await wrapper.get(".trigger").trigger("focusin");
    await settle();
    expect(tipInBody()).not.toBeNull();
  });

  it("悬停要等 delay 才出现", async () => {
    const wrapper = mountTip({ delay: 200 });
    await wrapper.get(".tooltip-ref").trigger("mouseenter");
    await settle();
    expect(tipInBody()).toBeNull();

    vi.advanceTimersByTime(200);
    await settle();
    expect(tipInBody()).not.toBeNull();
  });

  it("鼠标移开时焦点还在，提示不消失", async () => {
    const wrapper = mountTip();
    const trigger = wrapper.get(".trigger");
    await trigger.trigger("focusin");
    await wrapper.get(".tooltip-ref").trigger("mouseenter");
    vi.advanceTimersByTime(300);
    await settle();
    expect(tipInBody()).not.toBeNull();

    await wrapper.get(".tooltip-ref").trigger("mouseleave");
    await settle();
    expect(tipInBody()).not.toBeNull();
  });

  it("失焦时鼠标还悬停，提示不消失", async () => {
    const wrapper = mountTip();
    const trigger = wrapper.get(".trigger");
    await wrapper.get(".tooltip-ref").trigger("mouseenter");
    vi.advanceTimersByTime(300);
    await settle();

    await trigger.trigger("focusin");
    await trigger.trigger("focusout");
    await settle();
    expect(tipInBody()).not.toBeNull();
    expect(await wrapper.get(".tooltip-ref").element).toBeTruthy();
  });

  it("两者都撤走后消失", async () => {
    const wrapper = mountTip();
    const trigger = wrapper.get(".trigger");
    await trigger.trigger("focusin");
    await trigger.trigger("mouseenter");
    vi.advanceTimersByTime(300);
    await settle();
    expect(tipInBody()).not.toBeNull();

    await trigger.trigger("focusout");
    await trigger.trigger("mouseleave");
    await settle();
    expect(tipInBody()).toBeNull();
  });

  it("Esc 关闭提示", async () => {
    const wrapper = mountTip();
    const trigger = wrapper.get(".trigger");
    await trigger.trigger("focusin");
    await settle();
    expect(tipInBody()).not.toBeNull();

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await settle();
    expect(tipInBody()).toBeNull();
  });
});

describe("UiTooltip 可访问性", () => {
  it("显示期间 aria-describedby 挂在插槽里的按钮上，不是包裹盒", async () => {
    const wrapper = mountTip();
    const trigger = wrapper.get(".trigger");
    await trigger.trigger("focusin");
    await settle();

    expect(trigger.attributes("aria-describedby")).toBeTruthy();
    /* 包裹盒不可聚焦，属性挂在那里读屏不会念 */
    expect(wrapper.get(".tooltip-ref").attributes("aria-describedby")).toBeUndefined();
  });

  it("关闭后撤掉 aria-describedby —— 指向的提示节点已经不在了", async () => {
    const wrapper = mountTip();
    const trigger = wrapper.get(".trigger");
    await trigger.trigger("focusin");
    await settle();
    expect(trigger.attributes("aria-describedby")).toBeTruthy();

    await trigger.trigger("focusout");
    await settle();
    expect(trigger.attributes("aria-describedby")).toBeUndefined();
    expect(tipInBody()).toBeNull();
  });

  it("保留调用方自己的 aria-describedby，关闭时还原", async () => {
    const Host = defineComponent({
      setup: () => () =>
        h(UiTooltip, { content: "提示文字" }, {
          default: () =>
            h("button", {
              class: "trigger",
              type: "button",
              "aria-describedby": "own-hint",
            }, "触发"),
        }),
    });
    const wrapper = track(mount(Host, { attachTo: document.body }));
    const trigger = wrapper.get(".trigger");
    await trigger.trigger("focusin");
    await settle();

    const merged = trigger.attributes("aria-describedby")!;
    expect(merged.split(" ")).toEqual(["own-hint", expect.any(String)]);
    expect(merged.split(" ").length).toBe(2);

    await trigger.trigger("focusout");
    await settle();
    expect(trigger.attributes("aria-describedby")).toBe("own-hint");
  });
});

describe("UiTooltip 触摸（欠账 #6 补课）", () => {
  /* 不赌 happy-dom 的 PointerEvent 构造器：手派 Event 补 pointerType，
     DOM 实现无关 —— 组件里只读 e.pointerType 与 e.target。 */
  function pointerdownOn(el: Element, pointerType: string): void {
    const event = new Event("pointerdown", { bubbles: true });
    Object.defineProperty(event, "pointerType", { value: pointerType });
    el.dispatchEvent(event);
  }

  it("触摸点按开提示（iOS 不合成 hover/focus，这是唯一入口）", async () => {
    const wrapper = mountTip();
    pointerdownOn(wrapper.get(".trigger").element, "touch");
    await settle();
    expect(tipInBody()).not.toBeNull();
  });

  it("再点收", async () => {
    const wrapper = mountTip();
    const trigger = wrapper.get(".trigger").element;
    pointerdownOn(trigger, "touch");
    await settle();
    pointerdownOn(trigger, "touch");
    await settle();
    expect(tipInBody()).toBeNull();
  });

  it("点外面收（面板 pointer-events:none，点它=点穿，目标在外）", async () => {
    const wrapper = mountTip();
    pointerdownOn(wrapper.get(".trigger").element, "touch");
    await settle();
    pointerdownOn(document.body, "touch");
    await settle();
    expect(tipInBody()).toBeNull();
  });

  it("鼠标 pointerdown 不参与开合（混合设备鼠标路径一字不动）", async () => {
    const wrapper = mountTip();
    pointerdownOn(wrapper.get(".trigger").element, "mouse");
    await settle();
    expect(tipInBody()).toBeNull();
  });

  it("触摸开的提示 Esc 也能收（closeAll 漏清 touched 就会卡死在这）", async () => {
    const wrapper = mountTip();
    pointerdownOn(wrapper.get(".trigger").element, "touch");
    await settle();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await settle();
    expect(tipInBody()).toBeNull();
  });
});

describe("UiTooltip 箭头（对齐参考站带箭头形态）", () => {
  it("默认带箭头：泡体内渲染菱形箭头元素", async () => {
    const wrapper = mountTip();
    await wrapper.get(".trigger").trigger("focusin");
    await settle();
    expect(tipInBody()?.querySelector(".tooltip__arrow")).not.toBeNull();
  });

  it("data-side 标最终侧（flip 后），箭头按侧贴缘", async () => {
    const wrapper = mountTip({ placement: "bottom" });
    await wrapper.get(".trigger").trigger("focusin");
    await settle();
    expect(tipInBody()?.getAttribute("data-side")).toBe("bottom");
  });
});
