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

| 插槽 | 内容 | 替换掉什么 | 换来的效果 |
|---|---|---|---|
| 默认 | 正文 | `text` 属性 | 正文里放多段文字、列表、链接 |
| `#media` | 顶部媒体区 | —— | 图片、图表、色块；存在时内边距交给 `.card__body` |
| `#title` | 标题行内容 | `title` 属性 | 标题旁加状态徽章、图标 |
| `#footer` | 底栏 | —— | 价格 + 操作按钮并排 |

组件不发出事件；可点击时走原生 `<a>` 的导航。

### 媒体区

`#media` 是一条固定 16:9 的裁切带：里面的图片按 `object-fit: cover` 铺满，
不会被拉变形。卡片有媒体时，内边距自动从卡片本身移到 `.card__body`，
所以图片能贴到卡片边缘。

<!-- demo: card-media -->

```vue
<UiCard title="型号 A1" text="入门型号，适合小团队">
  <template #media>
    <div class="card-media-fill">
      <UiIcon name="photo" :size="40" />
    </div>
  </template>
  <template #footer>
    <span class="mono">¥ 1,299</span>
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

`#footer` 是卡片最下面一条 flex 行（`align-items: center`）。放价格和按钮时，
用 `margin-left: auto` 把操作推到右侧：

<!-- demo: card-footer -->

```vue
<UiCard title="型号 A1" text="入门型号，适合小团队">
  <template #footer>
    <span class="mono">¥ 1,299</span>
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

- **底栏不做分隔线，也不自动换行。** 动作多到放不下时自己改成两行或改用
  `padded` 手动排版。
- `interactive` 的卡片里**不要放按钮**。整块是 `<a>`，里面的按钮会落进链接，
  浏览器会把它拆成两个链接 —— 交互不可预测。这个场景用非交互卡片。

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
