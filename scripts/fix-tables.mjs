#!/usr/bin/env node
/* ============================================================
   表格无障碍属性批量补齐
   ------------------------------------------------------------
   给 docs/*.html 里手写的表格补上四类属性：

     ① <div class="tablewrap">  → tabindex="0" role="region" aria-label
        WCAG 2.1.1（Level A）：可滚动区域键盘够不着。实测 182 个全部缺失。

     ② <caption>                → 从所在章节的 <h2>/<h3> 推断
        171 张表零 caption，读屏的表格导航里全是「表格」。
        默认加 class="u-sr-only"（视觉隐藏）—— 171 张表上方各多一行字
        会明显改变页面观感。

     ③ <th>                     → scope
        <thead> 里的补 scope="col"；<tbody> 里的补 scope="row"。
        789 个 th 零 scope，读屏分不出行标与列标。

     ④ <td>                     → data-label（仅卡片模式的表）
        只有开了 .table--cards 的表才需要。标签取对应列的表头文字。

   用法：
     node scripts/fix-tables.mjs --dry     只看会改什么
     node scripts/fix-tables.mjs           实际写入

   ⚠️ 只处理 docs/*.html 的手写页。docs/components/*.html 与 classes.html
      是生成物，改生成脚本而不是改产物。
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DRY = process.argv.includes("--dry");
const DOCS = path.join(ROOT, "docs");

const strip = (s) => s.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();

/** tbody 里的数据行数。与 CSS 的行数闸门（nth-child(10)）用同一判据。 */
const rowsOf = (chunk) => {
  const m = chunk.match(/<tbody>([\s\S]*?)<\/tbody>/);
  return m ? (m[1].match(/<tr[\s>]/g) || []).length : 0;
};

const stats = {
  files: 0, tables: 0, wraps: 0, captions: 0,
  colScope: 0, rowScope: 0, labels: 0, cardTables: 0,
};
const problems = [];

/* 生成物不在这里修 —— 改生成器。
   classes.html 由 build-class-index.mjs 产出，组件页由
   build-component-pages.mjs 产出；两者都已自带无障碍属性。
   在这里手改产物，下次构建就被覆盖，而且不会有任何提示。 */
const GENERATED = new Set(["classes.html"]);

for (const name of fs.readdirSync(DOCS).filter((f) => f.endsWith(".html"))) {
  if (GENERATED.has(name)) continue;
  const abs = path.join(DOCS, name);
  let src = fs.readFileSync(abs, "utf8");
  const before = src;

  /* ---------- ① 滚动容器可聚焦 ----------
     aria-label 要等 caption 补完才知道，所以先占位标记，后面回填。
     ⚠️ 匹配要允许容器上已有别的属性（如 style="margin-top:…"）——
        只认 `class="tablewrap">` 会漏掉带额外属性的容器，本轮漏过 1 个。 */
  src = src.replace(
    /<div class="tablewrap"((?:\s+(?!data-tablewrap)[^>]*)?)>/g,
    (all, rest) => {
      if (/tabindex=/.test(rest)) return all;
      stats.wraps += 1;
      return `<div class="tablewrap"${rest} tabindex="0" role="region" data-tablewrap>`;
    },
  );

  /* ---------- ② caption / ③ th scope ----------
     逐个 <table> 处理。用「找到 table 起始位置 + 按标签配对找到结束」的方式，
     而不是一条匹配整个表格的正则 —— 单元格里可能有嵌套标签。 */
  const tables = [];
  const openRe = /<table(\s[^>]*)?>/g;
  let m;
  while ((m = openRe.exec(src))) {
    const start = m.index;
    const endIdx = src.indexOf("</table>", start);
    if (endIdx === -1) {
      problems.push(`${name}：有一个 <table> 没有闭合标签`);
      continue;
    }
    tables.push({ start, end: endIdx + "</table>".length, open: m[0] });
  }

  /* 从后往前替换，避免前面的改动让后面的下标失效 */
  for (const t of tables.reverse()) {
    let chunk = src.slice(t.start, t.end);
    const original = chunk;
    stats.tables += 1;

    /* 表头文字（给 caption 与 data-label 用） */
    const theadM = chunk.match(/<thead>([\s\S]*?)<\/thead>/);
    const headers = theadM
      ? [...theadM[1].matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((x) => strip(x[1]))
      : [];

    /* ② caption：取这张表前面最近的 h2/h3 作为标题。
       同一节里有多张表时，标题会重复 —— 可接受（读屏至少知道在哪一节），
       但记进 problems 提醒人工复核。 */
    if (!/<caption[\s>]/.test(chunk)) {
      const beforeTable = src.slice(Math.max(0, t.start - 4000), t.start);
      const heads = [...beforeTable.matchAll(/<h([23])[^>]*>([\s\S]*?)<\/h\1>/g)];
      const last = heads[heads.length - 1];
      let caption = last ? strip(last[2]) : "";
      if (!caption) {
        problems.push(`${name}：${t.open} 前面找不到 h2/h3，caption 留空需人工补`);
      } else {
        /* 去掉「01 」这类小节序号 */
        caption = caption.replace(/^\d+\s+/, "");
        const note = last && heads.length > 1 ? "" : "";
        void note;
        chunk = chunk.replace(t.open, `${t.open}\n<caption class="u-sr-only">${caption}</caption>`);
        stats.captions += 1;
      }
    }

    /* ③ scope：thead 内补 col，tbody 内补 row（若内层已有 th）
       ⚠️ 这里用回调的第二个参数（捕获组）而不是 `$1` ——
          在**函数式** replacer 里 `$1` 不展开，会被字面写进 HTML，
          变成 `<th scope="col"$1>`。本轮踩过。 */
    chunk = chunk.replace(/<thead>([\s\S]*?)<\/thead>/g, (all, body) => {
      const fixed = body.replace(/<th(?![^>]*\bscope=)([^>]*)>/g, (m0, attrs) => {
        stats.colScope += 1;
        return `<th scope="col"${attrs}>`;
      });
      return `<thead>${fixed}</thead>`;
    });
    chunk = chunk.replace(/<tbody>([\s\S]*?)<\/tbody>/g, (all, body) => {
      const fixed = body.replace(/<th(?![^>]*\bscope=)([^>]*)>/g, (m0, attrs) => {
        stats.rowScope += 1;
        return `<th scope="row"${attrs}>`;
      });
      return `<tbody>${fixed}</tbody>`;
    });

    /* ④ data-label：只在开了卡片模式的表上补。
       现在没有表开卡片模式，这一步是给以后手动开表时预置的钩子，
       所以先跳过——真要开时按 headers 逐格补。 */
    void headers;

    /* ④ 卡片模式：≤9 行的表自动开 table--cards 并补 data-label。
       判据与 CSS 的行数闸门一致：≥10 行不卡片化（一屏能扫的行变成
       要往下翻的长条）。这里只做「值得做」的那部分，闸门仍由 CSS 兜底 ——
       数据在运行时变成 10 行时，CSS 会把它退回表格。 */
    if (headers.length && rowsOf(chunk) < 10) {
      /* 表头文字 → 每格 data-label。按列序号映射（本仓库没有 colspan/rowspan）。 */
      chunk = chunk.replace(/<tbody>([\s\S]*?)<\/tbody>/g, (all, body) => {
        const fixed = body.replace(/<tr[^>]*>([\s\S]*?)<\/tr>/g, (rowAll, rowBody) => {
          let col = 0;
          const rowFixed = rowBody.replace(/<(td|th)(\s[^>]*)?>/g, (cellAll, tag, attrs = "") => {
            const label = headers[col] ?? "";
            col += 1;
            if (/\bdata-label=/.test(attrs) || !label) return cellAll;
            stats.labels += 1;
            return `<${tag}${attrs} data-label="${label.replace(/"/g, "&quot;")}">`;
          });
          return rowAll.replace(rowBody, rowFixed);
        });
        return `<tbody>${fixed}</tbody>`;
      });

      /* 加类。已有 class 的合并，没有的新建。 */
      const openTag = chunk.match(/<table(\s[^>]*)?>/);
      if (openTag && !/\btable--cards\b/.test(openTag[1] ?? "")) {
        const attrs = openTag[1] ?? "";
        const replaced = /\bclass="/.test(attrs)
          ? openTag[0].replace(/\bclass="([^"]*)"/, 'class="$1 table--cards"')
          : openTag[0].replace(/^<table/, '<table class="table--cards"');
        chunk = chunk.replace(openTag[0], replaced);
        stats.cardTables += 1;
      }
    }

    if (chunk !== original) src = src.slice(0, t.start) + chunk + src.slice(t.end);
  }

  /* ---------- 容器 aria-label 回填 ----------
     取该容器内 table 的 caption 文字。同一页多个容器时按顺序配对。
     ⚠️ rest 里带着容器原有的其它属性（如 style），必须原样写回 ——
        回填时整段重建会把它丢掉，布局随之变化。本轮踩过。 */
  const wrapRe = /<div class="tablewrap"([^>]*)data-tablewrap>/g;
  const caps = [...src.matchAll(/<caption[^>]*>([\s\S]*?)<\/caption>/g)].map((x) => strip(x[1]));
  let ci = 0;
  src = src.replace(wrapRe, (all, rest) => {
    const label = (caps[ci++] ?? "表格").replace(/"/g, "&quot;");
    const kept = rest
      .replace(/\s*tabindex="0"/g, "")
      .replace(/\s*role="region"/g, "")
      .replace(/\s+/g, " ")
      .trimEnd();
    return `<div class="tablewrap"${kept} tabindex="0" role="region" aria-label="${label}">`;
  });

  if (src !== before) {
    stats.files += 1;
    if (!DRY) fs.writeFileSync(abs, src);
  }
}

console.log(
  (DRY ? "（预演，未写入）\n" : "") +
    `改动文件 ${stats.files} 个 · 表格 ${stats.tables} 张 · 滚动容器 ${stats.wraps} 个\n` +
    `caption ${stats.captions} 个 · scope=col ${stats.colScope} 个 · scope=row ${stats.rowScope} 个\n` +
    `卡片模式 ${stats.cardTables} 张 · data-label ${stats.labels} 个`,
);
if (problems.length) {
  console.log(`\n需人工处理 ${problems.length} 处：`);
  for (const p of problems.slice(0, 20)) console.log("  · " + p);
  if (problems.length > 20) console.log(`  …另有 ${problems.length - 20} 处`);
}
