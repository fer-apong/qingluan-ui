<template>
  <div
    class="segmented"
    role="group"
    :aria-label="label || t('segmented.label')"
  >
    <button
      v-for="opt in options"
      :key="String(opt.value)"
      type="button"
      class="segmented__item"
      :aria-pressed="opt.value === modelValue"
      :disabled="opt.disabled"
      @click="select(opt.value)"
    >{{ opt.label }}</button>
  </div>
</template>

<script setup lang="ts">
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

function select(value: string | number): void {
  if (value === props.modelValue) return;
  emit("update:modelValue", value);
}
</script>
