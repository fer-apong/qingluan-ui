# UiSkeleton 骨架屏

内容加载中的占位块。形状要贴近真实内容。

## ① 外观

见文档站「表单与交互」页 13 节。灰色块带微光动画。

<!-- demo: skeleton -->

## ② 基础用法

```vue
<script setup lang="ts">
import { UiSkeleton } from "ui-standards";
</script>

<template>
  <div class="card">
    <UiSkeleton width="100%" height="160px" radius="lg" />
    <UiSkeleton width="62%" height="15px" />
    <UiSkeleton width="44%" height="12px" />
  </div>
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `width` | `string` | `"100%"` | 任意 CSS 长度 |
| `height` | `string` | `"1em"` | 任意 CSS 长度 |
| `radius` | `"xs" \| "sm" \| "md" \| "lg" \| "xl" \| "2xl" \| "pill"` | `"sm"` | 圆角档位 |

## ④ 事件与插槽

无事件、无插槽。形状完全由属性决定。

## ⑤ 交互与键盘

- 不可聚焦、不可交互。
- 读屏：整体 `aria-hidden`，避免读出一堆无意义的占位块。加载状态应由外层
  的 `aria-busy` 或文案表达。

## ⑥ 边界

- **不做自动循环的假表格。** 需要几行就写几个，不要指望组件自己铺满。
- **形状对不上比没有更糟。** 卡片就画卡片形状，别用通用灰块 ——
  内容出现时布局会跳。
- **不内置加载完成检测。** 什么时候换成真实内容由使用方控制。
- **动画不响应 `prefers-reduced-motion` 以外的情况**，也没有关闭参数。
