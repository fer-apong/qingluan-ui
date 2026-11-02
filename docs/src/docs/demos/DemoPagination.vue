<template>
  <!-- 少量页：全部列出，不折叠 -->
  <UiPagination v-if="variant === 'few'" v-model:page="fewPage" :total-pages="5" />

  <!-- 当前页在中间：两侧都折叠 -->
  <UiPagination v-else-if="variant === 'middle'" v-model:page="midPage" :total-pages="20" />

  <!-- 最后一页：下一页按钮禁用 -->
  <UiPagination v-else v-model:page="lastPage" :total-pages="12" />
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiPagination } from "@/vue";

/* ============================================================
   UiPagination 演示岛
   ------------------------------------------------------------
   三个变体，对应组件页的三段代码：

     few     5 页，全部列出
     middle  20 页、停在 10，两侧都折叠
     last    12 页、停在 12，下一页禁用

   ⚠️ 演示里不放说明文字。说明属于组件页正文 —— 放进来以后，
      「演示 + 紧接着的代码块」就对不上了：读者看到的是一段带解释的
      组合，而代码块只给组件本身。
   ============================================================ */

withDefaults(defineProps<{ variant?: "few" | "middle" | "last" }>(), {
  variant: "middle",
});

const fewPage = ref(1);
const midPage = ref(10);
const lastPage = ref(12);
</script>
