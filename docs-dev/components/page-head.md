# UiPageHead 页面标题区

页面顶部的 `<h1>` + 一句导语 + 可选的元信息行。

## ① 外观

标题区只有文字，没有背景、图片或按钮。三部分自上而下：

1. **标题** —— 渲染成 `<h1>`，一页只能有一个
2. **导语** —— 一句说明这页解决什么问题，最宽 64 个字符（超出折行）
3. **元信息** —— 可选的一行：版本、更新时间、标签这类附属信息。
   等宽字体、字号比导语小一档，多个项目之间自动留间距

<!-- demo-layout: stack -->
<!-- demo: page-head -->

```vue
<UiPageHead title="页面标题" lead="一句话说明这个页面解决什么问题。">
  <template #meta>
    <span>版本 v2.0.0</span>
    <span>更新于 2026-10-26</span>
  </template>
</UiPageHead>
```

内页用 `compact`：上方留白从 48px 降到 32px。适合「列表 → 详情」这类
已经在页面中段的标题区。

<!-- demo-layout: stack -->
<!-- demo: page-head-compact -->

```vue
<UiPageHead compact title="订单详情" lead="查看与修改单条订单。" />
```

### 已经在容器里时用 `fluid`

组件默认自带一层 `.container`（限宽居中）。如果它已经在一个有内边距的
容器里 —— SPA 应用壳、文档正文列、卡片 —— 再套一层会**多缩进一次**。
此时传 `fluid`，组件只渲染内容，不再包容器。

<!-- demo-layout: stack -->
<!-- demo: page-head-fluid -->

```vue
<div class="app-main">
  <UiPageHead fluid title="页面标题" lead="外层已经是容器，这里不再套一层。">
    <template #meta>
      <span>版本 v2.0.0</span>
      <span>更新于 2026-10-26</span>
    </template>
  </UiPageHead>
</div>
```

演示里的虚线框代表外层容器，真实项目里没有这个框。

**什么时候该传 `fluid`：** 把它放进任何已经有水平内边距的元素里时都该传。
判断方法 —— 打开页面看一眼标题的左边缘是否比下方的正文更靠右，
偏了就是多缩进了一层。

### 叠在背景图上（hero）

组件本身不做背景图 —— 那是页面的视觉层，不是标题的语义。做法是**在外面套
一个容器**，把图片铺满、"标题区"用 `fluid` 放进去。规范里的
`.img-frame` + `--scrim` 就是为此提供的：

```vue
<section class="hero">
  <div class="img-frame img-frame--scrim hero__media">
    <img
      src="/hero-1920.webp"
      srcset="/hero-800.webp 800w, /hero-1280.webp 1280w, /hero-1920.webp 1920w"
      sizes="100vw"
      alt=""
      width="3840"
      height="2160"
      loading="eager"
      fetchpriority="high"
    />
  </div>

  <div class="container hero__content">
    <UiPageHead
      fluid
      title="专注产品研发"
      lead="适合多场景使用的高性能工作站。"
    >
      <template #meta><span>2026 年度新品</span></template>
    </UiPageHead>
  </div>
</section>
```

```css
/* 高度跟随视口，不用固定比例 —— 手机竖屏与桌面差 4 倍，任何比例都会错。
   数值与理由见「图片」页第 02 节。 */
.hero {
  position: relative;
  height: 70svh;
  min-height: 420px;
  max-height: 760px;
  overflow: hidden;
  color: #fff;
}
.hero__media {
  position: absolute;
  inset: 0;
  border-radius: 0;
}
.hero__media > img { width: 100%; height: 100%; object-fit: cover; }
.hero__content {
  position: relative;
  display: flex;
  align-items: end;
  height: 100%;
  padding-bottom: var(--space-12);
}
/* 白字压在图上：标题与导语要改成反色。 */
.hero .page-head__title,
.hero .page-head__lead { color: #fff; }
.hero .page-head__lead { opacity: 0.9; }
```

**为什么要拆成两层：** 背景图、遮罩、高度、文字颜色这四件事都由**页面**
决定 —— 换一张图、换一个遮罩深度、要不要吸顶，都与「标题区」无关。
`UiPageHead` 只负责标题、导语、元信息的排版，传 `fluid` 之后它不再管宽度，
交给外层容器。这样两边的职责都不破。

- `img` 的 `alt=""`：这是纯装饰背景，文字已经在 HTML 里，读屏不需要再念一遍图。
  真正承载信息的图片不能留空。
- **对比度要自己保证。** `.img-frame--scrim` 的下半部渐变只压到 68% 黑，
  浅色图配白字仍可能不够。深色图不够深就换图，或把遮罩调深 —— 组件不会替你算。
- 这一层没有 `.hero` 这个框架类，是页面自己的容器。规范只规定数值（70svh、
  min 420、max 760），不发布类名 —— 理由见「图片」页第 02 节。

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
| `title` | `string` | `""` | 标题文字；也可用默认插槽 |
| `lead` | `string` | `""` | 导语；也可用 `#lead` 插槽 |
| `compact` | `boolean` | `false` | 内页模式：上方留白减半 |
| `fluid` | `boolean` | `false` | 不渲染内层 `.container`，用于已经在容器里的场景 |

## ④ 事件与插槽

无事件。

| 插槽 | 内容 | 替换掉什么 | 换来的效果 |
|---|---|---|---|
| 默认 | 标题 | `title` 属性 | 标题里放图标、状态徽章 |
| `#lead` | 导语 | `lead` 属性 | 导语里放链接、强调文字 |
| `#meta` | 元信息行 | —— | 版本、日期、标签；整块不传就不渲染 |

### 属性 vs 插槽：什么时候用哪个

**属性传纯文本，插槽放结构。** 两者不是二选一的能力，是同一块内容的两种
写法 —— 用了插槽，同名属性就被忽略。

| | `title` / `lead` 属性 | 默认插槽 / `#lead` 插槽 |
|---|---|---|
| 接受 | 纯文本 | 任意行内内容 |
| 适合 | 标题与导语只是一句话 | 标题要图标、徽章；导语要链接、强调 |
| 代码量 | 一行属性 | 一段 `<template>` |

**判断标准：标题或导语里有没有「第二个东西」。** 只是换个说法、加个粗体，
用属性就够；要加图标、徽章、链接，就必须用插槽 —— 属性是字符串，写不了元素。

标题里放图标与徽章：

<!-- demo-layout: stack -->
<!-- demo: page-head-title-slot -->

```vue
<UiPageHead lead="标题里带图标与状态徽章。">
  <template #default>
    <span class="phdemo__title">
      <UiIcon name="package" :size="28" />
      <span>订单详情</span>
      <span class="tag tag--success">已完成</span>
    </span>
  </template>
  <template #meta>
    <span>版本 v2.0.0</span>
    <span>更新于 2026-10-26</span>
  </template>
</UiPageHead>
```

```css
.phdemo__title { display: inline-flex; align-items: center; gap: var(--space-3); flex-wrap: wrap; }
```

导语里放链接：

<!-- demo-layout: stack -->
<!-- demo: page-head-lead-slot -->

```vue
<UiPageHead title="发布新版本">
  <template #lead>
    发布前请先读完 <a class="link-brand" href="/docs/release-checklist">发布检查清单</a>，
    其中列出的 6 项必须全部通过。
  </template>
</UiPageHead>
```

- **图标与徽章之间要有 `gap`。** `<h1>` 是块级元素，里面的图标、文字、
  徽章会按基线排在一起、紧贴着 —— 上面那行 `inline-flex` 是必需的，
  不是可选的美化。
- 默认插槽里放的不是纯文字时，`<h1>` 的可访问名称仍来自这段内容 ——
  **必须有文字**，只放一个图标会得到一个没有名字的主标题。
- `#meta` 的内容按行内项排列，相邻项之间自动留间距，但**不加分隔符**
  （竖线、圆点要自己写）。

## ⑤ 边界

- **一页只能有一个。** 它渲染 `<h1>`，出现两次会让文档大纲出现两个主标题，
  读屏用户按标题跳转时会分不清哪个是页面标题。
- **不自动生成面包屑。** 面包屑是导航，用 `UiBreadcrumb`，放在标题区之前。
- **不做背景图 / 大图 hero。** 只有文字区。带图的头图自己拼，
  或者用 `UiSiteHeader` 的 `overlay` 叠在 hero 上。
- **`#meta` 不加分隔符。** 项与项之间只有间距（等宽字体下两段信息很容易
  读成一串）。要竖线或圆点分隔，自己在插槽里写。
- **导语最宽 64 个字符。** 超出折行；不提供更宽或更窄的档位。
- **不提供「返回上一页」按钮。** 返回是导航行为，放在面包屑或
  `UiPageHead` 之外的工具栏里。

## ⑥ 交互与键盘

- **纯展示**：没有可聚焦元素、没有键盘行为、不发事件。
- **`#meta` 里的链接**（如果有）是原生 `<a>`，照常可聚焦、`Enter` 跳转。
- **读屏**：标题是 `<h1>`，是页面的主标题；导语与元信息是普通文本，
  不参与标题大纲。
