<template>
  <div class="slider-demo">
    <UiSlider
      v-if="variant === 'md'"
      v-model="a"
      label="采购数量"
      suffix="件"
      :min="0"
      :max="1000"
      :ticks="[0, 250, 500, 750, 1000]"
    />

    <UiSlider v-else-if="variant === 'no-ticks'" v-model="b" label="采购数量" suffix="件" :min="0" :max="1000" />

    <UiSlider v-else-if="variant === 'range'" v-model:range="c" label="价格区间" suffix="元" :min="0" :max="1000" />

    <UiSlider v-else-if="variant === 'error'" v-model="d" label="采购数量" :min="0" :max="1000" error="超出预算上限" />

    <UiSlider v-else-if="variant === 'disabled'" v-model="e" label="已锁定" disabled hint="当前不可调整" />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiSlider } from "@/vue";

/* ============================================================
   UiSlider 演示岛（单形式）
   ------------------------------------------------------------
   区间模式用 v-model:range（[低, 高]），两端不会交叉。

   ⚠️ 新增形式时同步改三处：模板、variant 取值、index.ts 的注册名。
   ============================================================ */

withDefaults(
  defineProps<{ variant?: "md" | "no-ticks" | "range" | "error" | "disabled" }>(),
  { variant: "md" },
);

const a = ref(500);
const b = ref(300);
const c = ref<[number, number]>([200, 680]);
const d = ref(900);
const e = ref(40);
</script>

<style scoped>
.slider-demo {
  max-width: 420px;
}
</style>
