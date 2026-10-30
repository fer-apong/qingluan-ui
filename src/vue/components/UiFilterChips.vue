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
      class="checkline"
      role="group"
      :aria-labelledby="label ? labelId : undefined"
      :aria-describedby="describedBy"
      :aria-invalid="invalid"
    >
      <label
        v-for="opt in options"
        :key="String(opt.value)"
        class="checkline__item"
      >
        <input
          type="checkbox"
          :value="opt.value"
          :checked="modelValue.includes(opt.value)"
          :disabled="opt.disabled || disabled"
          @change="toggle(opt.value, ($event.target as HTMLInputElement).checked)"
        >
        {{ opt.label }}
      </label>
    </div>

    </template>
  </UiField>
</template>

<script setup lang="ts">
import UiField from "./UiField.vue";

/* ============================================================
   UiFilterChips —— 行内筛选胶囊
   ─────────────────────────────────────────────────────────
   筛选栏用的多选胶囊。高度取小号控件档（32px），一排十几个不至于
   占掉半行；触摸设备上视觉不变，点击区单独撑到 44px。

   ⚠️ 选中是整块填色，不画勾 —— 加勾会把每项撑宽、文字左移，
      点选时整条筛选栏跟着跳动。
   ⚠️ 需要「勾选」语义时用 UiCheckboxGroup，不要用这个。
   ============================================================ */

export interface ChipOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

const props = withDefaults(
  defineProps<{
    /** 已选值数组 */
    modelValue?: (string | number)[];
    /** 选项 */
    options: ChipOption[];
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
    /** 整组禁用 */
    disabled?: boolean;
  }>(),
  {
    modelValue: () => [],
    label: "",
    hint: "",
    error: "",
    required: false,
    optional: false,
    disabled: false,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: (string | number)[]];
}>();

function toggle(value: string | number, checked: boolean): void {
  const next = checked
    ? [...props.modelValue, value]
    : props.modelValue.filter((v) => v !== value);
  emit("update:modelValue", next);
}
</script>
