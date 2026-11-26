import { afterEach, describe, expect, it } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import { h, ref } from "vue";
import UiTable from "../components/UiTable.vue";
import UiTableCheck from "../components/UiTableCheck.vue";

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

describe("行选择", () => {
  /* 一张带选择列的表：表头全选框 + 两行勾选框（键 a / b） */
  function selectSlots() {
    const head = () =>
      h("tr", null, [
        h("th", { scope: "col" }, [h(UiTableCheck, { all: true })]),
        h("th", { scope: "col" }, "名称"),
      ]);
    const body = () => [
      h("tr", null, [
        h("td", { "data-label": "选择" }, [h(UiTableCheck, { value: "a" })]),
        h("td", { "data-label": "名称" }, "甲"),
      ]),
      h("tr", null, [
        h("td", { "data-label": "选择" }, [h(UiTableCheck, { value: "b" })]),
        h("td", { "data-label": "名称" }, "乙"),
      ]),
    ];
    return { head, default: body };
  }

  const box = (w: VueWrapper, i: number) =>
    w.findAll("input[type=checkbox]")[i].element as HTMLInputElement;

  it("勾选行发 update:selectedKeys（受控）", async () => {
    const w = track(
      mount(UiTable, { props: { caption: "t", selectedKeys: [] }, slots: selectSlots() }),
    );
    await w.findAll("tbody input[type=checkbox]")[0].setValue(true);
    expect(w.emitted("update:selectedKeys")?.at(-1)).toEqual([["a"]]);
  });

  it("受控值从外部变化时勾选框跟随", () => {
    const w = track(
      mount(UiTable, { props: { caption: "t", selectedKeys: ["b"] }, slots: selectSlots() }),
    );
    expect(box(w, 2).checked).toBe(true);
    expect(box(w, 1).checked).toBe(false);
  });

  /* 受控的完整回环要一个真的父组件：v-model 的契约是父级把
     update:selectedKeys 回填进 prop。直接挂死 prop 值的话，
     勾了等于没勾 —— 那是测试没模拟父级，不是组件的错。 */
  function selectWrapper() {
    const keys = ref<string[]>([]);
    return track(
      mount({
        setup() {
          return () =>
            h(UiTable, {
              caption: "t",
              selectedKeys: keys.value,
              "onUpdate:selectedKeys": (v: string[]) => { keys.value = v; },
            }, selectSlots());
        },
      }),
    );
  }

  it("表头全选选中所有已渲染行；部分勾选时表头呈半选态", async () => {
    const w = selectWrapper();
    expect(box(w, 0).indeterminate).toBe(false);

    await w.findAll("tbody input[type=checkbox]")[0].setValue(true);
    expect(box(w, 0).indeterminate).toBe(true);
    expect(box(w, 0).checked).toBe(false);

    await w.get("thead input[type=checkbox]").setValue(true);
    expect(box(w, 0).indeterminate).toBe(false);
    expect(box(w, 0).checked).toBe(true);
  });

  it("全选后取消一行，表头回到半选", async () => {
    const w = selectWrapper();
    await w.get("thead input[type=checkbox]").setValue(true);
    await w.findAll("tbody input[type=checkbox]")[0].setValue(false);
    expect(box(w, 0).indeterminate).toBe(true);
    expect(box(w, 0).checked).toBe(false);
  });

  it("非受控：defaultSelectedKeys 起效，勾选不互相挤掉", async () => {
    const w = track(
      mount(UiTable, { props: { caption: "t", defaultSelectedKeys: ["b"] }, slots: selectSlots() }),
    );
    expect(box(w, 2).checked).toBe(true);
    await w.findAll("tbody input[type=checkbox]")[0].setValue(true);
    expect(box(w, 1).checked).toBe(true);
    expect(box(w, 2).checked).toBe(true);
    expect(w.emitted("update:selectedKeys")?.at(-1)).toEqual([["b", "a"]]);
  });

  it("勾选框的读屏名称来自 i18n", () => {
    const w = track(mount(UiTable, { props: { caption: "t" }, slots: selectSlots() }));
    expect(box(w, 0).getAttribute("aria-label")).toBe("全选本页");
    expect(box(w, 1).getAttribute("aria-label")).toBe("选择此行");
  });

  it("不在 UiTable 里时退化为自己管理的普通勾选框", async () => {
    const w = track(mount(UiTableCheck, { props: { value: "x" } }));
    await w.get("input[type=checkbox]").setValue(true);
    expect((w.get("input[type=checkbox]").element as HTMLInputElement).checked).toBe(true);
  });
});

describe("全选框放 #foot（卡片模式逃生门）", () => {
  function footSlots() {
    const head = () =>
      h("tr", null, [
        h("th", { scope: "col" }, [h(UiTableCheck, { all: true })]),
        h("th", { scope: "col" }, "名称"),
      ]);
    const body = () => [
      h("tr", null, [
        h("td", null, [h(UiTableCheck, { value: "a" })]),
        h("td", null, "甲"),
      ]),
      h("tr", null, [
        h("td", null, [h(UiTableCheck, { value: "b" })]),
        h("td", null, "乙"),
      ]),
    ];
    const foot = () =>
      h("tr", null, [
        h("td", null, [h(UiTableCheck, { all: true })]),
        h("td", null, "脚注"),
      ]);
    return { head, default: body, foot };
  }

  it("foot 里的全选框与行勾选同上下文，能驱动行选择", async () => {
    const keys = ref<string[]>([]);
    const w = track(
      mount({
        setup() {
          return () =>
            h(UiTable, {
              caption: "t",
              selectedKeys: keys.value,
              "onUpdate:selectedKeys": (v: string[]) => { keys.value = v; },
            }, footSlots());
        },
      }),
    );
    const footBox = w.findAll("tfoot input[type=checkbox]")[0];
    await footBox.setValue(true);
    expect(keys.value).toEqual(["a", "b"]);
    // foot 全选框与表头全选框状态联动（同一上下文）
    expect((w.findAll("thead input[type=checkbox]")[0].element as HTMLInputElement).checked).toBe(true);
  });
});
