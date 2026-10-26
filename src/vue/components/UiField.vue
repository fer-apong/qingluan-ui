<template>
  <div class="field">
    <label v-if="label || $slots.label" :class="labelClass" :for="id">
      <slot name="label">{{ label }}</slot>
      <span v-if="optional" class="field__mark">{{ t("field.optional") }}</span>
    </label>

    <slot
      :id="id"
      :described-by="describedBy"
      :invalid="invalid"
      :disabled="disabled"
    />

    <span v-if="error" :id="errorId" class="field__error">{{ error }}</span>
    <span v-if="hint" :id="hintId" class="field__hint">{{ hint }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed, useId } from "vue";
import { useUiLocale } from "../i18n";

/* ============================================================
   UiField —— 字段容器
   ─────────────────────────────────────────────────────────
   把「标签 → 控件 → 错误 / 帮助文字」这套结构连同无障碍连线一次
   性接好：label 的 for、控件的 id、aria-describedby 指向提示文字、
   aria-invalid 表示错误。

   ⚠️ 为什么值得单独做一个组件：
      手写这套标记时，`for` 忘了写或写错 id 是最常见的静默错误 ——
      页面看起来完全正常，只是点标签不聚焦、读屏不播报。
      让容器生成 id 并往下传，这类错误从结构上不会发生。

   用法（自绘控件）：
     <UiField label="采购数量" hint="含税">
       <template #default="{ id, describedBy, invalid }">
         <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid" class="input">
       </template>
     </UiField>

   输入类组件（UiInput / UiSelect / UiTextarea）内部已经用了它，
   常规场景直接用那些组件即可。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 标签文字。不传且未提供 label 插槽时不渲染标签行 */
    label?: string;
    /** 帮助文字，显示在控件下方 */
    hint?: string;
    /** 错误文字。有值时改用它，并把控件标记为 invalid */
    error?: string;
    /** 必填：标签后出现 * */
    required?: boolean;
    /** 选填：标签后出现「选填」 */
    optional?: boolean;
    /** 禁用态，透传给控件 */
    disabled?: boolean;
    /** 覆盖自动生成的 id */
    id?: string;
  }>(),
  {
    label: "",
    hint: "",
    error: "",
    required: false,
    optional: false,
    disabled: false,
    id: undefined,
  },
);

const { t } = useUiLocale();

const uid = useId();
const fieldId = computed(() => props.id ?? `field-${uid}`);
const id = computed(() => fieldId.value);
const hintId = computed(() => `${fieldId.value}-hint`);
const errorId = computed(() => `${fieldId.value}-error`);

/* 往下传 true / undefined 而不是 true / false：
   使用者会写 :aria-invalid="invalid"，若给 false 会渲染成
   aria-invalid="false" —— 语义没错但多余，而且容易让人以为
   必须显式写。给 undefined 时属性整个不出现。 */
const invalid = computed(() => (props.error ? true : undefined));

/* 两个 id 都挂上：错误出现时帮助文字仍然有效，读屏一起播报。 */
const describedBy = computed(() => {
  const ids = [props.error ? errorId.value : "", props.hint ? hintId.value : ""]
    .filter(Boolean)
    .join(" ");
  return ids || undefined;
});

const labelClass = computed(() => [
  "field__label",
  {
    "field__label--required": props.required,
    "field__label--optional": props.optional,
  },
]);

defineExpose({ hintId, errorId });
</script>
