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
