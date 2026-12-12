<template>
  <component
    :is="interactive ? 'a' : 'div'"
    class="card"
    :class="{
      'card--interactive': interactive,
      'card--flat': flat,
      'card--pad': !$slots.media && padded,
      'card--flush': !padded,
    }"
    :href="interactive ? href : undefined"
  >
    <div v-if="$slots.media" class="card__media">
      <slot name="media" />
    </div>

    <div :class="$slots.media || !padded ? 'card__body' : ''">
      <div v-if="hasHead" class="card__head">
        <div class="card__heading">
          <h3 v-if="title || $slots.title" class="card__title">
            <slot name="title">{{ title }}</slot>
          </h3>
          <p v-if="description || $slots.description" class="card__desc">
            <slot name="description">{{ description }}</slot>
          </p>
        </div>
        <div v-if="$slots.actions" class="card__actions">
          <slot name="actions" />
        </div>
      </div>
      <p v-if="text && !$slots.default" class="card__text">{{ text }}</p>
      <div v-else-if="$slots.default" class="card__text">
        <slot />
      </div>
    </div>

    <div v-if="$slots.footer" class="card__foot">
      <slot name="footer" />
    </div>
  </component>
</template>

<script setup lang="ts">
import { computed, useSlots } from "vue";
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

   ⚠️ interactive 必须有 href：没有 href 的 <a> 不可聚焦、也不会被读屏
      当成链接 —— 看起来能点，键盘用户却完全够不到。开发期给一条警告。

   ⚠️ 正文分两种标签：text 属性用 <p>，默认插槽用 <div>。
      <p> 的内容模型只允许行内元素；插槽里一旦放 <ul> / <div>，浏览器
      解析时会把它拆成「空 <p> + 块」，SSR 水合也会失配。
      两者共用 .card__text 类，视觉一致。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 标题文字；也可用 #title 插槽 */
    title?: string;
    /** 标题下的 muted 副题；也可用 #description 插槽。它与 #text /
        默认插槽的分工：description 是「这块是什么」的一句话说明，
        属于头部；正文走默认插槽 */
    description?: string;
    /** 正文；也可用默认插槽 */
    text?: string;
    /** 是否可点击（渲染成 a）。**必须同时传 href** */
    interactive?: boolean;
    /** 可点击时的链接地址 */
    href?: string;
    /** 去掉边框与背景（用于嵌套） */
    flat?: boolean;
    /**
     * 是否加内边距，默认 true。
     * 有 #media 时内边距会自动交给正文区（图片贴边）；
     * 传 false 则卡片、正文、底栏都不留内边距。
     */
    padded?: boolean;
  }>(),
  { title: "", description: "", text: "", interactive: false, href: undefined, flat: false, padded: true },
);

/* 头部区（标题 / 副题 / 动作区）三者缺一就不渲染包裹层，
   老用法（只有 title）的 DOM 与以前一致 */
const slots = useSlots();
const hasHead = computed(
  () =>
    Boolean(props.title) ||
    Boolean(slots.title) ||
    Boolean(props.description) ||
    Boolean(slots.description) ||
    Boolean(slots.actions),
);

if (props.interactive && !props.href) {
  console.warn(
    "[ui-standards] UiCard 传了 interactive 但没有 href：渲染出的 <a> 没有地址，" +
      "既不可聚焦也不会被读屏当成链接。要可点击请同时传 href；" +
      "只是想要悬停效果的话，用 flat 或外层自己加样式。",
  );
}
</script>
