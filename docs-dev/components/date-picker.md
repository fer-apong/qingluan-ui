# UiDatePicker 日期选择

自绘日历，选择单个日期。值是 ISO 字符串 `"YYYY-MM-DD"`。

## ① 外观

触发器长得和下拉框一样，展开是月历。每种形式都配有产出它的代码，左右并排；
窄屏时自动上下堆叠。

### 默认

当前月份，今天用细边框环标记，选中日实心填品牌色。

<!-- demo: date-picker-md -->

```vue
<UiDatePicker v-model="date" label="交付日期" />
```

### 限定可选范围

传 `min` / `max`，范围外的日期划掉且不可点；`hint` 里把范围说清楚。

<!-- demo: date-picker-limited -->

```vue
<UiDatePicker
  v-model="date"
  label="交付日期"
  min="2026-10-01"
  max="2026-12-31"
  hint="可选 10 月 1 日至 12 月 31 日"
/>
```

### 必填

标签后出现 `*`，未选时显示占位文字。

<!-- demo: date-picker-required -->

```vue
<UiDatePicker v-model="date" label="交付日期" required placeholder="请选择日期" />
```

### 错误态

传 `error` 即显示错误行，触发器描边变红并带 `aria-invalid="true"`。

<!-- demo: date-picker-error -->

```vue
<UiDatePicker
  v-model="date"
  label="交付日期"
  required
  error="请选择交付日期"
  placeholder="请选择日期"
/>
```

### 禁用

传 `disabled`，触发器变灰、不可展开，帮助文字仍完整显示。

<!-- demo: date-picker-disabled -->

```vue
<UiDatePicker v-model="date" label="交付日期" disabled hint="已锁定" />
```

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiDatePicker } from "ui-standards";

const date = ref("2026-10-01");
</script>

<template>
  <UiDatePicker
    v-model="date"
    label="交付日期"
    min="2026-10-01"
    max="2026-12-31"
    hint="可选 10 月 1 日至 12 月 31 日"
  />
</template>
```

**先考虑原生 `input[type=date]`。** 移动端会唤起系统滚轮，可用性远好于自绘。
只有确实需要自绘（限制范围、要中文周一起始、要和站内视觉完全一致）时才用这个
组件。

**值是字符串，不是 `Date`。** `"2026-10-01"` 可以直接比较大小、拼进 URL、
发给后端；不要用 `new Date()` 转换后再存回 `v-model`。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `string` | `""` | 选中日期，ISO `"YYYY-MM-DD"`；空串表示未选（配 `v-model`） |
| `min` | `string` | — | 最早可选日期（含），同样用 ISO 格式 |
| `max` | `string` | — | 最晚可选日期（含） |
| `label` | `string` | `""` | 标签文字 |
| `hint` | `string` | `""` | 帮助文字，显示在下方 |
| `error` | `string` | `""` | 错误文字。非空时触发器标红并设 `aria-invalid` |
| `required` | `boolean` | `false` | 标签后显示 `*` |
| `optional` | `boolean` | `false` | 标签后显示「选填」 |
| `placeholder` | `string` | 语言包默认 | 未选择时触发器上的文字 |
| `disabled` | `boolean` | `false` | 禁用。触发器不可展开 |

## ④ 事件与插槽

### 事件

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: string)` | 点中某一天后（面板随即关闭），或点面板底部的「清除」时传空串 |

```vue
<UiDatePicker
  v-model="date"
  label="交付日期"
  :min="todayIso"
  @update:model-value="onPick"
/>
```

```ts
function onPick(value: string) {
  // 空串来自「清除」按钮，其余是 "YYYY-MM-DD"
  console.log(value ? `已选 ${value}` : "已清空");
}
```

**没有「面板打开 / 关闭」事件。** 需要感知展开状态时，用 `UiPopover` 自己搭一个
日历面板，它是受控的。

### 插槽

**没有插槽。** 触发器上的文字、日历的星期表头、底部「今天 · 日期」与「清除」
都是内置结构，日期单元格也不开放自定义内容。需要给某些日期加标记（节假日、
不可约、已满）时，用 `UiPopover` + 自己渲染的月历，`UiPopover` 负责定位与关闭。

## ⑤ 边界

- **只选单日。** 没有区间选择，起止两个日期要用两个实例，且两者之间没有联动
  （选完开始日期不会自动跳到结束日期那个月）。
- **不做时间选择。** 只有日期，没有时分秒。需要时间请配一个 `UiSelect` 或
  `UiInput type="time"`。
- **`min` / `max` 只禁用格子，不校验。** 它们不会阻止表单提交。用户如果先选了
  合法日期、之后业务代码又收窄了范围，已选中的旧值不会被自动清掉。
- **首屏不读实时时间。** 「今天」在组件初始化时算一次。页面开着跨过零点后，
  「今天」的边框仍停在昨天。
- **切月不自动跳回选中值。** 翻到别的月份后关面板再打开，视图停在上次翻到的
  月份，不会跳回已选日期所在月。
- **不做农历、节假日与禁用日。** 只能按首尾日期卡范围，不能单独禁掉某几天。

## ⑥ 交互与键盘

- 点击触发器展开日历；点某一天即选中并关闭；点外部或 `Esc` 关闭。
- 月份切换按钮带 `aria-label`（「上个月」「下个月」）；翻月不会改变已选日期。
- 超范围的日期是 `disabled` 状态：划掉、不可点、`Tab` 跳过 —— 而不是点了没反应。
- 今天用细边框环、已选中用实心，两者视觉不共用。
- 面板底部的「清除」把值置为空串，同样会关闭面板。
- 读屏：触发器是 `button`，带 `aria-expanded`、`aria-haspopup="dialog"`；
  日历表头是星期文字，每个日期是一个按钮，禁用日带 `disabled` 属性；错误与帮助
  文字进 `aria-describedby`，有错误时触发器带 `aria-invalid="true"`。
- **日期格之间不能用方向键移动**，只能 `Tab` 逐个聚焦。这是当前实现的明确短板，
  长距离选择建议换成原生 `input[type=date]`。
