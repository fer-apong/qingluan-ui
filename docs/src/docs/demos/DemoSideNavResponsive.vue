<template>
  <!-- responsive 演示：真实视口就是触发器——缩窄浏览器窗口
       （窄于 640px）看抽屉态，把手出现在内容区顶部。 -->
  <div class="stack">
    <p class="sidenav-responsive__tip">
      缩窄浏览器窗口看三态自动切换：宽屏展开 → 中屏图标栏 → 窄屏遮罩抽屉
      （把手出现在这里，点开抽屉）。
    </p>
    <button v-if="mode === 'drawer'" type="button" class="btn btn--primary" @click="drawerOpen = true">
      菜单
    </button>
    <UiSideNav
      :groups="groups"
      :active-id="active"
      responsive
      :drawer-open="drawerOpen"
      label="演示导航"
      @update:mode="mode = $event"
      @update:drawer-open="drawerOpen = $event"
      @navigate="onNavigate"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiSideNav } from "@/vue";
import type { SideNavGroup, SideNavItem, SideNavMode } from "@/vue";

const groups: SideNavGroup[] = [
  {
    id: "g-work",
    title: "工作",
    items: [
      { id: "home", label: "工作台", icon: "dashboard" },
      { id: "approvals", label: "审批列表", icon: "list" },
    ],
  },
  {
    id: "g-settings",
    title: "偏好",
    items: [{ id: "settings", label: "设置", icon: "settings" }],
  },
];

const active = ref("home");
const mode = ref<SideNavMode>("full");
const drawerOpen = ref(false);

function onNavigate(item: SideNavItem): void {
  active.value = item.id;
}
</script>

<style scoped>
.sidenav-responsive__tip {
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--fs-ui);
}
</style>
