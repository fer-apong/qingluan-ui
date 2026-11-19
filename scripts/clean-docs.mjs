#!/usr/bin/env node
/* ============================================================
   清空文档站构建产物
   ------------------------------------------------------------
   为什么要有这一步：Vite 的 emptyOutDir 只管它自己写的那一层，
   而 `docs/vite.config.ts` 在 closeBundle 里还会往 outDir 下拷
   `src/icons/`、`docs/icon-data/` 这些静态资源。实测在产物里放一个
   多余文件后重新构建，它**不会消失** —— 旧产物会混进发布物。

   发布前必须清干净：`npm run build:docs` 已经串上了这一步。

   ⚠️ 两处踩过的坑：
   ① 不要写成 package.json 里的 `node -e "...require('fs')..."` ——
      引号在不同 shell（bash / cmd / PowerShell）下解释不同，
      实测 Git Bash 下那条命令静默没删掉目录。
   ② **`fs.rmSync(dir, {recursive, force})` 在本仓库的 Windows + 中文路径
      下会「成功返回但目录还在」** —— `force: true` 把失败吞掉了。
      实测连跑三次都是「打印了已清空、文件仍在」。
      所以这里改成手写递归删除，并且**删完必须校验**：
      没删干净就非零退出，而不是打印一句「已清空」了事。
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "dist-docs");

function removeDir(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      removeDir(p);
      try { fs.rmdirSync(p); } catch { /* 已在下面校验 */ }
    } else {
      try { fs.unlinkSync(p); } catch { /* 同上 */ }
    }
  }
  try { fs.rmdirSync(dir); } catch { /* 同上 */ }
}

removeDir(OUT);

/* ⚠️ 校验是这一步的重点，不是可选项。没有它时 rmSync 的静默失败
   会让「旧产物被带进发布物」这件事一直没人发现。 */
if (fs.existsSync(OUT)) {
  const left = (() => {
    try { return fs.readdirSync(OUT).slice(0, 5); } catch { return []; }
  })();
  console.error("✗ dist-docs/ 没删干净，残留：" + (left.join(", ") || "(空目录)"));
  console.error("  可能被别的进程占用（dev server / preview / 文件管理器）。");
  process.exit(1);
}

console.log("· 已清空 dist-docs/");
