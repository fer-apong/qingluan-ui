<template>
  <div class="page-head" :class="{ 'page-head--compact': compact, 'page-head--dense': dense }">
    <!-- fluid：不渲染内层 .container。给「已经在一个有内边距的容器里」
         的场景用（SPA 应用壳、文档正文列）。默认 false 保持原有行为 ——
         直接放在 body 下时才需要容器来限宽居中。 -->
    <div :class="{ container: !fluid }">
      <div class="page-head__row">
        <div class="page-head__main">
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
        <!-- 页面主动作与标题/导语同行右对齐（shadcn-admin 对齐）：
             后台列表页的动作独占一行是纯空耗。无插槽时整行退化为
             普通块，文档站零回归。 -->
        <div v-if="$slots.actions" class="page-head__actions">
          <slot name="actions" />
        </div>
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

   ⚠️ 组件默认自带一层 .container。把它放进已经有内边距的容器里
      （应用壳、文档正文列）会多缩进一次 —— 那时传 fluid。
   ============================================================ */

withDefaults(
  defineProps<{
    /** 标题文字；也可用默认插槽 */
    title?: string;
    /** 导语；也可用 #lead 插槽 */
    lead?: string;
    /** 紧凑模式：上方留白减半，用于内页 */
    compact?: boolean;
    /**
     * 密集档：标题降一档（--fs-h3）+ 上方留白压平。给**常驻顶栏的
     * 后台外壳**用 —— 顶栏面包屑已承担页名，大标题只做正文的锚点，
     * 44px 的显示级规格在密集场景会把首屏顶下去一半。
     */
    dense?: boolean;
    /** 不渲染内层容器：用于已经在容器里的场景 */
    fluid?: boolean;
  }>(),
  { title: "", lead: "", compact: false, dense: false, fluid: false },
);
</script>
