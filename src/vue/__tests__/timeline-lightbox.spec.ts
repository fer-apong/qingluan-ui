import { afterEach, describe, expect, it } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import { nextTick } from "vue";
import UiTimeline from "../components/UiTimeline.vue";
import UiLightbox from "../components/UiLightbox.vue";
import UiSteps from "../components/UiSteps.vue";
import type { TimelineItem } from "../components/UiTimeline.vue";

/* ============================================================
   时间线 / 灯箱 / 步骤条纵向
   ------------------------------------------------------------
   三组都验证「结构 + 语义」，不断言像素 —— happy-dom 没有布局。
   真实几何（图片比例、滚动条、backdrop 亮度）由浏览器实测覆盖，
   数值记在 docs-dev/CHANGELOG-DEV.md。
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

const base: TimelineItem[] = [
  { id: 1, time: "2026-11-17", title: "第一条" },
  { id: 2, time: "2026-11-16", title: "第二条" },
  { id: 3, time: "2026-11-15", title: "第三条" },
];

const img = (n: string) => ({ src: `/img/${n}.svg`, alt: n });

/* ---------- 时间线：结构 ---------- */

describe("UiTimeline 结构", () => {
  it("用 ol / li，不是 div 堆", () => {
    /* ⚠️ 根是 fragment（ol + 灯箱），所以查 ol 而不是 w.element。
       灯箱 Teleport 到 body，不影响这里。 */
    const w = track(mount(UiTimeline, { props: { items: base } }));
    const ol = w.find("ol.timeline");
    expect(ol.exists()).toBe(true);
    expect(ol.findAll("li").length).toBe(3);
  });

  it("每条都有轴线与圆点", () => {
    const w = track(mount(UiTimeline, { props: { items: base } }));
    for (const item of w.findAll("li")) {
      expect(item.find(".timeline__axis").exists()).toBe(true);
      expect(item.find(".timeline__dot").exists()).toBe(true);
    }
  });

  it("时间 / 标题 / 正文按有无值渲染", () => {
    const w = track(
      mount(UiTimeline, {
        props: {
          items: [
            { id: 1, time: "T", title: "标题", desc: "正文" },
            { id: 2, title: "只有标题" },
            { id: 3 },
          ],
        },
      }),
    );
    const items = w.findAll("li");
    expect(items[0]!.find(".timeline__time").exists()).toBe(true);
    expect(items[0]!.find(".timeline__desc").exists()).toBe(true);
    /* 第二条没有 time / desc：整块不渲染，不是空 <p> */
    expect(items[1]!.find(".timeline__time").exists()).toBe(false);
    expect(items[1]!.find(".timeline__desc").exists()).toBe(false);
    /* 第三条什么都没有，但轴与圆点仍在 */
    expect(items[2]!.find(".timeline__dot").exists()).toBe(true);
  });

  it("空数组不渲染", () => {
    const w = mount(UiTimeline, { props: { items: [] } });
    expect(w.find("ol").exists()).toBe(false);
  });
});

/* ---------- 时间线：order ---------- */

describe("UiTimeline 顺序", () => {
  it("asc 保持数组顺序", () => {
    const w = track(mount(UiTimeline, { props: { items: base, order: "asc" } }));
    const titles = w.findAll(".timeline__title").map((n) => n.text());
    expect(titles).toEqual(["第一条", "第二条", "第三条"]);
  });

  it("desc 反转显示顺序", () => {
    const w = track(mount(UiTimeline, { props: { items: base, order: "desc" } }));
    const titles = w.findAll(".timeline__title").map((n) => n.text());
    expect(titles).toEqual(["第三条", "第二条", "第一条"]);
  });

  /* ⚠️ 这一条是关键：序号按**数据顺序**分配，不随 order 反转。
     index 表达「这是流程的第几步」，是数据事实，不是视觉位置。 */
  it("desc 时序号仍按数据顺序（不跟着反转）", () => {
    const items: TimelineItem[] = [
      { id: 1, title: "A", index: true },
      { id: 2, title: "B", index: true },
      { id: 3, title: "C", index: true },
    ];
    const w = track(mount(UiTimeline, { props: { items, order: "desc" } }));
    const rows = w.findAll("li").map((li) => ({
      title: li.find(".timeline__title").text(),
      dot: li.find(".timeline__dot").text(),
    }));
    /* 视觉顺序 C B A，但 C 的序号仍是 3 */
    expect(rows.map((r) => r.title)).toEqual(["C", "B", "A"]);
    expect(rows.map((r) => r.dot)).toEqual(["3", "2", "1"]);
  });

  it("icon 与 index 同时给时图标优先", () => {
    const w = track(
      mount(UiTimeline, {
        props: { items: [{ id: 1, title: "x", index: true, icon: "check" }] },
      }),
    );
    const dot = w.find(".timeline__dot");
    expect(dot.find(".icon").exists()).toBe(true);
    expect(dot.text()).toBe("");
  });

  it("只有 index 时圆点显示数字", () => {
    const w = track(
      mount(UiTimeline, { props: { items: [{ id: 1, index: true }, { id: 2, index: true }] } }),
    );
    expect(w.findAll(".timeline__dot").map((n) => n.text())).toEqual(["1", "2"]);
  });
});

/* ---------- 时间线：pending ---------- */

describe("UiTimeline pending", () => {
  it("末尾多一个节点", () => {
    const w = track(mount(UiTimeline, { props: { items: base, pending: true } }));
    expect(w.findAll("li").length).toBe(4);
    expect(w.find(".timeline__item--pending").exists()).toBe(true);
  });

  it("pending 节点有 aria-live 与文字", () => {
    const w = track(
      mount(UiTimeline, { props: { items: base, pending: true, pendingText: "正在加载" } }),
    );
    const p = w.find(".timeline__pending-text");
    expect(p.attributes("aria-live")).toBe("polite");
    expect(p.text()).toBe("正在加载");
  });

  it("desc 时 pending 仍在视觉末尾", () => {
    const w = track(
      mount(UiTimeline, { props: { items: base, order: "desc", pending: true } }),
    );
    const items = w.findAll("li");
    expect(items[items.length - 1]!.classes()).toContain("timeline__item--pending");
  });
});

/* ---------- 时间线：方向与无障碍 ---------- */

describe("UiTimeline 方向", () => {
  it("纵向不加 tabindex（页面本身纵向滚动）", () => {
    const w = track(mount(UiTimeline, { props: { items: base } }));
    expect(w.find("ol").attributes("tabindex")).toBeUndefined();
    expect(w.find("ol").attributes("role")).toBeUndefined();
  });

  /* ⚠️ 横向必须可聚焦 —— 滚动是看到后面几项的唯一方式。
     与 .tablewrap 同一条硬规则。 */
  it("横向加 tabindex=0 与 role=region", () => {
    const w = track(
      mount(UiTimeline, { props: { items: base, direction: "horizontal" } }),
    );
    expect(w.find("ol").attributes("tabindex")).toBe("0");
    expect(w.find("ol").attributes("role")).toBe("region");
  });
});

/* ---------- 时间线：图片 ---------- */

describe("UiTimeline 图片", () => {
  it("1 / 2 / 3 / 4 张都能渲染", () => {
    for (const n of [1, 2, 3, 4]) {
      const w = track(
        mount(UiTimeline, {
          props: {
            items: [{ id: 1, images: [img("a"), img("b"), img("c"), img("d")].slice(0, n) }],
          },
        }),
      );
      expect(w.findAll(".timeline__image").length, `${n} 张`).toBe(n);
      expect(w.find(`.timeline__images--${n}`).exists()).toBe(true);
    }
  });

  /* ⚠️ 超过 4 张截断 —— 不画「+N」遮罩（那会变成看着可点、点了没反应） */
  it("超过 4 张截断到 4", () => {
    const many = Array.from({ length: 7 }, (_, i) => img(`g${i}`));
    const w = track(
      mount(UiTimeline, { props: { items: [{ id: 1, images: many }] } }),
    );
    expect(w.findAll(".timeline__image").length).toBe(4);
  });

  it("图片有 alt 与 loading=lazy", () => {
    const w = track(
      mount(UiTimeline, { props: { items: [{ id: 1, images: [img("x")] }] } }),
    );
    const el = w.find(".timeline__image");
    expect(el.attributes("alt")).toBe("x");
    expect(el.attributes("loading")).toBe("lazy");
  });

  /* ⚠️ preview: false 时按钮**不能** disabled —— 它还要发 image-preview。
     曾经的实现给了 disabled，事件永远发不出来（disabled 的按钮收不到
     click），而文档写着「无论 preview 真假都发事件」。 */
  it("preview=false 时按钮仍可点，但不挂灯箱", () => {
    const w = track(
      mount(UiTimeline, { props: { items: [{ id: 1, images: [img("x")] }], preview: false } }),
    );
    expect(w.find(".timeline__image-btn").attributes("disabled")).toBeUndefined();
    /* 不挂灯箱 */
    expect(w.findComponent(UiLightbox).exists()).toBe(false);
  });

  it("preview=false 点图能发出 image-preview", async () => {
    const w = track(
      mount(UiTimeline, {
        props: { items: [{ id: 1, images: [img("x")] }], preview: false },
        attachTo: document.body,
      }),
    );
    await w.find(".timeline__image-btn").trigger("click");
    expect(w.emitted("image-preview")?.[0]?.[1]).toBe(0);
  });

  it("点图打开灯箱，画廊是这一条记录的图", async () => {
    const w = track(
      mount(UiTimeline, {
        props: {
          items: [
            { id: 1, images: [img("a1"), img("a2")] },
            { id: 2, images: [img("b1")] },
          ],
        },
        attachTo: document.body,
      }),
    );
    await w.findAll(".timeline__image-btn")[1]!.trigger("click");
    await nextTick();

    const lb = w.findComponent(UiLightbox);
    expect(lb.props("open")).toBe(true);
    /* 画廊只有第一条的两个，不是整条时间线的三个 */
    expect((lb.props("images") as { src: string }[]).length).toBe(2);
    expect(lb.props("index")).toBe(1);
  });

  it("点图发 image-preview", async () => {
    const w = track(
      mount(UiTimeline, {
        props: { items: [{ id: 1, images: [img("x")] }] },
        attachTo: document.body,
      }),
    );
    await w.find(".timeline__image-btn").trigger("click");
    expect(w.emitted("image-preview")?.[0]?.[1]).toBe(0);
  });
});

/* ---------- 时间线：字段 ---------- */

describe("UiTimeline 字段", () => {
  it("meta 渲染成 dl/dt/dd", () => {
    const w = track(
      mount(UiTimeline, {
        props: { items: [{ id: 1, meta: [{ label: "IP", value: "1.2.3.4" }] }] },
      }),
    );
    expect(w.find(".timeline__meta").element.tagName).toBe("DL");
    expect(w.find(".timeline__meta-label").text()).toBe("IP");
    expect(w.find(".timeline__meta-value").text()).toBe("1.2.3.4");
  });

  it("author 有 avatar 时渲染 UiAvatar", () => {
    const w = track(
      mount(UiTimeline, {
        props: { items: [{ id: 1, author: { name: "张三", avatar: "/a.png" } }] },
      }),
    );
    expect(w.find(".avatar").exists()).toBe(true);
  });

  it("actions 有 href 时是链接，没有时是 role=button", () => {
    const w = track(
      mount(UiTimeline, {
        props: {
          items: [
            {
              id: 1,
              actions: [{ label: "详情", href: "/d" }, { label: "处理" }],
            },
          ],
        },
      }),
    );
    const acts = w.findAll(".timeline__action");
    expect(acts[0]!.attributes("href")).toBe("/d");
    expect(acts[1]!.attributes("role")).toBe("button");
    expect(acts[1]!.attributes("tabindex")).toBe("0");
  });

  it("tone 只加在圆点上，不加在整条上", () => {
    const w = track(
      mount(UiTimeline, { props: { items: [{ id: 1, tone: "error" }] } }),
    );
    expect(w.find(".timeline__dot").classes()).toContain("timeline__dot--error");
    expect(w.find("li").classes().join(" ")).not.toContain("item--error");
  });
});

/* ---------- 时间线：#item 插槽 ---------- */

describe("UiTimeline #item 插槽", () => {
  it("整项接管，默认字段不再渲染", () => {
    const w = track(
      mount(UiTimeline, {
        props: { items: [{ id: 1, time: "T", title: "原标题", desc: "原正文" }] },
        slots: {
          item: `<template #item="{ item, index, last }">
            <p class="probe">{{ index }}:{{ item.title }}:{{ last }}</p>
          </template>`,
        },
      }),
    );
    expect(w.find(".probe").text()).toBe("0:原标题:true");
    expect(w.find(".timeline__title").exists()).toBe(false);
    /* 轴与圆点仍由组件负责 */
    expect(w.find(".timeline__dot").exists()).toBe(true);
  });
});

/* ---------- 灯箱 ---------- */

/* ⚠️ 灯箱 Teleport 到 body，wrapper.find() 只能看到 teleport 占位注释 ——
   所有断言都从 document 查。这与 toast.spec.ts 同一套写法。 */
describe("UiLightbox", () => {
  const images = [
    { src: "/1.jpg", alt: "一" },
    { src: "/2.jpg", alt: "二" },
    { src: "/3.jpg", alt: "三" },
  ];

  const lbEl = (): HTMLElement => {
    const el = document.body.querySelector<HTMLElement>("dialog.lightbox");
    if (!el) throw new Error("找不到灯箱");
    return el;
  };

  const mountLb = (props: Record<string, unknown>) =>
    track(mount(UiLightbox, { props, attachTo: document.body }));

  it("打开时 dialog 带 open", async () => {
    mountLb({ images, open: true });
    await nextTick();
    await nextTick();
    expect(lbEl().hasAttribute("open")).toBe(true);
  });

  it("多图显示计数与左右箭头", async () => {
    mountLb({ images, open: true });
    await nextTick();
    expect(lbEl().querySelector(".lightbox__count")?.textContent?.trim()).toBe("1 / 3");
    expect(lbEl().querySelectorAll(".lightbox__nav").length).toBe(2);
  });

  /* ⚠️ 单图不显示「1 / 1」，也不显示箭头 —— 不能点的箭头比没有更糟 */
  it("单图不显示计数与箭头", async () => {
    mountLb({ images: [images[0]!], open: true });
    await nextTick();
    expect(lbEl().querySelector(".lightbox__count")?.textContent?.trim()).toBe("");
    expect(lbEl().querySelectorAll(".lightbox__nav").length).toBe(0);
  });

  it("点右箭头切到下一张，循环回到第一张", async () => {
    const w = mountLb({ images, open: true, index: 2 });
    await nextTick();
    const navs = lbEl().querySelectorAll<HTMLElement>(".lightbox__nav");
    navs[1]!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(w.emitted("update:index")?.[0]).toEqual([0]);
  });

  it("index 越界被钳住", async () => {
    mountLb({ images, open: true, index: 99 });
    await nextTick();
    expect(lbEl().querySelector(".lightbox__count")?.textContent?.trim()).toBe("3 / 3");
  });

  it("caption 优先于 alt", async () => {
    mountLb({ images: [{ src: "/1.jpg", alt: "替代", caption: "说明" }], open: true });
    await nextTick();
    expect(lbEl().querySelector(".lightbox__caption")?.textContent?.trim()).toBe("说明");
  });

  /* ⚠️ 图片本来就完整显示时不该可切 —— 点了尺寸不会变，却会触发一次
     布局重算（实测跳 216px：从垂直居中变成顶对齐）。happy-dom 没有
     真实尺寸，所以这里只验「初始 canToggle 为 false」这条：
     measure 拿不到 naturalWidth 时必须是不可切，而不是默认可切。 */
  it("初始状态下不可切（还没量到尺寸）", async () => {
    mountLb({ images, open: true });
    await nextTick();
    const el = lbEl();
    const img = el.querySelector(".lightbox__img");
    expect(img?.classList.contains("lightbox__img--interactive")).toBe(false);
    const btn = [...el.querySelectorAll(".lightbox__btn")].find((b) =>
      /原尺寸|Actual/.test(b.textContent ?? ""),
    );
    expect((btn as HTMLButtonElement | undefined)?.disabled).toBe(true);
  });

  /* ⚠️ close 事件曾经「文档里有、实现从不发」——
     它应该等到退场动画走完才发，与 update:open 的时机不同。
     这一条守的是「事件真的存在且带正确时机」。 */
  it("关闭时发 update:open，动画结束后发 close", async () => {
    const w = mountLb({ images, open: true });
    await nextTick();
    await nextTick();

    /* 点关闭按钮 —— 工具条里第二个（第一个是「原尺寸」） */
    const tools = lbEl().querySelectorAll<HTMLElement>(".lightbox__tools .lightbox__btn");
    expect(tools.length).toBe(2);
    tools[1]!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();

    /* ⚠️ 两个事件都在 requestClose 的 setTimeout 里（等退场动画），
       所以这里等一小段再断言。happy-dom 里 getComputedStyle 读不到
       CSS 变量，等 0ms 的定时器即可 —— 但仍要给 setTimeout 一次机会。 */
    await new Promise((r) => setTimeout(r, 400));
    expect(w.emitted("update:open")?.[0]).toEqual([false]);
    expect(w.emitted("close")).toHaveLength(1);
    /* 顺序：先 update:open 再 close */
    expect(w.emitted("update:open")).toHaveLength(1);
  });

  it("点图片本身不关闭灯箱", async () => {
    const w = mountLb({ images, open: true });
    await nextTick();
    lbEl().querySelector(".lightbox__img")!.dispatchEvent(
      new MouseEvent("click", { bubbles: true }),
    );
    await nextTick();
    expect(w.emitted("update:open")).toBeUndefined();
  });
});

/* ---------- 步骤条纵向 ---------- */

describe("UiSteps direction=vertical", () => {
  const steps = [
    { id: "a", label: "甲" },
    { id: "b", label: "乙" },
    { id: "c", label: "丙" },
  ];

  it("默认不加纵向类", () => {
    const w = track(mount(UiSteps, { props: { items: steps } }));
    expect(w.classes()).not.toContain("steps--vertical");
  });

  it("vertical 加类", () => {
    const w = track(
      mount(UiSteps, { props: { items: steps, direction: "vertical" } }),
    );
    expect(w.classes()).toContain("steps--vertical");
  });

  it("纵向仍保留三态与 aria-current", () => {
    const w = track(
      mount(UiSteps, { props: { items: steps, active: 1, direction: "vertical" } }),
    );
    const items = w.findAll("li");
    expect(items[0]!.classes()).toContain("steps__item--done");
    expect(items[1]!.classes()).toContain("steps__item--active");
    expect(items[1]!.attributes("aria-current")).toBe("step");
  });
});
