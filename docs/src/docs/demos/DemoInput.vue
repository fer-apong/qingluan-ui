<template>
  <div class="demo__grid">
    <div class="demo__item">
      <span class="demo__lab">小 · 32px（表格内、筛选栏）</span>
      <UiInput v-model="a" size="sm" label="产品名" placeholder="请输入产品名" />
    </div>
    <div class="demo__item">
      <span class="demo__lab">默认 · 40px（绝大多数场景）</span>
      <UiInput v-model="b" label="产品名" placeholder="请输入产品名" />
    </div>
    <div class="demo__item">
      <span class="demo__lab">大 · 48px（登录、注册等单字段页）</span>
      <UiInput v-model="c" size="lg" label="产品名" placeholder="请输入产品名" />
    </div>

    <div class="demo__item">
      <span class="demo__lab">带图标</span>
      <UiInput v-model="d" label="搜索" placeholder="搜索产品、编号">
        <template #prefix>
          <UiIcon name="search" :size="16" />
        </template>
      </UiInput>
    </div>
    <div class="demo__item">
      <span class="demo__lab">带单位</span>
      <UiInput v-model="e" label="数量" suffix="件" placeholder="请输入数量" />
    </div>
    <div class="demo__item">
      <span class="demo__lab">可清除（有内容时）</span>
      <UiInput v-model="f" label="关键字" clearable />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiIcon, UiInput } from "@/vue";

const a = ref("");
const b = ref("");
const c = ref("");
const d = ref("");
const e = ref("");
const f = ref("示例 37-94");
</script>
