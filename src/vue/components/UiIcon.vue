<template>
  <svg
    v-if="!brand"
    class="icon"
    :class="[`icon--${size}`, { 'icon--filled': filled }]"
    :aria-hidden="label ? undefined : 'true'"
    :role="label ? 'img' : undefined"
    :aria-label="label || undefined"
    :style="strokeWidth ? { strokeWidth: String(strokeWidth) } : undefined"
  >
    <use :href="`${spriteBase}/tabler.svg#i-${name}`" />
  </svg>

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
  >
    <use :href="`${spriteBase}/brands.svg#i-brand-${name}`" />
  </svg>
</template>

<script setup lang="ts">
import { useIconSprite } from "../composables/useIconSprite";

/* ============================================================
   UiIcon —— 图标
   ─────────────────────────────────────────────────────────
   两套 sprite，由 brand 属性自动切换：
     tabler.svg   界面图标，329 个，线性描边（MIT）
     brands.svg   品牌 logo，71 个，单色填充（CC0）

   路径通过 provideIconSprite() 在应用根组件设定一次，
   不传则回退 '/icons'。

   命名对照见 src/icons/manifest.json，或跑：
     node scripts/build-icons.mjs --list=lock

   SSR：纯渲染，无浏览器 API。
   ============================================================ */

withDefaults(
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

const spriteBase = useIconSprite();
</script>
