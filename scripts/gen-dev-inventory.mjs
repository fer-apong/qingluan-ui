#!/usr/bin/env node
/* ============================================================
   生成 / 校验 DEVELOPMENT.md 里的组件清单
   ------------------------------------------------------------
   为什么要有它：§8 曾经手工维护一张「当前缺口」表，写着「文件上传 /
   滑块 / 多选 / 卡片式 / 日期选择 —— 空白，无组件」。这 5 个组件
   在 v2.0.0 就补齐了，表格一直没改 —— 而 §8 唯一的读者是「要动手加
   组件的人」，他会去重建已经存在的东西。

   这类错误的共性不是疏忽，是**手工维护会变的事实**。清单、数量、
   存在性都可以从源码算出来，算出来的就不会说谎。

   所以规则是：参考文档里凡是「清单 / 数量 / 存在性 / 状态」，
   必须是生成块，不许手写。检查靠 --check 对账。

   用法：
     node scripts/gen-dev-inventory.mjs           写入
     node scripts/gen-dev-inventory.mjs --check   只校验是否最新（接入 npm run check）
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { ROOT, collectInventory, readCategories } from "./lib/component-docs.mjs";

const TARGET = path.join(ROOT, "DEVELOPMENT.md");
const START = "<!-- gen:inventory:start -->";
const END = "<!-- gen:inventory:end -->";

const CHECK = process.argv.includes("--check");

/** 按分类归组；不在任何分类里的归「其他」。顺序沿用 side nav。 */
function groupRows(rows) {
  const cats = readCategories();
  if (!cats) return [{ title: "", rows }];

  const slugOf = (file) => file.replace(/\.md$/, "");
  const placed = new Set();
  const groups = cats.map((cat) => {
    const items = [];
    for (const item of cat.items) {
      const row = rows.find((r) => slugOf(r.file) === item.slug);
      if (row) {
        items.push(row);
        placed.add(row.name);
      }
    }
    return { title: cat.title, rows: items };
  });

  const rest = rows.filter((r) => !placed.has(r.name));
  if (rest.length) groups.push({ title: "其他", rows: rest });
  return groups.filter((g) => g.rows.length > 0);
}

function cell(ok, badText) {
  return ok ? "✓" : `**${badText}**`;
}

function buildBlock(rows) {
  const okCount = rows.filter((r) => r.problems.length === 0).length;
  const demoCount = rows.filter((r) => r.demo).length;
  const out = [];

  out.push(START);
  out.push(`<!-- 由 npm run gen:inventory 生成，勿手改。新增组件后重跑。 -->`);
  out.push("");
  out.push(
    `${rows.length} 个组件，${okCount} 个六段齐全，${demoCount} 个有演示岛。` +
      `真实清单以 \`src/vue/index.ts\` 的导出为准，本表由脚本对账。`,
  );
  out.push("");

  for (const group of groupRows(rows)) {
    if (group.title) out.push(`**${group.title}**`, "");
    out.push("| 组件 | 文档页 | 六段 | 演示岛 |");
    out.push("|---|---|---|---|");
    for (const r of group.rows) {
      const doc = r.exists ? `\`${r.file}\`` : `**缺 \`${r.file}\`**`;
      out.push(
        `| \`${r.name}\` | ${doc} | ${cell(r.problems.length === 0, r.problems[0] ?? "缺陷")} | ${
          r.demo ? "✓" : "—"
        } |`,
      );
    }
    out.push("");
  }

  out.push(END);
  return out.join("\n");
}

function newlineOf(text) {
  return text.includes("\r\n") ? "\r\n" : "\n";
}

const { rows, missing, orphans } = collectInventory();
const block = buildBlock(rows);

/* 优雅降级：公开导出里没有维护文档 —— 跳过而不是崩掉，
   公开仓库的 `npm run check` 才能整链跑通。 */
if (!fs.existsSync(TARGET)) {
  console.log("· 维护文档不在仓库里（公开导出），跳过组件清单对账");
  process.exit(0);
}

const text = fs.readFileSync(TARGET, "utf8");
const nl = newlineOf(text);
const blockWithNl = block.split("\n").join(nl);

const start = text.indexOf(START);
const end = text.indexOf(END);

if (start === -1 || end === -1) {
  console.error(`\n✗ ${path.relative(ROOT, TARGET)} 里找不到生成块标记：`);
  console.error(`    ${START}`);
  console.error(`    ${END}`);
  console.error("  先在 §8 放一对标记，再跑本脚本。\n");
  process.exit(1);
}

const current = text.slice(start, end + END.length);
const fresh = current === blockWithNl;

if (CHECK) {
  if (fresh && !missing.length && !orphans.length) {
    console.log(`✓ 组件清单已同步（${rows.length} 个组件）`);
    process.exit(0);
  }
  if (!fresh) {
    console.error("\n✗ DEVELOPMENT.md 的组件清单已过期。");
    console.error("  跑 npm run gen:inventory 重新生成，别手改那段表格。\n");
  }
  for (const m of missing) console.error(`  · ${m.name}（${m.file}）：${m.problems.join("；")}`);
  for (const o of orphans) console.error(`  · docs-dev/components/${o} 没有对应的导出组件`);
  process.exit(1);
}

/* 写入前先报告「生成出来的表里有没有红项」—— 生成不等于通过 */
if (fresh) {
  console.log(`· 组件清单无变化（${rows.length} 个组件）`);
} else {
  const next = text.slice(0, start) + blockWithNl + text.slice(end + END.length);
  fs.writeFileSync(TARGET, next);
  console.log(`✓ 已写入 ${path.relative(ROOT, TARGET)} 的组件清单（${rows.length} 个组件）`);
}

if (missing.length || orphans.length) {
  console.log("");
  console.log("⚠ 清单里有不达标项，`npm run check` 会失败：");
  for (const m of missing) console.log(`  · ${m.name}（${m.file}）：${m.problems.join("；")}`);
  for (const o of orphans) console.log(`  · docs-dev/components/${o} 没有对应的导出组件`);
}
