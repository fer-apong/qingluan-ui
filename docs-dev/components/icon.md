# UiIcon 图标

内置 Tabler 与 Simple Icons 两套图标，`import` 即用，不需要配置 sprite 路径。
缺图标时用 `registerIcons()` 在自己的项目里补，见第六段。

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

  <!-- 品牌 logo：传 brand -->
  <UiIcon name="github" :size="24" brand />
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `name` | `string` | — | **必需**。内置名有类型提示；自注册的名字直接写 |
| `size` | `16 \| 20 \| 24 \| 32 \| 48` | `20` | 对应 `.icon--*` 尺寸类 |
| `brand` | `boolean` | `false` | 从品牌表查找（填充渲染） |
| `filled` | `boolean` | 自动判断 | 强制按填充渲染。标记里带 `fill="currentColor"` 且无 `stroke=` 时自动为真 |
| `label` | `string` | — | 可访问名称。只有图标没有文字时必传 |
| `strokeWidth` | `number` | `1.5` | 描边粗细；48px 大图标建议 `1.25`。填充图标上无效 |

## ④ 事件与插槽

无事件、无插槽。图标内容由 `name` 决定。

## ⑤ 边界

- **不做旋转/脉冲等动画。** 动效由使用方的 CSS 负责。
- **不用外部 sprite。** 图标数据已内联进 JS 包（约 150 KB 原始），
  换取 `import` 即用、不需要部署 sprite 文件。代价是包体积。
- **内置的是精选集。** 缺图标用 `registerIcons()` 补：名字 → 标记字符串，
  默认 24×24 视框；别的视框传 `{ body, viewBox }`；品牌加 `{ brand: true }`。
  一次传整张表，不需要逐个调用。必须在应用入口同步注册，不能等接口返回或
  路由切换 —— 已渲染的图标不会回头更新。
- **没有类名。** 图标是 SVG，不是 CSS 组件。注册后用 `<UiIcon name="名字" />`
  取，尺寸与颜色由组件与 `.icon` 类管，不需要为每个图标生成或书写 class。
- **同名会覆盖内置图标。** 用来替换某个图标时有用，但也会遮住库里的那一份。
- **品牌图标必须传 `brand`。** 品牌是填充路径，用描边渲染会多出一圈边。
- **名字拼错不报错。** 渲染为空，控制台警告一次。内置名有类型提示，
  自注册的名字没有 —— 用 `hasIcon(name)` 查。

## ⑥ 交互与键盘

- 图标本身不可聚焦、不可点击。要能点请用 `UiIconButton`（或 `.icon-btn` 包一层并给 `aria-label`）。
- 读屏：有 `label` 时 `role="img"` 并朗读该名称；无 `label` 时 `aria-hidden="true"`，
  完全跳过。
