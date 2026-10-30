<template>
  <div class="card-select-demo">
    <UiCardSelect v-if="variant === 'md'" v-model="a" label="选择方案" :options="plans" />

    <UiCardSelect v-else-if="variant === 'two-col'" v-model="b" label="选择方案" :columns="2" :options="plans" />

    <UiCardSelect
      v-else-if="variant === 'required'"
      v-model="c"
      label="选择方案"
      required
      :options="plans"
    />

    <UiCardSelect
      v-else-if="variant === 'error'"
      v-model="d"
      label="选择方案"
      required
      error="请选择一个方案"
      :options="plans"
    />

    <UiCardSelect
      v-else-if="variant === 'option-disabled'"
      v-model="e"
      label="选择方案"
      :options="mixed"
      hint="「定制方案」需单独联系"
    />

    <UiCardSelect
      v-else-if="variant === 'disabled'"
      v-model="f"
      label="选择方案"
      disabled
      hint="提交后不可更改"
      :options="plans"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiCardSelect } from "@/vue";
import type { CardOption } from "@/vue";

/* ============================================================
   UiCardSelect 演示岛（单形式）
   ------------------------------------------------------------
   卡片比单选按钮多了 desc 一行说明，适合「选项之间需要比较」的场合。

   ⚠️ 新增形式时同步改三处：模板、variant 取值、index.ts 的注册名。
   ============================================================ */

withDefaults(
  defineProps<{
    variant?: "md" | "two-col" | "required" | "error" | "option-disabled" | "disabled";
  }>(),
  { variant: "md" },
);

const plans: CardOption[] = [
  { value: "std", label: "标准装", desc: "适合团队日常使用，10 件/套" },
  { value: "trial", label: "试用装", desc: "适合小团队试用，2 件/套" },
  { value: "big", label: "大包装", desc: "50 件/套，价格更优" },
];

const mixed: CardOption[] = [
  { value: "std", label: "标准装", desc: "适合团队日常使用，10 件/套" },
  { value: "trial", label: "试用装", desc: "适合小团队试用，2 件/套", disabled: true },
  { value: "big", label: "大包装", desc: "50 件/套，价格更优" },
];

const a = ref<string | number>("std");
const b = ref<string | number>("std");
const c = ref<string | number>("");
const d = ref<string | number>("");
const e = ref<string | number>("std");
const f = ref<string | number>("big");
</script>
