# UiTimeline 时间线

按时间顺序展示「已经发生过的事」。只读、全量显示每个时间点及其内容。

**它不回答「到哪一步了」。** 那是 `UiSteps` 的职责 —— 两者的数据形状不同：
时间线是**事件流**（一个数组，只有过去），步骤条是**状态机**（有序步骤 +
当前索引，能算出未来）。选哪个看读者要问什么：

| 读者的问题 | 用哪个 |
|---|---|
| 「现在到哪一步了？还剩几步？」 | `UiSteps`（窄栏用 `direction="vertical"`） |
| 「之前发生过什么？什么时候？」 | `UiTimeline` |
| 「要切到某一步看它的内容」 | `UiStepTabs` |

## ① 外观

### 后台：操作审计（倒序）

<!-- demo-layout: stack -->
<!-- demo: timeline-audit -->

```vue
<script setup lang="ts">
import { UiTimeline } from "ui-standards";
import type { TimelineItem } from "ui-standards";

const items: TimelineItem[] = [
  {
    id: "a3",
    time: "11-17 14:32",
    title: "张三（管理员）修改了收货地址",
    desc: "广东省深圳市南山区 → 广东省广州市天河区",
    tone: "warning",
    author: { name: "张三" },
    meta: [
      { label: "IP", value: "113.88.12.44" },
      { label: "来源", value: "后台 · Chrome / macOS" },
    ],
    actions: [{ label: "查看详情" }],
  },
  {
    id: "a2",
    time: "11-17 09:15",
    title: "系统自动任务：库存同步完成",
    tone: "success",
    meta: [{ label: "同步条数", value: "1,284" }],
  },
  {
    id: "a1",
    time: "11-16 22:40",
    title: "李四提交了退款申请",
    desc: "原因：商品与描述不符。等待客服处理。",
    author: { name: "李四" },
    actions: [{ label: "处理", tone: "danger" }],
  },
];
</script>

<template>
  <UiTimeline :items="items" order="desc" label="操作记录" />
</template>
```

**`order="desc"` 反转的是显示，不是序号。** 序号按数据顺序分配 ——
`index` 表达「这是第几条事实」，不是「它排在第几个」。

### 前台：发展历史（正序 + 图文）

<!-- demo-layout: stack -->
<!-- demo: timeline-history -->

```vue
<UiTimeline :items="historyItems" label="发展历程" />
```

```ts
const historyItems: TimelineItem[] = [
  {
    id: "h1",
    time: "2021 年",
    title: "在深圳成立",
    desc: "三个人、一间小办公室，从第一个客户开始。",
    images: [{ src: "/history/2021.jpg", alt: "创始团队在办公室" }],
  },
  {
    id: "h2",
    time: "2023 年",
    title: "发布第一代产品",
    desc: "上线三个月，服务超过两千家企业。",
    images: [
      { src: "/history/v1-cover.jpg", alt: "第一代产品界面" },
      { src: "/history/v1-photo.jpg", alt: "发布会现场" },
    ],
  },
];
```

**时间线不假设只用于后台。** 官网发展历史、产品更新日志、项目案例流程
都是一等场景，所以支持 `order="asc"` 正序、图片、横向。

### 图片布局

<!-- demo-layout: stack -->
<!-- demo: timeline-images -->

```vue
<UiTimeline :items="imageItems" label="图片布局" />
```

| 张数 | 排布 | 比例 |
|---|---|---|
| 1 | 单图 | **原比例**，限宽 416 / 限高 320，不放大 |
| 2 | 2 列 | 1:1 + cover |
| 3 | 3 列 | 1:1 + cover |
| 4 | 2 列 2 行 | 1:1 + cover |
| 横向（任意张数） | 同上 | 16:9 + cover |

**比例永不扭曲。** 2–4 张用 `cover`（按比例放大后裁掉溢出，不是压缩）；
单张用 `contain` 或不设尺寸（完整显示）。**永不放大超过图片自身尺寸** ——
一张 200×150 的小图就显示 200×150。

**超过 4 张会被截断**，并在控制台警告一次。请在数据层裁剪。

### 字段组合：序号 / 语义色 / 作者 / 附加数据 / 操作

<!-- demo-layout: stack -->
<!-- demo: timeline-fields -->

```vue
<UiTimeline :items="orderTimeline" label="订单流转" />
```

```ts
const orderTimeline: TimelineItem[] = [
  {
    id: "f1",
    time: "11-17 14:32",
    title: "已发货",
    desc: "顺丰速运 · SF1234567890",
    index: true,
    tone: "success",
    author: { name: "仓库 · 王五" },
    meta: [
      { label: "运单号", value: "SF1234567890" },
      { label: "预计送达", value: "11-18 之前" },
    ],
    images: [{ src: "/orders/shipment.jpg", alt: "装车照片" }],
    actions: [{ label: "查看物流" }, { label: "联系快递" }],
  },
];
```

**`tone` 只改圆点，不改整条背景。** 红色边框混在十条正常记录里，
眼睛会先看到框、后看到内容；一屏十条红色会让「重要」失去意义。
要更强的信号，用 `#item` 插槽自己加左侧色条。

### 横向

<!-- demo-layout: stack -->
<!-- demo: timeline-horizontal -->

```vue
<UiTimeline :items="historyItems" direction="horizontal" label="横向发展历程" />
```

横向时每项**定宽**（`--timeline-item-w`，默认 300px），图片一律 16:9 ——
一排卡片高度要齐，否则像锯齿。

**滚动条自动出现**：小于容器时没有，超过时才显示。8px 高、圆角、
跟随主题色。

### 加载中

<!-- demo-layout: stack -->
<!-- demo: timeline-pending -->

```vue
<UiTimeline
  :items="recentItems"
  order="desc"
  pending
  pending-text="正在加载更早的记录…"
  label="加载中"
/>
```

时间线几乎都是分页拉取的。20 条到底时读者会以为「没有了」——`pending`
在末尾挂一个转圈的节点，示意「还有，正在取」。

`pending` **永远在视觉末尾**：`order="desc"` 时视觉末尾是数组开头 ——
分页加载「更早的记录」时，加载指示就该在那儿。

## ② 基础用法

只给 `time` 就是一条纯时间记录；只给 `images` 就是一条图集。
**所有字段都可空，空则整块不渲染。**

```vue
<script setup lang="ts">
import { UiTimeline } from "ui-standards";
import type { TimelineItem } from "ui-standards";

const items: TimelineItem[] = [
  { id: 1, time: "2026-11-17 14:32", title: "上线 v2.16.0" },
  { id: 2, time: "2026-11-16 18:20", title: "修复登录超时" },
];
</script>

<template>
  <UiTimeline :items="items" label="发布记录" />
</template>
```

**数组顺序就是显示顺序。** 正序、倒序由 `order` 决定；要自定义顺序，
在传入前自己排好数组。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `items` | `TimelineItem[]` | 必填 | 数组顺序即显示顺序 |
| `direction` | `"vertical" \| "horizontal"` | `"vertical"` | 纵向轴在左；横向每项定宽、溢出滚动 |
| `order` | `"asc" \| "desc"` | `"asc"` | `desc` 反转**显示**，序号仍按数据顺序 |
| `pending` | `boolean` | `false` | 末尾挂一个加载节点 |
| `preview` | `boolean` | `true` | 点图打开 `UiLightbox` |
| `label` | `string` | `""` | `<ol>` 的可访问名称。**同页多个时间线时必传** |
| `pendingText` | `string` | `"加载中…"` | pending 节点的文字 |

### `TimelineItem` 字段（全部可空）

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | `string \| number` | **必填**。唯一标识 |
| `time` | `string` | 已格式化的时间文字。**组件不解析日期** —— 时区与格式是产品决定 |
| `title` | `string` | 一句话标题 |
| `desc` | `string` | 补充说明 |
| `tone` | `"default" \| "success" \| "warning" \| "error"` | 语义色，**只改圆点** |
| `icon` | `string` | Tabler 图标名，替换圆点内容。与 `index` 同时给时**图标优先** |
| `index` | `boolean` | 圆点显示序号，按**数据顺序**（不随 `order` 反转） |
| `author` | `{ name, avatar?, href? }` | 操作人。有 `avatar` 时渲染 `UiAvatar` |
| `meta` | `{ label, value }[]` | 附加数据行（运单号、IP、耗时） |
| `images` | `{ src, alt }[]` | **最多 4 张**，超出截断 + 警告 |
| `actions` | `{ label, href?, tone? }[]` | 详情链接与操作 |

### 圆点图标

`icon` 用 Tabler 图标名替换圆点里的内容。**与 `index` 同时给时图标优先** ——
一个圆点里放不下两样东西。

<!-- demo-layout: stack -->
<!-- demo: timeline-icons -->

```vue
<UiTimeline :items="releaseItems" label="发布记录" />
```

```ts
const releaseItems: TimelineItem[] = [
  { id: "ic1", time: "11-17 14:32", title: "v2.16.0 上线成功", icon: "check", tone: "success" },
  { id: "ic2", time: "11-16 18:20", title: "v2.15.1 上线失败，已回滚", icon: "alert-triangle", tone: "error" },
  { id: "ic3", time: "11-16 10:05", title: "构建完成", icon: "package" },
];
```

图标与 `tone` 可以叠加：图标表达「发生了什么」，`tone` 表达「好还是坏」。

## ④ 事件与插槽

**事件只有灯箱相关的一个：**

| 事件 | 参数 | 说明 |
|---|---|---|
| `image-preview` | `(item, imageIndex)` | 点图时发出。⚠️ 传 `preview: false` 时由你接管 |

### 内置灯箱与 `preview`

`preview` 默认 `true`：点图打开 `UiLightbox`。传 `false` 就不弹，
只发 `image-preview` 事件 —— 接自己的查看器时用。

<!-- demo-layout: stack -->
<!-- demo: timeline-preview-off -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiTimeline } from "ui-standards";
import type { TimelineItem } from "ui-standards";

const items: TimelineItem[] = [
  {
    id: "h1",
    time: "2021 年",
    title: "在深圳成立",
    desc: "三个人、一间小办公室，从第一个客户开始。",
    images: [{ src: "/history/2021.jpg", alt: "创始团队在办公室" }],
  },
];

const previewCount = ref(0);

function onImagePreview(): void {
  previewCount.value += 1;
}
</script>

<template>
  <UiTimeline
    :items="items"
    :preview="false"
    label="关闭灯箱"
    @image-preview="onImagePreview"
  />
  <p class="sub">已点 {{ previewCount }} 次</p>
</template>
```

**无论 `preview` 真假都会发事件** —— `preview: false` 时使用方正要接管
灯箱，而那正是他需要知道「点了哪一张」的时候。

⚠️ 关掉 `preview` **不会**让图片按钮变成禁用态（那样 click 收不到，
事件永远发不出来），只是不弹内置灯箱。

| 插槽 | 作用域 | 用途 |
|---|---|---|
| `item` | `{ item, index, last }` | **整项内容**接管。轴与圆点仍由组件负责 |

`#item` 用于：变更前→变更后的 diff、多条连续会话、真实的分页按钮、
自定义布局。作用域里的 `index` 是**数据下标**（0 起），`last` 是
**视觉最后一项**（`order="desc"` 时是数组第一项）。

```vue
<UiTimeline :items="items">
  <template #item="{ item, last }">
    <p class="my-time">{{ item.time }}</p>
    <DiffView :before="item.before" :after="item.after" />
    <a v-if="!last" href="#more">继续</a>
  </template>
</UiTimeline>
```

**用 `#item` 之后 `time` / `title` / `desc` / `images` 等字段不再渲染** ——
插槽是整块替换，不是追加。

## ⑤ 边界

- **不做流程进度。** 没有 `active`、没有「未开始」态 —— 那是 `UiSteps`。
  纵向审批流用 `UiSteps direction="vertical"`。
- **不解析日期。** `time` 是一段已格式化的文字。时区、`2026 年` 还是
  `11-17 14:32`、要不要「今天」，全由你决定。组件内部读当前时间会
  违反 SSR 硬规则（服务端与客户端渲染结果可能不一致）。
- **不做日期分组。** 「今天 / 昨天」需要时区与文案，两个都是产品决定。
  用「多个 `UiTimeline` + 小标题」组合。
- **不做分页 / 加载更多。** 那是列表的职责；配 `UiPagination`。
  `pending` 只负责「末尾有个转圈提示」，不发请求。
- **不做变更前→变更后的 diff、不做多条连续会话。** 用 `#item`。
- **图片最多 4 张。** 第 5 张起不渲染（控制台警告一次）。不画「+N」遮罩 ——
  那会变成「看着可点、点了没反应」。
- **单图保原比例，纵向 2–4 张裁成 1:1。** 裁切 ≠ 压缩：`cover` 是按比例
  放大后裁边，比例没变。要保留原比例的图就用 1 张。
- **3 张在 320px 视口下每张约 80px。** 作为「有几张照片」的提示够用，
  作为「看内容」不够 —— 点开灯箱。
- **超长图（高/宽 > 3）在时间线里只显示顶部 320px**，底部有渐隐提示。
  完整内容要点开灯箱（灯箱里容器纵向滚动）。
- **横向每项定宽。** 内容长的项在卡片内折行，不撑宽卡片。改宽度用
  `--timeline-item-w`。
- **横向在极窄容器（< 320px）下不切纵向** —— 仍是横向滚动。要纵向就传
  `direction="vertical"`。
- **不做垂直居中的 `alternate` 交错、不做线条样式（虚线/点线）、不做尺寸档。**

## ⑥ 交互与键盘

- **只读**：时间线本身不可点、不接收焦点。
- **图片可点**（`preview` 为真时）：点击打开 `UiLightbox`，画廊范围是
  这一条记录的图片，从点中的那张开始。`Tab` 可达，`Enter` / `Space` 触发。
- **`actions` 里的链接**：有 `href` 时是原生 `<a>`，`Enter` 跳转、
  右键可新标签打开；没有 `href` 时是 `role="button"`，`Enter` / `Space` 触发。
- **横向滚动**：容器带 `tabindex="0"` + `role="region"` + `aria-label`，
  键盘可用方向键横向滚动 —— 否则键盘用户看不到后面几项。
- **读屏**：结构是 `<ol>` + `<li>`，条目按顺序播报。圆点与轴线是
  `aria-hidden`（它们只有视觉意义，进度信息由 `index` 的文字承担）。
- **`pending` 节点**：`aria-live="polite"`，读屏会播报「加载中」。
