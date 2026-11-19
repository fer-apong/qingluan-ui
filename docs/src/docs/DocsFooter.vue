<template>
  <UiSiteFooter
    home="index.html"
    :copyright="copyright"
    nav-label="页脚"
    compact
  >
    <!-- 不传 #logo：品牌名与色块已经固定在左侧导航顶部，
         页脚再写一遍是同一信息的第二次出现。
         UiSiteFooter 的 compact 形态本来就允许没有品牌 ——
         不传 brand、也不写 #logo 时整块不渲染，版权自然落到左侧。 -->
    <template #meta>
      <span>{{ version }}</span>
    </template>
  </UiSiteFooter>
</template>

<script setup lang="ts">
import { UiSiteFooter } from "@/vue";
import { VERSION } from "./site";

/* ============================================================
   规范站页脚
   ------------------------------------------------------------
   后台式结构：左侧导航顶天立地，页脚只占右侧内容列的底部一条。

   为什么只留一行：
     工具条与左侧导航已经承担了「去哪」的全部职责。原先页脚还铺了
     五栏链接，那是同一份导航数据的第二份展示 —— 新增页面时两处都要
     改，改漏一处就出现「侧栏有、页脚没有」。
     与「目录只有一份真相」是同一个判断。

   为什么不放品牌：
     品牌标记在左侧导航顶部，位置固定、始终可见。页脚那一份需要用户
     滚到底才看得到，没有信息价值，只是占位。

   「回到顶部」也不在这里：它是随滚动出现的悬浮按钮，见 UiBackToTop。
   放在页脚等于要求用户先滚到底才能用，而它解决的就是「不想滚到底」。

   版本号仍来自 site.ts，与工具条同源。
   ============================================================ */

const version = VERSION;

/* 年份在文档站外壳里算，不放进 UiSiteFooter ——
   组件库的硬规则是「渲染期禁用当前时间」，否则 SSR 水合会失配。
   文档站只在浏览器里挂载，没有这个问题。 */
const copyright = `© ${new Date().getFullYear()} 通用 UI 规范 · 内部项目使用`;
</script>
