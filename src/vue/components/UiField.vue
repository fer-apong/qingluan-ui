<template>
  <div class="field">
    <!-- 字段模式：label 用 for 指向控件；组模式：用 id + aria-labelledby 指向一组 -->
    <label v-if="isField && (label || $slots.label)" :id="labelId" :class="labelClass" :for="id">
      <slot name="label">{{ label }}</slot>
      <span v-if="optional" class="field__mark">{{ t("field.optional") }}</span>
    </label>
    <span v-else-if="label || $slots.label" :id="labelId" :class="labelClass">
      <slot name="label">{{ label }}</slot>
      <span v-if="optional" class="field__mark">{{ t("field.optional") }}</span>
    </span>

    <slot
      :id="isField ? id : undefined"
      :label-id="labelId"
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
   UiField —— 字段容器（给自绘控件用）
   ─────────────────────────────────────────────────────────
   现成组件（UiInput / UiSelect / …）自带 label / hint / error，
   页面里用不到它。它面向「你要在自己的组件内部包一层」的场景：
   写一个自绘控件，又想要同样的标签行、提示行与读屏连线。

   两种关联模式，由 as 决定：

     as="field"（默认）  标签是 <label for>，指向单个控件
                         插槽给 id，绑到控件的 id 上
     as="group"          标签是 <span id>，供 aria-labelledby 引用
                         （一组选项没有「那一个」控件可以 for）

   ⚠️ label 元素在两种模式下都带 id：非原生元素（div[role=slider]、
      自定义下拉的按钮）无法被 <label for> 关联 —— 浏览器只认
      labelable element。那种控件只能走 aria-labelledby，所以
      labelId 必须始终可得。

   ⚠️ 一对一：一个 UiField 管一个控件或一组。整页自绘字段就每项包一个。
      它不持有状态、不发事件、不参与数据流，所以 v-for 里逐项包裹没有
      额外成本，id 也天然唯一。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 标签文字。不传且未提供 label 插槽时不渲染标签行 */
    label?: string;
    /** 帮助文字，显示在控件下方 */
    hint?: string;
    /** 错误文字。有值时改用它，并把 invalid 置为 true */
    error?: string;
    /** 必填：标签后出现 * */
    required?: boolean;
    /** 选填：标签后出现「选填」 */
    optional?: boolean;
    /** 禁用态，透传给控件 */
    disabled?: boolean;
    /**
     * 关联方式。
     * field：标签是 <label for>，用于单个控件（默认）
     * group：标签是 <span id>，用于一组选项或无法 for 的自绘控件
     */
    as?: "field" | "group";
    /** 覆盖自动生成的 id */
    id?: string;
    /** 标签仅读屏可见：挂 u-sr-only，元素与 id 都保留 ——
        aria-labelledby / label for 连线不断，读屏名称不丢。
        面向「可见标题冗余」的容器型控件（如侧栏里唯一的树）。 */
    labelSrOnly?: boolean;
  }>(),
  {
    label: "",
    hint: "",
    error: "",
    required: false,
    optional: false,
    disabled: false,
    as: "field",
    id: undefined,
    labelSrOnly: false,
  },
);

const { t } = useUiLocale();

const uid = useId();
const baseId = computed(() => props.id ?? `field-${uid}`);
const isField = computed(() => props.as === "field");

/** 控件 id。组模式下没有单一控件 */
const id = computed(() => baseId.value);
/** 标签元素的 id。两种模式都可用，供 aria-labelledby 引用 */
const labelId = computed(() => `${baseId.value}-label`);
const hintId = computed(() => `${baseId.value}-hint`);
const errorId = computed(() => `${baseId.value}-error`);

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
    "u-sr-only": props.labelSrOnly,
  },
]);

defineExpose({ hintId, errorId, labelId });
</script>
