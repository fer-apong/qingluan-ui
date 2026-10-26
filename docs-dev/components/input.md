# UiInput 单行输入框

带标签、帮助文字、错误提示和清除按钮的完整字段。一个标签就是一个字段。

## ① 外观

见文档站「表单与交互」页 02 节。三档尺寸：32 / 40 / 48，与按钮同档等高。

<!-- demo: input -->

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiInput } from "ui-standards";

const name = ref("");
</script>

<template>
  <UiInput v-model="name" label="联系人姓名" placeholder="请输入姓名" />
</template>
```

带校验与帮助文字：

```vue
<UiInput
  v-model="phone"
  label="手机号"
  type="tel"
  inputmode="tel"
  required
  hint="用于接收订单通知，不会对外公开"
  :error="phoneError"
/>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `string \| number` | `""` | 输入值（配 `v-model`） |
| `label` | `string` | `""` | 标签文字 |
| `hint` | `string` | `""` | 帮助文字，显示在下方 |
| `error` | `string` | `""` | 错误文字。非空时控件标红并设 `aria-invalid` |
| `required` | `boolean` | `false` | 标签后显示 `*` |
| `optional` | `boolean` | `false` | 标签后显示「选填」 |
| `type` | `"text" \| "email" \| "tel" \| "password" \| "search" \| "url" \| "number"` | `"text"` | 原生 type |
| `placeholder` | `string` | `""` | 占位文字 |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 32 / 40 / 48px |
| `disabled` | `boolean` | `false` | 禁用 |
| `readonly` | `boolean` | `false` | 只读 |
| `clearable` | `boolean` | `false` | 有内容时显示清除按钮 |
| `suffix` | `string` | `""` | 右侧单位，如「件」「元」 |
| `name` | `string` | — | 表单字段名 |
| `autocomplete` | `string` | — | 自动填充提示，如 `"tel"` |
| `inputmode` | `"text" \| "numeric" \| "decimal" \| "tel" \| "email" \| "url" \| "search"` | — | 移动端键盘类型 |
| `maxlength` | `number` | — | 最大字符数 |
| `id` | `string` | 自动生成 | 覆盖自动 id，一般不要传 |

## ④ 事件与插槽

| 名称 | 类型 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: string) => void` | 每次输入（不是失焦才触发），保证清除按钮与计数同帧 |
| `change` | `(value: string) => void` | 原生 `change`：失焦或回车后 |
| `clear` | `() => void` | 点击清除按钮后。同时已发出 `update:modelValue: ""` |

**插槽**：`prefix`，放左侧图标（搜索、手机等）。

## ⑤ 交互与键盘

- 键盘行为全部来自原生 `<input>`，组件不拦截。
- 清除按钮是 `type="button"`，在表单里不会触发提交；带 `aria-label="清除"`。
- 有 `prefix` 时控件左侧内边距加大，图标不接收点击（`pointer-events: none`），
  点击图标会落在输入框上。
- 读屏：标签通过 `for`/`id` 关联；错误与帮助文字都进 `aria-describedby`；
  有错误时 `aria-invalid="true"`。

## ⑥ 边界

- **不做格式化。** 不帮你加千分位、不限制小数位、不做手机号分段。
  需要时在 `@update:modelValue` 里处理，或改用表单库。
- **`clearable` 与 `suffix` 同时传时只保留清除按钮。** 两者都占右侧同一块空间，
  单位会被挤掉。
- **`type="number"` 不隐藏原生上下箭头。** 需要步进器请用 `UiStepper`。
- **不内置密码可见性切换。** `type="password"` 就是普通密码框，切换按钮自己加。
- **不显示字符计数。** 单行输入框通常不需要；多行用 `UiTextarea`，它带计数。
