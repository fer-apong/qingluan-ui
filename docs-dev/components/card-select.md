# UiCardSelect 卡片式单选

选项光看名字判断不了、需要一句说明时用（方案、套餐、配送方式）。

## ① 外观

整块卡片可点，选中态描边加浅底。每种形式都配有产出它的代码，左右并排；
窄屏时自动上下堆叠。

### 默认 · 自适应列数

卡片宽度不小于 266px，容器有多宽就排几列。

<!-- demo: card-select-md -->

```vue
<UiCardSelect v-model="plan" label="选择方案" :options="plans" />
```

### 固定两列

传 `columns` 锁死列数，卡片随容器均分宽度。

<!-- demo: card-select-two-col -->

```vue
<UiCardSelect v-model="plan" label="选择方案" :columns="2" :options="plans" />
```

### 必填

标签后出现 `*`。

<!-- demo: card-select-required -->

```vue
<UiCardSelect v-model="plan" label="选择方案" required :options="plans" />
```

### 错误态

传 `error` 即在卡片组下方显示错误行，组带 `aria-invalid="true"`；卡片本身不变色。

<!-- demo: card-select-error -->

```vue
<UiCardSelect
  v-model="plan"
  label="选择方案"
  required
  error="请选择一个方案"
  :options="plans"
/>
```

### 单项禁用

`options` 里某一项传 `disabled: true`，那张卡片变灰、不可选，其余照常。

<!-- demo: card-select-option-disabled -->

```vue
<UiCardSelect
  v-model="plan"
  label="选择方案"
  :options="plans"
  hint="「定制方案」需单独联系"
/>
```

```ts
const plans = [
  { value: "std", label: "标准装", desc: "适合团队日常使用，10 件/套" },
  { value: "trial", label: "试用装", desc: "适合小团队试用，2 件/套", disabled: true },
  { value: "big", label: "大包装", desc: "50 件/套，价格更优" },
];
```

### 整组禁用

传 `disabled`，所有卡片一起变灰，帮助文字仍完整显示。

<!-- demo: card-select-disabled -->

```vue
<UiCardSelect
  v-model="plan"
  label="选择方案"
  disabled
  hint="提交后不可更改"
  :options="plans"
/>
```

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiCardSelect } from "ui-standards";
import type { CardOption } from "ui-standards";

const plans: CardOption[] = [
  { value: "std", label: "标准装", desc: "适合团队日常使用，10 件/套" },
  { value: "trial", label: "试用装", desc: "适合小团队试用，2 件/套" },
  { value: "big", label: "大包装", desc: "50 件/套，价格更优" },
];

const plan = ref("std");
</script>

<template>
  <UiCardSelect v-model="plan" label="选择方案" :options="plans" />
</template>
```

**和 `UiRadioGroup` 怎么选。** 选项只有几个字、一眼能扫完时用单选组；选项之间
需要比较（价格、规格、适用对象）时用卡片，`desc` 那一行就是比较依据。两者
`v-model` 都是单值，换组件不用改数据。

**`desc` 要写真正的判断依据。** 「推荐」「热门」这类词占掉一行却不帮用户决策，
不如不写。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `string \| number` | `""` | 当前选中值（配 `v-model`） |
| `options` | `CardOption[]` | 必填 | 每项 `{ value, label, desc?, disabled? }` |
| `label` | `string` | `""` | 组标题 |
| `hint` | `string` | `""` | 帮助文字，显示在卡片下方 |
| `error` | `string` | `""` | 错误文字。非空时在卡片组下方显示，并给组设 `aria-invalid` |
| `required` | `boolean` | `false` | 标签后显示 `*` |
| `optional` | `boolean` | `false` | 标签后显示「选填」 |
| `disabled` | `boolean` | `false` | 整组禁用 |
| `name` | `string` | 自动生成 | 单选组共用的表单字段名，一般不要传 |
| `columns` | `number` | — | 固定列数。不传则按卡片最小 266px 自适应 |

`CardOption` 的字段：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `value` | `string \| number` | 是 | 选中后传出这个值 |
| `label` | `string` | 是 | 卡片标题，一行 |
| `desc` | `string` | 否 | 标题下的一句说明，用来帮用户判断 |
| `disabled` | `boolean` | 否 | 该项不可选 |

## ④ 事件与插槽

### 事件

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: string \| number)` | 点中某张卡片时。点已选中的卡片不再发事件 |

```vue
<UiCardSelect
  v-model="plan"
  label="选择方案"
  :options="plans"
  @update:model-value="loadDetail"
/>
```

```ts
function loadDetail(value: string | number) {
  // 单值，直接按方案 id 拉详情
  console.log("切换方案", value);
}
```

### 插槽

**没有插槽。** 卡片内容只有「标题 + 一句说明」两行，没有位置放图标、徽标、
价格组件。需要更丰富的内容就自己在外面渲染卡片列表，用 `role="radiogroup"`
包一层并让每张卡片可聚焦 —— 或者改用 `UiRadioGroup` 配自定义插槽。

## ⑤ 边界

- **只支持单选。** 没有多选卡片组件，多选请用 `UiCheckboxGroup`。
- **点不回空值。** 选中后无法再点掉，因为没有「未选」态可回到。必填场景正好
  合适；要允许清空请自己加一个「不限」选项。
- **每张卡片只有一句说明。** 不支持多段文字、列表、图片。
- **不支持多选、不支持分组。** 需要分组的选项请用两个 `UiCardSelect` 并各自
  传 `label`。
- **`columns` 是硬约束。** 传 `2` 在最窄的屏上也是两列，卡片会变得很窄。
  需要随宽度变化就删掉这个属性用默认自适应。

## ⑥ 交互与键盘

- 点击卡片任意位置选中 —— 整块是包着隐藏 `input[type=radio]` 的 `<label>`。
- 键盘：`Tab` 进入组（只停一次），`↑` `↓` `←` `→` 在卡片间移动并立即选中
  （原生 radio 行为），不需要再按 `Space`。
- 禁用项会被方向键跳过，无法聚焦。
- 读屏：外层 `role="radiogroup"` + `aria-labelledby` 指向组标题；每张卡片播报
  标题与说明，以及「已选中 / 未选中」；错误与帮助文字进 `aria-describedby`。
- 焦点环画在卡片上（`:has(:focus-visible)`），不是隐藏的圆点。
