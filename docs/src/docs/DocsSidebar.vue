<template>
  <!-- 三态与抽屉全由 UiSideNav 的 responsive 状态机管理
       （≥1024 full、640–1023 mini、<640 drawer，断点唯一真相在组件）。
       遮罩、Esc、点导航收抽屉、焦点圈闭与还原都是组件能力，
       这里只桥接两个跨实例的影子状态（见 shell-state）：
         drawerOpen   工具条把手写它，组件的关闭请求写回来
         sidenavMode  档位写到 <html data-sidebar-mode>，栅格列宽读它 -->
  <UiSideNav
    ref="sideNavRef"
    :groups="groups"
    :active-id="activeId"
    responsive
    storage-key="ui-docs-sidenav-mode"
    :drawer-open="drawerOpen"
    :brand="t('brand.name')"
    :label="t('nav.label')"
    :show-mode-toggle="!drawerOpen"
    @update:drawer-open="setDrawerOpen($event)"
    @update:mode="setSidenavMode($event)"
  >
    <!-- 品牌区放青鸾 logo：浅色主题用彩版，深色主题切反白版
         （两张 img 各带 aria，读屏只念第一张）。mini 窄条下靠
         max-width 自缩；不传 #brand-compact，回退用 #brand。 -->
    <template #brand>
      <img class="sidebar-logo" :src="logoNormal" :alt="t('brand.logoAlt')" />
      <img class="sidebar-logo sidebar-logo--inverse" :src="logoInverse" alt="" aria-hidden="true" />
    </template>
    <template #foot>
      <!-- 平台落款块（裁定四 dogfood）：mark + 名 + 版本，整块链接公开仓。
           链接单一配置点（REPO_URL）。mini 收敛归坑位（方案乙·修正机制）：
           本侧零 mini 规则，完整串在 title tooltip。 -->
      <a
        class="docs-sidebar__foot"
        :href="REPO_URL"
        target="_blank"
        rel="noopener noreferrer"
        :title="`${t('brand.name')} ${VERSION}`"
      >
        <span class="side-nav__foot-mark docs-sidebar__foot-mark" aria-hidden="true"></span>
        <span class="docs-sidebar__foot-col">
          <span class="docs-sidebar__foot-text">{{ t("brand.name") }}</span>
          <!-- VERSION 自带 v（检查器固化的格式），这里不得再加前缀 -->
          <span class="docs-sidebar__foot-ver">{{ VERSION }}</span>
        </span>
      </a>
    </template>
  </UiSideNav>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { UiSideNav } from "@/vue";
import { NAV_LINKS } from "./site";
import { COMPONENT_NAV } from "./component-nav";
import { VERSION } from "./site";
import logoNormal from "../../demo/qingluan-logo.svg";
import logoInverse from "../../demo/qingluan-logo-inverse.svg";

/* 平台落款链接（裁定四 dogfood）：单一配置点——演示站上线后改这一处。 */
const REPO_URL = "https://github.com/fer-apong/qingluan-ui";
import {
  currentFile,
  drawerOpen,
  setDrawerOpen,
  setSidenavMode,
} from "./shell-state";
import { componentEnLabel, siteKey, useSiteT } from "./site-i18n";

const { t, locale } = useSiteT();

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

   ⚠️ 形态与抽屉用 UiSideNav 的 responsive 状态机 —— 文档站是它的
      使用方，三态切换、遮罩、Esc、点导航收抽屉、焦点圈闭都是
      组件能力，不在这里重复实现。旧的私有实现（880 媒体查询 +
      Teleport 遮罩 + document 级 Esc 监听）已随迁移删除。

   ⚠️ 当前页来自 shell-state 的共享 ref，不靠 props：软导航只换右侧
      内容，侧栏实例不重建。props 只在挂载时传一次，切页后就过期了。

   ⚠️ 侧栏链接是 <a href>，跳转由 docs-nav.ts 全局拦截走软导航；
      组件的 navigate 事件这里不需要接（抽屉态的收抽屉由组件完成）。
   ============================================================ */

/** 分组边界用文件名划定。改导航顺序时这里同步改一次。 */
const GROUPS: Array<{ id: string; title: string; files: string[] }> = [
  { id: "start", title: "入门", files: ["index.html"] },
  {
    id: "basic",
    title: "基础",
    files: [
      "colors.html", "layout.html", "spacing.html", "typography.html", "typesetting.html",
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
    /* 英文模式下用 slug 派生的组件英文名；正文本轮不翻译，导航先跟上 */
    label: locale.value === "en" ? componentEnLabel(item.slug) : item.title,
    href: `${prefix.value}components/${item.slug}.html`,
  };
}

const groups = computed(() =>
  GROUPS.map((g) => ({
    id: g.id,
    title: t(siteKey(`group.${g.id}`)),
    items: NAV_LINKS.filter((link) => g.files.includes(link.file)).map((link) => {
      const base = {
        id: link.file,
        label: locale.value === "en" ? (link.labelEn ?? link.label) : link.label,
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
            label: t(siteKey(`cat.${cat.id}`)),
            children: cat.items.map(componentItem),
          })),
        };
      }

      return base;
    }),
  })).filter((g) => g.items.length > 0),
);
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
  /* 落款块的皮肤在 docs/docs.css（站点约定：文档站类名落中央表，
     SFC scoped 块检查器看不见——四类无 home 的走查就是这么抓的）。 */
}
</style>
