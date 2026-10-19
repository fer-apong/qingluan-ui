# UI Design Standards

一套跨项目复用的 **通用 UI 规范**：从真实项目沉淀而来，换成新项目时只改配置、不改规则。

## 快速开始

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

> 备用方式服务的是静态文件，Vue 部分需要先 `npm run build:docs` 产出 `dist-docs/`，否则导航不会挂载。日常开发请用 `npm run dev`。

- 怎么用：见 [`docs/README.md`](docs/README.md)
- 全部规则速查：见 `docs/index.html` 的「核心决策速查」
- 换主色：改 `src/styles/theme.config.json`，跑 `node docs/build-theme.mjs`

## 仓库结构

```
src/                       ← 新项目会安装/复制的一切
  styles/                  Foundation CSS
    ├─ index.css           唯一入口（按固定顺序 @import 以下六层）
    ├─ base.css            盒模型 + 边距清零 + body 基线
    ├─ fonts.css           中文思源黑体 101 分包
    ├─ fonts-latin.css     英文 Geist
    ├─ tokens.css          设计令牌（手工维护）
    ├─ tokens.generated.css 主色阶（生成器输出，勿手改）
    ├─ layout.css          容器 / 栅格 / 断点 / 节奏
    ├─ components.css      表单与交互组件样式
    ├─ theme.config.json   主色配置（换项目改这里）
    └─ tokens.json         生成产物，供设计工具读取
  vue/                     Vue 3 组件与 composables
  icons/                   图标 sprite（Tabler + Simple Icons）
  types/                   公共类型

docs/                   ← 规范站，不进安装包
  ├─ *.html               14 个规范页
  ├─ docs.css             长文排版（h1–h4 / note / 代码块）
  ├─ nav.css              文档导航外壳
  ├─ icons.svg            图标 sprite（41 个）
  ├─ build-theme.mjs      色阶生成器 + 校验
  ├─ color-core.mjs       色彩数学（生成器与页面共用）
  ├─ check-structure.mjs  HTML 结构校验
  ├─ config-spec.md       后台配置规格
  └─ serve*.{cjs,vbs}     本地预览服务器

assets/fonts/             字体文件（中文 101 分包 + Geist）
assets/img/               版式演示用图（含来源登记）
```

**架构约定见 [`ARCHITECTURE.md`](ARCHITECTURE.md)** —— 目录、命名、分层、JS API、SSR 规则都写在那里。

## 在新项目里使用

```bash
npm i git+ssh://git@gitee.com/D_apong/ui-design-standards.git#v0.1.0
```

```ts
import 'ui-standards/styles'   // 一次引入全部基础样式
```

Vue 组件（阶段 2 起）：

```ts
import { UiModal } from 'ui-standards'
```

## 维护约定

- 文档与生成结果不一致时，以生成器输出为准，并同步修正文档。
- 只改 `src/styles/theme.config.json` 换主色；不要手工编辑 `tokens.generated.css`。
- 改完页面跑一次 `node docs/check-structure.mjs`。
- 新增规范页时，同步更新其余页面的导航与版本号。
- **数值只在 `src/styles` 出现一次**，文档页只引用 token，不要复述具体像素值。

## 版本

规范内容 `v1.0 · 2026-10-19`；npm 包 `0.1.0`（Foundation 可用，Vue 组件未发布）。
早期针对具体项目的版本已移除，其中的通用经验已提炼进「实现要点」页与各规范页。
