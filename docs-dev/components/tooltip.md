# UiTooltip 文字提示

悬停或聚焦时出现的一句补充说明，不打断操作。

## ① 外观

深色小提示块，靠触发元素的一侧显示，带箭头指着触发器（对齐参考站
带箭头形态）；空间不够时自动翻到另一侧、越界时自动平移回来。

演示里悬停或聚焦那个复制图标就能看到。

<!-- demo: tooltip -->

```vue
<UiTooltip content="复制到剪贴板">
  <button class="icon-btn" type="button" aria-label="复制">
    <UiIcon name="copy" :size="20" />
  </button>
</UiTooltip>
```

四个首选方向。`placement` 只是「首选」，放不下时仍会翻转 —— 要让方向严格
固定，只能靠外层留够空间。

<!-- demo: tooltip-placement -->

```vue
<UiTooltip
  v-for="p in placements"
  :key="p.value"
  :content="`提示从${p.label}展开`"
  :placement="p.value"
>
  <button class="btn btn--outline btn--sm" type="button">{{ p.label }}</button>
</UiTooltip>
```

```ts
const placements = [
  { value: "top", label: "上方" },
  { value: "right", label: "右侧" },
  { value: "bottom", label: "下方" },
  { value: "left", label: "左侧" },
] as const;
```

`auto`（默认）以上方为首选。只放一句话；需要可点内容或较长说明请用
`UiPopover` —— 提示块会跟着指针消失，里面的东西点不到。

## ② 基础用法

```vue
<script setup lang="ts">
import { UiIcon, UiTooltip } from "ui-standards";
</script>

<template>
  <UiTooltip content="复制到剪贴板">
    <button class="icon-btn" type="button" aria-label="复制">
      <UiIcon name="copy" :size="20" />
    </button>
  </UiTooltip>
</template>
```

**触发元素必须能接收焦点。** 图标按钮要给 `aria-label` —— 提示是「描述」，
不是「名称」，读屏念按钮名时读的是 `aria-label`，不会用提示内容顶上。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `content` | `string` | `""` | 提示文字；也可用 `#content` 插槽 |
| `placement` | `"auto" \| "top" \| "bottom" \| "left" \| "right"` | `"auto"` | 首选方向。`auto` 以上方为首选，放不下自动翻转 |
| `offset` | `number` | `6` | 与触发元素的间距（px） |
| `delay` | `number` | `200` | **悬停**多久后出现（毫秒）。聚焦不等待，立即出现 |

## ④ 事件与插槽

无事件。

| 插槽 | 内容 | 替换掉什么 | 换来的效果 |
|---|---|---|---|
| 默认 | 触发元素（必须能接收焦点） | —— | 按钮、链接、图标按钮 |
| `#content` | 提示内容 | `content` 属性 | 提示里放按键、图标、换行 |

`content` 只接受纯文本。提示里要显示快捷键、图标、换行时用 `#content`；
插槽内容仍然**不能可点**。块级排版归组件（见下）—— 消费方不再各自
手写按键小样与列表边距。

<!-- demo: tooltip-content -->

```vue
<UiTooltip>
  <button class="btn btn--outline" type="button">保存草稿</button>
  <template #content>
    保存并关闭 <kbd>Ctrl</kbd> + <kbd>S</kbd>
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

- 插槽里的内容按原样渲染，没有额外排版 —— 需要横排、间距自己写。
- 用了 `#content` 就不要再传 `content`，插槽优先级更高。

## ⑤ 边界

- **不能放交互内容。** 只放文字。里面有按钮或链接的话，鼠标移过去提示就
  消失，根本点不到 —— 这类场景用 `UiPopover`。
- **触摸有点按了（欠账 #6 补课）**：触屏点按开、再点或点外面收 ——
  但提示仍是**瞬态**的（没有 hover 停留），**关键信息依旧不能只放在
  提示里**，必须让用户看到的内容直接写在页面上。
- **触发元素是链接时，触摸点按仍会走链接。** 提示不拦截触发器自身的
  点击语义 —— 要"只看提示不跳转"就用按钮。
- **触发元素必须自己能接收焦点。** 放一个普通 `<span>` / `<div>` 时键盘用户
  永远看不到提示；组件不会替你加 `tabindex`（那会污染 Tab 顺序）。
- **提示块最长 240px，超长自动折行**，不提供自定义宽度，也不会截断。
- **提示块不接收指针事件**（`pointer-events: none`）：它不会被悬停命中，
  里面的文字也选不中、复制不了。
- **不能作为表单错误的唯一提示。** 错误必须同时有可见文字。
- **没有受控开关。** 显隐只由悬停 / 聚焦 / 触摸点按 / Esc 决定；需要常驻
  说明请直接写在页面上，或用 `UiPopover`。

## ⑥ 交互与键盘

- **悬停**：停留 `delay` 毫秒后出现，移开消失。
- **聚焦**：立即出现，不等 `delay` —— 键盘用户是按 Tab 到这里的，再等
  200ms 没有意义；失焦消失。
- **触摸**：点按立即出现（不等 `delay`），再点同一点或点外面收 ——
  触屏没有 hover，等 `delay` 没有意义（欠账 #6 补课）。
- **三种来源任一成立就显示。** 鼠标移开时若焦点还在触发元素上，提示仍然
  保留；反过来，聚焦状态下移动鼠标也不会把它收走。
- **Esc**：关闭（触摸开的提示也能收）。焦点不变；鼠标不移开再移回，
  它不会自己弹回来。
- **箭头**：泡体带 10px 菱形箭头指着触发器（对齐参考站带箭头形态），
  `flip` 翻面时箭头跟着换边、`shift` 平移时箭头始终指着触发器。
- **读屏**：提示是**描述**不是名称。插槽里第一个可聚焦元素带
  `aria-describedby` 指向提示内容；提示块本身 `role="tooltip"`。
  触发元素自己的名字仍要来自文字或 `aria-label`。
- **动效**：淡入 + 上移 2px；系统开了「减少动态效果」时直接出现。
