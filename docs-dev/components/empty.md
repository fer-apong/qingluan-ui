# UiEmpty 空状态

「这里没有内容」时，说清发生了什么、为什么、现在能做什么。

## ① 外观

一块居中的提示区：图标、标题、一句说明、一组动作按钮。虚线边框表示
这里本该有内容。图标 32px 单色；标题 `--fs-body` 半粗；说明 `--fs-ui`、
次要色，最宽 60ch（约 40 个汉字）。

两种最常见的语义各有一个演示。还没创建过：给主按钮引导创建。

<!-- demo: empty -->

```vue
<UiEmpty
  icon="package"
  title="还没有添加产品"
  desc="添加后可以在这里管理产品信息、使用要点和试验数据"
>
  <template #action>
    <button class="btn btn--primary btn--sm" type="button">添加第一个产品</button>
  </template>
</UiEmpty>
```

筛选没结果：动作是撤销条件，用次按钮，不与新任务的主按钮抢注意力。

<!-- demo: empty-filter -->

```vue
<UiEmpty
  icon="search"
  title="没有找到匹配的产品"
  desc="试试更换关键词，或搜索产品编号"
>
  <template #action>
    <button class="btn btn--outline btn--sm" type="button">清除筛选</button>
  </template>
</UiEmpty>
```

`#action` 插槽要给出下一步动作。没有动作的空状态等于死路。

## ② 基础用法

```vue
<script setup lang="ts">
import { UiEmpty } from "ui-standards";
</script>

<template>
  <UiEmpty
    icon="package"
    title="还没有添加产品"
    desc="添加后可以在这里管理产品信息、使用要点和试验数据"
  >
    <template #action>
      <!-- 目前没有 UiButton 组件，按钮用发布类 .btn -->
      <button class="btn btn--primary btn--sm" type="button">添加第一个产品</button>
    </template>
  </UiEmpty>
</template>
```

标题、说明、动作三者缺一不可。只写「暂无数据」是偷懒 —— 用户不知道是
没权限、加载失败、还是真的没有。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `icon` | `string` | `"list-search"` | 图标名：Tabler 名，或 `registerIcons()` 注册的。传 `""` 不显示图标 |
| `title` | `string` | `""` | 标题，**纯文本** |
| `desc` | `string` | `""` | 说明，**纯文本**；要行内结构用 `#desc` 插槽 |
| `titleTag` | `"p" \| "h2" \| "h3" \| "h4" \| "h5" \| "h6"` | `"p"` | 标题渲染成什么元素。默认是段落，不参与标题导航 |

没有尺寸、间距、边框样式一类的属性 —— 这块区域只有一种形态。

**什么时候改 `titleTag`：** 空状态是某个区块里唯一的内容时（整块列表、
整个面板），它实际上就是这个区块的标题。此时传一个与所在层级相符的
`h2`–`h6`，读屏用户才能靠标题导航直接跳到「这里为什么是空的」。

```vue
<UiEmpty
  title-tag="h3"
  icon="mail"
  title="收件箱是空的"
  desc="新消息会出现在这里"
>
  <template #action>
    <button class="btn btn--outline btn--sm" type="button">检查通知设置</button>
  </template>
</UiEmpty>
```

只改变元素标签，不改变视觉：字号、字重、间距仍由 `.empty__title` 决定。

## ④ 事件与插槽

| 插槽 | 内容 | 说明 |
|---|---|---|
| `#icon` | 图标 | 替换默认的 32px 图标；插画也是从这里进 |
| `#title` | 标题内容 | 覆盖 `title`。外层元素由 `titleTag` 决定；默认是 `<p>`，此时内容应为行内 |
| `#desc` | 说明内容 | 覆盖 `desc`。外层 `.empty__desc` 变成 `<div>`，可放行内代码、列表 |
| `#action` | 动作区 | 没有默认内容；不传就不渲染这一块 |

无事件。

### 图标插槽

替换的是图标本身，不是整个图标区 —— 想加底色就自己包一层。换成 `<img>`
或 SVG 同理，插画也从这里进：

<!-- demo: empty-icon -->

```vue
<UiEmpty title="还没有绑定支付方式" desc="绑定后才能开通自动续费">
  <template #icon>
    <span class="empty-icon-badge">
      <UiIcon name="credit-card" :size="32" />
    </span>
  </template>
  <template #action>
    <button class="btn btn--primary btn--sm" type="button">绑定支付方式</button>
  </template>
</UiEmpty>
```

```css
.empty-icon-badge {
  display: inline-flex;
  padding: var(--space-4);
  border-radius: 50%;
  background: var(--surface-tint);
  color: var(--text-brand);
}
```

### 标题插槽

标题插槽替换标题里的**内容**，元素标签由 `titleTag` 决定（默认 `<p>`）。
要并排加徽章、图标时包一层 `inline-flex`：

<!-- demo: empty-title -->

```vue
<UiEmpty icon="credit-card" desc="绑定后才能开通自动续费">
  <template #title>
    <span class="empty-title-row">
      <span>还没有绑定支付方式</span>
      <span class="tag tag--warning">必需</span>
    </span>
  </template>
  <template #action>
    <button class="btn btn--primary btn--sm" type="button">绑定支付方式</button>
  </template>
</UiEmpty>
```

```css
.empty-title-row {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}
```

用了 `#title` 就不要再传 `title`：插槽生效，属性被忽略。

### 说明插槽

`desc` 属性不解析 HTML。说明里要出现行内代码或链接时，用 `#desc`：

<!-- demo: empty-desc -->

```vue
<UiEmpty icon="upload" title="还没有导入任何数据">
  <template #desc>
    <span class="empty-formats">
      支持 <code>.xlsx</code> 与 <code>.csv</code>，单文件不超过 <code>10 MB</code>。
    </span>
  </template>
  <template #action>
    <button class="btn btn--primary btn--sm" type="button">导入文件</button>
  </template>
</UiEmpty>
```

框架不给裸 `<code>` 上样式（那条规则只属于 `.prose`）。要让行内代码
带底色和等宽字体，自己补这几行：

```css
.empty-formats code {
  padding: 2px 6px;
  border-radius: var(--radius-xs);
  background: var(--surface-subtle);
  font-family: var(--font-mono);
  font-size: var(--fs-sm);
}
```

`#desc` 的外层是 `<div>`，放列表、多段文字这类块级内容也不会被拆开。但
它保留 `.empty__desc` 的样式（`--fs-ui`、次要色、60ch），所以只适合一两句
话；整段操作说明应该放到页面上，不要塞进空状态。

只传属性时标题与说明都是 `<p>`，属性值始终按纯文本渲染。

### 多个动作

`#action` 是一条居中、可换行的 flex 行，放几个动作都行。主按钮只给一个，
其余用次按钮或描边按钮：

<!-- demo: empty-actions -->

```vue
<UiEmpty
  icon="package"
  title="还没有添加产品"
  desc="从零新建，或先用模板带入示例数据"
>
  <template #action>
    <button class="btn btn--primary btn--sm" type="button">新建产品</button>
    <button class="btn btn--outline btn--sm" type="button">从模板导入</button>
  </template>
</UiEmpty>
```

## ⑤ 边界

- **不做插图。** 内置只有 32px 单色图标；插画要用 `#icon` 换成 `<img>` 或 SVG。
- **不区分「加载中」与「无数据」。** 加载态用 `UiSkeleton`，两者语义不同，
  别拿空状态顶替加载态。
- **宽度由父容器决定。** 组件不设宽高，也不垂直撑满；在 flex 行里会缩成
  内容宽。要占满剩余空间，由外层给 `flex: 1` 或明确高度。
- **虚线框不可关。** 没有 `flat` / `bordered` 这类属性；嵌在卡片里时接受
  这层框，或自己写标记。
- **标题默认是段落，不是标题元素。** 组件不知道自己在页面的第几层，
  所以默认 `titleTag="p"`，不替你猜 `h2` 还是 `h3`。需要进入读屏的标题
  导航时显式传 `title-tag`。
- **`title` / `desc` 是纯文本。** 不解析 HTML；要结构用对应插槽。
- **不内置动作按钮。** `#action` 必须自己给。只写「暂无数据」等于死路 ——
  用户不知道是没权限、加载失败、还是真的没有。

## ⑥ 交互与键盘

- 组件本身不接收焦点、无键盘行为；焦点与键盘全由 `#action` 里的控件承担。
- **图标是装饰。** 内置图标带 `aria-hidden="true"`，不会被朗读。
- `#icon` 换成 `<img>` 时给 `alt=""`（纯装饰）；图片本身含信息时才写
  `alt`，否则读屏会把它当内容念一遍。
- 读屏按文档顺序朗读标题与说明。默认的 `<p>` 不进入标题导航；
  传 `title-tag` 后才会作为对应层级的标题出现在标题列表里。
- **异步变成空状态时不会主动播报。** 组件没有 `role="status"` 也没有
  `aria-live`；由「有数据」切换到「没有数据」时，需要播报就给外层加
  `role="status"` 或 `aria-live="polite"`。
