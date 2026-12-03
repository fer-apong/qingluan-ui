<template>
  <div class="docs-toolbar">
    <!-- 抽屉把手：只在抽屉档渲染（档位来自侧栏 responsive 状态机的
         影子状态，见 shell-state）。遮罩 / Esc / 点导航收抽屉都是
         组件能力，这里只负责「叫出来」—— 唤出入口放在侧栏之外，
         正是使用方该做的事。

         ⚠️ 宽档（full / mini）不渲染按钮：侧栏常驻，full ↔ mini
            由侧栏底部的形态切换按钮往返；「彻底收起」已随 responsive
            迁移放弃（组件的三态机里没有 hidden，见组件页 ⑤）。 -->
    <button
      v-if="sidenavMode === 'drawer'"
      type="button"
      class="docs-toolbar__nav-btn icon-btn"
      :aria-label="t('nav.openDrawer')"
      :title="t('nav.openDrawer')"
      @click="setDrawerOpen(true)"
    >
      <UiIcon name="menu-2" :size="20" />
    </button>
    <UiBrandPicker />
    <UiDarkModeToggle />
    <DocsLangToggle />
  </div>
</template>

<script setup lang="ts">
import { UiBrandPicker, UiDarkModeToggle, UiIcon } from "@/vue";
import DocsLangToggle from "./DocsLangToggle.vue";
import { setDrawerOpen, sidenavMode } from "./shell-state";
import { useSiteT } from "./site-i18n";

/* ============================================================
   右栏顶部工具条
   ------------------------------------------------------------
   主色选择 + 明暗模式切换 + 语言切换。顶部横导航删掉后，
   这几样移到这里。

   三条轴互不干扰：
     UiBrandPicker      换主色，写 <html data-brand>
     UiDarkModeToggle   换明暗，写 <html data-theme>
     DocsLangToggle     换站点语言，写 localStorage + <html lang>

   ⚠️ 版本号不放在工具条：整站只保留页脚一处（site.ts）。
   ============================================================ */

const { t } = useSiteT();
</script>
