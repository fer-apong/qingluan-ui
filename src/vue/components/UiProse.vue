<template>
  <div class="prose" :class="{ 'prose--narrow': narrow }">
    <slot />
  </div>
</template>

<script setup lang="ts">
/* ============================================================
   UiProse —— 长文本排版容器
   ─────────────────────────────────────────────────────────
   帮助中心、博客、后台说明页用。样式在 components-structure.css
   的 .prose 里，这个组件只负责包一层并暴露宽度开关。

   为什么单独做组件而不是只给类名：
   这层容器要在 SSR 下正常工作、也要能被 tree-shake，
   而且将来可能加「自动给标题生成锚点」这类能力。

   ⚠️ 不要在 .prose 里放应用布局（栅格、卡片组）。
      它管的是「文章正文」，一旦塞进布局，行宽约束就失效了。
   ============================================================ */

withDefaults(
  defineProps<{
    /** 窄版（默认 720px）；false 时用容器的全宽 */
    narrow?: boolean;
  }>(),
  { narrow: true },
);
</script>
