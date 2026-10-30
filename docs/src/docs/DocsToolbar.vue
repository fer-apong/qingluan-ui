<template>
  <div class="docs-toolbar">
    <!-- 侧栏不是 full 时都显示入口：
         hidden 下必须有（否则打不开），mini 下也需要（想直接回 full） -->
    <button
      v-if="sidebarMode !== 'full'"
      type="button"
      class="docs-toolbar__nav-btn icon-btn"
      :aria-label="sidebarMode === 'mini' ? '展开导航' : '显示导航'"
      :title="sidebarMode === 'mini' ? '展开导航' : '显示导航'"
      @click="showSidebar"
    >
      <UiIcon name="menu-2" :size="20" />
    </button>
    <span class="docs-toolbar__version">{{ version }}</span>
    <UiThemePicker />
    <UiThemeToggle />
  </div>
</template>

<script setup lang="ts">
import { UiIcon, UiThemePicker, UiThemeToggle } from "@/vue";
import { VERSION } from "./site";
import { setSidebarMode, sidebarMode } from "./shell-state";

/* ============================================================
   右栏顶部工具条
   ------------------------------------------------------------
   版本号 + 主题色 + 明暗切换。顶部横导航删掉后，这几样移到这里。

   两条轴互不干扰：
     UiThemePicker  换主色，写 <html data-brand>
     UiThemeToggle  换深浅色，写 <html data-theme>

   ⚠️ 版本号来自 site.ts，不要在页面里再写一份。
   ============================================================ */

const version = VERSION;

/* 从 mini 或 hidden 都直接回到 full —— 点两下才展开没有意义 */
function showSidebar(): void {
  setSidebarMode("full");
}
</script>
