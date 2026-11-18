<template>
  <div
    v-if="ctx"
    ref="el"
    class="carousel__slide"
    role="group"
    aria-roledescription="slide"
    :aria-label="accessibleName"
    :aria-hidden="visible ? undefined : 'true'"
    :inert="interactive ? undefined : true"
    :class="{
      'carousel__slide--active': isActive,
      /* ⚠️ 只给「真正的那一个邻居」加侧卡类（|distance| === 1）。
         写成 `distance < 0` 会让所有在左边的（-2、-3…）都吃到侧卡样式，
         它们于是 opacity: 1、叠在同一条位置上看不见地叠着 —— 实测右侧
         多出一块色、左右露出宽度还不对称。环形距离已经是最短路径，
         所以 |distance| === 1 就是唯一的左右邻居。 */
      'carousel__slide--prev': distance === -1,
      'carousel__slide--next': distance === 1,
    }"
    :style="{ '--slide-distance': String(distance) }"
  >
    <slot :index="index" :active="isActive" :distance="distance" />
  </div>

  <div v-else class="carousel__slide">
    <slot :index="0" :active="true" :distance="0" />
  </div>
</template>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { CAROUSEL_KEY, slideIndexOf } from "./carousel-context";
import { useUiLocale } from "../i18n";

/* ============================================================
   UiCarouselItem —— 轮播图的一张
   ---------------------------------------------------------
   组件不认识内容：里面放图、放卡片、放视频都一样。它只回答
   「我是第几张、现在可不可交互、离当前位置多远」。

   ⚠️ 序号从 DOM 位置取，不从 props 传：使用方在中间插一张时
      不该回去改后面所有的 index，而 v-for 的顺序只有渲染完才知道。

   ⚠️ 不可见的 slide 必须 inert。只靠 CSS 的 opacity / translate 藏起来
      是视觉裁剪，Tab 仍会走进屏幕外的链接（UiCollapseItem 同一条判例）。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /**
     * 这一张的名称。读屏会念「<label>，第 3 张，共 6 张」。
     * 不传则只念序号。
     */
    label?: string;
  }>(),
  { label: "" },
);

const { t } = useUiLocale();
const ctx = inject(CAROUSEL_KEY, null);

const el = ref<HTMLElement | null>(null);
const index = ref(-1);

function syncIndex(): void {
  index.value = slideIndexOf(el.value);
}

onMounted(() => {
  if (!ctx) {
    console.warn(
      "[ui-standards] UiCarouselItem 没有包在 UiCarousel 里：它会被当成普通容器渲染，" +
        "不参与翻页、没有轮播语义。要轮播请用 <UiCarousel> 包起来。",
    );
    return;
  }
  syncIndex();
  ctx.notify();
});

onBeforeUnmount(() => {
  ctx?.notify();
});

/* 父组件的结构变化计数（v-if 增删、v-for 顺序变）会让序号失效。 */
watch(
  () => ctx?.revision.value,
  () => syncIndex(),
);

const isActive = computed(() => index.value >= 0 && index.value === ctx?.current.value);

/* 与当前位置的距离（有符号）。
   ⚠️ 环形模式（卡片 + loop）下距离要按环算：最后一张的下一张是第一张，
      这样一开始左右都露出邻居，翻到最后一张也是两边都有。不按环算的话，
      停在第一张时左边一片空白 —— 那看起来像「上一张没了」。
      取「最短的那一圈」，所以 6 张时距离只会在 -3..3 之间，
      永远不会出现「第 1 张要挪 5 格」那种长距离滑行。 */
const distance = computed(() => {
  if (index.value < 0) return 0;
  const total = ctx?.count.value ?? 0;
  const raw = index.value - (ctx?.current.value ?? 0);
  if (!ctx?.circular.value || total < 3) return raw;
  const half = total / 2;
  if (raw > half) return raw - total;
  if (raw < -half) return raw + total;
  return raw;
});

/* 可见区间：`[current, current + perView - 1]`。
   ⚠️ 竖直方向用「叠起来」的布局（每张按自己的距离位移），可见区间
      仍然是这一段 —— 只不过其余那些被移到了容器外，由 viewport 裁掉。
   ⚠️ 卡片模式不吃这个区间：它自己按距离画三张（前 / 当前 / 后），
      可见集合就是 |distance| ≤ 1 —— 环形时首尾也算相邻。 */
const visible = computed(() => {
  if (!ctx || index.value < 0) return true;
  if (ctx.effect.value === "card") return Math.abs(distance.value) <= 1;
  const start = ctx.current.value;
  return index.value >= start && index.value < start + ctx.perView.value;
});

/**
 * 能不能用键盘 / Tab 走进来。
 *
 * ⚠️ **可见 ≠ 可交互**，这两个必须分开：
 *    · 卡片模式的侧卡是**露出来给人看的**（那是它的价值），但点它是切页，
 *      所以里面的链接、按钮不能拿焦点 —— 一块区域只有一个含义。
 *    · 不分开的话，侧卡要么整块被藏（看不见卡片效果的预览），
 *      要么里面的链接抢走「点侧卡切页」（两套行为打架）。
 *    · `aria-hidden` 仍然跟着 `visible` 走：露出来的那张该被读屏念到，
 *      读到的是一张「卡片预览」，只是进不去。
 */
const interactive = computed(() => {
  if (!ctx || index.value < 0) return true;
  if (ctx.effect.value === "card") return isActive.value;
  return visible.value;
});

const accessibleName = computed(() => {
  /* 序号还没就位（首帧 / 结构刚变完）：不输出名称，而不是输出「第 0 张」。
     ⚠️ 「第 0 张，共 0 张」是首帧真会念出来的东西 —— 它会比没有名字更糟，
        读者会以为列表是空的。等 DOM 数完就有了。 */
  if (index.value < 0) return undefined;
  /* 有 label 就只念 label —— 与 APG 一致：可见名称已经能区分这一张，
     再拼一句「第 3 张，共 6 张」只是把名称加长。
     没有 label 时才退到序号（顺序信息本身成为名称）。 */
  if (props.label) return props.label;
  return t("carousel.slide", {
    current: index.value + 1,
    total: ctx?.count.value ?? 0,
  });
});
</script>