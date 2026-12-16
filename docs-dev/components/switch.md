# UiSwitch 开关

二值状态，改动立即生效，不需要点保存。

## ① 外观

标签在开关**右侧** —— 它说明的是「这个开关控制什么」，读起来像一句陈述。
每种形式都配有产出它的代码，左右并排；窄屏时自动上下堆叠。

### 开启

<!-- demo: switch-md -->

```vue
<UiSwitch v-model="notify" label="接收订单通知" />
```

### 关闭

<!-- demo: switch-off -->

```vue
<UiSwitch v-model="publish" label="公开联系方式" />
```

### 小号 · 28px

用于表格行内、列表项这类紧凑位置。

<!-- demo: switch-sm -->

```vue
<UiSwitch v-model="compact" label="紧凑模式" size="sm" />
```

### 错误态

开关本身没有「非法值」，但表单提交失败时仍需要指出这一项 —— 传 `error` 显示错误行。

<!-- demo: switch-error -->

```vue
<UiSwitch v-model="agreed" label="必须同意" error="需要同意后才能继续" />
```

### 禁用 · 关闭

<!-- demo: switch-disabled-off -->

```vue
<UiSwitch v-model="locked" label="已锁定" disabled />
```

### 禁用 · 开启

表示「当前已开启且不允许改」，比如由更高权限设定的开关。

<!-- demo: switch-disabled-on -->

```vue
<UiSwitch v-model="forced" label="强制开启" disabled />
```

## ② 基础用法

`v-model` 绑一个 `boolean`：`true` 是开、`false` 是关。

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiSwitch } from "ui-standards";

const notify = ref(true);
</script>

<template>
  <UiSwitch v-model="notify" label="接收订单通知" />
</template>
```

**开关和复选框怎么选。** 开关是「立即生效」，改动就等于提交，适合设置项；
复选框是「待提交」，勾完还要点保存，适合表单。混用会让用户不确定改动什么时候生效。

**`label` 怎么写。** 只写控制对象（「接收订单通知」），不要写成问句
（「是否接收订单通知？」）—— 开关本身已经表达了「开 / 关」。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `boolean` | `false` | 是否开启（配 `v-model`） |
| `label` | `string` | `""` | 开关右侧的文字 |
| `hint` | `string` | `""` | 帮助文字，显示在开关下方 |
| `error` | `string` | `""` | 错误文字。非空时标红并设 `aria-invalid` |
| `size` | `"sm" \| "md"` | `"md"` | 小号 28px / 默认 32px（轨道宽，v3.12 定标对齐 shadcn） |
| `disabled` | `boolean` | `false` | 禁用 |
| `name` | `string` | — | 表单字段名 |

## ④ 事件与插槽

### 事件

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: boolean)` | 点击开关、或键盘切换时 |
| `change` | `(value: boolean)` | 与上一个同一时刻发出 |

```vue
<UiSwitch v-model="notify" label="接收订单通知" @change="savePref" />
```

```ts
function savePref(value: boolean) {
  // 每次拨动都会走到这里，可以直接发请求 —— 开关是「立即生效」的语义
  localStorage.setItem("notify", String(value));
}
```

### 插槽

**标签可以用默认插槽替换**，用于在文字旁放图标或补充说明：

```vue
<UiSwitch v-model="notify">
  <UiIcon name="bell" :size="16" /> 接收订单通知
</UiSwitch>
```

除默认插槽外没有其他插槽，也没有替换开关本体的入口。

## ⑤ 边界

- **没有「不确定」状态。** 只有开 / 关两态。需要三态（如「部分选中」）请用
  `UiCheckboxGroup` 自己组合。
- **不做二次确认。** 拨动即生效。危险操作（如「关闭全部通知」）要么在 `error`
  里说清后果，要么改成复选框 + 保存按钮。
- **开关本体不可替换。** 尺寸只有 `sm` / `md` 两档，颜色跟随品牌色，不提供自定义。
- **点 `hint` 与 `error` 不切换。** 只有开关本身与 `label` 文字在同一个 `<label>` 里；
  提示文字在外面，点它没有反应。

## ⑥ 交互与键盘

- **点击开关或其右侧文字**都能切换。
- **`Space`** 切换；`Tab` 聚焦、`Shift + Tab` 离开。焦点环在开关轨道外圈。
- **读屏**播报为「开关」而不是「复选框」—— 组件用了 `role="switch"`。
- **关闭态也会被念出**，不会因为视觉上是灰的就被跳过。
- **禁用态**不可聚焦，Tab 会跳过；`disabled` 时不会触发 `change`。
