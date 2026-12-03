import { chromium } from "playwright";
import { spawn } from "node:child_process";
const server = spawn("node", ["-e", `
const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve('dist-docs');
const T={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png','.json':'application/json'};
http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end('404');}res.writeHead(200,{'Content-Type':T[path.extname(f).toLowerCase()]||'application/octet-stream'});fs.createReadStream(f).pipe(res);}).listen(5312,'127.0.0.1');
`], { cwd: process.cwd(), stdio: "ignore" });
await new Promise((r) => setTimeout(r, 2500));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto("http://127.0.0.1:5312/docs/components/lightbox.html", { waitUntil: "networkidle" });
await page.waitForTimeout(2000);
const mount = page.locator('[data-demo="lightbox-gallery"]');
await mount.scrollIntoViewIfNeeded();
await mount.locator(".tldemo__thumb").first().click();
await page.waitForTimeout(1000);
await page.keyboard.press("ArrowRight");  // 第 2 张 = 2000×1200
await page.waitForTimeout(1200);

const before = await page.evaluate(() => {
  const d = document.querySelector(".lightbox[open]");
  const im = d.querySelector(".lightbox__img");
  const btn = [...d.querySelectorAll(".lightbox__btn")].find((b) => /原尺寸|适应/.test(b.textContent));
  const vp = d.querySelector(".lightbox__viewport");
  const r = im.getBoundingClientRect(), v = vp.getBoundingClientRect();
  return {
    nat: `${im.naturalWidth}x${im.naturalHeight}`, shown: `${Math.round(r.width)}x${Math.round(r.height)}`,
    canToggle: im.classList.contains("lightbox__img--interactive"),
    btnDisabled: btn?.disabled, gapTop: Math.round(r.top - v.top),
  };
});
console.log("适应态:", JSON.stringify(before));

await page.locator(".lightbox[open] .lightbox__img").click({ force: true });
await page.waitForTimeout(600);
const after = await page.evaluate(() => {
  const d = document.querySelector(".lightbox[open]");
  const im = d.querySelector(".lightbox__img");
  const vp = d.querySelector(".lightbox__viewport");
  const r = im.getBoundingClientRect(), v = vp.getBoundingClientRect();
  return {
    shown: `${Math.round(r.width)}x${Math.round(r.height)}`,
    cls: im.className, gapTop: Math.round(r.top - v.top),
    vpScroll: vp.className,
  };
});
console.log("原尺寸:", JSON.stringify(after));
await browser.close(); server.kill();
