# UiSeparator 分割线

组与组之间的轻分隔：表单分区、工具栏内分组、两段不相关的内容。横向是 `<hr>`，纵向是带 `role="separator"` 的竖线。

## ① 外观

### 横向

<!-- demo-layout: stack -->
<!-- demo: separator-horizontal -->

```vue
<div class="stack">
  <p>第一段：分割线把「不相关的内容」分开。它回答的是「这里换了话题」，不是装饰。</p>
  <UiSeparator />
  <p>第二段：两条线之间不加多余留白 —— 间距由容器的 gap 统一给。</p>
</div>
```

两段内容之间的主题转换。间距由容器的 `.stack` gap 出，线本身不带 margin —— 配同一套间距体系，不会出现「线两边各多一段死间距」。

### 纵向

<!-- demo-layout: stack -->
<!-- demo: separator-vertical -->

```vue
<div class="row">
  <button type="button" class="btn btn--outline">保存</button>
  <UiSeparator orientation="vertical" />
  <button type="button" class="btn btn--outline">另存为</button>
  <UiSeparator orientation="vertical" />
  <button type="button" class="btn btn--danger">删除</button>
</div>
```

工具栏内分组：保存类动作与危险动作隔开。flex / grid 子项里自动拉满行高。

## ② 基础用法

```vue
<script setup lang="ts">
import { UiSeparator } from "ui-standards";
</script>

<template>
  <div class="stack">
    <section>第一组字段</section>
    <UiSeparator />
    <section>第二组字段</section>
  </div>
</template>
```

竖线放进 `.row` 工具栏：

```vue
<div class="row">
  <button class="btn btn--outline">保存</button>
  <UiSeparator orientation="vertical" />
  <button class="btn btn--danger">删除</button>
</div>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | 方向。竖线在 flex / grid 里自动拉满交叉轴 |

## ④ 事件与插槽

**没有事件，没有插槽。** 分割线不承载内容 —— 要在分割线上放文字（「或」、小标题）那是排版层的事，自己写。

## ⑤ 边界

- **不做带文字的分割线。** 那是排版模式（patterns 页），不是分割线的属性。
- **不做粗细与颜色变体。** 全站只有 1px `--border-subtle` 一条线；强调分区用间距与标题，不是加粗线。
- **纵向线的高度不是自动的。** 它随 flex / grid 的交叉轴拉伸；容器没有高度约束时它就是一条 1px 竖线 —— 给容器行高，不给线写死像素。
- **横向渲染为 `<hr>`**，会吃到你项目里对 `hr` 的全局样式 —— 覆盖时请连带 `.divider` 类一起考虑。

## ⑥ 交互与键盘

- **没有交互。** 不可聚焦、不进 Tab 顺序。
- **读屏**：横向 `<hr>` 与纵向 `role="separator"` 都会被念成「分隔符」，语义就是「这里换了主题」。
- **纯装饰的分隔不要用它。** 只是视觉留白的话，加间距类就够了 —— 多余的分隔符会打断读屏的阅读流。
