<template>
  <div class="tabs" :class="{ 'tabs--pill': variant === 'pill' }">
    <div
      class="tabs__list"
      :class="{ 'tabs__list--pill': variant === 'pill' }"
      role="tablist"
      :aria-label="label || t('tabs.label')"
    >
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
        <UiIcon
          v-if="tab.icon"
          :name="tab.icon"
          :size="16"
          class="tabs__icon"
        />
        <span class="tabs__label">{{ tab.label }}</span>
        <!-- 计数不能只靠视觉：读屏要念「3 项」而不是干巴巴一个数字 -->
        <span v-if="tab.count !== undefined" class="tabs__count">
          {{ tab.count }}<span class="u-sr-only"> 项</span>
        </span>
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
      <!-- 内容优先级：具名插槽 > tab.content > 默认插槽 -->
      <slot v-if="$slots[tab.id]" :name="tab.id" />
      <template v-else-if="tab.content">{{ tab.content }}</template>
      <slot v-else />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from "vue";
import { useUiLocale } from "../i18n";
import UiIcon from "./UiIcon.vue";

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

   内容来源三选一，优先级从高到低：
     ① 与 tab.id 同名的具名插槽（复杂结构）
     ② tabs 数组里的 content 字段（纯文字或简单 HTML）
     ③ 默认插槽（所有面板共用同一段内容，演示/占位用）
   ============================================================ */

export interface TabItem {
  /** 唯一标识，同时用作插槽名 */
  id: string;
  /** 显示文字 */
  label: string;
  /**
   * 面板内容（可选）。纯文字或简单 HTML 直接写这里，
   * 复杂结构用同名具名插槽 —— 插槽优先级高于本字段。
   */
  content?: string;
  /** 图标名（Tabler）。渲染在文字前 */
  icon?: string;
  /** 计数角标。读屏会念成「N 项」 */
  count?: number;
}

const { t } = useUiLocale();

const props = withDefaults(
  defineProps<{
    tabs: TabItem[];
    /** 受控的当前项 */
    modelValue?: string;
    /** tablist 的可访问名称。不传时取语言包 */
    label?: string;
    /**
     * 外观：underline 下划线式（内容型切换）
     *       pill     药丸式（筛选场景，可带图标与计数）
     */
    variant?: "underline" | "pill";
  }>(),
  { modelValue: undefined, label: "", variant: "underline" },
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
