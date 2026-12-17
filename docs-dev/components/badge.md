# UiBadge 状态标签

表格状态列、列表元信息里的彩色小标签。语义四档 + 中性灰，文字与底色的配对沿用 Foundation 的 `.tag` 类 —— 组件补的是语义语气这一个开关，不引入第二套配色。

**标签 ≠ 角标。** 未读数、待办数这类「必须一眼看见」的计数用 [UiCountBadge 计数角标](count-badge.html)——那是一个独立的警报形态组件（饱和红底白字），不要拿状态标签冒充。

## ① 外观

### 六档语气

<!-- demo-layout: stack -->
<!-- demo: badge-neutral -->

```vue
<UiBadge text="草稿" />
```

中性是默认档：没有语义指向的状态（草稿、归档）用它。

<!-- demo-layout: stack -->
<!-- demo: badge-success -->

```vue
<UiBadge tone="success" text="已通过" />
```

成功档：审批通过、同步完成、已生效。

<!-- demo-layout: stack -->
<!-- demo: badge-warning -->

```vue
<UiBadge tone="warning" text="待审核" />
```

警告档：待审核、额度不足 —— 需要人看一眼但还不是错误。

<!-- demo-layout: stack -->
<!-- demo: badge-error -->

```vue
<UiBadge tone="error" text="已驳回" />
```

错误档：已驳回、同步失败。

<!-- demo-layout: stack -->
<!-- demo: badge-info -->

```vue
<UiBadge tone="info" text="进行中" />
```

信息档：进行中、处理中这类中性提示。它比借 brand 档合适 —— brand 随主色变，语义应该固定。

<!-- demo-layout: stack -->
<!-- demo: badge-brand -->

```vue
<UiBadge tone="brand" text="置顶" />
```

品牌档：随主色变的强调（置顶、官方）。**语义与主色无关的状态不要用它** —— 换主色后含义就漂了。

## ② 基础用法

```vue
<script setup lang="ts">
import { UiBadge } from "ui-standards";
</script>

<template>
  <UiBadge tone="success" text="已通过" />
</template>
```

放进表格状态列：

```vue
<UiDataTable :columns="columns" :data="rows" caption="用户列表">
  <template #cell-status="{ value }">
    <UiBadge :tone="toneOf(value)" :text="value" />
  </template>
</UiDataTable>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `tone` | `"neutral" \| "brand" \| "success" \| "warning" \| "error" \| "info"` | `"neutral"` | 语义语气 |
| `text` | `string` | `""` | 文字；也可用默认插槽 |
| `variant` | `"soft" \| "outline"` | `"soft"` | 形态。soft = 语义浅底（默认）；outline = 透明底 + 弱化中性描边——列表里大量重复的状态用它，正常态安静、异常态靠语义色文字可辨 |

## ④ 事件与插槽

**没有事件。** 标签不是交互元素；要「点标签筛选」的话在外层自己包链接或按钮。

| 插槽 | 作用域 | 用途 |
|---|---|---|
| 默认插槽 | — | 覆盖 `text`；**图标 + 文字的组合放这里**（图标走 currentColor 跟随语义文字色），outline 形态下即 shadcn 的状态徽标样式 |

## ⑤ 边界

- **不做「点标签出菜单」。** 标签是状态展示；要操作就别把它画成标签。
- **状态必须带文字。** 红绿色盲分不出成功与错误两档底色，信息要落在文字上 —— 只换成色点等于丢信息。
- **不做尺寸档。** 标签只有一种尺寸（12px 字号、6px 圆角）；要更大的强调块用 UiAlert。
- **不做可删除标签。** 可删除的筛选项是 UiFilterChips 的职责，两者的交互契约不同。
- **`tone` 是开关不是调色板。** 想要别的颜色，说明这不是「状态」，用 `.tag` 类自己写或换组件。

## ⑥ 交互与键盘

- **没有交互。** 不可聚焦、不进 Tab 顺序、不响应点击。
- **读屏**：渲染为带文字的行内元素，念出文字本身；没有额外角色 —— 状态的含义在文字里，不在装饰里。
- **在表格状态列里使用时**，格子内容随行的读法走，不需要给标签加 `aria-label`。
