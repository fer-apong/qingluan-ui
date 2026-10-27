#!/usr/bin/env node
/* ============================================================
   安装 git 钩子（把仓库自带的 .githooks 接到本地配置）
   ------------------------------------------------------------
   为什么需要这一步：仓库没有 CI，所有拦截只能发生在本地。钩子文件
   提交在 .githooks/ 里（跟着仓库走、能 review），但 git 默认只读
   .git/hooks —— 新克隆的机器上它们是死的。

   挂在 package.json 的 prepare 上，`npm install` 时自动接一次。
   幂等：已经指对就不重复写。

   ⚠️ 它会修改本地 git 配置（core.hooksPath）。不想要时手动执行
      `git config --unset core.hooksPath` 即可，不影响仓库内容。

   ⚠️ 钩子可以被 `--no-verify` 跳过。它的价值是「默认拦截」，
      不是「绝对禁止」。
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HOOKS = path.join(ROOT, ".githooks");

if (!fs.existsSync(HOOKS)) {
  /* 发布包里没有 .githooks（files 白名单不含它）—— 静默跳过 */
  process.exit(0);
}

function git(args) {
  return execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
}

let current = "";
try {
  current = git(["config", "--get", "core.hooksPath"]);
} catch {
  /* 未设置 */
}

if (current === ".githooks") {
  process.exit(0);
}

try {
  git(["config", "core.hooksPath", ".githooks"]);
  console.log("✓ git 钩子已接上（core.hooksPath = .githooks）");
} catch {
  console.log("· 非 git 工作区或 git 不可用，跳过钩子安装");
}
