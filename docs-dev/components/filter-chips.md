# UiFilterChips 行内筛选胶囊

筛选栏用的多选胶囊，一排十几个也不占半行。

## ① 外观

见文档站「表单与交互」页 05 节「行内标签式」。高度取小号控件档 32px，
选中态整块填色、不画勾。

<!-- demo: choice -->

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiFilterChips } from "ui-standards";

const picked = ref<(string | number)[]>(["laptop"]);
const options = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "monitor", label: "显示器" },
  { value: "mouse", label: "键鼠外设" },
  { value: "disk", label: "存储设备" },
];
</script>

<template>
  <UiFilterChips v-model="picked" label="品类筛选" :options="options" />
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `(string \| number)[]` | `[]` | 已选值数组 |
| `options` | `ChipOption[]` | — | **必需**。每项 `{ value, label, disabled? }` |
| `label` | `string` | `""` | 组标题（视觉上不一定显示，但读屏会播报） |
| `hint` | `string` | `""` | 帮助文字 |
| `error` | `string` | `""` | 错误文字 |
| `disabled` | `boolean` | `false` | 整组禁用 |

## ④ 事件与插槽

| 名称 | 类型 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: (string \| number)[]) => void` | 任一胶囊勾选或取消时，发出新数组 |

无插槽。

## ⑤ 交互与键盘

- 点击胶囊切换选中。
- 键盘：`Tab` 逐个聚焦，`Space` 切换。
- 读屏：容器 `role="group"` + `aria-labelledby`。
- **视觉高度固定 32px，触摸设备上不变**；点击区单独用伪元素撑到 44px，
  所以看起来紧凑、点起来够大。

## ⑥ 边界

- **不画勾。** 选中就是整块填色。加勾会把每项撑宽、文字左移，点选时整条筛选栏
  跟着跳动。需要明确的勾选语义请用 `UiCheckboxGroup`。
- **不支持「+N」折叠。** 选项太多时自己控制显示哪些。
- **不支持搜索。** 选项超过 10 个又需要搜索时，改用 `UiPopover` 承载的搜索面板。
- **不是分段控件。** 分段控件单选、整体一个容器；胶囊多选、每项独立。
- **不支持图标或计数。** 只有文字。
