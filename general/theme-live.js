/* ============================================================
   主色运行时 —— 在所有规范页里把「当前设定的主色」应用到页面上
   ─────────────────────────────────────────────────────────
   三条路径，优先级从高到低：

     1. URL 参数      ?primary=%230e7c79     —— 临时试色，不落盘
     2. localStorage  ui-theme-primary        —— 在「颜色」页设定后记住
     3. CSS 默认值                            —— tokens.generated.css

   为什么不用单独的 CSS 文件切主题：主色一变，派生结论（实心面上的
   文字色、动作色升几档、焦点环用哪一档）全都要重算，而这些结论之间
   有依赖关系 —— 写成预设 CSS 就会出现「切了主色，按钮文字色没跟着
   变」的断链。这里统一调 ColorCore.buildThemeVars()，与生成器同源。

   依赖：color-core.browser.js（必须先引入）
   ============================================================ */

(function () {
  "use strict";

  if (!window.ColorCore) {
    console.warn("[theme-live] 未找到 color-core.browser.js，主色运行时未启用");
    return;
  }

  var STORAGE_KEY = "ui-theme-primary";
  var MODE_KEY = "ui-color-mode";        // "dark" | "light" | null（跟随系统）

  var root = document.documentElement;

  /* ============================================================
     变量注入 —— 用受管 <style> 元素，不用内联样式
     ─────────────────────────────────────────────────────────
     必须用样式表而不是 root.style.setProperty：深色覆盖块是
     [data-theme="dark"] { … } 形式的选择器，内联样式优先级更高，
     会把它整个压死 —— 结果就是切了深色但品牌相关变量还是浅色值。
     写成 :root { … } + [data-theme="dark"] { … } 两块，级联才对。

     这块样式在 tokens.generated.css 之后加载，所以它赢；
     不注入时用生成产物里的默认值。
     ============================================================ */

  var styleEl = null;
  function ensureStyle() {
    if (styleEl && styleEl.parentNode) return styleEl;
    styleEl = document.createElement("style");
    styleEl.id = "theme-live-vars";
    document.head.appendChild(styleEl);
    return styleEl;
  }

  function varLines(vars) {
    return Object.keys(vars).map(function (k) { return "  " + k + ": " + vars[k] + ";"; }).join("\n");
  }

  /** 把当前主色的浅色与深色两套变量写进样式表
   *
   *  ⚠️ 结构与 tokens.generated.css 必须完全一致，包括选择器。
   *     生成器里的系统偏好块是 `:root:not([data-theme="light"])`，
   *     特异性 (0,2,0) —— 如果这里只写 `[data-theme="dark"]` (0,1,0)，
   *     生成产物会压过注入值，表现为「换了主色，浅色跟着变但深色的
   *     品牌色还是旧的」。这是实际踩过的坑，选择器不要改简单。 */
  function injectVars(hex) {
    var light = window.ColorCore.buildThemeVars(hex).vars;
    var dark = window.ColorCore.buildDarkVars(hex).vars;

    var darkBlock = Object.keys(dark).map(function (k) { return "  " + k + ": " + dark[k] + ";"; }).join("\n");
    var darkIndented = darkBlock.replace(/^/gm, "  ");

    ensureStyle().textContent =
      ":root {\n" + varLines(light) + "\n}\n" +
      ":root[data-theme=\"dark\"] {\n" + darkBlock + "\n}\n" +
      "@media (prefers-color-scheme: dark) {\n" +
      "  :root:not([data-theme=\"light\"]) {\n" + darkIndented + "\n  }\n}\n";
  }

  /** 移除注入，回到 tokens.generated.css 的默认值 */
  function clearVars() {
    if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
    styleEl = null;
  }

  /* ---------- 过渡守卫 ----------
     属性带 transition、值又来自会变的 CSS 变量时，该属性会卡在旧值。
     换主色和切深浅色都要用。详见 theme.html 第 06 节。 */
  function withoutTransition(fn) {
    root.classList.add("theme-switching");
    fn();
    void root.offsetHeight;    // 同步强制重排，让新值在过渡关闭状态下落地
    root.classList.remove("theme-switching");
  }

  /**
   * 应用一个主色（浅色与深色两套变量同时重算）。
   */
  function apply(hex, opts) {
    opts = opts || {};
    var resolved = window.ColorCore.resolveBrand(hex);

    withoutTransition(function () { injectVars(hex); });

    if (opts.persist) {
      try { localStorage.setItem(STORAGE_KEY, resolved.hex); } catch (e) { /* 隐私模式等，忽略 */ }
    }

    document.dispatchEvent(new CustomEvent("themechange", {
      detail: { hex: resolved.hex, resolved: resolved },
    }));
    return resolved;
  }

  /** 清掉运行时覆盖，回到 tokens.generated.css 里的默认主色 */
  function reset(opts) {
    opts = opts || {};
    withoutTransition(clearVars);
    if (opts.persist !== false) {
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* 同上 */ }
    }
    document.dispatchEvent(new CustomEvent("themechange", { detail: { hex: null } }));
  }

  /** 读取当前生效的主色：URL 参数 > localStorage > CSS 默认值 */
  function current() {
    var fromUrl = null;
    try {
      fromUrl = new URLSearchParams(location.search).get("primary");
    } catch (e) { /* 老浏览器，忽略 */ }
    if (fromUrl) return window.ColorCore.normalizeHex(fromUrl);

    var saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) { /* 同上 */ }
    if (saved) return window.ColorCore.normalizeHex(saved);

    return window.ColorCore.normalizeHex(
      getComputedStyle(root).getPropertyValue("--color-primary-500").trim()
    );
  }

  /* ============================================================
     深浅色模式
     ─────────────────────────────────────────────────────────
     三种状态，写在 <html data-theme> 上：
       没有属性   → 跟随系统（CSS 里 @media 那份生效）
       "dark"     → 手动深色
       "light"    → 手动浅色（用 :not([data-theme="light"]) 压过媒体查询）

     没有单独的「浅色覆盖块」—— 浅色就是生成产物里的默认值，
     所以 data-theme="light" 只需要「不匹配深色选择器」即可。
     ============================================================ */

  function prefersDark() {
    try { return window.matchMedia("(prefers-color-scheme: dark)").matches; }
    catch (e) { return false; }
  }

  /** 当前实际生效的模式："dark" | "light" */
  function effectiveMode() {
    var attr = root.getAttribute("data-theme");
    if (attr === "dark" || attr === "light") return attr;
    return prefersDark() ? "dark" : "light";
  }

  /** 读用户的手动选择："dark" | "light" | "auto" */
  function mode() {
    var attr = root.getAttribute("data-theme");
    return (attr === "dark" || attr === "light") ? attr : "auto";
  }

  /** 设置模式；"auto" 会移除属性回到跟随系统 */
  function setMode(next, opts) {
    opts = opts || {};
    withoutTransition(function () {
      if (next === "dark" || next === "light") root.setAttribute("data-theme", next);
      else root.removeAttribute("data-theme");
    });
    if (opts.persist !== false) {
      try {
        if (next === "dark" || next === "light") localStorage.setItem(MODE_KEY, next);
        else localStorage.removeItem(MODE_KEY);
      } catch (e) { /* 同上 */ }
    }
    document.dispatchEvent(new CustomEvent("modechange", {
      detail: { mode: mode(), effective: effectiveMode() },
    }));
    return effectiveMode();
  }

  /** 在浅色与深色之间对调（导航上的开关用这个） */
  function toggleMode() {
    return setMode(effectiveMode() === "dark" ? "light" : "dark", { persist: true });
  }

  /* ---- 启动：把记住的主色应用上 ----
   * 放在 head 里的同步脚本位置执行，能在首屏绘制前就把变量写好，
   * 避免"先看到默认色再跳成设定色"。
   * 深浅色模式由 head 里那段内联脚本负责（更早、更小）。 */
  var initial = current();
  if (initial) {
    var cssDefault = window.ColorCore.normalizeHex(
      getComputedStyle(root).getPropertyValue("--color-primary-500").trim()
    );
    // 只有确实不同于 CSS 默认值时才覆盖
    if (cssDefault !== initial) {
      apply(initial, { persist: false });
    }
  }

  /* 系统偏好变化时，如果用户没手动选过，跟着变（CSS 媒体查询会自动
     生效，这里只需要通知页面上的开关刷新状态）。 */
  try {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
      if (mode() === "auto") {
        document.dispatchEvent(new CustomEvent("modechange", {
          detail: { mode: "auto", effective: effectiveMode() },
        }));
      }
    });
  } catch (e) { /* 老浏览器不支持 addEventListener，忽略 */ }

  window.ThemeLive = {
    apply: apply,
    reset: reset,
    current: current,
    storageKey: STORAGE_KEY,
    modeKey: MODE_KEY,
    mode: mode,
    effectiveMode: effectiveMode,
    setMode: setMode,
    toggleMode: toggleMode,
    fill: fillAll,
    /** 便于页面复用：拿当前主色的全部派生结论 */
    resolved: function () {
      var hex = current();
      return hex ? window.ColorCore.resolveBrand(hex) : null;
    },
    /** 深色模式的派生结论（实时演示用） */
    resolvedDark: function () {
      var hex = current();
      return hex ? window.ColorCore.buildDarkVars(hex) : null;
    },
  };

  /* ============================================================
     按变量回填文本 —— 页面上写死的色值/对比度会随主色过期
     ─────────────────────────────────────────────────────────
     约定（写在元素属性上，页面脚本不用自己算）：

       data-fill="var:--text-brand"                   → 该变量的当前值
       data-fill="contrast:--text-brand|--surface-card" → 两者的对比度
       data-fill="step:--action-primary"              → 该值对应哪个档位

     为什么必须这么做：文档里写的 #006764、6.72:1 是主色的函数，
     换一次主色就全部过期。让它们跟着变量走，文档才不会说谎。
     ============================================================ */

  function csValue(name) {
    return getComputedStyle(root).getPropertyValue(name).trim();
  }

  /** 变量名或字面量色值（#fff / #ffffff）—— 便于写 data-fill="contrast:--text-brand|#ffffff" */
  function colorValue(token) {
    return token.charAt(0) === "#" ? token : csValue(token);
  }

  function fill() {
    /* data-fill 支持 "dark:" 前缀，读到的是深色方案的值 ——
       「深色」页需要并排展示两套取值，不管当前页面处于哪个模式。
       不带前缀则读当前模式的计算值（切模式会自动更新）。 */
    var darkCache = null;
    function darkVars() {
      if (!darkCache) {
        var d = window.ThemeLive.resolvedDark();
        darkCache = d ? d.vars : {};
      }
      return darkCache;
    }
    function darkValue(token) {
      if (token.charAt(0) === "#") return token;
      return darkVars()[token] || "";
    }

    var nodes = document.querySelectorAll("[data-fill]");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var spec = el.getAttribute("data-fill");
      var useDark = spec.indexOf("dark:") === 0;
      if (useDark) spec = spec.slice(5);
      var pick = useDark ? darkValue : colorValue;

      var sep = spec.indexOf(":");
      var kind = sep > 0 ? spec.slice(0, sep) : spec;
      var arg = sep > 0 ? spec.slice(sep + 1) : "";
      var text = "";

      try {
        if (kind === "var") {
          text = pick(arg);
        } else if (kind === "contrast") {
          var parts = arg.split("|");
          var a = pick(parts[0]);
          var b = pick(parts[1]);
          // 只算十六进制；边框是 rgba()，算不了就留空
          if (a && b && a.charAt(0) === "#" && b.charAt(0) === "#") {
            text = window.ColorCore.contrast(a, b) + ":1";
          }
        } else if (kind === "step") {
          var cur = pick(arg);
          var steps = window.ColorCore.STEPS;
          for (var j = 0; j < steps.length; j++) {
            if (csValue("--color-primary-" + steps[j]).toLowerCase() === String(cur).toLowerCase()) {
              text = steps[j] + " 档";
              break;
            }
          }
        }
      } catch (e) { /* 取不到就留空，不阻塞其它节点 */ }

      if (text) el.textContent = text;
    }
  }

  /* ---- 回填时机 ----
   * 本文件在 <head> 里同步执行，此时 body 还没解析，第一次 fill() 找不到
   * 任何节点。所以 DOM 就绪后必须再回填一次 —— 少了这一次，页面上的
   * data-fill 处会一直显示写在 HTML 里的设计时快照值，看着正常但已经过期。 */
  function fillAll() {
    fill();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", fillAll);
  } else {
    fillAll();
  }
  addEventListener("load", fillAll);
  document.addEventListener("themechange", fillAll);
  /* 切深浅色后页面上的色值/对比度文字也要跟着重算 ——
     同一处 data-fill 在两个模式下读到的值本来就不同。 */
  document.addEventListener("modechange", fillAll);
})();
