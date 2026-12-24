<template>
  <!-- 固定列：姓名钉左 + 操作钉右，宽表横滚时行锚与操作栏始终可见。
       全列显式宽度 —— 中间列不被挤成竖排汉字，表宽超出容器才溢出。 -->
  <div v-if="variant === 'fixed'" class="dt-demo__stack">
    <UiDataTable
      caption="员工花名册"
      :columns="fixedColumns"
      :data="fixedRows"
      responsive="scroll"
      framed
    >
      <template #cell-status="{ value }">
        <span class="tag" :class="value === '在册' ? 'tag--success' : 'tag--info'">{{ value }}</span>
      </template>
      <template #cell-actions>
        <UiPopover
          :items="rowActions"
          placement="bottom-end"
          class="icon-btn icon-btn--sm"
          aria-label="行操作"
          @select="onRowAction"
        >
          <template #trigger>
            <UiIcon name="dots-vertical" :size="18" />
          </template>
        </UiPopover>
      </template>
    </UiDataTable>
    <p class="dt-demo__hint">姓名列钉左（行锚），操作列钉右（一步可达）；横向滚动试试。</p>
  </div>

  <!-- 基础：列定义 + 数据，结构与标签全部由组件生成 -->
  <UiDataTable
    v-else-if="variant === 'basic'"
    caption="考核结果"
    :columns="basicColumns"
    :data="records"
  >
    <template #cell-status="{ value }">
      <span class="tag" :class="value === '通过' ? 'tag--success' : 'tag--info'">{{ value }}</span>
    </template>
  </UiDataTable>

  <!-- 聚合外框：framed 一开关给齐边框 + 圆角 + 末行收线 -->
  <UiDataTable
    v-else-if="variant === 'framed'"
    caption="考核结果"
    :columns="basicColumns"
    :data="records"
    framed
  />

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

  <!-- admin 形态：状态列 UiBadge + 操作列（列宽提示 + 右对齐 + 行内菜单）。
       真实项目里 rowActions 按 row.id 生成；演示用同一组动作。 -->
  <div v-else-if="variant === 'actions'">
    <UiDataTable
      caption="待办审批"
      :columns="adminColumns"
      :data="approvals"
      row-key="id"
      :page-size="2"
    >
      <template #cell-status="{ value }">
        <UiBadge :tone="statusTone(value)" :text="value" />
      </template>
      <template #cell-actions>
        <!-- 触发器 = 弹层自己的按钮 + icon-btn 类：内容放 #trigger，
             不嵌第二个按钮（默认插槽在 items 模式下是面板内容，
             塞进去触发器就是个空按钮——走查实测踩过） -->
        <UiPopover
          :items="rowActions"
          placement="bottom-end"
          class="icon-btn icon-btn--sm"
          aria-label="行操作"
          @select="onRowAction"
        >
          <template #trigger>
            <UiIcon name="dots-vertical" :size="18" />
          </template>
        </UiPopover>
      </template>
    </UiDataTable>
    <p class="dt-demo__note">点了「{{ actionNote || "行操作菜单试试" }}」</p>
  </div>

  <!-- 插槽 #toolbar：筛选行归页面，衔接间距归组件。搜索是真的在过滤——
       筛到空时空态出现，工具栏不消失（搜索框是放宽条件的出口）。 -->
  <div v-else-if="variant === 'toolbar'" class="dt-demo__stack">
    <UiDataTable caption="考核结果" :columns="basicColumns" :data="filteredRecords" :page-size="4">
      <template #toolbar>
        <input
          v-model="keyword"
          class="input input--sm"
          type="text"
          placeholder="搜索申请人或事项"
        />
      </template>
    </UiDataTable>
    <p class="dt-demo__note">
      {{ filteredRecords.length }} 条匹配<template v-if="keyword">（关键词「{{ keyword }}」）</template>——筛空试试，搜索框还在
    </p>
  </div>

  <!-- 完整列表页形态：#toolbar（筛选行）+ #bulk（批量条，显隐跟勾选走）+ 分页。
       内容与条样式归页面（.row 排内容），衔接间距归组件。 -->
  <div v-else-if="variant === 'list-page'" class="dt-demo__stack">
    <UiDataTable
      caption="待办审批"
      :columns="selectColumns"
      :data="filteredApprovals"
      row-key="id"
      selectable
      v-model:selected-keys="picked"
      :page-size="3"
    >
      <template #toolbar>
        <div class="row">
          <input
            v-model="listKeyword"
            class="input input--sm"
            type="text"
            placeholder="搜索申请人"
            style="max-width: 220px"
          />
          <button class="btn btn--outline btn--sm" type="button">搜索</button>
        </div>
      </template>
      <template #bulk>
        <div v-if="picked.length" class="row dt-demo__bar">
          <strong>已选 {{ picked.length }} 项</strong>
          <button class="btn btn--outline btn--sm" type="button" @click="picked = []">清空选择</button>
          <span class="dt-demo__bar-note">批量操作按 selected-keys 提交接口</span>
        </div>
      </template>
    </UiDataTable>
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
import { computed, ref } from "vue";
import { UiBadge, UiDataTable, UiIcon, UiPopover, type DataTableColumn } from "@/vue";
import type { BadgeTone } from "@/vue";

/* ============================================================
   UiDataTable 演示岛
   ------------------------------------------------------------
   九个变体：
     basic         列定义 + 数据（状态列用单元格插槽放语义标签）
     sort          可排序表头（sort-change 事件回显）
     cards         卡片模式（外面套窄舞台；data-label 由列名自动生成）
     uncontrolled  非受控选择（default-selected-keys 起效）
     select-cards  选择 + 卡片模式
     select        受控选择 + 客户端分页
     actions       admin 形态：UiBadge 状态列 + 操作列约定 + 行内菜单
     toolbar       #toolbar 插槽：筛选行真过滤，空态下工具栏不消失
     list-page     完整列表页形态：#toolbar + #bulk + 分页

   ⚠️ cards 必须套窄舞台——演示格宽屏下超过容器阈值就不进卡片模式，
      那一格什么都演示不到（仓库既有教训）。
   ⚠️ 异形格走作用域插槽（cell-<key>），默认渲染原始值。
      状态列的语义标签是文档演示的着色，不是组件的职责。
   ============================================================ */

withDefaults(
  defineProps<{
    variant?: "fixed" | "basic" | "framed" | "sort" | "cards" | "uncontrolled" | "select-cards" | "select" | "actions" | "toolbar" | "list-page";
  }>(),
  { variant: "basic" },
);

const sortInfo = ref("");

function onSort(payload: { key: string; order: "asc" | "desc" }): void {
  const col = basicColumns.concat(sortColumns).find((c) => c.key === payload.key);
  sortInfo.value = `${col?.label ?? payload.key} ${payload.order === "asc" ? "升序" : "降序"}`;
}

const fixedColumns: DataTableColumn[] = [
  { key: "name", label: "姓名", fixed: "left", width: "100px" },
  { key: "empId", label: "工号", width: "80px" },
  { key: "dept", label: "部门", width: "180px" },
  { key: "position", label: "岗位", width: "120px" },
  { key: "phone", label: "联系电话", width: "130px" },
  { key: "email", label: "邮箱", width: "200px" },
  { key: "hireDate", label: "入职日期", width: "110px" },
  { key: "status", label: "状态", width: "80px" },
  { key: "actions", label: "操作", fixed: "right", width: "72px", align: "center" },
];

const fixedRows = [
  { name: "张明", empId: "QL-0231", dept: "技术中心 · 软件开发部", position: "前端工程师", phone: "138-0000-0001", email: "zhang@qingluan.dev", hireDate: "2023-06-12", status: "在册" },
  { name: "李岩", empId: "QL-0185", dept: "技术中心 · 运维保障部", position: "运维工程师", phone: "138-0000-0002", email: "li@qingluan.dev", hireDate: "2022-11-03", status: "在册" },
  { name: "王珂", empId: "QL-0402", dept: "一分厂 · 行政部", position: "行政专员", phone: "138-0000-0003", email: "wang@qingluan.dev", hireDate: "2024-03-18", status: "停用" },
];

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

/* 操作列约定：key 不落在行数据上，宽度提示 + 右对齐，
   格子内容走 #cell-actions 插槽 */
const adminColumns: DataTableColumn[] = [
  { key: "name", label: "申请人" },
  { key: "task", label: "事项" },
  { key: "status", label: "状态" },
  { key: "actions", label: "操作", align: "right", width: "72px" },
];

function statusTone(value: unknown): BadgeTone {
  if (value === "通过") return "success";
  if (value === "待审") return "warning";
  return "info";
}

const rowActions = [
  { key: "edit", label: "编辑", icon: "edit" },
  { key: "copy", label: "复制为草稿", icon: "copy" },
  { type: "divider" as const },
  { key: "remove", label: "删除", icon: "trash", danger: true },
];

const actionNote = ref("");

function onRowAction(key: string): void {
  const item = rowActions.find((a) => "key" in a && a.key === key);
  actionNote.value = item && "label" in item ? (item.label as string) : key;
}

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

/* 插槽演示：工具栏的关键词真的在过滤（computed 驱动）。筛空时组件进
   空态、#toolbar 照常渲染 —— 「筛空时搜索框是出口」是空态设计的
   组成部分，也是这个插槽与表格的显隐契约。 */
const keyword = ref("");
const filteredRecords = computed(() => {
  const k = keyword.value.trim();
  if (!k) return records;
  return records.filter((r) => r.name.includes(k) || r.task.includes(k));
});

const listKeyword = ref("");
const filteredApprovals = computed(() => {
  const k = listKeyword.value.trim();
  if (!k) return approvals;
  return approvals.filter((r) => r.name.includes(k));
});
</script>

<style scoped>
.dt-demo__narrow { max-width: 560px; }
.dt-demo__stack {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}
.dt-demo__note {
  margin: var(--space-2) 0 0;
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
/* 批量条的底与形状是「页面侧」的样式（组件只保证衔接间距）——
   演示里也按页面写法给，示范职责边界 */
.dt-demo__bar {
  background: var(--surface-subtle);
  border-radius: var(--radius-md);
  padding: var(--space-1) var(--space-3);
}
.dt-demo__bar-note {
  margin-left: auto;
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
</style>
