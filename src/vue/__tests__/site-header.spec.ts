import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h, nextTick } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiSiteHeader from "../components/UiSiteHeader.vue";

/* ============================================================
   UiSiteHeader 的导航渲染与形态
   ------------------------------------------------------------
   这里守的是「演示与页面都假设存在、但曾经没实现」的那部分：

     · links 数据驱动出 .site-nav__link
     · activeHref 只高亮匹配项，并带 aria-current
     · 三种 layout 的结构差异（品牌行 / 工具条）
     · 具名插槽能整段替换默认内容

   曾经 links / brand 不是 props —— 传进去会被当成普通属性挂在 <header>
   上，导航渲染成空的。演示页因此一直是「品牌 + 两个空按钮」。
   ============================================================ */

const mounted: VueWrapper[] = [];

function track<T extends VueWrapper>(w: T): T {
  mounted.push(w);
  return w;
}

const LINKS = [
  { href: "/products", label: "产品" },
  { href: "/solutions", label: "方案" },
  { href: "/docs", label: "文档" },
];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = "";
});

describe("导航渲染", () => {
  it("links 渲染成链接，顺序与文字正确", () => {
    const w = track(mount(UiSiteHeader, { props: { links: LINKS, brand: "产品名" } }));
    const links = w.findAll(".site-nav__link");
    expect(links).toHaveLength(3);
    expect(links.map((l) => l.text())).toEqual(["产品", "方案", "文档"]);
    expect(links[0]!.attributes("href")).toBe("/products");
  });

  it("不传 links 时不渲染任何链接", () => {
    const w = track(mount(UiSiteHeader, { props: { brand: "产品名" } }));
    expect(w.findAll(".site-nav__link")).toHaveLength(0);
  });

  it("brand 渲染进 logo 区，默认是「品牌」", () => {
    const a = track(mount(UiSiteHeader, { props: { brand: "某某云" } }));
    expect(a.get(".site-header__logo").text()).toBe("某某云");

    const b = track(mount(UiSiteHeader, {}));
    expect(b.get(".site-header__logo").text()).toBe("品牌");
  });

  it("home 决定 logo 的链接地址", () => {
    const w = track(mount(UiSiteHeader, { props: { home: "/home" } }));
    expect(w.get(".site-header__logo").attributes("href")).toBe("/home");
  });

  it("不再把 links / brand 漏成普通属性", () => {
    const w = track(mount(UiSiteHeader, { props: { links: LINKS, brand: "产品名" } }));
    const header = w.get("header");
    expect(header.attributes("links")).toBeUndefined();
    expect(header.attributes("brand")).toBeUndefined();
  });
});

describe("当前项高亮", () => {
  it("activeHref 只高亮匹配那一项", () => {
    const w = track(
      mount(UiSiteHeader, { props: { links: LINKS, activeHref: "/solutions" } }),
    );
    const active = w.findAll(".site-nav__link.is-active");
    expect(active).toHaveLength(1);
    expect(active[0]!.text()).toBe("方案");
    expect(active[0]!.attributes("aria-current")).toBe("page");
  });

  it("没有匹配项时一个都不高亮", () => {
    const w = track(
      mount(UiSiteHeader, { props: { links: LINKS, activeHref: "/none" } }),
    );
    expect(w.findAll(".site-nav__link.is-active")).toHaveLength(0);
    expect(w.find('[aria-current="page"]').exists()).toBe(false);
  });

  it("多项同址会同时高亮 —— 这正是演示不能用 # 的原因", () => {
    const same = [
      { href: "#", label: "产品" },
      { href: "#", label: "方案" },
    ];
    const w = track(mount(UiSiteHeader, { props: { links: same, activeHref: "#" } }));
    expect(w.findAll(".site-nav__link.is-active")).toHaveLength(2);
  });
});

describe("三种形态", () => {
  it("单行式：导航在品牌行内，没有独立导航行", () => {
    const w = track(mount(UiSiteHeader, { props: { links: LINKS, layout: "single" } }));
    expect(w.find(".site-header__inner").exists()).toBe(true);
    expect(w.find(".site-header__brand-row").exists()).toBe(false);
    expect(w.find(".site-header__nav").exists()).toBe(false);
  });

  it("两行式：有品牌行与独立导航行", () => {
    const w = track(mount(UiSiteHeader, { props: { links: LINKS, layout: "two" } }));
    expect(w.find(".site-header__brand-row").exists()).toBe(true);
    expect(w.find(".site-header__nav").exists()).toBe(true);
    /* 导航只渲染一次，不在品牌行里 */
    expect(w.findAll(".site-nav__link")).toHaveLength(3);
  });

  it("三层式：工具条只在传了 #utility 时渲染", () => {
    const without = track(
      mount(UiSiteHeader, { props: { links: LINKS, layout: "three" } }),
    );
    expect(without.find(".site-header__utility").exists()).toBe(false);

    const Host = defineComponent({
      setup: () => () =>
        h(UiSiteHeader, { links: LINKS, layout: "three" }, {
          utility: () => h("span", {}, "服务热线"),
        }),
    });
    const withSlot = track(mount(Host));
    expect(withSlot.get(".site-header__utility").text()).toBe("服务热线");
  });

  it("sticky 只在单行式加 u-sticky，stickyNav 只加在导航行", () => {
    const single = track(
      mount(UiSiteHeader, { props: { links: LINKS, sticky: true, layout: "single" } }),
    );
    expect(single.get("header").classes()).toContain("u-sticky");

    const two = track(
      mount(UiSiteHeader, {
        props: { links: LINKS, sticky: true, stickyNav: true, layout: "two" },
      }),
    );
    /* 两行式下整块 sticky 不生效 */
    expect(two.get("header").classes()).not.toContain("u-sticky");
    expect(two.get(".site-header__nav").classes()).toContain("u-sticky");
  });

  it("overlay 挂 site-header--overlay 类", () => {
    const w = track(mount(UiSiteHeader, { props: { links: LINKS, overlay: true } }));
    expect(w.get("header").classes()).toContain("site-header--overlay");
    /* 白字本身由 components-structure.css 的 .site-header--overlay
       规则承担（jsdom 不加载样式表，计算色在这里测不了）——
       logo 与导航链接必须逐个翻白，只靠继承翻不到它们，
       对比度由 check-image-contrast 像素采样兜底（实测踩过）。 */
  });
});

describe("插槽", () => {
  it("#nav 整段替换默认导航", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(UiSiteHeader, { links: LINKS }, {
          nav: () => h("a", { class: "custom-link", href: "/x" }, "自定义"),
        }),
    });
    const w = track(mount(Host));
    expect(w.find(".custom-link").exists()).toBe(true);
    expect(w.findAll(".site-nav__link")).toHaveLength(0);
  });

  it("#logo 替换品牌文字", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(UiSiteHeader, { brand: "不该出现" }, {
          logo: () => h("img", { src: "/logo.svg", alt: "标志" }),
        }),
    });
    const w = track(mount(Host));
    expect(w.get(".site-header__logo img").exists()).toBe(true);
    expect(w.get(".site-header__logo").text()).not.toContain("不该出现");
  });

  it("#actions 渲染在右侧操作区", async () => {
    const Host = defineComponent({
      setup: () => () =>
        h(UiSiteHeader, {}, {
          actions: () => h("button", { class: "cta", type: "button" }, "试用"),
        }),
    });
    const w = track(mount(Host));
    await nextTick();
    expect(w.get(".site-header__actions .cta").text()).toBe("试用");
  });
});

describe("三段式的层次与当前项样式（样式契约）", () => {
  /* 这三条是视觉契约，不能用单测断言颜色值 —— 但可以断言「结构上分成三段」，
     样式由浏览器实测覆盖。这里只守「导航项不再承载选中背景」这件事：
     选中态改成纯文字色后，DOM 上不应再有额外的选中块元素。 */
  it("当前项只有一个 .is-active，不额外渲染选中药丸", () => {
    const w = track(
      mount(UiSiteHeader, {
        props: { links: LINKS, layout: "three", activeHref: "/docs" },
      }),
    );
    expect(w.findAll(".site-nav__link.is-active")).toHaveLength(1);
    /* 选中态是链接自身的修饰类，没有兄弟节点承担背景 */
    expect(w.findAll(".site-nav__link").length).toBe(3);
  });

  it("三层式的工具条在导航与品牌之前渲染", () => {
    const Host = defineComponent({
      setup: () => () =>
        h(UiSiteHeader, { links: LINKS, layout: "three", brand: "产品名" }, {
          utility: () => h("span", { class: "u" }, "热线"),
        }),
    });
    const w = track(mount(Host));
    const html = w.html();
    expect(html.indexOf("site-header__utility")).toBeLessThan(
      html.indexOf("site-header__brand-row"),
    );
    expect(html.indexOf("site-header__brand-row")).toBeLessThan(
      html.indexOf("site-header__nav"),
    );
  });
});
