import { createApp } from "vue";
import { createPinia } from "pinia";
import "ui-standards/styles";
import App from "./App.vue";
import { router } from "./router";

// 契约冻结期的 MSW mock 已退役：后端实现轮完成后直连真实 /api
// （开发态 vite proxy → 8080，交付态前后端同包）。
const app = createApp(App);
app.use(createPinia());
app.use(router);
app.mount("#app");
