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
      <div v-if="hasDecoration" class="input-wrap" :class="wrapClass">
        <span v-if="$slots.prefix" class="input-wrap__icon">
          <slot name="prefix" />
        </span>

        <input
          :id="fieldId"
          class="input"
          :class="inputClass"
          :type="type"
          :value="modelValue"
          :placeholder="placeholder"
          :disabled="isDisabled"
          :readonly="readonly"
          :required="required"
          :name="name"
          :autocomplete="autocomplete"
          :inputmode="inputmode"
          :maxlength="maxlength"
          :aria-describedby="describedBy"
          :aria-invalid="invalid || undefined"
          @input="onInput"
          @change="emit('change', ($event.target as HTMLInputElement).value)"
        >

        <button
          v-if="clearable && hasValue && !isDisabled && !readonly"
          class="input-wrap__clear"
          type="button"
          :aria-label="t('input.clear')"
          @click="clear"
        >×</button>

        <span v-if="suffix" class="input-wrap__suffix">{{ suffix }}</span>
      </div>

      <input
        v-else
        :id="fieldId"
        class="input"
        :class="inputClass"
        :type="type"
        :value="modelValue"
        :placeholder="placeholder"
        :disabled="isDisabled"
        :readonly="readonly"
        :required="required"
        :name="name"
        :autocomplete="autocomplete"
        :inputmode="inputmode"
        :maxlength="maxlength"
        :aria-describedby="describedBy"
        :aria-invalid="invalid || undefined"
        @input="onInput"
        @change="emit('change', ($event.target as HTMLInputElement).value)"
      >
    </template>
  </UiField>
</template>

<script setup lang="ts">
import { computed, useSlots } from "vue";
import UiField from "./UiField.vue";
import { useUiLocale } from "../i18n";

/* ============================================================
   UiInput —— 单行输入框
   ─────────────────────────────────────────────────────────
   一个标签就是完整字段：标签、控件、帮助文字、错误提示、无障碍
   连线全部由组件接好。使用者不需要写 for / id / aria-*。

   ⚠️ v-model 用 modelValue，输入时实时同步（不是 change 才同步），
      这样「清除」按钮和字符计数能与输入保持同一帧。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 输入值 */
    modelValue?: string | number;
    /** 标签文字 */
    label?: string;
    /** 帮助文字 */
    hint?: string;
    /** 错误文字。有值时控件标红并标记 aria-invalid */
    error?: string;
    /** 必填 */
    required?: boolean;
    /** 选填（标签后出现「选填」） */
    optional?: boolean;
    /** 原生 type */
    type?: "text" | "email" | "tel" | "password" | "search" | "url" | "number";
    /** 占位文字 */
    placeholder?: string;
    /** 尺寸 */
    size?: "sm" | "md" | "lg";
    /** 禁用 */
    disabled?: boolean;
    /** 只读 */
    readonly?: boolean;
    /** 有内容时显示清除按钮 */
    clearable?: boolean;
    /** 右侧单位，如「件」「元」 */
    suffix?: string;
    /** 表单字段名 */
    name?: string;
    /** 自动填充提示 */
    autocomplete?: string;
    /** 移动端键盘类型 */
    inputmode?: "text" | "numeric" | "decimal" | "tel" | "email" | "url" | "search";
    /** 最大字符数 */
    maxlength?: number;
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
    type: "text",
    placeholder: "",
    size: "md",
    disabled: false,
    readonly: false,
    clearable: false,
    suffix: "",
    name: undefined,
    autocomplete: undefined,
    inputmode: undefined,
    maxlength: undefined,
    id: undefined,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: string];
  change: [value: string];
  clear: [];
}>();

const slots = useSlots();
const { t } = useUiLocale();

const hasValue = computed(() => String(props.modelValue ?? "").length > 0);
const hasDecoration = computed(
  () => Boolean(slots.prefix) || props.clearable || Boolean(props.suffix),
);

const wrapClass = computed(() => ({
  "input-wrap--suffix": Boolean(props.suffix) && !props.clearable,
  "input-wrap--clear": props.clearable && !props.suffix,
}));

const inputClass = computed(() => ({
  "input--sm": props.size === "sm",
  "input--lg": props.size === "lg",
  "input--error": Boolean(props.error),
}));

function onInput(event: Event): void {
  emit("update:modelValue", (event.target as HTMLInputElement).value);
}

function clear(): void {
  emit("update:modelValue", "");
  emit("clear");
}
</script>
