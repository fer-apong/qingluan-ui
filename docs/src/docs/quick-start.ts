import { createApp, h } from "vue";
import { UiProse, UiIcon, UiCard, UiEmpty, UiSteps, UiList } from "@/vue";

/* ============================================================
   快速开始页 · 组件活验证
   ─────────────────────────────────────────────────────────
   第 08 节的三个区块都由真实组件渲染，不写死 HTML ——
   这是「组件在这套环境里可用」的证据，而不是截图。

   ⚠️ 内容用 h() 而不是 SFC，是为了让这个文件同时充当
      「不用构建工具也能用」的最小示例。
   ============================================================ */

function mountProse(): void {
  const host = document.getElementById("quick-prose");
  if (!host) return;

  createApp({
    render: () =>
      h(UiProse, null, {
        default: () => [
          h("h3", null, "组件渲染检查"),
          h("p", null, [
            "这段文字的字体、行高、段间距来自 ",
            h("code", null, ".prose"),
            " 与设计令牌，不是本页单独写的样式。看到它在，说明组件、样式入口和字体三件事都通了。",
          ]),
          h("div", { class: "note" }, [
            h("b", null, "如果这段挤在一起或字号不对，"),
            "先回到第 06 节按五项检查逐条核对，而不是在这里调样式。",
          ]),
        ],
      }),
  }).mount(host);
}

/* ---------- ② 图标 ---------- */

const UI_ICONS = ["search", "plus", "trash", "settings", "bell", "calendar", "download", "loader-2"];
const BRAND_ICONS = ["github", "wechat", "alipay", "bilibili"];
const SIZES = [16, 20, 24, 32, 48] as const;

function mountIcons(): void {
  const host = document.getElementById("quick-icons");
  if (!host) return;

  createApp({
    render: () =>
      h("div", { class: "quick-icons__inner" }, [
        h("div", { class: "quick-icons__row" }, [
          h("span", { class: "quick-icons__lab" }, "界面图标 · 默认 20px"),
          h(
            "div",
            { class: "quick-icons__items" },
            UI_ICONS.map((name) =>
              h("span", { class: "quick-icons__item", title: name }, [
                h(UiIcon, { name }),
                h("code", null, name),
              ]),
            ),
          ),
        ]),
        h("div", { class: "quick-icons__row" }, [
          h("span", { class: "quick-icons__lab" }, "品牌 logo · brand"),
          h(
            "div",
            { class: "quick-icons__items" },
            BRAND_ICONS.map((name) =>
              h("span", { class: "quick-icons__item", title: name }, [
                h(UiIcon, { name, brand: true }),
                h("code", null, name),
              ]),
            ),
          ),
        ]),
        h("div", { class: "quick-icons__row" }, [
          h("span", { class: "quick-icons__lab" }, "五个尺寸 · 16 / 20 / 24 / 32 / 48"),
          h(
            "div",
            { class: "quick-icons__items" },
            SIZES.map((size) =>
              h("span", { class: "quick-icons__item" }, [
                h(UiIcon, { name: "search", size }),
                h("code", null, String(size)),
              ]),
            ),
          ),
        ]),
      ]),
  }).mount(host);
}

/* ---------- ③ 组件样例 ---------- */

function mountComponents(): void {
  const host = document.getElementById("quick-components");
  if (!host) return;

  createApp({
    render: () =>
      h("div", { class: "quick-comps" }, [
        h(UiCard, {
          title: "UiCard",
          text: "卡片：标题 + 正文，可点击时渲染成 a。",
        }),
        h(UiCard, {
          title: "UiCard · interactive",
          text: "传 interactive + href 时整张卡可点，带 hover 阴影。",
          interactive: true,
          href: "#",
        }),
        h(UiCard, {
          title: "UiCard · flat",
          text: "flat 去掉边框与背景，用于嵌套场景。",
          flat: true,
        }),
        h("div", { class: "quick-comps__wide" }, [
          h(UiSteps, {
            items: [
              { label: "填资料" },
              { label: "选方案" },
              { label: "确认" },
            ],
            active: 1,
          }),
        ]),
        h("div", { class: "quick-comps__wide" }, [
          h(UiList, {
            items: [
              { title: "订单已提交", desc: "2026-10-20 10:32", meta: "完成" },
              { title: "等待审核", desc: "预计 1 个工作日", meta: "进行中" },
            ],
          }),
        ]),
        h("div", { class: "quick-comps__wide" }, [
          h(UiEmpty, {
            icon: "list-search",
            title: "没有找到匹配的内容",
            desc: "试试更换关键词，或清除筛选条件",
          }),
        ]),
      ]),
  }).mount(host);
}

function mountAll(): void {
  mountProse();
  mountIcons();
  mountComponents();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", mountAll, { once: true });
} else {
  mountAll();
}
