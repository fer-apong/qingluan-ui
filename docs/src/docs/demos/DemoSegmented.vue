<template>
  <UiSegmented v-if="variant === 'md'" v-model="a" label="商品状态" :options="views" />

  <UiSegmented v-else-if="variant === 'wide'" v-model="b" label="区域" :options="regions" />

  <UiSegmented v-else-if="variant === 'option-disabled'" v-model="c" label="数据范围" :options="scopes" />
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiSegmented } from "@/vue";
import type { SegmentedOption } from "@/vue";

/* ============================================================
   UiSegmented 演示岛（单形式）
   ------------------------------------------------------------
   ⚠️ 新增形式时同步改三处：模板、variant 取值、index.ts 的注册名。
   ============================================================ */

withDefaults(
  defineProps<{ variant?: "md" | "wide" | "option-disabled" }>(),
  { variant: "md" },
);

const views: SegmentedOption[] = [
  { value: "all", label: "全部" },
  { value: "on", label: "在售" },
  { value: "off", label: "已下架" },
];

const regions: SegmentedOption[] = [
  { value: "north", label: "华北" },
  { value: "east", label: "华东" },
  { value: "south", label: "华南" },
  { value: "west", label: "西南" },
];

const scopes: SegmentedOption[] = [
  { value: "7d", label: "近 7 天" },
  { value: "30d", label: "近 30 天" },
  { value: "quarter", label: "本季度", disabled: true },
];

const a = ref("all");
const b = ref("north");
const c = ref("7d");
</script>
