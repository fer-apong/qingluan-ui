<template>
  <UiField
    as="group"
    :label="label"
    :label-sr-only="!labelVisible"
    :hint="hint"
    :error="error"
    :required="required"
    :optional="optional"
    :disabled="disabled"
  >
    <template #default="{ labelId, describedBy }: any">
      <!-- 键盘监听挂在外层 div：keydown 从 treeitem 冒泡上来。
           role="tree" 在里面的 ul 上 —— 它必须是 treeitem 的直接父级，
           这是 ARIA tree 的结构要求。 -->
      <div ref="rootEl" class="tree" @keydown="onKeydown">
        <UiTreeList
          :items="visibleRootItems"
          :depth="0"
          :parent-id="null"
          :labelledby="label ? labelId : undefined"
          :describedby="describedBy"
          :multiselectable="checkable"
        >
          <template v-if="$slots.node" #node="scope">
            <slot name="node" v-bind="scope" />
          </template>
        </UiTreeList>
      </div>
    </template>
  </UiField>
</template>

<script setup lang="ts">
import { computed, nextTick, provide, ref, watch } from "vue";
import UiField from "./UiField.vue";
import UiTreeList from "./UiTreeList.vue";
import {
  TREE_KEY,
  type TreeContext,
  type TreeItem,
  type TreeKey,
} from "./tree-context";

/* ============================================================
   UiTree —— 树形结构
   ------------------------------------------------------------
   三个状态各自一个 v-model，互不牵连：

     v-model:expanded   哪些节点展开
     v-model:checked    哪些节点被勾选（含父级，见下）
     v-model:selected   哪一行是「当前行」（单选）

   ⚠️ 不设裸 v-model。树的三个状态是独立的，让「裸 v-model 绑哪个」
      靠猜就是口径混乱的源头 —— 与 data-theme / data-brand 必须分两个
      轴是同一个理由。

   ⚠️ checked 存的是「完全勾选」的集合，**含父级**。不选「只返回叶子」：
      权限树里父菜单本身就是一个权限 id，只回叶子会把这条信息丢掉。
      要发给只要叶子的后端，用自己持有的树数据过一遍即可：
        checked.filter((id) => !byId.get(id)?.children?.length)

   ⚠️ 禁用节点不参与父级的完成度计算，但自身状态照常显示。
      反过来的做法（禁用也计入父级）会让「点父级永远停在半选」——
      用户点几次都收不拢，看起来像坏了。实测这条是必须的。

   ⚠️ 节点按 id 索引状态，不缓存节点对象。所以父组件换一份 items
      （排序、增删）之后展开 / 勾选 / 选中都不会丢。这条有测试钉住。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 树数据 */
    items: TreeItem[];
    /** 树的可访问名称。多棵树同页时必须传 */
    label?: string;
    /** 可见标题（默认 true）。false 时标签转仅读屏可见（u-sr-only）：
        树常作侧栏过滤器的唯一控件，可见标题冗余；读屏名称不受影响，
        aria-labelledby 连线不断 */
    labelVisible?: boolean;
    /** 帮助文字 */
    hint?: string;
    /** 错误文字 */
    error?: string;
    /** 必填标记 */
    required?: boolean;
    /** 选填标记 */
    optional?: boolean;
    /** 整树禁用 */
    disabled?: boolean;

    /** 显示勾选框。开启后勾选自动级联 */
    checkable?: boolean;
    /** 行可选中。关掉它，树就是纯展示结构 */
    selectable?: boolean;

    /** 受控的展开项。传 undefined 才是非受控 */
    expanded?: TreeKey[];
    /** 非受控的初始展开项 */
    defaultExpanded?: TreeKey[];
    /** 受控的勾选项。含父级 */
    checked?: TreeKey[];
    /** 非受控的初始勾选项 */
    defaultChecked?: TreeKey[];
    /** 受控的当前行。null 表示没有选中行 */
    selected?: TreeKey | null;
    /** 非受控的初始当前行 */
    defaultSelected?: TreeKey | null;

    /** 过滤。返回 true 表示命中 */
    filter?: (item: TreeItem) => boolean;
    /** 过滤关键词。为空串表示不过滤。与 filter 搭配使用 */
    pattern?: string;
  }>(),
  {
    label: "",
    labelVisible: true,
    hint: "",
    error: "",
    required: false,
    optional: false,
    disabled: false,
    checkable: false,
    selectable: true,
    expanded: undefined,
    defaultExpanded: () => [],
    checked: undefined,
    defaultChecked: () => [],
    selected: undefined,
    defaultSelected: null,
    filter: undefined,
    pattern: "",
  },
);

const emit = defineEmits<{
  "update:expanded": [keys: TreeKey[]];
  "update:checked": [keys: TreeKey[]];
  "update:selected": [key: TreeKey | null];
  /** 某一行被选中。行内按钮用不上，但打点与联动会要 */
  select: [item: TreeItem];
  /** 某个节点的展开态变了 */
  toggle: [item: TreeItem, expanded: boolean];
}>();

/* ---------- 索引：只按 id 记状态，不缓存节点对象 ---------- */

interface FlatEntry {
  item: TreeItem;
  parentId: TreeKey | null;
  depth: number;
}

const flat = computed<FlatEntry[]>(() => {
  const out: FlatEntry[] = [];
  const walk = (list: TreeItem[], parentId: TreeKey | null, depth: number): void => {
    for (const item of list) {
      out.push({ item, parentId, depth });
      if (item.children?.length) walk(item.children, item.id, depth + 1);
    }
  };
  walk(props.items, null, 0);
  return out;
});

const byId = computed(() => new Map(flat.value.map((e) => [String(e.item.id), e])));
const parentOf = computed(() => new Map(flat.value.map((e) => [String(e.item.id), e.parentId])));
/** 子级是否全部禁用。全禁用的父级无法由子级推出来，只能看它自己的状态 */
const enabledChildCount = computed(() => {
  const map = new Map<string, number>();
  for (const e of flat.value) {
    if (!e.item.children?.length) continue;
    map.set(
      String(e.item.id),
      e.item.children.filter((c) => !c.disabled).length,
    );
  }
  return map;
});

/* ---------- 展开 ---------- */

const isExpandedControlled = computed(() => props.expanded !== undefined);
const innerExpanded = ref<Set<string>>(new Set((props.defaultExpanded ?? []).map(String)));

const expandedSet = computed<Set<string>>(() => {
  if (isExpandedControlled.value) {
    return new Set((props.expanded ?? []).map(String));
  }
  return innerExpanded.value;
});

/* 过滤期间的强制展开与用户的临时收起。
   ⚠️ 过滤绝不能改写 v-model:expanded —— 否则清空搜索之后整棵树停在
      「全部展开」，用户原本的折叠状态被吞掉，而且没有任何提示。
      这里用一个叠加层：forced（命中的父链）+ collapsedOverride（过滤
      期间用户手动收起的）。关键词一变，override 清空。 */
const forcedExpanded = ref<Set<string>>(new Set());
const collapsedOverride = ref<Set<string>>(new Set());

function expandedOf(item: TreeItem): boolean {
  const key = String(item.id);
  if (collapsedOverride.value.has(key)) return false;
  return expandedSet.value.has(key) || forcedExpanded.value.has(key);
}

/* ---------- 勾选 ---------- */

const isCheckedControlled = computed(() => props.checked !== undefined);
const innerChecked = ref<Set<string>>(new Set((props.defaultChecked ?? []).map(String)));

const checkedSet = computed<Set<string>>(() => {
  if (isCheckedControlled.value) {
    return new Set((props.checked ?? []).map(String));
  }
  return innerChecked.value;
});

/** 该节点自身的勾选态。
 *
 * ⚠️ **父级的完成度是派生的，不是存储的。** 集合里只保证「用户点过什么」，
 *    父级是否算勾上要现算：所有未禁用子级都完全勾上 → 父级也算勾上。
 *
 *    为什么必须派生：受控用法下使用方常常只传叶子（后端存储的就是叶子
 *    权限 id）。若父级只看集合成员，那么传 `["a1","a2"]` 时父级会显示成
 *    半选而不是勾选 —— 用户看到「子级全勾了、父级还半选」，会一直点父级
 *    试图收拢。派生之后两种传法（只给叶子 / 给齐父级）都画得对。 */
function checkedOf(item: TreeItem): boolean {
  if (checkedSet.value.has(String(item.id))) return true;
  const enabled = (item.children ?? []).filter((c) => !c.disabled);
  if (enabled.length === 0) return false;
  return enabled.every((child) => checkedOf(child));
}

/** 半选：自己没勾上，但下属有勾上（或半选）的。禁用子级不计入。 */
function indeterminateOf(item: TreeItem): boolean {
  if (!item.children?.length) return false;
  if (checkedOf(item)) return false;
  const enabled = item.children.filter((c) => !c.disabled);
  return enabled.some((child) => checkedOf(child) || indeterminateOf(child));
}

/**
 * 提交前把祖先补进 / 移出集合。
 *
 * ⚠️ 它**不是**用来决定画面上父级勾不勾的 —— 那是 checkedOf 现算的
 *    （派生）。这一遍只影响 **emitted 的数组内容**：
 *    使用者拿到 `update:checked` 之后要直接提交给后端，后端要的是
 *    「哪些权限 id 被授予」，父菜单本身也是一个 id。
 *    没有这一遍就得让每个使用方自己补父级，那是重复劳动。
 *
 * 规则：**只管没被禁用的直接子级** —— 全都勾上时父级进集合，否则出集合。
 * 一个父级下全部子级都禁用时无法推导，保留它自己的状态。
 */
function normalizeChecked(set: Set<string>): void {
  const walk = (item: TreeItem): void => {
    if (!item.children?.length) return;
    for (const child of item.children) walk(child);

    const total = enabledChildCount.value.get(String(item.id)) ?? 0;
    if (total === 0) return; // 子级全禁用（或没有）—— 不可推导

    const allEnabledChecked = item.children
      .filter((c) => !c.disabled)
      .every((c) => set.has(String(c.id)));

    if (allEnabledChecked) set.add(String(item.id));
    else set.delete(String(item.id));
  };
  for (const item of props.items) walk(item);
}

/** 勾选 / 取消一个节点及其下面所有没被禁用的子孙 */
function collectSubtree(item: TreeItem, on: boolean, set: Set<string>): void {
  if (!on) set.delete(String(item.id));
  else if (!item.disabled) set.add(String(item.id));

  for (const child of item.children ?? []) {
    if (child.disabled) continue;
    collectSubtree(child, on, set);
  }
}

/** 按树的顺序产出勾选结果，末尾补上「树里已经不存在」的旧 id。
    ⚠️ 旧 id 不剪枝：数据临时不完整时（接口分页、权限过滤）剪枝会
       静默吞掉用户的勾选。宁可留几个无害的死 id，让使用方自己决定。 */
function orderedChecked(set: Set<string>): TreeKey[] {
  const out: TreeKey[] = [];
  const seen = new Set<string>();
  for (const e of flat.value) {
    const key = String(e.item.id);
    if (set.has(key)) {
      out.push(e.item.id);
      seen.add(key);
    }
  }
  for (const key of set) {
    if (seen.has(key)) continue;
    const entry = byId.value.get(key);
    out.push(entry ? entry.item.id : key);
  }
  return out;
}

function commitChecked(next: Set<string>): void {
  normalizeChecked(next);
  if (!isCheckedControlled.value) innerChecked.value = new Set(next);
  emit("update:checked", orderedChecked(next));
}

function toggleCheck(item: TreeItem): void {
  if (props.disabled || item.disabled) return;
  if (!props.checkable) return;

  const set = new Set(checkedSet.value);
  const on = !checkedOf(item);
  collectSubtree(item, on, set);
  commitChecked(set);
}

/* ---------- 选中 ---------- */

const isSelectedControlled = computed(() => props.selected !== undefined);
const innerSelected = ref<TreeKey | null>(props.defaultSelected ?? null);

const selectedKey = computed<TreeKey | null>(() =>
  isSelectedControlled.value ? (props.selected ?? null) : innerSelected.value,
);

function selectedOf(item: TreeItem): boolean {
  return selectedKey.value !== null && String(selectedKey.value) === String(item.id);
}

function selectItem(item: TreeItem): void {
  if (props.disabled || item.disabled) return;
  if (!props.selectable) return;
  if (!isSelectedControlled.value) innerSelected.value = item.id;
  emit("update:selected", item.id);
  emit("select", item);
}

/* ---------- 过滤 ---------- */

const pattern = computed(() => (props.pattern ?? "").trim().toLowerCase());

/** 命中的节点集合。没有 filter 或关键词为空时为 null（表示不过滤） */
const matchedIds = computed<Set<string> | null>(() => {
  if (!pattern.value || !props.filter) return null;
  const set = new Set<string>();
  for (const e of flat.value) {
    if (props.filter(e.item)) set.add(String(e.item.id));
  }
  return set;
});

/**
 * 过滤后仍然可见的 id。
 *
 * 三部分：命中的节点、命中节点的**完整子树**、命中节点的**父链**。
 * 「只留命中项」会让搜索一个父节点时看不到它的孩子 —— 而在树里
 * 搜到父节点通常正是想展开看下面有什么。
 */
const visibleIds = computed<Set<string> | null>(() => {
  const matched = matchedIds.value;
  if (!matched) return null;

  const keep = new Set<string>();
  const markSubtree = (item: TreeItem): void => {
    keep.add(String(item.id));
    for (const child of item.children ?? []) markSubtree(child);
  };

  for (const e of flat.value) {
    if (!matched.has(String(e.item.id))) continue;
    markSubtree(e.item);
    let parent = e.parentId;
    while (parent !== null) {
      keep.add(String(parent));
      parent = parentOf.value.get(String(parent)) ?? null;
    }
  }
  return keep;
});

function matchedOf(item: TreeItem): boolean {
  return matchedIds.value?.has(String(item.id)) ?? false;
}

function visibleChildrenOf(item: TreeItem): TreeItem[] {
  const list = item.children ?? [];
  const visible = visibleIds.value;
  /* 聚合子级（cascadeOnly）：参与级联 / 三态 / 计数 / 过滤，但不渲染——
     本节点画成叶子（visibleChildrenOf 是 hasChildren 的唯一来源）。
     过滤命中子树时照常现形：搜到叶子通常正是要看到它。 */
  if (item.cascadeOnly) {
    if (!visible) return [];
    return list.filter((child) => visible.has(String(child.id)));
  }
  if (!visible) return list;
  return list.filter((child) => visible.has(String(child.id)));
}

/* 根层也要过一遍可见性。
   ⚠️ 这是浏览器实测抓出来的：搜索「后」时命中的只有「后端组」，
      但根层的「分公司」照样显示 —— 因为根列表直接把 items 传了下去，
      只对子级做了过滤。它的父链（空）已经被保留逻辑放过，于是
      「没命中、也不是谁的父级」的根节点漏了出来。
     凡是「过滤」都必须从根开始，不能只处理递归的那一半。 */
const visibleRootItems = computed<TreeItem[]>(() => {
  const visible = visibleIds.value;
  if (!visible) return props.items;
  return props.items.filter((item) => visible.has(String(item.id)));
});

/* 关键词变化：重算强制展开，并清掉过滤期间的手动收起 */
watch(
  pattern,
  () => {
    collapsedOverride.value = new Set();
    const matched = matchedIds.value;
    if (!matched) {
      forcedExpanded.value = new Set();
      return;
    }
    const forced = new Set<string>();
    for (const e of flat.value) {
      if (!matched.has(String(e.item.id))) continue;
      /* 命中的节点本身也要展开：它的子树是可见集合的一部分，
         不展开等于「搜到了但看不见」。 */
      if (e.item.children?.length) forced.add(String(e.item.id));
      let parent = e.parentId;
      while (parent !== null) {
        forced.add(String(parent));
        parent = parentOf.value.get(String(parent)) ?? null;
      }
    }
    forcedExpanded.value = forced;
  },
  { immediate: true },
);

/* 受控 checked 不需要额外 watcher：父级状态由 checkedOf 每次现算
   （见那里的注释），所以使用方直接改 checked 之后画面自然跟着对。
   ⚠️ 这里原本有一个 watcher 对受控值跑一遍 normalizeChecked 然后把
      结果丢掉 —— 那是「父级状态靠存储」那一版的遗留，删掉。 */

/* ---------- 展开 / 收起 ---------- */

function toggleExpand(item: TreeItem): void {
  if (props.disabled || item.disabled) return;
  if (!item.children?.length) return;
  /* 聚合子级平时不渲染，展开无从谈起；过滤期命中要现形，放行 */
  if (item.cascadeOnly && !matchedIds.value) return;

  const key = String(item.id);
  const willExpand = !expandedOf(item);

  /* 过滤期间：命中的父链被强制展开，用户的点击要能覆盖它 */
  if (forcedExpanded.value.has(key)) {
    const next = new Set(collapsedOverride.value);
    if (willExpand) next.delete(key);
    else next.add(key);
    collapsedOverride.value = next;
    emit("toggle", item, willExpand);
    return;
  }

  const set = new Set(expandedSet.value);
  if (willExpand) set.add(key);
  else set.delete(key);

  if (!isExpandedControlled.value) innerExpanded.value = set;
  emit("update:expanded", [...set].map((k) => byId.value.get(k)?.item.id ?? k));
  emit("toggle", item, willExpand);
}

/* ---------- roving tabindex ---------- */

const rootEl = ref<HTMLElement | null>(null);
const focusId = ref<string | null>(null);

/** 键盘可停靠的行：按 DOM 顺序展开的可见节点 */
const rows = computed<TreeItem[]>(() => {
  const out: TreeItem[] = [];
  const walk = (list: TreeItem[]): void => {
    for (const item of list) {
      out.push(item);
      if (expandedOf(item)) walk(visibleChildrenOf(item));
    }
  };
  walk(props.items);
  return out;
});

function focusedOf(item: TreeItem): boolean {
  if (focusId.value !== null) return String(item.id) === focusId.value;
  /* 还没人用过键盘时，第一行拿这个 Tab 停靠点 —— 整棵树一个 0，其余 -1 */
  return rows.value.length > 0 && String(rows.value[0]!.id) === String(item.id);
}

function setFocus(item: TreeItem): void {
  focusId.value = String(item.id);
}

async function moveFocusTo(item: TreeItem | undefined): Promise<void> {
  if (!item) return;
  focusId.value = String(item.id);
  await nextTick();
  const nodes = rootEl.value?.querySelectorAll<HTMLElement>('[role="treeitem"]');
  if (!nodes) return;
  for (const node of nodes) {
    if (node.dataset.treeId === String(item.id)) {
      node.focus();
      return;
    }
  }
}

function onKeydown(event: KeyboardEvent): void {
  const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[role="treeitem"]');
  const current = target?.dataset.treeId;
  if (!current) return;

  const list = rows.value;
  const index = list.findIndex((item) => String(item.id) === current);
  if (index === -1) return;
  const item = list[index]!;

  switch (event.key) {
    case "ArrowDown": {
      event.preventDefault();
      void moveFocusTo(list[index + 1]);
      return;
    }
    case "ArrowUp": {
      event.preventDefault();
      void moveFocusTo(list[index - 1]);
      return;
    }
    case "Home": {
      event.preventDefault();
      void moveFocusTo(list[0]);
      return;
    }
    case "End": {
      event.preventDefault();
      void moveFocusTo(list[list.length - 1]);
      return;
    }
    case "ArrowRight": {
      event.preventDefault();
      if (visibleChildrenOf(item).length === 0) return;
      if (!expandedOf(item)) {
        toggleExpand(item);
        return;
      }
      void moveFocusTo(visibleChildrenOf(item)[0]);
      return;
    }
    case "ArrowLeft": {
      event.preventDefault();
      if (expandedOf(item) && visibleChildrenOf(item).length > 0) {
        toggleExpand(item);
        return;
      }
      const parentId = parentOf.value.get(String(item.id));
      if (parentId === null || parentId === undefined) return;
      void moveFocusTo(byId.value.get(String(parentId))?.item);
      return;
    }
    case "Enter": {
      event.preventDefault();
      setFocus(item);
      selectItem(item);
      return;
    }
    case " ": {
      /* 有勾选框时 Space 是勾选，没勾选框时退回选中 ——
         两种模式下 Space 都「做这一行最主要的那件事」。 */
      event.preventDefault();
      setFocus(item);
      if (props.checkable) toggleCheck(item);
      else selectItem(item);
      return;
    }
    default:
  }
}

/* ---------- 对外方法 ---------- */

function expandAll(expanded = true): void {
  if (!expanded) {
    const empty = new Set<string>();
    if (!isExpandedControlled.value) innerExpanded.value = empty;
    emit("update:expanded", []);
    return;
  }
  const set = new Set<string>();
  for (const e of flat.value) {
    if (e.item.children?.length) set.add(String(e.item.id));
  }
  if (!isExpandedControlled.value) innerExpanded.value = set;
  emit("update:expanded", [...set].map((k) => byId.value.get(k)?.item.id ?? k));
}

function checkAll(checked = true): void {
  if (!props.checkable) return;
  const set = new Set<string>();
  if (checked) {
    /* 禁用节点连同其子树一起跳过 —— 与 toggleCheck 的 collectSubtree 同一口径。
       ⚠️ 曾经只跳过禁用节点自身、却继续走它的 children，结果「全选」把
          禁用分支下面的子节点也勾上了；那些节点在界面上点不动，用户
          只能看着它们保持勾选而无法取消。 */
    const walk = (list: TreeItem[]): void => {
      for (const item of list) {
        if (item.disabled) continue;
        set.add(String(item.id));
        walk(item.children ?? []);
      }
    };
    walk(props.items);
  }
  commitChecked(set);
}

provide<TreeContext>(TREE_KEY, {
  /* ⚠️ 不把 disabled 并进来。整树禁用时勾选框仍要渲染 ——
     「已归档的角色权限」这种只读场景的全部价值就是能看见勾了什么；
     藏掉方块等于把只读变成空白。禁用只让 toggleCheck 不生效
     （toggleCheck 自己判 props.disabled），不影响显示。 */
  checkable: computed(() => props.checkable),
  selectable: computed(() => props.selectable),
  disabled: computed(() => props.disabled),
  expandedOf,
  checkedOf,
  indeterminateOf,
  selectedOf,
  matchedOf,
  disabledOf: (item) => props.disabled || Boolean(item.disabled),
  focusedOf,
  visibleChildrenOf,
  toggleExpand,
  toggleCheck,
  selectItem,
  setFocus,
});

defineExpose({ expandAll, checkAll });

/* 受控值里出现新节点时要有个停靠点，否则整棵树 0 个 0-tabindex */
watch(
  rows,
  (list) => {
    if (focusId.value && !list.some((i) => String(i.id) === focusId.value)) {
      focusId.value = null;
    }
  },
  { flush: "post" },
);
</script>
