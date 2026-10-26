# UiModal 对话框

需要用户确认或填写内容时才打断流程。基于原生 `<dialog>`。

## ① 外观

见文档站「组件」页。遮罩 + 居中面板，带标题、正文、底部操作。

<!-- demo: modal -->

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiModal } from "ui-standards";

const open = ref(false);
</script>

<template>
  <button class="btn btn--primary" type="button" @click="open = true">删除</button>

  <UiModal v-model:open="open" title="确认删除">
    删除后无法恢复，确定继续吗？
    <template #footer>
      <button class="btn btn--outline" type="button" @click="open = false">取消</button>
      <button class="btn btn--danger" type="button" @click="open = false">删除</button>
    </template>
  </UiModal>
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `open` | `boolean` | `false` | 是否打开（`v-model:open`） |
| `title` | `string` | `""` | 标题；也可用 `#title` 插槽 |
| `closable` | `boolean` | `true` | 是否显示右上角关闭按钮 |
| `closeOnBackdrop` | `boolean` | `true` | 点遮罩是否关闭 |
| `restoreFocus` | `boolean` | `true` | 关闭时还原焦点 |
| `closeLabel` | `string` | `"关闭"` | 关闭按钮的可访问名称 |

## ④ 事件与插槽

| 名称 | 类型 | 触发时机 |
|---|---|---|
| `update:open` | `(open: boolean) => void` | 打开/关闭时 |

| 插槽 | 用途 |
|---|---|
| 默认 | 正文 |
| `#title` | 标题 |
| `#footer` | 底部操作区 |

## ⑤ 交互与键盘

- 打开时焦点移入面板并被陷阱锁住；`Tab` 不会跑到页面其他部分。
- `Esc` 关闭（可通过不放 `closable` 也无法完全禁用，见边界）。
- 关闭后焦点回到触发元素（`restoreFocus`）。
- 打开期间锁定页面滚动，支持嵌套。
- 读屏：原生 `<dialog>`，带 `aria-labelledby` 指向标题。

## ⑥ 边界

- **不支持嵌套多个 Modal。** 焦点陷阱与滚动锁会有冲突。嵌套交互请用 Drawer。
- **不支持非模态（无遮罩）模式。** 需要不打断流程的浮层请用 `UiPopover`。
- **`Esc` 无法通过属性禁用。** 原生 `<dialog>` 的行为；确实需要拦截时
  在 `cancel` 事件里 `preventDefault`。
- **关闭动画依赖 `prefers-reduced-motion`**，没有单独的动画开关。
- **不是抽屉。** 左右滑出的面板用 `UiDrawer`。
