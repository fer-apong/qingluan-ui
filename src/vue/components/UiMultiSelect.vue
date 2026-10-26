<template>
  <div class="field">
    <span v-if="label" :id="labelId" class="field__label">{{ label }}</span>

    <UiPopover
      class="select-trigger"
      role="dialog"
      :offset="8"
      @update:model-value="open = $event"
    >
      <template #trigger>
        <span v-if="selectedLabels.length === 0" class="select-trigger__placeholder">
          {{ placeholder || t("multiselect.placeholder") }}
        </span>
        <template v-else>
          <span
            v-for="item in visibleTags"
            :key="String(item.value)"
            class="tag tag--brand"
          >
            {{ item.label }}
            <button
              type="button"
              class="tag__remove"
              :aria-label="t('multiselect.remove')"
              @click.stop="remove(item.value)"
            >×</button>
          </span>
          <span v-if="hiddenCount > 0" class="tag">+{{ hiddenCount }}</span>
        </template>
      </template>

      <input
        class="input"
        :value="keyword"
        :placeholder="t('multiselect.search')"
        :aria-label="t('multiselect.search')"
        @input="keyword = ($event.target as HTMLInputElement).value"
      >

      <div v-if="filtered.length === 0" class="dropdown__item" aria-disabled="true">
        {{ t("multiselect.empty") }}
      </div>
      <button
        v-for="opt in filtered"
        :key="String(opt.value)"
        type="button"
        class="dropdown__item"
        :aria-pressed="modelValue.includes(opt.value)"
        @click="toggle(opt.value)"
      >
        <span class="ck" :class="{ 'ck--on': modelValue.includes(opt.value) }" aria-hidden="true"></span>
        {{ opt.label }}
      </button>
    </UiPopover>

    <span v-if="error" class="field__error">{{ error }}</span>
    <span v-if="hint" class="field__hint">{{ hint }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useId } from "vue";
import UiPopover from "./UiPopover.vue";
import { useUiLocale } from "../i18n";

/* ============================================================
   UiMultiSelect —— 多选下拉（带搜索）
   ------------------------------------------------------------
   已选项以标签形式显示在触发器里，超过 collapseAfter 个折叠成 +N。
   面板由 UiPopover 承载 —— 定位、翻转、外部点击、Esc 全部交给它。

   ⚠️ 不要用逗号拼接已选项：删除单项时很难点中，长列表还会撑破布局。
   ⚠️ 面板里必须有搜索。多选通常意味着长列表，没有搜索只能靠滚。
   ============================================================ */

export interface MultiSelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

const props = withDefaults(
  defineProps<{
    /** 已选值数组 */
    modelValue?: (string | number)[];
    /** 选项 */
    options: MultiSelectOption[];
    /** 标签 */
    label?: string;
    /** 帮助文字 */
    hint?: string;
    /** 错误文字 */
    error?: string;
    /** 未选择时的占位文字 */
    placeholder?: string;
    /** 超过几个折叠成 +N */
    collapseAfter?: number;
    /** 禁用 */
    disabled?: boolean;
  }>(),
  {
    modelValue: () => [],
    label: "",
    hint: "",
    error: "",
    placeholder: "",
    collapseAfter: 2,
    disabled: false,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: (string | number)[]];
}>();

const { t } = useUiLocale();
const uid = useId();
const labelId = computed(() => `multi-${uid}-label`);

const open = ref(false);
const keyword = ref("");

const selectedLabels = computed(() =>
  props.options.filter((opt) => props.modelValue.includes(opt.value)),
);

const visibleTags = computed(() => {
  /* 折叠时把最后一位让给 +N，所以可见数要减一 */
  if (selectedLabels.value.length <= props.collapseAfter) return selectedLabels.value;
  return selectedLabels.value.slice(0, props.collapseAfter);
});

const hiddenCount = computed(() =>
  Math.max(0, selectedLabels.value.length - visibleTags.value.length),
);

const filtered = computed(() => {
  const q = keyword.value.trim().toLowerCase();
  if (!q) return props.options;
  return props.options.filter((opt) => opt.label.toLowerCase().includes(q));
});

function toggle(value: string | number): void {
  const next = props.modelValue.includes(value)
    ? props.modelValue.filter((v) => v !== value)
    : [...props.modelValue, value];
  emit("update:modelValue", next);
}

function remove(value: string | number): void {
  emit(
    "update:modelValue",
    props.modelValue.filter((v) => v !== value),
  );
}
</script>
