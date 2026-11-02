<template>
  <!-- 提示文字放在触发器上方：浮层自己的触发器就是页面上那个按钮，
       再另加一个「打开」按钮会和它抢同一个 open 状态，出现两个入口。 -->
  <p v-if="hintText" class="mdemo__hint pdemo__hint">{{ hintText }}</p>

  <!-- ① 菜单：items 数据驱动。图标列自动对齐、禁用项不可点、链接项是真链接 -->
  <UiPopover
    v-if="variant === 'menu'"
    :items="MENU"
    placement="bottom-start"
    :offset="6"
    v-model="open"
    @select="onSelect"
  >
    <template #trigger><span class="btn btn--outline">更多操作</span></template>
  </UiPopover>

  <!-- ② 带图标与不带图标混排：标签左边缘对齐，靠组件统一留图标位 -->
  <UiPopover
    v-else-if="variant === 'icons'"
    :items="ICON_MENU"
    placement="bottom-start"
    :offset="6"
    v-model="open"
  >
    <template #trigger><span class="btn btn--outline">图标对齐</span></template>
  </UiPopover>

  <!-- ③ 12 种方向 × 对齐。每个都关掉 flip，否则放不下会自动翻，
       演示的就不是「指定方向」而是「首选方向」了。 -->
  <div v-else-if="variant === 'placement'" class="pdemo__placements">
    <UiPopover
      v-for="p in PLACEMENTS"
      :key="p"
      :items="PLACEMENT_MENU"
      :placement="p as never"
      :flip="false"
      :offset="10"
    >
      <template #trigger><span class="btn btn--outline btn--sm">{{ p }}</span></template>
    </UiPopover>
  </div>

  <!-- ④ 触发器不是按钮：内容里已经有自己的按钮（移除标签），
       外层再套 button 就是非法的嵌套按钮 -->
  <UiPopover
    v-else-if="variant === 'trigger-div'"
    as="div"
    :items="MULTI_MENU"
    placement="bottom-start"
    :offset="6"
    v-model="open"
  >
    <template #trigger>
      <span class="pdemo__trigger-box">
        <span v-for="tag in tags" :key="tag" class="tag tag--brand">
          {{ tag }}
          <button
            type="button"
            class="tag__remove"
            :aria-label="`移除 ${tag}`"
            @click.stop="removeTag(tag)"
          >×</button>
        </span>
        <span v-if="tags.length === 0" class="select-trigger__placeholder">请选择分类</span>
      </span>
    </template>
  </UiPopover>

  <!-- ⑤ 链接触发器：导航项的常见形态 -->
  <UiPopover
    v-else-if="variant === 'trigger-link'"
    as="div"
    :items="NAV_MENU"
    placement="bottom-start"
    :offset="6"
    v-model="open"
  >
    <template #trigger>
      <span class="pdemo__link">产品 <UiIcon name="chevron-down" :size="16" /></span>
    </template>
  </UiPopover>

  <!-- ⑥ 危险项与分隔线 -->
  <UiPopover
    v-else-if="variant === 'danger'"
    :items="DANGER_MENU"
    placement="bottom-start"
    :offset="6"
    v-model="open"
  >
    <template #trigger><span class="btn btn--outline">记录操作</span></template>
  </UiPopover>

  <!-- ⑦ 菜单项插槽：图标列仍由组件留位，只替换图标之后那一块。
       两行内容（名称 + 价格）靠 #item-<key> 实现 -->
  <UiPopover
    v-else-if="variant === 'item-slot'"
    :items="PLAN_MENU"
    placement="bottom-start"
    :offset="6"
    v-model="open"
  >
    <template #trigger><span class="btn btn--outline">选择套餐</span></template>
    <template #item-pro="{ item }">
      <span class="pdemo__two-line">
        <b>{{ item.label }}</b>
        <small>¥ 299 / 月 · 最多 20 人</small>
      </span>
    </template>
  </UiPopover>

  <!-- ⑧ 默认插槽面板：不给 items，内容完全自己写。
       带表单的浮层加 role="dialog"，焦点会交给第一个输入框，
       方向键也不会被菜单导航接管 -->
  <UiPopover
    v-else-if="variant === 'panel'"
    role="dialog"
    placement="bottom-start"
    :offset="8"
    v-model="open"
  >
    <template #trigger><span class="btn btn--outline">筛选</span></template>
    <div class="pdemo__panel">
      <UiInput v-model="keyword" label="关键词" placeholder="订单号或客户" clearable />
      <UiSelect v-model="status" label="状态" :options="STATUS_OPTIONS" placeholder="不限" />
      <div class="pdemo__panel-actions">
        <button class="btn btn--text btn--sm" type="button" @click="resetFilter">重置</button>
        <button class="btn btn--primary btn--sm" type="button" @click="open = false">应用</button>
      </div>
    </div>
  </UiPopover>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { UiIcon, UiInput, UiPopover, UiSelect, type PopoverEntry } from "@/vue";

/* ============================================================
   UiPopover 演示岛
   ------------------------------------------------------------
   每种形式一个岛，与组件页的代码块一一对应：

     menu          数据驱动菜单（图标 / 禁用 / 链接 / 分隔线）
     icons         有图标与无图标混排 —— 对齐是组件保证的
     placement     方向 × 对齐，共 12 种
     trigger-div   触发器换成 div（内容里有自己的按钮）
     trigger-link  触发器是链接形态
     danger        危险项与分隔线
     item-slot     #item-<key>：菜单项换成两行内容
     panel         默认插槽：任意内容（带表单）

   ⚠️ 演示类用 pdemo__ 前缀，避开 .popover / .dropdown__* ——
      docs/demo/*.css 不在 @layer 里，同名会压过组件样式。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    variant?:
      | "menu"
      | "icons"
      | "placement"
      | "trigger-div"
      | "trigger-link"
      | "danger"
      | "item-slot"
      | "panel";
  }>(),
  { variant: "menu" },
);

const open = ref(false);
const lastPicked = ref("");

/* ---------- 菜单数据 ---------- */
const MENU: PopoverEntry[] = [
  { key: "edit", label: "编辑", icon: "pencil" },
  { key: "duplicate", label: "复制一份", icon: "copy" },
  { key: "export", label: "导出为 CSV", icon: "download", disabled: true },
  { type: "divider" },
  { key: "docs", label: "查看文档", icon: "external-link", href: "#" },
  { key: "delete", label: "删除", icon: "trash", danger: true },
];

/* 前两项有图标、后两项没有 —— 标签左边缘仍然对齐 */
const ICON_MENU: PopoverEntry[] = [
  { key: "a", label: "带图标的第一项", icon: "star" },
  { key: "b", label: "带图标的第二项", icon: "heart" },
  { key: "c", label: "没有图标的一项" },
  { key: "d", label: "也没有图标的一项" },
];

/* 四个方向 × 三种对齐，共 12 种。center 是「不带后缀」的写法，
   不写 bottom-center —— 官方值就是 bottom。 */
const PLACEMENTS = [
  "bottom-start", "bottom", "bottom-end",
  "top-start", "top", "top-end",
  "right-start", "right", "right-end",
  "left-start", "left", "left-end",
];

const PLACEMENT_MENU: PopoverEntry[] = [
  { key: "1", label: "菜单项一", icon: "check" },
  { key: "2", label: "菜单项二", icon: "copy" },
  { key: "3", label: "菜单项三" },
];

const MULTI_MENU: PopoverEntry[] = [
  { key: "front", label: "前端", icon: "code" },
  { key: "back", label: "后端", icon: "server" },
  { key: "design", label: "设计", icon: "palette" },
];

const NAV_MENU: PopoverEntry[] = [
  { key: "all", label: "全部产品", href: "#" },
  { key: "new", label: "新品上市", href: "#" },
  { type: "divider" },
  { key: "pricing", label: "价格说明", href: "#" },
];

const DANGER_MENU: PopoverEntry[] = [
  { key: "rename", label: "重命名", icon: "pencil" },
  { key: "duplicate", label: "复制", icon: "copy" },
  { type: "divider" },
  { key: "archive", label: "归档", icon: "archive" },
  { key: "delete", label: "删除这条记录", icon: "trash", danger: true },
];

/* #item-<key> 只替换「图标之后」那一块，图标列仍由组件留位 */
const PLAN_MENU: PopoverEntry[] = [
  { key: "pro", label: "专业版", icon: "star" },
  { key: "team", label: "团队版", icon: "users" },
  { key: "enterprise", label: "企业版", icon: "building" },
];

/* ---------- 默认插槽面板 ---------- */
const keyword = ref("");
const status = ref("");

const STATUS_OPTIONS = [
  { value: "pending", label: "待付款" },
  { value: "shipped", label: "待发货" },
  { value: "done", label: "已完成" },
];

function resetFilter(): void {
  keyword.value = "";
  status.value = "";
}

/* ---------- 交互 ---------- */
const tags = ref<string[]>(["前端"]);

function removeTag(tag: string): void {
  tags.value = tags.value.filter((t) => t !== tag);
}

function onSelect(key: string): void {
  const item = MENU.find((entry) => "key" in entry && entry.key === key);
  lastPicked.value = item && "label" in item ? item.label : key;
}

const hintText = computed(() => {
  const map: Record<string, string> = {
    menu: "禁用项不可点、危险项红字、链接项是真链接",
    icons: "前两项有图标、后两项没有，标签仍对齐",
    placement: "方向 × 对齐，共 12 种组合",
    "trigger-div": "触发器是 div，里面的 × 是真按钮",
    "trigger-link": "链接形态的触发器",
    danger: "危险项与分隔线",
    "item-slot": "菜单项换成两行内容，图标列仍对齐",
    panel: "默认插槽：带表单的筛选面板",
  };
  return map[props.variant] ?? "";
});
</script>
