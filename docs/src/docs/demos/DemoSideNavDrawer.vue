<template>
  <!-- 抽屉形态演示：drawer 恒真（演示抽屉本体），按钮切 drawer-open。
       fixed 覆盖层会盖住整个视口——点导航项 / 遮罩 / Esc 都能收。 -->
  <div class="stack">
    <div class="row">
      <div class="col-auto">
        <button type="button" class="btn btn--primary" @click="open = true">打开抽屉</button>
      </div>
      <div class="col-auto">
        <button type="button" class="btn btn--outline" @click="open = false">关闭</button>
      </div>
    </div>
    <p class="sidenav-drawer__tip">
      抽屉是 fixed 覆盖层，滑入时会盖住整个视口——点导航项、遮罩或按 Esc 收起。
    </p>
    <UiSideNav
      :groups="groups"
      :active-id="active"
      drawer
      :drawer-open="open"
      label="演示导航"
      @update:drawer-open="open = $event"
      @navigate="onNavigate"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiSideNav } from "@/vue";
import type { SideNavGroup, SideNavItem } from "@/vue";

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
const open = ref(false);

function onNavigate(item: SideNavItem): void {
  active.value = item.id;
}
</script>

<style scoped>
.sidenav-drawer__tip {
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--fs-ui);
}
</style>
