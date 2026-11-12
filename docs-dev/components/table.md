# UiTable 表格

普通表格。**不是数据表格** —— 没有 `columns` / `rows` 数据模型，不认识任何字段名，
表头与单元格都由插槽写。

它只负责三件「漏了不报错、但只有键盘与读屏用户会撞上」的事：`caption` 必填、
滚动区域可聚焦、语义角色正确。

## ① 外观

表格样式来自 `.table` 这套类，组件与手写 HTML 结果完全一致。

**宽度够就一定是表格形态 —— 但判据是这张表自己的容器宽度，不是屏幕宽度。**
下面三段演示都用整行排版（854px）所以是表格；把同样的表放进 400px 的侧栏，
桌面宽屏上也会变卡片。这不是 bug：400px 里排四列本来就放不下。

<!-- demo-layout: stack -->
<!-- demo: table-basic -->

```vue
<UiTable caption="构建产物体积">
  <template #head>
    <tr>
      <th scope="col">文件</th>
      <th scope="col" class="num">体积</th>
      <th scope="col">说明</th>
    </tr>
  </template>
  <tr v-for="f in assets" :key="f.name">
    <th scope="row" data-label="文件" class="mono">{{ f.name }}</th>
    <td data-label="体积" class="num">{{ f.size }}</td>
    <td data-label="说明">{{ f.note }}</td>
  </tr>
</UiTable>
```

三列：名称（行标题，`<th scope="row">`）、数字（`class="num"` 右对齐 + 等宽字形）、
说明文字。

### 标题默认只给读屏

`caption` 是**必填**的，但默认**视觉隐藏**（`.u-sr-only`）。

理由：它是读屏用户在表格导航里区分「哪张表」的唯一依据，但视觉上每张表上方
多一行字会明显改变页面观感。需要显示时传 `caption-visible`：

<!-- demo-layout: stack -->
<!-- demo: table-caption-visible -->

```vue
<UiTable caption="构建产物体积" caption-visible>
  <template #head>
    <tr><th scope="col">文件</th><th scope="col" class="num">体积</th></tr>
  </template>
  <tr v-for="f in assets" :key="f.name">
    <th scope="row" data-label="文件" class="mono">{{ f.name }}</th>
    <td data-label="体积" class="num">{{ f.size }}</td>
  </tr>
</UiTable>
```

### 卡片模式

容器窄到放不下时，**每一行转成一张卡片**，横排、排不下换行：

<!-- demo-layout: stack -->
<!-- demo: table-cards -->

```vue
<!-- 外面这层窄舞台只为演示 —— 真实页面不要加 -->
<div style="max-width: 420px">
  <UiTable caption="属性表" responsive="cards">
    <template #head>
      <tr>
        <th scope="col">属性</th>
        <th scope="col">类型</th>
        <th scope="col">默认</th>
      </tr>
    </template>
    <tr v-for="p in props4" :key="p.name">
      <th scope="row" data-label="属性" class="mono">{{ p.name }}</th>
      <td data-label="类型" class="mono">{{ p.type }}</td>
      <td data-label="默认" class="mono">{{ p.default }}</td>
    </tr>
  </UiTable>
</div>
```

卡片里的每个字段是「标签：值」两段，**标签来自单元格自己的 `data-label`**。
组件不知道列名，`::before` 也不知道——这是「不要列模型」的必然代价。

### 合计行

`#foot` 渲染 `<tfoot>`，自带一条加重上边框：

<!-- demo-layout: stack -->
<!-- demo: table-foot -->

```vue
<UiTable caption="第三季度收入" caption-visible>
  <template #head>
    <tr>
      <th scope="col">月份</th>
      <th scope="col" class="num">收入</th>
      <th scope="col" class="num">成本</th>
    </tr>
  </template>
  <tr v-for="m in months" :key="m.month">
    <th scope="row" data-label="月份">{{ m.month }}</th>
    <td data-label="收入" class="num">{{ m.revenue }}</td>
    <td data-label="成本" class="num">{{ m.cost }}</td>
  </tr>
  <template #foot>
    <tr>
      <th scope="row">合计</th>
      <td class="num">¥ 4,146,000</td>
      <td class="num">¥ 2,392,000</td>
    </tr>
  </template>
</UiTable>
```

## ② 基础用法

```vue
<script setup lang="ts">
import { UiTable } from "ui-standards";

const rows = ref([]);
onMounted(async () => {
  rows.value = await fetch("/api/orders").then((r) => r.json());
});
</script>

<template>
  <UiTable caption="订单列表">
    <template #head>
      <tr>
        <th scope="col">订单号</th>
        <th scope="col" class="num">金额</th>
      </tr>
    </template>
    <tr v-for="o in rows" :key="o.id">
      <th scope="row" data-label="订单号" class="mono">{{ o.id }}</th>
      <td data-label="金额" class="num">{{ o.amount }}</td>
    </tr>
  </UiTable>
</template>
```

**`v-for` 与 `data-label` 互不影响。** 循环的是值与 `key`，`data-label="金额"`
是模板里的静态字符串，每次循环原样复制。接口数据、静态数据、计算属性都一样。

只有**列也是动态的**（接口返回列定义）时，`data-label` 才要从列定义取：

```vue
<td v-for="col in cols" :key="col.key" :data-label="col.label">
  {{ row[col.key] }}
</td>
```

这种情况你已经持有列定义 —— 列模型该在使用方，组件只消费。

### 不用组件：只用两个类

**组件不是必须的。** 表格的样式全挂在 `.tablewrap` + `.table` 两个类上，
手写 HTML 与用组件得到**同样的外观、同样的无障碍属性**：

<!-- demo: table-css-plain -->

```html
<div class="tablewrap" tabindex="0" role="region" aria-label="构建产物体积">
  <table class="table">
    <caption class="u-sr-only">构建产物体积</caption>
    <thead>
      <tr>
        <th scope="col">文件</th>
        <th scope="col" class="num">体积</th>
        <th scope="col">说明</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row" class="mono">main.css</th>
        <td class="num">276.3 KB</td>
        <td>全站样式入口</td>
      </tr>
      <tr>
        <th scope="row" class="mono">main.js</th>
        <td class="num">452.5 KB</td>
        <td>文档站运行时</td>
      </tr>
      <tr class="hl">
        <th scope="row" class="mono">合计</th>
        <td class="num">728.8 KB</td>
        <td>未压缩</td>
      </tr>
    </tbody>
  </table>
</div>
```

三件事手动写对了，就和组件一样：

- **`.tablewrap` 上的三件套**：`tabindex="0"`（键盘能进去横向滚动）、
  `role="region"`、`aria-label`（聚焦时念出这是哪张表）
- **`<caption>`** —— 视觉隐藏用 `u-sr-only`，但不能省
- **`scope`** —— 列头 `col`、行标题 `row`

**卡片模式手写也一样**，加 `table--cards` 类并给每个单元格 `data-label`：

<!-- demo-layout: stack -->
<!-- demo: table-css-cards -->

```html
<!-- 外面这层窄舞台只为演示 —— 真实页面不要加 -->
<div style="max-width: 420px">
  <div class="tablewrap" tabindex="0" role="region" aria-label="属性表">
    <table class="table table--cards">
      <caption class="u-sr-only">属性表</caption>
      <thead>
        <tr>
          <th scope="col">属性</th>
          <th scope="col">类型</th>
          <th scope="col">默认</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row" data-label="属性" class="mono">preset</th>
          <td data-label="类型" class="mono">string</td>
          <td data-label="默认" class="mono">—</td>
        </tr>
        <tr>
          <th scope="row" data-label="属性" class="mono">rows</th>
          <td data-label="类型" class="mono">number</td>
          <td data-label="默认" class="mono">3</td>
        </tr>
        <tr>
          <th scope="row" data-label="属性" class="mono">columns</th>
          <td data-label="类型" class="mono">number</td>
          <td data-label="默认" class="mono">4</td>
        </tr>
      </tbody>
    </table>
  </div>
</div>
```

**裸 `<table>` 也有样式**，不需要 `class="table"` —— 文档站 247 张手写表
就是裸的。`.table` 只是显式钩子，两种写法结果完全一致。

**那什么时候用组件？** 只有一个理由：`caption` 是必填属性，
`<caption>`、`tabindex`、`role`、`aria-label` 这四样在组件里**不可能漏**
（类型与结构给的保证），手写则要记四条。团队里表多、人杂时用组件，
一个人写两张表时手写更快。

### 这些不用写

`.table` 已经处理了：`width: 100%`、`border-collapse`、单元格内边距与
下边框、列头的底色与字号、首列的次要文字色。**不要在表上再写这些**，
重复一份日后会和基座漂移。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `caption` | `string` | — | **必需**。表格标题，同时是滚动区域的 `aria-label` |
| `caption-visible` | `boolean` | `false` | 标题是否可见。默认只给读屏 |
| `responsive` | `"cards" \| "scroll"` | `"cards"` | 窄屏行为。`cards` 在容器窄时把每行变卡片（≥10 行自动不生效）；`scroll` 强制横滚，需要逐行纵向比数字时用它 |
| `sticky-head` | `boolean` | `false` | 表头吸顶，长表才需要 |

其余属性（`aria-*`、`data-*`、`class`）不透传 —— 组件渲染固定结构。

## ④ 事件与插槽

| 插槽 | 内容 |
|---|---|
| `#head` | `<thead>` 的内容。通常是一行 `<tr>`，每格 `<th scope="col">` |
| 默认 | `<tbody>` 的内容。每个 `<tr>` 一行 |
| `#foot` | `<tfoot>` 的内容，可选。用于合计行 |

**没有事件。** 排序、筛选、翻页都不做——那是数据表格。

**组件不写 `<tr>`。** 行由你循环，所以 `colspan` / `rowspan` / 条件渲染
全都在你手里。

## ⑤ 边界

- **不做数据表格。** 排序、筛选、分页、虚拟滚动、列宽拖拽、列显隐、
  行选择、行展开一律不提供。需要时接 TanStack Table（headless，只算状态
  不渲染），本组件只当壳。**看到「表格」就想加排序是这条边界最常见的越界。**
- **卡片模式要求每个单元格有 `data-label`。** 漏写的那一格在卡片里没有标签，
  只剩一个孤零零的值。组件不补、也不报错（静态 HTML 用户没有控制台）。
  写了 `data-label` 的列在宽屏表格里不受影响。
- **10 行及以上的表不会卡片化，退回横向滚动。** 这条由 CSS 自己判断
  （`:has(tbody > tr:nth-child(10))`），**传了 `responsive="cards"` 也不生效**，
  不需要你数行数。理由：卡片把「一屏能扫的行」变成「要往下翻的长条」——
  10 行表格在手机上约 10 屏，读者既比不了行、也找不到位置。
  边缘情况：合计行在 `<tfoot>` 里，不参与行数计算；用 `v-if` 动态增删行时
  卡片模式会跟着实时切换（数据从 9 行变 10 行时自动退回表格）。
- **卡片模式不能逐行不同。** 判据是**容器宽度**（容器查询，640px），
  不是视口宽度，也不是行数。同一张表放进侧栏和放进正文会得到不同的判断——
  这是刻意的：真正决定要不要卡片的是「这张表有多少可用宽度」。
- **卡片宽度不是定值，是「最小 240、最多铺满」。** 布局用
  `repeat(auto-fill, minmax(min(240px, 100%), 1fr))`：每张卡片至少 240px，
  能放几张放几张，剩余空间均分。所以宽度跟着容器走，不是写死的像素：

  | 容器宽 | 结果 |
  |---|---|
  | 560 | 2 张 × 约 274px |
  | 420 | 1 张 × 全宽 |
  | 320 | 1 张 × 全宽 |

  要改下限就覆盖 `--table-card-min`（写在 `.tablewrap` 上或更外层）：
  `style="--table-card-min: 200px"`。
- **卡片模式下宽度是等宽的，行内等高。** 同一行卡片由 Grid 拉到等高，
  不同行各自独立。**别给 `tr` 加 `margin`**——那会让最后一行底部多出空隙，
  间距一律由组件用 `gap` 控制。
- **数字列在卡片里不右对齐。** 卡片每行只有一个数字，右对齐会把它推到卡片
  最右侧、和标签脱开。这一条由 CSS 处理，不需要你写两套类。
- **卡片模式没有「尾部补齐」。** 最后一行不满时右侧留白，不做
  `span` 撑满——那会破坏等宽，读者又要逐张找「值在哪」。
- **表头吸顶只在页面滚动时生效。** 横向滚动不会让表头粘住左边。
- **不做移动端的「减少列 / 拆表」建议。** 那是内容决策，库管不了。
  一屏放不下的表，卡片化不是唯一答案——真需要并排比较时，
  横滚 + 卡片反而都不如减列。

## ⑥ 交互与键盘

- **滚动区域可聚焦。** `.tablewrap` 有 `tabindex="0"`，键盘用户按 Tab 能进入
  容器、用方向键横向滚动。这是 WCAG 2.1.1（Level A）的要求，漏了读屏与键盘
  用户够不到被裁掉的列。
- **聚焦有可见焦点环**（`--focus-ring`，与全站控件同一份）。
- **滚动区域有名称。** 外层有 `role="region"` 与 `aria-label="<caption>"`，
  读屏聚焦时会念「构建产物体积，区域」而不是「区域」。
- **表头读法。** `<th scope="col">` 让读屏知道这是列标题，
  `<th scope="row">` 让读屏在每格前念出行标题。**用 `<td>` 当首列会让
  读屏丢掉行名**——这也是首列要用 `<th scope="row">` 的原因。
- **卡片与表格的无障碍树完全一致。** 卡片模式只是改 `display`，
  `table` / `row` / `cell` / `columnheader` / `rowheader` 五类角色在两种模式下
  数量相同（实测 1 / 5 / 8 / 3 / 2）。读屏用户拿到的语义不因屏幕宽窄而变。
- **`<caption>` 在两个模式下都保留在无障碍树里**，即使视觉隐藏。
