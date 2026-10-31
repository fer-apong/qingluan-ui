# UiVisuallyHidden 仅读屏可见

把文字提供给读屏软件，但视觉上不占位。

## ① 外观

视觉上不存在，但它确实在 DOM 里，读屏会念出来。用来给图标按钮、纯图形
链接补一句只有读屏需要的说明。

演示里那个「按钮」看起来只有两个字，读屏念的是「按钮，打开筛选面板」。

<!-- demo: visually-hidden -->

```vue
<button class="btn btn--outline" type="button">
  按钮
  <UiVisuallyHidden>，打开筛选面板</UiVisuallyHidden>
</button>
```

不是 `display: none`：那样读屏也读不到。它用的是「1px 裁剪」那套写法，
所以可聚焦、可被读屏访问，只是画不出来。


## ② 基础用法

```vue
<script setup lang="ts">
import { UiVisuallyHidden } from "ui-standards";
</script>

<template>
  <button class="icon-btn" type="button">
    <svg class="icon icon--20" aria-hidden="true">…</svg>
    <UiVisuallyHidden>关闭对话框</UiVisuallyHidden>
  </button>
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `as` | `string` | `"span"` | 渲染的标签。需要块级语义时传 `"div"` |

## ④ 事件与插槽

默认插槽：要提供给读屏的文本。无事件。

## ⑤ 边界

- **不是 `display: none`。** 那会把内容从无障碍树里一起删掉，读屏也读不到。
- **不要用来藏可见内容。** 它的语义是「这段文字只给读屏」。要隐藏视觉内容请用
  `hidden` 属性或 CSS。
- **不处理焦点可见性。** 如果它内部含有可聚焦元素，那些元素会聚焦到看不见的位置 ——
  只放纯文本。

## ⑥ 交互与键盘

- 不可聚焦、不接收键盘事件。
- 内容仍在无障碍树里，读屏会朗读；视觉上被裁成 1px 并移出可视区。
