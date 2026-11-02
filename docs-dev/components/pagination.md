# UiPagination 分页

在长列表下方切换页码。页码按「首尾 + 当前前后各一 + 省略号」折叠，
页数再多也不会把整行撑爆。

## ① 外观

一行页码。当前页是实心品牌块；「上一页 / 下一页」到边界时**禁用而不是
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

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `page` | `number` | — | **必需**。当前页，从 1 开始。越界值显示时钳到 `1..totalPages` |
| `totalPages` | `number` | — | **必需**。总页数，小于 1 时按 1 处理 |
| `label` | `string` | `"分页"` | `<nav>` 的可访问名称。同一页有两个分页时必须区分 |

页码序列规则：总页数 ≤ 7 时全部列出；超过 7 时固定显示第 1 页、最后一页、
当前页前后各一页，其余用省略号。

## ④ 事件与插槽

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:page` | `(page: number)` | 点击页码或上一页 / 下一页时。点当前页不触发 |

**没有插槽。** 省略号、页码、翻页按钮的结构固定 —— 分页是约定俗成的控件，
换一套结构会让人认不出来。

## ⑤ 边界

- **不做数据获取。** 组件只发页码，拉数据与渲染列表由你处理。
- **不做每页条数选择与「跳至第 N 页」。** 需要前者用 `UiSelect` 与分页
  并排；后者目前没有，页数多时只能一页页翻。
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
- **键盘**：`Tab` 在可用按钮间移动，`Enter` / `Space` 触发。没有方向键
  行为 —— 分页是导航，不是列表选择。
- **读屏**：容器是 `<nav aria-label="分页">`；当前页带 `aria-current="page"`；
  每个按钮有独立名称（「第 3 页」「上一页」「下一页」）；
  省略号 `aria-hidden`，不会被念成「点 点 点」。
