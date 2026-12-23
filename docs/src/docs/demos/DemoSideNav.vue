<template>
  <!-- full / mini：外面套一个固定高度的框，模拟后台内容区的左侧栏 -->
  <div v-if="variant !== 'hidden'" class="sndemo__frame">
    <UiSideNav
      :groups="items"
      :active-id="active"
      :mode="mode"
      :brand="hasBrandSlot ? undefined : '后台管理'"
      :default-icon="variant === 'mini' ? 'hexagon' : undefined"
      :show-mode-toggle="variant === 'full' || variant === 'mini' || variant === 'brand-compact' || variant === 'foot'"
      @update:mode="mode = $event"
      @navigate="active = $event.id"
    >
      <template v-if="variant === 'brand-slot'" #brand>
        <!-- 品牌区放的是用户自己的 logo 图（图形与名称一般已经做进一张图），
             不是「图标 + 文字」拼出来的。这张是横宽的一种：文字压在 400×56 里。
             .brand-logo 是示例自己的类（不是框架自带的），CSS 在组件页代码块里。 -->
        <img class="brand-logo" src="../../../demo/logo-demo.svg" alt="智汇云数据管理平台" />
      </template>

      <template v-if="variant === 'brand-text'" #brand>
        <!-- 传统形式：图形与名称是两个元素。图形是装饰（旁边已有文字），
             所以 alt 留空，避免读屏把品牌名念两遍。 -->
        <span class="brand-row">
          <img class="brand-mark" src="../../../demo/logo-mark.svg" alt="" />
          <span class="brand-name">智汇云数据管理平台</span>
        </span>
      </template>

      <!-- 两份素材：full 用横排字标，mini 换成方形图形。
           底部的形态按钮可以直接来回切，看两份素材各自在哪一态出现。
           ⚠️ 两个插槽各自独立判断，不共用 v-if / v-else 链 ——
              它们是两份互不替代的内容，不是同一个位置的两个分支。 -->
      <template v-if="variant === 'brand-compact'" #brand>
        <img class="brand-logo" src="../../../demo/logo-demo.svg" alt="智汇云数据管理平台" />
      </template>
      <template v-if="variant === 'brand-compact'" #brand-compact>
        <!-- 方形图形在 mini 下是唯一的品牌信息，alt 必须写名称 -->
        <img class="brand-compact" src="../../../demo/logo-mark.svg" alt="智汇云" />
      </template>

      <!-- 落款块演示（#foot）：与形态切换钮**共存**——这正是冲突解法的
           验收件：钮在上、落款垫底，间距由钮的自带 padding 兜底（8px），
           两条内容之间不加线。.brand-foot 是示例自己的类（不是框架
           自带的），CSS 在 docs/demo/components.css，组件页代码块里
           有一份同款（mask 路径按使用方自己的素材写）。 -->
      <template v-if="variant === 'foot'" #foot>
        <a
          class="brand-foot"
          href="https://example.com"
          target="_blank"
          rel="noopener noreferrer"
          title="示例平台 v1.0.0"
        >
          <span class="side-nav__foot-mark brand-foot__mark" aria-hidden="true"></span>
          <span class="brand-foot__col">
            <span class="brand-foot__text">示例平台</span>
            <span class="brand-foot__ver">v1.0.0</span>
          </span>
        </a>
      </template>
    </UiSideNav>
  </div>

  <!-- hidden：唤出按钮在使用方手里，放在侧栏之外。
       ⚠️ 按钮要同时管「显示」与「收起」两个方向，不能在展开后隐藏 ——
          那样点击一次就再也回不去，演示无法重复体验。
          组件内部的形态按钮管不到 hidden（它随侧栏一起消失），
          这个方向必须由外部入口负责。 -->
  <div v-else class="sndemo__frame sndemo__frame--hidden">
    <button
      class="btn btn--outline btn--sm sndemo__reveal"
      type="button"
      @click="mode = mode === 'hidden' ? 'full' : 'hidden'"
    >
      {{ mode === "hidden" ? "显示导航" : "收起导航" }}
    </button>
    <UiSideNav
      :groups="items"
      :active-id="active"
      :mode="mode"
      brand="后台管理"
      @navigate="active = $event.id"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { UiSideNav } from "@/vue";
import type { SideNavGroup, SideNavMode } from "@/vue";

/* ============================================================
   UiSideNav 演示岛
   ------------------------------------------------------------
   六个变体，每个对应组件页里的一种形态：

     full        默认形态（图标 + 文字 + 角标，子级内联展开）
     mini        只剩图标，子级在点击弹出的浮层里
     hidden      宽度 0 + 使用方自己的唤出按钮
     brand-slot     #brand 插槽：整张横宽 logo 图（图形 + 全称做在一起）
     brand-text     #brand 插槽：图形与名称是两个元素（传统形式）
     brand-compact  两份素材：#brand 给 full、#brand-compact 给 mini
     states      角标 / 禁用 / 链接项 / 三级缩进

   ⚠️ 演示里不放说明文字：说明属于组件页正文，放进演示区会让人
      分不清代码块对应哪一部分。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    variant?:
      | "full"
      | "mini"
      | "hidden"
      | "brand-slot"
      | "brand-text"
      | "brand-compact"
      | "foot"
      | "states";
  }>(),
  { variant: "full" },
);

/* 每个形态的演示直接停在它要展示的状态上 —— 读者不该先自己点两下
   才看到 mini / hidden 长什么样。
   states 的当前项故意放在第三层：祖先链会自动展开，三级缩进才看得到。 */
const initialMode: SideNavMode =
  props.variant === "mini" ? "mini" : props.variant === "hidden" ? "hidden" : "full";

/* 这三个变体自己接管品牌区，不再传 brand 字符串 */
const hasBrandSlot = computed(() =>
  ["brand-slot", "brand-text", "brand-compact"].includes(props.variant),
);

const mode = ref<SideNavMode>(initialMode);
const active = ref(props.variant === "states" ? "product-list" : "orders");

/* 默认形态与三态演示共用的一份数据 */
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

/* mini 演示独立一份数据：多一个没配图标的分组，
   用来展示 defaultIcon 兜底。 */
const miniGroups: SideNavGroup[] = [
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

/* states 演示专用：一条禁用项、一条链接项、三层缩进 */
const stateGroups: SideNavGroup[] = [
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

const items = computed(() => {
  if (props.variant === "states") return stateGroups;
  if (props.variant === "mini") return miniGroups;
  return groups;
});
</script>
