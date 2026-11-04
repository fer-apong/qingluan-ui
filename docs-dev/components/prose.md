# UiProse 长文排版

给一段已有的 HTML 套上文章排版规则。**规则本身见「基础 → 排版」**，
这个组件只是一层薄壳。

## ① 外观

容器内部按文章排版：标题阶梯、段落间距、列表缩进、引用、代码块、表格、
提示块。全部规则一次生效，页面里不需要逐条写。

<!-- demo: prose -->

```vue
<UiProse>
  <h2>快速开始</h2>
  <p>正文段落。</p>
  <ul>
    <li>列表项一</li>
    <li>列表项二</li>
  </ul>
</UiProse>
```

`narrow` 控制行长：默认 `true`（最宽 720px，中文约 40 字一行），
需要并排图表或宽表格时传 `false`。

## ② 基础用法

```vue
<script setup lang="ts">
import { UiProse } from "ui-standards";
</script>

<template>
  <UiProse>
    <h2>快速开始</h2>
    <p>正文段落。</p>
    <ul>
      <li>列表项</li>
    </ul>
  </UiProse>
</template>
```

只用样式的项目不需要这个组件，直接写类名：

```html
<div class="prose">…</div>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `narrow` | `boolean` | `true` | 最宽 720px；`false` 时不限宽 |
| `highlight` | `boolean` | `true` | 给 `pre > code.language-xxx` 上色。已自行高亮的代码块会被跳过 |

**只有这两个开关。** 字号、间距、元素样式都由 `prose.css` 按元素名定义，
不通过 props 暴露 —— 那些是排版规则，不是实例配置。

**只用 CSS 时高亮不生效** —— 它需要挂载后操作 DOM。纯 CSS 项目请自行接
highlight.js（见「基础 → 排版」07 节）。

## ④ 事件与插槽

默认插槽：任意富文本内容。无事件。

## ⑤ 边界

- **不是富文本编辑器。** 只负责已有 HTML 的排版，不解析 Markdown、
  不生成目录、不处理锚点。
- **内置高亮只认五种语言**（html / css / js·ts / shell / json）。更多语言用
  `:highlight="false"` 关掉内部着色，自己接 highlight.js。
- **纯 CSS 用法没有高亮。** `.prose` 类只提供排版，着色依赖组件的挂载钩子。
- **不做容器居中。** `narrow` 只给最大宽度；居中由外层 `.container` 负责。
  直接放进满宽区块时，它是左对齐的窄栏。
- **不要在 `.prose` 里放应用布局。** 栅格、卡片组、表单有自己的间距体系，
  塞进来会同时受两套规则约束，行宽约束还会让布局变形。
- **不裁切表格与代码。** 超宽内容由外层加 `.u-scroll-x` 或
  `overflow-x: auto`。

## ⑥ 交互与键盘

- 不接管交互：内部元素保持原生行为（链接跳转、表单提交都由内容自己决定）。
- 读屏：容器是普通 `<div>`，不产生额外语义；标题层级来自你写的标签本身。
