<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { UiIcon, UiInput, UiTree } from "ui-standards";
import type { TreeItem } from "ui-standards";
import { api } from "@/api/client";
import { NAV_GROUPS, NAV_PAGES } from "@/nav.config";

/**
 * 角色权限（整页编辑器 · 左树右面板）：与用户管理同构的主从布局——
 * 左树管导航与粗颗粒（框架 UiTree 自带勾选级联/三态推导/过滤），
 * 右面板管细颗粒；双栏各 1fr 高、各自内部滚动，页面级滚动条消失。
 * 树与面板都是 nav.config.ts 清单的渲染结果：用户加页面/分组，这里
 * 自动跟上，无手工同步（check:nav 兜四方漂移）。
 */
const route = useRoute();
const router = useRouter();

interface RoleDetail {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  builtin: boolean;
  userCount: number;
}

/* ---- 清单 → 树与索引（编辑器展示全集，与当前登录者权限无关） ---- */
interface PageRow {
  path: string;
  title: string;
  permission: string | null;
  actions: { permission: string; label: string }[];
}
interface GroupRow {
  id: string;
  title: string;
  pages: PageRow[];
}

const toPageRow = (page: (typeof NAV_PAGES)[number]): PageRow => ({
  path: page.path,
  title: page.title,
  permission: page.permission,
  actions: page.actions ?? [],
});
/* 没有任何可配权限的页面（如工作台）不进树 */
const configurable = (page: PageRow): boolean =>
  page.permission !== null || page.actions.length > 0;

const GROUPS: GroupRow[] = [
  ...[...NAV_GROUPS]
    .sort((a, b) => a.order - b.order)
    .map((group) => ({
      id: group.id,
      title: group.title,
      pages: NAV_PAGES.filter((p) => p.group === group.id).map(toPageRow).filter(configurable),
    }))
    .filter((group) => group.pages.length > 0),
  /* 裸放页（group: null）里有可配权限的归独立桶，无则整桶不出现 */
  ...(
    [{
      id: "__bare",
      title: "独立页面",
      pages: NAV_PAGES.filter((p) => p.group === null).map(toPageRow).filter(configurable),
    }].filter((group) => group.pages.length > 0)
  ),
];

/* 页节点的子级 = 页面权限叶 + 操作权限叶（勾选级联的正确性要求
   页面权限键必须是叶：否则勾页节点只给动作不给 page:*，页面照样进不去） */
const treeItems: TreeItem[] = GROUPS.map((group) => ({
  id: group.id,
  label: group.title,
  children: group.pages.map((page) => ({
    id: page.path,
    label: page.title,
    /* 聚合子级：动作权限只在右面板出现，树止步于页级——
       树能展开到叶子就会与面板逐字重复（3.11.5 cascadeOnly） */
    cascadeOnly: true,
    children: [
      ...(page.permission ? [{ id: page.permission, label: "页面访问" }] : []),
      ...page.actions.map((action) => ({ id: action.permission, label: action.label })),
    ],
  })),
}));

/** 节点 → 其子树内的叶子权限键（组/页节点的计数与勾选都以它为域） */
const leavesOfNode = new Map<string, string[]>();
/** 叶子权限键 → 所属页面路径（点叶子时归位到它的页面） */
const leafOwner = new Map<string, string>();
const leafAll = new Set<string>();
/** 搜索索引：节点 id → 可检索文本（标签/路径/权限键） */
const searchText = new Map<string, string>();
for (const group of GROUPS) {
  const groupLeaves: string[] = [];
  searchText.set(group.id, group.title);
  for (const page of group.pages) {
    const pageLeaves = [
      ...(page.permission ? [page.permission] : []),
      ...page.actions.map((action) => action.permission),
    ];
    leavesOfNode.set(page.path, pageLeaves);
    groupLeaves.push(...pageLeaves);
    searchText.set(page.path, `${page.title} ${page.path} ${page.permission ?? ""} ${pageLeaves.join(" ")}`);
    /* 叶子也要进索引：聚合子级平时不渲染，搜索命中时靠这条现形
       （键进页节点索引管"按键搜到页"，标签进叶子索引管"现形"） */
    if (page.permission) searchText.set(page.permission, `页面访问 ${page.permission}`);
    for (const action of page.actions) {
      searchText.set(action.permission, `${action.label} ${action.permission}`);
    }
    for (const key of pageLeaves) {
      leafAll.add(key);
      leafOwner.set(key, page.path);
    }
  }
  leavesOfNode.set(group.id, groupLeaves);
}

/* ---- 状态与加载 ---- */
const role = ref<RoleDetail | null>(null);
const loading = ref(true);
const notFound = ref(false);
const saving = ref(false);
const message = ref("");
const keyword = ref("");

/** 真源 = 叶子权限键集合。树与面板双写同一份（UiTree 的 checked
    v-model 传纯叶子即可：组件会从子级推导父级三态）。 */
const leafSelected = ref<Set<string>>(new Set());
const selectedId = ref<string | null>(GROUPS[0]?.id ?? null);

onMounted(async () => {
  try {
    role.value = await api.get<RoleDetail>(`/roles/${route.params.id as string}`);
    leafSelected.value = new Set(role.value.permissions.filter((key) => leafAll.has(key)));
  } catch {
    notFound.value = true;
  } finally {
    loading.value = false;
  }
});

/* ---- 勾选桥接 ---- */
function onTreeChecked(keys: (string | number)[]): void {
  leafSelected.value = new Set(keys.map(String).filter((key) => leafAll.has(key)));
}

function toggleScope(keys: string[]): void {
  const allOn = keys.length > 0 && keys.every((key) => leafSelected.value.has(key));
  const next = new Set(leafSelected.value);
  for (const key of keys) {
    if (allOn) next.delete(key);
    else next.add(key);
  }
  leafSelected.value = next;
}

function checkStateOf(keys: string[]): "on" | "off" | "some" {
  if (keys.length === 0) return "off";
  const hits = keys.filter((key) => leafSelected.value.has(key)).length;
  if (hits === 0) return "off";
  return hits === keys.length ? "on" : "some";
}

function countOf(keys: string[]): string {
  const hits = keys.filter((key) => leafSelected.value.has(key)).length;
  return `${hits}/${keys.length}`;
}

/* ---- 选中：点叶子归位到所属页面；组/页照常 ---- */
function onSelect(item: TreeItem): void {
  const id = String(item.id);
  selectedId.value = leafOwner.get(id) ?? id;
}

const selectedGroup = computed(() =>
  selectedId.value ? GROUPS.find((group) => group.id === selectedId.value) ?? null : null);
const selectedPage = computed(() =>
  selectedId.value ? GROUPS.flatMap((group) => group.pages).find((page) => page.path === selectedId.value) ?? null : null);

/* ---- 搜索：过滤交给 UiTree（自带强制展开），键值也进索引 ---- */
function treeFilter(item: TreeItem): boolean {
  const text = searchText.get(String(item.id)) ?? "";
  return text.toLowerCase().includes(keyword.value.trim().toLowerCase());
}

/* ---- 保存：只交叶子键 ---- */
async function save(): Promise<void> {
  if (!role.value) return;
  saving.value = true;
  message.value = "";
  try {
    await api.put(`/roles/${role.value.id}`, { permissions: [...leafSelected.value] });
    message.value = "已保存，参与下一次权限校验";
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <main class="roleperm">
    <template v-if="notFound">
      <p class="roleperm__empty">角色不存在或已被删除。</p>
      <button class="btn btn--outline" type="button" @click="router.push('/roles')">返回角色列表</button>
    </template>

    <template v-else>
      <div class="roleperm__head">
        <button class="roleperm__back" type="button" @click="router.push('/roles')">
          <UiIcon name="chevron-left" :size="16" />
          返回角色列表
        </button>

        <div class="roleperm__meta">
          <span v-if="role?.builtin" class="roleperm__tag">内置</span>
          <span v-else class="roleperm__muted">自建</span>
          <span class="roleperm__muted">{{ role?.userCount ?? 0 }} 个成员</span>
          <span class="roleperm__muted">已选 {{ leafSelected.size }}/{{ leafAll.size }} 个权限点</span>
          <span v-if="message" class="roleperm__saved">{{ message }}</span>
          <span class="roleperm__spacer" />
          <button
            class="btn btn--primary"
            type="button"
            :disabled="saving || loading"
            @click="save"
          >{{ saving ? "保存中…" : "保存" }}</button>
        </div>
      </div>

      <p v-if="loading" class="roleperm__empty">加载中…</p>

      <div v-else class="roleperm__body">
        <!-- 左树：导航 + 粗颗粒（勾选级联归 UiTree），格内滚动 -->
        <aside class="roleperm__tree-pane">
          <div class="roleperm__search">
            <UiInput v-model="keyword" placeholder="搜索页面 / 权限点" />
          </div>
          <div class="roleperm__tree-scroll">
            <UiTree
              :items="treeItems"
              label="权限树"
              checkable
              :checked="[...leafSelected]"
              :selected="selectedId"
              :filter="treeFilter"
              :pattern="keyword"
              @update:checked="onTreeChecked"
              @select="onSelect"
            >
              <template #node="{ item, checked, indeterminate }">
                <span class="roleperm__node">
                  <span class="roleperm__node-label">{{ item.label }}</span>
                  <span
                    v-if="leavesOfNode.has(String(item.id))"
                    class="roleperm__count"
                    :data-state="checkStateOf(leavesOfNode.get(String(item.id)) ?? [])"
                  >{{ countOf(leavesOfNode.get(String(item.id)) ?? []) }}</span>
                  <span v-else-if="checked" class="roleperm__leaf-mark">✓</span>
                  <span v-else-if="indeterminate" class="roleperm__leaf-mark">–</span>
                </span>
              </template>
            </UiTree>
          </div>
        </aside>

        <!-- 右面板：细颗粒，随左树选中切换 -->
        <section class="roleperm__panel">
          <!-- 选中组：组内页面整页勾选列表 -->
          <template v-if="selectedGroup">
            <div class="roleperm__panel-head">
              <h2 class="roleperm__panel-title">{{ selectedGroup.title }}</h2>
              <p class="roleperm__panel-hint">
                勾选页面 = 授权该页及其全部操作；点页面名进单页细配。
              </p>
            </div>
            <div
              v-for="page in selectedGroup.pages"
              :key="page.path"
              class="roleperm__page-row"
            >
              <label class="choice" :aria-label="`整页授权：${page.title}`">
                <input
                  class="choice__input"
                  type="checkbox"
                  :checked="checkStateOf(leavesOfNode.get(page.path) ?? []) === 'on'"
                  :indeterminate="checkStateOf(leavesOfNode.get(page.path) ?? []) === 'some'"
                  @change="toggleScope(leavesOfNode.get(page.path) ?? [])"
                />
                <span class="choice__mark" aria-hidden="true"></span>
              </label>
              <button type="button" class="roleperm__page-link" @click="selectedId = page.path">
                {{ page.title }}
              </button>
              <span class="roleperm__hint">{{ page.actions.length }} 项操作</span>
              <span class="roleperm__spacer" />
              <span class="roleperm__count">{{ countOf(leavesOfNode.get(page.path) ?? []) }}</span>
            </div>
          </template>

          <!-- 选中页：页面权限 + 操作权限逐项 -->
          <template v-else-if="selectedPage">
            <div class="roleperm__panel-head">
              <h2 class="roleperm__panel-title">{{ selectedPage.title }}</h2>
              <p class="roleperm__panel-hint">{{ selectedPage.path }}</p>
            </div>

            <div v-if="selectedPage.permission" class="roleperm__section">
              <h3 class="roleperm__section-title">页面权限</h3>
              <label class="choice roleperm__action-row">
                <input
                  class="choice__input"
                  type="checkbox"
                  :checked="leafSelected.has(selectedPage.permission)"
                  @change="toggleScope([selectedPage.permission])"
                />
                <span class="choice__mark" aria-hidden="true"></span>
                <span class="choice__text">页面访问</span>
                <span class="roleperm__hint">{{ selectedPage.permission }}</span>
              </label>
            </div>
            <p v-else class="roleperm__hint">页面登录即可见，无页面权限点。</p>

            <div v-if="selectedPage.actions.length > 0" class="roleperm__section">
              <h3 class="roleperm__section-title">操作权限（{{ selectedPage.actions.length }}）</h3>
              <div class="roleperm__actions">
                <label
                  v-for="action in selectedPage.actions"
                  :key="action.permission"
                  class="choice roleperm__action-row"
                >
                  <input
                    class="choice__input"
                    type="checkbox"
                    :checked="leafSelected.has(action.permission)"
                    @change="toggleScope([action.permission])"
                  />
                  <span class="choice__mark" aria-hidden="true"></span>
                  <span class="choice__text">{{ action.label }}</span>
                  <span class="roleperm__hint">{{ action.permission }}</span>
                </label>
              </div>
            </div>
          </template>
        </section>
      </div>
    </template>
  </main>
</template>

<style scoped>
/* 布局骨架：页根拿满内容区高度，双栏各自内部滚动——
   树滚树的面板滚面板的，页面级滚动条消失 */
.roleperm {
  height: 100%;
  display: flex;
  flex-direction: column;
}
.roleperm__head {
  flex: none;
}
.roleperm__body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: var(--space-4);
  padding-bottom: var(--space-4);
}
.roleperm__empty {
  color: var(--text-secondary);
  font-size: var(--fs-ui);
}

.roleperm__back {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: 0;
  border: 0;
  background: none;
  color: var(--text-secondary);
  font-size: var(--fs-sm);
  cursor: pointer;
}
.roleperm__back:hover {
  color: var(--text-body);
}
.roleperm__meta {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}
.roleperm__tag {
  font-size: var(--fs-sm);
  color: var(--text-secondary);
  border: var(--border-width) solid var(--border-subtle);
  border-radius: 999px;
  padding: 1px var(--space-2);
}
.roleperm__muted {
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
.roleperm__saved {
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
.roleperm__spacer {
  flex: 1;
}

/* 左树格：搜索钉在格顶，树自滚 */
.roleperm__tree-pane {
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.roleperm__search {
  flex: none;
}
.roleperm__tree-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  border: var(--border-width) solid var(--border-subtle);
  border-radius: var(--radius-md, 12px);
  padding: var(--space-2);
}

/* 自定义节点：标题 + n/m 计数徽标（计数域 = 该节点子树的权限键） */
.roleperm__node {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}
.roleperm__node-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* 选中两层制（v3.20.0）：树选中无底 + 品牌文字——本页行内容是自定义
   插槽标签（不吃框架的 .tree__label 规则），选中色在页面对齐两层制 */
.roleperm__tree-scroll :deep(.tree__row--selected .roleperm__node-label) {
  color: var(--text-brand);
  font-weight: var(--fw-medium);
}
.roleperm__count {
  flex: none;
  font-size: var(--fs-sm);
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}
.roleperm__count[data-state="on"] {
  color: var(--color-primary, var(--text-secondary));
}
.roleperm__leaf-mark {
  flex: none;
  font-size: var(--fs-sm);
  color: var(--text-secondary);
}

/* 右面板：细颗粒 */
.roleperm__panel {
  min-height: 0;
  overflow-y: auto;
  border: var(--border-width) solid var(--border-subtle);
  border-radius: var(--radius-md, 12px);
  padding: var(--space-4);
  /* 三级间距制 L3：面板内节奏走容器 gap，题头紧配对由嵌套栈管 */
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.roleperm__panel-head {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}
.roleperm__panel-title {
  margin: 0;
  font-size: var(--fs-lg, 18px);
  font-weight: var(--fw-semibold);
}
.roleperm__panel-hint {
  margin: 0;
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}
.roleperm__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.roleperm__section-title {
  margin: 0;
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  color: var(--text-secondary);
  letter-spacing: 0.04em;
  border-top: var(--border-width) solid var(--border-subtle);
  padding-top: var(--space-3);
}
.roleperm__section:first-of-type .roleperm__section-title {
  border-top: 0;
  padding-top: 0;
}
.roleperm__page-row,
.roleperm__action-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  height: 36px;
  font-size: var(--fs-ui);
  color: var(--text-body);
}
.roleperm__page-link {
  padding: 0;
  border: 0;
  background: none;
  font-size: var(--fs-ui);
  color: var(--text-body);
  cursor: pointer;
}
.roleperm__page-link:hover {
  color: var(--color-primary, var(--text-body));
  text-decoration: underline;
}
/* 动作行两列网格：行矮内容窄，单列会把右面板摊成一根长条 */
.roleperm__actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: var(--space-4);
}
.roleperm__hint {
  color: var(--text-secondary);
  font-size: var(--fs-sm);
}
</style>
