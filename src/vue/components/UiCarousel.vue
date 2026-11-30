<template>
  <div
    ref="rootEl"
    class="carousel"
    :class="[
      `carousel--${effect}`,
      `carousel--${direction}`,
      { 'carousel--paused': !running, 'carousel--loop': loopEffective },
      controlsTone === 'light' ? 'carousel--tone-light' : '',
      controlsTone === 'dark' ? 'carousel--tone-dark' : '',
      arrowPosition === 'inside' ? 'carousel--arrow-inside' : '',
    ]"
    role="region"
    aria-roledescription="carousel"
    :aria-label="label || t('carousel.label')"
    :style="styleVars"
    @mouseenter="onEnter"
    @mouseleave="onLeave"
    @focusin="onFocusIn"
    @keydown="onKeydown"
  >
    <div
      ref="viewportEl"
      class="carousel__viewport"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerCancel"
    >
      <!-- 裁剪框：真正裁掉溢出内容的是这一层，不是 .carousel__viewport。
           ⚠️ 不能把 overflow: hidden 直接写在带 padding 的视口上 ——
              overflow 裁到 padding box，通道里的内容照样能看见
              （实测下一张在按钮槽里露出 48px 宽的紫条）。 -->
      <div class="carousel__frame">
        <div ref="trackEl" class="carousel__track">
          <slot />
        </div>
      </div>

      <!-- 卡片模式：点露出的侧卡切过去。
           ⚠️ 这两个是重复入口（箭头按钮已经有同样的功能），所以
              aria-hidden + tabindex="-1" —— 不占 Tab 顺序，也不被读屏念。
           ⚠️ 侧卡本身 inert（组件写的），里面的链接点不到；不这样处理的话
              同一块区域会有「点链接跳转」与「点卡片切页」两个含义。 -->
      <button
        v-if="effect === 'card' && count > 1"
        type="button"
        class="carousel__card-hit carousel__card-hit--prev"
        tabindex="-1"
        aria-hidden="true"
        :disabled="atStart && !loopEffective ? true : undefined"
        @click="prev()"
      />
      <button
        v-if="effect === 'card' && count > 1"
        type="button"
        class="carousel__card-hit carousel__card-hit--next"
        tabindex="-1"
        aria-hidden="true"
        :disabled="atEnd && !loopEffective ? true : undefined"
        @click="next()"
      />

      <!-- 前后按钮放在视口内部：定位基准必须是视口，不是外层容器。
           相对外层定位时，纵向的「下」会落到指示点上，横向会压住内容
           （两处都实测过，数值记在 CHANGELOG-DEV）。
           视口两侧/上下留了按钮槽，所以按钮不遮挡内容。 -->
      <button
        v-if="arrow && count > 1"
        type="button"
        class="carousel__arrow carousel__arrow--prev"
        :aria-label="t('carousel.prev')"
        :disabled="atStart && !loopEffective ? true : undefined"
        @click="prev()"
      >
        <UiIcon
          :name="direction === 'vertical' ? 'chevron-up' : 'chevron-left'"
          :size="20"
          class="carousel__arrow-icon"
        />
      </button>

      <button
        v-if="arrow && count > 1"
        type="button"
        class="carousel__arrow carousel__arrow--next"
        :aria-label="t('carousel.next')"
        :disabled="atEnd && !loopEffective ? true : undefined"
        @click="next()"
      >
        <UiIcon :name="direction === 'vertical' ? 'chevron-down' : 'chevron-right'" :size="20" />
      </button>
    </div>

    <div
      v-if="showIndicators"
      class="carousel__dots"
      role="group"
      :aria-label="t('carousel.dots')"
    >
      <button
        v-for="i in dotCount"
        :key="i"
        type="button"
        class="carousel__dot"
        :class="{ 'carousel__dot--active': i - 1 === dotIndex }"
        :aria-current="i - 1 === dotIndex ? 'true' : undefined"
        :aria-label="t('carousel.slide', { current: i, total: dotCount })"
        @click="goTo(i - 1)"
      >
        <span class="carousel__dot-mark">
          <span
            v-if="autoplay && i - 1 === dotIndex"
            :key="`p-${current}`"
            class="carousel__dot-progress"
            aria-hidden="true"
          />
        </span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, ref, watch } from "vue";
import UiIcon from "./UiIcon.vue";
import { useUiLocale } from "../i18n";
import { CAROUSEL_KEY, slideCount } from "./carousel-context";

/* ============================================================
   UiCarousel —— 轮播图
   ---------------------------------------------------------
   一组任意内容的翻页容器：宽度由外部给、高度由内容给。
   组件不认识内容 —— 图、卡片、视频都一样，它只负责三件事：

     1. 当前位置与可见区间（看不见的 slide 一律 inert）
     2. 一套会互相干扰的计时器（自动播放 × 悬停 × 焦点 × 页面可见性）
     3. 箭头、指示点、方向键、触摸滑动

   ⚠️ 没有暂停按钮。需要 WCAG 合规时使用方自己放一个按钮调 pause()；
      代价写在组件页 ⑤ 段（纯读屏用户不移动焦点、不悬停鼠标时，
      没有可见的停止入口）。

   ⚠️ 自动播放默认关。「忘关的页面自己在动还占整块屏」比
      「要的人少写一个属性」代价大多了。

   ⚠️ 位移全部由 CSS 算（--carousel-index / --carousel-n / --carousel-gap），
      JS 只把「容器放得下几张」与「你允许几张」取小，写回 --carousel-n。
      阈值只有 CSS 一份 —— 在 TS 里再写一遍断点就是第二份真相，
      改一处忘一处时页面看起来仍然正常。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 受控的当前页（0 起）。传了它才是受控，配合 v-model:index */
    index?: number;
    /** 自动播放。默认关 */
    autoplay?: boolean;
    /** 自动播放间隔，毫秒 */
    interval?: number;
    /** 切换动画时长，毫秒 */
    duration?: number;
    /** 到末尾后是否回卷。多张并排与卡片模式强制关闭 */
    loop?: boolean;
    direction?: "horizontal" | "vertical";
    effect?: "slide" | "fade" | "card";
    /** 一屏最多几张。实际取「容器放得下的」与它的较小值 */
    perView?: 1 | 2 | 3 | 4 | 5;
    /** 显示前后按钮 */
    arrow?: boolean;
    /** 前后按钮在画面外（默认：两侧留按钮槽，不遮挡内容）还是
        画面内（贴图内缘，窄容器下内容最大化）。inside 时按钮压图，
        建议配 controls-tone 显式定明暗；图上关键内容避开左右边缘 */
    arrowPosition?: "outside" | "inside";
    /** 显示指示点。多张并排时默认关 */
    indicators?: boolean;
    /** 触摸滑动。不传时按方向定：横向开、纵向关 */
    swipe?: boolean;
    /** 控件（前后按钮与指示点）的明暗档。auto 跟随容器文字色；
        图是暗的配 light（亮色控件）、图是亮的配 dark。整组内容
        亮暗混一时不支持，由使用方按主体内容选定 */
    controlsTone?: "auto" | "light" | "dark";
    /** 这一组内容的名称（读屏用） */
    label?: string;
  }>(),
  {
    index: undefined,
    autoplay: false,
    interval: 3000,
    duration: 300,
    loop: true,
    direction: "horizontal",
    effect: "slide",
    perView: 1,
    arrow: true,
    arrowPosition: "outside",
    indicators: undefined,
    swipe: undefined,
    controlsTone: "auto",
    label: "",
  },
);

const emit = defineEmits<{
  "update:index": [value: number];
  /** 切换动画结束后触发，带上新的与旧的序号 */
  change: [current: number, prev: number];
}>();

const { t } = useUiLocale();

const rootEl = ref<HTMLElement | null>(null);
const viewportEl = ref<HTMLElement | null>(null);
const trackEl = ref<HTMLElement | null>(null);

/* ---------- 当前位置：受控 / 非受控 ---------- */

const isControlled = computed(() => props.index !== undefined);
const inner = ref(props.index ?? 0);

watch(
  () => props.index,
  (v) => {
    if (isControlled.value && v !== undefined) inner.value = v;
  },
  { immediate: true },
);

/* ---------- 张数 / 每屏张数 ---------- */

const count = ref(0);
const revision = ref(0);

function recount(): void {
  count.value = slideCount(trackEl.value);
}

/* 「容器放得下几张」由 CSS 写进 --carousel-fit（容器查询），
   JS 只读它，再与使用方给的 perView 取小。 */
const fit = ref(1);
let ro: ResizeObserver | null = null;

function readFit(): void {
  /* ⚠️ 从 viewport 读，不从 track：--carousel-fit 写在 viewport 上
     （容器查询规则作用不到容器自身，写在根元素上一条都不会生效）。 */
  const el = viewportEl.value;
  if (!el) return;
  const raw = getComputedStyle(el).getPropertyValue("--carousel-fit").trim();
  const n = Number.parseFloat(raw);
  fit.value = Number.isFinite(n) && n >= 1 ? Math.round(n) : 1;
}

/* 卡片与淡入淡出都只显示当前那张：卡片自己画邻居，淡入淡出叠在同一格。
   ⚠️ 这两种效果下 perView 必须回到 1 —— 否则「可见区间」会把几张同时
      算成可交互，而它们视觉上是叠在一起或露半张的。 */
const perView = computed(() => {
  if (props.effect === "card" || props.effect === "fade") return 1;
  return Math.min(Math.max(1, props.perView), Math.max(1, fit.value));
});

/* 环形：卡片模式 + loop。逐张定位本身就能首尾相接，不需要克隆节点。
   ⚠️ 少于 3 张时不成环：2 张的「前后邻居」是同一张，环起来会两张叠在一起。 */
const circular = computed(
  () => props.effect === "card" && props.loop && count.value >= 3,
);

/* 回卷条件。
   ⚠️ 多张并排不回卷：一次挪一屏时反向滑过好几屏，观感像倒带；而卡片模式
      是逐张定位 + 环形距离，回卷天然成立，所以它不再被排除。 */
const loopEffective = computed(
  () => props.loop && (props.effect === "card" ? circular.value : perView.value === 1),
);

const maxStart = computed(() => Math.max(0, count.value - perView.value));

const current = computed(() => {
  const wanted = isControlled.value ? (props.index ?? 0) : inner.value;
  if (!Number.isFinite(wanted)) return 0;
  return Math.min(Math.max(0, Math.trunc(wanted)), maxStart.value);
});

const atStart = computed(() => current.value <= 0);
const atEnd = computed(() => current.value >= maxStart.value);

/* ---------- 指示点 ---------- */

/* 一个点代表一个「起始位置」，不是一张。5 个人一屏 3 人只有 3 个位置，
   给 5 个点的话，点第 5 个只剩半个人 —— 读者会以为坏了。 */
const dotCount = computed(() =>
  perView.value > 1 ? maxStart.value + 1 : count.value,
);

/* 多张并排时每个点都会对到「半张人」，所以默认关。 */
const showIndicators = computed(() =>
  props.indicators === undefined
    ? perView.value === 1 && count.value > 1
    : props.indicators && count.value > 1,
);

const dotIndex = computed(() => Math.min(current.value, Math.max(0, dotCount.value - 1)));

/* ---------- 切换 ---------- */

let changeTimer: ReturnType<typeof setTimeout> | null = null;

function reducedMotion(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function setIndex(nextIndex: number): void {
  const prev = current.value;
  if (nextIndex === prev) return;

  inner.value = nextIndex;
  emit("update:index", nextIndex);

  /* change 在动画结束后发：埋点与「翻到第 3 张再去取数据」要的是
     「画面已经停稳」。 */
  if (changeTimer) clearTimeout(changeTimer);
  const wait = reducedMotion() ? 0 : props.duration;
  changeTimer = setTimeout(() => {
    changeTimer = null;
    emit("change", nextIndex, prev);
  }, wait);

  resetTimer();
}

function goTo(i: number): void {
  setIndex(Math.min(Math.max(0, Math.trunc(i)), maxStart.value));
}

function next(): void {
  if (count.value <= 1) return;
  const last = maxStart.value;
  if (current.value >= last) {
    if (loopEffective.value) setIndex(0);
    return;
  }
  setIndex(Math.min(current.value + 1, last));
}

function prev(): void {
  if (count.value <= 1) return;
  if (current.value <= 0) {
    if (loopEffective.value) setIndex(maxStart.value);
    return;
  }
  setIndex(current.value - 1);
}

/* ---------- 自动播放 ---------- */

const hovered = ref(false);
const userPaused = ref(false);
const hiddenTab = ref(false);

const running = computed(
  () =>
    props.autoplay &&
    !hovered.value &&
    !userPaused.value &&
    !hiddenTab.value &&
    count.value > 1 &&
    !reducedMotion(),
);

/* 计时按「剩余毫秒数」，不是「停掉再重开」——
   ⚠️ 重置整轮会让悬停 2.9 秒后移开又多出完整一轮（UiToast 同一条判例）。 */
let handle: ReturnType<typeof setTimeout> | null = null;
let remaining = props.interval;
let startedAt = 0;

function disarm(): void {
  if (handle) {
    clearTimeout(handle);
    handle = null;
    remaining = Math.max(0, remaining - (Date.now() - startedAt));
  }
}

function arm(): void {
  if (handle) return;
  if (remaining <= 0) remaining = props.interval;
  startedAt = Date.now();
  handle = setTimeout(() => {
    handle = null;
    remaining = props.interval;
    if (atEnd.value && !loopEffective.value) {
      /* 不回卷的轮播播到最后就停 —— 停在第一张会让读者以为它坏了。 */
      userPaused.value = true;
      return;
    }
    next();
  }, remaining);
}

function resetTimer(): void {
  remaining = props.interval;
  if (handle) {
    clearTimeout(handle);
    handle = null;
    arm();
  }
}

/** 停掉自动播放。需要暂停控件时在轮播外调它 */
function pause(): void {
  userPaused.value = true;
  /* ⚠️ 立刻 disarm，不等 watch 的下一帧 —— 否则「pause() 之后同一帧里
     推进计时器」还会翻一张，而调用方（按钮的点击处理）完全看不出为什么。 */
  disarm();
}

/** 恢复自动播放（`autoplay` 为 false 时不生效） */
function resume(): void {
  userPaused.value = false;
  if (running.value) arm();
}

function onEnter(): void {
  hovered.value = true;
}

function onLeave(): void {
  hovered.value = false;
}

/* 焦点进入即停，**且不自动恢复** —— 只有调 resume() 才继续。
   ⚠️ 这是 WAI-ARIA carousel 模式的明确要求：读屏用户读到第 3 张时
      内容自己换到第 4 张，他听到的东西与上下文就对不上了。 */
function onFocusIn(): void {
  userPaused.value = true;
}

function onVisibility(): void {
  hiddenTab.value = document.visibilityState === "hidden";
}

watch(
  running,
  (on) => {
    if (on) arm();
    else disarm();
  },
  { immediate: true },
);

/* 间隔改了就从新的一轮开始算 */
watch(
  () => props.interval,
  (v) => {
    if (!Number.isFinite(v) || v <= 0) return;
    remaining = v;
    if (handle) {
      clearTimeout(handle);
      handle = null;
      arm();
    }
  },
);

/* ---------- 键盘 ---------- */

function onKeydown(event: KeyboardEvent): void {
  const horizontal = props.direction === "horizontal";
  const isNextKey =
    (horizontal && event.key === "ArrowRight") || (!horizontal && event.key === "ArrowDown");
  const isPrevKey =
    (horizontal && event.key === "ArrowLeft") || (!horizontal && event.key === "ArrowUp");

  if (event.key === "Home") {
    event.preventDefault();
    goTo(0);
    return;
  }
  if (event.key === "End") {
    event.preventDefault();
    goTo(maxStart.value);
    return;
  }
  if (!isNextKey && !isPrevKey) return;
  event.preventDefault();
  if (isNextKey) next();
  else prev();
}

/* ---------- 触摸滑动 ---------- */

const SWIPE_START = 8;
const SWIPE_COMMIT = 40;

let startX = 0;
let startY = 0;
let dragging = false;

/* 不传 swipe 时按方向定：横向开、纵向关。
   纵向滑动会与页面滚动抢手势 —— 那是浏览器与用户已经约定好的动作。 */
const swipeEnabled = computed(() =>
  props.swipe === undefined ? props.direction === "horizontal" : props.swipe,
);

function fromInteractive(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return !!target.closest(
    'a,button,input,select,textarea,label,[role="button"],[contenteditable="true"]',
  );
}

function onPointerDown(event: PointerEvent): void {
  /* 只认触摸与手写笔：桌面拖拽与「图片拖动另存」「文本选择」冲突，
     而桌面已经有前后按钮、指示点、方向键三条路径。 */
  if (!swipeEnabled.value || event.pointerType === "mouse") return;
  if (fromInteractive(event.target)) return;
  startX = event.clientX;
  startY = event.clientY;
  dragging = false;
}

function onPointerMove(event: PointerEvent): void {
  if (!swipeEnabled.value || (startX === 0 && startY === 0)) return;
  const delta =
    props.direction === "horizontal" ? event.clientX - startX : event.clientY - startY;
  /* 位移超过 8px 才算滑动：否则「点按钮」会被当成拖了半张又弹回。 */
  if (Math.abs(delta) > SWIPE_START) dragging = true;
}

function onPointerUp(event: PointerEvent): void {
  if (!dragging) {
    startX = 0;
    startY = 0;
    return;
  }
  const delta =
    props.direction === "horizontal" ? event.clientX - startX : event.clientY - startY;
  dragging = false;
  startX = 0;
  startY = 0;
  if (delta <= -SWIPE_COMMIT) next();
  else if (delta >= SWIPE_COMMIT) prev();
}

function onPointerCancel(): void {
  dragging = false;
  startX = 0;
  startY = 0;
}

/* ---------- 生命周期 ---------- */

function onDocumentVisibility(): void {
  onVisibility();
}

onMounted(() => {
  recount();
  readFit();
  hiddenTab.value = document.visibilityState === "hidden";
  document.addEventListener("visibilitychange", onDocumentVisibility);

  if (typeof ResizeObserver !== "undefined" && rootEl.value) {
    /* 看容器宽度变化，不看视口 —— 同一个轮播放进侧栏与正文，
       可用宽度不同，视口宽度会判错（.table--cards 同一条判例）。 */
    ro = new ResizeObserver(() => {
      readFit();
      if (inner.value > maxStart.value) inner.value = maxStart.value;
    });
    ro.observe(rootEl.value);
  }
});

onBeforeUnmount(() => {
  disarm();
  if (changeTimer) clearTimeout(changeTimer);
  ro?.disconnect();
  ro = null;
  document.removeEventListener("visibilitychange", onDocumentVisibility);
});

/* ---------- 交给每一张 ---------- */

provide(CAROUSEL_KEY, {
  current,
  perView,
  count,
  revision,
  effect: computed(() => props.effect),
  circular,
  notify() {
    revision.value++;
    recount();
  },
});

/* 张数变化后当前页可能越界（v-if 删掉一张时） */
watch(count, () => {
  if (inner.value > maxStart.value) inner.value = maxStart.value;
});

const styleVars = computed(() => ({
  "--carousel-index": String(current.value),
  "--carousel-n": String(perView.value),
  "--carousel-duration": `${props.duration}ms`,
  "--carousel-interval": `${Math.max(1, props.interval)}ms`,
}));

defineExpose({ next, prev, goTo, pause, resume, rootEl });
</script>