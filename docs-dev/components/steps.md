# UiSteps 步骤条

显示多步流程进行到哪一步。

## ① 外观

见文档站「组件」页。已完成 / 当前 / 未开始三态。

<!-- demo: steps -->

## ② 基础用法

```vue
<script setup lang="ts">
import { UiSteps } from "ui-standards";

const items = [
  { title: "填写资料" },
  { title: "确认信息" },
  { title: "提交审核" },
];
const active = 1;
</script>

<template>
  <UiSteps :items="items" :active="active" label="发布流程" />
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `items` | `StepItem[]` | — | **必需**。每项 `{ title, desc? }` |
| `active` | `number` | `0` | 当前步骤索引，从 0 开始 |
| `label` | `string` | `"步骤"` | 步骤条的可访问名称 |

## ④ 事件与插槽

无事件、无插槽。

## ⑤ 边界

- **不可点击步骤跳转。** 流程控制由外层按钮负责。
- **不支持纵向布局。** 一直横向，步数多时会压缩间距。
- **不支持自定义步骤图标。** 只有序号与状态标记。
- **不自动推进。** `active` 要你自己更新。

## ⑥ 交互与键盘

- 纯展示，不可点击、不可聚焦。
- 读屏：外层是 `<ol>`，每项朗读标题与状态（已完成 / 当前 / 未开始）。
