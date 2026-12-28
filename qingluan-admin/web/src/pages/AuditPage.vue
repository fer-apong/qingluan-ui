<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { UiBadge, UiDataTable, UiEmpty, UiIcon, UiInput, UiPagination, UiSegmented, UiTabs } from "ui-standards";
import type { DataTableColumn } from "ui-standards";
import { api } from "@/api/client";
import { useAuthStore } from "@/stores/auth";

/**
 * 审计（列表型 · 双页签）：登录日志 / 变更日志，等保二级「最小闭环」。
 * 记录不可删改（后端无删改接口）；CSV 导出走鉴权流式接口（audit:export）。
 */
const auth = useAuthStore();
const canExport = computed(() => auth.hasPermission("audit:export"));

interface LoginLog {
  id: string;
  username: string;
  displayName?: string;
  ip: string;
  success: boolean;
  reason?: string;
  at: string;
}

interface ChangeLog {
  id: string;
  actor: { id: string; displayName: string };
  action: string;
  target: string;
  detail?: string;
  at: string;
}

const tab = ref<"logins" | "changes">("logins");
const keyword = ref("");
/* 结果筛选三段：all / ok / fail（分段控件替代 chips——二值互斥语义） */
const resultFilter = ref("all");
const page = ref(1);
const size = ref(20);
const total = ref(0);
const rows = ref<LoginLog[] | ChangeLog[]>([]);
const loading = ref(true);
const exporting = ref(false);
/* 导出失败/结果的反馈位（原为从未赋值的死状态，v0.5.11 复活） */
const message = ref("");

/* 有没有激活中的筛选（决定空态文案：被筛没 vs 真没有）——users 页同款 */
const hasActiveFilter = computed(
  () => keyword.value.trim() !== "" || resultFilter.value !== "all",
);

function clearFilters(): void {
  keyword.value = "";
  resultFilter.value = "all";
  search();
}

const loginColumns: DataTableColumn[] = [
  { key: "displayName", label: "姓名" },
  { key: "username", label: "登录名" },
  { key: "ip", label: "IP", width: "140px" },
  { key: "resultText", label: "结果", width: "160px" },
  { key: "reason", label: "失败原因" },
  { key: "atText", label: "时间", width: "170px" },
];

const changeColumns: DataTableColumn[] = [
  { key: "actorName", label: "操作人" },
  { key: "action", label: "动作", width: "140px" },
  { key: "target", label: "对象" },
  { key: "detail", label: "明细" },
  { key: "atText", label: "时间", width: "170px" },
];

const columns = computed(() => (tab.value === "logins" ? loginColumns : changeColumns));

async function load() {
  loading.value = true;
  try {
    if (tab.value === "logins") {
      const params = new URLSearchParams({
        page: String(page.value),
        size: String(size.value),
      });
      if (keyword.value.trim()) {
        params.set("keyword", keyword.value.trim());
      }
      if (resultFilter.value !== "all") {
        params.set("success", resultFilter.value === "ok" ? "true" : "false");
      }
      const body = await api.get<{ list: LoginLog[]; total: number }>(`/audit/logins?${params}`);
      rows.value = body.list.map((log) => ({
        ...log,
        resultText: log.success ? "成功" : "失败",
        reason: log.reason || "—",
        atText: log.at.replace("T", " ").slice(0, 19),
      }));
      total.value = body.total;
    } else {
      const params = new URLSearchParams({
        page: String(page.value),
        size: String(size.value),
      });
      if (keyword.value.trim()) {
        params.set("keyword", keyword.value.trim());
      }
      const body = await api.get<{ list: ChangeLog[]; total: number }>(`/audit/changes?${params}`);
      rows.value = body.list.map((log) => ({
        ...log,
        actorName: log.actor?.displayName ?? "—",
        detail: log.detail || "—",
        atText: log.at.replace("T", " ").slice(0, 19),
      }));
      total.value = body.total;
    }
  } finally {
    loading.value = false;
  }
}

function search() {
  page.value = 1;
  void load();
}

watch(tab, () => {
  page.value = 1;
  resultFilter.value = "all";
  keyword.value = "";
  void load();
});

async function exportCsv() {
  exporting.value = true;
  try {
    await api.download(`/audit/export?type=${tab.value}`, tab.value === "logins" ? "登录日志.csv" : "变更日志.csv");
    message.value = "导出完成，请查看浏览器下载";
  } catch (error) {
    message.value = error instanceof Error ? `导出失败：${error.message}` : "导出失败，请稍后重试";
  } finally {
    exporting.value = false;
  }
}

onMounted(async () => {
  await load();
});
</script>

<template>
  <main class="audit">
    <div class="audit__toolbar">
      <UiTabs
        v-model="tab"
        :tabs="[
          { id: 'logins', label: '登录日志' },
          { id: 'changes', label: '变更日志' },
        ]"
        label="审计记录视角"
      />
    </div>

    <div class="audit__filters">
      <UiInput v-model="keyword" placeholder="搜索登录名 / 对象" @keydown.enter="search" />
      <UiSegmented
        v-if="tab === 'logins'"
        v-model="resultFilter"
        label="结果筛选"
        :options="[
          { value: 'all', label: '全部' },
          { value: 'ok', label: '成功' },
          { value: 'fail', label: '失败' },
        ]"
        @update:model-value="search"
      />
      <button class="btn btn--outline" type="button" @click="search">搜索</button>
      <button
        v-if="canExport"
        class="btn btn--outline audit__export"
        type="button"
        :disabled="exporting"
        @click="exportCsv"
      ><UiIcon name="download" :size="16" class="btn__icon" />{{ exporting ? "导出中…" : "导出 CSV" }}</button>
    </div>

    <p v-if="message" class="audit__message">{{ message }}</p>

    <UiDataTable
      framed
      :caption="tab === 'logins' ? '登录日志' : '变更日志'"
      :columns="columns"
      :data="rows as Record<string, unknown>[]"
      row-key="id"
      responsive="scroll"
      :loading="loading"
      :page-size="size"
    >
      <template v-if="tab === 'logins'" #cell-resultText="{ row }">
        <UiBadge :tone="row.success ? 'success' : 'error'" variant="outline">
          <UiIcon :name="row.success ? 'circle-check' : 'circle-x'" :size="16" />{{ row.success ? "成功" : "失败" }}
        </UiBadge>
      </template>
      <!-- 双空态（users 页同款）：被筛没（给清除筛选的动作）vs 真没有（自然文案） -->
      <template #empty>
        <UiEmpty
          :icon="hasActiveFilter ? 'list-search' : 'list-search'"
          :title="hasActiveFilter ? '没有匹配条件的审计记录' : '暂无审计记录'"
          :desc="hasActiveFilter ? '试试放宽筛选或清除关键词' : '系统产生登录/变更记录后会出现在这里'"
        >
          <template v-if="hasActiveFilter" #action>
            <button class="btn btn--outline btn--sm" type="button" @click="clearFilters">
              <UiIcon name="x" :size="16" class="btn__icon" />清除筛选
            </button>
          </template>
        </UiEmpty>
      </template>
    </UiDataTable>

    <!-- 翻页条两段式：总数居左、控件居右（四页统一口径） -->
    <div class="audit__pager">
      <span class="audit__pager-total">共 {{ total }} 条</span>
      <UiPagination
        v-model:page="page"
        v-model:page-size="size"
        :page-sizes="[10, 20, 50]"
        :total-pages="Math.max(1, Math.ceil(total / size))"
        show-jump
        always
        label="审计分页"
        @update:page="() => void load()"
        @update:page-size="() => { page = 1; void load(); }"
      />
    </div>
  </main>
</template>

<style scoped>
.audit {
  /* 三级间距制 L3：块间节奏走容器 gap，不用 margin。容器 padding
     归壳层（shell__content 四边 48），页面根不再自带。 */
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
/* 翻页条两段式：总数居左、控件居右（四页统一口径） */
.audit__pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}
.audit__pager-total {
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
.audit__toolbar {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}
.audit__filters {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  flex-wrap: wrap;
}

/* 导出钮推行尾（操作按钮靠右取向） */
.audit__export {
  margin-left: auto;
}
.audit__filters :deep(.input) {
  max-width: 260px;
}
.audit__message {
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
</style>
