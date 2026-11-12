<template>
  <div
    class="collapse__item"
    :class="{ 'collapse__item--open': open, 'collapse__item--disabled': disabled }"
  >
    <!-- 标题层级由使用方决定：组件不知道自己在页面第几层。
         默认 "p" —— 不进标题导航；面板常做页面分节，建议传 h2/h3。 -->
    <component :is="headingTag" class="collapse__heading">
      <button
        :id="headerId"
        class="collapse__header"
        type="button"
        :aria-expanded="open"
        :aria-controls="panelId"
        :disabled="disabled"
        @click="onClick"
      >
        <!-- 图标位：标题之前。用 v-if 控制插槽自身，**不包一层 div** ——
             空包装元素宽度为 0 但仍吃 flex 的 gap，会把标题推右 8px
             （UiButton 的纯图标偏移就是同一个原因）。 -->
        <span v-if="$slots.icon" class="collapse__icon">
          <slot name="icon" :open="open" />
        </span>

        <slot name="header" :open="open">
          <span class="collapse__title">{{ title }}</span>
        </slot>

        <span v-if="$slots.extra" class="collapse__extra">
          <slot name="extra" :open="open" />
        </span>

        <slot v-if="$slots.arrow" name="arrow" :open="open" />
        <span v-else class="collapse__arrow" aria-hidden="true"></span>
      </button>
    </component>

    <!-- role="region" 让读屏在进入面板时报出「区域：<标题>」。
         inert：折叠时整棵子树从无障碍树与 Tab 顺序里移除。
         ⚠️ 不能只靠 CSS 压高度 —— grid-template-rows: 0fr + overflow: hidden
            只是视觉裁剪，读屏仍会读到里面的全部文字，Tab 也能走进去。 -->
    <div
      :id="panelId"
      class="collapse__panel"
      role="region"
      :aria-labelledby="headerId"
      :inert="open ? undefined : true"
    >
      <!-- 两层：外层被压扁并裁剪，内层承担 padding。
           ⚠️ 不能合成一层 —— padding 不可压缩，写在同一层会让 0fr 的
              最小内容尺寸变成 padding 的高度，收起后仍留一条空白。 -->
      <div class="collapse__body">
        <div class="collapse__content">
          <slot :open="open" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, ref, useId } from "vue";
import { COLLAPSE_KEY, type CollapseName } from "./collapse-context";

/* ============================================================
   UiCollapseItem —— 折叠面板的一项
   ---------------------------------------------------------
   结构按 disclosure 模式做，这是与 Naive UI 最大的差别：

     <button aria-expanded aria-controls>  标题（原生可聚焦、Enter/Space 可开）
     <div role="region" aria-labelledby>   面板

   ⚠️ 实测 Naive UI 的对应组件：标题是 <div>、无 aria-expanded、无 role、
      tabIndex 为 -1、面板内零个可聚焦元素 —— 整个组件没有任何 Tab 停靠点。
      键盘与读屏用户完全拿不到内容。这里不能照抄。

   ⚠️ 用原生 <button> 还顺带解决了三件事：Enter/Space 原生可用、
      读屏自动播报「按钮，已展开 / 已折叠」、disabled 时自动不可聚焦。
      自己写 div + keydown 会漏掉后两条。

   ⚠️ 单独使用时（没包在 UiCollapse 里）自己维护状态：仍然能开合，
      但 accordion 与受控失效。文档写明要包在 UiCollapse 里。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 这一项的名字。不传时用一个内部 id —— 但那样外部就无法受控它 */
    name?: CollapseName;
    /** 标题文字。自定义结构用 #header 插槽 */
    title?: string;
    /** 标题渲染成什么元素。默认 "p"：组件不知道自己在第几层 */
    titleTag?: "p" | "h2" | "h3" | "h4";
    /** 禁用：标题不可点、不可聚焦 */
    disabled?: boolean;
  }>(),
  {
    name: undefined,
    title: "",
    titleTag: "p",
    disabled: false,
  },
);

const uid = useId();
const headerId = `${uid}-header`;
const panelId = `${uid}-panel`;

const ctx = inject(COLLAPSE_KEY, null);

/* 名字必须稳定：name 没传时退回 uid（同一次挂载内不变）。 */
const key = computed<CollapseName>(() => props.name ?? uid);

/* 父容器存在就用它的状态；不在时就地管 ———— 避免整个组件报错。 */
const localOpen = ref(false);
const open = computed(() =>
  ctx ? ctx.isOpen(key.value) : localOpen.value,
);

function onClick(): void {
  if (props.disabled) return;
  if (ctx) ctx.toggle(key.value);
  else localOpen.value = !localOpen.value;
}

const headingTag = computed(() => props.titleTag);
</script>
