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
        class="choice-cards"
        :style="columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined"
        role="radiogroup"
        :aria-labelledby="label ? labelId : undefined"
        :aria-describedby="describedBy"
        :aria-invalid="invalid"
      >
        <label
          v-for="opt in options"
          :key="String(opt.value)"
          class="choice-card"
          :class="{ 'choice-card--disabled': opt.disabled || disabled }"
        >
          <!-- ⚠️ 两个类名都要：choice__input 承载选中 / 禁用的全部状态样式
               （.choice__input:checked + .choice__mark …），choice-card__input
               是卡片式的公共别名，文档站与已发布版本都在用。
               只写后者的话，卡片边框会变（:has 用的是它），但里面的单选圆圈
               完全不动 —— 实测选中态仍是 surface-card 底 + border-strong 边。 -->
          <input
            type="radio"
            class="choice__input choice-card__input"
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
    </template>
  </UiField>
</template>

<script setup lang="ts">
import { computed, useId } from "vue";
import UiField from "./UiField.vue";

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
    /** 必填标记：标签后出现 * */
    required?: boolean;
    /** 选填标记：标签后出现「选填」 */
    optional?: boolean;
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
    required: false,
    optional: false,
    disabled: false,
    name: undefined,
    columns: undefined,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: string | number];
}>();

/* 同组单选必须共用 name 才会互通：没传 name 时用 useId 造一个 */
const uid = useId();
const groupName = computed(() => props.name ?? `card-${uid}`);

function select(value: string | number): void {
  emit("update:modelValue", value);
}
</script>
