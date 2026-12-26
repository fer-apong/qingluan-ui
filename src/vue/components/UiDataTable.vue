<template>
  <div
    class="datatable"
    :class="{
      'datatable--framed': framed,
      'datatable--overflow-left': hasFixed && overflowLeft,
      'datatable--overflow-right': hasFixed && overflowRight,
    }"
  >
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
      ref="wrapRef"
      class="tablewrap"
      tabindex="0"
      role="region"
      :aria-label="caption"
      @scroll="onWrapScroll"
    >
      <!-- 卡片模式激活时的全选工具条：卡片化后表头视觉隐藏，全选得
          搬到表格外。放在 .tablewrap 里是为了与卡片化共用同一个容器
          查询；「<10 行才卡片化」的闸门由这里的 data.length 判
          （:has 不能嵌套 :has，行数条件 CSS 写不了）。 -->
      <div v-if="selectOn && data.length < 10" class="datatable__selectall">
        <UiTableCheck all :label="t('table.selectAll')" />
      </div>
      <table
        class="table"
        :class="{
          'table--cards': responsive === 'cards',
          'table--fixed': hasFixed,
        }"
        :style="tableMinWidth"
      >
        <caption :class="{ 'u-sr-only': !captionVisible }">{{ caption }}</caption>

        <thead>
          <tr>
            <th
              v-if="selectOn"
              scope="col"
              :class="{ 'table__cell--fixed-left': hasFixed }"
              :style="hasFixed ? selectColStyle : undefined"
              data-pin="always"
            >
              <UiTableCheck all />
            </th>
            <th
              v-for="col in columns"
              :key="col.key"
              scope="col"
              :class="fixedClass(col)"
              :style="colStyle(col)"
              :aria-sort="ariaSort(col.key)"
              :data-pin="col.pin === 'always' ? 'always' : undefined"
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

        <tbody v-if="loading">
          <tr v-for="n in 5" :key="`skeleton-${n}`" aria-hidden="true">
            <td
              v-for="(col, ci) in columns"
              :key="col.key ?? ci"
              :class="fixedClass(col)"
              :style="colStyle(col)"
            >
              <div class="skeleton table-skel"></div>
            </td>
          </tr>
        </tbody>
        <tbody v-else>
          <tr v-for="(row, i) in rows" :key="rowKeyOf(row, i)">
            <td
              v-if="selectOn"
              :class="{ 'table__cell--fixed-left': hasFixed }"
              :style="hasFixed ? selectColStyle : undefined"
              data-pin="always"
            >
              <UiTableCheck :value="rowKeyOf(row, i)" />
            </td>
            <td
              v-for="col in columns"
              :key="col.key"
              :data-label="col.label"
              :class="fixedClass(col)"
              :style="colStyle(col)"
              :data-pin="col.pin === 'always' ? 'always' : undefined"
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

    <!-- 表格下方的自由区：说明、脚注、批注都从这里走。
         节奏归组件（--space-3，与 toolbar/bulk 同拍）——
         页面不自写 margin，同「组装胶水归组件」锚点。 -->
    <div v-if="$slots.default" class="datatable__foot">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, provide, ref, watch } from "vue";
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
    /** 加载态：表体渲染骨架行（列与表头对齐），数据到达后自动换出。
     *  防闪烁由使用方控制（延迟 300ms 再置 true）——组件只认这个值。 */
    loading?: boolean;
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
    loading: false,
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

/* 固定列：初始检测 + resize 重检（横滚状态影响阴影显隐） */
onMounted(() => {
  onWrapScroll();
  if (!hasFixed.value || !wrapRef.value) return;
  const ro = new ResizeObserver(onWrapScroll);
  ro.observe(wrapRef.value);
  onUnmounted(() => ro.disconnect());
});

/* ---- 固定列（fixed: "left" | "right"）----
   原生 <table> + position: sticky 实现。sticky 偏移量 = 同侧前置固定列
   宽度之和（+ 勾选列宽度）。fixed 列必须配 width——偏移量依赖显式宽度。
   border-collapse 改 separate（collapse 下 sticky 边框不跟，separate +
   border-spacing: 0 在只有 border-bottom 的设计下视觉等价）。 */
const hasFixed = computed(() => props.columns.some((col) => col.fixed));

/* fixed 列缺 width 时 dev warn（sticky 偏移量依赖显式宽度） */
watch(
  () => props.columns,
  (cols) => {
    for (const col of cols) {
      if (col.fixed && !col.width) {
        console.warn(
          `[ui-standards] UiDataTable：fixed 列 "${col.key}" 缺少 width —— sticky 偏移量依赖显式宽度，请补上。`,
        );
      }
    }
  },
  { immediate: true },
);

const CHECKBOX_COL_W = 40;

const fixedOffsets = computed(() => {
  const map = new Map<string, { left?: number; right?: number }>();
  if (!hasFixed.value) return map;
  let lo = selectOn.value ? CHECKBOX_COL_W : 0;
  for (const col of props.columns) {
    if (col.fixed !== "left") continue;
    map.set(col.key, { left: lo });
    lo += parseFloat(col.width ?? "0") || 0;
  }
  const rightCols = props.columns.filter((c) => c.fixed === "right");
  let ro = 0;
  for (let i = rightCols.length - 1; i >= 0; i--) {
    const rc = rightCols[i]!;
    map.set(rc.key, { right: ro });
    ro += parseFloat(rc.width ?? "0") || 0;
  }
  return map;
});

function fixedClass(col: DataTableColumn): string | undefined {
  if (!hasFixed.value || !col.fixed) return undefined;
  return col.fixed === "left" ? "table__cell--fixed-left" : "table__cell--fixed-right";
}

/** 勾选列的 sticky 内联样式（有 fixed 列时勾选列也固定在左缘）。
    值走变量、样式表消费——钉列的位置与宽窄由 CSS 状态机裁决
    （窄容器 <700px 未 pin 的固定列整体退场），inline 只供值。 */
const selectColStyle = computed(() => {
  if (!hasFixed.value) return undefined;
  return { "--cell-w": `${CHECKBOX_COL_W}px`, "--cell-left": "0" };
});

/* ---- 滚动侦测：固定列阴影按滚动位置出现 / 消失 ---- */
const wrapRef = ref<HTMLElement | null>(null);
const overflowLeft = ref(false);
const overflowRight = ref(false);

function onWrapScroll(): void {
  const el = wrapRef.value;
  if (!el) return;
  overflowLeft.value = el.scrollLeft > 0;
  overflowRight.value = el.scrollLeft < el.scrollWidth - el.clientWidth - 1;
}

/* 固定列表格的最小宽度 = Σ列宽 + 勾选列。下限走 CSS 变量交给样式表
   合成（.table--fixed 的 min-width: max(100%, var(--table-min-w))），
   不在 inline 直写 min-width——inline 同属性会盖掉样式表的 100% 保底，
   宽容器下表回落到内容宽、挤在一边（2026-12-25 真机实锤后改变量传递）。 */
const tableMinWidth = computed(() => {
  if (!hasFixed.value) return undefined;
  const total =
    props.columns.reduce((sum, col) => sum + (parseFloat(col.width ?? "0") || 0), 0) +
    (selectOn.value ? CHECKBOX_COL_W : 0);
  return { "--table-min-w": `${total}px` };
});

/* ---- 列辅助 ----
   width 是提示值：auto 布局的表格把它当首选宽，内容更宽时仍会撑开。
   操作列约定：columns 里放 { key: "actions", label: "操作",
   align: "right", width: "96px" }，格子内容走 #cell-actions 插槽。

   固定列的宽与偏移走 CSS 变量、样式表消费（width/min-width/left/
   right 不落 inline）——钉列的生死由样式表状态机裁决：窄容器
   （<700px）未 pin 的固定列整体退场，inline 直写会盖不住。
   非 fixed 列没有状态机需求，inline width/min-width 维持。 */
function colStyle(col: DataTableColumn): Record<string, string> {
  const style: Record<string, string> = {};
  if (col.align) style["text-align"] = col.align;
  if (col.fixed && col.width) {
    style["--cell-w"] = col.width;
    style["--cell-min-w"] = col.width;
    const offset = fixedOffsets.value.get(col.key);
    if (offset?.left !== undefined) style["--cell-left"] = `${offset.left}px`;
    if (offset?.right !== undefined) style["--cell-right"] = `${offset.right}px`;
  } else if (col.width) {
    style.width = col.width;
    /* min-width 防挤压：auto 布局下 width 只是建议值，浏览器照样挤；
       min-width 是硬底线——列不会窄于它，表自然溢出容器出横滚 */
    style["min-width"] = col.width;
  }
  return style;
}
</script>
