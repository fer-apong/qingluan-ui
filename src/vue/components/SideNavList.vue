<template>
  <ul class="side-nav__sublist">
    <li v-for="node in items" :key="node.id">
      <SideNavNode
        :item="node"
        :depth="depth"
        :active-id="activeId"
        :visual-active-id="visualActiveId"
        :mode="mode"
        :default-icon="defaultIcon"
        :open-ids="openIds"
        :expanded-ids="expandedIds"
        @navigate="emit('navigate', $event)"
        @toggle="emit('toggle', $event)"
      />
    </li>
  </ul>
</template>

<script setup lang="ts">
import SideNavNode from "./SideNavNode.vue";
import type { SideNavItem, SideNavMode } from "./UiSideNav.vue";

/* ============================================================
   SideNavList —— full 模式下的子级列表（内部组件）
   ------------------------------------------------------------
   存在的唯一理由：让「SideNavNode → 子列表 → SideNavNode」这条
   递归链不出现组件自引用。

   <script setup> 的组件自引用（模板里直接写自己的名字）会生成
   `_resolveComponent("SideNavNode")` —— 那是运行时按名字查找已注册
   的组件，而单文件组件默认不注册全局名。解析失败不会抛错，只是
   渲染出空内容并中断挂载：侧栏停在占位骨架，页面上没有任何提示。

   经由本组件中转一级，两边都是普通导入，编译期就能解析。
   ============================================================ */

withDefaults(
  defineProps<{
    items: SideNavItem[];
    depth: number;
    activeId: string;
    /** 视觉当前项：胶囊到位才交接 */
    visualActiveId: string;
    mode: SideNavMode;
    defaultIcon?: string;
    openIds: string[];
    expandedIds: string[];
  }>(),
  { defaultIcon: "circle" },
);

const emit = defineEmits<{
  navigate: [item: SideNavItem];
  toggle: [id: string];
}>();
</script>
