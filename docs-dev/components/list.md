# UiList 列表

竖排条目列表：图标 + 标题 / 说明 + 右侧元信息，可选分隔线，整项可点或跳转。

## ① 外观

每项一行，从左到右三部分：图标（可选）、主体（标题 + 说明）、右侧元信息
（可选）。`divided` 控制条目之间是否画分隔线。

可点的一整行铺满列表宽度，悬停时整行加底色、标题与图标转品牌色。

### 整列都是链接

每一项都带 `href`，点了就跳 —— 不需要 `interactive`：

<!-- demo: list -->

```vue
<UiList :items="items" divided />
```

```ts
const items = [
  { title: "笔记本电脑", desc: "型号 A1 · 在售", href: "#a1" },
  { title: "显示器", desc: "27 寸 · 在售", href: "#m27" },
  { title: "键鼠外设", desc: "三件套 · 在售", href: "#kit" },
];
```

有 `href` 就渲染成 `<a>`：右键可「在新标签打开」、状态栏能预览地址、
`Enter` 由浏览器处理。

### 整列都是按钮

没有落地页，点了要在原地做事（导出、归档、清理）。开 `interactive`，
每一项渲染成 `<button>`：

<!-- demo: list-buttons -->

```vue
<template>
  <UiList :items="items" divided interactive @select="onSelect" />
  <p v-if="picked" class="picked">已执行：{{ picked }}</p>
</template>
```

```ts
import { ref } from "vue";

const items = [
  { title: "导出本月报表", desc: "生成 xlsx，约 2 秒" },
  { title: "归档已完成的订单", desc: "归档后不在列表内显示" },
  { title: "清理失效的优惠券", desc: "不可撤销" },
];

const picked = ref("");

function onSelect(item: { title: string }) {
  picked.value = item.title;
}
```

```css
.picked { margin-top: var(--space-3); font-size: var(--fs-sm); color: var(--text-brand); }
```

**开了 `interactive` 就必须接 `@select`。** 不接的话这些项会渲染成可聚焦、
有悬停底色的按钮，点下去却什么都不发生 —— 比不可点更糟。

### 两种混用

同一个列表里可以既有链接又有按钮：带 `href` 的项是链接，其余项是按钮。
**两者外观相同**（都是可点的整行），区别只有行为：

| | 链接项（有 `href`） | 按钮项（`interactive`） |
|---|---|---|
| 渲染 | `<a>` | `<button>` |
| 点击 / `Enter` | 跳转 | 发 `select` |
| 右键 | 「在新标签打开」 | 无菜单 |

所以**要么整列都带 `href`、要么整列都是按钮**，只在确实需要时才混 ——
外观一样、行为不一样，用户点开之前无法预判。

### 字段齐全

图标、说明、右侧元信息、链接同时出现：

<!-- demo: list-rich -->

```vue
<UiList :items="items" divided />
```

```ts
const items = [
  { title: "本周新增订单", desc: "较上周增长 12%", icon: "list", meta: "128", href: "#orders" },
  { title: "待处理退款", desc: "超时 24 小时的需优先处理", icon: "receipt", meta: "6", href: "#refunds" },
  { title: "成员", desc: "3 人待接受邀请", icon: "users", meta: "24", href: "#members" },
];
```

五项字段同时出现，其中 `icon`、`meta`、`href` 都是可选的。
有 `href` 就是链接，不需要再开 `interactive`。

`meta` 是右侧一列，用等宽数字（`tabular-nums`），适合数量、时间、状态这类
需要纵向对齐的短信息。

### 不带分隔线、不可点

`divided=false`、不给 `href`、不开 `interactive` 时是纯展示列表：
没有分隔线、不可聚焦、没有悬停态。

<!-- demo: list-plain -->

```vue
<UiList :items="items" :divided="false" />
```

```ts
const items = [
  { title: "笔记本电脑", desc: "型号 A1" },
  { title: "显示器", desc: "27 寸" },
];
```

## ② 基础用法

```vue
<script setup lang="ts">
import { UiList } from "ui-standards";

const items = [
  { title: "笔记本电脑", desc: "型号 A1" },
  { title: "显示器", desc: "27 寸" },
];

function onSelect(item: { title: string }, index: number) {
  console.log(item, index);
}
</script>

<template>
  <UiList :items="items" interactive @select="onSelect" />
</template>
```

`select` 带上被点的那一项和它的下标。「打开抽屉、打点统计」这类点完还要做事的
场景都用它；纯跳转用 `href` 即可，不必自己接事件。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `items` | `ListItem[]` | — | **必需**。字段见下表 |
| `divided` | `boolean` | `true` | 条目之间画分隔线 |
| `interactive` | `boolean` | `false` | 没有 `href` 的项整项可点（渲染成按钮并发 `select`） |

`ListItem` 的字段：

| 字段 | 类型 | 说明 |
|---|---|---|
| `title` | `string` | **必需**。标题 |
| `id` | `string \| number` | 唯一标识，用作渲染 key。省略时用下标 |
| `desc` | `string` | 说明文字，显示在标题下一行 |
| `icon` | `string` | 左侧图标名（内置图标，或 `registerIcons()` 注册的） |
| `meta` | `string` | 右侧元信息，单行不换行、数字等宽 |
| `href` | `string` | 链接地址。给了就渲染成 `<a>`，点击走原生导航 |

**静态列表用下标当 key 没问题，动态列表一定要给 `id`** —— 否则删掉中间一项
时，后面各项的 DOM 会被复用，输入框里的内容会串行。

**链接字段在全库统一叫 `href`。** `UiList` 的 `href`、`UiBreadcrumb` 的
`href`、`UiCard` 的 `href`、`UiPopover` 菜单项的 `href`、`UiSideNav` 的
`href`、`UiSiteHeader` / `UiSiteFooter` 链接项的 `href` —— 没有 `url`、
`link`、`to` 这类别名，也不需要按组件重新记一次。

## ④ 事件与插槽

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `select` | `(item: ListItem, index: number) => void` | 点击可点项时。链接项也会发（在浏览器跳转之前） |

无插槽。条目只有「图标 + 标题/说明 + 元信息」这几块，需要缩略图、
右侧按钮或多行自定义结构时，自己写 `<ul>` 或用 `UiCard`。

## ⑤ 边界

- **不支持多列。** 永远单列纵向。
- **不支持自定义条目渲染。** 只有图标、标题、说明、元信息四样，不能放缩略图
  或右侧操作按钮。需要更复杂的结构请自己写 `<ul>`，或用 `UiCard`。
- **不做虚拟滚动。** 上千条会全部渲染进 DOM。长列表请自己分页
  （配 `UiPagination`）或做虚拟化。
- **没有拖拽排序。** 需要排序时自己做，或换成可排序的表格。
- **`meta` 不换行。** 它是一列定宽信息，太长会挤压标题区；状态类文字请用
  标签，不要塞进 `meta`。
- **`href` 只接受字符串地址，不认路由。** 需要框架的客户端跳转时就监听
  `select` 自己 `router.push`，别指望组件识别 `router-link`。
- **`title` 与 `desc` 都是纯文本。** 不解析 HTML。
- **`href` 有值时不再需要 `interactive`。** 那时这一项是原生链接，
  键盘、右键、状态栏预览都由浏览器提供；再开 `interactive` 只是让其余项
  变成按钮，对链接项没有额外影响。

## ⑥ 交互与键盘

- **链接项**（有 `href`）：原生 `<a>`，`Enter` 跳转、右键可「在新标签打开」。
- **按钮项**（`interactive` 且没有 `href`）：原生 `<button>`，`Enter` 与
  `Space` 都触发 `select`，`Space` 不会滚动页面（原生按钮行为）。
- **纯展示项**：`<div>`，不可聚焦、没有悬停态。
- **开了 `interactive` 就一定要接 `@select`。** 否则没有 `href` 的项会渲染成
  可聚焦、有悬停底色的按钮，点下去却没有任何反应 —— 这比不可点更糟。
- **焦点可见**：`--focus-ring`；悬停时整行加底色、标题与图标转品牌色。
- **读屏**：容器是 `<ul>`，每项是 `<li>`（保持 `listitem` 角色）。可点的那
  一行在 `<li>` 内部，是 `<a>` 或 `<button>` —— 列表项数与可点元素数是两套
  独立信息，读屏既能听出「共 N 项」，也能听出「其中哪些可以点」。
