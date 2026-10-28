# UI Design Standards

一套跨项目复用的 **通用 UI 规范**：从真实项目沉淀而来。换新项目时只改主色配置，
不改规则。

## 本地跑起来

```bash
npm install
npm run dev
# → http://127.0.0.1:5189/docs/index.html
```

首次运行需要先装依赖。之后改任何 Vue 组件、CSS、页面都会热更新，不用重启。

如果需要「不装依赖也能预览」的备用方式（比如给不写代码的同事看）：

```bash
wscript docs/serve.vbs         # 无窗口启动静态服务
wscript docs/serve-stop.vbs    # 停止
```

> 备用方式服务的是静态文件，Vue 部分需要先 `npm run build:docs` 产出 `dist-docs/`，
> 否则导航不会挂载。日常开发请用 `npm run dev`。

- **用这套包**：见文档站首页「开始使用」
- **文档站本身有什么**：见 [`docs/README.md`](docs/README.md)
- **要改这套规范本身**：见 [`DEVELOPMENT.md`](DEVELOPMENT.md)（唯一开发入口）
- **接手或开新对话**：先读 [`AGENTS.md`](AGENTS.md) —— 它只是索引，告诉你该读哪一份

## 仓库结构

```
src/                       ← 新项目会安装/复制的一切
  styles/                  Foundation CSS
    ├─ index.css           唯一入口（按层 @import）
    ├─ base.css            盒模型 + 边距清零 + body 基线
    ├─ fonts.css           中文思源黑体分包
    ├─ fonts-latin.css     英文 Geist
    ├─ tokens.css          设计令牌（手工维护）
    ├─ tokens.generated.css 主色阶 + 深色覆盖（生成器输出，勿手改）
    ├─ layout.css          容器 / 栅格 / 断点 / 节奏
    ├─ components*.css     组件样式（表单 / 浮层 / 结构 / 内容）
    ├─ prose.css           长文本排版（独立资产）
    ├─ text.css            行内文字强调
    ├─ utilities.css       行为工具类
    ├─ latin.css           仅拉丁轻量入口（不含中文字体）
    ├─ theme.config.json   主色配置
    └─ tokens.json         生成产物，供设计工具读取
  vue/                     Vue 3 组件与 composables
  icons/                   图标 sprite（Tabler + Simple Icons）
  theme/                   主题生成器 + 色彩数学（CLI 调的就是它们）
  types/                   公共类型

docs/                   ← 规范站，不进安装包
  ├─ *.html               14 个规范页
  ├─ components/          组件页（由 docs-dev/components/*.md 生成，勿手改）
  ├─ demo/                每页专属的演示样式
  ├─ src/docs/            Vue 外壳（侧栏 / 工具条 / 页内目录 / 演示岛）
  ├─ docs.css             文档页排版
  ├─ nav.css              文档导航补充样式
  ├─ theme-live.js        文档站运行时换色/深浅色
  ├─ color-core.browser.js 色彩数学的浏览器版（生成产物）
  ├─ check-structure.mjs  HTML 结构校验
  ├─ config-spec.md       后台配置规格
  └─ serve*.{cjs,vbs}     本地预览服务器

docs-dev/               ← 维护者文档，不进安装包
  ├─ components/*.md      组件页的唯一源（六段契约）
  ├─ archive/             每轮对话的结论（冻结）
  └─ CHANGELOG-DEV.md     内部变更日志

scripts/                ← 生成器与校验脚本，不进安装包
  ├─ build-*.mjs          类名索引 / 图标数据 / 图标目录 / 发布包
  ├─ check-*.mjs          组件文档 / 文档流 / 版本号 / 视口回归
  ├─ gen-dev-inventory.mjs 生成 DEVELOPMENT.md 的组件清单
  └─ new-archive.mjs      存档脚手架

assets/fonts/             字体文件（中文分包 + Geist）
assets/img/               版式演示用图（含来源登记）
```

**分层、命名、SSR 规则**见 [`ARCHITECTURE.md`](ARCHITECTURE.md) —— 那份是**随包发布**的
使用方文档，不是维护者指南。

## 在新项目里使用

```bash
npm i ui-standards
npx ui-theme init      # 写配置 + 接线样式入口
npx ui-theme build     # 生成令牌到项目里
```

```ts
import 'ui-standards/styles'   // 一次引入全部基础样式

import { UiModal } from 'ui-standards'
```

完整步骤（含验收清单、换主色、常见问题）见文档站首页「开始使用」。

## 图标

内置 329 个界面图标（Tabler，MIT）与 71 个品牌 logo（Simple Icons，CC0）。
名字有类型提示，选到即用：

```vue
<UiIcon name="search" :size="20" />
<UiIcon name="github" :size="24" brand />
```

完整名字清单见 [`src/icons/manifest.json`](src/icons/manifest.json)
（`icons.ui` / `icons.brand` 两个数组）。

**缺图标时在自己的项目里补，不需要改依赖包：**

```ts
// src/main.ts —— 在应用入口同步调用，不能等接口返回或路由切换后再注册
import { registerIcons } from 'ui-standards'
import { MY_ICONS, MY_BRAND_ICONS } from './icons/my-icons'

registerIcons(MY_ICONS)
registerIcons(MY_BRAND_ICONS, { brand: true })
```

`my-icons.ts` 由文档站的图标选择器导出 —— 两个库合计 10,025 个图标，
可搜索、可分批追加（把上次导出的文件导回去接着挑）。
在规范站打开 `/docs/icon-picker.html`。

手动加一两个也行：从 [tabler.io/icons](https://tabler.io/icons) 复制 SVG 里的
`<path>` 部分，**去掉 `stroke-width` 属性**，然后
`registerIcons({ 'my-icon': '<path d="…"/>' })`。
非 24×24 视框传 `{ body, viewBox }`。

查询自己加了哪些：`listIcons()` / `hasIcon(name)`。
细节见文档站「图标」页第 10 节。

## 版本

唯一来源是 `package.json` 的 `version`。发版内容见 [`CHANGELOG.md`](CHANGELOG.md)。

## 维护约定

**见 [`DEVELOPMENT.md`](DEVELOPMENT.md)。** 这份 README 只做入口，不再复述规则 ——
同一套约束写两处，改一处忘一处就会留下两条互相矛盾的规则。
