<template>
  <div class="field">
    <span v-if="label" :id="legendId" class="field__label">{{ label }}</span>

    <div
      class="choice-group"
      :class="{ 'choice-group--row': direction === 'row' }"
      role="radiogroup"
      :aria-labelledby="label ? legendId : undefined"
      :aria-describedby="describedBy"
    >
      <label
        v-for="opt in options"
        :key="String(opt.value)"
        class="choice"
        :class="{ 'choice--disabled': opt.disabled || disabled }"
      >
        <input
          type="radio"
          class="choice__input"
          :value="opt.value"
          :checked="modelValue === opt.value"
          :disabled="opt.disabled || disabled"
          :name="groupName"
          @change="select(opt.value)"
        >
        <span class="choice__mark choice__mark--radio" aria-hidden="true"></span>
        <span>{{ opt.label }}</span>
      </label>
    </div>

    <span v-if="error" :id="errorId" class="field__error">{{ error }}</span>
    <span v-if="hint" :id="hintId" class="field__hint">{{ hint }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed, useId } from "vue";

/* ============================================================
   UiRadioGroup —— 单选组
   ─────────────────────────────────────────────────────────
   与 UiCheckboxGroup 的区别只有两处：值是单个而不是数组，
   语义是 radiogroup 而不是 group。

   ⚠️ 单选组必须有共同的 name，否则浏览器会把它们当成互不相关
      的独立单选，用户可以同时选中多个。name 不传时自动生成一个
      组内唯一值。
   ============================================================ */

export interface RadioOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

const props = withDefaults(
  defineProps<{
    /** 当前选中值 */
    modelValue?: string | number;
    /** 选项 */
    options: RadioOption[];
    /** 组标题 */
    label?: string;
    /** 帮助文字 */
    hint?: string;
    /** 错误文字 */
    error?: string;
    /** 排列方向 */
    direction?: "column" | "row";
    /** 整组禁用 */
    disabled?: boolean;
    /** 表单字段名 */
    name?: string;
  }>(),
  {
    modelValue: "",
    label: "",
    hint: "",
    error: "",
    direction: "column",
    disabled: false,
    name: undefined,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: string | number];
}>();

const uid = useId();
const legendId = computed(() => `radio-${uid}-label`);
const hintId = computed(() => `radio-${uid}-hint`);
const errorId = computed(() => `radio-${uid}-error`);
const groupName = computed(() => props.name ?? `radio-${uid}`);

const describedBy = computed(() => {
  const ids = [props.error ? errorId.value : "", props.hint ? hintId.value : ""]
    .filter(Boolean)
    .join(" ");
  return ids || undefined;
});

function select(value: string | number): void {
  emit("update:modelValue", value);
}
</script>
