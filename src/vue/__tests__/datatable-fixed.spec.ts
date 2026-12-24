import { afterEach, describe, expect, it, vi } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiDataTable from "../components/UiDataTable.vue";
import type { DataTableColumn } from "../components/table-context";

/* ============================================================
   UiDataTable 固定列（fixed: "left" | "right"）
   ---------------------------------------------------------
   守「不用真浏览器也能证明的部分」：class 归属、sticky 偏移量
   计算、dev 警告、勾选列联动。视觉（阴影、遮盖、滚动联动）
   由浏览器实测覆盖 —— happy-dom 没有布局。

   ⚠️ 表格只在 rows.length > 0 时渲染 .tablewrap > table，
      每个用例都要给 data。
   ============================================================ */

const mounted: VueWrapper[] = [];

function track<T extends VueWrapper>(wrapper: T): T {
  mounted.push(wrapper);
  return wrapper;
}

afterEach(() => {
  while (mounted.length > 0) mounted.pop()?.unmount();
  document.body.innerHTML = "";
});

const COLS: DataTableColumn[] = [
  { key: "name", label: "姓名", fixed: "left", width: "120px" },
  { key: "dept", label: "部门" },
  { key: "status", label: "状态" },
  { key: "actions", label: "操作", fixed: "right", width: "96px" },
];

const DATA = [
  { name: "张三", dept: "行政部", status: "在册" },
  { name: "李四", dept: "技术部", status: "停用" },
];

function mountTable(props: Record<string, unknown> = {}): VueWrapper {
  return track(
    mount(UiDataTable, {
      props: {
        caption: "测试表格",
        columns: COLS,
        data: DATA,
        responsive: "scroll",
        ...props,
      },
      attachTo: document.body,
    }),
  );
}

describe("UiDataTable 固定列", () => {
  it("有 fixed 列时表格带 table--fixed 类", () => {
    const wrapper = mountTable();
    expect(wrapper.find("table").classes()).toContain("table--fixed");
  });

  it("无 fixed 列时不带 table--fixed 类", () => {
    const noFixed = COLS.map(({ fixed: _fixed, ...rest }) => rest);
    const wrapper = mountTable({ columns: noFixed });
    expect(wrapper.find("table").classes()).not.toContain("table--fixed");
  });

  it("fixed-left 列的 th/td 带正确 class 与 sticky left 偏移", () => {
    const wrapper = mountTable();
    const headers = wrapper.findAll("thead th");
    // 第一列（跳过无勾选列）是 name —— fixed-left
    expect(headers[0].classes()).toContain("table__cell--fixed-left");
    expect(headers[0].attributes("style")).toContain("left: 0px");

    const cells = wrapper.findAll("tbody tr:first-child td");
    expect(cells[0].classes()).toContain("table__cell--fixed-left");
    expect(cells[0].attributes("style")).toContain("left: 0px");
  });

  it("fixed-right 列的 th/td 带正确 class 与 sticky right 偏移", () => {
    const wrapper = mountTable();
    const headers = wrapper.findAll("thead th");
    const last = headers[headers.length - 1];
    expect(last.classes()).toContain("table__cell--fixed-right");
    expect(last.attributes("style")).toContain("right: 0px");
  });

  it("无 fixed 的列不带 sticky class", () => {
    const wrapper = mountTable();
    const headers = wrapper.findAll("thead th");
    // 第二列（dept）没有 fixed
    expect(headers[1].classes()).not.toContain("table__cell--fixed-left");
    expect(headers[1].classes()).not.toContain("table__cell--fixed-right");
  });

  it("多列 fixed-left 时偏移量累加（第二列 left = 第一列宽）", () => {
    const cols: DataTableColumn[] = [
      { key: "a", label: "A", fixed: "left", width: "80px" },
      { key: "b", label: "B", fixed: "left", width: "100px" },
      { key: "c", label: "C" },
    ];
    const wrapper = mountTable({ columns: cols });
    const headers = wrapper.findAll("thead th");
    expect(headers[0].attributes("style")).toContain("left: 0px");
    expect(headers[1].attributes("style")).toContain("left: 80px");
  });

  it("fixed 列缺 width 时 dev 模式 warn", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const cols: DataTableColumn[] = [
      { key: "name", label: "姓名", fixed: "left" }, // 缺 width
      { key: "status", label: "状态" },
    ];
    mountTable({ columns: cols });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("fixed"));
    warn.mockRestore();
  });

  it("selectable + fixed 时勾选列也带 fixed-left class", () => {
    const wrapper = mountTable({ selectable: true, rowKey: "name" });
    const headers = wrapper.findAll("thead th");
    // 勾选列是第一个 th
    expect(headers[0].classes()).toContain("table__cell--fixed-left");
    // name 列的 left 偏移 = 勾选列宽度 40px
    expect(headers[1].attributes("style")).toContain("left: 40px");
  });

  it("selectable 无 fixed 时勾选列不带 sticky class", () => {
    const noFixed = COLS.map(({ fixed: _fixed, ...rest }) => rest);
    const wrapper = mountTable({ columns: noFixed, selectable: true, rowKey: "name" });
    const headers = wrapper.findAll("thead th");
    expect(headers[0].classes()).not.toContain("table__cell--fixed-left");
  });
});
