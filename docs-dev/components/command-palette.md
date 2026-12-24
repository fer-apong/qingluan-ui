# UiCommandPalette 命令面板

一处入口汇聚页面导航与高频动作：键唤起、输入即过滤、Enter 执行。
基于原生 `<dialog>`，与 UiModal 同骨架（top-layer、Esc、焦点陷阱、
滚动锁都是同一套）。

## ① 外观

顶部对齐约 20vh（搜索是高频动作，落得高才够快）、宽 560px、无标题行
—— 输入行即头部。列表内部独立滚动，滚到底不带动页面。

**选中项是品牌浅染**（与侧栏选中同一语言）。置灰项是不可选的，两种
语义共用一个样式：`current: true` 是「你就在这一页」，`disabled: true`
是「无权限 / 不可用」。键盘导航两者都跳过。

演示从「点按钮」开始 —— 面板是浮层，不点开页面上什么都没有。

<!-- demo: command-palette-nav -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiCommandPalette, type CommandPaletteGroup } from "ui-standards";

const open = ref(false);
const picked = ref("");

/* 数据源由调用方给。真实消费方（admin）从路由表 meta 派生，
   不手抄第二份页面清单 —— 这里是演示用的写死数组。 */
const groups: CommandPaletteGroup[] = [
  {
    id: "pages",
    label: "页面",
    items: [
      { id: "home", label: "开始使用", icon: "home" },
      { id: "colors", label: "颜色", icon: "palette", current: true },
      { id: "audit", label: "审计", icon: "shield", disabled: true },
      { id: "components", label: "组件", icon: "box" },
    ],
  },
];

function onSelect(item: { id: string; label: string }) {
  picked.value = item.label;
}
</script>

<template>
  <button class="btn" type="button" @click="open = true">打开命令面板</button>
  <p v-if="picked">已选：{{ picked }}</p>
  <UiCommandPalette v-model:open="open" :groups="groups" @select="onSelect" />
</template>
```

## ② 基础用法

**先说「点了会怎么样」**——面板里的每一次交互只有两种结果：

- **可选项**（非置灰）：点击或 Enter 后，组件发出 `select` 事件并自动
  关闭面板。**之后去哪、执行什么，全部由应用接线**——admin 在这里接
  `router.push`，也可以接任何动作。组件本身不跳转、不执行、不发请求；
  本页演示的 select 处理就只是回显一行「已选」，所以选中后看不到跳转
  是正常的。
- **置灰项**（`current` 当前页 / `disabled` 无权限）：点击与 Enter
  **都落空**，面板不关、无事件 —— 这是设计，不是没做；键盘导航会
  跳过它们。

「选个命令没反应」在这两种情况下都不是缺陷：前者去应用层接线，
后者本来就该没反应。

组就是数据 —— 「动作」和「页面」没有结构差别，只是组标题不同。

<!-- demo: command-palette-actions -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiCommandPalette, type CommandPaletteGroup } from "ui-standards";

const open = ref(false);
const picked = ref("");

const groups: CommandPaletteGroup[] = [
  {
    id: "theme",
    label: "主题",
    items: [
      { id: "theme-light", label: "浅色主题", icon: "sun", keywords: "light" },
      { id: "theme-dark", label: "深色主题", icon: "moon", keywords: "dark" },
      { id: "theme-system", label: "跟随系统", icon: "monitor" },
    ],
  },
];
</script>

<template>
  <button class="btn" type="button" @click="open = true">打开命令面板</button>
  <p v-if="picked">已选：{{ picked }}</p>
  <UiCommandPalette v-model:open="open" :groups="groups" @select="(item) => (picked = item.label)" />
</template>
```

打开后面板自动把焦点放进输入框，直接打字就是过滤；`current` 与
`disabled` 的项看得见、选不中，Enter 与点击都落空。

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `open` | `boolean` | `false` | 是否打开，配 `v-model:open`；全局键开关由应用接线 |
| `groups` | `CommandPaletteGroup[]` | `[]` | 分组数据源，见下表 |
| `placeholder` | `string` | 语言包 | 输入行占位提示；缺省用「输入页名或动作…」 |
| `dismiss-on-esc` | `boolean` | `true` | Esc 是否关闭 |
| `dismiss-on-backdrop` | `boolean` | `true` | 点面板外是否关闭 |
| `restore-focus` | `boolean` | `true` | 关闭后焦点是否还原到打开前的元素 |

`CommandPaletteGroup` / `CommandPaletteItem` 的字段：

| 字段 | 说明 |
|---|---|
| `group.id` | 组标识，用于 key 与无障碍关联 |
| `group.label` | 组标题；不传则该组平铺（无标题行） |
| `item.id` | **全表唯一**，过滤与键盘导航靠它定位；重复会在打开时告警 |
| `item.label` | 展示文字，也是默认匹配源 |
| `item.keywords` | 不可见的额外匹配词（英文别名、拼音首字母）—— 搜 "light" 能命中「浅色主题」，列表里看不到这个词 |
| `item.icon` | Tabler 图标名，可省略 |
| `item.current` | 当前位置：置灰 + `aria-current="page"`，不可选 |
| `item.disabled` | 无权限等：置灰，不可选 |

组件内部做**不区分大小写的子串过滤**（label + keywords）；没有匹配项
的组整组隐藏，全部不匹配显示空态。

## ④ 事件与插槽

| 事件 | 参数 | 触发时机 |
|---|---|---|
| `update:open` | `(open: boolean)` | 开关变化：Esc、点外、选中后自动关闭 |
| `select` | `(item: CommandPaletteItem)` | 选中一项（置灰项不会发出）。之后做什么由调用方决定 |

本组件没有插槽 —— 内容完全由 `groups` 数据驱动。要塞自定义内容
说明数据形状不对，先回数据源想想分组。

## ⑤ 边界

- **⌘K / Ctrl+K 全局键不归组件。** 键位是否被占用、焦点在输入框时
  要不要让位，都是应用层的事 —— 组件只接 `open`。
- **危险动作不进面板。** 重置密码、删除这类操作必须走页内路径 +
  确认弹窗；命令面板天然绕过确认语境。
- **数据源与 permission 过滤在调用方。** 无权页不出现，比「选了进 403」
  干净得多。
- 过滤是 O(n) 子串扫描：几百项无感；上千项先分组收敛或改用服务端
  搜索，不要把全站塞进一个面板。
- 不做拼音匹配、模糊评分、最近使用记忆 —— 需求信号出现再立项。
- 与 UiModal 不做嵌套层数共享：两者同时打开是调用方的场景责任。

## ⑥ 交互与键盘

| 按键 / 动作 | 行为 |
|---|---|
| ↑ / ↓ | 活动项移动，跳过置灰项，首尾循环 |
| Enter | 执行活动项（置灰项落空） |
| Esc | 关闭，焦点还原 |
| 悬停 | 同步活动项；悬停置灰项不夺走活动项 |
| 点击 | 执行该项并关闭 |
| 点面板外 | 关闭 |
| 打开 | 清空上次的查询，焦点进输入框 |
