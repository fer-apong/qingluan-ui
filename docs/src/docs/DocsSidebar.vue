<template>
  <!-- 窄屏覆盖层：点遮罩关闭。
       ⚠️ 必须 Teleport 到 body。本组件的挂载点是 .docs-root__sidebar，
          它 position: fixed + width: 220px + overflow: hidden ——
          遮罩留在这里会被裁到 220px 宽：右侧区域视觉上没有变暗，
          点上去也不会关闭导航（实测 390 视口只画到 220）。
          挂到 body 后它按视口铺满，与侧栏的裁剪无关。 -->
  <Teleport to="body">
    <div
      v-if="sidebarIsOverlay"
      class="docs-overlay"
      aria-hidden="true"
      @click="closeSidebar"
    ></div>
  </Teleport>

  <UiSideNav
    ref="sideNavRef"
    :groups="groups"
    :active-id="activeId"
    :mode="sidebarMode"
    brand="通用 UI 规范"
    label="规范目录"
    show-mode-toggle
    @update:mode="setSidebarMode($event)"
    @navigate="onNavigate"
  >
    <!-- 品牌区放青鸾 logo：浅色主题用彩版，深色主题切反白版
         （两张 img 各带 aria，读屏只念第一张）。mini 窄条下靠
         max-width 自缩；不传 #brand-compact，回退用 #brand。 -->
    <template #brand>
      <img class="sidebar-logo" :src="logoNormal" alt="青鸾 QINGLUAN · 通用 UI 规范" />
      <img class="sidebar-logo sidebar-logo--inverse" :src="logoInverse" alt="" aria-hidden="true" />
    </template>
  </UiSideNav>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { UiSideNav } from "@/vue";
import { NAV_LINKS } from "./site";
import { COMPONENT_NAV } from "./component-nav";
import logoNormal from "../../demo/qingluan-logo.svg";
import logoInverse from "../../demo/qingluan-logo-inverse.svg";
import {
  closeSidebar,
  currentFile,
  setSidebarMode,
  sidebarIsOverlay,
  sidebarMode,
} from "./shell-state";

/* ============================================================
   规范站侧栏
   ------------------------------------------------------------
   v2 起导航从顶部横条移到左侧竖栏（后台式三栏布局）。
   数据仍来自 site.ts 的 NAV_LINKS —— 只是这里做视觉分组。

   ⚠️ 分组只是呈现，不是第二份导航数据：链接文字与图标来自 site.ts 的
      NAV_LINKS。但 **`files` 是白名单** —— NAV_LINKS 里不在任何一组的
      页面会被静默过滤掉，侧栏里看不到它，而构建、`check`、
      `check:overflow` 全部通过。所以新增页面要改三处：
      site.ts 的 NAV_LINKS、vite.config.ts 的 PAGES、这里的 GROUPS。
      `scripts/check-docs-nav.mjs` 守着三者一致，漏一处就失败。

   ⚠️ 用框架自己的 UiSideNav —— 文档站是它的第一个使用方，
      三态（full / mini / hidden）与分级展开都是组件能力，
      不在这里重复实现。

   ⚠️ 当前页来自 shell-state 的共享 ref，不靠 props：软导航只换右侧
      内容，侧栏实例不重建。props 只在挂载时传一次，切页后就过期了。
   ============================================================ */

/** 分组边界用文件名划定。改导航顺序时这里同步改一次。 */
const GROUPS: Array<{ id: string; title: string; files: string[] }> = [
  { id: "start", title: "入门", files: ["index.html"] },
  {
    id: "basic",
    title: "基础",
    files: [
      "colors.html", "layout.html", "typography.html", "typesetting.html",
      "surfaces.html", "icons.html",
      /* 图表紧挨着图标：它与图标同为「往页面里放外部资产」的规范页，
         而不是组件（本库不提供图表组件，那页讲选型与接入）。 */
      "charts.html",
    ],
  },
  { id: "system", title: "体系", files: ["theme.html", "dark.html"] },
  {
    id: "components",
    title: "组件",
    files: ["form.html", "components.html", "icon-picker.html", "classes.html"],
  },
  { id: "blocks", title: "区块", files: ["blocks.html", "block-form.html", "block-login.html", "block-list.html", "block-detail.html", "block-shell.html", "block-hero.html"] },
  { id: "guide", title: "指南", files: ["i18n.html", "images.html", "pages.html", "patterns.html"] },
];

/* 组件页按分类收进「组件」这一项的子级 —— 五十多个组件平铺会让侧栏失控。
   分组与顺序来自 component-nav.ts（由构建脚本生成）。

   ⚠️ 数量不要写死在这一句里：53 → 60 只是加页面，注释却不会跟着变，
      然后它就成了第二份过期真相。 */

const sideNavRef = ref<InstanceType<typeof UiSideNav> | null>(null);

/* 当前项滚进视野：侧栏加到几十项后，打开页面要先看到自己在哪 */
watch(
  currentFile,
  async () => {
    await nextTick();
    sideNavRef.value?.scrollActiveIntoView?.();
  },
  { immediate: true },
);

/* Esc 关闭覆盖层 */
function onKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape" && sidebarIsOverlay.value) closeSidebar();
}

onMounted(() => document.addEventListener("keydown", onKeydown));
onUnmounted(() => document.removeEventListener("keydown", onKeydown));

/* 当前页在 NAV_LINKS 里没有 id，用文件名当 id —— 与 activeId 对齐。
   组件页的 id 带 components/ 前缀，与子项 id 对齐。 */
const activeId = computed(() => currentFile.value);

/* 组件页在 docs/components/ 下，根页面在 docs/ 下 —— 相对路径不同。
   用当前页是否在子目录判断，不猜。软导航后这一项会跟着当前页重算，
   侧栏里的链接始终相对当前地址。 */
const inSubdir = computed(() => currentFile.value.includes("/"));
const prefix = computed(() => (inSubdir.value ? "../" : ""));

/* 表单组件单独归到「表单」这一项下 —— 它们和 form.html 讲的是同一件事：
   form.html 是形态演示，组件页是契约。挂在同一个父项下，读者不用在两个
   地方之间来回找。 */
const FORM_GROUP = COMPONENT_NAV.find((g) => g.id === "form");
const OTHER_GROUPS = COMPONENT_NAV.filter((g) => g.id !== "form");

function componentItem(item: { slug: string; title: string }) {
  return {
    id: `components/${item.slug}.html`,
    label: item.title,
    href: `${prefix.value}components/${item.slug}.html`,
  };
}

const groups = computed(() =>
  GROUPS.map((g) => ({
    id: g.id,
    title: g.title,
    items: NAV_LINKS.filter((link) => g.files.includes(link.file)).map((link) => {
      const base = {
        id: link.file,
        label: link.label,
        icon: link.icon,
        href: `${prefix.value}${link.file}`,
      };

      /* 表单：15 个表单组件平铺在「表单」下（一层，不再套分类） */
      if (link.file === "form.html") {
        return {
          ...base,
          children: (FORM_GROUP?.items ?? []).map(componentItem),
        };
      }

      /* 组件：其余组件按分类收成第二层 */
      if (link.file === "components.html") {
        return {
          ...base,
          children: OTHER_GROUPS.map((cat) => ({
            id: `cat-${cat.id}`,
            label: cat.title,
            children: cat.items.map(componentItem),
          })),
        };
      }

      return base;
    }),
  })).filter((g) => g.items.length > 0),
);

function onNavigate(item: { href?: string }): void {
  /* 跳转不在这里做：文档站所有内部链接由 docs-nav.ts 统一拦截，
     走「只换右侧内容」的软导航。

     ⚠️ 只有窄屏覆盖层才需要收起。宽屏下无条件 closeSidebar() 会把
        整条侧栏设成 hidden —— 点一次导航导航就没了，看起来像跳转把
        界面弄坏了（实测踩到）。 */
  if (item.href && sidebarIsOverlay.value) closeSidebar();
}
</script>

<style scoped>
@layer shell {
  /* 品牌区青鸾 logo：浅色彩版 / 深色反白版，随 html[data-theme] 切换。
     两张 img 各自带 aria，读屏只念第一张。max-width 兜 mini 窄条自缩。 */
  .sidebar-logo {
    display: block;
    max-width: 100%;
    height: 24px;
    width: auto;
  }
  .sidebar-logo--inverse {
    display: none;
  }
  /* :global 必须包住整个选择器——混合写法编译不出预期规则。
     深色有两半：显式 data-theme="dark"；跟随系统（属性被移除）
     时看 prefers-color-scheme——缺后者，系统深色下彩版字压深底
     （实测踩到）。显式浅色不受媒体查询影响，彩版不动。 */
  :global(html[data-theme="dark"] .sidebar-logo) {
    display: none;
  }
  :global(html[data-theme="dark"] .sidebar-logo--inverse) {
    display: block;
  }
  @media (prefers-color-scheme: dark) {
    :global(html:not([data-theme]) .sidebar-logo) {
      display: none;
    }
    :global(html:not([data-theme]) .sidebar-logo--inverse) {
      display: block;
    }
  }
}
</style>
