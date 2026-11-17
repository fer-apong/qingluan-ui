import { afterEach, describe, expect, it } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import UiDescList from "../components/UiDescList.vue";
import UiProgress from "../components/UiProgress.vue";
import type { DescItem } from "../components/UiDescList.vue";

/* ============================================================
   描述列表 / 进度条
   ------------------------------------------------------------
   两个组件的价值都不在样式（CSS 早就有），在它们接手的那几件事：

     描述列表  <dl> 的语义结构、「字段存在但值为空」的处理、
               一个标签配多个取值时的分组
     进度条    aria-valuenow（手写几乎一定漏）、不确定态与 0 的区别、
               越界值的钳制

   ⚠️ 只断言结构与语义，不断言像素 —— happy-dom 没有真实布局。
   ============================================================ */

const mounted: VueWrapper[] = [];
function track<T extends VueWrapper>(w: T): T {
  mounted.push(w);
  return w;
}

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = "";
});

const fields: DescItem[] = [
  { label: "订单号", value: "A-20482" },
  { label: "金额", value: "¥ 12,480.00" },
];

/* ---------- 描述列表：语义 ---------- */

describe("UiDescList 语义", () => {
  it("用 dl / dt / dd，不是 ul / li", () => {
    const w = track(mount(UiDescList, { props: { items: fields } }));
    expect(w.element.tagName).toBe("DL");
    expect(w.findAll("dt").length).toBe(2);
    expect(w.findAll("dd").length).toBe(2);
    expect(w.find("ul").exists()).toBe(false);
    expect(w.find("li").exists()).toBe(false);
  });

  it("每对 dt/dd 包在 .desc-list__row 里", () => {
    const w = track(mount(UiDescList, { props: { items: fields } }));
    const rows = w.findAll(".desc-list__row");
    expect(rows.length).toBe(2);
    for (const row of rows) {
      expect(row.find("dt.desc-list__term").exists()).toBe(true);
      expect(row.find("dd.desc-list__detail").exists()).toBe(true);
    }
  });

  it("标签与取值的文字按顺序对上", () => {
    const w = track(mount(UiDescList, { props: { items: fields } }));
    const terms = w.findAll("dt").map((n) => n.text());
    const details = w.findAll("dd").map((n) => n.text());
    expect(terms).toEqual(["订单号", "金额"]);
    expect(details).toEqual(["A-20482", "¥ 12,480.00"]);
  });

  it("label 为空或纯空白的行被跳过（那是笔误，不是数据）", () => {
    const w = track(
      mount(UiDescList, {
        props: {
          items: [
            { label: "有效", value: "1" },
            { label: "", value: "2" },
            { label: "   ", value: "3" },
          ],
        },
      }),
    );
    expect(w.findAll("dt").length).toBe(1);
  });
});

/* ---------- 描述列表：空值 ---------- */

describe("UiDescList 空值", () => {
  it("null / undefined / 空串都显示占位符，而不是留白", () => {
    const w = track(
      mount(UiDescList, {
        props: {
          items: [
            { label: "空串", value: "" },
            { label: "null", value: null },
            { label: "未传" },
          ],
        },
      }),
    );
    const empties = w.findAll(".desc-list__empty");
    expect(empties.length).toBe(3);
    /* 默认占位是破折号 */
    for (const e of empties) expect(e.text()).toBe("—");
  });

  it("值为 0 不算空 —— 它是真实的取值", () => {
    const w = track(
      mount(UiDescList, { props: { items: [{ label: "数量", value: 0 }] } }),
    );
    expect(w.find(".desc-list__empty").exists()).toBe(false);
    expect(w.find("dd").text()).toBe("0");
  });

  it("emptyText 可覆盖占位符", () => {
    const w = track(
      mount(UiDescList, {
        props: { items: [{ label: "x", value: null }], emptyText: "未填写" },
      }),
    );
    expect(w.find(".desc-list__empty").text()).toBe("未填写");
  });

  it("值为「无」时按有值处理（那是人写的内容）", () => {
    const w = track(
      mount(UiDescList, { props: { items: [{ label: "工单", value: "无" }] } }),
    );
    expect(w.find(".desc-list__empty").exists()).toBe(false);
    expect(w.find("dd").text()).toBe("无");
  });
});

/* ---------- 描述列表：插槽 ---------- */

describe("UiDescList 插槽", () => {
  it("#value 拿到 row 与 index，可覆盖右侧内容", () => {
    const w = track(
      mount(UiDescList, {
        props: { items: fields },
        slots: {
          value: `<template #value="{ row, index }">
            <b class="probe">{{ index }}:{{ row.label }}={{ row.value }}</b>
          </template>`,
        },
      }),
    );
    const probes = w.findAll(".probe").map((n) => n.text());
    expect(probes).toEqual(["0:订单号=A-20482", "1:金额=¥ 12,480.00"]);
    /* 覆盖之后不该再有默认的空值占位 */
    expect(w.find(".desc-list__empty").exists()).toBe(false);
  });

  it("默认插槽：自己写 dt/dd，组件不渲染 items", () => {
    const w = track(
      mount(UiDescList, {
        props: { items: fields },
        slots: {
          default: `
            <div class="desc-list__row">
              <dt class="desc-list__term">电话</dt>
              <dd class="desc-list__detail">0755-8888 0000</dd>
              <dd class="desc-list__detail">400-800-1234</dd>
            </div>`,
        },
      }),
    );
    /* 插槽优先：items 里那两项不该出现 */
    expect(w.findAll("dt").length).toBe(1);
    expect(w.findAll("dd").length).toBe(2);
    expect(w.text()).not.toContain("订单号");
    /* 一个 dt 配两个 dd 是合法的 HTML，组件不拦 */
    expect(w.findAll("dd").length).toBeGreaterThan(w.findAll("dt").length);
  });
});

/* ---------- 描述列表：堆叠 ---------- */

describe("UiDescList 堆叠", () => {
  it("默认不强制堆叠", () => {
    const w = track(mount(UiDescList, { props: { items: fields } }));
    expect(w.classes()).not.toContain("desc-list--stack");
  });

  it("stacked 加上修饰类", () => {
    const w = track(
      mount(UiDescList, { props: { items: fields, stacked: true } }),
    );
    expect(w.classes()).toContain("desc-list--stack");
  });
});

/* ---------- 进度条：确定态 ---------- */

describe("UiProgress 确定态", () => {
  it("有 role=progressbar 与完整的 aria-value*", () => {
    const w = track(mount(UiProgress, { props: { value: 62, label: "上传中" } }));
    const el = w.find('[role="progressbar"]');
    expect(el.exists()).toBe(true);
    expect(el.attributes("aria-valuemin")).toBe("0");
    expect(el.attributes("aria-valuemax")).toBe("100");
    expect(el.attributes("aria-valuenow")).toBe("62");
    expect(el.attributes("aria-label")).toBe("上传中");
  });

  it("宽度走 --pct，不写死内联 width", () => {
    const w = track(mount(UiProgress, { props: { value: 62 } }));
    const bar = w.find(".progress__bar");
    /* style 里是自定义属性而不是 width —— CSP 下内联 width 会被拦 */
    expect(bar.attributes("style")).toContain("--pct: 62%");
    expect(bar.attributes("style")).not.toContain("width:");
  });

  it("value=0 是确定进度，不是不确定态", () => {
    const w = track(mount(UiProgress, { props: { value: 0 } }));
    expect(w.find(".progress--indeterminate").exists()).toBe(false);
    expect(w.find('[role="progressbar"]').attributes("aria-valuenow")).toBe("0");
  });

  it("max 不是 100 时按步数读，读屏念「3 / 5」", () => {
    const w = track(mount(UiProgress, { props: { value: 3, max: 5 } }));
    const el = w.find('[role="progressbar"]');
    expect(el.attributes("aria-valuemax")).toBe("5");
    expect(el.attributes("aria-valuenow")).toBe("3");
    expect(el.attributes("aria-valuetext")).toBe("3 / 5");
  });

  it("text 覆盖读屏读数", () => {
    const w = track(
      mount(UiProgress, { props: { value: 3, max: 5, text: "已完成 3 / 5 项" } }),
    );
    expect(w.find('[role="progressbar"]').attributes("aria-valuetext")).toBe(
      "已完成 3 / 5 项",
    );
  });

  it("越界值被钳住，宽度与读数一致", () => {
    const over = track(mount(UiProgress, { props: { value: 150 } }));
    expect(over.find('[role="progressbar"]').attributes("aria-valuenow")).toBe("100");
    expect(over.find(".progress__bar").attributes("style")).toContain("--pct: 100%");

    const under = track(mount(UiProgress, { props: { value: -20 } }));
    expect(under.find('[role="progressbar"]').attributes("aria-valuenow")).toBe("0");
  });

  it("max 传 0 时退回 100，不会除以零", () => {
    const w = track(mount(UiProgress, { props: { value: 50, max: 0 } }));
    expect(w.find('[role="progressbar"]').attributes("aria-valuemax")).toBe("0");
    /* 钳制用 100 兜底，所以 50/100 = 50% */
    expect(w.find(".progress__bar").attributes("style")).toContain("--pct: 50%");
  });
});

/* ---------- 进度条：不确定态 ---------- */

describe("UiProgress 不确定态", () => {
  it("不传 value 时加 indeterminate 类，且省略 aria-valuenow", () => {
    const w = track(mount(UiProgress, { props: {} }));
    expect(w.find(".progress--indeterminate").exists()).toBe(true);
    const el = w.find('[role="progressbar"]');
    /* ARIA 表达「不知道进度」的方式就是省略 valuenow */
    expect(el.attributes("aria-valuenow")).toBeUndefined();
    expect(el.attributes("aria-valuemax")).toBeUndefined();
    expect(el.attributes("aria-valuemin")).toBeUndefined();
    /* role 仍然保留 */
    expect(el.attributes("role")).toBe("progressbar");
  });

  it("不确定态不写 --pct（宽度由 CSS 的 40% 决定）", () => {
    const w = track(mount(UiProgress, { props: {} }));
    expect(w.find(".progress__bar").attributes("style")).toBeUndefined();
  });

  it("不确定态传 text 也不播报 —— 没有数值可读", () => {
    const w = track(mount(UiProgress, { props: { text: "正在连接" } }));
    expect(w.find('[role="progressbar"]').attributes("aria-valuetext")).toBeUndefined();
  });
});

/* ---------- 进度条：档位与色调 ---------- */

describe("UiProgress 档位与色调", () => {
  it("size 默认 sm，传 md 换成大档", () => {
    const small = track(mount(UiProgress, { props: { value: 10 } }));
    expect(small.classes()).toContain("progress--sm");

    const big = track(mount(UiProgress, { props: { value: 10, size: "md" } }));
    expect(big.classes()).toContain("progress--md");
  });

  it("tone=brand 不加修饰类（默认样式就是品牌色）", () => {
    const w = track(mount(UiProgress, { props: { value: 10, tone: "brand" } }));
    const bar = w.find(".progress__bar");
    expect(bar.classes()).not.toContain("progress__bar--success");
    expect(bar.classes()).not.toContain("progress__bar--error");
  });

  it("tone=success / error 加对应修饰类", () => {
    const ok = track(mount(UiProgress, { props: { value: 100, tone: "success" } }));
    expect(ok.find(".progress__bar").classes()).toContain("progress__bar--success");

    const bad = track(mount(UiProgress, { props: { value: 38, tone: "error" } }));
    expect(bad.find(".progress__bar").classes()).toContain("progress__bar--error");
  });

  it("到 100 也不会自动变成功色 —— 完成感由调用方表达", () => {
    const w = track(mount(UiProgress, { props: { value: 100 } }));
    expect(w.find(".progress__bar").classes()).not.toContain("progress__bar--success");
  });
});

/* ---------- 堆叠模式的间距方向（浏览器实测） ----------
   ⚠️ happy-dom 没有布局，量不到真实间距 —— 这一条只能验类名与结构，
      真实数值由 check:overflow 之外的人工实测覆盖（见 CHANGELOG-DEV）。
      这里守住的是「结构允许 CSS 把组内压紧、组间拉开」：
      组内是同一行里的 dt + dd，组间是相邻两个 .desc-list__row。
      一旦有人把每对 dt/dd 拆成两个 .desc-list__row，
      「组内紧、组间松」就再也画不出来了。 */
describe("UiDescList 堆叠的间距结构", () => {
  it("一组仍是同一个 .desc-list__row 里的 dt + dd", () => {
    const w = track(
      mount(UiDescList, { props: { items: fields, stacked: true } }),
    );
    const rows = w.findAll(".desc-list__row");
    expect(rows.length).toBe(2);
    for (const row of rows) {
      /* 同一行里恰好一个 dt 与一个 dd —— 这是「组内」的定义 */
      expect(row.findAll("dt").length).toBe(1);
      expect(row.findAll("dd").length).toBe(1);
    }
  });

  it("堆叠模式下标签仍带语义类（CSS 靠它压紧与加字重）", () => {
    const w = track(
      mount(UiDescList, { props: { items: fields, stacked: true } }),
    );
    expect(w.findAll(".desc-list__term").length).toBe(2);
    expect(w.findAll(".desc-list__detail").length).toBe(2);
  });
});
