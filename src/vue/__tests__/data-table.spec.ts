import { afterEach, describe, expect, it } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import { h, ref } from "vue";
import UiDataTable from "../components/UiDataTable.vue";

/* ============================================================
   UiDataTable
   ------------------------------------------------------------
   数据驱动表格的三条命脉，每条都测：

     · 结构生成 —— th/td、data-label、scope 由 columns 生成，
       这是它存在的理由（手写表漏一格卡片里就少一行标签）
     · 客户端流水线 —— 排序翻转、分页切片、页码钳制
     · 行选择 —— 键来自 row-key 字段，勾选与流水线互不干扰
   ============================================================ */

const mounted: VueWrapper[] = [];

function track<T extends VueWrapper>(w: T): T {
  mounted.push(w);
  return w;
}

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
});

const columns = [
  { key: "name", label: "名称" },
  { key: "score", label: "分数", align: "right" as const, sortable: true },
  { key: "status", label: "状态" },
];

const rows = [
  { id: "r1", name: "甲", score: 82, status: "通过" },
  { id: "r2", name: "乙", score: 95, status: "待审" },
  { id: "r3", name: "丙", score: 74, status: "通过" },
];

function mountTable(extra: Record<string, unknown> = {}, slotData: Record<string, unknown>[] = rows) {
  return track(
    mount(UiDataTable, {
      props: { caption: "考核结果", columns, data: slotData, ...extra },
    }),
  );
}

describe("结构生成", () => {
  it("列头与单元格由 columns / data 生成，data-label 来自列名", () => {
    const w = mountTable();
    const heads = w.findAll("thead th").map((t) => t.text());
    // 可排序列的表头带排序图标（svg 不进文本），列头文字干净
    expect(heads).toEqual(["名称", "分数", "状态"]);
    const firstRowCells = w.findAll("tbody tr")[0].findAll("td");
    expect(firstRowCells.map((c) => c.attributes("data-label"))).toEqual(["名称", "分数", "状态"]);
    expect(firstRowCells.map((c) => c.text())).toEqual(["甲", "82", "通过"]);
  });

  it("单元格插槽可定制异形格，默认仍渲染原始值", () => {
    const w = track(
      mount(UiDataTable, {
        props: { caption: "t", columns, data: rows, rowKey: "id" },
        slots: { "cell-status": ({ row }: { row: Record<string, unknown> }) => h("b", null, String(row.status)) },
      }),
    );
    expect(w.findAll("tbody tr")[0].findAll("td")[2].find("b").exists()).toBe(true);
  });

  it("数据为空时渲染空状态", () => {
    const w = mountTable({}, []);
    expect(w.find("table").exists()).toBe(false);
    expect(w.text()).toContain("暂无数据");
  });

  it("th 带 scope=col，滚动容器带三件套", () => {
    const w = mountTable();
    expect(w.findAll("thead th").every((t) => t.attributes("scope") === "col")).toBe(true);
    expect(w.get(".tablewrap").attributes("tabindex")).toBe("0");
    expect(w.get(".tablewrap").attributes("aria-label")).toBe("考核结果");
  });
});

describe("客户端排序", () => {
  it("点可排序列：升序 → 降序翻转，th 带 aria-sort", async () => {
    const w = mountTable();
    const sortBtn = () => w.get("thead button");
    await sortBtn().trigger("click");
    expect(w.get("thead th:nth-child(2)").attributes("aria-sort")).toBe("ascending");
    expect(w.findAll("tbody tr")[0].findAll("td")[1].text()).toBe("74");

    await sortBtn().trigger("click");
    expect(w.get("thead th:nth-child(2)").attributes("aria-sort")).toBe("descending");
    expect(w.findAll("tbody tr")[0].findAll("td")[1].text()).toBe("95");
    expect(w.emitted("sort-change")?.at(-1)).toEqual([{ key: "score", order: "desc" }]);
  });

  it("不可排序的列没有按钮", () => {
    const w = mountTable();
    expect(w.findAll("thead th")[0].find("button").exists()).toBe(false);
  });

  it("排序图标随状态切换：激活列挂 table-sort--active", async () => {
    const w = mountTable();
    const btn = () => w.get("thead button");
    expect(btn().classes()).not.toContain("table-sort--active");
    expect(btn().find(".table-sort__mark").exists()).toBe(true);

    await btn().trigger("click");
    expect(btn().classes()).toContain("table-sort--active");
  });
});

describe("客户端分页", () => {
  it("传 page-size 后切片，翻页换内容", async () => {
    const w = mountTable({ pageSize: 2 });
    expect(w.findAll("tbody tr")).toHaveLength(2);
    const page2 = w.findAll(".pagination button").find((b) => b.text() === "2");
    await page2.trigger("click");
    expect(w.findAll("tbody tr")).toHaveLength(1);
    expect(w.findAll("tbody tr")[0].text()).toContain("丙");
  });

  it("每页条数选择器来自 pageSizes", () => {
    const w = mountTable({ pageSize: 2, pageSizes: [2, 10] });
    expect((w.get(".pagination__select").element as HTMLSelectElement).options.length).toBe(2);
  });

  it("不传 page-size 就不分页", () => {
    const w = mountTable();
    expect(w.findAll("tbody tr")).toHaveLength(3);
    expect(w.find(".pagination").exists()).toBe(false);
  });
});

describe("行选择", () => {
  it("勾选行的键来自 row-key 字段", async () => {
    const w = mountTable({ selectable: true, rowKey: "id", selectedKeys: [] });
    await w.findAll("tbody input[type=checkbox]")[1].setValue(true);
    expect(w.emitted("update:selectedKeys")?.at(-1)).toEqual([["r2"]]);
  });

  it("selectable 缺 row-key 时忽略行选择", () => {
    const w = mountTable({ selectable: true });
    expect(w.findAll("tbody input[type=checkbox]")).toHaveLength(0);
  });

  it("排序不丢勾选：键稳定，视图换了行不变", async () => {
    const keys = ref<string[]>(["r1"]);
    const w = track(
      mount({
        setup() {
          return () =>
            h(UiDataTable, {
              caption: "t",
              columns,
              data: rows,
              rowKey: "id",
              selectable: true,
              selectedKeys: keys.value,
              "onUpdate:selectedKeys": (v: string[]) => { keys.value = v; },
            });
        },
      }),
    );
    await w.get("thead button").trigger("click"); // 排序后行序变化
    const boxes = w.findAll("tbody input[type=checkbox]");
    const checked = [box(boxes, 0).checked, box(boxes, 1).checked, box(boxes, 2).checked];
    expect(checked.filter(Boolean)).toHaveLength(1); // 仍然只有一行勾着
  });
});

function box(list: ReturnType<VueWrapper["findAll"]>, i: number): HTMLInputElement {
  return list[i].element as HTMLInputElement;
}

describe("每页条数", () => {
  it("换条数立即生效并重置页码，不依赖父级回填", async () => {
    const w = mountTable({ pageSize: 2, pageSizes: [2, 5] });
    expect(w.findAll("tbody tr")).toHaveLength(2);

    const select = w.get(".pagination__select");
    await select.setValue("5");
    expect(w.findAll("tbody tr")).toHaveLength(3);
    expect((select.element as HTMLSelectElement).value).toBe("5");
    expect(w.emitted("update:pageSize")?.at(-1)).toEqual([5]);
    expect(w.emitted("update:page")?.at(-1)).toEqual([1]);
  });

  it("单页时分页脚仍在（每页条数选择器要可达）", () => {
    const w = mountTable({ pageSize: 5, pageSizes: [2, 5] });
    expect(w.findAll("tbody tr")).toHaveLength(3);
    expect(w.get(".pagination").exists()).toBe(true);
    expect((w.get(".pagination__select").element as HTMLSelectElement).value).toBe("5");
  });
});

describe("卡片模式全选工具条", () => {
  it("selectable 时渲染工具条（显隐交给 CSS 容器查询）", () => {
    const w = mountTable({ selectable: true, rowKey: "id" });
    const bar = w.get(".datatable__selectall");
    expect(bar.text()).toContain("全选本页");
    expect(bar.findAll("input[type=checkbox]")).toHaveLength(1);
  });

  it("非 selectable 没有工具条", () => {
    const w = mountTable();
    expect(w.find(".datatable__selectall").exists()).toBe(false);
  });

  it("点工具条全选 = 全部行键", async () => {
    const w = mountTable({ selectable: true, rowKey: "id", selectedKeys: [] });
    await w.get(".datatable__selectall input").setValue(true);
    expect(w.emitted("update:selectedKeys")?.at(-1)).toEqual([["r1", "r2", "r3"]]);
  });
});

/* ---------- 外框（framed） ---------- */

describe("外框 framed", () => {
  it("默认不带框类；framed 时根元素挂 datatable--framed", () => {
    const plain = mountTable();
    expect(plain.find(".datatable").classes()).not.toContain("datatable--framed");

    const framed = mountTable({ framed: true });
    expect(framed.find(".datatable").classes()).toContain("datatable--framed");
    /* 框画在滚动容器语义上，类挂在根、CSS 落到 .tablewrap ——
       结构断言只认根类，视觉归 happy-dom 之外的样式层 */
    expect(framed.find(".tablewrap").exists()).toBe(true);
  });
});

/* ---------- 工具栏 / 批量条插槽 ---------- */

describe("工具栏与批量条插槽", () => {
  it("给了 #toolbar / #bulk 就渲染，顺序在表格之前", () => {
    const w = track(
      mount(UiDataTable, {
        props: { caption: "t", columns, data: rows },
        slots: {
          toolbar: () => h("input", { placeholder: "搜索" }),
          bulk: () => h("span", null, "已选 2 人"),
        },
      }),
    );
    expect(w.get(".datatable__toolbar input").attributes("placeholder")).toBe("搜索");
    expect(w.get(".datatable__bulk").text()).toBe("已选 2 人");
    /* 容器顺序：toolbar → bulk → tablewrap（衔接间距归组件 CSS） */
    const children = w.get(".datatable").element.children;
    expect(children[0].className).toContain("datatable__toolbar");
    expect(children[1].className).toContain("datatable__bulk");
    expect(children[2].className).toContain("tablewrap");
  });

  it("没给插槽就不渲染容器（旧用法零回归，不出现空壳）", () => {
    const w = mountTable();
    expect(w.find(".datatable__toolbar").exists()).toBe(false);
    expect(w.find(".datatable__bulk").exists()).toBe(false);
  });

  it("空态下工具栏仍在——筛出空结果时搜索框是出口", () => {
    const w = track(
      mount(UiDataTable, {
        props: { caption: "t", columns, data: [] },
        slots: { toolbar: () => h("input") },
      }),
    );
    expect(w.find(".datatable__toolbar input").exists()).toBe(true);
    expect(w.text()).toContain("暂无数据");
  });
});
