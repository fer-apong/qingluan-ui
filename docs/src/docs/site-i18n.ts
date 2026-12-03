import { getUiLocale, useUiLocale, type UiLocaleName } from "@/vue";

/* ============================================================
   文档站壳文案（站点自己的字符串，不进组件语言包）
   ------------------------------------------------------------
   组件内置文案走 src/vue/i18n 的语言包；这里是文档站壳（侧栏、
   工具条、页脚、页内目录、复制按钮）自己的字符串。两份字典共用
   同一个语言状态源（i18n 的模块级 globalLocale）：工具条切语言时
   setUiLocale() 一处调用，组件文案与站点文案一起换 —— 不会出现
   「界面英文、组件中文」的拼盘。

   键名约定：
     brand.*    品牌区（侧栏顶部）
     nav.*      外壳导航
     group.*    侧栏六个分组（DocsSidebar 的 GROUPS id）
     cat.*      组件页五个分类（component-nav.ts 的 group id）
     copy.*     代码块复制按钮（main.ts）
     toc.*      页内目录（DocsToc）
     footer.*   页脚（DocsFooter）
     loading.*  切页骨架（DocsLoading）

   ⚠️ en 必须包含 zh 的每一个键：Record<SiteKey, string> 让
      vue-tsc 在编译期挡住漏键，不另造检查。
   ============================================================ */

const zh = {
  "brand.name": "青鸾UI框架",
  "brand.logoAlt": "青鸾 QINGLUAN · 青鸾UI框架",
  "nav.label": "规范目录",
  "nav.openDrawer": "打开导航",
  "toc.label": "本页目录",
  "toc.title": "本页",
  "footer.nav": "页脚",
  "loading.page": "页面加载中",
  "copy.label": "复制",
  "copy.copied": "已复制",
  "copy.fail": "请手动复制",
  "copy.aria": "复制这段代码",
  "group.start": "入门",
  "group.basic": "基础",
  "group.system": "体系",
  "group.components": "组件",
  "group.blocks": "区块",
  "group.guide": "指南",
  "cat.form": "表单字段",
  "cat.overlay": "浮层与反馈",
  "cat.structure": "结构与导航",
  "cat.content": "内容占位",
  "cat.data": "数据展示",
} as const;

export type SiteKey = keyof typeof zh;
export type SiteLocale = UiLocaleName;

const en: Record<SiteKey, string> = {
  "brand.name": "Qingluan UI",
  "brand.logoAlt": "Qingluan · Qingluan UI",
  "nav.label": "Documentation navigation",
  "nav.openDrawer": "Open navigation",
  "toc.label": "On this page",
  "toc.title": "On this page",
  "footer.nav": "Footer",
  "loading.page": "Loading page",
  "copy.label": "Copy",
  "copy.copied": "Copied",
  "copy.fail": "Copy failed — select and press Ctrl+C",
  "copy.aria": "Copy this code",
  "group.start": "Get started",
  "group.basic": "Foundations",
  "group.system": "System",
  "group.components": "Components",
  "group.blocks": "Blocks",
  "group.guide": "Guides",
  "cat.form": "Form fields",
  "cat.overlay": "Overlays & feedback",
  "cat.structure": "Structure & navigation",
  "cat.content": "Content & placeholders",
  "cat.data": "Data display",
};

/** 非响应式读取，给 main.ts 这类「创建时读一次」的场景 */
export function siteT(key: SiteKey): string {
  return getUiLocale() === "en" ? en[key] : zh[key];
}

/** 组件里用：locale 变化时，依赖 t() 的 computed 与模板会重算 */
export function useSiteT() {
  const { locale } = useUiLocale();
  return {
    locale,
    t: (key: SiteKey): string => (locale.value === "en" ? en[key] : zh[key]),
  };
}

/** 组件页侧栏子项的英文名从 slug 机械派生（button → Button）。
    组件页正文本轮不翻译，导航先跟上。 */
export function componentEnLabel(slug: string): string {
  return slug
    .split("-")
    .map((word, i) => (i === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word))
    .join(" ");
}

/** 动态拼出来的键（`cat.${id}` / `group.${id}`）收窄回 SiteKey */
export function siteKey(key: string): SiteKey {
  return key as SiteKey;
}
