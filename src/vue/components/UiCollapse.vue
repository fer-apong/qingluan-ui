<template>
  <div class="collapse">
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed, provide, ref, watch } from "vue";
import { COLLAPSE_KEY, type CollapseName } from "./collapse-context";

/* ============================================================
   UiCollapse —— 折叠面板（容器）
   ---------------------------------------------------------
   只管一件事：哪些项是展开的。每项的结构与内容由 UiCollapseItem 写。

   ⚠️ 受控与非受控都要能用（仓库规矩）：
        <UiCollapse v-model:expanded="open">      受控
        <UiCollapse :default-expanded="['a']">    非受控
        <UiCollapse>                              自己管，全收起
      `expanded` 传了 undefined 才算非受控 —— 传 null 是「受控且全收起」，
      两者必须区分，否则「点一下又弹回来」这种 bug 无从查起。

   ⚠️ accordion 模式下 expanded 是**单值**（string | number | null），
      不是数组。这与 Naive UI 一致，但要在类型与文档里写死 ——
      数组与单值混用时「同时只开一个」的保证会静默失效。

   ⚠️ 折叠时不销毁内容（见 CSS 里那段的说明）：能过渡、能 Ctrl+F、
      表单值不丢。代价是重内容仍在跑，那种场景自己加 v-if。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 受控的展开项。accordion 模式下是单值；不传 undefined 才是非受控 */
    expanded?: CollapseName | CollapseName[] | null;
    /** 非受控的初始展开项。accordion 模式下传单值 */
    defaultExpanded?: CollapseName | CollapseName[];
    /** 手风琴模式：同时只展开一项 */
    accordion?: boolean;
  }>(),
  {
    expanded: undefined,
    defaultExpanded: () => [],
    accordion: false,
  },
);

const emit = defineEmits<{
  "update:expanded": [names: CollapseName[] | CollapseName | null];
  /** 任意一项被开或关。name 是这一项，open 是它的新状态 */
  toggle: [name: CollapseName, open: boolean];
}>();

/* 受控判据：undefined 才是非受控。null 是合法的受控值（全收起）。 */
const isControlled = computed(() => props.expanded !== undefined);

function normalize(v: CollapseName | CollapseName[] | null | undefined): CollapseName[] {
  if (v === undefined || v === null) return [];
  return Array.isArray(v) ? [...v] : [v];
}

const inner = ref<CollapseName[]>(normalize(props.defaultExpanded));

/* 受控值变化时同步内部副本 —— 不这样做的话，使用者把 expanded 从外部
   改成别的值时，UI 不会跟着动（只有点击才会）。 */
watch(
  () => props.expanded,
  (v) => {
    if (isControlled.value) inner.value = normalize(v);
  },
  { immediate: true },
);

const openNames = computed(() =>
  isControlled.value ? normalize(props.expanded) : inner.value,
);

function isOpen(name: CollapseName): boolean {
  return openNames.value.includes(name);
}

function toggle(name: CollapseName): void {
  const open = isOpen(name);
  const next = props.accordion
    ? open
      ? []
      : [name]
    : open
      ? openNames.value.filter((n) => n !== name)
      : [...openNames.value, name];

  inner.value = next;

  emit("toggle", name, !open);
  /* 受控时也要发 —— 不发给使用者，使用者的 model 就永远停在旧值。
     判据是「构件是不是受控」，不是「要不要同步」。 */
  emit("update:expanded", props.accordion ? (next[0] ?? null) : next);
}

provide(COLLAPSE_KEY, {
  isOpen,
  toggle,
  get accordion() {
    return props.accordion;
  },
});
</script>
