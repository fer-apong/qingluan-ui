# UiSiteFooter 页脚

站点页脚：品牌区 + 链接栏 + 底栏，或后台式的单行版本。

## ① 外观

两种形态，用途不同：

| 形态 | 结构 | 适用 |
|---|---|---|
| 内容型（默认） | 品牌区 + 链接栏 + 底栏，深色 `ink-800` 底 | 产品站、内容站。页脚是导航的第二级入口 |
| 后台式（`compact`） | 只有一行：品牌 · 版权 · 版本 | 后台布局。左侧导航已承担全部导航职责 |

内容型：品牌区在左，链接栏在右（最多五栏），版权与附加信息在最底部。

<!-- demo-layout: stack -->
<!-- demo: site-footer -->

```vue
<UiSiteFooter
  :groups="groups"
  brand="产品名"
  tagline="跨项目复用的视觉与交互基准"
  copyright="© 2026 某某公司"
>
  <template #meta>
    <a class="site-footer__link site-footer__link--inline" href="#privacy">隐私政策</a>
  </template>
</UiSiteFooter>
```

```ts
const groups = [
  {
    title: "产品",
    links: [
      { href: "#products", label: "全部产品" },
      { href: "#pricing", label: "定价" },
      { href: "#changelog", label: "更新日志" },
    ],
  },
  {
    title: "资源",
    links: [
      { href: "#docs", label: "文档" },
      { href: "#api", label: "API" },
      { href: "#status", label: "服务状态" },
    ],
  },
  {
    title: "支持",
    links: [
      { href: "#help", label: "帮助中心" },
      { href: "#contact", label: "联系我们" },
    ],
  },
  {
    title: "公司",
    links: [
      { href: "#about", label: "关于我们" },
      { href: "#jobs", label: "招聘" },
    ],
  },
];
```

后台式用 `compact`：只有一行，**不渲染链接栏** —— 导航已经全在左侧栏，
页脚再铺一版就是第二份导航数据。

<!-- demo: site-footer-compact -->

```vue
<UiSiteFooter compact copyright="© 2026 某某公司">
  <template #meta>
    <span>v2.4.11</span>
  </template>
</UiSiteFooter>
```

**后台式不带品牌。** 左侧的产品名在这里没有意义 —— 用户已经登录、左侧栏有
自己的 logo。不传 `brand`、也不写 `#logo` 时，左侧整块不渲染，版权自然落到
左边、版本在右。需要保留品牌时照常传 `brand` 或写 `#logo` 即可。

后台式的背景跟随明暗（`--surface-page`），与工具条同源；内容型固定用
`ink-800`，两种模式下都是页面上最深的一层。

### 用图片 logo

品牌图形与名称做成一张图时，用 `#logo` 插槽整块替换：

<!-- demo-layout: stack -->
<!-- demo: site-footer-logo -->

```vue
<UiSiteFooter
  :groups="groups"
  tagline="跨项目复用的视觉与交互基准"
  copyright="© 2026 某某公司"
>
  <template #logo>
    <img class="logo" src="/logo-light.svg" alt="产品名" height="26" />
  </template>
</UiSiteFooter>
```

```css
.logo { display: block; height: 26px; width: auto; }
```

- 图片必须有 `alt` —— 它是 logo 链接的可访问名称。
- 页脚是深底，mono 版 logo 要用**浅色版本**（`logo-light.svg`），
  组件不会替你反色。
- 用了 `#logo` 就不用再传 `brand`。

## ② 基础用法

```vue
<script setup lang="ts">
import { UiSiteFooter } from "ui-standards";

const groups = [
  {
    title: "产品",
    links: [
      { href: "/products", label: "全部产品" },
      { href: "/pricing", label: "定价" },
    ],
  },
  {
    title: "支持",
    links: [{ href: "/help", label: "帮助中心" }],
  },
];
</script>

<template>
  <UiSiteFooter :groups="groups" brand="产品名" copyright="© 2026 某某公司" />
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `groups` | `FooterGroup[]` | `[]` | 链接分组，结构见下表 |
| `brand` | `string` | `""` | 品牌名。内容型不传时显示「品牌」；**后台式不传则不渲染** |
| `tagline` | `string` | `""` | 品牌区的一句话说明 |
| `copyright` | `string` | `""` | 底栏版权文字。组件不读当前年份 |
| `home` | `string` | `"/"` | logo 链接地址 |
| `navLabel` | `string` | `"页脚导航"` | 链接区的可访问名称 |
| `compact` | `boolean` | `false` | 后台式：只有一行，不渲染链接栏 |

`groups` 数组里每一项（`FooterGroup`）的字段：

| 字段 | 类型 | 说明 |
|---|---|---|
| `title` | `string` | **必需**。分组标题 |
| `links` | `FooterLink[]` | **必需**。该组链接，每项 `{ href, label }` |

`FooterLink` 只有两个字段：`href`（地址）与 `label`（文字），都必需。

## ④ 事件与插槽

无事件 —— 链接是原生 `<a>`。

| 插槽 | 内容 | 替换掉什么 | 换来的效果 |
|---|---|---|---|
| `#logo` | 品牌区 | `brand` 文字 | 图片 logo、图标 + 文字组合 |
| `#brand` | 品牌区**下方**的附加内容 | —— | 地址、电话、社交图标行 |
| `#meta` | 底栏右侧 | —— | 备案号、语言切换、版本号 |
| 默认 | 整段链接栏 | `groups` 渲染的分组列 | 非链接列（如「关注我们」） |

### `#brand`：品牌区下方的附加信息

地址、电话这类「不属于链接栏、也不属于版权」的内容放这里。
它们比链接低一级，但比版权高一级。

<!-- demo-layout: stack -->
<!-- demo: site-footer-brand-slot -->

```vue
<UiSiteFooter
  :groups="groups"
  brand="产品名"
  tagline="跨项目复用的视觉与交互基准"
  copyright="© 2026 某某公司"
>
  <template #brand>
    <address class="shdemo__address">
      <span>深圳市南山区科技园南区 8 栋</span>
      <a class="site-footer__link site-footer__link--inline" href="tel:4008001234">400-800-1234</a>
    </address>
  </template>
  <template #meta>
    <a class="site-footer__link site-footer__link--inline" href="#privacy">隐私政策</a>
  </template>
</UiSiteFooter>
```

`#brand` 与 `#logo` 不冲突：`#logo` 换掉品牌名本身，`#brand` 是品牌名**之下**
多出来的一块。两个可以同时用。

### 默认插槽：整段链接栏

需要「关注我们」「联系」这类非链接列时，默认插槽整段替换 `groups` 渲染的内容。

<!-- demo-layout: stack -->
<!-- demo: site-footer-custom-cols -->

```vue
<UiSiteFooter tagline="跨项目复用的视觉与交互基准" copyright="© 2026 某某公司">
  <div class="row" style="gap:var(--space-8)">
    <div class="site-footer__col">
      <p class="site-footer__heading" role="heading" aria-level="2">关注我们</p>
      <div class="shdemo__social">
        <a href="#weibo" class="site-footer__link site-footer__link--inline">微博</a>
        <a href="#wechat" class="site-footer__link site-footer__link--inline">微信</a>
        <a href="#rss" class="site-footer__link site-footer__link--inline">RSS</a>
      </div>
    </div>
    <div class="site-footer__col">
      <p class="site-footer__heading" role="heading" aria-level="2">联系</p>
      <p class="shdemo__address">
        <span>周一至周五 9:00–18:00</span>
        <a class="site-footer__link site-footer__link--inline" href="mailto:hi@example.com">hi@example.com</a>
      </p>
    </div>
  </div>
  <template #meta>
    <a class="site-footer__link site-footer__link--inline" href="#privacy">隐私政策</a>
  </template>
</UiSiteFooter>
```

默认插槽替换整段链接栏后，列宽仍由 `.site-footer__cols` 的 grid 决定 ——
插槽里也要按 `<div class="site-footer__col">` 的结构写，否则列宽对不齐。

分组标题用 `role="heading"` + `aria-level="2"` 而不是 `<h2>`：
页脚不知道自己在页面的第几层，用真实标题元素会打断标题导航的层级
（这与 `UiEmpty` 的 `titleTag` 是同一个考虑）。

## ⑤ 边界

- **背景色固定为 `ink-800`**（内容型），不跟随深色模式的 `--surface-dark` ——
  那个令牌在深色下会变成比页面更亮的抬升面，页脚会「浮起来」。
  `compact` 形态是例外：它是内容列的最后一条，背景跟随明暗。
- **链接栏最多五栏。** 超过五组会自动换行到第二行，而不是压缩列宽。
  分组超过五个时，考虑合并或改用默认插槽自己排。
- **版权年份要自己传。** 组件内部不读当前时间 —— 渲染期禁用当前时间是
  本项目的 SSR 硬规则，否则服务端与客户端渲染的年份可能不一致。
- **不自动从路由生成链接。** `groups` 要你传。
- **不做社交图标行、不做语言切换。** 用 `#brand` 或 `#meta` 插槽自己放。
- **不吸底。** 页脚在内容之后正常流式排列，不做 `position: fixed`
  吸底 —— 内容不足一屏时它会跟着内容上移，需要吸底请在外层用 flex 布局。
- **自带 `margin-top`，嵌进容器时要自己置零。** 那是「与上方正文的距离」，
  在真实页面里由它承担整页最后一段留白。但把页脚放进卡片、抽屉、演示舞台
  这类容器时，上方没有正文，这段外边距就变成一片空白。写法：

  ```css
  .container > .site-footer { margin-top: 0; }
  ```

## ⑥ 交互与键盘

- **链接**：原生 `<a>`，可聚焦、`Enter` 跳转、右键可「在新标签打开」。
  悬停时变白色并加下划线（下划线是深底上唯一可靠的「可点」提示）。
- **焦点**：`focus-visible` 时加 2px 浅色描边 —— 深色底上默认的浏览器
  焦点环几乎看不见。
- **读屏**：容器是 `<footer>`；链接栏是 `<nav aria-label="页脚导航">`；
  每个分组的标题不是 `<h2>` 而是 `role="heading" aria-level="2"` ——
  这样既能让读屏按标题跳转，又不会被使用方的全局 `h2` 样式撑大。
- **窄屏**：链接栏从五列变三列（≤1023px）再变两/三行（≤767px），
  字号同时降到 12px —— 14px 下最长的分组名会在 360px 视口折行。
