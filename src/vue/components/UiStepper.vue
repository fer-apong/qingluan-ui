<template>
  <UiField
    :label="label"
    :hint="hint"
    :error="error"
    :required="required"
    :optional="optional"
    :disabled="disabled"
  >
    <template #default="{ id: fieldId, describedBy, invalid, disabled: isDisabled }">
      <!-- 单位在带边框的按钮组外面：它是这个字段的单位说明，不是可点的
           控件的一部分。放进去会让右侧多出一段空白边框。 -->
      <div class="stepper-row">
        <div class="stepper" :class="{ 'stepper--sm': size === 'sm', 'stepper--lg': size === 'lg', 'stepper--disabled': isDisabled }">
          <button
            type="button"
            class="stepper__btn"
            :disabled="isDisabled || value <= min"
            :aria-label="t('stepper.decrease')"
            @click="step(-1)"
          >−</button>

          <input
            :id="fieldId"
            class="stepper__input"
            type="number"
            :value="value"
            :min="min"
            :max="max"
            :step="stepSize"
            :disabled="isDisabled"
            :aria-describedby="describedBy"
            :aria-invalid="invalid || undefined"
            :aria-label="label ? undefined : t('stepper.value')"
            @change="onInput"
          >

          <button
            type="button"
            class="stepper__btn"
            :disabled="isDisabled || value >= max"
            :aria-label="t('stepper.increase')"
            @click="step(1)"
          >+</button>
        </div>

        <span v-if="suffix" class="stepper__suffix">{{ suffix }}</span>
      </div>
    </template>
  </UiField>
</template>

<script setup lang="ts">
import { computed } from "vue";
import UiField from "./UiField.vue";
import { useUiLocale } from "../i18n";

/* ============================================================
   UiStepper —— 数字步进器
   ─────────────────────────────────────────────────────────
   数量加减场景。比纯输入框多两个按钮，减少键入。

   ⚠️ 到边界时禁用对应按钮，而不是让数字不变 —— 点了没反应会让
      用户以为页面卡住。
   ⚠️ 原生上下箭头必须隐藏（样式里已做），否则会出现两套步进控件。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 当前值 */
    modelValue?: number;
    /** 标签文字 */
    label?: string;
    /** 帮助文字 */
    hint?: string;
    /** 错误文字 */
    error?: string;
    /** 必填 */
    required?: boolean;
    /** 选填 */
    optional?: boolean;
    /** 下限 */
    min?: number;
    /** 上限 */
    max?: number;
    /** 每次增减的步长 */
    stepSize?: number;
    /** 右侧单位 */
    suffix?: string;
    /** 尺寸 */
    size?: "sm" | "md" | "lg";
    /** 禁用 */
    disabled?: boolean;
  }>(),
  {
    modelValue: 0,
    label: "",
    hint: "",
    error: "",
    required: false,
    optional: false,
    min: 0,
    max: 9999,
    stepSize: 1,
    suffix: "",
    size: "md",
    disabled: false,
  },
);

const { t } = useUiLocale();

const emit = defineEmits<{
  "update:modelValue": [value: number];
}>();

const value = computed(() => clamp(props.modelValue));

function clamp(n: number): number {
  if (Number.isNaN(n)) return props.min;
  return Math.min(Math.max(n, props.min), props.max);
}

function step(direction: 1 | -1): void {
  const next = clamp(value.value + direction * props.stepSize);
  if (next === value.value) return;
  emit("update:modelValue", next);
}

function onInput(event: Event): void {
  const next = clamp(Number((event.target as HTMLInputElement).value));
  emit("update:modelValue", next);
}
</script>
