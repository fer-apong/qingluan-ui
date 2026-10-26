# UiSegmented 分段控件

切换状态用的分段按钮：点了只是换个视图或筛选条件，不提交、不跳转。

## ① 外观

见文档站「表单与交互」页 08 节。整体是一个容器，选中项浮起。

<!-- demo: segmented -->

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiSegmented } from "ui-standards";

const view = ref("all");
const options = [
  { value: "all", label: "全部" },
  { value: "on", label: "在售" },
  { value: "off", label: "已下架" },
];
</script>

<template>
  <UiSegmented v-model="view" label="商品状态" :options="options" />
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `string \| number` | `""` | 当前选中值 |
| `options` | `SegmentedOption[]` | — | **必需**。每项 `{ value, label, disabled? }` |
| `label` | `string` | `"视图切换"` | 组的可访问名称 |

## ④ 事件与插槽

| 名称 | 类型 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: string \| number) => void` | 点击非当前项时。点当前项不发事件 |

无插槽。

## ⑤ 交互与键盘

- 点击某项切换选中态。
- 按钮都是 `type="button"`，在表单里不会误触发提交。
- 键盘：`Tab` 逐个聚焦，`Enter` / `Space` 触发。
- 读屏：容器 `role="group"` + `aria-label`；每项带 `aria-pressed`，
  播报为「按下的按钮」或「未按下的按钮」。

## ⑥ 边界

- **不是按钮组。** 按钮组是「执行动作」，分段控件是「切换状态」。
  给动作按钮挂 `aria-pressed` 会让读屏念成可开关按钮 —— 动作请用 `UiButton`。
- **不是标签页。** 选项不对应独立面板，所以没有 `role="tablist"`，
  也不带面板切换与方向键导航。需要"点标签换内容面板"请用 `UiTabs`。
- **不支持图标或计数角标。** 选项只有文字。
- **不支持多选。** 分段控件是单选语义；多选筛选请用 `UiFilterChips`。
- **不支持滚动。** 选项多时会被容器宽度挤压换行，不会横向滚动 ——
  分段控件适合 3–5 项，更多请改用 `UiFilterChips` 或标签页药丸式。
