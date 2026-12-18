<template>
  <div class="datatable" :class="{ 'datatable--framed': framed }">
    <!-- 工具栏 / 批量条插槽：在聚合外框之外（框住的是这张表）。
        显隐完全由使用方控制（批量条跟 selectedKeys 走）；
        与表格的衔接间距归组件（--space-3，与内置分页同节奏），
        页面不再自写 margin —— 这是「组装胶水归组件」的锚点。 -->
    <div v-if="$slots.toolbar" class="datatable__toolbar">
      <slot name="toolbar" />
    </div>
    <div v-if="$slots.bulk" class="datatable__bulk">
      <slot name="bulk" />
    </div>

    <div
      v-if="rows.length"
      class="tablewrap"
      tabindex="0"
      role="region"
      :aria-label="caption"
    >
      <!-- 卡片模式激活时的全选工具条：卡片化后表头视觉隐藏，全选得
          搬到表格外。放在 .tablewrap 里是为了与卡片化共用同一个容器
          查询；「<10 行才卡片化」的闸门由这里的 data.length 判
          （:has 不能嵌套 :has，行数条件 CSS 写不了）。 -->
      <div v-if="selectOn && data.length < 10" class="datatable__selectall">
        <UiTableCheck all :label="t('table.selectAll')" />
      </div>
      <table class="table" :class="{ 'table--cards': responsive === 'cards' }">
        <caption :class="{ 'u-sr-only': !captionVisible }">{{ caption }}</caption>

        <thead>
          <tr>
            <th v-if="selectOn" scope="col">
              <UiTableCheck all />
            </th>
            <th
              v-for="col in columns"
              :key="col.key"
              scope="col"
              :style="colStyle(col)"
              :aria-sort="ariaSort(col.key)"
            >
              <button
                v-if="col.sortable"
                type="button"
                class="table-sort"
                :class="{ 'table-sort--active': sortState.key === col.key }"
                @click="toggleSort(col.key)"
              >
                {{ col.label }}
                <UiIcon
                  class="table-sort__mark"
                  :name="sortMark(col.key)"
                  :size="16"
                  aria-hidden="true"
                />
              </button>
              <template v-else>{{ col.label }}</template>
            </th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="(row, i) in rows" :key="rowKeyOf(row, i)">
            <td v-if="selectOn">
              <UiTableCheck :value="rowKeyOf(row, i)" />
            </td>
            <td
              v-for="col in columns"
              :key="col.key"
              :data-label="col.label"
              :style="colStyle(col)"
            >
              <slot
                :name="`cell-${col.key}`"
                :row="row"
                :value="row[col.key]"
              >{{ row[col.key] }}</slot>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 空态：默认「暂无数据」；#empty 整体替换（自定义图标 / 文案 / 动作）——
        「过滤后没人」和「搜索无结果」是两种空态，文案与引导动作不同 -->
    <slot v-else name="empty">
      <UiEmpty :title="t('table.empty')" />
    </slot>

    <UiPagination
      v-if="paginated && rows.length"
      :page="currentPage"
      :total-pages="totalPages"
      :page-sizes="pageSizes"
      :page-size="sizeState"
      :label="caption"
      always
      @update:page="onPage"
      @update:page-size="onPageSize"
    />

    <!-- 表格下方的自由区：说明、脚注、批注都从这里走 -->
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed, provide, ref, watch } from "vue";
import UiEmpty from "./UiEmpty.vue";
import UiIcon from "./UiIcon.vue";
import UiPagination from "./UiPagination.vue";
import UiTableCheck from "./UiTableCheck.vue";
import {
  TABLE_SELECT_KEY,
  useTableSelection,
  type DataTableColumn,
  type TableKey,
} from "./table-context";
import { useUiLocale } from "../i18n";

/* ============================================================
   UiDataTable —— 数据列表表格
   ---------------------------------------------------------
   给 columns（列定义）与 data（行数组），结构、行选择、排序、
   客户端分页由组件生成。与 UiTable（插槽壳，面向文档表）是
   两个物种：它面向「行同构、来自接口」的后台列表。

   自动接管的结构语义（这些正是手写表最容易漏的）：
     · scope / caption / 滚动容器三件套 —— 与 UiTable 同一保证
     · 每格 data-label 由列名生成 —— 卡片模式的标签不再靠手写
     · 行键 = row-key 字段取值 —— 行选择的身份与 v-for 的 key
     · #toolbar / #bulk 插槽的衔接间距 —— 页面不再自写 margin

   客户端数据流水线（数据全量在内存时）：
     排序（列头点击，asc ⇄ desc）→ 分页切片（内置 UiPagination，
     单页时它自己隐藏）。数据只有一页（服务端模式）时，不传
     page-size 即可 —— 组件不切片，显示你给的那一页。

   ⚠️ 仍然不做：服务端协作（查询参数、服务端排序分页）、列过滤、
      列拖拽重排、列显隐、虚拟滚动、行展开 —— 那是数据逻辑，
      重需求接 TanStack Table。见组件页 ⑤。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 表格标题。**必填** —— 它同时是读屏的表格名称与滚动区域的标签 */
    caption: string;
    /** 标题是否可见。默认只给读屏 */
    captionVisible?: boolean;
    /** 窄屏行为，与 UiTable 同一套卡片化（≥10 行自动退横滚） */
    responsive?: "cards" | "scroll";
    /** 列定义。书写顺序即渲染顺序 */
    columns: DataTableColumn[];
    /** 行数组。每行是一个对象，键与 columns 的 key 对应 */
    data: Record<string, unknown>[];
    /** 行键字段名。selectable 时**必填** —— 没有稳定键的勾选是 bug 之源 */
    rowKey?: string;
    /** 行选择：渲染勾选列，选中键走 v-model:selected-keys */
    selectable?: boolean;
    /** 受控的选中行键列表（配 v-model:selected-keys）。不传即非受控 */
    selectedKeys?: TableKey[];
    /** 非受控时的初始选中项 */
    defaultSelectedKeys?: TableKey[];
    /**
     * 每页条数。**传了它客户端分页才开**：组件内部排序后切片。
     * 不传（服务端模式）时显示 data 全部内容，分页由你的外部分页管。
     */
    pageSize?: number;
    /** 每页条数的可选项。传了才出现条数选择器 */
    pageSizes?: number[];
    /** 受控的当前页（配 v-model:page）。不传时组件自己管，从第 1 页起 */
    page?: number;
    /** 聚合外框：外边框 + 圆角 + 末行收线一次给齐（表格卡片观感）。
     *  框画在滚动容器上，分页器在框外；默认关（裸表零回归） */
    framed?: boolean;
  }>(),
  {
    captionVisible: false,
    responsive: "cards",
    selectable: false,
    rowKey: undefined,
    selectedKeys: undefined,
    defaultSelectedKeys: () => [],
    pageSize: undefined,
    pageSizes: () => [],
    page: undefined,
    framed: false,
  },
);

const emit = defineEmits<{
  "update:selectedKeys": [keys: TableKey[]];
  "update:page": [page: number];
  "update:pageSize": [size: number];
  /** 点了可排序列。key 是列字段名，order 是 "asc" | "desc" */
  "sort-change": [payload: { key: string; order: "asc" | "desc" }];
}>();

const { t } = useUiLocale();

/* ---- 行选择：状态机与 UiTable 共用（见 table-context） ---- */
const selectOn = computed(() => {
  if (!props.selectable) return false;
  if (!props.rowKey) {
    console.warn(
      "[ui-standards] UiDataTable：selectable 需要配合 row-key（字段名），行选择已忽略。",
    );
    return false;
  }
  return true;
});

const selection = useTableSelection(
  () => props.selectedKeys,
  () => props.defaultSelectedKeys,
  (keys) => emit("update:selectedKeys", keys),
);
provide(TABLE_SELECT_KEY, selection);

function rowKeyOf(row: Record<string, unknown>, i: number): TableKey {
  return selectOn.value ? (row[props.rowKey as string] as TableKey) ?? i : i;
}

/* ---- 客户端排序：组件内部管状态（数据已整体给到，排序是视图的事） ---- */
const sortState = ref<{ key: string | null; order: "asc" | "desc" }>({
  key: null,
  order: "asc",
});

function toggleSort(key: string): void {
  const order: "asc" | "desc" =
    sortState.value.key === key && sortState.value.order === "asc" ? "desc" : "asc";
  sortState.value = { key, order };
  emit("sort-change", { key, order });
}

function compareValues(a: unknown, b: unknown): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a ?? "").localeCompare(String(b ?? ""), "zh-Hans-CN");
}

const sorted = computed(() => {
  const { key, order } = sortState.value;
  if (!key || !order) return props.data;
  const dir = order === "asc" ? 1 : -1;
  return [...props.data].sort(
    (x, y) => compareValues(x[key], y[key]) * dir,
  );
});

/* 排序指示图标：未激活列双向箭头弱色占位（表头宽度不跳），
   激活列单向箭头、随 --table-sort--active 提亮——图标替代 ↕↑↓
   文本符号（2026-12-14 裁定：能用图标的地方用图标）。 */
function sortMark(key: string): "chevrons-up-down" | "arrow-up" | "arrow-down" {
  if (sortState.value.key !== key) return "chevrons-up-down";
  return sortState.value.order === "asc" ? "arrow-up" : "arrow-down";
}

function ariaSort(key: string): "ascending" | "descending" | undefined {
  if (sortState.value.key !== key) return undefined;
  return sortState.value.order === "asc" ? "ascending" : "descending";
}

/* ---- 客户端分页：排序后的数据切片。页码钳在有效范围内 ---- */
const paginated = computed(() => props.pageSize !== undefined);

/* 切片条数是内部状态：初值取 prop，选择器一改立即生效 ——
   不依赖父级 v-model 回填（内置选择器要是「摆设」，
   换了条数行数不动、选择器还漂移，那就是坏的）。 */
const sizeState = ref(props.pageSize as number);

watch(
  () => props.pageSize,
  (v) => {
    if (v !== undefined) sizeState.value = v;
  },
);

const innerPage = ref(1);
const page = computed(() => props.page ?? innerPage.value);

const totalPages = computed(() =>
  Math.max(1, Math.ceil(sorted.value.length / (sizeState.value || 1))),
);

const currentPage = computed(() => Math.min(Math.max(1, page.value), totalPages.value));

const rows = computed(() => {
  if (!paginated.value) return sorted.value;
  const start = (currentPage.value - 1) * sizeState.value;
  return sorted.value.slice(start, start + sizeState.value);
});

function onPage(next: number): void {
  innerPage.value = next;
  emit("update:page", next);
}

function onPageSize(size: number): void {
  sizeState.value = size;
  emit("update:pageSize", size);
  innerPage.value = 1;
  emit("update:page", 1);
}

/* 数据换成更少的一批时，停在外面的旧页码自动钳回有效范围 */
watch(totalPages, (n) => {
  if (page.value > n) {
    innerPage.value = n;
    emit("update:page", n);
  }
});

/* ---- 列辅助 ----
   width 是提示值：auto 布局的表格把它当首选宽，内容更宽时仍会撑开。
   操作列约定：columns 里放 { key: "actions", label: "操作",
   align: "right", width: "96px" }，格子内容走 #cell-actions 插槽。 */
function colStyle(col: DataTableColumn): Record<string, string> {
  const style: Record<string, string> = {};
  if (col.align) style["text-align"] = col.align;
  if (col.width) style.width = col.width;
  return style;
}
</script>
