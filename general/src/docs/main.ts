import { createApp } from "vue";

/* ============================================================
   规范站入口
   ─────────────────────────────────────────────────────────
   只挂载「文档外壳」——导航、版本号、深浅色开关。
   页面正文仍是静态 HTML：11 页的演示、表格、代码块不需要
   响应式，改成 Vue 是纯粹的成本。

   这是绞杀者模式的中间态：
     · 导航这类「跨页重复、需要统一维护」的部分先迁
     · 页面正文按需逐页迁，不迁也能正常工作
   ============================================================ */

import DocsHeader from "./DocsHeader.vue";

function mountHeader(): void {
  const host = document.getElementById("docs-header");
  if (!host) return;

  createApp(DocsHeader).mount(host);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", mountHeader, { once: true });
} else {
  mountHeader();
}
