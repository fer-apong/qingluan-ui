#!/usr/bin/env node
/* ============================================================
   给图片烘焙压暗（图上要压白字时用）
   ------------------------------------------------------------
   为什么需要这一步：CSS 的渐变遮罩是「叠一层」，它会把文字区域的
   图片细节一起压掉，而且换图就得重调。烘焙是在导出时把压暗写进像素，
   图片本身就是最终样子 —— 换任何图都带着，样式里零特例。

   什么时候该烘焙而不是用遮罩类：
     · og:image / 社交分享图（图片会被单独抓取，拿不到你的 CSS）
     · 图片可能被用户右键保存、单独转发
     · 压暗要跟着图片走（同一张图在多个页面复用）

   什么时候用遮罩类就够：页面里的 hero、大卡 —— 见
   .img-frame--scrim / --scrim-top / --scrim-full。

   用法（零依赖，Node 18+ 自带）：
     node scripts/bake-image.mjs <输入> <输出> [--dir top|bottom] [--alpha 0.55]

   例：
     node scripts/bake-image.mjs hero.jpg hero-dark.webp --dir bottom --alpha .68

   ⚠️ 只依赖 sharp（可选安装）。没装时给出安装命令，不静默失败。
   ============================================================ */

import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const positional = args.filter((a) => !a.startsWith("--"));
const [input, output] = positional;

function flag(name, fallback) {
  const i = args.indexOf(`--${name}`);
  if (i < 0) return fallback;
  return args[i + 1] ?? fallback;
}

if (!input || !output) {
  console.error("用法：node scripts/bake-image.mjs <输入> <输出> [--dir top|bottom|full] [--alpha 0.55]");
  process.exit(1);
}

if (!fs.existsSync(input)) {
  console.error(`✗ 找不到输入文件：${input}`);
  process.exit(1);
}

const dir = flag("dir", "bottom");
const alpha = Number(flag("alpha", dir === "full" ? 0.55 : 0.68));

if (!["top", "bottom", "full"].includes(dir)) {
  console.error(`✗ --dir 只支持 top / bottom / full，收到 ${dir}`);
  process.exit(1);
}
if (!Number.isFinite(alpha) || alpha <= 0 || alpha >= 1) {
  console.error(`✗ --alpha 要在 0–1 之间，收到 ${alpha}`);
  process.exit(1);
}

/* sharp 可选依赖：文档站的构建不需要它，只有真的要烘焙图片时才装 */
let sharp;
try {
  sharp = (await import("sharp")).default;
} catch {
  console.error("✗ 需要 sharp 来处理图片。安装一次即可：");
  console.error("\n    npm install --no-save sharp\n");
  console.error("  （不写进 dependencies：只有烘焙图片时才用得到）");
  process.exit(1);
}

const image = sharp(input);
const { width, height } = await image.metadata();
if (!width || !height) {
  console.error("✗ 读不到图片尺寸，文件可能不是图片");
  process.exit(1);
}

/* 压暗直接算在像素上，不叠 SVG 渐变。
   ------------------------------------------------------------
   ⚠️ 为什么不用 SVG + composite：这个环境里的 sharp 在处理 SVG 渐变时
      只取了首个 stop，整个渐变退化成均匀填充 —— 实测顶/中/底三处亮度
      完全相同（117/117/117）。这属于渲染后端的能力差异，不是坐标写错：
      换成最简单的「0→0.9 两段渐变」也一样是均匀的。
      直接读 raw 像素逐行算 alpha 没有这个不确定性，也不需要额外的
      图像处理二次解释，代价只是一次 Buffer 往返（1280×941 约 30ms）。 */
const COMPOSITE_RGB = [10, 10, 10];
const COMPOSITE_A = alpha;          // 文字那一侧的最大不透明度
const MID_RATIO = 0.47;             // 中段相对首段的比例（与 CSS 的 .32/.68 一致）
const MID_OFFSET = 0.56;            // 中段落在渐变路径的 56%

/* 某一行（0..1 归一化位置）的 alpha。t=0 是图片顶端。
   top   → 顶端最暗，往下渐透明
   bottom→ 底端最暗，往上渐透明
   full  → 整张均匀 */
function alphaAt(t) {
  if (dir === "full") return COMPOSITE_A;
  /* 把「距暗端的距离」换算成渐变路径上的位置，起点是暗端 */
  const p = dir === "top" ? t : 1 - t;
  if (p >= 1) return 0;
  if (p <= MID_OFFSET) {
    /* 暗端 → 中段：从 alphaAt 线性降到 mid */
    const mid = COMPOSITE_A * MID_RATIO;
    return COMPOSITE_A + (mid - COMPOSITE_A) * (p / MID_OFFSET);
  }
  /* 中段 → 透明端：从 mid 线性降到 0 */
  const mid = COMPOSITE_A * MID_RATIO;
  return mid * (1 - (p - MID_OFFSET) / (1 - MID_OFFSET));
}

const out = path.resolve(output);
fs.mkdirSync(path.dirname(out), { recursive: true });

/* 统一解成 3 通道 RGB 原始像素，处理完不带 alpha */
const { data, info } = await sharp(input)
  .removeAlpha()
  .toColourspace("srgb")
  .raw()
  .toBuffer({ resolveWithObject: true });

const { width: W, height: H, channels } = info;
const pixels = Buffer.from(data);

for (let y = 0; y < H; y++) {
  const a = alphaAt(H > 1 ? y / (H - 1) : 0);
  if (a <= 0) continue;
  const rowStart = y * W * channels;
  for (let x = 0; x < W; x++) {
    const i = rowStart + x * channels;
    for (let c = 0; c < 3; c++) {
      pixels[i + c] = Math.round(pixels[i + c] * (1 - a) + COMPOSITE_RGB[c] * a);
    }
  }
}

const pipeline = sharp(pixels, { raw: { width: W, height: H, channels } });

/* 按扩展名选编码：WebP 质量 80 是规范档位 */
if (/\.webp$/i.test(out)) pipeline.webp({ quality: 80 });
else if (/\.jpe?g$/i.test(out)) pipeline.jpeg({ quality: 82 });
else if (/\.png$/i.test(out)) pipeline.png();

const before = fs.statSync(input).size;
await pipeline.toFile(out);
const after = fs.statSync(out).size;

const pct = ((after / before) * 100).toFixed(0);
console.log(`✓ ${path.relative(process.cwd(), out)}`);
console.log(
  `  ${width}×${height} · ${dir} · alpha ${alpha} · ` +
    `${(before / 1024).toFixed(0)} KB → ${(after / 1024).toFixed(0)} KB（${pct}%）`,
);
