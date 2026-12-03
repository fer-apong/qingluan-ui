# UiBreadcrumb 面包屑

显示当前位置在层级里的路径。最后一项是当前页，不可点击。

## ① 外观

一行小字加分隔符的路径导航：链接是次要色，当前页是最重的一档，分隔符由
CSS 伪元素画（不进 DOM，读屏不会念出斜杠）。

三级路径，中间层是链接、末项是当前页：

<!-- demo: breadcrumb -->

```vue
<UiBreadcrumb :items="items" />
```

```ts
const items = [
  { label: "首页", href: "#home" },
  { label: "产品", href: "#products" },
  { label: "型号 A1" },
];
```

**最后一项没有 `href`**，渲染成纯文本并带 `aria-current="page"` ——
当前位置不该是可点的。即使给最后一项传了 `href`，组件也不会把它变成链接。

> ①段三个演示的 `href` 用的是页内锚点，点了不会离开本页。真实项目里换成
> 实际地址，写法见 ② 段。

### 中间层没有地址

中间层是分组、暂时没有落地页时就不传 `href`。它渲染成中性色文字：
既不是链接（不可聚焦），也不是当前页（不带 `aria-current`、不加粗）。

<!-- demo: breadcrumb-group -->

```vue
<UiBreadcrumb :items="items" />
```

```ts
const items = [
  { label: "首页", href: "#home" },
  { label: "设置" },
  { label: "成员", href: "#team" },
  { label: "角色权限" },
];
```

### 层级深时折叠

组件**不做折叠**，折叠就是裁 `items`。下面这条路径原本是六层
（首页 / 供应链 / 采购 / 供应商 / 华东区 / 合同明细），裁成
「首项 + `…` + 末两项」后是这样：

<!-- demo: breadcrumb-folded -->

```vue
<UiBreadcrumb :items="items" />
```

```ts
const items = [
  { label: "首页", href: "#home" },
  { label: "…" }, // 折叠标记：不带 href，渲染成不可点的中性文字
  { label: "华东区", href: "#east" },
  { label: "合同明细" },
];
```

裁剪发生在你的数据层（按层级深度算要留几项）：

```ts
function foldPath(items: BreadcrumbItem[], keepTail = 2): BreadcrumbItem[] {
  const keep = keepTail + 1;
  if (items.length <= keep + 2) return items;
  return [
    items[0]!,
    { label: "…" },
    ...items.slice(-keep),
  ];
}
```

- **`…` 就是一项普通数据。** 它不带 `href`，于是自动拿到「不可点、中性色」
  的分组样式 —— 不需要为折叠在组件里加状态。
- **折叠标记不给 `href`，也不做点击展开。** 点开要露出被折掉的哪几层、
  是弹层还是直接跳中间某一层，每个产品答案都不同；一旦做成点击展开，
  组件就得替你定这条交互。
- **换行由 CSS 处理。** 没折叠的路径长到放不下时会换行（`.breadcrumb`
  是 `flex-wrap: wrap`），不会横向滚动 —— 滚动条会把末项推到可视区外，
  而那正是读者最需要看到的一项。

## ② 基础用法

```vue
<script setup lang="ts">
import { UiBreadcrumb } from "ui-standards";

const items = [
  { label: "首页", href: "/" },
  { label: "产品", href: "/products" },
  { label: "型号 A1" },
];
</script>

<template>
  <UiBreadcrumb :items="items" />
</template>
```

**`items` 是纯数据，组件不认识路由。** 从当前路由反推路径要你自己做 ——
路由表里有层级信息（父路由、面包屑元数据），组件拿到的只是一个扁平数组。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `items` | `BreadcrumbItem[]` | — | **必需**。字段见下表；空数组时不渲染任何内容 |
| `label` | `string` | `"面包屑"` | 导航的可访问名称（`<nav aria-label>`） |

`BreadcrumbItem` 的字段：

| 字段 | 类型 | 说明 |
|---|---|---|
| `label` | `string` | 显示文字。**最后一项必须有**，其余项也应有 |
| `href` | `string` | 链接地址。**最后一项忽略**；中间层省略即渲染成不可点的分组文字 |
| `text` | `string` | 兼容字段，等同 `label`。两者都给时 `label` 优先 |

折叠标记（`…`）也是一项普通数据：只给 `label`、不给 `href`，即渲染成
不可点的中性文字。

`label` 与 `text` 是同一个含义的两个名字。`label` 与库内其他列表组件
（`UiSideNav` / `UiTabs` / `UiSegmented`）一致，新代码用它。

## ④ 事件与插槽

无事件、无插槽。路径完全由 `items` 决定。

分隔符不可配置（固定 `/`）。要换成 `›` 或图标，目前只能通过
`@layer overrides` 覆盖：

```css
@layer overrides {
  .breadcrumb__item + .breadcrumb__item::before { content: "›"; }
}
```

## ⑤ 边界

- **不做折叠。** 层级深时换行，不把中间层折成省略号。折叠靠裁 `items`：
  留首项 + 一个 `…` + 末几项（见 ① 段「层级深时折叠」）。
  「点省略号后看到什么」是产品决策，组件不该猜。
- **不自动根据路由生成。** 路由表里的父子关系要你自己映射成 `items`。
- **不提供分隔符插槽。** 分隔符固定 `/`，换箭头或图标只能覆盖样式（见 ④ 段）。
  做成插槽会让「分隔符该不该被读屏念出来」重新变成使用方的责任，
  而这件事组件已经用伪元素处理掉了。
- **空数组时不渲染。** 没有路径就整块不出现，不画一个空的 `<nav>`。
- **不要用它做主站导航。** 它是辅助定位：主导航用 `UiSiteHeader`，
  后台的层级导航用 `UiSideNav`。
- **不截断单层文字。** 某一层名称特别长时会把整行挤开（然后换行），组件不做
  `text-overflow`。超长名称应在传进来之前裁短 —— 面包屑里每一项都是一个
  位置名，省略后读者就分不清是哪一层了。

## ⑥ 交互与键盘

- **有 `href` 的项**渲染成链接：可聚焦、`Enter` 跳转、右键可「在新标签打开」。
  焦点环用 `--focus-ring`。
- **最后一项**是纯文本，不可聚焦，带 `aria-current="page"`。
- **中间层没有 `href`** 时也不可聚焦（它不是链接，只是分组名）。
  折叠标记 `…` 走的是同一条路径，读屏会把它当文字念出来。
- **读屏**：外层是 `<nav aria-label="面包屑">` + `<ol>`，读作
  「面包屑 导航，N 项」。分隔符是伪元素，不会被念成「斜杠」。
  同一页有两个 `<nav>` 时用 `label` 区分。
- **窄屏**：路径换行而不是横向滚动 —— 滚动条会把末项（当前页）推到可视区外，
  而那正好是读者最需要看到的一项。
