<template>
  <UiBadge :tone="tone" :text="LABELS[variant]" />
</template>

<script setup lang="ts">
import { computed } from "vue";
import { UiBadge } from "@/vue";
import type { BadgeTone } from "@/vue";

/* ============================================================
   UiBadge 演示岛（单形式：一个语气一个岛）
   文案用后台状态列的真实词 —— 标签的色彩只是辅助信号，
   语义落在文字上。
   ============================================================ */

const props = defineProps<{ variant: string }>();

const tone = computed(() =>
  props.variant === "neutral" ? undefined : (props.variant as BadgeTone),
);

const LABELS: Record<string, string> = {
  neutral: "草稿",
  brand: "置顶",
  success: "已通过",
  warning: "待审核",
  error: "已驳回",
  info: "进行中",
};
</script>
