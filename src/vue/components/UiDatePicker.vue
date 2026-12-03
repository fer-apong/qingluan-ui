<template>
  <UiField
    :label="label"
    :hint="hint"
    :error="error"
    :required="required"
    :optional="optional"
    :disabled="disabled"
  >
    <template #default="{ id, labelId, describedBy, invalid, disabled: fieldDisabled }: any">
      <UiPopover
        :id="id"
        class="select-trigger"
        :class="{ 'input--error': Boolean(error) }"
        role="dialog"
        :offset="8"
        :disabled="fieldDisabled"
        :model-value="open"
        :aria-labelledby="label ? labelId : undefined"
        :aria-describedby="describedBy"
        :aria-invalid="invalid"
        @update:model-value="onOpenChange"
      >
      <template #trigger>
        <span v-if="!display" class="select-trigger__placeholder">
          {{ placeholder || (isRange ? t("date.rangePlaceholder") : t("date.placeholder")) }}
        </span>
        <span v-else>{{ display }}</span>
      </template>

      <div class="dp">
        <!-- 区间模式的起点常驻行。翻到别的月份后起点会离开可视范围，
             没有这一行用户就会失去「我点了哪儿」的参照。
             起点可点击，直接跳回它所在的月份。 -->
        <div v-if="isRange" class="dp__range-head">
          <button
            type="button"
            class="dp__range-start"
            :class="{ 'dp__range-start--empty': !rangeStart }"
            :aria-label="t('date.rangePickStart')"
            :disabled="!rangeStart"
            @click="jumpTo(rangeStart)"
          >{{ rangeStart || t("date.rangePickStart") }}</button>
          <span class="dp__range-arrow" aria-hidden="true">→</span>
          <span class="dp__range-end" :class="{ 'dp__range-end--waiting': rangeStart && !rangeEnd }">
            {{ rangeEnd || (rangeStart ? t("date.rangePickEnd") : t("date.rangePickEnd")) }}
          </span>
        </div>

        <div class="dp__head">
          <button
            type="button"
            class="dp__title"
            :aria-label="t('date.pickMonth')"
            :aria-expanded="pickerOpen"
            @click="pickerOpen = !pickerOpen"
          >{{ year }} 年 {{ month + 1 }} 月<span class="dp__caret" aria-hidden="true"></span></button>
          <span class="dp__nav">
            <button type="button" :aria-label="t('date.prevMonth')" @click="shiftMonth(-1)">‹</button>
            <button type="button" :aria-label="t('date.nextMonth')" @click="shiftMonth(1)">›</button>
          </span>
        </div>

        <!-- 年月快速跳转。区间可以跨好几年，只能一个月一个月翻的话，
             「近一年」这类选择要按十几次。 -->
        <div v-if="pickerOpen" class="dp__picker">
          <div class="dp__picker-head">
            <button type="button" :aria-label="t('date.prevYear')" @click="pickerYear -= 1">‹</button>
            <span>{{ pickerYear }}</span>
            <button type="button" :aria-label="t('date.nextYear')" @click="pickerYear += 1">›</button>
          </div>
          <div class="dp__picker-grid">
            <button
              v-for="(name, index) in monthLabels"
              :key="name"
              type="button"
              class="dp__picker-month"
              :class="{ 'dp__picker-month--current': pickerYear === year && index === month }"
              @click="pickMonth(pickerYear, index)"
            >{{ name }}</button>
          </div>
        </div>

        <div v-else class="dp__grid">
          <span v-for="d in weekdayLabels" :key="d" class="dp__dow">{{ d }}</span>
          <button
            v-for="cell in cells"
            :key="cell.key"
            type="button"
            class="dp__d"
            :class="{
              'dp__d--muted': !cell.inMonth,
              'dp__d--sel': cell.isStart || cell.isEnd,
              'dp__d--range-start': cell.isStart && hasBothEnds,
              'dp__d--range-end': cell.isEnd && hasBothEnds,
              'dp__d--in-range': cell.inRange && !cell.isStart && !cell.isEnd,
              'dp__d--today': cell.iso === todayIso,
            }"
            :disabled="isDisabled(cell.iso)"
            :aria-pressed="isRange ? undefined : cell.iso === modelValue"
            :aria-current="cell.iso === todayIso ? 'date' : undefined"
            @click="pick(cell.iso)"
          >{{ cell.day }}</button>
        </div>

        <div class="dp__foot">
          <span v-if="isRange && rangeStart && rangeEnd" class="dp__summary">
            {{ rangeStart }} – {{ rangeEnd }} · {{ t("date.rangeDays", { n: rangeDayCount }) }}
          </span>
          <span v-else class="dp__summary">{{ footerHint }}</span>
          <button type="button" class="dp__link" @click="clear">{{ t("date.clear") }}</button>
        </div>
      </div>
      </UiPopover>
    </template>
  </UiField>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import UiField from "./UiField.vue";
import UiPopover from "./UiPopover.vue";
import { useUiLocale } from "../i18n";

/* ============================================================
   UiDatePicker —— 日期选择（自绘日历）
   ------------------------------------------------------------
   单值与区间两种模式，由是否传 range 决定：

     v-model="day"             单值，值是 ISO 字符串
     v-model:range="[a, b]"    区间，两端都是 ISO 字符串

   区间模式是两步选择：点第一下定起点、点第二下定终点。
   两次点击之间面板不关，起点常驻在顶部，可以点它跳回那个月。

   ⚠️ 优先考虑原生 input[type=date]：移动端会唤起系统滚轮，
      可用性远好于自绘。只有确认需要自绘（比如要限制可选范围、
      要区间选择、要和品牌视觉完全一致）时才用这个组件。

   ⚠️ 中文日历从周一开始，不是周日 —— 这是本地化的一部分。

   ⚠️ 首屏不依赖当前时间：`todayIso` 在 setup 里算一次，
      不要每帧读 Date.now()，否则 SSR 水合会不一致。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 选中日期，ISO 格式 "YYYY-MM-DD"；空串表示未选 */
    modelValue?: string;
    /** 区间值 [起, 止]。传了它就是区间模式，modelValue 不参与 */
    range?: [string, string];
    /** 标签 */
    label?: string;
    /** 帮助文字 */
    hint?: string;
    /** 错误文字 */
    error?: string;
    /** 必填标记：标签后出现 * */
    required?: boolean;
    /** 选填标记：标签后出现「选填」 */
    optional?: boolean;
    /** 占位文字 */
    placeholder?: string;
    /** 最早可选日期 */
    min?: string;
    /** 最晚可选日期 */
    max?: string;
    /** 禁用 */
    disabled?: boolean;
  }>(),
  {
    modelValue: "",
    range: undefined,
    label: "",
    hint: "",
    error: "",
    required: false,
    optional: false,
    placeholder: "",
    min: undefined,
    max: undefined,
    disabled: false,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: string];
  "update:range": [value: [string, string]];
}>();

const { t } = useUiLocale();

const open = ref(false);
const pickerOpen = ref(false);
const today = new Date();
const todayIso = isoOf(today);

const isRange = computed(() => props.range !== undefined);

const rangeStart = computed(() => props.range?.[0] ?? "");
const rangeEnd = computed(() => props.range?.[1] ?? "");

/* 不另存一份「点了第一下、等第二下」的内部状态：
   props.range 的 ["2026-10-05", ""] 本身就是它的持久表示 ——
   再存一份内部 ref，两边迟早对不上（关面板重开时最明显：
   内部那份被清掉，props 里却还留着起点）。 */

/* 视图月份：初始跟随选中值 / 区间起点，没有就跟随今天 */
const anchor = parseIso(props.range?.[0] || props.modelValue) ?? today;
const year = ref(anchor.getFullYear());
const month = ref(anchor.getMonth());

/* 年月面板当前显示哪一年 */
const pickerYear = ref(year.value);

const monthLabels = computed(() => t("date.months").split(","));

watch(
  () => props.modelValue,
  (next) => {
    if (isRange.value) return;
    const parsed = parseIso(next);
    if (parsed) {
      year.value = parsed.getFullYear();
      month.value = parsed.getMonth();
    }
  },
);

/* 区间值从外部变化时（比如「清除」或业务代码回填），视图跟着起点走 */
watch(
  () => props.range,
  (next) => {
    if (!next) return;
    const parsed = parseIso(next[0]);
    if (parsed && !next[1]) {
      year.value = parsed.getFullYear();
      month.value = parsed.getMonth();
    }
  },
);

const weekdayLabels = computed(() => t("date.weekdays").split(","));

const display = computed(() => {
  if (isRange.value) {
    if (!rangeStart.value && !rangeEnd.value) return "";
    return `${rangeStart.value || "…"} – ${rangeEnd.value || "…"}`;
  }
  return props.modelValue || "";
});

/* 底部那行提示：区间模式在不同阶段说不同的话。 */
const footerHint = computed(() => {
  if (!isRange.value) return `${t("date.today")} · ${todayIso}`;
  if (!rangeStart.value) return t("date.rangePickStart");
  return t("date.rangePickEnd");
});

const rangeDayCount = computed(() => {
  const a = parseIso(rangeStart.value);
  const b = parseIso(rangeEnd.value);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86400000) + 1;
});

interface Cell {
  key: string;
  iso: string;
  day: number;
  inMonth: boolean;
  isStart: boolean;
  isEnd: boolean;
  inRange: boolean;
}

/* 高亮判断对每个格子独立算，所以跨月、跨年没有特例：
   只要 iso 落在两个端点之间就算「在内」。 */
const activeStart = computed(() => rangeStart.value);
const activeEnd = computed(() => rangeEnd.value);
/* 两端都在时，区间才连成一条带（起点右侧、终点左侧抹掉圆角）。
   只选了起点时它是个孤立的选中块，四角都要圆。 */
const hasBothEnds = computed(() => Boolean(activeStart.value && activeEnd.value));

const cells = computed<Cell[]>(() => {
  const first = new Date(year.value, month.value, 1);
  /* JS 的 getDay()：0 是周日。转成「周一为 0」的偏移 */
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(year.value, month.value, 1 - offset);

  const out: Cell[] = [];
  for (let i = 0; i < 42; i += 1) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const iso = isoOf(d);
    const isStart = Boolean(activeStart.value) && iso === activeStart.value;
    const isEnd = Boolean(activeEnd.value) && iso === activeEnd.value;
    const inRange =
      Boolean(hasBothEnds.value) && iso > activeStart.value && iso < activeEnd.value;
    out.push({
      key: iso,
      iso,
      day: d.getDate(),
      inMonth: d.getMonth() === month.value,
      isStart,
      isEnd,
      inRange,
    });
  }
  return out;
});

function isoOf(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseIso(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function shiftMonth(delta: number): void {
  const next = new Date(year.value, month.value + delta, 1);
  year.value = next.getFullYear();
  month.value = next.getMonth();
}

function pickMonth(y: number, m: number): void {
  year.value = y;
  month.value = m;
  pickerOpen.value = false;
}

/* 跳到某个 ISO 所在月。用于顶部那个起点按钮。 */
function jumpTo(iso: string): void {
  const parsed = parseIso(iso);
  if (!parsed) return;
  year.value = parsed.getFullYear();
  month.value = parsed.getMonth();
  pickerOpen.value = false;
}

function isDisabled(iso: string): boolean {
  if (props.min && iso < props.min) return true;
  if (props.max && iso > props.max) return true;
  return false;
}

function onOpenChange(value: boolean): void {
  open.value = value;
  /* 每次打开都回到干净状态：年月面板不该跨次沿用。
     pickerYear 跟着当前视图，避免上次翻到别的年份。 */
  if (value) {
    pickerOpen.value = false;
    pickerYear.value = year.value;
  }
}

function pick(iso: string): void {
  if (iso && isDisabled(iso)) return;

  if (!isRange.value) {
    emit("update:modelValue", iso);
    open.value = false;
    return;
  }

  /* 第一下：定起点，面板保持打开等第二下。
     状态就是 range = [iso, ""]，由使用方回填。 */
  if (!rangeStart.value) {
    if (!iso) return;
    emit("update:range", [iso, ""]);
    return;
  }

  /* 还在等终点 */
  if (!rangeEnd.value) {
    /* 第二下早于起点时「重启区间」，不是静默忽略、也不是交换两端。
       交换会让用户困惑「我明明点的是结束」；忽略则是点了没反应。 */
    if (iso < rangeStart.value) {
      emit("update:range", [iso, ""]);
      return;
    }
    emit("update:range", [rangeStart.value, iso]);
    open.value = false;
    return;
  }

  /* 已经有完整区间时再点一次 —— 从头开始一个新的区间 */
  if (!iso) return;
  emit("update:range", [iso, ""]);
}

function clear(): void {
  if (isRange.value) {
    emit("update:range", ["", ""]);
  } else {
    emit("update:modelValue", "");
  }
  open.value = false;
}
</script>
