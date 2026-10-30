<template>
  <UiFilterChips v-if="variant === 'md'" v-model="a" label="品类筛选" :options="categories" />

  <UiFilterChips
    v-else-if="variant === 'single'"
    v-model="s"
    label="品类筛选"
    :multiple="false"
    :options="categories"
  />

  <UiFilterChips
    v-else-if="variant === 'single-cleared'"
    v-model="s2"
    label="品类筛选"
    :multiple="false"
    :options="categories"
    hint="再点一次当前项可取消，回到「不限」"
  />

  <UiFilterChips v-else-if="variant === 'required'" v-model="b" label="筛选条件" required :options="categories" />

  <UiFilterChips
    v-else-if="variant === 'error'"
    v-model="c"
    label="品类筛选"
    required
    error="至少选择一个品类"
    :options="categories"
  />

  <UiFilterChips
    v-else-if="variant === 'disabled'"
    v-model="d"
    label="品类筛选"
    disabled
    hint="当前无筛选权限"
    :options="categories"
  />

  <UiFilterChips
    v-else-if="variant === 'option-disabled'"
    v-model="e"
    label="品类筛选"
    :options="mixed"
    hint="「网络设备」暂停供应"
  />
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiFilterChips } from "@/vue";
import type { ChipOption } from "@/vue";

/* ============================================================
   UiFilterChips 演示岛（单形式）
   ------------------------------------------------------------
   高度固定 32px（小号控件档），用于筛选栏横排；选中态整块填色、
   不画勾 —— 与复选框的视觉语言不同。

   ⚠️ 新增形式时同步改三处：模板、variant 取值、index.ts 的注册名。
   ============================================================ */

withDefaults(
  defineProps<{
    variant?:
      | "md"
      | "single"
      | "single-cleared"
      | "required"
      | "error"
      | "disabled"
      | "option-disabled";
  }>(),
  { variant: "md" },
);

const categories: ChipOption[] = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "monitor", label: "显示器" },
  { value: "mouse", label: "键鼠外设" },
  { value: "disk", label: "存储设备" },
  { value: "network", label: "网络设备" },
];

const mixed: ChipOption[] = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "network", label: "网络设备", disabled: true },
  { value: "mouse", label: "键鼠外设" },
];

const a = ref<(string | number)[]>(["laptop"]);
const b = ref<(string | number)[]>([]);
const c = ref<(string | number)[]>([]);
const d = ref<(string | number)[]>(["laptop"]);
const e = ref<(string | number)[]>(["laptop"]);
const s = ref<(string | number)[]>(["monitor"]);
const s2 = ref<(string | number)[]>([]);
</script>
