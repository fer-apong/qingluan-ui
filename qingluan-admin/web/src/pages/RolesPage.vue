<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import {
  UiBadge, UiDataTable, UiDrawer, UiIcon, UiInput, UiModal,
  UiPageHead, UiPopover,
} from "ui-standards";
import type { DataTableColumn } from "ui-standards";
import { api } from "@/api/client";
import { useAuthStore } from "@/stores/auth";

/**
 * 角色管理（列表型）：角色 = 权限点的命名集合，账号可叠加。
 * 视觉方向（§8.9 裁定）：shadcn-admin 纪律（页头层次 / 状态 tag /
 * 行操作 ⋮ 收纳）+ Payload 分区块（编辑抽屉的权限点按语义分六组，
 * 组间留白 + 细线，不做一屏平铺的长清单）。
 */
const auth = useAuthStore();
const can = {
  add: computed(() => auth.hasPermission("role:add")),
  edit: computed(() => auth.hasPermission("role:edit")),
  del: computed(() => auth.hasPermission("role:delete")),
};

interface RoleRow {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  builtin: boolean;
  userCount: number;
}

/* 权限点目录（与种子 / 后端校验同一份全集，前端静态持有）。
   组标题是 Payload 式「分区标题」语言：小字次要色。 */
const PERMISSION_GROUPS: { title: string; items: { key: string; label: string }[] }[] = [
  {
    title: "页面访问",
    items: [
      { key: "page:user", label: "用户管理" },
      { key: "page:org", label: "组织架构" },
      { key: "page:role", label: "角色管理" },
      { key: "page:settings", label: "系统设置" },
      { key: "page:audit", label: "审计" },
    ],
  },
  {
    title: "用户与组织",
    items: [
      { key: "user:add", label: "新增用户" },
      { key: "user:edit", label: "编辑用户" },
      { key: "user:toggle", label: "启停用户" },
      { key: "user:resetPwd", label: "重置口令" },
      { key: "user:assignRole", label: "分配角色" },
      { key: "org:add", label: "新增部门" },
      { key: "org:edit", label: "编辑部门" },
      { key: "org:delete", label: "删除部门" },
    ],
  },
  {
    title: "角色",
    items: [
      { key: "role:add", label: "新增角色" },
      { key: "role:edit", label: "编辑角色" },
      { key: "role:delete", label: "删除角色" },
    ],
  },
  {
    title: "系统参数",
    items: [
      { key: "settings:edit", label: "修改系统参数" },
      { key: "settings:resetDemo", label: "恢复演示数据（demo）" },
    ],
  },
  {
    title: "审计",
    items: [{ key: "audit:export", label: "审计 CSV 导出" }],
  },
  {
    title: "站内信",
    items: [{ key: "message:send", label: "发送站内信" }],
  },
];

const rows = ref<RoleRow[]>([]);
const loading = ref(true);
const message = ref("");

const columns: DataTableColumn[] = [
  { key: "name", label: "角色" },
  { key: "description", label: "说明" },
  { key: "permSummary", label: "权限点" },
  { key: "userCount", label: "成员", align: "right", width: "72px" },
  { key: "builtinText", label: "类型", width: "88px" },
  { key: "actions", label: "操作", align: "right", width: "72px" },
];

async function loadRoles() {
  loading.value = true;
  try {
    rows.value = await api.get<RoleRow[]>("/roles");
  } finally {
    loading.value = false;
  }
}

/* 表格插槽的 row 是框架的 Record<string, unknown>（行同构数据模型），
   页面行类型收窄走这个出口（与用户页同一约定） */
function asRow(row: Record<string, unknown>): RoleRow {
  return row as unknown as RoleRow;
}

/* 行操作菜单：内置角色不可删（菜单项禁用而不是隐藏——位置稳定） */
function rowMenu(row: RoleRow) {
  return [
    { key: "edit", label: "编辑", icon: "edit" },
    row.builtin
      ? { key: "delete", label: "删除（内置不可删）", icon: "trash", danger: true, disabled: true }
      : { key: "delete", label: "删除", icon: "trash", danger: true },
  ];
}

function onRowAction(row: RoleRow, key: string): void {
  if (key === "edit") openEdit(row);
  if (key === "delete" && !row.builtin) askDelete(row);
}

/* ---- 编辑抽屉 ---- */
const drawerOpen = ref(false);
const saving = ref(false);
const editingId = ref<string | null>(null);
const form = ref({ name: "", description: "", permissions: [] as string[] });

function openCreate() {
  editingId.value = null;
  form.value = { name: "", description: "", permissions: [] };
  drawerOpen.value = true;
}

function openEdit(role: RoleRow) {
  editingId.value = role.id;
  form.value = {
    name: role.name,
    description: role.description,
    permissions: [...role.permissions],
  };
  drawerOpen.value = true;
}

async function save() {
  saving.value = true;
  try {
    if (editingId.value) {
      await api.put(`/roles/${editingId.value}`, form.value);
    } else {
      await api.post("/roles", form.value);
    }
    drawerOpen.value = false;
    await loadRoles();
  } finally {
    saving.value = false;
  }
}

/* ---- 删除（危险动作 = 居中弹窗） ---- */
const deleteOpen = ref(false);
const deleteTarget = ref<RoleRow | null>(null);

function askDelete(role: RoleRow) {
  deleteTarget.value = role;
  deleteOpen.value = true;
}

async function doDelete() {
  if (!deleteTarget.value) {
    return;
  }
  await api.delete(`/roles/${deleteTarget.value.id}`);
  deleteOpen.value = false;
  message.value = "已删除";
  await loadRoles();
}

onMounted(async () => {
  await loadRoles();
});
</script>

<template>
  <main class="roles">
    <UiPageHead
      fluid
      compact
      title="角色管理"
      lead="角色是权限点的命名集合；账号可叠加多个角色，岗位不带权限。"
    />

    <div class="roles__toolbar">
      <span v-if="message" class="roles__message">{{ message }}</span>
      <span class="roles__spacer" />
      <button
        v-if="can.add.value"
        class="btn btn--primary"
        type="button"
        @click="openCreate"
      >新增角色</button>
    </div>

    <UiDataTable
      caption="角色列表"
      :columns="columns"
      :data="rows"
      row-key="id"
      :loading="loading"
    >
      <template #cell-permSummary="{ row }">
        {{ asRow(row).permissions.length }} 个权限点
      </template>
      <template #cell-builtinText="{ row }">
        <UiBadge v-if="asRow(row).builtin" tone="brand" text="内置" />
        <span v-else class="roles__muted">自建</span>
      </template>
      <template #cell-actions="{ row }">
        <UiPopover
          :items="rowMenu(asRow(row))"
          placement="bottom-end"
          class="icon-btn icon-btn--sm"
          aria-label="行操作"
          @select="(key: string) => onRowAction(asRow(row), key)"
        >
          <template #trigger>
            <UiIcon name="dots-vertical" :size="16" />
          </template>
        </UiPopover>
      </template>
    </UiDataTable>

    <!-- 编辑抽屉：角色信息 + 权限点六分组（Payload 分区块） -->
    <UiDrawer
      v-model:open="drawerOpen"
      size="lg"
      :title="editingId ? '编辑角色' : '新增角色'"
      description="权限点即能力入口；勾选后立即参与下一次权限校验。"
    >
      <div class="roles__form">
        <UiInput v-model="form.name" label="角色名" />
        <UiInput v-model="form.description" label="说明" placeholder="这个角色负责什么" />

        <div
          v-for="group in PERMISSION_GROUPS"
          :key="group.title"
          class="roles__perm-group"
        >
          <div class="roles__perm-title">{{ group.title }}</div>
          <div class="roles__perm-grid">
            <label
              v-for="item in group.items"
              :key="item.key"
              class="roles__perm-item"
            >
              <input v-model="form.permissions" type="checkbox" :value="item.key" />
              {{ item.label }}
            </label>
          </div>
        </div>
      </div>
      <template #footer>
        <button class="btn btn--outline" type="button" @click="drawerOpen = false">取消</button>
        <button class="btn btn--primary" type="button" :disabled="saving || !form.name" @click="save">
          {{ saving ? "保存中…" : "保存" }}
        </button>
      </template>
    </UiDrawer>

    <!-- 删除确认（危险动作 = 居中弹窗） -->
    <UiModal v-model:open="deleteOpen" title="删除角色" size="sm">
      <p>
        删除「{{ deleteTarget?.name }}」？该角色的 {{ deleteTarget?.userCount ?? 0 }} 个成员将失去
        它授予的权限点。此操作计入审计。
      </p>
      <template #footer>
        <button class="btn btn--outline" type="button" @click="deleteOpen = false">取消</button>
        <button class="btn btn--danger" type="button" @click="doDelete">删除</button>
      </template>
    </UiModal>
  </main>
</template>

<style scoped>
.roles {
  padding: var(--space-4) 0 var(--space-6);
}
.roles__toolbar {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}
.roles__spacer {
  flex: 1;
}
.roles__message {
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
.roles__muted {
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}

/* 抽屉表单：Payload 分区块 —— 组内紧凑、组间留白 + 细线 */
.roles__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}
.roles__perm-group {
  padding-top: var(--space-4);
  border-top: var(--border-width) solid var(--border-subtle);
}
.roles__perm-group:first-of-type {
  padding-top: 0;
  border-top: 0;
}
.roles__perm-title {
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  color: var(--text-secondary);
  letter-spacing: 0.04em;
  margin-bottom: var(--space-3);
}
.roles__perm-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2) var(--space-4);
}
.roles__perm-item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--fs-ui);
  color: var(--text-body);
  cursor: pointer;
}
</style>
