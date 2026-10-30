# UiSlider 滑块

数值范围的拖拽选择。单值或双端区间。

## ① 外观

顶部显示当前值与范围，可选刻度。每种形式都配有产出它的代码，左右并排；
窄屏时自动上下堆叠。

### 默认 · 单值

轨道填充随值变化，上方左端是当前值、右端是可选范围。

<!-- demo: slider-md -->

```vue
<UiSlider
  v-model="qty"
  label="采购数量"
  suffix="件"
  :min="0"
  :max="1000"
  :ticks="[0, 250, 500, 750, 1000]"
/>
```

### 不带刻度

不传 `ticks` 就只留轨道，靠上方数值判断当前位置。

<!-- demo: slider-no-ticks -->

```vue
<UiSlider v-model="qty" label="采购数量" suffix="件" :min="0" :max="1000" />
```

### 区间

传 `range`（`v-model:range`）变成双端。上方左侧是 `低 – 高`，右侧是跨度。

<!-- demo: slider-range -->

```vue
<UiSlider
  v-model:range="span"
  label="价格区间"
  suffix="元"
  :min="0"
  :max="1000"
/>
```

### 错误态

传 `error` 即显示错误行，轨道变红，滑块带 `aria-invalid="true"`。

<!-- demo: slider-error -->

```vue
<UiSlider
  v-model="qty"
  label="采购数量"
  :min="0"
  :max="1000"
  error="超出预算上限"
/>
```

### 禁用

传 `disabled`，轨道与滑块变灰，不可拖动，帮助文字仍完整显示。

<!-- demo: slider-disabled -->

```vue
<UiSlider v-model="qty" label="已锁定" disabled hint="当前不可调整" />
```

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiSlider } from "ui-standards";

const qty = ref(500);
const span = ref<[number, number]>([200, 680]);
</script>

<template>
  <!-- 单值 -->
  <UiSlider
    v-model="qty"
    label="采购数量"
    suffix="件"
    :min="0"
    :max="1000"
    :ticks="[0, 250, 500, 750, 1000]"
  />

  <!-- 区间 -->
  <UiSlider
    v-model:range="span"
    label="价格区间"
    suffix="元"
    :min="0"
    :max="1000"
  />
</template>
```

**滑块配精确输入。** 滑块拖不准个位数，筛价格这类场景通常在旁边配一个
`UiInput` 双向同步同一个 `ref`：

```vue
<UiSlider v-model="budget" label="预算" suffix="元" :min="0" :max="10000" />
<UiInput v-model.number="budget" label="预算精确值" type="number" suffix="元" />
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `number` | `0` | 单值模式的值（配 `v-model`） |
| `range` | `[number, number]` | — | 区间模式的值（配 `v-model:range`）。传了它就是双端 |
| `min` | `number` | `0` | 下限 |
| `max` | `number` | `100` | 上限 |
| `step` | `number` | `1` | 步长 |
| `ticks` | `number[]` | `[]` | 刻度文字。不传则不显示刻度行 |
| `suffix` | `string` | `""` | 值后缀，如「件」「元」，只需写一次 |
| `label` | `string` | `""` | 标签文字 |
| `hint` | `string` | `""` | 帮助文字，显示在下方 |
| `error` | `string` | `""` | 错误文字。非空时轨道标红并设 `aria-invalid` |
| `disabled` | `boolean` | `false` | 禁用 |
| `ariaLabel` | `string` | — | 单值模式下滑块的读屏名称。不传则用 `label` |
| `lowLabel` | `string` | `"最小值"` | 区间左端的读屏名称 |
| `highLabel` | `string` | `"最大值"` | 区间右端的读屏名称 |

## ④ 事件与插槽

### 事件

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: number)` | 单值模式拖动时，每次位置变化都发 |
| `update:range` | `(value: [number, number])` | 区间模式任一端拖动时，发出完整的 `[低, 高]` |

```vue
<UiSlider
  v-model:range="span"
  label="价格区间"
  suffix="元"
  :min="0"
  :max="1000"
  @update:range="onPriceRange"
/>
```

```ts
function onPriceRange([low, high]: [number, number]) {
  // 两端永远 low <= high，可以直接拼查询参数
  console.log(`价格 ${low} – ${high} 元`);
}
```

区间模式**不区分是哪一端动了** —— 每次都发整个数组。需要知道方向就自己拿上一
个值比对。

### 插槽

**没有插槽。** 上方那行数值与范围文字是内置的，位置和格式固定；需要更自由的
展示（比如带单位的输入框、货币格式化）就在组件外面自己渲染，`v-model` 已经把
数值同步出来了。

## ⑤ 边界

- **不适合精确输入。** 拖不准个位数，触屏上尤其明显。需要精确值时在旁边配一个
  `UiInput` 双向同步（见「② 基础用法」）。
- **不内置数值输入框。** 上方那行是只读文字，不是可编辑控件。
- **不支持垂直方向。** 只有横向轨道。
- **不支持离散档位。** `ticks` 只是刻度文字，不吸附；需要「低 / 中 / 高」这类
  档位请用 `UiSegmented`。
- **区间两端不会交叉。** 越界会被钳住而不是交换位置，因此区间永远不会变成
  `[高, 低]`，使用时不必再排序。

## ⑥ 交互与键盘

- 鼠标拖动滑块；点击轨道会跳到该位置。
- 键盘 `←` `→`（或 `↑` `↓`）按 `step` 移动，`Home` / `End` 跳到两端。
- 区间两端**不会交叉**：拖低端超过高端时被钳在高端，反之亦然。
- 触摸设备上 `input` 高度撑到 44px，但轨道与滑块的视觉尺寸不变。
- 读屏：单值模式标签通过 `for`/`id` 关联到滑块；区间模式没有单个控件可指，
  外层包成一组、用 `aria-labelledby` 指向标签，两端各带 `aria-label`
  （`lowLabel` / `highLabel`）。错误与帮助文字进 `aria-describedby`。
