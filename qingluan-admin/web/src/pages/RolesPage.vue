<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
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
 * 行操作 ⋮ 收纳）。名字与说明走轻抽屉；权限分配是重度编辑，进整页
 * 「角色权限」（数据源 = nav.config.ts，勾选颗粒是页）。
 */
const router = useRouter();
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
    { key: "permissions", label: "权限配置", icon: "shield" },
    { key: "edit", label: "编辑信息", icon: "edit" },
    row.builtin
      ? { key: "delete", label: "删除（内置不可删）", icon: "trash", danger: true, disabled: true }
      : { key: "delete", label: "删除", icon: "trash", danger: true },
  ];
}

function onRowAction(row: RoleRow, key: string): void {
  if (key === "permissions") void router.push(`/roles/${row.id}`);
  if (key === "edit") openEdit(row);
  if (key === "delete" && !row.builtin) askDelete(row);
}

/* ---- 信息抽屉（名 / 说明；权限点在整页「角色权限」里配） ---- */
const drawerOpen = ref(false);
const saving = ref(false);
const editingId = ref<string | null>(null);
const form = ref({ name: "", description: "" });

function openCreate() {
  editingId.value = null;
  form.value = { name: "", description: "" };
  drawerOpen.value = true;
}

function openEdit(role: RoleRow) {
  editingId.value = role.id;
  form.value = { name: role.name, description: role.description };
  drawerOpen.value = true;
}

async function save() {
  saving.value = true;
  try {
    if (editingId.value) {
      await api.put(`/roles/${editingId.value}`, { ...form.value });
      drawerOpen.value = false;
      await loadRoles();
    } else {
      /* 新建先立户，随后直跳权限配置页——权限是建号后的第一件事 */
      const created = await api.post<RoleRow>("/roles", {
        ...form.value,
        permissions: [],
      });
      drawerOpen.value = false;
      await loadRoles();
      void router.push(`/roles/${created.id}`);
    }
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
      dense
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
      framed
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

    <!-- 信息抽屉：角色名 / 说明；权限点在整页「角色权限」配置 -->
    <UiDrawer
      v-model:open="drawerOpen"
      :title="editingId ? '编辑角色信息' : '新增角色'"
      description="权限点在创建后的「角色权限」页里按页面勾选。"
    >
      <div class="roles__form">
        <UiInput v-model="form.name" label="角色名" />
        <UiInput v-model="form.description" label="说明" placeholder="这个角色负责什么" />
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
.roles__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
</style>
