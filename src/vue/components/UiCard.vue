<template>
  <component
    :is="interactive ? 'a' : 'div'"
    class="card"
    :class="{
      'card--interactive': interactive,
      'card--flat': flat,
      'card--pad': !$slots.media && padded,
    }"
    :href="interactive ? href : undefined"
  >
    <div v-if="$slots.media" class="card__media">
      <slot name="media" />
    </div>

    <div :class="$slots.media || !padded ? 'card__body' : ''">
      <h3 v-if="title || $slots.title" class="card__title">
        <slot name="title">{{ title }}</slot>
      </h3>
      <p v-if="text || $slots.default" class="card__text">
        <slot>{{ text }}</slot>
      </p>
    </div>

    <div v-if="$slots.footer" class="card__foot">
      <slot name="footer" />
    </div>
  </component>
</template>

<script setup lang="ts">
/* ============================================================
   UiCard —— 内容卡片
   ─────────────────────────────────────────────────────────
   配方来自 surfaces 规范 §05：
     圆角 16 · 边框 1px #EDEDED · 内边距 24 · 默认无阴影

   hover 态去掉边框改用 shadow-card —— 不要在边框上再叠阴影。
   interactive 时渲染成 <a>，可点击；否则是 <div>。

   ⚠️ 不要用 <button> 做卡片：
      button 的 width:auto 是 fit-content，不是撑满，
      里面换成无固有宽度的内容时整格会塌掉。
   ============================================================ */

withDefaults(
  defineProps<{
    /** 标题文字；也可用 #title 插槽 */
    title?: string;
    /** 正文；也可用默认插槽 */
    text?: string;
    /** 是否可点击（渲染成 a） */
    interactive?: boolean;
    /** 可点击时的链接地址 */
    href?: string;
    /** 去掉边框与背景（用于嵌套） */
    flat?: boolean;
    /** 是否加内边距，默认 true；有 #media 时自动交给 card__body */
    padded?: boolean;
  }>(),
  { title: "", text: "", interactive: false, href: undefined, flat: false, padded: true },
);
</script>
