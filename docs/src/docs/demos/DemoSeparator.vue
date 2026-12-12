<template>
  <!-- 横向：两段内容之间的主题转换。间距由 .stack 的 gap 出 -->
  <div v-if="variant === 'horizontal'" class="demo-sep__stage">
    <div class="stack demo-sep__stack">
      <p>第一段：分割线把「不相关的内容」分开。它回答的是「这里换了话题」，不是装饰。</p>
      <UiSeparator />
      <p>第二段：两条线之间不加多余留白 —— 间距由容器的 gap 统一给。</p>
    </div>
  </div>

  <!-- 纵向：工具栏内分组。flex 子项里自动拉满行高 -->
  <div v-else-if="variant === 'vertical'" class="demo-sep__stage">
    <div class="row demo-sep__toolbar">
      <button type="button" class="btn btn--outline">保存</button>
      <UiSeparator orientation="vertical" />
      <button type="button" class="btn btn--outline">另存为</button>
      <UiSeparator orientation="vertical" />
      <button type="button" class="btn btn--danger">删除</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { UiSeparator } from "@/vue";

/* ============================================================
   UiSeparator 演示岛（单形式）
   演示类挂外层舞台（demo-sep__stage），Foundation 布局类
   （.stack / .row）在内层 —— 演示类不与布局类混挂同一元素。
   ============================================================ */

defineProps<{ variant: string }>();
</script>

<style scoped>
.demo-sep__stage {
  margin: 0;
}
</style>
