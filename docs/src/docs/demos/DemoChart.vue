<template>
  <!-- line 档：深色区块里的图表。
       ⚠️ 必须显式挂 data-theme="dark"：.dark-panel 只改背景与它自己
          声明的文字色，令牌仍是浅色值 —— 图表按浅色令牌取色，刻度会
          变成深灰压深底。挂上属性后整块令牌翻成深色值，图表才对。 -->
  <div
    v-if="variant === 'line'"
    class="chartdemo chartdemo--line dark-panel"
    data-theme="dark"
  >
    <h3 class="chartdemo__title" data-demo-heading>月度订单：线上与线下</h3>
    <ChartPanel variant="line" />
  </div>

  <!-- card 档：图表作为卡片内容。标题由 UiCard 提供（h3 + .card__title），
       这里不再渲染第二份 —— 两个标题叠在一起读屏会连读两遍。 -->
  <UiCard v-else-if="variant === 'card'" class="chartdemo chartdemo--card" title="流量来源">
    <p class="chartdemo__caption">单位：次；占比按总访问量计算。</p>
    <ChartPanel variant="card" table-label="流量来源" />
  </UiCard>

  <!-- 默认档：浅色页面上最基本的用法 -->
  <div v-else class="chartdemo chartdemo--bar">
    <h3 class="chartdemo__title" data-demo-heading>上半年月度销量</h3>
    <ChartPanel variant="bar" />
  </div>
</template>

<script setup lang="ts">
import { UiCard } from "@/vue";
import ChartPanel from "./ChartPanel.vue";

/* ============================================================
   图表演示岛 —— charts.html 上唯一挂载图表的地方
   ------------------------------------------------------------
   三个 variant 各对应页面上一段可复制代码，各自验证一件事：

     bar   浅色页面上的单系列柱状图 —— 默认形态，验证色板与字体栈
     line  深色区块里的双系列折线 —— 验证 setTheme 真的换了整套配色
     card  卡片内「标题 + 环形图 + 数据表」—— 验证图表作为卡片内容

   状态机（加载中 / 失败 / 就绪）与主题逻辑在 ChartPanel 里 ——
   三个分支共用一份，不复制三遍。
   ============================================================ */

defineProps<{ variant?: "bar" | "line" | "card" }>();
</script>