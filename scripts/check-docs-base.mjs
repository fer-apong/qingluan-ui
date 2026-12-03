#!/usr/bin/env node
/* ============================================================
   文档站 base 一致性检查
   ------------------------------------------------------------
   构建产物里的资源路径是绝对的（`/assets/main-xxx.js`、
   CSS 里的 `url(/assets/xxx.woff2)`）。如果 `DOCS_BASE` 与产物路径
   对不上，部署后会**整站无样式** —— 而构建成功、检查全绿。

   实测踩过的形态：Git Bash 把 `DOCS_BASE=/ui-docs/` 转换成
   `C:/Program Files/Git/ui-docs/`，产物里出现
   `src="/C:/Program Files/Git/ui-docs/assets/main-xxx.js"`，
   部署后 100 个字体、所有 JS/CSS 全部 404。

   这条检查读**产物**，断言：
     · HTML 里每个 `/` 开头的 src/href 都以 base 开头
     · CSS 里每个 `url(/...)` 都以 base 开头
     · base 里不含 Windows 路径残留（盘符、空格目录）

   用法：
     node scripts/check-docs-base.mjs
     DOCS_BASE=/ui-docs/ node scripts/check-docs-base.mjs
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./lib/component-docs.mjs";

const DIST = path.join(ROOT, "dist-docs");

/* 与 docs/vite.config.ts 同一个算法 —— 两处不一致会得出相反的结论，
   所以这里特意复刻而不是 import（那个文件是 TS + Vite 配置，读不了）。 */
function normalizeBase(raw) {
  const v = (raw || "/").trim();
  if (v === "" || v === "/") return "/";
  const lead = v.startsWith("/") ? v : `/${v}`;
  return lead.endsWith("/") ? lead : `${lead}/`;
}

const base = normalizeBase(process.env.DOCS_BASE);

if (!fs.existsSync(path.join(DIST, "docs", "index.html"))) {
  /* 干净 clone 后还没构建过 —— 这不是失败，`check` 要在那种状态下也能过。
     这条检查读的是产物，没产物就没得查；真正需要它的是部署前，
     那时一定刚跑过 build:docs（check:all 里排在 build:docs 之后）。 */
  console.log("· 文档站 base 检查跳过（还没有 dist-docs，先跑 npm run build:docs）");
  process.exit(0);
}

const problems = [];

/* ---------- ① base 本身是否被污染 ---------- */
/* Git Bash 的 MSYS 路径转换会把它变成 C:/Program Files/Git/... */
if (/^[A-Za-z]:[\/]/.test(base) || base.includes("Program Files")) {
  problems.push(
    `DOCS_BASE 被转成了 Windows 路径：${base}\n` +
      `  Git Bash 里必须加 MSYS_NO_PATHCONV=1：\n` +
      `    MSYS_NO_PATHCONV=1 DOCS_BASE=/ui-docs/ npm run build:docs`,
  );
}

/* ---------- ② HTML 里的绝对路径 ---------- */
const htmlFiles = [];
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith(".html")) htmlFiles.push(p);
  }
}
walk(path.join(DIST, "docs"));

let checkedAttrs = 0;
for (const file of htmlFiles) {
  const text = fs.readFileSync(file, "utf8");
  const rel = path.relative(DIST, file).split(path.sep).join("/");
  for (const m of text.matchAll(/(?:src|href)="(\/[^"]*)"/g)) {
    checkedAttrs++;
    if (!m[1].startsWith(base)) {
      problems.push(`${rel}：${m[1]} 不以 base "${base}" 开头`);
    }
  }
}

/* ---------- ③ CSS 里的 url(/...) ---------- */
const cssFiles = fs
  .readdirSync(path.join(DIST, "assets"))
  .filter((f) => f.endsWith(".css"))
  .map((f) => path.join(DIST, "assets", f));

let checkedUrls = 0;
for (const file of cssFiles) {
  const text = fs.readFileSync(file, "utf8");
  for (const m of text.matchAll(/url\((\/[^)]*)\)/g)) {
    checkedUrls++;
    if (!m[1].startsWith(base)) {
      problems.push(`${path.basename(file)}：url(${m[1]}) 不以 base "${base}" 开头`);
    }
  }
}

/* ---------- 报告 ---------- */
if (problems.length) {
  console.error(`\n✗ 文档站的 base 与产物不符（${problems.length} 项）：`);
  for (const p of problems.slice(0, 12)) console.error(`  · ${p}`);
  if (problems.length > 12) console.error(`  … 另有 ${problems.length - 12} 项`);
  console.error(
    "\n  这类问题的症状是「构建成功、检查全绿、部署后整站无样式」——\n" +
      "  构建产物里的绝对路径与 DOCS_BASE 对不上，资源全部 404。\n",
  );
  process.exit(1);
}

console.log(
  `✓ 文档站 base 一致（base "${base}"；HTML 属性 ${checkedAttrs} 个、` +
    `CSS url() ${checkedUrls} 个，${htmlFiles.length} 页）`,
);
