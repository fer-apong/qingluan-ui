#!/usr/bin/env node
/* ============================================================
   文档站专用：把色彩数学转成浏览器能直接跑的版本
   ─────────────────────────────────────────────────────────
   src/theme/color-core.mjs 是 ESM，Node 侧 import 它。文档站的
   colors / theme / dark 三页要在浏览器里实时算色阶，而这两页不做
   打包，所以需要一份普通脚本：去掉 export 关键字，把导出名挂到
   window.ColorCore 上。转换是机械的，不重新实现任何数学。

   ⚠️ 为什么这一步放在 docs/ 而不是跟着 build-theme.mjs：
      color-core.browser.js 是文档站的构建产物，不是发布资产。
      放在生成器里会让「随包发布的东西」反过来依赖 docs/ ——
      实测把 docs/ 删掉后，生成器会因 ENOENT 直接崩溃。
      现在职责分开：生成器只写 src/styles 下的令牌，
      浏览器版由文档站自己按需生成。

   用法：node docs/build-browser-core.mjs
   已挂到 predev / prebuild:docs，正常开发不用手动跑。
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BROWSER_EXPORTS } from "../src/theme/color-core.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CORE = path.join(__dirname, "..", "src", "theme", "color-core.mjs");
const OUT = path.join(__dirname, "color-core.browser.js");

if (!fs.existsSync(CORE)) {
  console.error(`✗ 找不到 ${CORE}`);
  process.exit(1);
}

const coreSrc = fs.readFileSync(CORE, "utf8");

/* 去掉行首的 export，其余一字不改 */
const stripped = coreSrc.replace(/^export\s+/gm, "");

const browserCore = `/* ============================================================
 * 自动生成 —— 请勿手工编辑
 * ─────────────────────────────────────────────────────────
 * 由 docs/build-browser-core.mjs 从 src/theme/color-core.mjs 转换而来。
 * 改色彩数学请改 color-core.mjs，然后重新运行：
 *     node docs/build-browser-core.mjs
 *
 * 浏览器侧通过 window.ColorCore 访问全部函数。
 * ============================================================ */

(function (global) {
"use strict";

${stripped}

global.ColorCore = { ${BROWSER_EXPORTS.join(", ")} };
})(typeof window !== "undefined" ? window : globalThis);
`;

fs.writeFileSync(OUT, browserCore);
console.log(`✓ docs/color-core.browser.js（${(browserCore.length / 1024).toFixed(0)} KB）`);
