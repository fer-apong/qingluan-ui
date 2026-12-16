<template>
  <button
    type="button"
    :class="showValue ? 'btn btn--outline btn--sm' : 'icon-btn'"
    :aria-label="currentLabel"
    :title="currentLabel"
    @click="cycle"
  >
    <!-- 图标先看「用户选的模式」，再看实际生效值：
         跟随系统时必须是显示器，否则用户看不出这是系统态。
         顺序反过来（先判 resolved）时，系统浅色会画成太阳、
         系统深色画成月亮，「跟随系统」这一态永远不会出现。 -->
    <UiIcon v-if="mode === 'system'" name="device-desktop" :size="showValue ? 16 : 20" />
    <UiIcon v-else-if="mode === 'dark'" name="moon" :size="showValue ? 16 : 20" />
    <UiIcon v-else name="sun" :size="showValue ? 16 : 20" />
    <!-- 当前值文字：顶栏等纯图标场景保持默认关；个人中心这类
         「要看得见当前偏好」的场景开它（走查裁定 2026-12-16） -->
    <span v-if="showValue">{{ valueText }}</span>
  </button>
</template>

<script setup lang="ts">
import { computed } from "vue";
import UiIcon from "./UiIcon.vue";
import { useUiLocale } from "../i18n";
import { useTheme, type ThemeMode } from "../theme/useTheme";

/* ============================================================
   UiDarkModeToggle —— 浅色 / 深色 / 跟随系统
   ------------------------------------------------------------
   点一下在三种模式间循环：浅色 → 深色 → 跟随系统 → 浅色。
   写的是 <html data-theme>，与主色（data-brand）是两条独立的轴。

   ⚠️ 名字里不含 theme：本仓库的「主题」页讲的是主色（data-brand），
      本组件改的是明暗（data-theme）。名字里一旦带上 theme，两个组件
      在侧栏与 import 列表里就分不清谁管哪条轴。

   ⚠️ 也不叫 ColorScheme / Mode：ColorScheme 在 Material 一类体系里
      指「配色方案」（主色 + 次色的调色板），Mode 又在设计软件里指
      RGB / CMYK —— 两个都更容易被读成「换配色」。

   ⚠️ 循环顺序不是随意的：把「跟随系统」放在最后，用户从深色
      回到浅色只需再点一下，而不是被强制经过系统态。

   ⚠️ 首屏闪白要靠 THEME_INIT_SCRIPT 内联进 <head>，本组件在
      onMounted 才接管，来不及阻止第一帧。见文档「深色模式」页。

   受控用法（想自己存偏好、同步到后端）时不传 defaultMode，
   改用 useTheme() 自己管理 —— 本组件是「开箱即用」的最短路径，
   不是唯一路径。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 用户没手动切过时的默认模式 */
    defaultMode?: ThemeMode;
    /** localStorage 键名，多站点同域时用来隔离 */
    storageKey?: string;
    /** 触发器带当前值文字。顶栏等纯图标场景保持默认关 */
    showValue?: boolean;
  }>(),
  { defaultMode: "system", storageKey: undefined, showValue: false },
);

const { t } = useUiLocale();

const { mode, resolved, cycle } = useTheme({
  defaultMode: props.defaultMode,
  storageKey: props.storageKey,
});

const currentLabel = computed(() => {
  if (mode.value === "system") {
    /* 跟随系统时把"现在是深还是浅"也说清楚，否则用户不知道点下去会怎样 */
    const actual = resolved.value === "dark" ? t("darkMode.dark") : t("darkMode.light");
    return `${t("darkMode.label")}：${t("darkMode.system")}（${actual}）`;
  }
  return `${t("darkMode.label")}：${mode.value === "dark" ? t("darkMode.dark") : t("darkMode.light")}`;
});

/* showValue 时的按钮文字：不带「明暗：」前缀，只留值本身 */
const valueText = computed(() => {
  if (mode.value === "system") {
    const actual = resolved.value === "dark" ? t("darkMode.dark") : t("darkMode.light");
    return `${t("darkMode.system")}（${actual}）`;
  }
  return mode.value === "dark" ? t("darkMode.dark") : t("darkMode.light");
});
</script>
