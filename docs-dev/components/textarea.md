# UiTextarea 多行文本

带标签、字数计数、错误提示的多行输入。高度由行数决定，不跟按钮尺寸档走。

## ① 外观

行数用 `rows` 控制，字数计数随 `maxlength` 自动出现。每种形式都配有产出它的代码，
左右并排；窄屏时自动上下堆叠。

### 默认 · 4 行

绝大多数场景用这一档，右下角可上下拖拽调整高度。

<!-- demo: textarea-md -->

```vue
<UiTextarea
  v-model="content"
  label="咨询内容"
  placeholder="请描述您的需求"
/>
```

### 少行数 · 2 行

用于「一两句话」的短备注，比单行输入框能多写一点、又不像 4 行那样占地方。

<!-- demo: textarea-rows-2 -->

```vue
<UiTextarea v-model="brief" label="简短说明" :rows="2" placeholder="一两句话即可" />
```

### 多行数 · 8 行

需要写背景、目标、约束这类成段内容时，一次给出足够的高度。

<!-- demo: textarea-rows-8 -->

```vue
<UiTextarea
  v-model="detail"
  label="详细描述"
  :rows="8"
  placeholder="可以把背景、目标、约束都写在这里"
/>
```

### 带字数限制

传 `maxlength` 即显示「已填写 12 / 200」，并在输入时实时更新。

<!-- demo: textarea-maxlength -->

```vue
<UiTextarea
  v-model="note"
  label="备注"
  :maxlength="200"
  hint="选填，最多 200 字"
/>
```

### 只显示计数，不限制

传 `show-count` 而不传 `maxlength` 时，显示「已填写 12 字符」—— 只是告诉用户
写了多少，不做上限。

<!-- demo: textarea-count -->

```vue
<UiTextarea v-model="feedback" label="反馈" show-count hint="不限制字数" />
```

### 错误态

传 `error` 即显示错误行，控件描边变红并带 `aria-invalid="true"`。

<!-- demo: textarea-error -->

```vue
<UiTextarea
  v-model="message"
  label="留言"
  required
  error="内容不能为空"
  placeholder="请描述您的需求"
/>
```

### 禁用

传 `disabled`，控件变灰、不可编辑，也不可拖拽调整高度。

<!-- demo: textarea-disabled -->

```vue
<UiTextarea
  v-model="opinion"
  label="处理意见"
  disabled
  hint="归档后不可修改"
/>
```

### 只读

传 `readonly`：内容不能改，但可以选中复制、可以滚动查看长文。

<!-- demo: textarea-readonly -->

```vue
<UiTextarea
  v-model="summary"
  label="合同摘要"
  readonly
  hint="只读，可选中复制"
/>
```

## ② 基础用法

数据流向与 `UiInput` 一致：`v-model` 双向绑定文本，`label` / `hint` 是静态文案，
`error` 由你自己的校验函数算出 —— 组件不判断对错，只负责显示。

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiTextarea } from "ui-standards";

const note = ref("");
const error = ref("");

function validate() {
  error.value = note.value.trim() ? "" : "内容不能为空";
}
</script>

<template>
  <UiTextarea
    v-model="note"
    label="备注"
    :rows="4"
    :maxlength="200"
    hint="选填，最多 200 字"
    :error="error"
    @blur="validate"
  />
</template>
```

**计数怎么来的。** 传了 `maxlength` 就自动显示计数，不传就不显示。要在没有上限时
也显示「写了多少字」，加 `show-count`；反过来想用 `maxlength` 限制长度但不显示计数，
传 `:show-count="false"`。

**行数怎么定。** `rows` 是初始可见行数，默认 4。控件右下角允许上下拖拽，
用户调整后以拖拽结果为准。多行控件的「尺寸」就是行数，所以没有 `size` 属性。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `string` | `""` | 文本内容（配 `v-model`） |
| `label` | `string` | `""` | 标签文字 |
| `hint` | `string` | `""` | 帮助文字，显示在控件下方 |
| `error` | `string` | `""` | 错误文字。非空时控件标红并设 `aria-invalid` |
| `required` | `boolean` | `false` | 标签后显示 `*` |
| `optional` | `boolean` | `false` | 标签后显示「选填」 |
| `placeholder` | `string` | `""` | 占位文字 |
| `rows` | `number` | `4` | 初始可见行数 |
| `maxlength` | `number` | — | 最大字符数。**设了它默认显示计数** |
| `showCount` | `boolean` | 跟随 `maxlength` | 强制显示 / 隐藏计数 |
| `disabled` | `boolean` | `false` | 禁用 |
| `readonly` | `boolean` | `false` | 只读 |
| `name` | `string` | — | 表单字段名 |
| `id` | `string` | 自动生成 | 覆盖自动 id，一般不要传 |

## ④ 事件与插槽

### 事件

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: string)` | 每次输入都触发，不等失焦。计数与 `v-model` 同帧更新 |

只有一个事件，`v-model` 已经覆盖取值场景。需要「用户停下来再做点什么」时，
监听原生 `@blur` 或 `@change`（它们会透传到内部 `<textarea>`）：

```vue
<UiTextarea
  v-model="note"
  label="备注"
  :rows="4"
  @blur="validate"
  @change="saveDraft"
/>
```

```ts
function saveDraft(value: string) {
  // 失焦或回车后、值确实变了才会走到这里
  localStorage.setItem("draft-note", value);
}
```

### 插槽

**没有插槽。** 中间那块整片都是可编辑区域，没有任何能放额外内容的位置 ——
不像单行输入框左侧有 `prefix`。需要在文本域旁边放按钮或额外计数器时，
由外层容器排布。

## ⑤ 边界

- **不做富文本。** 纯文本，不解析 Markdown 也不解析 HTML。需要格式化请换富文本编辑器。
- **不做自动增高。** 高度只由 `rows` 与手动拖拽决定，输入变长不会自动撑开 ——
  内容超出后在框内滚动，避免长文本把整页往下推。
- **计数不阻止输入。** 到 `maxlength` 时由浏览器截断，组件不额外提示，也不阻止粘贴。
- **不支持横向拖拽。** 只能上下调整高度。允许横向拖拽会把旁边的字段挤走。
- **没有 `size` 属性。** 多行控件的「尺寸」就是行数，没有 32 / 40 / 48 这三档。
- **不做输入格式化。** 不帮你处理缩进、不限制行数、不做敏感词过滤。

## ⑥ 交互与键盘

- **高度可拖拽。** 右下角上下拖动调整高度（`resize: vertical`），调整结果在本次
  会话内保留。
- **键盘行为来自原生 `<textarea>`**，组件不拦截：`Enter` 换行、`Tab` 离开、
  `Shift + Tab` 回到上一个控件。
- **计数用等宽数字。** 数字变化时宽度不抖，右侧的「/ 200」不会左右跳。
- **点标签聚焦控件。** 标签的 `for` 与控件的 `id` 已经接好。
- **读屏**：标签名 →「多行文本」→ 帮助 / 错误文字 → 是否必填。有错误时控件带
  `aria-invalid="true"`，错误文字通过 `aria-describedby` 一并播报。
- **禁用与只读的区别**：禁用不能聚焦、不能选中复制；只读可以聚焦、可以复制，
  只是内容改不了。
