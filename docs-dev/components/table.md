# UiTable 表格

普通表格，带行选择。**不是数据表格** —— 没有 `columns` / `rows`，不认识
任何字段名，表头与单元格都由你写。

组件帮你接好四件容易漏、且只有键盘与读屏用户会撞上的事：表格名称、
滚动区域可聚焦、行列语义、行选择的状态与全选半选。

## ① 外观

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

三列：名称（行标题，用 `<th scope="row">`）、数字（`class="num"` 右对齐 +
等宽字形）、说明文字。

**表格还是卡片，看的是这张表自己能有多宽，不是你的屏幕有多宽。**
下面三段演示占满整行（854px）所以是表格；把同样的表放进 400px 的侧栏，
即便在宽屏显示器上它也会变成卡片 —— 400px 里排四列本来就放不下。

### 外框模式

`framed` 一开关给齐三件事：外边框、圆角、末行收线（框画在滚动容器上，
分页器在框外）。默认关——裸表零回归。配方与 UiDataTable 共享一份，
两个组件的「表格卡片观感」不会漂移出第二种：

<!-- demo-layout: stack -->
<!-- demo: table-framed -->

```vue
<UiTable caption="构建产物体积" framed>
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

### 标题默认只给读屏

`caption` 是**必填**的，但默认只给读屏，不在页面上显示。它是读屏用户在
表格导航里区分「哪张表」的唯一依据；视觉上每张表上方多一行字会改变版面。
需要显示时传 `caption-visible`：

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
<div style="max-width: 560px">
  <UiTable caption="属性表">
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

卡片里每个字段是「标签：值」两段，标签来自单元格自己的 `data-label`。
组件不知道列名，所以这个标签必须你写 —— 这是「不做数据表格」的代价。

**10 行及以上的表不会卡片化**，自动退回横向滚动：10 行卡片在手机上约 10 屏，
既比不了行也找不到位置。这条规则不需要你判断，也不会因为你没传参而失效。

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

### 行选择

表头放 `UiTableCheck all`（全选），每行放 `UiTableCheck :value="行键"`。
选中键的列表走 `v-model:selected-keys`，勾了什么一眼可见：

<!-- demo-layout: stack -->
<!-- demo: table-select -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiTable, UiTableCheck } from "ui-standards";

const checked = ref<string[]>([]);

const approvals = [
  { id: "A-1024", name: "陈晓", task: "差旅报销" },
  { id: "A-1025", name: "李冉", task: "设备采购" },
  { id: "A-1026", name: "王冕", task: "合同用印" },
];
</script>

<template>
  <UiTable caption="待办审批" v-model:selected-keys="checked">
    <template #head>
      <tr>
        <th scope="col"><UiTableCheck all /></th>
        <th scope="col">申请人</th>
        <th scope="col">事项</th>
      </tr>
    </template>
    <tr v-for="r in approvals" :key="r.id">
      <td><UiTableCheck :value="r.id" /></td>
      <td data-label="申请人">{{ r.name }}</td>
      <td data-label="事项">{{ r.task }}</td>
    </tr>
  </UiTable>
  <p>已选 {{ checked.length }} 项</p>
</template>
```

键是行的稳定标识（订单号、id），不是行号 —— 数据刷新后行号会变，
键不会。`value` 相同的行视为同一行。

**卡片模式下表头视觉隐藏，表头的全选框不可见。** 需要全选时把全选
勾选框放进 `#foot`（卡片形态下它在卡片列表下方，表格形态下在表尾，
两种形态都可达）；批量操作为主的数据列表改用 UiDataTable——卡片化
后它自带「全选本页」工具条。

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
| `framed` | `boolean` | `false` | **聚合外框**：外边框 + 圆角 + 末行收线一次给齐（表格卡片观感）。框画在滚动容器上，默认关；配方与 UiDataTable 共享 |
| `selected-keys` | `(string \| number)[]` | — | 受控的选中行键列表，配 `v-model:selected-keys`。不传即非受控 |
| `default-selected-keys` | `(string \| number)[]` | `[]` | 非受控时的初始选中项 |

### UiTableCheck（部件）

行选择勾选框，包在 `UiTable` 里用，与父组件共用这一页：

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `all` | `boolean` | `false` | 表头的全选框：勾选 / 清空当前已渲染的行，部分勾选时呈半选态 |
| `value` | `string \| number` | — | 这一行的键，与 `selected-keys` 同一套值 |

其余属性（`aria-*`、`data-*`、`class`）不透传 —— 组件渲染固定结构。

## ④ 事件与插槽

| 插槽 | 内容 |
|---|---|
| `#head` | `<thead>` 的内容。通常是一行 `<tr>`，每格 `<th scope="col">` |
| 默认 | `<tbody>` 的内容。每个 `<tr>` 一行 |
| `#foot` | `<tfoot>` 的内容，可选。用于合计行 |

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:selectedKeys` | `(keys: (string \| number)[])` | 勾选、取消某一行或点全选后。配 `v-model:selected-keys` 使用 |

翻页 / 换数据后，旧页的键仍留在 `selected-keys` 里 —— 键不会因为行
渲染与否而消失，跨页累积选中靠这一点。

**组件不写 `<tr>`。** 行由你循环，所以 `colspan` / `rowspan` / 条件渲染
全都在你手里。

## ⑤ 边界

- **不做数据表格。** 排序、筛选、分页的数据逻辑、虚拟滚动、列宽拖拽、
  列显隐、行展开一律不提供。需要这些时接 TanStack Table（只算状态、
  不负责渲染），本组件只当外壳。**提供的唯一表格状态是行选择** ——
  即「勾了哪些行」，不涉及任何数据运算。
- **全选只选当前已渲染的行。** 表头勾选框不知道全部数据，翻页后旧页的
  键仍留在 `selected-keys` 里但不再被表头统计。「选中全部 N 条」的横幅
  不做，要跨页全选在装配层自己加。
- **不做部分行禁选。** 每行的勾选框要么都在，要么整表不开放选择；
  「这一行不能勾」的规则由你在行渲染时自己处理（不渲染勾选格）。
- **勾选框不复数。** 一个 `UiTableCheck` 就是一行或一个全选；批量工具条
  （「已选 N 项 + 批量删除」）是页面装配的事，组件不管。
- **卡片模式的标签要你写。** 每个单元格的 `data-label` 就是卡片里那一行的
  「标签：」。漏写的那一格在卡片里只剩一个孤零零的值 —— 组件不补，也不报错。
  宽屏表格形态下 `data-label` 不起作用，写了不影响。
- **10 行及以上的表不会卡片化。** 自动退回横向滚动，不需要你判断。
  合计行（`<tfoot>`）不计入行数。用 `v-if` 动态增删行时，9 行变 10 行的
  瞬间会切回表格形态。
- **卡片宽度跟着容器走。** 每张至少 240px，能放几张放几张，剩余空间均分：

  | 容器宽 | 结果 |
  |---|---|
  | 560 | 2 张 |
  | 420 | 1 张，占满 |
  | 320 | 1 张，占满 |

  改下限用 `--table-card-min`：`style="--table-card-min: 200px"`。
- **同一行的卡片等高，不同行各自独立。** 别给 `tr` 加 `margin` ——
  间距由组件用 `gap` 控制，加 `margin` 会让最后一行底部多出空隙。
- **最后一行不满时右侧留白**，不撑满。撑满会破坏等宽。
- **数字列在卡片里不右对齐。** 卡片每行只有一个数字，右对齐会把它推到最右、
  和标签脱开。这一条组件已处理好。
- **表头吸顶只管页面滚动**，横向滚动时表头不会粘住左边。
- **一屏放不下的表，卡片化不是唯一答案。** 真要并排比较时，
  减列或拆成两张表往往比卡片和横滚都好用 —— 这是内容决定，组件不替你判断。

## ⑥ 交互与键盘

- **Tab 能进滚动区域**，进去后用方向键横向滚动。没有这一步，键盘用户
  够不到被裁掉的列。
- **聚焦时有可见焦点环**，与全站其他控件一致。
- **滚动区域有名称**：聚焦时读屏念出「<表格标题>，区域」，不是一个光秃秃的「区域」。
- **首列用 `<th scope="row">`**：读屏会在每个格前念出行名。用 `<td>` 的话
  行名就丢了。
- **勾选框是原生 `<input type="checkbox">`**，键盘空格切换，行为与
  读屏播报全部原生。表头全选框带 `aria-label="全选本页"`，行勾选框带
  `aria-label="选择此行"`；部分勾选时表头呈半选态（`indeterminate`）。
- **卡片形态下这些语义全部保留**：读屏读到的仍然是一张表，不会因为屏幕窄
  就变成一堆散文字。
- **标题在两种形态下都保留**，即使视觉上隐藏。
