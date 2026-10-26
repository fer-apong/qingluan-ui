#!/usr/bin/env node
/* ============================================================
   组件文档覆盖率检查
   ------------------------------------------------------------
   对账两件事：

   ① 每个导出的 Ui* 组件，在 docs-dev/components/ 有对应页面
   ② 每个组件页有完整的六段契约：① 外观 / ② 基础用法 /
      ③ 属性 / ④ 事件与插槽 / ⑤ 交互与键盘 / ⑥ 边界
      且第 ⑥ 段不能为空

   为什么要做成脚本：参考文档里写着「缺一段视为未完成」，但靠人
   检查一定会漏 —— 这个仓库的原则是「能算的不要靠记」。

   用法：
     node scripts/check-components.mjs           检查
     node scripts/check-components.mjs --list    列出缺什么，不判失败
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const INDEX = path.join(ROOT, "src", "vue", "index.ts");
const DOCS = path.join(ROOT, "docs-dev", "components");

const LIST_ONLY = process.argv.includes("--list");

/* ---------- 1. 从 index.ts 取导出的组件 ---------- */

function readComponentNames() {
  const src = fs.readFileSync(INDEX, "utf8");
  const names = [];
  const re = /export\s+\{\s*default\s+as\s+(Ui[A-Za-z0-9]+)\s*\}\s+from\s+"\.\/components\/([^"]+)\.vue"/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    names.push({ name: m[1], file: `${m[2]}.vue` });
  }
  return names;
}

/* ---------- 2. 组件名 → 文档文件名 ---------- */

/**
 * 推导规则（与现有页面一致）：
 *   UiField          → field.md
 *   UiInput          → input.md
 *   UiCheckboxGroup  → checkbox-group.md
 *   UiSiteHeader     → site-header.md
 *   UiTabs           → tabs.md
 * 规则：去掉 Ui 前缀，驼峰转 kebab。
 */
function docNameFor(componentName) {
  const bare = componentName.replace(/^Ui/, "");
  return (
    bare
      .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
      .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
      .toLowerCase() + ".md"
  );
}

/* ---------- 3. 检查六段契约 ---------- */

const SECTIONS = [
  { key: "外观", re: /^##\s*①\s*外观/m },
  { key: "基础用法", re: /^##\s*②\s*基础用法/m },
  { key: "属性", re: /^##\s*③\s*属性/m },
  { key: "事件与插槽", re: /^##\s*④\s*事件与插槽/m },
  { key: "交互与键盘", re: /^##\s*⑤\s*交互与键盘/m },
  { key: "边界", re: /^##\s*⑥\s*边界/m },
];

function checkPage(file) {
  const text = fs.readFileSync(file, "utf8");
  const problems = [];

  for (const { key, re } of SECTIONS) {
    if (!re.test(text)) problems.push(`缺「${key}」段`);
  }

  /* ⑥ 边界不能为空：取到下一个 ## 或文件末尾 */
  const boundary = /^##\s*⑥\s*边界\s*$([\s\S]*?)(?=^##\s|\Z)/m.exec(text);
  if (boundary) {
    const body = boundary[1]
      .replace(/<!--[\s\S]*?-->/g, "")
      .trim();
    if (body.length < 10) problems.push("「边界」段为空");
  }

  /* ② 基础用法必须有一段代码块 */
  const basic = /^##\s*②\s*基础用法\s*$([\s\S]*?)(?=^##\s)/m.exec(text);
  if (basic && !/```/.test(basic[1])) {
    problems.push("「基础用法」没有可复制的代码块");
  }

  return problems;
}

/* ---------- 4. 跑 ---------- */

const components = readComponentNames();
const docsDirExists = fs.existsSync(DOCS);

if (!docsDirExists && !LIST_ONLY) {
  console.error(`\n✗ 找不到 ${path.relative(ROOT, DOCS)}`);
  console.error("  组件文档目录缺失，无法对账。\n");
  process.exit(1);
}

const errors = [];
const covered = [];

for (const { name } of components) {
  const docFile = docNameFor(name);
  const abs = path.join(DOCS, docFile);

  if (!fs.existsSync(abs)) {
    errors.push(`${name}：缺少 docs-dev/components/${docFile}`);
    continue;
  }

  const problems = checkPage(abs);
  if (problems.length) {
    errors.push(`${name}（${docFile}）：${problems.join("；")}`);
  } else {
    covered.push(name);
  }
}

/* 反向检查：文档里有没有已经不存在的组件页 */
if (docsDirExists) {
  const existing = fs
    .readdirSync(DOCS)
    .filter((f) => f.endsWith(".md") && f !== "README.md");
  const expected = new Set(components.map((c) => docNameFor(c.name)));
  for (const file of existing) {
    if (!expected.has(file)) {
      errors.push(`docs-dev/components/${file} 没有对应的导出组件（组件已移除或改名？）`);
    }
  }
}

if (LIST_ONLY) {
  console.log(`\n组件总数：${components.length}`);
  console.log(`达标：${covered.length}`);
  if (errors.length) {
    console.log("\n待补：");
    for (const e of errors) console.log(`  · ${e}`);
  } else {
    console.log("全部达标。");
  }
  console.log("");
  process.exit(0);
}

if (errors.length) {
  console.error(`\n✗ 组件文档未达标（${errors.length} 项）：`);
  for (const e of errors) console.error(`  · ${e}`);
  console.error("\n每个组件页必须有六段：① 外观 ② 基础用法 ③ 属性 ④ 事件与插槽");
  console.error("⑤ 交互与键盘 ⑥ 边界。要求见 docs-dev/components/README.md。\n");
  process.exit(1);
}

console.log(`✓ 组件文档齐全（${components.length} 个组件，六段完整）`);
