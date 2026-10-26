# UiSlider 滑块

数值范围的拖拽选择。单值或双端区间。

## ① 外观

见文档站「表单与交互」页 16 节。填充轨道随值变化，可选刻度。

<!-- demo: slider -->

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiSlider } from "ui-standards";

const qty = ref(500);
const span = ref([200, 680]);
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

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `number` | `0` | 单值模式的值 |
| `range` | `[number, number]` | — | 区间模式。传了它就是双端 |
| `label` | `string` | `""` | 标签 |
| `hint` | `string` | `""` | 帮助文字 |
| `error` | `string` | `""` | 错误文字 |
| `min` | `number` | `0` | 下限 |
| `max` | `number` | `100` | 上限 |
| `step` | `number` | `1` | 步长 |
| `ticks` | `number[]` | `[]` | 刻度标签 |
| `suffix` | `string` | `""` | 值后缀 |
| `disabled` | `boolean` | `false` | 禁用 |
| `ariaLabel` | `string` | 跟随 `label` | 单值模式的读屏名称 |
| `lowLabel` / `highLabel` | `string` | `"最小值"` / `"最大值"` | 区间两端的读屏名称 |

## ④ 事件与插槽

| 名称 | 类型 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: number) => void` | 单值拖动时 |
| `update:range` | `(value: [number, number]) => void` | 区间任一端拖动时 |

无插槽。

## ⑤ 交互与键盘

- 鼠标拖动；键盘 `←` `→`（或 `↑` `↓`）按 `step` 移动，`Home` / `End` 跳两端。
- 区间两端**不会交叉**：拖低端超过高端时被钳在高端，反之亦然。
- 触摸设备上 input 高度撑到 44px，但轨道与滑块的视觉尺寸不变。
- 读屏：原生 `input[type=range]`，区间两端各有一个独立名称。

## ⑥ 边界

- **不适合精确输入。** 拖不准个位数值；需要精确值时在旁边配一个 `UiInput` 双向同步。
- **不做数值输入框。** 上面那条的输入框要自己加。
- **不支持垂直方向。**
- **不支持分段/离散档位标记**（如「低/中/高」），只有连续轨道与刻度文字。
- **区间模式不发单端事件**，只发整个 `[low, high]`；要知道哪端变了需自己比对。
