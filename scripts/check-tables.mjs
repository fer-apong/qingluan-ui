#!/usr/bin/env node
/* ============================================================
   表格无障碍与结构检查
   ------------------------------------------------------------
   守四件事，全都是「页面上看不出来，只有键盘与读屏用户会撞上」的缺陷：

     ① 每个 <table> 都有 <caption>
        没有它，读屏的表格导航里全是「表格」，用户分不清哪张是哪张。

     ② 每个 <th> 都有 scope（col / row）
        没有它，读屏把每个单元格念成孤立的值，读者不知道这一格属于哪列。
        <thead> 外的 <th> 允许 scope="row"（行标题）。

     ③ 每个横向滚动容器可聚焦
        tabindex="0" + role="region" + aria-label。
        可滚动区域键盘够不着是 WCAG 2.1.1（Level A）——
        axe 规则 scrollable-region-focusable。

     ④ 开了卡片模式的表，每个 <td>/<th> 都有 data-label
        卡片模式靠它生成「标签：值」。漏一个，那一格在卡片里就没有标签。

   为什么写成检查：这四类缺陷在宽屏浏览器里**完全看不出来**。
   视觉验收发现不了，只有把无障碍树读出来才看得见。

   用法：
     node scripts/check-tables.mjs
     node scripts/check-tables.mjs --list    只列出，不判失败
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LIST_ONLY = process.argv.includes("--list");

const problems = [];
const stats = { files: 0, tables: 0, th: 0, wraps: 0, cardTables: 0 };

/* 收集扫描目标：手写页 + 组件页产物。
   组件页是生成物，但它同样会被读者打开 —— 生成器不修，这里就会报。 */
const targets = [];
for (const dir of ["docs", path.join("docs", "components")]) {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) continue;
  for (const f of fs.readdirSync(abs)) {
    if (f.endsWith(".html")) targets.push(path.join(abs, f));
  }
}
targets.push(path.join(ROOT, "docs", "classes.html"));

/* 把 <pre> 整段剥掉：代码块里演示的表格是转义文本，不是真表格 */
const stripPre = (s) => s.replace(/<pre[\s\S]*?<\/pre>/g, "");

for (const abs of targets) {
  if (!fs.existsSync(abs)) continue;
  const rel = path.relative(ROOT, abs).split(path.sep).join("/");
  const src = stripPre(fs.readFileSync(abs, "utf8"));
  if (!src.includes("<table")) continue;
  stats.files += 1;

  /* 逐张表处理 */
  const opens = [...src.matchAll(/<table(\s[^>]*)?>/g)];
  for (const o of opens) {
    const start = o.index;
    const end = src.indexOf("</table>", start);
    if (end === -1) {
      problems.push(`${rel}:${start} <table> 未闭合`);
      continue;
    }
    const chunk = src.slice(start, end);
    stats.tables += 1;
    const lineOf = (i) => src.slice(0, start + i).split("\n").length;

    /* ① caption */
    if (!/<caption[\s>]/.test(chunk)) {
      problems.push(`${rel}:${lineOf(0)} 表格没有 <caption> —— 读屏的表格导航分不清它`);
    }

    /* ② scope */
    for (const th of chunk.matchAll(/<th(\s[^>]*)?>/g)) {
      stats.th += 1;
      const attrs = th[1] ?? "";
      if (!/\bscope=/.test(attrs)) {
        problems.push(`${rel}:${lineOf(th.index)} <th> 缺 scope —— 读屏不知道这一格属于哪一行/列`);
      }
    }

    /* ④ 卡片表的 data-label */
    const isCards = /class="[^"]*\btable--cards\b/.test(o[1] ?? "");
    if (isCards) {
      stats.cardTables += 1;

      /* 表头为空的列不参与判定 —— 那一列是对照维度名（`| | 按钮 tone |`），
         生成器有意不给它 data-label（空标签在卡片里只剩一个「：」）。
         要按**列序号**判断，所以先数出哪些列的表头是空的。 */
      const theadM = chunk.match(/<thead>([\s\S]*?)<\/thead>/);
      const headerTexts = theadM
        ? [...theadM[1].matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) =>
            m[1].replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim(),
          )
        : [];
      const emptyCols = new Set(
        headerTexts.flatMap((t, i) => (t === "" ? [i] : [])),
      );

      /* 逐行数格子，才能知道每格属于第几列。 */
      for (const rowM of chunk.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
        const rowBody = rowM[1];
        if (/<th[^>]*scope="col"/.test(rowBody)) continue; /* 表头行 */
        let col = 0;
        for (const cell of rowBody.matchAll(/<(td|th)(\s[^>]*)?>/g)) {
          const attrs = cell[2] ?? "";
          const thisCol = col;
          col += 1;
          if (emptyCols.has(thisCol)) continue;
          if (!/\bdata-label=/.test(attrs)) {
            problems.push(
              `${rel}:${lineOf(rowM.index + cell.index)} 卡片模式下 <${cell[1]}> 缺 data-label —— 那一格在卡片里没有标签`,
            );
          }
        }
      }
    }
  }

  /* ③ 滚动容器可聚焦 */
  for (const w of src.matchAll(/<div class="tablewrap"([^>]*)>/g)) {
    stats.wraps += 1;
    const attrs = w[1] ?? "";
    if (!/\btabindex="0"/.test(attrs)) {
      problems.push(
        `${rel}:${src.slice(0, w.index).split("\n").length} .tablewrap 缺 tabindex="0" —— 键盘够不到被裁掉的列（WCAG 2.1.1）`,
      );
    }
    if (!/\brole="region"/.test(attrs) || !/\baria-label=/.test(attrs)) {
      problems.push(
        `${rel}:${src.slice(0, w.index).split("\n").length} .tablewrap 缺 role="region" 或 aria-label —— 聚焦时念不出这是哪张表`,
      );
    }
  }
}

/* ---------- ⑤ 卡片模式的行数闸门必须在 ----------
   ≥10 行的表不能卡片化（一屏能扫的行变成要往下翻的长条）。
   这条由 CSS 的 :has 闸门实现，删掉它不会报任何错 —— 只会让所有长表
   在手机上变成 10 屏卡片。所以这里守一句：闸门选择器必须还在。 */
{
  const css = fs.readFileSync(path.join(ROOT, "src", "styles", "components.css"), "utf8");
  if (!/\.table--cards:not\(:has\(tbody\s*>\s*tr:nth-child\(10\)\)\)/.test(css)) {
    problems.push(
      "components.css 里找不到卡片模式的行数闸门 " +
        "(.table--cards:not(:has(tbody > tr:nth-child(10)))) —— " +
        "删掉它会让 ≥10 行的表也卡片化，手机上变成 10 屏长条",
    );
  }
}

const summary =
  `${stats.files} 个文件 / ${stats.tables} 张表 / ${stats.th} 个 th / ` +
  `${stats.wraps} 个滚动容器 / ${stats.cardTables} 张卡片表`;

if (LIST_ONLY) {
  console.log(`\n${summary}`);
  process.exit(0);
}

if (problems.length) {
  console.error(`\n✗ 表格无障碍（${problems.length} 项）：`);
  for (const p of problems.slice(0, 25)) console.error(`  · ${p}`);
  if (problems.length > 25) console.error(`  …另有 ${problems.length - 25} 项`);
  console.error(
    "\n  caption / scope / tabindex / data-label 在宽屏浏览器里都看不出来，\n" +
      "  只有键盘与读屏用户会撞上。手写页可跑 node scripts/fix-tables.mjs 批量补。\n",
  );
  process.exit(1);
}

console.log(`\n✓ 表格无障碍完整（${summary}）`);
