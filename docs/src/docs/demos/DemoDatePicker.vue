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

    <UiDatePicker v-else-if="variant === 'range'" v-model:range="r1" label="统计周期" />

    <UiDatePicker
      v-else-if="variant === 'range-filled'"
      v-model:range="r2"
      label="统计周期"
      min="2026-10-01"
      max="2026-12-31"
      hint="可选 10 月 1 日至 12 月 31 日"
    />

    <UiDatePicker
      v-else-if="variant === 'range-error'"
      v-model:range="r3"
      label="统计周期"
      required
      error="请选择统计周期"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiDatePicker } from "@/vue";

/* ============================================================
   UiDatePicker 演示岛（单形式）
   ------------------------------------------------------------
   min / max 限定可选范围，范围外的日期在日历里显示为不可点。
   区间模式用 v-model:range，值是 [起, 止] 两个 ISO 字符串。

   ⚠️ 新增形式时同步改三处：模板、variant 取值、index.ts 的注册名。
   ============================================================ */

withDefaults(
  defineProps<{
    variant?:
      | "md"
      | "limited"
      | "required"
      | "error"
      | "disabled"
      | "range"
      | "range-filled"
      | "range-error";
  }>(),
  { variant: "md" },
);

const a = ref("2026-10-01");
const b = ref("2026-10-15");
const c = ref("");
const d = ref("");
const e = ref("2026-10-01");
const r1 = ref<[string, string]>(["", ""]);
const r2 = ref<[string, string]>(["2026-10-01", "2026-10-31"]);
const r3 = ref<[string, string]>(["", ""]);
</script>

<style scoped>
.dp-demo {
  max-width: 320px;
}
</style>
