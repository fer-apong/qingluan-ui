# UiCardSelect 卡片式单选

选项需要一句说明才能判断时用（方案、配送方式、套餐）。

## ① 外观

见文档站「表单与交互」页 05 节的卡片式演示。整块可点，选中态描边 + 浅底。

<!-- demo: card-select -->

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiCardSelect } from "ui-standards";

const plan = ref("std");
const options = [
  { value: "std", label: "标准装", desc: "适合团队日常使用，10 件/套" },
  { value: "trial", label: "试用装", desc: "适合小团队试用，2 件/套" },
];
</script>

<template>
  <UiCardSelect v-model="plan" label="选择方案" :options="options" />
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `string \| number` | `""` | 当前选中值 |
| `options` | `CardOption[]` | — | **必需**。每项 `{ value, label, desc?, disabled? }` |
| `label` | `string` | `""` | 组标题 |
| `hint` | `string` | `""` | 帮助文字 |
| `error` | `string` | `""` | 错误文字 |
| `disabled` | `boolean` | `false` | 整组禁用 |
| `name` | `string` | 自动生成 | 表单字段名 |

## ④ 事件与插槽

| 名称 | 类型 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: string \| number) => void` | 选中某张卡片时 |

无插槽。卡片内容只有标题 + 一句说明。

## ⑤ 交互与键盘

- 点击卡片任意位置选中。
- 键盘：`Tab` 进入组，方向键在卡片间移动并选中（原生 radio 行为）。
- 读屏：外层 `role="radiogroup"` + `aria-labelledby` 指向组标题。

## ⑥ 边界

- **只支持单选。** 多选卡片式没有组件，多选用 `UiCheckboxGroup`。
- **每张卡片只能有一句说明**，不能多段、不能放图标或徽标。
- **不支持取消选中。** 一旦选中无法点回未选。
- **卡片说明要真的给出判断依据。** 写「推荐」这类空话等于占位。
- **没有列数自适应以外的布局控制。** 极窄屏会单列堆叠。
