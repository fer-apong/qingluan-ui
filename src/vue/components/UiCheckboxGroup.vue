<template>
  <UiField
    as="group"
    :label="label"
    :hint="hint"
    :error="error"
    :required="required"
    :optional="optional"
    :disabled="disabled"
  >
    <template #default="{ labelId, describedBy, invalid }">
      <div
        class="choice-group"
        :class="{ 'choice-group--row': direction === 'row' }"
        role="group"
        :aria-labelledby="label ? labelId : undefined"
        :aria-describedby="describedBy"
        :aria-invalid="invalid"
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
    </template>
  </UiField>
</template>

<script setup lang="ts">
import UiField from "./UiField.vue";

/* ============================================================
   UiCheckboxGroup —— 多选组
   ─────────────────────────────────────────────────────────
   传一组选项和一个数组，组件负责勾选状态、禁用项与无障碍分组。

   ⚠️ 标签行走 UiField 的 group 模式：标签是 <span id>，容器用
      role="group" + aria-labelledby 指过去。组里没有「那一个」控件
      可以 <label for>，所以必须走 labelledby。早先这里自己复制了一份
      field 标记与 id 计算，改了容易漏其中一处。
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
    /** 必填标记：标签后出现 * */
    required?: boolean;
    /** 选填标记：标签后出现「选填」 */
    optional?: boolean;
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
    required: false,
    optional: false,
    direction: "column",
    disabled: false,
    name: undefined,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: (string | number)[]];
}>();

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
