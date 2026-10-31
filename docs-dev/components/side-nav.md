# UiSideNav 后台侧边导航

后台 / 文档站的左侧导航。分组、分级、图标、角标、三种形态。

## ① 外观

后台式侧边导航：分组标题、图标 + 文字、角标、两级展开。三种形态：
`full`（图标 + 文字 + 角标）、`mini`（只剩图标，约 56px）、
`hidden`（宽度收成 0，不占位）。

演示下方有「收起导航」按钮，点它能看到三态切换。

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
const groups = [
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

组件不认识路由：点击只发 `navigate` 事件，当前项由 `activeId` 传进来。
跳转用 `router.push` 还是 `location.href` 由你决定。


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
  {
    id: "settings",
    title: "设置",
    items: [{ id: "team", label: "成员", icon: "users", badge: 3 }],
  },
];

function onNavigate(item) {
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

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `groups` | `SideNavGroup[]` | — | **必需**。导航树，已按权限裁剪好 |
| `activeId` | `string` | `""` | 当前项 id |
| `mode` | `"full" \| "mini" \| "hidden"` | `"full"` | 形态（配 `v-model:mode`） |
| `brand` | `string` | `""` | 品牌名；也可用 `#brand` 插槽 |
| `label` | `string` | `"主导航"` | 导航的可访问名称 |
| `showModeToggle` | `boolean` | `false` | 是否显示底部的形态切换按钮 |

**数据结构**（与路由、权限完全无关）：

```ts
interface SideNavItem {
  id: string;               // 唯一标识，navigate 事件原样抛回
  label: string;
  icon?: string;            // Tabler 图标名
  href?: string;            // 有则渲染成 <a>，同时仍发 navigate
  badge?: string | number;  // 角标
  disabled?: boolean;
  children?: SideNavItem[]; // 建议最多两级
}

interface SideNavGroup {
  id: string;
  title?: string;           // mini 模式下隐藏
  items: SideNavItem[];
}
```

## ④ 事件与插槽

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `navigate` | `(item: SideNavItem) => void` | 点击叶子项。`href` 也在 payload 里，跳不跳由你定 |
| `update:mode` | `(mode: SideNavMode) => void` | 点底部形态切换按钮时 |

| 插槽 | 内容 |
|---|---|
| `#brand` | 替换品牌区（logo + 名称） |

## ⑤ 边界

- **不认识路由。** 当前项靠 `activeId` 传入，点击只发事件。跳转是
  `router.push` 还是 `location.href`，由使用方在 `navigate` 里决定。
- **不做权限过滤。** 组件拿到什么就渲染什么。使用方按自己的权限规则裁剪好
  `groups` 再传进来 —— 把权限塞进组件，换一套模型就得改组件。
- **不加载数据。** 没有异步请求、没有缓存、没有 loading 态。数据怎么来是你的事。
- **`hidden` 态不提供唤出按钮。** 组件只把宽度收成 0，唤出按钮的位置和样式
  由使用方决定（放在工具条、悬浮把手都可以）。
- **`mini` 态在触摸设备上不推荐。** 子级靠 hover 浮层展开，触摸没有 hover。
  窄屏或触摸设备请切回 `full`；组件不自动判断，因为"什么算触摸设备"是产品决策。
- **只支持两级。** 更深的层级在 `mini` 模式下无法表达（浮层里再套浮层）。
- **`hidden` 态用宽度 0 而不是 `display:none`**，所以内部元素仍在无障碍树里。
  需要彻底移除时请自己加 `v-if`。
- **浮层里的展开状态在关闭后保留。** 再次打开会停在上次展开的层级 ——
  刻意的：反复查同一分类时不必每次重新展开。要重置请换一个 `key` 强制重建。
- **浮层宽度不设上限。** 三层嵌套每层缩进 12px，面板会相应变宽。
  再深就该重新考虑导航结构，而不是继续嵌套。

## ⑥ 交互与键盘

- 叶子项：`Tab` 聚焦、`Enter` / `Space` 触发 `navigate`；有 `href` 时是原生链接。
- 父级项（`full`）：点击展开 / 收起子级，`aria-expanded` 同步。多个父级
  可以同时展开 —— 展开一个不该收掉另一个。
- 父级项（`mini`）：hover 时右侧弹出浮层显示子级，浮层由 `UiPopover` 承载
  （定位、翻转、外部点击关闭都由它处理）。
- **浮层里支持任意层级**：有 `children` 的项右侧带 `chevron-right` 图标，
  点开后在**同一面板内**向下展开下一层（不另起浮层，鼠标不必追新窗口）。
  展开后图标旋转 90° 变向下，`aria-expanded` 同步。
- 当前项带 `aria-current="page"`；当前项在子级里时，父级也高亮。
- 子级缩进用 `padding`，hover 底色随整行铺满，不会出现"悬空的块"。
- 触摸设备上单项撑到 44px。
