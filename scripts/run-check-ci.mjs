#!/usr/bin/env node
/* ============================================================
   CI 用的逐脚本检查链执行器
   ------------------------------------------------------------
   为什么存在：Actions 日志对匿名不可见，但 step 结论与 ::error
   注解公开可见。把 check 链拆成逐脚本执行、失败即发注解——
   失败的脚本名字直接出现在公开的 job 页面上，不需要登录。

   链的唯一真源是 package.json 的 scripts.check（按 ` && ` 拆分），
   本文件不复制清单——改链只改 package.json 一处。

   语义与 npm run check 一致：顺序执行、首个失败即停（step 标红 +
   注解点名脚本）。本地仍用 npm run check；本执行器只在 CI 步骤里
   调（见 .github/workflows/check.yml）。
   ============================================================ */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import process from "node:process";

const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const chain = process.argv[2] ?? pkg.scripts.check;

let failed = 0;
for (const raw of chain.split(" && ")) {
  const cmd = raw.trim();
  const args = cmd.replace(/^node\s+/, "").split(/\s+/).filter(Boolean);
  const label = args.join(" ");
  process.stdout.write(`\n▶ ${cmd}\n`);
  try {
    execFileSync("node", args, { stdio: "inherit" });
  } catch {
    process.stderr.write(`\n::error title=check 失败::${label}\n`);
    failed = 1;
    break;
  }
}
process.exit(failed);
