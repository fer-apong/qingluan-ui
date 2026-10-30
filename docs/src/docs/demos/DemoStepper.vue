<template>
  <UiStepper v-if="variant === 'md'" v-model="a" label="数量" suffix="件" :min="1" :max="500" />

  <UiStepper v-else-if="variant === 'at-min'" v-model="b" label="数量" suffix="件" :min="1" :max="500" />

  <UiStepper v-else-if="variant === 'at-max'" v-model="c" label="数量" suffix="件" :min="1" :max="500" />

  <UiStepper v-else-if="variant === 'sm'" v-model="d" label="数量" suffix="件" size="sm" />

  <UiStepper v-else-if="variant === 'lg'" v-model="e" label="数量" suffix="件" size="lg" />

  <UiStepper
    v-else-if="variant === 'step'"
    v-model="f"
    label="数量"
    suffix="件"
    :step-size="10"
    :min="0"
    :max="1000"
  />

  <UiStepper v-else-if="variant === 'error'" v-model="g" label="数量" error="超出库存上限" :max="500" />

  <UiStepper
    v-else-if="variant === 'disabled'"
    v-model="h"
    label="数量"
    suffix="件"
    disabled
    hint="库存锁定，暂不可修改"
  />
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiStepper } from "@/vue";

/* ============================================================
   UiStepper 演示岛（单形式）
   ------------------------------------------------------------
   ⚠️ 新增形式时同步改三处：模板、variant 取值、index.ts 的注册名。
   ============================================================ */

withDefaults(
  defineProps<{
    variant?: "md" | "at-min" | "at-max" | "sm" | "lg" | "step" | "error" | "disabled";
  }>(),
  { variant: "md" },
);

const a = ref(10);
const b = ref(1);
const c = ref(500);
const d = ref(5);
const e = ref(20);
const f = ref(100);
const g = ref(600);
const h = ref(20);
</script>
