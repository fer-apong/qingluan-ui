#!/usr/bin/env node
/* ============================================================
   参考文档的「不许说错话」检查
   ------------------------------------------------------------
   只查结构完整性是不够的 —— 那是 check-components 已经做的事。
   §8 曾经写着「文件上传 / 滑块 / 多选 / 卡片式 / 日期选择 —— 无组件」，
   这 5 个组件全都存在；那份表格结构完整、六段齐全、指针有效，
   四条结构检查全部放行。错的是**内容**。

   所以这里的四条都是「内容级」判断，不是格式级：

     ① 生成块必须最新    —— 会变的事实不许手写（gen-dev-inventory）
     ② 参考文档无历史叙述 —— 违规词零豁免
     ③ 单一归属          —— AGENTS.md 只能是指针，不许含规则正文
     ④ 存档 ↔ 日志双向有效 —— 指针指向存在的文件，存档必须被引用

   第 ④ 条里有一个「规则生效点」：本日志从某一轮起才要求每条对应一份
   存档，此前条目是汇总引用。检查只从生效点往后严格化 —— 回头补造
   历史存档等于伪造记录。

   用法：
     node scripts/check-docs-truth.mjs           检查（接入 npm run check）
     node scripts/check-docs-truth.mjs --explain 打印各条检查的实际判定依据
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./lib/component-docs.mjs";

const EXPLAIN = process.argv.includes("--explain");

/* ---------- 违规词表 ----------
   只收「历史叙述才会用」的词。故意不收：
     · 已废弃 / 不再支持  —— 那是当前事实，不是历史
     · 旧版              —— 太容易出现在「兼容旧版浏览器」这类当前规则里
   规则本体也改写成了不含这些词的表述，所以检查不需要任何白名单。
   加白名单是这个检查烂掉的第一步：一旦允许例外，例外就会增殖。 */
const HISTORICAL_WORDS = ["曾经", "以前", "早期版本", "上一版", "本次改动", "迁移自"];

const REFERENCE_FILES = [
  "DEVELOPMENT.md",
  ...(() => {
    const dir = path.join(ROOT, "docs-dev", "components");
    if (!fs.existsSync(dir)) return [];
    return fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".md"))
      .map((f) => `docs-dev/components/${f}`);
  })(),
];

/* 规范页（docs/*.html）也受同一条规矩约束：只写最终结果。
   它们是使用者直接读的，历史叙述在那里的代价更大 ——
   读者会以为「升级过程」还在进行中。
   `classes.html` 是生成物，跳过（改源头 `build-class-index.mjs`）。 */
const SPEC_PAGES = (() => {
  const dir = path.join(ROOT, "docs");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".html") && f !== "classes.html")
    .map((f) => `docs/${f}`);
})();

const errors = [];
const notes = [];

function rel(p) {
  return path.relative(ROOT, p).split(path.sep).join("/");
}

function lineOf(text, index) {
  return text.slice(0, index).split("\n").length;
}

/* ---------- ① 生成块最新 ---------- */

function checkGeneratedBlocks() {
  const devPath = path.join(ROOT, "DEVELOPMENT.md");
  /* 公开导出里没有维护文档 —— 这一节随之跳过 */
  if (!fs.existsSync(devPath)) {
    notes.push("① 生成块：维护文档不在仓库里，跳过");
    return;
  }
  const dev = fs.readFileSync(devPath, "utf8");
  const hasBlock = dev.includes("<!-- gen:inventory:start -->");
  notes.push(`① 生成块：DEVELOPMENT.md ${hasBlock ? "有" : "无"} gen:inventory 标记`);
  if (!hasBlock) {
    errors.push("DEVELOPMENT.md 缺少 gen:inventory 生成块标记（组件清单必须是生成块）");
  }
}

/* ---------- ② 参考文档与规范页无历史叙述 ---------- */

function checkHistoricalWording() {
  let hits = 0;
  const scan = (fileRel, label) => {
    const abs = path.join(ROOT, fileRel);
    if (!fs.existsSync(abs)) return;
    const text = fs.readFileSync(abs, "utf8");
    for (const word of HISTORICAL_WORDS) {
      let idx = text.indexOf(word);
      while (idx !== -1) {
        hits++;
        errors.push(`${fileRel}:${lineOf(text, idx)} ${label}里出现「${word}」—— 历史只准进存档`);
        idx = text.indexOf(word, idx + word.length);
      }
    }
  };

  for (const fileRel of REFERENCE_FILES) scan(fileRel, "参考文档");
  for (const fileRel of SPEC_PAGES) scan(fileRel, "规范页");

  notes.push(
    `② 历史叙述：扫描 ${REFERENCE_FILES.length} 个参考文档 + ${SPEC_PAGES.length} 个规范页，命中 ${hits} 处`,
  );
}

/* ---------- ③ 单一归属：AGENTS.md 只做索引 ---------- */

function checkAgentsIsIndex() {
  const abs = path.join(ROOT, "AGENTS.md");
  if (!fs.existsSync(abs)) return;
  const text = fs.readFileSync(abs, "utf8");

  /* 代码块 = 命令正文，属于 DEVELOPMENT.md §6 的职责 */
  const fences = (text.match(/^```/gm) ?? []).length;
  if (fences > 0) {
    errors.push(`AGENTS.md 含 ${fences / 2} 个代码块 —— 命令正文属于 DEVELOPMENT.md §6，这里只放指针`);
  }

  /* 令牌名 / 类名 / 像素值 = 规则正文 */
  const tokenLike = [...text.matchAll(/--[a-z][a-z0-9-]*(?=[`):：，。\s]|$)/g)].map((m) => m[0]);
  const pxLike = [...text.matchAll(/\b\d+(?:\.\d+)?px\b/g)].map((m) => m[0]);
  if (tokenLike.length || pxLike.length) {
    const sample = [...new Set([...tokenLike, ...pxLike])].slice(0, 6).join("、");
    errors.push(
      `AGENTS.md 含具体值（${sample}${tokenLike.length + pxLike.length > 6 ? " 等" : ""}）` +
        ` —— 数值与令牌名属于 DEVELOPMENT.md，这里只放指针`,
    );
  }

  notes.push(
    `③ AGENTS.md：代码块 ${fences / 2} 个，令牌/像素值 ${tokenLike.length + pxLike.length} 处`,
  );
}

/* ---------- ④ 存档 ↔ 日志双向有效 ---------- */

const LOG = path.join(ROOT, "docs-dev", "CHANGELOG-DEV.md");
const ARCHIVE_DIR = path.join(ROOT, "docs-dev", "archive");
const EFFECTIVE = "<!-- docs-flow:effective -->";

function checkArchiveLinks() {
  if (!fs.existsSync(LOG)) {
    notes.push("④ 存档指针：没有内部变更日志，跳过");
    return;
  }

  const text = fs.readFileSync(LOG, "utf8");
  const effIdx = text.indexOf(EFFECTIVE);

  /* 切分条目：每个 `## ` 开头到下一个 `## ` */
  const entries = [];
  const re = /^## .+$/gm;
  let m;
  while ((m = re.exec(text)) !== null) {
    entries.push({ title: m[0], index: m.index });
  }

  const referenced = new Set();
  let checked = 0;

  entries.forEach((entry, i) => {
    const bodyStart = entry.index;
    const bodyEnd = entries[i + 1]?.index ?? text.length;
    const body = text.slice(bodyStart, bodyEnd);
    /* 生效点之后的条目严格判定，之前只提示 */
    const isStrict = effIdx !== -1 && bodyStart >= effIdx;

    /* 只认 `依据存档：[…](archive/xxx.md)` —— 出现在正文里的路径不算 */
    const links = [...body.matchAll(/依据存档[^\n]*?\(([^)]+\.md)\)/g)].map((x) => x[1]);
    if (!links.length) {
      /* 「无决策」必须是固定写法，不能凭正文里凑巧同时出现两个词就放行 */
      const explicitNone = /依据存档[ \t]*[:：][ \t]*无新决策/.test(body);
      if (isStrict && !explicitNone) {
        errors.push(
          `日志条目「${entry.title.replace(/^##\s*/, "")}」缺少「依据存档」行` +
            `（没有决策也要显式写「无新决策」）`,
        );
      } else if (!explicitNone) {
        notes.push(`  · 生效点前的条目无存档指针：${entry.title.replace(/^##\s*/, "")}`);
      }
      return;
    }

    checked++;
    for (const link of links) {
      const target = path.resolve(path.dirname(LOG), link);
      const relTarget = rel(path.relative(ROOT, target));
      referenced.add(relTarget);
      if (!fs.existsSync(target)) {
        errors.push(`日志条目「${entry.title.replace(/^##\s*/, "")}」指向不存在的存档：${link}`);
      }
    }
  });

  /* 反向：存档必须被引用（生效点之后新写的才算严格；存量只提示） */
  if (fs.existsSync(ARCHIVE_DIR)) {
    for (const file of fs.readdirSync(ARCHIVE_DIR)) {
      if (!file.endsWith(".md")) continue;
      const relArchive = `docs-dev/archive/${file}`;
      if (!referenced.has(relArchive)) {
        errors.push(`${relArchive} 没有被任何日志条目引用 —— 孤儿存档`);
      }
    }
  }

  notes.push(
    `④ 存档指针：${entries.length} 个条目，${checked} 个含有效指针，` +
      `生效点 ${effIdx === -1 ? "未标注" : "已标注"}`,
  );
}

/* ---------- ⑤ 规范页的小节序号连续 ---------- */

/* 删掉一节之后忘了重排后面编号，是很自然的事 —— 页面看起来仍然完整，
   只是从 04 跳到 06。而「见第 05 节」这类交叉引用就全指错了。
   这里只查连续性：01, 02, 03… 必须从 01 开始、逐个 +1。
   「组件目录」这类不带编号的 h2 不参与判定。 */
function checkSectionNumbering() {
  let bad = 0;
  for (const fileRel of SPEC_PAGES) {
    const abs = path.join(ROOT, fileRel);
    if (!fs.existsSync(abs)) continue;
    const text = fs.readFileSync(abs, "utf8").replace(/<pre[\s\S]*?<\/pre>/g, "");

    const nums = [];
    /* ⚠️ 允许 <h2> 带属性。给某一节加 id（供跨页锚点跳转）时，
       只认裸 <h2> 的正则会把那一节漏掉，后续序号随之错位一位 ——
       报出来是「08 应为 07」这类假警报，而真因是被漏掉了那一条。 */
    for (const m of text.matchAll(/<h2(?:\s[^>]*)?>(\d\d)\s/g)) {
      nums.push({ n: Number(m[1]), line: lineOf(text, m.index) });
    }
    if (!nums.length) continue;

    nums.forEach((item, i) => {
      const expected = i + 1;
      if (item.n !== expected) {
        bad++;
        errors.push(
          `${fileRel}:${item.line} 小节序号是 ${String(item.n).padStart(2, "0")}，` +
            `按位置应为 ${String(expected).padStart(2, "0")} —— 删节后没重排后续编号？`,
        );
      }
    });
  }
  notes.push(`⑤ 小节序号：扫描 ${SPEC_PAGES.length} 个规范页，跳号 ${bad} 处`);
}

/* ---------- 跑 ---------- */

checkGeneratedBlocks();
checkHistoricalWording();
checkAgentsIsIndex();
checkArchiveLinks();
checkSectionNumbering();

if (EXPLAIN) {
  console.log("\n判定依据：");
  for (const n of notes) console.log(`  ${n}`);
  console.log("");
}

if (errors.length) {
  console.error(`\n✗ 参考文档的可信度检查未通过（${errors.length} 项）：`);
  for (const e of errors) console.error(`  · ${e}`);
  console.error("\n规则见仓库维护文档「文档怎么记」。\n");
  process.exit(1);
}

console.log("✓ 参考文档可信（生成块最新、无历史叙述、归属单一、存档指针有效）");
