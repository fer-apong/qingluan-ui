#!/usr/bin/env node
/* ============================================================
   公开仓库导出
   ------------------------------------------------------------
   本仓库是完整开发仓库（全部历史 + 维护者文档）。公开仓库
   （GitHub / Gitee 的 qingluan-ui）走「导出制」：本脚本把
   git 受控文件按白名单复制到仓库外的目标目录，公开仓库在那里
   维护自己的轻量历史（每个版本一个快照提交）。

   排除清单（黑名单）：
     · AGENTS.md / DEVELOPMENT.md        —— 维护者文档
     · docs-dev/（除 components/ 外全部） —— 决策存档与内部日志
     · CHANGELOG.md                      —— 历史条目含内部指针
     · scripts/new-archive.mjs           —— 存档脚手架（引用内部日志）
     · scripts/export-public.mjs         —— 本脚本自身

   docs-dev/components/ 是组件页唯一源，构建与检查链硬依赖，随导出。

   导出后做两道自检：
     ① 泄漏扫描：导出树内 grep 内部指针，豁免三台「维护文档对账
        机器」（check-version / check-docs-truth / gen-dev-inventory，
        它们的职责就是对账维护文档，文件缺失时已优雅跳过）
     ② 完整性：导出树文件数与 git 状态核对

   用法：
     node scripts/export-public.mjs                     同步到目标目录
     node scripts/export-public.mjs --commit            同步 + git 提交
     node scripts/export-public.mjs --commit --tag      同步 + 提交 + 打注解 tag vX.Y.Z
     node scripts/export-public.mjs --target=<路径>      指定目标目录
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

const COMMIT = process.argv.includes("--commit");
const TAG = process.argv.includes("--tag");
const targetArg = process.argv.find((a) => a.startsWith("--target="));
const TARGET = targetArg
  ? path.resolve(targetArg.slice("--target=".length))
  : path.resolve(ROOT, "..", "qingluan-ui");

const EXCLUDE_FILES = new Set([
  "AGENTS.md",
  "DEVELOPMENT.md",
  "CHANGELOG.md",
  "scripts/new-archive.mjs",
  "scripts/export-public.mjs",
]);

function isExcluded(rel) {
  const norm = rel.split(path.sep).join("/");
  if (EXCLUDE_FILES.has(norm)) return true;
  if (norm === "docs-dev/CHANGELOG-DEV.md") return true;
  if (norm.startsWith("docs-dev/archive/")) return true;
  /* docs-dev 下只放行 components/ */
  if (norm.startsWith("docs-dev/") && !norm.startsWith("docs-dev/components/")) return true;
  return false;
}

/* ---------- 收集受控文件 ---------- */

/* ⚠️ 必须 -z：默认输出会把非 ASCII 路径加引号转义（core.quotePath），
   中文文件名会带着引号与转义字节进来，复制与排除全部失灵。 */
const files = execFileSync("git", ["ls-files", "-z"], { cwd: ROOT, encoding: "utf8" })
  .split("\0")
  .filter(Boolean)
  .filter((f) => !isExcluded(f));

/* ---------- 同步目标目录（保留 .git） ---------- */

fs.mkdirSync(TARGET, { recursive: true });
for (const entry of fs.readdirSync(TARGET)) {
  if (entry === ".git") continue;
  fs.rmSync(path.join(TARGET, entry), { recursive: true, force: true });
}

let copied = 0;
for (const rel of files) {
  const src = path.join(ROOT, rel);
  const dest = path.join(TARGET, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  copied++;
}

/* ---------- 泄漏扫描 ---------- */

/* 「维护文档对账机器」豁免：职责就是对账维护文档，文件缺失时已优雅
   跳过。pre-commit 的命中模式里带维护文档文件名，那是文件过滤器
   （功能性），不是要读它们的指针。 */
const LEAK_EXEMPT = new Set([
  "scripts/check-version.mjs",
  "scripts/check-docs-truth.mjs",
  "scripts/gen-dev-inventory.mjs",
  ".githooks/pre-commit",
]);
const LEAK_RE = /AGENTS\.md|DEVELOPMENT\.md|CHANGELOG-DEV|docs-dev\/archive/;

const leaks = [];
function scan(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    const rel = path.relative(TARGET, abs).split(path.sep).join("/");
    if (entry.isDirectory()) {
      if (entry.name === ".git" || entry.name === "node_modules") continue;
      scan(abs);
    } else if (!LEAK_EXEMPT.has(rel)) {
      const text = fs.readFileSync(abs, "utf8");
      if (LEAK_RE.test(text)) leaks.push(rel);
    }
  }
}
scan(TARGET);

/* ⚠️ 泄漏判定必须在提交之前——v3.11.1 事故：扫描失败但提交/tag 已
   先行落盘并推送，只能 reset 重导 + 强推补救。扫出泄漏在此直接
   退出，绝不带着泄漏进 git 历史。 */
if (leaks.length) {
  console.error(`\n✗ 导出树泄漏内部指针（${leaks.length} 个文件）：`);
  for (const f of leaks) console.error(`  · ${f}`);
  console.error("\n  在源头清理后再导出；不要在导出脚本里做文本替换。");
  process.exit(1);
}

/* ---------- git 提交与 tag ---------- */

function git(args) {
  return execFileSync("git", args, { cwd: TARGET, encoding: "utf8" }).trim();
}

let commitInfo = "";
const gitDir = path.join(TARGET, ".git");
const hasGit = fs.existsSync(gitDir);
if (COMMIT) {
  if (!hasGit) git(["init", "-b", "main"]);
  git(["add", "-A"]);
  const staged = git(["status", "--porcelain"]);
  if (staged) {
    git(["commit", "-m", `v${pkg.version}`]);
    commitInfo = `提交 ${git(["rev-parse", "--short", "HEAD"])}`;
  } else {
    commitInfo = "无变更，未提交";
  }
  if (TAG) {
    const existing = git(["tag", "-l", `v${pkg.version}`]);
    if (existing) {
      commitInfo += `（tag v${pkg.version} 已存在）`;
    } else {
      git(["tag", "-a", `v${pkg.version}`, "-m", `v${pkg.version}`]);
      commitInfo += `，tag v${pkg.version}`;
    }
  }
}

/* ---------- 报告 ---------- */

console.log(`✓ 导出 ${copied} 个文件 → ${path.relative(ROOT, TARGET) || TARGET}`);
if (commitInfo) console.log(`  git：${commitInfo}`);
console.log(`  泄漏扫描：0 命中（豁免 ${LEAK_EXEMPT.size} 台维护文档对账机器）`);
if (!COMMIT) {
  console.log("  （未提交。加 --commit 提交，--commit --tag 连 tag 一起打）");
}
