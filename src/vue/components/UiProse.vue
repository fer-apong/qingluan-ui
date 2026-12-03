<template>
  <div
    ref="root"
    class="prose"
    :class="{ 'prose--narrow': narrow, 'prose--full': !narrow }"
  >
    <slot />
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUpdated, ref } from "vue";
import { highlightProse } from "../prose/highlight";

/* ============================================================
   UiProse —— 长文本排版容器
   ─────────────────────────────────────────────────────────
   帮助中心、博客、后台说明页用。样式在 prose.css 的 .prose 里，
   这个组件负责包一层、暴露宽度开关、给代码块上色。

   为什么单独做组件而不是只给类名：
   这层容器要在 SSR 下正常工作、也要能被 tree-shake，
   而代码高亮需要在挂载后操作 DOM —— 纯 CSS 做不到。

   ⚠️ 不要在 .prose 里放应用布局（栅格、卡片组）。
      它管的是「文章正文」，一旦塞进布局，行宽约束就失效了。

   ⚠️ narrow=false 必须显式加 .prose--full。
      基础样式 .prose 自带 max-width: 720px，只「不加 narrow 类」并不
      取消限宽 —— 实测传 narrow=false 后仍然是 720px，开关形同虚设。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 窄版（默认 720px）；false 时不限宽 */
    narrow?: boolean;
    /** 给 pre > code.language-xxx 上色。默认开；已自行高亮的代码块会被跳过 */
    highlight?: boolean;
  }>(),
  { narrow: true, highlight: true },
);

const root = ref<HTMLElement | null>(null);

function runHighlight(): void {
  if (!props.highlight || !root.value) return;
  highlightProse(root.value);
}

/* 挂载后一次；插槽内容变化后补一次（新出现的代码块也要上色）。
   highlightProse 幂等，重复调用不会二次包裹。 */
onMounted(runHighlight);
onUpdated(runHighlight);
</script>
