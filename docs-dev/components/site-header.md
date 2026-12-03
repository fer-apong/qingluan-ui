# UiSiteHeader 页头

产品站点的顶部导航：品牌、主导航、右侧操作区。

## ① 外观

三种形态，按主导航项数与站点类型选：

| 形态 | 适用 | 结构 |
|---|---|---|
| `single` | 主导航 ≤ 6 项 | 品牌 + 导航 + 操作区，一行放下 |
| `two` | 主导航 7–8 项，或需要一行搜索 | 品牌行 + 导航行 |
| `three` | 公司类站点、多语言、集团站 | 工具条 + 品牌行 + 导航行 |

单行式：

<!-- demo-layout: stack -->
<!-- demo: site-header -->

```vue
<UiSiteHeader
  :links="links"
  brand="产品名"
  layout="single"
  active-href="#products"
>
  <template #actions>
    <a class="btn btn--primary btn--sm" href="#">免费试用</a>
  </template>
</UiSiteHeader>
```

```ts
const links = [
  { href: "#products", label: "产品" },
  { href: "#solutions", label: "方案" },
  { href: "#docs", label: "文档" },
  { href: "#pricing", label: "定价" },
];
```

两行式：品牌行与导航行分开，导航行可以单独吸顶。

<!-- demo-layout: stack -->
<!-- demo: site-header-two -->

```vue
<UiSiteHeader
  :links="links"
  brand="产品名"
  layout="two"
  active-href="#products"
>
  <template #actions>
    <a class="btn btn--primary btn--sm" href="#">免费试用</a>
  </template>
</UiSiteHeader>
```

三层式的三段要能一眼分出主次：工具条最小（浅灰底、字号最小），导航行其次，
品牌行最大。**不要把三段做成同样高度、同样字号** —— 那样读起来只是
「三行字」，不是三个层级。

三层式：最上面多一条工具条（客服电话、语言切换这类）。

<!-- demo-layout: stack -->
<!-- demo: site-header-three -->

```vue
<UiSiteHeader
  :links="links"
  brand="产品名"
  layout="three"
  active-href="#products"
>
  <template #utility>
    <span>服务热线 400-000-0000</span>
  </template>
  <template #actions>
    <a class="btn btn--outline btn--sm" href="#">登录</a>
  </template>
</UiSiteHeader>
```

### 用图片 logo

真实项目里品牌图形与名称通常已经做成一张图。用 `#logo` 插槽整块替换
品牌区，而不是把图片塞进 `brand` 文字里：

<!-- demo-layout: stack -->
<!-- demo: site-header-logo-slot -->

```vue
<UiSiteHeader :links="links" layout="single" active-href="#products">
  <template #logo>
    <img class="logo" src="/logo.svg" alt="产品名" height="26" />
  </template>
  <template #actions>
    <a class="btn btn--primary btn--sm" href="#">免费试用</a>
  </template>
</UiSiteHeader>
```

```css
.logo { display: block; height: 26px; width: auto; }
```

- **图片必须有 `alt`。** 它替代了原来那段品牌文字 —— 链接的可访问名称
  来自这里，留空会得到一个没有名字的链接。
- **高度用 `height` + `width: auto`**，不要写死宽高：不同 logo 的宽高比
  差别很大，写死会拉伸。
- 图片 logo 与品牌文字是二选一：用了 `#logo` 就不用再传 `brand`。
- 深色页头（`overlay`）里的单色 logo 通常要换浅色版本 —— 插槽拿到的是
  你自己的 `<img>`，换图由你决定，组件不会替你反色。

## ② 基础用法

```vue
<script setup lang="ts">
import { UiSiteHeader } from "ui-standards";

const links = [
  { href: "/", label: "首页" },
  { href: "/products", label: "产品" },
  { href: "/pricing", label: "定价" },
];
</script>

<template>
  <UiSiteHeader :links="links" brand="产品名" active-href="/products" />
</template>
```

`activeHref` 与某一项的 `href` 相同时，那一项高亮并带 `aria-current="page"`。
传当前路由的地址即可。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `links` | `SiteNavLink[]` | `[]` | 主导航项，字段见下表 |
| `brand` | `string` | `""` | 品牌名。不传时显示「品牌」 |
| `home` | `string` | `"/"` | logo 的链接地址 |
| `activeHref` | `string` | `""` | 当前页地址，与某项 `href` 相同时高亮该项 |
| `layout` | `"single" \| "two" \| "three"` | `"single"` | 形态 |
| `overlay` | `boolean` | `false` | 浮在 hero 上（玻璃效果、透明底） |
| `sticky` | `boolean` | `false` | 整个页头吸顶。**只在单行式生效** |
| `stickyNav` | `boolean` | `false` | 只让导航行吸顶。**只在两/三层式生效** |
| `navVariant` | `"default" \| "docs"` | `"default"` | `docs` 为横向滚动的文档目录 |
| `navLabel` | `string` | `"主导航"` | 导航的可访问名称 |

`links` 数组里每一项（`SiteNavLink`）的字段：

| 字段 | 类型 | 说明 |
|---|---|---|
| `href` | `string` | **必需**。链接地址 |
| `label` | `string` | **必需**。链接文字 |

## ④ 事件与插槽

无事件 —— 导航项是原生 `<a>`，跳转由浏览器负责。

| 插槽 | 内容 | 替换掉什么 | 换来的效果 |
|---|---|---|---|
| `#logo` | 品牌区 | `brand` 文字 | 图片 logo、图标 + 文字组合 |
| `#actions` | 右侧操作区 | —— | 主题切换、登录、试用按钮 |
| `#nav` | 整段导航 | `links` 渲染的链接列表 | 下拉菜单、分组导航等自定义结构 |
| `#utility` | 三层式的工具条 | —— | 客服电话、语言切换。**只有 `layout="three"` 时渲染** |

`#nav` 整段替换默认导航。替换后结构要自己保证 —— `.site-nav` 的直接子元素
应该还是链接或按钮，否则横向布局与窄屏滚动都会失效。

## ⑤ 边界

- **不做移动端抽屉菜单。** 窄屏时导航横向滚动，不折叠成汉堡菜单。
  需要汉堡菜单请自己用 `UiDrawer` 组合，`#actions` 里放触发按钮。
- **不做下拉子菜单。** 主导航只有一层链接。需要二级菜单用 `#nav` 插槽
  自己接 `UiPopover`。
- **`sticky` 与 `stickyNav` 分工不同。** `sticky` 只在单行式生效（整块
  吸顶），`stickyNav` 只在两/三层式生效（导航行吸顶）。两者同时传不报错，
  但效果是「导航在吸顶块里再吸一次」，不要这样用。
- **吸顶依赖 `position: sticky`**，祖先有 `overflow: hidden` / `auto` 时
  会失效（框架会在控制台报出是哪个祖先）。
- **`overlay` 只改视觉。** 页头变绝对定位、背景透明、文字转白，
  **不处理滚动后的样式切换** —— 「滚过 hero 后变回实底」要自己监听滚动。
- **`overlay` 下要自己保证对比度。** 文字转白后，压在浅色 hero 图上会看不清。
- **没有搜索框。** 「需要搜索行」是选两行式的理由，不是组件能力 ——
  搜索框写在 `#actions` 或自己拼一行。
- **不是后台侧边导航。** 页头给访客看，信息架构是横向的；后台用
  `UiSideNav`。

## ⑥ 交互与键盘

- **导航项**：原生链接，可聚焦、`Enter` 跳转，右键可「在新标签打开」。
- **当前项**：`aria-current="page"`，视觉上是**品牌色文字 + 加粗**。
  不用底块 —— 导航行上方紧贴一条分隔线，圆角底块的弧边与直线相接
  会像「贴纸压住了线」；也不加下划线，否则与页头底边打架。
  `overlay` 下是例外：品牌色压深色 hero 对比度不稳（主色明度跨度大），
  当前项改用**白字 + 半透明白底块**，与普通页头的品牌色方案不同。
- **吸顶**：`sticky` / `stickyNav` 打开时，用 `--sticky-offset` 控制偏移
  （顶部有固定工具条时设为它的高度）。
- **窄屏**：导航横向滚动，滚动条隐藏。用 `Tab` 仍能移到屏幕外的链接，
  浏览器会自动把它滚进视野。
- **读屏**：容器是 `<header>`，导航是 `<nav aria-label="主导航">`。
  同一页有两个 `<nav>` 时用 `navLabel` 区分。
