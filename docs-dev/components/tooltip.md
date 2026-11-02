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

| 插槽 | 内容 | 替换掉什么 | 换来的效果 |
|---|---|---|---|
| 默认 | 触发元素（必须能接收焦点） | —— | 任意可聚焦元素的包裹 |
| `#content` | 提示内容 | `content` 属性 | 提示里加按键、图标、换行 |

无事件。

### 提示内容用插槽

`content` 只接受一段纯文字。提示里要显示快捷键、图标或两行文字时，改用
`#content` 插槽 —— 它替换掉 `content` 属性，其余行为不变。

<!-- demo: tooltip-content -->

```vue
<UiTooltip>
  <button class="btn btn--outline" type="button">保存草稿</button>
  <template #content>
    保存并关闭 <kbd class="tdemo__kbd">Ctrl</kbd> + <kbd class="tdemo__kbd">S</kbd>
  </template>
</UiTooltip>
```

`.tdemo__kbd` 是示例里的按键样式（描边 + 等宽字体）：

```css
.tdemo__kbd {
  display: inline-block; min-width: 18px; padding: 1px 5px;
  border: var(--border-width) solid var(--border-default);
  border-bottom-width: 2px;
  border-radius: var(--radius-xs);
  background: var(--surface-card);
  font-family: var(--font-mono); font-size: var(--fs-sm);
  color: var(--text-secondary); text-align: center;
}
```

- 插槽里的内容仍然**不能可点**：鼠标移进去提示就会消失，按钮根本点不到。
- 提示块有 240px 最大宽度，内容超长会折行。不要往里面塞段落。
- 用了 `#content` 就不要再传 `content` 属性，插槽优先级更高。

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
