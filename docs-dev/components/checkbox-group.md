# UiCheckboxGroup 多选组

一组复选框，带组标题和整组禁用。

## ① 外观

见文档站「表单与交互」页 05 节「基础」。纵向默认，≤4 项可改横向。

<!-- demo: choice -->

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiCheckboxGroup } from "ui-standards";

const selected = ref<(string | number)[]>(["laptop"]);
const options = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "monitor", label: "显示器" },
  { value: "mouse", label: "键鼠外设" },
  { value: "disk", label: "存储设备", disabled: true },
];
</script>

<template>
  <UiCheckboxGroup v-model="selected" label="品类" :options="options" />
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `(string \| number)[]` | `[]` | 已选值数组 |
| `options` | `ChoiceOption[]` | — | **必需**。每项 `{ value, label, disabled? }` |
| `label` | `string` | `""` | 组标题 |
| `hint` | `string` | `""` | 帮助文字 |
| `error` | `string` | `""` | 错误文字 |
| `direction` | `"column" \| "row"` | `"column"` | 排列方向。选项 ≤4 个时用 `row` |
| `disabled` | `boolean` | `false` | 整组禁用 |
| `name` | `string` | — | 表单字段名 |

## ④ 事件与插槽

| 名称 | 类型 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: (string \| number)[]) => void` | 任一选项勾选或取消时，发出**新数组**（不改原数组） |

无插槽。选项只能由 `options` 定义。

## ⑤ 交互与键盘

- 点击文字或方框都能切换 —— 整个 `<label>` 可点。
- 键盘：`Tab` 逐个聚焦选项，`Space` 切换。
- 读屏：容器是 `role="group"` + `aria-labelledby` 指向组标题，
  进入这组时先播报组名。
- 勾选标记是旋转的边框画的，跟随主题色。

## ⑥ 边界

- **不支持每项各自的说明文字。** 选项只有一行 label。需要"标题 + 一句说明"的
  卡片式选择，目前没有组件，用 `.choice-card` 类自己拼。
- **不支持全选 / 反选按钮。** 需要时自己加按钮并操作 `modelValue`。
- **不接受自定义选项渲染。** 不能给某项加图标或徽标。
- **不发单个值事件。** 只有整个数组的 `update:modelValue`；需要知道"具体哪项变了"
  请自己比对前后数组。
