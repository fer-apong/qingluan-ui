# UiDrawer 抽屉

从侧边滑出的面板，用于筛选、详情、次级流程 —— 主内容还看得见，
不需要把用户的注意力整个抢走。

## ① 外观

从侧边滑出（默认右侧），占满高度。头部与底部固定，中间那块独立滚动 ——
表单再长，标题和「应用」按钮也一直在。遮罩与 Esc 都能关闭。

演示是一个多区块表单：三个区块之间用分隔线分开，头部与底部固定。
这是抽屉最典型的用途 —— 在一屏里填完一组筛选条件，不离开列表页。

<!-- demo: drawer-form -->

```vue
<UiDrawer v-model:open="open" side="right">
  <template #title>
    <span class="dialog-title">
      <UiIcon name="filter" :size="20" />
      <span>筛选订单</span>
    </span>
  </template>

  <section class="drawer-section">
    <h3 class="drawer-label">关键词</h3>
    <UiInput v-model="keyword" label="订单号或客户" placeholder="输入后按回车搜索" clearable />
  </section>

  <section class="drawer-section">
    <h3 class="drawer-label">时间与金额</h3>
    <UiSelect v-model="range" label="下单时间" :options="ranges" placeholder="不限" />
    <UiInput v-model="amount" label="金额下限" suffix="元" placeholder="不限" />
  </section>

  <section class="drawer-section">
    <h3 class="drawer-label">订单状态</h3>
    <UiFilterChips
      v-model="status"
      label="状态"
      :options="statuses"
      hint="不选表示全部状态"
    />
  </section>

  <template #footer>
    <button class="btn btn--outline" type="button" @click="reset">重置</button>
    <button class="btn btn--primary" type="button" @click="apply">应用筛选</button>
  </template>
</UiDrawer>
```

```ts
const keyword = ref("");
const range = ref("");
const amount = ref("");
const status = ref<(string | number)[]>([]);

const ranges = [
  { value: "7d", label: "近 7 天" },
  { value: "30d", label: "近 30 天" },
  { value: "90d", label: "近 90 天" },
];

const statuses = [
  { value: "pending", label: "待付款" },
  { value: "shipped", label: "待发货" },
  { value: "done", label: "已完成" },
  { value: "closed", label: "已关闭" },
];

function reset() {
  keyword.value = "";
  range.value = "";
  amount.value = "";
  status.value = [];
}

function apply() {
  /* 先提交，再关 —— 反过来会让用户看到面板先空掉 */
  applyFilters({ keyword: keyword.value, range: range.value, status: status.value });
  open.value = false;
}
```

### 区块之间怎么分隔

抽屉里放多组内容时，**用 `<section>` + 小标题分组**，不要把所有字段平铺。
字段一多，用户分不清哪几个是同一件事。

`.drawer-section` 与 `.drawer-label` 不是组件提供的类，是示例自己的几行 CSS ——
组件只管抽屉骨架，正文怎么分节由内容决定。复制这两条即可：

```css
.drawer-section + .drawer-section {
  margin-top: var(--space-6);
  padding-top: var(--space-5);
  border-top: var(--border-width) solid var(--border-subtle);
}
.drawer-label {
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  color: var(--text-muted);
  margin-bottom: var(--space-3);
}
```

组标题比正文小一档、颜色用 `--text-muted` —— 它只是分节标记，
不该和字段标签抢注意力。

### 从哪边滑出

`side="right"`（默认）适合「对当前列表做筛选 / 编辑」；
`side="left"` 适合「切换导航层级」这类方向性更强的动作。
左右不影响功能，只影响方向感。

### 宽度四档

`size="sm | md | lg | xl"`（300 / 480 / 560 / 600px）。默认 `md`：
一列表单刚好，再窄按钮会挤；`lg` 与 `xl` 给多区块表单、带说明的
编辑抽屉。窄屏（≤640px）四档都改为**全宽贴底**的 bottom sheet ——
高度由内容决定并封顶，动画改从底部滑入，表单不会被顶到键盘底下。

```vue
<UiDrawer v-model:open="open" title="订单详情" size="lg">
  <!-- 两列字段或明细表 -->
</UiDrawer>
```

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiDrawer } from "ui-standards";

const open = ref(false);
</script>

<template>
  <button class="btn btn--outline" type="button" @click="open = true">筛选</button>

  <UiDrawer v-model:open="open" title="筛选" side="right">
    筛选项放在这里。

    <template #footer>
      <button class="btn btn--outline" type="button" @click="open = false">重置</button>
      <button class="btn btn--primary" type="button" @click="apply">应用</button>
    </template>
  </UiDrawer>
</template>
```

### 和对话框怎么选

| 场景 | 用哪个 | 原因 |
|---|---|---|
| 边看列表边改筛选 / 查看详情 | 抽屉 | 主内容还看得见，不用记住「刚才那行长什么样」 |
| 必须处理完才能继续（确认、强制填表） | `UiModal` | 遮住背景，逼用户表态 |
| 轻量提示 | `UiToast` | 不打断操作 |
| 从按钮旁边展开一小块 | `UiPopover` | 有锚点，不遮全屏 |

判据与对话框一致：**这件事不做完，用户还能不能继续干别的**。能 → 抽屉。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `open` | `boolean` | `false` | 是否打开（配 `v-model:open`） |
| `title` | `string` | `""` | 标题；也可用 `#title` 插槽 |
| `description` | `string` | `""` | 标题下一句说明，接进 `aria-describedby` |
| `side` | `"left" \| "right"` | `"right"` | 从哪一侧滑出 |
| `size` | `"sm" \| "md" \| "lg" \| "xl"` | `"md"` | 300 / 480 / 560 / 600px |
| `closable` | `boolean` | `true` | 是否显示右上角关闭按钮 |
| `dismissOnBackdrop` | `boolean` | `true` | 点遮罩是否关闭 |
| `dismissOnEsc` | `boolean` | `true` | 按 Esc 是否关闭 |
| `restoreFocus` | `boolean` | `true` | 关闭后焦点回到触发元素 |
| `closeLabel` | `string` | `"关闭"` | 关闭按钮的可访问名称 |
| `okText` | `string` | `""` | 确定按钮文字；为空则不渲染 |
| `cancelText` | `string` | `""` | 取消按钮文字；为空则不渲染 |
| `okType` | `"primary" \| "danger"` | `"primary"` | 确定按钮的语气 |
| `okLoading` | `boolean` | `false` | 提交中：按钮转圈，所有主动关闭失效 |
| `destroyOnClose` | `boolean` | `false` | 关闭后销毁内容。**默认与对话框相反**，见边界 |
| `beforeClose` | `(reason) => boolean \| Promise<boolean>` | — | 返回 `false` 时不关闭 |
| `initialFocus` | `string` | `""` | 初始焦点的 CSS 选择器 |

## ④ 事件与插槽

### 事件

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:open` | `(open: boolean)` | 用户放弃时（取消 / Esc / 遮罩 / X）变 `false` |
| `ok` | 无 | 点击确定。**组件不自动关闭** |
| `cancel` | `(reason: DrawerCloseReason)` | 用户主动放弃，关闭之前 |
| `close` | `(reason: DrawerCloseReason)` | 关闭动画结束、面板已移除之后 |

`reason` 取值与 `UiModal` 相同：`esc` / `backdrop` / `close-button` /
`cancel` / `ok` / `programmatic`。

```ts
function onCancel(reason: DrawerCloseReason) {
  /* 点遮罩取消时先把筛选草稿存一份，别让用户白填 */
  if (reason === "backdrop") draft.save();
}
```

### 插槽

| 插槽 | 内容 | 替换掉什么 | 换来的效果 |
|---|---|---|---|
| 默认 | 正文 | —— | 中间可滚动区。任意内容：多区块表单、详情、列表 |
| `#title` | 标题行内容 | `title` 属性 | 标题里加图标、已选条件计数、状态徽章 |
| `#footer` | 底部操作区 | `okText` / `cancelText` 画出的按钮 | 三个以上动作、主次语气、按钮里带图标 |

#### 标题插槽

默认标题只有一行字。换成插槽可以加图标与**已选条件计数** —— 关掉抽屉之前，
用户没法确认自己设过什么，这个计数就是给他看的。

<!-- demo: drawer-title-slot -->

```vue
<UiDrawer v-model:open="open" size="lg">
  <template #title>
    <span class="dialog-title">
      <UiIcon name="adjustments" :size="20" />
      <span>筛选条件</span>
      <span class="tag tag--brand">{{ selectedCount }} 项</span>
    </span>
  </template>

  正文内容…
</UiDrawer>
```

`.dialog-title` 不是组件提供的类，是示例里的三行 CSS：

```css
.dialog-title { display: inline-flex; align-items: center; gap: var(--space-2); }
```

- 标题元素是 `<h2>`，插槽内容是**行内**。不放这条 CSS，图标会和文字
  基线错开、换行时也对不齐。
- 计数用的 `.tag` 是框架自带的标签类，`tag--brand` 是它的品牌色变体。
- 标题仍接在 `aria-labelledby` 上，所以插槽里**必须有文字** ——
  只放一个图标，读屏打开面板时听不到这是哪个抽屉。
- 替换后不再读 `title` 属性，两者不要同时写。

#### 自定义底部

传 `#footer` 就整块替换默认按钮。抽屉默认一个按钮都不画（`okText` 与
`cancelText` 都为空）—— 因为抽屉的底部动作因场景而异，猜不准。

<!-- demo: drawer-footer-slot -->

```vue
<UiDrawer v-model:open="open" title="保存筛选方案">
  <UiInput v-model="schemeName" label="方案名称" placeholder="例如：待发货的加急单" />

  <template #footer>
    <button class="btn btn--text" type="button" @click="open = false">暂不保存</button>
    <button class="btn btn--outline" type="button" @click="saveAsDefault">存为默认</button>
    <button class="btn btn--primary" type="button" @click="save">保存并关闭</button>
  </template>
</UiDrawer>
```

三个动作的主次靠按钮语气表达：「暂不保存」是文字按钮（最弱，不打断）、
「存为默认」描边（次要）、「保存并关闭」实心（主操作）。默认的两个按钮
做不出这层区分。

**`#footer` 替换的是按钮，不是规则。** 传了 `okLoading` 之后，Esc、遮罩、
右上角 X 仍然全部失效 —— 与你底部怎么画无关。自己写的按钮要自己接
`:disabled`，否则它们看起来还能点。

## ⑤ 边界

- **页面作用域样式打不进抽屉内部。** 抽屉内容 `<Teleport>` 到 `body`，
  脱离页面组件的祖先链——scoped `:deep(...)` 规则写了对不上（选择器
  依赖的作用域属性不在传送后的 DOM 上，规则在场也不生效）。要覆盖
  抽屉体内部样式，用全局样式规则拿插槽内容里的类名 `:has()` 锚定。
- **不与 Modal 嵌套。** 在对话框里再开抽屉，两层焦点陷阱会让 Tab 归属
  变得难以预测；抽屉之间可以互开（不阻断主流程），对话框最多两层。
- **不支持上下方向（桌面）。** 只有左右；窄屏（≤640px）会自动改成贴底
  形态 —— 那是响应式行为不是 `side` 的取值。
- **不支持拖拽改宽度。** 只有四档，与字号阶梯同一条规矩。
- **`destroyOnClose` 默认 `false`，与 `UiModal` 相反。** 抽屉常用来「边看边改」，
  关掉再开时保留上次的筛选条件是有用的；对话框多是「新建一条」，
  重开应该是空白。两条默认值不同是刻意的，不是遗漏。
- **窄屏改为全宽贴底**（bottom sheet）：宽度占满、高度由内容决定并封顶
  86dvh、顶部两角圆角。没有单独的关闭开关。
- **没有提交锁定之外的防丢保护。** 「填了一半点遮罩」要不要提示，
  用 `beforeClose` 自己判断 —— 组件不知道你的内容算不算「有修改」。

## ⑥ 交互与键盘

- **打开**：焦点自动移入。顺序是正文第一个表单控件 → 底部取消按钮 →
  第一个可聚焦元素。`initialFocus` 可以指定；不会落在右上角的关闭按钮上。
- **Tab / Shift+Tab**：在面板内循环，不会跑到背后的页面。
- **Esc**：关闭。`dismissOnEsc="false"` 可以关掉这条；`okLoading` 为真时失效。
- **点遮罩**：关闭。`dismissOnBackdrop="false"` 可以关掉。
- **关闭后**：焦点回到打开它的那个按钮（`restoreFocus`）。
- **滚动**：正文区独立滚动，带 `overscroll-behavior: contain` ——
  滚到底不会带动背后的页面。页面本身同时被锁住，滚动条宽度差会被补偿。
- **读屏**：`role="dialog"` 由原生 `<dialog>` 提供；标题接 `aria-labelledby`，
  `description` 接 `aria-describedby`；提交中面板带 `aria-busy="true"`。
- **动效**：桌面从贴边侧滑入（180ms），退场反向（160ms）；窄屏贴底形态
  从底部滑入。动画跑完才真正移除，系统开了「减少动态效果」时直接切换。
