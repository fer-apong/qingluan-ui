<template>
  <!-- 叶子项：没有 children -->
  <component
    :is="item.href ? 'a' : 'button'"
    v-if="!hasChildren"
    class="side-nav__item"
    :class="{
      'side-nav__item--active': item.id === activeId,
      'side-nav__item--disabled': item.disabled,
      'side-nav__item--depth-1': depth === 1,
      'side-nav__item--depth-2': depth >= 2,
    }"
    :type="item.href ? undefined : 'button'"
    :href="item.disabled ? undefined : item.href"
    :aria-current="item.id === activeId ? 'page' : undefined"
    :aria-disabled="item.disabled || undefined"
    :tabindex="item.disabled ? -1 : undefined"
    :title="mode === 'mini' ? item.label : undefined"
    @click="onClick"
  >
    <UiIcon :name="leafIcon" :size="20" />
    <span v-if="mode === 'full'" class="side-nav__text">{{ item.label }}</span>
    <span v-if="mode === 'full' && item.badge !== undefined" class="side-nav__badge">
      {{ item.badge }}
    </span>

    <!-- mini：没有文字，用 tooltip 补全名称 -->
    <UiTooltip v-if="mode === 'mini'" :content="item.label" placement="right" />
  </component>

  <!-- 父级项：点击展开/收起；mini 模式改为浮层 -->
  <div v-else class="side-nav__parent">
    <button
      type="button"
      class="side-nav__item side-nav__item--parent"
      :class="{
        'side-nav__item--active': isAncestorActive(item),
        'side-nav__item--disabled': item.disabled,
        'side-nav__item--depth-1': depth === 1,
        'side-nav__item--depth-2': depth >= 2,
        'side-nav__item--open': expandedIds.includes(item.id),
      }"
      :aria-expanded="mode === 'full' ? expandedIds.includes(item.id) : undefined"
      :aria-disabled="item.disabled || undefined"
      :title="mode === 'mini' ? item.label : undefined"
      @click="onParentClick"
    >
      <UiIcon :name="leafIcon" :size="20" />
      <span v-if="mode === 'full'" class="side-nav__text">{{ item.label }}</span>
      <UiIcon
        v-if="mode === 'full'"
        name="chevron-down"
        :size="16"
        class="side-nav__chevron"
      />
    </button>

    <!-- full：内联展开 -->
    <ul v-if="mode === 'full' && expandedIds.includes(item.id)" class="side-nav__sublist">
      <li v-for="child in item.children" :key="child.id">
        <SideNavNode
          :item="child"
          :depth="depth + 1"
          :active-id="activeId"
          :mode="mode"
          :default-icon="defaultIcon"
          :open-ids="openIds"
          :expanded-ids="expandedIds"
          @navigate="emit('navigate', $event)"
          @toggle="emit('toggle', $event)"
        />
      </li>
    </ul>

    <!-- mini：hover 弹出浮层显示子级 -->
    <UiPopover
      v-if="mode === 'mini'"
      class="side-nav__flyout"
      placement="right-start"
      :offset="8"
      @update:model-value="onFlyoutToggle"
    >
      <template #trigger>
        <span class="side-nav__flyout-trigger" :aria-label="item.label">
          <UiIcon :name="leafIcon" :size="20" />
        </span>
      </template>

      <div class="side-nav__flyout-title">{{ item.label }}</div>
      <button
        v-for="child in item.children"
        :key="child.id"
        type="button"
        class="side-nav__item side-nav__item--flyout"
        :class="{
          'side-nav__item--active': child.id === activeId,
          'side-nav__item--disabled': child.disabled,
        }"
        :disabled="child.disabled"
        @click="emit('navigate', child)"
      >
        <UiIcon v-if="child.icon" :name="child.icon" :size="16" />
        <span class="side-nav__text">{{ child.label }}</span>
        <span v-if="child.badge !== undefined" class="side-nav__badge">{{ child.badge }}</span>
      </button>
    </UiPopover>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import UiIcon from "./UiIcon.vue";
import UiPopover from "./UiPopover.vue";
import UiTooltip from "./UiTooltip.vue";
import type { SideNavItem, SideNavMode } from "./UiSideNav.vue";

/* ============================================================
   SideNavNode —— 单项渲染（内部组件，不对外导出）
   ------------------------------------------------------------
   拆出来是为了让「有子级 / 无子级」两种形态各自干净：
   叶子项是单元素（a 或 button），父级项要额外包一层容器
   才能放下展开列表或浮层。
   ============================================================ */

const props = defineProps<{
  item: SideNavItem;
  depth: number;
  activeId: string;
  mode: SideNavMode;
  /** 一级项的兜底图标 */
  defaultIcon?: string;
  openIds: string[];
  /** full 模式下已展开的父项 id 集合 */
  expandedIds: string[];
}>();

const emit = defineEmits<{
  navigate: [item: SideNavItem];
  toggle: [id: string];
}>();

const hasChildren = computed(() => Boolean(props.item.children?.length));

/* 一级项：没配图标时用 defaultIcon —— mini 形态只剩图标，
   没有兜底会让整栏空白。二级项不兜底：它们在 full 下带文字、
   在 mini 下进浮层，图标是可选的。 */
const leafIcon = computed(() => {
  if (props.item.icon) return props.item.icon;
  return props.depth === 0 ? (props.defaultIcon ?? "") : "";
});

/** 当前项在子级里时，父级也要高亮 —— 否则用户看不出自己在哪个大类 */
function isAncestorActive(item: SideNavItem): boolean {
  if (!item.children) return false;
  return item.children.some(
    (child) => child.id === props.activeId || isAncestorActive(child),
  );
}

function onClick(): void {
  if (props.item.disabled) return;
  emit("navigate", props.item);
}

function onParentClick(): void {
  if (props.item.disabled) return;
  if (props.mode === "full") emit("toggle", props.item.id);
}

function onFlyoutToggle(open: boolean): void {
  /* 浮层打开时把父项 id 记进 openIds，便于外部观察；
     实际展开态由 UiPopover 自己管。 */
  if (open && !props.openIds.includes(props.item.id)) {
    props.openIds.push(props.item.id);
  }
  if (!open) {
    const index = props.openIds.indexOf(props.item.id);
    if (index !== -1) props.openIds.splice(index, 1);
  }
}
</script>
