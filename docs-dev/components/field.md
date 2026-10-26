# UiField 字段容器

把「标签 → 控件 → 错误 / 帮助文字」这套结构连同无障碍连线一次性接好。

## ① 外观

无独立外观 —— 它只负责排版与语义。外观由里面的控件决定。
效果见文档站「表单与交互」页 01 节。

<!-- demo: field-structure -->

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiField } from "ui-standards";

const phone = ref("");
</script>

<template>
  <UiField label="手机号" required hint="不会对外公开" :error="phone ? '' : '请填写手机号'">
    <template #default="{ id, describedBy, invalid }">
      <input
        :id="id"
        v-model="phone"
        class="input"
        type="tel"
        :aria-describedby="describedBy"
        :aria-invalid="invalid"
      >
    </template>
  </UiField>
</template>
```

> 常规字段不必这样写。`UiInput` / `UiTextarea` / `UiSelect` / `UiStepper`
> 内部已经用了 `UiField`。只有当你有自绘控件（滑块、日期、级联）需要接入
> 同一套语义时才直接用 `UiField`。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `label` | `string` | `""` | 标签文字。不传且无 `label` 插槽时不渲染标签行 |
| `hint` | `string` | `""` | 帮助文字，显示在控件下方 |
| `error` | `string` | `""` | 错误文字。有值时控件应标红，插槽的 `invalid` 变为 `true` |
| `required` | `boolean` | `false` | 标签后出现 `*` |
| `optional` | `boolean` | `false` | 标签后出现「选填」 |
| `disabled` | `boolean` | `false` | 透传给控件，插槽的 `disabled` 同步 |
| `id` | `string` | 自动生成 | 覆盖自动 id。一般不要传 |

## ④ 事件与插槽

**插槽**：默认插槽，作用域参数四个：

| 参数 | 类型 | 用途 |
|---|---|---|
| `id` | `string` | 绑到控件上；标签的 `for` 已指向它 |
| `describedBy` | `string \| undefined` | 绑到 `aria-describedby`（已含错误与帮助的 id） |
| `invalid` | `true \| undefined` | 绑到 `aria-invalid`。无错误时为 `undefined`，属性不会出现 |
| `disabled` | `boolean` | 绑到控件的 `disabled` |

**具名插槽**：`label`，用于在标签里放图标或额外标记。

组件不发出任何事件。

## ⑤ 交互与键盘

- 点击标签聚焦控件（`for` ↔ `id` 已接好）。
- 焦点、键盘行为由内部控件决定，`UiField` 不拦截事件。
- 读屏：错误与帮助文字都挂在 `aria-describedby` 上，控件聚焦时一并播报；
  有错误时控件带 `aria-invalid="true"`。
- `required` 只加星号与视觉标记，**不设置原生 `required` 属性** ——
  需要浏览器原生校验时，自己给控件加 `required`。

## ⑥ 边界

- **不做校验。** 只显示你传入的 `error` 文字，判断对错由你负责。
- **不生成 `aria-errormessage`。** 用的是 `aria-describedby`（兼容面更广），
  代价是错误提示会被当作"描述"播报，而不是专门的错误通道。
- **不处理多控件联动。** 一个 `UiField` 对一个控件。日期区间这类两输入框的
  场景，用 `role="group"` 自己包，或给每个输入单独 `aria-label`。
- **不渲染 `<fieldset>` / `<legend>`。** 复选框组、单选组用
  `UiCheckboxGroup` / `UiRadioGroup`，它们用的是 `role="group"` +
  `aria-labelledby`。
