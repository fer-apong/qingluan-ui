#!/usr/bin/env node
/* ============================================================
   文档站演示样式必须整表包在 @layer demo 里
   ------------------------------------------------------------
   为什么要有这条检查：`@layer` 的规则是「**层内规则一律低于层外规则**」——
   跟特异性无关，跟书写顺序也无关。演示样式表原来在层外，于是它与组件
   同名的规则会无条件压过组件样式：同名的有 modal / drawer /
   dropdown__panel / page-head__title / card__text / tabs / tag / field /
   img-frame / hero / container 等几十处。

   这不是理论风险，已经发生过：`.dp` 的一份复制品长期压过 UiDatePicker
   的正式样式，区间中段高亮根本不生效，而 CSS 怎么读都是对的。

   查三件事：
     ① docs/demo/*.css 每个文件都以 `@layer demo {` 开头、以 `}` 收尾
     ② src/styles/index.css 的层序声明里登记了 demo（否则它被追加到
        末尾，排在 overrides 之后 —— 使用方的覆盖层就压不过演示样式）
     ③ 没有「层外残留」：整表只允许有一个顶层 @layer 块，
        块外除注释与空行外不出现任何规则

   用法：
     node scripts/check-demo-layer.mjs
     node scripts/check-demo-layer.mjs --list   只列状态
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEMO_DIR = path.join(ROOT, "docs", "demo");
const INDEX_CSS = path.join(ROOT, "src", "styles", "index.css");
const LIST_ONLY = process.argv.includes("--list");

const errors = [];
const notes = [];

/* 去掉注释，便于判断「有没有层外规则」 */
function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, (m) => "\n".repeat((m.match(/\n/g) ?? []).length));
}

/* ---------- ① 每个演示样式表都整表包在 @layer demo 里 ---------- */

const files = fs.readdirSync(DEMO_DIR).filter((f) => f.endsWith(".css")).sort();

for (const file of files) {
  const rel = `docs/demo/${file}`;
  const raw = fs.readFileSync(path.join(DEMO_DIR, file), "utf8");
  const body = stripComments(raw);

  if (!/@layer\s+demo\s*\{/.test(body)) {
    errors.push(`${rel}：没有包在 @layer demo 里 —— 它的规则会无条件压过组件样式`);
    continue;
  }

  /* 层外残留：把 @layer demo { 之前的全部内容、以及与之配对的 } 之后的
     全部内容都算「层外」。用花括号计数找配对位置。 */
  const open = body.search(/@layer\s+demo\s*\{/);
  const beforeOpen = body.slice(0, open).trim();
  if (beforeOpen) {
    errors.push(`${rel}：@layer demo 之前还有内容（${beforeOpen.slice(0, 60)}…）—— 那段在层外`);
  }

  let depth = 0;
  let close = -1;
  for (let i = open; i < body.length; i++) {
    if (body[i] === "{") depth++;
    else if (body[i] === "}") {
      depth--;
      if (depth === 0) { close = i; break; }
    }
  }
  if (close === -1) {
    errors.push(`${rel}：@layer demo 的花括号没有闭合`);
    continue;
  }
  const afterClose = body.slice(close + 1).trim();
  if (afterClose) {
    errors.push(`${rel}：@layer demo 之后还有内容（${afterClose.slice(0, 60)}…）—— 那段在层外`);
  }

  notes.push(`  · ${file} ✓`);
}

/* ---------- ② 层序声明里登记了 demo 与 shell ---------- */

if (!fs.existsSync(INDEX_CSS)) {
  errors.push("src/styles/index.css 不存在 —— 层序无处声明");
} else {
  const css = fs.readFileSync(INDEX_CSS, "utf8");
  /* ⚠️ 必须去掉注释再找 —— 文件头部的说明里就写着「`@layer a, b, c;`
     这条必须写在所有 @import 之后」，直接正则会先匹配到那句注释，
     于是无论实际层序怎么写都报「没有 demo」（本条检查自己踩过）。 */
  const bare = stripComments(css);
  /* 只认行首的层序语句；@import ... layer(x) 不算 —— 那是引入，不是声明 */
  const stmt = bare.match(/^@layer\s+([^;{}]+);/m);
  if (!stmt) {
    errors.push("src/styles/index.css 里没有 @layer 层序声明");
  } else {
    const order = stmt[1].split(",").map((s) => s.trim());
    const require = (name, why) => {
      const at = order.indexOf(name);
      if (at === -1) { errors.push(why); return -1; }
      return at;
    };
    const demoAt = require(
      "demo",
      "src/styles/index.css 的层序声明里没有 demo —— 它会被追加到末尾、" +
        "排在 overrides 之后，使用方的覆盖层就压不过演示样式",
    );
    const shellAt = require(
      "shell",
      "src/styles/index.css 的层序声明里没有 shell —— 文档站外壳样式会落在层外，" +
        "无条件压过演示样式（首页文件清单的路径会被抢成灰底药丸）",
    );
    const overAt = order.indexOf("overrides");
    /* ⚠️ 方向容易写反：后出现的层赢，演示是内容、外壳是通用排版，
       所以必须 shell 在前、demo 在后。写成 demo → shell 时实测不生效。 */
    if (demoAt !== -1 && shellAt !== -1 && demoAt < shellAt) {
      errors.push(
        "层序里 demo 排在 shell 之前 —— 后出现的层赢，这会让外壳的通用排版" +
          "压过演示内容（首页文件清单的路径被抢成灰底药丸）。应为 shell → demo",
      );
    }
    if (overAt !== -1) {
      for (const [name, at] of [["demo", demoAt], ["shell", shellAt]]) {
        if (at !== -1 && at > overAt) {
          errors.push(`${name} 层排在 overrides 之后 —— 使用方的覆盖层会输给它`);
        }
      }
    }
    notes.push(`  · 层序：${order.join(" → ")}`);
  }
}

/* ---------- 输出 ---------- */

if (LIST_ONLY) {
  console.log(`演示样式表 ${files.length} 个：`);
  for (const n of notes) console.log(n);
  process.exit(0);
}

if (errors.length) {
  console.error(`✗ 演示样式的层归属有问题（${errors.length} 项）：`);
  for (const e of errors) console.error(`  · ${e}`);
  console.error("\n规则见 docs-dev/CHANGELOG-DEV.md「演示样式没有进 @layer」那一条。");
  process.exit(1);
}

console.log(`✓ 演示样式已分层（${files.length} 个文件，全部包在 @layer demo 里）`);
for (const n of notes) console.log(n);
