# UiPopover 浮层

任意内容的浮层，定位交给 Floating UI。下拉、气泡、菜单都用它承载。

## ① 外观

见文档站「组件」页。`role="menu"` 时用 `.dropdown__panel` 外壳（无内边距），
否则用 `.popover`（带内边距）。

<!-- demo: popover -->

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiPopover } from "ui-standards";

const selected = ref("");
</script>

<template>
  <UiPopover class="select-trigger" role="dialog" :offset="8">
    <template #trigger>{{ selected || "请选择" }}</template>

    <button
      v-for="opt in ['选项一', '选项二']"
      :key="opt"
      type="button"
      class="dropdown__item"
      @click="selected = opt"
    >{{ opt }}</button>
  </UiPopover>
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `placement` | `Placement` | `"auto"` | 首选方向。`auto` 交给 flip 决定 |
| `offset` | `number` | `8` | 与触发器的间距（px） |
| `flip` | `boolean` | `true` | 空间不足时翻到另一侧 |
| `shift` | `boolean` | `true` | 横向越界时平移回来 |
| `maxHeight` | `number` | `320` | 面板最大高度（px） |
| `role` | `"menu" \| "dialog" \| "none"` | `"none"` | 面板语义。`menu` 带方向键导航 |
| `modelValue` | `boolean` | — | 受控打开状态。不传则自管 |

## ④ 事件与插槽

| 名称 | 类型 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(open: boolean) => void` | 打开/关闭时 |

| 插槽 | 用途 |
|---|---|
| `#trigger` | 触发器内容（根节点本身已是 `<button>`） |
| 默认 | 面板内容 |

## ⑤ 交互与键盘

- 点击触发器切换；点外部、按 `Esc` 关闭。
- `role="menu"` 时：`↑` `↓` 在 `[role=menuitem]` 之间移动，`Home` / `End` 跳首尾。
- 打开后焦点移入面板。
- **属性透传**：`class`、`aria-*` 等会落到触发器按钮上（组件内部显式 `v-bind="$attrs"`）。
- 读屏：触发器带 `aria-expanded` / `aria-haspopup` / `aria-controls`。

## ⑥ 边界

- **不做子菜单。** 嵌套菜单的键盘语义复杂，需要时自己实现。
- **不做模态。** 没有焦点陷阱，`Tab` 可以离开面板。
- **`role="menu"` 时面板内容必须是菜单项。** 塞入输入框会让方向键导航错乱；
  带表单的浮层用 `role="dialog"`。
- **不自动关闭。** 点菜单项后不会自动关，需要在点击处理里自己关
  （或受控使用 `v-model`）。
- **面板在 `Teleport` 到 `body`**，所以父级的 CSS 变量与作用域样式影响不到它；
  主题色靠 `:root` 上的令牌继承。
