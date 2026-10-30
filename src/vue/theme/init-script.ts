/* ============================================================
   主题初始化脚本 —— 纯常量，不 import 任何东西
   ------------------------------------------------------------
   单独成一个模块，是因为它要被两处使用：

     ① useTheme.ts 导出给使用方（他们内联进 <head>）
     ② docs/vite.config.ts 在构建期注入文档站的 <head>

   ② 是 Node 环境下的构建配置，不能 import 带 vue 依赖的模块。
   所以这个文件保持零依赖 —— 谁都能安全地 import。

   ⚠️ 脚本必须在样式之后、内容之前执行，否则第一帧已经画出来了。
   ============================================================ */

export const THEME_STORAGE_KEY = "ui-theme-mode";
export const THEME_ATTRIBUTE = "data-theme";

/**
 * 读取 localStorage 里的偏好并设置 <html data-theme>。
 * 「跟随系统」= 移除属性，让 prefers-color-scheme 生效。
 * 用 try/catch 包住：隐私模式下 localStorage 可能抛错，
 * 那时保持默认（跟随系统）而不是让整页脚本挂掉。
 */
export const THEME_INIT_SCRIPT = `(function(){try{var m=localStorage.getItem("${THEME_STORAGE_KEY}")||"system";var d=document.documentElement;if(m==="light"||m==="dark"){d.setAttribute("${THEME_ATTRIBUTE}",m);}else{d.removeAttribute("${THEME_ATTRIBUTE}");}}catch(e){}})();`;

/* ============================================================
   预置主题（主色）的初始化
   ------------------------------------------------------------
   预置配色写在 theme-presets.generated.css 里，按
   `:root[data-brand="<id>"]` 生效；没有选择时属性不存在，
   用项目 theme.config.json 生成的默认主色。

   ⚠️ 和深浅色一样，这一步必须在内联 <head> 里跑完 ——
      等到组件 onMounted 才设属性，首屏会先画默认色再跳成用户选的色。

   ids 由调用方从 src/theme/presets.json 读入：本文件必须零依赖
   （文档站的构建配置在 Node 里 import 它），不能直接 import JSON。
   ============================================================ */

export const BRAND_ATTRIBUTE = "data-brand";
export const BRAND_STORAGE_KEY = "ui-theme-brand";

/**
 * 生成「把记住的预置主题写回 <html>」的脚本。
 * 未知 id 落成「移除属性」—— 可能是旧版本遗留的，留着一个没有
 * 对应 CSS 的属性只会让人以为是数据坏了。
 *
 * ⚠️ 默认预置也照常写属性：使用方可能已经把自己的主色写进
 *    theme.config.json，此时「选择碧青」必须真的显示碧青。
 */
export function brandInitScript(ids: readonly string[]): string {
  return `(function(){try{var id=localStorage.getItem("${BRAND_STORAGE_KEY}");var all=${JSON.stringify(ids)};var d=document.documentElement;if(!id||all.indexOf(id)<0){d.removeAttribute("${BRAND_ATTRIBUTE}");}else{d.setAttribute("${BRAND_ATTRIBUTE}",id);}}catch(e){}})();`;
}


