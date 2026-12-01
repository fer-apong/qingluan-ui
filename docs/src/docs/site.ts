/* ============================================================
   规范站 · 导航与页脚的数据源
   ─────────────────────────────────────────────────────────
   页头、页脚、版本号都从这里读，避免「改一处漏一处」。

   头部导航顺序 = 侧栏一级项顺序：
     入门 → 基础 → 体系 → 组件 → 指南
   页脚分组用同一套依据。

   ⚠️ 新增页面时只改这里 + docs/vite.config.ts 的 PAGES。
   ============================================================ */

export interface NavLink {
  file: string;
  label: string;
  /** 侧栏图标（Tabler 名）。页脚不用它。 */
  icon?: string;
}

/** 包版本与规范定稿日期。改版时只改这一处。 */
export const VERSION = "v3.8.4 · 2026-12-01";

/** 总览即「开始使用」—— 定位、环境、接入、分发都在这一页。 */
export const HOME: NavLink = { file: "index.html", label: "开始使用" };

/** 页头导航，顺序与侧栏一致 */
export const NAV_LINKS: NavLink[] = [
  { ...HOME, icon: "home" },
  { file: "colors.html", label: "颜色", icon: "palette" },
  { file: "layout.html", label: "布局", icon: "layout-grid" },
  { file: "typography.html", label: "字体", icon: "cursor-text" },
  { file: "typesetting.html", label: "排版", icon: "notes" },
  { file: "surfaces.html", label: "表面", icon: "square" },
  { file: "icons.html", label: "图标", icon: "star" },
  { file: "charts.html", label: "图表", icon: "chart-bar" },
  { file: "theme.html", label: "主题", icon: "sun-high" },
  { file: "dark.html", label: "深色", icon: "moon" },
  { file: "form.html", label: "表单", icon: "file-text" },
  { file: "components.html", label: "组件", icon: "box" },
  { file: "icon-picker.html", label: "图标选择器", icon: "select" },
  { file: "classes.html", label: "类名速查", icon: "list-search" },
  { file: "blocks.html", label: "总览", icon: "stack" },
  { file: "block-form.html", label: "表单页", icon: "clipboard-list" },
  { file: "block-login.html", label: "登录页", icon: "login" },
  { file: "block-list.html", label: "列表页", icon: "list" },
  { file: "block-detail.html", label: "详情页", icon: "id" },
  { file: "block-shell.html", label: "后台外壳", icon: "layout-sidebar" },
  { file: "block-hero.html", label: "官网首屏", icon: "trending-up" },
  { file: "i18n.html", label: "语言包", icon: "language" },
  { file: "images.html", label: "图片", icon: "photo" },
  { file: "pages.html", label: "页面形态", icon: "dashboard" },
  { file: "patterns.html", label: "注意事项", icon: "alert-triangle" },
];
