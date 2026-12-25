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
import path from "node:path";
import process from "node:process";

/* npm 派发优先走与当前 Node 同源的 npm-cli.js（Windows 直启 .cmd
   无 shell 会 EINVAL；Linux 布局在 <prefix>/lib/node_modules，
   Windows 在 <prefix>/node_modules），都找不到退回 PATH 上的
   npm（Linux shebang 可直启；Windows 走 shell）。猜错布局 =
   MODULE_NOT_FOUND——v3.19.1 后的 CI 复跑红即此因。 */
function npmSpawn(cmd) {
  const prefixes = [
    path.dirname(process.execPath),
    path.dirname(path.dirname(process.execPath)),
  ];
  for (const prefix of prefixes) {
    const cli = path.join(prefix, "node_modules", "npm", "bin", "npm-cli.js");
    if (fs.existsSync(cli)) {
      return { bin: process.execPath, args: [cli, ...cmd], shell: false };
    }
  }
  return {
    bin: process.platform === "win32" ? "npm.cmd" : "npm",
    args: cmd,
    shell: process.platform === "win32",
  };
}

const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const chain = process.argv[2] ?? pkg.scripts.check;

let failed = 0;
for (const raw of chain.split(" && ")) {
  const cmd = raw.trim();
  /* 链里既有 `node xxx.mjs` 也有 `npm run xxx`——npm 前缀条目必须
     派给 npm 本体（Windows 是 npm.cmd），一律 node 前缀会拼出
     `node npm …` → MODULE_NOT_FOUND（v3.19.0/3.19.1 两版 CI 红
     的真因，knip 只是恰好排在链尾背了锅）。 */
  const isNpm = cmd.startsWith("npm ");
  const args = isNpm
    ? cmd.slice(4).split(/\s+/).filter(Boolean)
    : cmd.replace(/^node\s+/, "").split(/\s+/).filter(Boolean);
  const spawn = isNpm ? npmSpawn(args) : { bin: "node", args, shell: false };
  const label = cmd;
  process.stdout.write(`\n▶ ${cmd}\n`);
  try {
    /* 捕获而非 inherit：失败时要把脚本自己的输出尾带进注解——
       Actions 日志对匿名不可见，注解是唯一公开通道（红因定位
       全靠输出尾，2026-12-25 立此存照） */
    const out = execFileSync(spawn.bin, spawn.args, {
      stdio: ["ignore", "pipe", "pipe"],
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      shell: spawn.shell,
    });
    process.stdout.write(out);
  } catch (err) {
    const out = `${err.stdout ?? ""}\n${err.stderr ?? ""}\n${err.message ?? ""}`.trim();
    process.stdout.write(`${out}\n`);
    /* 注解消息里 %0A 是换行，字面 % 先行转义 */
    const tail = out
      .slice(-600)
      .replace(/%/g, "%25")
      .replace(/\r?\n/g, "%0A");
    process.stderr.write(
      `\n::error title=check 失败::${label}%0A---- 输出尾 ----%0A${tail}\n`,
    );
    failed = 1;
    break;
  }
}
process.exit(failed);
