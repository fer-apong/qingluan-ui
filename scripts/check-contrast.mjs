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
import { MEASURE } from "./lib/contrast-probe.mjs";
import { DIST, getFreePort, readPages, startPreview, stopPreview } from "./lib/docs-pages.mjs";

const FAIL_BELOW = 3;
const NOTE_BELOW = 4.5;

/* ---------- 主流程 ---------- */

async function main() {
  const argv = process.argv.slice(2);
  const baseArg = argv.indexOf("--base");
  const externalBase = baseArg >= 0 ? argv[baseArg + 1] : null;
  /* `--json <path>`：把全量测量结果写成 JSON。
     700 多条逐行读没法按根因聚类 —— 先量完落盘，再按「页面 / 选择器 /
     色值」分组，才分得清哪些是同一两条 CSS 规则造成的。 */
  const jsonArg = argv.indexOf("--json");
  const jsonPath = jsonArg >= 0 ? argv[jsonArg + 1] : null;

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
  /* 「--action-primary 底 + --text-on-primary 字」这一对由设计方声明。
     主题配置里 onPrimary:"light" 时它低于 3:1 是预期结果。 */
  const declaredSolids = [];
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
            /* 声明成对的品牌实心面 + 指定文字色：低对比是设计决定，
               不是上错色。归到 declared 单独统计，不进失败也不进提示。 */
            if (item.declared === "brand-solid") {
              declaredSolids.push({ page: name, mode, ...item });
            } else if (item.ratio < FAIL_BELOW) {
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

  if (jsonPath) {
    fs.writeFileSync(
      jsonPath,
      JSON.stringify({ measured, failures, notes, skipped, declaredSolids }, null, 2),
    );
    console.log(`\n全量测量结果 → ${jsonPath}`);
  }

  const noteGroups = new Map();
  for (const n of notes) {
    const key = `${n.tag}${n.cls ? "." + n.cls.split(".")[0] : ""}`;
    noteGroups.set(key, (noteGroups.get(key) ?? 0) + 1);
  }

  console.log(
    `\n共测 ${measured} 个文字节点（${pages.length} 页 × ${MODES.length} 模式）；` +
      `跳过 ${skipped.length} 个（透明文字 / 图片背景，需人工确认）`,
  );

  if (declaredSolids.length) {
    /* 只报数量与最低值，不逐条刷屏 —— 这是设计口径，不是待修清单。 */
    const lowest = declaredSolids.reduce((a, b) => (a.ratio < b.ratio ? a : b));
    console.log(
      `\n· 品牌实心面 ${declaredSolids.length} 处按声明的文字色取值（--action-primary 底 + --text-on-primary 字）：` +
        `最低 ${lowest.ratio}:1。这是 theme.config.json / presets.json 的 onPrimary 声明，不判失败`,
    );
  }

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
