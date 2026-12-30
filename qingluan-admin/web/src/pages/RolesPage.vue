<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import {
  UiBadge, UiDataTable, UiDrawer, UiIconButton, UiIcon, UiInput, UiModal,
  UiPagination, UiPopover, useToast,
} from "ui-standards";
import type { DataTableColumn } from "ui-standards";
import { api } from "@/api/client";
import { useViewport } from "@/composables/useViewport";
import { useAuthStore } from "@/stores/auth";

/**
 * 角色管理（列表型）：角色 = 权限点的命名集合，账号可叠加。
 * 视觉方向（§8.9 裁定）：shadcn-admin 纪律（页头层次 / 状态 tag /
 * 行操作 ⋮ 收纳）。名字与说明走轻抽屉；权限分配是重度编辑，进整页
 * 「角色权限」（数据源 = nav.config.ts，勾选颗粒是页）。
 */
const router = useRouter();
const auth = useAuthStore();
const toast = useToast();
const { isWide } = useViewport();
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
/* 客户端分页：角色全量在本地（接口无分页），翻页只做窗口切片 */
const page = ref(1);
const size = ref(20);
const pagedRows = computed(() => {
  const start = (page.value - 1) * size.value;
  return rows.value.slice(start, start + size.value);
});
const totalPages = computed(() => Math.max(1, Math.ceil(rows.value.length / size.value)));
/* 行数收缩（末页唯一行被删）后窗口可能越界——钳回最后一页，不留空表 */
watch(totalPages, (t) => {
  if (page.value > t) page.value = t;
});

/* 操作列宽度随形态走（同用户管理）：直出 110px / ⋮ 72px */
const columns = computed<DataTableColumn[]>(() => [
  { key: "name", label: "角色" },
  { key: "description", label: "说明" },
  { key: "permSummary", label: "权限点" },
  { key: "userCount", label: "成员", align: "right", width: "72px" },
  { key: "builtinText", label: "类型", width: "88px" },
  { key: "actions", label: "操作", align: "right", width: isWide.value ? "110px" : "72px" },
]);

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
    /* 内置角色：权限配置与删除均禁用（位置稳定，菜单项禁用而不是隐藏） */
    row.builtin
      ? { key: "permissions", label: "权限配置（内置全量锁定）", icon: "shield", disabled: true }
      : { key: "permissions", label: "权限配置", icon: "shield" },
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
  toast.success("已删除");
  await loadRoles();
}

onMounted(async () => {
  await loadRoles();
});
</script>

<template>
  <main class="roles">
    <UiDataTable
      caption="角色列表"
      :columns="columns"
      :data="pagedRows"
      row-key="id"
      :loading="loading"
      framed
    >
      <template #toolbar>
        <div class="roles__toolbar">
          <button
            v-if="can.add.value"
            class="btn btn--primary btn--sm roles__toolbar-main"
            type="button"
            @click="openCreate"
          ><UiIcon name="plus" :size="16" class="btn__icon" />新增角色</button>
        </div>
      </template>
      <template #cell-permSummary="{ row }">
        {{ asRow(row).permissions.length }} 个权限点
      </template>
      <template #cell-builtinText="{ row }">
        <UiBadge v-if="asRow(row).builtin" tone="brand" variant="outline" text="内置" />
        <span v-else class="roles__muted">自建</span>
      </template>
      <template #cell-actions="{ row }">
        <!-- 大屏直出动作按钮；中屏收敛 ⋮（断点口径见 useViewport，与用户管理同款） -->
        <span v-if="isWide" class="roles__row-actions">
          <UiIconButton
            icon="shield"
            label="权限配置"
            size="sm"
            :disabled="asRow(row).builtin"
            :title="asRow(row).builtin ? '内置角色权限为全量锁定' : '权限配置'"
            @click="onRowAction(asRow(row), 'permissions')"
          />
          <UiIconButton icon="edit" label="编辑信息" size="sm" @click="onRowAction(asRow(row), 'edit')" />
          <UiIconButton
            icon="trash"
            label="删除"
            tone="danger"
            size="sm"
            :disabled="asRow(row).builtin"
            :title="asRow(row).builtin ? '内置角色不可删' : '删除'"
            @click="onRowAction(asRow(row), 'delete')"
          />
        </span>
        <UiPopover
          v-else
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

    <!-- 客户端分页：角色全量在本地，翻页只做窗口切片；单页也常驻（每页条数选择）。
         翻页条两段式：总数居左、控件居右（四页统一口径） -->
    <div class="roles__pager">
      <span class="roles__pager-total">共 {{ rows.length }} 个角色</span>
      <UiPagination
        v-model:page="page"
        v-model:page-size="size"
        :page-sizes="[10, 20, 50]"
        :total-pages="totalPages"
        always
        label="角色分页"
        @update:page-size="() => { page = 1; }"
      />
    </div>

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
/* 大屏直出的行操作按钮组（中屏走 ⋮ 收纳，与用户管理同款） */
.roles__row-actions {
  display: inline-flex;
  gap: var(--space-2);
}
/* 翻页条两段式：总数居左、控件居右（四页统一口径） */
.roles__pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}
.roles__pager-total {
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
.roles__toolbar {
  display: flex;
  align-items: center;
}

/* 主操作钮推行尾（操作按钮靠右取向） */
.roles__toolbar-main {
  margin-left: auto;
}
</style>
