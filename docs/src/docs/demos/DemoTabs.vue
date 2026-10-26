<template>
  <div class="demo__grid">
    <div class="demo__item" style="grid-column: 1 / -1">
      <span class="demo__lab">下划线式 · 内容型切换</span>
      <UiTabs v-model="active" :tabs="contentTabs" label="产品资料" />
    </div>

    <div class="demo__item" style="grid-column: 1 / -1">
      <span class="demo__lab">药丸式 · 筛选用</span>
      <UiTabs
        v-model="activePill"
        variant="pill"
        label="品类筛选"
        :tabs="pillTabs"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiTabs } from "@/vue";

/* 内容写在 tabs 数组里 —— 这就是「传数组就出内容」的最小用法。
   注意四个标签各自有不同内容，切换时面板真的会换。 */
const contentTabs = [
  {
    id: "product",
    label: "产品介绍",
    content: "下划线标签页适合内容型切换。选中态用品牌色 2px 下划线，不加粗整行 —— 加粗会导致文字宽度变化，标签之间会轻微移动。",
  },
  {
    id: "usage",
    label: "使用要点",
    content: "点击标签或按左右方向键切换。面板带 tabindex，键盘用户可以从标签区按 Tab 直接进入面板读内容。",
  },
  {
    id: "data",
    label: "试验数据",
    content: "这四个面板的内容各不相同，切换时由组件负责显示哪一个 —— 不需要你写 v-if 或监听事件。",
  },
  {
    id: "feedback",
    label: "用户反馈",
    content: "复杂内容用同名具名插槽（#feedback），纯文字直接写在 content 字段里。插槽优先级更高。",
  },
];

const active = ref("product");

/* 药丸式现在也是组件能力：variant="pill"，可带图标与计数。
   这里每个标签都有独立内容，切换时面板真的会换。 */
const pillTabs = [
  { id: "all", label: "全部品类", icon: "list", count: 128, content: "全部品类共 128 项。" },
  { id: "laptop", label: "笔记本电脑", icon: "package", count: 42, content: "笔记本电脑 42 项。" },
  { id: "monitor", label: "显示器", icon: "device-desktop", count: 36, content: "显示器 36 项。" },
  { id: "mouse", label: "键鼠外设", icon: "mouse", count: 50, content: "键鼠外设 50 项。" },
];

const activePill = ref("all");
</script>
