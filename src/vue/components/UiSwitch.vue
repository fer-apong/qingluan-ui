<template>
  <div class="field">
    <label class="switch" :class="{ 'switch--sm': size === 'sm', 'switch--disabled': disabled }">
      <input
        type="checkbox"
        class="switch__input"
        :checked="modelValue"
        :disabled="disabled"
        :name="name"
        :aria-describedby="describedBy"
        role="switch"
        @change="onChange"
      >
      <span class="switch__track" aria-hidden="true"></span>
      <span v-if="label || $slots.default"><slot>{{ label }}</slot></span>
    </label>

    <span v-if="error" :id="errorId" class="field__error">{{ error }}</span>
    <span v-if="hint" :id="hintId" class="field__hint">{{ hint }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed, useId } from "vue";

/* ============================================================
   UiSwitch —— 开关
   ─────────────────────────────────────────────────────────
   用于「立即生效」的设置：拨动即改变，不经过表单提交。填完再提交
   的场景用 UiCheckbox —— 两者混用会让用户不确定是否已生效。

   ⚠️ 视觉上是开关，语义上仍是 checkbox；额外加 role="switch"
      让读屏播报「开关，已打开」而不是「复选框，已勾选」。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 是否开启 */
    modelValue?: boolean;
    /** 右侧文字 */
    label?: string;
    /** 帮助文字 */
    hint?: string;
    /** 错误文字 */
    error?: string;
    /** 尺寸 */
    size?: "sm" | "md";
    /** 禁用 */
    disabled?: boolean;
    /** 表单字段名 */
    name?: string;
  }>(),
  {
    modelValue: false,
    label: "",
    hint: "",
    error: "",
    size: "md",
    disabled: false,
    name: undefined,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  change: [value: boolean];
}>();

const uid = useId();
const hintId = computed(() => `switch-${uid}-hint`);
const errorId = computed(() => `switch-${uid}-error`);
const describedBy = computed(() => {
  const ids = [props.error ? errorId.value : "", props.hint ? hintId.value : ""]
    .filter(Boolean)
    .join(" ");
  return ids || undefined;
});

function onChange(event: Event): void {
  const checked = (event.target as HTMLInputElement).checked;
  emit("update:modelValue", checked);
  emit("change", checked);
}
</script>
