<template>
  <UiSwitch v-if="variant === 'md'" v-model="a" label="接收订单通知" />

  <UiSwitch v-else-if="variant === 'off'" v-model="b" label="公开联系方式" />

  <UiSwitch v-else-if="variant === 'sm'" v-model="c" label="紧凑模式" size="sm" />

  <UiSwitch v-else-if="variant === 'error'" v-model="d" label="必须同意" error="需要同意后才能继续" />

  <UiSwitch v-else-if="variant === 'disabled-off'" v-model="e" label="已锁定" disabled />

  <UiSwitch v-else-if="variant === 'disabled-on'" v-model="f" label="强制开启" disabled />
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiSwitch } from "@/vue";

/* ============================================================
   UiSwitch 演示岛（单形式）
   ------------------------------------------------------------
   开关的 label 在开关**右侧**（与输入框「标签在上」不同）：
   它是一个立即生效的开关，文字读作对状态的说明。

   ⚠️ 新增形式时同步改三处：模板、variant 取值、index.ts 的注册名。
   ============================================================ */

withDefaults(
  defineProps<{
    variant?: "md" | "off" | "sm" | "error" | "disabled-off" | "disabled-on";
  }>(),
  { variant: "md" },
);

const a = ref(true);
const b = ref(false);
const c = ref(true);
const d = ref(false);
const e = ref(false);
const f = ref(true);
</script>
