# UiIcon 图标

内置 Tabler 与 Simple Icons 两套图标，`import` 即用，不需要配置 sprite 路径。

## ① 外观

见文档站「图标」页。尺寸类名即像素：16 / 20 / 24 / 32 / 48。

<!-- demo: icon -->

## ② 基础用法

```vue
<script setup lang="ts">
import { UiIcon } from "ui-standards";
</script>

<template>
  <!-- 装饰性图标：读屏应跳过，所以 aria-hidden -->
  <UiIcon name="search" :size="20" />

  <!-- 只有图标、没有文字时：必须给 label -->
  <UiIcon name="x" :size="20" label="关闭" />
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `name` | `string` | — | **必需**。Tabler 名（`search`）或品牌名（`github`） |
| `size` | `16 \| 20 \| 24 \| 32 \| 48` | `20` | 对应 `.icon--*` 尺寸类 |
| `brand` | `boolean` | `false` | 品牌 logo，走填充渲染 |
| `filled` | `boolean` | `false` | Tabler 的实心变体 |
| `label` | `string` | — | 可访问名称。只有图标没有文字时必传 |
| `strokeWidth` | `number` | `1.5` | 描边粗细；48px 大图标建议 `1.25` |

## ④ 事件与插槽

无事件、无插槽。图标内容由 `name` 决定。

## ⑤ 交互与键盘

- 图标本身不可聚焦、不可点击。要能点请用 `UiIconButton`（或 `.icon-btn` 包一层并给 `aria-label`）。
- 读屏：有 `label` 时 `role="img"` 并朗读该名称；无 `label` 时 `aria-hidden="true"`，
  完全跳过。

## ⑥ 边界

- **不做旋转/脉冲等动画。** 动效由使用方的 CSS 负责。
- **不用外部 sprite。** 图标数据已内联进 JS 包（约 150 KB 原始），
  换取 `import` 即用、不需要部署 sprite 文件。代价是包体积。
- **不覆盖全部图标集。** 内置的是精选集；缺图标时用 `registerIcons()`
  补充，或直接用内联 `<svg>`。
- **品牌图标必须传 `brand`。** 品牌是填充路径，用描边渲染会多出一圈边。
