<template>
  <UiCheckboxGroup v-if="variant === 'md'" v-model="a" label="品类" :options="categories" />

  <UiCheckboxGroup
    v-else-if="variant === 'row'"
    v-model="b"
    label="特性"
    direction="row"
    :options="features"
  />

  <UiCheckboxGroup
    v-else-if="variant === 'required'"
    v-model="c"
    label="服务条款"
    required
    :options="terms"
  />

  <UiCheckboxGroup
    v-else-if="variant === 'error'"
    v-model="d"
    label="品类"
    required
    error="至少选择一个品类"
    :options="categories"
  />

  <UiCheckboxGroup
    v-else-if="variant === 'disabled'"
    v-model="e"
    label="已锁定"
    disabled
    hint="归档后不可修改"
    :options="categories"
  />

  <UiCheckboxGroup
    v-else-if="variant === 'option-disabled'"
    v-model="f"
    label="品类"
    :options="mixed"
    hint="「网络设备」暂停供应"
  />
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiCheckboxGroup } from "@/vue";
import type { ChoiceOption } from "@/vue";

/* ============================================================
   UiCheckboxGroup 演示岛（单形式）
   ------------------------------------------------------------
   ⚠️ 新增形式时同步改三处：模板、variant 取值、index.ts 的注册名。
   ============================================================ */

withDefaults(
  defineProps<{
    variant?: "md" | "row" | "required" | "error" | "disabled" | "option-disabled";
  }>(),
  { variant: "md" },
);

const categories: ChoiceOption[] = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "monitor", label: "显示器" },
  { value: "mouse", label: "键鼠外设" },
  { value: "disk", label: "存储设备" },
];

const features: ChoiceOption[] = [
  { value: "water", label: "防水" },
  { value: "wear", label: "耐磨" },
  { value: "battery", label: "长续航" },
];

const terms: ChoiceOption[] = [
  { value: "privacy", label: "我已阅读并同意隐私政策" },
  { value: "notice", label: "接收产品更新通知" },
];

const mixed: ChoiceOption[] = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "network", label: "网络设备", disabled: true },
  { value: "mouse", label: "键鼠外设" },
];

const a = ref<(string | number)[]>(["laptop"]);
const b = ref<(string | number)[]>(["water"]);
const c = ref<(string | number)[]>([]);
const d = ref<(string | number)[]>([]);
const e = ref<(string | number)[]>(["laptop", "monitor"]);
const f = ref<(string | number)[]>(["laptop"]);
</script>
