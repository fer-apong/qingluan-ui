# UiStepper 数字步进器

数量加减场景。在输入框两侧加 −/+ 按钮，减少键入。

## ① 外观

三档尺寸，两端到界时对应按钮自动禁用。控件本身按内容取宽，不占满整行；
单位显示在带边框的按钮组外面。每种形式都配有产出它的代码，左右并排；
窄屏时自动上下堆叠。

### 默认 · 40px

绝大多数场景用这一档，与主按钮等高。

<!-- demo: stepper-md -->

```vue
<UiStepper v-model="qty" label="数量" suffix="件" :min="1" :max="500" />
```

### 小 · 32px

表格行内、筛选栏这类空间紧张的地方。

<!-- demo: stepper-sm -->

```vue
<UiStepper v-model="qty" label="数量" suffix="件" size="sm" />
```

### 大 · 48px

只有一两个字段的结算、下单页，大尺寸更容易点中。

<!-- demo: stepper-lg -->

```vue
<UiStepper v-model="qty" label="数量" suffix="件" size="lg" />
```

### 到下限

值等于 `min` 时减号禁用，加号可用。

<!-- demo: stepper-at-min -->

```vue
<UiStepper v-model="qty" label="数量" suffix="件" :min="1" :max="500" />
```

### 到上限

值等于 `max` 时加号禁用，减号可用。

<!-- demo: stepper-at-max -->

```vue
<UiStepper v-model="qty" label="数量" suffix="件" :min="1" :max="500" />
```

### 自定义步长

`step-size` 决定每次点按增减多少。下面每次 ±10。

<!-- demo: stepper-step -->

```vue
<UiStepper
  v-model="qty"
  label="数量"
  suffix="件"
  :step-size="10"
  :min="0"
  :max="1000"
/>
```

### 错误态

传 `error` 即显示错误行，输入框描边变红并带 `aria-invalid="true"`。

<!-- demo: stepper-error -->

```vue
<UiStepper v-model="qty" label="数量" error="超出库存上限" :max="500" />
```

### 禁用

传 `disabled`，两个按钮与输入框一起变灰，帮助文字仍完整显示。

<!-- demo: stepper-disabled -->

```vue
<UiStepper
  v-model="qty"
  label="数量"
  suffix="件"
  disabled
  hint="库存锁定，暂不可修改"
/>
```

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiStepper } from "ui-standards";

const qty = ref(10);
</script>

<template>
  <UiStepper v-model="qty" label="采购数量" suffix="件" :min="1" :max="500" />
</template>
```

**和 `UiInput type="number"` 怎么选。** 取值通常是 1–100 这种小范围、用户会反复
加减时用步进器；跨度大、要粘贴或扫码输入时用普通输入框 —— 步进器每点一次只走
一步，填 2000 要按两百下。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `number` | `0` | 当前值（配 `v-model`） |
| `min` | `number` | `0` | 下限。低于它的值在读写时都会被钳到这里 |
| `max` | `number` | `9999` | 上限。高于它的值同样被钳住 |
| `stepSize` | `number` | `1` | 每次点按 −/+ 增减的幅度 |
| `label` | `string` | `""` | 标签文字 |
| `hint` | `string` | `""` | 帮助文字，显示在下方 |
| `error` | `string` | `""` | 错误文字。非空时控件标红并设 `aria-invalid` |
| `required` | `boolean` | `false` | 标签后显示 `*` |
| `optional` | `boolean` | `false` | 标签后显示「选填」 |
| `suffix` | `string` | `""` | 右侧单位，如「件」「台」。显示在带边框的按钮组**外面** |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 32 / 40 / 48px |
| `disabled` | `boolean` | `false` | 禁用 |

## ④ 事件与插槽

### 事件

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: number)` | 点击 −/+ 或输入框失焦改值后。越界值先钳到 `min..max`，钳完没变化则不发事件 |

```vue
<UiStepper
  v-model="qty"
  label="数量"
  :min="1"
  :max="stock"
  @update:model-value="checkStock"
/>
```

```ts
function checkStock(value: number) {
  // 已经是钳制后的整数，可以直接用
  console.log("下单数量", value);
}
```

`v-model` 与 `@update:modelValue` 可以同时写：前者更新数据，后者做副作用
（改价、校验、请求库存）。

### 插槽

**没有插槽。** 步进器的内容只有输入框里的数字和右侧的单位文字，单位用
`suffix` 属性传入即可，没有需要插入自定义内容的位置。两侧的 −/+ 是固定按钮，
也不开放替换。

## ⑤ 边界

- **宽度按内容取，不跟随容器。** 步进器是 `inline-flex`，外面包了一层
  `.stepper-row` 让它不被表单容器的拉伸撑满 —— 拉满整行时右侧会出现一大段
  空白边框。需要它填满某一列时，在自己的布局里给外层设宽度。
- **单位在框外。** `suffix` 渲染在带边框的按钮组右边、隔 8px，因为它只是字段的
  单位说明，不是可点控件的一部分。放框内会让人以为能点，也会多出一段空白边框。
- **不支持长按连续加减。** 纯点击，按住不放不会加速。数量跨度大时让用户直接
  输入数字，或改用 `UiInput`。
- **不支持小数。** `stepSize` 是整数步长，没有精度控制。需要 0.5 这类步长请用
  `UiInput` + `inputmode="decimal"` 自己校验。
- **不做千分位格式化。** 输入框里显示原始数字，`1200` 不会变成 `1,200`。
- **`min` / `max` 只钳制，不校验。** 它们不会阻止表单提交，也不会自己显示错误
  —— 错误文字要由 `error` 主动传入。
- **输入非法值按 `min` 处理。** 清空输入框或敲入非数字，失焦后会被钳到下限，
  不会是空值。

## ⑥ 交互与键盘

- 点击 −/+ 按 `stepSize` 增减；键盘方向键、滚轮都来自原生 `<input type="number">`。
- 直接键入数字，失焦（`change`）时才钳制并回写，输入过程中不打断。
- 到下限时减号禁用，到上限时加号禁用 —— 不是「点了没反应」。
- 两个按钮都是 `type="button"`，在表单里不会触发提交；分别带
  `aria-label="减少"` / `aria-label="增加"`。
- 原生上下箭头已在样式里隐藏，避免出现两套步进控件。
- 读屏：输入框带 `aria-label`（跟随 `label`；没有 `label` 时是「数值」）；
  错误与帮助文字都进 `aria-describedby`，有错误时 `aria-invalid="true"`。
