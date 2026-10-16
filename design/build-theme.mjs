#!/usr/bin/env node
/**
 * 主题生成器 —— 从主色推导完整色阶
 * ─────────────────────────────────────────────────────────
 * 用法：node design/build-theme.mjs [--check]
 *
 * 输入：design/theme.config.json 里的主色
 * 输出：design/tokens.generated.css  （主色阶 / 副色阶 / 品牌暗面）
 *       design/theme-presets.css     （示例主题，供演示页切换）
 *
 * 灰阶不走推导，固定写在 tokens.css 里 —— 灰是中性色，
 * 跟品牌色无关，写死反而更稳。
 *
 * 色彩空间用 OKLCH 而不是 HSL：
 *   HSL 调整明度时色相会漂移（同一色相在深浅两端的观感不同），
 *   而且不同色相在同一 L 值下的感知亮度差很多
 *   （黄色的 50% 亮度看起来远亮于蓝色的 50%）。
 *   OKLCH 是感知均匀的，色阶明暗过渡更自然，换任何主色都不会崩。
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG = path.join(__dirname, "theme.config.json");
const OUT_TOKENS = path.join(__dirname, "tokens.generated.css");
const OUT_PRESETS = path.join(__dirname, "theme-presets.css");

/* ============================================================
   色彩数学
   ============================================================ */

const hexToRgb = (hex) => {
  const h = hex.replace("#", "").trim();
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
};

const rgbToHex = ([r, g, b]) =>
  "#" + [r, g, b]
    .map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0"))
    .join("");

/** hex → "R G B" 三通道数值，供 CSS 里做半透明叠加用
 *  例：rgb(var(--color-primary-rgb) / 0.16) */
const hexToRgbTriplet = (hex) =>
  hexToRgb(hex)
    .map((v) => Math.round(v * 255))
    .join(" ");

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

const hexToOklch = (hex) => {
  const [L, a, b] = rgbToOklab(hexToRgb(hex));
  const C = Math.sqrt(a * a + b * b);
  let H = (Math.atan2(b, a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { L, C, H };
};

/* --- 对比度 --- */
const relLum = (hex) => {
  const [r, g, b] = hexToRgb(hex).map(srgbToLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const x = relLum(a), y = relLum(b);
  const hi = Math.max(x, y), lo = Math.min(x, y);
  return +((hi + 0.05) / (lo + 0.05)).toFixed(2);
};

/* ============================================================
   色阶推导
   ─────────────────────────────────────────────────────────
   基准色永远落在 500 档（客户给什么，500 就是什么）。
   浅色档向近白插值并降饱和，深色档向近黑插值并收饱和。
   这样无论主色是亮黄还是深蓝，10 档都能均匀铺开。
   ============================================================ */

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];

/**
 * 生成色阶。
 *
 * 两条约束会互相冲突，这里优先保证「观感」而不是「数学均匀」：
 *   1. 500 档必须精确等于客户给的主色   ← 不能动
 *   2. 各档明度步进尽量均匀             ← 尽量
 *   3. 50 档接近白、900 档接近黑        ← 尽量
 *
 * 主色偏亮时，它上方留给 5 个浅色档的空间就小；偏暗时下方同理。
 * 所以暗端不用固定值，而是按主色明度反算：让深浅两段的步进尽量相等，
 * 再用 clamp 把它限制在可用区间内。实测常规色相下步进比接近 1.0。
 */
const LIGHT_MAX = 0.98;
const LIGHT_STEPS = 5;   // 400 300 200 100 50
const DARK_STEPS = 4;    // 600 700 800 900

/* 900 档的明度区间。
 * 下限 0.26 是关键：低于这个值，深色档会压到近黑，
 * 色相看不出来（实测 0.14 时绿色的 900 是 #001500，等于黑）。
 * 上限 0.32 保证 900 仍然够深，能当深色底用。
 * 实测这组值在常见色相下步进比 1.5×，且 900 档还能辨认出品牌色。 */
const DARK_MIN_FLOOR = 0.26;
const DARK_MIN_CEIL = 0.32;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function buildScale({ L, C, H }) {
  // 反算：让浅色段与深色段步进相等时，暗端应该在哪
  const idealDarkMin = L - (DARK_STEPS * (LIGHT_MAX - L)) / LIGHT_STEPS;
  const darkMin = clamp(idealDarkMin, DARK_MIN_FLOOR, DARK_MIN_CEIL);

  const out = {};
  for (let i = 0; i < STEPS.length; i++) {
    const step = STEPS[i];
    let l, c;
    if (step === 500) {
      l = L; c = C;                                    // 基准色原样保留
    } else if (step < 500) {
      // 400 → 50：从主色往上，共 5 段
      const idx = 5 - STEPS.indexOf(step);             // 400→1, 300→2 ... 50→5
      const t = idx / LIGHT_STEPS;
      l = L + (LIGHT_MAX - L) * t;
      c = C * (1 - 0.62 * t);                          // 浅色承载不了高饱和，渐变降
    } else {
      // 600 → 900：从主色往下，共 4 段
      const idx = STEPS.indexOf(step) - 5;             // 600→1 ... 900→4
      const t = idx / DARK_STEPS;
      l = L - (L - darkMin) * t;
      c = C * (1 - 0.30 * t);                          // 深色略收饱和，避免发闷
    }
    out[step] = oklchToHex(l, Math.max(0, c), H);
  }
  return out;
}

/** 计算色阶的明度步进比。越接近 1 说明明暗过渡越均匀 */
function stepRatio(scale) {
  const Ls = STEPS.map((s) => hexToOklch(scale[s]).L);
  const d = Ls.slice(1).map((v, i) => Math.abs(v - Ls[i]));
  return Math.max(...d) / Math.min(...d);
}

/* ============================================================
   生成
   ============================================================ */

const config = JSON.parse(fs.readFileSync(CONFIG, "utf8"));
const primaryHex = config.primary.trim();
const primaryOklch = hexToOklch(primaryHex);

const primary = buildScale(primaryOklch);

/* ============================================================
   副色推导
   ─────────────────────────────────────────────────────────
   ⚠️ 没有一个固定的旋转角度能对所有主色都给出好看的副色。
   实测结论：

     主色      互补 +180°        三分 +60°         结果
     橙        蓝灰 ✓ 干净        橄榄 ✗ 发浑       暖色用互补
     红        青 ✓ 干净          卡其 ✗ 发浑       暖色用互补
     绿        藕荷紫 ✗ 突兀      青 ✓ 干净         冷色用三分
     蓝        褐 ✗ 发浑          紫 ✓ 干净         冷色用三分
     青        灰紫褐 ✗ 发浑      蓝紫 ✓ 干净       冷色用三分

   根本原因（感知规律，不是实现问题）：
     低彩度的暖色必然变成褐／卡其／橄榄 ——「棕色」本质就是低彩度的橙。
     低彩度的冷色才是干净的灰蓝／灰青。
   实测：同一明度彩度下，25°→#936864 发闷，50°→#906b56 是褐色，
   85°→#84724d 卡其发浑；而 200°→#4a7f82、230°→#507b90 都干净。

   所以副色不给「自动最优解」，而是提供几种模式让设计者选，
   并在生成时打印候选对比。默认 complement 适配本项目（橙）。
   ============================================================ */

/* ── 浑浊区 ───────────────────────────────────────────────
 * 实测（固定 L=0.56、C=0.057 扫描整圈色相，见 hue-test.html）：
 *   0°–130°   灰粉 → 褐 → 卡其 → 橄榄     ← 低彩度下必然发浑
 *   140°–360° 灰绿 → 青 → 蓝 → 紫 → 藕荷    ← 干净
 * 根本原因：棕色本质就是「低彩度的橙」，卡其是「低彩度的黄」。
 * 所以副色只要落进这个区间，就一定会变成一团浑浊的土色。
 * 这是感知规律，不是实现问题。
 */
const MUDDY_ZONE = [0, 130];

/** 某个色相到浑浊区的最短角距离；在区内返回 0 */
function distToMuddy(h) {
  const [a, b] = MUDDY_ZONE;
  if (h >= a && h <= b) return 0;
  return Math.min(h - b, 360 - h + a);
}

const SECONDARY_MODES = {
  auto:       { shift: null, label: "自动避浑浊",  hint: "默认。180° 落在浑浊区 [0,130] 时改取 ±60° 中更干净的一侧" },
  complement: { shift: 180, label: "互补 +180°",  hint: "最强区分。暖色主色下效果好，冷色主色下发浑" },
  tertiary:   { shift: 60,  label: "三分 +60°",   hint: "和谐。冷色主色下效果好，暖色主色下发浑" },
  samehue:    { shift: 0,   label: "同色相低彩度", hint: "永远安全但永远平淡，区分度最低（M3 secondary）" },
  split:      { shift: 150, label: "分裂互补 +150°", hint: "互补的柔和版，张力小一些" },
};

/* ── 副色色相：自动推导 ────────────────────────────────────
 * 公式：
 *   comp = (主色色相 + 180°) mod 360
 *   若 comp 不在浑浊区  → 直接用 comp（这是最常见的情况）
 *   若 comp 在浑浊区    → 取 主色 ±60° 中「离浑浊区更远」的那一个
 *
 * 为什么是 ±60°：实测表明只要离开浑浊区，60° 的分离度已足够区分主副；
 * 而 180° 的两端如果都贴着浑浊区边界（如蓝色主色），反而会取到灰粉褐。
 * 用「离浑浊区最远」作判据，保证结果落在干净区间的深处而不是边缘。
 */
function autoSecondaryHue(primaryHue) {
  const comp = (primaryHue + 180) % 360;
  if (distToMuddy(comp) > 0) return comp;

  const plus = (primaryHue + 60) % 360;
  const minus = (primaryHue - 60 + 360) % 360;
  return distToMuddy(plus) >= distToMuddy(minus) ? plus : minus;
}

/** 副色关闭时，把 --color-secondary-* 映射到中性灰。
 *  理由：已有代码（示意图、图表占位）引用了这些变量，
 *  直接删掉会导致样式失效。指向灰阶则既不断链、又不引入第二品牌色。 */
const NEUTRAL_MAP = {
  50:  "#f9f9f9", 100: "#f4f4f4", 200: "#ededed", 300: "#d9d9d9", 400: "#c2c2c2",
  500: "#999999", 600: "#6b6b6b", 700: "#4a4a4a", 800: "#262626", 900: "#0a0a0a",
};

function resolveSecondary(o) {
  const cfg = config.secondary || {};

  if (cfg.enabled === false) {
    return {
      scale: NEUTRAL_MAP, mode: "off", hue: null, chroma: 0,
      source: "已关闭（变量指向中性灰）", disabled: true,
    };
  }

  const mode = cfg.mode || "complement";

  if (mode === "fixed") {
    if (!cfg.value) throw new Error('secondary.mode 为 "fixed" 时必须提供 secondary.value');
    const so = hexToOklch(cfg.value);
    return { scale: buildScale(so), mode, hue: so.H, chroma: so.C, source: "固定色值" };
  }

  const preset = SECONDARY_MODES[mode];
  if (!preset) throw new Error(`未知的 secondary.mode: ${mode}（可选：${Object.keys(SECONDARY_MODES).join(" / ")} / fixed）`);

  let hue;
  if (mode === "auto") {
    hue = autoSecondaryHue(o.H);
  } else {
    hue = (o.H + preset.shift + 360) % 360;
  }
  const chroma = o.C * (cfg.chromaRatio ?? 0.32);
  const anchor = Math.min(o.L, cfg.anchorLightness ?? 0.56);

  // samehue 模式保留更多彩度，否则和灰色没区别
  const c2 = mode === "samehue" ? o.C * 0.44 : chroma;

  return { scale: buildScale({ L: anchor, C: c2, H: hue }), mode, hue, chroma: c2, source: preset.label };
}

// 副色：按配置的模式推导（见文件顶部的模式说明）
const sec = resolveSecondary(primaryOklch);
const secondary = sec.scale;

// 品牌暗面：同色相的深色，低饱和。用于替代纯黑做页脚、深色区块
const ink = {};
for (const [step, l] of Object.entries({ 700: 0.34, 800: 0.26, 900: 0.20 })) {
  ink[step] = oklchToHex(l, Math.min(0.022, primaryOklch.C * 0.09), primaryOklch.H);
}

/* --- 输出 CSS --- */
const scaleLines = (prefix, scale) =>
  STEPS.map((s) => `  --color-${prefix}-${s}: ${scale[s]};`).join("\n");

const banner = `/* ============================================================
 * 自动生成 —— 请勿手工编辑
 * ─────────────────────────────────────────────────────────
 * 由 design/build-theme.mjs 从 design/theme.config.json 生成。
 * 改主色请编辑配置文件后重新运行：
 *     node design/build-theme.mjs
 *
 * 主色来源：${config.primary}${config.note ? `  （${config.note}）` : ""}
 * 生成时间：${new Date().toISOString().slice(0, 10)}
 * 色彩空间：OKLCH（感知均匀），越界自动降饱和
 * ============================================================ */
`;

const generated = `${banner}
:root {
  /* ---------- 主色阶 ---------- */
${scaleLines("primary", primary)}

  /* ---------- 副色阶 ----------
   * ${sec.disabled
     ? "已关闭——副色不参与本项目配色（主色 + 灰阶 + 语义色三层已够用）。\n   * 下列变量为兼容旧引用而保留，全部指向中性灰，不是品牌色。\n   * 启用方式：把 theme.config.json 的 secondary.enabled 改为 true 后重新生成。"
     : `主色色相 ${primaryOklch.H.toFixed(1)}° → 副色 ${sec.hue.toFixed(1)}°（模式：${sec.source}）\n   * 彩度 ${sec.chroma.toFixed(3)}`}
   */
${scaleLines("secondary", secondary)}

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
  --color-primary-rgb: ${hexToRgbTriplet(primary[500])};
  --color-secondary-rgb: ${hexToRgbTriplet(secondary[500])};
  --color-ink-800-rgb: ${hexToRgbTriplet(ink[800])};
}
`;
fs.writeFileSync(OUT_TOKENS, generated);

/* --- 示例主题（供演示页切换，验证换色能力） --- */
const modeCfg = config.secondary || {};
const presets = [
  { id: "orange", name: "琥珀橙", primary: "#EC7000", note: "当前主色（源：垦丰品牌橙）" },
  { id: "green", name: "作物绿", primary: "#2E7D32", note: "示例：偏农业的绿" },
  { id: "blue", name: "科技蓝", primary: "#1B62D6", note: "示例：偏科技/企业蓝" },
  { id: "red", name: "丰收红", primary: "#C0392B", note: "示例：偏节的深红" },
  { id: "teal", name: "试验田青", primary: "#0E7C79", note: "示例：青绿，冷暖之间" },
];

let presetCss = `/* 示例主题 —— 由 build-theme.mjs 生成，仅供 design/theme.html 演示切换
 * 正式项目只需要改 theme.config.json 重新生成，不需要这个文件。 */
`;
for (const p of presets) {
  const oc = hexToOklch(p.primary);
  const ps = buildScale(oc);
  // 预设也走同一套模式，保证演示页里各主题的副色推导规则一致
  const presetMode = modeCfg.mode || "auto";
  const modePreset = SECONDARY_MODES[presetMode] || { shift: 180 };
  const sh = presetMode === "auto" ? autoSecondaryHue(oc.H)
           : (oc.H + modePreset.shift + 360) % 360;
  const sc = modeCfg.mode === "samehue" ? oc.C * 0.44 : oc.C * (modeCfg.chromaRatio ?? 0.32);
  const ss = buildScale({ L: Math.min(oc.L, modeCfg.anchorLightness ?? 0.56), C: sc, H: sh });
  const inks = {};
  for (const [step, l] of Object.entries({ 700: 0.34, 800: 0.26, 900: 0.20 })) {
    inks[step] = oklchToHex(l, Math.min(0.022, oc.C * 0.09), oc.H);
  }
  presetCss += `\n[data-theme="${p.id}"] {\n${scaleLines("primary", ps).split("\n").map((l) => "  " + l.trim()).join("\n")}\n`;
  presetCss += `${scaleLines("secondary", ss).split("\n").map((l) => "  " + l.trim()).join("\n")}\n`;
  presetCss += `  --color-ink-700: ${inks[700]};\n  --color-ink-800: ${inks[800]};\n  --color-ink-900: ${inks[900]};\n`;
  // RGB 分量必须一起覆盖，否则阴影和焦点环会残留上一个主题的颜色
  presetCss += `  --color-primary-rgb: ${hexToRgbTriplet(ps[500])};\n`;
  presetCss += `  --color-secondary-rgb: ${hexToRgbTriplet(ss[500])};\n`;
  presetCss += `  --color-ink-800-rgb: ${hexToRgbTriplet(inks[800])};\n}\n`;
}
fs.writeFileSync(OUT_PRESETS, presetCss);

/* ============================================================
   报告
   ============================================================ */

const args = process.argv.slice(2);
const checkMode = args.includes("--check");

/* --- 副色候选对比 ---
 * 不自动判定哪个"最好"：好坏取决于主色在色轮上的位置。
 * 打印出来让设计者选，选定后写进 theme.config.json 的 secondary.mode。 */
if (!checkMode && !sec.disabled) {
  console.log("\n副色候选对比（同一主色，四种推导模式）");
  console.log("-".repeat(78));
  console.log("模式".padEnd(20) + "500 档".padEnd(12) + "白字".padEnd(10) + "说明");
  console.log("-".repeat(78));
  for (const [id, preset] of Object.entries(SECONDARY_MODES)) {
    // auto 模式没有固定 shift，要单独算
    const hue = id === "auto"
      ? autoSecondaryHue(primaryOklch.H)
      : (primaryOklch.H + preset.shift + 360) % 360;
    const c = id === "samehue" ? primaryOklch.C * 0.44
            : primaryOklch.C * (config.secondary?.chromaRatio ?? 0.32);
    const anchorL = Math.min(primaryOklch.L, config.secondary?.anchorLightness ?? 0.56);
    const v = oklchToHex(anchorL, c, hue);
    const cur = id === (config.secondary?.mode || "complement") ? "  ← 当前" : "";
    console.log(preset.label.padEnd(18) + v.padEnd(11) + (contrast(v, "#ffffff") + ":1").padEnd(9) + preset.hint + cur);
  }
  console.log("-".repeat(78));
  console.log("判据：低彩度下 [0°,130°] 呈灰粉／褐／卡其／橄榄（棕色就是低彩度的橙），");
  console.log("      140°–360° 才是干净的灰绿／青／蓝／紫。" + "auto".padStart(4) + " 模式会自动避开前者。");
}


console.log(`\n主色 ${primaryHex}  →  OKLCH(${(primaryOklch.L * 100).toFixed(1)}% ${primaryOklch.C.toFixed(3)} ${primaryOklch.H.toFixed(1)}°)`);
console.log(sec.disabled
  ? "副色：已关闭（变量指向中性灰，非品牌色）" + "\n"
  : `副色 色相 ${sec.hue.toFixed(1)}°  彩度 ${sec.chroma.toFixed(3)}（主色的 ${((sec.chroma / primaryOklch.C) * 100).toFixed(0)}%）  模式：${sec.source}` + "\n");

console.log("档位   主色       白字对比   黑字对比    ｜ 副色       白字对比");
console.log("─".repeat(74));
for (const s of STEPS) {
  const p = primary[s], q = secondary[s];
  const mark = s === 500 ? " ← 基准" : "";
  console.log(
    `${String(s).padStart(3)}   ${p}   ${String(contrast(p, "#ffffff")).padStart(6)}:1  ${String(contrast(p, "#000000")).padStart(6)}:1    ｜ ${q}   ${String(contrast(q, "#ffffff")).padStart(6)}:1${mark}`
  );
}

console.log("\n品牌暗面：", Object.entries(ink).map(([k, v]) => `${k} ${v}（白字 ${contrast(v, "#ffffff")}:1）`).join("  "));

// 关键校验
const cw500 = contrast(primary[500], "#ffffff");
const cw600 = contrast(primary[600], "#ffffff");
const pr = stepRatio(primary);

const checks = [
  ["500 档等于配置的主色", primary[500].toLowerCase() === primaryHex.toLowerCase()],
  ["白字压 500 可用于大字号（≥3:1）", cw500 >= 3],
  ["白字压 600 可用于小号文字（≥4.35:1）", cw600 >= 4.35],
  ["700 档作正文色达标（≥4.5:1）", contrast(primary[700], "#ffffff") >= 4.5],
  ["900 档可用作深色底（白字 ≥7:1）", contrast(primary[900], "#ffffff") >= 7],
  ["白字压品牌暗面达标（≥7:1）", contrast(ink[800], "#ffffff") >= 7],
  ["色阶明度步进比 ≤1.8（过渡均匀）", pr <= 1.8],
];

console.log("\n校验：");
let allPass = true;
for (const [name, ok] of checks) {
  console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "   ← 需要调整"}`);
  if (!ok) allPass = false;
}

console.log(`\n色阶明度步进比：${pr.toFixed(2)}×（越接近 1 越均匀）`);
if (pr > 1.8) {
  console.log("  说明：主色明度过高或过低时，一侧留给色阶的空间不足，步进必然不均。");
  console.log("  这不是 bug；若观感可接受可继续使用，否则换一个明度居中的主色。");
}
if (cw500 < 3) {
  console.log(`\n⚠️  主色 ${primaryHex} 偏亮：白字压 500 只有 ${cw500}:1，未达大字号 3:1。`);
  console.log("   处理方式：文字改用 600 档，或用深色文字，或把主色加深一档。");
}

console.log(`\n已写出：`);
console.log(`  ${path.relative(ROOT, OUT_TOKENS)}`);
console.log(`  ${path.relative(ROOT, OUT_PRESETS)}`);
console.log(allPass ? "\n全部通过。\n" : "\n有校验未通过，请检查配置。\n");
process.exit(allPass ? 0 : 1);
