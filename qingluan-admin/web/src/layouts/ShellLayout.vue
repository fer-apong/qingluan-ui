<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { UiBadge, UiBrandPicker, UiDarkModeToggle, UiIcon, UiIconButton, UiSideNav } from "ui-standards";
import type { SideNavGroup, SideNavMode, SideNavItem } from "ui-standards";
import { api } from "@/api/client";
import { useAuthStore } from "@/stores/auth";

/**
 * 后台外壳——照「后台外壳」区块（DemoBlockShell）的装配骨架：
 * 壳根 100dvh 拿高度（grid 高度链配方：列 auto/minmax(0,1fr)、
 * 行 minmax(0,100%)）；侧栏全高交组件高度契约；顶栏 --topbar-h 与
 * 品牌区同高；内容区独立滚动；页脚压底。全部令牌取色，深浅模式自洽。
 *
 * v3.11.0 装配替换：铃铛未读换 UiBadge（语义四档 bg/text 配对，
 * 白字压 error-main 在小字号下不达 AA，框架的标签体系刻意不走那条）；
 * 内容区抄容器查询排宽配方（--content-max + 直接子级居中，侧栏
 * 展开/收起自动改写可用宽）。
 */
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

interface NavItem {
  id: string;
  label: string;
  path: string;
  permission: string | null;
  icon: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: "nav-dashboard", label: "工作台", path: "/dashboard", permission: null, icon: "dashboard" },
  { id: "nav-users", label: "用户管理", path: "/users", permission: "page:user", icon: "users" },
  { id: "nav-roles", label: "角色管理", path: "/roles", permission: "page:role", icon: "shield" },
  { id: "nav-messages", label: "站内信", path: "/messages", permission: null, icon: "mail" },
  { id: "nav-audit", label: "审计", path: "/audit", permission: "page:audit", icon: "history" },
  { id: "nav-settings", label: "系统设置", path: "/settings", permission: "page:settings", icon: "settings" },
];

/** id → 路径（navigate 事件不带跳转信息，跳转归装配层）。 */
const PATH_BY_ID: Record<string, string> = Object.fromEntries(
  NAV_ITEMS.map((item) => [item.id, item.path]),
);

const mode = ref<SideNavMode>("full");
const drawerOpen = ref(false);
const unread = ref(0);
/* 顶栏形态开关经侧栏 ref 调 toggleMode（响应式回写在组件内） */
const sideNavRef = ref<{ toggleMode: () => void } | null>(null);
let pollTimer: ReturnType<typeof setInterval> | null = null;

const groups = computed<SideNavGroup[]>(() => {
  const items: SideNavItem[] = NAV_ITEMS.filter((item) =>
    item.permission === null || auth.hasPermission(item.permission),
  ).map((item) => ({ id: item.id, label: item.label, icon: item.icon }));
  /* 分组照 Payload 惯例：独立项（工作台）裸放顶部不加组标题，
     集合（管理五项）才有分组标记——单项成组是失衡的。 */
  return [
    { id: "g-work", items: items.filter((i) => i.id === "nav-dashboard") },
    {
      id: "g-manage",
      title: "管理",
      items: items.filter((i) => i.id !== "nav-dashboard"),
    },
  ].filter((group) => group.items.length > 0);
});

const activeId = computed(() => {
  const matched = NAV_ITEMS.find((item) => route.path.startsWith(item.path));
  return matched?.id ?? "";
});

const crumb = computed(() => {
  const matched = NAV_ITEMS.find((item) => route.path.startsWith(item.path));
  return matched?.label ?? (route.meta.title as string | undefined) ?? "";
});

function onNavigate(item: SideNavItem) {
  // 菜单项不带 href（带 href 会渲染成 <a> 且组件不拦默认跳转 → 整页
  // 加载）。跳转归装配层：按 id 查路径，router.push 纯客户端换内容区。
  const target = PATH_BY_ID[item.id];
  if (target) {
    void router.push(target);
  }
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

async function logout() {
  await auth.logout();
  void router.push("/login");
}

onMounted(() => {
  void pollUnread();
  pollTimer = setInterval(() => {
    void pollUnread();
  }, 30_000);
});

onUnmounted(() => {
  if (pollTimer !== null) {
    clearInterval(pollTimer);
  }
});
</script>

<template>
  <div class="shell">
    <div class="shell__nav">
      <UiSideNav
        ref="sideNavRef"
        :groups="groups"
        :active-id="activeId"
        responsive
        :drawer-open="drawerOpen"
        :show-mode-toggle="false"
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
      </UiSideNav>
    </div>

    <div class="shell__main">
      <header class="shell__topbar">
        <!-- 形态开关常驻左段（Payload 布局）：宽档经侧栏 ref 调
             toggleMode（响应式回写在组件内），抽屉档换抽屉把手；
             侧栏内按钮关闭（show-mode-toggle=false），开关只此一处 -->
        <button
          v-if="mode === 'drawer'"
          type="button"
          class="icon-btn icon-btn--sm"
          aria-label="打开导航"
          @click="drawerOpen = true"
        >
          <UiIcon name="menu-2" :size="20" />
        </button>
        <button
          v-else
          type="button"
          class="icon-btn icon-btn--sm"
          :aria-label="mode === 'mini' ? '展开导航' : '收起导航'"
          @click="sideNavRef?.toggleMode()"
        >
          <UiIcon
            :name="mode === 'mini' ? 'layout-sidebar-left-expand' : 'layout-sidebar-left-collapse'"
            :size="20"
          />
        </button>
        <span class="shell__crumb">{{ crumb }}</span>
        <div class="shell__tools">
          <span class="shell__bell-wrap">
            <UiIconButton icon="bell" label="站内信" @click="router.push('/messages')" />
            <span v-if="unread > 0" class="shell__unread">
              <UiBadge tone="error" :text="unread > 99 ? '99+' : String(unread)" />
            </span>
          </span>
          <UiBrandPicker />
          <UiDarkModeToggle />
          <UiIconButton icon="user" label="个人中心" @click="router.push('/profile')" />
          <UiIconButton icon="logout" label="退出登录" @click="logout" />
        </div>
      </header>

      <div class="shell__content">
        <router-view />
      </div>

      <footer class="shell__footer">
        <span>青鸾Admin · {{ auth.me?.deptPath || "演示环境" }}</span>
        <span>v0.1.0</span>
      </footer>
    </div>
  </div>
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
/* 侧栏分组的呼吸感：分割线上下与导航常规节奏对齐（12px 对称）——
   线轻、间距齐，不抢行高。 */
.shell__nav :deep(.side-nav__group-sep) {
  margin-block: var(--space-3) var(--space-3);
}
.shell__nav :deep(.side-nav__group-sep + .side-nav__group) {
  margin-top: 0;
}
.shell__topbar {
  flex: none;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: var(--topbar-h);
  padding: 0 var(--space-4);
  border-bottom: 1px solid var(--border-subtle);
}
.shell__crumb {
  color: var(--text-secondary);
  font-size: var(--fs-ui);
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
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
  /* 定位归装配层；视觉（底/字色/圆角/字号）全交 UiBadge —— 
     装配层不再自造计数样式（v3.11.0 起用框架的标签体系） */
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
  padding: var(--space-4) var(--space-5) var(--space-6);
  /* 排宽约束照「后台外壳」区块的配方：container-type 写在滚动容器上，
     约束加给直接子级 —— 页头（fluid）与内容共享同一条居中后的左缘。
     侧栏展开/收起改写的是内容区宽（容器），不是视口，所以用容器查询
     而不是媒体查询；上限 --content-max 由框架令牌给出。 */
  container-type: inline-size;
}
.shell__content > * {
  max-width: var(--content-max);
  margin-inline: auto;
}
.shell__footer {
  flex: none;
  display: flex;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-3) var(--space-5);
  border-top: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  font-size: var(--fs-ui);
}
@media (max-width: 639.98px) {
  .shell__content {
    padding: var(--space-3) var(--space-4) var(--space-5);
  }
}
</style>
