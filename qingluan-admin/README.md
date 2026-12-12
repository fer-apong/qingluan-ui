# 青鸾Admin

开箱即用的后台开发平台：Vue 3 + 青鸾UI 前端 + Java 21 / Spring Boot 后端，
前后端一体打包，**只装 JDK 就能跑**。

## 快速开始（演示模式）

1. 安装 [JDK 21](https://adoptium.net/)（`java -version` 能看到 21 即可）；
2. 双击 `start-demo.cmd`（Windows）或运行 `./start-demo.sh`（macOS / Linux）；
   - 首次启动会自动下载依赖并初始化内置数据库，需要联网，之后可离线；
3. 浏览器打开 `http://localhost:8090`；
4. 初始管理员口令**首次启动随机生成**，打印在启动窗口里——登录后按提示
   修改密码（系统不设默认口令，这是安全特性，不是麻烦）。

演示模式自带一套演示数据（人物、组织、消息），供你完整体验；接真实
项目时用正式形态部署，系统里不会带任何演示数据。

## 换皮（五分钟）

交付新项目只需要动四个配置点：

| 要换什么 | 在哪 |
|---|---|
| 品牌名 | `web/index.html` 的 `<title>` 与外壳品牌配置 |
| logo | `web/src/assets/`（替换后重新构建） |
| 主色 | `web/src/theme.config.json` 的 `primary`，改后 `npm run build:theme` |
| 接口地址 | 生产环境变量（`server` 的 `application-prod.yml` 全部走环境变量） |

## 开发模式

```bash
# 前端（热更新，独立端口 5174，/api 代理到本地后端）
cd web && npm install && npm run dev

# 后端（JDK 21 + Maven wrapper，无需安装 Maven）
cd server && mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=demo
```

## 目录

```
qingluan-admin/
  contract/   API 契约（OpenAPI）——前后端的唯一接缝，前端 mock 与
              后端实现都以它为准
  web/        Vue 3 + pinia + 青鸾UI 前端
  server/     Spring Boot 后端（内置 H2 演示库 / MySQL 交付库）
```

## 技术栈

Java 21 LTS · Spring Boot 3.x · Flyway · H2 / MySQL · Vue 3 · pinia ·
青鸾UI（MIT）
