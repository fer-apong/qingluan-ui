# UiTree 树形结构

层级数据的展开、选中与勾选。后台里用来做权限分配、组织架构、分类目录。

**只负责结构与交互。** 数据由你传入，节点里放什么由 `#node` 插槽决定；
组件不认识「权限」「部门」「分类」这些业务概念 —— 它们只是树上的节点。

## ① 外观

### 权限树 · 勾选与级联

<!-- demo-layout: stack -->
<!-- demo: tree-permission -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiTree } from "ui-standards";
import type { TreeItem, TreeKey } from "ui-standards";

const permissionTree: TreeItem[] = [
  {
    id: "order",
    label: "订单管理",
    children: [
      {
        id: "order-view",
        label: "查看订单",
        children: [
          { id: "order-view-list", label: "订单列表" },
          { id: "order-view-detail", label: "订单详情" },
        ],
      },
      { id: "order-export", label: "导出订单" },
      { id: "order-delete", label: "删除订单（不可授予）", disabled: true },
    ],
  },
  {
    id: "user",
    label: "成员管理",
    children: [
      { id: "user-view", label: "查看成员" },
      { id: "user-invite", label: "邀请成员" },
    ],
  },
  { id: "billing", label: "账单查看" },
];

const checkedPermissions = ref<TreeKey[]>(["order-view-list", "order-view-detail"]);
</script>

<template>
  <UiTree
    v-model:checked="checkedPermissions"
    :items="permissionTree"
    label="角色权限"
    checkable
    hint="勾上父级会同时勾上它下面所有可授予的权限。"
    :default-expanded="['order', 'order-view']"
  />
</template>
```

勾选框有三态：**已勾**、**半选**（下面只勾了一部分）、**未勾**。
半选是父级专有的状态，由子级推出来 —— 不需要你维护。

「删除订单」那一项带 `disabled`：点不动，也不会被父级的级联勾上。

### 组织架构 · 搜索与选中

<!-- demo-layout: stack -->
<!-- demo: tree-org -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiTree, UiIcon } from "ui-standards";
import type { TreeItem, TreeKey } from "ui-standards";

const orgTree: TreeItem[] = [
  {
    id: "hq",
    label: "总部",
    children: [
      {
        id: "tech",
        label: "技术部",
        children: [
          { id: "fe", label: "前端组" },
          { id: "be", label: "后端组" },
          { id: "qa", label: "测试组" },
        ],
      },
      { id: "product", label: "产品部" },
      { id: "ops", label: "运营部" },
    ],
  },
  { id: "branch", label: "分公司" },
];

const keyword = ref("");
const selectedMember = ref<TreeKey | null>("tech");

/* 关键词由这里闭包带进去 —— 组件不持有关键词 */
function matchOrg(item: TreeItem): boolean {
  const key = keyword.value.trim().toLowerCase();
  if (!key) return true;
  return item.label.toLowerCase().includes(key);
}
</script>

<template>
  <UiInput v-model="keyword" placeholder="搜索部门或成员" size="sm">
    <template #prefix>
      <UiIcon name="search" :size="16" aria-hidden="true" />
    </template>
  </UiInput>

  <UiTree
    v-model:selected="selectedMember"
    :items="orgTree"
    :filter="matchOrg"
    :pattern="keyword"
    label="组织架构"
    :default-expanded="['tech']"
  >
    <template #node="{ item, depth, hasChildren }">
      <UiIcon
        :name="hasChildren ? (depth === 0 ? 'building' : 'users') : 'user'"
        :size="16"
        class="tree__icon"
      />
      <span class="tree__label">{{ item.label }}</span>
    </template>
  </UiTree>
</template>
```

搜索时**命中的父链会保留并自动展开**；命中一个父节点时，它下面整棵子树
一起显示 —— 在树里搜到「技术部」，通常正是想看它下面有哪几个组。

### 分类树 · 行内按钮改结构

<!-- demo-layout: stack -->
<!-- demo: tree-category -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiTree, UiIcon, UiIconButton } from "ui-standards";
import type { TreeItem, TreeKey } from "ui-standards";

const categoryTree = ref<TreeItem[]>([
  {
    id: "digital",
    label: "数字产品",
    children: [
      { id: "software", label: "软件" },
      { id: "course", label: "课程" },
    ],
  },
  { id: "service", label: "服务" },
  { id: "other", label: "其他" },
]);

const selectedCategory = ref<TreeKey | null>("software");

/** 找到某个节点所在的兄弟列表与自己的位置 */
function siblingsOf(id: TreeKey): { list: TreeItem[]; index: number } {
  const walk = (list: TreeItem[]): { list: TreeItem[]; index: number } | null => {
    for (let i = 0; i < list.length; i += 1) {
      const node = list[i]!;
      if (node.id === id) return { list, index: i };
      const hit = walk(node.children ?? []);
      if (hit) return hit;
    }
    return null;
  };
  return walk(categoryTree.value) ?? { list: [], index: -1 };
}

/** 换成一份新顺序。⚠️ 换完之后展开 / 选中都不受影响 ——
    组件按 id 记状态，不缓存节点对象。 */
function move(id: TreeKey, delta: number): void {
  const { list, index } = siblingsOf(id);
  const next = index + delta;
  if (index === -1 || next < 0 || next >= list.length) return;
  const copy = [...list];
  const [moved] = copy.splice(index, 1);
  copy.splice(next, 0, moved!);
  list.splice(0, list.length, ...copy);
}
</script>

<template>
  <UiTree :items="categoryTree" label="商品分类" v-model:selected="selectedCategory">
    <template #node="{ item, index, parentId, hasChildren, toggleExpand }">
      <UiIcon :name="hasChildren ? 'folder' : 'tag'" :size="16" class="tree__icon" />
      <span class="tree__label">{{ item.label }}</span>
      <span class="treedemo__actions">
        <UiIconButton icon="arrow-up" label="上移" size="sm" :disabled="index === 0" @click="move(item.id, -1)" />
        <UiIconButton icon="arrow-down" label="下移" size="sm" @click="move(item.id, 1)" />
        <UiIconButton v-if="hasChildren" icon="chevron-down" label="展开 / 收起" size="sm" @click="toggleExpand()" />
      </span>    </template>
  </UiTree>
</template>
```

**排序用按钮，不用拖拽。** 触摸设备没有 hover 与拖放，键盘用户更用不了；
按钮方案三种输入方式都能用，而且「能不能改层级、根节点能不能移动」这类
业务规则写在你自己的 handler 里，组件不替你猜。

`#node` 的作用域给了 `index` 与 `parentId`，所以「第一项的上移该禁用」
这类判断不用自己从树里反查。

### 默认形态 · 只为节点配图标

不写插槽也能有图标：给 `TreeItem.icon` 一个 Tabler 图标名即可。
这是**不配置任何插槽时的默认形态**，完整演示见 ④ 段。

<!-- demo: tree-default -->

```vue
<UiTree :items="defaultTree" label="系统设置" v-model:selected="defaultSelected" />
```

```ts
const defaultTree: TreeItem[] = [
  {
    id: "account",
    label: "账号",
    icon: "user",
    children: [
      { id: "account-profile", label: "个人资料", icon: "user" },
      { id: "account-security", label: "登录与安全", icon: "shield" },
    ],
  },
  { id: "billing", label: "账单", icon: "credit-card" },
];
```

`icon` 只决定节点内容那一段的图标；展开箭头由组件按「有没有子级」自己画，
不需要你配。

### 单选 · 只选不勾

<!-- demo: tree-select -->

```vue
<UiTree
  v-model:selected="selectedDept"
  :items="deptTree"
  label="所属部门"
  :default-expanded="['hq']"
  hint="单选。Enter 与点击都能选中。"
/>
```

注意选中观感：**树是品牌文字、无背景**（选中两层制）——树的选择是
「页内选择」（筛某个部门/节点），与导航同屏时若同为浅底色块，两个
选中域分不清；导航级选中（侧栏、分段等）才是浅底。

### 禁用 · 整树只读

<!-- demo: tree-disabled -->

```vue
<UiTree
  :items="permissionTree"
  v-model:checked="readonlyChecked"
  label="已归档的角色权限"
  checkable
  disabled
  hint="归档后不可修改。"
  :default-expanded="['order']"
/>
```

所有行都带 `aria-disabled="true"`，点击与键盘操作都不改变状态，
但勾选结果照常显示 —— 归档的权限清单需要被读到。

## ② 基础用法

`items` 是必填的，三个状态各有一个 `v-model`。不传 `v-model` 就是非受控，
组件自己管状态。

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiTree } from "ui-standards";
import type { TreeItem, TreeKey } from "ui-standards";

const items: TreeItem[] = [
  {
    id: "1",
    label: "内容管理",
    children: [
      { id: "1-1", label: "文章" },
      { id: "1-2", label: "评论" },
    ],
  },
  { id: "2", label: "系统设置" },
];

const expanded = ref<TreeKey[]>(["1"]);
const selected = ref<TreeKey | null>(null);
</script>

<template>
  <UiTree
    :items="items"
    v-model:expanded="expanded"
    v-model:selected="selected"
    label="站内导航"
  />
</template>
```

**三个状态分开绑，没有裸 `v-model`。** 展开、勾选、选中是三件独立的事：
让「裸 `v-model` 该绑哪个」靠猜，会让同一个组件在不同页面里表现不一致。

```vue
<!-- 只要展示结构，不要选中 -->
<UiTree :items="items" :selectable="false" />

<!-- 权限分配：开勾选 -->
<UiTree :items="items" checkable v-model:checked="granted" />

<!-- 非受控：给初始值就够了 -->
<UiTree :items="items" :default-expanded="['1']" :default-selected="'1-1'" />
```

**展开全部 / 收起全部 / 全选** 由方法提供，不占属性：

```ts
const tree = useTemplateRef("tree");

tree.value?.expandAll();       // 全部展开
tree.value?.expandAll(false);  // 全部收起
tree.value?.checkAll();        // 勾上所有可授予的节点
```

按钮放哪、要不要放，由页面决定 —— 组件不替你摆一排工具条。

**提交给后端。** `update:checked` 给的是**树里的顺序**（不是点击先后），
父级包含在内。只要叶子时自己筛一遍：

```ts
const leaves = checked.value.filter((id) => !byId.get(id)?.children?.length);
```

## ③ 属性

| 属性 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `items` | `TreeItem[]` | 必填 | 树数据，字段见下方第二张表 |
| `label` | `string` | `""` | 树的可访问名称。同页有多棵树时**必须传**，否则读屏分不出 |
| `label-visible` | `boolean` | `true` | 可见标题。`false` 时标签转**仅读屏可见**（挂 `u-sr-only`，`aria-labelledby` 连线不断，读屏名称不丢）。树作侧栏过滤器的唯一控件时可见标题冗余——关掉它，树顶少一行 |
| `hint` | `string` | `""` | 帮助文字，显示在树下方 |
| `error` | `string` | `""` | 错误文字。非空时显示在树下方，并给树设 `aria-invalid` |
| `required` | `boolean` | `false` | 标签后显示 `*` |
| `optional` | `boolean` | `false` | 标签后显示「选填」 |
| `disabled` | `boolean` | `false` | 整树禁用：不可勾选、不可选中、不可展开 |
| `checkable` | `boolean` | `false` | 显示勾选框，开启级联 |
| `selectable` | `boolean` | `true` | 行可选中。关掉它就是纯展示结构 |
| `expanded` | `TreeKey[]` | `undefined` | 受控的展开项（配 `v-model:expanded`） |
| `defaultExpanded` | `TreeKey[]` | `[]` | 非受控的初始展开项 |
| `checked` | `TreeKey[]` | `undefined` | 受控的勾选项（配 `v-model:checked`）。**含父级** |
| `defaultChecked` | `TreeKey[]` | `[]` | 非受控的初始勾选项 |
| `selected` | `TreeKey \| null` | `undefined` | 受控的当前行（配 `v-model:selected`） |
| `defaultSelected` | `TreeKey \| null` | `null` | 非受控的初始当前行 |
| `filter` | `(item: TreeItem) => boolean` | `undefined` | 过滤函数。返回 `true` 表示命中 |
| `pattern` | `string` | `""` | 过滤关键词。空串表示不过滤 |

**受控判据是 `undefined`。** 传了就受控（`[]` 与 `null` 都是合法的受控值），
不传才是非受控 —— 与 `UiCollapse` 同一套。

### `TreeItem` 字段

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `id` | `string \| number` | 是 | 唯一标识。三个状态都用它 |
| `label` | `string` | 是 | 显示文字 |
| `icon` | `string` | 否 | Tabler 图标名，与 `UiIcon` 同一套 |
| `disabled` | `boolean` | 否 | 不可勾选、不可选中、不可展开 |
| `children` | `TreeItem[]` | 否 | 子级。没有或空数组都算叶子 |
| `cascadeOnly` | `boolean` | 否 | **聚合子级**：children 只参与勾选级联 / 三态 / 计数 / 过滤，本节点画成叶子（无展开箭头、子级不进 DOM）。过滤命中子树时叶子照常现形。典型用法：权限树里页节点汇总动作权限，细节交给使用方的详情面板 |

字段名与 `SideNavItem` 一致，全库只有这一套节点口径。

### 过滤的两个属性

`filter` 只回答「这一项算不算命中」，关键词由你闭包带进去。
组件不持有关键词 —— 所以不需要 `filterMethod(keyword, node)` 这种签名，
也不会因为内部状态和你的输入框不同步而搜索失准。

`pattern` 只用来判断「关键词是不是变了」：变了就重算哪些父级该临时展开。

## ④ 事件与插槽

### 三个状态各发各的事件

三件事互不牵连：点行只改「选中」、点方块只改「勾选」、点箭头只改「展开」。
下面这块把三个 `v-model` 的当前值同时打出来，点一次就能看出它们没有互相带动。

<!-- demo-layout: stack -->
<!-- demo: tree-state -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiTree } from "ui-standards";
import type { TreeItem, TreeKey } from "ui-standards";

const stateTree: TreeItem[] = [
  {
    id: "s1",
    label: "内容",
    children: [
      { id: "s1-a", label: "文章" },
      { id: "s1-b", label: "评论" },
    ],
  },
  { id: "s2", label: "设置" },
];

const stateExpanded = ref<TreeKey[]>(["s1"]);
const stateChecked = ref<TreeKey[]>([]);
const stateSelected = ref<TreeKey | null>(null);
</script>

<template>
  <UiTree
    :items="stateTree"
    label="三个状态互不影响"
    checkable
    v-model:expanded="stateExpanded"
    v-model:checked="stateChecked"
    v-model:selected="stateSelected"
    hint="点行只改「选中」，点方块只改「勾选」，点箭头只改「展开」。"
  />
</template>
```

| 事件 | 类型 | 触发时机 / 用途 |
|---|---|---|
| `update:expanded` | `(keys: TreeKey[]) => void` | 某个节点展开或收起后 |
| `update:checked` | `(keys: TreeKey[]) => void` | 勾选变化后。按树里的顺序，含父级 |
| `update:selected` | `(key: TreeKey \| null) => void` | 当前行变化后 |
| `select` | `(item: TreeItem) => void` | 某一行被选中。打点、联动右侧详情用它 |
| `toggle` | `(item: TreeItem, expanded: boolean) => void` | 展开态变了。要懒加载子级时用它 |

`update:checked` 给的是**树里的顺序**（不是点击先后），父级包含在内。
要提交给「只收叶子」的后端时自己过一遍：

```ts
const byId = new Map(flatItems.map((i) => [i.id, i]));
const leaves = checked.value.filter((id) => !byId.get(id)?.children?.length);
```

### `#node` 插槽

默认节点内容是「图标 + 文字」。**不写插槽时，图标来自 `TreeItem.icon`** ——
不传 `icon` 就只有一个文字标签。这是默认形态：

<!-- demo-layout: stack -->
<!-- demo: tree-default -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiTree } from "ui-standards";
import type { TreeItem, TreeKey } from "ui-standards";

const defaultTree: TreeItem[] = [
  {
    id: "account",
    label: "账号",
    icon: "user",
    children: [
      { id: "account-profile", label: "个人资料", icon: "user" },
      { id: "account-security", label: "登录与安全", icon: "shield" },
    ],
  },
  {
    id: "notify",
    label: "通知",
    icon: "bell",
    children: [
      { id: "notify-mail", label: "邮件通知", icon: "bell" },
      { id: "notify-push", label: "推送通知", icon: "bell" },
    ],
  },
  { id: "billing", label: "账单", icon: "credit-card" },
  { id: "api", label: "接口密钥", icon: "key" },
];

const defaultSelected = ref<TreeKey | null>("account");
</script>

<template>
  <UiTree
    :items="defaultTree"
    label="系统设置"
    :default-expanded="['account', 'notify']"
    v-model:selected="defaultSelected"
  />
</template>
```

图标名与 `UiIcon` 同一套（Tabler）。**展开箭头不算在 `icon` 里** ——
它由组件按「有没有子级」自己画，`item.icon` 只影响节点内容那一段。

要换成更复杂的内容（人数、徽章、行内按钮、自定义图标按层级变）时，
`#node` 会**整块替换**掉「图标 + 文字」这一段；展开箭头与勾选框仍由组件
负责，不用你在插槽里重画。

<!-- demo-layout: stack -->
<!-- demo: tree-slot -->

```vue
<template>
  <UiTree
    :items="stateTree"
    label="插槽作用域"
    checkable
    :default-expanded="['s1']"
    :default-checked="['s1-a']"
  >
    <template #node="{ item, depth, index, parentId, hasChildren, expanded, selected, checked, indeterminate }">
      <span class="tree__label">{{ item.label }}</span>
      <span class="treedemo__scope">
        depth={{ depth }} index={{ index }} parent={{ parentId ?? "null" }}
        · {{ hasChildren ? "有子级" : "叶子" }}
        · {{ expanded ? "展开" : "收起" }}
        · {{ checked ? "勾选" : indeterminate ? "半选" : "未勾" }}
        · {{ selected ? "选中" : "—" }}
      </span>
    </template>
  </UiTree>
</template>
```

作用域里的每个字段：

| 字段 | 类型 | 说明 |
|---|---|---|
| `item` | `TreeItem` | 这一项的数据 |
| `depth` | `number` | 层级，根层是 0 |
| `index` | `number` | 在兄弟里的位置。`0` 表示第一个 |
| `parentId` | `TreeKey \| null` | 父级 id，根层是 `null` |
| `hasChildren` | `boolean` | 有没有子级 |
| `expanded` | `boolean` | 是否展开 |
| `selected` | `boolean` | 是否是当前行 |
| `checked` | `boolean` | 是否完全勾选 |
| `indeterminate` | `boolean` | 是否半选 |
| `matched` | `boolean` | 是否命中当前过滤（未过滤时恒为 `false`） |
| `disabled` | `boolean` | 是否禁用（含整树禁用） |
| `toggleExpand` | `() => void` | 收起 / 展开本级 |

`index` 与 `parentId` 是为「上移 / 下移 / 移入」这类行内按钮准备的 ——
没有它们，你要自己从树里反查位置。用法见 ① 段第三个演示。

### 对外方法

展开全部 / 收起全部 / 全选这类操作**不占属性**，由 `ref` 调方法。按钮放哪、
要不要摆工具条，都由页面决定。

<!-- demo: tree-methods -->

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UiButton, UiTree } from "ui-standards";
import type { TreeKey } from "ui-standards";

const treeRef = ref<InstanceType<typeof UiTree> | null>(null);
const methodChecked = ref<TreeKey[]>(["order-view-list"]);
</script>

<template>
  <UiButton size="sm" @click="treeRef?.expandAll()">全部展开</UiButton>
  <UiButton size="sm" @click="treeRef?.expandAll(false)">全部收起</UiButton>
  <UiButton size="sm" @click="treeRef?.checkAll(true)">全选</UiButton>
  <UiButton size="sm" @click="treeRef?.checkAll(false)">清空勾选</UiButton>

  <UiTree
    ref="treeRef"
    :items="permissionTree"
    label="方法调用"
    checkable
    v-model:checked="methodChecked"
    :default-expanded="['order']"
  />
</template>
```

| 方法 | 说明 |
|---|---|
| `expandAll(expanded?: boolean)` | 展开全部（`false` 时全部收起）。默认 `true` |
| `checkAll(checked?: boolean)` | 勾上所有可授予的节点（`false` 时全部取消）。默认 `true` |

`checkAll` 会**整支跳过禁用分支** —— 包括禁用节点下面的子孙。
那些节点在界面上点不动，勾上它们等于给用户一个取消不掉的状态。

## ⑤ 边界

- **没有拖拽。** 调整顺序或层级用 `#node` 插槽里的按钮，见 ① 段第三个演示。
  拖拽在触摸设备上不可用、键盘用户完全用不了，业务规则（能不能改层级、
  根节点能不能移动）也不该由组件决定。
- **没有懒加载。** `items` 要一次给全。异步展开需要先定一条规则：勾选一个
  「子级还没取回来」的节点时，是把整棵子树拉回来再级联，还是只记这一个 id
  —— 两种做法对「提交给后端的 `checked` 是否完整」影响不同。
- **没有虚拟滚动。** 所有可见行都真实渲染。单次可见行数控制在 500 以内；
  超过就先按部门或关键词收窄。上千行的全展开树会明显卡顿。
- **`checked` 里的旧 id 不剪枝。** 删掉一个节点后，它的 id 会留在你的
  `checked` 里。**这是有意的**：数据临时不完整时（接口分页、权限按角色过滤），
  剪枝会静默吞掉用户已经做过的勾选。要清理就在自己的状态里清。
- **父级不会自动勾上子级。** 传 `checked: ["order"]` 时，`order` 的子级显示为
  未勾。反过来（子级全勾 → 父级算勾上）是自动的，因为那是能从数据算出来的；
  而「父级勾上就意味着所有子级都被授予」是个业务假设，组件不做。
- **不内置空状态。** `items` 为空时整棵树不渲染。要显示「暂无数据」，
  在外面用 `UiEmpty` 包一层。
- **`filter` 不会自动展开到命中的叶子。** 它保留命中的父链并展开命中节点
  本身；命中项在一棵没展开的分支深处时，那条链上的所有祖先都会展开（这是
  自动的），但命中叶子之后它自己不会被展开（叶子没有可展开的东西）。
- **过滤会同时作用在根层与子级。** 未命中的根节点也会被滤掉 —— 不能只滤
  子级，否则搜索时会出现「一个跟关键词毫无关系的根节点」。
- **半选只存在于勾选模式。** 没有 `checkable` 时既没有半选也没有
  `aria-checked`；此时 `Space` 退化为选中当前行。

## ⑥ 交互与键盘

- **点击整行** = 选中这一行。点击行内 `#node` 里的按钮或链接**不会**顺带选中 ——
  点「删除」不会先选中再删除。
- **点击展开箭头** = 只展开 / 收起，不改变选中。
- **`Tab`** 进出整棵树只停一次（roving tabindex）：停在被标记为当前行的那个
  节点上，其余节点 `tabindex="-1"`。没有做过任何操作时停在第一行。
- **`↑` `↓`** 在可见行之间移动焦点，不选中。
- **`→`** 展开折叠的节点；已展开时进入第一个子级。
- **`←`** 收起已展开的节点；已收起时回到父级。
- **`Home` / `End`** 到第一行 / 最后一行。
- **`Enter`** 选中当前行。
- **`Space`** 勾选当前节点（`checkable` 时）；没有勾选框时等价于 `Enter`。
- **读屏**：树本身是 `role="tree"`，每个节点是 `role="treeitem"`，带
  `aria-level`（层级）、`aria-expanded`（有子级时）、`aria-selected`、
  `aria-checked`（`true` / `false` / `mixed`）。子级容器是 `role="group"`，
  所以读屏能数出「第 3 层，共 5 项」。
- **禁用节点**：仍可聚焦（能读到它是什么），但 `Enter` / `Space` / 点击
  都不改变任何状态。
- **展开箭头与勾选框** 对读屏是隐藏的（`aria-hidden`）—— 状态由
  `aria-expanded` 与 `aria-checked` 播报，不需要重复。
- **`filter` 生效期间**，只显示命中项、它们的子树和父链。用户手动收起
  命中的父级会生效；清空关键词后回到过滤前的展开状态。
