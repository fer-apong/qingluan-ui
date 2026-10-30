/* ============================================================
   自定义主色的启动注入 —— 所有页面共用，不含色彩数学
   ------------------------------------------------------------
   「颜色」页应用的颜色要在每个页面生效，但把 color-core + theme-live
   加到全部页面代价太大（约 30 KB，且只有四页需要交互）。

   所以换一种分工：
     · 「颜色」页算色，把结果 CSS 文本存进 localStorage；
     · 本文件只读那段文本，写进一个 <style> —— 约 0.5 KB，纯搬运。

   ⚠️ 必须在 <head> 里、样式表之后同步执行，否则首帧会先显示默认色。

   ⚠️ 与预置主题的优先级：注入块是 `:root`（特异性 0,1,0），预置块是
      `:root[data-brand="x"]`（0,2,0）—— 预置始终胜出。所以「选着预置」
      时本文件注入的自定义色不会盖掉预置，符合预期。

   键名与 theme-live.js 共用，改一处要同步改两处。
   ============================================================ */

(function () {
  "use strict";

  var CSS_KEY = "ui-theme-primary-css";
  var STYLE_ID = "theme-live-vars";

  var css = null;
  try {
    css = localStorage.getItem(CSS_KEY);
  } catch (e) {
    /* 隐私模式下 localStorage 可能抛错，忽略 */
    return;
  }
  if (!css) return;

  /* 已经有受管样式（同页加载了 theme-live.js，或本脚本被重复执行）就跳过 */
  var existing = document.getElementById(STYLE_ID);
  if (existing) {
    if (!existing.textContent) existing.textContent = css;
    return;
  }

  var style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = css;
  document.head.appendChild(style);
})();
