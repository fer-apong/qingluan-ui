#!/usr/bin/env node
/* ============================================================
   区块页契约检查
   ------------------------------------------------------------
   区块是「装配层参考实现」（演示 + 完整可复制的单文件代码），
   它的失败方式恰好是「不报错地坏」：演示改了一行、页面上的代码
   没跟着改 —— 页面看不出、构建不报错，读者复制到手的代码却是旧的。

   查三件事，都是能算出来的：

     ① 五段齐全
        区块的页面契约是五段（① 外观 ② 复制用法 ③ 组成与数据入口
        ④ 交互与键盘 ⑤ 边界），缺一段视为该区块未完成 —— 与组件
        六段契约同一待遇（DEVELOPMENT.md §4）。

     ② data-block-source 指向真实存在的演示 SFC
        名字写错时页面留一个空代码块。

     ③ 代码与演示同源
        把页面 <pre data-block-source> 的内容（反转义实体、剥高亮
        标签、统一换行）与 docs/src/docs/demos/ 里的 SFC 源码逐行
        比对。唯一允许的差异是导入行：演示用 "@/vue"，页面展示给
        使用方的是 "ui-standards"，两边归一后必须逐字符一致。
        「演示一份、代码块另一份」是本仓库的硬边界（§2），
        300 行级 SFC 靠手抄必然漂移，只能靠这里拦。

   用法：
     node scripts/check-blocks.mjs
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DOCS = path.join(ROOT, "docs");
const DEMOS = path.join(ROOT, "docs", "src", "docs", "demos");
const BLOCK_PAGES = ["block-form.html", "block-login.html", "block-list.html", "block-detail.html", "block-shell.html", "block-hero.html"];
const SECTIONS = ["①", "②", "③", "④", "⑤"];

const PRE_RE = /<pre data-block-source="([A-Za-z0-9._-]+)">([\s\S]*?)<\/pre>/g;
const H2_RE = /^\s*<h2>(.+?)<\/h2>\s*$/gm;

/* 页面代码块 → 与 SFC 同一文本。两边唯一允许的差异是导入来源。 */
function normalize(text) {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/<[^>]+>/g, "") // 高亮 span 等标签剥掉，只留文本
    .replace(/\r\n?/g, "\n")
    .replace(/(["'])@(?:\/vue)\1/g, "$1ui-standards$1")
    .trim();
}

function firstDiff(a, b) {
  const la = a.split("\n");
  const lb = b.split("\n");
  const n = Math.max(la.length, lb.length);
  for (let i = 0; i < n; i++) {
    if (la[i] !== lb[i]) {
      return { line: i + 1, page: la[i] ?? "（页面已没有这一行）", sfc: lb[i] ?? "（SFC 多出这一行）" };
    }
  }
  return null;
}

const problems = [];
const stats = { pages: 0, blocks: 0, same: 0 };

for (const file of BLOCK_PAGES) {
  const rel = `docs/${file}`;
  const full = path.join(DOCS, file);
  if (!fs.existsSync(full)) {
    problems.push(`${rel}：区块页不存在（在 BLOCK_PAGES 里登记了却没建）`);
    continue;
  }
  stats.pages += 1;
  const html = fs.readFileSync(full, "utf8");

  /* ① 五段齐全 */
  const headings = [...html.matchAll(H2_RE)].map((m) => m[1].trim());
  for (const sec of SECTIONS) {
    if (!headings.some((h) => h.startsWith(sec))) {
      problems.push(`${rel}：缺少第 ${sec} 段 —— 区块五段契约缺一段视为未完成`);
    }
  }

  /* ② ③ 每段代码与演示 SFC 同源 */
  const pres = [...html.matchAll(PRE_RE)];
  if (pres.length === 0) {
    problems.push(`${rel}：没有任何 data-block-source 代码块 —— 区块页必须给完整可复制代码`);
  }
  for (const m of pres) {
    stats.blocks += 1;
    const sfcPath = path.join(DEMOS, m[1]);
    if (!fs.existsSync(sfcPath)) {
      problems.push(`${rel}：data-block-source="${m[1]}" 指向的演示 SFC 不存在`);
      continue;
    }
    const sfc = fs.readFileSync(sfcPath, "utf8");
    const diff = firstDiff(normalize(m[2]), normalize(sfc));
    if (diff) {
      problems.push(
        `${rel}：代码块与 ${m[1]} 不同源 —— 第 ${diff.line} 行起不一致：` +
          `页面是「${diff.page.slice(0, 60)}」，SFC 是「${diff.sfc.slice(0, 60)}」。` +
          `改了演示就重新生成页面代码块（演示与代码必须同源）`,
      );
    } else {
      stats.same += 1;
    }
  }
}

if (problems.length) {
  console.error(`\n✗ 区块页契约（${problems.length} 项）：`);
  for (const p of problems) console.error(`  · ${p}`);
  console.error(
    "\n  规则：区块页五段齐全（① 外观 ② 复制用法 ③ 组成与数据入口 ④ 交互与键盘 ⑤ 边界）；\n" +
      "  data-block-source 指向 demos/ 里真实存在的 SFC，代码块与它逐字符同源\n" +
      "  （唯一允许的差异：演示导入 \"@/vue\"，页面展示 \"ui-standards\"）。\n" +
      "  契约与准入判据见 DEVELOPMENT.md §4「区块页」。\n",
  );
  process.exit(1);
}

console.log(
  `✓ 区块页契约（${stats.pages} 页五段齐全，${stats.blocks} 段代码全部与演示同源）`,
);
