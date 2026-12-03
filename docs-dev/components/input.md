# UiInput 单行输入框

带标签、帮助文字、错误提示和清除按钮的完整字段。一个标签就是一个字段。

## ① 外观

三档尺寸与按钮同档等高，外加图标、单位、清除、密码切换、错误、禁用六种形态。
每种形式都配有产出它的代码，左右并排；窄屏时自动上下堆叠。

### 小 · 32px

用于表格内、筛选栏这类空间紧张的地方。

<!-- demo: input-sm -->

```vue
<UiInput v-model="name" size="sm" label="产品名" placeholder="请输入产品名" />
```

### 默认 · 40px

绝大多数场景用这一档，与主按钮等高。

<!-- demo: input-md -->

```vue
<UiInput v-model="name" label="产品名" placeholder="请输入产品名" />
```

### 大 · 48px

登录、注册这类只有一两个字段的页面，大尺寸更容易点中。

<!-- demo: input-lg -->

```vue
<UiInput v-model="name" size="lg" label="产品名" placeholder="请输入产品名" />
```

### 带图标

左侧放一个图标，常用于搜索框。用 `prefix` 插槽。

<!-- demo: input-prefix -->

```vue
<UiInput v-model="keyword" label="搜索" placeholder="搜索产品、编号">
  <template #prefix>
    <UiIcon name="search" :size="16" />
  </template>
</UiInput>
```

### 带单位

右侧显示固定单位，如「件」「元」。用 `suffix` 属性。

<!-- demo: input-suffix -->

```vue
<UiInput v-model="qty" label="数量" suffix="件" placeholder="请输入数量" />
```

### 可清除

有内容时右侧出现清除按钮。用 `clearable` 属性。

<!-- demo: input-clearable -->

```vue
<UiInput v-model="keyword" label="关键字" clearable />
```

### 密码可见切换

`type="password"` 时加 `passwordToggle`，右侧出现眼睛按钮：点击在密文与明文之间
切换，`aria-label` 与 `aria-pressed` 随状态更新。

<!-- demo: input-password -->

```vue
<UiInput
  v-model="password"
  type="password"
  password-toggle
  label="密码"
  placeholder="输入密码"
  autocomplete="current-password"
/>
```

### 错误态

传 `error` 即显示错误行，控件描边变红并带 `aria-invalid="true"`。

<!-- demo: input-error -->

```vue
<UiInput v-model="phone" label="手机号" error="请输入 11 位手机号" />
```

### 禁用

传 `disabled`，控件变灰且不可编辑。

<!-- demo: input-disabled -->

```vue
<UiInput v-model="sku" label="产品编号" disabled hint="系统自动生成" />
```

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
| `passwordToggle` | `boolean` | `false` | 密码可见切换：`type="password"` 时右侧显示眼睛按钮，点击在明文 / 密文间切换 |
| `suffix` | `string` | `""` | 右侧单位，如「件」「元」 |
| `name` | `string` | — | 表单字段名 |
| `autocomplete` | `string` | — | 自动填充提示，如 `"tel"` |
| `inputmode` | `"text" \| "numeric" \| "decimal" \| "tel" \| "email" \| "url" \| "search"` | — | 移动端键盘类型 |
| `maxlength` | `number` | — | 最大字符数 |
| `id` | `string` | 自动生成 | 覆盖自动 id，一般不要传 |

## ④ 事件与插槽

事件与插槽各有一张表，下面分别是它们的写法。

### 事件

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: string)` | 每次输入都触发，不等失焦。清除按钮与 `v-model` 同帧更新 |
| `change` | `(value: string)` | 原生 `change`：失焦或回车后，值确实变了才触发 |
| `clear` | 无 | 点击清除按钮后。此时已经先发出过 `update:modelValue: ""` |

```vue
<UiInput
  v-model="keyword"
  label="关键字"
  clearable
  @change="search"
  @clear="resetPage"
/>
```

`v-model` 已经覆盖了取值场景。需要「用户停下来再查」用 `@change`，
需要「一清空就回到第一页」用 `@clear`：

```vue
<script setup lang="ts">
import { ref } from "vue";

const keyword = ref("");
const page = ref(1);

function search(value: string) {
  page.value = 1;
  console.log("按", value, "搜索");
}

function resetPage() {
  page.value = 1;
}
</script>
```

### 插槽

| 插槽 | 内容 | 位置 |
|---|---|---|
| `prefix` | 任意内容：图标、货币符号、文字 | 控件左侧。有内容时输入框自动加左内边距，图标不接收点击 |

`prefix` 不是「图标位」，是自由内容区 —— 下面三种都能放：

<!-- demo: input-slot -->

```vue
<!-- 图标 -->
<UiInput v-model="keyword" label="搜索" placeholder="搜索产品、编号">
  <template #prefix>
    <UiIcon name="search" :size="16" />
  </template>
</UiInput>

<!-- 货币符号 -->
<UiInput v-model="budget" label="预算" placeholder="0.00">
  <template #prefix>¥</template>
</UiInput>

<!-- 图标 + 组合内容 -->
<UiInput v-model="phone" label="手机号" type="tel" placeholder="请输入手机号">
  <template #prefix>
    <UiIcon name="phone" :size="16" />
  </template>
</UiInput>
```

没有右侧插槽。单位请用 `suffix` 属性（见「① 外观」的「带单位」）——
它与清除按钮争同一块空间，做成插槽会出现两者叠在一起的情况。

## ⑤ 边界

- **不做格式化。** 不帮你加千分位、不限制小数位、不做手机号分段。
  需要时在 `@update:modelValue` 里处理，或改用表单库。
- **右侧空间只放两件东西。** 清除与眼睛按钮可并存（清除左移一档）；
  `suffix` 与 `clearable` 同传时只保留清除按钮，与 `passwordToggle` 同传时
  只保留眼睛按钮——单位是被动文字，永远最先让位。
- **眼睛只对密码框生效。** `passwordToggle` 配 `type="password"` 才渲染按钮；
  其他 type 传了不生效。切换是组件内部状态，不可控、无事件。
- **`type="number"` 不隐藏原生上下箭头。** 需要步进器请用 `UiStepper`。
- **不显示字符计数。** 单行输入框通常不需要；多行用 `UiTextarea`，它带计数。

## ⑥ 交互与键盘

- 键盘行为全部来自原生 `<input>`，组件不拦截。
- 清除按钮是 `type="button"`，在表单里不会触发提交；带 `aria-label="清除"`。
- 眼睛按钮同样是 `type="button"`，不触发提交；`aria-label` 在「显示密码 /
  隐藏密码」间切换并带 `aria-pressed`，Tab 顺序位于输入框之后、清除按钮同侧。
- 有 `prefix` 时控件左侧内边距加大，图标不接收点击（`pointer-events: none`），
  点击图标会落在输入框上。
- 读屏：标签通过 `for`/`id` 关联；错误与帮助文字都进 `aria-describedby`；
  有错误时 `aria-invalid="true"`。
