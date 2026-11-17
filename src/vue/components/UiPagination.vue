<template>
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

    <!-- 每页条数。放在页码之后：它是「这一页显示多少」，
         属于页码的补充，而不是独立的一组控件。 -->
    <label v-if="pageSizes.length" class="pagination__size">
      <span class="u-sr-only">{{ t("pagination.perPage") }}</span>
      <select
        class="select pagination__select"
        :value="pageSize"
        @change="onSizeChange"
      >
        <option v-for="size in pageSizes" :key="size" :value="size">
          {{ t("pagination.perPageOption", { n: size }) }}
        </option>
      </select>
    </label>

    <!-- 跳至第 N 页。
         ⚠️ 只在回车或失焦时跳 —— 边打字边跳会让「输入 12」的过程中
            先跳到第 1 页。
         ⚠️ 空值与越界都退回当前页，不报错也不跳 1（见 commitJump）。 -->
    <div v-if="showJump" class="pagination__jump">
      <label class="pagination__jump-label" :for="jumpId">
        {{ t("pagination.jumpTo") }}
      </label>
      <input
        :id="jumpId"
        v-model="jumpText"
        class="input pagination__jump-input"
        type="text"
        inputmode="numeric"
        :aria-label="t('pagination.jumpTo')"
        @keydown.enter.prevent="commitJump"
        @blur="commitJump"
      >
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed, ref, useId } from "vue";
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
    /**
     * 可选：每页条数。传了才渲染选择器，不传就一个都没有。
     * ⚠️ 空数组是默认值 —— 不要给它一个「常用档位」的默认值：
     *    那会让所有分页都长出一个下拉框，而多数页面没有这个需求。
     */
    pageSizes?: number[];
    /** 受控的每页条数（配 `v-model:page-size`）。不传时取 pageSizes 第一项 */
    pageSize?: number;
    /** 显示「跳至第 N 页」输入框 */
    showJump?: boolean;
  }>(),
  { label: "", pageSizes: () => [], pageSize: undefined, showJump: false },
);

const emit = defineEmits<{
  "update:page": [page: number];
  /** 每页条数变了。⚠️ 同时会把页码重置到第 1 页 —— 换了页大小还停在
      第 7 页，读者看到的是「换了个完全不同的位置」，那是个坑。 */
  "update:pageSize": [size: number];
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

/* ---------- 每页条数 ---------- */

const pageSize = computed(() => props.pageSize ?? props.pageSizes[0] ?? 0);

function onSizeChange(event: Event): void {
  const size = Number((event.target as HTMLSelectElement).value);
  if (!size || size === pageSize.value) return;
  emit("update:pageSize", size);
  /* 换页大小同时回第 1 页 —— 否则读者会停在「第 7 页」上，
     而那一页现在装的是完全不同的数据。 */
  if (current.value !== 1) emit("update:page", 1);
}

/* ---------- 跳至第 N 页 ---------- */

const jumpId = useId();
const jumpText = ref("");

const showJump = computed(() => props.showJump);

/**
 * 提交跳页。
 *
 * ⚠️ 三种输入都要处理，且**都不报错**：
 *   空值 / 非数字  → 不动，把输入框清空（读者改主意了，不该被惩罚）
 *   越界          → 钳到 1..pageCount（输入 999 时跳到最后一页比报错有用）
 *   当前页        → 不动
 * 直接报错或静默跳到第 1 页，都会让读者以为自己输错了。
 */
function commitJump(): void {
  const raw = jumpText.value.trim();
  jumpText.value = "";
  if (!raw) return;
  const n = Number(raw);
  if (!Number.isFinite(n)) return;
  go(Math.trunc(n));
}
</script>
