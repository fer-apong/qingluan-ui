# UiCheckboxGroup 多选组

一组选项里选任意多个，`v-model` 绑数组。

## ① 外观

整组共享一个标题，选项可纵向或横向排列。每种形式都配有产出它的代码，
左右并排；窄屏时自动上下堆叠。

### 默认 · 纵向

<!-- demo: checkbox-md -->

```vue
<UiCheckboxGroup v-model="picked" label="品类" :options="categories" />
```

### 横向排列

选项 ≤4 个时横向排更省高度；多了会换行，反而难读。

<!-- demo: checkbox-row -->

```vue
<UiCheckboxGroup v-model="features" label="特性" direction="row" :options="features" />
```

### 必填

<!-- demo: checkbox-required -->

```vue
<UiCheckboxGroup v-model="terms" label="服务条款" required :options="terms" />
```

### 错误态

传 `error` 即在选项下方显示错误行，组带 `aria-invalid="true"`；选项本身不变色。常用于「至少选一个」这类提交校验。

<!-- demo: checkbox-error -->

```vue
<UiCheckboxGroup
  v-model="picked"
  label="品类"
  required
  error="至少选择一个品类"
  :options="categories"
/>
```

### 整组禁用

所有选项都不可点，但已选中的仍显示为选中。

<!-- demo: checkbox-disabled -->

```vue
<UiCheckboxGroup
  v-model="picked"
  label="已锁定"
  disabled
  hint="归档后不可修改"
  :options="categories"
/>
```

### 单项禁用

选项里带 `disabled: true` 的那一项不可点，其余照常。

<!-- demo: checkbox-option-disabled -->

```vue
<UiCheckboxGroup
  v-model="picked"
  label="品类"
  :options="categories"
  hint="「网络设备」暂停供应"
/>
```

```ts
const categories = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "network", label: "网络设备", disabled: true },
  { value: "mouse", label: "键鼠外设" },
];
```

## ② 基础用法

`v-model` 绑一个数组，数组里是选中项的 `value`。空数组表示一个都没选。

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiCheckboxGroup } from "ui-standards";
import type { ChoiceOption } from "ui-standards";

const categories: ChoiceOption[] = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "monitor", label: "显示器" },
  { value: "mouse", label: "键鼠外设" },
];

const picked = ref<(string | number)[]>(["laptop"]);
</script>

<template>
  <UiCheckboxGroup v-model="picked" label="品类" :options="categories" />
</template>
```

**「全选」怎么做。** 组件不提供全选按钮。在外面加一个复选框，`v-model` 绑一个
计算属性：全选时返回全部 `value`，全不选时返回空数组，部分选中时返回已选的。

```ts
const all = computed({
  get: () => picked.value.length === categories.length,
  set: (on: boolean) =>
    (picked.value = on ? categories.map((c) => c.value) : []),
});
```

**返回值顺序。** 数组按用户勾选的先后追加，不按 `options` 的顺序。
需要固定顺序时提交前按 `options` 排一遍。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `(string \| number)[]` | `[]` | 已选值数组（配 `v-model`） |
| `options` | `ChoiceOption[]` | 必填 | 选项列表，每项 `{ value, label, disabled? }` |
| `label` | `string` | `""` | 组标题 |
| `hint` | `string` | `""` | 帮助文字，显示在组下方 |
| `error` | `string` | `""` | 错误文字。非空时显示在选项下方，并给组设 `aria-invalid` |
| `required` | `boolean` | `false` | 标签后显示 `*` |
| `optional` | `boolean` | `false` | 标签后显示「选填」 |
| `direction` | `"column" \| "row"` | `"column"` | 排列方向 |
| `disabled` | `boolean` | `false` | 整组禁用 |
| `name` | `string` | — | 表单字段名，同组共用 |

`ChoiceOption` 的字段：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `value` | `string \| number` | 是 | 选中后进数组的值 |
| `label` | `string` | 是 | 选项文字 |
| `disabled` | `boolean` | 否 | 该项不可选 |

## ④ 事件与插槽

### 事件

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: (string \| number)[])` | 任一选项被勾选或取消时，传出完整的已选数组 |

```vue
<UiCheckboxGroup
  v-model="picked"
  label="品类"
  :options="categories"
  @update:model-value="onChange"
/>
```

```ts
function onChange(value: (string | number)[]) {
  // 每次都是完整数组，不是增量 —— 直接拿来用，不需要自己拼
  console.log("当前已选", value);
}
```

### 插槽

**没有插槽。** 选项由 `options` 决定，不支持在某一项里放图标或说明文字。
需要「选项带说明」的用 `UiCardSelect`（单选、带 desc）；需要横排筛选脉冲用
`UiFilterChips`。

## ⑤ 边界

- **不做全选。** 不渲染全选按钮，见上面「全选怎么做」。
- **不限制最少 / 最多选几个。** 数量限制要自己校验，用 `error` 显示结果。
- **选项不可自定义渲染。** 每项只能是一行文字，放不了图标、徽章或多行说明。
- **不保证返回值顺序。** 按勾选先后追加，需要固定顺序请自己排序。
- **`required` 只画星号。** 它不阻止提交，也不做原生校验。

## ⑥ 交互与键盘

- **点击选项文字或方框**都能切换。
- **`Tab`** 进入组内第一项，**`Space`** 切换当前项，**`↑` `↓`** 在组内移动
  （原生复选框行为，不是 roving tabindex）。每一项都是独立的 Tab 停靠点。
- **读屏**：整组带 `role="group"` 与指向标题的 `aria-labelledby`，进入组时先念组名
  「品类」，再逐项报「已勾选 / 未勾选」。
- **禁用项**不响应点击，也会被 `Tab` 跳过。
- **整组禁用**时所有项都不响应，但已选状态仍然播报。
