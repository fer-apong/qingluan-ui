# 部署文档站

文档站是**纯静态站点**：`npm run build:docs` 产出 `dist-docs/`，里面全是 HTML / CSS / JS / 字体，
没有服务端逻辑、没有数据库、没有 Node 运行时。

所以**部署环境是 Linux**，不需要 Windows。Windows Server 也能跑（IIS 或 nginx for Windows），
但没有任何优势，反而更贵、HTTPS 更难配。

---

## 一、产物结构

```
dist-docs/
├── assets/          带 hash 的资源（JS / CSS / 字体 / 图片）
├── docs/            ← 所有页面都在这里
│   ├── index.html   ← 首页
│   ├── colors.html
│   ├── components/  组件页（48 个）
│   ├── icon-data/   图标选择器的分片数据
│   ├── theme-boot.js / page-runtime.js / theme-live.js …
│   └── …
└── src/icons/       SVG sprite
```

**两个必须知道的点：**

1. **访问 `/` 会 404。** 页面都在 `docs/` 下，dev 模式有个插件做重定向，生产环境要你自己配。
2. **资源路径是绝对的**（`/assets/main-xxx.js`、CSS 里 `url(/assets/*.woff2)`）。
   默认只能部署在**域名根目录**；要放子路径（`example.com/ui-docs/`）必须用
   `DOCS_BASE` 重新构建，见第三节。

---

## 二、构建

```bash
npm ci
npm run build:docs        # → dist-docs/
```

⚠️ **必须用 `npm run build:docs`，不是 `vite build`。** 它的 `prebuild:docs` 钩子会先跑四件事：

| 步骤 | 不做会怎样 |
|---|---|
| `build-browser-core` | 「颜色」「主题」「深色」三页的实时换色不执行 |
| `build:classes` | 类名索引页是旧的 |
| `build:icon-catalog` | 图标选择器没有数据 |
| `build:component-pages` | 组件页与侧栏导航是旧的 |

**Node ≥ 20.19**（见 `package.json` 的 `engines`）。Vercel / Netlify 默认版本可能更低，要显式指定。

---

## 三、部署在子路径（可选）

只有需要 `https://example.com/ui-docs/` 这种形式时才做这一步。

```bash
# Linux / macOS
DOCS_BASE=/ui-docs/ npm run build:docs

# Windows PowerShell
$env:DOCS_BASE='/ui-docs/'; npm run build:docs
```

⚠️ **Windows 上的 Git Bash 会把 `/ui-docs/` 转成 `C:/Program Files/Git/ui-docs/`。**
在 Git Bash 里必须加 `MSYS_NO_PATHCONV=1`：

```bash
MSYS_NO_PATHCONV=1 DOCS_BASE=/ui-docs/ npm run build:docs
```

这个坑很隐蔽：构建**成功**，产物里的路径却变成 `src="/C:/Program Files/Git/ui-docs/assets/..."`，
部署后整站无样式。构建完请抽查一下：

```bash
grep -o 'src="[^"]*main-[^"]*\.js"' dist-docs/docs/index.html
# 期望：src="/ui-docs/assets/main-xxx.js"
```

`DOCS_BASE` 的值首尾都带斜杠（`/ui-docs/`）；不设就是 `/`。

---

## 四、三种部署方式

### 方案 A：Cloudflare Pages / Vercel / Netlify（推荐，免费）

最省心：连 Git 仓库，推代码自动部署，自带 HTTPS 与 CDN，零运维。

| 配置项 | 值 |
|---|---|
| 构建命令 | `npm run build:docs` |
| 输出目录 | `dist-docs` |
| Node 版本 | `20.19` 或更高 |

**根路径重定向**在平台侧配置：

- **Cloudflare Pages**：在输出目录里加 `_redirects` 文件（构建后放到 `dist-docs/_redirects`）：
  ```
  /  /docs/index.html  302
  ```
- **Netlify**：同上，`_redirects` 内容相同
- **Vercel**：仓库根加 `vercel.json`：
  ```json
  { "redirects": [{ "source": "/", "destination": "/docs/index.html", "permanent": false }] }
  ```

⚠️ 这些平台**不会**自动跳 `/`，不配就是 404。

### 方案 B：Linux VPS + nginx

```bash
# 1. 构建（在 CI 或本机）
npm ci && npm run build:docs

# 2. 上传
rsync -av --delete dist-docs/ user@server:/var/www/ui-docs/

# 3. 配置 nginx（见下）
```

`/etc/nginx/sites-available/ui-docs.conf`：

```nginx
server {
    listen 80;
    server_name docs.example.com;

    root /var/www/ui-docs;
    index index.html;

    # 根路径跳到首页。必须是 302 真重定向，不能内部 rewrite ——
    # 地址栏停在 "/" 时，页面里的相对链接会解析到根目录，全部 404。
    location = / {
        return 302 /docs/index.html;
    }

    # 页面都在 /docs/ 下
    location /docs/ {
        try_files $uri $uri/ =404;
    }

    # 带 hash 的资源可以长期缓存
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        try_files $uri =404;
    }

    location /src/icons/ {
        expires 30d;
        add_header Cache-Control "public";
        try_files $uri =404;
    }

    # 字体：woff2 要正确 MIME，否则浏览器拒收
    location ~* \.woff2$ {
        types { }
        default_type font/woff2;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # HTML 不缓存：重新部署后立刻生效
    location ~* \.html$ {
        add_header Cache-Control "no-cache";
    }

    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml;
    gzip_min_length 1024;
}
```

```bash
ln -s /etc/nginx/sites-available/ui-docs.conf /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
```

**HTTPS**：`certbot --nginx -d docs.example.com`（Let's Encrypt 免费，自动续期）。

**子路径部署**时把两处 `location` 改成：

```nginx
location = /ui-docs { return 302 /ui-docs/docs/index.html; }
location /ui-docs/ { alias /var/www/ui-docs/; try_files $uri $uri/ =404; }
```

### 方案 C：Docker（自带 nginx）

仓库根有 `Dockerfile`：

```bash
docker build -t ui-docs .
docker run -d -p 8080:80 --name ui-docs ui-docs
# → http://localhost:8080/docs/index.html
```

镜像基于 `nginx:alpine`，只有静态文件 + 一份 nginx 配置，约 30–50 MB。

放在已有 nginx 后面做反向代理时，注意把 `/` 的重定向由外层处理，或直接访问 `/docs/`。

---

## 五、部署后必查这四项

只验证「页面能打开」是不够的 —— 下面的问题都**不报错**，只是静默失效：

| 检查 | 怎么看 | 失败症状 |
|---|---|---|
| **Foundation 样式生效** | 页面有背景色、字体是 Geist 不是 Times New Roman | CSS 404 / `base` 配错 |
| **字体加载** | 标题明显是几何无衬线体 | woff2 的 MIME 不对（nginx 默认可能给 `application/octet-stream`） |
| **演示挂载** | 组件页的演示区有内容 | JS 404，或 `main.ts` 报错（看控制台） |
| **零 4xx** | 控制台 Network 面板 | 资源路径没跟 `base` 走 |

dev 与生产不一致的典型原因就这两个：**没配根重定向**、**`base` 与部署路径不匹配**。

本地可以用仓库自带的服务验一遍：

```bash
npm run serve      # http://127.0.0.1:5189/docs/index.html
```

---

## 六、要不要把文档站打包发布？

**不要。** `dist-docs/` 是文档站产物，不进 npm 包（`package.json` 的 `files` 里没有它）。

npm 包发布的是**组件库本身**：`dist/`（构建后的 JS）、`src/styles/`、`src/theme/`、
`src/icons/`、`assets/fonts/`。文档站是展示与规范说明，与使用方的依赖无关。

发版流程见 `DEVELOPMENT.md` §7。
