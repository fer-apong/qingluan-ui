<template>
  <div class="demo__grid">
    <div class="demo__item">
      <span class="demo__lab">复选框</span>
      <UiCheckboxGroup v-model="checked" label="品类" :options="categories" />
    </div>

    <div class="demo__item">
      <span class="demo__lab">单选</span>
      <UiRadioGroup v-model="plan" label="方案" :options="plans" />
    </div>

    <div class="demo__item">
      <span class="demo__lab">横向排列（选项 ≤4 个时）</span>
      <UiCheckboxGroup
        v-model="features"
        label="特性"
        direction="row"
        :options="featuresList"
      />
    </div>
  </div>

  <h3>行内标签式 —— 筛选栏用</h3>
  <div class="demo demo--plain" style="margin-top: var(--space-4)">
    <UiFilterChips v-model="filters" label="品类筛选" :options="categories" />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiCheckboxGroup, UiFilterChips, UiRadioGroup } from "@/vue";

const categories = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "monitor", label: "显示器" },
  { value: "mouse", label: "键鼠外设" },
  { value: "disk", label: "存储设备" },
  { value: "network", label: "网络设备" },
];

const plans = [
  { value: "basic", label: "基础方案" },
  { value: "pro", label: "标准方案" },
  { value: "custom", label: "定制方案" },
];

const featuresList = [
  { value: "water", label: "防水" },
  { value: "wear", label: "耐磨" },
  { value: "battery", label: "长续航" },
];

const checked = ref<(string | number)[]>(["laptop"]);
const plan = ref<string | number>("basic");
const features = ref<(string | number)[]>(["water", "wear"]);
const filters = ref<(string | number)[]>(["laptop", "mouse"]);
</script>
