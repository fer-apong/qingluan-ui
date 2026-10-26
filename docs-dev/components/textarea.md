# UiTextarea 多行文本

带标签、计数、错误提示的多行输入。高度由行数决定，不跟控件尺寸档走。

## ① 外观

见文档站「表单与交互」页 03 节。

<!-- demo: textarea -->

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiTextarea } from "ui-standards";

const note = ref("");
</script>

<template>
  <UiTextarea
    v-model="note"
    label="备注"
    :rows="4"
    :maxlength="200"
    hint="选填，最多 200 字"
  />
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `string` | `""` | 文本内容 |
| `label` | `string` | `""` | 标签文字 |
| `hint` | `string` | `""` | 帮助文字 |
| `error` | `string` | `""` | 错误文字，非空时标红并设 `aria-invalid` |
| `required` | `boolean` | `false` | 标签后显示 `*` |
| `optional` | `boolean` | `false` | 标签后显示「选填」 |
| `placeholder` | `string` | `""` | 占位文字 |
| `rows` | `number` | `4` | 可见行数 |
| `maxlength` | `number` | — | 最大字符数。**设了它默认显示计数** |
| `showCount` | `boolean` | 跟随 `maxlength` | 强制显示 / 隐藏计数 |
| `disabled` | `boolean` | `false` | 禁用 |
| `readonly` | `boolean` | `false` | 只读 |
| `name` | `string` | — | 表单字段名 |
| `id` | `string` | 自动生成 | 覆盖自动 id |

## ④ 事件与插槽

| 名称 | 类型 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: string) => void` | 每次输入 |

无插槽。

## ⑤ 交互与键盘

- 仅纵向可拖拽调整高度（`resize: vertical`）。横向拖拽会挤走旁边字段，
  所以禁用。
- 键盘行为来自原生 `<textarea>`：`Enter` 换行、`Tab` 离开。
- 计数用等宽数字，数字变化时宽度不抖。
- 读屏：同 `UiInput`，`for`/`id` 与 `aria-describedby` 都已接好。

## ⑥ 边界

- **不做富文本。** 纯文本，不解析 Markdown 或 HTML。
- **不做自动增高。** 高度只由 `rows` 与手动拖拽决定，不会随内容自动撑开。
- **计数不阻止输入。** 到 `maxlength` 时由浏览器截断，组件不额外提示。
- **没有尺寸档。** 多行控件的"尺寸"是行数，不是高度档位，所以没有
  `size` 属性。
