<template>
  <UiSiteFooter
    ref="footerEl"
    home="index.html"
    :copyright="copyright"
    :nav-label="t('footer.nav')"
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
import { computed, onMounted, onUnmounted, ref, type ComponentPublicInstance } from "vue";
import { UiSiteFooter } from "@/vue";
import { VERSION } from "./site";
import { useSiteT } from "./site-i18n";

/* ============================================================
   规范站页脚
   ------------------------------------------------------------
   后台式结构：左侧导航顶天立地，页脚固定在视口底部不随内容滚动
   （维护者裁定），像一条常驻的状态栏。

   为什么只留一行：
     工具条与左侧导航已经承担了「去哪」的全部职责。原先页脚还铺了
     五栏链接，那是同一份导航数据的第二份展示 —— 新增页面时两处都要
     改，改漏一处就出现「侧栏有、页脚没有」。
     与「目录只有一份真相」是同一个判断。

   为什么不放品牌：
     品牌标记在左侧导航顶部，位置固定、始终可见。固定页脚与它同屏
     常驻，品牌再出现一次纯属重复。

   「回到顶部」也不在这里：它是随滚动出现的悬浮按钮，见 UiBackToTop。
   它的下缘由 docs.css 按 --docs-footer-h 垫高，不压在页脚上。

   版本号来自 site.ts，整站只保留这一处（工具条上的那份已移除）。
   ============================================================ */

const version = VERSION;

const { t } = useSiteT();

/* 年份在文档站外壳里算，不放进 UiSiteFooter ——
   组件库的硬规则是「渲染期禁用当前时间」，否则 SSR 水合会失配。
   文档站只在浏览器里挂载，没有这个问题。 */
const copyright = computed(
  () => `© ${new Date().getFullYear()} ${t("brand.name")} · MIT`,
);

/* ---------- 高度上报 ----------
   页脚固定后，正文列与回到顶部按钮都要按它的实际高度垫底。
   高度随换行 / 缩放变化（手机上版权一行可能折两行），写死会遮内容
   或留空隙 —— 用 ResizeObserver 把真实高度写到 <html> 的
   --docs-footer-h 上，docs.css 的垫底规则读它。 */
const footerEl = ref<ComponentPublicInstance | null>(null);
let ro: ResizeObserver | null = null;

onMounted(() => {
  /* 挂载点容器是 display:contents，组件根元素才是那条真实的页脚 */
  const el = footerEl.value?.$el as HTMLElement | undefined;
  if (!el || typeof ResizeObserver === "undefined") return;
  const set = () =>
    document.documentElement.style.setProperty("--docs-footer-h", `${el.offsetHeight}px`);
  set();
  ro = new ResizeObserver(set);
  ro.observe(el);
});
onUnmounted(() => {
  ro?.disconnect();
  ro = null;
});
</script>
