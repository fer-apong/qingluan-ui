import { createApp } from "vue";

/* 样式：只引一个入口。顺序在 index.css 里固定，不要逐个 import */
import "ui-standards/styles";

import App from "./App.vue";

createApp(App).mount("#app");
