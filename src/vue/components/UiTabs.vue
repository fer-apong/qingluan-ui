<template>
  <div class="tabs">
    <div class="tabs__list" role="tablist" :aria-label="label">
      <button
        v-for="(tab, index) in tabs"
        :key="tab.id"
        :id="`${idBase}-tab-${tab.id}`"
        type="button"
        role="tab"
        class="tabs__tab"
        :class="{ 'is-active': tab.id === activeId }"
        :aria-selected="tab.id === activeId"
        :aria-controls="`${idBase}-panel-${tab.id}`"
        :tabindex="tab.id === activeId ? 0 : -1"
        @click="select(tab.id)"
        @keydown="onKeydown($event, index)"
      >
        {{ tab.label }}
      </button>
    </div>

    <div
      v-for="tab in tabs"
      v-show="tab.id === activeId"
      :id="`${idBase}-panel-${tab.id}`"
      :key="`panel-${tab.id}`"
      role="tabpanel"
      class="tabs__panel"
      :aria-labelledby="`${idBase}-tab-${tab.id}`"
      tabindex="0"
    >
      <slot :name="tab.id" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from "vue";

/* ============================================================
   UiTabs —— 标签页
   ─────────────────────────────────────────────────────────
   无障碍要点（WAI-ARIA Tabs 模式）：
     · role="tablist" / "tab" / "tabpanel"
     · 只有当前 tab 可 Tab 聚焦（roving tabindex）
     · ← → 切换焦点，Home/End 跳首尾
     · 激活即切换面板（不要求先 Enter）
     · 面板带 tabindex="0"，键盘用户能进去读内容

   SSR：useId() 生成稳定前缀，避免水合时 aria-controls 指向错位。
   ============================================================ */

export interface TabItem {
  /** 唯一标识，同时用作插槽名 */
  id: string;
  /** 显示文字 */
  label: string;
}

const props = withDefaults(
  defineProps<{
    tabs: TabItem[];
    /** 受控的当前项 */
    modelValue?: string;
    /** tablist 的可访问名称 */
    label?: string;
  }>(),
  { modelValue: undefined, label: "标签页" },
);

const emit = defineEmits<{
  "update:modelValue": [value: string];
}>();

const idBase = useId();
const internal = ref(props.tabs[0]?.id ?? "");

const activeId = computed(() => props.modelValue ?? internal.value);

watch(
  () => props.tabs,
  (list) => {
    // 当前项被移除时退回第一项，避免出现空白面板
    if (list.length > 0 && !list.some((t) => t.id === activeId.value)) {
      internal.value = list[0]!.id;
    }
  },
);

function select(id: string): void {
  internal.value = id;
  emit("update:modelValue", id);
}

function onKeydown(event: KeyboardEvent, index: number): void {
  const list = props.tabs;
  if (list.length === 0) return;

  let next = index;
  switch (event.key) {
    case "ArrowRight":
      next = (index + 1) % list.length;
      break;
    case "ArrowLeft":
      next = (index - 1 + list.length) % list.length;
      break;
    case "Home":
      next = 0;
      break;
    case "End":
      next = list.length - 1;
      break;
    default:
      return;
  }

  event.preventDefault();
  const target = list[next];
  if (!target) return;
  select(target.id);

  // 焦点跟着走（roving tabindex）
  const el = document.getElementById(`${idBase}-tab-${target.id}`);
  el?.focus();
}
</script>
