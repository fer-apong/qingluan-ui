#!/usr/bin/env node
/**
 * 主题生成器 —— 从主色推导整套设计令牌
 * ─────────────────────────────────────────────────────────
 * 两种用法：
 *
 *   ① 在规范仓库里（改文档站自己的主题）
 *      node docs/build-theme.mjs
 *      读 src/styles/theme.config.json，写 src/styles/tokens.generated.css
 *      + docs/color-core.browser.js + src/styles/tokens.json
 *
 *   ② 在你自己的项目里（推荐，配置和产物都不进 node_modules）
 *      npx ui-theme --config ui.config.json --out src/styles
 *      读你指定的配置文件，只写你指定目录下的
 *      tokens.generated.css 与 tokens.json
 *
 * 为什么要有 ②：早先只能改 node_modules 里的配置，重装依赖就丢。
 * 现在配置和产物都在你的项目里，依赖被替换、升级、重装都不影响。
 *
 * 参数：
 *   --config=<path>   主色配置文件，默认 src/styles/theme.config.json
 *   --out=<dir>       输出目录，默认 src/styles
 *   --browser-core    额外输出 color-core.browser.js（文档站预览用）
 *   --check           只校验不写文件
 *
 * 色彩数学不写在本文件里，全部来自 color-core.mjs —— 那是生成器与
 * 浏览器预览共用的唯一一份实现。两边各写一份的话，预览和最终产物
 * 迟早会在某次修改后悄悄分叉，而且是"看着能用"的分叉。
 *
 * 主色不合法（明度越界、色阶倒转或塌缩）时不再"照常输出"：
 * 报错并以非零码退出，因为那套色板在真实页面里不可用。
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  STEPS, BROWSER_EXPORTS, NEUTRAL_SCALE, TEXT_COLORS,
  hexToOklch, contrast, resolveBrand, buildThemeVars, buildDarkVars, suggestUsable,
} from "./color-core.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

/* ---------- 参数解析 ----------
   只认下面几个开关，其余忽略（保持 `npm run build:theme` 这类
   无参调用完全不变）。 */
function readArg(name) {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : null;
}
const ARG_CONFIG = readArg("config");
const ARG_OUT = readArg("out");
const CHECK_ONLY = process.argv.includes("--check");
const WANT_BROWSER_CORE = process.argv.includes("--browser-core");

/* 默认值：仓库自己的布局。
   --out 一旦指定，就认为是在使用方项目里跑 —— 那时只写
   tokens.generated.css 与 tokens.json，绝不往 node_modules
   或仓库的 docs/ 里写文档站专用的文件。 */
const STYLES = path.join(ROOT, "src", "styles");
const CONFIG = ARG_CONFIG ? path.resolve(process.cwd(), ARG_CONFIG) : path.join(STYLES, "theme.config.json");
const CORE = path.join(__dirname, "color-core.mjs");
const OUT_DIR = ARG_OUT ? path.resolve(process.cwd(), ARG_OUT) : STYLES;
const OUT_TOKENS = path.join(OUT_DIR, "tokens.generated.css");
const OUT_JSON = path.join(OUT_DIR, "tokens.json");
/* color-core.browser.js 只给文档站实时预览用，使用方项目不需要。 */
const OUT_BROWSER_CORE = path.join(__dirname, "color-core.browser.js");
const WRITE_BROWSER_CORE = WANT_BROWSER_CORE || (!ARG_OUT && !ARG_CONFIG);

if (!fs.existsSync(CONFIG)) {
  console.error(`
✗ 找不到配置文件：${CONFIG}`);
  console.error("  用 --config 指定路径，例如：");
  console.error("    npx ui-theme --config ui.config.json --out src/styles");
  console.error("");
  process.exit(1);
}
if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

/* ============================================================
   读取配置
   ============================================================ */

const config = JSON.parse(fs.readFileSync(CONFIG, "utf8"));
const primaryHex = String(config.primary || "").trim();

let resolved;
try {
  resolved = resolveBrand(primaryHex);
} catch (e) {
  console.error(`\n✗ ${e.message}\n`);
  process.exit(1);
}

const { primary, ink, onPrimary, action, textBrand, textOnTint, band, stats, notes, oklch } = resolved;

/* ============================================================
   校验 —— 不合格就不写文件
   ============================================================ */

const smallTextRatio = stats.actionRatio;

/* ============================================================
   固定刻度的一致性校验 —— tokens.css ↔ color-core.mjs
   ─────────────────────────────────────────────────────────
   中性灰与文字色是「固定值」，但它们同时出现在两个文件里：
     · tokens.css       —— 浏览器实际读的那一份
     · color-core.mjs   —— 生成器写 tokens.json 的那一份
   两处不一致时不会有任何报错，只会让 tokens.json 悄悄停在旧值。
   这里读 tokens.css 实际的值来比对，不一致就拒绝写文件。
   ============================================================ */
function readCssRootVars(file) {
  const css = fs.readFileSync(file, "utf8");
  const raw = {};
  // 两种写法都要认：字面值 #0a0a0a，以及变量引用 var(--color-neutral-900)
  const re = /--([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{3,8}|var\(\s*--[a-z0-9-]+\s*\))\s*;/g;
  let m;
  while ((m = re.exec(css)) !== null) raw[m[1]] = m[2];

  // 解析变量引用（可能嵌套，迭代到稳定为止）
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v.startsWith("#")) { out[k] = v.toLowerCase(); continue; }
    let name = v.match(/--([a-z0-9-]+)/)[1];
    let hops = 0;
    while (raw[name] && !raw[name].startsWith("#") && hops < 10) {
      name = raw[name].match(/--([a-z0-9-]+)/)[1];
      hops++;
    }
    if (raw[name] && raw[name].startsWith("#")) out[k] = raw[name].toLowerCase();
  }
  return out;
}

const cssVars = readCssRootVars(path.join(STYLES, "tokens.css"));
const scaleMismatches = [];
for (const [step, want] of Object.entries(NEUTRAL_SCALE)) {
  const got = cssVars[`color-neutral-${step}`];
  if (got !== want.toLowerCase()) {
    scaleMismatches.push(`neutral-${step}: tokens.css 是 ${got || "(缺失)"}，color-core.mjs 是 ${want}`);
  }
}
const textMismatches = [];
for (const key of ["heading", "body", "secondary"]) {
  const cssKey = { heading: "text-heading", body: "text-body", secondary: "text-secondary" }[key];
  const got = cssVars[cssKey];
  if (got !== TEXT_COLORS[key].toLowerCase()) {
    textMismatches.push(`${cssKey}: tokens.css 是 ${got || "(缺失)"}，color-core.mjs 是 ${TEXT_COLORS[key]}`);
  }
}

const checks = [
  ["500 档等于配置的主色", primary[500].toLowerCase() === primaryHex.toLowerCase()],
  ["色阶从浅到深单调（深色档可用作深色底）", !stats.inverted],
  ["色阶无塌缩（浅色档两两不同）", !stats.collapsed],
  ["主色明度在可用带内（40%–80%）", !band.issues.some((i) => i.text.includes("超出可用带"))],
  [`实心动作色可承载文字（≥${4.35}:1）`, smallTextRatio >= 4.35],
  ["700 档作正文色达标（≥4.5:1）", contrast(primary[700], "#ffffff") >= 4.5],
  ["900 档可用作深色底（白字 ≥7:1）", contrast(primary[900], "#ffffff") >= 7],
  ["白字压品牌暗面达标（≥7:1）", contrast(ink[800], "#ffffff") >= 7],
  ["色阶明度步进比 ≤1.8（过渡均匀）", stats.stepRatio <= 1.8],
  ["中性灰阶与 tokens.css 一致", scaleMismatches.length === 0],
  ["文字色与 tokens.css 一致", textMismatches.length === 0],
];

/* ---------- 深色模式的校验 ----------
   深色方案是算出来的，所以它必须和浅色一样被验。每一项都对应一个
   真实场景：正文读不读得清、按钮字看不看得见、焦点环还在不在。 */
const darkVars = buildDarkVars(primaryHex).vars;
const dCard = darkVars["--surface-card"];
const dPage = darkVars["--surface-page"];
const darkChecks = [
  ["深色：正文压页面 ≥4.5:1", contrast(darkVars["--text-body"], dPage) >= 4.5],
  ["深色：正文压卡片 ≥4.5:1", contrast(darkVars["--text-body"], dCard) >= 4.5],
  ["深色：次要文字压卡片 ≥4.5:1", contrast(darkVars["--text-secondary"], dCard) >= 4.5],
  ["深色：标题压卡片 ≥7:1", contrast(darkVars["--text-heading"], dCard) >= 7],
  ["深色：品牌文字压卡片 ≥4.5:1", contrast(darkVars["--text-brand"], dCard) >= 4.5],
  ["深色：强调边框压卡片 ≥3:1", contrast(darkVars["--border-brand"], dCard) >= 3],
  ["深色：动作色上的文字 ≥4.35:1",
    contrast(darkVars["--action-primary"], darkVars["--text-on-primary"]) >= 4.35],
  ["深色：动作色与卡片可区分 ≥3:1", contrast(darkVars["--action-primary"], dCard) >= 3],
  /* 高亮行（tr.hl）与表头（th）如果解析成同一个色值，高亮行看起来
     就是表头 —— 这是曾经发生过的静默错误。表格行用的是 tint-2，
     表头用的是 subtle，两者必须不是同一个值。 */
  ["深色：高亮行底色与表头不是同一色值",
    darkVars["--surface-tint-2"] !== darkVars["--surface-subtle"]],
  /* 表面是画布，不是品牌色。彩度一旦越界，整屏会被染成品牌色，
     语义色块就失去唯一还能用的区分通道（深色下它们的亮度对比
     只有 1.1–1.2:1，色相是全部）。 */
  ["深色：表面彩度 ≤0.01（画布不被品牌色染色）",
    [dPage, dCard, darkVars["--surface-subtle"]].every((v) => hexToOklch(v).C <= 0.01)],
  /* 层级只走亮度一条通道。彩度若随抬升递增，就凭空多出第二条朝
     彩色方向走的通道 —— 抬升会被读作「更艳」而不是「更高」。 */
  ["深色：表面彩度不随明度递增",
    (() => {
      const cs = [dPage, dCard, darkVars["--surface-subtle"]].map((v) => hexToOklch(v).C);
      return cs.every((c, i) => i === 0 || c <= cs[i - 1] + 0.002);
    })()],
  ["深色：语义色文字压各自底色 ≥4.5:1",
    ["success", "warning", "error", "info"].every(
      (k) => contrast(darkVars[`--color-${k}-text`], darkVars[`--color-${k}-bg`]) >= 4.5
    )],
];

console.log(`\n主色 ${resolved.hex}  →  OKLCH(${(oklch.L * 100).toFixed(1)}% ${oklch.C.toFixed(3)} ${oklch.H.toFixed(1)}°)`);
console.log("配色：主色色阶 + 中性灰阶 + 语义色（无副色）\n");

/* --- 自动判定结果 ---
 * 这是允许用户随便填色之后新增的一段：文字色和动作档位是「算出来的」，
 * 所以必须打印出来让人能核对，而不是只出现在 CSS 里。 */
console.log("自动判定：");
console.log(`  实心面上的文字色   ${onPrimary}${onPrimary === "#ffffff" ? "（白字）" : "（深字）"}  ← 白字压 500 为 ${stats.whiteOn500}:1，翻转线 3:1`);
console.log(`  实心动作色         ${action.base}（${action.baseStep} 档）  文字对比 ${smallTextRatio}:1`);
console.log(`  品牌文字 / 链接色  ${textBrand}  站白底上对比 ${contrast(textBrand, "#ffffff")}:1`);
console.log(`  浅底上的文字色     ${textOnTint}  压 primary-100 对比 ${contrast(textOnTint, primary[100])}:1`);
console.log(`  焦点环 / 强调边框  ${resolved.borderFocus}  压白底对比 ${contrast(resolved.borderFocus, "#ffffff")}:1`);
console.log("");

console.log("档位   主色       白字对比   黑字对比");
console.log("─".repeat(46));
for (const s of STEPS) {
  const p = primary[s];
  const mark = s === 500 ? " ← 基准" : "";
  console.log(
    `${String(s).padStart(3)}   ${p}   ${String(contrast(p, "#ffffff")).padStart(6)}:1  ${String(contrast(p, "#000000")).padStart(6)}:1${mark}`
  );
}
console.log(`\n品牌暗面：${[700, 800, 900].map((k) => `${k} ${ink[k]}`).join("  ")}`);

console.log("\n校验：");
let allPass = true;
for (const [name, ok] of checks.concat(darkChecks)) {
  console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "   ← 需要调整"}`);
  if (!ok) allPass = false;
}
/* 固定刻度不一致时把差异打出来 —— 只说「不一致」等于没说，
   要知道是哪一档、两边各是什么值才能改对。 */
for (const line of scaleMismatches.concat(textMismatches)) {
  console.log(`      · ${line}`);
}
console.log(`\n色阶明度步进比：${stats.stepRatio.toFixed(2)}×（越接近 1 越均匀）`);

for (const issue of band.issues) {
  console.log(`  ${issue.level === "fail" ? "✗" : "⚠"} ${issue.text}`);
}
for (const note of notes) console.log(`  · ${note}`);

if (!allPass) {
  const suggestion = suggestUsable(primaryHex);
  console.log(`\n✗ 主色 ${primaryHex} 不能作为基准色：色板在真实页面里不可用。`);
  if (suggestion) {
    console.log(`  最近的可用色：${suggestion}（保持色相与彩度，把明度拉回带内）`);
  }
  console.log("  可用带之外的色阶会退化——浅色档糊成一片，或深色档反向变亮。");
  console.log("  这不是实现问题：亮黄做主色配白字本来就不可读，任何方案都救不了。");
  console.log("\n未写出任何文件。\n");
  process.exit(1);
}

/* ============================================================
   输出 tokens.generated.css
   ============================================================ */

const stepLines = (prefix, scale) =>
  STEPS.map((s) => `  --color-${prefix}-${s}: ${scale[s]};`).join("\n");

const { vars } = buildThemeVars(primaryHex);

const dec = (hex) => contrast(hex, "#ffffff");

const banner = `/* ============================================================
 * 自动生成 —— 请勿手工编辑
 * ─────────────────────────────────────────────────────────
 * 由 docs/build-theme.mjs 从 src/styles/theme.config.json 生成。
 * 改主色请编辑配置文件后重新运行：
 *     node docs/build-theme.mjs
 *
 * 主色来源：${config.primary}${config.note ? `  （${config.note}）` : ""}
 * 生成时间：${new Date().toISOString().slice(0, 10)}
 * 色彩空间：OKLCH（感知均匀），越界自动降饱和
 *
 * 本文件不只输出色阶 —— 实心面上的文字色、动作色档位、
 * 焦点环与品牌文字色都是「按主色算出来的」，见文件末尾的自适应层。
 * ============================================================ */
`;

const generated = `${banner}
:root {
  /* ---------- 主色阶 ---------- */
${stepLines("primary", primary)}

  /* ---------- 品牌暗面 ----------
   * 同色相深色，替代纯黑。纯黑配品牌色有割裂感，同源深色不会
   */
  --color-ink-700: ${ink[700]};
  --color-ink-800: ${ink[800]};
  --color-ink-900: ${ink[900]};

  /* ---------- RGB 分量 ----------
   * 供需要透明度的场景使用，例如阴影、焦点环、遮罩：
   *     box-shadow: 0 0 0 3px rgb(var(--color-primary-rgb) / 0.14);
   * 这样半透明色也会跟着主色变，不会留下旧主色的残影
   */
  --color-primary-rgb: ${vars["--color-primary-rgb"]};
  --color-ink-800-rgb: ${vars["--color-ink-800-rgb"]};
  --color-action-rgb: ${vars["--color-action-rgb"]};
  --color-focus-rgb: ${vars["--color-focus-rgb"]};

  /* ============================================================
     自适应层 —— 由主色算出的「用什么字、用哪一档」
     ─────────────────────────────────────────────────────────
     换主色只需要改配置：这一层会跟着重算，组件代码不用动。
     判定逻辑在 color-core.mjs 的 resolveBrand()，浏览器预览调的是
     同一个函数，所以预览和这里的值必然一致。
     ============================================================ */

  /* 实心主色面上的文字 / 图标色。
     白字压 500 达 3:1 用白字，否则翻成深色——避免亮黄、亮青这类
     主色把按钮文字糊成看不清的白。 */
  --text-on-primary: ${onPrimary};

  /* 实心动作色：base/hover/active 三档。
     白字压 500 不足 4.5:1（小号文字底线）时自动升到 600，
     使按钮文字在 14–15px 下也达标。当前为 ${action.baseStep} 档。 */
  --action-primary: ${action.base};
  --action-primary-hover: ${action.hover};
  --action-primary-active: ${action.active};

  /* 品牌文字 / 链接色：站白底上 ≥4.5:1，当前为 ${resolved.brandStep} 档。 */
  --text-brand: ${textBrand};

  /* 浅底（primary-100）上的文字色：与浅底 ≥4.5:1，当前为 ${resolved.tintStep} 档。 */
  --text-on-tint: ${textOnTint};

  /* 焦点环 / 选中 / 强调边框：压白底 ≥3:1。主色偏亮时会自动用更深的一档，
     否则焦点环会在浅色主色下消失——焦点可见是无障碍硬要求。 */
  --border-brand: ${resolved.borderFocus};
}
`;

/* ============================================================
   深色模式覆盖块
   ─────────────────────────────────────────────────────────
   只覆盖语义层变量（--surface-* / --text-* / --border-* / --action-*），
   不新造 --color-dark-*。组件代码本来就引用语义层，所以深色模式
   一行组件代码都不用改 —— 这是当初分层的收益。

   同一份变量要输出两次：
     · [data-theme="dark"]        手动切换
     · @media (prefers-color-scheme: dark)  跟随系统
   用 :root:not([data-theme="light"]) 让「手动选浅色」能压过系统偏好。
   JS 不可用时媒体查询这一份就是兜底。
   ============================================================ */

const dark = buildDarkVars(primaryHex);
const darkLines = Object.entries(dark.vars)
  .map(([k, v]) => `  ${k}: ${v};`)
  .join("\n");

const darkBlock = `/* ============================================================
 * 深色模式
 * ─────────────────────────────────────────────────────────
 * 不是「把颜色反过来」—— 浅色文字直接放深底会看不见（正文 1.23:1）。
 * 每个角色都重新取值，推导逻辑见 color-core.mjs 的 buildDarkVars()。
 *
 * 页面底不用 primary-900，也不用 ink-900：
 *   · primary-900 的彩度在各主色下全部撞 sRGB 边界，铺满整屏就是
 *     整屏深饱和色，且明度随品牌漂移（0.259–0.320）；
 *   · ink-900 固定了明度，色相仍跟着主色走 —— 红主色下是 #210907、
 *     蓝主色下是 #061028，大面积铺开仍是一块有明确颜色倾向的画布，
 *     等于把品牌色推到 95% 的面积。
 * 画布改用独立的中性阶梯（L 0.18 / 0.30 / 0.42，彩度恒为 0.004）。
 * 品牌色退出画布，只留在动作色、品牌文字、强调边框与有界的品牌块上。
 * ============================================================ */
${darkLines}
`;

const darkCss = `
/* ---------- 手动切换 ---------- */
[data-theme="dark"] {
${darkBlock}}

/* ---------- 跟随系统（手动选浅色时被压过） ---------- */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
${darkBlock.replace(/^/gm, "  ")}
  }
}
`;

fs.writeFileSync(OUT_TOKENS, generated + darkCss);

/* ============================================================
   输出 color-core.browser.js
   ─────────────────────────────────────────────────────────
   color-core.mjs 用 ESM 写（Node 侧 import 它）。浏览器里不做打包，
   所以这里把它转成一份普通脚本：去掉 export 关键字，把导出名挂到
   window.ColorCore 上。转换是机械的，不重新实现任何数学。
   ============================================================ */

const coreSrc = fs.readFileSync(CORE, "utf8");

/* 去掉行首的 export，其余一字不改 */
const stripped = coreSrc.replace(/^export\s+/gm, "");

const browserCore = `/* ============================================================
 * 自动生成 —— 请勿手工编辑
 * ─────────────────────────────────────────────────────────
 * 由 docs/build-theme.mjs 从 docs/color-core.mjs 转换而来。
 * 改色彩数学请改 color-core.mjs，然后重新运行生成器。
 *
 * 浏览器侧通过 window.ColorCore 访问全部函数。
 * ============================================================ */

(function (global) {
"use strict";

${stripped}

global.ColorCore = { ${BROWSER_EXPORTS.join(", ")} };
})(typeof window !== "undefined" ? window : globalThis);
`;

if (WRITE_BROWSER_CORE) fs.writeFileSync(OUT_BROWSER_CORE, browserCore);

/* ============================================================
   输出 tokens.json —— 供设计工具 / 代码生成读取
   ─────────────────────────────────────────────────────────
   这份文件以前是手工维护的，于是换主色后它会悄悄停在旧值上：
   看了 tokens.json 以为主色是 A，实际 CSS 里是 B。既然它的内容
   全部由主色决定，就一并交给生成器写。
   ============================================================ */

const tokensJson = {
  primary,
  neutral: NEUTRAL_SCALE,
  ink,
  text: {
    ...TEXT_COLORS,
    brand: textBrand,
    onTint: textOnTint,
    onPrimary,
  },
  action: {
    primary: action.base,
    hover: action.hover,
    active: action.active,
    borderFocus: resolved.borderFocus,
  },
  meta: {
    primaryHex: resolved.hex,
    okLightness: +oklch.L.toFixed(4),
    okChroma: +oklch.C.toFixed(4),
    okHue: +oklch.H.toFixed(2),
    whiteOn500: stats.whiteOn500,
    stepRatio: +stats.stepRatio.toFixed(2),
  },
};
fs.writeFileSync(OUT_JSON, JSON.stringify(tokensJson, null, 2) + "\n");

console.log(`\n已写出：`);
const show = (f) => path.relative(process.cwd(), f) || f;
console.log(`  ${show(OUT_TOKENS)}`);
if (WRITE_BROWSER_CORE) console.log(`  ${show(OUT_BROWSER_CORE)}`);
console.log(`  ${show(OUT_JSON)}`);
/* 生成完没人知道要在入口里引这个文件，是常见卡点 —— 直接给出那两行。 */
if (ARG_OUT) {
  const rel = path.relative(path.resolve(process.cwd(), ARG_OUT), OUT_TOKENS).split(path.sep).join("/");
  console.log(`\n下一步：在你的样式入口里，把生成结果接在 UI 规范之后：\n`);
  console.log(`  @import "ui-standards/styles";`);
  console.log(`  @import "./${rel}";\n`);
  console.log(`或 JS 入口：\n`);
  console.log(`  import 'ui-standards/styles'`);
  console.log(`  import './${rel}'`);
}
console.log(`\n全部通过。\n`);
