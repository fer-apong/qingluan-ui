# UiIconButton 图标按钮

纯图标按钮。图标 20px 太小不能直接点，本组件把它包成 40px 的点击区域
（触摸设备 44px），并强制要求可访问名称。

## ① 外观

只有图标、没有文字的方形按钮。三种语气：默认、`sm` 小一档、`danger`
（删除这类）。必须传 `label` —— 没有文字时它是唯一的无障碍名称。

演示里并排放了默认、小号、危险和禁用四种。

<!-- demo: icon-button -->

```vue
<UiIconButton icon="search" label="搜索" @click="openSearch" />
```

小号、危险、禁用：

```vue
<UiIconButton icon="settings" label="设置" size="sm" />
<UiIconButton icon="trash" label="删除这条记录" tone="danger" />
<UiIconButton icon="copy" label="复制" disabled />
```

`label` 不是可选的装饰：它会成为 `aria-label`，读屏念的就是它。


## ② 基础用法

```vue
<script setup lang="ts">
import { UiIconButton } from "ui-standards";
</script>

<template>
  <!-- 最常见的形态：只给图标名和名称 -->
  <UiIconButton icon="search" label="搜索" />

  <!-- 破坏性操作用 tone="danger" -->
  <UiIconButton icon="trash" label="删除这条记录" tone="danger" />

  <!-- 紧凑场景（表格行内、工具条）用 size="sm" -->
  <UiIconButton icon="settings" label="设置" size="sm" />
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `icon` | `string` | — | **必需**。图标名，与 `UiIcon` 的 `name` 同一套 |
| `label` | `string` | — | **必需**。可访问名称，写进 `aria-label`。图标按钮没有可见文字，它是唯一的名称来源 |
| `size` | `"md" \| "sm"` | `"md"` | 按钮盒子 40 / 32px。**不改变图标尺寸**，恒为 20px |
| `tone` | `"neutral" \| "danger"` | `"neutral"` | `danger` 把颜色换成语义错误色，用于删除、清空 |
| `brand` | `boolean` | `false` | 图标来自品牌库（填充路径） |
| `filled` | `boolean` | `false` | Tabler 的实心变体 |
| `disabled` | `boolean` | `false` | 禁用：不可点、不可聚焦，颜色降到 `--text-muted` |
| `type` | `"button" \| "submit" \| "reset"` | `"button"` | 原生 `type`。默认 `button`，避免在 `<form>` 里误触发提交 |

## ④ 事件与插槽

| 名称 | 类型 | 触发时机 / 用途 |
|---|---|---|
| `click` | `MouseEvent` | 原生点击。禁用时不触发 |

**没有插槽。** 图标由 `icon` 决定，要放别的元素请直接用 `.icon-btn` 类。
原生事件（`@mousedown`、`@focus` 等）通过属性透传，与普通 `<button>` 一致。

## ⑤ 边界

- **图标不能换尺寸。** 两种 `size` 下图标都是 20px，只有盒子变。
  需要 24px 或 48px 图标配按钮，请直接用 `.icon-btn` + `UiIcon :size`。
- **不是带文字的按钮。** 需要「图标 + 文字」请用 `.btn`；本组件的
  可访问名称完全由 `label` 承担，塞文字进去会让读屏重复朗读。
- **不接受自定义图标。** 只能从内置精选集（或 `registerIcons()` 注册过的）
  里按名字取。要放任意 SVG，直接用 `.icon-btn` 类。
- **`danger` 只改颜色。** 不会二次确认、不会阻止点击 —— 删除确认要由
  调用方自己接（通常是弹 `UiModal`）。

## ⑥ 交互与键盘

- **点击**：整个 40px（触摸 44px）方块可点，不只是图标那 20px。
- **Tab**：正常进入 Tab 顺序，`Enter` / `Space` 触发。
- **焦点环**：`box-shadow: var(--focus-ring)`，与全站其他按钮一致。
- **禁用**：`disabled` 后不可聚焦、不响应点击，读屏会念「按钮，不可用」。
- **读屏**：朗读 `label` 的内容；`label` 是必填属性，不传会得到类型错误。
