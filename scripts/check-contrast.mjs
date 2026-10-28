#!/usr/bin/env node
/* ============================================================
   文字对比度回归检查
   ------------------------------------------------------------
   用 Playwright 打开生产构建产物，逐页**在浅色与深色两种模式下**测量
   每一个含文字的元素的「文字色 vs 实际背景色」对比度。

   为什么需要它 —— 同一个 bug 出现过三次，每次都没被任何既有检查拦住：

     ① `.card` 在 docs.css 里被无层重定义，压掉 `.card--flat`
     ② `@layer` 写在 `@import` 之前，生产构建丢掉整个 Foundation
     ③ docs.css 的裸 `h3 { color: var(--text-heading) }` 压过
        `.dark-panel` 继承来的浅色，深底上出现近黑色标题（1.46:1）

   前两次只修了那一处，所以第三次又来了。共同点是「结构完整、不报错、
   不溢出、dev 下可能还正常」—— 只有算对比度才能发现。

   阈值：
     · 低于 3:1           → 失败。这是「读不出来」的量级，1.46:1 这类
                            深底深字一定落在段内
     · 3:1 – 4.5:1        → 提示，不失败。这一档绝大多数是代码块的语法
                            高亮（--text-brand 压在浅底上）与文档目录的
                            次要文字，它们不是正文，按 WCAG 属于 3:1 档；
                            卡 4.5 会一次报出上千处，检查随即被忽略
     · 大字（≥24px 或 ≥18.66px 粗体）按 3:1 判定，与 WCAG 一致

   用法：
     npm run build:docs && node scripts/check-contrast.mjs
     node scripts/check-contrast.mjs --base http://127.0.0.1:5189
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { DIST, getFreePort, readPages, startPreview, stopPreview } from "./lib/docs-pages.mjs";

const FAIL_BELOW = 3;
const NOTE_BELOW = 4.5;

/* ---------- 页面内测量 ---------- */

/* 这个函数会被序列化后丢进页面执行，不能引用外部变量。 */
const MEASURE = () => {
  function parseColor(s) {
    if (!s) return null;
    const m = s.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[,\s/]+/).map(Number);
    if (p.length < 3 || p.some((n) => Number.isNaN(n))) return null;
    return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] };
  }
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const lum = ({ r, g, b }) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const ratio = (a, b) => {
    const l1 = lum(a);
    const l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const over = (fg, bg) => ({
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
    a: 1,
  });

  const hasImageBehind = (el) => {
    let node = el;
    while (node && node !== document.documentElement) {
      const cs = getComputedStyle(node);
      if (cs.backgroundImage && cs.backgroundImage !== "none") return true;
      node = node.parentElement;
    }
    return false;
  };

  /* 从元素往上叠加背景色，直到不透明；再兜底到 html / body 的底色 */
  function bgOf(el) {
    let node = el;
    let acc = null;
    while (node && node !== document.documentElement) {
      const c = parseColor(getComputedStyle(node).backgroundColor);
      if (c && c.a > 0) {
        acc = acc ? over(acc, c) : c;
        if (acc.a >= 0.999) return acc;
      }
      node = node.parentElement;
    }
    let base = { r: 255, g: 255, b: 255, a: 1 };
    const html = parseColor(getComputedStyle(document.documentElement).backgroundColor);
    if (html && html.a > 0) base = html;
    const body = parseColor(getComputedStyle(document.body).backgroundColor);
    if (body && body.a > 0) base = over(body, base);
    return acc ? over(acc, base) : base;
  }

  const out = [];
  for (const el of document.querySelectorAll("body *")) {
    const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!ownText) continue;

    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") continue;
    if (el.closest("[aria-hidden='true'], .u-sr-only")) continue;
    if (parseFloat(cs.opacity) === 0) continue;
    /* 禁用态不受 WCAG 1.4.3 约束（官方明确排除 inactive 组件），
       组件用 --text-muted 表达「不可用」是设计意图，不是缺陷。 */
    if (el.closest(":disabled, [aria-disabled='true'], .is-disabled, [class*='--disabled']")) continue;

    const rect = el.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) continue;

    const fgRaw = parseColor(cs.color);
    if (!fgRaw) continue;
    /* 完全透明的文字色：要么是文字被隐藏（如按钮 loading 态用透明字
       撑宽度），要么是渐变文字。取不到实际前景色，跳过并单独统计。 */
    if (fgRaw.a === 0) {
      out.push({ skipped: "transparent", tag: el.tagName.toLowerCase(), text: (el.textContent || "").trim().slice(0, 30) });
      continue;
    }
    /* 背景是图片 / 渐变时算不出对比度，跳过 —— 这类要靠人工看 */
    if (hasImageBehind(el) && parseColor(cs.backgroundColor)?.a !== 1) {
      out.push({ skipped: "image-bg", tag: el.tagName.toLowerCase(), text: (el.textContent || "").trim().slice(0, 30) });
      continue;
    }

    const bg = bgOf(el);
    const fg = fgRaw.a < 1 ? over(fgRaw, bg) : fgRaw;
    const r = ratio(fg, bg);
    const sizePx = parseFloat(cs.fontSize);
    const bold = parseInt(cs.fontWeight, 10) >= 600;
    const large = sizePx >= 24 || (sizePx >= 18.66 && bold);

    out.push({
      ratio: Math.round(r * 100) / 100,
      need: large ? 3 : 4.5,
      tag: el.tagName.toLowerCase(),
      cls: String(el.className?.baseVal ?? el.className ?? "").split(/\s+/).filter(Boolean).slice(0, 3).join("."),
      text: (el.textContent || "").trim().slice(0, 40),
      fg: cs.color,
      bg: `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})`,
      sizePx,
    });
  }
  return out;
};

/* ---------- 主流程 ---------- */

async function main() {
  const argv = process.argv.slice(2);
  const baseArg = argv.indexOf("--base");
  const externalBase = baseArg >= 0 ? argv[baseArg + 1] : null;

  if (!externalBase && !fs.existsSync(path.join(DIST, "docs", "index.html"))) {
    console.error("✗ 没有 dist-docs。先跑 npm run build:docs（或加 --base 指向已启动的服务）。");
    process.exit(1);
  }

  const pages = readPages();
  const MODES = ["light", "dark"];

  let server = null;
  let base = externalBase;
  if (!base) {
    const port = await getFreePort();
    server = await startPreview(port);
    base = server.base;
  }

  const browser = await chromium.launch();
  const failures = [];
  const notes = [];
  const skipped = [];
  let measured = 0;

  try {
    for (const name of pages) {
      for (const mode of MODES) {
        const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
        try {
          await page.goto(`${base}/docs/${name}.html`, { waitUntil: "networkidle" });
          /* 用属性强制模式：浅色模式也要显式设 light，
             否则系统是深色时「浅色」这一轮实际测的是深色 */
          await page.evaluate((m) => document.documentElement.setAttribute("data-theme", m), mode);
          await page.evaluate(() => document.fonts?.ready).catch(() => {});
          /* ⚠️ 必须等主题过渡走完再量。--motion-color 是 --duration-fast（150ms），
             而这里原来正好等 150ms —— 量到的是过渡中间帧：实测深色下
             选中项读到 fg=rgb(103,170,167)，是「浅色值 → 深色值」的 93% 位置，
             由此得出 2.59:1 的假失败（真值 5.47）。 */
          await page.waitForTimeout(400);

          const result = await page.evaluate(MEASURE);
          for (const item of result) {
            if (item.skipped) {
              skipped.push({ page: name, mode, ...item });
              continue;
            }
            measured++;
            if (item.ratio < FAIL_BELOW) {
              failures.push({ page: name, mode, ...item });
            } else if (item.ratio < NOTE_BELOW) {
              notes.push({ page: name, mode, ...item });
            }
          }
        } finally {
          await page.close();
        }
      }
      process.stdout.write(`  ${name} ✓\n`);
    }
  } finally {
    await browser.close();
    if (server) await stopPreview(server.child);
  }

  /* ---------- 报告 ---------- */

  const noteGroups = new Map();
  for (const n of notes) {
    const key = `${n.tag}${n.cls ? "." + n.cls.split(".")[0] : ""}`;
    noteGroups.set(key, (noteGroups.get(key) ?? 0) + 1);
  }

  console.log(
    `\n共测 ${measured} 个文字节点（${pages.length} 页 × ${MODES.length} 模式）；` +
      `跳过 ${skipped.length} 个（透明文字 / 图片背景，需人工确认）`,
  );

  if (noteGroups.size) {
    console.log(`\n· 3:1–4.5:1 区间 ${notes.length} 处（不判失败，多为代码高亮与次要文字）：`);
    for (const [key, count] of [...noteGroups].sort((a, b) => b[1] - a[1]).slice(0, 8)) {
      console.log(`    ${count}x  ${key}`);
    }
  }

  if (failures.length) {
    failures.sort((a, b) => a.ratio - b.ratio);
    console.error(`\n✗ ${failures.length} 处文字对比度低于 ${FAIL_BELOW}:1：`);
    for (const f of failures) {
      console.error(
        `\n  ${f.page} [${f.mode}] ${f.ratio}:1  ${f.tag}${f.cls ? "." + f.cls : ""}` +
          `\n    fg=${f.fg}  bg=${f.bg}  ${f.sizePx}px` +
          `\n    "${f.text}"`,
      );
    }
    console.error(
      "\n  深底深字 / 浅底浅字通常是「文档排版规则压过了发布组件自己的颜色」。\n" +
        "  docs.css 不在 @layer 里，无层规则稳定赢过分层规则 —— 裸元素选择器\n" +
        "  （如 h3 { color }）会给放在深色面板里的标题上错色。\n",
    );
    process.exit(1);
  }

  console.log(`\n✓ 全部文字对比度 ≥ ${FAIL_BELOW}:1（浅色 / 深色两模式）\n`);
}

main().catch((e) => {
  console.error(`\n✗ ${e?.message ?? e}\n`);
  process.exit(1);
});
