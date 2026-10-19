<template>
  <component :is="as" class="u-sr-only">
    <slot />
  </component>
</template>

<script setup lang="ts">
/* ============================================================
   仅屏幕阅读器可见
   ─────────────────────────────────────────────────────────
   用于给图标按钮、跳转链接等补充可访问名称。

   ⚠️ 不要用它隐藏「本来就不该读」的内容 —— 那是 aria-hidden。
   两者的区别：
     u-sr-only   内容仍然朗读，只是视觉上不显示
     aria-hidden 内容完全不朗读

   SSR：无任何浏览器 API，setup 顶层不做副作用，天然安全。
   ============================================================ */

withDefaults(
  defineProps<{
    /** 渲染成什么标签。默认 span；需要块级语义时传 div。 */
    as?: string;
  }>(),
  { as: "span" },
);
</script>
