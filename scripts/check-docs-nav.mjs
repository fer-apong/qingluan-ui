#!/usr/bin/env node
/* ============================================================
   文档站导航完整性检查
   ------------------------------------------------------------
   对账三份清单，它们必须是同一组页面：

     docs/vite.config.ts             PAGES      ← 构建哪些页、check-overflow 测哪些页
     docs/src/docs/site.ts           NAV_LINKS  ← 侧栏顺序、文字、图标
     docs/src/docs/DocsSidebar.vue   GROUPS     ← 每个页面落在哪一组

   为什么需要它：新增一个页面要改三处，漏掉任何一处都**不报错**。

     · 漏 PAGES      → 页面不构建，check-overflow 不测它
     · 漏 NAV_LINKS  → 页面能访问，但侧栏里没有入口
     · 漏 GROUPS     → NAV_LINKS 里有，但被白名单过滤掉，侧栏里看不到

   第三条最隐蔽：GROUPS 用 files.includes(link.file) 做过滤，没被任何
   一组收进去的页面会被静默丢弃 —— 页面存在、构建正常、所有检查全过，
   只是读者找不到它。pages.html 就踩过这一条。

   另外查三件相关的：
     · NAV_LINKS 里的图标必须真实存在（写错名字时 UiIcon 静默不画）
     · 侧栏顺序与 NAV_LINKS 顺序一致（GROUPS 只是切段，不该重排）
     · GROUPS 里不能有 NAV_LINKS 不认识的页面

   用法：
     node scripts/check-docs-nav.mjs
     node scripts/check-docs-nav.mjs --list    只列出，不判失败
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LIST_ONLY = process.argv.includes("--list");

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const problems = [];

/* ---------- ① 构建清单：docs/vite.config.ts 的 PAGES ---------- */
const viteCfg = read("docs/vite.config.ts");
const pagesBlock = viteCfg.match(/const PAGES\s*=\s*\[([\s\S]*?)\];/);
if (!pagesBlock) {
  problems.push("docs/vite.config.ts 里找不到 const PAGES = [...]");
}
const built = new Set(
  [...(pagesBlock?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((m) => m[1] + ".html"),
);
/* 组件页由 componentPages 展开，slug 来自构建脚本生成的 component-nav.ts。
   ⚠️ 生成文件里是带引号的键（`"slug": "calendar"`）。正则不认引号时
      一个 slug 都匹配不到，于是 46 个组件页从来没被这项检查对账过 ——
      「日历被归进表单」就是在这段时间里漏过去的（分类错了，但不缺项）。 */
const navTs = read("docs/src/docs/component-nav.ts");
const navSlugs = [...navTs.matchAll(/"slug":\s*"([^"]+)"/g)].map((m) => m[1]);
if (navSlugs.length === 0) {
  problems.push(
    "component-nav.ts 里一个 slug 都没解析出来 —— 正则与该文件格式不匹配，" +
      "组件页的对账会全部空转",
  );
}
for (const slug of navSlugs) built.add("components/" + slug + ".html");

/* ---------- ② 导航清单：site.ts 的 NAV_LINKS ---------- */
const siteTs = read("docs/src/docs/site.ts");
const navBlock = siteTs.match(/NAV_LINKS:\s*NavLink\[\]\s*=\s*\[([\s\S]*?)\n\];/);
if (!navBlock) {
  problems.push("docs/src/docs/site.ts 里找不到 NAV_LINKS 数组");
}

/* 首页写作 { ...HOME, icon: "home" } —— 展开具名常量，字面量正则抓不到。
   先解析 HOME 的定义，再处理展开项。 */
const homeMatch = siteTs.match(
  /export const HOME:\s*NavLink\s*=\s*\{\s*file:\s*"([^"]+)"\s*,\s*label:\s*"([^"]+)"/,
);
const HOME = homeMatch ? { file: homeMatch[1], label: homeMatch[2] } : null;
if (!HOME) {
  problems.push("site.ts 里找不到 HOME 的定义 —— 导航检查靠它展开首页项");
}

const navEntries = [];
for (const raw of (navBlock?.[1] ?? "").split("\n")) {
  const line = raw.trim();

  const spread = line.match(/\{\s*\.\.\.HOME\s*,\s*icon:\s*"([^"]+)"\s*\}/);
  if (spread) {
    if (HOME) navEntries.push({ ...HOME, icon: spread[1] });
    continue;
  }

  const lit = line.match(
    /\{\s*file:\s*"([^"]+)"\s*,\s*label:\s*"([^"]+)"(?:\s*,\s*icon:\s*"([^"]+)")?/,
  );
  if (lit) navEntries.push({ file: lit[1], label: lit[2], icon: lit[3] ?? null });
}
const navFiles = new Set(navEntries.map((e) => e.file));

/* ---------- ③ 分组白名单：DocsSidebar.vue 的 GROUPS ---------- */
const sidebar = read("docs/src/docs/DocsSidebar.vue");
const groupsBlock = sidebar.match(/const GROUPS[^=]*=\s*\[([\s\S]*?)\n\];/);
if (!groupsBlock) {
  problems.push("DocsSidebar.vue 里找不到 GROUPS 数组");
}
const grouped = [];
for (const g of (groupsBlock?.[1] ?? "").matchAll(
  /\{\s*id:\s*"([^"]+)"\s*,\s*title:\s*"([^"]+)"\s*,\s*files:\s*\[([^\]]*)\]/g,
)) {
  const files = [...g[3].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  for (const f of files) grouped.push({ group: g[2], file: f });
}
const groupedFiles = new Set(grouped.map((g) => g.file));

/* ---------- 对账 ----------
   组件页在「组件」分组下按分类展开（COMPONENT_NAV），不走 GROUPS，
   所以对账时把 components/* 排除在「必须在 GROUPS 里」之外。 */
const rootPages = (set) => [...set].filter((f) => !f.startsWith("components/"));

for (const f of rootPages(built)) {
  if (!navFiles.has(f)) {
    problems.push(
      f + "：在 PAGES 里会被构建，但 NAV_LINKS 里没有它 —— 读者在侧栏找不到入口",
    );
  }
}
for (const f of rootPages(navFiles)) {
  if (!groupedFiles.has(f)) {
    problems.push(
      f + "：在 NAV_LINKS 里，但没有被 GROUPS 的任何一组收进去 —— 侧栏会静默过滤掉它",
    );
  }
}
for (const f of navFiles) {
  if (!built.has(f)) {
    problems.push(f + "：NAV_LINKS 里有，但 PAGES 里没有 —— 侧栏链接会 404");
  }
}
for (const { group, file } of grouped) {
  if (!navFiles.has(file)) {
    problems.push(
      file + "：出现在 GROUPS 的「" + group + "」组，但 NAV_LINKS 里没有 —— 这一组会少一项",
    );
  }
}

/* ---------- ③b 每个组件页必须归进一个分类 ----------
   CATEGORIES（docs/build-component-pages.mjs）是侧栏分组的唯一来源。
   落不进任何分类的页面会被并进「其他」—— 能看，但分类等于没定；
   而分类里写错一个 slug 也只是悄悄多出一项空分类。两种都查。 */
const genSrc = read("docs/build-component-pages.mjs");
const catSlugs = new Set();
for (const block of genSrc.matchAll(/slugs:\s*\[([\s\S]*?)\]/g)) {
  for (const m of block[1].matchAll(/"([a-z0-9-]+)"/g)) {
    if (catSlugs.has(m[1])) {
      problems.push("组件页 " + m[1] + " 同时出现在两个分类里 —— 侧栏会重复一项");
    }
    catSlugs.add(m[1]);
  }
}
const mdSlugs = fs
  .readdirSync(path.join(ROOT, "docs-dev", "components"))
  .filter((f) => f.endsWith(".md") && f !== "README.md")
  .map((f) => f.replace(/\.md$/, ""));
for (const slug of mdSlugs) {
  if (!catSlugs.has(slug)) {
    problems.push(
      "components/" + slug + ".html：有组件页，但 build-component-pages.mjs 的 " +
        "CATEGORIES 里没有它 —— 会被并进「其他」，分类等于没定",
    );
  }
}
for (const slug of catSlugs) {
  if (!mdSlugs.includes(slug)) {
    problems.push(
      "CATEGORIES 里的 " + slug + " 没有对应的组件页" +
        "（docs-dev/components/" + slug + ".md 不存在）—— 多半是 slug 拼错了",
    );
  }
}

/* ---------- ④ 图标必须真实存在 ----------
   UiIcon 拿到不存在的名字时静默不画，侧栏那一项就会缺图标而没有报错。 */
const iconSrc = read("src/icons/data.generated.ts");
const iconNames = new Set(
  [...iconSrc.matchAll(/^\s{2}"([^"]+)":/gm)].map((m) => m[1]),
);
for (const e of navEntries) {
  if (e.icon && !iconNames.has(e.icon)) {
    problems.push(
      "NAV_LINKS 的「" + e.label + "」用了不存在的图标 \"" + e.icon + "\" —— UiIcon 会静默不画",
    );
  }
}

/* ---------- ⑤ 侧栏顺序必须与 NAV_LINKS 一致 ----------
   GROUPS 只负责「切成哪几段」，不负责重排。 */
const navOrder = navEntries.map((e) => e.file).filter((f) => !f.startsWith("components/"));
const groupOrder = grouped.map((g) => g.file).filter((f) => !f.startsWith("components/"));
const firstDiff = navOrder.findIndex((f, i) => groupOrder[i] !== f);
if (firstDiff !== -1) {
  problems.push(
    "GROUPS 的页面顺序与 NAV_LINKS 不一致（第一个不同在第 " + (firstDiff + 1) + " 项：" +
      "NAV_LINKS 是 " + navOrder[firstDiff] + "，GROUPS 是 " +
      (groupOrder[firstDiff] ?? "缺失") + "）—— GROUPS 只切段，不重排",
  );
}

/* ---------- 输出 ---------- */
const summary =
  built.size + " 个构建页 / " + navEntries.length + " 个导航项 / " +
  grouped.length + " 个分组项";

if (LIST_ONLY) {
  console.log("\n导航清单（" + summary + "）\n");
  for (const { group, file } of grouped) console.log("  " + group.padEnd(4) + " " + file);
  process.exit(0);
}

if (problems.length) {
  console.error("\n✗ 文档站导航（" + problems.length + " 项）：");
  for (const p of problems) console.error("  · " + p);
  console.error(
    "\n  新增页面要同时改三处：docs/vite.config.ts 的 PAGES、\n" +
      "  docs/src/docs/site.ts 的 NAV_LINKS、DocsSidebar.vue 的 GROUPS。\n" +
      "  GROUPS 是白名单，漏了它页面会存在但侧栏里看不到。\n" +
      "  新增组件页改两处：docs-dev/components/<slug>.md，以及\n" +
      "  docs/build-component-pages.mjs 的 CATEGORIES（决定落在哪个分类）。\n",
  );
  process.exit(1);
}

console.log("\n✓ 文档站导航一致（" + summary + "）");
