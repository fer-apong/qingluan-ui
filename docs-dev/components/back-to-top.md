# UiBackToTop 回到顶部

滚过一段距离后，在右下角悬浮一个圆形按钮，点它回到页面顶部。

## ① 外观

视口右下角一个正圆图标按钮，白色底、细边框、淡投影。滚过 400px 才出现，
回到顶部后自己消失。窄屏下缩小一档（44 → 40px）。

演示里那个按钮是静态的 —— 真组件会 Teleport 到 body，放在演示框里
反而会盖住整页。下面的代码是它真正的工作方式。

<!-- demo: back-to-top -->

```vue
<UiBackToTop />
```

没有属性，也不需要挂载点：它自己 Teleport 到 `body`，自己判断滚动位置。
页面里放一次就够。


## ② 基础用法

```vue
<script setup lang="ts">
import { UiBackToTop } from "ui-standards";
</script>

<template>
  <article>
    <p>……很长的内容……</p>
    <UiBackToTop />
  </article>
</template>
```

放在任何位置都可以 —— 组件内部 Teleport 到 `body`，位置与祖先布局无关。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `offset` | `number` | `400` | 滚动多少像素后出现 |
| `label` | `string` | 取语言包 | 可访问名称，同时作为 `title` |

## ④ 事件与插槽

无事件、无插槽。

## ⑤ 边界

- **不是「滚动进度」指示器。** 只有显示 / 隐藏两态，不显示百分比。
- **不接管滚动容器。** 读的是 `window.scrollY` —— 页面滚动发生在某个内部
  `overflow: auto` 容器里时，它不会出现。
- **不提供自定义位置。** 固定在右下角，靠 `inset-inline-end` / `inset-block-end`
  自动适配 RTL。要放别处就自己写按钮。
- **不可见时不可聚焦**，所以键盘用户不会 Tab 到一个看不见的按钮。
- **层级是 `--z-sticky`**，低于抽屉与 Toast —— 打开模态框时它不会浮在遮罩上。

## ⑥ 交互与键盘

- **点击**：滚回顶部。`prefers-reduced-motion: reduce` 时用瞬时跳转，否则平滑滚动。
- **Tab**：可见时进入 Tab 序；不可见时 `pointer-events: none` 且 `visibility: hidden`，
  不会被聚焦。
- **读屏**：`aria-label` 说明用途（「回到顶部」/ "Back to top"）。
- **滚动监听**：passive 监听 + `requestAnimationFrame` 节流。
