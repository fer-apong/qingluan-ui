<template>
  <SideNavFlyoutItems
    class="side-nav__flyout-nested"
    :items="items"
    :active-id="activeId"
    :level="level"
    :open-ids="openIds"
    @navigate="emit('navigate', $event)"
    @toggle-child="emit('toggle-child', $event)"
  />
</template>

<script setup lang="ts">
import SideNavFlyoutItems from "./SideNavFlyoutItems.vue";
import type { SideNavItem } from "./UiSideNav.vue";

/* ============================================================
   SideNavFlyoutList —— 浮层里的一层嵌套（内部组件）
   ------------------------------------------------------------
   存在的理由与 SideNavList 相同：让浮层里的递归不出现组件自引用
   （自引用会生成 _resolveComponent，运行时解析失败并中断侧栏挂载）。

   ⚠️ 模板根元素之前不能放 HTML 注释（组件会变 fragment）。
      由 scripts/check-vue-template-comments.mjs 守着。
   ============================================================ */

withDefaults(
  defineProps<{
    items: SideNavItem[];
    activeId: string;
    level?: number;
    openIds?: string[];
  }>(),
  { level: 0, openIds: () => [] },
);

const emit = defineEmits<{
  navigate: [item: SideNavItem];
  "toggle-child": [id: string];
}>();
</script>
