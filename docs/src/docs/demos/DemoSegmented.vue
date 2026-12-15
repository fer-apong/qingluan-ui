<template>
  <UiSegmented v-if="variant === 'md'" v-model="a" label="商品状态" :options="views" />

  <UiSegmented v-else-if="variant === 'wide'" v-model="b" label="区域" :options="regions" />

  <UiSegmented v-else-if="variant === 'option-disabled'" v-model="c" label="数据范围" :options="scopes" />

  <UiSegmented v-else-if="variant === 'badge'" v-model="d" label="站内信视角" :options="boxes">
    <template #option="{ option }">
      <span class="segmented__label">
        {{ option.label }}
        <i v-if="option.value === 'received' && unread > 0" class="segmented__dot" />
      </span>
    </template>
  </UiSegmented>
</template>

<style scoped>
/* 未读红点角标：叠在分段文字右上角（通知点形态）。segmented__label
   是组件内部元素，页面作用域要 :deep 才命中——演示岛在站点壳里，
   直接用 :deep */
.segmented :deep(.segmented__label) {
  position: relative;
}
.segmented__dot {
  position: absolute;
  top: -3px;
  right: -9px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--color-error-main);
}
</style>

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
  defineProps<{ variant?: "md" | "wide" | "option-disabled" | "badge" }>(),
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

const boxes: SegmentedOption[] = [
  { value: "received", label: "收到的" },
  { value: "sent", label: "我发送的" },
];

const a = ref("all");
const b = ref("north");
const c = ref("7d");
const d = ref("received");
const unread = ref(1);
</script>
