# UiPageHead 页面标题区

页面顶部的 h1 + 导语 + 元信息。

## ① 外观

见文档站各规范页顶部。`compact` 用于内页，上方留白减半。

<!-- demo: page-head -->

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

| 插槽 | 用途 |
|---|---|
| 默认 | 标题（覆盖 `title`） |
| `#lead` | 导语（覆盖 `lead`） |
| `#meta` | 元信息行（版本、日期、标签） |

无事件。

## ⑤ 交互与键盘

- 纯展示，不可聚焦、无键盘行为。
- 读屏：标题渲染成 `<h1>`，是页面的主标题。

## ⑥ 边界

- **一页只能有一个。** 它渲染 `<h1>`，出现两次会让文档大纲出现两个主标题。
- **不自动生成导航或面包屑。** 面包屑用 `UiBreadcrumb`。
- **不做背景图/大图 hero。** 只有文字区；带图的头图自己拼。
- **`#meta` 不自动分隔。** 多个 span 需要间距时自己加 `gap` 或分隔符。
