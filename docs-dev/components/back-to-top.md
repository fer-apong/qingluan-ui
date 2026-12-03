# UiBackToTop 回到顶部

滚过一段距离后，在右下角悬浮一个圆形按钮，点它回到页面顶部。

## ① 外观

视口右下角一个正圆图标按钮：白底、细边框、淡投影，44px。滚过阈值后淡入，
回顶后自动淡出。窄屏（≤640px）缩到 40px、离边更近。

演示下挂的是**真实组件**，只是位置被限制在这个框里（给它一个 Teleport
目标、并让舞台带 `transform`，`fixed` 就会相对舞台定位）。正常用法挂到
`body`，按钮落在整个视口的右下角。

<!-- demo: back-to-top -->

```vue
<UiBackToTop />
```

没有属性，也不需要挂载点：它自己 Teleport 到 `body`，自己判断滚动位置。
页面里放一次就够。

### 跟着页面滚动显隐

下面这个用默认阈值（400px）。**往下滚过 400px**它才出现，回到顶部后消失：

<!-- demo: back-to-top-live -->

```vue
<UiBackToTop />
```

想改阈值就传 `offset`；传 `0` 表示**始终显示**（页首也在），适合做常驻的
回顶入口。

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
| `offset` | `number` | `400` | 滚动多少像素后出现；**传 `0` 表示始终显示** |
| `label` | `string` | 取语言包 | 可访问名称，同时作为 `title` |
| `to` | `string \| HTMLElement` | `"body"` | Teleport 目标。正常用法不用传；需要把按钮限定在某个容器里时用 |

`to` 存在的理由是「能被放进一个容器里」：容器带 `transform` 时，
`fixed` 会相对容器定位。组件自己的演示就是这么做的 —— 演示要挂真实组件，
不能手画一个 replica。

## ④ 事件与插槽

无事件、无插槽。显示与隐藏完全由滚动位置决定。

## ⑤ 边界

- **不是「滚动进度」指示器。** 只有显示 / 隐藏两态，不显示百分比。
- **只读 `window.scrollY`。** 页面滚动发生在某个内部 `overflow: auto` 容器里时，
  它不会出现；那种场景要自己监听容器的 `scroll` 并自己画按钮。
- **不提供自定义位置。** 固定在右下角，用 `inset-inline-end` /
  `inset-block-end` 自动适配 RTL，并叠加 `env(safe-area-inset-*)`
  避开刘海与手势条。要放别处就自己写按钮。
- **不可见时不可聚焦。** 靠 `visibility: hidden`（不是 `display: none`），
  键盘用户不会 Tab 到一个看不见的按钮。
- **层级是 `--z-sticky`**，低于下拉（`--z-overlay`）、模态框（`--z-modal`）
  与 Toast（`--z-toast`）—— 打开浮层时它不会浮到遮罩上面。
- **只有一个固定尺寸。** 44px（窄屏 40px），没有尺寸档。

## ⑥ 交互与键盘

- **点击**：滚回顶部。`prefers-reduced-motion: reduce` 时瞬时跳转，
  否则平滑滚动。
- **显示 / 隐藏**用 `opacity` + `visibility` 过渡，淡入淡出约 150ms；
  减少动效时只保留透明度（位移会引起前庭不适）。
- **Tab**：可见时才进入 Tab 序；隐藏时 `visibility: hidden` 让它既不可见
  也不可聚焦。
- **读屏**：`aria-label` 说明用途（「回到顶部」 / "Back to top"），
  同时作为 `title` 供鼠标用户悬停查看。
- **滚动监听**：passive 监听 + `requestAnimationFrame` 节流，每帧最多算一次。
