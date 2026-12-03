import { afterEach, describe, expect, it } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiAvatar from "../components/UiAvatar.vue";

/* ============================================================
   UiAvatar
   ------------------------------------------------------------
   守的是「三种回退状态各有不同」与「读屏能听出这是谁」：

     · 有图 → <img alt>；无图有名字 → 首字 + 外层 role="img"；
       无图无名字 → 纯装饰，读屏跳过
     · 图片加载失败后自动退回首字
     · 首字只取一个字符，emoji 与生僻字不会被切成半个

   实测 Naive UI 的对应组件连 alt 都没有 —— 28 个头像读屏时全是空白。
   这里不能重演。
   ============================================================ */

const mounted: VueWrapper[] = [];

function track<T extends VueWrapper>(w: T): T {
  mounted.push(w);
  return w;
}

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
});

describe("三种回退状态", () => {
  it("有 src 时渲染 img 并带 alt", () => {
    const w = track(mount(UiAvatar, { props: { src: "/a.jpg", name: "张三" } }));
    const img = w.get("img");
    expect(img.attributes("src")).toBe("/a.jpg");
    expect(img.attributes("alt")).toBe("张三");
  });

  it("无 src 有 name 时显示首字，不渲染 img", () => {
    const w = track(mount(UiAvatar, { props: { name: "张三" } }));
    expect(w.find("img").exists()).toBe(false);
    expect(w.get(".avatar__text").text()).toBe("张");
  });

  it("无 src 无 name 时显示人形图标", () => {
    const w = track(mount(UiAvatar));
    expect(w.find(".avatar__text").exists()).toBe(false);
    expect(w.find(".avatar__icon").exists()).toBe(true);
  });

  it("图片加载失败后退回首字", async () => {
    const w = track(mount(UiAvatar, { props: { src: "/broken.jpg", name: "王五" } }));
    expect(w.find("img").exists()).toBe(true);

    await w.get("img").trigger("error");

    expect(w.find("img").exists()).toBe(false);
    expect(w.get(".avatar__text").text()).toBe("王");
  });

  it("换 src 后重置失败状态", async () => {
    const w = track(mount(UiAvatar, { props: { src: "/broken.jpg", name: "王五" } }));
    await w.get("img").trigger("error");
    expect(w.find("img").exists()).toBe(false);

    await w.setProps({ src: "/ok.jpg" });
    expect(w.find("img").exists()).toBe(true);
  });
});

describe("首字", () => {
  it("中文取第一个字", () => {
    const w = track(mount(UiAvatar, { props: { name: "张三丰" } }));
    expect(w.get(".avatar__text").text()).toBe("张");
  });

  it("英文取首字母并大写", () => {
    const w = track(mount(UiAvatar, { props: { name: "alice" } }));
    expect(w.get(".avatar__text").text()).toBe("A");
  });

  it("emoji 不被切成半个字符", () => {
    /* 用 Array.from 而非 [0]：emoji 是代理对，下标切会得到半个字符 */
    const w = track(mount(UiAvatar, { props: { name: "😀小明" } }));
    expect(w.get(".avatar__text").text()).toBe("😀");
  });
});

describe("可访问名称", () => {
  it("有图时 alt 取 name", () => {
    const w = track(mount(UiAvatar, { props: { src: "/a.jpg", name: "张三" } }));
    expect(w.get("img").attributes("alt")).toBe("张三");
    /* 外层不再重复名称 —— img 的 alt 已经是可访问名称 */
    expect(w.attributes("role")).toBeUndefined();
    expect(w.attributes("aria-label")).toBeUndefined();
  });

  it("alt 可覆盖 name", () => {
    const w = track(
      mount(UiAvatar, { props: { src: "/a.jpg", name: "张三", alt: "张三的头像" } }),
    );
    expect(w.get("img").attributes("alt")).toBe("张三的头像");
  });

  it("alt 传空字符串 = 装饰图", () => {
    const w = track(mount(UiAvatar, { props: { src: "/a.jpg", name: "张三", alt: "" } }));
    expect(w.get("img").attributes("alt")).toBe("");
  });

  it("无图有名字时外层给 role=img 与 aria-label", () => {
    const w = track(mount(UiAvatar, { props: { name: "张三" } }));
    expect(w.attributes("role")).toBe("img");
    expect(w.attributes("aria-label")).toBe("张三");
  });

  it("首字文字对读屏隐藏（否则会念成「张」）", () => {
    const w = track(mount(UiAvatar, { props: { name: "张三" } }));
    expect(w.get(".avatar__text").attributes("aria-hidden")).toBe("true");
  });

  it("无图无名字时不承担名称（纯装饰）", () => {
    const w = track(mount(UiAvatar));
    expect(w.attributes("role")).toBeUndefined();
    expect(w.attributes("aria-label")).toBeUndefined();
  });
});

describe("尺寸与形状", () => {
  it.each(["xs", "sm", "md", "lg"])("size=%s 带对应类", (size) => {
    const w = track(mount(UiAvatar, { props: { size: size as never } }));
    expect(w.classes()).toContain(`avatar--${size}`);
  });

  it("默认 md + circle", () => {
    const w = track(mount(UiAvatar));
    expect(w.classes()).toContain("avatar--md");
    expect(w.classes()).toContain("avatar--circle");
  });

  it("shape=square", () => {
    const w = track(mount(UiAvatar, { props: { shape: "square" } }));
    expect(w.classes()).toContain("avatar--square");
  });
});

describe("其它", () => {
  it("interactive 只加类，不改变语义", () => {
    const w = track(mount(UiAvatar, { props: { name: "张三", interactive: true } }));
    expect(w.classes()).toContain("avatar--interactive");
    /* 它仍然是展示元素，不是按钮 —— 开合交给外层 UiPopover */
    expect(w.element.tagName).toBe("SPAN");
  });

  it("loading 默认 lazy", () => {
    const w = track(mount(UiAvatar, { props: { src: "/a.jpg" } }));
    expect(w.get("img").attributes("loading")).toBe("lazy");
  });

  it("加载失败时抛出 error 事件", async () => {
    const w = track(mount(UiAvatar, { props: { src: "/broken.jpg", name: "张三" } }));
    await w.get("img").trigger("error");
    expect(w.emitted("error")).toHaveLength(1);
  });
});
