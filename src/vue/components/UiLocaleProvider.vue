<template>
  <slot />
</template>

<script setup lang="ts">
import { computed, watchEffect } from "vue";
import { provideUiLocale, uiLocales, type UiLocaleName } from "../i18n";

/* ============================================================
   UiLocaleProvider —— 语言上下文
   ------------------------------------------------------------
   在应用根挂一次，子树里的组件就会用这套语言包：

     <UiLocaleProvider locale="en">
       <App />
     </UiLocaleProvider>

   动态切换：
     const current = ref<UiLocaleName>("zh-CN");
     <UiLocaleProvider :locale="current">

   ⚠️ 没有 Provider 时组件回退到 zh-CN，所以不配置也能用。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 语言名，如 "zh-CN" / "en" */
    locale?: UiLocaleName;
  }>(),
  { locale: "zh-CN" },
);

/* 未知语言名回退中文，而不是让整个子树拿到 undefined */
const resolved = computed<UiLocaleName>(() =>
  uiLocales[props.locale] ? props.locale : "zh-CN",
);

provideUiLocale(resolved);

watchEffect(() => {
  if (!uiLocales[props.locale]) {
    console.warn(
      `[ui-standards] UiLocaleProvider 收到未知语言 "${props.locale}"，已回退 zh-CN。可用：${Object.keys(uiLocales).join(", ")}`,
    );
  }
});
</script>
