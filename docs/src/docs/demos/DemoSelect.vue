<template>
  <UiSelect v-if="variant === 'md'" v-model="a" label="选择品类" :options="categories" />

  <UiSelect
    v-else-if="variant === 'placeholder'"
    v-model="b"
    label="选择品类"
    :options="categories"
    placeholder="请选择品类"
  />

  <UiSelect
    v-else-if="variant === 'required'"
    v-model="c"
    label="选择品类"
    required
    :options="categories"
  />

  <UiSelect
    v-else-if="variant === 'optional'"
    v-model="d"
    label="选择品类"
    optional
    :options="categories"
  />

  <UiSelect
    v-else-if="variant === 'error'"
    v-model="e"
    label="选择品类"
    required
    error="请选择一个品类"
    :options="categories"
  />

  <UiSelect
    v-else-if="variant === 'disabled'"
    v-model="f"
    label="可用品类"
    :options="[{ value: '', label: '暂无可用品类' }]"
    disabled
  />

  <UiSelect
    v-else-if="variant === 'option-disabled'"
    v-model="g"
    label="选择品类"
    :options="mixed"
    hint="「网络设备」当前缺货"
  />
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiSelect } from "@/vue";
import type { SelectOption } from "@/vue";

/* ============================================================
   UiSelect 演示岛（单形式）
   ------------------------------------------------------------
   每种外观是一个独立演示岛，由 index.ts 按 variant 注册 ——
   「① 外观」因此能做到「左演示 + 右代码」成对出现。

   ⚠️ 新增形式时同步改三处：模板、variant 取值、index.ts 的注册名。
   ============================================================ */

withDefaults(
  defineProps<{
    variant?:
      | "md"
      | "placeholder"
      | "required"
      | "optional"
      | "error"
      | "disabled"
      | "option-disabled";
  }>(),
  { variant: "md" },
);

const categories: SelectOption[] = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "monitor", label: "显示器" },
  { value: "mouse", label: "键鼠外设" },
  { value: "disk", label: "存储设备" },
];

const mixed: SelectOption[] = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "network", label: "网络设备", disabled: true },
  { value: "mouse", label: "键鼠外设" },
];

const a = ref("laptop");
const b = ref("");
const c = ref("");
const d = ref("");
const e = ref("");
const f = ref("");
const g = ref("laptop");
</script>
