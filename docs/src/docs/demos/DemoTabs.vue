<template>
  <!-- 下划线式：内容型切换 -->
  <UiTabs v-if="variant === 'underline'" v-model="active" :tabs="tabs" label="产品资料" />

  <!-- 药丸式：筛选场景，带图标与计数 -->
  <UiTabs
    v-else-if="variant === 'pill'"
    v-model="activePill"
    variant="pill"
    label="品类筛选"
    :tabs="pillTabs"
  />

  <!-- 禁用单个标签：已归档的那个不可点，但要看得到 -->
  <UiTabs
    v-else-if="variant === 'disabled'"
    v-model="activeDisabled"
    :tabs="disabledTabs"
    label="知识库"
  />

  <!-- 标签内容自定义：#tab-<id> 插槽 -->
  <UiTabs
    v-else-if="variant === 'tab-slot'"
    v-model="activeTabSlot"
    :tabs="tabSlotTabs"
    label="通知中心"
  >
    <template #tab-inbox>
      <span class="tdemo__tab-custom">
        收件箱
        <span class="tdemo__badge">12</span>
      </span>
    </template>
    <template #tab-alert>
      <span class="tdemo__tab-custom">
        提醒
        <span class="tdemo__dot" aria-label="有未读"></span>
      </span>
    </template>
    <template #inbox>
      <div class="tdemo__panel">收件箱：12 封未读。</div>
    </template>
    <template #alert>
      <div class="tdemo__panel">提醒：3 条待处理。</div>
    </template>
  </UiTabs>

  <!-- 具名插槽：每个面板放自己的结构 -->
  <UiTabs v-else v-model="activeSlot" :tabs="slotTabs" label="产品资料">
    <template #product>
      <div class="tdemo__panel">
        <h3>型号 A1</h3>
        <p>面向小团队的入门型号，标配 16 GB 内存与 512 GB 固态硬盘。</p>
        <p class="tdemo__tags">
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
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiTabs } from "@/vue";
import type { TabItem } from "@/vue";

/* ============================================================
   UiTabs 演示岛
   ------------------------------------------------------------
   每种形态一个岛，与组件页的代码块一一对应：

     underline  下划线式（内容切换）
     pill       药丸式（筛选，带图标与计数）
     slots      具名插槽面板

   演示内容刻意写短：目的是看清「切换时面板真的会换」，
   不是展示文案。代码块与这里的字符串逐字相同。
   ============================================================ */

withDefaults(defineProps<{ variant?: "underline" | "pill" | "slots" }>(), {
  variant: "underline",
});

/* ---------- 下划线式 ---------- */
const active = ref("product");
const tabs = [
  {
    id: "product",
    label: "产品介绍",
    content: "面向小团队的入门型号，标配 16 GB 内存。",
  },
  { id: "usage", label: "使用要点", content: "首次开机先完成系统更新，再接入外设。" },
  { id: "data", label: "试验数据", content: "连续运行 72 小时，平均功耗 12 W。" },
  { id: "feedback", label: "用户反馈", content: "复杂内容改用同名具名插槽，见 ④。" },
];

/* ---------- 药丸式 ---------- */
const activePill = ref("all");
const pillTabs = [
  { id: "all", label: "全部品类", icon: "list", count: 128, content: "全部品类共 128 项。" },
  { id: "laptop", label: "笔记本电脑", icon: "package", count: 42, content: "笔记本电脑 42 项。" },
  { id: "monitor", label: "显示器", icon: "device-desktop", count: 36, content: "显示器 36 项。" },
  { id: "mouse", label: "键鼠外设", icon: "mouse", count: 50, content: "键鼠外设 50 项。" },
];

/* ---------- 具名插槽 ----------
   插槽名就是 tab.id。tabs 里仍然要写 id 与 label，
   只是不写 content —— 面板内容由插槽提供，优先级高于 content。 */
const activeSlot = ref("product");

/* ---------- 禁用单个标签 ---------- */

const activeDisabled = ref("guide");
const disabledTabs: TabItem[] = [
  { id: "guide", label: "使用指南" },
  { id: "api", label: "接口文档" },
  /* 已归档：还在，但不能再看了。禁用而不是删除 ——
     读者需要知道「有这一项，只是现在不能用」。 */
  { id: "legacy", label: "旧版文档（已归档）", disabled: true },
  { id: "faq", label: "常见问题" },
];

/* ---------- 标签内容自定义 ---------- */

const activeTabSlot = ref("inbox");
const tabSlotTabs: TabItem[] = [
  /* label 可以不写：内容全在 #tab-<id> 插槽里。
     但**面板**还是要靠同名插槽（#inbox / #alert）才认得出，
     那是另一组插槽，别混。 */
  { id: "inbox" },
  { id: "alert" },
];
const slotTabs = [
  { id: "product", label: "产品介绍" },
  { id: "usage", label: "使用要点" },
  { id: "data", label: "试验数据" },
];
</script>

<style scoped>
/* 自定义标签内容：文字 + 角标并排 */
.tdemo__tab-custom {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.tdemo__badge {
  min-width: 18px;
  padding: 0 5px;
  border-radius: var(--radius-pill);
  background: var(--surface-subtle);
  font-size: var(--fs-xs);
  font-variant-numeric: tabular-nums;
  color: var(--text-secondary);
}

/* 未读圆点：没有数字时用点，比数字轻 */
.tdemo__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-error-main);
}
</style>
