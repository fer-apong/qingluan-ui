import type { InjectionKey, Ref } from "vue";

/* ============================================================
   UiTree 的节点类型与内部上下文
   ------------------------------------------------------------
   「父组件 UiTree → 递归列表 UiTreeList → 单项 UiTreeNode」这条链
   上要传的东西有两类：

     · 每个节点都一样的：勾选 / 展开 / 选中的判定，点它的回调
     · 每个节点不一样的：item、depth、index、parentId

   前者走 provide / inject（逐层透传二十来个 props 会写疯，而且每加
   一个状态就要改三个组件的接口），后者仍走 props。

   ⚠️ 字段名与 SideNavItem 对齐（id / label / icon / disabled /
      children），全库只有这一套节点口径。不要加 key / value / title
      之类的别名 —— 别名会让「这个字段叫什么」变成凭记忆的事。

   ⚠️ 递归必须经由 UiTreeList 中转一级。模板里直接写自己的组件名会
      生成 `_resolveComponent`（运行时按名查找），而单文件组件不注册
      全局名 —— 解析失败不抛错，只渲染空内容并中断挂载。这条与
      SideNavList / SideNavNode 是同一个坑，见 SideNavList 的注释。
   ============================================================ */

/** 节点标识。string | number，与 CollapseName 同一套习惯 */
export type TreeKey = string | number;

export interface TreeItem {
  /** 唯一标识。勾选 / 展开 / 选中都用它 */
  id: TreeKey;
  /** 显示文字 */
  label: string;
  /** Tabler 图标名，与 UiIcon / SideNavItem 同一套 */
  icon?: string;
  /** 禁用：不可勾选、不可选中、点展开箭头无效 */
  disabled?: boolean;
  /** 子级。没有 children 或空数组都算叶子 */
  children?: TreeItem[];
  /** 聚合子级：children 只参与勾选级联 / 三态 / 计数 / 过滤，不渲染、
      不出展开箭头（本节点画成叶子）。过滤命中子树时叶子照常现形。
      典型用途：权限树里「页节点汇总动作权限，细节交给详情面板」——
      树能展开到叶子就会和使用方的面板逐字重复。 */
  cascadeOnly?: boolean;
}

/** #node 插槽的作用域。
    index / parentId 是给「上移 / 下移 / 移入」这类行内按钮用的 ——
    没有它们，读者要自己从树里反查位置，而那正是「不如自己写一棵」
    的临界点。两者都是派生只读信息，不构成排序 API。 */
export interface TreeNodeScope {
  item: TreeItem;
  depth: number;
  index: number;
  parentId: TreeKey | null;
  hasChildren: boolean;
  expanded: boolean;
  selected: boolean;
  checked: boolean;
  indeterminate: boolean;
  /** 是否命中当前过滤条件（没有传 filter 时恒为 false） */
  matched: boolean;
  disabled: boolean;
  /** 收起 / 展开本级。行内按钮要用时不必去点那个箭头 */
  toggleExpand: () => void;
}

export interface TreeContext {
  /** 是否显示勾选框 */
  checkable: Ref<boolean>;
  /** 行是否可选 */
  selectable: Ref<boolean>;
  /** 整树是否禁用 */
  disabled: Ref<boolean>;

  expandedOf: (item: TreeItem) => boolean;
  checkedOf: (item: TreeItem) => boolean;
  indeterminateOf: (item: TreeItem) => boolean;
  selectedOf: (item: TreeItem) => boolean;
  matchedOf: (item: TreeItem) => boolean;
  disabledOf: (item: TreeItem) => boolean;
  /** 是否持有整棵树唯一的那个 Tab 停靠点（roving tabindex） */
  focusedOf: (item: TreeItem) => boolean;
  /** 过滤后仍然可见的子级。全被滤掉时返回空数组，节点按叶子渲染 */
  visibleChildrenOf: (item: TreeItem) => TreeItem[];

  toggleExpand: (item: TreeItem) => void;
  toggleCheck: (item: TreeItem) => void;
  selectItem: (item: TreeItem) => void;
  setFocus: (item: TreeItem) => void;
}

/* ⚠️ 不用 inject 的默认值兜底「单独使用 UiTreeNode」—— 它是内部组件，
      没有对外导出。拿不到上下文时按「全部折叠、全部未选」渲染，
      而不是抛错让整棵树挂载失败。 */
export const TREE_KEY: InjectionKey<TreeContext> = Symbol("ui-tree");
