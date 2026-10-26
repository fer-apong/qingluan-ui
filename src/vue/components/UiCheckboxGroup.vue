<template>
  <div class="field">
    <span v-if="label" :id="legendId" class="field__label">{{ label }}</span>

    <div
      class="choice-group"
      :class="{ 'choice-group--row': direction === 'row' }"
      role="group"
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
          type="checkbox"
          class="choice__input"
          :value="opt.value"
          :checked="isChecked(opt.value)"
          :disabled="opt.disabled || disabled"
          :name="name"
          @change="toggle(opt.value, ($event.target as HTMLInputElement).checked)"
        >
        <span class="choice__mark" aria-hidden="true"></span>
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
   UiCheckboxGroup —— 多选组
   ─────────────────────────────────────────────────────────
   传一组选项和一个数组，组件负责勾选状态、禁用项与无障碍分组。

   ⚠️ 用 role="group" + aria-labelledby 而不是裸 <div>：
      读屏进入这组选项时会先播报组名，否则用户不知道在选什么。
   ============================================================ */

export interface ChoiceOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

const props = withDefaults(
  defineProps<{
    /** 已选值数组 */
    modelValue?: (string | number)[];
    /** 选项 */
    options: ChoiceOption[];
    /** 组标题 */
    label?: string;
    /** 帮助文字 */
    hint?: string;
    /** 错误文字 */
    error?: string;
    /** 排列方向，≤4 项时可用 row */
    direction?: "column" | "row";
    /** 整组禁用 */
    disabled?: boolean;
    /** 表单字段名 */
    name?: string;
  }>(),
  {
    modelValue: () => [],
    label: "",
    hint: "",
    error: "",
    direction: "column",
    disabled: false,
    name: undefined,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: (string | number)[]];
}>();

const uid = useId();
const legendId = computed(() => `choice-${uid}-label`);
const hintId = computed(() => `choice-${uid}-hint`);
const errorId = computed(() => `choice-${uid}-error`);
const describedBy = computed(() => {
  const ids = [props.error ? errorId.value : "", props.hint ? hintId.value : ""]
    .filter(Boolean)
    .join(" ");
  return ids || undefined;
});

function isChecked(value: string | number): boolean {
  return props.modelValue.includes(value);
}

function toggle(value: string | number, checked: boolean): void {
  const next = checked
    ? [...props.modelValue, value]
    : props.modelValue.filter((v) => v !== value);
  emit("update:modelValue", next);
}
</script>
