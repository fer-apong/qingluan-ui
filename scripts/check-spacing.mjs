#!/usr/bin/env node
/* ============================================================
   间距 lint —— 三级间距制的执法臂（对标批次 B）
   ------------------------------------------------------------
   规则口径 = DEVELOPMENT.md §14 间距角色表 + 页容器三级间距制，
   依据 docs-dev/archive/2026-12-18-对标shadcn-admin-*.md 裁定二与
   docs-dev/archive/2026-12-21-侧栏分隔线与壳界线裁定.md 的成文。

   守两条，都是「页面组装层」的纪律（组件内部 margin 自管，不在
   扫描面）：

     ① margin 做兄弟间距 → 拦
        L3 只允许 gap（.row/.stack 原语，或页面自写 flex gap）。
        shadcn 实测 margin 归零后「双倍间距」自由度消失——那是一致性
        的真正来源（裁定二）。豁免：纯 reset（0）与居中（auto）。

     ② 刻度外数值 → 拦
        margin/gap 出现裸 px / rem / em（不经 --space-N 令牌），
        或用到 --space-5（20px）。角色表只给页面层分配了
        space-2 / 4 / 6（同排 / 块堆叠 / 页面节奏）——space-5 正是
        三级制要消灭的「中间档」，页面源码出现即拦。

   豁免通道：
     a. @container 块内不查（响应式布局不是兄弟间距）；
     b. 行内标记：声明行或其上一行含 `spacing-allow: <理由>`；
     c. 文件级豁免表（EXEMPT_FILES）＝欠账台账：逐文件记原因，
        清理随批次进行，重写一个摘一条。

   扫描面（v1）：qingluan-admin/web/src/pages + layouts（页面层真身）。
   src/components（组件自管）与 docs 演示块不在扫描面；blocks 扩围
   随后续批次再议。padding 归 L2 页壳原语管（A 批次），本 lint 不查。

   自检：每次运行先跑内嵌用例（裸 margin 被拦 / gap 放行 / @container
   豁免 / spacing-allow 放行 / space-5 被拦 / 纯 reset 放行）——
   拦截力本身被机器断言，不靠人记。

   用法：
     node scripts/check-spacing.mjs
     node scripts/check-spacing.mjs --list    只列出，不判失败
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LIST_ONLY = process.argv.includes("--list");

/* ---------- 扫描面与豁免台账 ---------- */

const SCAN_ROOTS = [
  "qingluan-admin/web/src/pages",
  "qingluan-admin/web/src/layouts",
];

/* 文件级豁免＝欠账台账。逐文件记原因；清理随批次进行（A 批次装配
   替换重写一个页面就摘一条），摘除后 lint 对该文件硬生效。
   首跑存量（2026-12-21）：9 页全为 margin 做兄弟间距 / 刻度外裸值。 */
const EXEMPT_FILES = new Map([
  ["qingluan-admin/web/src/layouts/ShellLayout.vue",
    "壳层本体（L1/L2 归属布局组件）；A 批次页壳原语落地时复核"],
  ["qingluan-admin/web/src/pages/UsersPage.vue",
    "A 批次装配替换时按三级制重写（12-18 存档 §4-A），届时摘除本条"],
  ...["AuditPage", "LoginPage", "MessagesPage", "ProfilePage",
    "RolePermissionsPage", "RolesPage", "SettingsPage", "UserDetailPage"]
    .map((n) => [`qingluan-admin/web/src/pages/${n}.vue`,
      "清欠挂 A 批次后的间距小批（margin→gap 机械转换，父容器已 flex 者直接换）"]),
]);

/* ---------- 解析与判定 ---------- */

/* 去注释但保留行号：块注释替换成等行数的空行。 */
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, (m) =>
    m.replace(/[^\n]/g, " "));
}

/* 取 <style> 区间（行号数组，起止为源文件行号）。 */
function styleRanges(lines) {
  const ranges = [];
  let start = -1;
  for (let i = 0; i < lines.length; i++) {
    if (start < 0 && /^<style\b/.test(lines[i])) start = i;
    else if (start >= 0 && /^<\/style>/.test(lines[i])) {
      ranges.push([start + 2, i + 1]); // 1-based，跳过 <style> 行本身
      start = -1;
    }
  }
  return ranges;
}

const DECL_RE = /^\s*(margin(?:-(?:top|bottom|left|right|inline|block|inline-start|inline-end))?)\s*:\s*([^;]+);?/;
const GAP_RE = /^\s*gap(?:-(?:row|column))?\s*:\s*([^;]+);?/;
const RAW_SCALE_RE = /\b\d+(?:\.\d+)?(?:px|rem|em)\b/;
const RESET_ONLY_RE = /^(?:\s*(?:0|auto)\s*)+$/;
const SPACE5_RE = /var\(--space-5\b/;

function lintSource(source) {
  const problems = [];
  const originalLines = source.split("\n");
  const lines = stripComments(source).split("\n");
  const ranges = styleRanges(originalLines);
  if (ranges.length === 0) return problems;

  for (const [from, to] of ranges) {
    const blockStack = []; // 'container' | 'plain'
    for (let i = from - 1; i < to - 1; i++) {
      const line = lines[i];
      const opens = (line.match(/\{/g) || []).length;
      const closes = (line.match(/\}/g) || []).length;
      const inContainer = blockStack.includes("container");

      const marginMatch = line.match(DECL_RE);
      const gapMatch = marginMatch ? null : line.match(GAP_RE);
      const decl = marginMatch
        ? { kind: "margin", value: marginMatch[2] }
        : gapMatch
          ? { kind: "gap", value: gapMatch[1] }
          : null;

      /* 豁免标记活在注释里，而注释会被剥离——所以标记从原始行探测。 */
      const allowMark =
        /spacing-allow\s*:/.test(originalLines[i]) ||
        (i > 0 && /spacing-allow\s*:/.test(originalLines[i - 1]));

      if (decl && !inContainer && !allowMark) {
        const value = decl.value.trim();
        if (decl.kind === "margin") {
          if (!RESET_ONLY_RE.test(value)) {
            problems.push({
              line: i + 1,
              rule: SPACE5_RE.test(value) ? "角色表外语档" : "margin 兄弟间距",
              text: line.trim(),
            });
          }
        } else if (RAW_SCALE_RE.test(value) || SPACE5_RE.test(value)) {
          problems.push({
            line: i + 1,
            rule: SPACE5_RE.test(value) ? "角色表外语档" : "刻度外数值",
            text: line.trim(),
          });
        }
      }

      for (let k = 0; k < opens; k++) {
        blockStack.push(/@container/.test(line) ? "container" : "plain");
      }
      for (let k = 0; k < closes; k++) blockStack.pop();
    }
  }
  return problems;
}

/* ---------- 内嵌自检（拦截力被机器断言） ---------- */

function selfTest() {
  const cases = [
    ["margin-top: 16px;", true, "裸值 margin 被拦"],
    ["margin-bottom: var(--space-4);", true, "margin 兄弟间距被拦"],
    ["margin: 0 0 var(--space-3);", true, "margin 简写垂直分量被拦"],
    ["margin-top: var(--space-5);", true, "space-5 角色表外语档被拦"],
    ["gap: 14px;", true, "gap 刻度外数值被拦"],
    ["margin: 0 auto;", false, "居中放行"],
    ["margin-top: 0;", false, "纯 reset 放行"],
    ["gap: var(--space-4);", false, "token gap 放行"],
    ["/* spacing-allow: 演示 intentionally */\nmargin-top: 8px;", false, "行内豁免放行"],
  ];
  const containerCase = "@media (min-width: 0) {\n@container (min-width: 40rem) {\n  .x { margin-top: 8px; }\n}\n}";
  let failed = 0;
  for (const [src, shouldCatch, label] of cases) {
    const hit = lintSource(`\n<style>\n.x {\n${src}\n}\n</style>\n`).length > 0;
    if (hit !== shouldCatch) {
      console.error(`✗ 自检失败：${label}（期望${shouldCatch ? "拦截" : "放行"}）`);
      failed++;
    }
  }
  // @container 豁免：margin 出现在 container 块内不拦
  const containerHit = lintSource(`<style>\n${containerCase}\n</style>\n`).length > 0;
  if (containerHit) {
    console.error("✗ 自检失败：@container 块内应豁免");
    failed++;
  }
  if (failed === 0) {
    console.log("✓ 间距 lint 自检 10 用例全过（拦截力被机器断言）");
  }
  return failed;
}

/* ---------- 主流程 ---------- */

function listFiles(dir) {
  const out = [];
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return out;
  for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
    const rel = path.join(dir, entry.name).split(path.sep).join("/");
    if (entry.isDirectory()) out.push(...listFiles(rel));
    else if (/\.vue$/.test(entry.name)) out.push(rel);
  }
  return out;
}

const failed = selfTest();
const files = SCAN_ROOTS.flatMap(listFiles);
const violations = [];
let exempted = 0;

for (const rel of files) {
  if (EXEMPT_FILES.has(rel)) {
    exempted++;
    continue;
  }
  const source = fs.readFileSync(path.join(ROOT, rel), "utf8");
  for (const p of lintSource(source)) {
    violations.push({ rel, ...p });
  }
}

if (violations.length > 0) {
  console.error(`\n✗ 间距 lint：${violations.length} 处违规（页面层 = 三级间距制，§14）`);
  for (const v of violations) {
    console.error(`  ${v.rel}:${v.line}  〔${v.rule}〕${v.text}`);
  }
  console.error("\n  L3 只允许 gap（.row/.stack）；margin 归零；数值走 --space-N。");
  console.error("  确属例外：声明行上一行加 `/* spacing-allow: <理由> */`。");
}

console.log(
  `\n扫描 ${files.length} 个页面层文件，豁免 ${exempted} 个（欠账台账，清理指针见 scripts/check-spacing.mjs）`,
);

if (!LIST_ONLY && (failed > 0 || violations.length > 0)) process.exit(1);
