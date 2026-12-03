<template>
  <ol
    v-if="items.length > 0"
    class="steps"
    :class="{ 'steps--vertical': direction === 'vertical' }"
    :aria-label="label"
  >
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
      <span class="steps__label">{{ textOf(item) }}</span>
      <!-- 状态只给读屏：视觉上由对勾、高亮、序号表达，读屏拿不到这些差别。
           带前导顿号 —— 否则「填写资料已完成」会被连读成一个词。 -->
      <span class="u-sr-only">、{{ statusOf(index) }}</span>
    </li>
  </ol>
</template>

<script setup lang="ts">
import { computed } from "vue";
import UiIcon from "./UiIcon.vue";
import { useUiLocale } from "../i18n";

/* ============================================================
   UiSteps —— 步骤条
   ---------------------------------------------------------
   展示流程进度。已完成步骤显示对勾，当前步骤高亮，未开始显示序号。

   无障碍：
     · 用 <ol> 表达顺序
     · 当前项带 aria-current="step"
     · 每项再补一段仅读屏可见的状态（已完成 / 当前步骤 / 未开始）——
       对勾、高亮、序号这些视觉差别读屏拿不到；只靠 aria-current 时
       「已完成」与「未开始」在听感上完全一样
     · 序号对读屏有意义，所以 marker 用 aria-hidden，顺序由 <ol> 表达，
       避免念两遍「1、2、3」

   ⚠️ 步骤条不是导航控件，不可点击。
      需要「点第几步就看第几步的内容」时用 UiStepTabs。

   ⚠️ 显示文字的正式字段是 label，与 UiStepTabs / UiSideNav / UiTabs /
      UiSegmented 一致；title 是兼容名（组件页曾长期写成 title）。

   ⚠️ 空列表不渲染：一个没有步骤的 <ol> 只是给读屏的噪声。

   ⚠️ direction 只有 vertical 这一个变体，不设 horizontal ——
      default 就是横向，再造一个名字会让「不传」与「传 horizontal」
      变成两个语义相同的状态。
   ============================================================ */

export interface StepItem {
  id?: string | number;
  /** 步骤标题 */
  label?: string;
  /** 步骤标题（兼容名，等同 label；两者都给时 label 优先） */
  title?: string;
}

const props = withDefaults(
  defineProps<{
    items: StepItem[];
    /** 当前步骤索引（从 0 开始）。越界时钳到首项 / 末项 */
    active?: number;
    /** 步骤条的可访问名称 */
    label?: string;
    /**
     * 方向。
     *
     * `default` 横向（窄屏自动退化为紧凑堆叠、无连接线）；
     * `vertical` 真正的纵向 —— 序号在左、连接线在左、文字在右。
     *
     * ⚠️ 两者不是同一件事：`default` 的窄屏退化只是「堆起来」，
     *    没有纵向布局的线与对齐；`vertical` 在任何宽度下都是纵向。
     *    要做窄栏里的审批流，用 `vertical`。
     */
    direction?: "default" | "vertical";
  }>(),
  { active: 0, label: "步骤", direction: "default" },
);

const { t } = useUiLocale();

/* 越界时只钳显示，不改父级的值 */
const activeIndex = computed(() =>
  Math.max(0, Math.min(props.active, props.items.length - 1)),
);

function textOf(item: StepItem): string {
  return item.label ?? item.title ?? "";
}

function statusOf(index: number): string {
  if (index < activeIndex.value) return t("steps.done");
  if (index === activeIndex.value) return t("steps.current");
  return t("steps.pending");
}
</script>
