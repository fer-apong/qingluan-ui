<template>
  <div
    ref="rootEl"
    class="segmented"
    :class="{ 'segmented--glide': glideOn }"
    role="group"
    :aria-label="label || t('segmented.label')"
  >
    <button
      v-for="opt in options"
      :key="String(opt.value)"
      type="button"
      class="segmented__item"
      :class="{ 'is-visual-active': opt.value === visualValue }"
      :aria-pressed="opt.value === modelValue"
      :disabled="opt.disabled"
      @click="select(opt.value)"
    ><span class="segmented__label">{{ opt.label }}</span></button>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { attachGlide, type GlideHandle } from "../composables/useGlide";
import { useUiLocale } from "../i18n";

const { t } = useUiLocale();
/* ============================================================
   UiSegmented —— 分段控件
   ─────────────────────────────────────────────────────────
   用于「切换状态」而不是「执行动作」：点了只是换个视图或筛选条件，
   不触发提交。执行动作请用 UiButton / 按钮组。

   ⚠️ aria-pressed 是切换语义。给动作按钮挂上它，读屏会念成
      「可开关的按钮」—— 这就是按钮组与分段控件的本质区别。

   ⚠️ 这里用 role="group" 而不是 tablist：分段控件的选项通常不
      对应独立面板。若确实对应面板，请用 UiTabs。
   ============================================================ */

export interface SegmentedOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

const props = withDefaults(
  defineProps<{
    /** 当前选中值 */
    modelValue?: string | number;
    /** 选项 */
    options: SegmentedOption[];
    /** 组的可访问名称。不传时取语言包 */
    label?: string;
  }>(),
  { modelValue: "", label: "" },
);

const emit = defineEmits<{
  "update:modelValue": [value: string | number];
}>();

/* 滑块家族（小）：选中块的底色挪到滑行的指示器上（机制见 useGlide
   顶部注释，规约见 DEVELOPMENT.md §13）。--glide 类挂载后才加上：
   无 JS / SSR 首屏的选中态仍是选项自带的实心底，渐进增强。
   视觉选中（is-visual-active）等胶囊到位才交接；aria-pressed 语义
   点击即更新 —— 飞行途中目标项保持灰度。 */
const rootEl = ref<HTMLElement | null>(null);
const glideOn = ref(false);
const visualValue = ref(props.modelValue);
let glide: GlideHandle | null = null;

onMounted(async () => {
  await nextTick();
  glideOn.value = true;
  await nextTick();
  if (!rootEl.value) return;
  glide = attachGlide({
    getContainer: () => rootEl.value,
    selectors: [
      '.segmented__item[aria-pressed="true"]',
      '.segmented__item[aria-selected="true"]',
    ],
    pillClass: "segmented__glide",
    onArrive: () => {
      visualValue.value = props.modelValue;
    },
  });
});

watch(
  () => props.modelValue,
  async () => {
    visualValue.value = "";
    await nextTick();
    glide?.move(true);
  },
);

watch(
  () => props.options,
  async () => {
    await nextTick();
    /* 结构变化（选项增删）：跳切，不与滑行叠加 —— 规约第 1 条 */
    glide?.move(false);
  },
  { deep: true },
);

onBeforeUnmount(() => {
  glide?.detach();
  glide = null;
});

function select(value: string | number): void {
  if (value === props.modelValue) return;
  emit("update:modelValue", value);
}
</script>
