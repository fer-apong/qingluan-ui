/* ============================================================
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

/* ============================================================
   色彩核心 —— 生成器与浏览器预览共用的唯一一份数学
   ─────────────────────────────────────────────────────────
   这个文件同时被两处使用：
     · Node：src/theme/build-theme.mjs  import 它生成 tokens.generated.css
     · 浏览器：由 build-theme.mjs 转换成 color-core.browser.js 后引入

   两边必须是同一套公式。只要复制一份到页面里，预览和最终产物就会
   在某天悄悄分叉（改了生成器忘了改页面），而且是"看着能用"的分叉。

   因此：本文件不 import 任何 node 内置模块，保持纯函数、可直接在
   浏览器里跑。浏览器版由生成器自动转换，不要手写第二份。
   ============================================================ */

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];

/* ============================================================
   中性灰阶与文字色 —— 固定值，不随主色变
   ─────────────────────────────────────────────────────────
   ⚠️ 这份常量是 tokens.json 的来源，而 tokens.css 是 CSS 的来源。
      两者必须一致。生成器会在写文件前读 tokens.css 做一次比对，
      不一致就直接报错 —— 因为「同一组值维护在两个文件里」是
      分叉的温床：改了 CSS 忘了常量（或反过来），tokens.json 会
      悄悄停在旧值，而没有任何东西会告诉你。
   ============================================================ */

const NEUTRAL_SCALE = {
  0: "#ffffff", 50: "#f9f9f9", 100: "#f4f4f4", 200: "#e3e3e3", 300: "#d9d9d9",
  /* 500 是色阶里唯一满足 WCAG 非文本对比 3:1 的灰（压白底 3.03:1），
     用途是图标、图形边界这类「必须看得见」的灰。 */
  400: "#c2c2c2", 500: "#949494", 600: "#6b6b6b", 700: "#4a4a4a",
  800: "#262626", 900: "#0a0a0a",
};

const TEXT_COLORS = {
  heading: "#0a0a0a",
  body: "#262626",
  secondary: "#6b6b6b",
  muted: NEUTRAL_SCALE[500],
  inverse: "#ffffff",
  inverseMuted: "rgba(255,255,255,.68)",
};

/* ---------- 基础换算 ---------- */

function normalizeHex(input) {
  if (typeof input !== "string") return null;
  const h = input.trim().replace(/^#/, "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return "#" + full.toLowerCase();
}

function hexToRgb(hex) {
  const h = (normalizeHex(hex) || String(hex)).replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}

function rgbToHex([r, g, b]) {
  return (
    "#" +
    [r, g, b]
      .map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0"))
      .join("")
  );
}

/** hex → "R G B" 三通道数值，供 CSS 里做半透明叠加用
 *  例：rgb(var(--color-primary-rgb) / 0.16) */
function hexToRgbTriplet(hex) {
  return hexToRgb(hex)
    .map((v) => Math.round(v * 255))
    .join(" ");
}

const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const linearToSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

/** sRGB(0-1) → OKLab */
function rgbToOklab([r, g, b]) {
  const R = srgbToLinear(r), G = srgbToLinear(g), B = srgbToLinear(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** OKLab → 线性 sRGB（可能越界，需自行判断） */
function oklabToLinearSrgb([L, a, b]) {
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** OKLCH → hex。若超出 sRGB 色域，按二分法降饱和度直到进入色域 */
function oklchToHex(L, C, H) {
  const inGamut = (lin) => lin.every((v) => v >= -0.0001 && v <= 1.0001);
  let lo = 0, hi = C;
  const rad = (H * Math.PI) / 180;
  let lin = oklabToLinearSrgb([L, C * Math.cos(rad), C * Math.sin(rad)]);
  if (!inGamut(lin)) {
    for (let i = 0; i < 28; i++) {
      const mid = (lo + hi) / 2;
      const test = oklabToLinearSrgb([L, mid * Math.cos(rad), mid * Math.sin(rad)]);
      if (inGamut(test)) { lo = mid; lin = test; } else { hi = mid; }
    }
  }
  return rgbToHex(lin.map(linearToSrgb));
}

function hexToOklch(hex) {
  const [L, a, b] = rgbToOklab(hexToRgb(hex));
  const C = Math.sqrt(a * a + b * b);
  let H = (Math.atan2(b, a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { L, C, H };
}

/* ---------- 对比度 ---------- */

function relLum(hex) {
  const [r, g, b] = hexToRgb(hex).map(srgbToLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const x = relLum(a), y = relLum(b);
  const hi = Math.max(x, y), lo = Math.min(x, y);
  return +((hi + 0.05) / (lo + 0.05)).toFixed(2);
}

/* ============================================================
   色阶推导
   ─────────────────────────────────────────────────────────
   基准色永远落在 500 档（填什么，500 就是什么）。
   浅色档向近白插值并降饱和，深色档向近黑插值并收饱和。

   两条约束会冲突时优先保「观感」而不是「数学均匀」：
     1. 500 档必须精确等于输入的色值      ← 不能动
     2. 各档明度步进尽量均匀              ← 尽量
     3. 50 档接近白、900 档接近黑          ← 尽量

   ⚠️ 主色过亮或过暗时这个公式会退化（浅半段糊成一片，
      或深半段反转变亮）。validatePrimary() 负责把这种情况指出来，
      而不是悄悄产出一套不能用的色板。
   ============================================================ */

const LIGHT_MAX = 0.98;
const LIGHT_STEPS = 5;   // 400 300 200 100 50
const DARK_STEPS = 4;    // 600 700 800 900
const DARK_MIN_FLOOR = 0.26;
const DARK_MIN_CEIL = 0.32;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function buildScale({ L, C, H }) {
  const idealDarkMin = L - (DARK_STEPS * (LIGHT_MAX - L)) / LIGHT_STEPS;
  const darkMin = clamp(idealDarkMin, DARK_MIN_FLOOR, DARK_MIN_CEIL);

  const out = {};
  for (let i = 0; i < STEPS.length; i++) {
    const step = STEPS[i];
    let l, c;
    if (step === 500) {
      l = L; c = C;                                    // 基准色原样保留
    } else if (step < 500) {
      const idx = 5 - i;                               // 400→1, 300→2 ... 50→5
      const t = idx / LIGHT_STEPS;
      l = L + (LIGHT_MAX - L) * t;
      c = C * (1 - 0.62 * t);                          // 浅色承载不了高饱和，渐变降
    } else {
      const idx = i - 5;                               // 600→1 ... 900→4
      const t = idx / DARK_STEPS;
      l = L - (L - darkMin) * t;
      c = C * (1 - 0.30 * t);                          // 深色略收饱和，避免发闷
    }
    out[step] = oklchToHex(l, Math.max(0, c), H);
  }
  return out;
}

/** 色阶明度步进比。越接近 1 说明明暗过渡越均匀 */
function stepRatio(scale) {
  const Ls = STEPS.map((s) => hexToOklch(scale[s]).L);
  const d = Ls.slice(1).map((v, i) => Math.abs(v - Ls[i]));
  return Math.max(...d) / Math.min(...d);
}

/** 色阶是否严格从浅到深。主色过暗时深半段会反向变亮（静默错误） */
function isMonotonic(scale) {
  const Ls = STEPS.map((s) => hexToOklch(scale[s]).L);
  return Ls.every((v, i) => i === 0 || v < Ls[i - 1] + 0.0001);
}

/**
 * 色阶的两个退化形态，分开报 —— 它们的成因相反，修法也不同：
 *   inverted  深半段反向变亮（主色过暗）—— 600–900 不能当深色底用
 *   collapsed 相邻两档算成同一个色值（主色过亮）—— 浅半段失去层次
 */
function scaleProblems(scale) {
  const Ls = STEPS.map((s) => hexToOklch(scale[s]).L);
  const hexes = STEPS.map((s) => String(scale[s]).toLowerCase());
  const inverted = Ls.some((v, i) => i > 1 && v > Ls[i - 1] + 0.005 && Ls[i - 1] > Ls[i - 2]);
  const collapsed = hexes.some((v, i) => i > 0 && v === hexes[i - 1]);
  return { inverted, collapsed };
}

/* ============================================================
   配色三层：主色色阶 + 中性灰阶 + 语义色
   ─────────────────────────────────────────────────────────
   语义色固定色相、不参与主色推导。这一层只有四个角色：
   成功 / 警告 / 错误 / 信息。
   ============================================================ */

/* ============================================================
   品牌面上用什么颜色的字 —— 自动判定
   ─────────────────────────────────────────────────────────
   规则：以 3:1 为翻转线，白色优先。
     · 白字压 500 ≥ 3:1  → 白字（品牌色的常见情况都在这）
     · 白字压 500 < 3:1  → 深字 #0a0a0a

   为什么不用「谁对比度高就用谁」：橙、红、深蓝这类品牌色，
   黑字对比度（6.88:1）本来就高于白字（3.05:1），按"取最高"会把
   按钮全部翻成黑字，和设计意图、和已定稿的规范全部相反。
   3:1 是「最大对比度翻转点」之外的品牌约定线。

   深字用 #0a0a0a 而不是纯黑：与文字色体系一致（标题色），
   纯黑压在饱和色上会显得生硬。

   ⚠️ 判定用 WCAG 相对亮度，不能用 OKLCH 的 L ——
      两者不是一回事（黄色和蓝色在同一 OKLCH L 下感知亮度差很多）。
   ============================================================ */

const ON_LIGHT = "#ffffff";
const ON_DARK = "#0a0a0a";

/* 三个阈值，含义不同，不要混用：
 *   LARGE_MIN 3.0  大字（≥18px）/ 图标 / 图形的底线 —— 翻转线
 *   SMALL_MIN 4.5  小号文字（<18px）的底线 —— 决定动作色是否要升档
 *   SPEC_MIN 4.35  本规范既有的「600 档可承载小号文字」验收线
 *                  （比 4.5 略低，是原规范定下的实测底线）
 */
const LARGE_MIN = 3.0;
const SMALL_MIN = 4.5;
const SPEC_MIN = 4.35;

const BAND_FAIL = [0.40, 0.80];
const BAND_WARN = [0.45, 0.75];

/** 最近的可用色：保持色相与彩度，只把明度拉回带内 */
function suggestUsable(hex) {
  const { L, C, H } = hexToOklch(hex);
  if (L >= BAND_FAIL[0] && L <= BAND_FAIL[1]) return null;
  const target = L < BAND_FAIL[0] ? 0.44 : 0.76;
  return oklchToHex(target, C, H);
}

/** 从 startStep 起（往深色方向）找第一个对比度达标的档位 */
function firstStepMeeting(scale, startStep, target, onColor = ON_LIGHT) {
  for (const s of STEPS) {
    if (s < startStep) continue;
    if (contrast(scale[s], onColor) >= target) return s;
  }
  return 900;
}

/** 从 startStep 起往「更亮」方向找（深色背景上的对比度靠提亮获得）。
 *  深色品牌色（如紫）用固定档位会不达标 —— 实测紫的 300 档压卡片只有
 *  4.30:1、400 档只有 2.77:1，必须让算法自己找到够亮的那一档。 */
function firstStepMeetingUp(scale, startStep, target, onColor) {
  const from = STEPS.indexOf(startStep);
  for (let i = from; i >= 0; i--) {
    if (contrast(scale[STEPS[i]], onColor) >= target) return STEPS[i];
  }
  return STEPS[0];
}

/** 明度带 + 步进 + 色阶退化，合成一条结论 */
function bandVerdict(L, ratio, problems) {
  const issues = [];
  let level = "ok";
  const push = (lv, text) => { issues.push({ level: lv, text }); if (lv === "fail" || level === "ok") level = lv; };

  if (problems && problems.inverted) {
    push("fail", "色阶倒转：主色过暗，600–900 档反而比 500 更亮，深色档不可用。");
  }
  if (problems && problems.collapsed) {
    push("fail", "色阶塌缩：浅色档两两算成同一个色值，50–400 失去层次。");
  }
  if (L < BAND_FAIL[0] || L > BAND_FAIL[1]) {
    push("fail", `主色明度 ${(L * 100).toFixed(1)}% 超出可用带 ${BAND_FAIL[0] * 100}–${BAND_FAIL[1] * 100}%：${L < BAND_FAIL[0] ? "偏黑，深色档失去层次" : "偏亮，浅色档糊成一片、白字也压不住"}。`);
  } else if (L < BAND_WARN[0] || L > BAND_WARN[1]) {
    push("warn", `主色明度 ${(L * 100).toFixed(1)}% 接近可用带边界（推荐 ${BAND_WARN[0] * 100}–${BAND_WARN[1] * 100}%）：色阶两端会变紧，建议复核观感。`);
  }
  if (ratio > 1.8) {
    push("warn", `色阶明度步进比 ${ratio.toFixed(2)}× 偏大（≤1.8 才均匀）：某一侧留给色阶的空间不足。`);
  }
  return { level, issues, lightness: L, ratio };
}

/**
 * 一次算出主色带来的全部派生结论。
 * 生成器和浏览器预览都调这一个，保证两边完全一致。
 *
 * 文字色自动判定的规则（white-first，见 ON_LIGHT / LARGE_MIN）：
 *   白字压 500 ≥4.5:1  → 白字，动作色用 500（小号文字也够）
 *   白字压 500 3–4.5:1  → 白字，动作色升到 600（小号文字需要更深一档）
 *   白字压 500 <3:1     → 深字 #0a0a0a，动作色留在 500
 * 不用「谁对比度高用谁」：橙、红、深蓝这类品牌色，黑字对比度本来就
 * 高于白字，按取最高会把按钮全翻成黑字，和品牌意图相反。
 */
/* ============================================================
   品牌暗面 ink —— 三档，明度均匀、彩度可见
   ─────────────────────────────────────────────────────────
   用途：页脚、深色区块、深色卡片。目标是「带品牌色相的深色」，
   而不是「另一种黑」。

   ⚠️ 这里有过两个真实的错误，改之前先读：
     1. 旧的明度是 0.34 / 0.26 / 0.20，步进 0.08 / 0.06 ——
        相邻对比只有 1.32:1 和 1.17:1，比中性灰阶最弱的一档
        （1.31:1）还弱，三档分开看就是同一个颜色，没有层级。
     2. 旧的彩度是 min(0.022, C × 0.09)。默认青主色（C=0.088）
        只拿到 0.008 —— 在 L≈0.26 处这个色相的可用上限是 0.047，
        仅用了六分之一。结果 #202525 是一块中性炭黑，
        色相完全读不出来，「带品牌色相」这个说法没兑现。

   现在的做法：明度固定三档 0.42 / 0.30 / 0.18（步进 0.12，
   与中性灰阶深端的 0.119–0.141 对齐），彩度取「该明度下
   sRGB 色域内可达彩度」的固定比例 —— 而不是主色彩度的比例。

   为什么不能用主色彩度的比例：可达彩度随明度骤降，而且不同
   色相差异极大。同一个 L=0.26 处，青的可达上限是 0.047、橙是
   0.072、蓝是 0.109。用统一比例会得到「蓝很蓝、青几乎没色」。
   按「可达上限」取比例，才能保证任何主色下色相都读得出来。
   ============================================================ */

const INK_PLAN = [
  { step: 700, L: 0.42, role: "深色区块 / 深色卡片" },
  { step: 800, L: 0.30, role: "页脚 / 大面积深色" },
  { step: 900, L: 0.18, role: "最深底 / 需要最大对比时" },
];

/** 某个明度、色相下 sRGB 色域内可达的最大彩度（二分求边界） */
function maxChroma(L, H) {
  let lo = 0, hi = 0.4;
  const rad = (H * Math.PI) / 180;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    const lin = oklabToLinearSrgb([L, mid * Math.cos(rad), mid * Math.sin(rad)]);
    const inGamut = lin.every((v) => v >= -0.0001 && v <= 1.0001);
    if (inGamut) lo = mid; else hi = mid;
  }
  return lo;
}

/* 彩度用绝对预算，不用「可达上限的比例」。
   比例派生的彩度会随色相漂移：同一套规则下，青在 L=0.18 只拿到
   0.018、紫拿到 0.055，差三倍 —— 换主色后「品牌暗面」一会儿近黑、
   一会儿深紫，浓度不可预期。绝对预算让它在任何主色下都是同一个
   浓度，色相只决定倾向，不决定深浅。

   上界按色域裁剪：青在 L=0.18 的可达上限只有 0.031，0.028 落在
   边界内侧；蓝、紫这类上限更高的色相也只到这个值。 */
const INK_CHROMA = 0.028;

function buildInk(oklch) {
  const ink = {};
  for (const { step, L } of INK_PLAN) {
    const cap = maxChroma(L, oklch.H);
    ink[step] = oklchToHex(L, Math.min(INK_CHROMA, cap * 0.98), oklch.H);
  }
  return ink;
}

/**
 * 主色 → 全部派生结论。
 *
 * @param {string} primaryHex 500 档主色
 * @param {{onPrimary?: "light"|"dark"}} [options]
 *   onPrimary 强制实心面上的文字色，跳过自动判定：
 *     "light" → 固定白字，"dark" → 固定深字，不传 → 自动（白字优先，3:1 翻转）。
 *   预置主题用 "light" —— 品牌色做背景 + 白字是设计方定的口径，
 *   不按比值翻黑。项目唯一的那个主色仍走自动判定。
 */
function resolveBrand(primaryHex, options = {}) {
  const hex = normalizeHex(primaryHex);
  if (!hex) throw new Error(`不是合法的十六进制颜色：${primaryHex}（需要 #rgb 或 #rrggbb）`);

  const oklch = hexToOklch(hex);
  const primary = buildScale(oklch);
  const ink = buildInk(oklch);

  const whiteOn500 = contrast(primary[500], ON_LIGHT);
  const darkOn500 = contrast(primary[500], ON_DARK);
  const forced = options.onPrimary === "light" ? ON_LIGHT
    : options.onPrimary === "dark" ? ON_DARK
    : null;
  const onPrimary = forced ?? (whiteOn500 >= LARGE_MIN ? ON_LIGHT : ON_DARK);

  /* 动作色：实心底该用哪一档。
     文字色已定（上一步），这里只负责把底色挪到能承载小号文字的位置。

     ⚠️ 强制文字色时**不升档**：底色要的就是标准色（500）本身。
        升到 600 会让实心面明显偏离品牌色，而「用白字」是设计方定的
        口径，不是这段推导该替它改的事。 */
  let actionBaseStep = 500;
  if (!forced && onPrimary === ON_LIGHT && whiteOn500 < SMALL_MIN) {
    // 仍用白字，但小号文字需要更深一档；不跳两档，避免按钮离品牌色太远
    actionBaseStep = 600;
  }
  const baseIdx = STEPS.indexOf(actionBaseStep);
  const action = {
    base: primary[STEPS[baseIdx]],
    baseStep: STEPS[baseIdx],
    hover: primary[STEPS[Math.min(baseIdx + 1, STEPS.length - 1)]],
    active: primary[STEPS[Math.min(baseIdx + 2, STEPS.length - 1)]],
  };
  const smallTextRatio = contrast(action.base, onPrimary);
  const smallTextOk = smallTextRatio >= SPEC_MIN;

  // 焦点环与强调边框：必须和白色卡片有 3:1，否则换了浅色主色焦点就看不见了
  const focusStep = firstStepMeeting(primary, 500, LARGE_MIN);
  const borderFocus = primary[focusStep];

  // 品牌文字/链接：站在白/浅底上要 ≥4.5:1，从 600 起找
  const brandStep = firstStepMeeting(primary, 600, SMALL_MIN);
  const textBrand = primary[brandStep];

  // 浅底（badge 底 primary-100）上的文字：和 primary-100 也要 ≥4.5:1
  const tintStep = firstStepMeeting(primary, 600, SMALL_MIN, primary[100]);
  const textOnTint = primary[tintStep];

  const ratio = stepRatio(primary);
  const problems = scaleProblems(primary);
  const band = bandVerdict(oklch.L, ratio, problems);

  // 动作色即使是 600，也可能仍达不到 4.35（如橙色 4.36 刚好过线，
  // 再浅一点的主色就会掉出去）——这种情况要说出来，不能默默发出
  const notes = [];
  if (forced) {
    /* 强制文字色时把实测值报出来：设计决定可以覆盖判定，
       但不能让人以为它「达标」。 */
    if (smallTextRatio < SPEC_MIN) {
      notes.push(
        `实心面上的文字固定为${forced === ON_LIGHT ? "白色" : "深色"}，压 500 档为 ${smallTextRatio}:1（低于 ${SPEC_MIN}:1，设计已声明，不自动翻转）。`
      );
    }
  } else if (onPrimary === ON_LIGHT && smallTextRatio < SMALL_MIN) {
    notes.push(
      smallTextOk
        ? `白字压动作色 ${smallTextRatio}:1，达到本规范既有底线 ${SPEC_MIN}:1，但低于严格 WCAG 4.5:1；正文级文字建议再深一档。`
        : `白字压动作色只有 ${smallTextRatio}:1，连 ${SPEC_MIN}:1 都没到：文字请改用深色，或把主色加深。`
    );
  }
  if (actionBaseStep !== 500) {
    notes.push(`白字压 500 只有 ${whiteOn500}:1，不足以承载小号文字，实心动作色已自动升到 ${actionBaseStep} 档。`);
  }
  if (!forced && onPrimary === ON_DARK) {
    notes.push(`主色偏亮（白字压 500 只有 ${whiteOn500}:1），实心面上的文字已自动改为深色 ${ON_DARK}。`);
  }

  return {
    hex,
    oklch,
    primary,
    ink,
    rgb: {
      primary: hexToRgbTriplet(primary[500]),
      ink800: hexToRgbTriplet(ink[800]),
      action: hexToRgbTriplet(action.base),
      borderFocus: hexToRgbTriplet(borderFocus),
    },
    onPrimary,
    action,
    actionBaseStep,
    borderFocus,
    focusStep,
    textBrand,
    brandStep,
    textOnTint,
    tintStep,
    stats: {
      whiteOn500,
      darkOn500,
      actionRatio: smallTextRatio,
      stepRatio: ratio,
      inverted: problems.inverted,
      collapsed: problems.collapsed,
      smallTextOk,
    },
    band,
    notes,
  };
}

/**
 * 主色 → 全部自适应 CSS 变量。
 * 生成器把它写成 CSS 文本，浏览器用它覆盖 :root 上的同名变量 ——
 * 两边共用这一个函数，页面预览和最终产物不可能不一致。
 *
 * options 透传给 resolveBrand（`onPrimary` 可强制实心面上的文字色）。
 */
function buildThemeVars(primaryHex, options = {}) {
  const r = resolveBrand(primaryHex, options);
  const vars = {};
  for (const s of STEPS) vars[`--color-primary-${s}`] = r.primary[s];
  for (const s of [700, 800, 900]) vars[`--color-ink-${s}`] = r.ink[s];

  vars["--color-primary-rgb"] = r.rgb.primary;
  vars["--color-ink-800-rgb"] = r.rgb.ink800;
  vars["--color-focus-rgb"] = r.rgb.borderFocus;
  vars["--color-action-rgb"] = r.rgb.action;

  vars["--text-on-primary"] = r.onPrimary;
  vars["--action-primary"] = r.action.base;
  vars["--action-primary-hover"] = r.action.hover;
  vars["--action-primary-active"] = r.action.active;
  vars["--border-brand"] = r.borderFocus;
  vars["--text-brand"] = r.textBrand;
  vars["--text-on-tint"] = r.textOnTint;
  /* 实心品牌块的分离边与角标底色。
     浅色模式用不着分离边（浅底上的实心块本来就跳出来），
     深色模式必须给：深品牌色压在深卡片上亮度几乎相同
     （实测洒蓝 #182876 压卡片只有 1.04:1），没有边就分不出按钮。

     角标底色要往「文字色的反方向」推：白字配深色叠加层、
     深字配浅色叠加层。反色角标（白底品牌字）的对比度与主块
     完全相同（比值对称），主块不达标时角标也一定不达标。 */
  const white = r.onPrimary === ON_LIGHT;
  vars["--solid-ring"] = "inset 0 0 0 1px transparent";
  vars["--solid-badge-bg"] = white ? "rgba(0, 0, 0, 0.32)" : "rgba(255, 255, 255, 0.9)";

  return { vars, resolved: r };
}

/* ============================================================
   深色模式
   ─────────────────────────────────────────────────────────
   不是「把颜色反过来」—— 实测把浅色文字直接放深底：正文 #262626
   只有 1.23:1、标题 #0a0a0a 是 1.06:1，等于看不见。每个角色都要
   重新取值。

   ⚠️ 页面底既不用 primary-900，也不用 ink-900。两条都不成立：
     1. primary-900 的彩度在各主色下全部撞 sRGB 边界，铺满整屏就是
        整屏深饱和色，且明度随品牌漂移（0.259–0.320）；
     2. ink-900 只固定了明度，色相仍跟着主色走 —— 红主色下是
        #210907、蓝主色下是 #061028。大面积铺开仍是一块有明确颜色
        倾向的画布，等于把品牌色推到 95% 的面积，还把语义色块唯一
        还能用的色相通道占掉。
   画布改用独立的中性阶梯（见 buildDarkSurfaces）。品牌色退出画布，
   只留在动作色、品牌文字、强调边框和有界的品牌块（ink、surface-dark）
   上 —— 也就是它在浅色模式里本来就占据的那层角色。

   品牌色在深色模式里是「提亮」而不是变暗：动作色从 500 起往亮的方向
   逐档找，直到压卡片达标。归档里当年手调的深色主色 #f98941 ≈ 暖橙的
   primary-400 #f88a44，说明手调的结果与按档位上移是一致的。

   表面对应关系（A0 对标后，2026-12-21 存档）：
     浅色                         深色
     surface-page    neutral-0   → 中性 L=0.18
     surface-sidebar neutral-50  → 中性 L=0.222（比页面亮一档 ≈4）
     surface-card    neutral-0   → 中性 L=0.30
     surface-subtle  neutral-100 → 中性 L=0.42
     surface-dark    ink-800     → ink-800（值不变，关系反转：
                                   从「远暗于页面」变成「略亮于页面」）
   ============================================================ */

/* 深色语义色 —— 色相固定，与浅色模式同一套约定。
   main 用的是归档里当年实测的亮色，并已按「深色三档表面」重新校验：
   page(#081413) / card(#1c3231) / tint(#325452) 全部 ≥4.5:1。
   success / error / info 在原亮色上压 tint 只有 3.1–4.1:1，因此各提亮一档；
   bg 是同色相的深色底（L=0.24 / C=0.030），main 压 bg 均 ≥6:1。
   深色模式下语义色不再需要「底 + 字」两级 —— 亮色本身就能当文字，
   所以 text 直接等于 main。 */
const DARK_SEMANTIC = {
  success: { bg: "#152318", main: "#79d390" },
  warning: { bg: "#271e0e", main: "#f3b94c" },
  error:   { bg: "#2c1a17", main: "#feaca4" },
  info:    { bg: "#15202d", main: "#92c2ff" },
  /* 节假日：深色下提亮到 #f08a7c 压卡片 5.4:1，
     底用深一档的酒红，不跟着 error 走（语义不同）。 */
  holiday: { bg: "#2f1a17", main: "#f08a7c" },
};

/* ============================================================
   深色表面 —— 近中性阶梯，不继承主色色相
   ─────────────────────────────────────────────────────────
   表面是画布，不是品牌色。浅色模式下「任何主色都不会难看」这个
   承诺，靠的是页面底和卡片固定为中性灰（C≈0），品牌色只出现在
   按钮、链接、标签这些不到 5% 面积的小块上。

   深色模式如果让画布继承主色色相，品牌色就扩到 95% 的面积，那个
   承诺立刻失效。实测红主色下页面底 #210907、卡片 #4a1f19，整屏
   读作酒红；同时 --surface-tint-2 与 --color-error-bg 的色相差
   只有 0.1°，语义色块与页面底的亮度对比 1.14:1、色相差 2° ——
   两条通道同时失效，「这里出错了」再也无法表达。

   所以画布用固定明度、固定彩度的阶梯：
     L 0.18 / 0.30 / 0.42，C 恒为 0.004
   与 iOS 深色 #1C1C1E（C=0.004）、Material 3 #1C1B1F（C=0.008）
   同一量级。保留一丝彩度而不是纯中性：与纯黑拉开距离，也留出将来
   按品牌做极淡暖冷倾向的位置。

   ⚠️ 彩度必须恒定，不能随明度递增。可达彩度随 L 单调上升，按
      「上限的比例」取会让抬升的表面同时变艳 —— 层级本来只该走
      亮度一条通道，那样会凭空多出一条朝彩色方向走的第二通道，
      读作「更艳」而不是「更高」。
   ============================================================ */
/* sidebar 比 page 亮一档（A0 对标裁定，2026-12-21 存档）：≈4 个 L* 点，
   默认主色 H 205.7 下 L=0.222 实测命中拍板值 #191c1c —— 现状侧栏
   继承卡色（差 ≈12 点）把视觉重心推向导航区。预置主题按各自色相
   同式推导，走查时逐套过。 */
const DARK_SURFACE_L = { page: 0.18, sidebar: 0.222, card: 0.30, subtle: 0.42 };
const DARK_SURFACE_CHROMA = 0.004;

function buildDarkSurfaces(hue) {
  const out = {};
  for (const [role, L] of Object.entries(DARK_SURFACE_L)) {
    out[role] = oklchToHex(L, DARK_SURFACE_CHROMA, hue);
  }
  return out;
}

/* 深色面上的边框必须用半透明白，不能用更深的灰 ——
   深底上再加深就等于隐形。三档不透明度对应浅色的三档灰。 */
const DARK_BORDER = {
  subtle: "rgba(255, 255, 255, 0.10)",
  default: "rgba(255, 255, 255, 0.18)",
  strong: "rgba(255, 255, 255, 0.28)",
};

/* 阴影在深色面上几乎不可见（暗底 + 暗影），所以深色模式靠
   亮度差表达层级，阴影只留给真正需要浮起的浮层。 */
const DARK_SHADOW = {
  xs: "0 1px 2px rgba(0, 0, 0, 0.30)",
  card: "0 1px 2px rgba(0, 0, 0, 0.30), 0 4px 12px rgba(0, 0, 0, 0.32)",
  pop: "0 8px 28px rgba(0, 0, 0, 0.50), 0 2px 6px rgba(0, 0, 0, 0.36)",
  modal: "0 24px 64px rgba(0, 0, 0, 0.66), 0 8px 24px rgba(0, 0, 0, 0.44)",
};

/**
 * 主色 → 深色模式的变量覆盖表。
 *
 * 只覆盖语义层变量（--surface-* / --text-* / --border-* / --action-*），
 * 不新造 --color-dark-*。这样组件代码一行都不用改 —— 它们本来就
 * 引用语义层，换一组值就换了主题。
 *
 * 品牌相关的项引用 --color-primary-* 而不是写死色值，这样运行时
 * 改主色时深色模式会跟着变（浅色模式和深色模式共用同一套色阶）。
 */
function buildDarkVars(primaryHex, options = {}) {
  const r = resolveBrand(primaryHex, options);
  const { ink, primary } = r;
  const forcedOnPrimary = options.onPrimary === "light" ? ON_LIGHT
    : options.onPrimary === "dark" ? ON_DARK
    : null;

  const surf = buildDarkSurfaces(r.oklch.H);

  /* 品牌文字、强调边框、动作色：站在卡片上必须达标。
     都按对比度选档 —— 深色品牌色（紫、深蓝）的 400 档不够亮：
     实测紫的 400 档压卡片只有 2.77:1（动作色不足 3:1 非文本对比）、
     300 档当文字只有 4.30:1。固定档位在浅色品牌下能蒙对，换个
     深色品牌就崩，所以一律让算法找够亮的那一档。

     ⚠️ 声明了固定文字色时，动作色**不往上提亮**：提亮的目的是让
        深色品牌在深色卡片上显出来，代价是品牌色被换成掺白的浅色调
        （实测：洒蓝 #182876 → #6279b8、星灰绿 #003D37 → #5f857f）。
        用户选的是标准色，深色模式下看到的必须是它本身，配白字。 */
  const cardBg = surf.card;
  const brandStepDark = firstStepMeetingUp(primary, 500, 4.5, cardBg);
  const borderStepDark = firstStepMeetingUp(primary, 500, 3.0, cardBg);
  const actionStepDark = forcedOnPrimary
    ? 500
    : firstStepMeetingUp(primary, 500, 3.0, cardBg);
  const textBrand = primary[brandStepDark];
  const borderBrand = primary[borderStepDark];

  // 越亮越突出：悬停与按压各再往亮的方向走一档
  const lighter = (step, n) => STEPS[Math.max(0, STEPS.indexOf(step) - n)];
  const darker = (step, n) => STEPS[Math.min(STEPS.length - 1, STEPS.indexOf(step) + n)];
  const actionBase = primary[actionStepDark];

  /* 悬停与按压往哪个方向走，由「文字色」决定，不是由模式决定：
       白字 → 底色要更深，往 600 / 700 走；
       深字 → 底色要更亮，往上一档走。
     自动判定模式下动作色本身已经提亮、文字多半是深色，所以照旧
     一律往亮走；但声明固定白字后，往亮走会把白字越压越糊
     （实测碧青的深色 hover 是 primary-400，白字只剩 2.03:1）。 */
  const step1 = (step, n) =>
    forcedOnPrimary === ON_LIGHT
      ? primary[darker(step, n)]
      : primary[lighter(step, n)];
  const actionHover = step1(actionStepDark, 1);
  const actionActive = step1(actionStepDark, 2);

  /* 动作色上的文字：白字优先，不足 4.35:1 就翻深字。
     ⚠️ 与浅色模式的机制不同，别照抄。浅色模式白字不够时把底色
        「加深」一档（越深白字越清楚）；深色模式往亮的方向走只会
        让白字更糟，所以只能翻转文字色。归档里已有先例：当年手调
        的深色主色 #f98941 上白字只有 2.42:1，处理方式就是改深字
        #161210（7.7:1）。

     声明了固定文字色时直接用它，不参与这段判定。 */
  const whiteOnAction = contrast(actionBase, ON_LIGHT);
  const darkOnAction = contrast(actionBase, ON_DARK);
  const textOnAction = forcedOnPrimary ?? (whiteOnAction >= SPEC_MIN ? ON_LIGHT
                     : darkOnAction >= SPEC_MIN ? ON_DARK
                     : (whiteOnAction >= darkOnAction ? ON_LIGHT : ON_DARK));

  /* 高亮底的兩档，职责不同，不能混用：
       · --surface-tint   用于「大面积」提示块（.note、引用块），
        彩度必须低 —— 铺满半屏的色块彩度一高就整片发彩，
        所以沿用 ink-700 这种去饱和的灰青。
       · --surface-tint-2 用于「小面积」高亮行（tr.hl、基准档），
        需要和表头（--surface-subtle）明确区分，否则高亮行看起来
        就是第二行表头 —— 实测踩到过。这里按品牌色相取更饱和
        且略亮的深色面，靠色相与彩度拉开差异。
      C 跟着主色彩度走，低彩度品牌不会被染成彩色。 */
  const rowTintChroma = Math.max(0.04, Math.min(0.07, r.oklch.C * 0.7));

  const vars = {
    /* ---------- 表面 ----------
       画布是中性阶梯，不继承主色色相；品牌色只出现在有界的
       surface-dark（Toast / Tooltip / .dark-panel）上。 */
    "--surface-page": surf.page,
    "--surface-sidebar": surf.sidebar,
    "--surface-card": surf.card,
    "--surface-subtle": surf.subtle,
    "--surface-tint": surf.subtle,
    "--surface-tint-2": oklchToHex(0.38, rowTintChroma * 1.2, r.oklch.H),
    "--surface-dark": ink[800],   // 值不变，关系反转
    "--surface-glass": `rgba(${hexToRgbTriplet(surf.page).replace(/ /g, ", ")}, 0.92)`,

    /* ---------- 描边 ---------- */
    "--border-subtle": DARK_BORDER.subtle,
    "--border-default": DARK_BORDER.default,
    "--border-strong": DARK_BORDER.strong,
    "--ring": `0 0 0 1px ${DARK_BORDER.subtle}`,

    /* ---------- 文字 ----------
       复用中性灰的亮端，不新造颜色：
         heading 100 · body 300 · secondary 400 · muted 500
       压卡片（ink-800）：12.3 / 9.6 / 7.6 / 4.8。
       ⚠️ secondary 不能用 500（#949494）—— 压卡片只有 4.47:1，
          差 0.03 不到 4.5。整条阶上移一档才全部达标。
       不用纯白：纯白压在近黑上对散光用户会拖影。 */
    "--text-heading": NEUTRAL_SCALE[100],
    "--text-body": NEUTRAL_SCALE[300],
    "--text-secondary": NEUTRAL_SCALE[400],
    "--text-muted": NEUTRAL_SCALE[500],
    /* 可点但次要的最后可读档：压深色卡片 4.73:1。
       浅色对应 #727272（4.54:1），两档各自卡在 4.5 边界上方，
       不是同一个灰阶值 —— 深色下 #727272 只有 2.4:1。 */
    "--text-faint": "#989898",
    "--text-inverse": ON_DARK,                    // 「反白」在深色模式下就是深字
    "--text-inverse-muted": "rgba(10, 10, 10, 0.68)",

    /* ---------- 交互 ----------
       中性按钮用半透明白覆盖层，而不是 ink 阶 —— ink 阶要留给表面，
       否则按钮和卡片会撞色。 */
    "--action-neutral": "rgba(255, 255, 255, 0.08)",
    "--action-neutral-hover": "rgba(255, 255, 255, 0.14)",
    "--action-neutral-active": "rgba(255, 255, 255, 0.20)",
    "--control-track": "rgba(255, 255, 255, 0.24)",
    "--control-track-hover": "rgba(255, 255, 255, 0.32)",
    "--control-disabled": "rgba(255, 255, 255, 0.20)",

    /* ---------- 品牌位（提亮，不是变暗） ---------- */
    "--action-primary": actionBase,
    "--action-primary-hover": actionHover,
    "--action-primary-active": actionActive,
    "--text-on-primary": textOnAction,
    "--text-brand": textBrand,
    "--text-on-tint": NEUTRAL_SCALE[100],   // 浅底（ink-700）上是浅字
    "--border-brand": borderBrand,
    /* 深色下实心品牌块需要一条分离边：深品牌色（洒蓝、星灰绿、皇家紫、
       晶石紫）压在深卡片上亮度几乎相同，没有边就看不出按钮的轮廓。
       声明了固定白字时动作色不再提亮，这条边就是可辨识性的唯一来源。 */
    "--solid-ring": "inset 0 0 0 1px rgba(255, 255, 255, 0.22)",

    /* 选中项里的角标：往文字色的反方向推。反色角标（白底品牌字）
       与主块的比值完全相同，主块不达标时角标也一定不达标。 */
    "--solid-badge-bg": textOnAction === ON_LIGHT
      ? "rgba(0, 0, 0, 0.32)"
      : "rgba(255, 255, 255, 0.9)",

    /* ---------- RGB 分量（阴影与焦点环引用它们，覆写即自动跟随） ---------- */
    "--color-action-rgb": hexToRgbTriplet(actionBase),
    "--color-focus-rgb": hexToRgbTriplet(borderBrand),

    /* ---------- 阴影 ---------- */
    "--shadow-xs": DARK_SHADOW.xs,
    "--shadow-card": DARK_SHADOW.card,
    "--shadow-pop": DARK_SHADOW.pop,
    "--shadow-modal": DARK_SHADOW.modal,

    /* ---------- 语义色 ---------- */
    "--color-success-bg": DARK_SEMANTIC.success.bg,
    "--color-success-main": DARK_SEMANTIC.success.main,
    "--color-success-text": DARK_SEMANTIC.success.main,
    "--color-warning-bg": DARK_SEMANTIC.warning.bg,
    "--color-warning-main": DARK_SEMANTIC.warning.main,
    "--color-warning-text": DARK_SEMANTIC.warning.main,
    "--color-error-bg": DARK_SEMANTIC.error.bg,
    "--color-error-main": DARK_SEMANTIC.error.main,
    "--color-error-text": DARK_SEMANTIC.error.main,
    "--color-info-bg": DARK_SEMANTIC.info.bg,
    "--color-info-main": DARK_SEMANTIC.info.main,
    "--color-info-text": DARK_SEMANTIC.info.main,
    "--color-holiday": DARK_SEMANTIC.holiday.main,
    "--color-holiday-bg": DARK_SEMANTIC.holiday.bg,

    /* 压在语义 main 上的文字色。深色模式里四个 main 都已提亮
       （#79d390 / #f3b94c / #feaca4 / #92c2ff），白字压上去只有 1.8:1，
       必须翻成深字 —— 与 --text-on-primary 是同一件事：底色变亮，字变深。 */
    "--color-on-main": ON_DARK,
  };

  return { vars, resolved: r, actionBase, textOnAction, textBrand, borderBrand };
}

/* ============================================================
   浏览器版导出（build-theme.mjs 用它生成 color-core.browser.js）
   ─────────────────────────────────────────────────────────
   下面的列表必须与上面的导出保持一致 —— 生成器会按它组织具名导出，
   少写一个，页面就会在运行时报「undefined is not a function」。
   ============================================================ */

const BROWSER_EXPORTS = [
  "STEPS", "NEUTRAL_SCALE", "TEXT_COLORS",
  "normalizeHex", "hexToRgb", "rgbToHex", "hexToRgbTriplet",
  "rgbToOklab", "oklabToLinearSrgb", "oklchToHex", "hexToOklch",
  "relLum", "contrast", "clamp", "buildScale", "stepRatio", "isMonotonic", "scaleProblems",
  "ON_LIGHT", "ON_DARK", "suggestUsable", "resolveBrand", "bandVerdict", "buildThemeVars",
  "buildDarkVars",
];


global.ColorCore = { STEPS, NEUTRAL_SCALE, TEXT_COLORS, normalizeHex, hexToRgb, rgbToHex, hexToRgbTriplet, rgbToOklab, oklabToLinearSrgb, oklchToHex, hexToOklch, relLum, contrast, clamp, buildScale, stepRatio, isMonotonic, scaleProblems, ON_LIGHT, ON_DARK, suggestUsable, resolveBrand, bandVerdict, buildThemeVars, buildDarkVars };
})(typeof window !== "undefined" ? window : globalThis);
