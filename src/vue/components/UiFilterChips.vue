<template>
  <UiField
    as="group"
    :label="label"
    :hint="hint"
    :error="error"
    :required="required"
    :optional="optional"
    :disabled="disabled"
  >
    <template #default="{ labelId, describedBy, invalid }">
      <div
        class="checkline"
        role="group"
        :aria-labelledby="label ? labelId : undefined"
        :aria-describedby="describedBy"
        :aria-invalid="invalid"
      >
        <!-- 多选：checkbox。语义天然允许 0..n 个 -->
        <template v-if="multiple">
          <label
            v-for="opt in options"
            :key="String(opt.value)"
            class="checkline__item"
          >
            <input
              type="checkbox"
              :value="opt.value"
              :checked="modelValue.includes(opt.value)"
              :disabled="opt.disabled || disabled"
              @change="toggle(opt.value, ($event.target as HTMLInputElement).checked)"
            >
            {{ opt.label }}
          </label>
        </template>

        <!-- 单选：button + aria-pressed。
             ⚠️ 不用 radio：原生 radio 点了不能取消，而筛选栏必须能回到「不限」。
                role="radio" + 自管 aria-checked 也能做到，但读屏用户会期待方向键
                （radiogroup 的标准交互），而本组件是 Tab 逐个走 —— 给出一个做不到
                的承诺比给一个粗略的语义更糟。用 aria-pressed 与 UiSegmented 一致。 -->
        <button
          v-for="opt in (multiple ? [] : options)"
          :key="String(opt.value)"
          type="button"
          class="checkline__item"
          :aria-pressed="modelValue.includes(opt.value)"
          :disabled="opt.disabled || disabled"
          @click="selectSingle(opt.value)"
        >{{ opt.label }}</button>
      </div>

    </template>
  </UiField>
</template>

<script setup lang="ts">
import UiField from "./UiField.vue";

/* ============================================================
   UiFilterChips —— 行内筛选胶囊
   ─────────────────────────────────────────────────────────
   筛选栏用的胶囊。高度取小号控件档（32px），一排十几个不至于
   占掉半行；触摸设备上视觉不变，点击区单独撑到 44px。

   两种模式，由 multiple 决定（默认多选）：

     multiple=true    checkbox，可选 0..n 个
     multiple=false   button + aria-pressed，只能选一颗，再点取消

   ⚠️ 选中是整块填色，不画勾 —— 加勾会把每项撑宽、文字左移，
      点选时整条筛选栏跟着跳动。
   ⚠️ 需要「勾选」语义时用 UiCheckboxGroup，不要用这个。
   ⚠️ 单选模式与 UiSegmented 的区别：分段控件必须有一项、不换行、不是
      表单字段；这里可以回到「不限」、可换行、带 label / hint / error。
   ============================================================ */

export interface ChipOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

const props = withDefaults(
  defineProps<{
    /** 已选值数组 */
    modelValue?: (string | number)[];
    /** 选项 */
    options: ChipOption[];
    /** 组标题 */
    label?: string;
    /** 帮助文字 */
    hint?: string;
    /** 错误文字 */
    error?: string;
    /** 必填标记：标签后出现 * */
    required?: boolean;
    /** 选填标记：标签后出现「选填」 */
    optional?: boolean;
    /** 单选：一次只能选一颗，再点当前项取消（回到「不限」）。默认多选 */
    multiple?: boolean;
    /** 整组禁用 */
    disabled?: boolean;
  }>(),
  {
    modelValue: () => [],
    label: "",
    hint: "",
    error: "",
    required: false,
    optional: false,
    multiple: true,
    disabled: false,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: (string | number)[]];
}>();

function toggle(value: string | number, checked: boolean): void {
  const next = checked
    ? [...props.modelValue, value]
    : props.modelValue.filter((v) => v !== value);
  emit("update:modelValue", next);
}

/* 单选模式的模型仍是数组（长度 0 或 1），这样 v-model 的类型不随 multiple
   改变 —— 否则 defineProps 无法按另一个 prop 收窄，调用方每个读写点都要
   Array.isArray 收窄，写错还不报错。
   再点当前项 = 取消，回到「不限」；这是筛选栏与分段控件最本质的区别。 */
function selectSingle(value: string | number): void {
  const isOn = props.modelValue.includes(value);
  emit("update:modelValue", isOn ? [] : [value]);
}
</script>
