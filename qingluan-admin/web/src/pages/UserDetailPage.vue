<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  UiBadge, UiDataTable, UiDescList, UiDrawer, UiIcon, UiInput,
  UiTimeline,
} from "ui-standards";
import type { DataTableColumn, DescItem } from "ui-standards";
import { api } from "@/api/client";
import { useAuthStore } from "@/stores/auth";

/**
 * 用户详情（详情型 · 对账单风格）：读进详情页，改用抽屉。
 * 信纸宽居中、白底无重卡片；单据头（姓名大字 + 状态 tag + 主操作
 * 靠右）→ 基本信息键值对 → 角色标签 → 登录痕迹轻表格（按权限裁剪，
 * 持 page:audit 才可见）→ 账号生命周期时间线。
 * 分组键值对组间细线，明细不套重卡 —— 打印友好（§8.9）。
 */
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const canAudit = computed(() => auth.hasPermission("page:audit"));
const canEdit = computed(() => auth.hasPermission("user:edit"));

interface UserRow {
  id: string;
  username: string;
  displayName: string;
  deptPath: string;
  position: string | null;
  email: string | null;
  phone: string | null;
  status: "enabled" | "disabled";
  roles: { id: string; name: string }[];
  createdAt: string;
  lastLoginAt: string | null;
}

interface LoginLog {
  id: string;
  ip: string;
  success: boolean;
  reason?: string;
  at: string;
}

const user = ref<UserRow | null>(null);
const traces = ref<LoginLog[]>([]);
const loading = ref(true);
const notFound = ref(false);

function fmt(value: string | null | undefined): string {
  return value ? value.replace("T", " ").slice(0, 19) : "—";
}

const basicItems = computed<DescItem[]>(() => {
  if (!user.value) return [];
  return [
    { label: "登录名", value: user.value.username },
    { label: "部门", value: user.value.deptPath || "—" },
    { label: "岗位名片", value: user.value.position || "—" },
    { label: "邮箱", value: user.value.email || "—" },
    { label: "电话", value: user.value.phone || "—" },
    { label: "创建时间", value: fmt(user.value.createdAt) },
    { label: "末次登录", value: fmt(user.value.lastLoginAt) },
  ];
});

const traceColumns: DataTableColumn[] = [
  { key: "resultText", label: "结果", width: "88px" },
  { key: "ip", label: "IP" },
  { key: "reason", label: "失败原因" },
  { key: "atText", label: "时间", width: "170px" },
];

/* ---- 编辑抽屉（改用抽屉；部门与角色调整在列表页做，此处只管本人资料性字段） ---- */
const drawerOpen = ref(false);
const saving = ref(false);
const form = ref({ displayName: "", position: "" });

function openEdit() {
  if (!user.value) return;
  form.value = {
    displayName: user.value.displayName,
    position: user.value.position ?? "",
  };
  drawerOpen.value = true;
}

async function save() {
  if (!user.value) return;
  saving.value = true;
  try {
    const updated = await api.put<User>(`/users/${user.value.id}`, {
      displayName: form.value.displayName,
      position: form.value.position,
    });
    user.value = { ...user.value, ...updated };
    drawerOpen.value = false;
  } finally {
    saving.value = false;
  }
}

interface User extends UserRow {}

onMounted(async () => {
  const id = String(route.params.id);
  try {
    user.value = await api.get<UserRow>(`/users/${id}`);
  } catch {
    notFound.value = true;
    loading.value = false;
    return;
  }
  if (canAudit.value) {
    try {
      const params = new URLSearchParams({ keyword: user.value.username, size: "5" });
      const body = await api.get<{ list: LoginLog[] }>(`/audit/logins?${params}`);
      traces.value = body.list.map((log) => ({
        ...log,
        resultText: log.success ? "成功" : "失败",
        atText: fmt(log.at),
      }));
    } catch {
      traces.value = [];
    }
  }
  loading.value = false;
});
</script>

<template>
  <main class="user-detail">
    <p v-if="notFound" class="user-detail__empty">该用户不存在或已被删除。</p>

    <template v-else-if="user">
      <!-- 单据头：姓名大字 + 登录名小字 + 状态 tag；主操作靠右 -->
      <header class="user-detail__head">
        <div class="user-detail__identity">
          <h2 class="user-detail__name">{{ user.displayName }}</h2>
          <span class="user-detail__username">{{ user.username }}</span>
          <UiBadge
            :tone="user.status === 'enabled' ? 'success' : 'error'"
            variant="outline"
          ><UiIcon
            :name="user.status === 'enabled' ? 'circle-check' : 'circle-x'"
            :size="16"
          />{{ user.status === 'enabled' ? '在册' : '已停用' }}</UiBadge>
        </div>
        <div class="user-detail__head-actions">
          <button class="btn btn--outline btn--sm" type="button" @click="router.push('/users')">返回列表</button>
          <button
            v-if="canEdit"
            class="btn btn--primary btn--sm"
            type="button"
            @click="openEdit"
          >编辑资料</button>
        </div>
      </header>

      <!-- 分组键值对（UiDescList），组间细线 -->
      <section class="user-detail__block">
        <div class="user-detail__block-title">基本信息</div>
        <UiDescList :items="basicItems" />
      </section>

      <section class="user-detail__block">
        <div class="user-detail__block-title">角色</div>
        <div class="user-detail__roles">
          <UiBadge v-for="role in user.roles" :key="role.id" tone="brand" variant="outline" :text="role.name" />
          <span v-if="user.roles.length === 0" class="user-detail__muted">无角色（无任何页面权限，登录即 403 演示夹具）</span>
        </div>
      </section>

      <section v-if="canAudit" class="user-detail__block">
        <div class="user-detail__block-title">登录痕迹</div>
        <p class="user-detail__hint">最近 5 次（按审计权限裁剪；完整记录见审计页）。</p>
        <UiDataTable caption="登录痕迹" :columns="traceColumns" :data="traces as Record<string, unknown>[]" row-key="id" responsive="scroll" />
      </section>

      <!-- 账号生命周期：账号级事件极少（创建 / 启停 / 改密），时间线承载 -->
      <section class="user-detail__block">
        <div class="user-detail__block-title">账号时间线</div>
        <UiTimeline
          :items="[
            { id: 'created', title: '账号创建', time: fmt(user.createdAt) },
            ...(user.lastLoginAt ? [{ id: 'last-login', title: '最近登录', time: fmt(user.lastLoginAt) }] : []),
          ]"
        />
      </section>
    </template>

    <p v-else-if="loading" class="user-detail__empty">加载中…</p>

    <!-- 编辑抽屉 -->
    <UiDrawer v-model:open="drawerOpen" title="编辑资料" size="md">
      <div class="user-detail__form">
        <UiInput v-model="form.displayName" label="姓名" />
        <UiInput v-model="form.position" label="岗位名片" />
        <p class="user-detail__hint">部门与角色调整请回「用户管理」列表操作（树选部门、角色批量勾选）。</p>
      </div>
      <template #footer>
        <button class="btn btn--outline" type="button" @click="drawerOpen = false">取消</button>
        <button class="btn btn--primary" type="button" :disabled="saving || !form.displayName" @click="save">
          {{ saving ? "保存中…" : "保存" }}
        </button>
      </template>
    </UiDrawer>
  </main>
</template>

<style scoped>
/* 对账单：信纸宽居中，白底无重卡片；块间细线 + 留白 */
.user-detail {
  /* 三级间距制 L3：根节奏走容器 gap（space-6 = 页面节奏角色） */
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  max-width: 840px;
}
.user-detail__empty {
  /* 独立状态页的呼吸空间：padding 不入兄弟间距扫描面 */
  padding: var(--space-6) 0;
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
.user-detail__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
  padding-bottom: var(--space-4);
  border-bottom: var(--border-width) solid var(--border-subtle);
}
.user-detail__identity {
  display: flex;
  align-items: baseline;
  gap: var(--space-3);
  flex-wrap: wrap;
}
.user-detail__name {
  margin: 0;
  font-size: var(--fs-h3);
  font-weight: var(--fw-semibold);
  color: var(--text-heading);
}
.user-detail__username {
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
.user-detail__head-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.user-detail__block {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.user-detail__block + .user-detail__block {
  border-top: var(--border-width) solid var(--border-subtle);
  padding-top: var(--space-4);
}
.user-detail__block-title {
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  color: var(--text-secondary);
  letter-spacing: 0.04em;
}
.user-detail__roles {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.user-detail__muted {
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
.user-detail__hint {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-secondary);
}
.user-detail__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
</style>
