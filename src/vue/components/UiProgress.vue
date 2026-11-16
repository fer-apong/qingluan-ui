<template>
  <div
    class="progress"
    :class="[
      `progress--${size}`,
      { 'progress--indeterminate': indeterminate },
    ]"
    role="progressbar"
    :aria-label="label || undefined"
    :aria-valuemin="indeterminate ? undefined : 0"
    :aria-valuemax="indeterminate ? undefined : max"
    :aria-valuenow="indeterminate ? undefined : clamped"
    :aria-valuetext="indeterminate ? undefined : valueText"
  >
    <span class="progress__bar" :class="barClass" :style="barStyle" />
  </div>
</template>

<script setup lang="ts">
import { computed, type CSSProperties } from "vue";

/* ============================================================
   UiProgress —— 进度条
   ---------------------------------------------------------
   ⚠️ 模板根元素**之前**不能放 HTML 注释（会变成 fragment，
      单测里 wrapper.classes() 全空）。由
      scripts/check-vue-template-comments.mjs 守着。

   进度条是「进度」这个语义本身，没有可读的文本内容，
   所以整个组件就是一个 role="progressbar" 的容器。
   不包 <label>、不做可见标签 —— 后台里进度条几乎总是跟在一句文字
   旁边，再画一个标签会重复。需要名字时用 aria-label 传进来。
   两种形态由 `value` 决定，不是一个布尔开关：

     传了 value  → 确定进度，aria-valuenow 有值
     不传 value  → 不确定进度（转圈那一条扫描线），aria-valuenow 缺席

   ⚠️ 为什么不是 `indeterminate` 布尔属性：那样「不传」与「传 false」
      会成为两个不同状态，而它们的语义完全一样（都是「这里有个进度条，
      但不知道多少」）。用 value 是否缺席来表达，三态退化成两态 ——
      与 UiSwitch 那类「可选布尔值不许兜底 false」正好相反：
      这里缺席本身就是有意义的取值。

   ⚠️ aria-valuenow 必须跟着 value 走。手写 <div class="progress">
      几乎一定漏掉它，而漏了之后读屏只会念「进度条」，
      读不到 62% —— 这正是进度条唯一的信息。

   ⚠️ 不确定态不写 aria-valuenow，但要保留 role="progressbar"。
      ARIA 规范对不确定进度的做法就是「省略 valuenow」，
      不是加 aria-busy（那是给容器用的）。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /**
     * 当前进度，0 到 `max`。不传就是不确定态（不知道进度）。
     * ⚠️ 传 0 是「确定进度且为 0」，与不传完全不同。
     */
    value?: number;
    /** 满值，默认 100。传 10 表示按「第几步 / 共几步」用 */
    max?: number;
    /** 高度档位。sm 用于表格行内与文件列表，md 用于大面积等待 */
    size?: "sm" | "md";
    /** 语义色。success 表示完成、error 表示失败 */
    tone?: "brand" | "success" | "error";
    /** 可访问名称。旁边已有可见文字时也要传，读屏才知道是哪一条在跑 */
    label?: string;
    /** 覆盖读数文字，如「已完成 3 / 5 项」。不传时按百分比算 */
    text?: string;
  }>(),
  {
    value: undefined,
    max: 100,
    size: "sm",
    tone: "brand",
    label: "",
    text: "",
  },
);

const indeterminate = computed(() => props.value === undefined);

/* 钳到 0..max。⚠️ 钳的是「画出来的宽度」与「读出来的数值」两处，
   两处都钳 —— 只钳一处会出现「条满了但读屏念 120%」这种矛盾。 */
const clamped = computed(() => {
  if (props.value === undefined) return 0;
  const max = props.max > 0 ? props.max : 100;
  return Math.min(Math.max(props.value, 0), max);
});

const pct = computed(() => {
  const max = props.max > 0 ? props.max : 100;
  return `${(clamped.value / max) * 100}%`;
});

/* 进度值走 --pct：内联只传一个数，样式仍全在 CSS 里。
   直接写 style="width:62%" 在 CSP（style-src 不含 unsafe-inline）下会被拦。 */
const barStyle = computed<CSSProperties>(() =>
  indeterminate.value ? {} : { "--pct": pct.value } as CSSProperties,
);

const barClass = computed(() =>
  props.tone === "brand" ? "" : `progress__bar--${props.tone}`,
);

/** 默认读数文字：按百分比。传了 text 就完全用它 */
const valueText = computed(() => {
  if (props.text) return props.text;
  if (props.max === 100) return `${Math.round(clamped.value)}%`;
  return `${clamped.value} / ${props.max}`;
});
</script>
