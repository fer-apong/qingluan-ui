<template>
  <div class="demo__grid">
    <div class="demo__item" style="grid-column: 1 / -1">
      <span class="demo__lab">默认 · 带单位</span>
      <UiStepper v-model="qty" label="数量" suffix="件" :min="1" :max="500" />
    </div>

    <div class="demo__item">
      <span class="demo__lab">到下限 · 减号禁用</span>
      <UiStepper v-model="low" label="数量" suffix="件" :min="1" :max="500" />
    </div>

    <div class="demo__item">
      <span class="demo__lab">到上限 · 加号禁用</span>
      <UiStepper v-model="high" label="数量" suffix="件" :min="1" :max="500" />
    </div>

    <div class="demo__item">
      <span class="demo__lab">三种尺寸</span>
      <div style="display: flex; gap: var(--space-3); align-items: flex-end; flex-wrap: wrap">
        <UiStepper v-model="s1" size="sm" label="小" />
        <UiStepper v-model="s2" label="默认" />
        <UiStepper v-model="s3" size="lg" label="大" />
      </div>
    </div>

    <div class="demo__item">
      <span class="demo__lab">禁用</span>
      <UiStepper v-model="locked" label="数量" suffix="件" disabled hint="库存锁定，暂不可修改" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiStepper } from "@/vue";

const qty = ref(10);
const low = ref(1);
const high = ref(500);
const s1 = ref(5);
const s2 = ref(10);
const s3 = ref(20);
const locked = ref(20);
</script>
