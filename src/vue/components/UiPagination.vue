<template>
  <!-- totalPages < 2 时整个不渲染：只有一页的分页是噪声。
       ⚠️ 判断用 pageCount（钳到 ≥1 之后的值），
          它同时也是页码序列与边界禁用用的那个数 —— 三处必须同源，
          否则会出现「导航不渲染但按钮按原始 totalPages 算」这类错位。 -->
  <nav v-if="pageCount > 1" class="pagination" :aria-label="label || t('pagination.nav')">
    <button
      class="pagination__item"
      type="button"
      :disabled="current <= 1"
      :aria-label="t('pagination.prev')"
      @click="go(current - 1)"
    >
      <UiIcon name="chevron-left" :size="16" />
    </button>

    <template v-for="(item, index) in pageList" :key="`${item}-${index}`">
      <span v-if="item === '...'" class="pagination__ellipsis" aria-hidden="true">…</span>
      <button
        v-else
        class="pagination__item"
        type="button"
        :aria-current="item === current ? 'page' : undefined"
        :aria-label="t('pagination.page', { page: item })"
        @click="go(item)"
      >{{ item }}</button>
    </template>

    <button
      class="pagination__item"
      type="button"
      :disabled="current >= pageCount"
      :aria-label="t('pagination.next')"
      @click="go(current + 1)"
    >
      <UiIcon name="chevron-right" :size="16" />
    </button>
  </nav>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useUiLocale } from "../i18n";
import UiIcon from "./UiIcon.vue";

const { t } = useUiLocale();

/* ============================================================
   UiPagination —— 分页
   ─────────────────────────────────────────────────────────
   页码用「首尾 + 当前 ±1 + 省略号」策略，最多显示 7 个位置。
   中间页数再多也不会把整行撑爆。

   无障碍：
     · <nav aria-label="分页"> 让读屏知道这是一组分页控件
     · 当前页 aria-current="page"
     · 每个按钮都有 aria-label（「第 3 页」「上一页」），
       不依赖视觉上的数字
     · 首尾页禁用而不是隐藏 —— 位置稳定，用户不会找不到

   ⚠️ 不要用 <ul> + <li> 包按钮：读屏会念「列表，7 项」，
      而分页本身不是内容列表。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 当前页（从 1 开始） */
    page: number;
    /** 总页数 */
    totalPages: number;
    /** 导航的可访问名称。不传时取语言包的「分页」 */
    label?: string;
  }>(),
  { label: "" },
);

const emit = defineEmits<{
  "update:page": [page: number];
}>();

/* ---------- 实际总页数：至少 1 页 ----------
   totalPages 传 0 或负数时按 1 处理。这一个值同时用于：
     · 是否渲染整个导航
     · 页码序列的长度
     · 「下一页」的禁用判断
   三处各算一次 Math.max(1, ...) 迟早会漂移，所以只算一次。 */
const pageCount = computed(() => Math.max(1, props.totalPages));

/* 当前页钳到 1..pageCount。
   ⚠️ 受控组件里 page 可能越界（父级把 totalPages 改小了、URL 里的
      旧页码等）。不钳的话 aria-current 一个都匹配不上 —— 读屏听不到
      「当前在第几页」，视觉上也是所有页码都没高亮。 */
const current = computed(() => Math.min(Math.max(1, props.page), pageCount.value));

/** 生成页码序列：首尾固定，当前页前后各留一个，其余折叠 */
const pageList = computed<(number | "...")[]>(() => {
  const total = pageCount.value;

  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages: (number | "...")[] = [1];
  const start = Math.max(2, current.value - 1);
  const end = Math.min(total - 1, current.value + 1);

  if (start > 2) pages.push("...");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push("...");

  pages.push(total);
  return pages;
});

function go(next: number): void {
  const target = Math.min(Math.max(1, next), pageCount.value);
  if (target === current.value) return;
  emit("update:page", target);
}
</script>
