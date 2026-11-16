<template>
  <li
    class="tree__item"
    role="treeitem"
    :data-tree-id="String(item.id)"
    :aria-level="depth + 1"
    :aria-expanded="hasChildren ? (expanded ? 'true' : 'false') : undefined"
    :aria-selected="selectable ? (selected ? 'true' : 'false') : undefined"
    :aria-checked="checkable ? checkState : undefined"
    :aria-disabled="isDisabled ? 'true' : undefined"
    :tabindex="isFocused ? 0 : -1"
    @focus="ctx.setFocus(item)"
  >
    <!-- 行。点击整行 = 选中；勾选只认 Space 与那个方块。
         ⚠️ 行内的按钮 / 链接（#node 里放的上移、删除）不触发选中：
            点击目标命中交互元素时直接返回，否则「点删除」会先选中再删除。 -->
    <div
      class="tree__row"
      :class="{
        'tree__row--selected': selected,
        'tree__row--disabled': isDisabled,
      }"
      :style="rowStyle"
      @click="onRowClick"
    >
      <!-- 展开箭头。⚠️ 只是视觉件：无障碍等价物是 aria-expanded 与左右方向键。
           叶子节点也占同样宽度，否则同级文字会左右参差。 -->
      <span
        v-if="hasChildren"
        class="tree__switcher"
        :class="{ 'tree__switcher--open': expanded }"
        aria-hidden="true"
        @click.stop="ctx.toggleExpand(item)"
      >
        <UiIcon name="chevron-right" :size="16" />
      </span>
      <span v-else class="tree__switcher tree__switcher--leaf" aria-hidden="true"></span>

      <!-- 勾选方块。
           ⚠️ 不用原生 <input type="checkbox">：焦点会跑到 input 上，
              方向键全部失效。状态写在 treeitem 的 aria-checked 上，
              所以这块对读屏隐藏 —— 它只是指针用户的点击靶子。
           ⚠️ 必须自己带点击处理与「更大命中区」。曾经只画了方块、
              没有任何 @click，于是点它只会冒泡到整行变成「选中」：
              用户看到的是「点勾选框，行变蓝了，勾没动」，而整个组件
              只有键盘 Space 能勾选。 -->
      <span
        v-if="checkable"
        class="tree__check"
        :class="{ 'tree__check--disabled': isDisabled }"
        aria-hidden="true"
        @click.stop="onCheckClick"
      >
        <span
          class="ck"
          :class="{ 'ck--on': checked, 'ck--mixed': indeterminate }"
        ></span>
      </span>

      <!-- 节点内容。默认是图标 + 文字；#node 会整块替换掉这一段，
           勾选框与展开箭头仍由组件负责。 -->
      <slot name="node" v-bind="scope">
        <UiIcon v-if="item.icon" :name="item.icon" :size="16" class="tree__icon" />
        <span class="tree__label">{{ item.label }}</span>
      </slot>
    </div>

    <!-- 子级。role="group" 挂在嵌套的 ul 上，与 treeitem 是父子关系，
         这是 ARIA tree 结构的要求 —— 少了这一层，读屏数不出层级。 -->
    <UiTreeList
      v-if="hasChildren && expanded"
      :items="children"
      :depth="depth + 1"
      :parent-id="item.id"
    >
      <template v-if="$slots.node" #node="s">
        <slot name="node" v-bind="s" />
      </template>
    </UiTreeList>
  </li>
</template>

<script setup lang="ts">
import { computed, inject, type CSSProperties } from "vue";
import UiIcon from "./UiIcon.vue";
import UiTreeList from "./UiTreeList.vue";
import { TREE_KEY, type TreeItem, type TreeNodeScope } from "./tree-context";

/* ============================================================
   UiTreeNode —— 树的一项（内部组件，不对外导出）
   ------------------------------------------------------------
   递归链是 UiTreeList → UiTreeNode → UiTreeList，两个组件互相导入。
   ⚠️ 不能在本组件的模板里直接写自己的名字：<script setup> 的自引用会
      生成 _resolveComponent（运行时按名查找），单文件组件不注册全局名，
      解析失败不抛错、只渲染空内容并中断挂载。与 SideNavList 同一个坑。
   ============================================================ */

const props = defineProps<{
  item: TreeItem;
  depth: number;
  index: number;
  parentId: string | number | null;
}>();

const ctx = inject(TREE_KEY)!;

const hasChildren = computed(() => ctx.visibleChildrenOf(props.item).length > 0);
const children = computed(() => ctx.visibleChildrenOf(props.item));
const expanded = computed(() => ctx.expandedOf(props.item));
const checked = computed(() => ctx.checkedOf(props.item));
const indeterminate = computed(() => ctx.indeterminateOf(props.item));
const selected = computed(() => ctx.selectedOf(props.item));
const isDisabled = computed(() => ctx.disabledOf(props.item));
const isFocused = computed(() => ctx.focusedOf(props.item));
const checkable = computed(() => ctx.checkable.value);
const selectable = computed(() => ctx.selectable.value);

/** aria-checked 只能是 true / false / mixed */
const checkState = computed(() =>
  checked.value ? "true" : indeterminate.value ? "mixed" : "false",
);

/** 缩进。层级深度是运行时算出来的，写不进类名 —— 所以走内联几何，
    与进度条的宽度同一种做法。 */
const rowStyle = computed<CSSProperties>(() => ({
  paddingInlineStart: `calc(var(--tree-indent, 20px) * ${props.depth} + var(--space-2))`,
}));

/** #node 的作用域。index / parentId 是给行内「上移 / 下移 / 移入」用的 */
const scope = computed<TreeNodeScope>(() => ({
  item: props.item,
  depth: props.depth,
  index: props.index,
  parentId: props.parentId,
  hasChildren: hasChildren.value,
  expanded: expanded.value,
  selected: selected.value,
  checked: checked.value,
  indeterminate: indeterminate.value,
  matched: ctx.matchedOf(props.item),
  disabled: isDisabled.value,
  toggleExpand: () => ctx.toggleExpand(props.item),
}));

function onRowClick(event: MouseEvent): void {
  /* 插槽里放了按钮时，点按钮不该顺带选中这一行。
     用 closest 而不是 stopPropagation —— 使用者不必记得加 .stop。 */
  const target = event.target as HTMLElement | null;
  if (target?.closest("button, a, input, select, textarea")) return;

  ctx.setFocus(props.item);
  ctx.selectItem(props.item);
}

/** 点勾选框方块：只勾选，不改选中行，也不改变焦点行的位置以外的任何东西。
    ⚠️ 键盘用户走的是 Space（onKeydown 里），不走这里 ——
       两者调的是同一个 ctx.toggleCheck，语义一致。 */
function onCheckClick(): void {
  if (isDisabled.value) return;
  /* 勾选是「这一行的主要动作」，顺带把焦点给它，键盘继续操作时不会跳走 */
  ctx.setFocus(props.item);
  ctx.toggleCheck(props.item);
}
</script>
