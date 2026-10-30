# UiSiteFooter 页脚

品牌区 + 链接栏 + 底栏。

## ① 外观

见文档站任意页的页脚。固定在 `ink-800` 深色面上。

<!-- demo: site-footer -->

## ② 基础用法

```vue
<script setup lang="ts">
import { UiSiteFooter } from "ui-standards";

const groups = [
  { title: "产品", links: [{ href: "/products", label: "全部产品" }] },
];
</script>

<template>
  <UiSiteFooter
    tagline="跨项目复用的视觉与交互基准"
    copyright="© 2026 某某公司"
    :groups="groups"
  />
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `groups` | `FooterGroup[]` | `[]` | 链接分组 `{ title, links }` |
| `tagline` | `string` | `""` | 品牌区的一句话说明 |
| `copyright` | `string` | `""` | 底栏版权文字 |
| `home` | `string` | `"/"` | logo 链接地址 |
| `navLabel` | `string` | `"页脚导航"` | 链接区的可访问名称 |

## ④ 事件与插槽

| 插槽 | 内容 |
|---|---|
| `#brand` | 品牌区 |
| `#meta` | 底栏附加内容（备案号、语言切换） |

无事件。

## ⑤ 边界

- **背景色固定为 `ink-800`**，不跟随深色模式的 `--surface-dark` ——
  那个令牌在深色下会变成比页面更亮的抬升面，页脚会"浮起来"。
- **不支持多语言切换内置。** 需要时用 `#meta` 插槽自己放。
- **不做社交图标行。** 需要时放 `#meta`。
- **不自动从路由生成链接。** `groups` 要你传。

## ⑥ 交互与键盘

- 链接是原生 `<a>`，可聚焦、`Enter` 跳转。
- 读屏：`<footer>` + 每个分组一个 `<nav>`。
