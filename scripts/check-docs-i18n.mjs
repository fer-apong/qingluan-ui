#!/usr/bin/env node
/* ============================================================
   页面双语字典对账
   ------------------------------------------------------------
   文档站的手写页可以标 data-i18n（正文双语，见 docs/page-i18n.js），
   每个标了的页面必须在页尾带一份 application/json 的 data-page-i18n
   字典。这件事没有机器守着必然漂移：键写了、值忘填、字典漏了页面
   要的键 —— 英文模式下就是「有的词换过去了、有的词还是中文」，
   中文模式下什么毛病都看不出来。

   本脚本查四件事，全部是能算出来的：

     ① 字典可解析，strings 是对象，每个值是非空字符串
     ② 双向对账：页面引用的键（data-i18n / -html / -attrs / -label）
        与字典键完全一致 —— 少了译不出来，多了是死键
     ③ data-i18n-attrs 的形状必须是 "属性:键;属性:键"，冒号后要有键
     ④ 页面标了 data-i18n* 却没带字典 —— 半成品翻译，判失败

   没有 data-i18n 的页面不翻译，完全合法（未译页由运行时挂横幅）。

   用法：
     node scripts/check-docs-i18n.mjs
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DOCS = path.join(ROOT, "docs");

/* 与 check-structure.mjs 同一范围：docs 根的手写页，不含 components/ */
const pages = fs
  .readdirSync(DOCS)
  .filter((f) => f.endsWith(".html"))
  .sort();

const errors = [];
let checked = 0;

/* 页面里所有 data-i18n* 属性引用到的键。data-i18n-attrs 的值是
   "属性:键;属性:键"，键取冒号后面的部分。 */
function usedKeys(html) {
  const keys = new Set();
  const plain = html.matchAll(/\bdata-i18n(?:-html)?="([^"]+)"/g);
  for (const m of plain) keys.add(m[1]);
  const attrs = html.matchAll(/\bdata-i18n-attrs="([^"]+)"/g);
  for (const m of attrs) {
    for (const pair of m[1].split(";")) {
      const at = pair.indexOf(":");
      if (at <= 0) {
        continue; /* 形状错误，下面单独报 */
      }
      keys.add(pair.slice(at + 1).trim());
    }
  }
  const labels = html.matchAll(/\bdata-i18n-label="([^"]+)"/g);
  for (const m of labels) keys.add(m[1]);
  return keys;
}

/* data-i18n-attrs 形状检查：每一节必须有 "属性:键" */
function badAttrsShapes(html, file) {
  const bad = [];
  for (const m of html.matchAll(/\bdata-i18n-attrs="([^"]+)"/g)) {
    for (const pair of m[1].split(";")) {
      const at = pair.indexOf(":");
      if (at <= 0 || !pair.slice(at + 1).trim() || !pair.slice(0, at).trim()) {
        bad.push(`data-i18n-attrs="${m[1]}"`);
      }
    }
  }
  for (const b of bad) errors.push(`${file}: ${b} 的形状必须是 "属性:键;…"`);
}

for (const file of pages) {
  const html = fs.readFileSync(path.join(DOCS, file), "utf8");
  const hasMarks = /\bdata-i18n(?:-html|-attrs|-label)?=/.test(html);
  const dictMatch = html.match(
    /<script type="application\/json" data-page-i18n>([\s\S]*?)<\/script>/,
  );

  if (!hasMarks && !dictMatch) continue; /* 未翻译页，合法 */
  checked++;

  if (!hasMarks && dictMatch) {
    errors.push(`${file}: 带了 data-page-i18n 字典但页面里没有任何 data-i18n 标记（字典是死键）`);
    continue;
  }
  if (hasMarks && !dictMatch) {
    errors.push(`${file}: 页面标了 data-i18n 但没有 data-page-i18n 字典（半成品翻译）`);
    continue;
  }

  let dict;
  try {
    dict = JSON.parse(dictMatch[1]);
  } catch (e) {
    errors.push(`${file}: data-page-i18n 不是合法 JSON（${e.message}）`);
    continue;
  }
  const strings = dict.strings;
  if (!strings || typeof strings !== "object" || Array.isArray(strings)) {
    errors.push(`${file}: 字典缺 strings 对象`);
    continue;
  }

  badAttrsShapes(html, file);

  const dictKeys = Object.keys(strings);
  const empty = dictKeys.filter((k) => typeof strings[k] !== "string" || !strings[k].trim());
  if (empty.length) {
    errors.push(`${file}: 这些键的英文值是空的：${empty.join(", ")}`);
  }

  const used = usedKeys(html);
  const missing = [...used].filter((k) => !(k in strings));
  const unused = dictKeys.filter((k) => !used.has(k));
  if (missing.length) {
    errors.push(`${file}: 页面引用了字典里没有的键：${missing.join(", ")}`);
  }
  if (unused.length) {
    errors.push(`${file}: 字典里有页面没引用的死键：${unused.join(", ")}`);
  }
}

if (errors.length) {
  console.error(`✗ 页面双语字典有问题（${errors.length} 项）：`);
  for (const e of errors) console.error(`  · ${e}`);
  console.error(
    "\n键的两端必须严格对上：页面引用的每个键都要有非空英文值，\n" +
      "字典里的每个键都要被页面引用。未翻译的页面不要标 data-i18n。\n",
  );
  process.exit(1);
}

console.log(`✓ 页面双语字典对账（${checked} 页已翻译 / ${pages.length} 页扫描）`);
