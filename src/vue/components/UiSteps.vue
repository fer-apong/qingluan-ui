<template>
  <ol class="steps" :aria-label="label">
    <li
      v-for="(item, index) in items"
      :key="item.id ?? index"
      class="steps__item"
      :class="{
        'steps__item--done': index < activeIndex,
        'steps__item--active': index === activeIndex,
      }"
      :aria-current="index === activeIndex ? 'step' : undefined"
    >
      <span class="steps__marker" aria-hidden="true">
        <UiIcon v-if="index < activeIndex" name="check" :size="16" />
        <template v-else>{{ index + 1 }}</template>
      </span>
      <span class="steps__label">{{ item.label }}</span>
    </li>
  </ol>
</template>

<script setup lang="ts">
import { computed } from "vue";
import UiIcon from "./UiIcon.vue";

/* ============================================================
   UiSteps —— 步骤条
   ─────────────────────────────────────────────────────────
   展示流程进度。已完成步骤显示对勾，当前步骤高亮，未开始显示序号。

   无障碍：
     · 用 <ol> 表达顺序
     · 当前项带 aria-current="step"（读屏会念「当前步骤」）
     · 序号对读屏有意义，所以 marker 用 aria-hidden，
       顺序由 <ol> 本身表达 —— 避免念两遍「1、2、3」

   ⚠️ 步骤条不是导航控件，默认不可点击。
      需要「点回上一步」时改用 Tabs 或带交互的流程组件。
   ============================================================ */

export interface StepItem {
  id?: string | number;
  label: string;
}

const props = withDefaults(
  defineProps<{
    items: StepItem[];
    /** 当前步骤索引（从 0 开始） */
    active?: number;
    /** 步骤条的可访问名称 */
    label?: string;
  }>(),
  { active: 0, label: "步骤" },
);

const activeIndex = computed(() => Math.max(0, Math.min(props.active, props.items.length - 1)));
</script>
