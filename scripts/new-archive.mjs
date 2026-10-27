#!/usr/bin/env node
/* ============================================================
   存档脚手架：建存档 + 追加日志条目
   ------------------------------------------------------------
   为什么要有这一步：规则写得再清楚，如果记录的成本高于跳过它，
   人就一定跳过。这个脚本让「正确路径」变成最短路径 —— 一条命令
   把两份文件都建好，且三栏已经填好骨架。

   它做的事：
     1. 在 docs-dev/archive/ 建 YYYY-MM-DD-主题.md（冻结的一份对话存档）
     2. 在 docs-dev/CHANGELOG-DEV.md 末尾追加一个条目，并预填指向存档的相对链接
     3. 校验主题不与当天已有存档重名

   它不做的事：不写内容。决定了什么、为什么、否掉了哪些 —— 那必须是人写的，
   脚本只能保证结构在、链接对、不重名。

   用法：
     node scripts/new-archive.mjs --title="入门页合并"
     node scripts/new-archive.mjs --title="…" --date=2026-10-27
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ARCHIVE_DIR = path.join(ROOT, "docs-dev", "archive");
const LOG = path.join(ROOT, "docs-dev", "CHANGELOG-DEV.md");

function arg(name) {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : "";
}

const title = arg("title").trim();
if (!title) {
  console.error("\n✗ 缺少 --title");
  console.error('  用法：npm run docs:new -- --title="入门页合并"\n');
  process.exit(1);
}

/* 日期用本地时间：存档是给维护者看的，跨时区一致性没有意义，
   而当天的日期对人最有辨识度。 */
function localDate(d = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const date = arg("date") || localDate();

/* 文件名里的主题只留安全字符：斜杠、冒号会让路径跑飞 */
const slug = title.replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, "-");
const archiveName = `${date}-${slug}.md`;
const archivePath = path.join(ARCHIVE_DIR, archiveName);

if (fs.existsSync(archivePath)) {
  console.error(`\n✗ ${path.relative(ROOT, archivePath)} 已存在。`);
  console.error("  同一天第二个主题请用不同的 --title（存档文件名必须唯一）。\n");
  process.exit(1);
}

fs.mkdirSync(ARCHIVE_DIR, { recursive: true });

const archiveBody = `# 存档 · ${date} · ${title}

> **本文冻结，不再修改。**
> 它记录这一轮对话的结论与否决项。后续涉及同一主题的决定先读这里，
> 避免重新提出已经被否掉的方案。
>
> 现行做法见 \`DEVELOPMENT.md\`；变更记录见 \`docs-dev/CHANGELOG-DEV.md\`。

---

## 决定了什么

<!-- 一条一条写结论。每条都要能独立读懂，不要写「按讨论结果执行」。 -->

-

## 为什么

<!-- 支撑结论的具体证据。优先写实测数据、失败案例、被违反的既有原则。 -->

-

## 否掉了哪些选项

<!-- 这一栏最重要：不写它，下一轮对话就会重新提一遍。 -->

| 选项 | 否掉的理由 |
|---|---|
|  |  |

## 仍未落地

<!-- 本轮明确不做、但需要后续跟进的事项。没有就写「无」。 -->

-

## 版本

<!-- 是否升版本、升哪一位、为什么。 -->

`;

fs.writeFileSync(archivePath, archiveBody);

/* ---------- 追加日志条目 ---------- */

const logText = fs.readFileSync(LOG, "utf8");
const nl = logText.includes("\r\n") ? "\r\n" : "\n";
const relLink = `archive/${archiveName}`;

/* 条目放在生效标记之后、文件末尾。日志是「只追加」，
   新条目在末尾才符合阅读顺序（按轮次）。 */
const entry = [
  "",
  `## ${date} · ${title}`,
  "",
  `**依据存档**：[${relLink}](${relLink})`,
  "",
  "### 新增",
  "",
  "- ",
  "",
  "### 修改",
  "",
  "- ",
  "",
  "### 删除",
  "",
  "- ",
  "",
].join(nl);

fs.writeFileSync(LOG, logText.replace(/\s*$/, "") + nl + entry);

console.log(`\n✓ 已建存档：${path.relative(ROOT, archivePath)}`);
console.log(`✓ 已追加日志条目：docs-dev/CHANGELOG-DEV.md`);
console.log("\n下一步：填存档的三栏（决定了什么 / 为什么 / 否掉了哪些选项），");
console.log("然后跑 npm run check。\n");
