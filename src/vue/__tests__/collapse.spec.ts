import { afterEach, describe, expect, it } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import { defineComponent, h, ref } from "vue";
import UiCollapse from "../components/UiCollapse.vue";
import UiCollapseItem from "../components/UiCollapseItem.vue";

/* ============================================================
   UiCollapse / UiCollapseItem
   ------------------------------------------------------------
   守的是「键盘与读屏能不能用」这件事 —— 它正是照抄 Naive UI 会丢掉的部分：
   那个组件用 <div> 做标题，无 aria-expanded、无 role、tabIndex 为 -1、
   面板内零个可聚焦元素。

   还要守住三条行为契约：
     · 折叠时不销毁内容（DOM 在、表单值不丢、Ctrl+F 能找到）
     · 折叠时面板 inert（读屏与 Tab 都进不去）
     · accordion 下 expanded 是单值，同时只开一项

   视觉（高度过渡、箭头旋转）测不了 —— happy-dom 没有布局与过渡。
   那部分由浏览器实测覆盖。
   ============================================================ */

const mounted: VueWrapper[] = [];

function track<T extends VueWrapper>(w: T): T {
  mounted.push(w);
  return w;
}

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
});

/** 三项固定结构，供多数用例复用 */
const Three = defineComponent({
  setup: () => () => [
    h(UiCollapseItem, { name: "a", title: "A" }, { default: () => "内容 A" }),
    h(UiCollapseItem, { name: "b", title: "B" }, { default: () => "内容 B" }),
  ],
});

describe("语义：标题必须是按钮", () => {
  it("标题渲染成 button 而不是 div", () => {
    const w = track(
      mount(UiCollapse, {
        slots: { default: () => h(Three) },
      }),
    );
    const headers = w.findAll(".collapse__header");
    expect(headers.length).toBe(2);
    expect(headers[0].element.tagName).toBe("BUTTON");
  });

  it("标题带 aria-expanded，且跟随状态", async () => {
    const w = track(
      mount(UiCollapse, { props: { defaultExpanded: ["a"] }, slots: { default: () => h(Three) } }),
    );
    const headers = w.findAll(".collapse__header");
    expect(headers[0].attributes("aria-expanded")).toBe("true");
    expect(headers[1].attributes("aria-expanded")).toBe("false");

    await headers[1].trigger("click");
    expect(w.findAll(".collapse__header")[1].attributes("aria-expanded")).toBe("true");
  });

  it("aria-controls 指向面板 id", () => {
    const w = track(mount(UiCollapse, { slots: { default: () => h(Three) } }));
    const btn = w.get(".collapse__header");
    const panel = w.get(".collapse__panel");
    expect(btn.attributes("aria-controls")).toBe(panel.attributes("id"));
    expect(panel.attributes("aria-labelledby")).toBe(btn.attributes("id"));
  });

  it("面板有 region 角色（读屏进入时报出标题）", () => {
    const w = track(mount(UiCollapse, { slots: { default: () => h(Three) } }));
    expect(w.get(".collapse__panel").attributes("role")).toBe("region");
  });

  it("标题层级由 title-tag 决定，默认 p", () => {
    const w = track(
      mount(UiCollapse, {
        slots: {
          default: () => [
            h(UiCollapseItem, { name: "a", title: "默认" }),
            h(UiCollapseItem, { name: "b", title: "三级", titleTag: "h3" }),
          ],
        },
      }),
    );
    const headings = w.findAll(".collapse__heading");
    expect(headings[0].element.tagName).toBe("P");
    expect(headings[1].element.tagName).toBe("H3");
  });
});

describe("折叠时不销毁内容", () => {
  it("收起状态下内容仍在 DOM 里", () => {
    const w = track(mount(UiCollapse, { slots: { default: () => h(Three) } }));
    /* 这是「留」的契约：Ctrl+F 能找到、表单值不丢 */
    expect(w.text()).toContain("内容 A");
    expect(w.text()).toContain("内容 B");
  });

  it("收起状态下面板 inert（读屏与 Tab 都进不去）", () => {
    const w = track(mount(UiCollapse, { slots: { default: () => h(Three) } }));
    const panels = w.findAll(".collapse__panel");
    /* 只靠 CSS 压高度不行：视觉裁剪不影响无障碍树 */
    expect(panels[0].attributes("inert")).toBeDefined();
    expect(panels[1].attributes("inert")).toBeDefined();
  });

  it("展开后去掉 inert", () => {
    const w = track(
      mount(UiCollapse, { props: { defaultExpanded: ["a"] }, slots: { default: () => h(Three) } }),
    );
    const panels = w.findAll(".collapse__panel");
    expect(panels[0].attributes("inert")).toBeUndefined();
    expect(panels[1].attributes("inert")).toBeDefined();
  });
});

describe("手风琴", () => {
  it("同时只开一项", async () => {
    const w = track(
      mount(UiCollapse, {
        props: { accordion: true, defaultExpanded: "a" },
        slots: { default: () => h(Three) },
      }),
    );
    expect(w.findAll(".collapse__panel")[0].attributes("inert")).toBeUndefined();

    /* 开第二项 → 第一项必须自动收起 */
    await w.findAll(".collapse__header")[1].trigger("click");
    const panels = w.findAll(".collapse__panel");
    expect(panels[0].attributes("inert")).toBeDefined();
    expect(panels[1].attributes("inert")).toBeUndefined();
  });

  it("update:expanded 发单值而不是数组", async () => {
    const w = track(
      mount(UiCollapse, {
        props: { accordion: true, defaultExpanded: null },
        slots: { default: () => h(Three) },
      }),
    );
    await w.findAll(".collapse__header")[0].trigger("click");
    const emits = w.emitted("update:expanded") as unknown[][];
    expect(emits.at(-1)?.[0]).toBe("a");
    expect(Array.isArray(emits.at(-1)?.[0])).toBe(false);
  });

  it("再点已展开项 → null（全收起）", async () => {
    const w = track(
      mount(UiCollapse, {
        props: { accordion: true, defaultExpanded: "a" },
        slots: { default: () => h(Three) },
      }),
    );
    await w.findAll(".collapse__header")[0].trigger("click");
    const emits = w.emitted("update:expanded") as unknown[][];
    expect(emits.at(-1)?.[0]).toBeNull();
  });
});

describe("受控与非受控", () => {
  it("非受控：点击自己改状态", async () => {
    const w = track(mount(UiCollapse, { slots: { default: () => h(Three) } }));
    await w.findAll(".collapse__header")[0].trigger("click");
    expect(w.findAll(".collapse__panel")[0].attributes("inert")).toBeUndefined();
  });

  it("受控：外部改 expanded 时 UI 跟着变", async () => {
    const host = mount(
      defineComponent({
        setup() {
          const open = ref<string[]>([]);
          return { open };
        },
        render() {
          return h(
            UiCollapse,
            { expanded: this.open },
            { default: () => h(Three) },
          );
        },
      }),
    );
    mounted.push(host);
    const panel = () => host.findAll(".collapse__panel")[0];
    expect(panel().attributes("inert")).toBeDefined();

    host.vm.open = ["a"];
    await host.vm.$nextTick();
    expect(panel().attributes("inert")).toBeUndefined();
  });

  it("受控：null 是「全收起」，不是非受控", async () => {
    /* 这一条区分两种语义：undefined 才非受控。混淆会让
       「传 null 收全收起」变成「点一下又弹回来」。 */
    const w = track(
      mount(UiCollapse, {
        props: { expanded: null, defaultExpanded: ["a"] },
        slots: { default: () => h(Three) },
      }),
    );
    /* 受控 null → 全部收起，defaultExpanded 不生效 */
    expect(w.findAll(".collapse__panel")[0].attributes("inert")).toBeDefined();
  });

  it("点击时仍发 update:expanded（受控要靠它回写）", async () => {
    const w = track(
      mount(UiCollapse, {
        props: { expanded: [] },
        slots: { default: () => h(Three) },
      }),
    );
    await w.findAll(".collapse__header")[0].trigger("click");
    const emits = w.emitted("update:expanded") as unknown[][];
    expect(emits.at(-1)?.[0]).toEqual(["a"]);
  });
});

describe("图标位", () => {
  it("给了 #icon 才渲染 .collapse__icon", () => {
    const w = track(
      mount(UiCollapse, {
        slots: {
          default: () => [
            h(UiCollapseItem, { name: "a", title: "A" }, {
              icon: () => h("svg", { "aria-hidden": "true" }),
              default: () => "内容",
            }),
            h(UiCollapseItem, { name: "b", title: "B" }, { default: () => "内容" }),
          ],
        },
      }),
    );
    const items = w.findAll(".collapse__item");
    expect(items[0].find(".collapse__icon").exists()).toBe(true);
    /* 这条是关键：空包装元素宽度为 0 但仍吃 flex 的 gap，
       会把没有图标的标题推右 8px。必须整个不渲染。 */
    expect(items[1].find(".collapse__icon").exists()).toBe(false);
  });

  it("图标位在标题之前", () => {
    const w = track(
      mount(UiCollapse, {
        slots: {
          default: () =>
            h(UiCollapseItem, { name: "a", title: "A" }, {
              icon: () => h("span", { class: "fake-icon" }),
              default: () => "内容",
            }),
        },
      }),
    );
    const header = w.get(".collapse__header");
    const html = header.html();
    expect(html.indexOf("collapse__icon")).toBeLessThan(html.indexOf("collapse__title"));
  });
});

describe("禁用", () => {
  it("原生 disabled，不在 Tab 顺序里", () => {
    const w = track(
      mount(UiCollapse, {
        slots: { default: () => h(UiCollapseItem, { name: "a", title: "A", disabled: true }) },
      }),
    );
    const btn = w.get(".collapse__header");
    expect(btn.attributes("disabled")).toBeDefined();
    expect(w.get(".collapse__item").classes()).toContain("collapse__item--disabled");
  });
});

describe("单独使用 UiCollapseItem", () => {
  it("没包在 UiCollapse 里也能开合（自己管状态）", async () => {
    const w = track(mount(UiCollapseItem, { props: { title: "独立" } }));
    expect(w.get(".collapse__header").attributes("aria-expanded")).toBe("false");
    await w.get(".collapse__header").trigger("click");
    expect(w.get(".collapse__header").attributes("aria-expanded")).toBe("true");
  });
});
