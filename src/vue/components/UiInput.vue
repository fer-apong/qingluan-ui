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
          :type="shownType"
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

        <button
          v-if="hasEye && !isDisabled && !readonly"
          class="input-wrap__toggle"
          type="button"
          :aria-label="visible ? t('input.hidePassword') : t('input.showPassword')"
          :aria-pressed="visible"
          @click="togglePassword"
        >
          <UiIcon :name="visible ? 'eye-off' : 'eye'" :size="16" />
        </button>

        <span v-if="suffix && !hasEye" class="input-wrap__suffix">{{ suffix }}</span>
      </div>

      <input
        v-else
        :id="fieldId"
        class="input"
        :class="inputClass"
        :type="shownType"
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
import { computed, ref, useSlots } from "vue";
import UiField from "./UiField.vue";
import UiIcon from "./UiIcon.vue";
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
    /** 密码可见切换：type="password" 时右侧显示眼睛按钮，
     *  点击在明文 / 密文之间切换。与 suffix 同传时只保留眼睛按钮 */
    passwordToggle?: boolean;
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
    passwordToggle: false,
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
/** 密码可见切换只对密码框生效；右侧空间优先级：清除 = 眼睛 > 单位 */
const hasEye = computed(() => props.passwordToggle && props.type === "password");
const hasDecoration = computed(
  () => Boolean(slots.prefix) || props.clearable || hasEye.value || Boolean(props.suffix),
);
const visible = ref(false);
/** 眼睛按钮开着且当前可见时，原生 type 换成 text 明文 */
const shownType = computed(() => (hasEye.value && visible.value ? "text" : props.type));

const wrapClass = computed(() => ({
  "input-wrap--suffix": Boolean(props.suffix) && !props.clearable && !hasEye.value,
  "input-wrap--clear": props.clearable && !props.suffix && !hasEye.value,
  "input-wrap--clear-toggle": hasEye.value && props.clearable,
  "input-wrap--toggle": hasEye.value && !props.clearable,
}));

const inputClass = computed(() => ({
  "input--sm": props.size === "sm",
  "input--lg": props.size === "lg",
  "input--error": Boolean(props.error),
}));

function onInput(event: Event): void {
  emit("update:modelValue", (event.target as HTMLInputElement).value);
}

function togglePassword(): void {
  visible.value = !visible.value;
}

function clear(): void {
  emit("update:modelValue", "");
  emit("clear");
}
</script>
