import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiCard from "../components/UiCard.vue";

/* ============================================================
   UiCard 的结构与插槽
   ------------------------------------------------------------
   这里守的是三件容易回归的事：

     · text 属性用 <p>，默认插槽用 <div> —— <p> 只能装行内元素，
       插槽里放 <ul> 会被浏览器拆开、SSR 水合也会失配
     · padded=false 真的去掉卡片、正文区、底栏三处内边距
     · interactive 缺 href 时给警告（没有地址的 <a> 键盘不可达）
   ============================================================ */

const mounted: VueWrapper[] = [];

function track<T extends VueWrapper>(w: T): T {
  mounted.push(w);
  return w;
}

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("正文标签", () => {
  it("text 属性渲染成 <p>", () => {
    const w = track(mount(UiCard, { props: { title: "T", text: "正文" } }));
    const body = w.get(".card__text");
    expect(body.element.tagName).toBe("P");
    expect(body.text()).toBe("正文");
  });

  it("默认插槽渲染成 <div>，可以放块级元素", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(UiCard, { title: "T" }, {
          default: () => h("ul", { class: "card-list" }, [
            h("li", null, "一"),
            h("li", null, "二"),
          ]),
        }),
    });
    const w = track(mount(Host));
    const body = w.get(".card__text");
    expect(body.element.tagName).toBe("DIV");
    /* 列表完整地在正文容器里，没有被 <p> 拆开 */
    expect(w.findAll(".card__text > ul > li")).toHaveLength(2);
  });

  it("插槽优先于 text 属性", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(UiCard, { title: "T", text: "不该出现" }, { default: () => "插槽正文" }),
    });
    const w = track(mount(Host));
    expect(w.get(".card__text").text()).toBe("插槽正文");
    expect(w.get(".card__text").text()).not.toContain("不该出现");
    expect(w.findAll(".card__text")).toHaveLength(1);
  });

  it("既没有 text 也没有插槽时不渲染正文容器", () => {
    const w = track(mount(UiCard, { props: { title: "T" } }));
    expect(w.find(".card__text").exists()).toBe(false);
  });
});

describe("padded", () => {
  it("默认加 card--pad", () => {
    const w = track(mount(UiCard, { props: { title: "T" } }));
    expect(w.get(".card").classes()).toContain("card--pad");
  });

  it("padded=false 换成 card--flush（卡片、正文、底栏都不留内边距）", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(UiCard, { title: "T", text: "x", padded: false }, {
          footer: () => h("span", null, "¥ 1"),
        }),
    });
    const w = track(mount(Host));
    const root = w.get(".card");
    expect(root.classes()).toContain("card--flush");
    expect(root.classes()).not.toContain("card--pad");
  });

  it("有 #media 时不加 card--pad（内边距交给正文区）", () => {
    const Host = defineComponent({
      setup: () => () => h(UiCard, { title: "T" }, { media: () => h("img", { src: "x" }) }),
    });
    const w = track(mount(Host));
    const root = w.get(".card");
    expect(root.classes()).not.toContain("card--pad");
    expect(w.get(".card__body").exists()).toBe(true);
  });
});

describe("interactive", () => {
  it("interactive + href 渲染成带地址的 <a>", () => {
    const w = track(
      mount(UiCard, { props: { title: "T", interactive: true, href: "/p/1" } }),
    );
    const root = w.get(".card");
    expect(root.element.tagName).toBe("A");
    expect(root.attributes("href")).toBe("/p/1");
    expect(root.classes()).toContain("card--interactive");
  });

  it("非 interactive 渲染成 <div>，不带 href", () => {
    const w = track(mount(UiCard, { props: { title: "T", href: "/p/1" } }));
    expect(w.get(".card").element.tagName).toBe("DIV");
    expect(w.get(".card").attributes("href")).toBeUndefined();
  });

  it("interactive 但没有 href 时给警告", () => {
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    track(mount(UiCard, { props: { title: "T", interactive: true } }));
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0]![0]).toContain("[ui-standards] UiCard");
  });

  it("非 interactive 时不警告", () => {
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    track(mount(UiCard, { props: { title: "T" } }));
    expect(spy).not.toHaveBeenCalled();
  });
});

describe("flat 与标题", () => {
  it("flat 加修饰类，且与 interactive 可同时用", () => {
    const w = track(
      mount(UiCard, { props: { title: "T", flat: true, interactive: true, href: "/x" } }),
    );
    expect(w.get(".card").classes()).toEqual(
      expect.arrayContaining(["card--flat", "card--interactive"]),
    );
  });

  it("#title 插槽替换标题文字", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(UiCard, { title: "不该出现" }, {
          title: () =>
            h("span", { class: "row" }, [
              h("span", null, "型号 A1"),
              h("span", { class: "tag" }, "现货"),
            ]),
        }),
    });
    const w = track(mount(Host));
    const title = w.get(".card__title");
    expect(title.text()).toContain("型号 A1");
    expect(title.text()).not.toContain("不该出现");
  });

  it("既没有 title 也没有 #title 时不渲染标题元素", () => {
    const w = track(mount(UiCard, { props: { text: "只有正文" } }));
    expect(w.find(".card__title").exists()).toBe(false);
  });
});

describe("结构化头部（description / actions）", () => {
  it("description 渲染为标题下的 muted 副题", () => {
    const w = track(mount(UiCard, { props: { title: "用户数", description: "近 30 天新增", text: "128" } }));
    expect(w.get(".card__desc").text()).toBe("近 30 天新增");
    /* 正文仍在副题之后 */
    expect(w.get(".card__text").text()).toBe("128");
  });

  it("#actions 渲染在头部右侧", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(UiCard, { title: "列表" }, {
          actions: () => h("button", { class: "btn" }, "刷新"),
          default: () => h("p", null, "内容"),
        }),
    });
    const w = track(mount(Host));
    expect(w.get(".card__actions button").text()).toBe("刷新");
    /* 有头部三件之一时出现包裹层 */
    expect(w.find(".card__head").exists()).toBe(true);
  });

  it("三件都没有时不渲染头部包裹层，DOM 与老用法一致", () => {
    const w = track(mount(UiCard, { props: { text: "纯正文" } }));
    expect(w.find(".card__head").exists()).toBe(false);
  });

  it("#description 插槽优先于属性", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(UiCard, { title: "T", description: "属性" }, {
          description: () => h("span", null, "插槽"),
        }),
    });
    const w = track(mount(Host));
    expect(w.get(".card__desc").text()).toBe("插槽");
  });
});
