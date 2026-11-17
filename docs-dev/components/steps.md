# UiSteps 步骤条

显示多步流程进行到哪一步。

## ① 外观

纯展示的步骤条，三种状态同时可见：

- **已完成**：实心品牌色圆形 + 对勾，连接线也变为品牌色
- **当前**：圆形描边为品牌色、数字为品牌色，外圈一层浅色光晕，标题加粗
- **未开始**：灰色描边圆形 + 序号，标题次要色

演示是三步、当前停在第 2 步（第 1 步已完成、第 3 步未开始）：

<!-- demo: steps -->

```vue
<UiSteps :items="items" :active="1" label="发布流程" />
```

```ts
const items = [
  { label: "填写资料" },
  { label: "确认信息" },
  { label: "提交审核" },
];
```

`active` 从 0 开始；越界时钳到首项 / 末项，不改父级的值。

### 停在第 1 步

没有已完成项时，只有「当前」与「未开始」两态：

<!-- demo: steps-start -->

```vue
<UiSteps :items="items" :active="0" label="发布流程" />
```

```ts
const items = [
  { label: "填写资料" },
  { label: "确认信息" },
  { label: "提交审核" },
];
```

### 走完最后一步

`active` 指向末项时全部为已完成，没有「未开始」：

<!-- demo: steps-end -->

```vue
<UiSteps :items="items" :active="2" label="发布流程" />
```

```ts
const items = [
  { label: "填写资料" },
  { label: "确认信息" },
  { label: "提交审核" },
];
```

### 步数多时

每项有最小宽度，放不下就**横向滚动**，不会把标题压成一字一行：

<!-- demo-layout: stack -->
<!-- demo: steps-many -->

```vue
<UiSteps :items="items" :active="4" label="发布流程" />
```

```ts
const items = [
  { label: "填写资料" },
  { label: "确认信息" },
  { label: "提交审核" },
  { label: "等待审批" },
  { label: "支付" },
  { label: "发货" },
  { label: "收货" },
  { label: "评价" },
  { label: "完成" },
];
```

**窄屏（≤640px）自动转纵向**：横向排不下三步以上，纵向靠左侧一条线表达顺序，
连接线隐藏。

### 纵向（主动指定）

<!-- demo-layout: stack -->
<!-- demo: steps-vertical -->

```vue
<UiSteps :items="approvalSteps" :active="2" direction="vertical" label="审批流程" />
```

```ts
const approvalSteps = [
  { id: "submit", label: "提交申请" },
  { id: "finance", label: "财务审核" },
  { id: "manager", label: "总经理审批" },
  { id: "pay", label: "打款" },
];
```

**`direction="vertical"` 与「窄屏自动退化」不是同一件事：**

| | 窄屏退化（≤640px） | `direction="vertical"` |
|---|---|---|
| 触发 | 视口宽度 | 显式传参 |
| 布局 | 只是堆叠起来 | 序号在左、竖线在左、文字在右 |
| 连接线 | **隐藏** | 保留 |
| 用途 | 横排塞不下时的妥协 | 窄栏 / 侧边栏里的审批流本体 |

要做窄栏审批流、侧边栏流程，**用 `direction="vertical"`** ——
靠窄屏退化得到的只是「堆起来」，没有纵向布局的线与对齐。

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiSteps } from "ui-standards";

const items = [
  { label: "填写资料" },
  { label: "确认信息" },
  { label: "提交审核" },
];

/* 进度自己持有：提交成功后往前走一步 */
const active = ref(0);

function next() {
  if (active.value < items.length - 1) active.value += 1;
}
</script>

<template>
  <UiSteps :items="items" :active="active" label="发布流程" />
  <button class="btn btn--primary" type="button" @click="next">下一步</button>
</template>
```

**组件不推进进度**，`active` 由你更新。需要「点第几步就看第几步的内容」
用 `UiStepTabs`。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `items` | `StepItem[]` | — | **必需**。字段见下表；空数组时不渲染 |
| `active` | `number` | `0` | 当前步骤索引，从 0 开始；越界时钳到首项 / 末项 |
| `label` | `string` | `"步骤"` | 步骤条的可访问名称（`<ol aria-label>`） |
| `direction` | `"default" \| "vertical"` | `"default"` | 纵向时序号在左、竖线在左 |

`StepItem` 的字段：

| 字段 | 类型 | 说明 |
|---|---|---|
| `label` | `string` | 步骤标题 |
| `id` | `string \| number` | 唯一标识，用作渲染 key。省略时用下标 |
| `title` | `string` | 兼容字段，等同 `label`。两者都给时 `label` 优先 |

`label` 与库内其他列表组件（`UiStepTabs` / `UiSideNav` / `UiTabs` /
`UiSegmented`）一致，新代码用它。

## ④ 事件与插槽

无事件、无插槽。步骤内容完全由 `items` 与 `active` 决定。

## ⑤ 边界

- **只有 `vertical` 一个变体，没有 `horizontal`。** `default` 就是横向；
  再造一个名字会让「不传」与「传 horizontal」变成两个语义相同的状态。
- **`direction="vertical"` 在窄屏不退化**，它本来就是纵向。

- **不可点击步骤跳转。** 步骤条只表示进度，流程控制由外层按钮负责。
  需要点标签切内容用 `UiStepTabs`。
- **没有 `desc` / 说明行。** 每步只有标题与序号标记。要副标题、时间、
  负责人这类信息，自己在步骤条下方补一段，或改用 `UiStepTabs` 的面板。
- **不支持自定义步骤图标。** 只有序号与对勾两种标记。
- **不自动推进。** `active` 自己更新；组件不认识「提交成功」这类业务事件。
- **步数多时横向滚动，不折行堆叠。** 每项有最小宽度，容器放不下就滚动。
  超过 7–8 步时更该考虑拆成阶段，而不是继续加项。
- **窄屏转纵向。** ≤640px 时改为竖排、连接线隐藏，不是可配置项。

## ⑥ 交互与键盘

- **纯展示，不可点击、不可聚焦。** 不在 Tab 顺序里，也不响应方向键。
- **读屏**：外层是 `<ol aria-label>`，按顺序朗读每一项。每项读作
  「填写资料、已完成」「确认信息、当前步骤」「提交审核、未开始」——
  对勾、高亮、序号这些视觉差别读屏拿不到，所以状态由一段仅读屏可见的
  文字补上。当前项另带 `aria-current="step"`。
- **序号不单独朗读**：标记层带 `aria-hidden`，顺序由 `<ol>` 表达，
  否则会先听到「1、2、3」再听一遍标题。
- **文案跟随语言**：状态文字走语言包（`UiLocaleProvider`），切到英文后
  读作 "Completed" / "Current step" / "Not started"。
