<template>
  <ul class="side-nav__flyout-list">
    <li v-for="node in items" :key="node.id" class="side-nav__flyout-item">
      <!-- 有子级：点击后再展开下一层，右侧给 chevron-right 提示 -->
      <template v-if="node.children?.length">
        <button
          type="button"
          class="side-nav__item side-nav__item--flyout side-nav__item--has-children"
          :class="{ 'is-open': openIds.includes(node.id), 'side-nav__item--disabled': node.disabled }"
          :aria-expanded="openIds.includes(node.id)"
          :aria-disabled="node.disabled || undefined"
          :disabled="node.disabled || undefined"
          :tabindex="node.disabled ? -1 : undefined"
          @click="toggle(node)"
        >
          <UiIcon v-if="node.icon" :name="node.icon" :size="16" />
          <span class="side-nav__text">{{ node.label }}</span>
          <UiIcon name="chevron-right" :size="16" class="side-nav__flyout-chevron" />
        </button>

        <!-- 递归：经 SideNavFlyoutList 中转一层，避免组件自引用 -->
        <SideNavFlyoutList
          v-if="openIds.includes(node.id)"
          :items="node.children"
          :active-id="activeId"
          :level="level + 1"
          :open-ids="openIds"
          @navigate="emit('navigate', $event)"
          @toggle-child="emit('toggle-child', $event)"
        />
      </template>

      <!-- 叶子项：有 href 时和侧栏主列表一样渲染成 <a>，否则是按钮。
           ⚠️ 不能一律写 <button>：文档站自己的侧栏在 mini 下全靠浮层导航，
              一律按钮会让所有站内链接变成「点了不跳转」的假链接。 -->
      <component
        v-else
        :is="node.href ? 'a' : 'button'"
        :type="node.href ? undefined : 'button'"
        class="side-nav__item side-nav__item--flyout"
        :class="{
          'side-nav__item--active': node.id === activeId,
          'side-nav__item--disabled': node.disabled,
        }"
        :href="node.disabled ? undefined : node.href"
        :disabled="!node.href && node.disabled ? true : undefined"
        :aria-disabled="node.disabled || undefined"
        :tabindex="node.disabled ? -1 : undefined"
        @click="onLeafClick(node)"
      >
        <UiIcon v-if="node.icon" :name="node.icon" :size="16" />
        <span class="side-nav__text">{{ node.label }}</span>
        <UiCountBadge v-if="node.badge !== undefined" :value="node.badge" tone="neutral" />
      </component>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { computed } from "vue";
import UiIcon from "./UiIcon.vue";
import UiCountBadge from "./UiCountBadge.vue";
import SideNavFlyoutList from "./SideNavFlyoutList.vue";

import type { SideNavItem } from "./UiSideNav.vue";

/* ============================================================
   SideNavFlyoutItems —— mini 模式浮层里的子项列表（内部组件）
   ------------------------------------------------------------
   递归渲染，支持任意层级：有 children 的项点开后再嵌一层，
   并把已展开的 id 上抛给父级统一管理 —— 展开状态属于整棵导航树，
   不该在每个递归实例里各存一份。

   与 full 模式的内联展开是两个不同的交互：
     full   点击展开，子项在侧栏内向下推挤
     mini   点击在浮层内向下展开，侧栏本身不动

   ⚠️ 层级提示必须用图标（chevron-right），不用「>」字符：
      字符的宽度、基线、字号都跟着字体变，深浅模式与不同字体栈下
      位置会漂；图标是可居中的固定尺寸。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    items: SideNavItem[];
    activeId: string;
    /** 嵌套深度，从 0 开始。只用于缩进，不参与逻辑 */
    level?: number;
    /** 已展开的父项 id（整棵树共用一份） */
    openIds?: string[];
  }>(),
  { level: 0, openIds: () => [] },
);

const emit = defineEmits<{
  navigate: [item: SideNavItem];
  "toggle-child": [id: string];
}>();

/* 展开状态由外层（SideNavNode → UiSideNav）持有；
   这里只读，改动通过事件上抛。 */
const openIds = computed(() => props.openIds);

function toggle(node: SideNavItem): void {
  if (node.disabled) return;
  emit("toggle-child", node.id);
}

function onLeafClick(node: SideNavItem): void {
  if (node.disabled) return;
  /* href 项不 preventDefault —— 关闭浮层不妨碍浏览器完成导航。
     关浮层由 SideNavNode 在收到 navigate 后做。 */
  emit("navigate", node);
}
</script>
