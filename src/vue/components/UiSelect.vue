<template>
  <UiField
    :label="label"
    :hint="hint"
    :error="error"
    :required="required"
    :optional="optional"
    :disabled="disabled"
    :id="id"
  >
    <template #default="{ id: fieldId, describedBy, invalid, disabled: isDisabled }">
      <select
        :id="fieldId"
        class="select"
        :class="{ 'select--placeholder': isPlaceholder, 'input--error': Boolean(error) }"
        :value="modelValue"
        :disabled="isDisabled"
        :required="required"
        :name="name"
        :aria-describedby="describedBy"
        :aria-invalid="invalid || undefined"
        @change="onChange"
      >
        <option v-if="placeholder" value="" disabled>{{ placeholder }}</option>
        <option
          v-for="opt in options"
          :key="String(opt.value)"
          :value="opt.value"
          :disabled="opt.disabled"
        >{{ opt.label }}</option>
      </select>
    </template>
  </UiField>
</template>

<script setup lang="ts">
import { computed } from "vue";
import UiField from "./UiField.vue";

/* ============================================================
   UiSelect —— 原生下拉（重绘外观）
   ─────────────────────────────────────────────────────────
   选项数量少（≤10）、不需要搜索或多选时用它。移动端会唤起系统
   滚轮，可用性比自绘弹层好。

   ⚠️ appearance: none 只去掉收起状态的原生外观，展开后的选项面板
      仍由操作系统渲染 —— 字号、行高、配色都改不动。需要完全控制
      面板外观时用 UiPopover + .dropdown__item。
   ============================================================ */

export interface SelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

const props = withDefaults(
  defineProps<{
    /** 当前值 */
    modelValue?: string | number;
    /** 选项列表 */
    options: SelectOption[];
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
    /** 未选择时显示的占位项，同时启用 placeholder 样式 */
    placeholder?: string;
    /** 禁用 */
    disabled?: boolean;
    /** 表单字段名 */
    name?: string;
    /** 覆盖自动生成的 id */
    id?: string;
  }>(),
  {
    modelValue: "",
    label: "",
    hint: "",
    error: "",
    required: false,
    optional: false,
    placeholder: "",
    disabled: false,
    name: undefined,
    id: undefined,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: string];
  change: [value: string];
}>();

const isPlaceholder = computed(
  () => Boolean(props.placeholder) && String(props.modelValue ?? "") === "",
);

function onChange(event: Event): void {
  const value = (event.target as HTMLSelectElement).value;
  emit("update:modelValue", value);
  emit("change", value);
}
</script>
