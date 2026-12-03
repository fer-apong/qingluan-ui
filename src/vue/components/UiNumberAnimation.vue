<template>
  <span class="number-anim">
    <!-- 读屏要一个名字时用追加的 sr-only，不覆盖数字本身：
         aria-label 会把「12,480」整个盖掉，读屏就听不到值了。 -->
    <span v-if="label" class="u-sr-only">{{ label }}</span>{{ display }}
  </span>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useUiLocale } from "../i18n";

/* ============================================================
   UiNumberAnimation —— 数值动画
   ---------------------------------------------------------
   数字从 A 滚到 B。KPI 卡、销售额、完成率、评分都用它。

   ⚠️ 不传 from 就是静态数字。这一条同时解决三件事：
      · SSR 安全（服务端与客户端首帧都是 to）
      · 不惊扰（仪表盘上十个数字同时从 0 跳是噪音）
      · 语义清楚（有起点才有动画，不需要 autoplay 开关）

   ⚠️ 这只是「要不要播」的策略，不是「跳过动画」的开关：
      系统开了「减少动态效果」时直接落终值，finish 照样触发。

   ⚠️ 不做驼峰滚动 / 翻牌。那需要固定位数、逐位 DOM、等宽字体，
      是皮肤不是能力；皮肤由使用方用 CSS 画，数字给到就行。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 目标值 */
    to?: number;
    /** 起点值。**不传就没有动画**，直接显示 to */
    from?: number;
    /** 动画时长（毫秒）。0 表示直接落终值 */
    duration?: number;
    /** 小数位数，只在没传 formatter 时生效 */
    precision?: number;
    /** 千分位分隔符，只在没传 formatter 时生效 */
    separator?: boolean;
    /** 数字格式的语言。默认跟随 UiLocaleProvider */
    locale?: string;
    /** 完全自定义格式化，覆盖 precision / separator / locale */
    formatter?: (value: number) => string;
    /** 读屏在数字前追加的说明，如「本月销售额」。视觉上不显示 */
    label?: string;
  }>(),
  {
    to: 0,
    from: undefined,
    duration: 800,
    precision: 0,
    separator: true,
    locale: "",
    formatter: undefined,
    label: "",
  },
);

const emit = defineEmits<{
  finish: [];
}>();

const { locale: uiLocale } = useUiLocale();

/** 非有限数按 0 处理：接口给了 null / NaN 时不至于把 "NaN" 画到页面上。 */
function safe(n: number | undefined): number {
  return typeof n === "number" && Number.isFinite(n) ? n : 0;
}

/* ---------- 格式化 ----------
   Intl 实例要缓存：每帧新建一个 Intl.NumberFormat 比插值本身贵得多。 */
function makeFormatter(loc: string): Intl.NumberFormat {
  const digits = Math.max(0, Math.min(20, Math.floor(props.precision)));
  return new Intl.NumberFormat(loc, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: props.separator,
  });
}

const formatter = computed<Intl.NumberFormat>(() => {
  const loc = props.locale || uiLocale.value;
  try {
    return makeFormatter(loc);
  } catch {
    /* 语言标记写错时 Intl 抛 RangeError。回退到中文，不让整块崩掉。 */
    return makeFormatter("zh-CN");
  }
});

/* 首帧的值：有 from 就从 from 起，没有就是 to。
   服务端与客户端算出同一个值，水合不会错位。 */
const current = ref(safe(props.from !== undefined ? props.from : props.to));

const display = computed(() =>
  props.formatter ? props.formatter(current.value) : formatter.value.format(current.value),
);

/* ---------- 计时 ----------
   用 rAF 的时间戳做插值，不用「每帧加固定步长」：
   掉帧或后台标签被暂停时，步长法会算到错误的终点。
   后台标签恢复时 ts 已经跳远，进度直接到 1 —— 落终值，不补帧。 */
let raf = 0;
/* -1 = 还没拿到第一帧的时间戳。不能用 0 当哨兵：rAF 的 ts 在测试里
   完全可能正好是 0，那样每一帧都会「重新记起点」，进度永远停在 0。 */
let startAt = -1;
let startValue = 0;
let endValue = 0;
let span = 0;
let running = false;
let settled = false;

function easeOut(t: number): number {
  /* 先快后慢，与 --ease-out 同一个方向：数字动得快、停得稳。 */
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

function reduceMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function stop(): void {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  running = false;
}

/** 落到终点并结算。settled 保证 finish 每次播放只触发一次。 */
function settle(): void {
  current.value = endValue;
  stop();
  if (!settled) {
    settled = true;
    emit("finish");
  }
}

function frame(ts: number): void {
  /* 第一帧才记起点：rAF 的时间戳与 performance.now() 同源，
     用它做基准比在 animate() 里另取一次时间更准。 */
  if (startAt < 0) startAt = ts;
  const progress = span > 0 ? Math.min(1, (ts - startAt) / span) : 1;
  current.value = startValue + (endValue - startValue) * easeOut(progress);
  if (progress < 1) raf = requestAnimationFrame(frame);
  else settle();
}

function animate(from: number, to: number): void {
  stop();
  startValue = from;
  endValue = to;
  startAt = -1;
  span = Math.max(0, props.duration);
  settled = false;

  /* 起点等于终点、时长为 0、或者系统要求减少动效 —— 三种都不播，
     但 finish 必须照常触发，否则调用方会永远等不到「播完了」。 */
  if (from === to || span === 0 || reduceMotion()) {
    settle();
    return;
  }

  current.value = from;
  running = true;
  raf = requestAnimationFrame(frame);
}

/** 从头再播一次。没有 from 时无效 —— 没有起点的动画没有定义。 */
function play(): void {
  if (props.from === undefined) return;
  animate(safe(props.from), safe(props.to));
}

defineExpose({ play });

onMounted(() => {
  if (props.from !== undefined) play();
});

/* from 与 to 一起看，才能分清「换了起点」和「只换了目标」：
   两个 watch 各管一半的话，一次数据刷新会先播一次再从半路重播一次。 */
watch(
  [() => props.from, () => props.to],
  ([newFrom, newTo], [oldFrom, oldTo]) => {
    if (newFrom === undefined) {
      /* 纯展示模式：目标变了就换字，不播。 */
      stop();
      current.value = safe(newTo);
      return;
    }
    if (newFrom !== oldFrom) {
      /* 换起点 = 重播。to 同时也变了的话 play() 读的是新值。 */
      play();
      return;
    }
    if (newFrom === oldFrom && newTo === oldTo) return;
    /* 只有目标变了：正在播就从当前显示值接到新目标，别倒回起点；
       已经播完就直接换字，避免接口每次推送都重播一遍。 */
    if (running) animate(current.value, safe(newTo));
    else current.value = safe(newTo);
  },
);

onBeforeUnmount(stop);
</script>
