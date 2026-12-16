<template>
  <!-- 基础：caption 只给读屏，视觉上看不到 -->
  <UiTable v-if="variant === 'basic'" caption="构建产物体积">
    <template #head>
      <tr>
        <th scope="col">文件</th>
        <th scope="col" class="num">体积</th>
        <th scope="col">说明</th>
      </tr>
    </template>
    <tr v-for="f in assets" :key="f.name">
      <th scope="row" data-label="文件" class="mono">{{ f.name }}</th>
      <td data-label="体积" class="num">{{ f.size }}</td>
      <td data-label="说明">{{ f.note }}</td>
    </tr>
  </UiTable>

  <!-- 外框：framed 一开关给齐边框 + 圆角 + 末行收线 -->
  <UiTable v-else-if="variant === 'framed'" caption="构建产物体积" framed>
    <template #head>
      <tr>
        <th scope="col">文件</th>
        <th scope="col" class="num">体积</th>
        <th scope="col">说明</th>
      </tr>
    </template>
    <tr v-for="f in assets" :key="f.name">
      <th scope="row" data-label="文件" class="mono">{{ f.name }}</th>
      <td data-label="体积" class="num">{{ f.size }}</td>
      <td data-label="说明">{{ f.note }}</td>
    </tr>
  </UiTable>

  <!-- 可见 caption -->
  <UiTable v-else-if="variant === 'caption-visible'" caption="构建产物体积" caption-visible>
    <template #head>
      <tr><th scope="col">文件</th><th scope="col" class="num">体积</th></tr>
    </template>
    <tr v-for="f in assets" :key="f.name">
      <th scope="row" data-label="文件" class="mono">{{ f.name }}</th>
      <td data-label="体积" class="num">{{ f.size }}</td>
    </tr>
  </UiTable>

  <!-- 卡片模式：容器窄到 640 以下时每行变一张卡片，横排、排不下换行 -->
  <div v-else-if="variant === 'cards'" class="tdemo__narrow">
    <UiTable caption="属性表" responsive="cards">
      <template #head>
        <tr>
          <th scope="col">属性</th>
          <th scope="col">类型</th>
          <th scope="col">默认</th>
        </tr>
      </template>
      <tr v-for="p in props4" :key="p.name">
        <th scope="row" data-label="属性" class="mono">{{ p.name }}</th>
        <td data-label="类型" class="mono">{{ p.type }}</td>
        <td data-label="默认" class="mono">{{ p.default }}</td>
      </tr>
    </UiTable>
  </div>

  <!-- 合计行 -->
  <UiTable v-else-if="variant === 'foot'" caption="第三季度收入" caption-visible>
    <template #head>
      <tr><th scope="col">月份</th><th scope="col" class="num">收入</th><th scope="col" class="num">成本</th></tr>
    </template>
    <tr v-for="m in months" :key="m.month">
      <th scope="row" data-label="月份">{{ m.month }}</th>
      <td data-label="收入" class="num">{{ m.revenue }}</td>
      <td data-label="成本" class="num">{{ m.cost }}</td>
    </tr>
    <template #foot>
      <tr>
        <th scope="row">合计</th>
        <td class="num">¥ 4,146,000</td>
        <td class="num">¥ 2,392,000</td>
      </tr>
    </template>
  </UiTable>

  <!-- 行选择：表头放全选框，行内放行勾选框；键列表走 v-model -->
  <div v-else class="tdemo__select">
    <UiTable caption="待办审批" v-model:selected-keys="checked">
      <template #head>
        <tr>
          <th scope="col"><UiTableCheck all /></th>
          <th scope="col">申请人</th>
          <th scope="col">事项</th>
        </tr>
      </template>
      <tr v-for="r in approvals" :key="r.id">
        <td><UiTableCheck :value="r.id" /></td>
        <td data-label="申请人">{{ r.name }}</td>
        <td data-label="事项">{{ r.task }}</td>
      </tr>
    </UiTable>
    <p class="tdemo__picked">已选 {{ checked.length }} 项<template v-if="checked.length">：{{ checked.join("、") }}</template></p>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiTable, UiTableCheck } from "@/vue";

/* ============================================================
   UiTable 演示岛
   ------------------------------------------------------------
   五个变体：
     basic           caption 视觉隐藏（默认）
     caption-visible caption 显示
     cards           卡片模式（外面套一个窄舞台才演示得出来）
     foot            合计行
     select          行选择（表头全选 + 行勾选，下方显示已选键）

   ⚠️ cards 必须套窄舞台。演示格的宽度会随视口变，宽屏下容器超过 640
      就不进卡片模式 —— 那一格什么都演示不到。这是仓库既有教训
      （「演示必须强制出现它要演示的行为」）。

   ⚠️ 演示里每个有 data-label 的单元格都真的写了 data-label。
      它是卡片模式的标签来源，漏一个那一行就少一行标签。
      选择列的表头没有文字（只有勾选框），按「空表头列」约定
      不写 data-label。
   ============================================================ */

withDefaults(
  defineProps<{ variant?: "basic" | "framed" | "caption-visible" | "cards" | "foot" | "select" }>(),
  { variant: "basic" },
);

const checked = ref<string[]>([]);

const approvals = [
  { id: "A-1024", name: "陈晓", task: "差旅报销" },
  { id: "A-1025", name: "李冉", task: "设备采购" },
  { id: "A-1026", name: "王冕", task: "合同用印" },
];

const assets = [
  { name: "main.css", size: "276.3 KB", note: "全站样式入口" },
  { name: "main.js", size: "452.5 KB", note: "文档站运行时" },
  { name: "Geist.woff2", size: "68.0 KB", note: "拉丁正体，按需下载" },
];

const props4 = [
  { name: "preset", type: "string", default: "—" },
  { name: "rows", type: "number", default: "3" },
  { name: "columns", type: "number", default: "4" },
  { name: "radius", type: "string", default: "sm" },
];

const months = [
  { month: "7 月", revenue: "¥ 1,284,000", cost: "¥ 742,000" },
  { month: "8 月", revenue: "¥ 1,395,000", cost: "¥ 811,000" },
  { month: "9 月", revenue: "¥ 1,467,000", cost: "¥ 839,000" },
];
</script>

<style scoped>
/* 卡片模式的舞台：560 宽刚好放下 2 张 240px 的卡，
   4 张就是两行 —— 这样才能演示「横排、排不下换行」。
   320 只放得下 1 张，那格什么都演示不到。 */
.tdemo__narrow { max-width: 560px; }

/* 已选回显：让「勾了之后拿到什么」一眼可见 */
.tdemo__picked {
  margin: var(--space-2) 0 0;
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
</style>
