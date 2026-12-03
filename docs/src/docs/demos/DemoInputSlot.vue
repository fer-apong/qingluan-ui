<template>
  <div class="slot-demo">
    <UiInput v-model="keyword" label="搜索" placeholder="搜索产品、编号">
      <template #prefix>
        <UiIcon name="search" :size="16" />
      </template>
    </UiInput>

    <UiInput v-model="budget" label="预算" placeholder="0.00">
      <template #prefix>¥</template>
    </UiInput>

    <UiInput v-model="phone" label="手机号" type="tel" placeholder="请输入手机号">
      <template #prefix>
        <UiIcon name="phone" :size="16" />
      </template>
    </UiInput>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiIcon, UiInput } from "@/vue";

/* ============================================================
   prefix 插槽演示
   ------------------------------------------------------------
   这个岛只说明一件事：prefix 是一个**自由内容区**，不是「图标位」。
   图标、货币符号、文字都能放，组件只负责把它定位到控件左侧、
   并在有内容时给输入框加左内边距。

   ⚠️ 不要和 ① 外观里的「带图标」重复：那一格讲的是「有这种形态」，
      这里讲的是「这个槽能装什么」—— 所以放了三种不同的内容。
   ============================================================ */

const keyword = ref("");
const budget = ref("");
const phone = ref("");
</script>

<style scoped>
.slot-demo {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
</style>
