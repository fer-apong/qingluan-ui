# UiTabs 标签页

在一组内容面板之间切换。标签是按钮，面板里可以放纯文字或任意结构。

## ① 外观

两种形态，用途不同：下划线式做内容切换，药丸式做筛选。

### 下划线式

选中态是品牌色 2px 下划线。标签只变字色与字重，不改变宽度 —— 宽度一变，
切换时相邻标签会跟着位移。

<!-- demo-layout: stack -->
<!-- demo: tabs -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiTabs } from "ui-standards";

const active = ref("product");
const tabs = [
  {
    id: "product",
    label: "产品介绍",
    content: "面向小团队的入门型号，标配 16 GB 内存。",
  },
  { id: "usage", label: "使用要点", content: "首次开机先完成系统更新，再接入外设。" },
  { id: "data", label: "试验数据", content: "连续运行 72 小时，平均功耗 12 W。" },
  { id: "feedback", label: "用户反馈", content: "复杂内容改用同名具名插槽，见 ④。" },
];
</script>

<template>
  <UiTabs v-model="active" :tabs="tabs" label="产品资料" />
</template>
```

### 药丸式

选中项是品牌浅染底（与分段控件同一套选中语言），可带图标与计数。适合「从一组里筛一个」——
每个标签仍然对应一个面板。

<!-- demo-layout: stack -->
<!-- demo: tabs-pill -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiTabs } from "ui-standards";

const active = ref("all");
const tabs = [
  { id: "all", label: "全部品类", icon: "list", count: 128, content: "全部品类共 128 项。" },
  { id: "laptop", label: "笔记本电脑", icon: "package", count: 42, content: "笔记本电脑 42 项。" },
  { id: "monitor", label: "显示器", icon: "device-desktop", count: 36, content: "显示器 36 项。" },
  { id: "mouse", label: "键鼠外设", icon: "mouse", count: 50, content: "键鼠外设 50 项。" },
];
</script>

<template>
  <UiTabs v-model="active" variant="pill" :tabs="tabs" label="品类筛选" />
</template>
```

### 禁用单个标签

<!-- demo-layout: stack -->
<!-- demo: tabs-disabled -->

```vue
<UiTabs v-model="active" :tabs="tabs" label="知识库" />
```

```ts
const tabs: TabItem[] = [
  { id: "guide", label: "使用指南" },
  { id: "api", label: "接口文档" },
  { id: "legacy", label: "旧版文档（已归档）", disabled: true },
  { id: "faq", label: "常见问题" },
];
```

禁用项**仍然渲染**：读者需要知道「有这一项，只是现在不能用」。
它不可点、`Tab` 与方向键都跳过它，读屏播报 `aria-disabled`。

**当前项恰好被禁用时自动退到第一个可用项。** 受控值来自接口或权限过滤，
首帧出现这种不匹配是必然的 —— 不退就会停在一个点不动、看不出在哪的标签上。

### 标签内容自定义

`#tab-<id>` 插槽替换标签本身的内容（角标、未读圆点、图标组合）：

<!-- demo-layout: stack -->
<!-- demo: tabs-tab-slot -->

```vue
<UiTabs v-model="active" :tabs="tabs" label="通知中心">
  <template #tab-inbox>
    <span class="tdemo__tab-custom">
      收件箱
      <span class="tdemo__badge">12</span>
    </span>
  </template>
  <template #tab-alert>
    <span class="tdemo__tab-custom">
      提醒
      <span class="tdemo__dot" aria-label="有未读"></span>
    </span>
  </template>
</UiTabs>
```

```ts
const tabs: TabItem[] = [{ id: "inbox" }, { id: "alert" }];
```

用了 `#tab-<id>` 之后 `label` 可以不写。但**面板仍是另一组插槽** ——
`#inbox` / `#alert`，两组名字前缀不同，不要混。

## ② 基础用法

内容写在 `tabs` 数组里，传数组即用。面板只是纯文字时，这是最短的写法：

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

`v-model` 绑定的是当前 `tab.id`。不传 `modelValue` 时组件自己管当前项，
但拿不到「当前停在哪」，多数场景还是绑一下。

面板里要有标题、列表、按钮时，改用与 `tab.id` 同名的具名插槽 —— 见 ④。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `tabs` | `TabItem[]` | — | **必需**。标签项数组，字段见 ③ 段末尾的第二张表 |
| `modelValue` | `string` | — | 当前 `tab.id`。不传则组件自己管 |
| `label` | `string` | `"标签页"` | `tablist` 的可访问名称（取自语言包） |
| `variant` | `"underline" \| "pill"` | `"underline"` | 下划线式（内容切换）/ 药丸式（筛选） |

`tabs` 数组里每一项（`TabItem`）的字段：

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | `string` | **必需**。唯一标识，同时用作具名插槽名 |
| `label` | `string` | 标签上显示的文字。用 `#tab-<id>` 插槽时可省略 |
| `disabled` | `boolean` | 可选。禁用这一项：不可点、键盘跳过 |
| `content` | `string` | 可选。面板内容，**纯文本**；不解析 HTML |
| `icon` | `string` | 可选。Tabler 图标名，渲染在文字前 |
| `count` | `number` | 可选。计数角标，读屏念作「N 项」 |

**内容优先级**：同名具名插槽 > `content` 字段 > 默认插槽。

## ④ 事件与插槽

### 事件

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:modelValue` | `(value: string)` | 切换标签时（点击或方向键都触发） |

### 插槽

| 插槽 | 内容 | 替换掉什么 | 换来的效果 |
|---|---|---|---|
| `#tab-<tab.id>` | **标签本身**的内容 | `label` 文字 | 角标、未读圆点、图标 + 文字组合 |
| `#<tab.id>` | 该标签面板的内容，优先级最高 | `content` 字段 | 面板里放标题、列表、表格、表单等任意结构 |
| 默认插槽 | 所有面板共用同一段内容 | `content` 字段 | 仅用于演示或占位；真实页面不要用 |

`content` 只接受一段纯文本。面板里要有标题、列表、操作按钮时，把 `tabs` 里的
`content` 去掉，改用与 `tab.id` 同名的插槽：

<!-- demo-layout: stack -->
<!-- demo: tabs-slots -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiTabs } from "ui-standards";

const active = ref("product");
const tabs = [
  { id: "product", label: "产品介绍" },
  { id: "usage", label: "使用要点" },
  { id: "data", label: "试验数据" },
];
</script>

<template>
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
</template>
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

## ⑤ 边界

- **禁用项不画下划线。** 那条线是「当前项」的标记；给禁用项也画会让人以为
  它是当前页。禁用项本身仍可被读到（`aria-disabled`）。
- **`content` 是纯文本。** 按原样显示，不解析 HTML —— 写 `<b>` 会看到
  字面标签。要结构化内容请用具名插槽。
- **`count` 只会渲染成数字 + "项"。** 需要「3 条 / 3 人」这类单位，
  请把单位写进 `label`，或不用 `count`、自己在面板里显示数量。
- **`icon` 只接受内置图标名。** 要放自定义 SVG 或徽标，用 `#tab-<id>`
  插槽整块替换标签内容。 
- **标签不换行。** 放不下时横向滚动，且滚动条是隐藏的 —— 被截掉的标签
  没有任何视觉提示。标签控制在 5 个以内，或改用可换行的分段控件。
- **面板切换用 `v-show`，不是 `v-if`。** 所有面板都会挂载（便于保状态），
  内容很多时注意首屏开销。
- **不做路由联动。** 当前标签不会写进 URL，刷新后回到第一项（除非你用
  `v-model` 自己持久化）。
- **不是分段控件。** 分段控件只切状态、没有面板，且用 `aria-pressed`；
  需要「点标签换内容」才是标签页。

## ⑥ 交互与键盘

- **切换**：点击标签，面板立即换（不需要再按 Enter）。`Enter` / `Space`
  在标签上等于点击 —— 它们是原生 `<button>`。
- **禁用项**：点击无反应，`Tab` 与方向键都跳过它（在可用项之间循环）。
  读屏播报「不可用」。当前项被禁用时自动退到第一个可用项。
- **方向键**：`←` `→` 在标签间移动**并同时切换面板**，`Home` / `End`
  跳首尾。不支持上下方向键。
- **Tab 顺序**：roving tabindex —— 只有当前标签是 `tabindex="0"`，其余为
  `-1`，所以 `Tab` 会直接离开整组标签，进入当前面板。
- **面板**：带 `tabindex="0"`，键盘用户按 `Tab` 可以进入面板读内容。
  切换标签不会把焦点移进面板。
- **读屏**：`role="tablist"` / `role="tab"` / `role="tabpanel"` 齐全；
  `aria-controls` 与 `aria-labelledby` 双向关联，切换时自动更新。
  计数角标念作「N 项」。
