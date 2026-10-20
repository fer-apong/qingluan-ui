# 更新日志

格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [1.0.0] - 2026-10-19

首个可用版本。Foundation CSS 与 Vue 3 组件库同时发布。

### 新增

**Foundation（`ui-standards/styles`）**

- 单入口 `index.css`，按固定顺序 `@import` 六层
- `@layer` 显式分层：`reset, tokens, layout, components, utilities, overrides`
- 层叠令牌：`--z-sticky` / `--z-overlay` / `--z-modal` / `--z-toast`
- `--sticky-offset` 吸顶偏移变量
- 行为工具类：`u-sticky` / `u-scroll-x` / `u-overscroll-contain` / `u-no-scroll` / `u-truncate` / `u-sr-only` / `u-fixed`
- 结构组件样式：`page-head` / `site-header` / `site-nav` / `card` / `prose`
- 浮层组件样式：`modal` / `drawer` / `popover` / `dropdown` / `toast`

**Vue 组件（`ui-standards`）**

| 组件 | 说明 |
|---|---|
| `UiModal` | 原生 `<dialog>` + 焦点陷阱 + 滚动锁 + 焦点还原 |
| `UiDrawer` | 侧边抽屉，左/右可配置 |
| `UiPopover` | 基于 `@floating-ui/vue`，支持 `auto` 自动翻转 |
| `UiTabs` | WAI-ARIA Tabs 模式，roving tabindex |
| `UiToast` | 全局队列，最多同时 3 条 |
| `UiCard` | 卡片，可点击时渲染成 `<a>` |
| `UiPageHead` | 页面标题区 |
| `UiSiteHeader` | 产品页头，三种形态 |
| `UiVisuallyHidden` | 仅读屏可见 |

**Composables**

- `useFocusTrap` — 焦点锁在容器内，关闭时还原
- `useDismiss` — 点击外部 / Esc / 焦点离开关闭
- `useScrollLock` — 滚动锁，支持嵌套
- `useSticky` — 吸附状态检测（含 overflow 祖先诊断）
- `useToast` — 轻提示队列

**工程**

- Vite + TypeScript + `vue-tsc`，产出 ESM/CJS + `.d.ts`
- 19 个测试（组件挂载、SSR 渲染、行为逻辑）
- `docs/vite.config.ts`：规范站 MPA 构建
- `starter/`：Vite + Vue 3 + TS 新项目模板
- `ARCHITECTURE.md`：架构约定（两条轴、目录、命名、SSR 规则）

### 变更

- CSS 从 `docs/` 移到 `src/styles/`，与规范站分离
- 字体路径随之调整（102 处）
- 页面引用从 8 条 `<link>` 简化为 3 条
- 规范站页面全部对齐字号阶梯（h1 44 / h2 32 / h3 24）

### 修复

- 等宽字体栈缺中文字体，导致中文回落宋体（实测墨量 2585 vs 思源 3991）
- `td.ok` / `td.no` 选择器从未生效（后代选择器 vs 直接类名）
- 深色模式高亮行首列对比度 3.33:1，改用 `--text-on-tint`
- `.warn` 提示块深色模式浅底浅字
- 深色语义色压高亮表面不足 4.5:1，各提亮一档
- 导航 11 项时断点不够（需 937px，原设 880px）
- 布局页演示工具栏与提示行误通栏
- `colors.html` 残留无选择器的 CSS 规则（Vite 构建时才暴露）

### 已知限制

- 图标包未发布，组件内部内联 SVG
- 字体默认全量包含（4.6 MB），暂无「仅拉丁」轻量包
- 规范站仍为静态 HTML，Vite MPA 已就绪但未逐页迁移

## [1.1.0] - 2026-10-19

图标系统从手绘 sprite 换成专业图标库。

### 新增

**图标资产**

- `src/icons/tabler.svg`：Tabler Icons 精选 329 个界面图标（MIT）
- `src/icons/brands.svg`：Simple Icons 精选 71 个品牌 logo（CC0）
- `src/icons/manifest.json`：图标清单、分类与授权信息
- `scripts/build-icons.mjs`：生成器，支持 `--list` 搜索 / `--add` 追加 / `--full` 全量

**组件**

- `UiIcon`：界面图标与品牌 logo 统一入口，按 `brand` 属性自动切换描边/填充渲染
- `provideIconSprite()` / `useIconSprite()`：应用根注入 sprite 路径，SSR 安全

### 变更

- 移除手绘的 `docs/icons.svg`（41 个图标）
- `UiModal` / `UiDrawer` / `UiToast` 的关闭图标改用 `UiIcon`
- 「图标」页重写为 12 节：来源、发布策略、规格、组件接口、尺寸、两个图标墙、用法、无障碍、扩充流程、授权、业务映射

### 说明

- 精选集 400 个图标，原始 170 KB / gzip 47 KB；全量 10,025 个为 6.9 MB，不发布
- 品牌 logo 与界面图标分两套 sprite：前者 fill 填充、后者 stroke 描边，混在一起会互相破坏
- 运行时不依赖 `api.iconify.design`，全部为本地文件

## [1.2.0] - 2026-10-19

规范站开始用自己的组件，导航从 11 份重复实现收归一处。

### 新增

- `UiProse`：长文本排版容器，带 `narrow` / `full` 宽度开关
- `UiSiteHeader` 新增 `sticky` 属性：单行式时整个页头吸顶
- `docs/src/docs/DocsHeader.vue`：规范站导航，含 11 项链接、当前页高亮、版本号、深浅色开关
- `docs/src/docs/main.ts`：文档外壳入口，只挂载导航，正文保持静态
- `docs/vite.docs.config.ts`：把文档外壳预打包成自包含 bundle

### 变更

- 11 个页面的 60 行静态导航 + 30 行内联脚本，替换为一行挂载点 `<div id="docs-header">`
- `nav.css` 从「整套 .specnav 独立导航」改为「文档站特有的少量补充」
- 导航改用 `site-nav--docs` 变体，与产品导航同一套结构
- 版本号、当前页高亮改为单一数据源（`DocsHeader.vue`）

### 修复

- 挂载点的 div 会成为 sticky 的包含块，导致吸顶完全失效；用 `display: contents` 消除包裹盒
- 预打包未定义 `process.env.NODE_ENV`，浏览器里抛 `process is not defined` 导致整包不执行
- 单行式页头的导航与品牌间距、操作区未右对齐

### 说明

- 文档外壳预打包为 `docs/dist/docs-header.js`（102 KB / gzip 32 KB），不引入 dev server
- 改导航后需跑 `npm run build:docs-header`；开发时用 `npm run watch:docs-header`

## [1.2.1] - 2026-10-19

规范站开发方式改为标准 `npm run dev`。

### 变更

- `npm run dev` 启动 Vite 开发服务器（`http://127.0.0.1:5189/docs/index.html`），改组件、CSS、页面都热更新
- 移除「预打包成自包含 bundle」的方案（`vite.docs.config.ts`、`build:docs-header`、`watch:docs-header`）
- `serve.vbs` / `serve.cjs` 降级为「不装依赖时的备用静态预览」，不再是主路径

### 修复

- Vite 的 `root` 改为仓库根，URL 保持 `/docs/*.html` 不变（此前误设为 `docs/`，路径变成 `/*.html`）
- 显式绑定 `127.0.0.1`，避免 Windows 上 `localhost` 解析到 `::1` 导致 `http://127.0.0.1:5189` 连不上
- 补根地址重定向（`/` → `/docs/index.html`）
- 构建时把 `src/icons` 拷到 `dist-docs/src/icons`，否则生产环境 <use> 引用失效

### 说明

之前选择预打包的理由是「双击就能看」，但代价是改导航必须手动重跑构建。
实际使用中 HMR 的价值远大于免安装，因此改回标准开发流。

## [1.3.0] - 2026-10-19

补齐 P1 内容展示组件。

### 新增

| 组件 | 说明 |
|---|---|
| `UiEmpty` | 空状态：标题 + 说明 + 操作入口 |
| `UiSkeleton` | 骨架屏，支持任意尺寸与圆角档位 |
| `UiBreadcrumb` | 面包屑，`<nav>` + `<ol>` 语义结构 |
| `UiList` | 列表，支持分隔线、图标、右侧元信息、整项可点击 |
| `UiSteps` | 步骤条，已完成/当前/未开始三态 |
| `UiTooltip` | 文字提示，hover + focus 双触发，Esc 关闭 |
| `UiPagination` | 分页，首尾固定 + 当前页 ±1 + 省略号 |

新增样式文件 `components-content.css`，含描述列表 `.desc-list`、
进度条不确定态 `.progress--indeterminate`。

### 修复

- `.toast` 在两处定义冲突（`components.css` 与 `components-overlay.css`），
  后者覆盖前者导致 `__title` / `__desc` 失去样式。合并为一处。
- Toast 在深色模式下是深底配深字（用 `--text-inverse` 会翻转，
  而 `--surface-dark` 不翻转）。改为恒用浅色文字，对比度 13.55:1。
- 面包屑 `<ol>` 默认带序号，需显式清除
- 列表项的 `.list__title` / `.list__desc` 是 `span`，默认 inline
  导致标题与说明挤在一行

## [1.3.1] - 2026-10-19

修复从根地址进入首页时，所有模块卡片链接 404。

### 修复

- 根地址重定向改为真正的 302。之前只改写内部 `req.url`，
  浏览器地址栏仍停在 `/`，页面里的相对链接解析成 `/colors.html`
  而非 `/docs/colors.html`，全部 404。
- 首页「图标」卡片文案过期（仍写 41 个手绘图标），更新为
  Tabler 329 + Simple Icons 71 的说明。
- 首页文件清单移除已删除的 `theme-live.js`。
- 「图标集扩充」一行同样改为新方案。

### 验证

从根地址逐个点击 10 个模块卡片，全部正确跳转到
`/docs/*.html`，新页面导航正常挂载。

## [1.4.0] - 2026-10-19

完成架构文档列出的全部结构变更。

### 变更

**目录**

- `general/` → `docs/`，与 ARCHITECTURE.md 约定一致
- 全部引用同步（22 个文件，含 scripts、serve、README、Vite 配置）

**演示样式外置**

- 11 页共 581 行内联 `<style>` 拆到 `docs/demo/*.css`
- 页面里不再有任何内联样式

**文档结构**

- 新增「组件」页：18 个组件的属性、事件、无障碍要求、6 个 composable、
  7 条开发约定
- 新增「下载」页：整包 / 仅拉丁 / git 依赖三种接入方式
- 新增「快速开始」页：用 `UiProse` 真实渲染，作为组件可用性的活验证
- 首页补充「两条轴」说明（资产轴 / 文档轴）
- 导航从 11 项扩到 14 项

**资产**

- `prose` 拆为独立文件 `src/styles/prose.css`（不再藏在 components 里）
- 新增 `src/styles/latin.css`：不含中文字体的轻量入口（省 4.6 MB）
- 新增 `scripts/build-package.mjs`：产出 `dist-package/` + zip
- `src/vue/index.ts` 顶部声明公共 API 已冻结

### 修复

- 导航 13 项时 1100px 以下开始横向滚动，补中间断点
- `dist-docs/` 构建残留旧目录，`emptyOutDir` 生效后产物结构正确

### 验证

- 14 页 × 5 档宽度 = 70 个组合全部通过
- 生产构建产物单独起服务验证：导航、UiProse、演示样式均正常

## [1.4.2] - 2026-10-20

修正首页卡片的分组与顺序。

### 修复

原「基础」组漏了图标，而且分组本身有混淆：`theme` / `dark` 讲的是颜色体系
的推导与适配，`form` 是可复用组件，两者都不该归进「应用」。

调整为四组，依据是「读这一页时你在解决什么问题」：

| 组 | 页面 | 解决什么 |
|---|---|---|
| 基础 | 颜色 / 布局 / 字体 / 表面 / **图标** | 有哪些刻度和选型，不能改 |
| 体系 | 主题 / 深色 | 颜色体系怎么推导、怎么适配深色 |
| 组件 | 表单 / 组件契约 | 可复用 UI 的类名与组件 API |
| 指南 | 图片 / 实现要点 | 具体场景怎么用，会踩什么坑 |

### 变更

- 首页卡片重排并重新编号（图标 05、主题 06、深色 07、表单 08、组件 09）
- 导航顺序同步，与卡片编号一致
- 「两条轴」说明按新分组重写，并补上分组依据
