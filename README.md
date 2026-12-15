# 青鸾UI框架（Qingluan UI）

**[English](README.en.md)**

一套给 Vue 3 项目的 UI 底座：令牌化的基础样式加组件库，自带图标与自托管中英文字体。
改一处主色配置，色阶、深色方案与对比度判定整套重算。

规范从真实项目沉淀而来。换新项目时只改主色，不改规则。

## 文档站

**在线阅读**：<https://fer-apong.github.io/qingluan-ui/>（GitHub Pages；
右上角可切换中英文）。

本地跑：

```bash
git clone https://gitee.com/D_apong/qingluan-ui.git
cd qingluan-ui && npm install
npm run dev
# → http://127.0.0.1:5189/docs/index.html
```

文档站本身就是这套规范的第一个使用方：排版、组件、深色模式都来自同一套令牌。

## 适合与不适合

先判断要不要用，比装上去再拆便宜。

| 适合 | 不适合 |
|---|---|
| 中英文混排的后台、内容站、官网 | 不用 Vue 的项目（没有 React / 原生 JS 版本） |
| 团队想统一视觉，但不想自己维护一套组件库 | 小程序、画布应用、邮件模板 |
| 换主色就要换掉整套配色，而不是逐个改色值 | 数据表格、富文本、虚拟滚动这类重组件（确实没有） |
| 在意无障碍：标签关联、键盘、焦点由组件接好 | Bootstrap 式的大而全（按真实需要逐个补） |

## 运行环境

| 项 | 要求 |
|---|---|
| 前端框架 | Vue 3.5+（peerDependency，不锁定小版本） |
| 构建工具 | 任意能编译 `.vue` 与 `.ts` 的一套：Vite / Webpack / Rollup |
| Node | ≥ 20.19，只在跑生成器与构建时需要 |
| 浏览器 | Baseline 2024（Chromium 111 / Safari 16.4 / Firefox 121） |
| 后端 | 无关。数据来自 props、静态 JSON、REST 或模板变量都行 |
| SSR | 可用。组件遵守「setup 不碰 window、ID 用 useId、浮层用 Teleport」 |
| 组件文案 | 内置 zh-CN / en 两套；业务文案由你传入 |

## 安装

npm 包不在公共 registry 上，从 git tag 安装（版本可控，升级显式）。
从 git 安装会先跑一次完整构建，首次安装稍慢：

```bash
npm i ui-standards@"git+https://gitee.com/D_apong/qingluan-ui.git#v3.11.10"
npx ui-theme init      # 写主色配置 + 接线样式入口
npx ui-theme build     # 生成令牌到项目里
```

```ts
// main.ts
import 'ui-standards/styles'   // 一次引入全部基础样式

import { UiModal } from 'ui-standards'
```

从零起项目可以直接复制 [`starter/`](starter/)（Vite + Vue 3 + TS 模板，
`npm i` 后 `npm run dev` 就能跑）。内网不能走 npm 时，在仓库根跑
`node scripts/build-package.mjs` 生成整包 zip。

完整接入步骤、验收清单、常见问题，见文档站「开始使用」页。

## 换主色

`npx ui-theme init` 之后改 `ui.config.json` 里的 `primary`，再 `npx ui-theme build`。
生成器算出全套色阶、深色模式取值，以及「压在主色上的字用白还是深」这类对比度判定，
写进项目里的 `tokens.generated.css`。组件代码零改动。

想先试色不落盘：打开文档站「颜色」页输入色值，全站实时重算。

## 里面有什么

- **Foundation CSS**：设计令牌、容器 / 栅格 / 断点、组件样式、行为工具类，
  唯一入口 `index.css`。不提供 `.p-4` 这类视觉工具类。
- **60 个 Vue 组件**：表单控件、浮层（模态 / 抽屉 / 气泡 / 轻提示）、数据表格、
  日历、轮播、树形、分页、步骤条等，附 composables（滚动锁、焦点陷阱、
  点击外部关闭等），全部带类型声明。
- **结构类**：`.container` / `.grid-*` / `.card` / `.btn` / `.img-frame` 这些 HTML
  原语已带好尺寸与多端行为，不用自己再写一遍。完整清单见
  `src/styles/classes.json` 与文档站「类名速查」页。
- **图标**：330 个界面图标（Tabler，MIT）加 71 个品牌 logo（Simple Icons，CC0），
  名字有类型提示。缺的在项目里 `registerIcons()` 补，不改依赖包。
- **中英文字体自托管**：思源黑体按需分包 + Geist 正斜体，没有第三方字体请求。
- **六种整页装配（文档站「区块」栏目）**：表单页 / 登录 / 列表页 / 详情页 /
  后台外壳 / 官网首屏。每块都是真组件演示加完整可复制的单文件代码，命名按模式不按业务。
- **图表**：不内置图表组件。文档站「图表」页给 Apache ECharts 6 的接入步骤、
  与令牌对齐的配色，以及实测坑清单。
- **深色模式**：整套取值由主色推导，不用逐色手调。

## 组件内置文案双语

组件自带文案（分页、日历、上传、空状态等）内置 zh-CN / en 两套，
`setUiLocale("en")` 一处切换全站生效；也可以用 `UiLocaleProvider` 给子树指定语言。
业务文案由你传入，不进语言包。

## 授权

| 资产 | 授权 | 要求 |
|---|---|---|
| 代码 | [MIT](LICENSE) | 保留版权声明 |
| 思源黑体 / Geist | SIL OFL | 可商用、可修改，保留授权文本 |
| 界面图标（Tabler） | MIT | 保留 sprite 顶部的版权注释 |
| 品牌 logo（Simple Icons） | CC0 | 无需署名；商标使用权不随 CC0 授予 |

## 版本

版本号唯一来源是 `package.json`，发布打注解 tag。语义化版本：
组件名、props、事件、具名插槽视为稳定契约，破坏性变更走主版本号。
组件内部的 DOM 结构与类名细节不在契约内。
