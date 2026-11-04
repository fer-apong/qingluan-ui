#!/usr/bin/env node
/**
 * 结构校验 —— HTML 容器的配对与嵌套
 * ─────────────────────────────────────────────────────────
 * 用法：node docs/check-structure.mjs
 *
 * 为什么需要它：只数「开标签和闭标签数量相等」是不够的。
 * 手工给页面打补丁时很容易多写一个 </div>，它会提前闭合外层容器，
 * 而后面的内容就整个跑到容器外面 —— 表现是「页面下半截变成通栏」，
 * 而且总数可能仍然平衡（别处再补一个闭合），肉眼扫一眼看不出来。
 *
 * 这里用栈逐标签配对，能指到具体行号，并且能发现「跨越未闭合元素」
 * 这类更隐蔽的错误。
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input",
  "link", "meta", "param", "source", "track", "wbr"]);
/* ⚠️ 行内强调标签也要管。实测 typography.html 的提示块里写成了
   `<b>…有三个原因：<b>①</b> …` —— 外层 <b> 再没闭合，浏览器把后面
   三个 <section> 全当成了它的内容。总数仍然平衡（外层吸收了一切），
   页面上也看不出明显异常，只是那三节的 h2 不再匹配 .container 的标题
   规则，悄悄退回浏览器默认的 24px / margin 0。
   所以这里多收一类：会改变包含关系的行内标签。 */
const TRACKED = new Set(["div", "section", "nav", "main", "header", "footer", "aside",
  "article", "table", "thead", "tbody", "tr", "td", "th",
  "ul", "ol", "li", "p", "span", "a", "button", "label",
  "b", "strong", "em", "i", "code", "figure", "figcaption",
  "h1", "h2", "h3", "h4", "h5", "h6"]);

const TAG_RE = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/gs;

const lineOf = (text, pos) => text.slice(0, pos).split("\n").length;

function check(file) {
  const src = fs.readFileSync(file, "utf8");
  const stack = [];
  const problems = [];

  TAG_RE.lastIndex = 0;
  let m;
  while ((m = TAG_RE.exec(src)) !== null) {
    const closing = m[1];
    const name = m[2].toLowerCase();
    const attrs = m[3];
    if (VOID.has(name) || attrs.trimEnd().endsWith("/")) continue;
    if (!TRACKED.has(name)) continue;

    if (!closing) {
      stack.push({ name, line: lineOf(src, m.index) });
      continue;
    }

    if (stack.length === 0) {
      problems.push(`第 ${lineOf(src, m.index)} 行：多余的 </${name}>，没有对应的 <${name}>`);
      continue;
    }

    let idx = -1;
    for (let i = stack.length - 1; i >= 0; i--) {
      if (stack[i].name === name) { idx = i; break; }
    }
    if (idx === -1) {
      const open = stack.slice(-3).map((t) => `${t.name}@${t.line}`).join(", ");
      problems.push(`第 ${lineOf(src, m.index)} 行：</${name}> 找不到对应的 <${name}>（当前未闭合：${open}）`);
      continue;
    }
    if (idx !== stack.length - 1) {
      const crossed = stack.slice(idx + 1).map((t) => `${t.name}@${t.line}`).join(", ");
      problems.push(`第 ${lineOf(src, m.index)} 行：</${name}> 跨越了未闭合的 ${crossed}`);
    }
    stack.length = idx;
  }

  for (const t of stack) {
    problems.push(`未闭合：<${t.name}> 从第 ${t.line} 行开始一直没有闭合`);
  }
  return problems;
}

const files = fs.readdirSync(__dirname)
  .filter((f) => f.endsWith(".html"))
  .sort();

let bad = 0;
for (const f of files) {
  const problems = check(path.join(__dirname, f));
  if (problems.length) {
    bad++;
    console.log(`✗ ${f}`);
    for (const p of problems.slice(0, 6)) console.log(`    ${p}`);
  } else {
    console.log(`✓ ${f}`);
  }
}

console.log(bad ? `\n${bad} 个文件有问题` : "\n全部通过");
process.exit(bad ? 1 : 0);
