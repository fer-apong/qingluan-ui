# UiSideNav 后台侧边导航

后台 / 文档站的左侧导航：分组、分级、图标、角标，三种形态。

## ① 外观

三种形态，靠 `mode` 切换。切换只改变宽度与内容的展开方式，不重建 DOM ——
`full` ↔ `mini` 来回切不会丢焦点。

| 形态 | 宽度 | 显示什么 | 子级在哪 |
|---|---|---|---|
| `full` | `--side-nav-width` | 图标 + 文字 + 角标，分组标题可见 | 侧栏内向下内联展开 |
| `mini` | `--side-nav-width-mini` | 只有图标，分组标题隐藏 | 点击图标在浮层里 |
| `hidden` | 0 | 什么都不显示 | —— |

`full`：默认形态。底部有「收起导航」按钮（`showModeToggle`）。

<!-- demo-layout: stack -->
<!-- demo: side-nav -->

```vue
<UiSideNav
  :groups="groups"
  :active-id="active"
  :mode="mode"
  brand="后台管理"
  show-mode-toggle
  @update:mode="mode = $event"
  @navigate="active = $event.id"
/>
```

```ts
import { ref } from "vue";
import type { SideNavGroup, SideNavMode } from "ui-standards";

const mode = ref<SideNavMode>("full");
const active = ref("orders");

const groups: SideNavGroup[] = [
  {
    id: "trade",
    title: "交易",
    items: [
      { id: "orders", label: "订单", icon: "list", badge: 12 },
      {
        id: "products",
        label: "商品",
        icon: "package",
        children: [
          { id: "product-list", label: "商品列表" },
          { id: "product-cats", label: "分类管理" },
        ],
      },
    ],
  },
  {
    id: "settings",
    title: "设置",
    items: [{ id: "team", label: "成员", icon: "users" }],
  },
];
```

`mini`：只剩图标。鼠标悬停叶子项显示名称（`UiTooltip`），点击带子级的
分组图标向右弹浮层；浮层里点任意一项后自动收起。

<!-- demo-layout: stack -->
<!-- demo: side-nav-mini -->

```vue
<UiSideNav
  :groups="groups"
  :active-id="active"
  :mode="mode"
  brand="后台管理"
  default-icon="hexagon"
  show-mode-toggle
  @update:mode="mode = $event"
  @navigate="active = $event.id"
/>
```

```ts
import { ref } from "vue";
import type { SideNavGroup, SideNavMode } from "ui-standards";

/* 从 mini 开始，方便直接看到这一形态 */
const mode = ref<SideNavMode>("mini");
const active = ref("orders");

/* 一级项没配 icon 时用 defaultIcon；mini 形态只剩图标，
   没有兜底就整栏空白，所以「概览」这类项也要兜住 */
const groups: SideNavGroup[] = [
  {
    id: "workspace",
    title: "工作台",
    items: [{ id: "overview", label: "概览" }],
  },
  {
    id: "trade",
    title: "交易",
    items: [
      { id: "orders", label: "订单", icon: "list", badge: 12 },
      {
        id: "products",
        label: "商品",
        icon: "package",
        children: [
          { id: "product-list", label: "商品列表" },
          { id: "product-cats", label: "分类管理" },
        ],
      },
    ],
  },
];
```

`hidden`：宽度收成 0，**不占位**。组件不提供唤出按钮 —— 它在侧栏里面，
宽度归零后自己也看不见了。唤出入口必须放在侧栏之外，**并且要同时负责
「显示」与「收起」两个方向**：只在 `hidden` 时渲染按钮，展开后按钮就跟着
消失，点一次再也回不去。

<!-- demo-layout: stack -->
<!-- demo: side-nav-hidden -->

```vue
<div class="shell">
  <button
    class="btn btn--outline btn--sm"
    type="button"
    @click="mode = mode === 'hidden' ? 'full' : 'hidden'"
  >
    {{ mode === "hidden" ? "显示导航" : "收起导航" }}
  </button>
  <UiSideNav
    :groups="groups"
    :active-id="active"
    :mode="mode"
    brand="后台管理"
    @navigate="active = $event.id"
  />
</div>
```

```ts
import { ref } from "vue";
import type { SideNavGroup, SideNavMode } from "ui-standards";

const mode = ref<SideNavMode>("hidden");
const active = ref("orders");

const groups: SideNavGroup[] = [
  {
    id: "trade",
    title: "交易",
    items: [
      { id: "orders", label: "订单", icon: "list", badge: 12 },
      {
        id: "products",
        label: "商品",
        icon: "package",
        children: [
          { id: "product-list", label: "商品列表" },
          { id: "product-cats", label: "分类管理" },
        ],
      },
    ],
  },
  {
    id: "settings",
    title: "设置",
    items: [{ id: "team", label: "成员", icon: "users" }],
  },
];
```

```css
.shell {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  height: 320px;
  padding: var(--space-3);
}
```

**底部的形态切换按钮只在 `full` ↔ `mini` 之间往返**，不进入 `hidden`。
进入 `hidden` 之后侧栏已经不可见，按钮跟着一起消失；由使用方在外部
提供的入口负责唤出。抽屉形态下按钮不渲染——抽屉里没有 full / mini
之分，没有可切的档位。

## ② 基础用法

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiSideNav } from "ui-standards";
import type { SideNavGroup, SideNavMode } from "ui-standards";

const mode = ref<SideNavMode>("full");
const activeId = ref("orders");

const groups: SideNavGroup[] = [
  {
    id: "trade",
    title: "交易",
    items: [
      { id: "orders", label: "订单", icon: "list" },
      {
        id: "products",
        label: "商品",
        icon: "package",
        children: [
          { id: "product-list", label: "商品列表" },
          { id: "product-cats", label: "分类管理" },
        ],
      },
    ],
  },
];

function onNavigate(item: { id: string; href?: string }) {
  activeId.value = item.id;
  // 跳转由你决定：router.push(item.href ?? `/admin/${item.id}`)
}
</script>

<template>
  <UiSideNav
    v-model:mode="mode"
    :groups="groups"
    :active-id="activeId"
    brand="后台管理"
    show-mode-toggle
    @navigate="onNavigate"
  />
</template>
```

组件不认识路由：点击只发 `navigate` 事件，当前项由 `activeId` 传进来。
跳转用 `router.push` 还是 `location.href` 由你决定。

**当前项在子级里时，祖先分组会自动展开**，`full` 与 `mini` 两种形态都
生效；侧栏还会把当前项滚进视野，不必自己算滚动位置。

### 窄屏抽屉

`drawer` 置 `true` 后，组件脱离文档流挂成 fixed 覆盖层；`drawer-open`
控制滑入滑出，遮罩、`Esc` 关闭、焦点进出（打开进导航并 `Tab` 圈闭、
关闭还原）都在组件内。抽屉里点导航项会**顺手把抽屉收掉**（同时发
`navigate`）——内容已切换，遮罩该撤了。

<!-- demo: side-nav-drawer -->

```vue
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { UiSideNav } from "ui-standards";
import type { SideNavGroup } from "ui-standards";

const groups: SideNavGroup[] = [
  { id: "g", title: "工作", items: [{ id: "home", label: "工作台", icon: "dashboard" }] },
];

/* ── 断点在这里设：window.matchMedia（窄屏真值 = 抽屉形态）。
   数值按你的布局定（我们的后台外壳用的 640）。──────────── */
const isNarrow = ref(false);
const drawerOpen = ref(false);
let unbind: (() => void) | undefined;

onMounted(() => {
  const mq = window.matchMedia("(max-width: 639.98px)");
  const apply = (): void => {
    isNarrow.value = mq.matches;
    if (!mq.matches) drawerOpen.value = false; /* 回宽屏顺手收抽屉 */
  };
  apply();
  mq.addEventListener("change", apply);
  unbind = () => mq.removeEventListener("change", apply);
});
onBeforeUnmount(() => unbind?.());
</script>

<template>
  <!-- 把手必须在侧栏之外：侧栏收起后它是唯一的入口 -->
  <button v-if="isNarrow" type="button" @click="drawerOpen = true">菜单</button>
  <UiSideNav
    :groups="groups"
    :active-id="active"
    :drawer="isNarrow"
    :drawer-open="drawerOpen"
    @update:drawer-open="drawerOpen = $event"
    @navigate="onNavigate"
  />
</template>
```

「断点归你管」的意思：**组件不判断视口**，抽不抽由你传的 `drawer`
决定——上面的 `matchMedia` 就是设断点的位置，照抄后改数值即可。
抽屉里点导航项后收抽屉由组件完成，`navigate` 照常发出——在回调里做
你的路由跳转。完整的后台壳接法（含状态机与把手）见「后台外壳」区块。

### responsive：三态自动

不想自己写断点时，`responsive` 让组件按**内建断点**自动切换三态：
≥1024 展开（`full`）、640–1023 图标栏（`mini`）、<640 遮罩抽屉
（`drawer`）。当前档位经 `update:mode` 通知——把手按钮「只在抽屉态
显示」写成 `v-if="mode === 'drawer'"` 即可；断点切换跨档时抽屉自动收。

配 `show-mode-toggle` 时，宽档内展开 / 收窄由组件自己切换（断点决定
档位，宽档内的展开与否是用户偏好）；断点跨越时回到断点档，偏好让位。
抽屉档下该按钮不渲染。

再配 `storage-key`（一个 localStorage 键名）后，宽档内用户切出的
full / mini 会记进该键：刷新页面、以及窄档绕一圈回到宽档，都恢复
用户的选择。窄档两态仍由断点接管，记忆不参与；不传则不读写存储。

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiSideNav } from "ui-standards";
import type { SideNavMode } from "ui-standards";

/* responsive 态下 mode 由组件管理，不要自己传 mode——
   两份真相会让形态切换按钮失灵 */
const mode = ref<SideNavMode>("full");
const drawerOpen = ref(false);
</script>

<template>
  <button v-if="mode === 'drawer'" type="button" @click="drawerOpen = true">菜单</button>
  <UiSideNav
    :groups="groups"
    :active-id="active"
    responsive
    :drawer-open="drawerOpen"
    @update:mode="mode = $event"
    @update:drawer-open="drawerOpen = $event"
    @navigate="onNavigate"
  />
</template>
```

`responsive` 的演示就是**真实视口**：缩窄本页的浏览器窗口，上面的导航
会现场切换三态。需要不同断点值时，退回手动档（`matchMedia` + `drawer`）
自己定——默认值按「侧栏宽 + 正文最低可读」推导，覆盖属性不预建。

<!-- demo: side-nav-responsive -->

```vue
<UiSideNav :groups="groups" :active-id="active" responsive :drawer-open="drawerOpen" />
```

组件不判断「什么算触摸设备」、不接管路由与权限——那些仍是你的事。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `groups` | `SideNavGroup[]` | — | **必需**。导航树，已按权限裁剪好 |
| `activeId` | `string` | `""` | 当前项 id；子级命中时祖先分组自动展开并高亮 |
| `mode` | `"full" \| "mini" \| "hidden"` | `"full"` | 形态，配 `v-model:mode` |
| `brand` | `string` | `""` | 品牌名；也可用 `#brand` / `#brand-compact` 插槽 |
| `label` | `string` | `"主导航"` | 导航的可访问名称（`<nav aria-label>`） |
| `showModeToggle` | `boolean` | `false` | 显示底部形态切换按钮，只在 `full` ↔ `mini` 间切换；抽屉形态下不渲染 |
| `defaultIcon` | `string` | `"circle"` | 一级项没配 `icon` 时的兜底图标 |
| `drawer` | `boolean` | `false` | 抽屉形态：组件脱离文档流挂成 fixed 覆盖层（off-canvas 隐藏），由你的视口断点驱动（窄屏置 `true`）。抽屉态恒以 `full` 形态渲染 |
| `drawerOpen` | `boolean` | `false` | 抽屉是否滑入，配 `v-model:drawer-open`。仅 `drawer` 态有意义；遮罩点击 / `Esc` / 抽屉里点导航项时组件会把它置回 `false` |
| `responsive` | `boolean` | `false` | 内建断点状态机：≥1024 `full`、640–1023 `mini`、<640 `drawer` 自动切换，`mode` 由组件管理（经 `update:mode` 通知）。置 `true` 后不要再传 `mode` |
| `storageKey` | `string` | — | 折叠档记忆（opt-in）：传 localStorage 键后，宽档内用户切出的 `full` / `mini` 写入该键，挂载与断点回到宽档时恢复；窄档由断点接管，记忆不参与。仅 `responsive` 态有意义；不传则不读写存储 |

角标、禁用、链接、三级缩进同时出现时的样子：

<!-- demo-layout: stack -->
<!-- demo: side-nav-states -->

```vue
<UiSideNav :groups="groups" :active-id="active" brand="后台管理" />
```

```ts
import { ref } from "vue";
import type { SideNavGroup } from "ui-standards";

/* 当前项放在第三层 —— 祖先链会自动展开，三级缩进才看得见 */
const active = ref("product-list");

const groups: SideNavGroup[] = [
  {
    id: "ops",
    title: "运营",
    items: [
      { id: "orders", label: "订单", icon: "list", badge: "12" },
      {
        id: "products",
        label: "商品",
        icon: "package",
        children: [
          {
            id: "catalog",
            label: "商品管理",
            children: [
              { id: "product-list", label: "商品列表" },
              { id: "product-cats", label: "分类管理" },
            ],
          },
        ],
      },
      { id: "audit", label: "审核记录", icon: "clipboard-list", disabled: true },
      { id: "help", label: "帮助文档", icon: "file-text", href: "#help" },
    ],
  },
];
```

**数据结构**（与路由、权限完全无关）：

```ts
interface SideNavItem {
  id: string;               // 唯一标识，navigate 事件原样抛回
  label: string;
  icon?: string;            // Tabler 图标名；一级项缺省时用 defaultIcon
  href?: string;            // 有则渲染成 <a>，同时仍发 navigate
  badge?: string | number;  // 角标
  disabled?: boolean;       // 不可点击、不可聚焦；读屏仍能读到
  children?: SideNavItem[]; // 子级，层数不限
}

interface SideNavGroup {
  id: string;
  title?: string;           // mini 模式下隐藏
  items: SideNavItem[];
}
```

- **`badge` 建议传短数字。** 它是 18px 高的胶囊，放得下 2–3 位数字；
  更长的文字会把行撑开，`mini` 下则完全不显示。
- **`disabled` 的项 Tab 会跳过。** 想让它出现在导航里但暂时不可点，
  用这个字段；完全不显示就该在传进来之前裁掉。

## ④ 事件与插槽

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `navigate` | `(item: SideNavItem) => void` | 点击叶子项。`href` 也在 payload 里，跳不跳由你定 |
| `update:mode` | `(mode: SideNavMode) => void` | 点底部形态切换按钮时发 `"full"` 或 `"mini"`；`responsive` 态下档位变化（含挂载初值）也经它通知 |
| `update:drawer-open` | `(value: boolean) => void` | 抽屉态下遮罩点击 / `Esc` / 点导航项时发出 `false`——用 `v-model:drawer-open` 接住即可 |

**方法**（通过模板 ref 调用）：

| 方法 | 用途 |
|---|---|
| `scrollActiveIntoView()` | 把 `aria-current="page"` 那一项滚进视野。挂载与数据到达时组件已自动调用；内容高度稍后才变（图片、异步渲染）时可自己再调一次 |
| `toggleMode()` | 在 `full` ↔ `mini` 之间切换形态。给顶栏等外部开关用——形态开关只放一处，开了外部开关就把 `show-mode-toggle` 保持默认关 |

| 插槽 | 内容 | 替换掉什么 |
|---|---|---|
| `#brand` | 品牌区整块（通常是一张 logo 图） | `brand` 文字与默认色块 |
| `#brand-compact` | `mini` 形态的方形标识 | 只在 `mini` 生效；不传则继续用 `#brand` |
| `#foot` | 底部固定落款区（品牌落款、版本号） | 无替换——滚动区外新增的坑位，不传则不渲染 |

品牌区换成用户自己的 logo。两种常见形式，用 `#brand` 整块替换，
而不是拿 `UiIcon` 加文字拼一个近似物。

**先说尺寸。** 品牌区的可用空间是固定的，先按它准备图，比事后调样式省事：

| 项 | 值 | 说明 |
|---|---|---|
| 品牌区高度 | `--topbar-h`（48px） | 与右侧工具条同高，内容超出会被裁 |
| 左右内边距 | 各 12px | `--side-nav-pad` |
| 可用宽度 | 约 195px | 220px 侧栏宽度减去两侧内边距 |
| 建议高度 | **24px** | 留出上下各 12px 呼吸，与品牌区垂直居中 |
| 24px 高时的宽高比上限 | **约 8:1** | 再宽就要缩短名称或降高度 |

按这个口径，推荐尺寸：

- **图形 + 全称做在一张图里**：`400×56`（约 7:1）最合适；`640×80`、
  `800×100` 这类 8:1 的图也能放下，但留白会明显变紧。
- **只有图形**：`48×48` 方形，缩到 24px 高后仍有清晰轮廓。
- **图形与文字分开**：图形 `48×48`，文字用页面自己的字号（`--fs-ui`），
  见下面第二种形式。

超过 8:1 的图（例如把注册商标、副标题都压在一条里的）不建议直接塞进侧栏 ——
它会缩到 10px 上下的字高，等于看不清。这种情况只留主名称。

### 整张 logo 图

图形与名称已经做在一张图里，用 `#brand` 直接放 `<img>`：

<!-- demo-layout: stack -->
<!-- demo: side-nav-brand-slot -->

```vue
<UiSideNav :groups="groups" :active-id="active">
  <template #brand>
    <img class="brand-logo" src="/logo.svg" alt="智汇云数据管理平台" />
  </template>
</UiSideNav>
```

```css
/* 不是框架自带的类，是这一页示例自己的 */
.brand-logo { max-width: 100%; max-height: 100%; }
```

```ts
import { ref } from "vue";
import type { SideNavGroup } from "ui-standards";

const active = ref("orders");

const groups: SideNavGroup[] = [
  {
    id: "trade",
    title: "交易",
    items: [
      { id: "orders", label: "订单", icon: "list", badge: 12 },
      {
        id: "products",
        label: "商品",
        icon: "package",
        children: [
          { id: "product-list", label: "商品列表" },
          { id: "product-cats", label: "分类管理" },
        ],
      },
    ],
  },
  {
    id: "settings",
    title: "设置",
    items: [{ id: "team", label: "成员", icon: "users" }],
  },
];
```

- **图片必须有 `alt`。** 它就是品牌区这一块的名称，留空等于读屏跳过品牌。
- **两个 `max` 都写才叫自适应。** 品牌区固定 `--topbar-h` 高、`overflow: hidden`，
  超出不是撑开而是直接裁掉、不报错。只写 `height` 时，横宽 logo 会按固定
  高度算出很大的宽度：实测 800×56 的图在 `height="24"` 下渲染成 343px，
  右侧裁掉 136px；两个 `max` 都写后缩到 195px，完整显示且比例不变。
- **不要同时写死宽高。** 想固定高度就用 `height` 让宽度自动；想自适应就给
  `max-width` / `max-height`。两个都写死一定变形 —— logo 的宽高比差别很大。
- **`.brand-logo` 不是框架自带的类**，是上面示例里的自定义类，必须连同那段
  CSS 一起复制；只引框架、不写这段样式时，图片按原始像素铺开。
- **用了 `#brand` 就不用再传 `brand`** —— 插槽整块替换品牌区，两者同时写时
  插槽生效。
- **深色界面要换浅色版 logo。** 插槽拿到的是你自己的 `<img>`，组件不会替你
  反色或加滤镜。

### 图形与文字分开

传统做法里图形与名称是两个元素：图形是图标，名称是页面文字。这样名称能
跟随站点字号与语言切换，也便于翻译成更长的语言。

<!-- demo-layout: stack -->
<!-- demo: side-nav-brand-text -->

```vue
<UiSideNav :groups="groups" :active-id="active">
  <template #brand>
    <span class="brand-row">
      <img class="brand-mark" src="/logo-mark.svg" alt="" />
      <span class="brand-name">智汇云数据管理平台</span>
    </span>
  </template>
</UiSideNav>
```

```css
/* 不是框架自带的类，是这一页示例自己的 */
.brand-row { display: flex; align-items: center; gap: var(--space-2); min-width: 0; }
.brand-mark { display: block; flex: none; height: 24px; width: auto; }
.brand-name {
  font-size: var(--fs-ui);
  font-weight: var(--fw-semibold);
  color: var(--text-heading);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
```

```ts
import { ref } from "vue";
import type { SideNavGroup } from "ui-standards";

const active = ref("orders");

const groups: SideNavGroup[] = [
  {
    id: "trade",
    title: "交易",
    items: [
      { id: "orders", label: "订单", icon: "list", badge: 12 },
      {
        id: "products",
        label: "商品",
        icon: "package",
        children: [
          { id: "product-list", label: "商品列表" },
          { id: "product-cats", label: "分类管理" },
        ],
      },
    ],
  },
  {
    id: "settings",
    title: "设置",
    items: [{ id: "team", label: "成员", icon: "users" }],
  },
];
```

- **图形的 `alt` 留空。** 旁边已经有品牌名，再给图形写 `alt` 会让读屏把同一个
  名称念两遍。只有「图形本身承载含义、旁边没有文字」时才写 `alt`。
- **名称要能省略。** 行容器给 `min-width: 0`，名称自己写 `overflow: hidden` +
  `text-overflow: ellipsis` —— 两者缺一不可：前者让 flex 子项允许收缩，
  后者才画出省略号。长名称（或译文变长）时缩成「智汇云数据…」，
  而不是把整行顶出品牌区。
- **文字用站点的字号与字重，不要为了跟图片对齐而写死像素。** 名称跟着
  `--fs-ui` 走，换语言、改字号时才不会与导航项脱节。
- **图形高度与整张 logo 建议一致（24px）**，两种形式在同一处切换时高度不变，
  品牌区不会跳。

### 两种形态各用一份素材

横排字标在 `mini` 下没法看（见 ⑤ 段），方形图形在 `full` 下又撑不满品牌区。
同时给两个插槽：`#brand` 管 `full`，`#brand-compact` 管 `mini`，组件按当前
形态自己选，不需要你在模板里写判断。

点底部的形态按钮来回切，看两份素材各自出现在哪一态：

<!-- demo-layout: stack -->
<!-- demo: side-nav-brand-compact -->

```vue
<UiSideNav
  :groups="groups"
  :active-id="active"
  :mode="mode"
  brand=""
  show-mode-toggle
  @update:mode="mode = $event"
>
  <template #brand>
    <img class="brand-logo" src="/logo.svg" alt="智汇云数据管理平台" />
  </template>
  <template #brand-compact>
    <img class="brand-compact" src="/logo-mark.svg" alt="智汇云" />
  </template>
</UiSideNav>
```

```css
/* 不是框架自带的类，是这一页示例自己的 */
.brand-logo { max-width: 100%; max-height: 100%; }
/* mini 的品牌区约 48px 宽：32px 的图形四周各留 8px */
.brand-compact { display: block; height: 32px; width: 32px; }
```

```ts
import { ref } from "vue";
import type { SideNavGroup, SideNavMode } from "ui-standards";

const mode = ref<SideNavMode>("full");
const active = ref("orders");

const groups: SideNavGroup[] = [
  {
    id: "trade",
    title: "交易",
    items: [
      { id: "orders", label: "订单", icon: "list", badge: 12 },
      {
        id: "products",
        label: "商品",
        icon: "package",
        children: [
          { id: "product-list", label: "商品列表" },
          { id: "product-cats", label: "分类管理" },
        ],
      },
    ],
  },
  {
    id: "settings",
    title: "设置",
    items: [{ id: "team", label: "成员", icon: "users" }],
  },
];
```

- **`#brand-compact` 里的 `alt` 不能留空。** 到了 `mini`，这张图形是品牌区
  唯一的品牌信息；留空等于品牌在导航里对读屏彻底消失。
- **方形图建议 32×32。** 品牌区在 `mini` 下约 48px 宽，32px 四周各留 8px；
  不要把 24px 的图放大到 32 —— 非整数倍会糊，直接用矢量或 32 的位图。
- **只给 `#brand-compact` 也能跑。** 那时 `full` 也用它，所以更稳妥的做法是
  两个都给；只打算用一种时就用 `#brand`。
- **不需要写 `v-if="mode === 'mini'"`。** 组件的形态切换已经覆盖了这个判断；
  自己再判一次会和 `mode` 形成两份真相，形态按钮切换时就对不上了。

### 底部落款区（#foot）

滚动区之外、固定不滚的底部块——放平台落款、版本号这类「恒定但次要」
的内容。壳层给坑位（flex 列容器 · gap-2 · p-2 · 无线）与 mini 收敛，
块体样式归使用方。演示里形态切换钮与落款块**共存**——mini 态两者
同一条中轴线（轨道中轴 28）。

<!-- demo-layout: stack -->
<!-- demo: side-nav-foot-slot -->

```vue
<UiSideNav :groups="groups" :active-id="active">
  <template #foot>
    <a class="brand-foot" href="https://example.com" target="_blank" rel="noopener noreferrer" title="示例平台 v1.0.0">
      <span class="side-nav__foot-mark brand-foot__mark" aria-hidden="true"></span>
      <span class="brand-foot__col">
        <span class="brand-foot__text">示例平台</span>
        <span class="brand-foot__ver">v1.0.0</span>
      </span>
    </a>
  </template>
</UiSideNav>
```

```css
/* 不是框架自带的类，是这一页示例自己的（.side-nav__foot-mark 除外——
   那是框架约定类，管 mini 收敛，与自家类并存） */
.brand-foot { display: flex; align-items: center; gap: 8px; width: 100%; height: 48px; padding: 8px; border-radius: 8px; overflow: hidden; color: var(--text-sidebar); text-decoration: none; }
.brand-foot__col { display: grid; flex: 1; min-width: 0; }
.brand-foot__text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.brand-foot__ver { color: var(--text-sidebar-faint); font-size: var(--fs-xs); }
.brand-foot__mark { flex: none; background-color: currentColor;
  -webkit-mask: url("/logo-mark-inverse.svg") center / contain no-repeat;
  mask: url("/logo-mark-inverse.svg") center / contain no-repeat; }
```

- **块体自定形（48 高 · p-2 · overflow-hidden · mark-first）**：48 高与
  参考站 lg 档同款；overflow-hidden 是 mini 收敛的前提——窄轨道把块体
  裁到只剩 mark，文字自然消失，**零 mini 规则、零状态切换**（参考站
  实测：块体两态自身零变化，收起全靠 sidebar overflow hidden）。
- **两行右列**：上行名称（truncate）、下行版本（xs · faint）——版本号
  的可见消费点落在落款块，别处不再重复。
- **mark 挂约定类 `.side-nav__foot-mark`**（与自家类并存）：full 尺寸归
  使用方（推荐 32），**mini 收 24×24 归框架单一实现**——使用方不写
  任何 mini 规则。
- **单色 mark 用 mask + `currentColor`**：外链 SVG 里的 `currentColor`
  不继承页面 CSS——`<img>` 引入的反色版恒为黑；mask 让形状吃
  `background-color: currentColor`，颜色随块内文字色走，深浅一份素材。
- **完整串放 `title` tooltip**：mini 下名与版本被裁净，悬停可见全文。
- **坑位不管皮肤**：定位与 mini 收敛归框架；底色、字色、悬停态归
  使用方。
- **⚠️ 层序教训（走查实证）**：`@layer demo` 声明在框架层之后——
  **层序 > 特异性**，同特异的皮肤规则会按层序压过坑位几何。皮肤里
  与几何相关的声明（padding/width/height）限定 full 态或零声明，
  mini 态与坑位几何零竞争。

## ⑤ 边界

- **不认识路由。** 当前项靠 `activeId` 传入，点击只发事件；`href` 只是
  顺手渲染成 `<a>`，不做高亮匹配。跳转在 `navigate` 里决定。
- **不做权限过滤。** 组件拿到什么就渲染什么。按自己的权限规则裁剪好
  `groups` 再传进来 —— 把权限塞进组件，换一套模型就得改组件。
- **不加载数据。** 没有异步请求、没有缓存、没有 loading 态。数据怎么来
  是你的事。
- **`hidden` 态不提供唤出按钮，外部的入口要管两个方向。** 组件只把宽度
  收成 0；唤出入口必须在侧栏之外（工具条、悬浮把手），并且要能显示也能
  收起 —— 只在 `hidden` 时渲染按钮，展开后按钮就消失，点一次再也回不去。
  组件自己的切换按钮只走 `full` ↔ `mini`。
- **`hidden` 态用宽度 0 + `inert`**，内部元素留在 DOM 里但不可聚焦、
  读屏跳过。需要彻底移除、或者反过来要在收起后保留可聚焦内容时，
  自己加 `v-if` 控制挂载。
- **抽屉态（`drawer`）不是 `hidden` 的别名。** `hidden` 是「宽度 0 +
  不可交互」的收起；抽屉是 fixed 覆盖层 + 遮罩的滑入滑出，两者互斥使用。
  抽屉态恒以 `full` 形态渲染（宽度与内边距锁定 full 档），建议同时把
  `mode` 置 `full`；`mini` 的图标浮层在 220px 抽屉里没有意义。
- **抽屉的遮罩 Teleport 到 `body`。** 抽屉滑入靠 `transform` 过渡，
  `transform` 祖先会劫持 fixed 后代的定位——遮罩放在 nav 里面会被拽歪，
  所以它挂在 body 上，样式随组件样式表走。
- **抽屉是模态表面**：滑入时焦点进导航并 `Tab` 圈闭，关闭后焦点还原到
  打开前的元素；遮罩点击与 `Esc` 都由组件处理并发出
  `update:drawer-open=false`。把手按钮（打开抽屉的那个）仍要在侧栏之外，
  由你渲染——同 `hidden` 的唤出入口。
- **`mini` 的子级在点击浮层里，不是悬停。** 触摸设备同样能用，但比内联
  列表多一步 —— 窄屏或触摸设备建议切回 `full`。组件不判断「什么算触摸
  设备」，那是产品决策。
- **`mini` 下 `#brand` 不会自动隐藏，横排字标在那里等于看不见。** 宽度只有
  56px（扣掉内边距剩 32px）：实测整张横宽 logo 被压成 47×7px，
  「图形 + 文字」形式则是文字被省略成几个点。**用 `#brand-compact` 给它一份
  方形标识**，不要用 `<picture>` 的 `media` —— 那判断的是视口宽度，而
  `mini` 是侧栏自己的形态，侧栏收窄时视口一点没变。
- **`#brand-compact` 与 `#brand` 缺一个时会互相回退。** 只给 `#brand` 时
  `mini` 仍用它（与没有这个插槽之前一致）；只给 `#brand-compact` 时 `full`
  也用它。都不给、只传 `brand` 字符串时，`mini` 下只剩默认色块。
- **插槽有没有内容是判断不出来的。** 组件只能知道插槽**存在**，
  所以 `#brand` 里写 `v-if="false"` 仍会渲染出一个空的品牌区。
  要按条件切换素材，用 `#brand-compact`，不要用空插槽。
- **品牌区不会替你反色。** 深色界面里的单色 logo 要自己换浅色版本。
- **浮层宽度用 `UiPopover` 的通用上限（320px），没有侧栏专用上限。** 每嵌套
  一层缩进 12px，层数越多每一项越窄，超出用省略号。三级已是舒适上限，
  再深就该重排导航结构，而不是继续嵌套。
- **浮层里的展开状态在关闭后保留。** 再次打开会停在上次展开的层级 ——
  这是刻意的：反复查同一分类时不必每次重新展开。要重置请换一个 `key`
  强制重建。

## ⑥ 交互与键盘

- **叶子项**：`Tab` 聚焦、`Enter` / `Space` 触发 `navigate`；有 `href` 时
  是原生链接，右键可「在新标签打开」。
- **父级项（`full`）**：点击展开 / 收起子级，`aria-expanded` 同步。
  多个父级可以同时展开 —— 展开一个不该收掉另一个。
- **父级项（`mini`）**：点击图标向右弹浮层，`UiPopover` 负责定位、翻转、
  外部点击与 `Esc` 关闭；`Esc` 后焦点回到该图标。
- **浮层里有多层**：带子级的项右侧有 `chevron-right`，点开后在**同一面板
  内**向下展开，图标旋转 90° 变向下，`aria-expanded` 同步。
- **当前项**带 `aria-current="page"`，祖先父级带品牌色文字。`mini` 下
  叶子项不在 DOM 里，由所在分组的图标带选中底色与 `aria-current="true"`。
- **`hidden` 态**整条导航带 `inert`：`Tab` 跳过、读屏忽略。
- **抽屉态滑入时**焦点进导航（第一个可聚焦项）、`Tab` 在导航内圈闭
  （`Shift+Tab` 回绕）；`Esc`、点遮罩、点导航项都会收抽屉，收起后焦点
  还原到打开前的元素。遮罩带可访问名称（「关闭导航」），读屏可激活。
- **读屏**：容器是 `<nav aria-label>`，`label` 可改；分组标题是纯文本，
  不是标题元素 —— 需要读屏按标题跳转时，把 `label` 写清楚。
- **触摸**：单项最小高度 44px（`pointer: coarse` 或窄屏）。
