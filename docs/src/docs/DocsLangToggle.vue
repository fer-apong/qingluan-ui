<template>
  <button
    type="button"
    class="icon-btn"
    :aria-label="label"
    :title="label"
    @click="toggle"
  >
    <UiIcon name="language" :size="20" />
  </button>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { setUiLocale, UiIcon, useUiLocale } from "@/vue";

/* ============================================================
   文档站语言切换（右上角）
   ------------------------------------------------------------
   zh-CN ↔ en 两态循环。按一下改三处：
     ① setUiLocale()          组件内置文案 + 站点壳文案（同一状态源，
                              见 site-i18n.ts）
     ② localStorage           键 ui-docs-lang，刷新与软导航后保持
     ③ <html lang>            字体选择与读屏语言
   之后调 window.DocsI18n.apply() 换页面正文，并发 docs:langchange
   事件让 main.ts 重建复制按钮 / 页内目录 / 组件索引。

   ⚠️ 按钮的 aria-label 显示的是「点下去会变成的语言」，不是当前
      语言 —— 与明暗切换的按钮同一条约定（用户要知道的是下一步）。
   ============================================================ */

const { locale } = useUiLocale();

const label = computed(() =>
  locale.value === "en" ? "切换到中文" : "Switch to English",
);

function toggle(): void {
  const next = locale.value === "en" ? "zh-CN" : "en";
  setUiLocale(next);
  try {
    localStorage.setItem("ui-docs-lang", next);
  } catch {
    /* 隐身模式等存不了就存不了：本次会话内切换已经生效 */
  }
  document.documentElement.lang = next;
  (window as unknown as { DocsI18n?: { apply(): void } }).DocsI18n?.apply();
  document.dispatchEvent(new CustomEvent("docs:langchange"));
}
</script>
