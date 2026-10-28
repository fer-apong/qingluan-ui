#!/usr/bin/env node
/* ============================================================
   图标目录生成器 —— 给「图标选择器」页面用
   ─────────────────────────────────────────────────────────
   输入：@iconify-json/tabler、@iconify-json/simple-icons（devDependencies）
   输出：docs/icon-data/
     catalog.json      两个库的总数与分片数
     ui-names.json     界面图标名（排序后，用于搜索与定位分片）
     ui-0.json …       每个分片 { 图标名: 符号内部标记 }
     brand-names.json  品牌图标名
     brand-0.json …

   为什么按分片存而不是一个大文件：
     全量 10,025 个图标约 6.5 MB（gzip 2.2 MB），一个文件打开页面就卡住。
     按 400 个一片切开后单片约 40 KB（gzip），只加载当前看到的那一片。

   为什么名字单独出一个文件：
     搜索要在全库范围里匹配，但不需要图标内容。名字索引 143 KB
     （gzip 38 KB），一次加载；命中后再按需拉那一片的内容。

   用法：
     node scripts/build-icon-catalog.mjs            重新生成
     node scripts/build-icon-catalog.mjs --check    只校验是否最新
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "docs", "icon-data");
const CHECK = process.argv.includes("--check");

/* 分片按「字节预算」切，不按固定个数。
   两个库的路径长度差四倍：Tabler 平均每条 body 286 字节，
   Simple Icons 是 1,237 字节（品牌 logo 的路径复杂得多）。
   按固定 400 个切，品牌片会是 480 KB —— 打开就卡；
   按字节切则两套都稳定在 ~120 KB 一片。 */
const CHUNK_BYTES = 120 * 1024;

const SETS = [
  { key: "ui", pkg: "@iconify-json/tabler/icons.json", label: "界面图标 · Tabler", license: "MIT" },
  { key: "brand", pkg: "@iconify-json/simple-icons/icons.json", label: "品牌 logo · Simple Icons", license: "CC0 1.0" },
];

/* 路径上写死的 stroke-width 必须剥掉 —— 它是呈现属性，会压过 CSS
   继承来的 .icon（1.5）与 .icon--48（1.25）。与 build-icon-data.mjs
   的处理保持一致，否则选择器里看到的粗细和实际用起来不一样。 */
const cleanBody = (body) => body.trim().replace(/\s*stroke-width="[^"]*"/g, "");

function buildSet({ pkg }) {
  /* 必须指向 icons.json：包主入口导出的是包装对象，不是图标表 */
  const data = require(pkg);
  const names = Object.keys(data.icons).sort();

  /* 选择器导出的文件只写「名字 → 标记」，视框由 UiIcon 按 24×24 处理。
     混进别的视框时导出会变形，且没有任何地方会报错 —— 在这里拦住。 */
  const offGrid = names.filter((n) => {
    const icon = data.icons[n];
    return (icon.width ?? data.width) !== 24 || (icon.height ?? data.height) !== 24;
  });
  if (offGrid.length) {
    throw new Error(
      `${pkg} 里有 ${offGrid.length} 个图标不是 24×24 视框（${offGrid.slice(0, 5).join("、")}），` +
        `选择器的导出格式还不支持非 24 视框。`,
    );
  }

  const chunks = [];
  let current = {};
  let bytes = 0;

  for (const name of names) {
    const body = cleanBody(data.icons[name].body);
    /* JSON 里每条大约 body + 名字 + 引号逗号，估得松一点没关系 */
    const cost = Buffer.byteLength(body) + name.length + 8;
    if (bytes + cost > CHUNK_BYTES && Object.keys(current).length) {
      chunks.push(JSON.stringify(current, null, 0) + "\n");
      current = {};
      bytes = 0;
    }
    current[name] = body;
    bytes += cost;
  }
  if (Object.keys(current).length) chunks.push(JSON.stringify(current, null, 0) + "\n");
  /* 每片的条目数：页面用它把「名字序号」换算成「第几片」，
     不必再存一份 name→chunk 的映射（那会多出 200 KB）。 */
  const counts = chunks.map((c) => Object.keys(JSON.parse(c)).length);
  return { names, chunks, counts };
}

const built = SETS.map((s) => ({ ...s, ...buildSet(s) }));

/* 不写生成日期：写了之后 --check 每到第二天就会报「内容过期」，
   而内容其实一个字都没变。图标库版本变化已经体现在数量与分片上。 */
const catalog = {
  chunkBytes: CHUNK_BYTES,
  note: "由 scripts/build-icon-catalog.mjs 生成，请勿手工编辑。",
  sets: Object.fromEntries(
    built.map((s) => [
      s.key,
      {
        label: s.label,
        license: s.license,
        total: s.names.length,
        chunks: s.chunks.length,
        /* 每片的实际条目数不固定（按字节切的），页面靠 counts 换算片号 */
        counts: s.counts,
        chunkBytes: CHUNK_BYTES,
      },
    ]),
  ),
};

/* ---------- 写入或校验 ---------- */
const files = new Map();
files.set("catalog.json", JSON.stringify(catalog, null, 2) + "\n");
for (const s of built) {
  files.set(`${s.key}-names.json`, JSON.stringify(s.names) + "\n");
  s.chunks.forEach((json, i) => files.set(`${s.key}-${i}.json`, json));
}

if (CHECK) {
  const problems = [];
  for (const [name, content] of files) {
    const p = path.join(OUT_DIR, name);
    if (!fs.existsSync(p)) {
      problems.push(`缺文件 ${name}`);
      continue;
    }
    if (fs.readFileSync(p, "utf8") !== content) problems.push(`内容过期 ${name}`);
  }
  /* 多出来的分片（图标变少时）也要报，否则会残留旧数据 */
  if (fs.existsSync(OUT_DIR)) {
    for (const f of fs.readdirSync(OUT_DIR)) {
      if (!files.has(f)) problems.push(`多余文件 ${f}`);
    }
  }
  if (problems.length) {
    console.error(`✗ 图标目录与图标库不同步（${problems.length} 处）：`);
    for (const p of problems.slice(0, 6)) console.error(`    ${p}`);
    console.error("  运行 node scripts/build-icon-catalog.mjs 重新生成");
    process.exit(1);
  }
  const total = built.reduce((a, s) => a + s.names.length, 0);
  console.log(`✓ 图标目录已同步（${total} 个图标，${built.reduce((a, s) => a + s.chunks.length, 0)} 个分片）`);
  process.exit(0);
}

fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(OUT_DIR, { recursive: true });
for (const [name, content] of files) {
  fs.writeFileSync(path.join(OUT_DIR, name), content, "utf8");
}

const kb = (n) => `${(n / 1024).toFixed(0)} KB`;
for (const s of built) {
  const bytes = s.chunks.reduce((a, c) => a + Buffer.byteLength(c), 0);
  const names = Buffer.byteLength(JSON.stringify(s.names));
  console.log(
    `${s.key.padEnd(6)} ${String(s.names.length).padStart(6)} 个 · ` +
    `${String(s.chunks.length).padStart(2)} 片 · ` +
    `内容 ${kb(bytes)} · 名字索引 ${kb(names)}`,
  );
}
console.log(`✓ 写出 ${path.relative(ROOT, OUT_DIR)}/（${files.size} 个文件）`);
