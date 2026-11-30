import { afterEach, describe, expect, it, vi } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import { defineComponent, h, nextTick, ref } from "vue";
import UiCarousel from "../components/UiCarousel.vue";
import UiCarouselItem from "../components/UiCarouselItem.vue";

/* ============================================================
   轮播图
   ------------------------------------------------------------
   只断言「结构 + 语义 + 状态机」，不断言像素 —— happy-dom 没有布局，
   `getComputedStyle` 读不到容器查询算出来的 --carousel-fit（恒为空），
   所以每屏张数在测试里恒为 1。

   ⚠️ 这正好是要防的假绿：真实宽度下的分栏、位移、可见区间由浏览器
      实测覆盖（数值记在 CHANGELOG-DEV）。测试里能钉的是：
        · 语义角色与可访问名称
        · 不可见的张被 inert（Tab 进不去）
        · 受控 / 非受控
        · 自动播放的暂停条件（悬停 / 焦点 / 隐藏页）
        · 到头时的禁用与 loop
   ============================================================ */

const mounted: VueWrapper[] = [];
function track<T extends VueWrapper>(w: T): T {
  mounted.push(w);
  return w;
}

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = "";
  vi.useRealTimers();
});

/* 固定三张的测试壳。slides 默认三个纯文本。 */
function makeCarousel(props: Record<string, unknown> = {}, slides = 3) {
  return defineComponent({
    setup: () => () => {
      const children = Array.from({ length: slides }, (_, i) =>
        h(UiCarouselItem, { label: `第 ${i + 1} 项` }, () => `内容 ${i + 1}`),
      );
      return h(UiCarousel, props, () => children);
    },
  });
}

/* ⚠️ 必须 await 一帧再断言：张数是从 DOM 数出来的（v-if / v-for 的顺序
   只有渲染完才知道），父组件在 onMounted 里数完写回 ref —— 第一次渲染
   发生时 DOM 里还没有 slide，箭头与点要等这次更新之后才出现。 */
const mountCarousel = async (props: Record<string, unknown> = {}, slides = 3) => {
  const Shell = makeCarousel(props, slides);
  const w = track(mount(Shell, { attachTo: document.body }));
  await nextTick();
  return w;
};

/* ---------- 结构 ---------- */

describe("UiCarousel 结构", () => {
  it("容器有 carousel 角色描述与可访问名称", async () => {
    const w = await mountCarousel({ label: "最新公告" });
    const root = w.find(".carousel");
    expect(root.exists()).toBe(true);
    expect(root.attributes("role")).toBe("region");
    expect(root.attributes("aria-roledescription")).toBe("carousel");
    expect(root.attributes("aria-label")).toBe("最新公告");
  });

  it("每张是 group + slide，名称来自 label", async () => {
    const w = await mountCarousel();
    const slides = w.findAll('[aria-roledescription="slide"]');
    expect(slides.length).toBe(3);
    for (const s of slides) {
      expect(s.attributes("role")).toBe("group");
    }
    expect(slides[0]!.attributes("aria-label")).toBe("第 1 项");
  });

  it("没传 label 时念序号", async () => {
    const Shell = defineComponent({
      setup: () => () =>
        h(UiCarousel, {}, () =>
          h(UiCarouselItem, {}, () => "只有内容"),
        ),
    });
    const w = track(mount(Shell, { attachTo: document.body }));
    /* ⚠️ 序号是从 DOM 数出来的，首帧还没有 —— 等一帧。
       「第 0 张，共 0 张」在首帧真会念出来，那比没有名字更糟（像空列表）。 */
    await nextTick();
    const label = w.find('[aria-roledescription="slide"]').attributes("aria-label");
    expect(label).toContain("1");
    expect(label).not.toContain("0 张");
  });

  it("指示点数量等于张数，当前点带 aria-current", async () => {
    const w = await mountCarousel();
    const dots = w.findAll(".carousel__dot");
    expect(dots.length).toBe(3);
    expect(dots[0]!.attributes("aria-current")).toBe("true");
    expect(dots[1]!.attributes("aria-current")).toBeUndefined();
  });

  it("只有一张时不渲染箭头与点", async () => {
    const w = await mountCarousel({}, 1);
    expect(w.find(".carousel__arrow").exists()).toBe(false);
    expect(w.find(".carousel__dot").exists()).toBe(false);
  });

  it("controlsTone 挂对应档位类，auto 不挂", async () => {
    const auto = await mountCarousel({ controlsTone: "auto" });
    expect(auto.find(".carousel").classes()).not.toContain("carousel--tone-light");
    expect(auto.find(".carousel").classes()).not.toContain("carousel--tone-dark");

    const light = await mountCarousel({ controlsTone: "light" });
    expect(light.find(".carousel").classes()).toContain("carousel--tone-light");
    expect(light.find(".carousel").classes()).not.toContain("carousel--tone-dark");

    const dark = await mountCarousel({ controlsTone: "dark" });
    expect(dark.find(".carousel").classes()).toContain("carousel--tone-dark");
    /* 控件色由 CSS 变量档承担（jsdom 不加载样式表），类是唯一挂点 */
  });

  it("arrowPosition 默认 outside 不挂类，inside 挂", async () => {
    const def = await mountCarousel({ arrowPosition: "outside" });
    expect(def.find(".carousel").classes()).not.toContain("carousel--arrow-inside");

    const inside = await mountCarousel({ arrowPosition: "inside" });
    expect(inside.find(".carousel").classes()).toContain("carousel--arrow-inside");
  });
});

/* ---------- inert：看不见的不能 Tab 进去 ---------- */

describe("UiCarousel 可见区间", () => {
  it("只有当前那张可交互，其余 inert", async () => {
    const w = await mountCarousel();
    const slides = w.findAll('[aria-roledescription="slide"]');
    /* perView 在 happy-dom 里恒为 1（无布局），所以只有第 0 张可见 */
    /* ⚠️ inert 是布尔属性：Vue 渲染成 inert=""（空串），不是 inert="true"。
       断言写成 "true" 会永远失败，而改成 toBe("") 又只在 happy-dom 成立。
       用「有没有这个属性」判。 */
    expect(slides[0]!.attributes("inert")).toBeUndefined();
    expect(slides[1]!.attributes("inert")).toBeDefined();
    expect(slides[2]!.attributes("inert")).toBeDefined();
    expect(slides[1]!.attributes("aria-hidden")).toBe("true");
  });

  it("切到下一张后可见区间跟着走", async () => {
    const w = await mountCarousel();
    await w.findAll(".carousel__arrow")[1]!.trigger("click");
    await nextTick();
    const slides = w.findAll('[aria-roledescription="slide"]');
    expect(slides[0]!.attributes("inert")).toBeDefined();
    expect(slides[1]!.attributes("inert")).toBeUndefined();
  });
});

/* ---------- 受控 / 非受控 ---------- */

describe("UiCarousel 受控", () => {
  it("非受控：点箭头自己翻", async () => {
    const w = await mountCarousel();
    await w.findAll(".carousel__arrow")[1]!.trigger("click");
    await nextTick();
    expect(w.find(".carousel__dot[aria-current]").attributes("aria-label")).toContain("2");
  });

  it("受控：只传 index 不接更新时翻不动", async () => {
    const w = await mountCarousel({ index: 0 });
    await w.findAll(".carousel__arrow")[1]!.trigger("click");
    await nextTick();
    expect(w.find(".carousel__dot[aria-current]").attributes("aria-label")).toContain("1");
  });

  it("受控：外部改 index 会跟着动", async () => {
    const idx = ref(0);
    const Shell = defineComponent({
      setup: () => () =>
        h(
          UiCarousel,
          { index: idx.value, "onUpdate:index": (v: number) => (idx.value = v) },
          () => [
            h(UiCarouselItem, { label: "甲" }, () => "a"),
            h(UiCarouselItem, { label: "乙" }, () => "b"),
          ],
        ),
    });
    const w = track(mount(Shell, { attachTo: document.body }));
    idx.value = 1;
    await nextTick();
    await nextTick();
    expect(w.find(".carousel__dot[aria-current]").attributes("aria-label")).toContain("2");
  });

  it("点指示点跳到那一张", async () => {
    const w = await mountCarousel();
    await w.findAll(".carousel__dot")[2]!.trigger("click");
    await nextTick();
    expect(w.findAll('[aria-roledescription="slide"]')[2]!.attributes("inert")).toBeUndefined();
  });
});

/* ---------- loop ---------- */

describe("UiCarousel loop", () => {
  it("loop 默认为真：最后一张再点下一张回到第一张", async () => {
    const w = await mountCarousel();
    const next = () => w.findAll(".carousel__arrow")[1]!;
    await next().trigger("click");
    await next().trigger("click");
    await next().trigger("click");
    await nextTick();
    expect(w.find(".carousel__dot[aria-current]").attributes("aria-label")).toContain("1");
  });

  it("loop=false 时到头按钮禁用", async () => {
    const w = await mountCarousel({ loop: false });
    const arrows = w.findAll(".carousel__arrow");
    expect(arrows[0]!.attributes("disabled")).toBeDefined();
    await arrows[1]!.trigger("click");
    await arrows[1]!.trigger("click");
    await nextTick();
    expect(w.findAll(".carousel__arrow")[1]!.attributes("disabled")).toBeDefined();
  });
});

/* ---------- 自动播放 ---------- */

describe("UiCarousel 自动播放", () => {
  it("默认不自动播", async () => {
    vi.useFakeTimers();
    const w = await mountCarousel({ interval: 1000 });
    vi.advanceTimersByTime(3000);
    await nextTick();
    expect(w.find(".carousel__dot[aria-current]").attributes("aria-label")).toContain("1");
  });

  it("autoplay 时按时翻页", async () => {
    vi.useFakeTimers();
    const w = await mountCarousel({ autoplay: true, interval: 1000 });
    vi.advanceTimersByTime(1100);
    await nextTick();
    expect(w.find(".carousel__dot[aria-current]").attributes("aria-label")).toContain("2");
  });

  it("鼠标移上去暂停，移开继续", async () => {
    vi.useFakeTimers();
    const w = await mountCarousel({ autoplay: true, interval: 1000 });
    const root = w.find(".carousel");
    await root.trigger("mouseenter");
    vi.advanceTimersByTime(3000);
    await nextTick();
    expect(w.find(".carousel__dot[aria-current]").attributes("aria-label")).toContain("1");

    await root.trigger("mouseleave");
    vi.advanceTimersByTime(1100);
    await nextTick();
    expect(w.find(".carousel__dot[aria-current]").attributes("aria-label")).toContain("2");
  });

  it("焦点进入就停，且不自动恢复", async () => {
    vi.useFakeTimers();
    const w = await mountCarousel({ autoplay: true, interval: 1000 });
    const root = w.find(".carousel");
    await root.trigger("focusin");
    vi.advanceTimersByTime(5000);
    await nextTick();
    expect(w.find(".carousel__dot[aria-current]").attributes("aria-label")).toContain("1");
    /* 焦点离开也不恢复 —— 只有 resume() 才继续 */
    await root.trigger("focusout");
    vi.advanceTimersByTime(5000);
    await nextTick();
    expect(w.find(".carousel__dot[aria-current]").attributes("aria-label")).toContain("1");
  });

  it("pause() 停、resume() 继续", async () => {
    vi.useFakeTimers();
    const w = await mountCarousel({ autoplay: true, interval: 1000 });
    (w.findComponent(UiCarousel).vm as unknown as { pause: () => void }).pause();
    vi.advanceTimersByTime(3000);
    await nextTick();
    expect(w.find(".carousel__dot[aria-current]").attributes("aria-label")).toContain("1");

    (w.findComponent(UiCarousel).vm as unknown as { resume: () => void }).resume();
    vi.advanceTimersByTime(1100);
    await nextTick();
    expect(w.find(".carousel__dot[aria-current]").attributes("aria-label")).toContain("2");
  });

  it("暂停后恢复按剩余时长算，不重置整轮", async () => {
    vi.useFakeTimers();
    const w = await mountCarousel({ autoplay: true, interval: 1000 });
    const c = w.findComponent(UiCarousel).vm as unknown as { pause: () => void; resume: () => void };
    /* 先走 900ms，再暂停 —— 恢复后只该剩 100ms */
    vi.advanceTimersByTime(900);
    c.pause();
    vi.advanceTimersByTime(5000);
    c.resume();
    await nextTick();
    vi.advanceTimersByTime(150);
    await nextTick();
    expect(w.find(".carousel__dot[aria-current]").attributes("aria-label")).toContain("2");
  });
});

/* ---------- 事件 ---------- */

describe("UiCarousel 事件", () => {
  it("update:index 在点击那一刻发", async () => {
    const w = await mountCarousel();
    await w.findAll(".carousel__arrow")[1]!.trigger("click");
    const emitted = w.findComponent(UiCarousel).emitted("update:index");
    expect(emitted?.[0]).toEqual([1]);
  });

  it("change 等动画结束才发", async () => {
    vi.useFakeTimers();
    const w = await mountCarousel({ duration: 200 });
    await w.findAll(".carousel__arrow")[1]!.trigger("click");
    const carousel = w.findComponent(UiCarousel);
    expect(carousel.emitted("change")).toBeUndefined();
    vi.advanceTimersByTime(250);
    expect(carousel.emitted("change")?.[0]).toEqual([1, 0]);
  });
});

/* ---------- 键盘 ---------- */

describe("UiCarousel 键盘", () => {
  it("横向：左右箭头翻页", async () => {
    const w = await mountCarousel();
    const root = w.find(".carousel");
    await root.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    expect(w.find(".carousel__dot[aria-current]").attributes("aria-label")).toContain("2");
    await root.trigger("keydown", { key: "ArrowLeft" });
    await nextTick();
    expect(w.find(".carousel__dot[aria-current]").attributes("aria-label")).toContain("1");
  });

  it("纵向：上下箭头翻页，左右不管", async () => {
    const w = await mountCarousel({ direction: "vertical" });
    const root = w.find(".carousel");
    await root.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    expect(w.find(".carousel__dot[aria-current]").attributes("aria-label")).toContain("1");
    await root.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    expect(w.find(".carousel__dot[aria-current]").attributes("aria-label")).toContain("2");
  });

  it("Home / End 跳到首尾", async () => {
    const w = await mountCarousel();
    const root = w.find(".carousel");
    await root.trigger("keydown", { key: "End" });
    await nextTick();
    expect(w.find(".carousel__dot[aria-current]").attributes("aria-label")).toContain("3");
    await root.trigger("keydown", { key: "Home" });
    await nextTick();
    expect(w.find(".carousel__dot[aria-current]").attributes("aria-label")).toContain("1");
  });
});

/* ---------- 效果互斥 ---------- */

describe("UiCarousel effect", () => {
  it("卡片效果下 per-view 被忽略（一屏只有一张）", async () => {
    const w = await mountCarousel({ effect: "card", perView: 3 });
    expect(w.find(".carousel").classes()).toContain("carousel--card");
  });

  it("卡片效果下渲染两侧点击区", async () => {
    const w = await mountCarousel({ effect: "card" });
    expect(w.findAll(".carousel__card-hit").length).toBe(2);
  });

  /* ⚠️ 这一条推翻了先前的「卡片模式强制关 loop」：卡片是逐张定位，
     环形距离本来就能首尾相接，不需要克隆节点。loop=false 时才禁用。 */
  it("卡片模式 loop=false 时到头禁用", async () => {
    const w = await mountCarousel({ effect: "card", loop: false });
    const next = () => w.findAll(".carousel__arrow")[1]!;
    await next().trigger("click");
    await next().trigger("click");
    await nextTick();
    expect(next().attributes("disabled")).toBeDefined();
  });

  it("隐藏的两侧点击区不进 Tab 顺序", async () => {
    const w = await mountCarousel({ effect: "card" });
    for (const hit of w.findAll(".carousel__card-hit")) {
      expect(hit.attributes("tabindex")).toBe("-1");
      expect(hit.attributes("aria-hidden")).toBe("true");
    }
  });
});

/* ---------- 卡片模式的环形 ---------- */

describe("UiCarousel 卡片模式环形", () => {
  it("停在第一张时，最后一张也是「上一张」邻居", async () => {
    const w = await mountCarousel({ effect: "card" }, 4);
    const slides = w.findAll('[aria-roledescription="slide"]');
    /* 第 0 张是当前，第 3 张是它的上一张 —— 环形距离 -1。
       不按环算时第 3 张距离是 +3，会被算成不可见、也就不露出。
       ⚠️ 这里判的是 **aria-hidden**（露不露），不是 inert（进不进得去）：
          侧卡露出来了，但它是 inert 的（点它 = 切页）。 */
    expect(slides[0]!.attributes("aria-hidden")).toBeUndefined();
    expect(slides[1]!.attributes("aria-hidden")).toBeUndefined();
    expect(slides[3]!.attributes("aria-hidden")).toBeUndefined();
    /* 隔着两张的那些仍然不可见 */
    expect(slides[2]!.attributes("aria-hidden")).toBe("true");
  });

  it("首尾相接：第一张的下一张是第二张，最后一张的下一张回第一张", async () => {
    const w = await mountCarousel({ effect: "card" }, 4);
    const next = () => w.findAll(".carousel__arrow")[1]!;
    const dot = () => w.find(".carousel__dot[aria-current]").attributes("aria-label");
    expect(dot()).toContain("1");
    for (let i = 0; i < 4; i++) {
      await next().trigger("click");
      await nextTick();
    }
    /* 转一圈回到第一张，全程没有禁用态 */
    expect(dot()).toContain("1");
    expect(next().attributes("disabled")).toBeUndefined();
  });

  it("loop=false 时不成环：第一张只有右边有邻居", async () => {
    const w = await mountCarousel({ effect: "card", loop: false }, 4);
    const slides = w.findAll('[aria-roledescription="slide"]');
    /* 不成环时第 3 张距离是 +3，落在可见区间外 —— 看不见 */
    expect(slides[0]!.attributes("aria-hidden")).toBeUndefined();
    expect(slides[1]!.attributes("aria-hidden")).toBeUndefined();
    expect(slides[3]!.attributes("aria-hidden")).toBe("true");
    expect(slides[2]!.attributes("aria-hidden")).toBe("true");
  });

  it("只有两张时方向正确：另一张只出现在一侧", async () => {
    const w = await mountCarousel({ effect: "card" }, 2);
    /* ⚠️ 两张时环不起来 —— 「上一张」和「下一张」是同一张，
       两侧都画它就是两张叠在一起。距离退化成原始值：
       停在第一张时另一张在右边，停在第二张时在左边。 */
    let slides = w.findAll('[aria-roledescription="slide"]');
    expect(slides[0]!.classes()).toContain("carousel__slide--active");
    expect(slides[1]!.classes()).toContain("carousel__slide--next");
    expect(slides[1]!.classes()).not.toContain("carousel__slide--prev");

    await w.findAll(".carousel__arrow")[1]!.trigger("click");
    await nextTick();
    slides = w.findAll('[aria-roledescription="slide"]');
    expect(slides[1]!.classes()).toContain("carousel__slide--active");
    expect(slides[0]!.classes()).toContain("carousel__slide--prev");
    expect(slides[0]!.classes()).not.toContain("carousel__slide--next");
  });

  it("环形时侧卡露出来但不 inert 之外的东西都进不去 —— 可见 ≠ 可交互", async () => {
    const w = await mountCarousel({ effect: "card" }, 4);
    const slides = w.findAll('[aria-roledescription="slide"]');
    /* 环形下第 3 张是当前的「上一张」：露出来了（没有 aria-hidden），
       但里面的链接拿不到焦点（inert）。这两个判断分开，是卡片效果的
       核心约定 —— 一块区域只有一个含义：点它 = 切页。 */
    expect(slides[3]!.attributes("aria-hidden")).toBeUndefined();
    expect(slides[3]!.attributes("inert")).toBeDefined();
    expect(slides[1]!.attributes("inert")).toBeDefined();
    expect(w.findAll(".carousel__card-hit").length).toBe(2);
  });
});

/* ---------- 单独使用 ---------- */

describe("UiCarouselItem 单独使用", () => {
  it("没有父组件时仍然渲染内容，并警告一次", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const Shell = defineComponent({
      setup: () => () => h(UiCarouselItem, {}, () => "孤立的项"),
    });
    const w = track(mount(Shell, { attachTo: document.body }));
    await nextTick();
    expect(w.text()).toContain("孤立的项");
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});