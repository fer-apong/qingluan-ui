import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { THEME_INIT_SCRIPT } from "../src/vue/theme/init-script.ts";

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
  "typography",
  "surfaces",
  "theme",
  "dark",
  "form",
  "images",
  "icons",
  "components",
  "classes",
  "icon-picker",
  "patterns",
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

/* 首帧前把侧栏形态写到 <html data-sidebar-mode>，CSS 据此定列宽 */
const SIDEBAR_MODE_SCRIPT = `(function(){try{var m=localStorage.getItem("docs-sidebar-mode");var d=document.documentElement;if(m==="mini"||m==="hidden"){d.setAttribute("data-sidebar-mode",m);}else{d.setAttribute("data-sidebar-mode","full");}}catch(e){}})();`;

/* 侧栏占位：首帧就画出品牌与一块灰色导航骨架。
   留空的列会让「右侧内容先出现、左侧导航后出现」更明显 ——
   Vue 挂载时整块替换，占位带 aria-hidden。 */
const SIDEBAR_PLACEHOLDER = [
  '<div class="side-nav side-nav--full side-nav--placeholder" aria-hidden="true">',
  '  <div class="side-nav__brand">',
  '    <span class="side-nav__brand-mark"></span>',
  '    <span class="side-nav__brand-text">通用 UI 规范</span>',
  '  </div>',
  '  <div class="side-nav__scroll">',
  '    <div class="side-nav__placeholder-rows"></div>',
  '  </div>',
  '</div>',
].join("\n");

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
  /* 页脚放进右侧内容列，贴在主内容底部 —— 后台式结构。
     左侧导航因此可以顶天立地，页脚也不再是整条通栏的深色大块。 */
  '    <div class="docs-footer" id="docs-footer"></div>',
  "  </div>",
  "</div>",
].join("\n");

function injectShell(html: string, warn: (msg: string) => void): string {
  /* 已经注入过就跳过（dev 中间件与 closeBundle 都可能触发） */
  if (html.includes('id="docs-sidebar"')) return html;

  let out = html;

  /* 主题初始化：必须在样式之后、内容之前。幂等判断避免插入两次。 */
  if (!out.includes("ui-theme-mode") && out.includes("</head>")) {
    out = out.replace("</head>", `  <script>${THEME_INIT_SCRIPT}</script>\n</head>`);
  }

  /* 侧栏三态：这个脚本常量一直存在但从未被注入，属性要等 shell-state.ts
     在模块加载时才写 —— 那时首帧已经画过。没有 data-sidebar-mode 时栅格
     拿不到三态列宽，宽屏首帧会塌成单列（表现为「左侧导航闪一下才出现」）。
     与主题脚本一起写进 <head>，在内容之前。 */
  if (!out.includes("docs-sidebar-mode") && out.includes("</head>")) {
    out = out.replace("</head>", `  <script>${SIDEBAR_MODE_SCRIPT}</script>\n</head>`);
  }

  const openIndex = out.indexOf('<div class="container">');
  if (openIndex === -1) {
    warn('未注入外壳：找不到 <div class="container">');
    return out;
  }

  const footerIndex = out.search(/<!--\s*页脚与页头同源/);
  if (footerIndex === -1) {
    warn('未注入外壳：找不到页脚注释');
    return out;
  }

  /*
   * 正文的结束位置：页脚注释之前、位于行首的那个 </div>。
   *
   * 各页结构并不统一：
   *   一部分页结尾是  …</section>\n</div>\n<!-- 页脚
   *   另一部分在正文后还有内联 <script>，结尾是  </div>\n<script>…</script>\n<!-- 页脚
   * 但两种情况下，正文容器自己的 </div> 都是「页脚之前、最后一段
   * HTML 结构」的收尾。从页脚往前找第一个行首 </div> 即可 ——
   * 内联脚本里虽然也有 "</div>" 字符串，但它们不在行首（都在 JS 表达式里）。
   *
   * ⚠️ 仓库 HTML 是 CRLF，正则用 \r?\n 兼容两种换行。
   */
  const beforeFooter = out.slice(openIndex, footerIndex);
  const matches = [...beforeFooter.matchAll(/\r?\n<\/div>(?=\r?\n)/g)];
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
            const withShell = injectShell(raw, (msg) => server.config.logger.warn(msg));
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
            const withShell = injectShell(raw, (msg) =>
              this.warn(`${path.relative(docsOut, abs)}: ${msg}`),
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
          if (req.url === "/" || req.url === "") {
            res.writeHead(302, { Location: "/docs/index.html" });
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
        for (const file of ["color-core.browser.js", "theme-live.js"]) {
          const from = path.join(repoRoot, "docs", file);
          if (fs.existsSync(from)) {
            fs.copyFileSync(from, path.join(docsOut, file));
          }
        }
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
