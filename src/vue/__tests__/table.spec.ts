import { afterEach, describe, expect, it } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import { h } from "vue";
import UiTable from "../components/UiTable.vue";

/* ============================================================
   UiTable
   ------------------------------------------------------------
   守的是四件「宽屏浏览器里完全看不出来」的事：

     · caption 必填且一定渲染（默认视觉隐藏，但必须在 DOM 里）
     · 滚动容器 tabindex="0" —— 键盘够不到被裁掉的列是 WCAG 2.1.1（A）
     · 滚动容器有 role="region" 与 aria-label（取 caption）
     · 插槽渲染在正确的位置（#head → thead、默认 → tbody、#foot → tfoot）

   卡片模式的几何（横排、行内等高）测不了 —— happy-dom 没有真实布局。
   那部分由浏览器实测覆盖：视口 1440 / 640 / 420 下卡片数与无障碍角色
   数量一致（table 1 / row 5 / cell 8）。
   ============================================================ */

const mounted: VueWrapper[] = [];

function track<T extends VueWrapper>(w: T): T {
  mounted.push(w);
  return w;
}

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
});

const slots = {
  head: () => h("tr", null, [h("th", { scope: "col" }, "属性")]),
  default: () =>
    h("tr", null, [
      h("th", { scope: "row", "data-label": "属性" }, "preset"),
      h("td", { "data-label": "类型" }, "string"),
    ]),
};

describe("无障碍结构", () => {
  it("caption 一定渲染（默认视觉隐藏）", () => {
    const w = track(mount(UiTable, { props: { caption: "属性表" }, slots }));
    const cap = w.get("caption");
    expect(cap.text()).toBe("属性表");
    expect(cap.classes()).toContain("u-sr-only");
  });

  it("caption-visible 时去掉视觉隐藏类", () => {
    const w = track(
      mount(UiTable, { props: { caption: "属性表", captionVisible: true }, slots }),
    );
    expect(w.get("caption").classes()).not.toContain("u-sr-only");
  });

  it("滚动容器可聚焦（WCAG 2.1.1）", () => {
    const w = track(mount(UiTable, { props: { caption: "属性表" }, slots }));
    expect(w.get(".tablewrap").attributes("tabindex")).toBe("0");
  });

  it("滚动容器有 region 角色与名称", () => {
    const w = track(mount(UiTable, { props: { caption: "属性表" }, slots }));
    const wrap = w.get(".tablewrap");
    expect(wrap.attributes("role")).toBe("region");
    expect(wrap.attributes("aria-label")).toBe("属性表");
  });
});

describe("插槽位置", () => {
  it("#head 渲染进 thead", () => {
    const w = track(mount(UiTable, { props: { caption: "x" }, slots }));
    expect(w.get("thead th").attributes("scope")).toBe("col");
  });

  it("默认插槽渲染进 tbody", () => {
    const w = track(mount(UiTable, { props: { caption: "x" }, slots }));
    expect(w.get("tbody tr").exists()).toBe(true);
    expect(w.get("tbody th").text()).toBe("preset");
  });

  it("不传 #head 时不渲染 thead", () => {
    const w = track(
      mount(UiTable, {
        props: { caption: "x" },
        slots: { default: slots.default },
      }),
    );
    expect(w.find("thead").exists()).toBe(false);
  });

  it("#foot 渲染进 tfoot", () => {
    const w = track(
      mount(UiTable, {
        props: { caption: "x" },
        slots: { ...slots, foot: () => h("tr", null, [h("th", "合计")]) },
      }),
    );
    expect(w.get("tfoot th").text()).toBe("合计");
  });

  it("不传 #foot 时不渲染 tfoot", () => {
    const w = track(mount(UiTable, { props: { caption: "x" }, slots }));
    expect(w.find("tfoot").exists()).toBe(false);
  });
});

describe("模式类", () => {
  /* 默认是 cards —— 表格在手机上横滚是最常见的可用性缺口，
     而 ≥10 行的表由 CSS 行数闸门自动挡掉，默认开不会误伤长表。 */
  it("默认带 table--cards", () => {
    const w = track(mount(UiTable, { props: { caption: "x" }, slots }));
    expect(w.get("table").classes()).toContain("table--cards");
  });

  it("responsive=scroll 时去掉 table--cards（强制横滚）", () => {
    const w = track(
      mount(UiTable, { props: { caption: "x", responsive: "scroll" }, slots }),
    );
    expect(w.get("table").classes()).not.toContain("table--cards");
  });

  it("responsive=cards 时带 table--cards", () => {
    const w = track(
      mount(UiTable, { props: { caption: "x", responsive: "cards" }, slots }),
    );
    expect(w.get("table").classes()).toContain("table--cards");
  });

  it("sticky-head 时带 table--sticky", () => {
    const w = track(mount(UiTable, { props: { caption: "x", stickyHead: true }, slots }));
    expect(w.get("table").classes()).toContain("table--sticky");
  });
});
