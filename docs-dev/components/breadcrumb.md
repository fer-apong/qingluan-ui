# UiBreadcrumb 面包屑

显示当前位置在层级里的路径。最后一项是当前页，不可点击。

## ① 外观

见文档站「组件」页的静态结构演示。

<!-- demo: breadcrumb -->

## ② 基础用法

```vue
<script setup lang="ts">
import { UiBreadcrumb } from "ui-standards";

const items = [
  { label: "首页", href: "/" },
  { label: "产品", href: "/products" },
  { label: "型号 A1" },
];
</script>

<template>
  <UiBreadcrumb :items="items" />
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `items` | `BreadcrumbItem[]` | — | **必需**。每项 `{ label, href? }`，无 `href` 即当前页 |
| `label` | `string` | `"面包屑"` | 导航的可访问名称 |

## ④ 事件与插槽

无事件、无插槽。路径完全由 `items` 决定。

## ⑤ 边界

- **不支持下拉/折叠。** 层级很深时会挤成一行，需要折叠请自己控制 `items`。
- **不自动根据路由生成。** 路径要你传。
- **不支持图标或分隔符定制。** 分隔符固定。
- **不要用它做主站导航。** 它是辅助定位，主导航用 `UiSiteHeader`。

## ⑥ 交互与键盘

- 有 `href` 的项渲染成链接：可聚焦、`Enter` 跳转。
- 最后一项没有 `href`，不可聚焦，并带 `aria-current="page"`。
- 读屏：外层是 `<nav>` + `<ol>`，读作「面包屑导航，3 项」。
