<template>
  <!-- 少量页：全部列出，不折叠 -->
  <UiPagination v-if="variant === 'few'" v-model:page="fewPage" :total-pages="5" />

  <!-- 当前页在中间：两侧都折叠 -->
  <UiPagination v-else-if="variant === 'middle'" v-model:page="midPage" :total-pages="20" />

  <!-- 带每页条数：换页大小时自动回到第 1 页 -->
  <div v-else-if="variant === 'size'" class="pgdemo">
    <UiPagination
      v-model:page="sizePage"
      v-model:page-size="pageSize"
      :total-pages="sizeTotalPages"
      :page-sizes="[10, 20, 50]"
    />
    <p class="sub">
      共 {{ sizeTotal }} 条，每页 {{ pageSize }} 条，当前第 {{ sizePage }} 页。
      换页大小时会自动回到第 1 页 —— 否则会停在一个数据完全不同的位置。
    </p>
  </div>

  <!-- 跳至第 N 页 -->
  <div v-else-if="variant === 'jump'" class="pgdemo">
    <UiPagination v-model:page="jumpPage" :total-pages="40" show-jump />
    <p class="sub">
      当前第 {{ jumpPage }} 页。输入超过 40 会跳到最后一页，输入空值或非数字
      则不动 —— 三种输入都不报错。
    </p>
  </div>

  <!-- 最后一页：下一页按钮禁用 -->
  <UiPagination v-else v-model:page="lastPage" :total-pages="12" />
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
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

withDefaults(
  defineProps<{ variant?: "few" | "middle" | "last" | "size" | "jump" }>(),
  { variant: "middle" },
);

const fewPage = ref(1);
const midPage = ref(10);
const lastPage = ref(12);

/* 每页条数：换档时页码要回第 1 页，由组件负责发事件、这里只接住值。
   ⚠️ totalPages 必须跟着条数算 —— 写死一个数会让「换 20 条/页」之后
      页数不变，读者看到的是「条数变了、页码没变」，以为换档没生效。
      真实页面里 totalPages 也是这么算的：ceil(总数 / 每页条数)。 */
const sizeTotal = 237;
const sizePage = ref(3);
const pageSize = ref(10);
const sizeTotalPages = computed(() => Math.ceil(sizeTotal / pageSize.value));

const jumpPage = ref(1);
</script>

<style scoped>
.pgdemo {
  width: 100%;
}

.pgdemo .sub {
  margin-top: var(--space-3);
}
</style>
