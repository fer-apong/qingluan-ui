<template>
  <div class="page-head" :class="{ 'page-head--compact': compact }">
    <div class="container">
      <h1 class="page-head__title">
        <slot>{{ title }}</slot>
      </h1>
      <p v-if="lead || $slots.lead" class="page-head__lead">
        <slot name="lead">{{ lead }}</slot>
      </p>
      <div v-if="$slots.meta" class="page-head__meta">
        <slot name="meta" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/* ============================================================
   UiPageHead —— 页面标题区
   ─────────────────────────────────────────────────────────
   ⚠️ 与 UiSiteHeader 不是一回事：
        site-header  全站顶部（logo + 导航），每页相同
        page-head    这一页的标题区，每页不同

   标题只用 h1，一页一个。字号走 --fs-h1（44px），
   窄屏自动降一档到 --fs-h2。
   ============================================================ */

withDefaults(
  defineProps<{
    /** 标题文字；也可用默认插槽 */
    title?: string;
    /** 导语；也可用 #lead 插槽 */
    lead?: string;
    /** 紧凑模式：上方留白减半，用于内页 */
    compact?: boolean;
  }>(),
  { title: "", lead: "", compact: false },
);
</script>
