<template>
  <!-- 横向是 <hr>：语义就是「主题转换」，读屏当分隔符。
       纵向不是 —— <hr> 只有水平语义，改用 div + role="separator"。 -->
  <hr v-if="orientation === 'horizontal'" class="divider">
  <div
    v-else
    class="divider divider--v"
    role="separator"
    aria-orientation="vertical"
  />
</template>

<script setup lang="ts">
/* ============================================================
   UiSeparator —— 分割线
   ---------------------------------------------------------
   组与组之间的轻分隔（表单分区、列表项之间、工具栏内分组）。
   横向直接用 Foundation 的 .divider（<hr> 配方：清掉 UA 边框、
   只有 1px 上边线）；纵向补一条 .divider--v。
   间距不内置：配 .stack / .row 用时由 gap 出，这就是 .divider
   不带 margin 的原因 —— 组件保持同一口径。
   ============================================================ */

withDefaults(
  defineProps<{
    /** 方向。horizontal 是全宽横线；vertical 是容器内的竖线
        （flex / grid 子项里自动拉满交叉轴） */
    orientation?: "horizontal" | "vertical";
  }>(),
  { orientation: "horizontal" },
);
</script>
