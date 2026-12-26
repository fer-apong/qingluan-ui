<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { UiCard, UiDataTable, UiDescList } from "ui-standards";
import type { DescItem } from "ui-standards";
import { api } from "@/api/client";
import { useAuthStore } from "@/stores/auth";

/** 工作台（面板型）：平台事实速览。审计块 / 参数速览由后端按权限裁剪。
    PageHead 已随 2026-12-25 布局裁定下线（面包屑行承担页面位置，
    速览卡片直接开始）。 */
const auth = useAuthStore();

interface LoginRow {
  username: string;
  displayName: string;
  ip: string;
  success: boolean;
  reason: string | null;
  at: string;
}

interface Summary {
  counts: { users: number; roles: number; depts: number };
  recentLogins: LoginRow[];
  settingsOverview: Record<string, { value: string; label: string }>;
}

const summary = ref<Summary | null>(null);

const loginColumns = [
  { key: "displayName", label: "姓名" },
  { key: "username", label: "登录名" },
  { key: "ip", label: "IP" },
  { key: "successText", label: "结果" },
  { key: "atText", label: "时间" },
];

const settingsItems = computed<DescItem[]>(() => {
  if (!summary.value) {
    return [];
  }
  return Object.entries(summary.value.settingsOverview).map(([key, item]) => ({
    label: item.label,
    value: item.value,
  }));
});

onMounted(async () => {
  summary.value = await api.get<Summary>("/dashboard/summary");
});

function withSuccessText(rows: LoginRow[]) {
  return rows.map((row) => ({
    ...row,
    successText: row.success ? "成功" : "失败",
    atText: row.at?.replace("T", " ").slice(0, 19) ?? "",
  }));
}
</script>

<template>
  <main class="dashboard">
    <div class="dashboard stack">
      <UiCard v-if="summary && summary.recentLogins.length" title="最近登录">
        <UiDataTable
          caption="最近登录记录"
          :columns="loginColumns"
          :data="withSuccessText(summary.recentLogins)"
          row-key="username"
        />
      </UiCard>

      <UiCard
        v-if="summary && settingsItems.length"
        title="系统参数速览"
      >
        <UiDescList :items="settingsItems" />
      </UiCard>
    </div>
  </main>
</template>

<style scoped>
.dashboard {
  padding: var(--space-4) 0 var(--space-6);
}
.stack {
  display: grid;
  gap: var(--space-4);
}
</style>
