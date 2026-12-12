<script setup lang="ts">
import { onUnmounted } from "vue";
import { useRouter } from "vue-router";
import { UiLocaleProvider, UiToast } from "ui-standards";
import { onUnauthorized } from "@/api/client";
import { useAuthStore } from "@/stores/auth";

const router = useRouter();
const auth = useAuthStore();

// 会话失效统一出口：清本地登录态并回登录页（带原地址）
const removeUnauthorized = onUnauthorized(() => {
  auth.reset();
  void router.push({ path: "/login", query: { redirect: router.currentRoute.value.fullPath } });
});

onUnmounted(() => {
  removeUnauthorized();
});
</script>

<template>
  <UiLocaleProvider locale="zh-CN">
    <router-view />
    <UiToast />
  </UiLocaleProvider>
</template>
