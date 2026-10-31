# UiPageHead 页面标题区

页面顶部的 h1 + 导语 + 元信息。

## ① 外观

页面顶部的标题区：大标题、一句导语、右侧可选的一组元信息。
`compact` 用于内页，上方留白减半。

演示带了两条元信息（版本、更新时间）。

<!-- demo: page-head -->

```vue
<UiPageHead title="页面标题" lead="一句话说明这个页面解决什么问题。">
  <template #meta>
    <span>版本 v2.0.0</span>
    <span>更新于 2026-10-26</span>
  </template>
</UiPageHead>
```

内页用 `compact`：

```vue
<UiPageHead compact title="订单详情" lead="查看与修改单条订单。" />
```


## ② 基础用法

```vue
<script setup lang="ts">
import { UiPageHead } from "ui-standards";
</script>

<template>
  <UiPageHead title="表单与交互" lead="全部重写原生控件外观。">
    <template #meta>
      <span>版本 v2.0.0</span>
      <span>更新于 2026-10-26</span>
    </template>
  </UiPageHead>
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `title` | `string` | `""` | 标题；也可用默认插槽 |
| `lead` | `string` | `""` | 导语；也可用 `#lead` 插槽 |
| `compact` | `boolean` | `false` | 紧凑模式，上方留白减半 |

## ④ 事件与插槽

| 插槽 | 内容 |
|---|---|
| 默认 | 标题（覆盖 `title`） |
| `#lead` | 导语（覆盖 `lead`） |
| `#meta` | 元信息行（版本、日期、标签） |

无事件。

## ⑤ 边界

- **一页只能有一个。** 它渲染 `<h1>`，出现两次会让文档大纲出现两个主标题。
- **不自动生成导航或面包屑。** 面包屑用 `UiBreadcrumb`。
- **不做背景图/大图 hero。** 只有文字区；带图的头图自己拼。
- **`#meta` 不自动分隔。** 多个 span 需要间距时自己加 `gap` 或分隔符。

## ⑥ 交互与键盘

- 纯展示，不可聚焦、无键盘行为。
- 读屏：标题渲染成 `<h1>`，是页面的主标题。
