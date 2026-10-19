<template>
  <div class="empty">
    <slot name="icon">
      <UiIcon v-if="icon" :name="icon" :size="32" />
    </slot>

    <p v-if="title || $slots.title" class="empty__title">
      <slot name="title">{{ title }}</slot>
    </p>

    <p v-if="desc || $slots.desc" class="empty__desc">
      <slot name="desc">{{ desc }}</slot>
    </p>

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
   ============================================================ */

withDefaults(
  defineProps<{
    /** 图标名（Tabler） */
    icon?: string;
    /** 标题 */
    title?: string;
    /** 说明 */
    desc?: string;
  }>(),
  { icon: "file-search", title: "", desc: "" },
);
</script>

