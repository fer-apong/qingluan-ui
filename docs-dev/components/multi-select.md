# UiMultiSelect 多选下拉

带搜索的多选，已选项以标签显示在触发器里。

## ① 外观

见文档站「表单与交互」页 11 节。超过 2 个折叠成 `+N`。

<!-- demo: multi-select -->

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiMultiSelect } from "ui-standards";

const picked = ref(["laptop"]);
const options = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "monitor", label: "显示器" },
  { value: "mouse", label: "键鼠外设" },
];
</script>

<template>
  <UiMultiSelect v-model="picked" label="品类" :options="options" />
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `(string \| number)[]` | `[]` | 已选值数组 |
| `options` | `MultiSelectOption[]` | — | **必需**。每项 `{ value, label, disabled? }` |
| `label` | `string` | `""` | 标签 |
| `hint` | `string` | `""` | 帮助文字 |
| `error` | `string` | `""` | 错误文字 |
| `placeholder` | `string` | 语言包默认 | 未选择时的占位文字 |
| `collapseAfter` | `number` | `2` | 超过几个折叠成 `+N` |
| `disabled` | `boolean` | `false` | 禁用 |

## ④ 事件与插槽

| 名称 | 类型 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: (string \| number)[]) => void` | 勾选、取消、删除标签时 |

无插槽。

## ⑤ 交互与键盘

- 点击触发器打开面板；点外部或 `Esc` 关闭（由 `UiPopover` 负责）。
- 面板内有搜索框，输入即时过滤。
- 已选标签上的 × 可直接移除，不会打开面板（`@click.stop`）。
- 读屏：每个已选项带 `aria-pressed`；标签的移除按钮有独立名称。

## ⑥ 边界

- **不做远程搜索。** 搜索只在已加载的 `options` 里过滤；数据量大要自己做分页或远程查询。
- **不做分组。** 选项是一层平铺列表。
- **不发单选项事件**，只发整个数组。
- **`collapseAfter` 设为 0 会全部折叠**，只显示 `+N`；想全部展示请设成大于选项数的值。
- **面板宽度跟随触发器**，不是自适应内容；很长的选项名会被截断。
