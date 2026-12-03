<template>
  <label class="choice table-check">
    <input
      type="checkbox"
      class="choice__input"
      :checked="checked"
      :indeterminate="indeterminate"
      :aria-label="visibleLabel ? undefined : (all ? t('table.selectAll') : t('table.selectRow'))"
      @change="onChange"
    >
    <span class="choice__mark" aria-hidden="true"></span>
    <span v-if="visibleLabel">{{ visibleLabel }}</span>
  </label>
</template>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref } from "vue";
import { TABLE_SELECT_KEY, type TableKey } from "./table-context";
import { useUiLocale } from "../i18n";

/* ============================================================
   UiTableCheck —— 表格行选择勾选框（UiTable / UiDataTable 的部件）
   ---------------------------------------------------------
   行内放 `<UiTableCheck :value="row.id" />`，表头放 `<UiTableCheck all />`。
   勾选状态、全选与半选都由所在表格接管 —— 它是部件，不单独使用。

   ⚠️ 表头那颗勾选框只统计「已渲染的行」：跨页翻动时旧页的键随卸载
      注销，全选永远只对眼前这几行生效。跨页全选不做。
   ⚠️ 可见文字用 label 属性（卡片模式上方工具条用）：label 元素自己
      提供可访问名称，aria-label 必须让位，否则读屏念两遍。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 表头的全选框。传了它就不再代表某一行 */
    all?: boolean;
    /** 这一行的键。与表格的 selected-keys 同一套值 */
    value?: TableKey;
    /** 可见文字。设置了就由它提供可访问名称（不再另发 aria-label） */
    label?: string;
  }>(),
  { all: false, value: undefined, label: undefined },
);

const visibleLabel = computed(() => props.label ?? undefined);

const { t } = useUiLocale();

/* 不在 UiTable 里时退化为普通勾选框（照 UiCollapseItem 的先例）：
   仍然能用，但没有全选与半选。 */
const ctx = inject(TABLE_SELECT_KEY, undefined);

const localChecked = ref(false);

const checked = computed(() => {
  if (!ctx) return localChecked.value;
  return props.all ? ctx.allSelected : ctx.isChecked(props.value as TableKey);
});

const indeterminate = computed(
  () => Boolean(ctx) && props.all && ctx!.someSelected && !ctx!.allSelected,
);

function onChange(event: Event): void {
  const next = (event.target as HTMLInputElement).checked;
  if (!ctx) {
    localChecked.value = next;
    return;
  }
  if (props.all) {
    ctx.toggleAll();
    return;
  }
  ctx.toggle(props.value as TableKey);
}

onMounted(() => {
  if (ctx && !props.all && props.value !== undefined) ctx.register(props.value);
});

onBeforeUnmount(() => {
  if (ctx && !props.all && props.value !== undefined) ctx.unregister(props.value);
});
</script>
