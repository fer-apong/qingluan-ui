<template>
  <!-- 后台列表页装配（演示数据：审批后台）。
       筛选区 + 数据表 + 行选择批量删除；加载 / 空态 / 查询失败三态齐全。 -->
  <div class="list-page stack">
    <UiPageHead fluid compact title="审批列表" lead="筛选、排序、勾选与批量删除都在本地演示数据上完成。">
      <template #meta>演示环境 · 不发起真实请求</template>
    </UiPageHead>

    <UiCollapse :default-expanded="['filter']">
      <UiCollapseItem name="filter" title="筛选条件">
        <div class="list-page__filter">
          <div class="list-page__item">
            <label class="list-page__item-label" for="list-filter-kw">关键词</label>
            <UiInput
              id="list-filter-kw"
              v-model="draft.keyword"
              placeholder="搜索申请人或事项"
              clearable
              class="list-page__kw"
              @keyup.enter="query"
            />
          </div>
          <div class="list-page__item">
            <span class="list-page__item-label">状态</span>
            <UiSegmented v-model="draft.status" :options="statusOptions" label="状态" />
          </div>
          <div class="list-page__item">
            <span class="list-page__item-label">提交日期</span>
            <UiDatePicker v-model:range="draft.range" class="list-page__range" />
          </div>
          <div class="list-page__item list-page__filter-actions">
            <button type="button" class="btn btn--primary" :disabled="loading" @click="query">查询</button>
            <button type="button" class="btn btn--outline" :disabled="loading" @click="reset">重置</button>
          </div>
        </div>
      </UiCollapseItem>
    </UiCollapse>

    <hr class="divider" />

    <!-- 批量工具条：勾选后出现。真实项目把批量删除换成你的批量接口 -->
    <div v-if="selected.length" class="row row--end list-page__batch">
      <span class="list-page__picked">已选 {{ selected.length }} 项</span>
      <button type="button" class="btn btn--outline" @click="selected = []">取消选择</button>
      <button type="button" class="btn btn--danger" @click="batchRemove">批量删除</button>
    </div>

    <UiSkeleton v-if="loading" preset="table" :rows="5" :columns="5" label="正在加载列表" />
    <UiDataTable
      v-else
      caption="审批列表"
      :columns="columns"
      :data="visibleRows"
      row-key="id"
      selectable
      v-model:selected-keys="selected"
      :page-size="5"
      :page-sizes="[5, 10, 20]"
    >
      <template #cell-status="{ value }">
        <span class="tag" :class="statusTag[value] || 'tag--info'">{{ value }}</span>
      </template>
      <template #cell-op>
        <a href="#" class="list-page__link" @click.prevent="toast.info('演示环境：详情装配见区块 · 详情页')">详情</a>
      </template>
    </UiDataTable>

    <!-- 提示容器整页一个：本页所有提示都在它里面渲染 -->
    <UiToast />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref } from "vue";
import {
  UiCollapse,
  UiCollapseItem,
  UiDataTable,
  UiDatePicker,
  UiInput,
  UiPageHead,
  UiSegmented,
  UiSkeleton,
  UiToast,
  useToast,
} from "@/vue";

/* ============================================================
   列表页装配
   ------------------------------------------------------------
   装配要点：
     · 筛选是表单式：改条件后点「查询」，列表才刷新；
       「重置」清空条件并回到全量
     · 筛选区用收起面板（默认展开，收起时已填条件保留）；
       筛选条横排流式——标签与控件同行，放不下自动换排；
       关键词框定宽，状态用分段按钮组
     · 表格 UiDataTable：勾选列、排序、分页都由组件接管，
       页面只提供 columns 与 data
     · 勾选后出现批量工具条；删除在本地演示数据上完成
     · 查询中显示骨架屏；查出的结果为空时表格自带空状态
     · 「查询失败」可演示：搜索框输入 fail 再点查询

   接真实数据要改三处：
     allRows 的初始值（换成列表接口返回）、query 里的 setTimeout
     （换成查询接口：成功更新 applied，失败 toast 并保留原列表）、
     batchRemove 里的本地移除（换成批量接口，成功后刷新列表）。
     详情链接的地址按页面的路由替换。

   ⚠️ 卡片模式下表头隐藏，排序仅在表格形态可用；
      数据权限与敏感字段过滤都在服务端做。
   ============================================================ */

const columns = [
  { key: "name", label: "申请人" },
  { key: "task", label: "事项" },
  { key: "status", label: "状态" },
  { key: "date", label: "提交日期", sortable: true },
  { key: "op", label: "操作" },
];

const statusOptions = [
  { value: "全部", label: "全部" },
  { value: "通过", label: "通过" },
  { value: "待审", label: "待审" },
  { value: "驳回", label: "驳回" },
];

const statusTag: Record<string, string> = {
  通过: "tag--success",
  待审: "tag--info",
  驳回: "tag--error",
};

/* 列表数据。真实项目换成列表接口返回；这里是一份本地演示数据 */
const allRows = ref([
  { id: "A-1024", name: "陈晓", task: "差旅报销", status: "通过", date: "2026-11-20" },
  { id: "A-1025", name: "李冉", task: "设备采购", status: "待审", date: "2026-11-21" },
  { id: "A-1026", name: "王冕", task: "合同用印", status: "通过", date: "2026-11-21" },
  { id: "A-1027", name: "赵一鸣", task: "服务器扩容", status: "驳回", date: "2026-11-22" },
  { id: "A-1028", name: "周雨", task: "培训报名", status: "通过", date: "2026-11-24" },
  { id: "A-1029", name: "吴桐", task: "场地预订", status: "待审", date: "2026-11-24" },
  { id: "A-1030", name: "陈晓", task: "设备采购", status: "待审", date: "2026-11-25" },
]);

/* 筛选条件与列表分开存：改条件后要点「查询」，列表才刷新 */
const draft = reactive({
  keyword: "",
  status: "全部",
  range: ["", ""] as [string, string],
});
const applied = ref({
  keyword: "",
  status: "全部",
  range: ["", ""] as [string, string],
});
const selected = ref<(string | number)[]>([]);
const loading = ref(false);

const toast = useToast();

/* 查询条件应用后的可见数据。换每页条数、翻页由表格内部管 */
const visibleRows = computed(() => {
  const kw = applied.value.keyword.trim().toLowerCase();
  const st = applied.value.status;
  const [start, end] = applied.value.range;
  return allRows.value.filter((r) => {
    const hitKeyword =
      !kw || r.name.toLowerCase().includes(kw) || r.task.toLowerCase().includes(kw);
    const hitStatus = st === "全部" || r.status === st;
    const hitDate = (!start || r.date >= start) && (!end || r.date <= end);
    return hitKeyword && hitStatus && hitDate;
  });
});

function query(): void {
  if (loading.value) return;
  const keyword = draft.keyword.trim().toLowerCase();
  loading.value = true;
  /* 模拟请求。真实项目换成查询接口：成功更新 applied，失败 toast 并
     保留原列表。下面的分支模拟服务端「查询失败」响应。 */
  window.setTimeout(() => {
    loading.value = false;
    if (keyword === "fail") {
      toast.error("查询失败", { description: "演示环境：模拟服务端出错，列表保持原样" });
      return;
    }
    applied.value = { keyword, status: draft.status, range: [...draft.range] };
    selected.value = [];
  }, 800);
}

function reset(): void {
  draft.keyword = "";
  draft.status = "全部";
  draft.range = ["", ""];
  applied.value = { keyword: "", status: "全部", range: ["", ""] };
  selected.value = [];
}

function batchRemove(): void {
  const count = selected.value.length;
  if (!count) return;
  /* 演示在本地数据上移除。真实项目换成批量接口，成功后刷新列表 */
  allRows.value = allRows.value.filter((r) => !selected.value.includes(r.id));
  selected.value = [];
  toast.success(`已删除 ${count} 条`, { description: "演示环境：本地数据已移除" });
}

/* 组件卸载时清掉未关闭的提示：提示队列是全局单例，不随组件销毁 */
onBeforeUnmount(() => toast.clear());
</script>

<style scoped>
/* 筛选条横排流式：多个筛选项挤一行，放不下列间 gap 换行——
   行间距由行 gap 统一出，多排不会贴在一起。 */
.list-page__filter {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-4) var(--space-5);
}

/* 每个筛选项 = 标签 + 控件，标签与控件同行 */
.list-page__item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}
.list-page__item-label {
  flex: none;
  color: var(--text-secondary);
  font-size: var(--fs-ui);
}

/* 关键词框 / 区间选择器定宽——检索与日期都不是内容列 */
.list-page__kw { width: 220px; }
.list-page__range { width: 280px; }

.list-page__filter-actions {
  margin-left: auto;
}

.list-page__batch { align-items: center; }
.list-page__picked {
  color: var(--text-secondary);
  font-size: var(--fs-ui);
}

.list-page__link {
  color: var(--text-secondary);
  text-underline-offset: 2px;
}
.list-page__link:hover { color: var(--text-heading); }
</style>
