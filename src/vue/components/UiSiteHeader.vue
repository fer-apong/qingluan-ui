<template>
  <header
    class="site-header"
    :class="{
      'site-header--overlay': overlay,
      'u-sticky': sticky && layout === 'single',
    }"
  >
    <!-- 三层式：工具条 -->
    <div v-if="$slots.utility" class="site-header__utility">
      <div class="container">
        <slot name="utility" />
      </div>
    </div>

    <!-- 品牌行：单行式时与主导航同一行，两/三层式时独立一行 -->
    <div :class="layout === 'single' ? '' : 'container'">
      <div :class="layout === 'single' ? 'container site-header__inner' : 'site-header__brand-row'">
        <a class="site-header__logo" :href="home">
          <slot name="logo">{{ brand || "品牌" }}</slot>
        </a>

        <!-- 单行式：导航嵌在品牌行里 -->
        <nav
          v-if="layout === 'single'"
          class="site-nav"
          :class="{ 'site-nav--docs': navVariant === 'docs' }"
          :aria-label="navLabel"
        >
          <slot name="nav">
            <a
              v-for="link in links"
              :key="link.href"
              class="site-nav__link"
              :class="{ 'is-active': link.href === activeHref }"
              :href="link.href"
              :aria-current="link.href === activeHref ? 'page' : undefined"
            >{{ link.label }}</a>
          </slot>
        </nav>

        <div class="site-header__actions">
          <slot name="actions" />
        </div>
      </div>
    </div>

    <!-- 两/三层式：导航独立成行，可吸顶 -->
    <div v-if="layout !== 'single'" class="site-header__nav" :class="{ 'u-sticky': stickyNav }">
      <div class="container">
        <nav
          class="site-nav"
          :class="{ 'site-nav--docs': navVariant === 'docs' }"
          :aria-label="navLabel"
        >
          <slot name="nav">
            <a
              v-for="link in links"
              :key="link.href"
              class="site-nav__link"
              :class="{ 'is-active': link.href === activeHref }"
              :href="link.href"
              :aria-current="link.href === activeHref ? 'page' : undefined"
            >{{ link.label }}</a>
          </slot>
        </nav>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
/* ============================================================
   UiSiteHeader —— 产品级页头
   ─────────────────────────────────────────────────────────
   三种形态见 layout 规范 §09：
     single  单行式（主导航 ≤6 项）
     two     两行式（需要搜索行，或主导航 7–8 项）
     three   三层式（公司类栏目多 / 多语言 / 集团站）

   导航默认由 links 数据渲染，链接结构固定为 .site-nav__link。
   #nav 插槽整段替换它 —— 需要下拉菜单等自定义结构时用插槽，
   但要自己保证 .site-nav 的直接子元素是链接，否则导航会散架。

   页头本身用 position: relative（不用 fixed）——
   需求是「页头随页面滚走、只留主导航吸顶」。
   stickyNav 打开时，主导航行用 u-sticky 单独吸顶。

   ⚠️ 窄屏收起阈值不要凭感觉设：
      阈值 = 品牌行内容宽 + 主导航项宽 + 两侧留白，
      按实际测量结果设，留 10–20px 余量。
   ============================================================ */

export interface SiteNavLink {
  /** 链接地址 */
  href: string;
  /** 链接文字 */
  label: string;
}

withDefaults(
  defineProps<{
    /** 形态，默认单行式 */
    layout?: "single" | "two" | "three";
    /** 品牌名。不传时显示「品牌」，也可以整个换成 #logo 插槽 */
    brand?: string;
    /** logo 的链接地址 */
    home?: string;
    /** 主导航项。传了就由组件渲染，也可以用 #nav 插槽整段替换 */
    links?: SiteNavLink[];
    /** 当前页的地址，与某项 href 相同则高亮该项 */
    activeHref?: string;
    /** 页头是否浮在 hero 上（玻璃效果） */
    overlay?: boolean;
    /** 主导航是否吸顶（两/三层式时给导航行加） */
    stickyNav?: boolean;
    /** 整个页头是否吸顶（单行式时用） */
    sticky?: boolean;
    /** 导航变体：docs 为横向滚动的文档目录 */
    navVariant?: "default" | "docs";
    /** 导航的可访问名称 */
    navLabel?: string;
  }>(),
  {
    layout: "single",
    brand: "",
    home: "/",
    links: () => [],
    activeHref: "",
    overlay: false,
    stickyNav: false,
    sticky: false,
    navVariant: "default",
    navLabel: "主导航",
  },
);
</script>
