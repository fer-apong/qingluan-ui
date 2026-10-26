<template>
  <div class="demo__grid">
    <div class="demo__item">
      <span class="demo__lab">默认</span>
      <UiSelect v-model="category" label="选择品类" :options="categories" />
    </div>
    <div class="demo__item">
      <span class="demo__lab">未选择（占位）</span>
      <UiSelect
        v-model="empty"
        label="选择品类"
        :options="categories"
        placeholder="请选择品类"
      />
    </div>
    <div class="demo__item">
      <span class="demo__lab">禁用</span>
      <UiSelect
        v-model="locked"
        label="可用品类"
        :options="[{ value: '', label: '暂无可用品类' }]"
        disabled
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiSelect } from "@/vue";

const categories = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "monitor", label: "显示器" },
  { value: "mouse", label: "键鼠外设" },
  { value: "disk", label: "存储设备" },
];

const category = ref("laptop");
const empty = ref("");
const locked = ref("");
</script>
