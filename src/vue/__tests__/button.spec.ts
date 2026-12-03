import { afterEach, describe, expect, it } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiButton from "../components/UiButton.vue";

/* ============================================================
   UiButton
   ------------------------------------------------------------
   这里守的是四件容易回归、而看截图看不出来的事：

     · 有 href 时渲染 <a>，没 href 时渲染 <button>
     · href + disabled 的「半禁用」：aria-disabled 给了，但**仍可聚焦**
     · loading 的 aria-busy 与点击拦截
     · 纯图标时 label 进 aria-label；有文字时**不进**（否则读屏念两遍）

   视觉（色调、尺寸、转圈颜色）由浏览器实测覆盖，不写进单测 ——
   单测跑在 happy-dom 里，没有真实布局与计算样式。
   ============================================================ */

const mounted: VueWrapper[] = [];

function track<T extends VueWrapper>(w: T): T {
  mounted.push(w);
  return w;
}

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
});

describe("渲染成什么元素", () => {
  it("没有 href 时是 <button>", () => {
    const w = track(mount(UiButton, { slots: { default: "保存" } }));
    expect(w.element.tagName).toBe("BUTTON");
  });

  it("有 href 时是 <a>，并带上 href", () => {
    const w = track(mount(UiButton, { props: { href: "/orders" } }));
    expect(w.element.tagName).toBe("A");
    expect(w.attributes("href")).toBe("/orders");
  });

  it("type 默认是 button，不是 submit", () => {
    const w = track(mount(UiButton, { slots: { default: "保存" } }));
    expect(w.attributes("type")).toBe("button");
  });

  it("type 可改成 submit", () => {
    const w = track(mount(UiButton, { props: { type: "submit" } }));
    expect(w.attributes("type")).toBe("submit");
  });
});

describe("禁用", () => {
  it("<button> 用原生 disabled", () => {
    const w = track(mount(UiButton, { props: { disabled: true } }));
    expect(w.attributes("disabled")).toBeDefined();
    expect(w.attributes("aria-disabled")).toBeUndefined();
  });

  it("<a> 拿 aria-disabled，且没有 disabled 属性", () => {
    const w = track(mount(UiButton, { props: { href: "/x", disabled: true } }));
    expect(w.element.tagName).toBe("A");
    expect(w.attributes("aria-disabled")).toBe("true");
    /* <a> 没有 disabled 属性 —— 写了也会被忽略，索性不写 */
    expect(w.attributes("disabled")).toBeUndefined();
  });

  it("<a> 禁用后仍可聚焦（读屏要能读到这个不可用链接）", () => {
    const w = track(mount(UiButton, { props: { href: "/x", disabled: true } }));
    /* 半禁用的关键：不摘 tabindex。摘掉会让键盘用户完全不知道这里有个链接。 */
    expect(w.attributes("tabindex")).toBeUndefined();
    expect(w.classes()).toContain("btn--disabled-link");
  });
});

describe("加载态", () => {
  it("loading 时 aria-busy 为 true", () => {
    const w = track(mount(UiButton, { props: { loading: true } }));
    expect(w.attributes("aria-busy")).toBe("true");
  });

  it("非加载态不写 aria-busy", () => {
    const w = track(mount(UiButton));
    expect(w.attributes("aria-busy")).toBeUndefined();
  });

  it("loading 时带 btn--loading 类", () => {
    const w = track(mount(UiButton, { props: { loading: true } }));
    expect(w.classes()).toContain("btn--loading");
  });

  it("文字留在 DOM 里（加载中读屏仍能念出按钮名）", () => {
    const w = track(mount(UiButton, { props: { loading: true }, slots: { default: "提交" } }));
    /* 透明是 CSS 的事，DOM 里必须有 —— 用 visibility: hidden 会被移出无障碍树 */
    expect(w.get(".btn__label").text()).toBe("提交");
  });
});

describe("可访问名称", () => {
  it("纯图标时 label 进 aria-label", () => {
    const w = track(mount(UiButton, { props: { icon: "search", label: "搜索" } }));
    expect(w.attributes("aria-label")).toBe("搜索");
  });

  it("纯图标时 title 跟着 label（鼠标用户的补位）", () => {
    const w = track(mount(UiButton, { props: { icon: "search", label: "搜索" } }));
    expect(w.attributes("title")).toBe("搜索");
  });

  it("纯图标时 title 可覆盖", () => {
    const w = track(
      mount(UiButton, { props: { icon: "search", label: "搜索", title: "搜索订单" } }),
    );
    expect(w.attributes("title")).toBe("搜索订单");
  });

  it("有文字时不给 aria-label（否则读屏念两遍）", () => {
    const w = track(
      mount(UiButton, { props: { icon: "plus", label: "新建" }, slots: { default: "新建" } }),
    );
    expect(w.attributes("aria-label")).toBeUndefined();
  });

  it("纯图标时带 btn--icon 类（正方形）", () => {
    const w = track(mount(UiButton, { props: { icon: "search", label: "搜索" } }));
    expect(w.classes()).toContain("btn--icon");
  });

  /* 空 span 宽度为 0，但 .btn 有 gap —— 它照样参与 flex 排布，
     内容宽变成「图标 + 8px」，居中后图标左偏 4px（实测 左 8 / 右 16）。
     所以纯图标时这个 span 必须整个不渲染。 */
  it("纯图标时不渲染 .btn__label（空 span 会撑出 gap 让图标偏左）", () => {
    const w = track(mount(UiButton, { props: { icon: "search", label: "搜索" } }));
    expect(w.find(".btn__label").exists()).toBe(false);
  });

  it("有文字时仍渲染 .btn__label（加载态要单独把它设透明）", () => {
    const w = track(
      mount(UiButton, { props: { icon: "plus" }, slots: { default: "新建" } }),
    );
    expect(w.find(".btn__label").exists()).toBe(true);
  });

  it("有文字时不带 btn--icon", () => {
    const w = track(mount(UiButton, { props: { icon: "plus" }, slots: { default: "新建" } }));
    expect(w.classes()).not.toContain("btn--icon");
  });
});

describe("色调与尺寸", () => {
  it("默认色调是 secondary，不是 primary", () => {
    /* 「一页只有一个主操作」—— 默认给主色会让每个顺手写的按钮都变成主色 */
    const w = track(mount(UiButton, { slots: { default: "取消" } }));
    expect(w.classes()).toContain("btn--secondary");
    expect(w.classes()).not.toContain("btn--primary");
  });

  it.each([
    ["primary", "btn--primary"],
    ["secondary", "btn--secondary"],
    ["outline", "btn--outline"],
    ["text", "btn--text"],
    ["danger", "btn--danger"],
    ["ghost", "btn--ghost"],
  ])("tone=%s 映射到 %s", (tone, cls) => {
    const w = track(mount(UiButton, { props: { tone: tone as never } }));
    expect(w.classes()).toContain(cls);
  });

  it("默认尺寸不带后缀类", () => {
    const w = track(mount(UiButton));
    expect(w.classes()).not.toContain("btn--sm");
    expect(w.classes()).not.toContain("btn--lg");
  });

  it("size=sm / lg 各自带类", () => {
    expect(track(mount(UiButton, { props: { size: "sm" } })).classes()).toContain("btn--sm");
    expect(track(mount(UiButton, { props: { size: "lg" } })).classes()).toContain("btn--lg");
  });
});

describe("图标尺寸", () => {
  /* 尺寸走 .icon--16 / .icon--20 这个类（CSS 定宽高），不是 width 属性。
     断言类名而不是像素 —— happy-dom 里没有真实布局。 */
  it("默认档取 16", () => {
    const w = track(mount(UiButton, { props: { icon: "plus" }, slots: { default: "新建" } }));
    expect(w.get("svg").classes()).toContain("icon--16");
  });

  it("lg 档取 20", () => {
    const w = track(
      mount(UiButton, { props: { icon: "plus", size: "lg" }, slots: { default: "新建" } }),
    );
    expect(w.get("svg").classes()).toContain("icon--20");
  });

  it("icon-size 显式覆盖档位", () => {
    const w = track(
      mount(UiButton, {
        props: { icon: "plus", iconSize: 24 },
        slots: { default: "新建" },
      }),
    );
    expect(w.get("svg").classes()).toContain("icon--24");
  });
});

describe("布局", () => {
  it("block 与 pill 各自带类", () => {
    expect(track(mount(UiButton, { props: { block: true } })).classes()).toContain("btn--block");
    expect(track(mount(UiButton, { props: { pill: true } })).classes()).toContain("btn--pill");
  });
});
