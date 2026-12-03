/* ============================================================
   页面正文双语运行时
   ------------------------------------------------------------
   文档站壳（侧栏 / 工具条 / 页脚）是 Vue，语言跟着 i18n 状态走；
   页面正文是静态 HTML，中文直接写在标记里。本脚本负责正文这一半：

     · 页面在要翻译的元素上标 data-i18n="键"（纯文本替换）、
       data-i18n-html="键"（含行内标记的段落）、
       data-i18n-attrs="属性名:键;…"（aria-label 等任意属性）、
       data-i18n-label="键"（简写，专翻表格的 data-label）
     · 每页页尾放一份 <script type="application/json" data-page-i18n>
       字典，只存英文值 —— 中文就是 DOM 里现成的文本，缺键回退中文
     · 语言状态存 localStorage（键 ui-docs-lang，与壳共用一份），
       <html lang> 在 head 阶段就定下来，正文在 DOMContentLoaded 应用
     · 未翻译的页面在英文模式下顶部挂横幅说明正文仍是中文

   调用方：
     · 首次加载：本脚本自跑（DOMContentLoaded）
     · 工具条切语言：DocsLangToggle 调 window.DocsI18n.apply()
     · 软导航换内容：main.ts 的 mountPageContent 里调一次
       （新插入的正文带着自己那份 JSON 字典）

   ⚠️ 本文件必须在 <head> 同步加载（docs-shell 插件注入）。
   ⚠️ 只服务文档站，不进发布包。
   ============================================================ */
(function () {
  "use strict";

  /* 与 DocsLangToggle.vue、main.ts 共用同一个键。改名要三处同步 ——
     键名分裂的教训见 theme-live.js（ui-color-mode）与库的
     useTheme（ui-theme-mode）。 */
  var KEY = "ui-docs-lang";

  /* 元素 → 首次见到时的原文快照。切回中文时从这里恢复；
     软导航换进来的新元素不在表里，它们本身就带着中文。 */
  var originals = new WeakMap();

  function currentLang() {
    try {
      return localStorage.getItem(KEY) === "en" ? "en" : "zh-CN";
    } catch (e) {
      return "zh-CN";
    }
  }

  function readDict() {
    /* ⚠️ 只认 .container 里的字典：字典标在容器外时不会跟着软导航
       换掉，上一页的字典会残留并让本页误判「已翻译」。 */
    var el = document.querySelector(
      ".container script[type='application/json'][data-page-i18n]",
    );
    if (!el) return null;
    try {
      return JSON.parse(el.textContent || "{}");
    } catch (e) {
      /* 字典写坏不该拖垮整页：当这页没翻译处理 */
      return null;
    }
  }

  /* data-i18n-attrs="aria-label:key;data-label:key" → [["aria-label","key"], …] */
  function attrPairs(el) {
    var out = [];
    var raw = el.getAttribute("data-i18n-attrs") || "";
    var parts = raw.split(";");
    for (var i = 0; i < parts.length; i++) {
      var pair = parts[i];
      var at = pair.indexOf(":");
      if (at > 0) out.push([pair.slice(0, at).trim(), pair.slice(at + 1).trim()]);
    }
    /* 简写：data-i18n-label="key" 等价于 data-i18n-attrs="data-label:key"。
       表格卡片化的 data-label 是窄屏的主读路径，逐格都要标。 */
    var labelKey = el.getAttribute("data-i18n-label");
    if (labelKey) out.push(["data-label", labelKey]);
    return out;
  }

  function banner(show) {
    var host = document.querySelector(".container");
    if (!host) return;
    var el = document.getElementById("docs-lang-notice");
    if (!show) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement("div");
      el.id = "docs-lang-notice";
      el.className = "docs-lang-notice";
      el.setAttribute("role", "note");
      el.textContent =
        "This page has not been translated yet. " +
        "The content below is still in Chinese.";
      host.insertBefore(el, host.firstChild);
    }
  }

  function apply() {
    var lang = currentLang();
    document.documentElement.lang = lang;

    var strings = null;
    if (lang === "en") {
      var dict = readDict();
      strings = dict && dict.strings ? dict.strings : null;
    }

    var nodes = document.querySelectorAll(
      "[data-i18n],[data-i18n-html],[data-i18n-attrs],[data-i18n-label]",
    );
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];

      if (!originals.has(el)) {
        var attrs = {};
        var pairs = attrPairs(el);
        for (var p = 0; p < pairs.length; p++) {
          attrs[pairs[p][0]] = el.getAttribute(pairs[p][0]);
        }
        originals.set(el, { html: el.innerHTML, attrs: attrs });
      }
      var orig = originals.get(el);

      if (strings) {
        var textKey = el.getAttribute("data-i18n");
        if (textKey && strings[textKey] !== undefined) {
          if (el.hasAttribute("data-i18n-html")) {
            el.innerHTML = strings[textKey];
          } else {
            /* textContent 替换不碰子元素结构；带标记的段落请用
               data-i18n-html，键找不到时什么都不动（回退中文） */
            el.textContent = strings[textKey];
          }
        }
        var htmlKey = el.getAttribute("data-i18n-html");
        if (htmlKey && strings[htmlKey] !== undefined && !textKey) {
          el.innerHTML = strings[htmlKey];
        }
        var pairs2 = attrPairs(el);
        for (var q = 0; q < pairs2.length; q++) {
          var val = strings[pairs2[q][1]];
          if (val !== undefined) el.setAttribute(pairs2[q][0], val);
        }
      } else {
        /* 中文（或本页未翻译）：恢复原文快照。没快照的元素本来就
           是中文，跳过 —— 这是软导航后的常态。 */
        if (originals.has(el)) {
          el.innerHTML = orig.html;
          var pairs3 = attrPairs(el);
          for (var r = 0; r < pairs3.length; r++) {
            var prev = orig.attrs[pairs3[r][0]];
            if (prev === undefined || prev === null) {
              el.removeAttribute(pairs3[r][0]);
            } else {
              el.setAttribute(pairs3[r][0], prev);
            }
          }
        }
      }
    }

    banner(lang === "en" && !strings);
  }

  /* head 阶段先把 <html lang> 定下来（字体选择、读屏语言）；
     正文的应用等 body 解析完。 */
  document.documentElement.lang = currentLang();

  window.DocsI18n = { apply: apply, lang: currentLang };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      apply();
    });
  } else {
    apply();
  }
})();
