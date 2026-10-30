# UiFilterChips 行内筛选胶囊

筛选栏用的多选胶囊，一排十几个也不占半行。

## ① 外观

高度固定 32px，选中态整块填色、不画勾。每种形式都配有产出它的代码，
左右并排；窄屏时自动上下堆叠。

### 默认

<!-- demo: chips-md -->

```vue
<UiFilterChips v-model="picked" label="品类筛选" :options="categories" />
```

### 必填

<!-- demo: chips-required -->

```vue
<UiFilterChips v-model="picked" label="筛选条件" required :options="categories" />
```

### 错误态

<!-- demo: chips-error -->

```vue
<UiFilterChips
  v-model="picked"
  label="品类筛选"
  required
  error="至少选择一个品类"
  :options="categories"
/>
```

### 整组禁用

<!-- demo: chips-disabled -->

```vue
<UiFilterChips
  v-model="picked"
  label="品类筛选"
  disabled
  hint="当前无筛选权限"
  :options="categories"
/>
```

### 单项禁用

`options` 里某一项传 `disabled: true`，那颗胶囊整体降到 45% 不透明度、光标变成
禁止符，其余照常。

<!-- demo: chips-option-disabled -->

```vue
<UiFilterChips
  v-model="picked"
  label="品类筛选"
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

`v-model` 绑数组，和 `UiCheckboxGroup` 一样；区别只在视觉形态与占用高度。

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiFilterChips } from "ui-standards";
import type { ChipOption } from "ui-standards";

const categories: ChipOption[] = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "monitor", label: "显示器" },
  { value: "mouse", label: "键鼠外设" },
  { value: "disk", label: "存储设备" },
];

const picked = ref<(string | number)[]>(["laptop"]);
</script>

<template>
  <UiFilterChips v-model="picked" label="品类筛选" :options="categories" />
</template>
```

**和 `UiCheckboxGroup` 怎么选。** 胶囊横排、更紧凑、不画勾，适合筛选栏；
复选框组纵向、带方框勾选，适合表单。两者 `v-model` 都是数组，换组件不用改数据。

**和 `UiSegmented` 怎么选。** 分段控件单选且必须有值；胶囊多选、可以全不选。
筛选栏要「多选条件」就用胶囊。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `(string \| number)[]` | `[]` | 已选值数组（配 `v-model`） |
| `options` | `ChipOption[]` | 必填 | 每项 `{ value, label, disabled? }` |
| `label` | `string` | `""` | 组标题。视觉上不显示，但读屏会播报 |
| `hint` | `string` | `""` | 帮助文字，显示在胶囊下方 |
| `error` | `string` | `""` | 错误文字。非空时显示在胶囊下方，并给组设 `aria-invalid` |
| `required` | `boolean` | `false` | 标签后显示 `*` |
| `optional` | `boolean` | `false` | 标签后显示「选填」 |
| `disabled` | `boolean` | `false` | 整组禁用 |

`ChipOption` 的字段：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `value` | `string \| number` | 是 | 选中后进数组的值 |
| `label` | `string` | 是 | 胶囊上的文字 |
| `disabled` | `boolean` | 否 | 该项不可点 |

## ④ 事件与插槽

### 事件

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: (string \| number)[])` | 任一胶囊被选中或取消时，传出完整的已选数组 |

```vue
<UiFilterChips
  v-model="picked"
  label="品类筛选"
  :options="categories"
  @update:model-value="filter"
/>
```

```ts
function filter(value: (string | number)[]) {
  // 每次都是完整数组；空数组表示「不限」
  console.log("筛选条件", value);
}
```

### 插槽

**没有插槽。** 胶囊内容只有 `label` 文字，放不了图标或计数。需要带计数的筛选
标签请看 `UiTabs`（药丸式，支持 `count`）。

## ⑤ 边界

- **不画勾。** 选中就是整块填色。加勾会把每项撑宽、文字左移，点选时整条筛选栏
  跟着跳动。需要明确的勾选语义请用 `UiCheckboxGroup`。
- **不支持「+N」折叠。** 选项太多时自己控制显示哪些。
- **不支持搜索。** 选项超过 10 个又需要搜索时，用 `UiPopover` 自己搭搜索面板。
- **不是分段控件。** 分段控件单选、整体一个容器；胶囊多选、每项独立。
- **不支持图标或计数。** 只有文字。

## ⑥ 交互与键盘

- **点击胶囊切换选中**，再点一次取消。
- **`Tab`** 逐个聚焦，**`Space`** 切换。
- **读屏**：容器 `role="group"` + `aria-labelledby` 指向组标题；每项播报
  「已选中 / 未选中」。
- **高度固定 32px，触摸设备上不变**；点击区用伪元素撑到 44px —— 看起来紧凑、
  点起来够大。
- **禁用项**不响应点击，也会被 `Tab` 跳过；整颗胶囊压到 45% 不透明度、光标是
  禁止符，与「只是没选中」的暗色胶囊明显不同。
