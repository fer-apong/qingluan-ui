import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

/* ============================================================
   库构建
   ─────────────────────────────────────────────────────────
   产物：
     dist/ui-standards.js       ESM，组件与 composables
     dist/ui-standards.cjs      CJS（兼容少量老工具链）
     dist/style.css             如将来组件需要额外 CSS，单独产出

   注意 CSS 不从这里走：Foundation 样式是独立的 .css 文件
   （src/styles/index.css），使用方直接 import，不打进 JS。
   理由见 ARCHITECTURE.md §7「SSR 硬规则」：
   组件内 import CSS 会导致 SSR 重复注入与首屏闪烁。
   ============================================================ */

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    lib: {
      entry: fileURLToPath(new URL("./src/vue/index.ts", import.meta.url)),
      name: "UiStandards",
      formats: ["es", "cjs"],
      fileName: (format) => (format === "es" ? "ui-standards.js" : "ui-standards.cjs"),
    },
    rollupOptions: {
      // vue 是 peerDependency，不打进产物；@floating-ui/vue 由使用方
      // 作为本包 dependencies 自动安装，同样保持外部化以免重复打包。
      external: ["vue", "@floating-ui/vue", "@floating-ui/dom", "@floating-ui/core", "@floating-ui/utils"],
      output: {
        exports: "named",
      },
    },
    /* 图标数据已改为由 src/icons/data.generated.ts 直接内联渲染，
       不再有 SVG 资源需要输出。这里保留 0 是为了防止将来新增的
       SVG 资源被内联成 data URI —— 那种形式在 <use> 场景下取不到图形。 */
    assetsInlineLimit: 0,
    target: "es2022",
    sourcemap: true,
    minify: false,
  },
});
