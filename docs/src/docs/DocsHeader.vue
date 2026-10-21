<template>
  <UiSiteHeader
    layout="single"
    nav-variant="docs"
    sticky
    nav-label="规范目录"
  >
    <template #logo>
      <span class="docs-brand-mark" aria-hidden="true"></span>
      <span class="docs-brand-text">通用 UI 规范</span>
    </template>

    <template #nav>
      <a
        v-for="link in links"
        :key="link.file"
        class="site-nav__link"
        :class="{ 'is-active': link.file === currentFile }"
        :href="link.file"
        :aria-current="link.file === currentFile ? 'page' : undefined"
      >{{ link.label }}</a>
    </template>

    <template #actions>
      <span class="docs-version">{{ version }}</span>
      <button
        class="icon-btn docs-mode"
        type="button"
        :aria-label="isDark ? '切换到浅色' : '切换到深色'"
        :title="isDark ? '切换到浅色' : '切换到深色'"
        :aria-pressed="isDark"
        @click="toggleMode"
      >
        <UiIcon :name="isDark ? 'sun' : 'moon'" :size="20" />
      </button>
    </template>
  </UiSiteHeader>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { UiIcon, UiSiteHeader } from "@/vue";
import { NAV_LINKS, VERSION } from "./site";

/* ============================================================
   规范站导航
   ─────────────────────────────────────────────────────────
   这是「规范站用自己的组件」的落点：
   导航结构、当前页高亮、版本号、深浅色开关只在这里定义一次，
   14 个页面各自挂载这个组件。

   之前每个页面都带一份 60 行的 <nav> + 30 行内联脚本，
   改一个链接要改 11 处，而且必然有一天会漏改。

   ⚠️ 链接顺序与版本号在 ./site.ts —— 页头与页脚共用同一份，
      不要在组件里再写一份。
   ============================================================ */

/* 图标不再需要手动指定路径：sprite 随组件构建成资源 URL，
   默认即可用。文档站自己也走默认值 —— 这里是「零配置可用」的活验证。 */

const links = NAV_LINKS;

/** 包版本与规范定稿日期。改版时只改 site.ts 一处。 */
const version = VERSION;

const currentFile = ref("index.html");

/* ---------- 深浅色 ---------- */

const STORAGE_KEY = "ui-color-mode";
const isDark = ref(false);
let mediaQuery: MediaQueryList | null = null;

function effectiveDark(): boolean {
  const attr = document.documentElement.getAttribute("data-theme");
  if (attr === "dark") return true;
  if (attr === "light") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function sync(): void {
  isDark.value = effectiveDark();
}

function toggleMode(): void {
  const next = effectiveDark() ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* 隐私模式写入失败，忽略 */
  }
  sync();
  // 通知页面里的演示脚本（旧页面仍在监听这个事件）
  document.dispatchEvent(new CustomEvent("modechange", { detail: next }));
}

function onSystemChange(): void {
  // 「跟随系统」状态下，系统切换要同步按钮状态
  if (!document.documentElement.getAttribute("data-theme")) sync();
}

onMounted(() => {
  // 当前页：从路径里取文件名，取不到就按首页处理
  const parts = window.location.pathname.split("/").filter(Boolean);
  const file = parts[parts.length - 1] || "index.html";
  currentFile.value = file.includes(".html") ? file : "index.html";

  sync();

  mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
  mediaQuery.addEventListener("change", onSystemChange);
});

onBeforeUnmount(() => {
  mediaQuery?.removeEventListener("change", onSystemChange);
});
</script>
