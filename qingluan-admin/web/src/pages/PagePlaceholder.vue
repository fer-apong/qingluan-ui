<script setup lang="ts">
defineProps<{
  /** 页面名（路由 meta.title） */
  title?: string;
}>();
</script>

<template>
  <main class="placeholder-scaffold">
    <h1>{{ title ?? "页面" }}</h1>
    <p>占位（脚手架轮）——本页随实现轮按契约装配。</p>
  </main>
</template>

<style scoped>
.placeholder-scaffold {
  padding: 32px;
}
</style>
