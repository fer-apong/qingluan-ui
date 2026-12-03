# UiPopover 浮层

从某个元素旁边展开的浮层。下拉菜单、气泡提示、任意面板都用它承载。
定位交给 Floating UI。

## ① 外观

有锚点、会避让视口边缘。两种外壳：菜单（无内边距、带菜单项结构）与
卡片（带内边距、任意内容）。从哪一侧展开，进场动画就从哪一侧位移进来。

演示是一个数据驱动的菜单：图标、禁用项、危险项、链接项、分隔线混排。

<!-- demo: popover-menu -->

```vue
<template>
  <UiPopover :items="items" placement="bottom-start" :offset="6" @select="onSelect">
    <template #trigger><span class="btn btn--outline">更多操作</span></template>
  </UiPopover>
</template>
```

```ts
const items: PopoverEntry[] = [
  { key: "edit", label: "编辑", icon: "pencil" },
  { key: "duplicate", label: "复制一份", icon: "copy" },
  { key: "export", label: "导出为 CSV", icon: "download", disabled: true },
  { type: "divider" },
  { key: "docs", label: "查看文档", icon: "external-link", href: "/docs" },
  { key: "delete", label: "删除", icon: "trash", danger: true },
];

function onSelect(key: string) {
  if (key === "delete") remove();
  if (key === "edit") openEditor();
}
```

`items` 给了就由组件渲染菜单项 —— 图标列对齐、禁用不可点、危险项红字、
`href` 渲染成真链接、分隔线加空隙，都由组件保证。**不传 `items` 时走默认
插槽**，内容完全自己写。

### 有图标与无图标混排

这是数据驱动渲染存在的首要理由：**只要有一项带图标，整列都会留出图标位**，
没有图标的项只是空位。手写菜单做不到这一点 —— 每项的图标宽窄不一，
标签左边缘就是参差的。

<!-- demo: popover-icons -->

```vue
<UiPopover :items="mixed" placement="bottom-start">
  <template #trigger><span class="btn btn--outline">图标对齐</span></template>
</UiPopover>
```

```ts
const mixed: PopoverEntry[] = [
  { key: "a", label: "带图标的第一项", icon: "star" },
  { key: "b", label: "带图标的第二项", icon: "heart" },
  { key: "c", label: "没有图标的一项" },
  { key: "d", label: "也没有图标的一项" },
];
```

### 方向与对齐

四个方向 × 三种对齐 = 12 种组合，全部可用：

| 方向 | 左 / 上对齐 | 居中 | 右 / 下对齐 |
|---|---|---|---|
| 向下展开 | `bottom-start` | `bottom` | `bottom-end` |
| 向上展开 | `top-start` | `top` | `top-end` |
| 向右展开 | `right-start` | `right` | `right-end` |
| 向左展开 | `left-start` | `left` | `left-end` |

**居中是不带后缀的写法**：写 `bottom`，不是 `bottom-center`。

⚠️ **`start` / `end` 在两个方向上是两个轴**：

- `bottom-start` / `bottom-end` → **横向**左对齐 / 右对齐
- `right-start` / `right-end` → **纵向**顶部对齐 / 底部对齐

同一组词，上下方向指横向、左右方向指纵向。左 / 右展开时习惯用 `-start`：
面板的第一项与触发器顶对齐，视线不用跳。

下面的演示把 12 种都摆出来，每个都关掉了翻转（`:flip="false"`）——
否则放不下时会自动翻到另一侧，演示的就不是「指定方向」了。

<!-- demo: popover-placement -->

```vue
<UiPopover
  v-for="p in placements"
  :key="p"
  :items="items"
  :placement="p"
  :flip="false"
>
  <template #trigger><span class="btn btn--outline btn--sm">{{ p }}</span></template>
</UiPopover>
```

```ts
const placements = [
  "bottom-start", "bottom", "bottom-end",
  "top-start", "top", "top-end",
  "right-start", "right", "right-end",
  "left-start", "left", "left-end",
];
```

**默认 `placement="auto"`**（实际按 `bottom` 处理）并开启翻转：写
`placement="bottom"` 只是「首选底部」，放不下会自动翻上去。想要严格指定
不翻转，传 `:flip="false"`。

### 触发器不是按钮

默认触发器是 `<button>`。但触发内容里**已经有自己的按钮**时（比如多选
下拉里每个标签的「移除」×），套在 `<button>` 里就是嵌套按钮 ——
非法 HTML，浏览器解析行为不可预测。

这时传 `as="div"`（或 `span`）。组件会自动补 `role="button"`、
`tabindex="0"`、Enter / Space / ↓ 的键盘处理。

<!-- demo: popover-trigger-div -->

```vue
<UiPopover as="div" :items="categories" placement="bottom-start">
  <template #trigger>
    <span class="trigger-box">
      <span v-for="tag in tags" :key="tag" class="tag tag--brand">
        {{ tag }}
        <button type="button" class="tag__remove" :aria-label="`移除 ${tag}`" @click.stop="removeTag(tag)">
          ×
        </button>
      </span>
    </span>
  </template>
</UiPopover>
```

`.trigger-box` 是示例自己的样式（边框、内边距、聚焦环），复制这两条即可：

```css
.trigger-box {
  display: inline-flex; flex-wrap: wrap; align-items: center; gap: var(--space-2);
  min-height: var(--control-h); padding: 0 var(--control-px);
  border: var(--border-width) solid var(--border-default);
  border-radius: var(--radius-input); background: var(--surface-card);
  cursor: pointer;
}
.trigger-box:focus-visible { outline: 0; border-color: var(--border-brand); box-shadow: var(--focus-ring); }
```

同样的形态也能用来做**链接触发器**（导航项的顶级项）：

<!-- demo: popover-trigger-link -->

```vue
<UiPopover as="div" :items="navItems" placement="bottom-start">
  <template #trigger>
    <span class="trigger-link">产品 <UiIcon name="chevron-down" :size="16" /></span>
  </template>
</UiPopover>
```

### 菜单项的可选项

| 字段 | 类型 | 说明 |
|---|---|---|
| `key` | `string` | 唯一标识，`select` 事件回传它 |
| `label` | `string` | 显示文字 |
| `icon` | `string` | Tabler 图标名。任一项有图标时整列留位 |
| `disabled` | `boolean` | 不可点、不可 Tab 到、方向键跳过 |
| `danger` | `boolean` | 危险操作，红字 |
| `href` | `string` | 有值渲染成 `<a>`；点击后照常导航 |
| `role` | `menuitem` / `menuitemradio` / `menuitemcheckbox` | 勾选型菜单用后两者 |

`{ type: "divider" }` 是分隔线，`{ type: "group", label, items }` 是分组。

<!-- demo: popover-danger -->

```vue
<UiPopover :items="actions" placement="bottom-start">
  <template #trigger><span class="btn btn--outline">记录操作</span></template>
</UiPopover>
```

```ts
const actions: PopoverEntry[] = [
  { key: "rename", label: "重命名", icon: "pencil" },
  { key: "duplicate", label: "复制", icon: "copy" },
  { type: "divider" },
  { key: "archive", label: "归档", icon: "archive" },
  { key: "delete", label: "删除这条记录", icon: "trash", danger: true },
];
```

### 进场动画

从哪一侧展开就从哪一侧位移进来（4px + 淡入，120ms）。翻转到上方时
动画方向跟着翻 —— 组件把 flip 之后的实际方向写进 `data-side`。

**不做离场动画。** 菜单是高频操作，「打开 → 点一项 → 关」再加 150ms
会明显变迟钝。模态框、抽屉那类低频浮层才值得等退场。

系统开了「减少动态效果」时动画被压到瞬时（全局规则，不需要单独开关）。

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiPopover } from "ui-standards";

const open = ref(false);
</script>

<template>
  <UiPopover v-model="open" placement="bottom-start" :items="items" @select="handle">
    <template #trigger><span class="btn btn--outline">更多操作</span></template>
  </UiPopover>
</template>
```

任意内容（不给 `items`，用默认插槽）：

```vue
<UiPopover v-model="open" placement="bottom-start" :offset="8">
  <template #trigger><span class="btn btn--outline">筛选</span></template>
  <div class="filter-panel">
    <!-- 表单、列表、任意内容 -->
  </div>
</UiPopover>
```

带表单的浮层建议加 `role="dialog"`：面板内第一个输入框会自动获得焦点，
方向键导航不会开启（`role` 为 `menu` 才有）。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `items` | `PopoverEntry[]` | — | 菜单数据。传了就由组件渲染，忽略默认插槽 |
| `placement` | 见上表 12 种 + `auto` | `"auto"` | 首选方向与对齐 |
| `offset` | `number` | `8` | 与触发器的间距（px） |
| `flip` | `boolean` | `true` | 空间不足时翻到另一侧 |
| `shift` | `boolean` | `true` | 越界时平移回来 |
| `maxHeight` | `number` | — | 最大高度**上限**。不传则交给视口 |
| `as` | `"button" \| "div" \| "span"` | `"button"` | 触发器元素 |
| `role` | `"menu" \| "dialog" \| "none"` | `"none"` | 面板语义。传了 `items` 时自动是 `menu` |
| `disabled` | `boolean` | `false` | 整个浮层禁用 |
| `modelValue` | `boolean` | — | 受控打开状态。不传则自管 |

## ④ 事件与插槽

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `select` | `(key, item)` | 点了菜单项。禁用项不触发 |
| `update:modelValue` | `(open: boolean)` | 打开 / 关闭时 |

| 插槽 | 内容 | 替换掉什么 | 换来的效果 |
|---|---|---|---|
| `#trigger` | 触发器内容 | —— | 任意触发器形态；根元素由 `as` 决定，不要再套一层按钮 |
| 默认 | 面板任意内容 | —— | 表单、列表、图表；**只在「不传 `items`」时生效** |
| `#item-<key>` | 某一项的整行内容 | 该项的 `label` | 两行文字、价格、徽章；图标列仍由组件留位 |

#### 菜单项插槽

`items` 模式下的每一项默认只渲染「图标 + 一行文字」。要放两行内容（名称 +
价格、标题 + 说明）时，用 `#item-<key>`：它替换的是**图标之后**那一块，
图标列仍由组件统一留位，所以混排时左边缘依然对齐。

<!-- demo: popover-item-slot -->

```vue
<UiPopover :items="items" placement="bottom-start" :offset="6">
  <template #trigger><span class="btn btn--outline">选择套餐</span></template>
  <template #item-pro="{ item }">
    <span class="pdemo__two-line">
      <b>{{ item.label }}</b>
      <small>¥ 299 / 月 · 最多 20 人</small>
    </span>
  </template>
</UiPopover>
```

```ts
const items: PopoverEntry[] = [
  { key: "pro", label: "专业版", icon: "star" },
  { key: "team", label: "团队版", icon: "users" },
  { key: "enterprise", label: "企业版", icon: "building" },
];
```

```css
.pdemo__two-line { display: flex; flex-direction: column; gap: 1px; white-space: normal; }
.pdemo__two-line b { font-weight: var(--fw-medium); color: var(--text-heading); }
.pdemo__two-line small { font-size: var(--fs-sm); color: var(--text-secondary); line-height: 1.45; }
```

- 插槽名里的 `<key>` 就是该项的 `key`，**逐字对应**。写错不会报错，
  那一项静默回退到 `label`。
- `.dropdown__text` 默认 `white-space: nowrap` + 单行省略。两行内容要显式
  写 `white-space: normal`，否则第二行会被裁掉。
- 插槽里的内容是**菜单项的一部分**，不要在这里塞交互控件（按钮、开关）——
  键盘导航会与它们抢焦点。要放表单就用下面的默认插槽。

#### 默认插槽面板

不传 `items` 时，面板里渲染什么完全由你决定。带表单的浮层建议加
`role="dialog"`：面板内第一个输入框自动获得焦点，方向键不会被菜单导航接管，
Tab 也按正常顺序在表单里走。

<!-- demo: popover-panel -->

```vue
<UiPopover v-model="open" role="dialog" placement="bottom-start" :offset="8">
  <template #trigger><span class="btn btn--outline">筛选</span></template>
  <div class="pdemo__panel">
    <UiInput v-model="keyword" label="关键词" placeholder="订单号或客户" clearable />
    <UiSelect v-model="status" label="状态" :options="statusOptions" placeholder="不限" />
    <div class="pdemo__panel-actions">
      <button class="btn btn--text btn--sm" type="button" @click="resetFilter">重置</button>
      <button class="btn btn--primary btn--sm" type="button" @click="open = false">应用</button>
    </div>
  </div>
</UiPopover>
```

```css
.pdemo__panel { display: flex; flex-direction: column; gap: var(--space-3); width: 260px; }
.pdemo__panel-actions {
  display: flex; justify-content: flex-end; gap: var(--space-2);
  margin-top: var(--space-1);
}
```

- **不传 `items` 时没有菜单语义**，面板不是 `role="menu"`，`select` 事件也
  不会发出。要菜单就用 `items` 或 `role="menu"`。
- 面板宽度由内容决定，`max-width` 上限 320px。表单这类固定宽度内容自己写
  `width`，否则会缩成内容宽度。
- 面板内点外部关闭。表单里正在填的内容不会自动保存 —— 需要保留草稿就
  自己接 `update:modelValue`。

## ⑤ 边界

- **不做嵌套子菜单。** 菜单只有一层。需要第二级时，用第二层浮层自己在
  `select` 里打开，或者改用抽屉 / 对话框。
- **不做模态。** 没有焦点陷阱，`Tab` 可以离开面板。
- **`role="menu"` 时面板内容必须是菜单项。** 塞入输入框会让方向键导航错乱；
  带表单的浮层用 `role="dialog"`，或干脆不给 `items`、自己写内容。
- **`items` 模式不支持任意结构。** 只认「项 / 分隔线 / 分组」三种。
  要放图表、多列网格，用默认插槽。
- **禁用项不参与方向键，也无法 Tab 到。** 这与「禁用但保持可聚焦」相反 ——
  菜单里让焦点停在点不动的项上等于让用户卡住。
- **面板 Teleport 到 `body`**，父级的 CSS 变量与作用域样式影响不到它；
  主题色靠 `:root` 上的令牌继承。
- **`as="div"` 时没有原生表单语义。** 它不会被当作表单控件提交，
  也不能被 `label` 的 `for` 关联 —— 表单场景请用 `UiSelect` / `UiMultiSelect`。

## ⑥ 交互与键盘

- 点击触发器切换；点外部、按 `Esc` 关闭。
- **触发器**：`↓` 直接展开。`as="div"` / `span` 时 `Enter` 与 `Space` 等于点击；
  原生 `button` 由浏览器负责这两键。
- **菜单内**：`↑` `↓` 在菜单项之间移动（跳过禁用项）、`Home` / `End` 跳首尾、
  `Esc` 关闭并把焦点还给触发器。
- **点击菜单项**后自动关闭并把焦点还给触发器。链接项不拦截导航。
- **打开后焦点移到第一项。** 普通气泡与 `role="dialog"` 则移到面板或
  第一个输入框。
- 读屏：触发器带 `aria-expanded` / `aria-haspopup` / `aria-controls`；
  面板 `role="menu"`，项为 `menuitem`；分组带 `role="group"` 与名称；
  分隔线 `role="separator"`。
- **属性透传**：`class`、`data-*`、`aria-*` 会落到触发器元素上。
