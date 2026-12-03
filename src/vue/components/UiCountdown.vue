<template>
  <span
    class="countdown"
    role="timer"
    aria-live="off"
    :class="{ 'countdown--finished': finished }"
  >
    <!-- 可访问名称用追加的 sr-only，不用 aria-label：
         aria-label 会让读屏停在名字上，把后面的数字吞掉。 -->
    <span v-if="label" class="u-sr-only">{{ label }}</span>

    <slot
      :days="parts.days"
      :hours="parts.hours"
      :minutes="parts.minutes"
      :seconds="parts.seconds"
      :total="parts.total"
      :finished="finished"
    >{{ text }}</slot>

    <!-- 结束播报。这个空 live region 必须一直在 DOM 里：插入一个带内容的
         live region 不一定被读屏念出来，先有容器、再改文字才可靠。
         ⚠️ 只播一次，且不在首帧就过期时播（页面一打开就念「倒计时结束」
            是噪音，用户根本没看到倒计时在跑）。 -->
    <span class="u-sr-only" role="status">{{ announcement }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useUiLocale } from "../i18n";

/* ============================================================
   UiCountdown —— 倒计时
   ---------------------------------------------------------
   只回答「离某个时刻还剩多久」。输入是一个**绝对时间点**，不是时长。

   ⚠️ 为什么不收 duration（「从挂载起算 N 毫秒」）：
      刷新页面归零、切走再回来归零，而服务端给的截止时间没变。
      目标写成 target 之后，这个值可以存进 store / URL / 接口响应，
      刷新与多标签页都对得上。

   ⚠️ 只有 target 一个输入，所以也没有 reset()：
      改 target 就是重置。没有暂停 —— 能暂停的倒计时会让人以为
      截止时间也能暂停，而支付超时不会因为点了暂停就延长。

   ⚠️ 客户端倒计时只是展示。真正到没到期必须由服务端判定 ——
      客户端时钟可以被用户改。

   ⚠️ SSR：服务端与客户端首帧都渲染占位符，挂载后才开始算。
      直接渲染 Date.now() 的结果，水合时两边必然不一致。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 截止时间。时间戳（毫秒）或 Date 对象 */
    target: number | Date;
    /**
     * 是否显示「天」。
     * · `"auto"`：有天才显示（默认）
     * · `"dhms"`：永远显示，包括「0 天」
     */
    format?: "auto" | "dhms";
    /** 取当前时间的方式，默认 Date.now。用于测试，或对齐服务器时钟 */
    now?: () => number;
    /** 结束时是否给读屏播报一次 */
    announce?: boolean;
    /** 倒计时前面的说明（仅读屏可听），如「订单剩余支付时间」 */
    label?: string;
  }>(),
  {
    format: "auto",
    now: undefined,
    announce: true,
    label: "",
  },
);

const emit = defineEmits<{
  /** 走到 0 时触发一次。换一个已过期的 target 会再触发一次 */
  finish: [];
}>();

const { t } = useUiLocale();

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** 剩余总毫秒 */
  total: number;
  finished: boolean;
}

/** 挂载前不显示数字：见文件头的 SSR 说明。 */
const ready = ref(false);
const finished = ref(false);
/** 这个倒计时是否真的跑过（见过 > 0 的剩余）。首次挂载就过期时不播报。 */
const everRan = ref(false);

const targetMs = computed(() => {
  const value = props.target;
  const ms = value instanceof Date ? value.getTime() : Number(value);
  return Number.isFinite(ms) ? ms : 0;
});

function nowMs(): number {
  return props.now ? props.now() : Date.now();
}

const remaining = ref(0);

/* 显示用向上取整：剩 0.4 秒时应当还显示「1 秒」，与秒表的直觉一致；
   到 0 才真正变成 00:00:00。 */
const parts = computed<CountdownParts>(() => {
  const total = ready.value ? Math.ceil(remaining.value / 1000) * 1000 : 0;
  const seconds = Math.floor(total / 1000);
  return {
    days: Math.floor(seconds / 86400),
    hours: Math.floor(seconds / 3600) % 24,
    minutes: Math.floor(seconds / 60) % 60,
    seconds: seconds % 60,
    total: ready.value ? remaining.value : 0,
    finished: finished.value,
  };
});

const pad = (n: number) => String(n).padStart(2, "0");

const text = computed(() => {
  if (!ready.value) {
    /* 占位符按格式给同样的形状，避免首帧 → 第一秒之间宽度跳一下。
       天数的单位走语言包，不写死「天」—— 英文环境下占位符里出现
       一个汉字是很显眼的缺陷。 */
    return props.format === "dhms"
      ? `${t("countdown.day", { n: "–" })} --:--:--`
      : "--:--:--";
  }
  const p = parts.value;
  const clock = `${pad(p.hours)}:${pad(p.minutes)}:${pad(p.seconds)}`;
  if (p.days > 0 || props.format === "dhms") {
    return `${t("countdown.day", { n: p.days })} ${clock}`;
  }
  return clock;
});

const announcement = computed(() =>
  props.announce && finished.value && everRan.value ? t("countdown.finished") : "",
);

/* ---------- 计时 ----------
   每次都用「目标 − 现在」重算，定时器只负责决定「什么时候再算一次」。
   累减（subtracting one second per tick）会在后台标签被节流时累积误差。 */
let timer = 0;

function clearTimer(): void {
  if (timer) window.clearTimeout(timer);
  timer = 0;
}

function tick(): void {
  clearTimer();
  const left = Math.max(0, targetMs.value - nowMs());
  remaining.value = left;

  if (left <= 0) {
    if (!finished.value) {
      finished.value = true;
      emit("finish");
    }
    return;
  }

  if (finished.value) finished.value = false;
  everRan.value = true;

  /* 下一次「显示值会变」的时刻：当前秒长的余数。
     正好落在整秒上时等满一秒，否则 0 延时会变成忙循环。 */
  const mod = left % 1000;
  const delay = Math.max(16, mod === 0 ? 1000 : mod) + 20;
  timer = window.setTimeout(tick, delay);
}

/* 后台标签的 setTimeout 会被节流到 1 秒、甚至 1 分钟一次 ——
   切回来时不能等下一个 tick，立刻按真实时间重算一次。 */
function onWake(): void {
  if (typeof document === "undefined" || document.visibilityState === "visible") tick();
}

watch(targetMs, () => {
  finished.value = false;
  tick();
});

onMounted(() => {
  ready.value = true;
  tick();
  document.addEventListener("visibilitychange", onWake);
  window.addEventListener("focus", onWake);
});

onBeforeUnmount(() => {
  clearTimer();
  document.removeEventListener("visibilitychange", onWake);
  window.removeEventListener("focus", onWake);
});
</script>
