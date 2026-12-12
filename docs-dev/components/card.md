# UiCard 卡片

把标题、正文、媒体、底栏收进一张卡片。可点击时渲染成链接。

## ① 外观

带边框、圆角与内边距的内容块。三种基本形态，一个演示只演示一件事：

### 基础

标题 + 正文。内边距 24px 由卡片自己给，不需要外层再加工具类。

<!-- demo: card-basic -->

```vue
<UiCard title="标准装" text="适合团队日常使用，供应稳定，10 件/套" />
```

### 结构化头部

标题下加一句副题（`description`）、头部右侧放动作区（`#actions`）——
后台列表卡与指标卡的形态。传了 `description` / `#description` /
`#actions` 之一才出现头部包裹层，老用法的 DOM 不变。

<!-- demo-layout: stack -->
<!-- demo: card-head -->

```vue
<script setup lang="ts">
import { UiButton, UiCard } from "ui-standards";
</script>

<template>
  <UiCard title="标准装" description="适合团队日常使用，供应稳定">
    <template #actions>
      <UiButton tone="text" size="sm" icon="columns">对比</UiButton>
    </template>
    正文跟在头部之后，间距由组件拉好。
  </UiCard>
</template>
```

- `description` 是「这块是什么」的一句话说明，属于**头部**；正文走
  默认插槽。两者的分工：副题负责定调，正文负责内容。
- `#actions` 靠右对齐（操作按钮靠右的装配取向），放 1–3 个小按钮或
  行内菜单。**用轻语气控件**（`UiButton tone="text"`、图标按钮）——
  描边/实心按钮压在标题旁边会抢走标题的视觉优先级；带文字的动作
  配图标（`icon` 属性），一排纯文字按钮排出来显得乱。

### 可点击

传 `interactive` 时整块渲染成 `<a>`，悬停加阴影并上移 2px。
**必须同时传 `href`** —— 没有地址的 `<a>` 不可聚焦、也不会被读屏当成链接，
看起来能点但键盘用户完全够不到（开发期会给出警告）。

<!-- demo: card-interactive -->

```vue
<UiCard title="型号 A1" text="入门型号，适合小团队" href="#products" interactive />
```

### 带底栏

`#footer` 是卡片最下面一条 flex 行：左价格、右操作。适合「商品卡」这类
需要同时展示价格与动作的场景。

<!-- demo: card-footer -->

```vue
<UiCard title="型号 A1" text="入门型号，适合小团队">
  <template #footer>
    <span class="text-mono">¥ 1,299</span>
    <span class="card-foot-actions">
      <button class="btn btn--outline btn--sm" type="button">对比</button>
      <button class="btn btn--primary btn--sm" type="button">加入购物车</button>
    </span>
  </template>
</UiCard>
```

```css
.card-foot-actions { margin-left: auto; display: inline-flex; align-items: center; gap: var(--space-2); }
```

- **底栏与正文的间距由组件给足。** 卡片自身有 24px 内边距时，底栏不再
  重复缩进，与标题、正文的左边缘对齐。细节见 ⑤ 段。
- **底栏不做分隔线，也不自动换行。** 动作多到放不下时自己改成两行。
- `interactive` 的卡片里**不要放按钮**：整块是 `<a>`，里面的按钮会落进
  链接，浏览器会把它拆成两个链接。这种场景用非交互卡片。


## ② 基础用法

```vue
<script setup lang="ts">
import { UiCard } from "ui-standards";
</script>

<template>
  <UiCard title="标准装" text="适合团队日常使用，供应稳定，10 件/套" />
</template>
```

正文要放列表、多段文字或链接时，用默认插槽：

<!-- demo-layout: stack -->
<!-- demo: card-rich -->

```vue
<UiCard title="标准装包含">
  <ul class="card-list">
    <li>主机 ×1</li>
    <li>电源适配器 ×1</li>
    <li>说明书与保修卡</li>
  </ul>
  <template #footer>
    <span class="text-mono">¥ 1,299</span>
  </template>
</UiCard>
```

```css
.card-list { margin: 0; padding-left: 1.2em; font-size: var(--fs-ui); line-height: 1.8; color: var(--text-secondary); }
```

**`text` 属性只接受纯文本。** 里面写 `<ul>` 会被当成字面标签显示。
需要结构就用默认插槽 —— 插槽渲染成 `<div class="card__text">`，
可以放任意块级元素。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `title` | `string` | `""` | 标题；也可用 `#title` 插槽 |
| `description` | `string` | `""` | 标题下的副题；也可用 `#description` 插槽 |
| `text` | `string` | `""` | 正文，**纯文本**；也可用默认插槽 |
| `interactive` | `boolean` | `false` | 可点击：渲染成 `<a>` 并加悬停态。**必须同时传 `href`** |
| `href` | `string` | — | 可点击时的链接地址 |
| `flat` | `boolean` | `false` | 去掉边框与背景，用于嵌套 |
| `padded` | `boolean` | `true` | 是否加内边距。有 `#media` 时自动交给正文区 |

## ④ 事件与插槽

| 插槽 | 内容 | 替换掉什么 | 换来的效果 |
|---|---|---|---|
| 默认 | 正文 | `text` 属性 | 正文里放多段文字、列表、链接 |
| `#media` | 顶部媒体区 | —— | 图片、图表、色块；存在时内边距交给 `.card__body` |
| `#title` | 标题行内容 | `title` 属性 | 标题旁加状态徽章、图标 |
| `#description` | 副题 | `description` 属性 | 副题里放链接、徽章 |
| `#actions` | 头部动作区 | —— | 标题右侧放按钮、行内菜单 |
| `#footer` | 底栏 | —— | 价格 + 操作按钮并排 |

组件不发出事件；可点击时走原生 `<a>` 的导航。

### 媒体区

`#media` 是一条固定 16:9 的裁切带：里面的图片按 `object-fit: cover` 铺满，
不会被拉变形。卡片有媒体时，内边距自动从卡片本身移到 `.card__body`，
所以图片能贴到卡片边缘。

<!-- demo-layout: stack -->
<!-- demo: card-media -->

```vue
<UiCard title="型号 A1" text="入门型号，适合小团队">
  <template #media>
    <div class="card-media-fill">
      <UiIcon name="photo" :size="40" />
    </div>
  </template>
  <template #footer>
    <span class="text-mono">¥ 1,299</span>
  </template>
</UiCard>
```

`.card-media-fill` 是示例自己的样式（渐变底 + 居中）：

```css
.card-media-fill {
  display: flex; align-items: center; justify-content: center;
  height: 100%;
  background: linear-gradient(135deg, var(--color-primary-100), var(--color-primary-300));
  color: var(--color-primary-800);
}
```

- 真图片直接写 `<img>` 即可，`.card__media > img` 已经负责铺满与裁切。
- **`#media` 不支持自定义宽高比。** 固定 16:9，与图片规范一致；要别的比例
  用普通 `<div>` 自己拼，不要指望这条插槽。

### 标题插槽

`#title` 替换标题里的文字。标题元素本身是 `<h3 class="card__title">`，
插槽内容是**行内**的 —— 想加徽章就包一层 `inline-flex`。

<!-- demo-layout: stack -->
<!-- demo: card-title -->

```vue
<UiCard text="面向小团队的入门型号，标配 16 GB 内存。">
  <template #title>
    <span class="card-title-row">
      <span>型号 A1</span>
      <span class="tag tag--success">现货</span>
    </span>
  </template>
</UiCard>
```

```css
.card-title-row { display: inline-flex; align-items: center; gap: var(--space-2); flex-wrap: wrap; }
```

- 用了 `#title` 就不要再传 `title` 属性，两者同时写时插槽生效、属性被忽略。
- 可点击卡片（`interactive`）的链接名称来自标题与正文。标题插槽里
  **必须保留文字**，只放一个图标会得到一个没有名字的链接。

### 底栏插槽

`#footer` 是卡片最下面一条 flex 行（`align-items: center`），左对齐、
不换行。它替换掉「组件默认不画底栏」这个状态 —— 不传就没有底栏，

**能换来的是：** 底栏里放几个东西、怎么排，完全由你定。两个动作 + 价格
按「价格在左、动作在右」排是最常见的形态（见 ① 段的「带底栏」），
也可以只放一行说明文字：

<!-- demo-layout: stack -->
<!-- demo: card-footer-note -->

```vue
<UiCard title="型号 A1" text="入门型号，适合小团队">
  <template #footer>
    <span class="card-foot-note">预计 3 个工作日内发货</span>
  </template>
</UiCard>
```

```css
.card-foot-note { font-size: var(--fs-sm); color: var(--text-muted); }
```

- **底栏不自动换行。** 东西多到放不下时自己改成两行。
- **底栏不画分隔线。** 它靠留白与正文分开；需要分割线请自己加 border。
- `interactive` 的卡片里**不要放按钮**。整块是 `<a>`，里面的按钮会落进
  链接，浏览器会把它拆成两个链接。


### 不要内边距时

传 `padded="false"`：卡片、正文区、底栏都不留内边距，留白完全由内容自己
控制。适合卡片里嵌表格、嵌整幅图这类「内容自带边距」的情况。

<!-- demo-layout: stack -->
<!-- demo: card-flush -->

```vue
<UiCard title="型号 A1" text="正文贴边，内边距交给你自己控制。" :padded="false">
  <template #footer>
    <span class="text-mono">¥ 1,299</span>
  </template>
</UiCard>
```

- 有 `#media` 时不需要传它 —— 媒体区本来就会让内边距转交给正文区。
- **传了 `padded="false"` 就要自己负责留白。** 正文贴着卡片边缘是可读的
  下限，不是设计意图；通常要配合外层或内容自身的 padding。

## ⑤ 边界

- **不做等高网格。** 多张卡片并排时高度由内容决定，需要对齐请在外层用 grid
  并给卡片 `height: 100%`。
- **不支持横向布局。** 媒体永远在上方。需要左图右文请自己用 `.row` 拼。
- **不做 hover 缩放/位移动效。** 只有阴影变化（可点击时）与 2px 上移；
  更强的动效会干扰密集列表的扫读。
- **`interactive` 时不支持嵌套链接与按钮。** 里面的交互元素会落进外层的
  `<a>`，浏览器会把它拆成两个链接，行为不可预测。需要卡片内有按钮时，
  用非交互卡片 + 底栏。
- **`text` 是纯文本。** 不解析 HTML；需要结构用默认插槽。
- **没有 `loading` / `disabled` 态。** 加载中请用 `UiSkeleton` 占位。

## ⑥ 交互与键盘

- **`interactive`**：整块是 `<a>`，可聚焦、`Enter` 跳转、右键可「在新标签
  打开」。悬停时加阴影并上移 2px，焦点环用 `--focus-ring`。
- **非交互**：纯 `<div>`，不可聚焦，也没有悬停态。
- **读屏**：链接的可访问名称来自标题与正文，所以**必须至少提供 `title`
  或默认插槽**，否则会得到一个没有名字的链接。嵌套卡片（`flat`）不会
  额外增加导航层级 —— 内层卡片不要也用 `interactive`。
