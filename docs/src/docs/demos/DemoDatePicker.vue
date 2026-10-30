<template>
  <div class="dp-demo">
    <UiDatePicker v-if="variant === 'md'" v-model="a" label="交付日期" />

    <UiDatePicker
      v-else-if="variant === 'limited'"
      v-model="b"
      label="交付日期"
      min="2026-10-01"
      max="2026-12-31"
      hint="可选 10 月 1 日至 12 月 31 日"
    />

    <UiDatePicker
      v-else-if="variant === 'required'"
      v-model="c"
      label="交付日期"
      required
      placeholder="请选择日期"
    />

    <UiDatePicker
      v-else-if="variant === 'error'"
      v-model="d"
      label="交付日期"
      required
      error="请选择交付日期"
      placeholder="请选择日期"
    />

    <UiDatePicker v-else-if="variant === 'disabled'" v-model="e" label="交付日期" disabled hint="已锁定" />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiDatePicker } from "@/vue";

/* ============================================================
   UiDatePicker 演示岛（单形式）
   ------------------------------------------------------------
   min / max 限定可选范围，范围外的日期在日历里显示为不可点。

   ⚠️ 新增形式时同步改三处：模板、variant 取值、index.ts 的注册名。
   ============================================================ */

withDefaults(
  defineProps<{ variant?: "md" | "limited" | "required" | "error" | "disabled" }>(),
  { variant: "md" },
);

const a = ref("2026-10-01");
const b = ref("2026-10-15");
const c = ref("");
const d = ref("");
const e = ref("2026-10-01");
</script>

<style scoped>
.dp-demo {
  max-width: 320px;
}
</style>
