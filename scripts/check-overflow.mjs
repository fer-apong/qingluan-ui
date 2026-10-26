#!/usr/bin/env node
/* ============================================================
   窄屏溢出回归检查
   ─────────────────────────────────────────────────────────
   用 Playwright 打开生产构建产物，逐页逐档改视口，检查两件事：
     · document.documentElement.scrollWidth 不超过视口宽（横向溢出）
     · 页头 / 页脚在每页都挂载成功（Vue 外壳没坏）

   为什么需要它：320px 下的溢出不会报错、也不影响桌面浏览，只有把视口
   拉到手机宽才看得见。手工量过的每一轮都只能证明「这一轮是好的」，
   改动一次就重新变成未知。这里把那一轮手工测量固化成命令。

   为什么测生产构建而不是 dev server：
     dev 下 Vite 会注入额外的 HMR 客户端与内联样式，宽度口径与线上不一致；
     而这类 bug 恰恰出在宽度口径上。先 build，再测 dist-docs。

   用法：
     npm run build:docs && npm run check:overflow
     npm run check:overflow -- --base http://127.0.0.1:5189   # 测已有服务

   宽度取值依据：320/360/390 覆盖常见手机；768 平板；
   980/1024/1101/1200 覆盖导航断点的边界两侧；1280/1440 桌面。
   ⚠️ 1101 与 1200 是「导航紧凑档」的边界，必须留着 ——
      断点算错时只有这两个值能抓到。
   ============================================================ */

import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist-docs");

const WIDTHS = [320, 360, 390, 768, 880, 980, 1024, 1101, 1200, 1280, 1440];
const HEIGHT = 900;

/* ---------- 页面清单：从 vite.config.ts 读，不另立一份 ---------- */

/* 页面列表的唯一来源是 docs/vite.config.ts 的 PAGES。这里直接解析它，
   避免出现第三个需要手工同步的清单（导航在 site.ts，入口在 vite.config）。
   解析失败时明确报错，不静默退化成空列表。 */
function readPages() {
  const file = path.join(ROOT, "docs", "vite.config.ts");
  if (!fs.existsSync(file)) throw new Error("找不到 docs/vite.config.ts");
  const src = fs.readFileSync(file, "utf8");
  const block = src.match(/const PAGES\s*=\s*\[([\s\S]*?)\];/);
  if (!block) throw new Error("docs/vite.config.ts 里找不到 const PAGES = [...]");
  const pages = [...block[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  if (!pages.length) throw new Error("PAGES 解析结果为空");

  /* 组件页是目录动态展开的（...componentPages），源码里没有字面量 ——
     直接扫生成目录，保持「页面清单只有一份真相」这个原则。 */
  const compDir = path.join(ROOT, "docs", "components");
  if (fs.existsSync(compDir)) {
    for (const f of fs.readdirSync(compDir)) {
      if (f.endsWith(".html")) pages.push(`components/${f.replace(/\.html$/, "")}`);
    }
  }
  return pages;
}

/* ---------- 本地服务 ---------- */

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function waitForServer(url, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  let lastErr;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
      lastErr = new Error(`HTTP ${res.status}`);
    } catch (e) {
      lastErr = e;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`服务在 ${timeoutMs}ms 内没起来：${lastErr?.message ?? "未知错误"}`);
}

function startPreview(port) {
  const viteBin = path.join(ROOT, "node_modules", "vite", "bin", "vite.js");
  const child = spawn(
    process.execPath,
    [viteBin, "preview", "--config", path.join(ROOT, "docs", "vite.config.ts"), "--port", String(port), "--strictPort"],
    { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] },
  );
  let output = "";
  child.stdout.on("data", (d) => (output += d));
  child.stderr.on("data", (d) => (output += d));
  return { child, getOutput: () => output };
}

async function stopPreview(child) {
  if (!child || child.killed) return;
  await new Promise((resolve) => {
    child.once("exit", resolve);
    /* Windows 上 node 子进程用 SIGTERM 可能不触发，先温和后强制 */
    child.kill();
    setTimeout(() => {
      if (!child.killed) child.kill("SIGKILL");
      resolve();
    }, 1500);
  });
}

/* ---------- 单页测量 ---------- */

/* 在页面里找出真正撑宽视口的元素。
   判定「真正」要排除被祖先裁剪的：sprite、滚动容器、pre 里的长代码行
   都会超出右边界，但它们被 overflow 裁住了，不是 bug。 */
const MEASURE = () => {
  const iw = window.innerWidth;
  const clipped = (el) => {
    let p = el.parentElement;
    while (p) {
      const ox = getComputedStyle(p).overflowX;
      if (ox === "auto" || ox === "hidden" || ox === "scroll") return true;
      p = p.parentElement;
    }
    return false;
  };
  const offenders = [];
  for (const el of document.querySelectorAll("body *")) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.right > iw + 1 && !clipped(el)) {
      offenders.push({
        tag: el.tagName.toLowerCase(),
        cls: String(el.className?.baseVal ?? el.className ?? "").trim().split(/\s+/).slice(0, 3).join("."),
        right: Math.round(r.right),
        width: Math.round(r.width),
      });
    }
  }
  return {
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: iw,
    /* v2 起顶部横导航已删除，页头换成了左栏侧导航 + 工具条。
       这里检查新的外壳结构：侧导航、工具条、页脚。 */
    header: !!document.querySelector(".side-nav"),
    toolbar: !!document.querySelector(".docs-root__toolbar"),
    footer: !!document.querySelector("#docs-footer .site-footer"),
    offenders: offenders
      .sort((a, b) => b.right - a.right)
      .slice(0, 6),
  };
};

/* ---------- 主流程 ---------- */

async function main() {
  const args = process.argv.slice(2);
  const baseArg = args.indexOf("--base");
  const externalBase = baseArg >= 0 ? args[baseArg + 1] : null;

  if (!externalBase && !fs.existsSync(path.join(DIST, "docs", "index.html"))) {
    console.error("✗ 没有 dist-docs。先跑 npm run build:docs（或加 --base 指向已启动的服务）。");
    process.exit(1);
  }

  const pages = readPages();
  const failures = [];
  const pagesErrors = [];

  let server = null;
  let base = externalBase;
  if (!base) {
    const port = await getFreePort();
    server = startPreview(port);
    base = `http://127.0.0.1:${port}`;
    try {
      await waitForServer(`${base}/docs/index.html`);
    } catch (e) {
      console.error(`✗ ${e.message}`);
      console.error(server.getOutput().slice(-800));
      await stopPreview(server.child);
      process.exit(1);
    }
  }

  let browser;
  try {
    browser = await chromium.launch();
  } catch (e) {
    /* 最常见的是新机器上还没下浏览器。把「装一下」写清楚，
       不要让使用者去读 Playwright 的长篇报错。 */
    const missing = /Executable doesn't exist|playwright install/i.test(e.message);
    if (missing) {
      console.error("✗ 本机没有 Playwright 的 Chromium。先装一次（约 120 MB，只需一次）：");
      console.error("\n    npx playwright install chromium\n");
    } else {
      console.error(`✗ 浏览器启动失败：${e.message.split("\n")[0]}`);
    }
    if (server) await stopPreview(server.child);
    process.exit(1);
  }
  const context = await browser.newContext({ viewport: { width: WIDTHS.at(-1), height: HEIGHT } });
  const page = await context.newPage();

  /* 页面脚本报错单独记：它和溢出是两个问题，但都说明页面坏了 */
  let currentPage = "";
  page.on("pageerror", (err) => pagesErrors.push(`${currentPage}: ${err.message}`));

  try {
    for (const name of pages) {
      currentPage = name;
      const url = `${base}/docs/${name}.html`;
      const res = await page.goto(url, { waitUntil: "load", timeout: 20000 });
      if (!res || !res.ok()) {
        failures.push({ page: name, width: "-", reason: `无法打开（HTTP ${res?.status() ?? "无响应"}）` });
        continue;
      }
      /* 中文字体是 unicode-range 分包、按需下载，等它落定再量宽度 */
      await page.evaluate(() => document.fonts?.ready).catch(() => {});
      await page.waitForTimeout(120);

      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: HEIGHT });
        await page.waitForTimeout(90);
        const m = await page.evaluate(MEASURE);

        if (!m.header || !m.toolbar || !m.footer) {
          failures.push({
            page: name,
            width,
            reason: `外层未挂载（侧导航 ${m.header ? "✓" : "✗"} / 工具条 ${m.toolbar ? "✓" : "✗"} / 页脚 ${m.footer ? "✓" : "✗"}）`,
          });
        }
        if (m.scrollWidth > m.innerWidth + 1) {
          failures.push({
            page: name,
            width,
            reason: `横向溢出 ${m.scrollWidth - m.innerWidth}px（页面 ${m.scrollWidth} / 视口 ${m.innerWidth}）`,
            offenders: m.offenders,
          });
        }
      }
      process.stdout.write(`  ${name} ✓\n`);
    }
  } finally {
    await browser.close();
    if (server) await stopPreview(server.child);
  }

  /* ---------- 报告 ---------- */

  const total = pages.length * WIDTHS.length;

  if (pagesErrors.length) {
    console.error(`\n✗ 页面脚本报错（${pagesErrors.length}）：`);
    for (const e of pagesErrors.slice(0, 10)) console.error(`  · ${e}`);
  }

  if (failures.length) {
    console.error(`\n✗ 失败 ${failures.length} 项（共 ${total} 个组合）：`);
    for (const f of failures) {
      console.error(`\n  ${f.page} @ ${f.width}px — ${f.reason}`);
      for (const o of f.offenders ?? []) {
        console.error(`      ${o.tag}${o.cls ? "." + o.cls : ""}  right=${o.right} width=${o.width}`);
      }
    }
    console.error(
      "\n  横向溢出的根因通常是固定的 min-width / minmax() 下限高于容器可用宽；\n" +
        "  改成 minmax(min(Npx, 100%), 1fr)，或给容器补 overflow-x: auto。\n",
    );
    process.exit(1);
  }

  if (pagesErrors.length) process.exit(1);
  console.log(`\n✓ ${pages.length} 页 × ${WIDTHS.length} 档 = ${total} 个组合，无横向溢出、页头页脚均正常`);
}

main().catch((e) => {
  console.error(`✗ ${e.message}`);
  process.exit(1);
});
