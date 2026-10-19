<template>
  <header
    class="site-header"
    :class="{ 'site-header--overlay': overlay, 'u-sticky': sticky && layout === 'single' }"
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
        <a class="site-header__logo" href="/">
          <slot name="logo">品牌</slot>
        </a>

        <!-- 单行式：导航嵌在品牌行里 -->
        <nav
          v-if="layout === 'single'"
          class="site-nav"
          :class="{ 'site-nav--docs': navVariant === 'docs' }"
          :aria-label="navLabel"
        >
          <slot name="nav" />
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
          <slot name="nav" />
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

   页头本身用 position: relative（不用 fixed）——
   需求是「页头随页面滚走、只留主导航吸顶」。
   stickyNav 打开时，主导航行用 u-sticky 单独吸顶。

   ⚠️ 窄屏收起阈值不要凭感觉设：
      阈值 = 品牌行内容宽 + 主导航项宽 + 两侧留白，
      按实际测量结果设，留 10–20px 余量。
   ============================================================ */

withDefaults(
  defineProps<{
    /** 形态，默认单行式 */
    layout?: "single" | "two" | "three";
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
    overlay: false,
    stickyNav: false,
    sticky: false,
    navVariant: "default",
    navLabel: "主导航",
  },
);
</script>
