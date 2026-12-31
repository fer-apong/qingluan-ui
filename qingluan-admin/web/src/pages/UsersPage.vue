<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  UiBadge, UiDataTable, UiDrawer, UiEmpty, UiIconButton, UiIcon, UiInput, UiModal,
  UiMultiSelect, UiPagination, UiPopover, UiSegmented, UiSkeleton, UiTree, useToast,
} from "ui-standards";
import type { DataTableColumn, MultiSelectOption, PopoverEntry, TreeItem, TreeKey } from "ui-standards";
import type { DeptNode } from "@/types/org";
import { api, ApiError } from "@/api/client";
import { copyText } from "@/composables/clipboard";
import { useAuthStore } from "@/stores/auth";
import DeptTreeSelect from "@/components/DeptTreeSelect.vue";
import { useViewport } from "@/composables/useViewport";

/**
 * 用户管理（列表型 · 左树右表，T 字分割排版）：组织树选范围（含下级），
 * 右表状态 / 角色筛选 + 关键词，行选择批量启停。系统账号（admin）操作
 * 受限：只可「删除」交棒（登录名释放、历史引用保留），不可编辑 / 重置 /
 * 停用——自救账号不变式在后端兜底（LAST_ADMIN / USER_SYSTEM_PROTECTED）。
 * 编辑一律抽屉，危险动作一律弹窗，反馈一律 toast（装配约定）。
 *
 * URL 即状态（裁定四）：page / size / 关键词 / 状态 / 角色 / 部门全部
 * 落在 route.query——可分享、可回退；默认值不出现在 URL（干净地址）。
 * 非法值一律回落默认（对齐 TanStack validateSearch 的 .catch() 语义，
 * 手写容错不引 zod）。列表加载由 query 的 watch 驱动：变更函数只写
 * query，不再各自调 loadUsers；批量 / 增删改后的刷新仍直呼 loadUsers
 * （那是数据变化，不是筛选变化）。
 */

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
  email: string | null;
  phone: string | null;
  status: "enabled" | "disabled";
  isSystem: boolean;
  roles: { id: string; name: string }[];
  createdAt: string;
  lastLoginAt: string | null;
  /** 派生展示列，loadUsers 映射时补齐 */
  no: number;
  statusText: string;
  roleNames: string;
  positionText: string;
  deptPathText: string;
}

/* 表格插槽的 row 是框架的 Record<string, unknown>（行同构数据模型），
   页面行类型收窄走这个出口 */
function asRow(row: Record<string, unknown>): UserRow {
  return row as unknown as UserRow;
}

const auth = useAuthStore();
const toast = useToast();
const { isWide } = useViewport();
const route = useRoute();
const router = useRouter();
const can = {
  add: computed(() => auth.hasPermission("user:add")),
  toggle: computed(() => auth.hasPermission("user:toggle")),
  reset: computed(() => auth.hasPermission("user:resetPwd")),
  edit: computed(() => auth.hasPermission("user:edit")),
  del: computed(() => auth.hasPermission("user:delete")),
};

/* 树的虚拟根：全部部门。选中它 = 不传 deptId（全量） */
const ALL_SCOPE = "__all__";
const SIZES = [10, 20, 50] as const;

/* ---------- URL 即状态：query 为唯一真源（裁定四） ---------- */

const rawParam = (key: string): string | undefined => {
  const v = route.query[key];
  return typeof v === "string" && v !== "" ? v : undefined;
};
const numParam = (key: string, fallback: number, legal?: readonly number[]): number => {
  const n = Number(rawParam(key));
  /* .catch() 语义：非法（NaN / 越界 / 不在枚举）一律回落，不抛不崩 */
  if (!Number.isInteger(n) || n < 1) return fallback;
  if (legal && !legal.includes(n)) return fallback;
  return n;
};

const page = computed(() => numParam("page", 1));
const size = computed(() => numParam("size", 20, SIZES));
const keyword = computed(() => rawParam("q") ?? "");
const statusFilter = computed(() => {
  const s = rawParam("status");
  return s === "enabled" || s === "disabled" ? s : "all";
});
const roleFilter = computed(() => (rawParam("roles") ?? "").split(",").filter(Boolean));
const selectedDept = computed(() => rawParam("dept") ?? ALL_SCOPE);

/* ---------- 本地数据态（与 URL 筛选态并存） ----------
   筛选条件走 URL（可分享可回退）；列表数据 / 树数据留本地 ref——
   它们不是「状态」，是数据。 */
const rawTree = ref<DeptNode[]>([]);
const expandedIds = ref<TreeKey[]>([]);
/* 抽屉部门选择器（DeptTreeSelect）：树形 items 供选择，id→路径供回显。
   与过滤器树同源同数据，各算各的形态 */
const pickerItems = computed<TreeItem[]>(() => buildTree(rawTree.value));
function deptPathOf(id: string): string {
  const node = depts.value.get(id);
  if (!node) return "";
  /* 上溯拼路径（树端点不带 path 时逐级回退，管理页已带 path 则直取） */
  const names: string[] = [];
  let cursor: string | null = id;
  let guard = 0;
  while (cursor && depts.value.has(cursor) && guard++ < 4) {
    names.unshift(depts.value.get(cursor)!.name);
    cursor = depts.value.get(cursor)!.parentId;
  }
  return node.path ?? names.join(" / ");
}
const rows = ref<UserRow[]>([]);
const total = ref(0);
const loading = ref(false);
/* 骨架延迟显形：快于 300ms 的加载直接出内容（骨架一闪而过很难看）；
   慢网 300ms 后骨架顶上。 */
const skeletonShown = ref(false);
let skeletonTimer: number | undefined;
watch(loading, (v) => {
  window.clearTimeout(skeletonTimer);
  if (v) {
    skeletonTimer = window.setTimeout(() => (skeletonShown.value = true), 300);
  } else {
    skeletonShown.value = false;
  }
}, { immediate: true });
const message = ref("");

/* 关键词的输入草稿：URL 只存「已提交」的词（回车 / 点搜索才落 URL），
   回退时从 query 同步回草稿框 */
const keywordDraft = ref("");

/* 变更 = 写 query。默认值删除（page=1 / size=20 / status=all / 空集合 /
   全部部门），URL 永远是「与默认的差集」——可分享的最短地址 */
function setQuery(patch: Record<string, string | number | undefined>): void {
  const next: Record<string, string> = {};
  for (const [k, v] of Object.entries({ ...route.query, ...patch })) {
    const s = v === undefined || v === null ? "" : String(v);
    const isDefault =
      s === "" || s === "all"
      || (k === "page" && s === "1")
      || (k === "size" && s === "20")
      || (k === "dept" && s === ALL_SCOPE);
    if (!isDefault) next[k] = s;
  }
  void router.push({ query: next });
}

/* 列表加载由 query 驱动：筛选 / 翻页 / 树选范围全部经由此处 */
watch(
  () => route.query,
  () => {
    keywordDraft.value = keyword.value;
    void loadUsers();
  },
  { immediate: true },
);

/* 编辑抽屉状态 */
const drawerOpen = ref(false);
const editingId = ref<string | null>(null);
const form = ref({ username: "", displayName: "", email: "", phone: "", deptId: "", position: "", roleIds: [] as string[] });
const saving = ref(false);

/* 重置密码弹窗：同一弹窗两段走——先确认（生成新口令会作废该用户全部
   会话，先问再动），确认后原地切换成结果段（口令只显示一次） */
const resetOpen = ref(false);
const resetTarget = ref<UserRow | null>(null);
const resetPassword = ref("");
const resetStage = ref<"confirm" | "result">("confirm");
const resetting = ref(false);

/* 删除（系统账号交棒）确认弹窗 */
const deleteOpen = ref(false);
const deleteTarget = ref<UserRow | null>(null);
const deleting = ref(false);

/* 批量启停确认弹窗 */
const batchOpen = ref(false);
const batchTarget = ref<"disabled" | "enabled">("disabled");
const batchBusy = ref(false);
/* 打开弹窗那一刻的人数快照——文案不能动态读勾选数（勾选变化时
   弹窗跟着变「0 人」就是坏文案） */
const batchPendingCount = ref(0);
const selectedKeys = ref<(string | number)[]>([]);

const allRoles = ref<Role[]>([]);
const depts = ref<Map<string, DeptNode>>(new Map());

const roleOptions = computed<MultiSelectOption[]>(() =>
  allRoles.value.map((role) => ({ value: role.id, label: role.name })),
);

const statusOptions = [
  { value: "all", label: "全部" },
  { value: "enabled", label: "在册" },
  { value: "disabled", label: "已停用" },
];

/* 有没有激活中的筛选（决定空态文案：被筛没 vs 真没人） */
const hasActiveFilter = computed(() =>
  keyword.value.trim() !== ""
  || statusFilter.value !== "all"
  || roleFilter.value.length > 0
  || (selectedDept.value !== null && String(selectedDept.value) !== ALL_SCOPE),
);

/* 操作列宽度随形态走：大屏直出三枚钮（110px）/ 中屏 ⋮（72px） */
const columns = computed<DataTableColumn[]>(() => [
  /* 固定列 pin 语义（v3.19.3 合同）：勾选列恒钉（内置）；姓名恒钉
     （pad 身份锚）；序号/操作窄容器跟滚（参考站形态——双端钉会把
     中间滚动窗挤成一条缝）。宽容器全部摊满无滚，pin 不显形。
     responsive 显式 scroll：业务列表不随 <10 行阈值漂成卡片态。 */
  { key: "no", label: "序号", width: "64px", fixed: "left", pin: "always" },
  { key: "displayName", label: "姓名", width: "96px", fixed: "left", pin: "always" },
  { key: "username", label: "登录名", width: "120px" },
  { key: "deptPathText", label: "部门", width: "200px" },
  { key: "positionText", label: "岗位", width: "96px" },
  { key: "roleNames", label: "角色", width: "104px" },
  { key: "statusText", label: "状态", width: "88px" },
  { key: "actions", label: "操作", align: "right", width: isWide.value ? "110px" : "72px", fixed: "right" },
]);

/* 行操作菜单：系统账号只可删除（交棒）；业务用户无物理删除 */
function rowActions(row: UserRow): PopoverEntry[] {
  if (row.isSystem) {
    return can.del.value
      ? [{ key: "delete", label: "删除（交棒）", icon: "trash", danger: true }]
      : [];
  }
  const disabled = row.status === "disabled";
  const items: PopoverEntry[] = [];
  if (can.edit.value) {
    items.push({ key: "edit", label: "编辑", icon: "edit" });
  }
  if (can.reset.value) {
    items.push({ key: "reset", label: "重置密码", icon: "key" });
  }
  if (can.toggle.value) {
    if (items.length) {
      items.push({ type: "divider" });
    }
    items.push(disabled
      ? { key: "enable", label: "启用", icon: "user-check" }
      : { key: "disable", label: "停用", icon: "ban", danger: true });
  }
  return items;
}

function onRowAction(row: UserRow, key: string): void {
  if (key === "edit") openEdit(row);
  if (key === "reset") askReset(row);
  if (key === "enable" || key === "disable") void toggleStatus(row);
  if (key === "delete") askDelete(row);
}

const treeData = computed<TreeItem[]>(() => [
  {
    id: ALL_SCOPE,
    label: "全部部门",
    children: buildTree(rawTree.value),
  },
]);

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
  /* 默认展开根与一级部门（树是异步加载，挂载后受控展开） */
  expandedIds.value = [ALL_SCOPE, ...tree.map((node) => node.id)];
}

async function loadRoles() {
  // 角色清单需要 page:role；无权限的操作者（如人事专员）拿不到——
  // 筛选器与编辑抽屉的角色勾选此时降级为不展示（契约缺口待补）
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
    if (selectedDept.value !== null && String(selectedDept.value) !== ALL_SCOPE) {
      params.set("deptId", String(selectedDept.value));
    }
    if (statusFilter.value !== "all") {
      params.set("status", statusFilter.value);
    }
    if (roleFilter.value.length > 0) {
      params.set("roleIds", roleFilter.value.join(","));
    }
    if (keyword.value.trim()) {
      params.set("keyword", keyword.value.trim());
    }
    const body = await api.get<{ list: UserRow[]; total: number }>(`/users?${params}`);
    const base = (page.value - 1) * size.value;
    rows.value = body.list.map((user, i) => ({
      ...user,
      no: base + i + 1,
      statusText: user.status === "enabled" ? "在册" : "已停用",
      roleNames: user.roles.map((role) => role.name).join("、") || "—",
      positionText: user.position || "—",
      deptPathText: user.deptPath || "—",
    }));
    total.value = body.total;
  } catch (e) {
    toast.error(e instanceof ApiError ? e.message : "用户列表加载失败");
  } finally {
    loading.value = false;
  }
}

/* 树选中即筛选：范围 / 筛选 / 搜索全部写 URL（回第 1 页），列表由
   query 的 watch 驱动——变更函数不再各自调 loadUsers */
function onScopeChange(key: TreeKey | null) {
  setQuery({
    dept: key === null || key === ALL_SCOPE ? undefined : String(key),
    page: undefined,
  });
}

function onStatusChange(v: string | number): void {
  setQuery({ status: String(v) === "all" ? undefined : String(v), page: undefined });
}

function onRolesChange(rs: (string | number)[]): void {
  setQuery({
    roles: rs.length ? rs.map(String).join(",") : undefined,
    page: undefined,
  });
}

function search() {
  setQuery({ q: keywordDraft.value.trim() || undefined, page: undefined });
}

function clearFilters() {
  setQuery({
    dept: undefined, q: undefined, status: undefined,
    roles: undefined, page: undefined,
  });
}

/* ---------- 行选择批量启停 ---------- */
const selectedRows = computed(() =>
  rows.value.filter((row) => selectedKeys.value.includes(row.id)),
);
const batchBlocked = computed(() => selectedRows.value.some((row) => row.isSystem));

function askBatch(target: "disabled" | "enabled") {
  if (selectedKeys.value.length === 0 || batchBlocked.value) {
    return;
  }
  batchTarget.value = target;
  /* 停用是危险动作走确认弹窗；启用低风险直接执行 */
  if (target === "disabled") {
    batchPendingCount.value = selectedKeys.value.length;
    batchOpen.value = true;
  } else {
    void runBatch();
  }
}

async function runBatch() {
  const ids = selectedKeys.value.map(String);
  batchBusy.value = true;
  try {
    const body = await api.post<{ updated: number }>("/users/batch-status", {
      ids,
      status: batchTarget.value,
    });
    toast.success(`已${batchTarget.value === "disabled" ? "停用" : "启用"} ${body.updated} 人`);
    selectedKeys.value = [];
    batchOpen.value = false;
    await Promise.all([loadUsers(), loadTree()]);
  } catch (e) {
    toast.error(e instanceof ApiError ? e.message : "批量操作失败");
  } finally {
    batchBusy.value = false;
  }
}

/* ---------- 编辑抽屉 ---------- */
function openCreate() {
  editingId.value = null;
  form.value = {
    username: "",
    displayName: "",
    email: "",
    phone: "",
    /* 树过滤器选中作默认值：顺手保留继承，但抽屉里显式可见可改
       （不再是隐式副作用）；必填由保存校验 + 后端兜底（契约 required） */
    deptId: selectedDept.value && String(selectedDept.value) !== ALL_SCOPE
      ? String(selectedDept.value)
      : "",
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
    email: user.email ?? "",
    phone: user.phone ?? "",
    deptId: user.deptId ?? "",
    position: user.position ?? "",
    roleIds: user.roles.map((role) => role.id),
  };
  drawerOpen.value = true;
}

async function save() {
  /* 部门必填（契约 UserCreate/UserUpdate required）：无部门用户在组织
     树与站内信选人里不可见——不再产生 */
  if (!form.value.deptId) {
    toast.error("请选择部门");
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await api.put(`/users/${editingId.value}`, {
        displayName: form.value.displayName,
        deptId: form.value.deptId,
        position: form.value.position,
        email: form.value.email,
        phone: form.value.phone,
      });
      toast.success("已保存");
    } else {
      const result = await api.post<{ user: UserRow; initialPassword: string }>("/users", {
        username: form.value.username,
        displayName: form.value.displayName,
        deptId: form.value.deptId,
        position: form.value.position,
        email: form.value.email,
        phone: form.value.phone,
        roleIds: form.value.roleIds,
      });
      initialPassword.value = result.initialPassword;
      message.value = `已创建。初始口令（仅显示一次）见右侧按钮：${result.initialPassword}`;
    }
    drawerOpen.value = false;
    await Promise.all([loadUsers(), loadTree()]);
  } catch (e) {
    toast.error(e instanceof ApiError ? e.message : "保存失败，请稍后重试");
  } finally {
    saving.value = false;
  }
}

/* ---------- 启停 / 重置 / 删除 ---------- */
async function toggleStatus(user: UserRow) {
  const target = user.status === "enabled" ? "disabled" : "enabled";
  try {
    await api.put(`/users/${user.id}/status`, { status: target });
    toast.success(target === "disabled" ? "已停用" : "已启用");
    await Promise.all([loadUsers(), loadTree()]);
  } catch (e) {
    toast.error(e instanceof ApiError ? e.message : "操作失败");
  }
}

/* 复制初始口令：两处（重置弹窗 / 新增消息条）共用一个「已复制」闪烁态 */
const copiedKey = ref("");
const initialPassword = ref("");
let copiedTimer = 0;

async function copyInitialPassword(key: string, text: string): Promise<void> {
  const ok = await copyText(text);
  copiedKey.value = ok ? key : "";
  if (!ok) {
    toast.error("复制失败，请手动选择口令复制");
    return;
  }
  window.clearTimeout(copiedTimer);
  copiedTimer = window.setTimeout(() => (copiedKey.value = ""), 1500);
}

function askReset(user: UserRow) {
  resetTarget.value = user;
  resetPassword.value = "";
  resetStage.value = "confirm";
  resetOpen.value = true;
}

async function confirmReset() {
  if (resetStage.value !== "confirm" || !resetTarget.value) {
    return;
  }
  resetting.value = true;
  try {
    const result = await api.put<{ initialPassword: string }>(
      `/users/${resetTarget.value.id}/password-reset`, {});
    resetPassword.value = result.initialPassword;
    resetStage.value = "result";
    await loadUsers();
  } catch (e) {
    toast.error(e instanceof ApiError ? e.message : "重置失败");
    resetOpen.value = false;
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

function askDelete(user: UserRow) {
  deleteTarget.value = user;
  deleteOpen.value = true;
}

async function doDelete() {
  if (!deleteTarget.value) {
    return;
  }
  deleting.value = true;
  try {
    await api.delete(`/users/${deleteTarget.value.id}`);
    toast.success(`已删除，登录名「${deleteTarget.value.username}」已释放`);
    deleteOpen.value = false;
    await Promise.all([loadUsers(), loadTree()]);
  } catch (e) {
    toast.error(e instanceof ApiError ? e.message : "删除失败");
  } finally {
    deleting.value = false;
  }
}

onMounted(async () => {
  await Promise.all([loadTree(), loadUsers(), loadRoles()]);
});
</script>

<template>
  <main class="users">
    <!-- 筛选行通栏（2026-12-26 拍板）：树与表之上的页面级控件行，
         新增用户居右（操作按钮靠右）；与下方分割区的间距归页面列 gap -->
    <div class="users__toolbar">
      <!-- 工具行四件同档 sm（数据表工具行小档约定）：多选的 sm
           档随框架下个出号生效，换钉前该件暂居基准档 -->
      <UiInput v-model="keywordDraft" size="sm" placeholder="搜索登录名 / 姓名" @keydown.enter="search" />
      <UiSegmented
        :model-value="statusFilter"
        :options="statusOptions"
        size="sm"
        label="状态筛选"
        @update:model-value="onStatusChange"
      />
      <UiMultiSelect
        v-if="allRoles.length"
        :model-value="roleFilter"
        :options="roleOptions"
        size="sm"
        placeholder="按角色筛选"
        @update:model-value="onRolesChange"
      />
      <button class="btn btn--outline btn--sm" type="button" @click="search">
        <UiIcon name="search" :size="16" class="btn__icon" />搜索
      </button>
      <button
        v-if="can.add.value"
        class="btn btn--primary btn--sm users__toolbar-main"
        type="button"
        @click="openCreate"
      ><UiIcon name="plus" :size="16" class="btn__icon" />新增用户</button>
    </div>

    <!-- 左树右表分割排版（同站内信选人区定版口径）：树不套卡片框，
         与表格的分界靠留白（分割线与表框是双线缝，2026-12-26 拍板撤） -->
    <div class="users__split">
      <aside class="users__tree">
        <UiSkeleton v-if="skeletonShown" preset="list" :rows="5" aria-label="组织架构加载中" />
        <!-- 树作侧栏过滤器的唯一控件（2026-12-26 拍板）：可见标题冗余
             （label-visible=false → 标签转仅读屏，aria 名称不断）、
             不配图标（同种图标零信息量，层级由缩进表达）、不配人数 -->
        <UiTree v-else
          :items="treeData"
          :selected="selectedDept"
          v-model:expanded="expandedIds"
          label="组织架构"
          :label-visible="false"
          @update:selected="onScopeChange"
        />
      </aside>

      <section class="users__main">
        <UiSkeleton
          v-if="skeletonShown"
          preset="list"
          :rows="6"
          aria-label="用户列表加载中"
        />
        <UiDataTable
          v-else
          framed
          caption="用户列表"
          :columns="columns"
          :data="rows"
          row-key="id"
          :loading="loading"
          selectable
          responsive="scroll"
          v-model:selected-keys="selectedKeys"
        >
          <!-- 批量条·上份进 #bulk（双批量条是有意设计，2026-12-26 转正）：
               勾选 > 0 时出现；含系统账号禁整批（后端兜底） -->
          <template #bulk>
            <div v-if="can.toggle.value && selectedKeys.length > 0" class="users__batch">
              <span class="users__batch-count">已选 {{ selectedKeys.length }} 人</span>
              <template v-if="!batchBlocked">
                <button
                  class="btn btn--outline btn--sm btn--danger"
                  type="button"
                  @click="askBatch('disabled')"
                >批量停用</button>
                <button class="btn btn--outline btn--sm" type="button" @click="askBatch('enabled')">
                  批量启用
                </button>
              </template>
              <span v-else class="users__batch-blocked">选中项包含系统账号，只可单独删除</span>
              <button class="users__batch-clear" type="button" @click="selectedKeys = []">取消选择</button>
            </div>
          </template>

        <!-- 批量条·下份（双批量条是有意设计，2026-12-26 转正）：渲染在
             自由区（分页条下方），长列表从上往下勾选后在此操作免回滚；
             上间距归组件 datatable__foot。勾选含系统账号时禁整批 -->
        <div v-if="can.toggle.value && selectedKeys.length > 0" class="users__batch">
          <span class="users__batch-count">已选 {{ selectedKeys.length }} 人</span>
          <template v-if="!batchBlocked">
            <button
              class="btn btn--outline btn--sm btn--danger"
              type="button"
              @click="askBatch('disabled')"
            >批量停用</button>
            <button class="btn btn--outline btn--sm" type="button" @click="askBatch('enabled')">
              批量启用
            </button>
          </template>
          <span v-else class="users__batch-blocked">选中项包含系统账号，只可单独删除</span>
          <button class="users__batch-clear" type="button" @click="selectedKeys = []">取消选择</button>
        </div>

        <p v-if="message" class="users__message">
          {{ message }}
          <button
            v-if="initialPassword"
            type="button"
            class="btn btn--primary btn--sm users__copy-btn"
            @click="copyInitialPassword('add', initialPassword)"
          ><UiIcon name="copy" :size="16" class="btn__icon" />{{ copiedKey === 'add' ? "已复制" : "复制口令" }}</button>
        </p>

        
          <template #cell-displayName="{ row }">
            <span class="users__name">
              {{ asRow(row).displayName }}
              <UiBadge v-if="asRow(row).isSystem" tone="neutral" variant="outline" text="系统" />
            </span>
          </template>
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
                 系统账号只出「删除」（交棒），业务用户照常。 -->
            <span v-if="isWide" class="users__row-actions">
              <template v-if="asRow(row).isSystem">
                <UiIconButton
                  v-if="can.del.value"
                  icon="trash"
                  label="删除（交棒）"
                  tone="danger"
                  size="sm"
                  @click="onRowAction(asRow(row), 'delete')"
                />
              </template>
              <template v-else>
                <UiIconButton
                  v-if="can.edit.value"
                  icon="edit"
                  label="编辑"
                  size="sm"
                  @click="onRowAction(asRow(row), 'edit')"
                />
                <UiIconButton
                  v-if="can.reset.value"
                  icon="key"
                  label="重置密码"
                  size="sm"
                  @click="onRowAction(asRow(row), 'reset')"
                />
                <UiIconButton
                  v-if="can.toggle.value && asRow(row).status !== 'disabled'"
                  icon="ban"
                  label="停用"
                  tone="danger"
                  size="sm"
                  @click="onRowAction(asRow(row), 'disable')"
                />
                <UiIconButton
                  v-else-if="can.toggle.value"
                  icon="user-check"
                  label="启用"
                  size="sm"
                  @click="onRowAction(asRow(row), 'enable')"
                />
              </template>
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

          <!-- 双空态：被筛没（给放宽筛选的动作）vs 真没人（给换范围的动作） -->
          <template #empty>
            <UiEmpty
              :icon="hasActiveFilter ? 'list-search' : 'users'"
              :title="hasActiveFilter ? '没有匹配条件的用户' : '该部门暂无用户'"
              :desc="hasActiveFilter ? '试试放宽筛选或清除关键词' : '换个部门看看，或直接新增'"
            >
              <template #action>
                <button
                  v-if="hasActiveFilter"
                  class="btn btn--outline btn--sm"
                  type="button"
                  @click="clearFilters"
                ><UiIcon name="x" :size="16" class="btn__icon" />清除筛选</button>
                <button
                  v-else
                  class="btn btn--outline btn--sm"
                  type="button"
                  @click="onScopeChange(ALL_SCOPE)"
                ><UiIcon name="building" :size="16" class="btn__icon" />回到全部部门</button>
              </template>
            </UiEmpty>
          </template>
        </UiDataTable>

        <!-- 翻页条两段式：总数居左（次要色），翻页控件居右——四页统一口径。
             翻页 = 写 query（page/size），列表由 query 的 watch 驱动 -->
        <div class="users__pager">
          <span class="users__pager-total">共 {{ total }} 人</span>
          <UiPagination
            :page="page"
            :page-size="size"
            :page-sizes="[10, 20, 50]"
            :total-pages="Math.max(1, Math.ceil(total / size))"
            show-jump
            always
            label="用户分页"
            @update:page="(p: number) => setQuery({ page: p > 1 ? p : undefined })"
            @update:page-size="(s: number) => setQuery({ size: s, page: undefined })"
          />
        </div>
      </section>
    </div>

    <UiDrawer v-model:open="drawerOpen" :title="editingId ? '编辑用户' : '新增用户'" side="right">
      <div class="users__form">
        <UiInput v-model="form.username" label="登录名" :disabled="!!editingId" />
        <UiInput v-model="form.displayName" label="姓名" />
        <!-- 联系方式（均可选；格式校验前后端各一道，不唯一不绑权限） -->
        <UiInput v-model="form.email" label="邮箱" placeholder="name@example.com" />
        <UiInput v-model="form.phone" label="电话" placeholder="如 13800000000" />
        <!-- 部门必填（组织维护独立成页后三处同源：过滤器树 / 选人树 /
             本选择器都吃 /org/tree）。岗位名片仍是名片字段（§8.2，
             2026-12-30 拍板维持自由文本） -->
        <label class="users__field-label">部门</label>
        <DeptTreeSelect
          v-model="form.deptId"
          :items="pickerItems"
          :path-of="deptPathOf"
          placeholder="请选择部门"
        />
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
        <button
          type="button"
          class="btn btn--primary btn--sm users__copy-btn"
          @click="copyInitialPassword('reset', resetPassword)"
        ><UiIcon name="copy" :size="16" class="btn__icon" />{{ copiedKey === 'reset' ? "已复制" : "复制口令" }}</button>
        <br />该用户全部会话已作废，下次登录需使用新口令并会要求修改。
      </p>
      <p v-else>正在生成新口令…</p>
    </UiModal>

    <!-- 删除 = 管理员交棒：登录名释放、历史引用保留（ghost 化，非物理删行） -->
    <UiModal
      v-model:open="deleteOpen"
      title="删除系统账号"
      size="sm"
      ok-type="danger"
      :ok-loading="deleting"
      ok-text="确认删除"
      @ok="doDelete"
    >
      <p>
        删除「{{ deleteTarget?.username }}（{{ deleteTarget?.displayName }}）」？
        这是首启引导账号：删除后登录名立即释放（可新建同名账号完成交棒），
        它发出过的站内信与审计记录保留，显示为「已删除的系统账号」。
        此操作计入审计。
      </p>
    </UiModal>

    <!-- 批量停用确认（危险动作 = 居中弹窗）；批量启用无需确认 -->
    <UiModal
      v-model:open="batchOpen"
      title="批量停用"
      size="sm"
      ok-type="danger"
      :ok-loading="batchBusy"
      ok-text="确认停用"
      @ok="runBatch"
    >
      <p>
        将停用选中的 {{ batchPendingCount }} 人：被停用账号全部会话立即作废、
        无法登录。名单无误请确认执行。
      </p>
    </UiModal>
  </main>
</template>

<style scoped>
/* 大屏直出的行操作按钮组（中屏走 ⋮ 收纳） */
.users__row-actions {
  display: inline-flex;
  gap: var(--space-2);
}
/* 姓名列：系统 tag 与名字同行不折行 */
.users__name {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  white-space: nowrap;
}
/* T 字分割排版：左树右表，竖线代替 gap，随内容贯通到区块底部 */
.users {
  /* 通栏筛选行 + 分割区：页面级纵向节奏归列 gap（与 audit 同拍） */
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.users__split {
  display: grid;
  grid-template-columns: 220px 1fr;
  align-items: stretch;
}
/* 分割线已撤（与表框构成双线缝，2026-12-26 拍板）：
   树与表之间靠两侧 padding 留白分界 */
.users__tree {
  padding-right: var(--space-4);
  min-width: 0;
}
.users__main {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding-left: var(--space-4);
  min-width: 0;
}
.users__toolbar {
  display: flex;
  gap: var(--space-3);
  align-items: center;
  flex-wrap: wrap;
}

/* 主操作钮推行尾（操作按钮靠右取向） */
.users__toolbar-main {
  margin-left: auto;
}
.users__toolbar :deep(.input) {
  max-width: 220px;
}
.users__toolbar :deep(.select-trigger) {
  min-width: 160px;
}
/* 批量条：表格上方，次要底色横条 */
.users__batch {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  background: var(--surface-subtle);
  border-radius: var(--radius-md);
  padding: var(--space-2) var(--space-3);
}
.users__batch-count {
  font-size: var(--fs-ui);
  font-weight: var(--fw-semibold);
}
.users__batch-blocked {
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
.users__batch-clear {
  margin-left: auto;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
  font-size: var(--fs-ui);
  padding: var(--space-1) var(--space-2);
}
.users__batch-clear:hover {
  color: var(--text-body);
}
.users__pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}
.users__pager-total {
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
.users__message {
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: var(--space-2) var(--space-3);
  font-size: var(--fs-ui);
  display: flex;
  align-items: center;
  gap: var(--space-3);
}
.users__form {
  display: grid;
  gap: var(--space-4);
}
.users__field-label {
  font-size: var(--fs-sm);
  color: var(--text-secondary);
}
.users__roles {
  display: flex;
  gap: var(--space-3);
  flex-wrap: wrap;
}
.users__role {
  font-size: var(--fs-sm);
}
.users__roles-empty {
  font-size: var(--fs-ui);
  color: var(--text-muted);
  margin: 0;
}
.users__reset-password {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex-wrap: wrap;
}
.users__reset-password code {
  /* 重置口令是关键信息：界面级顶档 + 等宽字形强化可复制性。
     高度与复制按钮（btn--sm=32）对齐——外接盒同档同高。 */
  display: inline-flex;
  align-items: center;
  height: var(--control-h-sm);
  font-size: var(--fs-body);
  font-family: var(--font-mono);
  background: var(--surface-subtle);
  padding: 0 var(--space-2);
  border-radius: var(--radius-md);
}
</style>
