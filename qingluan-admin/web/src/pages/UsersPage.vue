<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import {
  UiBadge, UiDataTable, UiDrawer, UiIconButton, UiIcon, UiInput, UiModal,
  UiPageHead, UiPagination, UiPopover, UiTree,
} from "ui-standards";
import type { DataTableColumn, PopoverEntry, TreeItem, TreeKey } from "ui-standards";
import { api } from "@/api/client";
import { useAuthStore } from "@/stores/auth";
import { useViewport } from "@/composables/useViewport";

/**
 * 用户管理（列表型 · 左树右表）：组织树选部门（含下级），右表筛选
 * / 新增 / 编辑 / 启停 / 重置密码 / 改角色。编辑一律右侧抽屉，确认
 * 危险动作一律弹窗，反馈一律 toast（装配约定）。
 */
interface DeptNode {
  id: string;
  parentId: string | null;
  name: string;
  children: DeptNode[];
}

interface Role {
  id: string;
  name: string;
  description: string | null;
  builtin: boolean;
}

interface UserRow {
  id: string;
  username: string;
  displayName: string;
  deptId: string | null;
  deptPath: string | null;
  position: string | null;
  status: "enabled" | "disabled";
  roles: { id: string; name: string }[];
  createdAt: string;
  lastLoginAt: string | null;
  /** 派生展示列，loadUsers 映射时补齐 */
  statusText: string;
  roleNames: string;
}

/* 表格插槽的 row 是框架的 Record<string, unknown>（行同构数据模型），
   页面行类型收窄走这个出口 —— 表格插槽的 row 是框架的
   Record<string, unknown>，模板里直接 as 行类型会编译失败 */
function asRow(row: Record<string, unknown>): UserRow {
  return row as unknown as UserRow;
}

/* 按钮级权限门（此前缺失：page:user 进页后 user:add 未判断，
   后端虽兜底、前端按钮不该亮）。行内其余动作按钮的补门随后续轮次。 */
const auth = useAuthStore();
const { isWide } = useViewport();
const canAdd = computed(() => auth.hasPermission("user:add"));

const rawTree = ref<DeptNode[]>([]);
const selectedDept = ref<TreeKey | null>(null);
const keyword = ref("");
const rows = ref<UserRow[]>([]);
const total = ref(0);
const page = ref(1);
const size = ref(20);
const loading = ref(false);
const message = ref("");

/* 编辑抽屉状态 */
const drawerOpen = ref(false);
const editingId = ref<string | null>(null);
const form = ref({ username: "", displayName: "", deptId: "", position: "", roleIds: [] as string[] });
const saving = ref(false);

/* 重置密码弹窗：同一弹窗两段走——先确认（生成新口令会作废该用户全部
   会话，先问再动），确认后原地切换成结果段（口令只显示一次） */
const resetOpen = ref(false);
const resetTarget = ref<UserRow | null>(null);
const resetPassword = ref("");
const resetStage = ref<"confirm" | "result">("confirm");
const resetting = ref(false);

const allRoles = ref<Role[]>([]);
const depts = ref<Map<string, DeptNode>>(new Map());

/* 操作列宽度随形态走：大屏直出三枚钮（110px）/ 中屏 ⋮（72px）；
   状态列固定宽度防 tag 被挤压换行 */
const columns = computed<DataTableColumn[]>(() => [
  { key: "displayName", label: "姓名" },
  { key: "username", label: "登录名" },
  { key: "deptPath", label: "部门" },
  { key: "position", label: "岗位", width: "80px" },
  { key: "roleNames", label: "角色" },
  { key: "statusText", label: "状态", width: "88px" },
  { key: "actions", label: "操作", align: "right", width: isWide.value ? "110px" : "72px" },
]);

/* 行操作菜单照「数据列表表格」页的操作列约定收纳进 ⋮（shadcn-admin
   的排版纪律：行内文字按钮排一排既占地又乱）。 */
function rowActions(row: UserRow): PopoverEntry[] {
  const disabled = row.status === "disabled";
  return [
    { key: "edit", label: "编辑", icon: "edit" },
    { key: "reset", label: "重置密码", icon: "key" },
    { type: "divider" },
    disabled
      ? { key: "enable", label: "启用", icon: "user-check" }
      : { key: "disable", label: "停用", icon: "ban", danger: true },
  ];
}

function onRowAction(row: UserRow, key: string): void {
  if (key === "edit") openEdit(row);
  if (key === "reset") askReset(row);
  if (key === "enable" || key === "disable") void toggleStatus(row);
}

const treeData = computed<TreeItem[]>(() => buildTree(rawTree.value));

/* 页头导语的范围词：树未选 = 全部部门；选中 = 该部门名 */
const deptName = computed(() => {
  if (!selectedDept.value) return "全部部门";
  const node = rawTree.value.find((n) => String(n.id) === String(selectedDept.value));
  return node?.name ?? "全部部门";
});

function buildTree(nodes: DeptNode[]): TreeItem[] {
  return nodes.map((node) => ({
    id: node.id,
    label: node.name,
    children: node.children.length ? buildTree(node.children) : undefined,
  }));
}

async function loadTree() {
  const tree = await api.get<DeptNode[]>("/org/tree");
  rawTree.value = tree;
  const map = new Map<string, DeptNode>();
  const walk = (nodes: DeptNode[]) => {
    for (const node of nodes) {
      map.set(node.id, node);
      walk(node.children);
    }
  };
  walk(tree);
  depts.value = map;
}

async function loadRoles() {
  // 角色清单需要 page:role；无权限的操作者（如人事专员）拿不到——
  // 编辑抽屉里的角色勾选此时降级为不展示（无 page:role 时拿不到角色目录，契约缺口待补）
  try {
    allRoles.value = await api.get<Role[]>("/roles");
  } catch {
    allRoles.value = [];
  }
}

async function loadUsers() {
  loading.value = true;
  try {
    const params = new URLSearchParams({
      page: String(page.value),
      size: String(size.value),
    });
    if (selectedDept.value) {
      params.set("deptId", String(selectedDept.value));
    }
    if (keyword.value.trim()) {
      params.set("keyword", keyword.value.trim());
    }
    const body = await api.get<{ list: UserRow[]; total: number }>(`/users?${params}`);
    rows.value = body.list.map((user) => ({
      ...user,
      statusText: user.status === "enabled" ? "在册" : "已停用",
      roleNames: user.roles.map((role) => role.name).join("、") || "—",
    }));
    total.value = body.total;
  } finally {
    loading.value = false;
  }
}

function selectDept(key: TreeKey | null) {
  selectedDept.value = key;
  page.value = 1;
  void loadUsers();
}

function search() {
  page.value = 1;
  void loadUsers();
}

function openCreate() {
  editingId.value = null;
  form.value = {
    username: "",
    displayName: "",
    deptId: selectedDept.value ? String(selectedDept.value) : "",
    position: "",
    roleIds: [],
  };
  drawerOpen.value = true;
}

function openEdit(user: UserRow) {
  editingId.value = user.id;
  form.value = {
    username: user.username,
    displayName: user.displayName,
    deptId: user.deptId ?? "",
    position: user.position ?? "",
    roleIds: user.roles.map((role) => role.id),
  };
  drawerOpen.value = true;
}

async function save() {
  saving.value = true;
  try {
    if (editingId.value) {
      await api.put(`/users/${editingId.value}`, {
        displayName: form.value.displayName,
        deptId: form.value.deptId || null,
        position: form.value.position,
      });
    } else {
      const result = await api.post<{ user: UserRow; initialPassword: string }>("/users", {
        username: form.value.username,
        displayName: form.value.displayName,
        deptId: form.value.deptId || null,
        position: form.value.position,
        roleIds: form.value.roleIds,
      });
      message.value = `已创建。初始口令（仅显示一次）：${result.initialPassword}`;
    }
    drawerOpen.value = false;
    await loadUsers();
  } finally {
    saving.value = false;
  }
}

async function toggleStatus(user: UserRow) {
  const target = user.status === "enabled" ? "disabled" : "enabled";
  await api.put(`/users/${user.id}/status`, { status: target });
  await loadUsers();
}

function askReset(user: UserRow) {
  resetTarget.value = user;
  resetPassword.value = "";
  resetStage.value = "confirm";
  resetOpen.value = true;
}

async function doReset() {
  if (!resetTarget.value) {
    return;
  }
  const result = await api.put<{ initialPassword: string }>(
    `/users/${resetTarget.value.id}/password-reset`, {});
  resetPassword.value = result.initialPassword;
  await loadUsers();
}

/* 确认段点「确定重置」：执行后原地切到结果段，弹窗不关；结果段点
   「知道了」才收。 */
async function confirmReset() {
  if (resetStage.value !== "confirm" || !resetTarget.value) {
    return;
  }
  resetting.value = true;
  try {
    await doReset();
    resetStage.value = "result";
  } finally {
    resetting.value = false;
  }
}

function onResetOk() {
  if (resetStage.value === "confirm") {
    void confirmReset();
  } else {
    resetOpen.value = false;
  }
}

onMounted(async () => {
  await Promise.all([loadTree(), loadUsers(), loadRoles()]);
});
</script>

<template>
  <main class="users">
    <UiPageHead fluid dense title="用户管理" :lead="`当前范围：${deptName} · 共 ${total} 人`">
      <template #actions>
        <button
          v-if="canAdd"
          class="btn btn--primary"
          type="button"
          @click="openCreate"
        ><UiIcon name="plus" :size="16" class="btn__icon" />新增用户</button>
      </template>
    </UiPageHead>

    <div class="users__layout">
      <aside class="users__tree">
        <UiTree
          :items="treeData"
          v-model:selected="selectedDept"
          label="组织架构"
          @update:selected="selectDept"
        />
      </aside>

      <section class="users__table">
        <div class="users__toolbar">
          <UiInput v-model="keyword" placeholder="搜索登录名 / 姓名" />
          <button class="btn btn--outline" type="button" @click="search">
            <UiIcon name="search" :size="16" class="btn__icon" />搜索
          </button>
        </div>

        <p v-if="message" class="users__message">{{ message }}</p>

        <UiDataTable
          framed
          caption="用户列表"
          :columns="columns"
          :data="rows"
          row-key="id"
          :loading="loading"
        >
          <template #cell-statusText="{ row }">
            <UiBadge
              :tone="asRow(row).status === 'enabled' ? 'success' : 'error'"
              variant="outline"
            >
              <UiIcon
                :name="asRow(row).status === 'enabled' ? 'circle-check' : 'circle-x'"
                :size="16"
              />{{ asRow(row).statusText }}
            </UiBadge>
          </template>
          <template #cell-actions="{ row }">
            <!-- 大屏直出动作按钮；中屏收敛 ⋮（断点口径见 useViewport）。
                 直出钮与菜单共用同一份动作定义（rowActions 的 key），
                 行为完全一致——只换形态不换逻辑 -->
            <span v-if="isWide" class="users__row-actions">
              <UiIconButton icon="edit" label="编辑" size="sm" @click="onRowAction(asRow(row), 'edit')" />
              <UiIconButton icon="key" label="重置密码" size="sm" @click="onRowAction(asRow(row), 'reset')" />
              <UiIconButton
                v-if="asRow(row).status !== 'disabled'"
                icon="ban"
                label="停用"
                tone="danger"
                size="sm"
                @click="onRowAction(asRow(row), 'disable')"
              />
              <UiIconButton
                v-else
                icon="user-check"
                label="启用"
                size="sm"
                @click="onRowAction(asRow(row), 'enable')"
              />
            </span>
            <UiPopover
              v-else
              :items="rowActions(asRow(row))"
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

        <div class="users__pager">
          <UiPagination
            v-model:page="page"
            v-model:page-size="size"
            :page-sizes="[10, 20, 50]"
            :total-pages="Math.max(1, Math.ceil(total / size))"
            show-jump
            always
            label="用户分页"
            @update:page="() => void loadUsers()"
            @update:page-size="() => { page = 1; void loadUsers(); }"
          />
          <span class="users__pager-total">{{ total }} 人</span>
        </div>
      </section>
    </div>

    <UiDrawer v-model:open="drawerOpen" :title="editingId ? '编辑用户' : '新增用户'" side="right">
      <div class="users__form">
        <UiInput v-model="form.username" label="登录名" :disabled="!!editingId" />
        <UiInput v-model="form.displayName" label="姓名" />
        <UiInput v-model="form.position" label="岗位名片" />
        <label class="users__field-label">角色</label>
        <div v-if="allRoles.length" class="users__roles">
          <label v-for="role in allRoles" :key="role.id" class="choice users__role">
            <input class="choice__input" v-model="form.roleIds" type="checkbox" :value="role.id" />
            <span class="choice__mark" aria-hidden="true"></span>
            <span class="choice__text">{{ role.name }}</span>
          </label>
        </div>
        <p v-else class="users__roles-empty">当前账号无角色清单权限，角色保持不变</p>
      </div>
      <template #footer>
        <button class="btn btn--outline" type="button" @click="drawerOpen = false">取消</button>
        <button class="btn btn--primary" type="button" :disabled="saving" @click="save">
          {{ saving ? "保存中…" : "保存" }}
        </button>
      </template>
    </UiDrawer>

    <UiModal
      v-model:open="resetOpen"
      :title="`重置密码：${resetTarget?.displayName ?? ''}`"
      :ok-text="resetStage === 'confirm' ? '确定重置' : '知道了'"
      :cancel-text="resetStage === 'result' ? '' : '取消'"
      :ok-loading="resetting"
      @ok="onResetOk"
    >
      <p v-if="resetStage === 'confirm'">
        将生成新的初始口令，该用户全部会话立即作废，下次登录需使用新口令并会要求修改。确定重置吗？
      </p>
      <p v-else-if="resetPassword" class="users__reset-password">
        新口令（仅显示一次）：<code>{{ resetPassword }}</code>
        <br />该用户全部会话已作废，下次登录需使用新口令并会要求修改。
      </p>
      <p v-else>正在生成新口令…</p>
    </UiModal>
  </main>
</template>

<style scoped>
.users {
  padding: 24px;
}
/* 大屏直出的行操作按钮组（中屏走 ⋮ 收纳） */
.users__row-actions {
  display: inline-flex;
  gap: var(--space-2);
}
.users__layout {
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: 20px;
  align-items: start;
}
.users__tree {
  border: 1px solid var(--border, var(--border-subtle));
  border-radius: 12px;
  padding: 12px;
}
.users__toolbar {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-bottom: 14px;
}
.users__spacer {
  flex: 1;
}
.users__action {
  border: none;
  background: transparent;
  color: var(--color-primary, var(--color-primary));
  cursor: pointer;
  padding: 2px 4px;
  font-size: var(--fs-sm);
}
.users__pager {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-3);
  margin-top: var(--space-3);
  font-size: var(--fs-sm);
}
.users__message {
  border: 1px solid var(--border, var(--border-subtle));
  border-radius: 8px;
  padding: 8px 12px;
  font-size: var(--fs-sm);
}
.users__form {
  display: grid;
  gap: 14px;
}
.users__field-label {
  font-size: var(--fs-sm);
  color: var(--text-secondary, var(--text-secondary));
}
.users__roles {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}
.users__role {
  font-size: var(--fs-sm);
}
.users__roles-empty {
  font-size: 12px;
  color: var(--text-muted, var(--text-muted));
  margin: 0;
}
.users__reset-password code {
  /* 重置口令是关键信息：界面级顶档 + 等宽字形强化可复制性 */
  font-size: var(--fs-body);
  font-family: var(--font-mono);
  background: var(--surface-subtle, var(--surface-subtle));
  padding: 2px 6px;
  border-radius: 6px;
}
</style>
