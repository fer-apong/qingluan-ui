#!/usr/bin/env node
/* ============================================================
   文档站类名完整性检查
   ------------------------------------------------------------
   对账一件事：文档站模板里用到的 `docs-*` 类，必须在样式表里有定义。

   为什么需要它：改布局时把 `docs-toc__*` 那 6 条规则整段删掉了，
   页内目录变成浏览器默认的蓝色带下划线链接 ——
   · `npm run check` 只看结构配对与产物新鲜度，不查样式是否存在
   · `check:overflow` 只看溢出，样式丢了反而更不可能溢出
   · `classes.html` 会把这些类标成「未演示」，但那不报错

   结果是「模板有、样式无」这个盲区只能靠肉眼发现，而肉眼恰好
   最容易被「页面结构看起来还在」骗过去。

   `docs-*` 前缀同时也把它与发布类（.card / .btn）区分开：
   发布类的定义在 src/styles，由 build-class-index 负责对账。

   用法：
     node scripts/check-docs-classes.mjs
     node scripts/check-docs-classes.mjs --list   只列出，不判失败
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LIST_ONLY = process.argv.includes("--list");

/* 定义来源：三份样式表 + 构建期注入的内联样式都不在这里，只有 CSS */
const STYLE_FILES = [
  "docs/docs.css",
  "docs/nav.css",
  "docs/components/components-page.css",
];

/* 使用来源：模板、入口脚本、外壳注入、以及各页的演示样式 */
const USAGE_FILES = [
  "docs/src/docs/DocsSidebar.vue",
  "docs/src/docs/DocsToolbar.vue",
  "docs/src/docs/DocsToc.vue",
  "docs/src/docs/DocsFooter.vue",
  "docs/src/docs/DocsLoading.vue",
  "docs/src/docs/main.ts",
  "docs/src/docs/shell-state.ts",
  "docs/vite.config.ts",
];

/* 不是类名、或由运行时拼接而非 CSS 承接的标识符 —— 逐个说明理由，
   不要用「白名单」这个词：这个仓库的立场是规则措辞做到零豁免
   （见 DEVELOPMENT.md §9），例外必须是可解释的标记，而不是宽容。 */
const NOT_A_CLASS = {
  "docs-root-redirect": "vite 插件名，不是类名",
  "docs-shell": "vite 插件名，不是类名",
  "docs-sidebar-mode": "localStorage 键与 data 属性名，不是类名",
  "docs-sidebar": "挂载点 id（#docs-sidebar），由 id 选择器承接",
  "docs-header": "挂载点 id（#docs-header），由 id 选择器承接",
  "docs-footer": "挂载点 id（#docs-footer），由 id 选择器承接",
  "docs-gutter": "CSS 变量名 --docs-gutter，不是类名",
  "docs-toc": "组件根元素的类，规则写在 .docs-columns__toc 上（同一元素两个类）",
};

function read(rel) {
  const abs = path.join(ROOT, rel);
  return fs.existsSync(abs) ? fs.readFileSync(abs, "utf8") : "";
}

/* ---------- 1. 收集已定义的类名 ---------- */

const defined = new Set();
for (const file of STYLE_FILES) {
  const text = read(file).replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of text.matchAll(/\.(docs-[a-zA-Z0-9_-]+)/g)) defined.add(m[1]);
}

/* id 选择器也算「有承接」—— #docs-header 这类挂载点在 HTML 里是 id */
const ids = new Set();
for (const file of STYLE_FILES) {
  const text = read(file).replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of text.matchAll(/#(docs-[a-zA-Z0-9_-]+)/g)) ids.add(m[1]);
}

/* ---------- 2. 收集模板里用到的类名 ---------- */

/** 从 `class="a b"` 与 `:class="{ 'a': x }"` 里取；动态片段取静态前缀。 */
function usedClasses(text) {
  const out = new Set();

  const add = (raw) => {
    for (const token of raw.split(/\s+/)) {
      if (!token) continue;
      /* 动态拼接：docs-toc__item--h${item.level} → docs-toc__item--h
         保留前缀，后面按「有类名以它开头」判定 */
      const cut = token.split("${")[0];
      if (!cut.startsWith("docs-")) continue;
      out.add(cut);
    }
  };

  for (const m of text.matchAll(/class="([^"]*)"/g)) add(m[1]);
  for (const m of text.matchAll(/:class="([^"]*)"/g)) {
    /* :class="{ 'docs-toc__link--active': x }" —— 取引号里的标识符 */
    for (const t of m[1].matchAll(/'([a-zA-Z][a-zA-Z0-9_-]*)'/g)) add(t[1]);
    for (const t of m[1].matchAll(/`([^`]*)`/g)) add(t[1]);
  }
  /* vite.config.ts 里的外壳是字符串拼接的 HTML */
  for (const m of text.matchAll(/'([^']*class="[^"]*"[^']*)'/g)) {
    const inner = /class="([^"]*)"/.exec(m[1]);
    if (inner) add(inner[1]);
  }

  return out;
}

const used = new Set();
for (const file of USAGE_FILES) {
  for (const cls of usedClasses(read(file))) used.add(cls);
}

/* ---------- 3. 对账 ---------- */

const missing = [];
for (const cls of used) {
  if (NOT_A_CLASS[cls]) continue;
  if (defined.has(cls)) continue;
  if (ids.has(cls)) continue;
  /* 动态前缀：只要有某个已定义类名以它开头就算命中 */
  let hit = false;
  for (const d of defined) {
    if (d.startsWith(cls)) { hit = true; break; }
  }
  if (!hit) missing.push(cls);
}

if (LIST_ONLY) {
  console.log(`\n已定义 ${defined.size} 个 docs-* 类，模板用到 ${used.size} 个`);
  console.log(missing.length ? `\n缺样式：\n  ${missing.join("\n  ")}` : "\n全部有定义。");
  console.log("");
  process.exit(0);
}

if (missing.length) {
  console.error(`\n✗ 模板里有 ${missing.length} 个 docs-* 类没有对应样式：`);
  for (const cls of missing) {
    const where = USAGE_FILES.filter((f) => read(f).includes(cls));
    console.error(`  · .${cls}   （出现在 ${where.join(", ") || "?"}）`);
  }
  console.error("\n  类名要写在 docs/docs.css（或 nav.css）里才有样式。");
  console.error("  删布局区块时容易把整段规则一起带走 —— 症状是元素退回浏览器默认外观，");
  console.error("  结构还在、不报错、也不溢出。\n");
  process.exit(1);
}

console.log(`✓ 文档站类名完整（${used.size} 个模板类全部有定义）`);
