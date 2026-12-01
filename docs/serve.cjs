const http = require("http"), fs = require("fs"), path = require("path"), os = require("os");
/* 服务构建产物（dist-docs）：页面在 /docs/ 子路径、资源在 /assets/，
   与部署结构一致。预览前先 npm run build:docs —— 这里不回源码：
   源码页面的 .ts 入口浏览器执行不了，外壳与演示岛全空。 */
const ROOT = path.resolve(__dirname, "..", "dist-docs");
const TYPES = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".json":"application/json; charset=utf-8", ".png":"image/png", ".jpg":"image/jpeg", ".jpeg":"image/jpeg", ".svg":"image/svg+xml", ".webp":"image/webp" };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  // 根地址重定向到真实文件路径，而不是直接回内容 ——
  // 直接回内容时浏览器地址仍是 "/"，页面里的相对路径（base.css 等）
  // 会解析到根目录而 404，整页失去样式。
  if (p === "/") { res.writeHead(302, { Location: "/docs/index.html" }); return res.end(); }
  if (p === "/docs" || p === "/docs/") p = "/docs/index.html";
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, {"Content-Type":"text/plain; charset=utf-8"}); return res.end("404 " + p);
  }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-store" });
  fs.createReadStream(file).pipe(res);
});

// 端口已被占用时安静退出：多半是已经开着一个预览服务。
// 直接抛 EADDRINUSE 会在控制台刷一整屏堆栈，看起来像坏了。
server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.log("预览服务已在运行：http://127.0.0.1:5189/");
    process.exit(0);
  }
  throw err;
});

/* 监听所有接口：手机同 WiFi 访问打印的局域网地址，可做真机验证
   （轮播触摸滑动、窄屏观感——自动化模拟不了真机）。仅限内网预览。 */
server.listen(5189, () => {
  console.log("serving http://127.0.0.1:5189/");
  const nets = os.networkInterfaces();
  for (const addrs of Object.values(nets)) {
    for (const a of addrs || []) {
      if (a.family === "IPv4" && !a.internal) console.log(`局域网访问  http://${a.address}:5189/`);
    }
  }
});
