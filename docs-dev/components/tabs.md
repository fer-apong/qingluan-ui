# UiTabs 标签页

在一组内容面板之间切换。既可以是纯文字内容，也可以是复杂结构。

## ① 外观

两种形态：下划线式（内容型切换，选中态是品牌色 2px 下划线）与药丸式
（筛选用，选中项是实心块）。内容可以直接写在 `tabs` 数组里。

演示上下两块：内容型与药丸式各一组。

<!-- demo: tabs -->

```vue
<UiTabs v-model="active" :tabs="tabs" label="产品资料" />
```

```ts
const tabs = [
  { id: "product", label: "产品介绍", content: "……" },
  { id: "usage", label: "使用要点", content: "……" },
];
```

药丸式：

```vue
<UiTabs v-model="active" variant="pill" :tabs="tabs" label="品类筛选" />
```

内容优先级：具名插槽 > `content` 字段 > 默认插槽。


## ② 基础用法（传数组即用）

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiTabs } from "ui-standards";

const active = ref("product");
const tabs = [
  { id: "product", label: "产品介绍", content: "这是产品介绍的内容。" },
  { id: "usage", label: "使用要点", content: "这是使用要点的内容。" },
  { id: "data", label: "试验数据", content: "这是试验数据的内容。" },
];
</script>

<template>
  <UiTabs v-model="active" :tabs="tabs" label="产品资料" />
</template>
```

复杂内容用具名插槽（插槽名就是 `tab.id`）：

```vue
<UiTabs v-model="active" :tabs="tabs" label="产品资料">
  <template #product>
    <h3>产品介绍</h3>
    <p>可以放任意结构。</p>
  </template>
  <template #usage>…</template>
  <template #data>…</template>
</UiTabs>
```

药丸式（筛选场景，可带图标与计数）：

```vue
<UiTabs
  v-model="active"
  variant="pill"
  label="品类筛选"
  :tabs="[
    { id: 'all', label: '全部', count: 128, icon: 'list' },
    { id: 'laptop', label: '笔记本电脑', count: 42 },
    { id: 'monitor', label: '显示器', count: 36 },
  ]"
/>
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `tabs` | `TabItem[]` | — | **必需**。每项 `{ id, label, content? }` |
| `modelValue` | `string` | — | 当前 `tab.id`。不传则组件自己管 |
| `label` | `string` | 语言包默认 | `tablist` 的可访问名称 |
| `variant` | `"underline" \| "pill"` | `"underline"` | 下划线式（内容切换）/ 药丸式（筛选） |

`TabItem`：

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | `string` | **必需**。唯一标识，同时用作具名插槽名 |
| `label` | `string` | **必需**。标签上显示的文字 |
| `content` | `string` | 可选。面板内容，纯文字或简单 HTML |
| `icon` | `string` | 可选。Tabler 图标名，渲染在文字前 |
| `count` | `number` | 可选。计数角标，读屏念作「N 项」 |

**内容优先级**：同名具名插槽 > `content` 字段 > 默认插槽。

## ④ 事件与插槽

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: string) => void` | 切换标签时（点击或方向键都触发） |

**插槽**：

| 插槽 | 内容 | 替换掉什么 | 换来的效果 |
|---|---|---|---|
| `#<tab.id>` | 该标签面板的内容，优先级最高 | `content` 字段 | 面板里放标题、列表、表格、表单等任意结构 |
| 默认插槽 | 所有面板共用同一段内容 | —— | 仅用于演示或占位；真实页面不要用 |

#### 具名插槽面板

`content` 只接受一段字符串。面板里要有标题、列表、操作按钮时，把 `tabs` 里的
`content` 去掉，改用与 `tab.id` 同名的插槽 —— 插槽优先级高于 `content`。

<!-- demo: tabs-slots -->

```vue
<UiTabs v-model="active" :tabs="tabs" label="产品资料">
  <template #product>
    <div class="tdemo__panel">
      <h3>型号 A1</h3>
      <p>面向小团队的入门型号，标配 16 GB 内存与 512 GB 固态硬盘。</p>
      <p>
        <span class="tag tag--success">现货</span>
        <span class="tag">含 3 年保修</span>
      </p>
    </div>
  </template>
  <template #usage>
    <div class="tdemo__panel">
      <h3>使用要点</h3>
      <ul>
        <li>首次开机先完成系统更新，再接入外设。</li>
        <li>长期不用时把电量保持在 50% 左右。</li>
      </ul>
    </div>
  </template>
  <template #data>
    <div class="tdemo__panel">
      <h3>试验数据</h3>
      <p>连续运行 72 小时，平均功耗 12 W，机身最高温度 41 ℃。</p>
    </div>
  </template>
</UiTabs>
```

```ts
const tabs = [
  { id: "product", label: "产品介绍" },
  { id: "usage", label: "使用要点" },
  { id: "data", label: "试验数据" },
];
```

- `.tdemo__panel` 不是组件提供的类，是示例里给面板内容排版的几行 CSS；
  不写也能用，只是标题与列表会带着浏览器默认外边距：

  ```css
  .tdemo__panel h3 {
    margin: 0 0 var(--space-2);
    font-size: var(--fs-h4);
    font-weight: var(--fw-semibold);
    color: var(--text-heading);
  }
  .tdemo__panel p {
    margin: 0 0 var(--space-2);
    font-size: var(--fs-ui);
    line-height: 1.7;
    color: var(--text-secondary);
  }
  .tdemo__panel p:last-child { margin-bottom: 0; }
  .tdemo__panel ul {
    margin: 0;
    padding-left: 1.2em;
    font-size: var(--fs-ui);
    line-height: 1.8;
    color: var(--text-secondary);
  }
  .tdemo__panel .tag { margin-right: var(--space-1); }
  ```
- `tabs` 里仍要写 `id` 与 `label` —— 插槽只替换面板内容，标签本身的文字
  仍来自 `label`。
- 插槽名与 `tab.id` 必须**逐字相同**。写错名字不会报错，那个面板会回退到
  `content` 字段或默认插槽，表现为「有一个标签点开是空的」。
- `#product` / `#usage` / `#data` 这些面板都常驻在 DOM 里（`v-show`），
  有表单时它们的值切走再切回还在。

## ⑤ 边界

**药丸式（`variant="pill"`）与分段控件的区别**：药丸式能带计数、能横向滚动，
且每个标签对应一个内容面板；分段控件只切状态，没有面板。

- **`count` 只会渲染成数字 + "项"。** 需要「3 条 / 3 人」这类单位，请自己拼结构或
  用插槽；组件不提供单位自定义。
- **`icon` 只接受内置图标名。** 想放自定义 SVG 或徽标，请用具名插槽自己渲染标签。
- **不支持标签溢出滚动以外的布局控制。** 标签多时横向滚动，不换行、不折叠成菜单。
- **面板切换是 `v-show`，不是 `v-if`。** 所有面板都会挂载（便于保状态），
  内容很多时注意首屏开销。
- **不做路由联动。** 当前标签不会写进 URL，刷新后回到第一项（除非你用
  `v-model` 自己持久化）。
- **`content` 字段是纯字符串，不做 XSS 过滤之外的解析。** 需要富文本请用具名插槽
  并在自己侧处理。
- **不是分段控件。** 分段控件只切状态、没有面板，且用 `aria-pressed`；
  需要"点标签换内容"才是标签页。

## ⑥ 交互与键盘

- 点击标签切换，面板立即换（不需要再按 Enter）。
- 键盘：`←` `→` 在标签间移动并切换，`Home` / `End` 跳首尾。
  这是 roving tabindex —— 只有当前标签是 `tabindex="0"`，其余为 `-1`，
  所以 `Tab` 键会直接离开整组标签，不会逐个停留。
- 面板带 `tabindex="0"`，键盘用户按 `Tab` 可以进入面板读内容。
- 读屏：`role="tablist"` / `role="tab"` / `role="tabpanel"` 齐全；
  `aria-controls` 与 `aria-labelledby` 双向关联；切换时自动更新。
