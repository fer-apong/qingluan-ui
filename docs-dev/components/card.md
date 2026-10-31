# UiCard 卡片

把标题、正文、媒体、底栏收进一张卡片。可点击时渲染成链接。

## ① 外观

带边框、圆角与内边距的内容块。三种基本形态：只有文字、可点击（整块是链接，
有悬停态）、带底栏（价格、操作）。

演示里并排放了这三种。边距与圆角已内置，不需要再加工具类。

<!-- demo: card -->

```vue
<UiCard title="标准装" text="适合团队日常使用，供应稳定，10 件/套" />
```

可点击 + 底栏：

```vue
<UiCard title="型号 A1" text="入门型号，适合小团队" href="/products/a1" interactive>
  <template #footer>
    <span class="mono">¥ 1,299</span>
  </template>
</UiCard>
```

`interactive` 时才渲染成 `<a>` 并加悬停态；不传就是纯容器。


## ② 基础用法

```vue
<script setup lang="ts">
import { UiCard } from "ui-standards";
</script>

<template>
  <UiCard title="标准装" text="适合团队日常使用，供应稳定，10 件/套" />
</template>
```

可点击 + 媒体 + 底栏：

```vue
<UiCard title="型号 A1" text="入门型号" href="/products/a1" interactive>
  <template #media>
    <img src="/p1.webp" alt="型号 A1">
  </template>
  <template #footer>
    <span>¥ 1,299</span>
  </template>
</UiCard>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `title` | `string` | `""` | 标题；也可用 `#title` 插槽 |
| `text` | `string` | `""` | 正文；也可用默认插槽 |
| `interactive` | `boolean` | `false` | 可点击：渲染成 `<a>` 并加悬停态 |
| `href` | `string` | `""` | 可点击时的链接地址 |
| `flat` | `boolean` | `false` | 去掉边框与背景，用于嵌套场景 |
| `padded` | `boolean` | `true` | 是否加内边距 |

## ④ 事件与插槽

| 插槽 | 内容 |
|---|---|
| 默认 | 正文（覆盖 `text`） |
| `#media` | 顶部媒体区（图片、图表）。存在时内边距交给 `.card__body` |
| `#title` | 标题（覆盖 `title`） |
| `#footer` | 底栏（价格、操作） |

组件不发出事件；可点击时走原生 `<a>` 的导航。

## ⑤ 边界

- **不做等高网格。** 多张卡片并排时高度由内容决定，需要对齐请在外层用 grid
  并给卡片 `height: 100%`。
- **不支持横向布局。** 媒体永远在上方。需要左图右文请自己用 `.row` 拼。
- **不做 hover 缩放/位移动效。** 只有边框与阴影变化；强动效会干扰密集列表的扫读。
- **`interactive` 时不支持嵌套链接。** 里面的按钮会落进外层的 `<a>`，
  浏览器会把它拆成两个链接，行为不可预测。

## ⑥ 交互与键盘

- `interactive` 时整块是 `<a>`：可聚焦、`Enter` 触发、右击可"在新标签打开"。
- 非交互时是纯 `<div>`，不可聚焦，也没有悬停态。
- 读屏：链接的文本来自标题与正文，所以**必须至少提供 `title` 或默认插槽**，
  否则会得到一个没有名字的链接。
