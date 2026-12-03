import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiSiteFooter from "../components/UiSiteFooter.vue";

/* ============================================================
   UiSiteFooter 的数据驱动链接栏
   ------------------------------------------------------------
   这里守的是「文档与演示都假设存在、但曾经没实现」的那部分：

     · groups 渲染成分组列（标题 + 链接）
     · 列数按实际分组数给出，四组时不留空列
     · compact 形态不渲染链接栏
     · 具名插槽能替换品牌、底栏与整段链接栏

   曾经 groups 不是 props —— 传进去会被当成普通属性挂在 <footer> 上，
   链接栏渲染成空 <nav>，演示页只剩品牌一行。
   ============================================================ */

const mounted: VueWrapper[] = [];

function track<T extends VueWrapper>(w: T): T {
  mounted.push(w);
  return w;
}

const GROUPS = [
  {
    title: "产品",
    links: [
      { href: "/products", label: "全部产品" },
      { href: "/pricing", label: "定价" },
    ],
  },
  {
    title: "支持",
    links: [{ href: "/help", label: "帮助中心" }],
  },
];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = "";
});

describe("链接栏渲染", () => {
  it("groups 渲染成标题与链接", () => {
    const w = track(mount(UiSiteFooter, { props: { groups: GROUPS, brand: "产品名" } }));
    const headings = w.findAll(".site-footer__heading");
    expect(headings.map((h) => h.text())).toEqual(["产品", "支持"]);
    /* 分组的标题是 role=heading，不是 h2 —— 避免被全局 h2 样式撑大 */
    expect(headings[0]!.attributes("role")).toBe("heading");
    expect(headings[0]!.attributes("aria-level")).toBe("2");

    const links = w.findAll(".site-footer__link");
    expect(links.map((l) => l.text())).toEqual(["全部产品", "定价", "帮助中心"]);
    expect(links[0]!.attributes("href")).toBe("/products");
  });

  it("列数按实际分组数给出，不留空列", () => {
    const four = [
      ...GROUPS,
      { title: "公司", links: [{ href: "/about", label: "关于" }] },
      { title: "法律", links: [{ href: "/terms", label: "条款" }] },
    ];
    const w = track(mount(UiSiteFooter, { props: { groups: four } }));
    const nav = w.get(".site-footer__cols");
    expect(nav.classes()).toContain("site-footer__cols--4");
    expect(w.findAll(".site-footer__col")).toHaveLength(4);
  });

  it("超过五组时列数钳到五 —— 多出的组换行而不是压窄列宽", () => {
    const six = Array.from({ length: 6 }, (_, i) => ({
      title: `组 ${i + 1}`,
      links: [{ href: `#g${i}`, label: `项 ${i + 1}` }],
    }));
    const w = track(mount(UiSiteFooter, { props: { groups: six } }));
    expect(w.get(".site-footer__cols").classes()).toContain("site-footer__cols--5");
    expect(w.findAll(".site-footer__col")).toHaveLength(6);
  });

  it("不传 groups 时不渲染任何分组列", () => {
    const w = track(mount(UiSiteFooter, { props: { brand: "产品名" } }));
    expect(w.findAll(".site-footer__col")).toHaveLength(0);
  });

  it("brand 渲染进 logo 区，默认是「品牌」", () => {
    const a = track(mount(UiSiteFooter, { props: { brand: "某某云" } }));
    expect(a.get(".site-footer__logo").text()).toBe("某某云");

    const b = track(mount(UiSiteFooter, {}));
    expect(b.get(".site-footer__logo").text()).toBe("品牌");
  });

  it("不再把 groups / brand 漏成普通属性", () => {
    const w = track(mount(UiSiteFooter, { props: { groups: GROUPS, brand: "产品名" } }));
    const footer = w.get("footer");
    expect(footer.attributes("groups")).toBeUndefined();
    expect(footer.attributes("brand")).toBeUndefined();
  });
});

describe("形态", () => {
  it("compact 不渲染链接栏，品牌在底栏行内", () => {
    const w = track(
      mount(UiSiteFooter, {
        props: { groups: GROUPS, compact: true, brand: "产品名", copyright: "© 2026" },
      }),
    );
    expect(w.find(".site-footer__cols").exists()).toBe(false);
    expect(w.find(".site-footer__inner").exists()).toBe(false);
    expect(w.get(".site-footer__bottom--compact").exists()).toBe(true);
    expect(w.get(".site-footer__logo").classes()).toContain("site-footer__logo--inline");
  });

  /* 后台式左侧的产品名通常没有意义（用户已登录、侧栏有自己的 logo）。
     不传 brand 时整块不渲染，而不是留一个占位「品牌」。 */
  it("compact 不传 brand 时品牌块不渲染，版权落到左侧", () => {
    const w = track(
      mount(UiSiteFooter, { props: { compact: true, copyright: "© 2026" } }),
    );
    expect(w.find(".site-footer__logo").exists()).toBe(false);
    const bottom = w.get(".site-footer__bottom--compact");
    /* 第一个子节点就是版权行 —— 没有品牌占位 */
    expect(bottom.element.firstElementChild?.className).toContain("site-footer__copy");
  });

  it("compact 传 slot 时仍渲染品牌块（插槽优先）", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(UiSiteFooter, { compact: true, copyright: "© 2026" }, {
          logo: () => h("img", { src: "/mark.svg", alt: "标志" }),
        }),
    });
    const w = track(mount(Host));
    expect(w.get(".site-footer__logo img").exists()).toBe(true);
  });

  it("内容型有品牌区、链接栏与底栏", () => {
    const w = track(mount(UiSiteFooter, { props: { groups: GROUPS, copyright: "© 2026" } }));
    expect(w.find(".site-footer__brand").exists()).toBe(true);
    expect(w.find(".site-footer__cols").exists()).toBe(true);
    expect(w.get(".site-footer__copy").text()).toBe("© 2026");
  });

  it("copyright 为空时不渲染版权行", () => {
    const w = track(mount(UiSiteFooter, { props: { groups: GROUPS } }));
    expect(w.find(".site-footer__copy").exists()).toBe(false);
  });
});

describe("插槽", () => {
  it("#logo 替换品牌文字", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(UiSiteFooter, { groups: GROUPS, brand: "不该出现" }, {
          logo: () => h("img", { src: "/logo-light.svg", alt: "标志" }),
        }),
    });
    const w = track(mount(Host));
    expect(w.get(".site-footer__logo img").exists()).toBe(true);
    expect(w.get(".site-footer__logo").text()).not.toContain("不该出现");
  });

  it("#meta 渲染在底栏右侧", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(UiSiteFooter, { groups: GROUPS }, {
          meta: () => h("span", { class: "ver" }, "v1.0.0"),
        }),
    });
    const w = track(mount(Host));
    expect(w.get(".site-footer__legal .ver").text()).toBe("v1.0.0");
  });

  it("默认插槽整段替换链接栏", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(UiSiteFooter, { groups: GROUPS }, {
          default: () => h("div", { class: "custom-col" }, "关注我们"),
        }),
    });
    const w = track(mount(Host));
    expect(w.find(".custom-col").exists()).toBe(true);
    expect(w.findAll(".site-footer__col")).toHaveLength(0);
  });
});
