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
        :aria-labelledby="label ? labelId : undefined"
        :aria-describedby="describedBy"
        :aria-invalid="invalid"
        @update:model-value="open = $event"
      >
      <template #trigger>
        <span v-if="!display" class="select-trigger__placeholder">
          {{ placeholder || t("date.placeholder") }}
        </span>
        <span v-else>{{ display }}</span>
      </template>

      <div class="dp">
        <div class="dp__head">
          <span class="dp__title">{{ year }} 年 {{ month + 1 }} 月</span>
          <span class="dp__nav">
            <button type="button" :aria-label="t('date.prevMonth')" @click="shiftMonth(-1)">‹</button>
            <button type="button" :aria-label="t('date.nextMonth')" @click="shiftMonth(1)">›</button>
          </span>
        </div>

        <div class="dp__grid">
          <span v-for="d in weekdayLabels" :key="d" class="dp__dow">{{ d }}</span>
          <button
            v-for="cell in cells"
            :key="cell.key"
            type="button"
            class="dp__d"
            :class="{
              'dp__d--muted': !cell.inMonth,
              'dp__d--sel': cell.iso === modelValue,
              'dp__d--today': cell.iso === todayIso,
            }"
            :disabled="isDisabled(cell.iso)"
            @click="pick(cell.iso)"
          >{{ cell.day }}</button>
        </div>

        <div class="dp__foot">
          <span>{{ t("date.today") }} · {{ todayIso }}</span>
          <button type="button" class="dp__link" @click="pick('')">{{ t("date.clear") }}</button>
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
   值是 ISO 字符串 "YYYY-MM-DD"。

   ⚠️ 优先考虑原生 input[type=date]：移动端会唤起系统滚轮，
      可用性远好于自绘。只有确认需要自绘（比如要限制可选范围、
      要显示双月、要和品牌视觉完全一致）时才用这个组件。

   ⚠️ 中文日历从周一开始，不是周日 —— 这是本地化的一部分。

   ⚠️ 首屏不依赖当前时间：`todayIso` 在 setup 里算一次，
      不要每帧读 Date.now()，否则 SSR 水合会不一致。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 选中日期，ISO 格式 "YYYY-MM-DD"；空串表示未选 */
    modelValue?: string;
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
}>();

const { t } = useUiLocale();

const open = ref(false);
const today = new Date();
const todayIso = isoOf(today);

/* 视图月份：初始跟随选中值，没有就跟随今天 */
const initial = parseIso(props.modelValue) ?? today;
const year = ref(initial.getFullYear());
const month = ref(initial.getMonth());

watch(
  () => props.modelValue,
  (next) => {
    const parsed = parseIso(next);
    if (parsed) {
      year.value = parsed.getFullYear();
      month.value = parsed.getMonth();
    }
  },
);

const weekdayLabels = computed(() => t("date.weekdays").split(","));

const display = computed(() => props.modelValue || "");

interface Cell {
  key: string;
  iso: string;
  day: number;
  inMonth: boolean;
}

const cells = computed<Cell[]>(() => {
  const first = new Date(year.value, month.value, 1);
  /* JS 的 getDay()：0 是周日。转成「周一为 0」的偏移 */
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(year.value, month.value, 1 - offset);

  const out: Cell[] = [];
  for (let i = 0; i < 42; i += 1) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    out.push({
      key: isoOf(d),
      iso: isoOf(d),
      day: d.getDate(),
      inMonth: d.getMonth() === month.value,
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

function isDisabled(iso: string): boolean {
  if (props.min && iso < props.min) return true;
  if (props.max && iso > props.max) return true;
  return false;
}

function pick(iso: string): void {
  if (iso && isDisabled(iso)) return;
  emit("update:modelValue", iso);
  open.value = false;
}
</script>
