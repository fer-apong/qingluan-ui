<template>
  <svg
    v-if="!brand"
    class="icon"
    :class="[`icon--${size}`, { 'icon--filled': filled }]"
    :aria-hidden="label ? undefined : 'true'"
    :role="label ? 'img' : undefined"
    :aria-label="label || undefined"
    :style="strokeWidth ? { strokeWidth: String(strokeWidth) } : undefined"
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
    v-html="markup"
  />

  <!-- 品牌 logo 是填充路径，必须走另一套渲染：
       Tabler 全是 stroke 描边，Simple Icons 全是 fill 填充。
       给填充路径套 stroke-width 会描出一圈多余的边。 -->
  <svg
    v-else
    class="icon icon--filled"
    :class="`icon--${size}`"
    :aria-hidden="label ? undefined : 'true'"
    :role="label ? 'img' : undefined"
    :aria-label="label || undefined"
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
    v-html="markup"
  />
</template>

<script setup lang="ts">
import { computed } from "vue";
import { getIconMarkup } from "../composables/useIconRegistry";

/* ============================================================
   UiIcon —— 图标
   ─────────────────────────────────────────────────────────
   图标数据来自 src/icons/data.generated.ts，由
   scripts/build-icon-data.mjs 从两套 sprite 生成。

   ⚠️ 为什么把符号内容直接渲染进 DOM，而不是 <use href="…#id">：
      · 库构建时资源被内联成 data URI，而 <use href="data:…#id">
        取不到 symbol —— 实测 bbox 恒为 0×0，图标静默消失
      · 跨文档 fragment 在部分浏览器上支持不稳定
      · <use> 要求使用方把 sprite 文件部署到某个可访问路径，
        组件就做不到「引进来就能用」
   内联渲染同时避开这三点，也不需要任何运行时配置或复制文件。

   代价是图标数据进了 JS 包（约 150 KB 原始），换来的是一条
   最重要的可用性保证：import 就能用。

   描边粗细由 CSS 控制（.icon 1.5 / .icon--48 1.25）：
   生成数据时已剥掉 sprite 里写死的 stroke-width，否则会压过 CSS。

   SSR：纯渲染，无浏览器 API。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 图标名：界面图标用 Tabler 名（'search'），品牌用 Simple Icons 名（'github'） */
    name: string;
    /** 尺寸，对应 .icon--16 / 20 / 24 / 32 / 48 */
    size?: 16 | 20 | 24 | 32 | 48;
    /** 是否品牌 logo（走填充渲染） */
    brand?: boolean;
    /** Tabler 的 filled 变体（实心） */
    filled?: boolean;
    /** 可访问名称。只有图标没有文字时必传，否则读屏软件会跳过 */
    label?: string;
    /** 自定义描边粗细。默认 1.5；48px 大图标建议 1.25 */
    strokeWidth?: number;
  }>(),
  { size: 20, brand: false, filled: false, label: "", strokeWidth: undefined },
);

const markup = computed(() => {
  /* 名字写错时返回空字符串：页面上是一个空位，不报错也不崩。
     「图标」页专门写了这条 —— 图标名写错不会报错，只是显示空白。 */
  return getIconMarkup(props.name, { brand: props.brand }) ?? "";
});
</script>
