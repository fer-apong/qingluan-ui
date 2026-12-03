<template>
  <!-- 小 · 32px -->
  <UiInput v-if="variant === 'sm'" v-model="a" size="sm" label="产品名" placeholder="请输入产品名" />

  <!-- 默认 · 40px -->
  <UiInput v-else-if="variant === 'md'" v-model="b" label="产品名" placeholder="请输入产品名" />

  <!-- 大 · 48px -->
  <UiInput v-else-if="variant === 'lg'" v-model="c" size="lg" label="产品名" placeholder="请输入产品名" />

  <!-- 带图标 -->
  <UiInput v-else-if="variant === 'prefix'" v-model="d" label="搜索" placeholder="搜索产品、编号">
    <template #prefix>
      <UiIcon name="search" :size="16" />
    </template>
  </UiInput>

  <!-- 带单位 -->
  <UiInput v-else-if="variant === 'suffix'" v-model="e" label="数量" suffix="件" placeholder="请输入数量" />

  <!-- 可清除 -->
  <UiInput v-else-if="variant === 'clearable'" v-model="f" label="关键字" clearable />

  <!-- 密码可见切换 -->
  <UiInput
    v-else-if="variant === 'password'"
    v-model="i"
    type="password"
    password-toggle
    label="密码"
    placeholder="输入密码"
    autocomplete="current-password"
  />

  <!-- 错误态 -->
  <UiInput v-else-if="variant === 'error'" v-model="g" label="手机号" error="请输入 11 位手机号" />

  <!-- 禁用 -->
  <UiInput v-else-if="variant === 'disabled'" v-model="h" label="产品编号" disabled hint="系统自动生成" />
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiIcon, UiInput } from "@/vue";

/* ============================================================
   UiInput 演示岛（单形式）
   ------------------------------------------------------------
   每种外观形式是**一个独立的演示岛**，由 index.ts 按 variant 注册。
   这样「① 外观」里每个形式都能做到「左演示 + 右代码」成对出现 ——
   一个岛渲染全部形式时，代码只能整堆放在演示下面，与具体某一行对不上。

   ⚠️ 新增形式时同步改三处：这里的模板、variant 取值、index.ts 的注册名。
   ============================================================ */

withDefaults(
  defineProps<{
    /** 要渲染的形式 */
    variant?: "sm" | "md" | "lg" | "prefix" | "suffix" | "clearable" | "password" | "error" | "disabled";
  }>(),
  { variant: "md" },
);

const a = ref("");
const b = ref("");
const c = ref("");
const d = ref("");
const e = ref("");
const f = ref("示例 37-94");
const g = ref("37-94");
const h = ref("SKU-2026-001");
const i = ref("s3cret-42");
</script>
