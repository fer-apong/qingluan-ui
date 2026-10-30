# UiUpload 文件上传

只管「选文件」这一步：拖拽、点击、按 `accept` 过滤。上传本身不在这里。

## ① 外观

两种尺寸、两种选择数量，外加图片限定、错误与禁用。每种形式都配有产出它的
代码，左右并排；窄屏时自动上下堆叠。

### 默认

图标 + 「拖拽文件到此处，或点击选择」+ 提示文字。虚线框越大越好拖。

<!-- demo: upload-md -->

```vue
<UiUpload
  label="资质证明"
  hint="支持 PDF、JPG、PNG，单个不超过 10 MB"
  accept=".pdf,.jpg,.png"
/>
```

### 小尺寸

去掉图标、压成一条横栏，用于塞进已经有多个字段的表单。

<!-- demo: upload-sm -->

```vue
<UiUpload
  label="上传资质"
  hint="PDF，不超过 5 MB"
  size="sm"
  accept=".pdf"
/>
```

### 单选

默认就是单选：一次只取一个文件，`accept` 之外的文件在选择器里不可选。

<!-- demo: upload-single -->

```vue
<UiUpload label="营业执照" hint="单个文件" accept=".pdf,.jpg" />
```

### 多选

传 `multiple`，系统选择器允许框选多个文件，一次 `select` 全部交出。

<!-- demo: upload-multiple -->

```vue
<UiUpload
  label="附件"
  hint="可一次选多个文件"
  multiple
  accept=".pdf,.png"
/>
```

### 限定图片

`accept="image/*"` 让选择器只列图片，常用于产品图、头像。

<!-- demo: upload-image -->

```vue
<UiUpload
  label="产品图"
  hint="JPG / PNG，建议 1200×800"
  accept="image/*"
/>
```

### 错误态

传 `error` 即在虚线框下方显示错误行，边框变红。

<!-- demo: upload-error -->

```vue
<UiUpload label="资质证明" error="文件超过 10 MB，请压缩后重试" />
```

### 禁用

传 `disabled`，整块变灰，点击与拖放都不响应。

<!-- demo: upload-disabled -->

```vue
<UiUpload label="已锁定" hint="当前不可上传" disabled />
```

## ② 基础用法

组件只把选中的 `File[]` 交出来，发请求自己写：

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiUpload } from "ui-standards";

const error = ref("");

async function onSelect(files: File[]) {
  const tooBig = files.find((file) => file.size > 10 * 1024 * 1024);
  if (tooBig) {
    error.value = "文件超过 10 MB，请压缩后重试";
    return;
  }
  error.value = "";

  const body = new FormData();
  files.forEach((file) => body.append("files", file));
  await fetch("/api/upload", { method: "POST", body });
}
</script>

<template>
  <UiUpload
    label="资质证明"
    hint="支持 PDF、JPG、PNG，单个不超过 10 MB"
    accept=".pdf,.jpg,.png"
    :error="error"
    @select="onSelect"
  />
</template>
```

**大小与格式的提示写在 `hint` 里。** 选完才提示「超过 10 MB」，用户白等一场；
写进 `hint` 是在打开选择器之前就说清楚。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `label` | `string` | `""` | 标签文字 |
| `hint` | `string` | `""` | 提示文字，显示在虚线框内。**格式与大小限制写这里** |
| `error` | `string` | `""` | 错误文字。非空时虚线框标红 |
| `accept` | `string` | — | 接受的类型，如 `"image/*"`、`".pdf,.jpg"` |
| `multiple` | `boolean` | `false` | 允许一次选多个文件 |
| `size` | `"sm" \| "md"` | `"md"` | `md` 带图标的大块；`sm` 是嵌在表单里的一条横栏 |
| `disabled` | `boolean` | `false` | 禁用。不响应点击与拖放，`input` 也置灰 |

## ④ 事件与插槽

### 事件

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `select` | `(files: File[])` | 用户选完文件或拖入后。多选时一次性给出全部文件；取消选择不发事件 |

```vue
<UiUpload
  label="附件"
  hint="PDF，不超过 5 MB"
  multiple
  accept=".pdf"
  @select="upload"
/>
```

```ts
async function upload(files: File[]) {
  const body = new FormData();
  files.forEach((file) => body.append("files", file));
  await fetch("/api/upload", { method: "POST", body });
}
```

组件不区分「点击选择」和「拖入」—— 两条路径都只发这一个事件，处理逻辑写一次。

### 插槽

**没有插槽。** 框内的图标、主文案、提示文字都是固定的，`hint` 是唯一的自定义
文字位。需要缩略图预览、已选文件列表、删除按钮时，在组件下方自己渲染即可 ——
组件已经把 `File[]` 交给了 `@select`，不必再往框里塞东西。

## ⑤ 边界

- **不上传。** 不发请求、不做进度、不重试、不切片，这些全在 `@select` 里自己
  实现。组件不内置请求逻辑，否则就绑定了后端的接口形态。
- **不做大小校验。** `accept` 只透传给系统选择器，用户仍可切成「所有文件」；
  大小与格式必须在 `select` 里再判一次，服务端还要判第三次。
- **不显示文件列表。** 已选文件由你自己渲染。需要列表样式可参考文档站的
  `.filelist` / `.file` 类。
- **没有 `required` / `optional` 属性。** 与其他表单控件不同，上传区的标签不带
  `*` 或「选填」标记，必填提示写进 `hint`。
- **拖拽在部分内嵌浏览器与移动端不可用**，点击始终有效。

## ⑥ 交互与键盘

- 点击整块虚线区域打开系统文件选择器；也可以把文件直接拖进来。
- 拖入悬停时虚线变实线、底色变浅，离开或松手即恢复。
- 键盘：整块是包着隐藏 `input[type=file]` 的 `<label>`，可聚焦，`Enter` 打开
  选择器。
- 选择完会清空 `input` 的 value，因此可以连续选同一个文件 —— 否则第二次
  `change` 不触发。
- 读屏：`input` 嵌在 `<label>` 内，标签文字会被播报；`hint` 与 `error` 目前不进
  `aria-describedby`，限制条件依赖 `accept` 与视觉提示传达。
