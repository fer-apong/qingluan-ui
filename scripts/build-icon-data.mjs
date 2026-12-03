#!/usr/bin/env node
/* ============================================================
   图标数据生成器
   ─────────────────────────────────────────────────────────
   输入：src/icons/tabler.svg、src/icons/brands.svg（两套 sprite）
   输出：src/icons/data.generated.ts（图标名 → 符号内部 SVG 标记）

   为什么不再用 <use href="sprite.svg#id">：
     · 库构建时 Vite 会把资源内联成 data URI，而
       <use href="data:…#id"> 取不到 symbol（实测 bbox 为 0×0）
     · <use> 引用跨文档 fragment 在部分浏览器上不可靠
     · <use> 要求使用方把 sprite 部署到可访问路径，组件做不到「引进来就能用」
   直接把符号内容渲染进 DOM，以上三个问题同时消失，
   也不需要使用方复制任何文件。

   用法：
     node scripts/build-icon-data.mjs
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const ICONS = path.join(ROOT, "src", "icons");
const OUT = path.join(ICONS, "data.generated.ts");

/** 抽出一套 sprite 里的所有 <symbol id="…"> 内部标记 */
function readSprite(file) {
  const src = fs.readFileSync(path.join(ICONS, file), "utf8");
  const map = {};
  const re = /<symbol\b([^>]*)>([\s\S]*?)<\/symbol>/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    const attrs = m[1];
    const body = m[2];
    const idMatch = /\bid="([^"]+)"/.exec(attrs);
    if (!idMatch) continue;
    const id = idMatch[1];
    /* id 只用于 <use>，内联渲染时留着没有意义，还会在页面上出现重复 id。 */
    const viewBoxMatch = /\bviewBox="([^"]+)"/.exec(attrs);
    /* ⚠️ 去掉路径上的 stroke-width。
       sprite 里每条路径都写死了 stroke-width="2"，它是元素上的呈现属性，
       会压过 svg 从 CSS 继承来的值 —— 结果 .icon 的 1.5 和 .icon--48 的
       1.25 全部失效，所有图标一律按 2px 渲染。
       去掉之后描边粗细交回 CSS 控制，与「图标」页写的规格一致。 */
    const cleaned = body
      .trim()
      .replace(/\s*stroke-width="[^"]*"/g, "");
    map[id] = { body: cleaned, viewBox: viewBoxMatch ? viewBoxMatch[1] : null };
  }
  return map;
}

const tabler = readSprite("tabler.svg");
const brands = readSprite("brands.svg");

/* 内置数据只存「名字 → 标记」，视框取统一默认值 24×24 ——
   这一层是给 UiIcon 的快速路径，非 24 视框要连视框一起存。
   所以这里必须保证内置图标全是 24×24：一旦某天某个 collection
   混进别的视框，它会静默变形，而不是在这里报错。 */
const UNIFIED_VIEW_BOX = "0 0 24 24";
const offGrid = [
  ...Object.entries(tabler).map(([id, v]) => [id, v.viewBox]),
  ...Object.entries(brands).map(([id, v]) => [id, v.viewBox]),
].filter(([, vb]) => vb !== UNIFIED_VIEW_BOX);
if (offGrid.length) {
  console.error(
    `✗ ${offGrid.length} 个内置图标的视框不是 ${UNIFIED_VIEW_BOX}：` +
      offGrid.slice(0, 8).map(([id, vb]) => `${id}（${vb ?? "缺失"}）`).join("、"),
  );
  console.error("  内置数据只存标记，视框统一按 24×24 处理。要么把这些图标移出精选集，");
  console.error("  要么把本文件和 UiIcon 一起改成存 { body, viewBox }。");
  process.exit(1);
}

/* 统一成「name → body」，品牌键去掉 i-brand- 前缀，与 UiIcon 的 name 对齐 */
const uiIcons = {};
for (const [id, v] of Object.entries(tabler)) {
  uiIcons[id.replace(/^i-/, "")] = v.body;
}
const brandIcons = {};
for (const [id, v] of Object.entries(brands)) {
  brandIcons[id.replace(/^i-brand-/, "")] = v.body;
}

const banner = `/* ============================================================
 * 自动生成 —— 请勿手工编辑
 * ------------------------------------------------------------
 * 由 scripts/build-icon-data.mjs 从下面两套 sprite 生成：
 *   src/icons/tabler.svg   界面图标 ${Object.keys(uiIcons).length} 个（MIT）
 *   src/icons/brands.svg   品牌 logo ${Object.keys(brandIcons).length} 个（CC0）
 *
 * 为什么把符号内容内联成字符串：
 *   <use href="外部 sprite.svg#id"> 在两种场景下失效 ——
 *   库构建时资源被内联成 data URI 后取不到 fragment（实测 bbox 0×0）、
 *   部分浏览器对跨文档 fragment 支持不稳。而且 <use> 还要求使用方
 *   把 sprite 部署到可访问路径，组件就做不到「引进来就能用」。
 *   直接把符号内容渲染进 DOM 就没有这些问题，使用方也不需要复制文件。
 *
 * 改图标：跑 node scripts/build-icons.mjs 重新生成 sprite，再跑
 *        node scripts/build-icon-data.mjs 生成本文件。
 * ============================================================ */

export const UI_ICON_PATHS: Record<string, string> = {
`;

const fmt = (obj) =>
  Object.entries(obj)
    .map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`)
    .join("\n");

/* 内置图标名的字面量联合类型。给 UiIcon 的 name 属性做补全与拼写提示 ——
   拼错一个字母渲染出空白，是这套 API 里唯一没有编译期保护的地方。 */
const nameUnion = (names) =>
  names
    .slice()
    .sort()
    .map((n) => `  | ${JSON.stringify(n)}`)
    .join("\n");

const typeSection = `
/** 内置的界面图标名（Tabler）。自注册的图标名不在此列。 */
export type BuiltinUiIconName =
${nameUnion(Object.keys(uiIcons))};

/** 内置的品牌 logo 名（Simple Icons）。 */
export type BuiltinBrandIconName =
${nameUnion(Object.keys(brandIcons))};

/** 内置的全部图标名。 */
export type BuiltinIconName = BuiltinUiIconName | BuiltinBrandIconName;
`;

const output =
  banner +
  fmt(uiIcons) +
  "\n};\n\nexport const BRAND_ICON_PATHS: Record<string, string> = {\n" +
  fmt(brandIcons) +
  "\n};\n" +
  typeSection;

fs.writeFileSync(OUT, output, "utf8");

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
console.log(`✓ 界面图标 ${Object.keys(uiIcons).length} 个`);
console.log(`✓ 品牌图标 ${Object.keys(brandIcons).length} 个`);
console.log(`✓ 写出 ${path.relative(ROOT, OUT)}  ${kb(Buffer.byteLength(output))}`);
