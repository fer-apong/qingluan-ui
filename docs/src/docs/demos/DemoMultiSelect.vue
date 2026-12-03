<template>
  <div class="ms-demo">
    <UiMultiSelect
      v-if="variant === 'md'"
      v-model="a"
      label="品类"
      :options="options"
      placeholder="请选择品类"
    />

    <UiMultiSelect
      v-else-if="variant === 'filled'"
      v-model="f"
      label="品类"
      :options="options"
      placeholder="请选择品类"
    />

    <UiMultiSelect
      v-else-if="variant === 'collapse'"
      v-model="b"
      label="品类"
      :options="options"
      :collapse-after="2"
    />

    <UiMultiSelect
      v-else-if="variant === 'required'"
      v-model="c"
      label="品类"
      required
      :options="options"
      placeholder="请选择品类"
    />

    <UiMultiSelect
      v-else-if="variant === 'error'"
      v-model="d"
      label="品类"
      required
      error="至少选择一个品类"
      :options="options"
      placeholder="请选择品类"
    />

    <UiMultiSelect
      v-else-if="variant === 'disabled'"
      v-model="e"
      label="品类"
      disabled
      hint="提交后不可更改"
      :options="options"
    />

    <UiMultiSelect
      v-else-if="variant === 'option-disabled'"
      v-model="g"
      label="品类"
      :options="mixed"
      hint="「显示器」暂停供应"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiMultiSelect } from "@/vue";
import type { MultiSelectOption } from "@/vue";

/* ============================================================
   UiMultiSelect 演示岛（单形式）
   ------------------------------------------------------------
   已选项在触发器里以标签形式排开，超过 collapseAfter 折叠成 +N。

   ⚠️ 新增形式时同步改三处：模板、variant 取值、index.ts 的注册名。
   ============================================================ */

withDefaults(
  defineProps<{
    variant?: "md" | "filled" | "collapse" | "required" | "error" | "disabled" | "option-disabled";
  }>(),
  { variant: "md" },
);

const options: MultiSelectOption[] = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "monitor", label: "显示器" },
  { value: "mouse", label: "键鼠外设" },
  { value: "disk", label: "存储设备" },
];

const mixed: MultiSelectOption[] = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "monitor", label: "显示器", disabled: true },
  { value: "mouse", label: "键鼠外设" },
  { value: "disk", label: "存储设备" },
];

const a = ref<(string | number)[]>([]);
const f = ref<(string | number)[]>(["laptop", "monitor"]);
const b = ref<(string | number)[]>(["laptop", "monitor", "mouse", "disk"]);
const c = ref<(string | number)[]>([]);
const d = ref<(string | number)[]>([]);
const e = ref<(string | number)[]>(["laptop"]);
const g = ref<(string | number)[]>(["laptop"]);
</script>

<style scoped>
.ms-demo {
  max-width: 420px;
}
</style>
