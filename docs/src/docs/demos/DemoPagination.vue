<template>
  <div class="demo demo--plain">
    <UiPagination v-model:page="page" :total-pages="12" />
    <p class="sub" style="margin-top: var(--space-3)">
      超过 7 页用省略号折叠，始终保留首页和末页。当前第 {{ page }} 页 ——
      点页码或 <span class="mono">‹ ›</span> 都能翻，首末页对应按钮自动禁用。
    </p>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiPagination } from "@/vue";

const page = ref(1);
</script>
