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

  /* ---- 表宽三态合同：摊满 / 溢出 / 下限 ----
     width:100% 保宽屏摊满（余量按内容比例摊），min-width 下限撑出
     窄容器的横滚——分界线 = 容器 vs Σ列宽，无视口档位。下限经
     CSS 变量 --table-min-w 交给样式表 max() 合成；inline 一旦直写
     min-width 就会盖掉样式表的 100% 保底，宽屏挤在一边（真机实锤）。
     jsdom 没有布局，「摊满/溢出」的视觉由浏览器实测；这里守得住
     的是传递合同本身。 */
  it("下限走 CSS 变量：inline 供 --table-min-w = Σ列宽", () => {
    const wrapper = mountTable();
    const table = wrapper.find("table");
    /* COLS：name 120 + actions 96 = 216（无勾选列） */
    expect(table.attributes("style")).toContain("--table-min-w: 216px");
  });

  it("selectable 时下限含勾选列宽", () => {
    const wrapper = mountTable({ selectable: true, rowKey: "name" });
    /* 216 + 勾选列 40 = 256 */
    expect(wrapper.find("table").attributes("style")).toContain("--table-min-w: 256px");
  });

  it("inline 不直写 min-width——否则盖掉样式表 100% 保底", () => {
    const wrapper = mountTable({ selectable: true, rowKey: "name" });
    expect(wrapper.find("table").element.style.minWidth).toBe("");
  });

  it("样式表合同：.table--fixed = 摊满 + 变量下限合成", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    /* vitest 恒从仓库根起跑，cwd 相对定位比 import.meta.url 稳
       （变换后的模块 URL 非 file 协议，fileURLToPath 会拒） */
    const css = readFileSync(resolve("src/styles/components.css"), "utf8");
    const block = css.slice(css.indexOf(".table--fixed {"));
    expect(block).toContain("width: 100%");
    expect(block).toContain("min-width: max(100%, var(--table-min-w");
  });

  it("悬停同步合同：钉列 hover 底色用不透明 hover-solid（sticky 不许透底）", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    /* 半透明 --surface-hover 刷上 sticky 格会把滚过去的列文字透出来
       （2026-12-29 admin 真机实锚）。同步规则必须指向 --surface-hover-solid，
       且不得在钉列同步规则里引用半透明版。 */
    const css = readFileSync(resolve("src/styles/components.css"), "utf8");
    const rule = css.match(
      /\.table--fixed tbody tr:hover \.table__cell--fixed-left[^}]*}/,
    );
    expect(rule).not.toBeNull();
    expect(rule![0]).toContain("var(--surface-hover-solid)");
    expect(rule![0]).not.toContain("var(--surface-hover)");
    /* hl 同步同族：不透明 tint-2，色带在钉列处不断开 */
    const hlRule = css.match(
      /\.table--fixed tbody tr\.hl \.table__cell--fixed-left[^}]*}/,
    );
    expect(hlRule).not.toBeNull();
    expect(hlRule![0]).toContain("var(--surface-tint-2)");
  });

  /* ---- 窄容器钉列降级（pin）----
     pad 形态（参考站 shadcn-admin users 页实锚）：只钉勾选+姓名，
     序号/操作跟随滚动——双端钉会把中间滚动窗挤得只剩一条缝。
     机制：格子的宽与偏移走 CSS 变量（--cell-w/--cell-min-w/
     --cell-left/--cell-right），样式表按容器查询（<700px）裁决
     未 pin 固定列的退场——inline 直写会盖不住（v3.19.2 的
     --table-min-w 同构教训）。jsdom 无容器查询，这里守传递合同
     （data-pin 属性 + 变量名），退场视觉由浏览器实测。 */
  it("pin 默认 wide：格子不带 data-pin", () => {
    const wrapper = mountTable();
    const nameCell = wrapper.find("thead th:nth-child(2)");
    expect(nameCell.attributes("data-pin")).toBeUndefined();
  });

  it("pin always：格子带 data-pin=always（窄容器不退场）", () => {
    const cols: DataTableColumn[] = [
      { key: "name", label: "姓名", fixed: "left", width: "120px", pin: "always" },
      { key: "status", label: "状态" },
    ];
    const wrapper = mountTable({ columns: cols });
    /* 无勾选列：姓名列即第 1 格 */
    expect(wrapper.find("thead th:nth-child(1)").attributes("data-pin")).toBe("always");
    expect(wrapper.find("tbody td:nth-child(1)").attributes("data-pin")).toBe("always");
  });

  it("勾选列恒钉：data-pin=always 内置（pad 形态的身份锚）", () => {
    const wrapper = mountTable({ selectable: true, rowKey: "name" });
    expect(wrapper.find("thead th:nth-child(1)").attributes("data-pin")).toBe("always");
    expect(wrapper.find("tbody td:nth-child(1)").attributes("data-pin")).toBe("always");
  });

  it("固定列宽与偏移走 CSS 变量：inline 不落 width/min-width/left/right", () => {
    const wrapper = mountTable();
    /* 无勾选列：姓名列（fixed left 120px）即第 1 格 */
    const nameTh = wrapper.find("thead th:nth-child(1)");
    const style = nameTh.element.style;
    expect(style.getPropertyValue("--cell-w")).toBe("120px");
    expect(style.getPropertyValue("--cell-min-w")).toBe("120px");
    expect(style.getPropertyValue("--cell-left")).toBe("0px");
    /* 四个直写属性一个都不许在——inline 掌权会盖不住样式表状态机 */
    expect(style.width).toBe("");
    expect(style.minWidth).toBe("");
    expect(style.left).toBe("");
  });

  it("loading：表体换骨架行（列数随 columns、宽随 colStyle 变量）", () => {
    const wrapper = mountTable({ loading: true });
    const skelRows = wrapper.findAll("tbody tr");
    expect(skelRows.length).toBe(5);
    /* 每行格数 = 列数（4 列），格内是 .skeleton 块 */
    expect(skelRows[0]!.findAll(".skeleton").length).toBe(4);
    expect(wrapper.find("tbody .skeleton").classes()).toContain("table-skel");
  });

  it("loading=false（默认）：真数据行渲染、无骨架", () => {
    const wrapper = mountTable();
    expect(wrapper.findAll("tbody tr").length).toBe(2);
    expect(wrapper.find("tbody .skeleton").exists()).toBe(false);
  });

  it("样式表合同：窄容器退场 + 滚动提示视觉彻底退场", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const css = readFileSync(resolve("src/styles/components.css"), "utf8");
    /* 退场块：容器查询 + 未 pin 才退 */
    expect(css).toContain("@container (max-width: 699.9px)");
    expect(css).toContain('.table__cell--fixed-left:not([data-pin="always"])');
    /* 分界线不再恒显：1px 竖线只随余量类出现（否则宽屏无滚动
       也挂一条竖线，破坏视觉体系——用户走查实锚） */
    expect(css).not.toContain(
      ".table--fixed .table__cell--fixed-left:not(:last-child) {\n  box-shadow: inset -1px 0 0",
    );
    /* v3.19.7（79a1f4c）连余量柔影一并移除——用户裁定「不要任何
       视觉表达，列对齐本身已足够传达」。余量类在样式表里整体退场；
       此断言防视觉表达悄悄回流。（该笔提交漏同步本合同，红测
       3.20.0 补齐。） */
    expect(css).not.toContain(".datatable--overflow-right");
  });
});
