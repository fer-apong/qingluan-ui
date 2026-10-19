<template>
  <ul class="list" :class="{ 'list--divided': divided }">
    <li
      v-for="(item, index) in items"
      :key="item.id ?? index"
      class="list__item"
      :class="{ 'list__item--interactive': interactive }"
      :tabindex="interactive ? 0 : undefined"
      :role="interactive ? 'button' : undefined"
      @click="interactive ? emit('select', item, index) : undefined"
      @keydown.enter="interactive ? emit('select', item, index) : undefined"
      @keydown.space.prevent="interactive ? emit('select', item, index) : undefined"
    >
      <UiIcon
        v-if="item.icon"
        class="list__icon"
        :name="item.icon"
        :size="20"
      />

      <span class="list__body">
        <span class="list__title">{{ item.title }}</span>
        <span v-if="item.desc" class="list__desc">{{ item.desc }}</span>
      </span>

      <span v-if="item.meta" class="list__meta">{{ item.meta }}</span>
    </li>
  </ul>
</template>

<script setup lang="ts">
import UiIcon from "./UiIcon.vue";

/* ============================================================
   UiList —— 列表
   ─────────────────────────────────────────────────────────
   三部分：图标（可选）、主体（标题 + 说明）、右侧元信息。

   interactive 时整项可点击：
     · 加 role="button" 与 tabindex="0"
     · Enter / Space 都能触发（Space 要 preventDefault，
       否则页面会跟着滚）
     · 焦点可见由 .list__item 的 focus 样式处理

   ⚠️ 列表项不要用 <div> 包 <a> 再套整块点击 —— 会出现
      「链接只覆盖文字、点空白没反应」的问题。要整块可点就
      在 li 上处理，或者把 <a> 撑满（display:block）。
   ============================================================ */

export interface ListItem {
  /** 唯一标识，用于 key */
  id?: string | number;
  /** 标题 */
  title: string;
  /** 说明文字 */
  desc?: string;
  /** 左侧图标名 */
  icon?: string;
  /** 右侧元信息（时间、数量等） */
  meta?: string;
}

withDefaults(
  defineProps<{
    items: ListItem[];
    /** 是否显示分隔线 */
    divided?: boolean;
    /** 是否整项可点击 */
    interactive?: boolean;
  }>(),
  { divided: true, interactive: false },
);

const emit = defineEmits<{
  select: [item: ListItem, index: number];
}>();
</script>
