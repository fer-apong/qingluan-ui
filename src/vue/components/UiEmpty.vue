<template>
  <div class="empty">
    <slot name="icon">
      <UiIcon v-if="icon" :name="icon" :size="32" />
    </slot>

    <component :is="titleTag" v-if="title && !$slots.title" class="empty__title">
      {{ title }}
    </component>
    <component :is="titleTag" v-else-if="$slots.title" class="empty__title">
      <slot name="title" />
    </component>

    <p v-if="desc && !$slots.desc" class="empty__desc">{{ desc }}</p>
    <div v-else-if="$slots.desc" class="empty__desc">
      <slot name="desc" />
    </div>

    <div v-if="$slots.action" class="empty__action">
      <slot name="action" />
    </div>
  </div>
</template>

<script setup lang="ts">
import UiIcon from "./UiIcon.vue";

/* ============================================================
   UiEmpty —— 空状态
   ─────────────────────────────────────────────────────────
   「没有数据」不是一个该让用户困惑的状态，要说清三件事：
     1. 发生了什么（标题）
     2. 为什么（说明）
     3. 现在能做什么（操作按钮）

   只写「暂无数据」是偷懒 —— 用户不知道是没权限、加载失败、
   还是真的没有。

   ⚠️ 图标不要单独表达状态：旁边必须有文字。

   ⚠️ 标题与说明分两种标签：属性用 <p>，插槽用 <div>。
      <p> 的内容模型只允许行内元素；插槽里一旦放 <div> / <ul>，
      浏览器解析时会把它拆成「空 <p> + 块」，内容落到样式外面，
      SSR 水合也会失配。两者共用同一个类，视觉一致。
   ============================================================ */

withDefaults(
  defineProps<{
    /** 图标名（Tabler）；传 "" 不显示图标 */
    icon?: string;
    /** 标题。需要进入读屏的标题导航时，用 titleTag 指定层级 */
    title?: string;
    /** 说明 */
    desc?: string;
    /** 标题渲染成什么元素。空状态常处在页面中段，需要按所在层级选 h2–h6 */
    titleTag?: "p" | "h2" | "h3" | "h4" | "h5" | "h6";
  }>(),
  { icon: "list-search", title: "", desc: "", titleTag: "p" },
);
</script>

