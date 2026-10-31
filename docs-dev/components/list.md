# UiList 列表

一组带可选分隔线的条目，可整项点击。

## ① 外观

竖排的条目列表，每项一行标题 + 一行说明。`divided` 加分隔线，
`interactive` 让每项可点（有悬停态并按链接渲染）。

演示是三条带分隔线、可点击的条目。

<!-- demo: list -->

```vue
<UiList :items="items" divided interactive />
```

```ts
const items = [
  { title: "笔记本电脑", desc: "型号 A1 · 在售", href: "/products/a1" },
  { title: "显示器", desc: "27 寸 · 在售", href: "/products/m27" },
  { title: "键鼠外设", desc: "缺货" },
];
```

`interactive` 时只有带 `href` 的项可点；没有 `href` 的项保持纯文本，
不会给人「点了没反应」的错觉。


## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiList } from "ui-standards";

const items = [
  { title: "笔记本电脑", desc: "型号 A1" },
  { title: "显示器", desc: "27 寸" },
];

function onSelect(item) {
  console.log(item);
}
</script>

<template>
  <UiList :items="items" interactive @select="onSelect" />
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `items` | `ListItem[]` | — | **必需**。每项 `{ title, desc?, href? }` |
| `divided` | `boolean` | `true` | 显示条目间分隔线 |
| `interactive` | `boolean` | `false` | 整项可点击 |

## ④ 事件与插槽

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `select` | `(item, index) => void` | 点击某一条时 |

无插槽。条目内容由 `items` 决定。

## ⑤ 边界

- **不支持多列。** 永远单列纵向。
- **不支持自定义条目渲染。** 只有标题 + 描述两行，不能放缩略图或右侧操作。
  需要更复杂结构请直接用 `.card` 或自己写 `<ul>`。
- **不做虚拟滚动。** 上千条会全部渲染进 DOM，长列表请自己分页或虚拟化。
- **没有拖拽排序。**

## ⑥ 交互与键盘

- `interactive` 时每项可聚焦，`Enter` / `Space` 触发 `select`。
- 有 `href` 的项渲染成链接，走原生导航而不是 `select`。
- 读屏：容器是 `<ul>`，每项 `<li>`。
