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
- `general/vite.config.ts`：规范站 MPA 构建
- `starter/`：Vite + Vue 3 + TS 新项目模板
- `ARCHITECTURE.md`：架构约定（两条轴、目录、命名、SSR 规则）

### 变更

- CSS 从 `general/` 移到 `src/styles/`，与规范站分离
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
