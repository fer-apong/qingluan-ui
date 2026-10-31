# UiTabs 标签页

在一组内容面板之间切换。既可以是纯文字内容，也可以是复杂结构。

## ① 外观

两种形态：下划线式（内容型切换，选中态是品牌色 2px 下划线）与药丸式
（筛选用，选中项是实心块）。内容可以直接写在 `tabs` 数组里。

演示上下两块：内容型与药丸式各一组。

<!-- demo: tabs -->

```vue
<UiTabs v-model="active" :tabs="tabs" label="产品资料" />
```

```ts
const tabs = [
  { id: "product", label: "产品介绍", content: "……" },
  { id: "usage", label: "使用要点", content: "……" },
];
```

药丸式：

```vue
<UiTabs v-model="active" variant="pill" :tabs="tabs" label="品类筛选" />
```

内容优先级：具名插槽 > `content` 字段 > 默认插槽。


## ② 基础用法（传数组即用）

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiTabs } from "ui-standards";

const active = ref("product");
const tabs = [
  { id: "product", label: "产品介绍", content: "这是产品介绍的内容。" },
  { id: "usage", label: "使用要点", content: "这是使用要点的内容。" },
  { id: "data", label: "试验数据", content: "这是试验数据的内容。" },
];
</script>

<template>
  <UiTabs v-model="active" :tabs="tabs" label="产品资料" />
</template>
```

复杂内容用具名插槽（插槽名就是 `tab.id`）：

```vue
<UiTabs v-model="active" :tabs="tabs" label="产品资料">
  <template #product>
    <h3>产品介绍</h3>
    <p>可以放任意结构。</p>
  </template>
  <template #usage>…</template>
  <template #data>…</template>
</UiTabs>
```

药丸式（筛选场景，可带图标与计数）：

```vue
<UiTabs
  v-model="active"
  variant="pill"
  label="品类筛选"
  :tabs="[
    { id: 'all', label: '全部', count: 128, icon: 'list' },
    { id: 'laptop', label: '笔记本电脑', count: 42 },
    { id: 'monitor', label: '显示器', count: 36 },
  ]"
/>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `tabs` | `TabItem[]` | — | **必需**。每项 `{ id, label, content? }` |
| `modelValue` | `string` | — | 当前 `tab.id`。不传则组件自己管 |
| `label` | `string` | 语言包默认 | `tablist` 的可访问名称 |
| `variant` | `"underline" \| "pill"` | `"underline"` | 下划线式（内容切换）/ 药丸式（筛选） |

`TabItem`：

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | `string` | **必需**。唯一标识，同时用作具名插槽名 |
| `label` | `string` | **必需**。标签上显示的文字 |
| `content` | `string` | 可选。面板内容，纯文字或简单 HTML |
| `icon` | `string` | 可选。Tabler 图标名，渲染在文字前 |
| `count` | `number` | 可选。计数角标，读屏念作「N 项」 |

**内容优先级**：同名具名插槽 > `content` 字段 > 默认插槽。

## ④ 事件与插槽

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: string) => void` | 切换标签时（点击或方向键都触发） |

**插槽**：

| 插槽 | 内容 |
|---|---|
| `#<tab.id>` | 该标签面板的内容，优先级最高 |
| 默认插槽 | 所有面板共用同一段内容。仅用于演示或占位 |

## ⑤ 边界

**药丸式（`variant="pill"`）与分段控件的区别**：药丸式能带计数、能横向滚动，
且每个标签对应一个内容面板；分段控件只切状态，没有面板。

- **`count` 只会渲染成数字 + "项"。** 需要「3 条 / 3 人」这类单位，请自己拼结构或
  用插槽；组件不提供单位自定义。
- **`icon` 只接受内置图标名。** 想放自定义 SVG 或徽标，请用具名插槽自己渲染标签。
- **不支持标签溢出滚动以外的布局控制。** 标签多时横向滚动，不换行、不折叠成菜单。
- **面板切换是 `v-show`，不是 `v-if`。** 所有面板都会挂载（便于保状态），
  内容很多时注意首屏开销。
- **不做路由联动。** 当前标签不会写进 URL，刷新后回到第一项（除非你用
  `v-model` 自己持久化）。
- **`content` 字段是纯字符串，不做 XSS 过滤之外的解析。** 需要富文本请用具名插槽
  并在自己侧处理。
- **不是分段控件。** 分段控件只切状态、没有面板，且用 `aria-pressed`；
  需要"点标签换内容"才是标签页。

## ⑥ 交互与键盘

- 点击标签切换，面板立即换（不需要再按 Enter）。
- 键盘：`←` `→` 在标签间移动并切换，`Home` / `End` 跳首尾。
  这是 roving tabindex —— 只有当前标签是 `tabindex="0"`，其余为 `-1`，
  所以 `Tab` 键会直接离开整组标签，不会逐个停留。
- 面板带 `tabindex="0"`，键盘用户按 `Tab` 可以进入面板读内容。
- 读屏：`role="tablist"` / `role="tab"` / `role="tabpanel"` 齐全；
  `aria-controls` 与 `aria-labelledby` 双向关联；切换时自动更新。
