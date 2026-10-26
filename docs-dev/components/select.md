# UiSelect 下拉选择

重绘外观的原生下拉。选项少、不需要搜索或多选时用它。

## ① 外观

见文档站「表单与交互」页 04 节「原生重绘」。箭头是自绘的背景图，
与输入框同高同圆角。

<!-- demo: select -->

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiSelect } from "ui-standards";

const category = ref("");
const options = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "monitor", label: "显示器" },
  { value: "mouse", label: "键鼠外设" },
];
</script>

<template>
  <UiSelect
    v-model="category"
    label="选择品类"
    :options="options"
    placeholder="请选择品类"
  />
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `string \| number` | `""` | 当前值 |
| `options` | `SelectOption[]` | — | **必需**。每项 `{ value, label, disabled? }` |
| `label` | `string` | `""` | 标签文字 |
| `hint` | `string` | `""` | 帮助文字 |
| `error` | `string` | `""` | 错误文字，非空时标红 |
| `required` | `boolean` | `false` | 标签后显示 `*` |
| `optional` | `boolean` | `false` | 标签后显示「选填」 |
| `placeholder` | `string` | `""` | 未选择时显示的占位项，同时启用弱化色 |
| `disabled` | `boolean` | `false` | 禁用 |
| `name` | `string` | — | 表单字段名 |
| `id` | `string` | 自动生成 | 覆盖自动 id |

## ④ 事件与插槽

| 名称 | 类型 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: string) => void` | 选择改变时 |
| `change` | `(value: string) => void` | 同上，两者同时发出 |

无插槽。选项内容由 `options` 决定，不支持自定义 option 渲染。

## ⑤ 交互与键盘

- 点击展开系统下拉；键盘 `↑` `↓` 切换选项、`Enter` 确认、`Esc` 关闭、
  输入首字母可跳转 —— 全部由浏览器原生实现。
- 移动端唤起系统滚轮选择器，比自绘弹层好用。
- 读屏：标签通过 `for`/`id` 关联；`aria-invalid` 与 `aria-describedby` 同 `UiInput`。

## ⑥ 边界

- **展开后的选项面板改不了样式。** `appearance: none` 只去掉收起状态的原生外观，
  面板由操作系统渲染 —— 字号、行高、配色都不受 CSS 控制。需要完全控制面板时用
  `UiPopover` + `.dropdown__item`。
- **不支持搜索、分组、多选。** 选项超过 10 个或需要搜索时，改用
  `UiPopover` 承载的搜索面板。多选用 `UiCheckboxGroup` 或自定义下拉。
- **不支持自定义选项渲染。** 选项只能是纯文字，不能放图标、徽标或两行文字。
- **不要给 `.select` 再加 `background-image`。** 箭头就是背景图的一部分，
  覆盖它会让箭头静默消失，文字铺到箭头底下。
- **`placeholder` 项的 `value` 是空字符串。** 把它当成"未选择"，不要在业务里
  使用空字符串作为合法值。
