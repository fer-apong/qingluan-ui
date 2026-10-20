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
import { UiIcon, UiSiteHeader, provideIconSprite } from "@/vue";

/* ============================================================
   规范站导航
   ─────────────────────────────────────────────────────────
   这是「规范站用自己的组件」的落点：
   导航结构、当前页高亮、版本号、深浅色开关只在这里定义一次，
   11 个页面各自挂载这个组件。

   之前每个页面都带一份 60 行的 <nav> + 30 行内联脚本，
   改一个链接要改 11 处，而且必然有一天会漏改。

   ⚠️ 列表顺序不要随手调：
      它和首页的卡片编号（01–11）是对应的。
   ============================================================ */

/* sprite 路径：文档站把图标放在 src/icons。
   provide 必须在 setup 同步执行 —— 这是唯一有效的时机。 */
provideIconSprite("../src/icons");

interface NavLink {
  file: string;
  label: string;
}

const links: NavLink[] = [
  { file: "index.html", label: "总览" },
  { file: "quick-start.html", label: "快速开始" },
  /* 顺序与首页卡片编号一致：基础 → 体系 → 组件 → 指南 */
  { file: "colors.html", label: "颜色" },
  { file: "layout.html", label: "布局" },
  { file: "typography.html", label: "字体" },
  { file: "surfaces.html", label: "表面" },
  { file: "icons.html", label: "图标" },
  { file: "theme.html", label: "主题" },
  { file: "dark.html", label: "深色" },
  { file: "form.html", label: "表单" },
  { file: "components.html", label: "组件" },
  { file: "images.html", label: "图片" },
  { file: "patterns.html", label: "实现" },
  { file: "download.html", label: "下载" },
];

/** 包版本与规范定稿日期。改版时只改这一处。 */
const version = "v1.4.2 · 2026-10-20";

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
