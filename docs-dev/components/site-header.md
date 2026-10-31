# UiSiteHeader 页头

产品站点的顶部导航。三种形态：单行、两行、三层。

## ① 外观

产品页头：品牌、横排主导航、右侧操作区。三种形态：单行、双行（logo 在上
导航在下）、`center` 居中。`sticky` 可吸顶。

演示是单行式。

<!-- demo: site-header -->

```vue
<UiSiteHeader :links="links" brand="产品名" layout="single" />
```

```ts
const links = [
  { href: "/products", label: "产品" },
  { href: "/solutions", label: "方案" },
  { href: "/docs", label: "文档" },
];
```

需要吸顶加 `sticky`。页头与左侧栏导航是两种东西：页头给访客看，
侧栏给已登录的后台用户用。


## ② 基础用法

```vue
<script setup lang="ts">
import { UiSiteHeader } from "ui-standards";

const links = [
  { href: "/", label: "首页" },
  { href: "/products", label: "产品" },
];
</script>

<template>
  <UiSiteHeader :links="links" brand="产品名" />
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `links` | `NavLink[]` | `[]` | 主导航项 `{ href, label }` |
| `brand` | `string` | `""` | 品牌名 |
| `layout` | `"single" \| "two" \| "three"` | `"single"` | 形态 |
| `overlay` | `boolean` | `false` | 浮在 hero 上（玻璃效果） |
| `sticky` | `boolean` | `false` | 整个页头吸顶（单行式） |
| `stickyNav` | `boolean` | `false` | 只让导航行吸顶（两/三层式） |
| `navVariant` | `"default" \| "docs"` | `"default"` | `docs` 为横向滚动的文档目录 |
| `navLabel` | `string` | `"主导航"` | 导航的可访问名称 |

## ④ 事件与插槽

| 插槽 | 内容 |
|---|---|
| `#brand` | 品牌区（logo + 名称） |
| `#actions` | 右侧操作区（主题切换、登录） |
| `#nav` | 覆盖默认导航渲染 |

无事件。

## ⑤ 边界

- **不做移动端抽屉菜单。** 窄屏时导航横向滚动，不折叠成汉堡菜单。
  需要汉堡菜单请自己用 `UiDrawer` 组合。
- **不做下拉子菜单。**
- **吸顶依赖 `position: sticky`**，祖先有 `overflow: hidden/auto` 时会失效
  （框架会在控制台报警并指认祖先）。
- **`overlay` 只改视觉**，不处理滚动后的样式切换 —— 那需要自己监听滚动。

## ⑥ 交互与键盘

- 导航项是原生链接，可聚焦、`Enter` 跳转。
- 吸顶时导航保持可访问；`--sticky-offset` 控制偏移。
- 读屏：`<header>` + `<nav aria-label>`。
