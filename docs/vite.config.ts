import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { THEME_INIT_SCRIPT, brandInitScript } from "../src/vue/theme/init-script.ts";
import presetsData from "../src/theme/presets.json";

/* ============================================================
   规范站开发服务（MPA）
   ─────────────────────────────────────────────────────────
   为什么用 Vite MPA 而不是 VitePress / Nuxt：
   · URL 结构完全不变，/docs/layout.html 还是同一个地址
   · 现有 16 页继续作为入口，不需要一次性重写成 Vue 单页
   · 需要 Vue 的地方单页挂载，不需要的地方保持静态
   · 构建产物仍是静态文件，可部署到任何静态主机

   迁移策略是绞杀者模式：按页逐个迁，每页迁完验证视觉零变化，
   每一步都可回退。顺序见 ARCHITECTURE.md §11。

   启动：
     npm run dev        → http://127.0.0.1:5189/docs/index.html
     npm run build:docs → dist-docs/
     npm run preview    → 预览构建产物

   ⚠️ root 必须是仓库根，不能是 docs/。
      根设成 docs/ 的话 URL 会变成 /icons.html，
      与既有的 /docs/icons.html 约定不一致（书签、文档引用、
      serve.cjs 的根路径都按后者写）。
   ============================================================ */

/* 部署在子路径时（如 https://example.com/ui-docs/）用环境变量指定。
   默认 "/" 即部署在域名根目录。

   ⚠️ 为什么必须有这个开关：构建产物里的资源路径是绝对的
      （/assets/main-xxx.js、CSS 里的 url(/assets/*.woff2)）。
      不设 base 就部署到子路径，样式、字体、脚本全部 404，
      页面裸奔 —— 而 dev 下一切正常。
   ⚠️ 值必须与路径一致、首尾都带斜杠："/ui-docs/"。 */
const docsBase = (() => {
  const raw = (process.env.DOCS_BASE || "/").trim();
  if (raw === "/" || raw === "") return "/";
  const withLead = raw.startsWith("/") ? raw : `/${raw}`;
  return withLead.endsWith("/") ? withLead : `${withLead}/`;
})();

const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const srcDir = fileURLToPath(new URL("../src", import.meta.url));
const iconsDir = fileURLToPath(new URL("../src/icons", import.meta.url));
/* 图标选择器的分片数据：由 scripts/build-icon-catalog.mjs 生成 */
const iconDataDir = fileURLToPath(new URL("./icon-data", import.meta.url));
const outDir = fileURLToPath(new URL("../dist-docs", import.meta.url));

/* 组件页由 docs/build-component-pages.mjs 生成，这里按目录动态纳入 ——
   不另立一份清单，否则新增组件页要改两处。 */
const componentPages = fs.existsSync(path.join(repoRoot, "docs", "components"))
  ? fs
      .readdirSync(path.join(repoRoot, "docs", "components"))
      .filter((f) => f.endsWith(".html"))
      .map((f) => `components/${f.replace(/\.html$/, "")}`)
  : [];

const PAGES = [
  "index",
  "colors",
  "layout",
  "spacing",
  "typography",
  "typesetting",
  "surfaces",
  "theme",
  "dark",
  "form",
  "images",
  "icons",
  "charts",
  "components",
  "classes",
  "i18n",
  "icon-picker",
  "pages",
  "patterns",
  "blocks",
  "block-form",
  "block-login",
  "block-list",
  "block-detail",
  "block-shell",
  "block-hero",
  ...componentPages,
];

/* ============================================================
   页面外壳注入
   ------------------------------------------------------------
   把 body 里的 .container 包进 .docs-root 结构，并在 </head> 前
   内联主题初始化脚本。

   为什么在构建期做：运行时用 JS 包裹会让正文先以全宽渲染一帧，
   用户看到「主内容全屏 → 突然缩进」。MPA 每次点导航都重走一遍，
   观感很差。写进 HTML 后首帧的列宽与正文位置就是最终的。

   结构不符时明确警告并原样返回 —— 不要静默产出一个没外壳的页面。
   ============================================================ */

/* 首帧前把侧栏档位预测到 <html data-sidebar-mode>，CSS 据此定列宽。
   ⚠️ 这里的 1024/640 是 UiSideNav responsive 断点的镜像，只为首帧
      不跳而存在：侧栏挂载当帧组件会发真实档位覆盖它，行为与档位的
      唯一真相在组件里。镜像漂移会被 check:overflow 的 16 档视口扫出。
      旧的 localStorage 记忆已随 responsive 迁移删除 —— 组件管理形态，
      不再接受外部指定的档位。 */
const SIDEBAR_MODE_SCRIPT = `(function(){try{var d=document.documentElement,m=window.matchMedia;d.setAttribute("data-sidebar-mode",m("(min-width: 1024px)").matches?"full":m("(min-width: 640px)").matches?"mini":"drawer");}catch(e){document.documentElement.setAttribute("data-sidebar-mode","full")}})();`;

/* 侧栏占位：首帧就画出品牌与导航群的形状。
   ⚠️ 形状要像导航，不能是一整块灰矩形 —— 一整块灰块看起来像「导航
      加载失败」，而按行排列的灰条读起来才是「这里马上会有东西」。
      行高与间距对齐真实项（36px 项、8px 组间距、14px 组标题），
      Vue 挂载替换时不会发生整体位移。占位带 aria-hidden。 */
const SIDEBAR_PLACEHOLDER = (() => {
  const group = (title: number, rows: number) =>
    [
      '    <div class="side-nav__placeholder-group">',
      title ? '      <span class="side-nav__placeholder-title"></span>' : "",
      ...Array.from(
        { length: rows },
        (_, index) =>
          `      <span class="side-nav__placeholder-row" style="--row-w: ${
            [68, 54, 61, 48][index % 4]
          }%"></span>`,
      ),
      '    </div>',
    ]
      .filter(Boolean)
      .join("\n");

  return [
    '<div class="side-nav side-nav--full side-nav--placeholder" aria-hidden="true">',
    '  <div class="side-nav__brand">',
    '    <span class="side-nav__brand-mark"></span>',
    '    <span class="side-nav__brand-text">通用 UI 规范</span>',
    '  </div>',
    '  <div class="side-nav__scroll">',
    '    <div class="side-nav__placeholder-rows">',
    group(1, 2),
    group(1, 5),
    group(1, 3),
    '    </div>',
    '  </div>',
    '</div>',
  ].join("\n");
})();

const SHELL_OPEN = [
  '<div class="docs-root">',
  '  <div class="docs-root__sidebar" id="docs-sidebar">',
  SIDEBAR_PLACEHOLDER,
  '  </div>',
  '  <div class="docs-root__body">',
  '    <div class="docs-root__toolbar" id="docs-toolbar"></div>',
  '    <div class="docs-columns">',
].join("\n");

const SHELL_CLOSE = [
  '      <div class="docs-columns__toc" id="docs-toc"></div>',
  "    </div>",
  "  </div>",
  "</div>",
].join("\n");

/* 预置主题的防闪变脚本：与深浅色同理，属性必须在首帧前写好。
   预置 id 来自 src/theme/presets.json —— 只加一套预置时这里不用改。 */
const THEME_BRAND_SCRIPT = brandInitScript(
  (presetsData.presets ?? []).map((preset) => preset.id),
);

/* 注入标记：不能用 "ui-theme-brand" 判断是否已注入 ——
   主题页自己的脚本里也有这个字符串（它要写 localStorage），
   用字符串判断会让那一页静默跳过注入，表现为「主题页首屏闪色」。
   标记只出现在注入的这一行里。 */
const BRAND_INJECT_MARK = "/* docs:brand-init */";

/* 自定义主色的启动注入：所有页面都要，不能只靠 theme-live.js ——
   那个文件带色彩数学，只进了四页。本脚本只把「颜色」页算好的
   变量块搬进 <style>，约 0.5 KB。

   位置：「预置脚本之后、`</head>` 之前」。它写的是 `:root`（特异性
   0,1,0），预置块是 `:root[data-brand]`（0,2,0），两者同时存在时
   预置仍然胜出 —— 与「选着预置时自定义色不生效」的预期一致。
   幂等标记只用注释，不碰业务字符串。 */
const BOOT_MARK = "<!-- docs:theme-boot -->";

/* 浏览器脚本的相对路径按**文件所在层级**算，不看 HTML 内容：
   构建后 `<link href="../../src/styles/index.css">` 已被 Vite 改写成
   `/assets/main-xxx.css`，按内容判断拿不到深度，组件页会 404。
   入参是相对 docs/ 的路径，例如 "card.html" 或 "components/card.html"。 */
function browserScriptPrefix(relPath: string): string {
  const depth = relPath.split("/").length - 1;
  return depth > 0 ? "../".repeat(depth) : "";
}

/* ============================================================
   构建产物里标记「页级样式」
   ------------------------------------------------------------
   软导航切页时，只保留目标页需要的样式（见 docs-nav.ts）。
   源码里 demo/*.css 有清晰路径，构建后却被 Vite 改写成
   /assets/form-Bk5W8KMw.css —— 按路径认不出来。

   所以按「交集」判定：每页都引的 CSS 是全站共享（主包），
   其余就是本页专属。这个判定不依赖文件名，改构建配置也不用同步维护。
   ============================================================ */
function markPageStyles(this: { warn(msg: string): void }, docsOut: string): void {
  const files: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(abs);
      else if (entry.name.endsWith(".html")) files.push(abs);
    }
  };
  walk(docsOut);

  const cssOf = (html: string): string[] =>
    [...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)].map((m) => m[1]!);

  const byFile = new Map<string, { html: string; css: string[] }>();
  for (const file of files) {
    const html = fs.readFileSync(file, "utf8");
    byFile.set(file, { html, css: cssOf(html) });
  }

  const first = [...byFile.values()][0];
  if (!first) return;
  let shared = new Set(first.css);
  for (const { css } of byFile.values()) shared = new Set(css.filter((href) => shared.has(href)));

  /* 交集为空说明判定前提不成立（比如某页漏引主包）。此时不标记 ——
     标记错的后果是切页把主样式卸掉，比「页级样式残留」严重得多。 */
  if (shared.size === 0) {
    this.warn("页级样式标记跳过：没有找到所有页面共用的 CSS");
    return;
  }

  for (const [file, { html, css }] of byFile) {
    let out = html;
    for (const href of css) {
      if (shared.has(href)) continue;
      if (out.includes(`href="${href}" data-docs-page-style`)) continue;
      /* 用正则而不是整串匹配：Vite 输出属性顺序可能变（crossorigin 的位置） */
      const escaped = href.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      out = out.replace(
        new RegExp(`<link([^>]*?)href="${escaped}"([^>]*)>`),
        `<link$1href="${href}" data-docs-page-style$2>`,
      );
    }
    if (out !== html) fs.writeFileSync(file, out);
  }
}

function injectShell(html: string, warn: (msg: string) => void, relPath = ""): string {  /* 已经注入过就跳过（dev 中间件与 closeBundle 都可能触发） */
  if (html.includes('id="docs-sidebar"')) return html;

  let out = html;

  /* 预置主题（data-brand）的初始化必须插在 <head> 最前面，不能放末尾。
     「主题」「颜色」「深色」三页在 head 里就加载了 theme-live.js，
     它的「当前主色」判定会被预置块影响。放在末尾时这些页面自己的
     脚本先跑、还看不到 data-brand，于是把用户的预置选择当成自定义色
     覆盖掉 —— 表现为「刷新主题页，选好的主题被清空」。
     它只碰 data-brand，先跑不会与后面的深浅色脚本冲突。 */
  if (!out.includes(BRAND_INJECT_MARK) && out.includes("<head>")) {
    out = out.replace(
      "<head>",
      `<head>\n  <script>${BRAND_INJECT_MARK}${THEME_BRAND_SCRIPT}</script>`,
    );
  }

  /* 深浅色初始化：放在 </head> 前（页面自己的内联脚本之后）。
     这几页里有按 ui-color-mode 写 data-theme 的内联脚本，顺序反了会被它清掉。
     幂等判断避免插入两次。 */
  if (!out.includes("ui-theme-mode") && out.includes("</head>")) {
    out = out.replace("</head>", `  <script>${THEME_INIT_SCRIPT}</script>\n</head>`);
  }

  /* 自定义主色：所有页面都要在首帧前读到存储里的变量块 */
  if (!out.includes(BOOT_MARK) && out.includes("</head>")) {
    const prefix = browserScriptPrefix(relPath);
    out = out.replace(
      "</head>",
      `  ${BOOT_MARK}<script src="${prefix}theme-boot.js"></script>\n</head>`,
    );
  }

  /* 页级脚本的生命周期登记表。必须在所有页级内联脚本之前就位 ——
     这些脚本在 body 末尾执行，而本脚本写在 </head>，顺序满足。
     软导航切页时，页级脚本用 DocsPage.on() 登记的监听会被统一解绑，
     否则旧闭包会继续响应主题切换与窗口缩放（见 docs/page-runtime.js）。 */
  if (!out.includes("page-runtime.js") && out.includes("</head>")) {
    const prefix = browserScriptPrefix(relPath);
    out = out.replace(
      "</head>",
      `  <script src="${prefix}page-runtime.js"></script>\n</head>`,
    );
  }

  /* 页面正文双语运行时：head 同步执行，先把 <html lang> 定下来；
     正文翻译在 DOMContentLoaded 后应用（见 docs/page-i18n.js）。 */
  if (!out.includes("page-i18n.js") && out.includes("</head>")) {
    const prefix = browserScriptPrefix(relPath);
    out = out.replace(
      "</head>",
      `  <script src="${prefix}page-i18n.js"></script>\n</head>`,
    );
  }

  /* 侧栏档位：首帧预测（断点镜像组件，见 SIDEBAR_MODE_SCRIPT 注释）。
     与主题脚本一起写进 <head>，在内容之前。侧栏挂载当帧，UiSideNav
     responsive 会发真实档位（含初值）覆盖它。 */
  if (!out.includes("docs-sidebar-mode") && out.includes("</head>")) {
    out = out.replace("</head>", `  <script>${SIDEBAR_MODE_SCRIPT}</script>\n</head>`);
  }

  const openIndex = out.indexOf('<div class="container">');
  if (openIndex === -1) {
    warn('未注入外壳：找不到 <div class="container">');
    return out;
  }

  /* 正文收尾锚点：页脚挂载点已随裁定五退役，各页在正文容器之后、
     尾部脚本之前放一行中性标记，外壳注入靠它定位正文结束。 */
  const contentEndIndex = out.search(/<!--\s*docs:content-end/);
  if (contentEndIndex === -1) {
    warn('未注入外壳：找不到 docs:content-end 锚点注释');
    return out;
  }

  /*
   * 正文的结束位置：content-end 锚点之前、位于行首的那个 </div>。
   *
   * 各页结构并不统一：
   *   一部分页结尾是  …</section>\n</div>\n<!-- docs:content-end -->
   *   另一部分在正文后还有内联 <script>，结尾是  </div>\n<script>…</script>\n<!-- docs:content-end -->
   * 但两种情况下，正文容器自己的 </div> 都是「锚点之前、最后一段
   * HTML 结构」的收尾。从锚点往前找第一个行首 </div> 即可 ——
   * 内联脚本里虽然也有 "</div>" 字符串，但它们不在行首（都在 JS 表达式里）。
   *
   * ⚠️ 换行 CRLF / LF 都出现过，正则用 \r?\n 兼容两种。
   */
  const beforeAnchor = out.slice(openIndex, contentEndIndex);
  const matches = [...beforeAnchor.matchAll(/\r?\n<\/div>(?=\r?\n)/g)];
  if (matches.length === 0) {
    warn('未注入外壳：正文容器没有预期的结束标记');
    return out;
  }

  /* 取最后一个「行首 </div> 且其后紧跟换行」的位置 —— 那是正文容器的收尾。
     ⚠️ fromOpen 必须**包含**这个 </div>：漏掉它会让 SHELL_CLOSE 的收尾逐个
     错位 —— 页内目录被塞进 .container 内部、.docs-root 没有闭合。
     表现就是「右侧目录不见了」或「目录跑到正文下面」。 */
  const last = matches[matches.length - 1];
  const closeEnd = openIndex + last.index + last[0].length;

  const before = out.slice(0, openIndex);
  const fromOpen = out.slice(openIndex, closeEnd);
  const after = out.slice(closeEnd);

  return `${before}${SHELL_OPEN}
${fromOpen}
${SHELL_CLOSE}${after}`;
}

export default defineConfig({
  root: repoRoot,

  plugins: [
    /*
     * 构建期注入页面外壳。
     *
     * 为什么不在运行时用 JS 建：正文会先以全宽渲染一帧，JS 挂载后才被
     * 包进栅格 —— 用户看到「主内容全屏 → 突然缩进」。SPA 里这只是一次
     * 重排，MPA 每次点导航都要重走一遍，观感很差。
     *
     * 在 HTML 里就带着外壳，首帧的列宽、工具栏高度、正文位置都是最终的，
     * 只有导航项的内容稍后填充，不会引起位移。
     *
     * 只做两件事：
     *   ① 把 body 里的 .container 包进 .docs-root 结构
     *   ② 在 </head> 前内联主题初始化脚本（防深色用户看到白闪）
     */
    {
      name: "docs-shell",

      /*
       * dev 与 build 走不同路径：
       *   build → transformIndexHtml
       *   dev   → configureServer 中间件（dev 不做完整的 HTML 转换管线）
       * 两处共用 injectShell，保证两种模式产出同一份结构。
       */
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          const url = (req.url ?? "").split("?")[0]!;
          if (!url.endsWith(".html")) return next();

          const file = path.join(repoRoot, url);
          if (!fs.existsSync(file)) return next();

          try {
            const raw = fs.readFileSync(file, "utf8");
            /* 传「相对 docs/ 的路径」：dev 的 url 带 /docs/ 前缀，
               去掉之后与构建期 relPath 同一口径（card.html /
               components/card.html），前缀深度才对得上。 */
            const withShell = injectShell(
              raw,
              (msg) => server.config.logger.warn(msg),
              url.replace(/^\/+/, "").replace(/^docs\//, ""),
            );
            /* 交给 Vite 自己的 transformIndexHtml，client 脚本与模块解析才能生效 */
            const html = await server.transformIndexHtml(url, withShell, req.originalUrl ?? url);
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            res.end(html);
          } catch (error) {
            next(error);
          }
        });
      },

      /*
       * 生产构建：MPA 下 transformIndexHtml 不保证对每个入口都触发
       * （实测 16 个页面全部绕过），所以改为在产物落盘后直接改写文件。
       * 这一步是幂等的，injectShell 内部会跳过已注入的页面。
       */
      closeBundle() {
        const docsOut = path.join(outDir, "docs");
        if (!fs.existsSync(docsOut)) return;

        /* 递归找 HTML：组件页在 components/ 子目录里，只扫顶层会漏掉 37 页 */
        const walk = (dir) => {
          for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const abs = path.join(dir, entry.name);
            if (entry.isDirectory()) {
              walk(abs);
              continue;
            }
            if (!entry.name.endsWith(".html")) continue;
            const raw = fs.readFileSync(abs, "utf8");
            const relPath = path.relative(docsOut, abs).split(path.sep).join("/");
            const withShell = injectShell(
              raw,
              (msg) => this.warn(`${relPath}: ${msg}`),
              relPath,
            );
            if (withShell !== raw) fs.writeFileSync(abs, withShell);
          }
        };
        walk(docsOut);
      },
    },

    vue(),

    {
      name: "docs-root-redirect",

      /*
       * 根地址重定向到总览页，与原 serve.cjs 的行为一致。
       * 少了这一步，习惯性打开 http://127.0.0.1:5189/ 会得到 404。
       */
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          /*
           * 必须发 302，不能只改 req.url。
           * 只改写内部 URL 的话，浏览器地址栏仍停在 "/"，
           * 而页面里的相对链接（colors.html）会解析成 /colors.html，
           * 全部 404。必须是真正的重定向，让地址栏变成 /docs/。
           */
          /* 子路径部署时，根地址是 docsBase 去掉末尾斜杠（如 /ui-docs），
             重定向目标也要带上 base。 */
          const rootPath = docsBase === "/" ? "/" : docsBase.slice(0, -1);
          if (req.url === rootPath || req.url === `${rootPath}/` || req.url === "") {
            res.writeHead(302, { Location: `${docsBase}docs/index.html` });
            res.end();
            return;
          }
          next();
        });
      },

      /*
       * 三组运行时文件要原样拷贝，Vite 不会把它们当静态资源处理：
       *
       *   src/icons/     sprite 路径写在 <use href> 与 fetch 的字符串里
       *   icon-data/     图标选择器用 fetch 按需拉分片
       *   两个浏览器脚本  页面用普通 <script src> 引入；Vite 只处理
       *                  <script type="module">，这两个不会被解析或拷贝
       *
       * 不拷的话构建产物里这些路径全部 404：图标与选择器失效，
       * 颜色 / 主题 / 深色三页的实时换色整段不执行（window.ThemeLive 为
       * undefined，页面脚本抛错但页面本身照常渲染，所以很难发现）。
       *
       * ⚠️ 这个坑曾经存在过：dev 下 docs/ 目录直接提供服务，一切正常；
       *    只有 preview 或真正部署后才暴露。`npm run check:overflow`
       *    会监听 pageerror，把这类沉默的运行时错误变成构建失败。
       */
      closeBundle() {
        const copies: Array<[string, string]> = [
          [iconsDir, path.join(outDir, "src", "icons")],
          [iconDataDir, path.join(outDir, "docs", "icon-data")],
        ];
        for (const [from, to] of copies) {
          if (!fs.existsSync(from)) continue;
          fs.mkdirSync(to, { recursive: true });
          for (const file of fs.readdirSync(from)) {
            fs.copyFileSync(path.join(from, file), path.join(to, file));
          }
        }

        const docsOut = path.join(outDir, "docs");
        fs.mkdirSync(docsOut, { recursive: true });
        /* ⚠️ 这里是清单式拷贝 —— 新增普通 <script src> 时要同步加进来，
           漏掉的表现是「dev 正常、构建后某页脚本报错」，很难发现。 */
        for (const file of [
          "color-core.browser.js",
          "theme-presets.browser.js",
          "theme-live.js",
          "theme-boot.js",
          "page-runtime.js",
          "page-i18n.js",
        ]) {
          const from = path.join(repoRoot, "docs", file);
          if (!fs.existsSync(from)) {
            this.warn(`缺少浏览器脚本 docs/${file} —— 先跑 node docs/build-browser-core.mjs`);
            continue;
          }
          fs.copyFileSync(from, path.join(docsOut, file));
        }

        markPageStyles.call(this, docsOut);
      },
    },
  ],

  resolve: {
    alias: { "@": srcDir },
  },

  server: {
    /*
     * 显式绑 127.0.0.1：默认的 "localhost" 在 Windows 上会解析到 ::1，
     * 导致习惯用的 http://127.0.0.1:5189 连不上。
     */
    host: "127.0.0.1",
    port: 5189,
    strictPort: true,
  },

  /* dev 下也带 base：否则本地预览子路径部署的效果与线上不一致。
     默认 "/" 时行为与以前完全相同。 */
  base: docsBase,

  build: {
    outDir,
    emptyOutDir: true,
    rollupOptions: {
      input: Object.fromEntries(
        PAGES.map((name) => [
          /* rollup 的输出名不能带斜杠：components/input → components-input */
          name.replace(/\//g, "-"),
          path.join(repoRoot, "docs", `${name}.html`),
        ]),
      ),
    },
  },
});
