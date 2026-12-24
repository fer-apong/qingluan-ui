<template>
  <!-- 触发按钮：面板是浮层，不点开页面上什么都没有。
       ⌘K / Ctrl+K 全局键由应用接线（见组件页 ⑤ 边界），演示从点按钮开始 -->
  <div class="cdemo__row cdemo__row--inline">
    <button class="btn btn--primary" type="button" @click="open = true">
      打开命令面板
    </button>
    <span v-if="hintText" class="mdemo__hint">{{ hintText }}</span>
  </div>

  <p v-if="picked" class="mdemo__hint">
    已选：{{ picked }} —— 组件只报告 select 并自动关面板；真实应用在这里接
    router.push 或执行动作，演示只回显
  </p>

  <!-- ① 导航组：页面跳转。colors 是「你就在这一页」（current 置灰），
       audit 无权限（disabled 置灰）—— 键盘导航两者都跳过 -->
  <UiCommandPalette
    v-if="variant === 'nav'"
    v-model:open="open"
    :groups="NAV_GROUPS"
    @select="onSelect"
  />

  <!-- ② 动作组：组就是数据，与页面组没有结构差别；
       选中之后的动作完全由调用方决定，组件只报告选择 -->
  <UiCommandPalette
    v-else-if="variant === 'actions'"
    v-model:open="open"
    :groups="ACTION_GROUPS"
    @select="onSelect"
  />
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiCommandPalette, type CommandPaletteGroup, type CommandPaletteItem } from "@/vue";

/* ============================================================
   UiCommandPalette 演示岛（按形式拆开）
   ------------------------------------------------------------
   组件页里每种形式配一段可复制代码，演示一形式一个岛。
   数据源是写死的示例组；真实消费方（admin）从路由表 meta 派生，
   不手抄第二份页面清单。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    variant?: "nav" | "actions";
  }>(),
  { variant: "nav" },
);

const open = ref(false);
const picked = ref("");

const NAV_GROUPS: CommandPaletteGroup[] = [
  {
    id: "pages",
    label: "页面",
    items: [
      { id: "home", label: "开始使用", icon: "home" },
      { id: "colors", label: "颜色", icon: "palette", current: true },
      { id: "audit", label: "审计（无权限示例）", icon: "shield", disabled: true },
      { id: "components", label: "组件", icon: "box" },
      { id: "classes", label: "类名速查", icon: "list-search" },
    ],
  },
];

const ACTION_GROUPS: CommandPaletteGroup[] = [
  {
    id: "theme",
    label: "主题",
    items: [
      { id: "theme-light", label: "浅色主题", icon: "sun", keywords: "light" },
      { id: "theme-dark", label: "深色主题", icon: "moon", keywords: "dark" },
      { id: "theme-system", label: "跟随系统", icon: "monitor", keywords: "system auto" },
    ],
  },
  {
    id: "links",
    label: "链接",
    items: [
      { id: "repo", label: "打开 GitHub 仓库", icon: "brand-github" },
      { id: "docs", label: "查看文档站", icon: "book" },
    ],
  },
];

function onSelect(item: CommandPaletteItem): void {
  /* 演示只回显。真实应用在这里接线：router.push(item.id)、执行动作等
     —— 组件只报告选择，去哪 / 做什么全归调用方（见组件页 ②）。 */
  picked.value = item.label;
}

const hintText = (() => {
  const map: Record<string, string> = {
    nav: "「颜色」是当前页、「审计」无权限 —— 置灰项点击与 Enter 都落空（设计如此），键盘导航跳过",
    actions: "选中的处理由调用方决定 —— 这里只回显",
  };
  return map[props.variant] ?? "";
})();
</script>
