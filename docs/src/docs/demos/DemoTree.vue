<template>
  <!-- 权限树：勾选 + 级联 + 半选 + 禁用。
       这是后台里最常要手写、又最容易写错 a11y 的那一个。 -->
  <div v-if="variant === 'permission'" class="treedemo">
    <UiTree
      v-model:checked="checkedPermissions"
      :items="permissionTree"
      label="角色权限"
      checkable
      hint="勾上父级会同时勾上它下面所有可授予的权限。"
      :default-expanded="['order', 'order-view']"
    />
    <p class="sub">
      已授予 {{ checkedPermissions.length }} 项：
      <span class="treedemo__code">{{ checkedPermissions.join("、") || "（无）" }}</span>
    </p>
  </div>

  <!-- 组织架构：过滤 + 行选中 + #node 里放人数。
       组织树按名字找人，搜索是必须的。 -->
  <div v-else-if="variant === 'org'" class="treedemo">
    <div class="treedemo__search">
      <UiInput v-model="keyword" placeholder="搜索部门或成员" size="sm">
        <template #prefix>
          <UiIcon name="search" :size="16" aria-hidden="true" />
        </template>
      </UiInput>
    </div>
    <UiTree
      :items="orgTree"
      :filter="matchOrg"
      :pattern="keyword"
      label="组织架构"
      v-model:selected="selectedMember"
      :default-expanded="['tech']"
      @select="onOrgSelect"
    >
      <template #node="{ item, depth, hasChildren }">
        <UiIcon
          :name="hasChildren ? (depth === 0 ? 'building' : 'users') : 'user'"
          :size="16"
          class="tree__icon"
        />
        <span class="tree__label">{{ item.label }}</span>
        <span v-if="headcountOf(item.id)" class="treedemo__meta">
          {{ headcountOf(item.id) }} 人
        </span>
      </template>
    </UiTree>
    <p class="sub">
      {{ chosenLabel }}
    </p>
  </div>

  <!-- 分类树：行内按钮改结构（不拖拽）。
       上移 / 下移 / 展开都用 #node 插槽里的图标按钮 ——
       触摸、键盘、读屏都能用，规则在你自己的 handler 里。 -->
  <div v-else-if="variant === 'category'" class="treedemo">
    <UiTree
      :items="categoryTree"
      label="商品分类"
      :default-expanded="['digital']"
      v-model:selected="selectedCategory"
    >
      <template #node="{ item, index, hasChildren, toggleExpand }">
        <UiIcon
          :name="hasChildren ? 'folder' : 'tag'"
          :size="16"
          class="tree__icon"
        />
        <span class="tree__label">{{ item.label }}</span>
        <span class="treedemo__actions">
          <UiIconButton
            icon="arrow-up"
            label="上移"
            size="sm"
            :disabled="index === 0"
            @click="move(item.id, -1)"
          />
          <UiIconButton
            icon="arrow-down"
            label="下移"
            size="sm"
            @click="move(item.id, 1)"
          />
          <UiIconButton
            v-if="hasChildren"
            icon="chevron-down"
            label="展开 / 收起"
            size="sm"
            @click="toggleExpand()"
          />
        </span>
      </template>
    </UiTree>
    <p class="sub">
      选中的分类：{{ selectedCategory ?? "（无）" }}。顺序改了之后展开与选中都还在 ——
      组件只按 id 记状态，不缓存节点对象。
    </p>
  </div>

  <!-- 单选：只做选中，不勾选。分类树之外最常见的形态（选部门）。 -->
  <div v-else-if="variant === 'select'" class="treedemo">
    <UiTree
      v-model:selected="selectedDept"
      :items="deptTree"
      label="所属部门"
      :default-expanded="['hq']"
      hint="单选。Enter 与点击都能选中。"
    />
    <p class="sub">已选：{{ selectedDept ?? "（未选）" }}</p>
  </div>

  <!-- 禁用：整树只读（审批已结束、历史快照这类） -->
  <div v-else-if="variant === 'disabled'" class="treedemo">
    <UiTree
      :items="permissionTree"
      v-model:checked="readonlyChecked"
      label="已归档的角色权限"
      checkable
      disabled
      hint="归档后不可修改。"
      :default-expanded="['order']"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiTree, UiIcon, UiIconButton, UiInput } from "@/vue";
import type { TreeItem, TreeKey } from "@/vue";

/* ============================================================
   树形结构的演示岛
   ------------------------------------------------------------
   三个真实场景各一个（权限 / 组织 / 分类）+ 两个基础形态。
   ⚠️ 每个演示都必须「自己能点、点开有内容」：
      · 权限树默认已展开两层，一进来就能看到级联
      · 组织树默认展开技术部，搜索框有初始值
      · 分类树默认选中数字产品
   ============================================================ */

const props = defineProps<{ variant: string }>();

/* ---------- 权限树 ---------- */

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
      /* 「删除订单」不可授予 —— 任何角色都不能删 */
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
const readonlyChecked = ref<TreeKey[]>(["order-view", "order-view-list", "order-view-detail", "order-export"]);

/* ---------- 组织架构：过滤 + 选中 ---------- */

interface OrgNode extends TreeItem {
  count?: number;
}

const orgTree: OrgNode[] = [
  {
    id: "hq",
    label: "总部",
    count: 128,
    children: [
      {
        id: "tech",
        label: "技术部",
        count: 56,
        children: [
          { id: "fe", label: "前端组", count: 18 },
          { id: "be", label: "后端组", count: 24 },
          { id: "qa", label: "测试组", count: 14 },
        ],
      },
      {
        id: "product",
        label: "产品部",
        count: 32,
        children: [
          { id: "pm", label: "产品一组", count: 16 },
          { id: "design", label: "设计组", count: 16 },
        ],
      },
      { id: "ops", label: "运营部", count: 40 },
    ],
  },
  { id: "branch", label: "分公司", count: 88 },
];

const keyword = ref("");
const selectedMember = ref<TreeKey | null>("tech");
const chosenLabel = ref("已选：技术部");

/* ⚠️ filter 的判定交给组件，关键词由这里闭包带进去 ——
   组件不持有关键词，也就不需要一个 `filterMethod(keyword, node)` 式签名。 */
function matchOrg(item: TreeItem): boolean {
  const key = keyword.value.trim().toLowerCase();
  if (!key) return true;
  return item.label.toLowerCase().includes(key);
}

function headcountOf(id: TreeKey): number {
  const find = (list: OrgNode[]): OrgNode | undefined => {
    for (const node of list) {
      if (node.id === id) return node;
      const hit = find((node.children as OrgNode[] | undefined) ?? []);
      if (hit) return hit;
    }
    return undefined;
  };
  return find(orgTree)?.count ?? 0;
}

function onOrgSelect(item: TreeItem): void {
  chosenLabel.value = `已选：${item.label}`;
}

/* ---------- 分类树：行内按钮改结构 ---------- */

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

/** 在兄弟列表里换位置。
    ⚠️ 换完之后 v-model 里的展开 / 选中都不受影响 —— 组件按 id 记状态，
       不缓存节点对象。分类树的「上移 / 下移」正是这条的实战场景。 */
function move(id: TreeKey, delta: number): void {
  const { list, index } = siblingsOf(id);
  const next = index + delta;
  if (index === -1 || next < 0 || next >= list.length) return;
  const copy = [...list];
  const [moved] = copy.splice(index, 1);
  copy.splice(next, 0, moved!);
  list.splice(0, list.length, ...copy);
}

/* ---------- 单选 ---------- */

const deptTree: TreeItem[] = [
  {
    id: "hq",
    label: "总部",
    children: [
      { id: "tech", label: "技术部" },
      { id: "product", label: "产品部" },
    ],
  },
  { id: "branch", label: "分公司" },
];

const selectedDept = ref<TreeKey | null>("tech");
</script>

<style scoped>
.treedemo {
  width: 100%;
}

.treedemo__search {
  margin-bottom: var(--space-3);
}

.treedemo__code {
  font-family: var(--font-mono);
  font-size: var(--fs-sm);
  color: var(--text-secondary);
}

/* 组织树里的「N 人」：右侧、次要色、等宽数字 —— 一列数字要能上下对齐 */
.treedemo__meta {
  margin-left: auto;
  font-size: var(--fs-sm);
  font-variant-numeric: tabular-nums;
  color: var(--text-secondary);
}

/* 行内操作按钮：平时淡出，悬停 / 聚焦时出现。
   ⚠️ 不能常显 —— 分类树里有十几行，每行四个按钮会把树淹没。
      但必须保留 :focus-within：只靠 hover 的话键盘用户永远看不到。 */
.treedemo__actions {
  margin-left: auto;
  display: inline-flex;
  gap: 2px;
  opacity: 0;
  transition: opacity var(--motion-color);
}

.treedemo :deep(.tree__row:hover) .treedemo__actions,
.treedemo :deep(.tree__row:focus-within) .treedemo__actions {
  opacity: 1;
}

@media (hover: none) {
  /* 触摸设备没有 hover，按钮常显 —— 否则永远点不到 */
  .treedemo__actions { opacity: 1; }
}
</style>
