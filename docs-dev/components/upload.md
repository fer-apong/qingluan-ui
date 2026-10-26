# UiUpload 文件上传

只管「选文件」：拖拽、点击、按 `accept` 过滤。上传本身不在这里。

## ① 外观

见文档站「表单与交互」页 14 节。拖拽悬停时虚线变实线。

<!-- demo: upload -->

## ② 基础用法

```vue
<script setup lang="ts">
import { UiUpload } from "ui-standards";

function onSelect(files) {
  // 自己做上传：拼 FormData、发请求、维护进度
  console.log(files);
}
</script>

<template>
  <UiUpload
    label="上传资质证明"
    hint="PDF，不超过 5 MB"
    accept=".pdf"
    @select="onSelect"
  />
</template>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `label` | `string` | `""` | 标签文字 |
| `hint` | `string` | `""` | 提示。**格式与大小限制写这里** |
| `error` | `string` | `""` | 错误文字 |
| `accept` | `string` | — | 接受的类型，如 `"image/*,.pdf"` |
| `multiple` | `boolean` | `false` | 是否多选 |
| `size` | `"sm" \| "md"` | `"md"` | `sm` 用于嵌在表单里 |
| `disabled` | `boolean` | `false` | 禁用（不响应点击与拖放） |

## ④ 事件与插槽

| 名称 | 类型 | 触发时机 |
|---|---|---|
| `select` | `(files: File[]) => void` | 选完文件或拖入时。不会上传 |

无插槽。

## ⑤ 交互与键盘

- 点击整块区域打开系统文件选择器；也可拖文件进来。
- 拖入时切换 `--over` 视觉态，离开恢复。
- 键盘：整块是 `<label>` 包着隐藏的 `input[type=file]`，可聚焦并 `Enter` 打开选择器。
- 选完会清空 input 的 value，允许连续选同一个文件。

## ⑥ 边界

- **不上传。** 不发请求、不做进度、不重试 —— 这些由 `@select` 里自己实现。
- **不做大小校验。** 只透传 `accept` 给系统选择器；大小限制要在 `select` 里判断并显示错误。
- **不显示文件列表。** 已选文件由你自己渲染，可参考 `.filelist` / `.file` 类。
- **拖拽在部分内嵌浏览器/移动端不可用**，点击始终有效。
- **`accept` 只是建议**，用户可以切成"所有文件"，服务端仍需校验。
