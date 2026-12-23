<template>
  <UiField
    :label="label"
    :hint="hint"
    :error="error"
    :required="required"
    :optional="optional"
    :disabled="disabled"
  >
    <template #default="{ id, labelId, describedBy, invalid, disabled: isDisabled }: any">
      <UiPopover
        :id="id"
        class="select-trigger"
        :class="[
          size !== 'md' ? `select-trigger--${size}` : '',
          { 'input--error': Boolean(error) },
        ]"
        role="dialog"
        :offset="8"
        as="div"
        :disabled="isDisabled"
        :aria-labelledby="label ? labelId : undefined"
        :aria-describedby="describedBy"
        :aria-invalid="invalid"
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

      <div class="ms-panel" @keydown="onPanelKeydown">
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
          :disabled="opt.disabled"
          :aria-pressed="modelValue.includes(opt.value)"
          @click="toggle(opt.value)"
        >
          <span class="ck" :class="{ 'ck--on': modelValue.includes(opt.value) }" aria-hidden="true"></span>
          {{ opt.label }}
        </button>
      </div>
      </UiPopover>
    </template>
  </UiField>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import UiField from "./UiField.vue";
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
    /** 必填标记：标签后出现 * */
    required?: boolean;
    /** 选填标记：标签后出现「选填」 */
    optional?: boolean;
    /** 未选择时的占位文字 */
    placeholder?: string;
    /** 超过几个折叠成 +N */
    collapseAfter?: number;
    /** 尺寸档：与 input / btn 同一组令牌，同档同高同圆角（外接盒）。
     *  多选带 tag 属内容增长控件——档位是基准高，标签换行只准向上长。 */
    size?: "sm" | "md" | "lg";
    /** 禁用 */
    disabled?: boolean;
  }>(),
  {
    modelValue: () => [],
    label: "",
    hint: "",
    error: "",
    required: false,
    optional: false,
    placeholder: "",
    collapseAfter: 2,
    size: "md",
    disabled: false,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: (string | number)[]];
}>();

const { t } = useUiLocale();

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

/* 面板内的方向键导航。role="dialog" 的浮层里焦点不自动走位，
   没有这段时用户只能靠 Tab 一项项挪 —— 多选列表动辄十几项。
   在搜索框里按 ↑ / ↓ 直接落到第一项。 */
function onPanelKeydown(event: KeyboardEvent): void {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  const root = event.currentTarget as HTMLElement;
  const list = Array.from(
    root.querySelectorAll<HTMLElement>(
      '.dropdown__item:not(:disabled):not([aria-disabled="true"])',
    ),
  );
  if (list.length === 0) return;
  event.preventDefault();
  const current = list.indexOf(document.activeElement as HTMLElement);
  const next =
    current < 0
      ? 0
      : event.key === "ArrowDown"
        ? Math.min(current + 1, list.length - 1)
        : Math.max(current - 1, 0);
  list[next]?.focus();
}
</script>
