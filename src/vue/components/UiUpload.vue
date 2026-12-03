<template>
  <div class="field">
    <span v-if="label" class="field__label">{{ label }}</span>

    <label
      class="upload"
      :class="{ 'upload--sm': size === 'sm', 'upload--over': isOver, 'upload--disabled': disabled }"
      @dragover.prevent="onDragOver"
      @dragleave.prevent="onDragLeave"
      @drop.prevent="onDrop"
    >
      <span v-if="size !== 'sm'" class="upload__icon">
        <UiIcon name="cloud-upload" :size="32" />
      </span>

      <span class="upload__title">
        {{ isOver ? dropText : t("upload.drop") }}
        <em v-if="!isOver">{{ t("upload.pick") }}</em>
      </span>
      <span v-if="hint" class="upload__hint">{{ hint }}</span>

      <input
        ref="inputEl"
        type="file"
        :accept="accept"
        :multiple="multiple"
        :disabled="disabled"
        hidden
        @change="onChange"
      >
    </label>

    <span v-if="error" class="field__error">{{ error }}</span>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import UiIcon from "./UiIcon.vue";
import { useUiLocale } from "../i18n";

/* ============================================================
   UiUpload —— 文件上传区
   ------------------------------------------------------------
   只管「选文件」这一步：拖拽、点击、过滤 accept。上传本身
   （发请求、进度、失败重试）由使用方在 change 里自己做 ——
   组件不内置请求逻辑，否则就绑定了后端的接口形态。

   ⚠️ 大小限制必须写在 hint 里，在选择文件前就说清楚。
      等传完了才提示"超过 10MB"，用户白等一场。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 标签文字 */
    label?: string;
    /** 提示文字。**在这里写清格式与大小限制** */
    hint?: string;
    /** 错误文字 */
    error?: string;
    /** 接受的类型，如 "image/*,.pdf" */
    accept?: string;
    /** 是否多选 */
    multiple?: boolean;
    /** 尺寸。sm 用于嵌在表单里 */
    size?: "sm" | "md";
    /** 禁用 */
    disabled?: boolean;
  }>(),
  {
    label: "",
    hint: "",
    error: "",
    accept: undefined,
    multiple: false,
    size: "md",
    disabled: false,
  },
);

const emit = defineEmits<{
  /** 用户选完文件（或拖入）。不做任何请求，由使用方处理 */
  select: [files: File[]];
}>();

const { t } = useUiLocale();
const inputEl = ref<HTMLInputElement | null>(null);
const isOver = ref(false);
const dropText = "松开即可上传";

function emitFiles(list: FileList | null): void {
  if (!list || list.length === 0) return;
  emit("select", Array.from(list));
}

function onChange(event: Event): void {
  emitFiles((event.target as HTMLInputElement).files);
  /* 允许连续选同一个文件：不清空的话第二次 change 不触发 */
  if (inputEl.value) inputEl.value.value = "";
}

function onDragOver(): void {
  if (props.disabled) return;
  isOver.value = true;
}

function onDragLeave(): void {
  isOver.value = false;
}

function onDrop(event: DragEvent): void {
  isOver.value = false;
  if (props.disabled) return;
  emitFiles(event.dataTransfer?.files ?? null);
}
</script>
