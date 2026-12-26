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
  /** 英文模式下的导航文字（站点语言切换用，见 site-i18n.ts）。缺省回退 label。 */
  labelEn?: string;
  /** 侧栏图标（Tabler 名）。页脚不用它。 */
  icon?: string;
}

/** 包版本与规范定稿日期。改版时只改这一处。⚠️ 必须带 `v` 前缀——
   check-version.mjs 用 /v(\d+\.\d+\.\d+)/ 提取比对，裸值会判不一致；
   消费点（DocsSidebar title/ver）直接引用、**不得再加 v**，否则
   渲染「vv3.15.1」（2026-12-23 走查实锤）。 */
export const VERSION = "v3.19.5 · 2026-12-25";

/** 总览即「开始使用」—— 定位、环境、接入、分发都在这一页。 */
export const HOME: NavLink = {
  file: "index.html",
  label: "开始使用",
  labelEn: "Getting started",
};

/** 页头导航，顺序与侧栏一致 */
export const NAV_LINKS: NavLink[] = [
  { ...HOME, icon: "home" },
  { file: "colors.html", label: "颜色", labelEn: "Colors", icon: "palette" },
  { file: "layout.html", label: "布局", labelEn: "Layout", icon: "layout-grid" },
  { file: "spacing.html", label: "间距与节奏", labelEn: "Spacing & rhythm", icon: "ruler" },
  { file: "typography.html", label: "字体", labelEn: "Fonts", icon: "cursor-text" },
  { file: "typesetting.html", label: "排版", labelEn: "Typography", icon: "notes" },
  { file: "surfaces.html", label: "表面", labelEn: "Surfaces", icon: "square" },
  { file: "icons.html", label: "图标", labelEn: "Icons", icon: "star" },
  { file: "charts.html", label: "图表", labelEn: "Charts", icon: "chart-bar" },
  { file: "theme.html", label: "主题", labelEn: "Theme", icon: "sun-high" },
  { file: "dark.html", label: "深色", labelEn: "Dark mode", icon: "moon" },
  { file: "form.html", label: "表单", labelEn: "Forms", icon: "file-text" },
  { file: "components.html", label: "组件", labelEn: "Components", icon: "box" },
  { file: "icon-picker.html", label: "图标选择器", labelEn: "Icon picker", icon: "select" },
  { file: "classes.html", label: "类名速查", labelEn: "Classes", icon: "list-search" },
  { file: "blocks.html", label: "总览", labelEn: "Blocks", icon: "stack" },
  { file: "block-form.html", label: "表单页", labelEn: "Form page", icon: "clipboard-list" },
  { file: "block-login.html", label: "登录页", labelEn: "Login page", icon: "login" },
  { file: "block-list.html", label: "列表页", labelEn: "List page", icon: "list" },
  { file: "block-detail.html", label: "详情页", labelEn: "Detail page", icon: "id" },
  { file: "block-shell.html", label: "后台外壳", labelEn: "Admin shell", icon: "layout-sidebar" },
  { file: "block-hero.html", label: "官网首屏", labelEn: "Landing hero", icon: "trending-up" },
  { file: "i18n.html", label: "语言包", labelEn: "i18n", icon: "language" },
  { file: "images.html", label: "图片", labelEn: "Images", icon: "photo" },
  { file: "pages.html", label: "页面形态", labelEn: "Page patterns", icon: "dashboard" },
  { file: "patterns.html", label: "注意事项", labelEn: "Pitfalls", icon: "alert-triangle" },
];
