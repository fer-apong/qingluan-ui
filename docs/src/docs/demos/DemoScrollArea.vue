<template>
  <!-- 传 label：region 语义 + Tab 可聚焦（键盘用户能滚） -->
  <div v-if="variant === 'region'" class="demo-scroll__stage">
    <UiScrollArea label="通知列表" style="max-height: 168px">
      <ul class="demo-scroll__list">
        <li v-for="n in 10" :key="n">第 {{ n }} 条通知 · 内容占位一行</li>
      </ul>
    </UiScrollArea>
  </div>

  <!-- 不传 label：只要滚动条样式，不进 Tab 序 -->
  <div v-else-if="variant === 'plain'" class="demo-scroll__stage">
    <UiScrollArea style="max-height: 168px">
      <ul class="demo-scroll__list">
        <li v-for="n in 10" :key="n">第 {{ n }} 行 · 内容占位一行</li>
      </ul>
    </UiScrollArea>
  </div>

  <!-- 父容器限定（基础用法主例）：壳有确定高，滚动区 flex 拿剩余。
       内联样式写在组件上 —— 演示类不能直接挂组件根（check:overflow 红线） -->
  <div v-else-if="variant === 'shell'" class="demo-scroll__shell">
    <header class="demo-scroll__shell-head">变更记录 · 头部固定</header>
    <UiScrollArea label="变更记录" style="flex: 1; min-height: 0">
      <ul class="demo-scroll__list">
        <li v-for="n in 12" :key="n">第 {{ n }} 条变更 · 时间与操作人占位</li>
      </ul>
    </UiScrollArea>
  </div>
</template>

<script setup lang="ts">
import { UiScrollArea } from "@/vue";

/* ============================================================
   UiScrollArea 演示岛（单形式）
   高度约束是使用方的事（内容长度只有你知道），演示里用
   max-height 造出「必须滚」的场景。
   ============================================================ */

defineProps<{ variant: string }>();
</script>

<style scoped>
/* 边框画在外层舞台（演示类不直接挂组件根 —— check:overflow 的红线） */
.demo-scroll__stage {
  max-width: 480px;
  border: var(--border-width) solid var(--border-subtle);
  border-radius: var(--radius-md);
}
/* 父容器限定演示：壳有确定高（固定 260px 是舞台需要；真实项目里
   这个高度来自你的布局 —— 100dvh、flex 剩余空间都行） */
.demo-scroll__shell {
  display: flex;
  flex-direction: column;
  height: 260px;
  max-width: 480px;
  border: var(--border-width) solid var(--border-subtle);
  border-radius: var(--radius-md);
}
.demo-scroll__shell-head {
  flex: none;
  padding: var(--space-2) var(--space-3);
  font-size: var(--fs-ui);
  font-weight: var(--fw-semibold);
  color: var(--text-heading);
  border-bottom: var(--border-width) solid var(--border-subtle);
}
.demo-scroll__list {
  margin: 0;
  padding: 0;
  list-style: none;
}
.demo-scroll__list li {
  padding: var(--space-2) var(--space-3);
  font-size: var(--fs-ui);
  color: var(--text-body);
  border-bottom: 1px solid var(--border-subtle);
  white-space: nowrap;
}
.demo-scroll__list li:last-child {
  border-bottom: 0;
}
</style>
