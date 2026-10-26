<template>
  <div class="demo__grid">
    <div class="demo__item">
      <span class="demo__lab">分段控件 · 切换视图</span>
      <UiSegmented v-model="view" label="商品状态" :options="views" />
    </div>
    <div class="demo__item">
      <span class="demo__lab">分段控件 · 区域切换</span>
      <UiSegmented v-model="region" label="区域" :options="regions" />
    </div>
  </div>

  <div class="note" style="margin-top: var(--space-5)">
    <b>上面的分段控件可以直接点。</b>选中态由 <code>aria-pressed</code> 驱动，
    组件内部负责在组内搬动这个属性。
    <br><br>
    <b>按钮组里不要用 <code>aria-pressed</code>。</b>那是「开 / 关」的切换语义，
    属于分段控件；给动作按钮挂上它，读屏软件会把「导出」念成一个可开关的按钮。
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiSegmented } from "@/vue";

const views = [
  { value: "all", label: "全部" },
  { value: "on", label: "在售" },
  { value: "off", label: "已下架" },
];

const regions = [
  { value: "north", label: "华北" },
  { value: "east", label: "华东" },
  { value: "south", label: "华南" },
  { value: "west", label: "西南" },
];

const view = ref("all");
const region = ref("north");
</script>
