# UiRadioGroup 单选组

一组选项里选一个，`v-model` 绑单个值。

## ① 外观

整组共享一个标题，选项可纵向或横向排列。每种形式都配有产出它的代码，
左右并排；窄屏时自动上下堆叠。

### 默认 · 纵向

<!-- demo: radio-md -->

```vue
<UiRadioGroup v-model="picked" label="方案" :options="plans" />
```

### 横向排列

选项 ≤4 个时横向排更省高度。

<!-- demo: radio-row -->

```vue
<UiRadioGroup v-model="picked" label="配送方式" direction="row" :options="delivery" />
```

### 必填

<!-- demo: radio-required -->

```vue
<UiRadioGroup v-model="picked" label="付款方式" required :options="payments" />
```

### 错误态

传 `error` 即在选项下方显示错误行，组带 `aria-invalid="true"`；选项本身不变色。常用于「必须选一个」的提交校验。

<!-- demo: radio-error -->

```vue
<UiRadioGroup
  v-model="picked"
  label="方案"
  required
  error="请选择一个方案"
  :options="plans"
/>
```

### 整组禁用

<!-- demo: radio-disabled -->

```vue
<UiRadioGroup
  v-model="picked"
  label="已锁定"
  disabled
  hint="提交后不可更改"
  :options="plans"
/>
```

### 单项禁用

选项里带 `disabled: true` 的那一项不可点，其余照常。

<!-- demo: radio-option-disabled -->

```vue
<UiRadioGroup
  v-model="picked"
  label="方案"
  :options="plans"
  hint="「定制方案」需单独联系"
/>
```

```ts
const plans = [
  { value: "basic", label: "基础方案" },
  { value: "pro", label: "标准方案" },
  { value: "custom", label: "定制方案", disabled: true },
];
```

## ② 基础用法

`v-model` 绑单个 `string | number`，是选中项的 `value`。空串表示一个都没选。

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiRadioGroup } from "ui-standards";
import type { RadioOption } from "ui-standards";

const plans: RadioOption[] = [
  { value: "basic", label: "基础方案" },
  { value: "pro", label: "标准方案" },
  { value: "custom", label: "定制方案" },
];

const picked = ref<string | number>("basic");
</script>

<template>
  <UiRadioGroup v-model="picked" label="方案" :options="plans" />
</template>
```

**想默认不选。** 把初始值设成 `""`。单选组没有占位文字 —— 一个都没选时就是全部未选中。

**和 `UiSegmented` 怎么选。** 两者都是互斥选择。分段控件更紧凑、视觉上像一组开关，
适合「换个视图」这类即时切换；单选组逐项带标题，适合表单里的必选项。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `string \| number` | `""` | 当前选中值（配 `v-model`） |
| `options` | `RadioOption[]` | 必填 | 选项列表，每项 `{ value, label, disabled? }` |
| `label` | `string` | `""` | 组标题 |
| `hint` | `string` | `""` | 帮助文字，显示在组下方 |
| `error` | `string` | `""` | 错误文字。非空时显示在选项下方，并给组设 `aria-invalid` |
| `required` | `boolean` | `false` | 标签后显示 `*` |
| `optional` | `boolean` | `false` | 标签后显示「选填」 |
| `direction` | `"column" \| "row"` | `"column"` | 排列方向 |
| `disabled` | `boolean` | `false` | 整组禁用 |
| `name` | `string` | 自动生成 | 表单字段名。不传时组件自己造一个，保证同组互斥 |

`RadioOption` 的字段：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `value` | `string \| number` | 是 | 选中后写进 `v-model` 的值 |
| `label` | `string` | 是 | 选项文字 |
| `disabled` | `boolean` | 否 | 该项不可选 |

## ④ 事件与插槽

### 事件

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: string \| number)` | 选中某一项时 |

```vue
<UiRadioGroup v-model="picked" label="方案" :options="plans" @update:model-value="onChange" />
```

```ts
function onChange(value: string | number) {
  // 单选没有「取消选中」—— 点了就是选中，不会再变回空
  console.log("选了", value);
}
```

### 插槽

**没有插槽。** 选项由 `options` 决定，不支持在某一项里放图标或说明文字。
需要「选项带说明」的用 `UiCardSelect`（带 desc 的卡片式单选）。

## ⑤ 边界

- **单选没有「取消选中」。** 点已选中的项不会变回未选状态。要允许清空，
  在外面加一个「清除」按钮，把 `v-model` 设回 `""`。
- **不保证至少选一个。** `required` 只画星号，初始值为空时仍然可以一个都不选就提交
  —— 校验要自己做。
- **选项不可自定义渲染。** 每项只能是一行文字。
- **不会自动选中第一项。** 初始值由你给的 `modelValue` 决定，空就是全空。

## ⑥ 交互与键盘

- **点击选项文字或圆点**都能选中。
- **`Tab`** 进入组内，**`↑` `↓`** 在同组内移动并同步选中（这是单选组的键盘约定：
  移动焦点即改变选择）。**`Space`** 也能选中当前项。
- **读屏**：整组带 `role="radiogroup"` 与指向标题的 `aria-labelledby`；进入组时先念
  组名，再报「单选按钮，已选中 / 未选中」。
- **同组互斥靠共享的 `name`**，不传时组件自动生成一个，不需要你操心。
- **禁用项**不响应点击，也会被 `↑` `↓` 跳过。
