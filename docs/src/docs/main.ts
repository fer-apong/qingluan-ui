import { createApp } from "vue";
import DocsHeader from "./DocsHeader.vue";
import DocsFooter from "./DocsFooter.vue";

/* ============================================================
   规范站入口
   ─────────────────────────────────────────────────────────
   只挂载「文档外壳」——导航、页脚、版本号、深浅色开关。
   页面正文仍是静态 HTML：16 页的演示、表格、代码块不需要
   响应式，改成 Vue 是纯粹的成本。

   这是绞杀者模式的中间态：
     · 页头页脚这类「跨页重复、需要统一维护」的部分先迁
     · 页面正文按需逐页迁，不迁也能正常工作

   ⚠️ 两处挂载点都用 display: contents（见 docs/nav.css）：
      保留包裹盒会让它成为 position: sticky 的包含块。
   ============================================================ */

function mountShell(): void {
  const header = document.getElementById("docs-header");
  if (header) createApp(DocsHeader).mount(header);

  const footer = document.getElementById("docs-footer");
  if (footer) createApp(DocsFooter).mount(footer);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", mountShell, { once: true });
} else {
  mountShell();
}
