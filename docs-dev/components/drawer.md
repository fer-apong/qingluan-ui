# UiDrawer 抽屉

从侧边滑出的面板，用于筛选、详情、次级流程。

## ① 外观

从侧边滑出的面板，默认右侧，可以改成左侧。头部与底部固定，中间内容独立滚动。
遮罩与 Esc 都能关闭。

演示先点「打开抽屉」——抽屉是浮层，不点开看不到。

<!-- demo: drawer -->

```vue
<UiDrawer v-model:open="open" title="筛选" side="right">
  <p>筛选项放在这里。</p>

  <template #footer>
    <button class="btn btn--outline" type="button" @click="open = false">重置</button>
    <button class="btn btn--primary" type="button" @click="apply">应用</button>
  </template>
</UiDrawer>
```

`side` 取 `"right"`（默认）或 `"left"`。


## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiDrawer } from "ui-standards";

const open = ref(false);
</script>

<template>
  <button class="btn btn--outline" type="button" @click="open = true">筛选</button>

  <UiDrawer v-model:open="open" title="筛选" side="right">
    筛选项放在这里。
    <template #footer>
      <button class="btn btn--outline" type="button" @click="open = false">重置</button>
      <button class="btn btn--primary" type="button" @click="open = false">应用</button>
    </template>
  </UiDrawer>
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `open` | `boolean` | `false` | 是否打开（`v-model:open`） |
| `title` | `string` | `""` | 标题；也可用 `#title` 插槽 |
| `side` | `"left" \| "right"` | `"right"` | 滑出方向 |
| `closable` | `boolean` | `true` | 是否显示关闭按钮 |
| `restoreFocus` | `boolean` | `true` | 关闭时还原焦点 |

## ④ 事件与插槽

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:open` | `(open: boolean) => void` | 打开/关闭时 |

| 插槽 | 内容 |
|---|---|
| 默认 | 正文（独立滚动区） |
| `#title` | 标题 |
| `#footer` | 底部操作区（固定不滚动） |

## ⑤ 边界

- **不能同时开两个。** 与 Modal 一样有焦点陷阱冲突。
- **不支持上下方向。** 只有左右；底部弹出的操作单请用 Modal。
- **不支持拖拽调整宽度。** 宽度固定档位。
- **窄屏下宽度会占满**，此时它更像一个整页；这是刻意的，不提供关闭开关。

## ⑥ 交互与键盘

- 焦点陷阱、`Esc` 关闭、关闭后焦点还原 —— 与 `UiModal` 一致。
- 正文区独立滚动，头部与底部固定。
- 读屏：`role="dialog"` + `aria-modal="true"`。
