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
      <textarea
        :id="fieldId"
        class="textarea"
        :class="{ 'input--error': Boolean(error) }"
        :value="modelValue"
        :placeholder="placeholder"
        :rows="rows"
        :maxlength="maxlength"
        :disabled="isDisabled"
        :readonly="readonly"
        :required="required"
        :name="name"
        :aria-describedby="describedBy"
        :aria-invalid="invalid || undefined"
        @input="onInput"
      />

      <div v-if="counting" class="textarea-foot">
        <span>{{ countLabel }}</span>
        <span v-if="maxlength !== undefined">{{ length }} / {{ maxlength }}</span>
        <span v-else>{{ length }} 字符</span>
      </div>
    </template>
  </UiField>
</template>

<script setup lang="ts">
import { computed } from "vue";
import UiField from "./UiField.vue";

/* ============================================================
   UiTextarea —— 多行文本
   ─────────────────────────────────────────────────────────
   高度由内容决定，不跟控件尺寸档走 —— 多行控件的"高度"是行数。

   ⚠️ 设了 maxlength 就默认显示计数。只在写到一半被截断时才发现
      有上限，体验很差；计数要在开始输入前就可见。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 文本内容 */
    modelValue?: string;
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
    /** 占位文字 */
    placeholder?: string;
    /** 可见行数 */
    rows?: number;
    /** 最大字符数。设了它默认显示计数 */
    maxlength?: number;
    /** 是否显示计数，默认跟随 maxlength */
    showCount?: boolean;
    /** 禁用 */
    disabled?: boolean;
    /** 只读 */
    readonly?: boolean;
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
    rows: 4,
    maxlength: undefined,
    showCount: undefined,
    disabled: false,
    readonly: false,
    name: undefined,
    id: undefined,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: string];
}>();

const length = computed(() => props.modelValue.length);
const counting = computed(() => props.showCount ?? props.maxlength !== undefined);
const countLabel = computed(() => "已填写");

function onInput(event: Event): void {
  emit("update:modelValue", (event.target as HTMLTextAreaElement).value);
}
</script>
