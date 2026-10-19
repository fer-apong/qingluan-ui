import { createApp, h } from "vue";
import { UiProse } from "@/vue";

/* ============================================================
   快速开始页
   ─────────────────────────────────────────────────────────
   这一页的唯一作用：用组件库真的渲染一段长文，验证
   UiProse 在真实页面里可用（而不是只在单元测试里能挂载）。

   内容用 h() 手写而不是 SFC，是为了让这个文件同时充当
   「不用构建工具也能用」的示例。
   ============================================================ */

function mountProse(): void {
  const host = document.getElementById("quick-prose");
  if (!host) return;

  createApp({
    render: () =>
      h(UiProse, null, {
        default: () => [
          h("h3", null, "1. 引样式"),
          h("p", null, [
            "把 ",
            h("code", null, "styles/index.css"),
            " 引入项目。它会按固定顺序加载 base、字体、令牌、布局、组件。",
            "顺序不能调换 —— 组件依赖令牌，令牌依赖 base 的盒模型。",
          ]),
          h("h3", null, "2. 换主色"),
          h("p", null, [
            "改 ",
            h("code", null, "styles/theme.config.json"),
            " 的 ",
            h("code", null, "primary"),
            "，跑一次生成器。它会重算整套色阶并做 11 项校验；",
            "主色不可用时拒绝写文件，不会静默产出有问题的色阶。",
          ]),
          h("h3", null, "3. 用组件"),
          h("p", null, [
            "从包里按需引入。组件不带 scoped 样式，外观全部来自全局类名，" ,
            "所以你可以用 ",
            h("code", null, "@layer overrides"),
            " 稳定覆盖。",
          ]),
          h("div", { class: "note" }, [
            h("b", null, "这一页是活的验证。"),
            " 如果上面的标题、段落、提示块都显示正常，说明 ",
            h("code", null, "UiProse"),
            " 的样式与 SSR 安全都没问题。",
          ]),
        ],
      }),
  }).mount(host);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", mountProse, { once: true });
} else {
  mountProse();
}
