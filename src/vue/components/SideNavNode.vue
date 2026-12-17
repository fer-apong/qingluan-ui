<template>
  <!-- 叶子项：没有 children -->
  <component
    :is="item.href ? 'a' : 'button'"
    v-if="!hasChildren"
    class="side-nav__item"
    :class="{
      'side-nav__item--active': item.id === visualActiveId,
      'side-nav__item--disabled': item.disabled,
      'side-nav__item--depth-1': depth === 1,
      'side-nav__item--depth-2': depth >= 2,
    }"
    :type="item.href ? undefined : 'button'"
    :href="item.disabled ? undefined : item.href"
    :disabled="!item.href && item.disabled ? true : undefined"
    :aria-current="item.id === activeId ? 'page' : undefined"
    :aria-disabled="item.disabled || undefined"
    :tabindex="item.disabled ? -1 : undefined"
    :aria-label="mode === 'mini' ? item.label : undefined"
    @click="onClick"
  >
    <!-- mini：图标包在 tooltip 里，不另起一个空节点。
         ⚠️ 不要把 tooltip 写成图标的**兄弟**：UiTooltip 渲染的是一个
            <span> 包裹盒，它作为 flex 子项会参与居中计算 ——
            图标 + gap + 空 span 一起居中，图标就被挤左半个 gap（实测偏 4px），
            和其它图标对不齐。而且空 span 是 0×0，hover 永远命中不了它，
            tooltip 一次都不会出现。
            把图标放进去：span 有了图标的尺寸，既不影响居中，tooltip 也能触发。 -->
    <UiTooltip v-if="mode === 'mini'" :content="item.label" placement="right">
      <UiIcon v-if="leafIcon" :name="leafIcon" :size="20" />
    </UiTooltip>

    <template v-else>
      <UiIcon v-if="leafIcon" :name="leafIcon" :size="20" />
      <span class="side-nav__text">{{ item.label }}</span>
      <UiCountBadge v-if="item.badge !== undefined" :value="item.badge" tone="neutral" />
    </template>
  </component>

  <!-- 父级项 -->
  <div v-else class="side-nav__parent">
    <!-- full：一个按钮，点击展开 / 收起内联子列表 -->
    <button
      v-if="mode === 'full'"
      type="button"
      class="side-nav__item side-nav__item--parent"
      :class="{
        'side-nav__item--active': isAncestorVisual(item),
        'side-nav__item--disabled': item.disabled,
        'side-nav__item--depth-1': depth === 1,
        'side-nav__item--depth-2': depth >= 2,
        'side-nav__item--open': expandedIds.includes(item.id),
      }"
      :aria-expanded="expandedIds.includes(item.id)"
      :aria-disabled="item.disabled || undefined"
      :disabled="item.disabled || undefined"
      :tabindex="item.disabled ? -1 : undefined"
      @click="onParentClick"
    >
      <UiIcon v-if="leafIcon" :name="leafIcon" :size="20" />
      <span class="side-nav__text">{{ item.label }}</span>
      <UiIcon name="chevron-down" :size="16" class="side-nav__chevron" />
    </button>

    <!-- mini：只有浮层这一个按钮。
         ⚠️ 不要再额外渲染一个「父项按钮」—— 那样侧栏里会出现两个图标：
            一个来自父项、一个来自浮层触发器，且触发器是无样式的原生
            button（2px outset 边框），看起来像多出来的方块。

         当前页在这个分组里时，触发器本身要带选中态：mini 下叶子项不在
         DOM 里（在关着的浮层里），整个侧栏若没有任何高亮，用户看不出
         自己在哪里。aria-current 用 "true"（集合内的当前项）而不是
         "page" —— 当前页是分组里的某一项，不是这个按钮。 -->
    <UiPopover
      v-else
      ref="flyoutRef"
      class="side-nav__flyout"
      :class="{ 'side-nav__item--active': isAncestorVisual(item) }"
      :aria-label="item.label"
      :title="item.label"
      :aria-current="isAncestorActive(item) ? 'true' : undefined"
      placement="right-start"
      :offset="8"
      :disabled="item.disabled"
      @update:model-value="onFlyoutToggle"
    >
      <template #trigger>
        <span class="side-nav__flyout-trigger">
          <UiIcon v-if="leafIcon" :name="leafIcon" :size="20" />
        </span>
      </template>

      <div class="side-nav__flyout-title">{{ item.label }}</div>
      <SideNavFlyoutItems
        :items="item.children ?? []"
        :active-id="activeId"
        :open-ids="openIds"
        @navigate="onFlyoutNavigate"
        @toggle-child="emit('toggle', $event)"
      />
    </UiPopover>

    <!-- full：内联展开的子列表。递归交给 SideNavList，避免组件自引用 ——
         <script setup> 的自引用会生成 _resolveComponent（运行时按名查找），
         而单文件组件不注册全局名，解析失败会中断整个侧栏挂载。 -->
    <SideNavList
      v-if="mode === 'full' && expandedIds.includes(item.id)"
      :items="item.children ?? []"
      :depth="depth + 1"
      :active-id="activeId"
      :visual-active-id="visualActiveId"
      :mode="mode"
      :default-icon="defaultIcon"
      :open-ids="openIds"
      :expanded-ids="expandedIds"
      @navigate="emit('navigate', $event)"
      @toggle="emit('toggle', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import UiIcon from "./UiIcon.vue";
import UiCountBadge from "./UiCountBadge.vue";
import UiPopover from "./UiPopover.vue";
import UiTooltip from "./UiTooltip.vue";
import SideNavFlyoutItems from "./SideNavFlyoutItems.vue";
import SideNavList from "./SideNavList.vue";
import type { SideNavItem, SideNavMode } from "./UiSideNav.vue";

/* ============================================================
   SideNavNode —— 单项渲染（内部组件，不对外导出）
   ------------------------------------------------------------
   拆分的原因：
     · 「有子级 / 无子级」两种形态各自干净 —— 叶子项是单元素
       （a 或 button），父级项要额外包一层容器才放得下展开列表或浮层
     · 递归交给 SideNavList。本组件**不自引用**：<script setup> 的
       自引用会生成 _resolveComponent（运行时按名查找），而单文件
       组件不注册全局名，解析失败会中断整个侧栏挂载 ——
       症状是侧栏停在占位骨架，页面上没有任何可见报错。
   ============================================================ */

const props = defineProps<{
  item: SideNavItem;
  depth: number;
  /** 语义当前项：驱动 aria-current，点击即更新 */
  activeId: string;
  /** 视觉当前项：驱动选中样式，胶囊到位才交接 */
  visualActiveId: string;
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

/* mini 浮层的开关由 UiPopover 自己管，但「点了一项之后要关」只有外面知道：
   叶子项在浮层里，它们只发 navigate。用暴露的 close() 收起来，
   否则点完导航项面板还挂在那里，像是没点中。 */
const flyoutRef = ref<InstanceType<typeof UiPopover> | null>(null);

const hasChildren = computed(() => Boolean(props.item.children?.length));

/* 一级项：没配图标时用 defaultIcon —— mini 形态只剩图标，
   没有兜底会让整栏空白。二级项不兜底：它们在 full 下带文字、
   在 mini 下进浮层，图标是可选的。 */
const leafIcon = computed(() => {
  if (props.item.icon) return props.item.icon;
  return props.depth === 0 ? (props.defaultIcon ?? "") : "";
});

/** 某个 id 的当前项在子级里时，父级也要高亮 */
function isAncestorOf(item: SideNavItem, id: string): boolean {
  if (!item.children) return false;
  return item.children.some(
    (child) => child.id === id || isAncestorOf(child, id),
  );
}

function isAncestorActive(item: SideNavItem): boolean {
  return isAncestorOf(item, props.activeId);
}

/** 视觉版：当前项（或其祖先）在视觉上落位了才高亮 */
function isAncestorVisual(item: SideNavItem): boolean {
  return isAncestorOf(item, props.visualActiveId);
}

function onClick(): void {
  if (props.item.disabled) return;
  emit("navigate", props.item);
}

function onParentClick(): void {
  if (props.item.disabled) return;
  if (props.mode === "full") emit("toggle", props.item.id);
}

/** 浮层里点了一项：先上抛 navigate，再收起面板。
    href 项不拦默认行为 —— 面板关闭不影响浏览器完成跳转。 */
function onFlyoutNavigate(item: SideNavItem): void {
  emit("navigate", item);
  flyoutRef.value?.close();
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
