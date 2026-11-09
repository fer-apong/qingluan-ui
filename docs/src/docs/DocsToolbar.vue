<template>
  <div class="docs-toolbar">
    <!-- 侧栏形态的唯一入口。侧栏自己的切换按钮只能在 full ↔ mini 之间
         往返（hidden 下它跟着宽度归零，点不到），所以 hidden 的进出
         由这里负责 —— 这也是使用方该做的事：唤出入口要放在侧栏之外。

         ⚠️ 窄屏下侧栏是覆盖层，展开后会盖住工具条。那时不渲染这个
            按钮：它看起来可点却点不到。收起由遮罩点击 / Esc / 点导航
            负责（见 DocsSidebar）。 -->
    <button
      v-if="!sidebarIsOverlay"
      type="button"
      class="docs-toolbar__nav-btn icon-btn"
      :aria-label="navButtonLabel"
      :title="navButtonLabel"
      @click="toggleSidebarMode"
    >
      <UiIcon
        :name="sidebarMode === 'full' ? 'layout-sidebar-left-collapse' : 'layout-sidebar-left-expand'"
        :size="20"
      />
    </button>
    <span class="docs-toolbar__version">{{ version }}</span>
    <UiBrandPicker />
    <UiDarkModeToggle />
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { UiBrandPicker, UiDarkModeToggle, UiIcon } from "@/vue";
import { VERSION } from "./site";
import { setSidebarMode, sidebarIsOverlay, sidebarMode } from "./shell-state";

/* ============================================================
   右栏顶部工具条
   ------------------------------------------------------------
   版本号 + 主色选择 + 明暗模式切换。顶部横导航删掉后，这几样移到这里。

   两条轴互不干扰：
     UiBrandPicker        换主色，写 <html data-brand>
     UiDarkModeToggle  换明暗，写 <html data-theme>

   ⚠️ 版本号来自 site.ts，不要在页面里再写一份。
   ============================================================ */

const version = VERSION;

const navButtonLabel = computed(() =>
  sidebarMode.value === "full" ? "收起导航" : "展开导航",
);

/* full 与 hidden 之间直接切换：
   mini 只是「占位缩小」，不是隐藏；从 mini 点一次应当回到 full，
   再点一次才收起。中间那一步（mini → hidden）由侧栏自己的按钮完成。 */
function toggleSidebarMode(): void {
  setSidebarMode(sidebarMode.value === "full" ? "hidden" : "full");
}
</script>
