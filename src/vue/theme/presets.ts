import raw from "../../theme/presets.json";
import { brandInitScript, BRAND_ATTRIBUTE, BRAND_STORAGE_KEY } from "./init-script";

/* ============================================================
   预置主题 —— 数据源是 src/theme/presets.json
   ------------------------------------------------------------
   同一个 JSON 被三处使用：

     · scripts/build-theme-presets.mjs  生成各预置的 CSS 变量块
     · 本文件                            给组件提供名字与色值
     · 使用方                            直接 import 自己渲染列表

   所以预置清单只存在一份。加一套预置 = 改 JSON + 跑生成器，
   组件、样式、文档站的表都跟着变。

   ⚠️ 这里 import JSON 只发生在打包时（Vite / vue-tsc 都支持）。
      零依赖的 init-script.ts 不 import 它 —— 文档站的 Node 构建
      配置要 import 那个文件。
   ============================================================ */

export interface ThemePreset {
  /** 写进 <html data-brand> 的标识，只能用小写字母、数字、连字符 */
  id: string;
  /** 展示名（中文色名） */
  name: string;
  /**
   * 一句意象短句，在菜单里取代色值。
   * 可选：传自定义 presets 时省略，菜单只显示色名与色块。
   */
  line?: string;
  /** 主色 500 档 */
  primary: string;
}

export const THEME_PRESETS: ThemePreset[] = raw.presets;

export { BRAND_ATTRIBUTE, BRAND_STORAGE_KEY };

/* ============================================================
   「默认」槽位 —— 项目自己生成的那个主色
   ------------------------------------------------------------
   它不是十三套预置里的一员。使用方用 `ui-theme` 生成器把自己的品牌色
   写进 theme.config.json 后，那个色就成了「默认」；预置是可选的其他
   配色。两者之间可以来回切：

     默认     → 移除 data-brand，用 tokens.generated.css 的色值
     任意预置 → 写 data-brand

   ⚠️ 早期版本把「默认」绑在碧青这套预置上（presets.json 的 default 字段）。
      结果是：用户一旦换了自己的主色，就没有「回到我的品牌色」这一项了 ——
      选择器里只能回到碧青，而那是别人的色。

   默认槽的色值由 CSS 变量 --color-primary-default 提供（生成器写出，
   预置块不覆盖它），组件不硬编码任何色值。
   ============================================================ */

/** 默认槽位的固定标识。与任何预置 id 都不会冲突（预置 id 不含下划线） */
export const DEFAULT_BRAND_ID = "__default__";

/** 默认槽的色值来源：生成器写的、不被预置覆盖的 CSS 变量 */
export const DEFAULT_BRAND_COLOR_VAR = "--color-primary-default";

/** 防闪变脚本：内联进 <head>，首帧前恢复用户选的预置主题 */
export const THEME_BRAND_INIT_SCRIPT = brandInitScript(
  THEME_PRESETS.map((preset) => preset.id),
);
