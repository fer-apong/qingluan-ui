<template>
  <div class="field">
    <span v-if="label" :id="legendId" class="field__label">{{ label }}</span>

    <div
      class="demo__grid"
      role="radiogroup"
      :aria-labelledby="label ? legendId : undefined"
      :aria-describedby="describedBy"
    >
      <label
        v-for="opt in options"
        :key="String(opt.value)"
        class="choice-card"
        :class="{ 'choice-card--disabled': opt.disabled || disabled }"
      >
        <input
          type="radio"
          class="choice-card__input"
          :name="groupName"
          :value="opt.value"
          :checked="modelValue === opt.value"
          :disabled="opt.disabled || disabled"
          @change="select(opt.value)"
        >
        <span class="choice__mark choice__mark--radio" aria-hidden="true"></span>
        <span class="choice-card__body">
          <span class="choice-card__title">{{ opt.label }}</span>
          <span v-if="opt.desc" class="choice-card__desc">{{ opt.desc }}</span>
        </span>
      </label>
    </div>

    <span v-if="error" :id="errorId" class="field__error">{{ error }}</span>
    <span v-if="hint" :id="hintId" class="field__hint">{{ hint }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed, useId } from "vue";

/* ============================================================
   UiCardSelect —— 卡片式单选
   ------------------------------------------------------------
   当选项光看名字不够、需要一句说明帮用户判断时用（品类、方案、
   配送方式）。整块卡片可点。

   ⚠️ 只支持单选。多选卡片式目前没有组件 —— 多选请用
      UiCheckboxGroup。
   ⚠️ 卡片里的说明文字必须真的提供判断依据。写「推荐」这类
      空话不如不写。
   ============================================================ */

export interface CardOption {
  value: string | number;
  label: string;
  desc?: string;
  disabled?: boolean;
}

const props = withDefaults(
  defineProps<{
    /** 当前选中值 */
    modelValue?: string | number;
    /** 选项 */
    options: CardOption[];
    /** 组标题 */
    label?: string;
    /** 帮助文字 */
    hint?: string;
    /** 错误文字 */
    error?: string;
    /** 整组禁用 */
    disabled?: boolean;
    /** 表单字段名 */
    name?: string;
    /** 列数。默认自适应 */
    columns?: number;
  }>(),
  {
    modelValue: "",
    label: "",
    hint: "",
    error: "",
    disabled: false,
    name: undefined,
    columns: undefined,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: string | number];
}>();

const uid = useId();
const legendId = computed(() => `card-${uid}-label`);
const hintId = computed(() => `card-${uid}-hint`);
const errorId = computed(() => `card-${uid}-error`);
const groupName = computed(() => props.name ?? `card-${uid}`);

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
