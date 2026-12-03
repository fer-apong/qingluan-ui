# UiDescList 描述列表

后台详情页的主体：左列标签等宽对齐，右列取值左对齐，一屏扫完。

## ① 外观

### 订单详情

<!-- demo-layout: stack -->
<!-- demo: desc-order -->

```vue
<script setup lang="ts">
import { UiDescList } from "ui-standards";
import type { DescItem } from "ui-standards";

const orderFields: DescItem[] = [
  { label: "订单号", value: "A-20482" },
  { label: "客户", value: "陈晓（chenxiao@example.com）" },
  { label: "收货地址", value: "广东省深圳市南山区科技园南区 8 栋 1203" },
  { label: "支付方式", value: "企业转账 · 尾号 4417" },
  { label: "金额", value: "¥ 12,480.00" },
  {
    label: "备注",
    value: "工作日白天送货，到达前 30 分钟电话联系。这份备注比较长，用来检验右列长文本的折行——它不该把整行撑宽。",
  },
];
</script>

<template>
  <UiDescList :items="orderFields" />
</template>
```

左列宽度由**最长的那个标签**决定，其余等宽对齐。长取值会折行，不会把整行撑宽。

### 自定义取值

`#value` 覆盖右侧内容：状态徽章、链接、多行地址都放得下。

<!-- demo-layout: stack -->
<!-- demo: desc-custom -->

```vue
<UiDescList :items="customFields">
  <template #value="{ row }">
    <span v-if="row.label === '状态'" class="tag tag--brand">{{ row.value }}</span>
    <a v-else-if="row.label === '客户'" href="#customer">{{ row.value }}</a>
    <span v-else-if="row.label === '收货地址'" class="desc-demo__addr">
      广东省深圳市南山区<br>科技园南区 8 栋 1203
    </span>
    <span v-else>{{ row.value }}</span>
  </template>
</UiDescList>
```

`row` 是 `DescItem`，`index` 是它在 `items` 里的位置。

### 一个标签配多个取值

「联系电话」有两个号码时，`items` 表达不了 —— 用默认插槽自己写 `dt` / `dd`：

<!-- demo-layout: stack -->
<!-- demo: desc-slot -->

```vue
<UiDescList>
  <div class="desc-list__row">
    <dt class="desc-list__term">联系电话</dt>
    <dd class="desc-list__detail">0755-8888 0000</dd>
    <dd class="desc-list__detail">400-800-1234（客服）</dd>
  </div>
  <div class="desc-list__row">
    <dt class="desc-list__term">邮箱</dt>
    <dd class="desc-list__detail">ops@example.com</dd>
  </div>
</UiDescList>
```

每一组用 `.desc-list__row` 包起来。**这层包装不是可选的**：`<dl>` 里
`dt` 与 `dd` 是平铺的，「哪几个 `dd` 属于同一个 `dt`」只能靠位置猜；
包一层之后每组自成一块，加样式、改顺序都不会串。

### 强制单列

容器够宽、但页面要求窄栏时（详情页右侧的摘要卡），传 `stacked`：

<!-- demo-layout: stack -->
<!-- demo: desc-stacked -->

```vue
<UiDescList :items="orderFields.slice(0, 3)" stacked />
```

堆叠后每个标签在上、值在下，标签是**小一号、加粗、次要色**。
三样一起用是有原因的：深色下 `--text-secondary` 与 `--text-body`
只差 1.26:1（`#c2c2c2` vs `#d9d9d9`），单靠颜色分不出哪个是标签。

组内（标签→值）间距 2px、组间 12px —— **间距承担分组**，不是颜色。
两行等距时读者会把标签读成上一项的第二行。

### 空值

`null`、`undefined`、空串都显示占位符（默认「—」）。

<!-- demo-layout: stack -->
<!-- demo: desc-empty -->

```vue
<UiDescList :items="emptyFields" />
```

```ts
const emptyFields: DescItem[] = [
  { label: "优惠券", value: "" },
  { label: "发票抬头", value: null },
  { label: "备注" },
  { label: "客服工单", value: "无" },
];
```

**留白是错的。** 详情页里「字段不存在」与「字段存在但为空」含义不同：
留白让读者以为这一项不存在，而实际上有过这个字段、值为空。占位符把这件事说清楚。

占位文字可以换：

<!-- demo-layout: stack -->
<!-- demo: desc-empty-text -->

```vue
<UiDescList :items="emptyFields" empty-text="未填写" />
```

「—」适合事实性字段（日期、金额、编号）；「未填写」适合表单类字段
（备注、发票抬头）—— 后者暗示「这里本来该有内容」。两种都行，
**选哪个取决于这句话对读者意味着什么**。

## ② 基础用法

```vue
<script setup lang="ts">
import { UiDescList } from "ui-standards";
import type { DescItem } from "ui-standards";

const fields: DescItem[] = [
  { label: "订单号", value: "A-20482" },
  { label: "金额", value: "¥ 12,480.00" },
  { label: "备注", value: "工作日白天送货。" },
];
</script>

<template>
  <UiDescList :items="fields" />
</template>
```

**放进详情页的骨架里。** 它与 `UiBreadcrumb`、`UiPageHead` 是同一套结构：

```vue
<div class="stack">
  <UiBreadcrumb :items="crumbs" />
  <UiPageHead title="订单 #A-20482" lead="2026-11-09 14:32 创建，已支付。" />
  <UiDescList :items="fields" />
</div>
```

宽度由父容器决定。整页详情通常放在 `.container--narrow` 或卡片里。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `items` | `DescItem[]` | `[]` | 数据。不传时用默认插槽自己写 `dt` / `dd` |
| `emptyText` | `string` | `"—"` | 空值显示成什么。传 `""` 表示留空 |
| `stacked` | `boolean` | `false` | 强制单列。默认按容器宽度自动判断 |

### `DescItem` 字段

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `label` | `string` | 是 | 左侧标签。空串或纯空白的行会被跳过 |
| `value` | `string \| number \| null` | 否 | 右侧取值。`null` / `undefined` / `""` 按「空」处理 |

## ④ 事件与插槽

**没有事件。** 它是纯展示结构，没有任何交互。

| 插槽 | 作用域 | 用途 |
|---|---|---|
| 默认插槽 | — | 自己写 `dt` / `dd`。用于「一个标签配多个取值」 |
| `value` | `{ row: DescItem, index: number }` | 覆盖右侧内容。徽章、链接、多行文本 |

### 用 `#value` 还是默认插槽

| 情况 | 用 |
|---|---|
| 每组仍是一对标签-取值，只是取值要画得复杂些 | `#value` |
| 一个标签要配几个取值，或某组要跨两列 | 默认插槽 |

## ⑤ 边界

- **不做编辑。** 它是只读展示；要改字段用表单组件。
- **不做分组与小标题。** 一屏十几项要分类时，拆成两个 `UiDescList`，
  中间插一个小标题，别让它长出一个 `group` 属性。
- **不做折叠。** 字段多到要折叠时，那不是描述列表，是详情页的分区块。
- **不做固定列宽。** 左列取最长标签的宽度。给固定像素值会在长标签上截断，
  而截断的标签是最难查的一类内容缺陷 —— 读者以为字段没了。
- **不做「复制」按钮。** 需要复制某个值时，用 `#value` 自己放一个。
- **`emptyText=""` 会退回留白**，那正是本组件要避免的。只在「这一项
  本来就不该出现」时用。
- **`items` 里的 `value` 是纯文本。** 不解析 HTML；要结构用 `#value`。

## ⑥ 交互与键盘

- **没有交互。** 不可点、不可聚焦、不进 Tab 顺序。
- **读屏**：结构是 `<dl>` + `<dt>` + `<dd>`，读屏会念成「描述列表」，
  并在每项前报出标签。**不要改成 `<ul>` / `<li>`** —— 那会读成「列表，两项」，
  丢掉「标签-取值」这层关系。
- **`#value` 里放了链接或按钮时**，那些元素自己进 Tab 顺序，行为与你在别处写的一致。
- **空值占位符会被读屏念出来**（「—」）。要更明确的朗读，用 `#value` 换成
  一段带 `u-sr-only` 的文字。
