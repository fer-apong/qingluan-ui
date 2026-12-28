<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  THEME_ATTRIBUTE,
  THEME_STORAGE_KEY,
  UiBrandPicker,
  UiCommandPalette,
  UiCountBadge,
  UiDarkModeToggle,
  UiIcon,
  UiIconButton,
  UiModal,
  UiSideNav,
} from "ui-standards";
import type {
  CommandPaletteGroup,
  CommandPaletteItem,
  SideNavGroup,
  SideNavMode,
  SideNavItem,
} from "ui-standards";
import { api } from "@/api/client";
import RouteProgress from "@/components/RouteProgress.vue";
import { useAuthStore } from "@/stores/auth";
import pkg from "../../package.json";
import { NAV_GROUPS, NAV_PAGES } from "@/nav.config";
import type { PageDecl } from "@/nav.config";

/* 平台落款链接（裁定四）：单一配置点。当前指向 GitHub 公开仓，
   演示站上线后改这一处即可（存档裁定四：换址只改一处）。 */
const PLATFORM_URL = "https://github.com/fer-apong/qingluan-ui";

/**
 * 后台外壳——照「后台外壳」区块（DemoBlockShell）的装配骨架：
 * 壳根 100dvh 拿高度（grid 高度链配方：列 auto/minmax(0,1fr)、
 * 行 minmax(0,100%)）；侧栏全高交组件高度契约；顶栏 --topbar-h 与
 * 品牌区同高；内容区独立滚动。全部令牌取色，深浅模式自洽。
 *
 * 裁定五（2026-12-22 存档）：内容区页脚清退——版本消费点迁侧栏
 * 落款块（#foot，随框架出号生效；版本真源 package.json 不变）。
 *
 * v3.11.0 装配替换：铃铛未读换框架组件（当时拿 UiBadge 状态标签冒充
 * 计数角标——soft 淡底深字，深色下不醒目）；v3.13.0 换专用的
 * UiCountBadge（警示红底白字、胶囊 18px，双模式同值）；
 * 内容区抄容器查询排宽配方（--content-max + 直接子级居中，侧栏
 * 展开/收起自动改写可用宽）。
 */
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

/* 菜单与权限的声明不在外壳——唯一真源是 nav.config.ts（应用页面清单）：
   分组、条目、按钮权限全在那里，外壳只按权限裁剪后消费。 */

const mode = ref<SideNavMode>("full");
const drawerOpen = ref(false);
const unread = ref(0);

/* ---------- 命令面板（⌘K，2026-12-24 形态裁定）----------
   数据源 = nav.config 单一真源：与侧栏同一把权限筛子、同一套分组，
   不建第二份页面清单。current = 当前路由前缀命中（置灰 +
   aria-current="page"）。主题动作与顶栏 UiDarkModeToggle 同口径：
   写 <html> 属性 + 存储防闪（同一对常量键），服务端持久化仍走
   个人中心唯一写路径 —— 面板不开第二个写口。 */
const paletteOpen = ref(false);

const paletteGroups = computed<CommandPaletteGroup[]>(() => {
  const visible = NAV_PAGES.filter(
    (page) => page.permission === null || auth.hasPermission(page.permission),
  );
  const toItems = (pages: PageDecl[]): CommandPaletteItem[] =>
    pages.map((page) => ({
      id: page.path,
      label: page.title,
      icon: page.icon,
      current: route.path.startsWith(page.path),
    }));
  const bare = toItems(visible.filter((page) => page.group === null));
  const grouped = [...NAV_GROUPS]
    .sort((a, b) => a.order - b.order)
    .map((group) => ({
      id: `g-${group.id}`,
      label: group.title,
      items: toItems(visible.filter((page) => page.group === group.id)),
    }));
  const out = [
    ...(bare.length > 0 ? [{ id: "g-bare", items: bare }] : []),
    ...grouped,
  ].filter((group) => group.items.length > 0);
  /* 动作组追加在导航组之后（裁定：导航组 + 动作组） */
  out.push({
    id: "g-theme",
    label: "主题",
    items: [
      { id: "theme-light", label: "浅色主题", icon: "sun" },
      { id: "theme-dark", label: "深色主题", icon: "moon" },
      { id: "theme-system", label: "跟随系统", icon: "monitor" },
    ],
  });
  return out;
});

function onPaletteSelect(item: CommandPaletteItem): void {
  if (item.id.startsWith("theme-")) {
    const colorMode =
      item.id === "theme-light"
        ? "light"
        : item.id === "theme-dark"
          ? "dark"
          : "system";
    try {
      if (colorMode === "light" || colorMode === "dark") {
        document.documentElement.setAttribute(THEME_ATTRIBUTE, colorMode);
        localStorage.setItem(THEME_STORAGE_KEY, colorMode);
      } else {
        document.documentElement.removeAttribute(THEME_ATTRIBUTE);
        localStorage.setItem(THEME_STORAGE_KEY, "system");
      }
    } catch {
      /* 隐私模式 localStorage 抛错 —— 与偏好同步器同口径吞掉 */
    }
    return;
  }
  void router.push(item.id);
}

/* ⌘K / Ctrl+K 全局键。焦点在输入类控件或可编辑区时让位 ——
   不拦浏览器与输入法的组合键语义；面板开着再按 = 关（toggle）。 */
function onGlobalKeydown(event: KeyboardEvent): void {
  if (event.key !== "k" && event.key !== "K") return;
  if (!(event.metaKey || event.ctrlKey)) return;
  const target = event.target as HTMLElement | null;
  if (
    target &&
    (target.isContentEditable ||
      target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.tagName === "SELECT")
  ) {
    return;
  }
  event.preventDefault();
  paletteOpen.value = !paletteOpen.value;
}
/* 顶栏形态开关经侧栏 ref 调 toggleMode（响应式回写在组件内） */
let pollTimer: ReturnType<typeof setInterval> | null = null;

const groups = computed<SideNavGroup[]>(() => {
  /* 权限裁剪在这里只做一次（菜单是体验，路由守卫与后端兜底是保证）。
     分组照 Payload 惯例：裸放项（group: null，如工作台）合成无标题组
     压顶，集合才有分组标记；分组顺序按清单 order，空组整组消失。 */
  const visible = NAV_PAGES.filter(
    (page) => page.permission === null || auth.hasPermission(page.permission),
  );
  const toItems = (pages: PageDecl[]): SideNavItem[] =>
    pages.map((page) => ({ id: page.path, label: page.title, icon: page.icon }));
  const bare = toItems(visible.filter((page) => page.group === null));
  const grouped = [...NAV_GROUPS]
    .sort((a, b) => a.order - b.order)
    .map((group) => ({
      id: `g-${group.id}`,
      title: group.title,
      items: toItems(visible.filter((page) => page.group === group.id)),
    }));
  return [
    ...(bare.length > 0 ? [{ id: "g-bare", items: bare }] : []),
    ...grouped,
  ].filter((group) => group.items.length > 0);
});

const activeId = computed(() => {
  /* 菜单项 id 即声明里的 path。 */
  const matched = NAV_PAGES.find((page) => route.path.startsWith(page.path));
  return matched?.path ?? "";
});

/* 面包屑段：分组 → 页面（→ 详情）。nav.config 单源推导；
   详情页（/users/:id 等）不在清单里——父级取其列表页（前缀匹配），
   末段取 route.meta.title。末段用主题色（无 PageHead 后它是页面
   上唯一可见的当前页名）。 */
/* 内容区滚动侦测：滚动中给 header 挂 --scrolled（header 下缘显影
   切割；2026-12-26 面包屑并入 header 后信号随迁）；回顶部即摘。
   content 是滚动容器本体，scroll 挂它。 */
const contentRef = ref<HTMLElement | null>(null);
const contentScrolled = ref(false);

function onContentScroll(): void {
  contentScrolled.value = (contentRef.value?.scrollTop ?? 0) > 0;
}

const crumbSegments = computed(() => {
  const matched = NAV_PAGES.find((page) => route.path.startsWith(page.path));
  const segments: { label: string; current: boolean }[] = [];
  const groupTitle = matched?.group
    ? NAV_GROUPS.find((g) => g.id === matched.group)?.title
    : null;
  if (groupTitle) segments.push({ label: groupTitle, current: false });
  if (matched) segments.push({ label: matched.title, current: route.path === matched.path });
  if (route.path !== matched?.path) {
    const detailTitle = route.meta.title as string | undefined;
    if (detailTitle) segments.push({ label: detailTitle, current: true });
  }
  return segments;
});

function onNavigate(item: SideNavItem) {
  // 菜单项不带 href（带 href 会渲染成 <a> 且组件不拦默认跳转 → 整页
  // 加载）。跳转归装配层：id 即清单里的 path，router.push 纯客户端
  // 换内容区。
  void router.push(item.id);
  // 抽屉态下点导航项收抽屉（组件接管 Esc / 遮罩，导航项归装配层）
  drawerOpen.value = false;
}

async function pollUnread() {
  try {
    const result = await api.get<{ count: number }>("/messages/unread-count");
    unread.value = result.count;
  } catch {
    // 轮询失败静默（401 由全局出口处理）
  }
}

const logoutConfirmOpen = ref(false);

async function logout() {
  await auth.logout();
  void router.push("/login");
}

onMounted(() => {
  void pollUnread();
  pollTimer = setInterval(() => {
    void pollUnread();
  }, 30_000);
  document.addEventListener("keydown", onGlobalKeydown);
});

onUnmounted(() => {
  if (pollTimer !== null) {
    clearInterval(pollTimer);
  }
  document.removeEventListener("keydown", onGlobalKeydown);
});
</script>

<template>
  <div class="shell">
    <RouteProgress />
    <div class="shell__nav">
      <UiSideNav
        :groups="groups"
        :active-id="activeId"
        responsive
        storage-key="ui-admin-sidenav-mode"
        :drawer-open="drawerOpen"
        show-mode-toggle
        label="主导航"
        @navigate="onNavigate"
        @update:mode="mode = $event"
        @update:drawer-open="drawerOpen = $event"
      >
        <template #brand>
          <!-- 青鸾 logo：浅色主题用彩版，深色切反白（口径照文档站
               DocsSidebar——深色两半：显式 data-theme 与跟随系统）。
               mini 窄条下靠 max-width 自缩。 -->
          <img class="shell__logo" src="/qingluan-logo.svg" alt="青鸾Admin" />
          <img class="shell__logo shell__logo--inverse" src="/qingluan-logo-inverse.svg" alt="" aria-hidden="true" />
        </template>
        <template #foot>
          <!-- 平台落款块（裁定四）：mark + 名 + 版本，整块链接公开仓；
               链接目标单一配置点（PLATFORM_URL）。mark = 方形反色版
               currentColor（mask 内联口径，深浅一份素材，颜色随块内
               文字色走）。mini 态纯 mark + title tooltip。
               #foot 插槽自 v3.16.0 起生效（2026-12-23 真机走查实渲染）。 -->
          <a
            class="shell__brand-foot"
            :href="PLATFORM_URL"
            target="_blank"
            rel="noopener noreferrer"
            :title="`青鸾Admin v${pkg.version}`"
          >
            <span class="side-nav__foot-mark shell__brand-foot-mark" aria-hidden="true"></span>
            <span class="shell__brand-foot-col">
              <span class="shell__brand-foot-text">青鸾Admin</span>
              <span class="shell__brand-foot-ver">v{{ pkg.version }}</span>
            </span>
          </a>
        </template>
      </UiSideNav>
    </div>

    <div class="shell__main">
      <header
        class="shell__topbar"
        :class="{ 'shell__topbar--scrolled': contentScrolled }"
      >
        <div class="shell__topbar-row">
          <!-- 抽屉态把手：关着的抽屉没有「底部」，把手只能在外（宽/mini
               档的开关已下移侧栏底部，show-mode-toggle 重开） -->
          <button
            v-if="mode === 'drawer'"
            type="button"
            class="icon-btn icon-btn--sm"
            aria-label="打开导航"
            @click="drawerOpen = true"
          >
            <UiIcon name="menu-2" :size="20" />
          </button>
          <!-- 全局搜索（命令面板触发器）：左段伪输入框形态（参考站
               shadcn-admin 顶栏），点击展开命令面板；<1024 收缩为 icon -->
          <button
            type="button"
            class="shell__searchbox"
            aria-label="搜索（Ctrl+K）"
            @click="paletteOpen = true"
          >
            <UiIcon name="search" :size="16" />
            <span class="shell__searchbox-text">搜索…</span>
            <kbd class="shell__search-kbd">⌘K</kbd>
          </button>
          <div class="shell__tools">
            <span class="shell__bell-wrap">
              <UiIconButton icon="bell" label="站内信" @click="router.push('/messages')" />
              <span v-if="unread > 0" class="shell__unread">
                <UiCountBadge :value="unread" :max="99" />
              </span>
            </span>
            <UiBrandPicker />
            <UiDarkModeToggle />
            <UiIconButton icon="user" label="个人中心" @click="router.push('/profile')" />
            <UiIconButton icon="logout" label="退出登录" @click="logoutConfirmOpen = true" />
          </div>
        </div>
        <!-- 位置导航：header 第二行（2026-12-26 拍板并入，不再独立成
             行）。末节 = 当前页名，主题色——无 PageHead 后它是页面
             上唯一可见的当前页名。 -->
        <nav class="shell__topbar-crumbs" aria-label="位置导航">
          <template v-for="(seg, i) in crumbSegments" :key="`${seg.label}-${i}`">
            <span v-if="i > 0" class="shell__crumb-sep" aria-hidden="true">/</span>
            <span
              :class="i === crumbSegments.length - 1 ? 'shell__crumb-current' : 'shell__crumb-item'"
            >{{ seg.label }}</span>
          </template>
        </nav>
      </header>

      <div
        ref="contentRef"
        class="shell__content"
        @scroll="onContentScroll"
      >
        <router-view />
      </div>
    </div>
  </div>

  <!-- 退出登录确认：误触代价 = 全会话作废 + 重输口令 -->
  <UiModal
    v-model:open="logoutConfirmOpen"
    title="退出登录"
    size="sm"
    ok-text="退出"
    cancel-text="取消"
    @ok="logout"
  >
    <p>退出后将清除当前会话，需重新登录才能进入系统。确定退出吗？</p>
  </UiModal>

  <!-- 命令面板（⌘K）：数据源 = nav.config 单一真源（与侧栏同一把
       权限筛子、同一套分组），见 2026-12-24 形态裁定 -->
  <UiCommandPalette
    v-model:open="paletteOpen"
    :groups="paletteGroups"
    @select="onPaletteSelect"
  />
</template>

<style scoped>
/* 壳骨架照「后台外壳」区块的高度链配方：行 minmax(0,100%) 锁定壳根，
   列不写高度交给 stretch；内容区 min-height:0 收缩出独立滚动。 */
.shell {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  grid-template-rows: minmax(0, 100dvh);
}
.shell__nav {
  min-height: 0;
}
/* 图标 16px 对齐参考站 size-4：框架 .icon 基准 20px 且侧栏项无
   16px 默认（v3.16.0 核过 dist 与 CSS），本覆盖仍承重。
   项间距 gap-1 = 4px 框架源已带，覆盖已撤（v3.16.0）。 */
.shell__nav :deep(.side-nav__item svg) {
  width: 16px;
  height: 16px;
}
/* 青鸾 logo 双版本切主题——口径照文档站 DocsSidebar（含实测教训：
   深色两半都要覆盖，显式属性与跟随系统缺一不可） */
.shell__logo {
  display: block;
  max-width: 100%;
  height: 24px;
  width: auto;
}
.shell__logo--inverse {
  display: none;
}
:global(html[data-theme="dark"] .shell__logo) {
  display: none;
}
:global(html[data-theme="dark"] .shell__logo--inverse) {
  display: block;
}
@media (prefers-color-scheme: dark) {
  :global(html:not([data-theme]) .shell__logo) {
    display: none;
  }
  :global(html:not([data-theme]) .shell__logo--inverse) {
    display: block;
  }
}
.shell__main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}
/* 顶栏 = head 容器两行制（2026-12-26 拍板：面包屑并入，不再独立成
   行）。壳是内滚范式——header 不在滚动容器里、永不滚动；裁定六
   顶栏底线清退不变（无 border），滚动信号改走 header 下缘投影。 */
.shell__topbar {
  flex: none;
  display: flex;
  flex-direction: column;
  background-color: var(--surface-page, inherit);
}
.shell__topbar-row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: var(--topbar-h);
  /* 左右与内容区同值（--space-12）：壳层 padding 收归 content 后
     整条左缘齐线 */
  padding: 0 var(--space-12);
}
/* 内容滚动中：header 下缘投影显影（切割视觉），滚回顶部即摘。
   信号原挂面包屑行，并入 header 后随迁。 */
.shell__topbar--scrolled {
  box-shadow: 0 3px 6px rgba(0, 0, 0, 0.05);
}
/* 全局搜索（伪输入框）：点击展开命令面板。<1024 收缩为 icon 钮。 */
.shell__searchbox {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  width: 240px;
  height: 32px;
  padding: 0 var(--space-3);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
}

.shell__searchbox:hover {
  border-color: var(--border-strong, var(--border-subtle));
}

.shell__searchbox:focus-visible {
  outline: 0;
  box-shadow: var(--focus-ring);
}

.shell__searchbox-text {
  font-size: var(--fs-ui);
}

.shell__searchbox .shell__search-kbd {
  margin-left: auto;
}

/* 位置导航行（header 第二行）：在滚动容器外天然不随滚，纯留白
   分区（无框线无底色）。无下内边距（2026-12-28 拍板清退）——
   面包屑与内容的间距由 content 的 48 上 padding 独自承担，
   叠加出 64 的宽间隙是独立行时期的遗留配套。 */
.shell__topbar-crumbs {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: 0 var(--space-12);
  font-size: var(--fs-ui);
  color: var(--text-secondary);
}

.shell__crumb-sep {
  color: var(--text-tertiary, var(--text-secondary));
}

.shell__crumb-current {
  color: var(--text-brand);
}
.shell__tools {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.shell__bell-wrap {
  position: relative;
  display: inline-flex;
}
.shell__unread {
  /* 定位归装配层；视觉（底/字色/圆角/字号）全交 UiCountBadge ——
     装配层不再自造计数样式 */
  position: absolute;
  top: -8px;
  right: -10px;
  pointer-events: none;
}
.shell__content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  /* 内边距收归壳层（2026-12-26 拍板：四边 48 = --space-12），页面
     根不再自带容器 padding；左右与 topbar 行同值齐左缘。 */
  padding: var(--space-12);
  /* 定位锚（双滚动条根治，2026-12-26 真机实锚）：框架 u-sr-only 是
     position:absolute（UiPagination「每页条数」等），本容器若为
     static，其包含块落到文档级、逃逸本容器裁剪，静态位置把文档
     撑出根级滚动条 = 与内容区滚动条并存的双滚动条。relative 让
     本容器成为 absolute 后代的包含块，裁剪闭合。 */
  position: relative;
  /* 排宽：container-type 写在滚动容器上，容器查询靠它。侧栏展开/收起
     改写的是内容区宽（容器），不是视口，所以用容器查询而不是媒体查询。
     ⚠️ 2026-12-24 维护者裁定：撤掉 max-width + margin-inline auto
     —— admin 是操作面不是阅读面，表格列数随业务增长，限宽的反代价
     随列数线性涨。对账单 / 表单等自约束内容已在页面级管自己的宽度，
     不依赖壳层限宽。框架令牌 --content-max 保留（非 admin 消费方可用）。 */
  container-type: inline-size;
}
/* 平台落款块（裁定四）：侧栏底部固定区。mark = 方形反色版
   currentColor——用 mask 不用 <img>：外链 SVG 的 currentColor 不继承
   页面 CSS（<img> 引入恒为黑），mask 让形状吃 background-color，
   颜色随块内文字色走，深浅一份素材。mini 收敛归坑位（方案乙拍板）：
   wrapper 自收 32 盒，本侧零 mini 规则；完整串在 title tooltip。
   #foot 插槽自 v3.16.0 起生效。 */
.shell__brand-foot {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  min-width: 0;
  height: var(--space-12);
  padding: var(--space-2);
  border-radius: var(--radius-md);
  overflow: hidden;
  color: var(--text-sidebar);
  font-size: var(--fs-ui);
  text-decoration: none;
}
.shell__brand-foot:hover { color: var(--text-sidebar-strong); }
/* mark 尺寸让权约定类 .side-nav__foot-mark（full 32 归本侧、mini 24 归
   框架单一实现）——本侧不写 width/height（层序教训同 demo 侧）。 */
.shell__brand-foot-mark {
  width: 32px;
  height: 32px;
  flex: none;
  background-color: currentColor;
  -webkit-mask: url("/QingLuan-logo-square-inverse.svg") center / contain no-repeat;
  mask: url("/QingLuan-logo-square-inverse.svg") center / contain no-repeat;
}
.shell__brand-foot-col {
  display: grid;
  flex: 1;
  min-width: 0;
}
.shell__brand-foot-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.shell__brand-foot-ver {
  color: var(--text-sidebar-faint);
  font-size: var(--fs-sm);
}
@media (max-width: 639.98px) {
  .shell__content {
    padding: var(--space-3) var(--space-4) var(--space-5);
  }
  /* 窄屏三段同缩：topbar 行与面包屑行左右跟 content 对齐（原 32
     与 12/16 的错位是存量不一致，一并收敛） */
  .shell__topbar-row,
  .shell__topbar-crumbs {
    padding-left: var(--space-4);
    padding-right: var(--space-4);
  }
}

/* ---------- 命令面板触发钮（⌘K）----------
   伪输入框形态（shell__searchbox）：kbd 小样右置。 */
.shell__search-kbd {
  padding: 3px 4px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  color: var(--text-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10px;
  line-height: 1;
}

/* <1024：占位文字与 kbd 藏起，收缩为 icon 钮 */
@media (max-width: 1023.98px) {
  .shell__searchbox {
    width: 32px;
    justify-content: center;
    padding: 0;
  }

  .shell__searchbox-text,
  .shell__searchbox .shell__search-kbd {
    display: none;
  }
}
</style>
