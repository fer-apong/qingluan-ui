<template>
  <div
    class="skeleton"
    :style="{
      width: width,
      height: height,
      borderRadius: radius === 'pill' ? 'var(--radius-pill)' : radius ? `var(--radius-${radius})` : undefined,
    }"
    :aria-hidden="label ? undefined : 'true'"
    :role="label ? 'status' : undefined"
    :aria-label="label || undefined"
  />
</template>

<script setup lang="ts">
/* ============================================================
   UiSkeleton —— 骨架屏
   ─────────────────────────────────────────────────────────
   加载占位。形状要贴近真实内容：
     卡片就画卡片形状，别用一个通用灰色方块。
   形状对不上的骨架屏比没有更糟 —— 内容出现时布局会跳。

   ⚠️ 骨架屏只在「已知内容形状」时使用。
      不确定加载出来是什么时，用进度条或加载指示器。

   无障碍：骨架屏本身是装饰，默认 aria-hidden。
   需要告诉读屏软件「正在加载」时传 label，它会变成
   role="status" 并朗读这段文字。
   ============================================================ */

withDefaults(
  defineProps<{
    /** 宽度，任意 CSS 长度（'100%'、'200px'） */
    width?: string;
    /** 高度，任意 CSS 长度 */
    height?: string;
    /** 圆角档位；pill 为胶囊 */
    radius?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "pill";
    /** 提供给读屏软件的加载说明；不传则视为纯装饰 */
    label?: string;
  }>(),
  { width: "100%", height: "1em", radius: "sm", label: "" },
);
</script>
