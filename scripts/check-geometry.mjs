/* check:geometry —— 外接盒原则的机器断言
   ─────────────────────────────────────────────────────────
   宪法条款（2026-12-18 几何语法批次）：
     1. 档位高度按组件根元素 border-box 渲染高计；
     2. 同档即同高，且必须是整数（分数会在渲染路径上抖成 1px）。

   夹具 scripts/geometry-fixture.html 把每个盒式控件按三档各渲染一次，
   本脚本用 Playwright 量 border-box 高并逐项断言。走 file://，不起服务
   —— 行高全部钉死为像素值，webfont 是否加载不影响几何。

   控件档位调整时：先改 tokens.css 的 --control-h*，再同步夹具的
   data-tier 与本文件的期望值（单一来源仍是令牌，这里只是断言）。
   豁免：点式控件（勾选 / 开关 / 角标）走居中语法，不入本检查；
   内容增长控件（多选带 tag、textarea）基准高 = 档位、只准单向增长。 */

import { pathToFileURL } from "node:url";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { chromium } from "playwright";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixture = path.join(__dirname, "geometry-fixture.html");

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
await page.goto(pathToFileURL(fixture).href);
await page.evaluate(() => document.fonts.ready);

const measure = () =>
  page.evaluate(() => {
    const out = [];
    for (const group of document.querySelectorAll("[data-tier]")) {
      const tier = Number(group.dataset.tier);
      for (const el of group.querySelectorAll("[data-geo]")) {
        const h = el.getBoundingClientRect().height;
        out.push({
          tier,
          h: Math.round(h * 10) / 10,
          ok: Number.isInteger(h) && h === tier,
          label: el.className || el.tagName,
        });
      }
    }
    return out;
  });

const results = await measure();

/* 第二遍：触摸档（2026-12-29 admin 真机实锚——触摸块把 input/btn 提到
   44 而分段/药丸 tabs/分页件没跟上，窄档同排矮 8px。教训：触摸档
   不入断言就会再漏）。视口压到 667 命中 (max-width: 767px) 条件
   （emulateMedia 只收 screen/print，收不了指针/宽度特性）。
   期望：40 档（lg）保持 40（与按钮大号同政策），其余全族 44。 */
await page.setViewportSize({ width: 667, height: 800 });
const touch = (await measure()).map((r) => ({
  ...r,
  expect: r.tier === 40 ? 40 : 44,
  ok: Number.isInteger(r.h) && r.h === (r.tier === 40 ? 40 : 44),
}));

await browser.close();

const bad = results.filter((r) => !r.ok);
for (const r of results) {
  console.log(`${r.ok ? "✓" : "✗"}  期望 ${r.tier}  实测 ${r.h}  ${r.label}`);
}
const badTouch = touch.filter((r) => !r.ok);
for (const r of touch) {
  console.log(`${r.ok ? "✓" : "✗"}  触摸档 期望 ${r.expect}  实测 ${r.h}  ${r.label}`);
}
if (bad.length > 0 || badTouch.length > 0) {
  console.error(
    `\n✗ 外接盒断言失败（默认档 ${bad.length} 项 + 触摸档 ${badTouch.length} 项；同档必须同高且为整数）`,
  );
  process.exit(1);
}
console.log(
  `\n✓ 外接盒断言全过（${results.length} 个盒式控件 × 默认/触摸两档，同档同高同整）`,
);
