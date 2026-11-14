#!/usr/bin/env node
/* ============================================================
   图上压字的像素对比度检查
   ------------------------------------------------------------
   `check-contrast` 只算「文字色 vs CSS 背景色」。背景是图片时它算不出来：
   背景色透明，叠加结果等于页面底色 —— 白字压白图会得出 1:1，白字压深图
   也是 1:1。两个都错，且方向相反。

   这里量真实像素：
     ① 先跑共享探针（scripts/lib/contrast-probe.mjs），拿到这次要查的
        元素与它们页面上的 `data-contrast-probe` id；
     ② 对每个元素截图两次 —— 一次原样、一次把文字设为 visibility: hidden
        取纯背景（含图片、遮罩、阴影）；
     ③ **只在字形真正覆盖的像素上**算比值：两次截图差异够大的像素才算
        笔画，抗锯齿边缘排除掉；
     ④ 报 p10 / p50：单颗高光像素不代表观感，p50 是中位笔画。

   判据（正文档 4.5:1）：
     · p50 < 4.5 → 失败
     · p10 < 2.5 → 失败（局部亮区压不住，笔画会断）
   p10 取 2.5 而不是 4.5：照片局部高光总会有几颗像素，卡 4.5 会让所有
   图上压字都失败，检查随即被忽略。2.5 是实测出来的边界 —— 细笔画的
   小字号（14px 说明文字）在真实照片上 p10 会低到 2.8，而它读得出来
   （p50 6.6）；再往下（1.2 那种）肉眼就能看出字散了。

   用法：
     npm run build:docs && node scripts/check-image-contrast.mjs
     node scripts/check-image-contrast.mjs --base http://127.0.0.1:5189
     node scripts/check-image-contrast.mjs --json <path>   全量落盘
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { chromium } from "playwright";
import { MEASURE } from "./lib/contrast-probe.mjs";
import { DIST, getFreePort, readPages, startPreview, stopPreview } from "./lib/docs-pages.mjs";

const P50_BELOW = 4.5;
const P10_BELOW = 2.5;
/* 笔画判定：两次截图某通道差得够多，说明这个像素被文字盖住了。
   90 是实测值 —— 抗锯齿边缘一般差 20–60，笔画实心处 120 以上。 */
const GLYPH_DIFF = 90;

/* 采样视口。图片的裁切点与文字落点都随宽度变，同一处文字在 390 下
   可能正压在亮部、在 1280 下压在暗部 —— 只测一档等于只测了一种构图。
   三档覆盖桌面 / 平板 / 手机，与 .g-* 栅格断点同一组数字。 */
const WIDTHS = [1280, 768, 390];
const HEIGHT = 900;

/* ---------- 极简 PNG 解码 ----------
   Playwright 的截图是 8 位 RGB/RGBA PNG。引 pngjs 只为一个解码不值得
   多一个依赖，而 node:zlib 已经能做全部工作：展开 IDAT、按行撤销五种
   filter。4 种 filter（None/Sub/Up/Average/Paeth）都要实现 —— 少一种
   就会在某个区域内静默读出乱码像素。 */
function decodePng(buf) {
  let pos = 8;
  let w = 0, h = 0, colorType = 6;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") {
      w = data.readUInt32BE(0);
      h = data.readUInt32BE(4);
      const bitDepth = data[8];
      colorType = data[9];
      if (bitDepth !== 8) throw new Error(`不支持的位深 ${bitDepth}（只处理 8 位）`);
    } else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    pos += 12 + len;
  }
  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : 0;
  if (!bpp) throw new Error(`不支持的 colorType ${colorType}`);

  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * bpp;
  const out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, y * (stride + 1) + 1 + stride);
    const cur = out.subarray(y * stride, (y + 1) * stride);
    const prev = y ? out.subarray((y - 1) * stride, y * stride) : Buffer.alloc(stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0;
      const b = prev[x];
      const c = x >= bpp ? prev[x - bpp] : 0;
      let v = line[x];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[x] = v & 0xff;
    }
  }
  return { w, h, bpp, data: out };
}

const lin = (v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
};
const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const contrast = (l1, l2) =>
  (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);

/* 两次截图 → 笔画像素的对比度分布。
 *
 * 判据只有一条：**这个像素被文字盖住了多少**。
 * 文字色 F、背景色 B（隐藏文字后的那一帧）、实际渲染色 S：
 *     S = F·α + B·(1-α)
 * 解出 α，只统计 α ≥ 0.85 的像素 —— 那是笔画内部的实心区，
 * 抗锯齿边缘（α 在 0.2–0.6）天然被排除。
 *
 * ⚠️ 为什么不用「两次截图的像素差」当判据：
 *    实测过两版。固定阈值 90 会随背景明暗漂移（遮罩加深后 p10 反而下降）；
 *    相对阈值（最大差的 60%）会被「图上最亮的那颗像素」带偏 ——
 *    0.30 那格文字压在浅色桌面上，键盘边缘却有一颗接近纯白的像素，
 *    于是标尺被拉到 197，浅背景上的笔画全部低于阈值被丢掉，
 *    反例反而算出 p50=7.10。α 由通道比值直接解出，不含任何标尺。
 *
 * 文字色 F 取全图最亮像素：图上压字一律白字（.img-caption 的 color 是
 * #fff），最亮处就是字心的实际渲染色。 */
function glyphContrast(withText, bgOnly) {
  /* 文字色估计：两帧差异最大处的「显示色」。 */
  let maxDiff = 0;
  let f = null;
  for (let i = 0; i < bgOnly.data.length; i += bgOnly.bpp) {
    const d = Math.max(
      Math.abs(withText.data[i] - bgOnly.data[i]),
      Math.abs(withText.data[i + 1] - bgOnly.data[i + 1]),
      Math.abs(withText.data[i + 2] - bgOnly.data[i + 2]),
    );
    if (d > maxDiff) {
      maxDiff = d;
      f = [withText.data[i], withText.data[i + 1], withText.data[i + 2]];
    }
  }
  if (!f || maxDiff < 24) return { n: 0, p10: 0, p50: 0, min: 0, mean: 0 };

  const fL = lum(f[0], f[1], f[2]);
  const ratios = [];
  for (let i = 0; i < bgOnly.data.length; i += bgOnly.bpp) {
    const b = [bgOnly.data[i], bgOnly.data[i + 1], bgOnly.data[i + 2]];
    const s = [withText.data[i], withText.data[i + 1], withText.data[i + 2]];
    /* α 用三通道里最能区分文字与背景的那个解除来 */
    let alpha = 0;
    for (let c = 0; c < 3; c++) {
      const den = f[c] - b[c];
      if (Math.abs(den) < 16) continue;
      const a = (s[c] - b[c]) / den;
      if (a > alpha) alpha = a;
    }
    if (alpha < 0.85) continue;
    ratios.push(contrast(fL, lum(b[0], b[1], b[2])));
  }
  ratios.sort((a, b) => a - b);
  const at = (q) => (ratios.length ? ratios[Math.floor(q * (ratios.length - 1))] : 0);
  const mean = ratios.reduce((s, r) => s + r, 0) / (ratios.length || 1);
  return { n: ratios.length, p10: at(0.1), p50: at(0.5), min: at(0), mean };
}

async function main() {
  const argv = process.argv.slice(2);
  const baseArg = argv.indexOf("--base");
  const externalBase = baseArg >= 0 ? argv[baseArg + 1] : null;
  const jsonArg = argv.indexOf("--json");
  const jsonPath = jsonArg >= 0 ? argv[jsonArg + 1] : null;

  if (!externalBase && !fs.existsSync(path.join(DIST, "docs", "index.html"))) {
    console.error("✗ 没有 dist-docs。先跑 npm run build:docs（或加 --base 指向已启动的服务）。");
    process.exit(1);
  }

  const all = readPages();

  let server = null;
  let base = externalBase;
  if (!base) {
    const port = await getFreePort();
    server = await startPreview(port);
    base = server.base;
  }

  const browser = await chromium.launch();
  const checked = [];
  const failures = [];
  /* 显式声明的反例：演示「这个取值读不出来」的那几格。
     单独统计、单独打印，既不判失败也不静默跳过 ——
     静默跳过是这类检查最常见的烂法（数字好看，但没人知道它放过了什么）。 */
  const exempted = [];
  let totalGlyphs = 0;
  /* 覆盖面要报出来：扫了多少页、哪些页真的有图上压字。
     只报「测了 N 处」的话，一旦探针判定失效，N 变小也没人会发现。 */
  const scanned = new Set();
  const pagesWithImage = new Set();

  /* 页面清单来自 docs/vite.config.ts 的 PAGES（readPages），不手写。
     ⚠️ 不写死清单：漏一页不会报错，只会让那一页从此不被检查 ——
        检查数字越好看，越没人会去核对它到底查了什么。
     ⚠️ 不从页面上的侧栏抓链接：侧栏是 Vue 运行时渲染的，页面 load 完
        那一刻还是占位骨架，抓到的链接数是 0（实测只扫到 2 页）。 */
  const pageList = readPages();

  try {
    for (const name of pageList) {
      for (const width of WIDTHS) {
        let imageBgCount = 0;
      /* 同一页两种模式各测一次：深色模式下遮罩与文字色都可能不同。 */
      for (const mode of ["light", "dark"]) {
        const page = await browser.newPage({
          viewport: { width, height: HEIGHT },
          deviceScaleFactor: Number(process.env.PIXEL_DSF || 2),
        });
        try {
          await page.goto(`${base}/docs/${name}.html`, { waitUntil: "networkidle" });
          await page.evaluate((m) => document.documentElement.setAttribute("data-theme", m), mode);
          await page.evaluate(() => document.fonts?.ready).catch(() => {});
          await page.waitForTimeout(400);

          /* 用共享探针算出「哪些文字压在图上」 —— 与 check-contrast 同一份
             判定，两个数字才能互相对账。 */
          const measured = await page.evaluate(MEASURE);
          const imageBg = measured.filter((m) => m.skipped === "image-bg");
          imageBgCount = imageBg.length;

          for (const item of imageBg) {
            const sel = `[data-contrast-probe="${item.probe}"]`;
            const el = await page.$(sel);
            if (!el) {
              failures.push({ page: name, width, mode, ...item, reason: "元素已消失（探针 id 对不上）" });
              continue;
            }
            /* 先滚到元素处 —— elementFromPoint 只对**视口内**的元素有效。
               在页面顶部就做遮挡判定的话，五点在视口外全部返回 null，
               于是每一处都被判成「被盖住」，检查在空集上变绿（实测踩过）。 */
            await el.scrollIntoViewIfNeeded();
            await page.waitForTimeout(150);

            /* 被其它元素盖住的文字不算「图上压字」：遮挡类演示（.maskdemo 的
               旧层被新层盖上）里采样到的是两层文字叠加的像素，算出来没有意义。 */
            const covered = await page.evaluate((s) => {
              const node = document.querySelector(s);
              if (!node) return true;
              /* 用文字**实际占用的矩形**（Range），不是元素盒子：块级元素
                 通常比文字宽得多，拿它的中心点去命中会落到空白处。 */
              const range = document.createRange();
              range.selectNodeContents(node);
              const r = range.getBoundingClientRect();
              if (r.width < 2 || r.height < 2) return true;
              if (r.bottom < 0 || r.top > innerHeight) return true;
              const pts = [
                [0.5, 0.5], [0.2, 0.3], [0.8, 0.3], [0.2, 0.7], [0.8, 0.7],
              ];
              for (const [fx, fy] of pts) {
                const top = document.elementFromPoint(
                  Math.round(r.left + r.width * fx),
                  Math.round(r.top + r.height * fy),
                );
                if (top && (top === node || node.contains(top))) return false;
              }
              return true;
            }, sel);
            if (covered) continue;

            /* 裁切框用**文字的实际矩形**，不是元素盒子：
               元素盒子常常铺满整行，会把大片图片一起截进来，而文字只占
               左下角一小块 —— 那些空白像素不参与统计（差值为 0），
               但会让截图变大、也让「采样区域」这个说法失去意义。 */
            const rangeBox = await page.evaluate((s) => {
              const node = document.querySelector(s);
              if (!node) return null;
              const range = document.createRange();
              range.selectNodeContents(node);
              const r = range.getBoundingClientRect();
              return { x: r.left, y: r.top, width: r.width, height: r.height };
            }, sel);
            if (!rangeBox || rangeBox.width < 8 || rangeBox.height < 8) continue;
            const clip = {
              x: Math.round(rangeBox.x),
              y: Math.round(rangeBox.y),
              width: Math.round(rangeBox.width),
              height: Math.round(rangeBox.height),
            };
            if (clip.x < 0 || clip.y < 0 || clip.x + clip.width > width || clip.y + clip.height > HEIGHT) {
              /* 滚动之后仍有一部分在视口外：跳过并记一笔，不能静默当成通过。 */
              failures.push({ page: name, width, mode, ...item, reason: "取样区域超出视口" });
              continue;
            }
            const shot1 = decodePng(await page.screenshot({ clip }));
            await page.evaluate((s) => {
              const node = document.querySelector(s);
              if (node) node.style.visibility = "hidden";
            }, sel);
            await page.waitForTimeout(100);
            const shot2 = decodePng(await page.screenshot({ clip }));
            await page.evaluate((s) => {
              const node = document.querySelector(s);
              if (node) node.style.visibility = "";
            }, sel);

            const stats = glyphContrast(shot1, shot2);
            totalGlyphs += stats.n;
            const rec = {
              page: name,
              width,
              mode,
              probe: item.probe,
              text: (item.text || "").slice(0, 26),
              tag: item.tag,
              cls: item.cls || "",
              ...stats,
            };
            if (item.exempt) {
              exempted.push({ ...rec, note: item.exempt });
              continue;
            }
            checked.push(rec);
            if (stats.n === 0) {
              /* 一个笔画像素都没采到，说明「图上压字」这个判定可能是误报，
                 或者元素在裁切范围外。不能当通过 —— 空集通过是这类检查
                 最常见的烂法。 */
              failures.push({ ...rec, reason: "没有采到笔画像素（疑似误判或元素不可见）" });
            } else if (stats.p50 < P50_BELOW || stats.p10 < P10_BELOW) {
                        failures.push({ ...rec, reason: `p50 ${stats.p50.toFixed(2)} / p10 ${stats.p10.toFixed(2)}` });
            }
          }
        } finally {
          await page.close();
        }
      }
        scanned.add(name);
        if (imageBgCount > 0) pagesWithImage.add(name);
      }
      process.stdout.write(`  ${name} ✓\n`);
    }
  } finally {
    await browser.close();
    if (server) await stopPreview(server.child);
  }

  /* ---------- 报告 ---------- */

  if (jsonPath) {
    fs.writeFileSync(jsonPath, JSON.stringify({ checked, exempted, failures }, null, 2));
    console.log(`\n全量采样结果 → ${jsonPath}`);
  }

  /* byPage 目前只用于下面的空集判定，保留它是为了出错时能说清是哪几页。 */
  const byPage = new Map();
  for (const c of checked) {
    const k = `${c.page} [${c.mode}]`;
    byPage.set(k, (byPage.get(k) ?? 0) + 1);
  }
  console.log(
    `\n共测 ${checked.length} 处图上文字（${scanned.size} 页 × ${WIDTHS.length} 档 × 2 模式），` +
      `笔画像素 ${totalGlyphs} 个；判据 p50 ≥ ${P50_BELOW}、p10 ≥ ${P10_BELOW}`,
  );

  /* 空集不通过。一条检查在空集上「全部达标」是这类脚本最常见的烂法：
     选择器写错、页面改名、遮挡判定过宽 —— 任何一种都会让数字变好看，
     而没人知道它已经什么都没查。 */
  if (checked.length === 0) {
    console.error(
      "\n✗ 一处都没查到 —— 这不是通过。\n" +
        "  检查页面清单、探针的 image-bg 判定、以及「被遮挡就跳过」那个条件。\n",
    );
    process.exit(1);
  }

  if (exempted.length) {
    console.log(`
· 声明为反例的 ${exempted.length} 处（不判失败，不计入上面的数字）：`);
    for (const e of exempted) {
      console.log(
        `    ${e.page}@${e.width} [${e.mode}] p10=${e.p10.toFixed(2)} p50=${e.p50.toFixed(2)}  "${e.text}"  — ${e.note}`,
      );
    }
  }

  if (failures.length) {
    failures.sort((a, b) => (a.p50 ?? 0) - (b.p50 ?? 0));
    console.error(`\n✗ ${failures.length} 处图上文字对比度不足：`);
    for (const f of failures) {
      console.error(
        `\n  ${f.page} [${f.mode}] p10=${(f.p10 ?? 0).toFixed(2)} p50=${(f.p50 ?? 0).toFixed(2)} ` +
          `${f.tag}  (${f.reason})` +
          `\n    "${f.text}"`,
      );
    }
    console.error(
      "\n  图上压字要压得住背景亮度，靠文字阴影是压不住的（阴影只影响笔画边缘）。\n" +
        "  调 `.img-frame--scrim*` 的 --scrim-from / --scrim-mid / --scrim-until，\n" +
        "  改完重跑本检查 —— 三个数一起看，不要只调最上面那一档。\n",
    );
    process.exit(1);
  }

  console.log(
    `\n✓ 图上文字全部达标（p50 ≥ ${P50_BELOW}、p10 ≥ ${P10_BELOW}，浅色 / 深色两模式）\n`,
  );
}

main().catch((e) => {
  console.error(`\n✗ ${e?.message ?? e}\n`);
  process.exit(1);
});
