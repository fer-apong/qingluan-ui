# UiSkeleton 骨架屏

内容加载中的占位块。形状要贴近真实内容。

## ① 外观

灰色块 + 微光动画，用来占住「马上会有内容」的位置。四种预设形状：
`card`（媒体 + 三行）、`list`（头像 + 两行，重复 N 次）、
`table`（表头 + N 行）、`paragraph`（N 行正文，末行短）。

演示把四种预设并排摆出来。

<!-- demo: skeleton -->

```vue
<UiSkeleton preset="card" />
```

```vue
<UiSkeleton preset="list" :rows="3" />
<UiSkeleton preset="table" :rows="3" :columns="4" />
<UiSkeleton preset="paragraph" :rows="4" />
```

单块用 `width` / `height`：

```vue
<UiSkeleton width="60%" height="14px" />
```

⚠️ 形状必须贴近真实内容。对不上的骨架比没有更糟 —— 内容出现时布局会跳。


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

## ⑤ 边界

- **不做自动循环的假表格。** 需要几行就写几个，不要指望组件自己铺满。
- **形状对不上比没有更糟。** 卡片就画卡片形状，别用通用灰块 ——
  内容出现时布局会跳。
- **不内置加载完成检测。** 什么时候换成真实内容由使用方控制。
- **动画不响应 `prefers-reduced-motion` 以外的情况**，也没有关闭参数。

## ⑥ 交互与键盘

- 不可聚焦、不可交互。
- 读屏：整体 `aria-hidden`，避免读出一堆无意义的占位块。加载状态应由外层
  的 `aria-busy` 或文案表达。
