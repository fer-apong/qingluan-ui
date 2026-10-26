<template>
  <button
    type="button"
    class="icon-btn"
    :aria-label="currentLabel"
    :title="currentLabel"
    @click="cycle"
  >
    <!-- 浅色：太阳 -->
    <UiIcon v-if="resolved === 'light'" name="sun" :size="20" />
    <!-- 深色：月亮 -->
    <UiIcon v-else-if="mode === 'dark'" name="moon" :size="20" />
    <!-- 跟随系统：显示器 -->
    <UiIcon v-else name="device-desktop" :size="20" />
  </button>
</template>

<script setup lang="ts">
import { computed } from "vue";
import UiIcon from "./UiIcon.vue";
import { useUiLocale } from "../i18n";
import { useTheme, type ThemeMode } from "../theme/useTheme";

/* ============================================================
   UiThemeToggle —— 亮色 / 暗色 / 跟随系统
   ------------------------------------------------------------
   点一下在三种模式间循环：浅色 → 深色 → 跟随系统 → 浅色。

   ⚠️ 循环顺序不是随意的：把「跟随系统」放在最后，用户从深色
      回到浅色只需再点一下，而不是被强制经过系统态。

   ⚠️ 首屏闪白要靠 THEME_INIT_SCRIPT 内联进 <head>，本组件在
      onMounted 才接管，来不及阻止第一帧。见文档「主题」页。

   受控用法（想自己存偏好、同步到后端）时不传 defaultMode，
   改用 useTheme() 自己管理并把 setMode 传进来 —— 本组件是
   「开箱即用」的最短路径，不是唯一路径。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 用户没手动切过时的默认模式 */
    defaultMode?: ThemeMode;
    /** localStorage 键名，多站点同域时用来隔离 */
    storageKey?: string;
  }>(),
  { defaultMode: "system", storageKey: undefined },
);

const { t } = useUiLocale();

const { mode, resolved, cycle } = useTheme({
  defaultMode: props.defaultMode,
  storageKey: props.storageKey,
});

const currentLabel = computed(() => {
  if (mode.value === "system") {
    /* 跟随系统时把"现在是深还是浅"也说清楚，否则用户不知道点下去会怎样 */
    const actual = resolved.value === "dark" ? t("theme.dark") : t("theme.light");
    return `${t("theme.label")}：${t("theme.system")}（${actual}）`;
  }
  return `${t("theme.label")}：${mode.value === "dark" ? t("theme.dark") : t("theme.light")}`;
});
</script>
