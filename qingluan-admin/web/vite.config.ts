import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

// 开发态：vite 独立跑前端，/api 代理到本地后端（同源无 CORS 问题）。
// 交付态：npm run build 产物由后端打进 jar（frontend-maven-plugin 接线）。
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: {
    port: 5174,
    proxy: {
      "/api": "http://localhost:8090",
    },
  },
  build: { outDir: "dist" },
});
