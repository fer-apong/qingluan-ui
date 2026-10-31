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

## [1.4.1] - 2026-10-19

清理结构变更遗留的过期内容。

### 修复

- 删除无引用的旧 `docs/icons.svg`（1.1.0 起已换成 Tabler + Simple Icons）
- `docs/README.md`：图标页描述、41 个手绘图标的残留引用、新增三页的清单
- `download.html`：git 依赖 tag 与版本表补到 v1.4.0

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

## [1.4.3] - 2026-10-22

一次集中校对与补齐：内容纠正、页脚、快速开始重写、图标内置、栅格纵向原语。
本版本之前曾拆成 1.4.3–1.6.1 多个版本号，均已合并到这里 —— 它们从未打 tag 发布，
按「一个页面/一个主题 0.0.1」的约定不应占多个版本。

### 结构

**全站补页脚**

此前 14 个页面到正文结束就直接收尾，规范里写的「ink-800 页脚」从未落地。

- 新增 `UiSiteFooter`：品牌区 + 链接栏（默认插槽）+ 底栏（meta 插槽），
  属性 `tagline` / `copyright` / `home` / `navLabel`；组件总数 18 → 19
- `site-footer` 样式：背景固定 `--color-ink-800`（不用 `--surface-dark`，
  它在深色模式下会变成比页面更亮的抬升面），五栏 → 1023px 三栏 → 767px 五等分
- 14 页统一插入 `<div id="docs-footer">` 挂载点，与页头同一机制
- 新增 `docs/src/docs/site.ts`：导航、页脚分组、版本号合并为单一数据源

**栅格补齐纵向两套**

此前只有横向原语，BI 大屏需要的纵向分区无处可用。

| 类 | 作用 | 对应横向 |
|---|---|---|
| `.grid-rows-12` | 纵向 12 等分容器（需确定高度） | `.grid-12` |
| `.r-1 … .r-12` | 跨行份数 | `.g-1 … .g-12` |
| `.stack` | 纵向容器，等分剩余高度 | `.row` |
| `.stack__item` | 参与等分，`--stack-grow` 给比例 | `.col` |
| `.stack__auto` | 按内容高度，不参与等分 | `.col-auto` |

`.grid-12` 与 `.grid-rows-12` 可同时使用得到 12×12 网格。窄屏下纵向等分
自动失效，回收为按内容高堆叠。

**图标内置**

`UiIcon` 不再依赖使用方调 `provideIconSprite('/node_modules/…')`。
新增 `scripts/build-icon-data.mjs`，从两套 sprite 生成
`src/icons/data.generated.ts`（329 界面 + 71 品牌），组件用 `v-html` 直接渲染。
新增 `registerIcons()` / `hasIcon()` / `getIconMarkup()`，自定义图标写在使用方
源码里，重装依赖不丢。`provideIconSprite` / `useIconSprite` 标记废弃
（保留导出以遵守 v1.3.1 的 API 冻结承诺）。

**生成器支持指定输入输出**

```
node node_modules/ui-standards/docs/build-theme.mjs --config=ui.config.json --out=src/styles
```

配置与产物都可放在使用方项目里，不再写进 `node_modules`；跑完会打印
「下一步该在哪两行引入」。

### 修复

**内容与实现不一致**

- 首页与 `README` 仍是 `v1.0 / 2026-10-12`；生成器校验项统一为
  「20 项（11 浅色 + 9 深色）」；导航宽度按 14 项重算
- `download.html` 整包 4.9 → 4.8 MB、字体 4.4 → 4.6 MB、CSS 16 → 14 个
- `colors.html` 语义色论证仍按旧橙色主色取证（L 0.681 / C 0.179），
  按默认青绿重算（L 0.531 / C 0.088）
- 深色页次要文字对比度 1.87:1 → 实测 3.52:1
- `components.html` 补 `UiPopover.maxHeight`、`UiTooltip.offset`、
  `UiDrawer.restoreFocus`；开发约定补「Teleport 挂载后解析」「渲染期禁用随机数/当前时间」
- `UiEmpty` 默认图标 `file-search` 不在精选集，换成 `list-search`
- 表单页日历按真实月历重排（原日期与星期对不上），字数计数 9/200 → 8/200
- 表单页补控件覆盖清单，已由组件实现的控件不再列为「还没做」

**渲染缺陷**

- 表格高亮行与表头撞色：`tr.hl` 用 `primary-50`、表头用 `neutral-100`，
  明度几乎相同；深色下更是同一个 `ink-700`。拆成两档 ——
  `--surface-tint`（大面积提示块，保持低饱和）与
  `--surface-tint-2`（小面积高亮行，按品牌色相单算），生成器加校验
- 导航「贴边又圆角」：文档导航 `gap: 0` 却保留 8px 圆角，激活项与相邻项
  之间出现凹槽。改直角贴边；分页 4→8px、药丸标签与筛选标签 8→12px
- 窄屏隐藏品牌文字的规则是全局选择器，把页脚品牌名一起藏掉
- 页脚与正文贴边：`margin-top` 被清零，而页面 `section` 只有 margin-top
- 页脚分组标题 12px 小于链接 14px，出现「内容比标题大」的倒挂
- `nav.css` 的 `body > header.site-header` 整组选择器从 1.2.0 改用 Vue 挂载起
  从未生效（组件渲染在 `#docs-header` 内部，不是 body 直接子元素），
  导致页头一直 64px、窄屏品牌文字不收起、手机端品牌名与导航重叠
- `.stack__item` 比例失真：`flex-basis: 0` 在 `border-box` 下基数取
  padding + border，上下内边距让标称 2:1 实际变成 1.58:1（87/55）
- 图标在构建产物里静默消失：`<use href="data:…#id">` 取不到 symbol
  （bbox 恒为 0×0）；sprite 里写死的 `stroke-width="2"` 还压过了 CSS 的 1.5/1.25
- npm 包缺 `dist/`：`.gitignore` 排除且无 `prepare` 脚本，
  `git archive` 验证快照里 `dist/` 为 0 个文件。已加 `"prepare": "npm run build"`
- 生成器与 `tokens.css` 注释的配置路径写成 `docs/theme.config.json`，
  实际是 `src/styles/theme.config.json`

**示例与文案**

- 去掉种子/种植行业残留：`袋` → `件`、`追溯码` → `优惠码`、
  `试验田青/作物绿/丰收红` → 通用色名；图片页「果/叶/根」→「上/中/下」
- 主按钮阴影说明改用 `rgb(var(--color-action-rgb) / 0.16)`
- 删除「不是 docs/theme.config.json，那个路径不存在」这类无信息量的表述

**布局页：常用布局补代码、页面头部迁到组件页**

- 「常用布局」8 个示例全部补上可复制的结构代码，类名与演示一致
- 「09 页面头部」移到「组件」页，改为「08 页面骨架：页头 + 页脚」，
  与 `UiSiteHeader` / `UiSiteFooter` 的属性契约放在一起
- 修正 `.col-auto` 示例：按钮未包 `.col-auto` 却配了「要包一层」的注释，
  示例自身的说明也引用了未出现的 `.row--fit`
- **新增 `.col-grow-1 … .col-grow-12`**：此前比例系数只能写行内
  `style="--col-grow:2"`，是全站唯一必须用行内样式的布局写法，在启用 CSP
  （`style-src` 不含 `unsafe-inline`）的项目里会被直接拦截。现在改为类，
  CSS 变量保留给 >12 或运行时计算的值
- **「任意比例」独立成节**（布局页第 05 节），不再埋在 ② 里。12 栅格每格 8.33%，
  客户要 30:70 时只能取 33:67 或 25:75，缩一格就跳 8 个点 —— 这正是系数原语的价值。
  新节讲清五件事：
  - **怎么理解**：容器不预设列数，子项按系数直接切，没有「第几列」也没有「等分」中间步骤
  - **实际用例**：客户要 30:70，对比栅格的 33:67 / 25:75
  - **与 12 栅格的差异**：列数、粒度、跨行、偏移、响应式七个维度对照
  - **什么比例该用哪个**：化简后各项之和能否整除 12
  - **系数大于 12**：先约分，约不动才写变量
  原 4:7:1 示例已移除（4+7+1=12，本就是栅格整数份，证明不了必要性）
- 比例演示的内边距移到内层 —— 加在 `.col` 上会让 3:7 实测变成 31:69，
  正是本节记录的「左右内边距改变实际比例」那条限制
- **删除 `.row--fit`**：它与 `.col` 的默认值完全相同（`flex: 1 1 0`），
  唯一差别是强制忽略 `--col-grow` —— 而不设变量本来就不受影响。
  原注释「一侧按内容、一侧吃掉剩余」也与选择器不符（它只改 `.col`）。
  无不可替代的用途，已从 `layout.css` 移除
- 维护约定新增两条：演示与代码必须成对；规范页写最终结果、不写改动过程

**字体页：按「演示与代码成对」规则过了一遍**

- **修正事实错误**：原文说两个字体都是「wght 100–900」，但 `fonts.css` 里思源
  是 `font-weight: 400 700`，只有 Geist 是 100–900
- **解决 425 与「四档」的矛盾**：第 02 节用 425 做中英等粗补偿，第 06 节却说
  「只用四档」，读起来自相矛盾。现在明确 425 不属于层级档位、只做光学补偿，
  并给出实现代码
- **实测数据过期**：本页实际加载 19 个中文分包、1123 KB，原文写 14 个 / 880 KB。
  已按实测更新，并说明「字体栈对照」那一组数字为何不同（固定文字 vs 本页全文）
- `fonts.css` 单独引入与「只引 index.css」冲突，改为引 `index.css`
- 引用不存在的「本页上方那组示例」→ 改为准确的「本节开头的选字演示」
- 03 / 04 / 05 / 06 / 07 节补代码 —— 全部是 **HTML 用法**，不是 CSS 定义：
  页面怎么引入、元素用哪个标签或类，而不是 `@font-face` 与 `font-size` 怎么写。
  11 个代码块中 9 个为 HTML；保留的两处是苹方排序的正反对比（避坑信息）
  与量字体度量的控制台脚本
- 去掉「旧栈 / 修正后 / 最刺眼的一处」这类改动叙述
- 示例文案里的「14 个」与分包数撞车，改为「12 项」

**表面页：按「演示与代码成对」规则过了一遍**

- **过期色值**：`--surface-dark` 仍写 `#202525`，实际是 `#1C3231`
- **错误尺寸**：按钮「内边距 10/18」、输入框「内边距 11/13」与实现不符 ——
  实际是 `padding: 0 16`（按钮）与 `0 12`（输入框），高度 40
- **缺一档间距**：演示只列了 12 档，token 有 13 档，补上 `--space-14 · 56`
- **深色模式取值未说明**：边框表给的是浅色值，深色下前三档被覆盖成半透明白。
  已补说明并指向「深色」页
- 01 边框 / 02 圆角 / 03 阴影 / 04 间距 / 05 配方全部补**HTML 用法**示例
  （不是 CSS 变量定义）—— 每个代码块列出可直接照抄的结构与现成类名，
  33 个类名逐一核对过，全部在样式表中存在
- 02 圆角的八档演示从「一行一个」改为一行八格：高度从约 750px 降到 122px，
  且八档横向并排才看得出递进差别。`--radius-full` 用扁长条呈现，
  否则 999px 在正方形里就是个圆，与 16px 无法区分
- 去掉「实测踩过的两处」「已改为直角 / 已提到 8px」这类改动交代，
  改为陈述规则与易错点
- 「发丝线」那段自我解释（浏览器缩放导致读数 0.8px）改为直接给结论

**新增字重 token 与行内文字层**

- `--fw-regular/medium/semibold/bold`（400/500/600/700），发布资产里 46 处裸数字
  全部改为引用 token
- `src/styles/text.css`（新，随 `index.css` 与 `latin.css` 引入）：
  - 接管四个语义标签的浏览器默认：`<strong>` 700→600、`<em>` 斜体→不倾斜、
    `<small>` 0.833em→12px、`<mark>` 黄底→品牌浅底
  - 新增 `.text-strong` / `.text-em` / `.text-mark` / `.text-larger` / `.text-mono`
  - `.text-larger` 强制 `line-height: 1` —— 行内放大不压行高时，行盒按字号撑开
    （实测 44px 会让 28px 的行变成 105px）
  - 不提供 `.text-h1` 这类按尺寸命名的类：会鼓励用 div 冒充标题，丢失语义

**字号体系：每档都给出写法**

- 「字体」页 06 节的 10 个字号档全部改成四列（token / 示例 / 用在哪 / 怎么写），
  10/10 有对应写法
- 补「display 这档具体怎么写」：结构 + 样式两段代码，并说明大字号必须
  配 `--lh-display`（1.15）与 `letter-spacing: -0.02em`
- 补「一行里强调几个字」「语义标签已接管默认样式」两节

**全站演示与代码对应性审计（14 页）**

按子代理审计结果逐项修复：

- `components.html`：三层式页头演示的 `.shell` 样式从未加载（只引了空的
  `demo/components.css`），演示实际是坏的 —— 已引入 `demo/layout.css`
- `surfaces.html` / `colors.html` / `theme.html`：徽章与胶囊演示用了未发布的
  `.badge` / `.tagline` / `.pill`，读者复制后无样式 —— 全部改用 `.tag` / `.tag--brand`
  / `.btn--pill`
- `form.html`：28 个演示、0 个代码块 —— 补 15 个 HTML 结构示例，覆盖表单结构、
  输入框、文本域、下拉、复选、开关、按钮、按钮组、标签页、日期、级联、反馈、
  上传、步进器、滑块
- `form.html` 的 `.dp*`（日历）、`.casc*`（级联）、`.pop*`（下拉面板）只存在于演示样式，
  已在对应位置明确标注「不随包发布」并给出替代方案（原生 `input[type=date]`、
  三个原生 select、`UiPopover` 组件）
- `images.html`：焦点三态、降级三态、hero 结构补齐；`.hero` 明确为项目自定义
  容器而非发布类
- `icons.html`：五档尺寸补齐代码；sprite 路径由不存在的 `/icons/` 改为 `/src/icons/`
- `layout.html`：`.r-start-*` / `.g-start-*` 清单改为实际存在的六档（1/2/3/4/7/9）；
  `.grid-*` 预设的交叉引用从「见第 06 节」改为指向选型速查表
- `dark.html`：补防闪烁脚本、`setMode()`、`prefers-color-scheme` 监听的完整代码
- `patterns.html`：补 z-index 四档、横向溢出正反例、玻璃不透明度三处代码
- 全站代码块类名逐一比对样式表：除文档里作为「不提供」示例的 `.text-h1` 外，
  无缺失

**字体页：把「只有代码」的段落补上实物**

- 「一行里强调几个字」只有代码块和表格、没有渲染结果 —— 补实际段落，
  三句话依次用到 `.text-strong` / `.text-mark` / `.text-em` / `.text-larger` /
  `.text-mono`，与下方代码逐句对应
- 「语义标签已接管默认样式」同样只有表格 —— 补 `<strong>` / `<em>` /
  `<small>` / `<mark>` 原样写、不加类的渲染结果
- 「display 这档具体怎么写」只有两段代码 —— 补首屏主视觉的实际渲染，
  实测 56px / 行高 64.4 / 字距 -1.12px / 按钮 48px
- 「等宽栈必须显式带上中文字体」只有文字论证 —— 补同字号对照：
  `monospace` 与 `--font-mono` 各渲染一次，汉字分别落到宋体与黑体
- 「为什么不把中文声明为 100–900」只有墨量数字 —— 补五档同字号渲染，
  现场看到 200≡400、900≡700（canvas 实测墨量 4451/4451、6506/6506）
- `docs/demo/typography.css`：演示块不再给 `p` 写死字号行高 ——
  演示样式未进 `@layer`，写了会压过 `.page-head__lead`（18px 被压成 16px），
  演示与代码不符
- display 的示例代码补手机档：只写 56px 时，390px 屏上一行只放得下 6 个字；
  演示同步加 `@media (max-width: 767px) { font-size: var(--fs-h1) }`，
  实测 390px 下 44px / 行高 52.8，桌面 56px / 64.4

**删掉「参考站实测对照」，清理原项目残留**

「表面」页第 06 节整节删除。它比的是瑞克斯旺（种子公司）与 Firecrawl
两家的实测数据 —— 前者与通用 UI 规范毫无关系，是原项目遗留；
把第三方站点的量测值写进可复用规范也不成立：这些数值不是规范的依据，
只是当年选型时看过的材料。

同一批表述还散在 6 个页面和 2 个样式文件里，一并清掉，
把「因为别人这么做」换成「因为这个原因」：

| 位置 | 原文 | 现在 |
|---|---|---|
| `surfaces.html` 开头 | 两个参考站的共同做法是极度克制 | 本规范的取值原则是极度克制 |
| `surfaces.html` 02 圆角 | 两个参考站不约而同都用 16px | 足够圆润，又不至于失去矩形感 |
| `surfaces.html` 03 阴影 | 这是从参考站扒到的做法 | 直接给理由，不提来源 |
| `index.html` 速查表 | 两个参考站不约而同都用 16px | 每档对应一层控件 |
| `layout.html` 容器一节 | 为什么最小宽度是 1280，不是英文参考站的 1112 | 为什么最小宽度是 1280；对照表删掉参考站一列，改为「本规范 / 为什么是这个值」 |
| `images.html` 4 处 | 参考站实测：品类图 15 处全是 164×164 等 | 只留结论（方形对各类主体都友好），删掉采样数字 |
| `form.html` 开关 | 尺寸对齐 Firecrawl 实测 | 直接给尺寸与理由 |
| `dark.html` 判据表 | 参考站 / 同行业头部 | 同行现状 / 同类产品 |
| `typography.html` 05 | 最接近我们参考的网站（Firecrawl）所用字体 | 以 Suisse Int'l 为度量基准，不绑定具体站点 |
| `tokens.css` 4 处、`components.css` 1 处 | 手法来自 Firecrawl 实测 / 两个参考站实测 | 直接陈述取值与手法 |

表面页章节号顺延：原 07「为什么没有视觉工具类」改为 06，
`colors.html` 里的交叉引用同步更新。

**统一「表面写法」：不再用行内 style 表达外观**

文档里的代码块此前大量用 `style="background:var(--surface-dark);…"` 展示表面，
与「不提供视觉工具类、样式固化在元素里」的立场自相矛盾 —— 读者照着抄就会写出
一堆行内样式，在启用 CSP 的项目里还会被直接拦截。本轮统一为
「类名 + 样式表定义」两段式。

新增发布组件（`components-structure.css`）：

- `.dark-panel` + `__title` / `__text`：局部深色区块。背景 `--surface-dark`、
  描边 `--ring-dark`、圆角 `--radius-card`、内边距 `--space-6`；
  文字压到 `neutral-100/300`，对比度 7.6–12.3:1
- `.tint-box` + `__title` / `__text`：浅底高亮块。背景 `--surface-tint`、
  文字 `--text-on-tint` 由生成器保证配对

新增布局与行为类：

- `.row--center`：一行里高度不同的项垂直居中（表单日期区间用）
- `.stack-grow-1 … 12`：纵向比例，对应横向的 `.col-grow-*`
- `.input-wrap--chips` / `--select` / `--clear`：多选标签容器、带箭头的下拉、
  带清除按钮的输入框
- `.skeleton--media` / `--line` / `--line-sm` / `--line-xs`：骨架屏基础形状
- `.field__hint--success`：成功态提示
- `.link-brand`：品牌色链接（`text.css`），产品页的裸 `<a>` 也有颜色了
- `.progress` 改为读 `--pct`，`.range2__fill` 改为读 `--range-from/to`，
  `.range2` 的 `z-index` 收进样式表 —— 页面只传变量，不写样式属性

文档改动：

- `surfaces.html` 01 / 02 / 05：边框、圆角、深色面三段改为类名写法，
  并补「为什么没有视觉工具类」第 07 节（Bootstrap 式写法对照表、
  三条不提供的理由、判断标准「说的是它是什么，还是它长什么样」）
- `colors.html` 02 / 04 / 05 / 06：主色阶、表面、文字色、语义色四段同上；
  演示从 `.tintcard` / `.dark` 换成发布组件 `.tint-box` / `.dark-panel`
- `dark.html` 07：按钮文字翻转改为 `.solid-brand` 类 + 反例类
- `patterns.html` 04：横向溢出正反例改为 `.chips` / `.ovf--wrong`
- `layout.html` 07 / 04：固定高度从行内 `height` 改为 `.board` / `.fill-parent` /
  `.board--screen`；`--stack-grow:2` 改为 `.stack-grow-2`
- `form.html`：日期区间、多选、下拉、清除、骨架屏、进度条、滑块全部改为类
- `typography.html`：自建区块示例改为「类名 + 一行样式定义」
- 剩余 5 处行内 `style` 均为运行时值（`--pct` / `--slider-pct` /
  `--range-from` / `--col-grow`）或刻意的反例（`font-weight:200/900`）

**字重章节改为「真实控件」**

第 07 节原先给每档字重硬配一段代码，把「一个元素」当成了「一个类」——
字重并没有独立类，一档字重要落到好几个元素上，写成标签清单反而看不清对应关系。

- 上方四档示例恢复为纯视觉对比（去掉右侧代码列），只讲粗细本身
- 新增「四档字重分别落在哪些控件上」：每行放**真实控件**而不是加字重的假文字 ——
  400 用正文段落 / `.input` / 真实 `<table>` 的 `td`，500 用 `.btn` / `.tag` /
  `.field__label` / `.tabs__tab`，600 用 `<h3>` 标题 / `.card__title` / `<strong>`，
  700 用 `.file__icon` / `.field__error` / `.img-credit`
- 700 那三处粗的其实是 `::before` 里 10px 的单字（后面正文仍是 400），
  逐项加了说明，避免看着像是整句加粗
- **修正事实错误**：`<th>` 实际是 600，原文和表格都写成 500；
  700 也不是「没有组件用」—— `.file__icon`、`.field__error::before`、
  `.img-credit::before` 都在用，只是限于小徽标
- 表格补全承担各档字重的元素清单，并写明「自己写只在全新区块时才需要」

**第二轮审计（剩余缺口）**

- `icons.html`：副标题承诺「点名字复制 `name` 值」，但墙上的脚本只写了
  `title`，从未绑定点击 —— 已实现点击复制（整格为 `<button>`，可 Tab 聚焦，
  成功时图标与名字变绿并显示「已复制」，1.2s 后复原）；
  `navigator.clipboard` 不可用时退回临时 `textarea`
- `icons.html` 的 12 类计数相加是 333，而实际图标 329 —— `layout-rows`、
  `printer`、`circle-check`、`circle-x` 跨两类重复。已按主用途归到一类，
  并在 `build-icons.mjs` 加重复检查（重复即构建失败），现在 12 类相加 = 329
- `surfaces.html` 05：深色面与空状态演示用 `.darkcard` / `.dashbox`，代码块却写
  `.site-footer` / `.empty`，两边对不上。演示改用 `--surface-dark` + `--ring-dark`
  与真实的 `.empty`，并删掉这两个演示专用类
- `colors.html` 07：品牌暗面演示用未发布的 `.dark`，代码里没有对应写法 ——
  改为 `--surface-dark`，代码块补完整结构（背景 / 标题 / 正文 / 按钮）
- `colors.html` 02 / 04 / 05 / 06：主色阶、中性色阶、文字色、语义色四节都只有色板，
  没有「怎么写」。各补一段可照抄的 HTML：
  02 用语义 token 表达用途（`--text-brand` / `--border-brand` / `.tag--brand`）、
  04 表面按层级取 `--surface-page` / `--surface-subtle` / `--surface-card` /
  `--surface-dark`、05 四级文字 token 与反白写法、
  06 `.tag--success/warning/error` 与 `.note--warn`
- `colors.html` 01：试色之后没有落地步骤，补 `theme.config.json` 改哪一行、
  生成器怎么跑、哪些 token 由它算出来
- `docs/demo/colors.css`：删除 `--p-*` / `--n-*` / `--ink-*` 三组短别名与
  未被引用的 `.badge` / `.pill`，演示直接用 tokens.css 的变量名；
  深色面改与代码块同源（`--surface-dark` + `--color-neutral-100/300`）
- `layout.html` 07：四档断点只有表格、没有代码。补「用现成断点类」与
  「自己写媒体查询」两段，并写明 `@media` 条件里不能用 `var()`
- `layout.html` 09：五根节奏条里有两根写的是值域（16–24 / 20–24），落不到 token。
  改为三根与 `--space-section*` 一一对应，区块内部间距另用表格给出准确 token
  （`--space-card` 24、`--space-4` 16、标题前 40/32/24）
- `images.html` 05：五种格式没有代码。补 `<picture>` + AVIF/WebP/JPEG 三级降级、
  单格式 WebP、SVG 引用三段
- `dark.html` 07：按钮文字翻转只有两个色块、没有代码。补 `--action-primary` +
  `--text-on-primary` 配对写法与写死 `#fff` 的反例
- `patterns.html` 09：「吸顶时用过渡不用 display」只有文字。补宽度 + 透明度
  过渡的完整写法，含 `prefers-reduced-motion` 降级

**新增「类名速查」页：全量类名清单**

基础页此前都是抽样演示 —— 读者看得到 `.card`、`.btn`，但不知道一共还有哪些类、
某个类叫什么、某个效果该写哪个类。补一份全量清单。

关键在于**不能手写**：手写的速查表会在某次改样式后失真，而失真的速查表比没有更糟
（读者照着写类名，结果没效果）。所以做成从样式表生成的：

- `scripts/build-class-index.mjs` 解析 `src/styles` 下 9 个发布样式表，
  按 `====` 大分节分组，输出 `docs/classes.json` 与 `docs/classes.html` 的表格
- 每个类给出四项：类名、样式表里该类上方的注释 + 演示页里的简化片段、
  在哪几个页面有真实渲染、文件名与行号
- 「有演示」的判定只算 `<pre>` 之外的真实渲染，并额外扫描
  `src/vue/components/*.vue`，把页头、页脚这类由 Vue 渲染的类也算作已演示
- `npm run check` 现在会跑 `--check`，样式表改了而速查表没重新生成会直接报错

覆盖度从 0 提到 **268 / 360**。剩下 92 个未演示的，绝大多数是连续档位
（`.g-1`…`.g-12`、`.r-*`、`.stack-grow-*`、`.col-grow-*`），
页面只列常用几档，按规律类推即可；其余在「未演示」行里注明了用途。

**注释拼行缺标点**

速查表的说明来自样式表注释，生成器把多行拼成一行。原先一律用空格连接，
「…col-grow-5」和下一行「等分不需要这些类」就拼成了
「…col-grow-5 等分不需要这些类」，读起来像漏了句号。

根因在源注释本身少了个句号（`layout.css` 里 `.col-grow-*` 那段），已补上；
同时把生成器的拼接规则改为按行尾判断：行尾是中文就直接接下一行，
是拉丁字符或代码符号才补空格 —— 否则「而且」和「启用」之间会被插入空格。

**类名速查表的三处显示问题**

- 说明列被硬截断在 72 字，长注释停在「而且这」这种地方。改为整段保留、
  由 CSS 换行 —— 注释是写给下一个读代码的人的，截断等于把信息毁掉
- 类名列设了 `white-space: nowrap` 而表格是自动布局，说明列里的长 token
  （`.col-grow-2 .col-grow-3`）把整列撑开，视觉上文字压到相邻格上。
  改为 `table-layout: fixed` + `th` 定宽（180 / 150 / 170），
  说明列加 `overflow-wrap: anywhere`
- 连续几行共用同一段注释时（`.col-grow-1` 到 `.col-grow-12` 共 11 行），
  重复的说明改为「同上」，但仍保留在 `data-note` 里，搜索照样命中

**新增「图标选择器」：从 10,025 个图标里挑，导出成项目自己的文件**

精选集 400 个之外要加图标，此前只能靠 `--list` 搜名字、手工抄 `<path>`。
补一个可视化选择器：搜索 → 点选 → 导出 `my-icons.ts`，放进项目 `src/icons/`
后 `registerIcons()` 一次即可。**导出的是你自己的源码文件，重装依赖、升级版本都不丢**。

- `docs/icon-picker.html`：按需分片加载。名字索引（143 KB）一次拉完用于搜索，
  点开哪一片才拉哪一片的内容；「加载更多」每次追加 240 个
- 选中项存 localStorage，刷新、切库往返都保持；底部清单可逐个移除
- 导出按界面 / 品牌分两组，品牌那组走 `{ brand: true }` 注册
- `scripts/build-icon-catalog.mjs`：从 `@iconify-json/*` 生成 `docs/icon-data/`
  - **按字节预算切片而不是按个数** —— Tabler 平均每条 286 字节、
    Simple Icons 是 1,237 字节，按固定 400 个切会让品牌片达到 481 KB。
    改为每片 120 KB 预算后，两套都稳定在 120 KB（gzip 22 / 49 KB）
  - 生成时剥掉路径上的 `stroke-width`，与 `build-icon-data.mjs` 保持一致，
    否则选择器里看到的粗细和实际用起来不一样
- `icon-data/` 不进版本库（58 个文件 6.6 MB，纯构建产物）；
  `npm run dev` / `build:docs` 前自动生成

**图标页第 10 节重写为「添加图标」**

原第 02 节里的三行命令删掉，改为跳转链接；第 10 节成为唯一入口，
开头先给判断表（只给本项目用 / 进图标库共享），两种情况各自的代码写在哪、
重装依赖会不会丢，一目了然。

顺带修正一处会误导人的说法：原文写「`--add` 追加后提交产物」，
但 `--add` 只是本次生成的临时参数，下次不带就没了。要长期保留必须写进
`UI_ICONS` 列表。现在按四步写清，并说明「只跑 `build-icons.mjs` 不够，
还要跑 `build-icon-data.mjs`」。

**图标组件属性表重写**

六个属性原来只有一行短语，`strokeWidth` 只写「仅界面图标生效」——
读者不知道它是什么、单位是什么、什么时候该改。现在逐项说明：

- `name` / `size`：写错不报错的行为、传五档之外的值的实际结果
- `brand` / `filled`：两者都涉及「描边 vs 填充」，讲清为什么必须显式声明，
  以及给普通线性图标加 `filled` 会变成黑块
- `label`：只在图标独立承担含义时传，旁边有文字时必须留空，否则念两遍
- `strokeWidth`：单位是 24×24 坐标系而非屏幕像素（1.5 在 20px 显示时约 1.25
  屏幕像素），所以 `.icon--48` 内置降到 1.25；一般不要传

删掉「为什么不走 `<use>` + 外部 sprite」整段，只保留其中防误用的一条：
纯 HTML 写法在 `file://` 下会全部空白。这条挪到第 08 节。

**修深色模式下「浅底浅字」的选中态**

图标选择器的选中格用了 `--color-primary-50` 做底色。它是**固定色阶**，
深色模式下不会翻转（仍是浅薄荷 `#bae5e2`），而图标与名字取的是
`--text-brand` / `--text-heading` 这类会翻转的 token —— 结果就是浅底配浅字，
选中效果几乎看不见。

改用成对的语义 token `--surface-tint-2` + `--text-on-tint`，由生成器保证
两种模式的对比度：浅色 4.93:1、深色 8.83:1。

同一批问题还散在另外四处，一并修掉：

| 位置 | 原值 | 现值 |
|---|---|---|
| 表单页下拉选中项 | `primary-50` / `primary-900` | `--surface-tint-2` / `--text-on-tint` |
| 表单页级联选中项 | `primary-50` / `primary-900` | 同上 |
| 表单页日期区间中段 | `primary-100` / `primary-900` | 同上 |
| 表单页勾选框 | 写死 `#fff` | `--text-on-primary` |
| 图片页比例示意框 | `primary-50` + `primary-400` 边 | `--surface-tint-2` + `--border-brand` |
| 字体页中文对比卡 | `primary-100` / `primary-900` | `--surface-tint-2` / `--text-on-tint` |
| 字体页拉丁 / 数字卡 | `neutral-200` / `neutral-900` | `--surface-subtle` / `--text-heading` |

实测（`data-theme` 强制两种模式）：表单选中项 4.93 / 8.83，日期区间
5.03 / 5.64，字体页三卡 4.93–18.0 / 7.56–8.83，全部达标。

**为什么固定色阶不能做底**：`--color-primary-*` 是色阶本身，只在一个模式下
有意义；凡是要承载文字的地方，底色与文字必须成对取自语义层
（`--surface-tint*` / `--text-on-tint`），才能跟着模式一起翻转。

**图标选择器改为新窗口打开**

图标页的入口链接加了 `target="_blank" rel="noopener"`，
正文也写明「会在新窗口打开」—— 挑图标时多半要对照旁边那页的写法，
跳走再返回会丢掉浏览位置。

**清掉两处「改动记录」式表述**

`provideIconSprite` / `useIconSprite` 的废弃说明出现在图标页与组件页，
写的是「保留导出仅为兼容旧代码」—— 这是在向读者交代我们的处理过程，
不是使用信息。按「使用文档只写最终结果」的约定一并删除
（导出仍在 `src/vue/index.ts` 里，调用不报错，只是文档不再提）。

**两个索引生成器的 `--check` 修复**

`build-class-index.mjs` 与 `build-icon-catalog.mjs` 的产物里都写了生成日期，
导致 `--check` 每到第二天就报「不同步」而内容其实没变。已去掉日期字段。

**组件页补静态结构演示**

此前 Modal / Drawer / Popover / Breadcrumb / List / Steps 六组只有属性表格，
没有可看的结构。现在各补一段能直接渲染的静态示例（`<dialog>` 上写死 `open`），
配对应的代码块，类名与真实组件完全一致：

- 浮层：Modal（head / body / foot）、Drawer（右侧）、Popover（含 `--plain`）、
  Dropdown（含 `--danger` 与分隔线）
- 内容：Breadcrumb、List（含图标 / 说明 / 元信息 / 可点击项）、Steps（三种状态）、
  描述列表

**表面页补状态标签**

徽章演示从两种（品牌 / 中性）扩到五种，补上 `.tag--success` / `--warning` / `--error`。


### 文档重写

**「快速开始」整页重写**，每节写清「在哪个目录、敲什么命令、看到什么算成功」：
判断表 → 两个目录树对照 → 三种取代码方式 → 启动文档站 → 接入（样式 / 样式+组件
两条路各自四步）→ 换主色五步 → 组件速览与扩充图标 → 五项验收 → 常见问题 →
三块活验证（UiProse 长文、17 个图标、组件样例）。

**「布局」页第 04 节重写**为「栅格系统：四类」：四类总览表 → ① 横向 12 栏 →
② 横向任意等分 → ③ 纵向 12 行 → ④ 纵向任意等分 → 混用规则（嵌套合法 /
同层静默失效）→ 二维 12×12 大屏示例 → 选型速查。并说明为何叫 `rows` 不叫
`column`（CSS 的 `columns` 是横向，与中文直觉相反）。

**新增两条硬约束**

- 「表面」页与「实现要点」页：相邻色块要么直角贴边、要么间距 ≥ 圆角半径
- 「组件」页：`site-footer` 背景为何固定 ink-800 而非语义表面

### 变更

- `tokens.css` 补 `color-scheme` 三条规则；触摸设备下输入框与按钮补到 44px
- 首页卡片增加四组可见的分组标题
- 构建产物：`dist/ui-standards.js` 264 KB → 205 KB（gzip 63 → 59 KB），无 data URI

### 修复（窄屏与一致性）

**窄屏横向溢出**

- `form.html` 320px 下整页宽 404px：分页条 9 项不换行；多选下拉演示用行内
  `max-width:280px` 压掉了样式表的 `max-width:100%`；演示网格 `minmax(266px,1fr)`
  在 305px 内容宽里仍按 266px 排。三处一并修掉，分页条改为 `flex-wrap: wrap`
- `index.html` 320px 下 324px：卡片网格 `minmax(300px,1fr)` 同样高于可用宽。
  全部 `auto-fit` 网格的固定下限改为 `minmax(min(Npx, 100%), 1fr)`
- 首页卡片、演示块的 26px / 20px 等刻度外间距改为 `--space-*`

**导航断点**

- 15 项导航实测：桌面档全宽 836px，1101–1199px 区间桌面档已溢出、
  紧凑档还没接管，导航白白滚动。断点从 1100 收到 1200，并合并
  980px 那档「屏幕越窄内边距越大」的反向设置

**文档结构**

- `docs/config-spec.md` 第 6.4 节后有一段残缺表格（只有 `---|---|` 分隔行，
  没有表头与开头），补成完整的 6.5 节
- 页面数量口径统一：导航 15 项（`index` 起 15 页），`docs/*.html` 16 页
  （另含单独打开的 `icon-picker.html`）。README / ARCHITECTURE / 快速开始 /
  main.ts / vite.config / nav.css / patterns 同步
- 93 处 `<h3 style="margin-top:Npx">` 覆盖删除，交回 `docs.css` 的 `--space-6`；
  其余行内间距统一改为 `var(--space-*)`

**版本与发布物**

- `starter/package.json` 仍锁 `#v1.4.2`，读者按模板装会拿到旧版 —— 升到 `v1.4.3`
- 新增 `scripts/check-version.mjs`：以 `package.json` 为唯一来源，核对
  `site.ts`、所有 `#vX.Y.Z` 安装 tag、首页版本标记。已并入 `npm run check`
- `dist-package/` 与 `dist-package.zip` 重建（此前是 1.4.0 的旧产物，
  且不含 `data.generated.ts`）。打包脚本生成的 README 同步修正：
  校验项 11 → 20、移除已废弃的 `provideIconSprite` 示例、组件数 18 → 19
- 下载页体积按实测更新：整包 4.6 MB、`styles/` 15 个 CSS 271 KB、
  `icons/` 338 KB、`vue/` 74 KB
- `scripts/build-class-index.mjs` 换行归一化：parser 的 `\n` 分支只递增行号、不压空白，
  而 `space`/`\t` 分支会补空格，于是跨行选择器在 LF 工作区产出 `.a,.b`、
  在 CRLF 工作区产出 `.a, .b` —— `--check` 的结果取决于机器的换行符，
  表现为「什么都没改却报不同步」。现在两种换行产出同一份索引

**新增 `AGENTS.md`**

对话起始索引：三十秒摘要、按任务选读哪份文档、六条硬约束、改完必跑的命令、
文档规矩、当前状态、不要做的事。**只做索引不复制数值** —— 数值仍只有
`src/styles` 一个真相源。§6 是状态快照，基线由 `check-version.mjs` 自动推导并报警过期。

**窄屏视觉回归（`npm run check:overflow`）**

此前 16 页 × 11 档宽度只能靠手工在浏览器里拉视口测量，每改一次就重新变成未知。
新增 `scripts/check-overflow.mjs`（Playwright）：

- 跑**生产构建产物**（`dist-docs`），不是 dev server —— dev 的路由与样式口径和线上不同，
  而这类 bug 恰好出在宽度口径上
- 自动起临时 preview 服务、用完关掉；也可用 `--base` 指向已有服务
- 页面清单直接解析 `docs/vite.config.ts` 的 `PAGES`，不另立第三份清单
- 逐档检查 `scrollWidth`，并排除被祖先 `overflow` 裁剪的元素（sprite、`pre` 长行）
- 同时检查页头页脚挂载、监听 `pageerror`
- 已并入 `npm run check:all`（check → typecheck → test → check:overflow）
- 注入回归实测：把首页卡片网格改回 `minmax(300px,1fr)` 后脚本以非零码失败并
  指出 `index @ 320px — 横向溢出 4px`；还原后恢复全绿

**它第一次运行就抓到三个页面脚本报错**

`docs/colors.html`、`theme.html`、`dark.html` 用普通 `<script src>` 引入
`color-core.browser.js` 与 `theme-live.js`，但这两个文件从未被拷进构建产物。
Vite 只处理 `<script type="module">`，普通 script 既不解析也不拷贝。

结果：生产环境里 `window.ThemeLive` 是 `undefined`，三页的实时换色整段不执行 ——
页面照常渲染，只是功能没生效，肉眼看不出来；dev server 直接服务 `docs/` 目录，
所以开发时一切正常。已在 `docs/vite.config.ts` 的 `closeBundle` 补上拷贝。

### 验证

- `npm run check:all`（check → typecheck → 40 项测试 → 176 个视口组合）全部通过
- 16 页 × 11 档宽度（320 / 360 / 390 / 768 / 880 / 980 / 1024 / 1101 / 1200 / 1280 / 1440）
  实测无横向溢出、页头页脚均挂载；生产构建产物由 `check:overflow` 自动复测
- 视觉回归的有效性反向验证过：注入一处 `minmax(300px,1fr)` 后脚本以非零码失败并
  定位到 `index @ 320px`，还原后恢复通过
- 补上两个浏览器脚本的拷贝后，颜色 / 主题 / 深色三页的 `ThemeLive` 恢复正常，
  `pageerror` 清零
- 页脚 320–1280px 七档实测：无横向溢出、无标签折行、页头无重叠
- 纵向 12 等分 12 项等高；2:1 比例实测 1.94（差值为上下边框）；12×12 大屏 2/5/5 行正确
- 换主色实测：项目目录生成后删掉 `node_modules`，配置与色阶均保留
- 08 节 17 个图标全部渲染出实际图形（getBBox > 0）

## [1.4.4] - 2026-10-23

深色画布不再继承主色色相。此前深色表面由主色推导，大面积极化：红主色下
页面底 `#210907`、卡片 `#4a1f19`，整屏读作酒红，品牌色被推到约 95% 的面积，
而它在浅色模式只占不到 5%。

### 推导层

- 新增 `buildDarkSurfaces()`：页面 / 卡片 / 次级表面改为固定明度
  0.18 / 0.30 / 0.42 + 恒定彩度 0.004，与 iOS `#1C1C1E`、Material 3
  `#1C1B1F` 同一量级。彩度恒定是必要的 —— 可达彩度随明度上升，按比例取
  会让抬升的表面同时变艳，层级凭空多出一条朝彩色方向的通道
- `buildInk()` 彩度改为绝对预算 0.028（越界按色域裁剪），只用于页脚、
  `.dark-panel`、Toast / Tooltip 这类有界深色块
- 页面底与 `--surface-dark` 的注释重写：旧注释称「用 ink-900 而非
  primary-900 就不会是品牌色的副作用」，但 ink-900 只固定了明度，
  色相仍跟着主色走

**为什么必须改**：语义色块与页面底的亮度对比只有 1.14:1，色相是唯一
可用的区分通道。红色方案下 error 与页面底色相差仅 2°、
`--surface-tint-2` 与 `--color-error-bg` 相差 0.1°，「这里出错了」无法表达。
且彩度取「该明度下色域上限的 55%」时，可达上限随色相差异极大 ——
同一套规则下青 0.018、紫 0.055，浓度漂移三倍，换主色后观感不可预期。

### 组件

修掉深色下不翻转的固定色阶（18 处）：

- 次按钮 `.btn--secondary` 底色与悬停 / 按下态改用
  `--action-neutral*`：`#f4f4f4` 底 + `#d9d9d9` 字只有 1.28:1
- 品牌标签 `.tag--brand`、文件图标改用 `--surface-tint-2`：
  `primary-100` 底 + 深色模式的浅字只有 1.24:1
- 悬停 / 选中底由 `--color-primary-50` 改用 `--surface-tint`：
  深色下那档是近白色
- 开关轨道改用 `--control-track` / `--control-track-hover`，
  禁用且选中态改用 `--control-disabled`
- 空状态、上传区的虚线框改用 `--border-default`；
  滑块禁用边框改用 `--border-strong`
- 新增 4 个语义令牌：`--action-neutral-active`、`--control-track`、
  `--control-track-hover`、`--control-disabled`。浅色下解析为原色阶值，
  逐项核对过，取值不变

### 校验

- 深色新增两条：表面彩度 ≤0.01（画布不被品牌色染色）、
  表面彩度不随明度递增（层级只走亮度一条通道）
- 校验项总数 21 → 23（11 浅色 + 12 深色）。文档此前写的「20 项」已过时，一并更正

### 文档

- `dark.html` 第 03 节重写（表面：近中性阶梯；品牌暗面只用于有界色块）
- 核心决策速查、主题页的推导表、常见错误清单同步更新

## [2.3.8] - 2026-10-31

基线核对。只有一处文档排版修复，代码无改动。

### 修复

- **`DEVELOPMENT.md` §9 有两行标题。** 结构是：

  ```
  ## 9. 文档体系（三类）---
  ## 9. 文档体系（三类）
  ```

  前者是一次编辑的残留（标题末尾的分隔线没删干净）。这是唯一的开发入口，
  目录里会出现两个「§9」，跳到第一个是空的。

### 顺带确认

按 `AGENTS.md` §2 的索引逐条核对：十二个章节齐全、索引引用的 §3 / §4 / §9 /
§12 都存在、当前版本号指向 `package.json` 而不写死、17 份存档全部被日志引用且
没有孤立的（日志指向不存在的存档也会失败）。反向验证过 `check-docs-truth`
确实在拦：往 `AGENTS.md` 塞令牌名会被「归属单一」打回，往 `DEVELOPMENT.md`
塞历史叙述词会被「无历史叙述」打回。

## [2.3.7] - 2026-10-31

`UiDatePicker` 增加区间选择。

### 新增

- **`range` 属性**（配 `v-model:range`）。传了就进区间模式，值是 `[起, 止]`
  两个 ISO 字符串；`modelValue` 不参与。与 `UiSlider` 的单值 / 区间双属性
  结构一致。

- **两步选择。** 点第一下定起点，面板不关闭，顶部出现「起点 → 请选择结束日期」；
  点第二下完成并关闭。第二次点击早于起点时区间从头开始 —— 不静默忽略，
  也不交换两端。

- **跨月、跨年连续高亮。** 两端是实心块，中间那段是浅色带，跨多少个月都连成
  一条。42 格里相邻月的补齐日期也参与判断。

- **顶部的起点可以点**，跳回它所在的月份。翻了页之后起点会离开可视范围，
  这一行是找回参照的入口。

- **点标题「2026 年 10 月」展开年月选择**，12 个月一屏、上方可前后翻年。
  区间跨好几年时不用按十几次 `‹`。

- **底部显示区间与天数**：「2026-10-01 – 2026-10-07 · 共 7 天」。

### 修复

- **第二下选完面板不关闭。** 组件没把打开状态同步给内部浮层组件，关面板那次
  调用打在了它看不见的状态上。

- **文档站的演示样式压过了组件样式。** `docs/demo/form.css` 里有一份 `.dp`
  面板样式的复制品（组件样式进包之前的遗留），而且没进 `@layer` ——
  未分层样式优先级高于所有 `@layer` 内的规则，于是区间中段的背景一直算成透明。
  已删除该复制品。这同时修好了 `form.html` 手写日历里「今天」的样式偏差。

### 已知不足

- **没有悬停预览**：选完起点后，鼠标划过哪天不会提前显示区间。点第二下之后
  区间立刻完整显示，所以是预览弱一点，不是结果不对。
- **不做快捷预设**（近 7 天 / 近 30 天 / 本月），需要时在面板外自己加。
- **日期格之间不能用方向键移动**，只能 `Tab` 逐个聚焦。这是既有短板。

## [2.3.6] - 2026-10-31

修 `UiCardSelect` 的选中态圆圈。

### 修复

- **卡片选中时，只有外边框变色，里面的单选圆圈和未选中时一样。** 根因是类名
  不匹配：勾选态样式写在 `.choice__input:checked + .choice__mark` 上，而卡片里的
  input 只有 `choice-card__input` 这一个类。于是选中时边框变了（那条规则用的是
  `:has(.choice-card__input:checked)`），圆圈却完全没反应 —— 实测仍是
  `--surface-card` 底、`--border-strong` 边，中间那个实心点的 scale 是 0。

  现在 input 同时带 `choice__input` 与 `choice-card__input`，选中时圆圈变成
  品牌色底 + 白色实心点，与 `UiRadioGroup` 完全一致。

- **禁用卡片的圆圈之前也是全亮的**，同一条规则没命中。现在跟着变灰。

### 文档

- `docs/form.html` 与 `docs/surfaces.html` 的卡片式示例补上 `choice__input`
  类名 —— 它们原来示范的是「只写 choice-card__input」，照抄会得到边框变、
  圆圈不变。`form.html` 的说明也改为「两个类名都要写」。

## [2.3.5] - 2026-10-29

修 `UiStepper` 的宽度与单位位置。

### 修复

- **步进器被拉满整行，右侧多出一大段空白边框。** 控件写的是 `inline-flex`，
  但它作为表单字段容器的 flex 子项会被 blockify 成块级盒子，再被拉伸到容器
  宽度。实测容器 320px、内容只需 136px。现在按内容取宽，不再跟随容器。

- **单位显示在带边框的按钮组里面。** 现在挪到框外、与按钮组间隔 8px ——
  它只是字段的单位说明，不是可点控件的一部分。整组禁用时单位会一起变淡，
  不会成为这个字段里唯一还全亮的元素。

### 文档

- `stepper.md` 补充「按内容取宽」「单位在按钮组外面」两处说明，边界节新增两条。
- `docs/form.html` 的纯 HTML 示例同步成新结构，它原来示范的是把单位写进框内。

## [2.3.4] - 2026-10-29

`UiFilterChips` 增加单选模式。

### 新增

- **`UiFilterChips` 的 `multiple` 属性**（默认 `true`，向后兼容）。传
  `:multiple="false"` 切单选：一次只能选一颗，**再点当前项取消**，回到「不限」。

  这是筛选胶囊唯一站得住的单选理由 —— 如果单选也必须有一项，它和
  `UiSegmented` 除了外观之外就完全一样了。而筛选栏的默认状态本来就是「不筛」，
  必须能回到空。

- **`v-model` 类型不变**，单选模式仍是数组（长度 0 或 1）。切换模式时不用改
  绑定的变量，也不用写类型守卫，两种模式可以共用同一段查询逻辑：

  ```ts
  const picked = ref<(string | number)[]>([]);
  const selected = computed(() => picked.value[0] ?? null);  // 空数组 = 不限
  ```

### 变更

- 单选模式读屏播报「按下的按钮」而不是「4 选 1」。用 `role="radio"` 会让读屏
  用户期待方向键在选项间移动，而本组件是 `Tab` 逐个走 —— 给出做不到的承诺比
  给出粗略但准确的语义更糟。`UiSegmented` 也是这个口径。

### 文档

- 「① 外观」拆出「多选 · 默认」「单选」「单选 · 未选」三节，后两节各配演示与代码。
- 「② 基础用法」补单选模式的取值写法（`picked[0] ?? null`）。
- 「⑤ 边界」新增三条：单选不强制有值、语义是 toggle 按钮、与分段控件的区别。
- `UiSegmented` 页补「和 `UiFilterChips` 怎么选」，判据从「单选 / 多选」改成
  「能不能空」—— 两者单选时外观相似，靠「点当前项有没有反应」区分。

## [2.3.3] - 2026-10-29

分段控件的选中态改为实心品牌块。

### 变更

- **`UiSegmented` 的选中项从「白块浮起」改为实心品牌块。** 原写法的白块压在
  轨道上只有 1.10:1 对比，而这组控件通常放在白卡片里 —— 白块与卡片同色
  （1.00:1），能看见的只有那行 6% 的投影。暗色下方向还相反（选中块比轨道更暗，
  读作凹陷），同一个控件在深浅色下有两套相反的隐喻，都不明显。
  现在与主按钮、筛选胶囊选中态、药丸式标签页选中态使用同一套视觉语言。
  选中态只用底色表达，不画描边、不投影。

  深色模式下少数几套很深的主色（胭脂红、晶石紫、皇家紫、星灰绿、洒蓝）的实心块
  与轨道亮度接近，选中项会偏淡。这是「只用底色」这条约束下的必然结果 —— 需要
  更强对比时换一套亮一些的主色。

- **补上 `UiSegmented` 的键盘焦点环。** 这个类此前只有 hover 与 disabled 两种
  状态，`:focus-visible` 完全没有 —— 键盘用户看不到焦点在哪一项。

### 文档

- 分段控件的选中态描述从「白块浮起」更正为「实心品牌块」，并说明选中态只用
  底色表达、不加描边。`docs/form.html` 的同一处措辞同步。

## [2.3.2] - 2026-10-29

补齐选项级 `disabled` 的视觉与语义。

### 修复

- **`UiSegmented` 的禁用项和普通未选中项长得一模一样。** 选项传
  `disabled: true` 后按钮确实点不动，但文字颜色、背景、光标与非活动项完全一致
  —— 用户看到的是「点了没反应」。现在整块降到 45% 不透明度、光标变成禁止符，
  hover 也不再变亮。

- **`UiFilterChips` 的禁用项同样没有任何视觉。** 胶囊外壳用的是
  `:has(input:checked)` 这套写法，却没有对应的 `:has(input:disabled)`。
  现在与分段控件同一口径。

- **`UiMultiSelect` 的选项 `disabled` 从未生效。** `MultiSelectOption` 里声明了
  这个字段、属性表里写着「该项不可勾选」，但渲染出的按钮没有绑定它 —— 点得动，
  能进已选数组。现在绑定原生 `disabled`，方向键导航也会跳过它。

- **`.dropdown__item` 只认 `aria-disabled`，不认原生 `disabled`。** 上一条修好
  绑定后，没有这条规则的话禁用项连灰都不灰。两种写法现在归到同一组样式。

- **当前值恰好被禁用的选项仍显示为选中**（只是整体变淡）—— 数据变化导致当前
  选项失效时，用户仍能看出当前停在哪一项，而不是以为一项都没选。

### 文档

- `UiSegmented` / `UiFilterChips` / `UiMultiSelect` 三页的「单项禁用」小节写明
  视觉表现；`UiMultiSelect` 的外观区拆成「单项禁用」与「整组禁用」，并补了带
  禁用项的演示。

## [2.3.1] - 2026-10-29

修表单组件的标签关联，`UiField` 增加组模式。公共 API 只有新增与缺陷修复。

### 新增

- **`UiField` 的 `as="group"` 模式。** 标签渲染成 `<span id>` 而不是
  `<label for>`，供 `aria-labelledby` 指向 —— 一组选项没有「那一个」控件可以
  `for`。组类组件（复选组、单选组、卡片选择、筛选胶囊）由此可以复用同一套
  标签与提示逻辑。

- **`UiField` 的插槽新增 `labelId`。** 标签元素的 id，两种模式都可用。
  非原生控件（`div[role=slider]`、`div[role=listbox]`）无法被 `<label for>`
  关联 —— 浏览器只认原生可标注元素 —— 这类控件改用它走 `aria-labelledby`。

- **`UiCheckboxGroup` / `UiRadioGroup` / `UiCardSelect` / `UiFilterChips`
  新增 `required` / `optional`** 两个属性，与其它表单组件一致。

### 修复

- **属性表在 `\|` 处被切错列，整表串行。** markdown 渲染器按裸 `|` 切分单元格，
  而类型列里写的是 `"text" \| "email"`（转义竖线，Markdown 表格表示「这是内容」
  的标准写法）。结果一个格子被拆成好几格，后面所有列右移 —— `input` 页的
  属性表因此出现「说明列跑到很右边」的观感，实际是列数错位。全库 23 篇文档、
  37 行有转义竖线。切分现在跳过 `\|`，`cell()` 再把它还原成 `|`。
  **同时加了硬断言**：数据行列数与表头不一致时直接抛错，不生成歪表 ——
  这类错误在页面上只表现为「某行对不齐」，很容易一路带到产物。

- **组件页的列表续行被拆散成独立段落。** markdown 渲染器只识别「以 `-` / `1.`
  开头的行」，源码里手动折行的续行（缩进 2 空格、无列表标记）被当成新段落 ——
  生成结果是一条只有半句的 `<li>` 加一段带前导空格的 `<p>`，视觉上像「换行
  提前了」。全库 107 处、涉及 33 个页面。渲染器现已支持续行，中文之间不补空格、
  西文之间补一个。已验证残留为 0。

- **`UiSlider` 的标签没有和控件关联。** 标签渲染成 `<span class="field__label">`——
  既不是 `<label>`，也没有 id，更没有 `aria-labelledby`。后果是点标签不聚焦滑块，
  读屏只念到「滑块」而没有字段名。现在单值模式用 `label for` 指向滑块，
  区间模式包成一组、两端的滑块各自带 `aria-label`。

- **`UiDatePicker` / `UiMultiSelect` 的 `labelId` 生成了却没人用。**
  `for` 指向一个不存在的 id，点标签同样不聚焦。现在触发按钮绑定该 id，
  `label.control` 能正确解析到按钮。

- **`UiDatePicker` / `UiMultiSelect` / `UiSlider` 的提示与错误文字没有接到
  `aria-describedby`**，读屏读不到帮助信息与错误原因。

### 变更

- **`UiCheckboxGroup` / `UiRadioGroup` / `UiCardSelect` / `UiFilterChips` /
  `UiDatePicker` / `UiMultiSelect` / `UiSlider` 内部改用 `UiField`。**
  此前各自复制了一份 `.field` 标记与 id 计算（约 12 行 × 4 个组类），
  改一处容易漏其余几处。

### 文档

- **`UiTextarea` 页面按 `UiInput` 的标准整体梳理。** 外观拆成 8 个形式
  （默认 4 行 / 2 行 / 8 行 / 字数限制 / 只显示计数 / 错误 / 禁用 / 只读），
  每个都配「左演示 + 右代码」；基础用法补计数与行数的取舍说明；事件表补
  原生 `@blur` / `@change` 透传的用法；插槽明确写「没有插槽」并解释原因。

- **「④ 事件与插槽」拆成两个同等规格的小节。** 事件表头从「名称 / 类型 / 触发时机」
  改为「事件 / 参数 / 触发时机」，插槽表头改为「插槽 / 内容 / 位置」，一眼能分清
  哪张是哪张。事件节补两段可复制代码（`@change` 与 `@clear` 的典型用法）；
  插槽节补「左演示 + 右代码」配对，演示 `prefix` 的三种内容（图标、货币符号、
  组合）。全库 26 篇文档的表头同步归一。

- **「① 外观」改为「每个形式：左演示 + 右代码」。** 两者在**同一张卡片**里，
  中间一条分隔线；代码区比演示区深一档，代码自动换行不出现横向滚动条。
  窄屏时上下堆叠（容器查询 `min-width: 620px`，不写视口断点 —— 侧栏三态下
  同一视口对应三种正文宽度）。渲染器新增配对：Markdown 里「演示标记 + 紧邻代码块」
  自动合成 `.demo-pair`，不引入新语法。`input.md` 拆成 8 个形式
  （三档尺寸 + 图标 / 单位 / 清除 / 错误 / 禁用），每个都配一段产出它的代码。
  演示岛改为按 variant 渲染单个形式，用工厂注册，不写 8 个 SFC。

- **`UiField` 页面重写。** 明确它是「给自绘控件用的外壳」，不是页面里要写的
  东西：用现成组件时它的属性（`label` / `hint` / `error`）本来就在那些组件上，
  一个二十字段的表单页也一行 `UiField` 都不需要。演示岛改用裸 `<input>`，
  看到的就是它真正产出的标签行与提示行。

- **六段契约末两段对调：⑤ 边界 → ⑥ 交互与键盘。** 41 篇组件页同步。

- **其余 12 个表单组件页按同一标准重写。** `下拉选择` / `开关` / `多选组` /
  `单选组` / `分段控件` / `行内筛选胶囊` / `数字步进器` / `文件上传` / `滑块` /
  `卡片式单选` / `多选下拉` / `日期选择`。每页外观区都是「一种形式：一行说明 +
  左演示右代码」，事件与插槽各一张表并配写法，没有插槽的写明原因；边界与键盘
  逐条陈述。

### 修复（对照源码重写文档时发现的实现缺陷）

- **`UiCardSelect` 的列布局依赖文档站样式。** 容器用的是 `.demo__grid`，定义在
  `docs/demo/form.css` —— 那个文件不进发布包，使用方拿到组件后卡片会挤成一列。
  新增 `.choice-cards` 承担网格；`columns` 属性此前只声明、从未绑到模板，
  现在通过内联网格列生效。

- **`UiMultiSelect` 的 `disabled` 不生效。** 属性表里有、文档里写了，模板从未
  使用它 —— 传了 `disabled` 仍能展开面板，标签上的 × 仍能删。现在透传到触发按钮。

- **`UiDatePicker` 没有 `disabled` 属性。** 补上，并补 `.select-trigger:disabled`
  的禁用样式。

- **`UiDatePicker` 的 `min` / `max` 静默拦截点击。** 超范围的日期看起来仍可点，
  点了没有任何反应。现在这些日期带 `disabled`、样式划掉、`Tab` 也会跳过。

- **`UiCardSelect` / `UiCheckboxGroup` / `UiRadioGroup` / `UiFilterChips` 的组容器
  缺 `aria-invalid`。** `UiField` 已经把 `invalid` 传进插槽，这些组件只用了
  `labelId` 与 `describedBy`，有错误时读屏读不到这一组处于非法状态。

- **`UiPopover` 传 `role="dialog"` 时面板本身没有角色。** 触发器声明
  `aria-haspopup="dialog"` 却指向一个普通 `div`。现在面板带 `role="dialog"`。

- **`UiPopover` 打开 `dialog` 时焦点停在容器上。** 用户还得先按一次 `Tab` 才能
  开始操作。现在把焦点交给面板内第一个输入控件（多选下拉的搜索框），没有则
  退回容器。

- **`UiMultiSelect` 的面板里没有方向键导航。** `UiPopover` 的 `↑` `↓` 只对
  `role="menu"` 生效，多选下拉是 dialog 语义，十几项只能靠 `Tab` 逐个挪。
  面板内补 `↑` `↓` 在选项之间移动。

- **错误态边框在自定义下拉触发器上不生效。** `.select-trigger` 的 `border` 简写
  写在 `.input--error` 之后，把颜色重置回默认值 —— 与文本域同一个坑，必须用
  双类选择器并放在基类之后。

## [2.3.0] - 2026-10-29

新增预置主题选择器与「默认」槽，默认主色改为碧青。公共 API 只有新增与向后兼容的行为改进。

### 新增

- **`UiThemePicker` 主题色选择器。** 图标按钮 + 下拉菜单，从预置主题里挑一套主色，
  写 `<html data-brand>` 全站生效，偏好存 `localStorage`：

  ```vue
  <UiThemePicker />
  ```

  菜单第一项是「默认」（项目自己生成的主色），下面是十三套预置，按 OKLCH 色相
  从赤到紫排列；每项是色块 + 色名 + 一句短句，当前项带勾。菜单项用
  `role="menuitemradio"` + `aria-checked`（切换状态，不是执行动作）。

- **`useThemePreset()` composable**：`current` / `preset` / `presetName` / `presets` /
  `setPreset`。`setPreset("")` 回到默认槽。

- **`src/theme/presets.json`**：预置主题的唯一数据源，
  `{ onPrimary, presets: [{ id, name, line, primary }] }`。使用方可以直接 import。

- **`--color-primary-default`**：默认槽的色值。生成器写在 `:root`，预置的
  `[data-brand]` 块不覆盖它 —— 切到任何预置后「默认」槽仍显示项目自己的色。

- **`--theme-on-primary-policy`**：文字色口径（`light` / `dark` / `auto`），
  供文档站预览按配置推导，而不是一律自动判定。

- **`--solid-ring` / `--solid-badge-bg`**：实心品牌块的分离边与角标叠加底色。
  深品牌色压在深卡片上亮度差只有 1 倍多，没有边就分不出轮廓。

- **包入口新增导出**：`THEME_PRESETS`、`DEFAULT_BRAND_ID`、`DEFAULT_BRAND_COLOR_VAR`、
  `THEME_BRAND_INIT_SCRIPT`、`BRAND_ATTRIBUTE`、`BRAND_STORAGE_KEY`、`ThemePreset`。

- **`resolveBrand()` / `buildThemeVars()` / `buildDarkVars()` 的 `options.onPrimary`**：
  传 `"light"` 或 `"dark"` 即固定实心面上的文字色并跳过自动翻转。

- **`.theme-switching` 守卫类进发布资产**（`src/styles/utilities.css`）。
  换肤时「带 transition 的属性卡在旧值」在用户项目里同样存在，不能只服务文档站。

- **新增类**：`.dropdown__label`（菜单分组标题）、`.theme-picker__line`（菜单副行）、
  `.theme-picker__swatch--default`（默认槽色块）。

### 变更

- **默认主色从青绿 `#0E7C79` 改为碧青 `#41B5C2`**，22 项推导与校验全部通过。

- **预置色做背景时固定用白字。** `presets.json` 与 `theme.config.json` 都声明
  `"onPrimary": "light"`：实心底用标准色本身（500 档），上面固定压白字，
  不按对比度比值翻成深字，也不为承载小号文字把底色升到 600 档。

- **深色模式下预置实心底不再提亮。** 深品牌色保持标准色（洒蓝 `#182876` 仍是
  `#182876`，而不是掺白的 `#6279b8`），靠 `--solid-ring` 提供轮廓分离。
  悬停与按压的方向改由文字色决定：白字往深走，否则往亮走。

- **「默认」是独立槽位，不再绑在某一套预置上。** `presets.json` 的 `default`
  字段已移除，生成器也不再要求「某套预置 == `theme.config.json`」。
  使用方换了自己的品牌色，「默认」就跟过去，碧青仍是普通预置。

- **自定义色与预置是可逆覆盖。** 在「颜色」页应用的颜色写进 `--color-primary-default`，
  「默认」槽立即显示它；切到任意预置只是临时盖住，切回默认就恢复。
  选中预置不再清除自定义色。

- **色阶明度步进比从硬校验降为提示。** 它是观感指标而非可用性门槛：主色越亮，
  色阶上方空间越少，步进比必然变大，但色阶仍可能单调、不塌缩、文字色全部达标。
  生成器校验从 23 项减为 22 项。

- **`UiPopover` 的菜单键盘导航认 `menuitemradio` / `menuitemcheckbox`**，
  点击菜单项与按 Esc 时把焦点还给触发器。

- **`check:contrast` 增加「声明成对」判据。** 文字色等于 `--text-on-primary`
  且自身或祖先底色等于 `--action-primary` 时单独统计、不判失败（这是 `onPrimary`
  的设计声明）；白字压到非品牌底上仍照常失败。

### 变更（组件文档）

- **六段契约的最后两段对调：⑤ 边界 → ⑥ 交互与键盘。** 交互与键盘是组件已经
  接好的行为，属于锦上添花；读者先要知道「哪里用不了」。41 篇组件页与检查器
  同步调整。

- **`UiField` 页面重写。** 外观拆成六种状态（默认 / 必填 / 选填 / 帮助文字 /
  错误态 / 禁用 / 成功反馈），每种配一段可复制代码并用分隔线隔开；基础用法区分
  「包装现成控件」与「接入自绘控件」两条路径；插槽四个参数逐条说明它们对应哪个
  HTML 属性、以及名字可以自由改。

### 修复

- **组件页的演示岛从未加载演示样式。** `.demo__grid` / `.cdemo__row` 的规则在
  `docs/demo/` 下，而组件页只引了 `components-page.css` —— 演示以浏览器默认
  排版堆叠（块级、无间距、无内边距），看起来像样式坏了。生成器现在一并引入
  `demo/form.css` 与 `demo/components.css`。

- **侧栏选中项多了一圈白边，与下一级的实心块叠在一起。** `--solid-ring`
  被加到了 `.side-nav__item--active` 上，而父级项也带 `--active`（背景透明），
  于是透明项上画出一圈白框。侧栏改用「底色 + 文字色 + 左侧 3px 指示条」：
  去掉边框，也去掉二三级列表的左侧引导线（层级已由缩进表达）。
  指示条只出现在真正的选中项上，父级不画 —— 深色模式下滑蓝、星灰绿、
  皇家紫、晶石紫的实心色与侧栏底只有 1.04–1.48:1，没有标记就分不出选中。
  指示条带 45% 透明度：不透明时它在亮色模式下与白色侧栏底同色，看着像
  色块被挖掉一块；半透明后成为色块上的浅色高亮。

- **下拉菜单内容超出视口时被裁掉且不能滚动。** 十三项的主题菜单下半截点不到。
  面板现在会在内容超过可用高度时自动出现滚动条。

- **文档站「表面」页的 `data-fill` 一直没有被回填。** 该页有 4 处品牌色实时值，
  却没有加载色彩运行时 —— 换主色后一直显示写在 HTML 里的旧色值。

- **文档站「颜色」页切预置主题后色阶不重算。** 该页的色阶条与表格由页面脚本
  自己渲染，只在 `themechange` 带 `resolved` 时更新；而选中预置走的是 `reset()`，
  事件里没有 `resolved`，脚本直接返回。

- **文档站「颜色」「深色」「表面」三页读不到预置的文字色声明**，会写出
  「文字 `#0a0a0a`」而页面实际渲染白字。

- **色阶 500 档的标号颜色与按钮不一致**：色阶条按对比度翻黑、按钮是白字。
  现在 500 档跟随 `--text-on-primary`，其余九档仍按 3:1 翻转。

- **自定义主色只在文档站四页生效，其余页面不变。** 运行时算色需要
  `color-core` + `theme-live`，而它们只被 colors / theme / dark / surfaces 引入。
  新增 `docs/theme-boot.js`（不到 1 KB）把算好的变量块搬运到每个页面。

- **文档站组件页注入的脚本路径少一级。** 注入逻辑按 HTML 内容判断层级，
  而生产构建后样式路径已被改写，判据失效。改为按相对 `docs/` 的路径计算深度。

### 文档

- **「主题」页重写为使用文档。** 六节：预置主题、主色阶、设置主色（配置字段 +
  `onPrimary` 表）、主题选择器组件（属性 / 事件 / `ThemePreset` 字段 + 可复制示例）、
  运行时切换、生成器校验。

- **「深色」页重写为使用文档。** 九节：开启方式（组件 / 防闪白 / 自己搭 UI /
  非 Vue 四条路径）、深色取值一览、表面与层级、文字、品牌色与实心按钮、语义色、
  组件差异、图片与媒体、验收清单与常见错误。

- **「颜色」页**：「恢复默认」改名「恢复出厂色」（「默认」在主题选择器里另有所指），
  「应用」与「恢复」都给出页面反馈。

- 新增 `docs-dev/components/theme-picker.md` 六段契约与演示岛 `theme-picker`；
  主题页的预置按钮改由 `presets.json` 生成，不再手写色值。

## [2.2.0] - 2026-10-28

新增图标按钮组件，自注册图标补齐视框与填充识别，图标选择器支持分批追加。
公共 API 只有新增与向后兼容的行为改进。

### 新增

- **`UiIconButton` 纯图标按钮。** 纯图标按钮此前要手写三行标记，其中两个
  点最容易漏：`type`（漏了会在 `<form>` 里触发提交）与 `aria-label`
  （漏了读屏只会念「按钮」）。现在收进属性：

  ```vue
  <UiIconButton icon="search" label="搜索" />
  <UiIconButton icon="trash" label="删除这条记录" tone="danger" />
  <UiIconButton icon="settings" label="设置" size="sm" />
  ```

  `icon` 与 `label` 必填 —— `label` 是类型层面的必填，漏了编译不过。
  `size` 只改按钮盒子（40 / 32px），**图标恒为 20px**；`tone="danger"`
  只把颜色换成语义错误色，不改尺寸与点击区域。`type` 默认 `button`。

- **`.icon-btn--danger` 修饰类**：给直接用 CSS 的场景提供同一套配色。

- **`registerIcons()` 接受对象形态**：`{ body, viewBox }`。字符串形态仍是
  最短写法，默认 24×24 视框。此前非 24 视框的图标会被 `UiIcon` 裁切，
  且不报错。

- **`getIcon()` / `getIconMarkup()` / `hasIcon()` / `listIcons()`**。
  `listIcons()` 返回已注册的全部名字（含内置），回答「我加了哪些」。

- **`BuiltinIconName` 类型**：从生成产物导出内置图标名的联合类型，
  `UiIcon.name` 与 `UiIconButton.icon` 都用了它。`<UiIcon name="serach" />`
  这类拼写错误现在编译期就能发现；自注册的名字通过 `(string & {})` 放行。

- **图标选择器「导入已有文件」**：读回上次导出的 `my-icons.ts`
  （也认 `.js` / `.json`），合并进已选。分批挑、隔几天再补、一年后回来维护，
  都走「导回 → 接着挑 → 覆盖导出」这一条路。

- **导出的文件带 `registerMyIcons()`**，入口里一行注册完界面图标与品牌图标。

### 变更

- **填充图标自动识别。** 判定规则：标记里含 `fill="currentColor"` 且不含
  `stroke=`。`filled` 属性默认值从 `false` 改为「自动判断」，显式传值时
  压过自动判断；填充图标上也不再应用 `strokeWidth`（没有描边可调）。
  实测 329 个内置界面图标零误判。

- **注册表改为响应式。** 挂载之后再调 `registerIcons()` 也会更新 ——
  此前表里查得到但 DOM 不变，任何异步注册（接口返回、路由懒加载）都会
  静默失败。

- **`UiIcon` 名字查不到时 `console.warn` 一次**（同名只警告一次）。
  渲染结果仍是空白 —— 「故意留空」是合法用法，不能被占位符破坏。

- **`UiIcon` 的 `viewBox` 不再写死**，改用注册表里的值。

- **内置图标在选择器里不可选。** 精选集里已有的名字显示为虚线框 +「已内置」，
  点了不会有反应 —— 再导出一份只会遮蔽内置图标，以后库改进它你就收不到。
  工具栏另有「隐藏内置」开关；导入旧文件时这类名字会被跳过并告诉你。

- **图标选择器「已选」改为底部常驻操作条，且显示图标本身。** 选中数、
  最近 8 个图标、清空、导出都在一条贴底的操作条上，滚到哪儿都在；
  超出折叠成 `+N`，完整名字在 03 节清单里。此前它固定在页面底部，
  每挑一个都要滚回去确认。选中项连图标数据一起存进浏览器，
  刷新后清单仍画得出图标。

- **`compact` 页脚改为跟随明暗**：此前整套颜色是深色方案的值（背景固定
  `--color-ink-800`），移到内容列后成了浅色页面里的一块深色。
  现用 `--surface-page` + 语义文字色；高度与左侧「收起导航」条对齐。
  完整形态页脚不受影响 —— 它仍固定深色，那是产品页脚的刻意选择。

- **`mark` / `.text-mark` 加上下内边距**（`0 2px` → `2px 6px`）。原来上下为 0，
  背景块紧贴字形像被字撑满。行内元素的上下 padding 不参与行盒计算，
  所以行高不受影响；但 12px 及以下字号不要用（那里行高接近块高，会压行）。

- **裸 `<a>` 此前没有任何样式**：`base.css` 里一条 a 规则都没有，
  只有 `.prose a`（限长文容器）与 `.link-brand`（要加类）。于是裸链接
  落到浏览器默认 —— 未访问 `#0000EE` 蓝、`:visited` `#551A8B` 紫、
  `:active` `#EE0000` 红，且换主色不跟随。现在四态统一用 `--text-brand`，
  hover / active 只加粗下划线到 2px，并补 `:focus-visible` 焦点环。

- **删掉 4 个死别名** `--space-inline` / `--space-field` / `--space-stack` /
  `--space-block`：标称「实现时用这一组」，实际库里 0 引用。只保留有消费者的
  `--space-grid` / `--space-card` / `--space-section`。

- **表面页 §04「间距」重写为「什么元素用什么间距」**：原节罗列 13 档刻度与
  7 个别名却没说「用哪个类」，而本库不提供间距工具类（没有 `p-4` / `mt-3`）。
  现改为元素/组件对照表 + 解剖图演示。

- **「相邻色块」规则改为三档并列，并去重**：原文把「`gap ≥ 圆角半径`」当成
  硬门槛，实测 `gap: 1px` 配 8px 圆角就没有凹槽 —— 凹槽只在 `gap` 恰好为 0、
  两圆角相切时出现。改为三档（直角贴边 / 细缝 1–2px / 彼此独立）+ 一行明确
  禁止，并注明 1px 是下限、高分屏会略粗。

- **图标页第 04、05 节改为由真实组件渲染。** 第 04 节原先只有一段代码、
  没有任何渲染结果。第 05 节有渲染，但是手写
  `<svg><use href="…sprite.svg#id">`，图标改名后那块会静默变空。
  现在两节各自挂一个演示岛，标注即属性。

- **图标页第 10 节只保留使用方视角。** 删掉「进图标库共享」与全部仓库生成
  脚本用法 —— `scripts/build-icons.mjs` 不在 npm 包里。同时补上「注册之后
  怎么用」：**没有类名**，图标是 SVG，名字就是唯一标识，尺寸与颜色由
  `UiIcon` 与 `.icon` 类管。

- **图标页「使用」补演示。** 这一节此前只有代码块，没有任何渲染结果。
  现在代码上方挂演示岛，六种取用方式（默认 / 换尺寸 / 非 24 视框 / 品牌 /
  图标按钮 / 与内置图标混排）与六行代码一一对应。混排那一格并排放了
  `download`（内置）与 `rocket`（自注册），证明两者写法与粗细一致。
  示例图标从 `shield-check` 换成 `rocket` —— 前者在精选集里，拿它当
  「自注册」的例子等于教人覆盖内置图标。
- **图标页与选择器页按商用文档写法收紧**，随后补回示例用法：注册之后四种
  取用方式（默认 / 换尺寸 / 品牌 logo / 做成按钮），手动注册补 `import` 来源。

- **包内 `README.md` 补了图标章节。** 内置名字清单在哪、怎么加自己的图标、
  选择器在哪 —— 此前只写在文档站上，装了包不看站就无从得知。

- **表单页两处 `<svg><use href="…tabler.svg#i-…">` 改为 `<UiIcon>`**
  （输入框左侧图标、按钮内图标）。

### 删除

- **「纯 HTML 也能用」这条路。** 图标页第 08 节的纯 HTML 段整段删除，
  连同全站 `file://` 论断（「双击 html 也能显示」「file:// 下会空白」等）。
  本库是 Vue 3 + 构建工具，使用方一定要构建 —— 这条路不存在。

### 修复

- **图标墙与选择器预览的 `-filled` 图标不再偏胖。** 两处都没给填充图标加
  对应的渲染类，展示出来的比实际用上去粗一圈。图标墙现由 `UiIcon` 渲染。

- **MIT 版权声明补进 `tabler.svg` 文件头。** 原头只写了「需保留版权声明」，
  却没有声明本身。导出的 `my-icons.ts` 头里也补全了。

- **图标页与组件页示例里的 `name="close"` 改为 `name="x"`。** `close`
  不在精选集的 329 个界面图标里，照着写渲染出来是空白。

- **文档站正文列表补样式。** 基础层 `* { padding: 0 }` 把列表缩进一起清了，
  序号和圆点跑到内容框外。

## [2.1.1] - 2026-10-27

侧栏选中态的配色修正，外加一处发布资产完整性事故的补救。

### 变更

- **侧栏选中项改为「白字 + primary-500 实心块」**，原为「品牌色文字 + 浅底」。
  原因：深色模式下 `--surface-tint` 已退化成中性灰（`#4b4e4d`），品牌色
  只剩文字那一处点缀，整栏读起来像黑白灰。
  `primary-500` 在两种模式下是同一个值（`#0e7c79`），白字压它恒为 5.03:1。
  - 父级「包含当前项」不再加底，只加粗 + 品牌文字 —— 否则点开「组件」看
    某篇文档时，父级与子级会同时是两个实心块。
  - 选中项里的 badge 改为白底品牌字。原用 `--action-primary`，浅色下与
    选中块底色相同，整个融掉。

### 修复

- **侧栏选中项一悬停就丢失选中态**：`.side-nav__item:hover`（0,2,0）压过
  `.side-nav__item--active`（0,1,0），鼠标移上去底色就变回普通项。
  补显式 `.side-nav__item--active:hover`。
- **`CHANGELOG.md` 丢失 10 个历史版本条目**：一次脚本化的段落重组把它从
  1031 行截到 212 行，1.0.0–1.4.4 整体消失。已从版本库取回重建，
  2.0.0 段逐字比对一致。`check-version` 新增一条对账：从 git 全历史收集
  出现过的版本号，要求当前文件里每一个都还在。
- **`check-contrast` 会量到主题过渡的中间帧**：切主题后等 150ms，而
  `--motion-color` 正好是 `--duration-fast`（150ms）。深色下选中项曾因此
  读到 2.59:1 的假失败（真值 5.47）。等待改为 400ms。

## [2.1.0] - 2026-10-26

文档站结构与文档维护机制，另修正一处栅格模型错误。公共 API 只有新增。

### 破坏性变更：栅格

**`.grid-12` 的列数不再随断点变化，断点方向改为 mobile-first。**
这是修正一处从一开始就错的模型 —— 旧模型会让布局在特定宽度直接崩掉，
不是风格选择。

| | 旧 | 新 |
|---|---|---|
| 列数 | 12 → 8 → 4（随宽度变） | **恒为 12** |
| 方向 | `max-width`（桌面优先） | **`min-width`（mobile-first）** |
| 断点前缀 | 只有 `md` / `sm` | `sm` `md` `lg` `xl` `xxl` 五档 |
| 跨列类 | 仅 `.g-md-4/6/8`、`.g-sm-2` | 每档 `.g-{档}-1…12` 全套 |

**为什么必须改**：两个 `.g-6` 本应各占一半，在 1000px 视口下实测变成
6/8 = 75%，两个就是 150%，**直接换行**。用户在平板上看到自己的两栏
变成上下两行，不报错、无提示。

**迁移**：

```html
<!-- 旧：平板时各占一半（依赖 8 列模型，平板上实际是 4/8） -->
<div class="g-8 g-md-4">主内容</div>

<!-- 新：手机整行、≥768 各占一半 -->
<div class="g-12 g-md-6">主内容</div>
```

- 去掉所有基于「平板 8 列 / 手机 4 列」的份数换算 —— 现在永远是 12 份。
- `@media (max-width: …)` 一律改成 `min-width`，基础样式写最窄屏。
- `.grid-products` / `.grid-news` / `.grid-split` 的视觉结果不变
  （4→2、3→2→1、左右→上下），只是内部改成 mobile-first。


### 新增

- 五档断点前缀的完整跨列类：`.g-{sm|md|lg|xl|xxl}-1…12` 与
  `.g-{档}-start-1…11`，共 138 个类（含基础档）。
- `layout.html` 新增「怎么写响应式」一章：场景 → 写什么 的速查表。
- **`UiBackToTop` 组件**：悬浮在视口右下角的正圆图标按钮，滚过 400px 后出现。
  内部 Teleport 到 `body`（否则祖先的 transform / filter / overflow 会让
  `fixed` 失效）；`prefers-reduced-motion` 时用瞬时跳转。
- **`UiSiteFooter` 的 `compact` 属性**：只有一行（品牌 · 版权 · 版本），
  不渲染链接栏。后台式布局用它 —— 左侧导航已承担全部导航职责。
- **`--topbar-h` 令牌**：顶栏高度。侧栏品牌区与右侧工具条共用，
  两条底边才对得齐。
- **`--color-on-main` 令牌**：压在语义色（成功 / 警告 / 错误 / 信息）实心面上
  的文字色。浅色下是白色，深色下自动翻成深色 —— 深色模式的语义 main 会提亮，
  写死白字压上去只有 1.8:1。
- **`.note--success` / `.note--error` / `.note--info`**：原来只有 `.note--warn`。
  ⚠️ 这三个变体定义在 `.prose` 作用域内，与 `--warn` 一致。
- **`UiPageHead` 增加 `fluid` 属性**。为 `true` 时不渲染内层 `.container`，
  用于已经在一个有内边距的容器里的场景（应用壳、文档正文列）。默认 `false`，
  原有用法不受影响。
- **新增 `UiStepTabs` 组件**：可点击的步骤导航 + 面板。和 `UiSteps` 的区别是
  它能切内容 —— 点哪一步就显示哪一步的面板。语义用标签页（`tablist` /
  `tab` / `tabpanel`），因为本质是「点哪看哪」而不是顺序进度；支持 roving
  tabindex、← →、Home / End。没有默认插槽：四步共用一段内容会得到「切了但
  内容不变」，那正是这个组件要避免的。
  文档站首页「三分钟接入」已改用它承载四个步骤。
- **侧栏宽度升为公共令牌**：`--side-nav-width` / `--side-nav-width-mini`。
  使用方的外框按同一个变量预留列宽，不再需要自己抄一份数值。
- **文档维护机制**：`npm run docs:new` 建存档与日志条目；`check-docs-truth` 与
  `gen-dev-inventory` 接入 `npm run check`；`npm install` 自动接上 git 钩子。

### 修复

- **文档排版的两处间距缺口**：`h4` 缺 `margin-top`，紧跟代码块时贴死
  （`pre` 只有上边距、`h4` 只有下边距，两个「单边距」相接就是 0）；
  代码块后的说明文字靠 16 处行内 `style` 手工补间距。现统一进 `docs.css`。
- **宽屏下左侧导航消失（sticky 失效）**：把窄屏的 `inset: 0 auto 0 0` 改回宽屏时
  写成 `inset: auto`，这是四条边的简写，连 `top: 0` 一起清掉了 —— sticky 没有
  偏移参照就退化成普通元素，侧栏跟着页面滚走。改为 `inset: 0 auto auto 0`。
- **宽屏下左侧导航消失**：侧栏列宽只由 `html[data-sidebar-mode]` 的规则给出，
  而该属性由内联脚本在首帧前写入 —— 那个脚本常量此前只定义、未注入，
  首帧拿不到列宽，栅格塌成单列。现给 `.docs-root` 补默认列宽，
  并把脚本真正写进 `<head>`。
- **窄屏侧栏遮罩只覆盖 220px 宽**：遮罩渲染在侧栏容器内，被它的
  `overflow: hidden` 裁剪 —— 右侧区域不变暗，点空白也关不掉导航。
  现 Teleport 到 `body`。

- **侧栏 `mini` 态渲染两个按钮**：父项按钮与浮层触发器同时出现，导致
  「多一个图标」，且触发器是无样式的原生 `<button>`（2px outset 边框）。
- **浮层只渲染一层子级**：有 `children` 的项点了没反应。现在递归渲染，
  带 `chevron-right` 图标提示可展开。
- **打开浮层时主内容回跳到页顶**：`focus()` 把 `tabindex="-1"` 的面板
  滚进视口。加 `preventScroll: true`。
- **折叠按钮文字不居中**：flex centering 居中的是「图标 + 文字」整体，
  文字偏右 14px。改为图标绝对定位、文字独占整行。
- `UiPopover` 的 `maxHeight` 从「固定 320px」改为「上限」，高度由内容决定。
- **文档站窄屏正文宽度塌成 0**。880px 以下侧栏是 `position: fixed` 不占栅格，
  而三态列宽规则（权重更高）仍把第一列设成 0，正文被塞进 0 宽那一列 ——
  手机上整页是每行一个字。
- **`UiCard` 的 `flat` 变体在文档站失效**。`docs.css` 里有一条无层的 `.card`
  定义了内边距，稳定压过 `@layer` 里的 `.card--flat`，导致「去掉背景与边框」
  的演示与说明不一致。
- **整包缺少 `theme/` 目录**，README 却在教用它换主色。现随包提供生成器与
  色彩数学；包的 README 也去掉了「用图标（纯 HTML）」这段已不适用的说明。
- **`starter/` 三处过时用法**：去掉已废弃的 `provideIconSprite()`；深浅色存储键
  改为与 `useTheme()` 一致的 `ui-theme-mode`（原为 `ui-color-mode`，两者不通用）。

### 变更

- **文档站首页重写为「开始使用」**：定位与适用判断、运行环境、三分钟接入、
  换主色、验收、分发与授权、常见问题。「快速开始」与「下载」两页并入，
  这两页不再单独存在。
- **文档站阅读区改为后台式排版**：内容左贴边、不居中。主内容上限 1120，
  整块上限 1524（超出后右侧留白停止增长），正文到目录间隔 64。
  正文限宽 860（每行约 61 字），表格 / 代码块 / 卡片吃满 1120。
- **页内目录的显隐改按正文区可用宽判定**（容器查询），不再写视口断点 ——
  侧栏三态下同一个视口宽度会给出三种不同的可用宽。
- **`README.md` 与 `docs/README.md` 退回入口**：维护规则只在 `DEVELOPMENT.md`
  存在一份，避免同一约束在两处各说一套。

## [2.0.0] - 2026-10-26

从「设计系统」转为「有取舍的 Vue 3 组件工具包」。推荐的用法变了：不再手写
标记 + 类名，而是装包、跑生成器、直接用组件。

### 破坏性变更

- **`--radius-input` 由 8px 改为 10px**，与按钮统一。`UiInput` / `UiSelect` /
  `.textarea` / `.stepper` 的圆角都跟着变。
- **`input--sm` / `stepper--sm` 由 34px 降为 32px**，与按钮小号统一。并排
  放进筛选栏时不再有 2px 错位。
- **筛选胶囊 `.checkline__item` 由 40.5px 降为 32px**。触摸设备上视觉高度不变，
  点击区单独撑到 44px。
- **移除纯 HTML / Vue 2 支持**。只提供 Vue 3 + 构建工具的使用方式。只引 CSS
  能画出外观，但标签页、弹窗、下拉都不会动 —— 留着这条路比没有更糟。
- **主题生成器路径由 `docs/` 改为 `src/theme/`**，并新增 `ui-theme` CLI。

### 新增：表单字段组件（10 个）

`UiField` / `UiInput` / `UiTextarea` / `UiSelect` / `UiSwitch` /
`UiCheckboxGroup` / `UiRadioGroup` / `UiSegmented` / `UiFilterChips` / `UiStepper`

这批组件的共同契约：标签与控件的关联、错误与帮助文字的关联、必填与禁用语义
全部由组件接好。使用者只写「字段叫什么、值是什么、错在哪」。

此前手写这套标记必然漏掉 `for`/`id` 关联、`aria-describedby`、`type="button"`，
而且漏了不报错、页面看起来完全正常。

### 新增：其余控件（5 个）

- `UiUpload` —— 拖拽区，只负责选文件，不上传
- `UiSlider` —— 单值与双端区间，区间不交叉
- `UiCardSelect` —— 卡片式单选，带说明
- `UiMultiSelect` —— 带搜索的多选下拉，已选项折叠成 +N
- `UiDatePicker` —— 自绘日历，中文从周一开始

### 新增：主题

- `useTheme()` —— 浅色 / 深色 / 跟随系统三态，偏好存 `localStorage`
- `UiThemeToggle` —— 一行引入的切换按钮
- `THEME_INIT_SCRIPT` —— 内联进 `<head>` 可消除首屏闪白
- 跟随系统时移除 `data-theme` 属性，让 `prefers-color-scheme` 生效

### 新增：i18n

- `UiLocaleProvider` + `useUiLocale()` + `setUiLocale()`
- 内置 `zh-CN` 与 `en` 两套语言包
- 覆盖组件内置文案：aria-label、默认标题、占位提示
- `registerUiLocale()` 可注册自定义语言
- CSS 里 `content: "选填"` 改为组件渲染，否则切不了语言

### 新增：`ui-theme` CLI

```bash
npx ui-theme init    # 写配置 + 自动接线样式入口
npx ui-theme build   # 生成令牌到 src/styles/
npx ui-theme check   # 只校验
```

`init` 会在样式入口补上 `@import "ui-standards/styles"` 与
`@import "./tokens.generated.css"`，顺序由它保证。此前漏掉这行表现为
「改了主色没生效」，而且不报错。

### 新增：`UiTabs` 支持 `content`

内容可以写在 `tabs` 数组里，不必为每个标签写具名插槽：

```vue
<UiTabs :tabs="[{ id: 'a', label: 'A', content: '内容' }]" />
```

优先级：具名插槽 > `content` 字段 > 默认插槽。

### 修复

- `UiPopover` 属性透传：fragment 根导致 `class` 落不到触发器按钮上，
  新增 `.select-trigger`
- `.textarea` 覆盖 `.input--error`：文本域的错误态此前从未生效
- `UiStepper` 的 label `for` 指向不存在的 id
- 多演示岛 `useId` 冲突：不同岛的字段拿到同一个 id

### 工程

- 文档站独立为 `docs/package.json`，三栏布局（左导航 / 正文 / 右页内导航）
- 文档站演示由真实组件渲染（演示岛机制），不再手写静态标记
- 代码块一键复制
- 生成器与发布包解耦：删掉 `docs/` 后生成器仍可正常工作
- `npm run check` 新增组件文档覆盖率检查（36 个组件、六段契约）
- 测试 40 → 119 项
