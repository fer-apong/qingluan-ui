# UiMultiSelect 多选下拉

带搜索的多选。已选项以标签排在触发器里，超出折叠成 `+N`。

## ① 外观

触发器是个高度自适应的一行，标签多了就换行。每种形式都配有产出它的代码，
左右并排；窄屏时自动上下堆叠。

### 未选择

显示占位文字，点击展开面板。

<!-- demo: multi-select-md -->

```vue
<UiMultiSelect
  v-model="picked"
  label="品类"
  :options="options"
  placeholder="请选择品类"
/>
```

### 已选

已选项显示为品牌色标签，每个标签右侧的 × 可以直接移除，不必打开面板。

<!-- demo: multi-select-filled -->

```vue
<UiMultiSelect
  v-model="picked"
  label="品类"
  :options="options"
  placeholder="请选择品类"
/>
```

### 折叠

已选超过 `collapse-after` 个时只显示前 N 个，其余折成 `+N`。

<!-- demo: multi-select-collapse -->

```vue
<UiMultiSelect
  v-model="picked"
  label="品类"
  :options="options"
  :collapse-after="2"
/>
```

### 必填

标签后出现 `*`。

<!-- demo: multi-select-required -->

```vue
<UiMultiSelect
  v-model="picked"
  label="品类"
  required
  :options="options"
  placeholder="请选择品类"
/>
```

### 错误态

传 `error` 即显示错误行，触发器描边变红并带 `aria-invalid="true"`。

<!-- demo: multi-select-error -->

```vue
<UiMultiSelect
  v-model="picked"
  label="品类"
  required
  error="至少选择一个品类"
  :options="options"
  placeholder="请选择品类"
/>
```

### 单项禁用

`options` 里某一项传 `disabled: true`，面板里那一项变灰、点不动，其余照常。

<!-- demo: multi-select-option-disabled -->

```vue
<UiMultiSelect
  v-model="picked"
  label="品类"
  :options="options"
  hint="「显示器」暂停供应"
/>
```

```ts
const options = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "monitor", label: "显示器", disabled: true },
  { value: "mouse", label: "键鼠外设" },
];
```

### 整组禁用

传 `disabled`，触发器变灰、不能展开，帮助文字仍完整显示。

<!-- demo: multi-select-disabled -->

```vue
<UiMultiSelect
  v-model="picked"
  label="品类"
  disabled
  hint="提交后不可更改"
  :options="options"
/>
```

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiMultiSelect } from "ui-standards";
import type { MultiSelectOption } from "ui-standards";

const options: MultiSelectOption[] = [
  { value: "laptop", label: "笔记本电脑" },
  { value: "monitor", label: "显示器" },
  { value: "mouse", label: "键鼠外设" },
  { value: "disk", label: "存储设备" },
];

const picked = ref<(string | number)[]>(["laptop"]);
</script>

<template>
  <UiMultiSelect v-model="picked" label="品类" :options="options" />
</template>
```

打开面板后，上方是搜索框、下方是选项列表。搜不到结果时面板里显示「没有匹配项」，
不会变成空白。

**和 `UiCheckboxGroup` 怎么选。** 选项在表单里全部摊开、需要一眼看全时用复选框
组；选项多到要滚动、或者要搜索时用多选下拉。两者 `v-model` 都是数组，换组件
不用改数据。

**和 `UiSelect` 怎么选。** 只能选一个用 `UiSelect`；要选多个用这个。`UiSelect`
是原生下拉，移动端会唤起系统滚轮，体验更好；这个是自己画的面板，视觉与站内
一致但要自己处理键盘。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `(string \| number)[]` | `[]` | 已选值数组（配 `v-model`） |
| `options` | `MultiSelectOption[]` | 必填 | 选项列表，字段见 ③ 段末尾的第二张表 |
| `label` | `string` | `""` | 标签文字 |
| `hint` | `string` | `""` | 帮助文字，显示在下方 |
| `error` | `string` | `""` | 错误文字。非空时触发器标红并设 `aria-invalid` |
| `required` | `boolean` | `false` | 标签后显示 `*` |
| `optional` | `boolean` | `false` | 标签后显示「选填」 |
| `placeholder` | `string` | 语言包默认 | 未选择时的占位文字 |
| `collapseAfter` | `number` | `2` | 已选超过几个折叠成 `+N` |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 尺寸档，与 input / btn 同一组令牌（同档同高同圆角）。多选带 tag 属内容增长控件：档位是基准高，标签换行只准向上长 |
| `disabled` | `boolean` | `false` | 禁用。触发器不可展开，标签上的 × 也不响应 |

`options` 数组里每一项（`MultiSelectOption`）的字段：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `value` | `string \| number` | 是 | 选中后进数组的值 |
| `label` | `string` | 是 | 面板里显示的文字，也是搜索的匹配对象 |
| `disabled` | `boolean` | 否 | 该项不可勾选 |

## ④ 事件与插槽

### 事件

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: (string \| number)[])` | 勾选、取消勾选、点击标签上的 × 时，传出完整数组 |

```vue
<UiMultiSelect
  v-model="picked"
  label="品类"
  :options="options"
  @update:model-value="refresh"
/>
```

```ts
function refresh(value: (string | number)[]) {
  // 每次都是完整数组；空数组表示「不限」
  console.log("已选品类", value);
}
```

**不区分「加了哪一项」还是「删了哪一项」** —— 每次都发整个数组。需要知道增量
就自己拿上一次的值比对。

### 插槽

**没有插槽。** 触发器里的标签、面板里的搜索框与选项行都是内置结构。需要自定义
选项内容（图标、编号、分组标题）时，用 `UiPopover` + `.dropdown__item` 自己搭
一个面板，`UiPopover` 负责定位、翻转与外部点击关闭。

## ⑤ 边界

- **不做远程搜索。** 搜索只在已传入的 `options` 里过滤。数据在服务端时，自己
  监听输入去请求、再把结果替换进 `options`。
- **不分组。** 选项是一层平铺列表，没有分类标题。
- **触发器高度不固定。** 已选项多时会换行变高，从而把下方内容往下推。列表很长
  且布局敏感时，把 `collapseAfter` 调小。
- **`collapseAfter` 设成 `0` 会全部折叠**，只显示 `+N`。想全部展示就设成大于
  选项数的值。
- **面板宽度跟随触发器**，不随选项文字长度自适应；很长的选项名会被截断。
- **不排序。** 标签按 `options` 里的顺序显示，不是按勾选顺序。

## ⑥ 交互与键盘

- 点击触发器展开面板，再点一次或点外部关闭；`Esc` 关闭。定位、翻转与外部点击
  由 `UiPopover` 负责。
- 面板展开后焦点在搜索框，直接键入即过滤；**`↑` `↓` 在选项间移动，`Enter`
  （或 `Space`）切换选中**，不必用鼠标。
- 已选标签上的 × 是独立按钮，点击不会展开面板；每个 × 的读屏名称是「移除」。
- 禁用态下触发器不可聚焦展开，标签上的 × 也不响应。
- 读屏：触发器是 `button`，带 `aria-expanded`、`aria-haspopup="dialog"` 与
  `aria-controls` 指向面板；标签读作 `role="group"` + 组标题；每个选项带
  `aria-pressed` 表示是否已选；错误与帮助文字进 `aria-describedby`，有错误时
  触发器带 `aria-invalid="true"`。
