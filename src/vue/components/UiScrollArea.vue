<template>
  <div
    class="scroll-area"
    :role="label ? 'region' : undefined"
    :aria-label="label || undefined"
    :tabindex="label ? 0 : undefined"
  >
    <!-- label 传了才挂 region 语义与 tabindex：
         滚动区域是键盘用户的死角（鼠标滚轮滚不到 Tab 焦点上），
         WCAG 2.1 的解法就是给可滚区域一个焦点。不给 label 时它只是
         一条滚动条样式的 div，不抢 Tab 序 —— 纯装饰容器不配拿焦点。 -->
    <slot />
  </div>
</template>

<script setup lang="ts">
/* ============================================================
   UiScrollArea —— 滚动区
   ---------------------------------------------------------
   两件事，都是手写容易漏的：
     1. 统一的滚动条样式：细轨、圆头、悬停加深，深浅模式都取
        自适应令牌（--border-strong），不再出现「暗色模式下一条
        亮白原生滚动条」。
     2. 键盘可达：传 label 才有 role="region" + aria-label +
        tabindex=0 —— 读屏能报「XX 区」，键盘用户能 Tab 进来滚动。
   高度不内置：max-height / height 由使用方自己约束（内容长度
   只有使用方知道），组件不猜。
   ============================================================ */

withDefaults(
  defineProps<{
    /** 可访问名称。给了才有 region 语义与键盘滚动；不给就只是样式容器 */
    label?: string;
  }>(),
  { label: "" },
);
</script>
