#!/usr/bin/env node
/* ============================================================
   图标 sprite 生成器
   ─────────────────────────────────────────────────────────
   把 Iconify 的图标数据转成本地 SVG sprite，供 <UiIcon> 使用。

   为什么不在运行时用 @iconify/vue：
   它默认从 api.iconify.design 拉图标 —— 那是网络依赖。
   设计系统不能假设使用方联网，也不能让首屏多一次跨域请求。
   所以改为构建期生成本地文件。

   为什么选这两个集合：
     Tabler Icons  6286 个界面图标，MIT，24×24 网格，线性描边
     Simple Icons  3739 个品牌 logo，CC0，单色填充

   为什么不只用一套：UI 图标是 stroke 描边，品牌 logo 是 fill 填充，
   绘制方式不同，混在同一套渲染规则里会互相打架。分开维护、
   分开渲染，是唯一正确的做法。

   ── 为什么默认只发布精选集 ──
   全量 sprite 实测：tabler.svg 2.1 MB、brands.svg 4.7 MB，
   gzip 后仍有 2.2 MB。挂在每个页面上不可接受，而真实项目
   用到的图标通常只有 30–80 个。

   用法：
     node scripts/build-icons.mjs              精选集（默认，约 300 个）
     node scripts/build-icons.mjs --full       全量（体积大，谨慎）
     node scripts/build-icons.mjs --add=a,b    精选集 + 追加
     node scripts/build-icons.mjs --list=lock  在 6000+ 里搜名字

   输出：
     src/icons/tabler.svg      界面图标 sprite
     src/icons/brands.svg      品牌 logo sprite
     src/icons/manifest.json   图标清单与授权信息
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "src", "icons");

const FULL = process.argv.includes("--full");
const ADD = process.argv
  .filter((a) => a.startsWith("--add="))
  .flatMap((a) => a.slice(6).split(","))
  .map((s) => s.trim())
  .filter(Boolean);
const LIST = process.argv.filter((a) => a.startsWith("--list=")).map((a) => a.slice(7))[0];

/* ------------------------------------------------------------
   精选界面图标 —— 按场景分类，只挑真的会用到的
   ------------------------------------------------------------ */

const UI_ICONS = {
  navigation: [
    "menu-2", "x", "chevron-down", "chevron-up", "chevron-left", "chevron-right",
    "arrow-left", "arrow-right", "arrow-up", "arrow-down",
    "arrow-back", "arrow-forward", "arrow-narrow-left", "arrow-narrow-right",
    "arrow-up-right", "external-link", "corner-down-left", "corner-down-right",
    "home", "dashboard", "layout-sidebar", "layout-sidebar-left-expand", "layout-sidebar-right-expand",
    "layout-grid", "layout-list", "layout-columns", "layout-rows",
    "maximize", "minimize", "arrow-autofit-width", "arrow-autofit-height",
  ],
  searchFilter: [
    "search", "filter", "filter-off", "adjustments", "adjustments-horizontal",
    "sort-ascending", "sort-descending",
    "list-search", "zoom-in", "zoom-out", "zoom-reset",
  ],
  action: [
    "plus", "minus", "check", "edit", "edit-circle", "trash", "trash-x",
    "copy", "clipboard", "clipboard-check", "clipboard-list", "cut",
    "download", "upload", "share", "share-2", "share-3", "send",
    "refresh", "reload", "rotate-clockwise", "rotate-clockwise-2",
    "dots", "dots-vertical", "dots-circle-horizontal",
    "pin", "pinned", "pinned-off", "star", "star-filled", "heart", "heart-filled",
    "bookmark", "bookmark-filled", "flag", "flag-filled",
    "archive", "restore", "duplicate", "drag-drop", "grip-vertical", "grip-horizontal",
    "select-all", "select", "cursor-text", "plus-minus",
  ],
  state: [
    "info-circle", "info-square", "alert-circle", "alert-triangle", "alert-square",
    "circle-check", "circle-check-filled", "circle-x", "circle-x-filled",
    "square-check", "square-x", "circle-dashed", "progress",
    "loader", "loader-2", "loader-3", "hourglass", "clock", "clock-hour-4",
    "help-circle", "help", "shield-check", "shield-x", "shield", "shield-lock",
    "ban", "lock", "lock-open", "key", "fingerprint",
    "eye", "eye-off", "eye-check", "eye-x",
  ],
  user: [
    "user", "users", "user-circle", "user-plus", "user-minus", "user-check",
    "user-x", "user-exclamation", "user-shield", "id", "id-badge-2",
    "login", "logout", "door-enter", "door-exit",
    "users-group", "friends", "man", "woman", "accessible",
  ],
  mediaFile: [
    "photo", "photo-off", "photo-plus", "video", "video-off", "music", "microphone",
    "file", "file-text", "file-plus", "file-x", "file-check", "file-download", "file-upload",
    "folder", "folder-open", "folder-plus", "folder-x", "folder-check",
    "paperclip", "link", "unlink",
    "player-play", "player-pause", "player-stop", "player-skip-back", "player-skip-forward",
    "volume", "volume-off", "volume-2", "volume-3", "headphones",
    "camera", "camera-off", "screen-share", "screen-share-off",
  ],
  data: [
    "chart-bar", "chart-line", "chart-pie", "chart-dots", "chart-area",
    "chart-histogram", "trending-up", "trending-down",
    "table", "table-options", "columns", "list", "list-details",
    "database", "database-off", "cloud", "cloud-upload", "cloud-download",
    "server", "server-2", "stack", "binary", "code", "braces", "terminal",
    "number", "percentage", "calculator", "sum",
  ],
  communication: [
    "mail", "mail-opened", "mail-forward", "mail-plus",
    "phone", "phone-call", "phone-off", "phone-plus",
    "message", "message-circle", "message-dots", "message-plus",
    "bell", "bell-off", "bell-ringing", "notification",
    "map-pin", "map-pin-filled", "map", "location", "compass", "route",
    "globe", "world", "language",
  ],
  device: [
    "device-desktop", "device-mobile", "device-tablet", "device-watch",
    "devices", "keyboard", "mouse", "printer",
    "wifi", "wifi-off", "bluetooth", "battery", "battery-charging", "power",
    "brightness", "brightness-up", "brightness-down", "moon", "sun", "sun-high",
    "settings", "settings-2", "adjustments-alt", "tool", "tools",
    "bug", "activity", "heartbeat", "cpu", "memory",
  ],
  commerce: [
    "shopping-cart", "shopping-cart-plus", "shopping-bag", "credit-card",
    "receipt", "receipt-2", "invoice", "cash", "coin", "wallet",
    "tag", "tags", "discount", "gift", "truck", "truck-delivery",
    "package", "box", "building", "building-store", "briefcase",
    "report", "report-analytics",
  ],
  time: [
    "calendar", "calendar-event", "calendar-plus", "calendar-check", "calendar-x",
    "clock-2", "clock-play", "alarm", "stopwatch",
    "history", "hourglass-low", "hourglass-high", "recycle", "repeat",
  ],
  misc: [
    "circle-plus", "circle-minus",
    "dots-diagonal", "dots-diagonal-2", "circle", "circle-filled",
    "square", "square-filled", "triangle", "hexagon",
    "palette", "brush", "pencil", "wand",
    "sparkles", "flame", "leaf", "seedling", "plant", "tree",
    "coffee", "cup", "cake", "building-community", "school", "certificate",
    "book", "books", "notebook", "notes",
  ],
};

/* 分类必须互斥：图标墙按类显示数量，同一个图标出现在两类里，
   12 类相加就会大于实际图标数，页面上看起来像算错了。 */
{
  const seen = new Map();
  for (const [group, names] of Object.entries(UI_ICONS)) {
    for (const name of names) seen.set(name, [...(seen.get(name) ?? []), group]);
  }
  const dup = [...seen].filter(([, groups]) => groups.length > 1);
  if (dup.length) {
    console.error(
      `⚠ 图标分类重复：${dup.map(([n, g]) => `${n}（${g.join(" / ")}）`).join("、")}`,
    );
    process.exit(1);
  }
}

/* ------------------------------------------------------------
   精选品牌 logo
   注意：Simple Icons 用英文品牌名，微博是 sinaweibo 不是 weibo。
   ------------------------------------------------------------ */

const BRAND_ICONS = [
  /* 国际平台 */
  "github", "google", "apple", "windows", "x", "linkedin", "youtube",
  "instagram", "facebook", "telegram", "discord", "slack", "twitter",
  "amazon", "microsoft", "meta", "adobe", "reddit", "pinterest",
  "tiktok", "spotify", "netflix", "twitch", "whatsapp", "medium",
  /* 中国平台 */
  "wechat", "sinaweibo", "alipay", "qq", "bilibili", "zhihu",
  "xiaohongshu", "taobao", "kuaishou", "douban", "baidu",
  /* 开发与协作 */
  "npm", "vite", "vuedotjs", "typescript", "nodedotjs", "javascript",
  "docker", "kubernetes", "gitlab", "gitee", "notion", "figma",
  "react", "angular", "svelte", "tailwindcss", "sass", "webpack",
  "python", "rust", "go", "php", "mysql", "postgresql",
  "redis", "mongodb", "nginx", "linux", "ubuntu", "debian",
  /* 云服务 */
  "vercel", "netlify", "cloudflare", "digitalocean", "heroku",
];

/* ------------------------------------------------------------
   工具
   ------------------------------------------------------------ */

function nameToId(prefix, name) {
  // 品牌加 brand- 前缀，避免与界面图标撞名
  return prefix === "simple-icons" ? `i-brand-${name}` : `i-${name}`;
}

function resolveIcon(collection, name) {
  const direct = collection.icons[name];
  if (direct) return direct;
  const alias = collection.aliases?.[name];
  if (!alias) return null;
  if (alias.body) return alias;
  if (alias.parent) return collection.icons[alias.parent] ?? null;
  return null;
}

function buildSymbol(collection, name, id) {
  const icon = resolveIcon(collection, name);
  if (!icon?.body) return null;
  const w = collection.width ?? 24;
  const h = collection.height ?? 24;
  return `  <symbol id="${id}" viewBox="0 0 ${w} ${h}">${icon.body}</symbol>`;
}

function writeSprite(file, symbols, header) {
  const content = `<?xml version="1.0" encoding="UTF-8"?>
<!--
${header}

  注意：这是严格 XML，注释里不能出现连续两个连字符。
  BEM 类名（如 icon-24）含双连字符，写进这里会让整个 sprite 静默失效。
-->
<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute;overflow:hidden" aria-hidden="true">
${symbols.join("\n")}
</svg>
`;
  fs.writeFileSync(file, content);
  return Buffer.byteLength(content, "utf8");
}

/* ------------------------------------------------------------
   搜索模式：只列名字，不生成文件
   ------------------------------------------------------------ */

const tabler = require("@iconify-json/tabler/icons.json");
const brands = require("@iconify-json/simple-icons/icons.json");

if (LIST) {
  const re = new RegExp(LIST, "i");
  const t = Object.keys(tabler.icons).filter((n) => re.test(n));
  const b = Object.keys(brands.icons).filter((n) => re.test(n));
  console.log(`界面图标匹配 "${LIST}"：${t.length} 个`);
  console.log(t.slice(0, 60).join(", "));
  if (t.length > 60) console.log(`… 另有 ${t.length - 60} 个`);
  console.log(`\n品牌图标匹配 "${LIST}"：${b.length} 个`);
  console.log(b.slice(0, 40).join(", "));
  process.exit(0);
}

/* ------------------------------------------------------------
   主流程
   ------------------------------------------------------------ */

fs.mkdirSync(OUT_DIR, { recursive: true });

function collectNames(groups, collection, extras) {
  const wanted = FULL ? Object.keys(collection.icons) : Object.values(groups).flat();
  const all = [...new Set([...wanted, ...extras])];
  const missing = all.filter((n) => !resolveIcon(collection, n));
  if (missing.length) {
    console.warn(`⚠ 未找到 ${missing.length} 个图标：${missing.slice(0, 12).join(", ")}${missing.length > 12 ? " …" : ""}`);
  }
  return all.filter((n) => resolveIcon(collection, n));
}

const uiNames = collectNames(UI_ICONS, tabler, ADD.filter((n) => resolveIcon(tabler, n)));
const brandNames = collectNames({ b: BRAND_ICONS }, brands, ADD.filter((n) => resolveIcon(brands, n)));

const uiSymbols = uiNames.map((n) => buildSymbol(tabler, n, nameToId("tabler", n))).filter(Boolean);
const brandSymbols = brandNames.map((n) => buildSymbol(brands, n, nameToId("simple-icons", n))).filter(Boolean);

const uiSize = writeSprite(
  path.join(OUT_DIR, "tabler.svg"),
  uiSymbols,
  `Tabler Icons · ${uiSymbols.length} 个界面图标
  来源：https://github.com/tabler/tabler-icons
  授权：MIT —— Copyright (c) 2020-2026 Paweł Kuna
  此版权声明是 MIT 的强制要求，随文件分发，不要删除。
  规格：24×24 视框、线性描边、currentColor`,
);

const brandSize = writeSprite(
  path.join(OUT_DIR, "brands.svg"),
  brandSymbols,
  `Simple Icons · ${brandSymbols.length} 个品牌 logo
  来源：https://github.com/simple-icons/simple-icons
  授权：CC0 1.0（公有领域，无需署名）
  规格：24×24 视框、单色填充、currentColor`,
);

const manifest = {
  generated: new Date().toISOString(),
  mode: FULL ? "full" : "curated",
  collections: {
    tabler: {
      name: "Tabler Icons",
      license: "MIT",
      copyright: "Copyright (c) 2020-2026 Paweł Kuna",
      url: "https://github.com/tabler/tabler-icons",
      count: uiSymbols.length,
    },
    brands: {
      name: "Simple Icons",
      license: "CC0-1.0",
      url: "https://github.com/simple-icons/simple-icons",
      count: brandSymbols.length,
    },
  },
  categories: FULL
    ? null
    : Object.fromEntries(
        Object.entries(UI_ICONS).map(([k, v]) => [k, v.filter((n) => resolveIcon(tabler, n))]),
      ),
  icons: { ui: [...uiNames].sort(), brand: [...brandNames].sort() },
};
fs.writeFileSync(path.join(OUT_DIR, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");

const kb = (n) => (n / 1024).toFixed(1) + " KB";
const gz = (file) => zlib.gzipSync(fs.readFileSync(file)).length;

console.log(`图标 sprite 已生成（${manifest.mode}）`);
console.log(`  tabler.svg  ${String(uiSymbols.length).padStart(5)} 个  ${kb(uiSize)}  (gzip ${kb(gz(path.join(OUT_DIR, "tabler.svg")))})`);
console.log(`  brands.svg  ${String(brandSymbols.length).padStart(5)} 个  ${kb(brandSize)}  (gzip ${kb(gz(path.join(OUT_DIR, "brands.svg")))})`);
console.log(`  合计        ${kb(uiSize + brandSize)}  (gzip ${kb(gz(path.join(OUT_DIR, "tabler.svg")) + gz(path.join(OUT_DIR, "brands.svg")))})`);
