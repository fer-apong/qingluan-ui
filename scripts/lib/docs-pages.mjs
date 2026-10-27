/* ============================================================
   文档站页面清单与预览服务 —— 供各回归脚本共用
   ------------------------------------------------------------
   为什么抽出来：页面清单的唯一来源是 `docs/vite.config.ts` 的 `PAGES`，
   组件页再按目录展开。`check-overflow` 与 `check-contrast` 都要用它 ——
   各写一份解析的话，某一轮只改了其中一个，另一个就会静默少测几页，
   而「少测」是不会报错的。

   预览服务同理：两个脚本都要起 `vite preview` 并等它就绪，
   端口冲突、Windows 上 SIGTERM 的坑只需要踩一次。
   ============================================================ */

import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const DIST = path.join(ROOT, "dist-docs");

/**
 * 页面清单。
 * 解析失败时抛错 —— 静默退化成空列表会让脚本「通过」而什么都没测。
 */
export function readPages() {
  const file = path.join(ROOT, "docs", "vite.config.ts");
  if (!fs.existsSync(file)) throw new Error("找不到 docs/vite.config.ts");
  const src = fs.readFileSync(file, "utf8");
  const block = src.match(/const PAGES\s*=\s*\[([\s\S]*?)\];/);
  if (!block) throw new Error("docs/vite.config.ts 里找不到 const PAGES = [...]");
  const pages = [...block[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  if (!pages.length) throw new Error("PAGES 解析结果为空");

  /* 组件页是目录动态展开的（...componentPages），源码里没有字面量 */
  const compDir = path.join(ROOT, "docs", "components");
  if (fs.existsSync(compDir)) {
    for (const f of fs.readdirSync(compDir)) {
      if (f.endsWith(".html")) pages.push(`components/${f.replace(/\.html$/, "")}`);
    }
  }
  return pages;
}

export function getFreePort() {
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

export async function waitForServer(url, timeoutMs = 20000) {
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

/** 起一个临时 preview 服务。返回 { child, base, output() } */
export async function startPreview(port) {
  const viteBin = path.join(ROOT, "node_modules", "vite", "bin", "vite.js");
  const child = spawn(
    process.execPath,
    [viteBin, "preview", "--config", path.join(ROOT, "docs", "vite.config.ts"), "--port", String(port), "--strictPort"],
    { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] },
  );
  let output = "";
  child.stdout.on("data", (d) => (output += d));
  child.stderr.on("data", (d) => (output += d));
  const base = `http://127.0.0.1:${port}`;
  await waitForServer(`${base}/docs/index.html`);
  return { child, base, output: () => output };
}

export async function stopPreview(child) {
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
