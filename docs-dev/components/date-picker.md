# UiDatePicker 日期选择

自绘日历，选择单个日期或一段区间。值是 ISO 字符串 `"YYYY-MM-DD"`。

## ① 外观

触发器长得和下拉框一样，展开是月历。每种形式都配有产出它的代码，左右并排；
窄屏时自动上下堆叠。

### 默认 · 单日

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

### 区间 · 空

传 `v-model:range`，值是 `[起, 止]` 两个 ISO 字符串。点第一下定起点、
点第二下定终点。

<!-- demo: date-picker-range -->

```vue
<UiDatePicker v-model:range="span" label="统计周期" />
```

### 区间 · 已选

两端是实心块，中间那段是浅色带；底部显示两端与总天数。跨月、跨年都连续。

<!-- demo: date-picker-range-filled -->

```vue
<UiDatePicker
  v-model:range="span"
  label="统计周期"
  min="2026-10-01"
  max="2026-12-31"
  hint="可选 10 月 1 日至 12 月 31 日"
/>
```

### 单日 · 必填

标签后出现 `*`，未选时显示占位文字。

<!-- demo: date-picker-required -->

```vue
<UiDatePicker v-model="date" label="交付日期" required placeholder="请选择日期" />
```

### 单日 · 错误态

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

### 区间 · 错误态

<!-- demo: date-picker-range-error -->

```vue
<UiDatePicker
  v-model:range="span"
  label="统计周期"
  required
  error="请选择统计周期"
/>
```

### 禁用

传 `disabled`，触发器变灰、不可展开，帮助文字仍完整显示。

<!-- demo: date-picker-disabled -->

```vue
<UiDatePicker v-model="date" label="交付日期" disabled hint="已锁定" />
```

## ② 基础用法

单日与区间是两种绑定方式，由传哪个属性决定：

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiDatePicker } from "ui-standards";

const date = ref("2026-10-01");
const span = ref<[string, string]>(["2026-10-01", "2026-10-07"]);
</script>

<template>
  <!-- 单日 -->
  <UiDatePicker v-model="date" label="交付日期" />

  <!-- 区间 -->
  <UiDatePicker v-model:range="span" label="统计周期" />
</template>
```

**区间是两步选择，面板不会在第一次点击后关闭。** 点第一下选中起点，顶部出现
一行「起点 → 请选择结束日期」，点第二下完成并关闭。顶部那个起点可以点，
直接跳回它所在的月份 —— 选跨越好几个月、翻了页之后找不到起点。

**第二次点击早于起点时，区间从头开始。** 不会静默忽略（点了没反应），也不会
把两端交换（用户会困惑「我明明点的是结束」）。

**值和单日一样是字符串。** 可以直接比较大小、拼进查询参数、发给后端：

```ts
const [from, to] = span.value;
// 还没选完时 to 是空串
const query = from && to ? `?from=${from}&to=${to}` : "";
```

**先考虑原生 `input[type=date]`。** 移动端会唤起系统滚轮，可用性远好于自绘。
只有确实需要自绘（限制范围、要区间选择、要中文周一起始、要和站内视觉完全
一致）时才用这个组件。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `modelValue` | `string` | `""` | 单日模式的值，ISO `"YYYY-MM-DD"`；空串表示未选（配 `v-model`） |
| `range` | `[string, string]` | — | 区间模式的值（配 `v-model:range`）。传了它就是区间模式 |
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
| `update:modelValue` | `(value: string)` | 单日模式：点中某一天后（面板随即关闭），或点「清除」时传空串 |
| `update:range` | `(value: [string, string])` | 区间模式：每次点击都发。第一下传 `[起点, ""]`，第二下传完整的 `[起, 止]` |

```vue
<UiDatePicker
  v-model:range="span"
  label="统计周期"
  @update:range="reload"
/>
```

```ts
function reload([from, to]: [string, string]) {
  // 只有两端都有值时才是一次完成的选择
  if (!from || !to) return;
  console.log(`查询 ${from} 到 ${to}`);
}
```

**第一下点击也会发 `update:range`**，值是 `[起点, ""]`。这是有意为之：面板顶部
那行起点、日历里的起点高亮都要靠它。使用方判断「选完了没有」看第二个元素是否
为空，不要看事件有没有触发。

**没有「面板打开 / 关闭」事件。** 需要感知展开状态时，用 `UiPopover` 自己搭一个
日历面板，它是受控的。

### 插槽

**没有插槽。** 触发器上的文字、日历的星期表头、区间顶部那行、底部摘要与「清除」
都是内置结构，日期单元格也不开放自定义内容。需要给某些日期加标记（节假日、
不可约、已满）时，用 `UiPopover` + 自己渲染的月历，`UiPopover` 负责定位与关闭。

## ⑤ 边界

- **不做时间选择。** 只有日期，没有时分秒。需要时间请配一个 `UiSelect` 或
  `UiInput type="time"`。
- **没有悬停预览。** 选完起点后，鼠标划过哪一天不会提前显示区间。点第二下
  之后区间立刻完整显示，所以这是「预览弱一点」，不是「结果不对」。
- **`min` / `max` 只禁用格子，不校验。** 它们不会阻止表单提交。用户如果先选了
  合法日期、之后业务代码又收窄了范围，已选中的旧值不会被自动清掉。
- **切月不自动跳回选中值。** 翻到别的月份后关面板再打开，视图停在上次翻到的
  月份，不会跳回已选日期所在月。
- **首屏不读实时时间。** 「今天」在组件初始化时算一次。页面开着跨过零点后，
  「今天」的边框仍停在昨天。
- **不做农历、节假日与禁用日。** 只能按首尾日期卡范围，不能单独禁掉某几天。
- **不做快捷预设。** 没有「近 7 天 / 近 30 天 / 本月」这类按钮，需要时自己
  在面板外面加。

## ⑥ 交互与键盘

- 点击触发器展开日历；点外部或 `Esc` 关闭。
- 单日：点某一天即选中并关闭。
- 区间：第一下选中起点、面板不关闭；第二下选中终点并关闭。顶部那行起点可点，
  跳回它所在的月份。已经有完整区间时，再点某一天会从那天开始一个新区间。
- **点标题「2026 年 10 月」展开年月选择** —— 12 个月一屏，上方可前后翻年。
  区间跨好几年时不用按十几次 `‹`。
- 月份切换按钮带 `aria-label`（「上个月」「下个月」）；翻月不会改变已选日期。
- 超范围的日期是 `disabled` 状态：划掉、不可点、`Tab` 跳过 —— 而不是点了没反应。
- 今天用细边框环、已选中用实心，两者视觉不共用。区间中段用浅色带，与两端的
  实心块区分。
- 读屏：触发器是 `button`，带 `aria-expanded`、`aria-haspopup="dialog"`；
  日历表头是星期文字，每个日期是一个按钮，单日模式下选中的那天带
  `aria-pressed`、今天带 `aria-current="date"`；禁用日带 `disabled` 属性；
  错误与帮助文字进 `aria-describedby`。
- **日期格之间不能用方向键移动**，只能 `Tab` 逐个聚焦。这是当前实现的明确短板，
  长距离选择建议换成原生 `input[type=date]`。
