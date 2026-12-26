# UiDataTable 数据列表表格

给 `columns`（列定义）与 `data`（行数组），结构、行选择、排序、客户端
分页由组件生成。面向**行同构、来自接口**的后台列表。

与 UiTable 的分工：UiTable 一格一行自己写，适合属性表、对照表这类
文档表；本组件面向数据列表——**列来自你的定义，行来自你的数据，
结构与无障碍标签由组件生成**。

## ① 外观

<!-- demo-layout: stack -->
<!-- demo: data-table-basic -->

```vue
<script setup lang="ts">
import { UiDataTable } from "ui-standards";

const columns = [
  { key: "name", label: "申请人" },
  { key: "task", label: "事项" },
  { key: "status", label: "状态" },
];

const records = [
  { id: "A-1024", name: "陈晓", task: "差旅报销", status: "通过" },
  { id: "A-1025", name: "李冉", task: "设备采购", status: "待审" },
  { id: "A-1026", name: "王冕", task: "合同用印", status: "通过" },
];
</script>

<template>
  <UiDataTable caption="考核结果" :columns="columns" :data="records">
    <template #cell-status="{ value }">
      <span class="tag" :class="value === '通过' ? 'tag--success' : 'tag--info'">
        {{ value }}
      </span>
    </template>
  </UiDataTable>
</template>
```

三件事由组件生成：`<th scope="col">` 列头、卡片模式每格的
`data-label`（取自列名）、空数据时的空状态。需要自定义内容的格子
走作用域插槽 `#cell-<key>`（上例的状态标签），默认渲染原始值。

### 聚合外框

`framed` 一开关给齐三件事：外边框、圆角、末行收线（框画在滚动容器上，
分页器在框外）。默认关——裸表零回归。配方与 UiTable 共享一份：

<!-- demo-layout: stack -->
<!-- demo: data-table-framed -->

```vue
<script setup lang="ts">
import { UiDataTable } from "ui-standards";

const columns = [
  { key: "name", label: "申请人" },
  { key: "task", label: "事项" },
  { key: "status", label: "状态" },
];

const records = [
  { id: "A-1024", name: "陈晓", task: "差旅报销", status: "通过" },
  { id: "A-1025", name: "李冉", task: "设备采购", status: "待审" },
  { id: "A-1026", name: "王冕", task: "合同用印", status: "通过" },
];
</script>

<template>
  <UiDataTable caption="考核结果" :columns="columns" :data="records" framed />
</template>
```

### 卡片模式

容器窄到放不下时，每一行转成一张卡片——**卡片里的「标签：」由列名
自动生成**，不用像 UiTable 那样逐格手写 `data-label`：

<!-- demo-layout: stack -->
<!-- demo: data-table-cards -->

```vue
<!-- 外面这层窄舞台只为演示 —— 真实页面不要加 -->
<div style="max-width: 560px">
  <UiDataTable caption="考核结果" :columns="columns" :data="records" />
</div>
```

10 行及以上自动退回横向滚动，规则与 UiTable 一致。

### 非受控选择

不传 `selected-keys` 就是非受控：组件自己管勾选，初始勾选由
`default-selected-keys` 给。需要响应勾选变化时再升级成受控
（`v-model:selected-keys`）：

<!-- demo-layout: stack -->
<!-- demo: data-table-uncontrolled -->

```vue
<UiDataTable
  caption="考核结果"
  :columns="columns"
  :data="records"
  row-key="id"
  selectable
  :default-selected-keys="['A-1025']"
/>
```

### 排序

列声明 `sortable` 后，表头可点击：升序 → 降序翻转，箭头与
`aria-sort` 随状态更新。**排序由组件完成**——点击后组件对你的
`data` 排序，翻页在排序之后切片；`sort-change` 只是通知
（组件已经排完，不需要你在回调里再排）。**卡片模式下表头随卡片化
隐藏，排序仅在表格形态可用**；移动端要排序，把排序条件放进筛选区：

<!-- demo-layout: stack -->
<!-- demo: data-table-sort -->

```vue
<script setup lang="ts">
import { UiDataTable } from "ui-standards";

const columns = [
  { key: "name", label: "申请人" },
  { key: "score", label: "得分", align: "right", sortable: true },
];

const records = [
  { id: "A-1024", name: "陈晓", score: 92 },
  { id: "A-1025", name: "李冉", score: 88 },
  { id: "A-1026", name: "王冕", score: 95 },
];

function onSort({ key, order }: { key: string; order: "asc" | "desc" }) {
  console.log(`按 ${key} ${order === "asc" ? "升序" : "降序"}`);
}
</script>

<template>
  <UiDataTable caption="考核结果" :columns="columns" :data="records" @sort-change="onSort" />
</template>
```

### 行选择与分页

`selectable` + `row-key` 开出选择列；`page-size` 开出客户端分页
（内置分页脚居右，换每页条数立即生效）：

<!-- demo-layout: stack -->
<!-- demo: data-table-select -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiDataTable } from "ui-standards";

const picked = ref<string[]>([]);
</script>

<template>
  <UiDataTable
    caption="待办审批"
    :columns="columns"
    :data="rows"
    row-key="id"
    selectable
    v-model:selected-keys="picked"
    :page-size="2"
    :page-sizes="[2, 5]"
  />
</template>
```

勾选的键来自 `row-key` 字段的取值，**翻页不会丢**；数据刷新后，
键仍然指向同一行。

### 操作列（admin 形态）

操作列是约定不是新属性：`columns` 里放一个 `key` 不落在行数据上的列
（惯用 `"actions"`），宽度提示 + 右对齐，格子内容走 `#cell-actions`
插槽——状态列用 UiBadge，行内动作收纳进 `…` 菜单（UiPopover 的
items 模式，方向键与危险项标红由它负责）。

**宽屏直出、窄屏收纳**（admin 装配实践）：大屏（视口 ≥1280px）直接
平铺动作图标钮（悬浮提示补语义），中屏收敛进 `…` 菜单——判断用
`matchMedia` 的响应式状态（见 useViewport 一类的组合式），不要用
CSS 隐藏双份 DOM。单动作的行（如「删除」一个钮）不需要菜单，直接
平铺即可。

<!-- demo-layout: stack -->
<!-- demo: data-table-actions -->

```vue
<script setup lang="ts">
import { UiBadge, UiDataTable, UiIcon, UiPopover } from "ui-standards";
import type { BadgeTone } from "ui-standards";

const columns = [
  { key: "name", label: "申请人" },
  { key: "task", label: "事项" },
  { key: "status", label: "状态" },
  { key: "actions", label: "操作", align: "right", width: "72px" },
];

function statusTone(value: string): BadgeTone {
  if (value === "通过") return "success";
  if (value === "待审") return "warning";
  return "info";
}

/* 真实项目里按 row.id 生成；演示用同一组动作 */
const rowActions = [
  { key: "edit", label: "编辑", icon: "edit" },
  { key: "copy", label: "复制为草稿", icon: "copy" },
  { type: "divider" },
  { key: "remove", label: "删除", icon: "trash", danger: true },
];
</script>

<template>
  <UiDataTable caption="待办审批" :columns="columns" :data="rows" row-key="id" :page-size="2">
    <template #cell-status="{ value }">
      <UiBadge :tone="statusTone(value)" :text="value" />
    </template>
    <template #cell-actions>
      <!-- 触发器 = 弹层自己的按钮 + icon-btn 类（32px、无边框、hover 有底）。
           ⚠️ 图标放 #trigger 插槽 —— 默认插槽在 items 模式下是面板内容，
              塞进去触发器就是个没有内容的空按钮。 -->
      <UiPopover
        :items="rowActions"
        placement="bottom-end"
        class="icon-btn icon-btn--sm"
        aria-label="行操作"
      >
        <template #trigger>
          <UiIcon name="dots-vertical" :size="18" />
        </template>
      </UiPopover>
    </template>
  </UiDataTable>
</template>
```

- `width` 是**提示值**：auto 布局的表格把它当首选宽，内容更宽仍会被
  撑开 —— 要硬锁就给这一列短标签。
- 操作列在卡片模式下会照常渲染成一张「操作」卡；不想要它出现在
  手机上，用 `#cell-actions` 里 `v-if` 按断点自己收。

### 行选择 × 卡片模式

窄容器里自动卡片化，勾选框固定在**卡片右上角**：

<!-- demo-layout: stack -->
<!-- demo: data-table-select-cards -->

```vue
<!-- 外面这层窄舞台只为演示 —— 真实页面不要加 -->
<div style="max-width: 560px">
  <UiDataTable
    caption="待办审批"
    :columns="columns"
    :data="rows"
    row-key="id"
    selectable
    v-model:selected-keys="picked"
  />
</div>
```

读屏不受影响：卡片在语义上仍然是一行表格，勾选框带「选择此行」
标签。

### 固定列

列定义加 `fixed: "left"` 或 `"right"`，横向滚动时钉在可视边缘——
姓名钉左做行锚，操作钉右一步可达。**必须配 `width`**。

<!-- demo-layout: stack -->
<!-- demo: data-table-fixed -->

```vue
<script setup lang="ts">
import { UiDataTable, type DataTableColumn } from "ui-standards";

const columns: DataTableColumn[] = [
  { key: "name", label: "姓名", fixed: "left", width: "100px" },
  { key: "empId", label: "工号", width: "80px" },
  { key: "dept", label: "部门", width: "180px" },
  { key: "position", label: "岗位", width: "120px" },
  { key: "phone", label: "联系电话", width: "130px" },
  { key: "email", label: "邮箱", width: "200px" },
  { key: "hireDate", label: "入职日期", width: "110px" },
  { key: "status", label: "状态", width: "80px" },
  { key: "actions", label: "操作", fixed: "right", width: "140px", align: "center" },
];
</script>

<template>
  <UiDataTable
    caption="员工花名册"
    :columns="columns"
    :data="rows"
    responsive="scroll"
    framed
  >
    <template #cell-actions>
      <div style="display: flex; gap: var(--space-1); justify-content: center;">
        <button class="btn btn--outline btn--sm" type="button">编辑</button>
        <button class="btn btn--text btn--sm" type="button">停用</button>
      </div>
    </template>
  </UiDataTable>
</template>
```

没有横向溢出时固定列与普通列视觉一致——sticky 自然退化。

**加载骨架（`loading`）**：传 `:loading="true"` 时表体渲染 5 行骨架
（列与表头对齐，块宽 70%），数据到达自动换出。防闪烁由使用方控制：
延迟 300ms 再置 true——快网直出内容，骨架一闪而过反而难看。

**窄容器钉列降级（`pin`）**：双端钉会把中间滚动窗挤成一条缝。列定义
加 `pin: "always"` 的固定列在任何容器宽度下都钉（勾选列恒钉内置）；
未标 `pin` 的固定列默认窄容器（< 700px）**跟随滚动**——只留身份列
钉住，其余让位给内容。退场时底色、分界线一并消失，不做半个钉。
阈值按表格容器宽计算，与视口无关（侧栏/树吃掉的宽度已计入）。

**分界线与滚动阴影**：固定列边缘的 1px 分界线与 3px 阴影都只在
**该侧真有内容被挡住**时显示（横滚到最左/最右时消失）——宽屏摊满
无滚动时干干净净，不再有恒显竖线。

**表宽行为**（无视口档位，由内容决定）：表格 `width: 100%` 摊满
容器，余量按各列内容比例分摊；容器窄于 Σ列宽（各列 `width` 之和）
时，表格保持 Σ宽并出横向滚动，固定列钉在可视边缘。`width` 的语义
因此是**该列的最小宽度**：任何挤压下列宽不小于它，超出部分表溢出
而不是列变形——序号、状态、操作这类不可折行列给它足够 width 即可。

## ② 基础用法

```vue
<script setup lang="ts">
import { ref, onMounted } from "vue";
import { UiDataTable } from "ui-standards";

const rows = ref([]);
const columns = [
  { key: "orderNo", label: "订单号" },
  { key: "amount", label: "金额", align: "right" },
  { key: "createdAt", label: "下单时间" },
];

onMounted(async () => {
  rows.value = await fetch("/api/orders").then((r) => r.json());
});
</script>

<template>
  <UiDataTable caption="订单列表" :columns="columns" :data="rows" row-key="id" />
</template>
```

服务端分页的页面：**不传 `page-size`**，接口一次返回一页，
`data` 只放这一页，翻页由外部的 UiPagination 接查询参数——
组件不切片，显示你给的那一页。

**表头也可以来自接口（动态列）。** `columns` 是响应式的数组
prop——写死在前端还是接口返回，组件不区分；接口数据晚到，表格
照常渲染出来。

接口要按下面的格式给表头：

| 字段 | 必需 | 说明 |
|---|---|---|
| `key` | ✓ | 列的字段名。**必须与 `data` 里每行的字段名对应**；也是单元格插槽名 `cell-<key>` 的来源。操作列惯用 `"actions"`（不落在行数据上） |
| `label` | ✓ | 列头文字，卡片模式里就是每张卡的标签 |
| `align` | — | `left / center / right`，本列内容的水平对齐 |
| `sortable` | — | 该列可点击排序 |
| `width` | — | 列宽提示（如 `"96px"`）。auto 布局下当首选宽，内容更宽仍会撑开 |

后端按约定给，直接赋值即可：

```ts
const columns = ref([]);

onMounted(async () => {
  columns.value = await fetch("/api/table-header").then((r) => r.json());
});
```

后端给的命名与约定不一致时（比如 `field` / `title`），接数据时
映射一次：

```ts
const columns = ref([]);

onMounted(async () => {
  const res = await fetch("/api/orders/schema").then((r) => r.json());
  columns.value = res.map((c) => ({
    key: c.field, // 后端叫 field，组件认 key
    label: c.title,
    sortable: c.sortable,
  }));
});
```

要给其中某列配自定义内容，插槽名由 `key` 拼接：接口给的 `key` 是
`"status"`，插槽就是 `#cell-status`。

## ③ 属性

### 固定列

列定义新增 `fixed: "left" | "right"`：横向滚动时该列钉在可视边缘。
**必须配 `width`**——sticky 偏移量依赖显式宽度，缺 width 时 dev 模式 warn。

固定列用于两个场景：**行锚**（姓名/编号列钉在左侧，横滚时行身份不丢）和
**操作栏可达**（操作列钉在右侧，不用滚到最右才能编辑）。

| 固定列字段 | 类型 | 说明 |
|---|---|---|
| `col.fixed` | `"left" \| "right"` | 钉在哪一侧；不传即不固定 |
| `col.width` | `string` | **fixed 列必填**（如 `"120px"`）；多列同侧时偏移量自动累加 |

```vue
<script setup lang="ts">
import { UiDataTable, type DataTableColumn } from "ui-standards";

const columns: DataTableColumn[] = [
  { key: "name", label: "姓名", fixed: "left", width: "120px" },
  { key: "dept", label: "部门" },
  { key: "status", label: "状态" },
  { key: "actions", label: "操作", fixed: "right", width: "96px", align: "right" },
];
</script>

<template>
  <UiDataTable
    caption="固定列演示"
    :columns="columns"
    :data="rows"
    responsive="scroll"
    framed
  />
</template>
```

固定列在没有横向溢出时与普通列视觉一致——sticky 是自然退化，不额外渲染。
`selectable` 时勾选列也自动固定在左缘。

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `caption` | `string` | — | **必需**。表格标题，同时是滚动区域的 `aria-label` |
| `columns` | `DataTableColumn[]` | — | **必需**。列定义：`key`（字段名）、`label`（列头文字，也是卡片模式的标签）、`align`（`left/center/right`）、`sortable`、`width`（列宽提示）、`fixed`（`"left"/"right"` 固定列，横滚时钉在可视边缘） |
| `data` | `Record<string, unknown>[]` | `[]` | 行数组 |
| `row-key` | `string` | — | 行键的字段名。`selectable` 时**必填**；也是行的 `v-for` 键 |
| `selectable` | `boolean` | `false` | 行选择：渲染勾选列，选中键走 `v-model:selected-keys` |
| `selected-keys` | `(string \| number)[]` | — | 受控的选中键列表。不传即非受控（配 `default-selected-keys`） |
| `page-size` | `number` | — | 每页条数。**传了它客户端分页才开**；不传即服务端模式，显示 data 全部内容 |
| `page-sizes` | `number[]` | `[]` | 每页条数的可选项，传了才出现条数选择器 |
| `page` | `number` | — | 受控的当前页。不传时组件自己管，从第 1 页起 |
| `caption-visible` | `boolean` | `false` | 标题是否可见。默认只给读屏 |
| `responsive` | `"cards" \| "scroll"` | `"cards"` | 窄屏行为，与 UiTable 同一套卡片化（≥10 行自动退横滚） |
| `framed` | `boolean` | `false` | **聚合外框**：外边框 + 圆角 + 末行收线一次给齐（表格卡片观感）。框画在滚动容器上，分页器在框外；默认关，裸表零回归 |

其余属性（`aria-*`、`data-*`、`class`）不透传 —— 组件渲染固定结构。

## ④ 事件与插槽

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:selectedKeys` | `(keys: (string \| number)[])` | 勾选、取消某一行或点全选后。键来自 `row-key` 字段取值 |
| `update:page` | `(page: number)` | 翻页、换每页条数、数据变少页码钳制时 |
| `update:pageSize` | `(size: number)` | 换每页条数后（同时回第 1 页） |
| `sort-change` | `({ key, order })` | 点可排序列后。`order` 为 `"asc" \| "desc"`。排序状态由组件内部管理 |

| 插槽 | 参数 | 说明 |
|---|---|---|
| `toolbar` | — | 表格上方的筛选/搜索行。显隐由你控制（空态下**仍然渲染**——筛出空结果时搜索框是出口）；与表格的衔接间距归组件，不必再自写 margin。`framed` 时在**外框之外** |
| `bulk` | — | 批量操作条（勾选后出现，通常配 `v-if="selectedKeys.length > 0"`）。位置在工具栏之下、表格之上；`framed` 时在**外框之外**——框只包住表格本体，窄屏横滚发生在框内，工具栏与批量条钉在原地 |
| `cell-<key>` | `{ row, value }` | 某一列的自定义内容（状态标签、链接、操作按钮）。不传渲染原始值 |
| `empty` | — | 空态整体替换（默认「暂无数据」）。自定义图标、文案与引导动作：**「过滤后没人」和「搜索无结果」是两种空态**，给不同的说明与动作（清空筛选 / 清空关键词） |
| 默认 | — | 表格（与分页脚）下方的自由区：说明、脚注、批注 |

`#toolbar` 与 `#bulk` 的实况。注意三件事：衔接间距全部来自组件——
演示里的工具栏和批量条**没有一行自写 margin**；**工具栏在空态下不消失**
（筛空之后搜索框还在原位，它是放宽条件的出口）；**槽内控件用小档
（`--sm`/32）**——工具行是密集区，36 默认档留给页面级主动作（裁定二，
2026-12-22 存档；admin UsersPage 已跟一版）：

<!-- demo-layout: stack -->
<!-- demo: data-table-toolbar -->

```vue
<UiDataTable caption="考核结果" :columns="columns" :data="filtered" :page-size="4">
  <template #toolbar>
    <input v-model="keyword" class="input" type="text" placeholder="搜索申请人或事项" />
  </template>
</UiDataTable>
```

完整列表页形态：工具栏（筛选行）+ 批量条（显隐跟勾选走）+ 分页。批量条
的内容与底色样式归页面（用 `.row` 排内容），组件只保证衔接间距。
演示占满整行排布（`demo-layout: stack`）——左右分栏会把表格挤进半栏，
窄容器一触发卡片化，「列表页形态」就演示不出来了：

<!-- demo-layout: stack -->
<!-- demo: data-table-list-page -->

```vue
<UiDataTable
  caption="待办审批"
  :columns="columns"
  :data="rows"
  row-key="id"
  selectable
  v-model:selected-keys="picked"
  :page-size="3"
>
  <template #toolbar>
    <div class="row">
      <input v-model="keyword" class="input" type="text" placeholder="搜索申请人" />
      <button class="btn btn--outline btn--sm" type="button">搜索</button>
    </div>
  </template>
  <template #bulk>
    <div v-if="picked.length" class="row bulk-bar">
      已选 {{ picked.length }} 项
      <button class="btn btn--outline btn--sm" type="button" @click="picked = []">清空选择</button>
    </div>
  </template>
</UiDataTable>
```

## ⑤ 边界

- **卡片模式下不排序。** 表头随卡片化隐藏，排序仅在表格形态可用；
  分页与每页条数不受影响。
- **不做服务端协作。** 查询参数、服务端排序、服务端分页都是你与接口
  之间的事——组件显示你给的 `data`。不传 `page-size` 就是服务端模式。
- **不做列过滤与列拖拽重排。** 过滤走筛选区（表单式筛选 +
  FilterChips）；列顺序由 `columns` 书写顺序决定。拖拽换列、
  点表头勾选过滤值，都不提供。
- **排序状态由组件内部管理**，不可控。需要感知时监听 `sort-change`；
  自定义比较函数暂不支持，默认按数值 / 文本比较。
- **客户端分页只对「全量在内存的数据」有意义。** 服务端分页的页面
  不要传 `page-size`，否则组件会把接口给的那一页再切一遍。
- **`sortable` 只排「当前给到的 data」。** 服务端分页模式下点表头，
  排的是当前这一页——要按全量数据排序就走服务端排序（查询参数传
  排序字段），并且不要声明 `sortable`。
- **数据变少时页码自动钳回有效范围**，不发事件也不报错。
- **数据为空渲染内置空状态**，文案「暂无数据」走 i18n；要自定义
  空态内容时在外层 `v-if` 自己接管。
- **10 行及以上的表不会卡片化**（自动退横滚）、**卡片宽度跟着容器
  走**等卡片模式细则与 UiTable 一致，见 UiTable ⑤。

## ⑥ 交互与键盘

- **排序**：可排序列的表头是按钮，Tab 可达，回车 / 空格触发；
  当前排序方向由 `aria-sort` 播报（升序 / 降序），箭头仅供视觉。
- **行选择**：勾选框为原生 `<input type="checkbox">`；表头全选框带
  `aria-label="全选本页"`，部分勾选时呈半选态；行勾选框带
  `aria-label="选择此行"`。
- **分页**：内置 UiPagination，键盘与读屏行为见分页组件页 ⑥。
- **滚动容器**：Tab 可聚焦、有焦点环、有名称（caption），与
  UiTable 同一保证。
- **卡片形态下语义全部保留**：读屏读到的仍然是一张表。
