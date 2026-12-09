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
     cat.*      组件页八个分类（component-nav.ts 的 group id）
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
  "cat.theme": "主题与语言",
  "cat.common": "通用",
  "cat.other": "其他",
  /* 语言菜单（文档站自己的切换入口；语言名用各自语言书写，不翻译） */
  "lang.label": "语言",
  "lang.current": "语言：{name}",
  /* 演示岛文案：首页两个岛的硬编码中文改走这份字典。
     代码块与注释不翻译（代码同源，复制即用）。 */
  "di.label": "三分钟接入",
  "di.s1": "装包",
  "di.s2": "生成配色",
  "di.s3": "引样式",
  "di.s4": "用组件",
  "di.themeSub": "一条命令做三件事：写 <code>ui.config.json</code>、建 <code>src/styles/</code>、把两行 import 接到你的样式入口。之后改主色只需要改配置再跑 <code>build</code>。",
  "di.themeNote": "<b>配置与产物都落在你自己项目里，不在 <code>node_modules</code>。</b>重装依赖、升级版本、<code>npm ci</code> 都不会丢 —— 它们就是普通源码文件。<br><br>生成器会拒绝不可用的主色并说明原因（明度超出可用带、色阶不单调等），同时给出最近的可用色。<b>照着换一个，不要改阈值</b>。",
  "di.styleWarn": "<b>顺序不能反。</b><code>ui-theme init</code> 会把你的 <code>tokens.generated.css</code> 接在规范样式之后 —— 两者都是 <code>:root</code> 变量，后引入的赢。手动调整时若把生成结果放前面，页面会静默用回包内默认主色。",
  "di.styleNote": "<b>要用主色选择</b>（页头那个调色板按钮）：样式入口已经带上了 <code>theme-presets.generated.css</code>，组件直接用 <code>&lt;UiBrandPicker /&gt;</code> 即可。预置清单位于 <code>src/theme/presets.json</code>；改完要重新生成 CSS 变量块，使用方项目里把对应的变量块一起放进自己的样式入口。",
  "di.useSub": "图标名直接写，不需要配路径，也不需要复制 sprite —— 组件内置图标数据。名字写错不会报错，只是显示空白：用之前先查 <a class=\"link-brand\" href=\"icons.html\">「图标」页</a>。",
  "dl.icons": "图标",
  "dl.form": "表单控件",
  "dl.fieldLabel": "项目名称",
  "dl.fieldPlaceholder": "输入一个名称",
  "dl.fieldError": "必填",
  "dl.states": "控件状态",
  "dl.btnOnLabel": "按钮 · 已启用",
  "dl.btnOffLabel": "按钮 · 未启用",
  "dl.secondary": "次要按钮",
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
  "cat.theme": "Theme & language",
  "cat.common": "General",
  "cat.other": "Others",
  "lang.label": "Language",
  "lang.current": "Language: {name}",
  "di.label": "Three-minute setup",
  "di.s1": "Install",
  "di.s2": "Theme",
  "di.s3": "Styles",
  "di.s4": "Use",
  "di.themeSub": "One command does three things: writes <code>ui.config.json</code>, creates <code>src/styles/</code>, and wires the two import lines into your style entry. After that, changing the primary color is just editing the config and running <code>build</code>.",
  "di.themeNote": "<b>The config and its output live in your own project, not in <code>node_modules</code>.</b> Reinstalling dependencies, upgrading versions, and <code>npm ci</code> never lose them — they are ordinary source files.<br><br>The generator rejects unusable primary colors and explains why (lightness outside the usable band, a non-monotonic scale, ...) while suggesting the nearest usable color. <b>Pick the suggestion; do not adjust thresholds</b>.",
  "di.styleWarn": "<b>The order cannot be reversed.</b> <code>ui-theme init</code> attaches your <code>tokens.generated.css</code> after the base styles — both define <code>:root</code> variables, and the later import wins. If you place the generated file first, the page silently falls back to the package's default primary color.",
  "di.styleNote": "<b>To use the primary-color picker</b> (the palette button in the toolbar): the style entry already includes <code>theme-presets.generated.css</code>, so components can use <code>&lt;UiBrandPicker /&gt;</code> directly. The preset list lives in <code>src/theme/presets.json</code>; after editing it, regenerate the CSS variable block and add that block to your own style entry.",
  "di.useSub": "Icon names are written directly — no paths to configure, no sprite to copy; the component carries built-in data. A misspelled name does not error, it just renders blank: check the <a class=\"link-brand\" href=\"icons.html\">Icons page</a> before using one.",
  "dl.icons": "Icons",
  "dl.form": "Form controls",
  "dl.fieldLabel": "Project name",
  "dl.fieldPlaceholder": "Enter a name",
  "dl.fieldError": "Required",
  "dl.states": "Control states",
  "dl.btnOnLabel": "Button · Enabled",
  "dl.btnOffLabel": "Button · Disabled",
  "dl.secondary": "Secondary button",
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
