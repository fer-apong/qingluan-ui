<template>
  <!-- 基础：列定义 + 数据，结构与标签全部由组件生成 -->
  <UiDataTable
    v-if="variant === 'basic'"
    caption="考核结果"
    :columns="basicColumns"
    :data="records"
  >
    <template #cell-status="{ value }">
      <span class="tag" :class="value === '通过' ? 'tag--success' : 'tag--info'">{{ value }}</span>
    </template>
  </UiDataTable>

  <!-- 排序：点表头升序，再点降序；sort-change 让事件可见 -->
  <UiDataTable
    v-else-if="variant === 'sort'"
    caption="考核结果"
    :columns="sortColumns"
    :data="records"
    @sort-change="onSort"
  >
    <p class="dt-demo__note">当前排序：{{ sortInfo || "点「得分」表头试试" }}</p>
  </UiDataTable>

  <!-- 卡片模式：窄容器里每行变卡片，data-label 由列名自动生成 -->
  <div v-else-if="variant === 'cards'" class="dt-demo__narrow">
    <UiDataTable caption="考核结果" :columns="basicColumns" :data="records" />
  </div>

  <!-- 非受控选择：不传 selected-keys，组件自己管；初始勾选由 default 给 -->
  <UiDataTable
    v-else-if="variant === 'uncontrolled'"
    caption="考核结果"
    :columns="basicColumns"
    :data="records"
    row-key="id"
    selectable
    :default-selected-keys="['A-1025']"
  />

  <!-- 选择 + 卡片：窄容器自动卡片化，勾选框固定卡片右上角 -->
  <div v-else-if="variant === 'select-cards'" class="dt-demo__narrow">
    <UiDataTable
      caption="待办审批"
      :columns="selectColumns"
      :data="approvals"
      row-key="id"
      selectable
      v-model:selected-keys="picked"
    />
    <p class="dt-demo__note">已选 {{ picked.length }} 项<template v-if="picked.length">：{{ picked.join("、") }}</template></p>
  </div>

  <!-- 行选择 + 分页：勾选键随翻页累积 -->
  <UiDataTable
    v-else
    caption="待办审批"
    :columns="selectColumns"
    :data="approvals"
    row-key="id"
    selectable
    v-model:selected-keys="picked"
    :page-size="2"
    :page-sizes="[2, 5]"
  />
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiDataTable, type DataTableColumn } from "@/vue";

/* ============================================================
   UiDataTable 演示岛
   ------------------------------------------------------------
   五个变体：
     basic         列定义 + 数据（状态列用单元格插槽放语义标签）
     sort          可排序表头（sort-change 事件回显）
     cards         卡片模式（外面套窄舞台；data-label 由列名自动生成）
     uncontrolled  非受控选择（default-selected-keys 起效）
     select        受控选择 + 客户端分页

   ⚠️ cards 必须套窄舞台——演示格宽屏下超过容器阈值就不进卡片模式，
      那一格什么都演示不到（仓库既有教训）。
   ⚠️ 异形格走作用域插槽（cell-<key>），默认渲染原始值。
      状态列的语义标签是文档演示的着色，不是组件的职责。
   ============================================================ */

withDefaults(
  defineProps<{ variant?: "basic" | "sort" | "cards" | "uncontrolled" | "select-cards" | "select" }>(),
  { variant: "basic" },
);

const sortInfo = ref("");

function onSort(payload: { key: string; order: "asc" | "desc" }): void {
  const col = basicColumns.concat(sortColumns).find((c) => c.key === payload.key);
  sortInfo.value = `${col?.label ?? payload.key} ${payload.order === "asc" ? "升序" : "降序"}`;
}

const basicColumns: DataTableColumn[] = [
  { key: "name", label: "申请人" },
  { key: "task", label: "事项" },
  { key: "status", label: "状态" },
];

const sortColumns: DataTableColumn[] = [
  { key: "name", label: "申请人" },
  { key: "score", label: "得分", align: "right", sortable: true },
];

const selectColumns: DataTableColumn[] = [
  { key: "name", label: "申请人" },
  { key: "task", label: "事项" },
  { key: "status", label: "状态" },
];

const records = [
  { id: "A-1024", name: "陈晓", task: "差旅报销", status: "通过", score: 92 },
  { id: "A-1025", name: "李冉", task: "设备采购", status: "待审", score: 88 },
  { id: "A-1026", name: "王冕", task: "合同用印", status: "通过", score: 95 },
];

const picked = ref<string[]>([]);
const approvals = [
  { id: "A-1024", name: "陈晓", task: "差旅报销", status: "通过" },
  { id: "A-1025", name: "李冉", task: "设备采购", status: "待审" },
  { id: "A-1026", name: "王冕", task: "合同用印", status: "通过" },
];
</script>

<style scoped>
.dt-demo__narrow { max-width: 560px; }
.dt-demo__note {
  margin: var(--space-2) 0 0;
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
</style>
