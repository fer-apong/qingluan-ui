# UiStepper 数字步进器

数量加减场景。在输入框两侧加 −/+ 按钮，减少键入。

## ① 外观

见文档站「表单与交互」页 15 节。三档尺寸，到边界时对应按钮禁用。

<!-- demo: stepper -->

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

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `number` | `0` | 当前值 |
| `label` | `string` | `""` | 标签文字 |
| `hint` | `string` | `""` | 帮助文字 |
| `error` | `string` | `""` | 错误文字 |
| `required` | `boolean` | `false` | 标签后显示 `*` |
| `optional` | `boolean` | `false` | 标签后显示「选填」 |
| `min` | `number` | `0` | 下限 |
| `max` | `number` | `9999` | 上限 |
| `stepSize` | `number` | `1` | 每次增减的步长 |
| `suffix` | `string` | `""` | 右侧单位，如「件」 |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 32 / 40 / 48px |
| `disabled` | `boolean` | `false` | 禁用 |

## ④ 事件与插槽

| 名称 | 类型 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: number) => void` | 点击 −/+ 或输入框改值时。越界值被钳到 `min..max`，无变化不发事件 |

无插槽。

## ⑤ 交互与键盘

- 点击 −/+ 按 `stepSize` 增减。
- 直接输入数字后失焦（`change`）时钳制到范围；输入非法值按 `min` 处理。
- 到下限时减号禁用，到上限时加号禁用 —— 不是"点了没反应"。
- 两个按钮都是 `type="button"`，带 `aria-label`（「减少」「增加」）。
- 原生上下箭头已被隐藏，避免出现两套步进控件。
- 读屏：输入框带 `aria-label`（跟随 `label`）；错误与帮助文字进
  `aria-describedby`。

## ⑥ 边界

- **不支持长按连续加减。** 纯点击，没有按住加速。数量跨度大时用键盘或直接输入。
- **不支持小数。** 没有 `step` 之外的精度控制，需要小数请用 `UiInput`
  + `inputmode="decimal"`。
- **不做千分位格式化。** 输入框显示原始数字。
- **不内置校验。** `min` / `max` 只是钳制范围，不阻止提交，也不显示错误文字 ——
  那要靠 `error` 属性自己传。
