# 架构约定

这份文档定义本项目的边界、目录、命名和硬约束。**改代码之前先读它；想偏离其中任何一条，先改这份文档并说明理由。**

版本：v1 · 2026-10-19

---

## 1. 定位：有取舍的 Vue 3 组件工具包

| | Bootstrap | 本项目 |
|---|---|---|
| 本质 | 通用组件库 | 有取舍的 Vue 3 组件工具包 |
| 组件来源 | 大而全，覆盖所有常见控件 | 按真实项目需要逐个补，缺什么加什么 |
| 换项目 | 换主题变量 | 换主色，可能换字体/图标 |
| 防错来源 | 类名多、组合灵活 | 约束少而硬，行为由组件接管 |
| 偏离成本 | 低 | 需要改规范并留记录 |

**运行环境：Vue 3 + 构建工具（Vite 等），不绑定后端。**

组件只处理前端结构与交互，数据由使用方以 props 传入 —— 可以写在页面里，
也可以从静态 JSON、REST API、模板变量任何来源取。不提供 Vue 2 或纯 HTML 版本。

**做与不做：**

- **做**：每个组件开箱即用 —— 给数据/属性就出 UI 和交互，用户不碰组件内部结构。
- 不提供视觉工具类（`p-4`、`mt-3`、`text-center`）。间距只能用 4px 刻度和语义别名，开放任意工具类会让刻度和字号阶梯失效。
- 不追求"覆盖所有控件"。加一个组件的前提是真实项目需要它；加了就得配齐属性表、交互说明、可复制示例和"做不到什么"。
- 不兼容 Vue 2（2023-12 EOL），不做无框架版本。

---

## 2. 两条轴：资产轴与文档轴

这两条轴**不要强行对齐**，否则会长期混乱。

### 资产轴（新项目复制/安装什么）

| 层 | 内容 | 是否发布 |
|---|---|---|
| `src/styles/` | **Foundation**：base、tokens、layout、components、fonts | ✓ |
| `src/vue/` | **组件与行为**：Vue 3 组件 + composables | ✓ |
| `assets/fonts/` | 字体文件 | ✓ |
| `docs/` | **规范站**：HTML 页面、文档排版、演示样式、本地服务 | ✗ |

### 文档轴（规范站按什么顺序讲）

| 区 | 内容 |
|---|---|
| **基础** | 选了什么、为什么、硬约束、令牌表 |
| **应用** | 同一套选型在不同场景怎么落地 |
| **组件** | 契约、变体、API、无障碍、演示 |
| **模式** | 页面级组合（页头 + hero + 列表 + 页脚） |
| **参考** | 速查表、z-index 表、字号表 |

> 文档轴里的「应用」**不叫 prose**。`prose` 是资产名（长文本排版 `.prose`），两者同名会长期混淆。

### 防漂移规则

**数值只在 Foundation 出现一次。** 应用页只引用 `var(--token)` 并展示渲染结果，不复述数字。

这条来自真实教训：文档曾写 h1 40px，而规范定义 `--fs-h1: 44px`，两边悄悄分叉，11 个页面全部偏小。

---

## 3. 目录结构

```
/
├─ package.json            本包即发布物（git 依赖安装的就是仓库根）
├─ ARCHITECTURE.md         本文件
├─ README.md               使用入口
│
├─ src/                    ← 发布会带上的一切
│  ├─ styles/              Foundation CSS
│  │  ├─ index.css         唯一入口（@import 其余文件）
│  │  ├─ base.css
│  │  ├─ tokens.css
│  │  ├─ tokens.generated.css   生成产物，勿手改
│  │  ├─ layout.css
│  │  ├─ components.css
│  │  ├─ components-overlay.css
│  │  ├─ components-structure.css
│  │  ├─ components-content.css
│  │  ├─ prose.css
│  │  ├─ utilities.css
│  │  ├─ fonts.css
│  │  ├─ fonts-latin.css
│  │  ├─ latin.css             仅拉丁轻量入口
│  │  ├─ theme.config.json      换主色改这里
│  │  ├─ theme-presets.generated.css 各预置主题的变量块（生成产物）
│  │  └─ tokens.json           生成产物，供设计工具读取
│  ├─ icons/               图标 sprite（构建产物，需提交）
│  ├─ vue/                 Vue 3 组件与 composables
│  └─ types/               公共类型
│
├─ docs/                ← 规范站，不发布
│  ├─ *.html               14 个规范页（首页即「开始使用」）
│  ├─ components/          组件页（由 docs-dev/components/*.md 生成）
│  ├─ demo/                每页专属的演示样式（不含规范样式）
│  ├─ src/docs/            Vue 外壳（侧栏 / 工具条 / 页内目录 + site.ts）
│  ├─ docs.css             文档排版（标题阶梯、提示块、代码块）
│  ├─ nav.css              文档导航补充样式
│  ├─ color-core.browser.js  生成产物（页面实时计算用）
│  ├─ theme-presets.browser.js 生成产物（预置清单）
│  ├─ theme-live.js        文档站的换色/深浅色运行时
│  ├─ build-theme.mjs      色阶生成器
│  ├─ check-structure.mjs  HTML 结构校验
│  ├─ color-core.mjs       色彩数学（生成器与页面共用）
│  ├─ config-spec.md       后台配置规格
│  └─ serve*.{cjs,vbs}     本地预览服务
│
├─ scripts/             ← 生成器与校验，不发布
│  ├─ build-class-index.mjs   从样式表生成类名速查
│  ├─ build-icons.mjs         精选图标 sprite
│  ├─ build-icon-data.mjs     sprite → 组件内置数据
│  ├─ build-icon-catalog.mjs  图标选择器分片
│  ├─ build-package.mjs       发布包 + zip
│  ├─ check-version.mjs       版本号与 AGENTS.md 快照对账
│  └─ check-overflow.mjs      视口回归（逐页逐档，覆盖到容器上限所在的宽档）
│
└─ assets/fonts/           字体（发布）
   ├─ latin/Geist-Variable.woff2          正体，68 KB
   ├─ latin/Geist-Italic-Variable.woff2   真斜体，73 KB（用到斜体时才下载）
   └─ noto-sans-sc/*.woff2  101 个分包
```

**`docs/` 这个名字是历史遗留。** 早期叫 `general/`，v1.4.0 起统一为 `docs/`，与本文档和 Vite 配置一致。

---

## 4. CSS 分层与引入顺序

### 引入顺序（不可调换）

```
base → fonts → fonts-latin → tokens → layout → components
→ docs（仅文档站）→ demo/<page>（仅文档站）
```

`src/styles/index.css` 已经按此顺序 @import 前六个。**正式项目只需引入这一个文件。**

### `@layer` 分层（已引入）

引入 CSS Cascade Layers 后，顺序成为显式声明，不再依赖引入顺序：

```css
@layer reset, tokens, layout, components, utilities, overrides;
```

- `reset` — 盒模型、默认边距
- `tokens` — 变量定义
- `layout` — 容器、栅格、断点
- `components` — 组件
- `utilities` — 行为工具类（见 §6）
- `overrides` — 使用方的覆盖层

**为什么必须做**：已经踩过两次同类问题——`.demo .bar` 的两类选择器把 `.container` 的内边距覆盖成 0；`margin: 0` 把 `.container` 的 `margin-inline: auto` 一起清掉。根本原因是层与层之间没有显式先后，只能靠选择器权重互相博弈。

### 文档站样式的边界

`docs/docs.css` 与 `docs/demo/*.css` **不属于规范**，正式项目不引入。

- `docs.css`：文档排版（h1–h4、`.lead`、`.sub`、`.note`、代码块）
- `demo/*.css`：演示件（色板、栅格可视化、层级示意图）

`prose`（长文本排版）是**独立资产**，与 `docs.css` 不同：它服务于帮助中心、博客、后台说明页，属于发布内容。已落地为 `src/styles/prose.css`。

`prose` 的代码高亮由 `UiProse` 组件负责，并额外导出三个函数（`src/vue/prose/highlight.ts`），
供非组件场景或自己控制时机时使用：

| 导出 | 签名 | 用途 |
|---|---|---|
| `highlightProse` | `(root: ParentNode) => void` | 扫描 `pre > code.language-xxx` 并上色；幂等，已有子元素的跳过 |
| `highlightCode` | `(code: string, lang: string) => string` | 返回带 `tok-*` 类名的 HTML 字符串（内部已转义） |
| `isSupportedLang` | `(lang: string) => boolean` | 语言名是否受支持，决定要不要写 `language-xxx` |

**语言由每块代码自己的 `language-xxx` 类名决定，不是容器属性** —— 一篇文章里通常
同时有 shell、json、ts，容器级属性只能表达其中一种。类名写法与 highlight.js / Prism
一致。支持 html / css / js / ts / shell / json 六种。

---

## 5. 命名约定

### 结构层级

| 名称 | 含义 | 例子 |
|---|---|---|
| `site-header` | 产品级页头：logo + 主导航 + 操作区 | `site-header`, `site-header__inner` |
| `site-footer` | 产品级页脚：品牌区 + 链接栏 + 底栏 | `site-footer`, `site-footer__cols` |
| `site-nav` | 主导航 | `site-nav`, `site-nav__link`, `site-nav--docs` |
| `page-head` | 页面标题区：h1 + 导语 | `page-head`, `page-head__title` |
| `hero` | 大图首屏 | `hero`, `hero__media`, `hero__content` |
| `card` | 内容卡片 | `card`, `card__media`, `card__body` |
| `prose` | 长文本容器 | `prose`, `prose > h2` |

**`site-header` 与 `page-head` 必须分清。** 前者是全站顶部（产品导航），后者是一页的标题区。文档站里现在的 `.head` 指的是后者。

**`site-footer` 与页头的背景规则不同。** 页头用 `--surface-glass` 跟随深浅模式；页脚固定 `--color-ink-800`，因为页脚在两种模式下都该是最深的一层。用 `--surface-dark` 会在深色模式下变成「比页面更亮」的抬升面，层级反过来。

### 修饰符与状态

- 修饰符：`--`（`btn--primary`、`site-nav--docs`）
- 状态：`is-` / `has-`（`is-active`、`is-on`、`is-stuck`）
- 行为工具类：`u-`（`u-sticky`、`u-scroll-x`）
- 文档/演示专用：不得进入 `src/`；命名加页面前缀（`demo__grid`、`scale--theme`）

### 禁止

- 裸的 `on` / `active` / `open`（太容易撞）
- 两个字母以下的类名（`.sw`、`.t`、`.d` 已经撞过一次）
- 组件名与 HTML 元素同形（`.table`、`.input` 只允许作为规范组件本身）

---

## 6. 行为层（吸附 / 滚动 / 固定）

独立成一个可组合的层，**只收行为，不收视觉**。

```html
<header class="site-header u-sticky">…</header>
<div class="tablewrap u-scroll-x">…</div>
```

允许的工具类：

| 类 | 作用 |
|---|---|
| `u-sticky` | 吸顶（含 `--sticky-offset` 支持） |
| `u-fixed` | 仅用于全屏浮层/调试，**不用于页头** |
| `u-scroll-x` | 横向滚动容器 |
| `u-scroll-snap` | 滚动吸附 |
| `u-overscroll-contain` | 阻止滚动穿透 |
| `u-truncate` | 单行省略 |
| `u-sr-only` | 仅读屏可见 |
| `u-no-scroll` | 锁定页面滚动（配合弹层） |

**不接受** `u-p-*` / `u-mt-*` / `u-text-*` 这类视觉工具类。

### 两个已知陷阱

1. **`position: sticky` 在 `overflow: hidden/auto/scroll` 的祖先里会失效。** 行为层附带开发期诊断：检测到失效时在控制台警告，并指出是哪个祖先。
2. **「吸顶后变样式」纯 CSS 做不到**（没有 `:stuck` 选择器），必须用 JS 写 `data-stuck`。所以行为层包含 JS。

---

## 7. JavaScript 与组件

### 技术栈

| 项 | 决定 |
|---|---|
| 框架 | Vue 3，**≥ 3.5.44** |
| 语言 | **TypeScript** |
| API 风格 | `<script setup>` + Composition API |
| 构建 | Vite，产出 ESM + `.d.ts` |
| 定位引擎 | `@floating-ui/vue@2.0.1`（MIT，内部依赖，不对外暴露） |
| 图标 | Tabler Icons（界面，MIT）+ Simple Icons（品牌，CC0）；构建期生成本地 sprite。使用方可用 `registerIcons()` 补充自己的图标 |
| 交付 | git 依赖，版本打 tag |

### 样式不允许 scoped

组件**不使用** `<style scoped>`。所有样式来自 `src/styles/` 的全局 CSS，组件只负责结构、状态和行为。

原因：scoped 会生成不可预测的哈希属性、把样式打散到几十个文件、让使用方无法覆盖。设计系统的类名必须是可预测、可覆盖的。

### SSR 硬规则

| 规则 | 后果 |
|---|---|
| `setup` 顶层不碰 `window` / `document` / `localStorage` | SSR 直接崩 |
| 副作用一律放 `onMounted` | 同上 |
| ID 用 `useId()`（Vue 3.5+） | SSR 水合时 `aria-controls` 错位 |
| 组件内不 import CSS | CSS 被打进 JS，SSR 重复注入/闪烁 |
| 渲染期禁用随机数与当前时间 | 水合不匹配 |
| 浮层用 `Teleport`，目标在挂载后解析 | SSR 期间 `body` 不存在 |
| 深色模式用 `<head>` 内联同步脚本 | 首屏亮→暗闪烁 |

**组件必须框架无关。** 不依赖 Nuxt、不依赖任何 SSR 框架的运行时，需要时再包一层适配。

### JS API 形态

声明式优先，程序化兜底，两者映射同一份配置：

```html
<div data-ui="popover"
     data-placement="auto"
     data-offset="8"
     data-trigger="click">…</div>
```

```ts
const popover = usePopover(referenceEl, floatingEl, {
  placement: 'auto',
  offset: 8,
})
```

- `placement` 取值：`auto | top | bottom | left | right | top-start | top-end | bottom-start | bottom-end | left-start | left-end | right-start | right-end`
- **`auto` 必须是默认值**：按可用空间自动翻转与移位。手写固定方向解决不了「导航贴视口下缘时菜单跑出屏幕」。

### Floating UI 的使用约束

- 只作为内部定位原语，**不暴露 `computePosition` 给使用方**。对外只有组件与 composables。
- 必须预打包为自包含文件，不能让使用方装 npm 依赖。
- 保留 MIT 版权声明。
- 版本：`@floating-ui/vue@2.0.1`（其内部依赖 `@floating-ui/core` / `@floating-ui/dom` 为 1.8.0）；升级需改本文档并跑边界测试。
- 体积（按源码入口计）：`@floating-ui/core` + `@floating-ui/dom` 合计约 **64 KB 原始**；实际打进包里的只有用到的 `offset` / `flip` / `shift` / `size` / `autoUpdate` 与 `useFloating`，由构建工具 tree-shake。
- 它只解决定位；**焦点管理、`aria`、键盘交互、滚动锁仍需自己实现**。

---

## 8. 导航规范

| 变体 | 用途 | 窄屏行为 | 二级菜单 |
|---|---|---|---|
| `site-nav` | 产品主导航 | 收进汉堡抽屉 | 支持 |
| `site-nav--two-row` | 品牌行 + 导航行 | 抽屉 | 支持 |
| `site-nav--three-row` | 工具条 + 品牌行 + 导航行 | 抽屉 | 支持 |
| `site-nav--docs` | 规范站文档目录 | **横向滚动** | 不支持 |

`site-nav--docs` 是**变体**，不是另一套实现：同一结构、同一令牌，只改「窄屏溢出策略」与「无二级菜单」两项。

**阈值记录**：当前 15 项。实测全宽：桌面档（14px / 8·12 内边距）**836px**，紧凑档（12px / 6·7 内边距）**618px**；加上品牌区与操作区，约 **1200px** 以下就必须切紧凑档。改导航后用页面里的 `scrollWidth` 复核。页面增加到 **16 项以上**时，横向滚动会难以使用，届时需重新评估是否引入分组。

---

## 9. 浏览器基线

**Baseline 2024**：Chromium 111+ / Safari 16.4+ / Firefox 121+。

这决定：

- 可用：`@layer`、`:has()`、container queries、`svh`/`dvh`、`color-mix()`、`text-wrap: balance`、`<dialog>`
- **不可依赖**：CSS anchor positioning（Safari 26+ 才支持，Firefox 仍不完整）
- Popover API：可用，但需同时提供 `Floating UI` 兜底定位与焦点管理

---

## 10. 版本与发布

### 单包结构

npm **不支持**从 git 仓库的子目录安装（只有 `#<commit-ish>` / `#semver:<semver>`），所以不能做 workspaces 多包。仓库根就是被安装的包。

```json
"dependencies": {
  "ui-standards": "git+ssh://git@gitee.com/D_apong/ui-design-standards.git#v2.10.4"
}
```

```ts
import 'ui-standards/styles'
import 'ui-standards/styles/tokens.css'
```

### 版本策略

- 语义化版本；发布打 tag（如 `v2.1.0`）
- **一个主题一个补丁号。** 同一批未发布的改动合并成一个版本，不按「改了几次」升。
  只有打了 tag 才算发布；升级前先确认上一个版本有没有 tag
- 破坏性变更：组件 API 改名、令牌改名、移除类
- `tokens.generated.css` 与 `color-core.browser.js` 是生成产物，**改动必须来自配置或生成器**

### 已知代价

- 每次 `npm i` 会重新克隆整个仓库（含 4.6 MB 字体与文档站），仓库随文档变重
- 需要 SSH key；CI 需配置部署密钥

---

## 11. 实施顺序

| 阶段 | 内容 | 验收 |
|---|---|---|
| 0 | 本文档 | 无代码 |
| 1 | 目录拆分：`src/styles` 与 `docs/` 分离 | **像素级零变化** |
| 2 | 工具链骨架：Vite + TS + `vue-tsc`，一个空组件跑通 | ✅ 已完成 |
| 3 | Foundation 补硬约束：`--z-*`、`@layer`、sticky 偏移 | ✅ 已完成 |
| 4 | 行为层：`u-*` + `useSticky` / `useFocusTrap` / `useDismiss` / `useScrollLock` | ✅ 已完成 |
| 5 | P0 组件：Modal、Drawer、Popover、Tooltip、Tabs、Toast、Card、PageHead、SiteHeader、SiteFooter、Prose | ✅ 已完成 |
| 5b | P1 组件：Empty、Skeleton、Breadcrumb、List、Steps、Tooltip、Pagination | ✅ 已完成 |
| 6 | 文档站接入 Vite MPA | ✅ `npm run dev` 开发、`npm run build:docs` 构建；导航已迁 Vue，正文按需迁 |
| 7 | 新项目模板 | ✅ `starter/` 实测可运行 |
| 8 | 发布 tag / changelog / 整包 | ✅ v2.0.0：`scripts/build-package.mjs` 产出 `dist-package/` + zip |

**阶段 2 必须在组件之前。** 如果类型导出或 SSR 打包配置有误，写得越多返工越大。

---

## 12. 待定

| 项 | 需要决定 | 影响 |
|---|---|---|
| ~~图标包是否发布~~ | ✅ 已决定：Tabler（界面，MIT）+ Simple Icons（品牌，CC0），精选 400 个，sprite 进 `src/icons/` | — |
| ~~字体是否默认全带~~ | ✅ 已提供 `styles/latin.css`（不含中文，省 4.6 MB） | — |
| ~~`prose` 是否并入 `components`~~ | ✅ 已拆为独立资产 `src/styles/prose.css` | — |
| ~~组件 API 冻结时机~~ | ✅ v1.3.1 冻结（`src/vue/index.ts` 顶部声明） | — |
