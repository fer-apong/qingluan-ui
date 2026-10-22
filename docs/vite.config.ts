import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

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

const PAGES = [
  "index",
  "quick-start",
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
  "download",
];

export default defineConfig({
  root: repoRoot,

  plugins: [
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
          name,
          path.join(repoRoot, "docs", `${name}.html`),
        ]),
      ),
    },
  },
});
