import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

/* ============================================================
   规范站开发服务（MPA）
   ─────────────────────────────────────────────────────────
   为什么用 Vite MPA 而不是 VitePress / Nuxt：
   · URL 结构完全不变，/general/layout.html 还是同一个地址
   · 现有 11 页继续作为入口，不需要一次性重写成 Vue 单页
   · 需要 Vue 的地方单页挂载，不需要的地方保持静态
   · 构建产物仍是静态文件，可部署到任何静态主机

   迁移策略是绞杀者模式：按页逐个迁，每页迁完验证视觉零变化，
   每一步都可回退。顺序见 ARCHITECTURE.md §11。

   启动：
     npm run dev:docs
   ============================================================ */

const root = fileURLToPath(new URL(".", import.meta.url));
const src = fileURLToPath(new URL("../src", import.meta.url));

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
  "patterns",
];

export default defineConfig({
  root,
  plugins: [vue()],
  resolve: {
    alias: {
      "@": src,
    },
  },
  server: {
    port: 5189,
    strictPort: true,
    // 允许访问仓库根下的 src/styles 与 assets/fonts
    fs: { allow: [fileURLToPath(new URL("..", import.meta.url))] },
  },
  build: {
    outDir: "../dist-docs",
    emptyOutDir: true,
    rollupOptions: {
      input: Object.fromEntries(
        PAGES.map((name) => [name, fileURLToPath(new URL(`./${name}.html`, import.meta.url))]),
      ),
    },
  },
});
