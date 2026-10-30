<template>
  <UiRadioGroup v-if="variant === 'md'" v-model="a" label="方案" :options="plans" />

  <UiRadioGroup v-else-if="variant === 'row'" v-model="b" label="配送方式" direction="row" :options="delivery" />

  <UiRadioGroup v-else-if="variant === 'required'" v-model="c" label="付款方式" required :options="payments" />

  <UiRadioGroup
    v-else-if="variant === 'error'"
    v-model="d"
    label="方案"
    required
    error="请选择一个方案"
    :options="plans"
  />

  <UiRadioGroup
    v-else-if="variant === 'disabled'"
    v-model="e"
    label="已锁定"
    disabled
    hint="提交后不可更改"
    :options="plans"
  />

  <UiRadioGroup
    v-else-if="variant === 'option-disabled'"
    v-model="f"
    label="方案"
    :options="mixed"
    hint="「定制方案」需单独联系"
  />
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiRadioGroup } from "@/vue";
import type { RadioOption } from "@/vue";

/* ============================================================
   UiRadioGroup 演示岛（单形式）
   ------------------------------------------------------------
   ⚠️ 新增形式时同步改三处：模板、variant 取值、index.ts 的注册名。
   ============================================================ */

withDefaults(
  defineProps<{
    variant?: "md" | "row" | "required" | "error" | "disabled" | "option-disabled";
  }>(),
  { variant: "md" },
);

const plans: RadioOption[] = [
  { value: "basic", label: "基础方案" },
  { value: "pro", label: "标准方案" },
  { value: "custom", label: "定制方案" },
];

const delivery: RadioOption[] = [
  { value: "pickup", label: "自提" },
  { value: "express", label: "快递" },
];

const payments: RadioOption[] = [
  { value: "transfer", label: "对公转账" },
  { value: "online", label: "在线支付" },
];

const mixed: RadioOption[] = [
  { value: "basic", label: "基础方案" },
  { value: "pro", label: "标准方案" },
  { value: "custom", label: "定制方案", disabled: true },
];

const a = ref<string | number>("basic");
const b = ref<string | number>("express");
const c = ref<string | number>("");
const d = ref<string | number>("");
const e = ref<string | number>("pro");
const f = ref<string | number>("basic");
</script>
