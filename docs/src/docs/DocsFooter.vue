<template>
  <UiSiteFooter
    home="index.html"
    :tagline="tagline"
    :copyright="copyright"
    nav-label="页脚导航"
  >
    <template #logo>
      <span class="docs-brand-mark" aria-hidden="true"></span>
      <span class="docs-brand-text">通用 UI 规范</span>
    </template>

    <!-- 桌面是五等分栅格；手机端容器转 flex，子项用 .col 等分 ——
         标签精简到 2–4 字后，最长的「组件契约」56px，五等分在
         360px 视口仍有富余，不需要再按内容宽排。 -->
    <div
      v-for="group in groups"
      :key="group.title"
      class="col site-footer__col"
    >
      <!-- 用 role="heading" 而不是 <h2>：
           使用方的全局 h2 规则（未分层）会压过分层内的组件样式，
           标题会被撑成正文标题的字号。这里保留读屏语义，
           视觉完全由 .site-footer__heading 决定。 -->
      <p class="site-footer__heading" role="heading" aria-level="2">{{ group.title }}</p>
      <a
        v-for="link in group.links"
        :key="link.file"
        class="site-footer__link"
        :href="link.file"
      >{{ link.label }}</a>
    </div>

    <template #meta>
      <span>{{ version }}</span>
      <!-- href="#" 回到本文档顶部；不要写 index.html#，那会跳到首页。 -->
      <a class="site-footer__link site-footer__link--inline" href="#">回到顶部</a>
    </template>
  </UiSiteFooter>
</template>

<script setup lang="ts">
import { UiSiteFooter } from "@/vue";
import { FOOTER_GROUPS, VERSION } from "./site";

/* ============================================================
   规范站页脚
   ─────────────────────────────────────────────────────────
   链接与版本号来自 ./site.ts —— 与页头同源。
   页脚不再各页复制一份，新增页面时只改数据文件。

   底栏右侧放「版本 + 回到顶部」：
   页脚是一次性信息区，用户滚到这里通常是想确认版本，
   或者回到顶部重新导航。授权说明在「下载」页的「入口」栏已有入口，
   底栏不重复列。
   ============================================================ */

const groups = FOOTER_GROUPS;
const version = VERSION;

const tagline = "跨项目复用的视觉与交互基准。主色可配，规则不变。";

/* 年份在文档站外壳里算，不放进 UiSiteFooter ——
   组件库的硬规则是「渲染期禁用当前时间」，否则 SSR 水合会失配。
   文档站只在浏览器里挂载，没有这个问题。 */
const copyright = `© ${new Date().getFullYear()} 通用 UI 规范 · 内部项目使用`;
</script>
