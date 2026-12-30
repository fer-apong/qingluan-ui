<template>
  <div class="dept-select">
    <button
      type="button"
      class="dept-select__trigger"
      :class="{ 'dept-select__trigger--empty': !modelValue }"
      @click="open = !open"
    >
      <span class="dept-select__text">{{ label }}</span>
      <UiIcon :name="open ? 'chevron-up' : 'chevron-down'" :size="16" />
    </button>
    <!-- 内联展开树（非浮层）：抽屉/弹窗容器各有自己的层叠上下文，
         UiPopover teleport 到 body 的弹层会被 top-layer(dialog) 与
         抽屉遮挡（真机实锚）——容器无关的内联块是唯一在两类容器里
         都可靠的形态 -->
    <div v-if="open" class="dept-select__pop">
      <UiTree
        :items="items"
        label="组织架构"
        :label-visible="false"
        :selected="modelValue"
        :expanded="expandedIds"
        @update:expanded="expandedIds = $event"
        @update:selected="onPick"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 部门树选择（admin 胶水件，§8.9：不新造框架组件，胶水放 web/src/components）。
 * 内联展开形态：触发器下方直接渲染 UiTree（带边框块），不用 UiPopover——
 * 弹层 teleport 到 body 后 z=--z-overlay，在 showModal 弹窗（top-layer）
 * 与抽屉两类容器里都被遮挡（0.5.26 真机实锚）。
 * 消费方：UsersPage 抽屉部门栏（必填）、OrgPage 挪上级目标选择。
 * 数据源 /org/tree（调用方各自拉取，传 items 进来即可）。
 */
import { computed, ref, watch } from "vue";
import { UiIcon, UiTree } from "ui-standards";
import type { TreeItem, TreeKey } from "ui-standards";

const props = defineProps<{
  /** null = 未选（调用方区分「显式选根级=空串」与「未选=null」） */
  modelValue: string | null;
  items: TreeItem[];
  /** id → 完整路径（显示选中值用；调用方从自己的 depts map 拼接） */
  pathOf: (id: string) => string;
  placeholder?: string;
}>();

const emit = defineEmits<{ "update:modelValue": [value: string] }>();

const open = ref(false);

/* 弹开即全展开：三层树全量可见，用户点行内文字直接选（不用再点一次
   展开钮——维护者走查反馈）。items 变化（外部重拉）时重算 */
const expandedIds = ref<TreeKey[]>([]);
const allExpand = (items: TreeItem[], acc: TreeKey[] = []): TreeKey[] => {
  for (const item of items) {
    if (item.children?.length) {
      acc.push(item.id);
      allExpand(item.children, acc);
    }
  }
  return acc;
};
watch(() => props.items, (items) => {
  expandedIds.value = allExpand(items);
}, { immediate: true, deep: true });

const label = computed(() => {
  if (!props.modelValue) return props.placeholder ?? "请选择部门";
  return props.pathOf(props.modelValue);
});

function onPick(key: TreeKey | null) {
  if (key == null) return;
  emit("update:modelValue", String(key));
  open.value = false;
}
</script>

<style>
.dept-select {
  display: block;
  width: 100%;
}
.dept-select__trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 0 12px;
  height: var(--control-h, 36px);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  font: inherit;
  cursor: pointer;
  text-align: left;
}
.dept-select__trigger--empty {
  color: var(--text-muted);
}
.dept-select__text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dept-select__pop {
  margin-top: var(--space-1);
  padding: var(--space-2);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  max-height: 220px;
  overflow-y: auto;
}
</style>
