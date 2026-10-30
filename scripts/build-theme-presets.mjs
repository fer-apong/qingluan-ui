#!/usr/bin/env node
/* ============================================================
   预置主题色 → CSS 变量块
   ------------------------------------------------------------
   输入：src/theme/presets.json（唯一数据源，使用方也能直接读）
   输出：src/styles/theme-presets.generated.css

   为什么走「生成 CSS + 切 <html data-brand>」而不是运行时算色：
     · 换主题只改一个属性，所有页面（含纯静态页）立即生效，
       不需要在每个页面先加载一份色彩数学脚本；
     · 首帧前就能由一小段内联脚本把属性写上去，没有配色闪变；
     · 色值仍然来自 color-core.mjs，与生成器、文档站预览同源。

   ⚠️ 每个预置都要通色阶推导，但**不套用 build-theme 的全部硬校验**：
      预置是维护者挑选的候选配色，明度带与均匀度只作为提示打印。
      真正会拦住的是「色阶倒转 / 塌缩」与自适应文字色不达标 ——
      那两类会让页面上出现读不清的字。

   用法：
     node scripts/build-theme-presets.mjs
     node scripts/build-theme-presets.mjs --check   只校验产物是否最新
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  contrast,
  normalizeHex,
  resolveBrand,
  buildThemeVars,
  buildDarkVars,
} from "../src/theme/color-core.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PRESETS_FILE = path.join(ROOT, "src", "theme", "presets.json");
const OUT_FILE = path.join(ROOT, "src", "styles", "theme-presets.generated.css");
const CHECK_ONLY = process.argv.includes("--check");

/* ---------- 读取与校验数据 ---------- */

let data;
try {
  data = JSON.parse(fs.readFileSync(PRESETS_FILE, "utf8"));
} catch (error) {
  console.error(`\n✗ 读不了 ${path.relative(ROOT, PRESETS_FILE)}：${error.message}\n`);
  process.exit(1);
}

const presets = Array.isArray(data.presets) ? data.presets : [];
const problems = [];
const seenIds = new Set();
const seenHex = new Set();

if (presets.length === 0) problems.push("presets 为空");

/* 实心面上的文字色口径。presets.json 顶层写 "light"（品牌色打底 + 白字）
   或 "dark"（固定深字），不写则走自动判定。预置默认是 light：
   这套配色由设计方选定，「标准色打底 + 白字」是它们的使用方式，
   不按对比度比值翻成深字。 */
const onPrimaryOption = data.onPrimary === "light" || data.onPrimary === "dark"
  ? { onPrimary: data.onPrimary }
  : {};

for (const item of presets) {
  const id = String(item?.id ?? "");
  const name = String(item?.name ?? "");
  const line = String(item?.line ?? "").trim();
  const hex = normalizeHex(String(item?.primary ?? ""));

  if (!/^[a-z0-9-]+$/.test(id)) {
    problems.push(`id「${id}」只能用 a-z、0-9、连字符（它要写进 data-brand 选择器）`);
  }
  if (seenIds.has(id)) problems.push(`id「${id}」重复`);
  seenIds.add(id);

  if (!name) problems.push(`id「${id}」缺少 name`);
  /* line 是可选的（使用方传自定义 presets 时可以不带），但包内这十三套
     都要有 —— 菜单里那一行是它唯一的展示位置，漏了会留一块空白。
     只警告不失败：使用方自己的配置不该被本仓库的文案要求卡住。 */
  if (!line) console.warn(`⚠ id「${id}」没有 line —— 菜单里这一项只会显示色名`);
  if (!hex) {
    problems.push(`id「${id}」的 primary 不是合法十六进制颜色：${item?.primary}`);
    continue;
  }
  if (seenHex.has(hex)) problems.push(`颜色 ${hex} 在预置里重复`);
  seenHex.add(hex);

  let resolved;
  try {
    resolved = resolveBrand(hex, onPrimaryOption);
  } catch (error) {
    problems.push(`id「${id}」推导失败：${error.message}`);
    continue;
  }

  /* 这两类不可接受：色阶倒转/塌缩会让深色底与浅色底失去层次。 */
  if (resolved.stats.inverted) problems.push(`id「${id}」色阶倒转（主色过暗）`);
  if (resolved.stats.collapsed) problems.push(`id「${id}」色阶塌缩（主色过亮）`);
  /* 声明了固定白字时不判对比度：设计方已确定「标准色打底 + 白字」。
     实测值在下面的表格里照常打印，方便复核。 */
  if (!onPrimaryOption.onPrimary && resolved.stats.actionRatio < 4.35) {
    problems.push(`id「${id}」实心动作色承载文字只有 ${resolved.stats.actionRatio}:1`);
  }
  if (contrast(resolved.textBrand, "#ffffff") < 4.5) {
    problems.push(`id「${id}」品牌文字压白底只有 ${contrast(resolved.textBrand, "#ffffff")}:1`);
  }

  const darkVars = buildDarkVars(hex, onPrimaryOption).vars;
  if (contrast(darkVars["--text-body"], darkVars["--surface-card"]) < 4.5) {
    problems.push(`id「${id}」深色正文压卡片不足 4.5:1`);
  }
  if (contrast(darkVars["--text-brand"], darkVars["--surface-card"]) < 4.5) {
    problems.push(`id「${id}」深色品牌文字压卡片不足 4.5:1`);
  }
  if (!onPrimaryOption.onPrimary && contrast(darkVars["--action-primary"], darkVars["--text-on-primary"]) < 4.35) {
    problems.push(`id「${id}」深色动作色上的文字不足 4.35:1`);
  }
}

/* ⚠️ 这里**不再**要求某一套预置等于 theme.config.json 的主色。
   「默认」是独立的槽位（项目自己生成的那个色），不是十三套里的一员：
     · 使用方换了自己的品牌色，默认槽跟着变；
     · 碧青仍然是 `#41B5C2` 这套预置，不受影响。
   两者解耦之后，「用别人的预置」和「用自己生成的色」可以来回切。
   若仍要求两者一致，用户一改 theme.config.json 就跑不了生成器 ——
   等于又回到「默认绑死在碧青上」。 */

if (problems.length) {
  console.error(`\n✗ 预置主题数据有问题（${problems.length} 项）：`);
  for (const p of problems) console.error(`  · ${p}`);
  console.error("");
  process.exit(1);
}

/* ---------- 生成 CSS ---------- */

const indentBlock = (text, pad) =>
  text.split("\n").map((line) => (line ? pad + line : line)).join("\n");

function varsText(vars) {
  return Object.entries(vars)
    .map(([key, value]) => `  ${key}: ${value};`)
    .join("\n");
}

function presetBlock(preset) {
  const hex = normalizeHex(preset.primary);
  const light = buildThemeVars(hex, onPrimaryOption).vars;
  const dark = buildDarkVars(hex, onPrimaryOption).vars;
  const darkText = varsText(dark);
  const selector = `:root[data-brand="${preset.id}"]`;

  return `/* ---------- ${preset.name} · ${preset.id} · ${hex} ---------- */
${selector} {
${varsText(light)}
}

${selector}[data-theme="dark"] {
${darkText}
}

@media (prefers-color-scheme: dark) {
  ${selector}:not([data-theme="light"]) {
${indentBlock(darkText, "  ")}
  }
}
`;
}

const banner = `/* ============================================================
 * 自动生成 —— 请勿手工编辑
 * ─────────────────────────────────────────────────────────
 * 由 scripts/build-theme-presets.mjs 从 src/theme/presets.json 生成。
 * 改预置色请编辑该 JSON，然后重新运行：
 *     node scripts/build-theme-presets.mjs
 *
 * 用法：给 <html> 加 data-brand="<id>" 即切换到对应预置。
 * 默认预置不加属性 —— 它的色值就是 tokens.generated.css 里的默认值。
 *
 * 每个预置输出「浅色 / 手动深色 / 跟随系统深色」三块变量：
 * 只覆盖配色相关的令牌，表面色、文字色、阴影等深色方案的值
 * 与 tokens.generated.css 使用同一套推导（buildDarkVars）。
 * ============================================================ */

`;

const css = banner + presets.map(presetBlock).join("\n");

/* ---------- 报告 ---------- */

console.log("");
for (const preset of presets) {
  const hex = normalizeHex(preset.primary);
  const r = resolveBrand(hex, onPrimaryOption);
  const hints = r.band.issues.map((i) => i.text);

  const ink = r.onPrimary === "#ffffff" ? "白字" : "深字";
  console.log(
    `  · ${preset.name.padEnd(5)} ${hex}  明度 ${(r.oklch.L * 100).toFixed(1)}%  ${ink} ${r.stats.whiteOn500}:1  步进 ${r.stats.stepRatio.toFixed(2)}×`,
  );
  for (const hint of hints) console.log(`      ⚠ ${hint}`);
}
console.log("");

if (CHECK_ONLY) {
  const current = fs.existsSync(OUT_FILE) ? fs.readFileSync(OUT_FILE, "utf8") : "";
  if (current !== css) {
    console.error("✗ src/styles/theme-presets.generated.css 不是最新产物");
    console.error("  跑一次 node scripts/build-theme-presets.mjs\n");
    process.exit(1);
  }
  console.log(`✓ 预置主题 ${presets.length} 套，产物最新\n`);
  process.exit(0);
}

fs.writeFileSync(OUT_FILE, css);
console.log(
  `✓ src/styles/theme-presets.generated.css（${presets.length} 套预置，${(css.length / 1024).toFixed(0)} KB）\n`,
);
