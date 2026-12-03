# 文档站镜像
# ------------------------------------------------------------
# 两阶段：node 里构建，nginx 里只放静态文件。
# 最终镜像约 30–50 MB，没有 Node 运行时。
#
#   docker build -t ui-docs .
#   docker run -d -p 8080:80 ui-docs
#   → http://localhost:8080/docs/index.html
#
# 部署在子路径时：
#   docker build --build-arg DOCS_BASE=/ui-docs/ -t ui-docs .
#   （同时要把 docs/nginx.conf 里的 location 改成带前缀的，见 docs/DEPLOY.md）
# ------------------------------------------------------------

# ---------- 阶段 1：构建 ----------
FROM node:20-alpine AS build

WORKDIR /app

# 先只拷依赖清单：依赖没变时这一层命中缓存，改代码不用重装
COPY package.json package-lock.json ./
RUN npm ci

# docs/package.json 是文档站的独立包（file:.. 依赖根包）
COPY docs/package.json ./docs/
RUN cd docs && npm install --no-audit --no-fund

COPY . .

# ⚠️ 必须用 npm run build:docs，不是 vite build：
#    它的 prebuild 钩子会先跑 build-browser-core / build:classes /
#    build:icon-catalog / build:component-pages，缺一步就是旧页面。
# ⚠️ DOCS_BASE 默认 "/"（域名根目录）。子路径部署见文件头。
ARG DOCS_BASE=/
ENV DOCS_BASE=${DOCS_BASE}
RUN npm run build:docs

# ---------- 阶段 2：静态服务 ----------
FROM nginx:alpine

# 覆盖默认站点配置（含根路径重定向、字体 MIME、缓存策略）
COPY docs/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist-docs /usr/share/nginx/html

EXPOSE 80
