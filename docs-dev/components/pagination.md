# UiPagination 分页

在长列表下方切换页码。页码按「首尾 + 当前前后各一 + 省略号」折叠，
页数再多也不会把整行撑爆。

## ① 外观

一行页码。当前页是品牌浅染底（与导航、分段同一套选中语言）；「上一页 / 下一页」到边界时**禁用而不是
隐藏** —— 位置稳定，翻到第一页也不会突然找不到按钮。

页数 ≤ 7 时全部列出：

<!-- demo-layout: stack -->
<!-- demo: pagination-few -->

```vue
<UiPagination v-model:page="page" :total-pages="5" />
```

超过 7 页时折叠：首页、末页、当前页前后各一页固定显示，其余变成省略号。
当前页在中间时两侧都有省略号：

<!-- demo-layout: stack -->
<!-- demo: pagination-middle -->

```vue
<UiPagination v-model:page="page" :total-pages="20" />
```

```ts
const page = ref(10);
```

翻到最后一页时「下一页」禁用：

<!-- demo-layout: stack -->
<!-- demo: pagination-last -->

```vue
<UiPagination v-model:page="page" :total-pages="12" />
```

```ts
const page = ref(12);
```

`page` 从 1 开始。总页数少于 2 时整个组件不渲染 —— 只有一页的分页是噪声。

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiPagination } from "ui-standards";

const page = ref(1);
const items = ref<{ id: number; name: string }[]>([]);

/* 组件只发页码，拉数据自己写 */
watch(page, async (current) => {
  const res = await fetch(`/api/orders?page=${current}`);
  items.value = await res.json();
});
</script>

<template>
  <ul>
    <li v-for="item in items" :key="item.id">{{ item.name }}</li>
  </ul>

  <UiPagination v-model:page="page" :total-pages="12" />
</template>
```

`v-model:page` 是双向绑定。不写 `v-model` 时组件仍会发出 `update:page`，
由你手动更新 `page`。

### 每页条数

传 `pageSizes` 才出现选择器。不传就一个都没有 —— 多数页面没有这个需求，
给它一个「常用档位」的默认值会让所有分页都长出一个下拉框。

<!-- demo-layout: stack -->
<!-- demo: pagination-size -->

```vue
<script setup lang="ts">
import { computed, ref } from "vue";
import { UiPagination } from "ui-standards";

const sizeTotal = 237;
const page = ref(3);
const pageSize = ref(10);
/* ⚠️ totalPages 要跟着条数算 —— 写死会让「换 20 条/页」之后页数不变，
   读者看到「条数变了、页码没变」，以为换档没生效。 */
const totalPages = computed(() => Math.ceil(sizeTotal / pageSize.value));
</script>

<template>
  <UiPagination
    v-model:page="page"
    v-model:page-size="pageSize"
    :total-pages="totalPages"
    :page-sizes="[10, 20, 50]"
  />
</template>
```

**换页大小时页码自动回到第 1 页。** 停在「第 7 页」而每页从 10 条变成 50 条，
读者看到的是完全不同的数据，而位置没变 —— 那是个坑。

**`totalPages` 必须跟着条数重算**（`ceil(总数 / 每页条数)`）。组件收的是
总页数，不是总条数 —— 条数变了而总页数没变，页码序列当然一动不动。

### 跳至第 N 页

<!-- demo-layout: stack -->
<!-- demo: pagination-jump -->

```vue
<UiPagination v-model:page="page" :total-pages="40" show-jump />
```

只在**回车或失焦**时跳。边打字边跳会让「输入 12」的过程中先跳到第 1 页。
三种输入都不报错：空值 / 非数字不动；越界钳到 `1..totalPages`；当前页不动。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `page` | `number` | — | **必需**。当前页，从 1 开始。越界值显示时钳到 `1..totalPages` |
| `totalPages` | `number` | — | **必需**。总页数，小于 1 时按 1 处理 |
| `label` | `string` | `"分页"` | `<nav>` 的可访问名称。同一页有两个分页时必须区分 |
| `pageSizes` | `number[]` | `[]` | 每页条数选项。**不传就不渲染选择器** |
| `pageSize` | `number` | `pageSizes[0]` | 受控的每页条数（配 `v-model:page-size`） |
| `showJump` | `boolean` | `false` | 显示「跳至第 N 页」输入框 |
| `always` | `boolean` | `false` | 单页时也渲染。默认单页自动隐藏；内嵌在表格里作「每页条数」选择器时传入（UiDataTable 已自动传） |

页码序列规则：总页数 ≤ 7 时全部列出；超过 7 时**永远 7 个位置**：

| 当前页 | 序列 |
|---|---|
| 前 4 页 | `1 2 3 4 5 … 末页` |
| 中间 | `1 … 前一页 当前页 后一页 … 末页` |
| 后 3 页 | `1 … 末四页 末三页 末二页 末一页` |

**位置数不能随当前页变化。** 早先的实现是「当前页前后各留一个」，
于是第 1 页只剩 4 个位置、中间页 7 个 —— 翻页时整行宽度跳三个按钮，
读者会以为分页结构坏了（实测被报为「换过之后再也回不去」）。

## ④ 事件与插槽

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:page` | `(page: number)` | 点击页码或上一页 / 下一页时。点当前页不触发 |
| `update:pageSize` | `(size: number)` | 改了每页条数。**同时会发一次 `update:page: 1`** |

**没有插槽。** 省略号、页码、翻页按钮的结构固定 —— 分页是约定俗成的控件，
换一套结构会让人认不出来。

## ⑤ 边界

- **不做数据获取。** 组件只发页码，拉数据与渲染列表由你处理。
- **每页条数只在传了 `pageSizes` 时出现。** 没有「默认档位」—— 组件不知道
  你的数据密度，替所有分页选一个会让多数页面多出一个用不上的控件。
- **跳页输入框不做数字键盘之外的限制。** 输字母后失焦会被清空，不报错。
- **总页数为 0 或 1 时不渲染。** 空数据状态由 `UiEmpty` 承担，
  不要指望分页表达「没有数据」。
- **`page` 越界时只钳显示，不改父级的值。** 传 `page=10` 而 `totalPages=5`
  时高亮的是第 5 页，但父级的 `page` 仍是 10；下一次点击才会被纠正。
  越界说明数据源有问题，别依赖组件兜底。
- **不参与表单。** 页码不是表单值，没有 `name`，不会随表单提交。

## ⑥ 交互与键盘

- **切换**：点击页码跳到该页；点当前页无反应（不重复发事件）。
- **边界**：第 1 页时「上一页」`disabled`，最后一页时「下一页」`disabled`。
  禁用的按钮不可聚焦、不可点击。
- **每页条数**：原生 `<select>`，方向键切换选项，选完立刻生效并回到第 1 页。
- **跳页输入框**：`Enter` 提交，失焦也提交。空值或非数字时清空输入、不改页码；
  越界值钳到合法范围。
- **键盘**：`Tab` 在可用按钮间移动，`Enter` / `Space` 触发。没有方向键
  行为 —— 分页是导航，不是列表选择。
- **读屏**：容器是 `<nav aria-label="分页">`；当前页带 `aria-current="page"`；
  每个按钮有独立名称（「第 3 页」「上一页」「下一页」）；
  省略号 `aria-hidden`，不会被念成「点 点 点」。
