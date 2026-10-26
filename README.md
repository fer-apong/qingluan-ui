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
- 换主色：改 `src/styles/theme.config.json`，跑 `node src/theme/build-theme.mjs`

> **接手或开新对话时先读 [`AGENTS.md`](AGENTS.md)。** 它是一份索引：按任务告诉你该读哪一份、
> 不许做什么、改完跑什么，以及当前状态快照。不要通读 CHANGELOG。

## 仓库结构

```
src/                       ← 新项目会安装/复制的一切
  styles/                  Foundation CSS
    ├─ index.css           唯一入口（按层 @import）
    ├─ base.css            盒模型 + 边距清零 + body 基线
    ├─ fonts.css           中文思源黑体 101 分包
    ├─ fonts-latin.css     英文 Geist
    ├─ tokens.css          设计令牌（手工维护）
    ├─ tokens.generated.css 主色阶 + 深色覆盖（生成器输出，勿手改）
    ├─ layout.css          容器 / 栅格 / 断点 / 节奏
    ├─ components.css      表单与交互组件
    ├─ components-overlay.css   浮层组件
    ├─ components-structure.css 结构组件
    ├─ components-content.css   内容展示组件
    ├─ prose.css           长文本排版（独立资产）
    ├─ utilities.css       行为工具类
    ├─ latin.css           仅拉丁轻量入口（不含中文字体）
    ├─ theme.config.json   主色配置（换项目改这里）
    └─ tokens.json         生成产物，供设计工具读取
  vue/                     Vue 3 组件与 composables
  icons/                   图标 sprite（Tabler + Simple Icons）
  types/                   公共类型

docs/                   ← 规范站，不进安装包
  ├─ *.html               16 个页面（15 个在顶部导航，图标选择器单独打开）
  ├─ demo/                每页专属的演示样式
  ├─ src/docs/            Vue 外壳（页头 / 页脚 / 快速开始挂载，site.ts 数据源）
  ├─ docs.css             长文排版（h1–h4 / note / 代码块）
  ├─ nav.css              文档导航补充样式
  ├─ build-theme.mjs      色阶生成器 + 校验
  ├─ color-core.mjs       色彩数学（生成器与页面共用）
  ├─ color-core.browser.js 浏览器版（生成产物）
  ├─ theme-live.js        文档站运行时换色/深浅色
  ├─ check-structure.mjs  HTML 结构校验
  ├─ config-spec.md       后台配置规格
  └─ serve*.{cjs,vbs}     本地预览服务器

scripts/                ← 生成器与校验脚本，不进安装包主体
  ├─ build-*.mjs          类名索引 / 图标数据 / 图标目录 / 发布包
  ├─ check-version.mjs    版本号与 AGENTS.md 状态快照对账
  └─ check-overflow.mjs   窄屏视觉回归（16 页 × 11 档视口，Playwright）

assets/fonts/             字体文件（中文 101 分包 + Geist）
assets/img/               版式演示用图（含来源登记）
```

**架构约定见 [`ARCHITECTURE.md`](ARCHITECTURE.md)** —— 目录、命名、分层、JS API、SSR 规则都写在那里。

## 在新项目里使用

```bash
npm i git+ssh://git@gitee.com/D_apong/ui-design-standards.git#v2.0.0
```

```ts
import 'ui-standards/styles'   // 一次引入全部基础样式
```

Vue 组件：

```ts
import { UiModal } from 'ui-standards'
```

## 维护约定

- 文档与生成结果不一致时，以生成器输出为准，并同步修正文档。
- 只改 `src/styles/theme.config.json` 换主色；不要手工编辑 `tokens.generated.css`。
- 改完页面跑一次 `node docs/check-structure.mjs`。
- 新增规范页时，同步更新其余页面的导航与版本号。
- **数值只在 `src/styles` 出现一次**，文档页只引用 token，不要复述具体像素值。
- **演示与代码必须成对。** 每个布局/组件的可视示例旁边都要给出对应结构，
  类名与演示一致。只有图没有码，读者只能照着截图猜。
- **规范页写「最终结果」，不写改动过程。** 页面上不出现「这一节从某页移来」
  「早期版本如何」「之前改成了什么」这类叙述 —— 它们属于 `CHANGELOG.md`。
  例外只有一种：**错误做法**必须保留，并说明为什么错（那是使用者的避坑信息）。
  正文只陈述规则本身，读者不需要知道规则是怎么演化来的。
- **版本号按「一个主题一个补丁号」走，不按改动次数走。** 同一批未发布的改动
  合并成一个版本；只有打了 tag 的才算发布。改一个页面就升一个 `0.0.1` 会让
  版本号失去信息量 —— changelog 里连续十几个「内容校对」谁也看不出差别。
  升级前先确认：上一个版本有没有打 tag？没有就并进当前版本。

## 版本

规范内容 `v2.0.0 · 2026-10-26`；npm 包 `2.0.0`（Foundation 与 Vue 组件均已发布）。
早期针对具体项目的版本已移除，其中的通用经验已提炼进「实现要点」页与各规范页。
