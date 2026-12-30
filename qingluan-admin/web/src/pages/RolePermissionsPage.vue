<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { UiBadge, UiIcon, UiInput, UiModal, UiPopover, UiSkeleton, UiTree } from "ui-standards";
import type { TreeItem } from "ui-standards";
import { ApiError, api } from "@/api/client";
import { NAV_GROUPS, NAV_PAGES } from "@/nav.config";

/**
 * 角色权限（整页编辑器 · 左树右面板）：与用户管理同构的主从布局——
 * 左树管导航与粗颗粒（框架 UiTree 自带勾选级联/三态推导/过滤），
 * 右面板 = 组内页面的手风琴：收起态是摘要行（整页勾 + 已选计数），
 * 展开细配页面访问与操作；多块可同开、默认全收起。双栏各自内部
 * 滚动，页面级滚动条消失。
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
/** 内置角色：权限只读（后端「只许追加」守卫兜底） */
const isBuiltin = computed(() => role.value?.builtin === true);
const loading = ref(true);
const notFound = ref(false);
const saving = ref(false);
const message = ref("");
const keyword = ref("");

/** 真源 = 叶子权限键集合。树与面板双写同一份（UiTree 的 checked
    v-model 传纯叶子即可：组件会从子级推导父级三态）。 */
const leafSelected = ref<Set<string>>(new Set());
const selectedId = ref<string | null>(GROUPS[0]?.id ?? null);

/** 手风琴展开态：多块可同开（对比两页权限是真实需求）；
    切换组时整组重置（默认全收起） */
const openPages = ref<Set<string>>(new Set());
function togglePage(path: string): void {
  const next = new Set(openPages.value);
  if (next.has(path)) next.delete(path);
  else next.add(path);
  openPages.value = next;
}

/** 角色成员名单（弹层懒加载：第一次点开才请求） */
interface MemberRow {
  id: string;
  displayName: string;
  username: string;
  status: "enabled" | "disabled";
}
const members = ref<MemberRow[] | null>(null);
const membersLoading = ref(false);
function onMembersOpen(open: boolean): void {
  if (!open) return;
  if (members.value !== null || membersLoading.value || !role.value) return;
  membersLoading.value = true;
  void api
    .get<{ list: MemberRow[] }>(`/users?roleIds=${encodeURIComponent(role.value.id)}&size=50`)
    .then((body) => {
      members.value = body.list;
    })
    .catch(() => {
      members.value = [];
    })
    .finally(() => {
      membersLoading.value = false;
    });
}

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

/* ---- 选中：点叶子归位到所属页面；组/页照常。
   树点页面 → 对应手风琴块展开并滚到可见（树的导航职责落地点） ---- */
function onSelect(item: TreeItem): void {
  const id = String(item.id);
  const target = leafOwner.get(id) ?? id;
  selectedId.value = target;
  if (!selectedGroup.value?.pages.some((page) => page.path === target)) return;
  openPages.value = new Set([...openPages.value, target]);
  void nextTick(() => {
    document
      .querySelector(`[data-page="${CSS.escape(target)}"]`)
      ?.scrollIntoView({ block: "center", behavior: "smooth" });
  });
}

const selectedGroup = computed(() => {
  if (!selectedId.value) return GROUPS[0] ?? null;
  return (
    GROUPS.find((group) => group.id === selectedId.value) ??
    GROUPS.find((group) => group.pages.some((page) => page.path === selectedId.value)) ??
    GROUPS[0] ??
    null
  );
});

/* 切换组 → 手风琴整组重置（默认全收起） */
watch(selectedGroup, () => {
  openPages.value = new Set();
});

/* ---- 搜索：过滤交给 UiTree（自带强制展开），键值也进索引 ---- */
function treeFilter(item: TreeItem): boolean {
  const text = searchText.get(String(item.id)) ?? "";
  return text.toLowerCase().includes(keyword.value.trim().toLowerCase());
}

/* ---- 保存：只交叶子键。两级安全网（走查拍板）：
   ① 矛盾组合拦截——勾了操作权限但页面访问没勾，存了也进不去页面；
   ② 内置角色保存前二次确认——改的是超管在用的角色，影响面大。
   成功提示自动消退；拦截提示持续显示到下一次操作。 ---- */
const saveConfirmOpen = ref(false);
let messageTimer: number | undefined;
function holdMessage(text: string): void {
  window.clearTimeout(messageTimer);
  message.value = text;
}
function flashMessage(text: string): void {
  window.clearTimeout(messageTimer);
  message.value = text;
  messageTimer = window.setTimeout(() => (message.value = ""), 3000);
}

function onSaveClick(): void {
  if (!role.value) return;
  const conflicts: string[] = [];
  for (const group of GROUPS) {
    for (const page of group.pages) {
      if (!page.permission) continue;
      const hasPage = leafSelected.value.has(page.permission);
      const opHits = page.actions.filter((action) => leafSelected.value.has(action.permission)).length;
      if (!hasPage && opHits > 0) conflicts.push(`${page.title}（${opHits} 项操作）`);
    }
  }
  if (conflicts.length > 0) {
    holdMessage(`保存未生效：${conflicts.join("、")}勾了操作权限但没有页面访问，请先补勾「页面访问」`);
    return;
  }
  if (role.value.builtin) {
    holdMessage("");
    saveConfirmOpen.value = true;
    return;
  }
  void doSave();
}

async function doSave(): Promise<void> {
  if (!role.value) return;
  saving.value = true;
  holdMessage("");
  try {
    await api.put(`/roles/${role.value.id}`, { permissions: [...leafSelected.value] });
    flashMessage("已保存，参与下一次权限校验");
  } catch (error) {
    holdMessage(error instanceof ApiError ? error.message : "保存失败，请重试");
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

    <template v-else-if="loading">
      <div class="roleperm__head">
        <UiSkeleton preset="list" :rows="1" aria-label="页面加载中" />
      </div>
      <div class="roleperm__body">
        <aside class="roleperm__tree-pane">
          <UiSkeleton preset="list" :rows="8" aria-label="权限树加载中" />
        </aside>
        <section class="roleperm__panel">
          <UiSkeleton preset="list" :rows="6" aria-label="权限详情加载中" />
        </section>
      </div>
    </template>

    <template v-else>
      <!-- 页头单据行（2026-12-28 微调拍板）：角色名+标记+说明+成员数 归一行，
           返回/保存并排居右同一行（返回保持 outline，保存青色实心）；
           保存链路的矛盾组合拦截与内置二次确认都在 onSaveClick 里 -->
      <div class="roleperm__head">
        <h1 class="roleperm__name">{{ role?.name }}</h1>
        <span v-if="role?.builtin" class="roleperm__tag">内置</span>
        <span v-else-if="role" class="roleperm__muted">自建</span>
        <UiPopover
          as="span"
          placement="bottom-start"
          :max-height="320"
          class="roleperm__members"
          @update:model-value="onMembersOpen"
        >
          <template #trigger>
            <span class="roleperm__members-label">
              {{ role?.userCount ?? 0 }} 个成员
              <UiIcon name="chevron-down" :size="16" />
            </span>
          </template>
          <div class="roleperm__members-pop">
            <p v-if="membersLoading" class="roleperm__hint">加载中…</p>
            <p v-else-if="members && members.length === 0" class="roleperm__hint">暂无成员</p>
            <ul v-else class="roleperm__member-list">
              <li v-for="member in members" :key="member.id">
                <router-link
                  class="roleperm__member-name"
                  :to="`/users/${member.id}`"
                  target="_blank"
                >{{ member.displayName }}</router-link>
                <span class="roleperm__member-login">{{ member.username }}</span>
                <UiBadge :tone="member.status === 'enabled' ? 'success' : 'error'" variant="outline">
                  {{ member.status === "enabled" ? "在册" : "已停用" }}
                </UiBadge>
              </li>
            </ul>
            <button
              class="roleperm__members-link"
              type="button"
              @click="router.push(`/users?roles=${role?.id}`)"
            >去用户管理维护成员</button>
          </div>
        </UiPopover>
        <span v-if="role?.description" class="roleperm__desc" :title="role.description">{{ role.description }}</span>
        <span class="roleperm__spacer" />
        <button class="btn btn--outline btn--sm" type="button" @click="router.push('/roles')">
          <UiIcon name="chevron-left" :size="16" class="btn__icon" />返回列表
        </button>
        <!-- 内置角色权限只读：保存钮不渲染（§8.2 锁定语义；名称/说明
             走「编辑信息」入口，不在此页） -->
        <button
          v-if="!isBuiltin"
          class="btn btn--primary btn--sm"
          type="button"
          :disabled="saving || loading"
          @click="onSaveClick"
        >{{ saving ? "保存中…" : "保存" }}</button>
      </div>
      <p v-if="isBuiltin" class="roleperm__message">
        内置角色的权限为全量锁定（不可增减），成员的增减在用户管理页维护。
      </p>
      <!-- 保存结果/拦截提示：独占一行（出现在页头与分割区之间） -->
      <p v-if="message" class="roleperm__message">{{ message }}</p>

      <div class="roleperm__body">
        <!-- 左树：导航 + 粗颗粒（勾选级联归 UiTree），格内滚动 -->
        <aside class="roleperm__tree-pane">
          <div class="roleperm__search">
            <UiInput v-model="keyword" placeholder="搜索页面 / 权限点" />
          </div>
          <div class="roleperm__tree-scroll">
            <!-- 内置角色：权限只读（后端「只许追加」守卫兜底，UI 消除
                 可编辑假象——取消勾选保存会静默失败，0.5.30 实锚） -->
            <UiTree
              :items="treeItems"
              label="权限树"
              :label-visible="false"
              checkable
              :disabled="isBuiltin"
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

        <!-- 右面板：组内页面手风琴——收起态=摘要行（整页勾+计数），
             展开=页面访问+操作细配；多块可同开，默认全收起。
             树点页面 → 对应块展开滚到可见（onSelect）。 -->
        <section v-if="selectedGroup" class="roleperm__panel">
          <div class="roleperm__panel-head">
            <h2 class="roleperm__panel-title">{{ selectedGroup.title }}</h2>
            <p class="roleperm__panel-hint">勾选页面框 = 整页授权；点页面行展开，可细配到单个操作</p>
          </div>

          <div
            v-for="page in selectedGroup.pages"
            :key="page.path"
            :data-page="page.path"
            class="roleperm__page"
          >
            <div
              class="roleperm__page-head"
              role="button"
              :tabindex="0"
              :aria-expanded="openPages.has(page.path)"
              @click="togglePage(page.path)"
              @keydown.enter.prevent="togglePage(page.path)"
              @keydown.space.prevent="togglePage(page.path)"
            >
              <label class="choice" :aria-label="`整页授权：${page.title}`" @click.stop>
                <input
                  class="choice__input"
                  type="checkbox"
                  :disabled="isBuiltin"
                  :checked="checkStateOf(leavesOfNode.get(page.path) ?? []) === 'on'"
                  :indeterminate="checkStateOf(leavesOfNode.get(page.path) ?? []) === 'some'"
                  @change="toggleScope(leavesOfNode.get(page.path) ?? [])"
                />
                <span class="choice__mark" aria-hidden="true"></span>
              </label>
              <span class="roleperm__page-name">{{ page.title }}</span>
              <span class="roleperm__hint">{{ page.actions.length }} 项操作</span>
              <span class="roleperm__spacer" />
              <span class="roleperm__count">{{ countOf(leavesOfNode.get(page.path) ?? []) }}</span>
              <UiIcon
                name="chevron-down"
                :size="16"
                class="roleperm__page-caret"
                :class="{ 'roleperm__page-caret--open': openPages.has(page.path) }"
              />
            </div>
            <div v-if="openPages.has(page.path)" class="roleperm__page-detail">
              <label v-if="page.permission" class="choice roleperm__action-row">
                <input
                  class="choice__input"
                  type="checkbox"
                  :disabled="isBuiltin"
                  :checked="leafSelected.has(page.permission)"
                  @change="toggleScope([page.permission])"
                />
                <span class="choice__mark" aria-hidden="true"></span>
                <span class="choice__text">页面访问</span>
                <span class="roleperm__hint">{{ page.permission }}</span>
              </label>
              <p v-else class="roleperm__hint">登录即可见，无页面权限点</p>
              <div class="roleperm__actions">
                <label
                  v-for="action in page.actions"
                  :key="action.permission"
                  class="choice roleperm__action-row"
                >
                  <input
                    class="choice__input"
                    type="checkbox"
                    :disabled="isBuiltin"
                    :checked="leafSelected.has(action.permission)"
                    @change="toggleScope([action.permission])"
                  />
                  <span class="choice__mark" aria-hidden="true"></span>
                  <span class="choice__text">{{ action.label }}</span>
                  <span class="roleperm__hint">{{ action.permission }}</span>
                </label>
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- 内置角色保存二次确认（走查拍板）：权限变更直接影响全部成员账号 -->
      <UiModal
        v-model:open="saveConfirmOpen"
        title="保存内置角色权限"
        size="sm"
        ok-text="确定保存"
        cancel-text="取消"
        @ok="doSave"
      >
        <p>内置角色「{{ role?.name }}」的权限变更将直接影响 {{ role?.userCount ?? 0 }} 个成员账号，保存后立即生效。确定保存吗？</p>
      </UiModal>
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
  /* 页头（返回/保存所在单据行）与下方分割区的间隔——走查实锚：
     单行页头的按钮底边直接压着右面板顶边框，中间没有间隔 */
  gap: var(--space-4);
}
.roleperm__head {
  flex: none;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-3);
}
.roleperm__message {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-secondary);
}
.roleperm__name {
  margin: 0;
  font-size: var(--fs-lg, 18px);
  font-weight: var(--fw-semibold);
}
/* 说明并入单据行：小一号 + 次要色再弱一档；超长省略（悬停 title 看全文） */
.roleperm__desc {
  font-size: var(--fs-sm);
  color: var(--text-muted, var(--text-secondary));
  min-width: 0;
  max-width: 50%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* 成员数弹层触发器：UiPopover 用 as="span" 渲染——span 天生无按钮
   底色/边框，无需手写覆盖（v0.5.7 的 :deep 穿透方案随之退役；
   组件自动补 role="button" + Tab 聚焦，键盘可达性不减） */
.roleperm__members-label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  font-size: var(--fs-ui);
  color: var(--text-secondary);
  cursor: pointer;
}
.roleperm__members:hover .roleperm__members-label {
  color: var(--text-body);
}
.roleperm__members-pop {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 240px;
}
.roleperm__member-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.roleperm__member-list li {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--fs-ui);
}
.roleperm__member-name {
  font-weight: var(--fw-medium);
  color: var(--text-body);
  text-decoration: none;
}
.roleperm__member-name:hover {
  color: var(--text-brand);
}
.roleperm__member-login {
  color: var(--text-secondary);
  font-size: var(--fs-sm);
  margin-right: auto;
}
.roleperm__members-link {
  border: 0;
  background: none;
  padding: 0;
  color: var(--text-brand);
  font-size: var(--fs-ui);
  cursor: pointer;
  text-align: left;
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
  /* 左栏去框（2026-12-28 拍板）：树与右面板之间靠留白分界，
     右侧详情卡是唯一的框 */
  padding: var(--space-1);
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
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--space-3);
}
.roleperm__panel-title {
  margin: 0;
  font-size: var(--fs-lg, 18px);
  font-weight: var(--fw-semibold);
}
.roleperm__panel-hint {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-muted, var(--text-secondary));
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
.roleperm__action-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  height: 36px;
  font-size: var(--fs-ui);
  color: var(--text-body);
}
/* 手风琴：收起态=摘要行（整页勾+页名+计数+箭头），点行展开细配。
   勾选框已 @click.stop 隔离——点勾不触发展开/收起 */
.roleperm__page {
  border-bottom: var(--border-width) solid var(--border-subtle);
}
.roleperm__page:last-child {
  border-bottom: 0;
}
.roleperm__page-head {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 36px;
  font-size: var(--fs-ui);
  color: var(--text-body);
  cursor: pointer;
  border-radius: var(--radius-sm);
}
.roleperm__page-head:hover {
  background: var(--surface-subtle);
}
.roleperm__page-head:focus-visible {
  outline: 0;
  box-shadow: var(--focus-ring);
}
.roleperm__page-name {
  font-weight: var(--fw-medium);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.roleperm__page-caret {
  transition: transform var(--motion-color);
}
.roleperm__page-caret--open {
  transform: rotate(180deg);
}
.roleperm__page-detail {
  padding: var(--space-1) var(--space-2) var(--space-3);
}
/* 动作行栅格：面板宽自动多列、窄自动降列（不写死列数） */
.roleperm__actions {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  column-gap: var(--space-4);
  row-gap: var(--space-1);
}
.roleperm__hint {
  color: var(--text-secondary);
  font-size: var(--fs-sm);
}
</style>
