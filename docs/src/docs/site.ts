/* ============================================================
   规范站 · 导航与页脚的数据源
   ─────────────────────────────────────────────────────────
   页头、页脚、版本号都从这里读，避免「改一处漏一处」。

   头部导航顺序 = 首页卡片编号顺序：
     基础 → 体系 → 组件 → 指南
   页脚分组用同一套依据，只是把「入口类」页面单列一栏。

   ⚠️ 新增页面时只改这里 + docs/vite.config.ts 的 PAGES。
   ============================================================ */

export interface NavLink {
  file: string;
  label: string;
  /** 侧栏图标（Tabler 名）。页脚不用它。 */
  icon?: string;
}

export interface FooterGroup {
  title: string;
  links: NavLink[];
}

/** 包版本与规范定稿日期。改版时只改这一处。 */
export const VERSION = "v2.0.0 · 2026-10-26";

export const HOME: NavLink = { file: "index.html", label: "总览" };

/** 页头导航，顺序与首页卡片编号一致 */
export const NAV_LINKS: NavLink[] = [
  { ...HOME, icon: "home" },
  { file: "quick-start.html", label: "快速开始", icon: "player-play" },
  { file: "colors.html", label: "颜色", icon: "palette" },
  { file: "layout.html", label: "布局", icon: "layout-grid" },
  { file: "typography.html", label: "字体", icon: "cursor-text" },
  { file: "surfaces.html", label: "表面", icon: "square" },
  { file: "icons.html", label: "图标", icon: "star" },
  { file: "theme.html", label: "主题", icon: "sun-high" },
  { file: "dark.html", label: "深色", icon: "moon" },
  { file: "form.html", label: "表单", icon: "file-text" },
  { file: "components.html", label: "组件", icon: "box" },
  { file: "classes.html", label: "类名速查", icon: "list-search" },
  { file: "images.html", label: "图片", icon: "photo" },
  { file: "patterns.html", label: "实现", icon: "terminal" },
  { file: "download.html", label: "下载", icon: "download" },
];

/** 页脚导航，按「读这一页时你在解决什么问题」分组。
 *
 * 标签一律用页头导航的短名，不要用页面标题的全称：
 * 页脚在窄屏下靠内容宽并排，5 字标签（表单与交互、下载与授权）
 * 会把一栏撑到 70px，整行排不下就折行，折行后文字还会在自己栏内
 * 再换一行，几栏高度参差。
 */
export const FOOTER_GROUPS: FooterGroup[] = [
  {
    title: "基础",
    links: [
      { file: "colors.html", label: "颜色" },
      { file: "layout.html", label: "布局" },
      { file: "typography.html", label: "字体" },
      { file: "surfaces.html", label: "表面" },
      { file: "icons.html", label: "图标" },
    ],
  },
  {
    title: "体系",
    links: [
      { file: "theme.html", label: "主题" },
      { file: "dark.html", label: "深色" },
    ],
  },
  {
    /* 组内两个链接用「表单 / 组件契约」而不是页面标题的全称：
       标题「表单与交互」「组件契约」在窄屏会把这一栏撑到 70px。
       这里保留「契约」二字，避免组名「组件」和链接名完全重复。 */
    title: "组件",
    links: [
      { file: "form.html", label: "表单" },
      { file: "components.html", label: "组件契约" },
      { file: "classes.html", label: "类名速查" },
    ],
  },
  {
    title: "指南",
    links: [
      { file: "images.html", label: "图片" },
      { file: "patterns.html", label: "实现" },
    ],
  },
  {
    title: "入口",
    links: [
      { file: "quick-start.html", label: "快速开始" },
      { file: "download.html", label: "下载" },
    ],
  },
];
