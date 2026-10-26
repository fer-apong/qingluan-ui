# UiRadioGroup 单选组

一组单选框，互斥选择。

## ① 外观

见文档站「表单与交互」页 05 节「基础 · 单选」。

<!-- demo: choice -->

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiRadioGroup } from "ui-standards";

const plan = ref("basic");
const options = [
  { value: "basic", label: "基础方案" },
  { value: "pro", label: "标准方案" },
  { value: "custom", label: "定制方案" },
];
</script>

<template>
  <UiRadioGroup v-model="plan" label="选择方案" :options="options" />
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `string \| number` | `""` | 当前选中值 |
| `options` | `RadioOption[]` | — | **必需**。每项 `{ value, label, disabled? }` |
| `label` | `string` | `""` | 组标题 |
| `hint` | `string` | `""` | 帮助文字 |
| `error` | `string` | `""` | 错误文字 |
| `direction` | `"column" \| "row"` | `"column"` | 排列方向 |
| `disabled` | `boolean` | `false` | 整组禁用 |
| `name` | `string` | 自动生成 | 表单字段名。**同组必须共用同一个值**，组件已自动处理 |

## ④ 事件与插槽

| 名称 | 类型 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: string \| number) => void` | 选中某一项时 |

无插槽。

## ⑤ 交互与键盘

- 点击文字或圆点都能选中。
- 键盘：`Tab` 进入组内，`↑` `↓` `←` `→` 在选项间移动并即时选中 ——
  这是原生 radio 的行为，组件没有覆盖。
- 读屏：容器是 `role="radiogroup"` + `aria-labelledby` 指向组标题。
- 同组选项共享自动生成的 `name`，浏览器据此保证互斥。

## ⑥ 边界

- **不支持取消选中。** 单选组一旦选中某项，无法通过再点一次变回未选。
  允许"清空"的场景请加一个显式的"不选"选项，或改用 `UiCheckboxGroup`。
- **不支持每项说明文字。** 同 `UiCheckboxGroup`，卡片式选择目前没有组件。
- **不接受自定义选项渲染。**
- **`modelValue` 的默认空字符串不是合法选项值。** 不要把 `""` 作为一个选项的
  `value`，否则会被当作"未选择"。
