# UiTooltip 文字提示

hover 或聚焦时显示的一句补充说明。

## ① 外观

鼠标悬停或键盘聚焦时出现的深色小提示块，带箭头，会自动避让视口边缘。

演示里悬停那个复制图标就能看到。

<!-- demo: tooltip -->

```vue
<UiTooltip content="复制到剪贴板">
  <button class="icon-btn" type="button" aria-label="复制">
    <UiIcon name="copy" :size="20" />
  </button>
</UiTooltip>
```

只放一句话。需要可点内容或较长说明请用 `UiPopover` —— 提示块会跟着
指针消失，里面的东西点不到。


## ② 基础用法

```vue
<script setup lang="ts">
import { UiTooltip } from "ui-standards";
</script>

<template>
  <UiTooltip content="复制到剪贴板">
    <button class="icon-btn" type="button" aria-label="复制">⧉</button>
  </UiTooltip>
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `content` | `string` | `""` | 提示文字；也可用 `#content` 插槽 |
| `placement` | `"auto" \| "top" \| "bottom" \| "left" \| "right"` | `"auto"` | 首选方向 |
| `offset` | `number` | `6` | 与触发元素的间距 |
| `delay` | `number` | `200` | 显示延迟（毫秒） |

## ④ 事件与插槽

| 插槽 | 内容 |
|---|---|
| 默认 | 触发元素（必须能接收焦点） |
| `#content` | 提示内容（覆盖 `content`） |

无事件。

## ⑤ 边界

- **不能放交互内容。** 只放文字。里面有按钮或链接的话，鼠标移过去提示就消失了 ——
  这类场景用 `UiPopover`。
- **移动端没有 hover。** 触摸设备上只能靠聚焦触发，所以**不能把关键信息
  只放在 tooltip 里**。
- **不自动换行到多行以外。** 有最大宽度，超长文字会被截断成多行但不会换行成段落。
- **不能作为表单错误的唯一提示。** 错误必须同时有可见文字。

## ⑥ 交互与键盘

- hover 或键盘聚焦时出现，移开 / 失焦消失。
- `Esc` 关闭。
- 读屏：触发元素带 `aria-describedby` 指向提示，同时 `role="tooltip"`。
