<template>
  <!-- 具名插槽：每个面板放自己的结构。内容不再是 content 字段里的一段字符串。 -->
  <div v-if="variant === 'slots'" class="demo__grid">
    <div class="demo__item" style="grid-column: 1 / -1">
      <span class="demo__lab">插槽面板 · 标题 / 列表 / 徽章</span>
      <UiTabs v-model="active" :tabs="slotTabs" label="产品资料">
        <template #product>
          <div class="tdemo__panel">
            <h3>型号 A1</h3>
            <p>面向小团队的入门型号，标配 16 GB 内存与 512 GB 固态硬盘。</p>
            <p>
              <span class="tag tag--success">现货</span>
              <span class="tag">含 3 年保修</span>
            </p>
          </div>
        </template>
        <template #usage>
          <div class="tdemo__panel">
            <h3>使用要点</h3>
            <ul>
              <li>首次开机先完成系统更新，再接入外设。</li>
              <li>长期不用时把电量保持在 50% 左右。</li>
              <li>更换内存前先断开电源与电池。</li>
            </ul>
          </div>
        </template>
        <template #data>
          <div class="tdemo__panel">
            <h3>试验数据</h3>
            <p>连续运行 72 小时，平均功耗 12 W，机身最高温度 41 ℃。</p>
          </div>
        </template>
      </UiTabs>
    </div>
  </div>

  <div v-else class="demo__grid">
    <div class="demo__item" style="grid-column: 1 / -1">
      <span class="demo__lab">下划线式 · 内容型切换</span>
      <UiTabs v-model="activeContent" :tabs="contentTabs" label="产品资料" />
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

/* ============================================================
   UiTabs 演示岛
   ------------------------------------------------------------
   两种形态：
     gallery  ① 外观：下划线式 + 药丸式
     slots    ④ 插槽：具名插槽面板放任意结构
   ============================================================ */

withDefaults(defineProps<{ variant?: "gallery" | "slots" }>(), {
  variant: "gallery",
});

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

const activeContent = ref("product");

/* 药丸式现在也是组件能力：variant="pill"，可带图标与计数。
   这里每个标签都有独立内容，切换时面板真的会换。 */
const pillTabs = [
  { id: "all", label: "全部品类", icon: "list", count: 128, content: "全部品类共 128 项。" },
  { id: "laptop", label: "笔记本电脑", icon: "package", count: 42, content: "笔记本电脑 42 项。" },
  { id: "monitor", label: "显示器", icon: "device-desktop", count: 36, content: "显示器 36 项。" },
  { id: "mouse", label: "键鼠外设", icon: "mouse", count: 50, content: "键鼠外设 50 项。" },
];

const activePill = ref("all");

/* ---------- 具名插槽 ----------
   插槽名就是 tab.id。tabs 里仍然要写 id 与 label，
   只是不再写 content —— 面板内容由插槽提供，优先级高于 content。 */
const active = ref("product");
const slotTabs = [
  { id: "product", label: "产品介绍" },
  { id: "usage", label: "使用要点" },
  { id: "data", label: "试验数据" },
];
</script>
