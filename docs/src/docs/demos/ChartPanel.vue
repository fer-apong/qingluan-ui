<template>
  <div class="chartpanel">
    <div ref="host" class="chartpanel__host">
      <!-- 运行时还没到：保留高度，避免布局跳动。
           ⚠️ 不画骨架条 —— 图表有固定形状，假骨架会让人以为图已出来只是空白。 -->
      <div v-if="!ready && !failed" class="chartpanel__pending" aria-hidden="true"></div>

      <p v-else-if="failed" class="chartpanel__failed">
        图表未能加载，请刷新页面重试。
      </p>

      <component
        :is="VChart"
        v-else
        class="chartpanel__chart"
        :option="option"
        :theme="theme"
        autoresize
        :init-options="{ locale: 'ZH' }"
      />
    </div>

    <!-- 数据表：图表的无障碍替代，也是「刻度读不清」时的出口。
         ⚠️ canvas 里的内容读屏够不到，tooltip 又只对指针存在
            （键盘用户触发不了）—— 可见的数据表是唯一能保证信息可达的形态。
            这不叫「顺手加个表格」。 -->
    <div
      v-if="rows"
      class="tablewrap chartpanel__table"
      tabindex="0"
      role="region"
      :aria-label="`${tableLabel}（数据表）`"
    >
      <table class="table table--cards">
        <caption class="u-sr-only">{{ tableLabel }}（数据表）</caption>
        <thead>
          <tr>
            <th v-for="col in rows.columns" :key="col.key" scope="col">{{ col.label }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, index) in rows.rows" :key="index">
            <td
              v-for="col in rows.columns"
              :key="col.key"
              :class="{ k: col.key === rows.columns[0]?.key }"
              :data-label="col.label"
            >{{ row[col.key] }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useChart } from "./useChart";

/* ============================================================
   图表舞台 —— 图表本体 + 数据表
   ------------------------------------------------------------
   从 DemoChart.vue 拆出来，只为让 useChart 里的 `host` 是真正的
   模板 ref：写在渲染函数里时它会晚一帧才赋值，而 onMounted 里
   读完令牌算主题时还拿不到它（等于主题永远算不出来）。

   ⚠️ 三个 variant 的 option 必须与 docs/charts.html 的代码块一致。
      改这里就同步改页面 ——「演示一份、代码另一份」是本仓库
      反复出过的缺陷。
   ============================================================ */

interface ChartData {
  columns: Array<{ key: string; label: string }>;
  rows: Array<Record<string, string | number>>;
}

const props = withDefaults(
  defineProps<{
    variant?: "bar" | "line" | "card";
    /** 数据表的可访问名称。不传则不渲染表。 */
    tableLabel?: string;
  }>(),
  { variant: "bar", tableLabel: "" },
);

/* ============================================================
   每张图的读屏描述
   ------------------------------------------------------------
   写「结论」，不写「图表类型是柱状图」—— 后者是 ECharts 自动生成
   的描述的样子，而且它会把维度序号一起念出来（实测：「一月的数据是
   0，120」里的 0 是维度下标）。描述回答的是「这张图说了什么」。
   ============================================================ */

const ARIA_LABEL: Record<string, string> = {
  bar: "上半年销量逐月上升：1 月 820、2 月 932、3 月 901、4 月 934、5 月 1290、6 月 1330，6 月约为 1 月的 1.6 倍。",
  line: "线上与线下订单 1 至 6 月都在上升，线上始终高于线下。6 月线上 1330 单、线下 921 单；1 月线上 820 单、线下 640 单。",
  card: "四个来源的访问量：搜索 4820 次占 42.1%，直接访问 3115 次占 27.2%，社交 2044 次占 17.8%，邮件 1480 次占 12.9%。",
};

const BAR_DATA = [
  { month: "1 月", value: 820 },
  { month: "2 月", value: 932 },
  { month: "3 月", value: 901 },
  { month: "4 月", value: 934 },
  { month: "5 月", value: 1290 },
  { month: "6 月", value: 1330 },
];

const LINE_DATA = [
  { month: "1 月", online: 820, offline: 640 },
  { month: "2 月", online: 932, offline: 701 },
  { month: "3 月", online: 901, offline: 812 },
  { month: "4 月", online: 934, offline: 745 },
  { month: "5 月", online: 1290, offline: 880 },
  { month: "6 月", online: 1330, offline: 921 },
];

const CARD_DATA = [
  { channel: "搜索", count: 4820, share: "42.1%" },
  { channel: "直接访问", count: 3115, share: "27.2%" },
  { channel: "社交", count: 2044, share: "17.8%" },
  { channel: "邮件", count: 1480, share: "12.9%" },
];

/** 数据表只给 card 档 —— 它是「图表 + 表格」组合形态的验收件。 */
const rows = computed<ChartData | null>(() => {
  if (props.variant !== "card") return null;
  return {
    columns: [
      { key: "channel", label: "来源" },
      { key: "count", label: "访问量" },
      { key: "share", label: "占比" },
    ],
    rows: CARD_DATA,
  };
});

/* 主题与动画开关由 useChart 统一叠加。写进下面的 option 里会在换肤时
   被旧值压回去 —— 主题重算只换 theme，不动 option。 */
const { host, VChart, theme, ready, failed, option } = useChart(buildOption);

function buildOption(): Record<string, unknown> {
  /* aria 挂在每个 option 上：它是 this chart 的语义，不是全局设置。
     enabled + description 一起给 —— 只给 enabled 会退回自动描述。 */
  const aria = {
    enabled: true,
    label: { description: ARIA_LABEL[props.variant] ?? "" },
  };

  if (props.variant === "line") {
    return {
      aria,
      tooltip: { trigger: "axis", valueFormatter: (v: number) => `${v} 单` },
      legend: { bottom: 0, data: ["线上", "线下"] },
      grid: { left: 8, right: 8, top: 8, bottom: 32, containLabel: true },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: LINE_DATA.map((d) => d.month),
      },
      yAxis: { type: "value" },
      series: [
        { name: "线上", type: "line", data: LINE_DATA.map((d) => d.online) },
        { name: "线下", type: "line", data: LINE_DATA.map((d) => d.offline) },
      ],
    };
  }

  if (props.variant === "card") {
    return {
      aria,
      tooltip: { trigger: "item", valueFormatter: (v: number) => `${v} 次` },
      legend: { bottom: 0, icon: "circle" },
      series: [
        {
          name: "流量来源",
          type: "pie",
          radius: ["46%", "70%"],
          center: ["50%", "44%"],
          label: { show: false },
          labelLine: { show: false },
          data: CARD_DATA.map((d) => ({ name: d.channel, value: d.count })),
        },
      ],
    };
  }

  return {
    aria,
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      valueFormatter: (v: number) => `${v} 件`,
    },
    grid: { left: 8, right: 8, top: 16, bottom: 8, containLabel: true },
    xAxis: { type: "category", data: BAR_DATA.map((d) => d.month) },
    yAxis: { type: "value" },
    series: [{ name: "销量", type: "bar", data: BAR_DATA.map((d) => d.value) }],
  };
}
</script>
