<template>
  <div class="step-tabs">
    <div
      class="step-tabs__list"
      role="tablist"
      :aria-label="label || t('stepTabs.label')"
    >
      <button
        v-for="(step, index) in steps"
        :key="step.id"
        :id="`${idBase}-tab-${step.id}`"
        type="button"
        role="tab"
        class="step-tabs__tab"
        :aria-selected="step.id === activeId"
        :aria-controls="`${idBase}-panel-${step.id}`"
        :tabindex="step.id === activeId ? 0 : -1"
        @click="select(step.id)"
        @keydown="onKeydown($event, index)"
      >
        <span class="step-tabs__marker" aria-hidden="true">{{ index + start }}</span>
        <span class="step-tabs__label">{{ step.label }}</span>
      </button>
    </div>

    <div
      v-for="step in steps"
      v-show="step.id === activeId"
      :id="`${idBase}-panel-${step.id}`"
      :key="`panel-${step.id}`"
      role="tabpanel"
      class="step-tabs__panel"
      :aria-labelledby="`${idBase}-tab-${step.id}`"
      tabindex="0"
    >
      <!-- 面板内容一律走具名插槽（插槽名 = step.id）。
           不给默认插槽兜底：四个步骤共用一个插槽只会得到「切了但内容不变」，
           那正是这个组件要解决的问题。 -->
      <slot :name="step.id" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from "vue";
import { useUiLocale } from "../i18n";

/* ============================================================
   UiStepTabs —— 可点击的步骤导航 + 面板
   ─────────────────────────────────────────────────────────
   和 UiSteps 的区别：
     UiSteps   纯展示，显示「进行到第几步」，不可点
     UiStepTabs 导航 + 内容，「点第几步就看第几步的内容」

   为什么用标签页语义而不是「步骤」语义：
     步骤条暗示顺序进度（aria-current="step"），读屏会念「当前步骤」；
     而这里的本质是「点哪一步显示哪一段内容」，四段是并列的，可以
     任意跳转。用 WAI-ARIA Tabs 模式才与实际行为一致：
       · role="tablist" / "tab" / "tabpanel"
       · 只有当前项可 Tab 聚焦（roving tabindex）
       · ← → 切换，Home / End 跳首尾
       · 面板带 tabindex="0"，键盘用户能进去读内容

   ⚠️ 这是导航，不是向导：它不校验、不推进、不阻止跳步。
      需要「必须按顺序填完才能下一步」时，用按钮自己控制 modelValue。

   SSR：useId() 生成稳定前缀，避免水合时 aria-controls 指向错位。
   ============================================================ */

export interface StepTabItem {
  /** 唯一标识，同时用作插槽名 */
  id: string;
  /** 步骤名。显示在序号右侧 */
  label: string;
}

const { t } = useUiLocale();

const props = withDefaults(
  defineProps<{
    /** 步骤列表 */
    steps: StepTabItem[];
    /** 受控的当前步骤 id */
    modelValue?: string;
    /** tablist 的可访问名称。不传时取语言包 */
    label?: string;
    /** 起始序号，默认 1。传 0 则从 0 开始编号 */
    start?: number;
  }>(),
  { modelValue: undefined, label: "", start: 1 },
);

const emit = defineEmits<{
  "update:modelValue": [value: string];
}>();

const idBase = useId();
const internal = ref(props.steps[0]?.id ?? "");

const activeId = computed(() => props.modelValue ?? internal.value);

/* 当前步骤被移除时退回第一步，避免出现空白面板 */
watch(
  () => props.steps,
  (list) => {
    if (list.length > 0 && !list.some((s) => s.id === activeId.value)) {
      internal.value = list[0]!.id;
    }
  },
);

function select(id: string): void {
  internal.value = id;
  emit("update:modelValue", id);
}

function onKeydown(event: KeyboardEvent, index: number): void {
  const list = props.steps;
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

  document.getElementById(`${idBase}-tab-${target.id}`)?.focus();
}
</script>
