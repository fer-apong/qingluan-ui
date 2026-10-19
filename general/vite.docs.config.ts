import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

/* ============================================================
   文档外壳预打包
   ─────────────────────────────────────────────────────────
   为什么单独打包而不是用 Vite dev server：
   规范站的使用方式是「双击 serve.vbs，浏览器打开就看」。
   引入 dev server 意味着必须先起 Vite、等编译、断了就不显示。
   预打包成一个自包含的 .js，serve.cjs 原样提供文件即可。

   代价：改了 DocsHeader.vue 要重新跑这个构建。
   开发时用 `npm run watch:docs` 让它常驻。

   产物：general/dist/docs-header.js（Vue 已内联）
   ============================================================ */

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  root,
  plugins: [vue()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) },
  },
  /* 必须显式定义为 production：库模式默认不替换
     process.env.NODE_ENV，浏览器里没有 process 对象，
     运行时会抛 "process is not defined" 并导致整包不执行。 */
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
    __VUE_OPTIONS_API__: "true",
    __VUE_PROD_DEVTOOLS__: "false",
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false",
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    lib: {
      entry: fileURLToPath(new URL("./src/docs/main.ts", import.meta.url)),
      formats: ["es"],
      fileName: () => "docs-header.js",
    },
    rollupOptions: {
      // 全部内联：产物必须能直接被 <script type="module"> 加载
      external: [],
      output: { inlineDynamicImports: true },
    },
    target: "es2022",
    minify: "esbuild",
    sourcemap: false,
    cssCodeSplit: false,
  },
});
