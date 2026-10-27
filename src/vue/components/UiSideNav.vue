<template>
  <nav
    ref="rootEl"
    class="side-nav"
    :class="[`side-nav--${mode}`, { 'side-nav--collapsed': mode === 'hidden' }]"
    :aria-label="label"
  >
    <!-- 品牌区 -->
    <div v-if="$slots.brand || brand" class="side-nav__brand">
      <slot name="brand">
        <span class="side-nav__brand-mark" aria-hidden="true"></span>
        <span class="side-nav__brand-text">{{ brand }}</span>
      </slot>
    </div>

    <!-- 分组 -->
    <div class="side-nav__scroll">
      <div v-for="group in groups" :key="group.id" class="side-nav__group">
        <span v-if="group.title && mode === 'full'" class="side-nav__group-title">
          {{ group.title }}
        </span>

        <ul class="side-nav__list">
          <li v-for="item in group.items" :key="item.id">
            <SideNavNode
              :item="item"
              :depth="0"
              :active-id="activeId"
              :mode="mode"
              :default-icon="defaultIcon"
              :open-ids="openIds"
              :expanded-ids="expandedIds"
              @navigate="emit('navigate', $event)"
              @toggle="onNodeToggle"
            />
          </li>
        </ul>
      </div>
    </div>

    <!-- 底部：模式切换（可选） -->
    <div v-if="showModeToggle" class="side-nav__foot">
      <button
        type="button"
        class="side-nav__mode-btn"
        :aria-label="modeButtonLabel"
        :title="modeButtonLabel"
        @click="cycleMode"
      >
        <UiIcon :name="mode === 'mini' ? 'layout-sidebar-left-expand' : 'layout-sidebar-left-collapse'" :size="20" />
        <span v-if="mode === 'full'" class="side-nav__mode-text">{{ modeLabel }}</span>
      </button>
    </div>

    <!-- 隐藏态下的唤出把手由使用方提供：
         组件只在 hidden 时把自身宽度收成 0，并保留一个可聚焦的占位。 -->
  </nav>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import UiIcon from "./UiIcon.vue";
import SideNavNode from "./SideNavNode.vue";
import { useUiLocale } from "../i18n";

/* ============================================================
   UiSideNav —— 后台式侧边导航
   ------------------------------------------------------------
   只负责「显示 + 交互」。三条刻意的解耦：

   ① 不认识路由：当前项由 activeId 传入，点击只发 navigate 事件。
      跳转是 router.push 还是 location.href，由使用方决定。
   ② 不认识权限：组件不做任何过滤。使用方按自己的权限规则裁剪好
      groups 再传进来 —— 把权限塞进组件，换一套模型就得改组件。
   ③ 不加载数据：groups 就是最终要显示的树，没有异步、没有缓存。

   三种形态（mode）：
     full   图标 + 文字 + 角标，分组标题可见，子级缩进展开
     mini   只留图标，宽度约 56px；子级 hover 弹浮层
     hidden 宽度收成 0，不占位；唤出按钮由使用方负责

   ⚠️ mini 模式下子级用 UiPopover 弹浮层（hover 触发）。
      触摸设备没有 hover，所以 mini 模式在触摸设备上不推荐 ——
      需要使用方在窄屏/触摸时切回 full。组件不做这个判断，
      因为「什么算触摸设备」是产品决策。
   ============================================================ */

export interface SideNavItem {
  /** 唯一标识。navigate 事件会把它原样抛回 */
  id: string;
  /** 显示文字 */
  label: string;
  /** Tabler 图标名 */
  icon?: string;
  /** 可选链接。有 href 时渲染成 <a>，同时仍发 navigate */
  href?: string;
  /** 角标（数量、状态） */
  badge?: string | number;
  /** 禁用：不可点击，但仍在无障碍树里 */
  disabled?: boolean;
  /** 子级。建议最多两级 —— 更深的层级在 mini 模式下无法表达 */
  children?: SideNavItem[];
}

export interface SideNavGroup {
  id: string;
  /** 分组标题。mini 模式下隐藏 */
  title?: string;
  items: SideNavItem[];
}

export type SideNavMode = "full" | "mini" | "hidden";

const props = withDefaults(
  defineProps<{
    /** 导航树。已按权限裁剪好的最终结果 */
    groups: SideNavGroup[];
    /** 当前项 id */
    activeId?: string;
    /** 形态 */
    mode?: SideNavMode;
    /** 品牌名。也可用 #brand 插槽 */
    brand?: string;
    /** 导航的可访问名称 */
    label?: string;
    /** 是否显示底部的形态切换按钮 */
    showModeToggle?: boolean;
    /**
     * 一级项的兜底图标。某项没配 icon 时用它。
     * mini 形态只剩图标，没有兜底就整栏空白 —— 也顺便提示使用者该配图标。
     */
    defaultIcon?: string;
  }>(),
  {
    activeId: "",
    mode: "full",
    brand: "",
    label: "主导航",
    showModeToggle: false,
    defaultIcon: "circle",
  },
);

const emit = defineEmits<{
  /** 用户点了一项。href 也在 payload 里，跳不跳由使用方定 */
  navigate: [item: SideNavItem];
  /** 形态变化（仅在 showModeToggle 时发出） */
  "update:mode": [mode: SideNavMode];
}>();

const { t } = useUiLocale();

/* 已展开的父级 id 集合。
   v2.1 起支持多层：文档站的组件导航是「页面 → 分类 → 组件」三层。
   用集合而不是单个 id —— 展开一个分类不该收掉另一个。 */
const expandedIds = ref<string[]>([]);

/** mini 模式浮层里打开的子级父项 —— 由 SideNavNode 控制 */
const openIds = ref<string[]>([]);

const modeLabel = computed(() =>
  props.mode === "mini" ? t("sideNav.expand") : t("sideNav.collapse"),
);

const modeButtonLabel = computed(() =>
  props.mode === "mini" ? t("sideNav.expand") : t("sideNav.collapse"),
);

const MODES: SideNavMode[] = ["full", "mini", "hidden"];

function cycleMode(): void {
  const index = MODES.indexOf(props.mode);
  emit("update:mode", MODES[(index + 1) % MODES.length]!);
}

function toggleGroup(id: string): void {
  const index = expandedIds.value.indexOf(id);
  if (index === -1) expandedIds.value = [...expandedIds.value, id];
  else expandedIds.value = expandedIds.value.filter((x) => x !== id);
}

/* mini 浮层内的展开状态。与 expandedIds 分开：
   浮层关掉后侧栏本身没有展开列表，混用会让「收起侧栏再展开」时
   出现意外的内联展开。 */
function toggleFlyout(id: string): void {
  const index = openIds.value.indexOf(id);
  if (index === -1) openIds.value = [...openIds.value, id];
  else openIds.value = openIds.value.filter((x) => x !== id);
}

/** SideNavNode 的 toggle 事件：full 下是内联展开，mini 下是浮层内展开 */
function onNodeToggle(id: string): void {
  if (props.mode === "mini") toggleFlyout(id);
  else toggleGroup(id);
}

/* 当前项在某个分类下时，自动展开那一层 —— 否则用户进来只看到收起的大类 */
watch(
  () => [props.activeId, props.groups] as const,
  () => {
    const path = new Set<string>();
    const walk = (items: SideNavItem[], ancestors: string[]): boolean => {
      for (const item of items) {
        if (item.id === props.activeId) {
          ancestors.forEach((id) => path.add(id));
          return true;
        }
        if (item.children && walk(item.children, [...ancestors, item.id])) return true;
      }
      return false;
    };
    for (const group of props.groups) walk(group.items, []);
    if (path.size > 0) {
      expandedIds.value = [...new Set([...expandedIds.value, ...path])];
    }
  },
  { immediate: true, deep: true },
);

/* ============================================================
   把当前项滚进视野
   ------------------------------------------------------------
   侧栏项多了以后（文档站有五十多项），打开页面得先看到自己在哪。
   用 block: "nearest" 而不是 "center"：已经在视野里就不滚动，
   避免每次导航都把侧栏抖一下。
   ============================================================ */
const rootEl = ref<HTMLElement | null>(null);

function scrollActiveIntoView(): void {
  const active = rootEl.value?.querySelector<HTMLElement>('[aria-current="page"]');
  active?.scrollIntoView({ block: "nearest" });
}

defineExpose({ scrollActiveIntoView });
</script>
