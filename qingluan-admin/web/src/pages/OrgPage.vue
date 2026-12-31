<template>
  <div class="org">
    <UiSkeleton v-if="skeletonShown" preset="list" :rows="6" aria-label="组织架构加载中" />

    <!-- 空树：真没有（未建任何一级单位）——引导创建；组织是所有页面
         的地基，这里不用「被筛没」态（本页无筛选） -->
    <UiEmpty
      v-else-if="rawTree.length === 0"
      icon="building"
      title="还没有组织架构"
      desc="先建第一个一级单位，再往它下面挂部门和小组。"
    >
      <template #action>
        <button
          v-if="can.add.value"
          class="btn btn--primary btn--sm"
          type="button"
          @click="openCreate(null)"
        ><UiIcon name="plus" :size="16" class="btn__icon" />新增一级单位</button>
      </template>
    </UiEmpty>

    <!-- 左树右详情（select-then-edit）：树行不放行内按钮（触摸档命中
         目标过小），操作收进右侧面板，键盘可达性由 UiTree 自带。
         单位名标题行（title + 新增钮同行）在 split 之外：树与右面板
         顶缘平齐（维护者走查拍板）。标题 = settings 单位名称（org_name，
         me 载荷下发；未设置回退「组织架构」）——它代表最高层级，是
         展示标签不是树节点。树格内滚（主从形态必需，roleperm 先例）：
         格内滚动让右侧详情始终在视口，不受树深影响 -->
    <template v-else>
    <div class="org__tree-head">
      <h2 class="org__tree-title">{{ orgName }}</h2>
      <button
        v-if="can.add.value"
        class="btn btn--outline btn--sm"
        type="button"
        @click="openCreate(null)"
      ><UiIcon name="plus" :size="16" class="btn__icon" />新增一级单位</button>
    </div>
    <div class="org__split">
      <aside class="org__tree">
        <div class="org__tree-scroll">
          <UiTree
            :items="treeItems"
            :selected="selectedId"
            v-model:expanded="expandedIds"
            label="组织架构"
            :label-visible="false"
            @update:selected="onSelect"
          />
        </div>
      </aside>

      <section v-if="selected" class="org__panel">
        <!-- 详情区：名称 + 一级单位标 + 事实组 -->
        <div class="org__section">
          <div class="org__panel-head">
            <h2 class="org__name">{{ selected.name }}</h2>
            <span v-if="selected.parentId === null" class="org__tag">一级单位</span>
          </div>
          <dl class="org__facts">
            <div class="org__fact">
              <dt>完整路径</dt>
              <dd>{{ selected.path }}</dd>
            </div>
            <div class="org__fact">
              <dt>直接成员</dt>
              <dd>
                {{ selected.users.length }} 人
                <button
                  v-if="can.edit.value || can.del.value"
                  class="org__members-link"
                  type="button"
                  @click="goMembers"
                >维护成员 →</button>
              </dd>
            </div>
            <div class="org__fact">
              <dt>下级部门</dt>
              <dd>{{ selected.children.length }} 个</dd>
            </div>
          </dl>
        </div>

        <!-- 操作区：细线分界（roleperm 分区语言）；删除居按钮行末位 -->
        <div class="org__section org__section--ops">
          <div class="org__ops">
            <button
              v-if="can.add.value"
              class="btn btn--primary btn--sm"
              type="button"
              :disabled="!canHaveChildren"
              :title="canHaveChildren ? undefined : '已到三层上限（一级单位—部门—小组），不能再往下建'"
              @click="openCreate(selected)"
            ><UiIcon name="plus" :size="16" class="btn__icon" />新增下级</button>
            <button
              v-if="can.edit.value"
              class="btn btn--outline btn--sm"
              type="button"
              @click="openRename"
            ><UiIcon name="pencil" :size="16" class="btn__icon" />改名</button>
            <button
              v-if="can.edit.value"
              class="btn btn--outline btn--sm"
              type="button"
              @click="openMoveModal"
            ><UiIcon name="route" :size="16" class="btn__icon" />挪上级</button>
            <button
              v-if="can.edit.value"
              class="btn btn--outline btn--sm"
              type="button"
              :disabled="moveIndex <= 0"
              @click="moveRelative(-1)"
            ><UiIcon name="arrow-up" :size="16" class="btn__icon" />上移</button>
            <button
              v-if="can.edit.value"
              class="btn btn--outline btn--sm"
              type="button"
              :disabled="siblings.length <= 0 || moveIndex >= siblings.length - 1"
              @click="moveRelative(1)"
            ><UiIcon name="arrow-down" :size="16" class="btn__icon" />下移</button>
            <button
              v-if="can.del.value"
              class="btn btn--danger btn--sm"
              type="button"
              @click="openDelete"
            ><UiIcon name="trash" :size="16" class="btn__icon" />删除</button>
          </div>
        </div>
      </section>

      <!-- 未选中：空态组件（图标 + 文案，左右视觉平衡） -->
      <section v-else class="org__panel org__panel--none">
        <UiEmpty
          icon="cursor"
          title="在左侧选中一个部门"
          desc="选中后在这里查看与维护：改名、挪上级、排序、删除。"
        />
      </section>
    </div>
    </template>

    <!-- 新增（根级 / 下级共用一个弹窗，target = null 即根级） -->
    <UiModal
      v-model:open="createOpen"
      :title="createTarget ? `新增下级：${createTarget.name}` : '新增一级单位'"
      ok-text="创建"
      :cancel-text="'取消'"
      :ok-loading="saving"
      @ok="submitCreate"
    >
      <div class="org__form">
        <UiInput v-model="createName" label="名称" :placeholder="createTarget ? '如：综合组' : '如：技术中心'" />
        <p v-if="createTarget" class="org__form-hint">上级：{{ createTarget.path }}</p>
      </div>
    </UiModal>

    <!-- 改名 -->
    <UiModal
      v-model:open="renameOpen"
      :title="`改名：${selected?.name ?? ''}`"
      ok-text="保存"
      :cancel-text="'取消'"
      :ok-loading="saving"
      @ok="submitRename"
    >
      <div class="org__form">
        <UiInput v-model="renameName" label="名称" />
        <p class="org__form-hint">同级下不能重名。</p>
      </div>
    </UiModal>

    <!-- 挪上级：目标选择器排除自己与自己的下级（防成环在前端先挡一层，
         服务端兜底）。不预填当前父级——预填值语义=「原地不动」，会让
         「没选」看起来像「选好了」（真机走查实锚的静默无效缺陷）；
         未显式选目标时挪动钮禁用 -->
    <UiModal
      v-model:open="moveOpen"
      :title="`挪上级：${selected?.name ?? ''}`"
      :ok-text="moveTargetId === null ? '请先选择目标上级' : moveTargetId === '' ? '挪为一级单位' : '挪动'"
      :cancel-text="'取消'"
      :ok-loading="saving"
      @ok="submitMove"
    >
      <div class="org__form">
        <label class="org__field-label">目标上级</label>
        <DeptTreeSelect
          v-model="moveTargetId"
          :items="moveCandidates"
          :path-of="pathOf"
          placeholder="选择目标上级（不选不能挪动）"
        />
        <!-- 挪为一级单位 = 显式选根（parentId 空串语义，契约 org.yaml#move）；
             与「未选」是两回事：未选不能挪，选根可以挪 -->
        <label class="choice org__root-choice">
          <input
            class="choice__input"
            type="checkbox"
            :checked="moveTargetId === ''"
            @change="moveTargetId = ($event.target as HTMLInputElement).checked ? '' : null"
          />
          <span class="choice__mark" aria-hidden="true"></span>
          <span class="choice__text">挪为一级单位（与「{{ rootNames }}」平级，不再挂上级）</span>
        </label>
        <p class="org__form-hint">
          树已全展开；点目标行文字即选中挂到它下面。挪动后整个子树跟着走；
          层级仍不得超过三层。
        </p>
      </div>
    </UiModal>

    <!-- 删除：两级安全网——前端按数据置灰指明原因（服务端仍兜底拒绝）；
         有人时的补救出口 = 用户页单入口（角色页成员弹层同款裁定） -->
    <UiModal
      v-model:open="deleteOpen"
      :title="`删除部门：${selected?.name ?? ''}`"
      size="sm"
      ok-type="danger"
      :ok-text="deleteBlocked ? '无法删除' : '确定删除'"
      :cancel-text="'取消'"
      :ok-loading="saving"
      @ok="submitDelete"
    >
      <div class="org__form">
        <p class="org__form-hint">删除后该部门不复存在；历史审计记录保留原名称。</p>
        <p v-if="deleteChildren > 0" class="org__guard org__guard--blocked">
          该部门下还有 {{ deleteChildren }} 个下级部门，请先处理下级。
        </p>
        <p v-if="deleteUsers > 0" class="org__guard org__guard--blocked">
          该部门下还有 {{ deleteUsers }} 名用户，请先转移他们。
        </p>
        <button
          v-if="deleteUsers > 0"
          class="btn btn--outline btn--sm"
          type="button"
          @click="goMembers"
        ><UiIcon name="users" :size="16" class="btn__icon" />去转移成员</button>
      </div>
    </UiModal>
  </div>
</template>

<script setup lang="ts">
/**
 * 组织架构（管理页 · 左树右详情）：V901 预留点位 page:org 的兑现页。
 * 数据源 /org/tree（契约 DeptNode：path + users 数组），与用户页过滤器
 * 树、站内信选人树三处同源——组织一改，读时解析处处自愈（审计快照除外，
 * 等保特性）。
 * 选中态进 URL（?id=，users 页 URL 即状态同款口径）：刷新不丢、可分享。
 * 挪上级与上移/下移共用 move 端点（一次挪动一条审计）。
 */
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { UiEmpty, UiIcon, UiInput, UiModal, UiSkeleton, UiTree, useToast } from "ui-standards";
import type { TreeItem, TreeKey } from "ui-standards";
import { ApiError, api } from "@/api/client";
import { useAuthStore } from "@/stores/auth";
import DeptTreeSelect from "@/components/DeptTreeSelect.vue";
import type { DeptNode } from "@/types/org";

const MAX_DEPTH = 3;
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const toast = useToast();

/** 单位名称（me.orgName；未设置回退「组织架构」）——树顶标题展示用 */
const orgName = computed(() => auth.me?.orgName || "组织架构");

const can = {
  add: computed(() => auth.hasPermission("org:add")),
  edit: computed(() => auth.hasPermission("org:edit")),
  del: computed(() => auth.hasPermission("org:delete")),
};

const rawTree = ref<DeptNode[]>([]);
const skeletonShown = ref(true);
const selectedId = ref<string | null>(null);
const expandedIds = ref<string[]>([]);
const saving = ref(false);

/* ---------- 树形与索引 ---------- */

const depts = ref(new Map<string, DeptNode>());

function indexTree(nodes: DeptNode[]): void {
  const map = new Map<string, DeptNode>();
  const walk = (list: DeptNode[]): void => {
    for (const node of list) {
      map.set(node.id, node);
      walk(node.children);
    }
  };
  walk(nodes);
  depts.value = map;
}

const treeItems = computed<TreeItem[]>(() => buildItems(rawTree.value));

function buildItems(nodes: DeptNode[]): TreeItem[] {
  return nodes.map((node) => ({
    id: node.id,
    label: node.name,
    children: node.children.length ? buildItems(node.children) : undefined,
  }));
}

function pathOf(id: string): string {
  return depts.value.get(id)?.path ?? "";
}

/** 默认全展开（三层上限的树不会深，管理页要看全结构） */
function allExpandIds(nodes: DeptNode[], acc: string[] = []): string[] {
  for (const node of nodes) {
    if (node.children.length) {
      acc.push(node.id);
      allExpandIds(node.children, acc);
    }
  }
  return acc;
}

const selected = computed<DeptNode | null>(
  () => (selectedId.value ? depts.value.get(selectedId.value) ?? null : null),
);

/** 当前选中的同级序列（按 sortOrder；服务端 move 后已归一为 1..n） */
const siblings = computed<DeptNode[]>(() => {
  const self = selected.value;
  if (!self) return [];
  const run = self.parentId === null ? rawTree.value : depts.value.get(self.parentId)?.children ?? [];
  return [...run].sort((a, b) => a.sortOrder - b.sortOrder);
});

const moveIndex = computed(() =>
  siblings.value.findIndex((node) => node.id === selected.value?.id),
);

const canHaveChildren = computed(() => {
  if (!selected.value) return false;
  const depth = selected.value.path.split(" / ").length;
  return depth < MAX_DEPTH;
});

/* ---------- 加载与选中 ---------- */

async function loadTree(): Promise<void> {
  const tree = await api.get<DeptNode[]>("/org/tree");
  rawTree.value = tree;
  indexTree(tree);
  expandedIds.value = allExpandIds(tree);
  /* 深链节点不存在（已删）时清掉，不静默选第一个 */
  if (selectedId.value && !depts.value.has(selectedId.value)) {
    selectedId.value = null;
    writeUrl(null);
  }
}

function writeUrl(id: string | null): void {
  router.replace({ query: id ? { id } : {} });
}

function onSelect(key: TreeKey | null): void {
  selectedId.value = key == null ? null : String(key);
  writeUrl(selectedId.value);
}

onMounted(async () => {
  const wanted = typeof route.query.id === "string" && route.query.id ? route.query.id : null;
  try {
    await loadTree();
    if (wanted && depts.value.has(wanted)) {
      selectedId.value = wanted;
      /* 深链选中滚动入视野：格内滚后深层节点可能看不见 */
      await nextTick();
      document.querySelector('.org__tree-scroll [role="treeitem"][aria-selected="true"]')
        ?.scrollIntoView({ block: "nearest" });
    }
  } catch (e) {
    toast.error(e instanceof ApiError ? e.message : "组织架构加载失败");
  } finally {
    skeletonShown.value = false;
  }
});

/* ---------- 操作：新增 / 改名 / 挪动 / 删除 ---------- */

const createOpen = ref(false);
const createTarget = ref<DeptNode | null>(null);
const createName = ref("");

function openCreate(target: DeptNode | null): void {
  createTarget.value = target;
  createName.value = "";
  createOpen.value = true;
}

async function submitCreate(): Promise<void> {
  if (!createName.value.trim() || saving.value) return;
  saving.value = true;
  try {
    const created = await api.post<DeptNode>("/org/depts", {
      name: createName.value.trim(),
      parentId: createTarget.value ? createTarget.value.id : "",
    });
    toast.success("已创建");
    createOpen.value = false;
    await loadTree();
    selectedId.value = created.id;
    writeUrl(created.id);
  } catch (e) {
    toast.error(e instanceof ApiError ? e.message : "创建失败");
  } finally {
    saving.value = false;
  }
}

const renameOpen = ref(false);
const renameName = ref("");

function openRename(): void {
  if (!selected.value) return;
  renameName.value = selected.value.name;
  renameOpen.value = true;
}

async function submitRename(): Promise<void> {
  if (!selected.value || !renameName.value.trim() || saving.value) return;
  saving.value = true;
  try {
    await api.put(`/org/depts/${selected.value.id}`, { name: renameName.value.trim() });
    toast.success("已保存");
    renameOpen.value = false;
    await loadTree();
  } catch (e) {
    toast.error(e instanceof ApiError ? e.message : "保存失败");
  } finally {
    saving.value = false;
  }
}

/* 挪上级候选 = 全树去掉自己与自己的下级（防成环在前端先挡一层） */
const moveOpen = ref(false);
/** null=未选；""=显式挪为一级单位（契约空串语义）；其他=目标上级 id */
const moveTargetId = ref<string | null>(null);
const moveCandidates = computed<TreeItem[]>(() => {
  if (!selected.value) return [];
  const excluded = new Set<string>([selected.value.id]);
  const walk = (nodes: DeptNode[]): void => {
    for (const node of nodes) {
      excluded.add(node.id);
      walk(node.children);
    }
  };
  walk(selected.value.children);
  const build = (nodes: DeptNode[]): TreeItem[] =>
    nodes
      .filter((node) => !excluded.has(node.id))
      .map((node) => ({
        id: node.id,
        label: node.name,
        children: node.children.length ? build(node.children) : undefined,
      }));
  return build(rawTree.value);
});

const rootNames = computed(() => rawTree.value.map((n) => n.name).join("、"));

function openMoveModal(): void {
  if (!selected.value) return;
  /* 不预填当前父级：预填值语义=「原地不动」，会让「没选」看起来像
     「选好了」（真机走查实锚：预填一分厂 → 用户点技术中心行只触发展开
     切换 → 直接点挪动 → 提交一分厂原地不动还报「已挪动」）。空串保留
     「挪为一级单位」的显式语义——那必须由用户在选择器里明示选中 */
  moveTargetId.value = null;
  moveOpen.value = true;
}

async function submitMove(): Promise<void> {
  if (!selected.value || saving.value) return;
  /* 未选守卫：null=未选不允许提交；""=显式选根级，放行 */
  if (moveTargetId.value === null) {
    toast.error("请先选择目标上级");
    return;
  }
  saving.value = true;
  try {
    await api.put(`/org/depts/${selected.value.id}/move`, {
      parentId: moveTargetId.value,
    });
    toast.success("已挪动");
    moveOpen.value = false;
    await loadTree();
  } catch (e) {
    toast.error(e instanceof ApiError ? e.message : "挪动失败");
  } finally {
    saving.value = false;
  }
}

async function moveRelative(delta: number): Promise<void> {
  if (!selected.value || saving.value) return;
  if (moveIndex.value < 0) return;
  saving.value = true;
  try {
    await api.put(`/org/depts/${selected.value.id}/move`, {
      index: moveIndex.value + delta,
    });
    await loadTree();
  } catch (e) {
    toast.error(e instanceof ApiError ? e.message : "挪动失败");
  } finally {
    saving.value = false;
  }
}

const deleteOpen = ref(false);
const deleteChildren = computed(() => selected.value?.children.length ?? 0);
const deleteUsers = computed(() => selected.value?.users.length ?? 0);
const deleteBlocked = computed(() => deleteChildren.value > 0 || deleteUsers.value > 0);

function openDelete(): void {
  if (!selected.value) return;
  deleteOpen.value = true;
}

async function submitDelete(): Promise<void> {
  if (!selected.value || saving.value || deleteBlocked.value) return;
  saving.value = true;
  try {
    await api.delete(`/org/depts/${selected.value.id}`);
    toast.success("已删除");
    deleteOpen.value = false;
    const fallback = selected.value.parentId;
    await loadTree();
    selectedId.value = fallback;
    writeUrl(fallback);
  } catch (e) {
    toast.error(e instanceof ApiError ? e.message : "删除失败");
  } finally {
    saving.value = false;
  }
}

function goMembers(): void {
  if (!selected.value) return;
  router.push({ path: "/users", query: { deptId: selected.value.id } });
}
</script>

<style>
/* 间距语言：壳到内容 48（壳层所有者），内容内部 16（本页 gap） */
.org {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.org__split {
  display: grid;
  grid-template-columns: 280px 1fr;
  align-items: start;
}
.org__tree {
  padding-right: var(--space-4);
  min-width: 0;
}
/* 单位名标题行（split 之外，树与右面板顶缘平齐）：标题 + 新增钮同行；
   代表最高层级的展示标签，非树节点；长名换行显示（60 字上限），
   按钮随换行下移、不与长名同排挤压 */
.org__tree-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-4);
  /* spacing-allow: 标题行→split 的近距（行附属关系） */
  margin-bottom: var(--space-2);
}
.org__tree-title {
  margin: 0;
  font-size: var(--fs-lg);
  font-weight: var(--fw-bold);
  color: var(--text-body);
  line-height: 1.4;
  word-break: break-all;
}
/* 树格内滚（主从形态必需，roleperm 先例）：max-height 锚定视口
   （扣除壳顶区 + 单位名标题行），短树收缩不空占；选中行滚入视野
   由脚本 scrollIntoView 配合 */
.org__tree-scroll {
  max-height: calc(100vh - 300px);
  overflow-y: auto;
  min-width: 0;
}
.org__panel {
  padding-left: var(--space-4);
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.org__panel--none {
  color: var(--text-secondary);
}
/* 分区细线（roleperm 分区语言）：首区无线，操作区上缘细线分界 */
.org__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.org__section--ops {
  border-top: var(--border-width) solid var(--border-subtle);
  padding-top: var(--space-3);
}
.org__panel-head {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.org__name {
  margin: 0;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
}
.org__tag {
  font-size: var(--fs-sm);
  color: var(--text-secondary);
  border: 1px solid var(--border);
  border-radius: var(--radius-full, 999px);
  padding: 0 var(--space-2);
}
.org__facts {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.org__fact {
  display: flex;
  align-items: baseline;
  gap: var(--space-3);
}
.org__fact dt {
  flex: none;
  width: 64px;
  font-size: var(--fs-sm);
  color: var(--text-secondary);
}
.org__fact dd {
  margin: 0;
  font-size: var(--fs-ui);
  min-width: 0;
}
.org__members-link {
  /* spacing-allow: 链接与成员数的行内近距（同一事实项的附属动作） */
  margin-left: var(--space-2);
  border: none;
  background: transparent;
  padding: 0;
  color: var(--text-brand);
  font-size: var(--fs-ui);
  cursor: pointer;
}
.org__members-link:hover {
  text-decoration: underline;
}
.org__ops {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.org__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.org__form-hint {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-secondary);
}
.org__field-label {
  font-size: var(--fs-ui);
  font-weight: var(--fw-medium);
}
.org__guard {
  margin: 0;
  font-size: var(--fs-ui);
}
.org__guard--blocked {
  color: var(--color-danger, #b42318);
}
</style>
