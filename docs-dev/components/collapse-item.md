# UiCollapseItem 折叠项

`UiCollapse` 里的一项。一般不需要单独看这页 —— 用法与整体行为见
[折叠面板](collapse.html)。

## ① 外观

一项由三部分组成：**标题**（整行可点的 `<button>`）、可选的**右侧摘要**、
右侧**箭头**。

标题默认渲染成 `<p>`，传 `title-tag` 可以变成标题元素：

<!-- demo: collapse-heading -->

```vue
<UiCollapse :default-expanded="['a']">
  <UiCollapseItem name="a" title="配送方式" title-tag="h3">
    默认顺丰，偏远地区转邮政。
  </UiCollapseItem>
  <UiCollapseItem name="b" title="售后政策" title-tag="h3">
    七天无理由，运费由买家承担。
  </UiCollapseItem>
</UiCollapse>
```

**默认是 `<p>` 而不是 `<h3>`**：组件不知道自己在页面第几层。面板常做页面
分节，那时才传 `h2` / `h3` —— 与 `UiEmpty` 的 `titleTag` 同一条理由。

## ② 基础用法

```vue
<script setup lang="ts">
import { UiCollapse, UiCollapseItem } from "ui-standards";
</script>

<template>
  <UiCollapse>
    <UiCollapseItem name="contact" title="联系方式">
      电话：400-000-0000
    </UiCollapseItem>
  </UiCollapse>
</template>
```

**必须包在 `UiCollapse` 里。** 单独挂载也能开合（自己管状态），但手风琴与
受控失效 —— 那是静默降级，不要依赖。

`name` 是这一项的身份，父容器靠它判断开合。不传时用一个内部 id：仍能开合，
但外部无法受控它。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `name` | `string \| number` | 内部 id | 这一项的名字。**不传就无法被外部受控** |
| `title` | `string` | `""` | 标题文字。自定义结构用 `#header` 插槽 |
| `title-tag` | `"p" \| "h2" \| "h3" \| "h4"` | `"p"` | 标题渲染成什么元素 |
| `disabled` | `boolean` | `false` | 不可展开、不可聚焦 |

## ④ 事件与插槽

| 插槽 | 作用域 | 内容 |
|---|---|---|
| 默认 | `{ open }` | 面板内容 |
| `#icon` | `{ open }` | 标题前的图标。**必须自带 `aria-hidden="true"`** —— 它是装饰，标题文字已经说明了一切 |
| `#header` | `{ open }` | 自定义标题结构。给了它就忽略 `title` 属性 |
| `#extra` | `{ open }` | 右侧摘要 |
| `#arrow` | `{ open }` | 自定义箭头图标。不给就用内置的旋转箭头 |

**没有事件。** 标题是原生 `<button>`，需要时直接写 `@click`（会冒泡）。
「哪一项被开合了」由 `UiCollapse` 的 `toggle` 事件给 —— 状态的归属在父容器。

## ⑤ 边界

- **`name` 不传时用内部 id，外部无法受控。** 要用 `v-model:expanded`
  就必须给 `name`，而且类型要一致（`string` 与 `number` 不互通）。
- **`#extra` 不参与点击判断。** 整行都能点，它不是独立按钮。
- **禁用项不在 Tab 顺序里。** 原生 `disabled` 的效果，不是只有颜色变灰。
- **折叠时内容仍在 DOM 里。** 面板用 `inert` 屏蔽读屏与 Tab，不销毁内容 ——
  Ctrl+F 能找到、表单值不丢。要销毁自行用 `v-if` 包住内容。
- **箭头固定在右侧，不可换边。** 左侧箭头会挤占标题空间。
- **`title-tag` 只接受 `p` / `h2` / `h3` / `h4`。** 不给 `h1`：页面主标题
  不该是某个折叠项。

## ⑥ 交互与键盘

- **整行可点**：标题栏撑满整行。
- **标题是原生 `<button>`**：`Enter` 与 `Space` 都能开合，读屏自动播报
  「按钮，已展开 / 已折叠」。**不要改成 `<div>` + `keydown`** ——
  实测 Naive UI 正是用 `<div>`，结果无 `aria-expanded`、无 `role`、
  `tabIndex` 为 `-1`、面板内零个可聚焦元素：键盘与读屏用户拿不到内容。
- **`aria-expanded` / `aria-controls` / `role="region"`** 都由组件接好，
  不需要写。
- **折叠时面板 `inert`**：里面的链接与表单控件不在 Tab 顺序里，读屏也读不到。
  只靠 CSS 压高度做不到 —— 视觉裁剪不影响无障碍树。
- **焦点环**：`box-shadow: var(--focus-ring)`，与全站控件同一份。
- **减少动效**：`prefers-reduced-motion` 下高度与箭头瞬变，功能不受影响。
