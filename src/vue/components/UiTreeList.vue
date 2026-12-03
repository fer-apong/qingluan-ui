<template>
  <ul
    :class="depth === 0 ? 'tree__list' : 'tree__group'"
    :role="depth === 0 ? 'tree' : 'group'"
  :aria-label="depth === 0 ? label : undefined"
  :aria-labelledby="depth === 0 ? labelledby : undefined"
  :aria-describedby="depth === 0 ? describedby : undefined"
  :aria-multiselectable="depth === 0 && multiselectable ? 'true' : undefined"
>
    <UiTreeNode
      v-for="(node, i) in items"
      :key="String(node.id)"
      :item="node"
      :depth="depth"
      :index="i"
      :parent-id="parentId"
    >
      <template v-if="$slots.node" #node="s">
        <slot name="node" v-bind="s" />
      </template>
    </UiTreeNode>
  </ul>
</template>

<script setup lang="ts">
import UiTreeNode from "./UiTreeNode.vue";
import type { TreeItem, TreeKey, TreeNodeScope } from "./tree-context";

/* ============================================================
   UiTreeList —— 一层节点（内部组件）
   ------------------------------------------------------------
   ⚠️ 模板根元素之前不能放 HTML 注释（组件会变 fragment）。
      由 scripts/check-vue-template-comments.mjs 守着。

   role="group" 必须挂在子级容器上：ARIA tree 的结构是
   treeitem > group > treeitem，少了这一层读屏数不出层级。
   根层用 role="tree"，由这里一并承担。

   存在的唯一理由与 SideNavList 相同：让「UiTreeNode → 子级列表 →
   UiTreeNode」这条递归链不出现组件自引用。自引用会生成
   `_resolveComponent`，运行时按名查找失败时静默渲染空白。
   ============================================================ */

defineProps<{
  items: TreeItem[];
  depth: number;
  parentId: TreeKey | null;
  /** 根层用：整棵树的可访问名称 */
  label?: string;
  /** 根层用：指向 UiField 的标签 id */
  labelledby?: string;
  /** 根层用：指向帮助 / 错误文字 */
  describedby?: string;
  /** 根层用：多选树要写 aria-multiselectable */
  multiselectable?: boolean;
}>();

defineSlots<{
  node?: (scope: TreeNodeScope) => unknown;
}>();
</script>
