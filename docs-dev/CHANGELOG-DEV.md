# 内部变更日志

> 面向维护者，按轮次记录**参考文档与代码结构**的增删改及其原因。
> 面向使用者的发版说明在根目录 `CHANGELOG.md`，两者读者不同，不合并。
>
> 每条必须写清：改了什么、为什么、依据哪份存档。
> 只追加，不修改历史条目（写错了就在下一条更正并说明）。

---

## 2026-10-26 · 转向组件工具包（v2.0.0 开发中）

**依据存档**：[`archive/2026-10-26-v2-component-toolkit.md`](archive/2026-10-26-v2-component-toolkit.md)

### 新增

| 文档 | 作用 |
|---|---|
| `DEVELOPMENT.md` | 唯一开发参考：定位、边界、组件六段契约、文档站标准、文档体系与检查机制 |
| `docs-dev/components/README.md` | 组件页模板与写作要求 |
| `docs-dev/components/segmented.md` | 首篇组件页，作为六段契约的样板 |
| `docs-dev/archive/` | 冻结的对话存档目录 |
| `docs-dev/CHANGELOG-DEV.md` | 本文件 |

### 移动

| 原路径 | 新路径 | 原因 |
|---|---|---|
| `docs/build-theme.mjs` | `src/theme/build-theme.mjs` | 它随包发布、使用方项目要调用，属于资产轴而非文档轴。留在 `docs/` 会让文档站无法独立删除 |
| `docs/color-core.mjs` | `src/theme/color-core.mjs` | 同上，且与生成器必须同目录（生成器 import 它） |

生成器内部适配：`ROOT` 由 `dirname/..` 改为 `dirname/../..`（多退一层）；
`color-core.browser.js` 仍写到 `docs/`，因为它是文档站的构建产物。

### 修改

| 位置 | 改动 |
|---|---|
| `package.json` | `files` 指向新路径；`build:theme` 脚本；新增 `./theme`、`./theme/color-core` 导出 |
| `AGENTS.md` §1 | 摘要表新增"运行环境"行；"不是 Bootstrap 式通用组件库"改为"不是全能框架" |
| `ARCHITECTURE.md` §1 | 标题"设计系统，不是 UI 框架"改为"有取舍的 Vue 3 组件工具包"；补运行环境与"做与不做" |
| `docs/quick-start.html` | **移除**"方式 C：复制文件"整节及全部引用（含故障排查表两处）；改为"为什么没有『只要样式』这条路" |
| `docs/download.html` | **移除**"纯 HTML"接入段；"Vue 3"标题改为"Vue 3（唯一支持的前端形态）"并补后端无关说明 |
| `docs/components.html` | 内容类静态结构说明：由"纯 HTML 也能用"改为"有交互的控件请用组件" |
| `docs/index.html` | 技术栈："平台无关 · 纯 CSS 变量" → "Vue 3 · 后端无关" |
| `docs/form.html` §18 | 结尾原则由"不是把所有控件都预研一遍"改为六段契约要求 |

### 移除

- 纯 HTML / Vue 2 使用承诺（全部入口）。原因：同一交互维护两套实现必然分叉，
  且 Vue 2 已 EOL。
- "不追求组件数量"的表述。原因：新方向下组件数量会增长，保留原句会与
  §8 的组件缺口清单直接冲突。

### 未落地（下一轮）

- `scripts/check-components.mjs`：按 `src/vue/index.ts` 导出对账
  `docs-dev/components/` 覆盖率，缺页面即失败
- 文档站三栏改造
- 表单字段类组件（输入 / 下拉 / 文本域 / 字段容器 / 复选 / 开关 / 分段 / 上传 /
  步进器 / 滑块）

---

## 2026-10-26 · 第二批：表单字段组件 + 演示即用法

**依据存档**：同上（`archive/2026-10-26-v2-component-toolkit.md`）

上一轮列在"未落地"里的第一、三、四项，本轮完成前两项。

### 新增组件（10 个）

| 组件 | 说明 |
|---|---|
| `UiField` | 字段容器：接好 label 关联、错误关联、必填 / 禁用语义 |
| `UiInput` | 单行输入，含尺寸、图标、单位、清除 |
| `UiTextarea` | 多行文本，含字数计数 |
| `UiSelect` | 原生下拉重绘 |
| `UiSwitch` | 开关，带 `role="switch"` |
| `UiCheckboxGroup` | 多选组，`role="group"` + 组标题 |
| `UiRadioGroup` | 单选组，`role="radiogroup"` + 自动共用 name |
| `UiSegmented` | 分段控件，`aria-pressed` 单选 |
| `UiFilterChips` | 行内筛选胶囊 |
| `UiStepper` | 数字步进器，到边界禁用对应按钮 |

### 新增能力

- `UiTabs` 支持 `content` 字段：内容可写在 `tabs` 数组里，不必为每个标签写具名插槽。
  优先级：具名插槽 > `content` > 默认插槽。这是「传数组就出内容」的最小用法。

### 新增文档

- `docs-dev/components/` 下 9 篇六段组件页：field / input / textarea / select /
  switch / checkbox-group / radio-group / segmented / filter-chips / stepper / tabs
- `docs-dev/components/README.md`：六段写作要求与硬性检查项

### 文档站

- 新增演示岛机制：`docs/src/docs/main.ts` 扫描 `[data-demo]` 挂载真实组件；
  每个岛用独立 `idPrefix`
- 新增 `docs/src/docs/demos/`：10 个 Demo 组件
- `docs/form.html`：01 / 02 / 03 / 04 / 05 / 06 / 08 / 09 / 13(分页) / 15 十处演示
  改为演示岛挂载点；删除重复的手写演示与整段内联演示脚本（约 4 KB）
- 标签页演示改为四段不同内容 —— 此前四个标签共用一段文字，
  切换后内容不变，是「演示与代码分叉」的典型

### 修复

- `UiStepper` 的 label `for` 指向不存在的 id：未接 `UiField` 传下来的 `id`。
  已接上，测试同步改为验证 `for` ↔ `id` 关联。
- 多演示岛 id 冲突：`useId()` 按 app 实例计数，多个 `createApp` 各自从 0 开始，
  导致不同岛的 label 指向同一个输入框（读屏把多个标签名连读）。
  通过 `app.config.idPrefix` 按演示名加前缀解决。
- `UiField` 的 `invalid` 由 `boolean` 改为 `true | undefined`：
  使用者写 `:aria-invalid="invalid"` 时不会再渲染出多余的 `aria-invalid="false"`。

### 测试

新增 `src/vue/__tests__/form-fields.spec.ts`：49 项，覆盖
label↔控件关联、错误与帮助文字进 `aria-describedby`、`aria-invalid` 状态、
受控值双向同步、边界禁用、组语义、`type="button"`、tabs 内容切换。
测试总数 40 → 90。

### 未落地（下一轮）

- `scripts/check-components.mjs` 覆盖率检查
- 文档站三栏改造
- 上传 / 滑块 / 多选下拉 / 卡片式选择组件

---

## 2026-10-26 · 第三批：文档站与发布包真正解耦

**依据存档**：同上

上一批把生成器从 `docs/` 搬到了 `src/theme/`，但解耦只做了一半：生成器里仍然
写着往 `docs/` 输出浏览器版色彩数学。实测把 `docs/` 删掉后，随包发布的生成器
会因 `ENOENT` 直接崩溃 —— 这是一个隐藏的反向依赖。

### 新增

| 文件 | 作用 |
|---|---|
| `docs/build-browser-core.mjs` | 文档站专用：把 `src/theme/color-core.mjs`（ESM）转成浏览器可直接跑的普通脚本，挂到 `window.ColorCore` |

### 修改

| 位置 | 改动 |
|---|---|
| `src/theme/build-theme.mjs` | **移除**浏览器版生成逻辑与 `--browser-core` 参数；只写 `tokens.generated.css` 与 `tokens.json`。不再引用 `CORE` / `OUT_BROWSER_CORE` / `BROWSER_EXPORTS` |
| `package.json` | `predev` / `prebuild:docs` 增加 `node docs/build-browser-core.mjs` |
| `src/styles/tokens.css` | 三处注释里的 `docs/build-theme.mjs` 改为 `src/theme/build-theme.mjs`（该文件随包发布，用户会看到） |
| `docs/README.md` | `color-core.mjs` 条目标注为资产路径；新增 `build-browser-core.mjs` |
| `DEVELOPMENT.md` §5 | 新增「文档站与发布包的解耦」小节：依赖方向只能是 `docs/` → `src/`，附验证方式与产物职责表 |

### 验证

- 把 `src/` + `package.json` 复制到空目录（不带 `docs/`）→ `node src/theme/build-theme.mjs` 正常通过
- 同环境跑用户侧用法 `--config=ui.config.json --out=src/styles` → 正常产出两个文件
- `npm pack --dry-run`：约 132 个文件，**零 `docs/` 文件**
- `npm run check:all` 全绿

### 仍未完成

- 文档站三栏改造
- `scripts/check-components.mjs` 覆盖率检查
- 上传 / 滑块 / 多选下拉 / 卡片式选择 / 日期组件

---

## 2026-10-26 · 第四批：v2.0.0 交付

**依据存档**：`archive/2026-10-26-v2-component-toolkit.md`

### 新增

| 类别 | 内容 |
|---|---|
| 表单字段 | `UiField` / `UiInput` / `UiTextarea` / `UiSelect` / `UiSwitch` / `UiCheckboxGroup` / `UiRadioGroup` / `UiSegmented` / `UiFilterChips` / `UiStepper` |
| 其余控件 | `UiUpload` / `UiSlider` / `UiCardSelect` / `UiMultiSelect` / `UiDatePicker` |
| 主题 | `useTheme()` / `UiThemeToggle` / `THEME_INIT_SCRIPT` |
| i18n | `UiLocaleProvider` / `useUiLocale` / `setUiLocale` / `registerUiLocale` / `zh-CN` / `en` |
| CLI | `src/theme/cli.mjs`（`ui-theme init/build/check`） |
| 文档站 | `DocsSidebar` / `DocsToc` / `docs/package.json` / 代码块复制 |
| 工具 | `scripts/check-components.mjs` |

### 修改

- `UiTabs` 支持 `content` 字段（优先级：具名插槽 > content > 默认插槽）
- 组件内置文案全部改走 `useUiLocale`，删除硬编码中文
- `components.css`：`.field__label--optional::after` 的文字改为组件渲染；
  新增 `.select-trigger__placeholder` / `.ck` / `.choice-card--disabled` /
  `.dp*`（日期面板从文档站演示样式移入正式样式）
- `DocsHeader` 的深浅切换改为使用 `UiThemeToggle`
- `main.ts`：注入三栏布局、补标题 id、挂载复制按钮
- `package.json`：`bin` 指向 CLI，`files` 改为 `src/theme/**/*`，版本 2.0.0

### 修复

- `UiStepper` label 的 `for` 指向不存在 id
- 多演示岛 `useId` 冲突（`app.config.idPrefix`）
- `useUiLocale` 在组件外调用时打 inject 警告
- CHANGELOG 段落顺序（1.4.3/1.4.4 曾倒序）

### 测试

- 新增 `v2-features.spec.ts`（29 项）、`form-fields.spec.ts`（49 项）
- 总数 40 → 119

### 未落地

- 文档站双语
- 演示岛 `data-demo` 名字写错只警告不失败

---

## 2026-10-26 · 第五批：布局重构 + 侧导航组件

**依据存档**：`archive/2026-10-26-v2-component-toolkit.md`

### 修复

- **文档站侧栏与页内导航的 sticky 失效**：根因是 `docs/docs.css` 里
  `html { overflow-x: hidden }`。任何 `overflow` 不是 `visible` 的祖先都会成为
  `position: sticky` 的滚动容器，于是 sticky 相对 `html` 生效、跟着页面滚走。
  改为 `overflow-x: clip` —— 只裁剪、不创建滚动容器。

### 布局

- 顶部横导航删除（16 个页面的 `#docs-header` 挂载点一并移除）
- logo 与导航移入左侧竖栏，整栏 sticky 满高
- 右栏顶部新增工具条（版本号 + 明暗切换），sticky
- 工具条下分两列：正文 + 页内导航（sticky）
- 新增 `DocsToolbar.vue`；`DocsSidebar.vue` 改用 `UiSideNav`

### 新增组件

- **`UiSideNav`** —— 后台侧边导航：分组、两级、图标、角标、三态
  （`full` / `mini` / `hidden`）。内部 `SideNavNode.vue` 处理叶子/父级两种形态。
  - 与路由解耦：当前项靠 `activeId` 传入，点击只发 `navigate` 事件
  - 与权限解耦：不做过滤，使用方裁剪好 `groups` 再传
  - `mini` 模式子级用 `UiPopover` hover 弹浮层
  - 样式进 `src/styles/components-structure.css`（随包发布）

### 修改

- **`UiTabs` 补 `variant` / `icon` / `count`**：药丸式成为组件能力，
  不再需要手写 `.tabs__list--pill`；图标 `aria-hidden`，计数给读屏补「项」
- `check-overflow.mjs`：外层挂载检查由 `#docs-header .site-header`
  改为 `.side-nav` + `.docs-root__toolbar`

### 测试

- 新增 tabs 药丸式/图标计数 4 项、side-nav 9 项
- 总数 119 → 132

---

## 2026-10-26 · 第六批：消除首屏全宽闪屏

**现象**：点击导航切换页面时，正文先以全宽铺满、随后才缩进到栅格列内。

**根因**：外壳（`.docs-root` 三栏结构）是在 `main.ts` 运行时用 JS 包裹生成的。
HTML 先完成解析并渲染第一帧（此时正文是全宽的 `.container`），JS 挂载后才
把它塞进栅格 —— 浏览器重排，用户看到「全屏 → 缩进」。MPA 每次导航都重走。

### 修改

| 位置 | 改动 |
|---|---|
| `src/vue/theme/init-script.ts` | **新增**：主题初始化脚本与存储键单独成零依赖模块（构建配置在 Node 侧也要 import，不能带 vue 依赖） |
| `src/vue/theme/useTheme.ts` | 改为从 `init-script.ts` 转出，使用方 API 不变 |
| `docs/vite.config.ts` | 新增 `docs-shell` 插件：`configureServer` 中间件（dev）+ `closeBundle`（build）双路注入外壳与主题脚本 |
| `docs/src/docs/main.ts` | `mountLayout` 改为填充已有挂载点，不再运行时包裹容器 |

### 关键细节

- **dev 与 build 走不同路径**：dev 不做完整 HTML 转换管线，`transformIndexHtml`
  在 MPA 下也不保证对每个入口触发（实测 16 页全部绕过）。因此 dev 用
  `configureServer` 中间件 + `server.transformIndexHtml`，build 用 `closeBundle`
  直接改写产物文件。
- **各页正文闭合模式不统一**：有的 `</div>` 紧跟页脚注释，有的隔空行，
  有的前面还有内联 `<script>`（且脚本里含 `</div>` 字符串）。定位方式改为
  「页脚注释之前、最后一个行首 `</div>`」。
- **仓库 HTML 是 CRLF**：所有标记匹配都用 `\r?\n`，写死 `\n` 会静默匹配不到。
- **注入幂等**：`injectShell` 先检查 `id="docs-sidebar"`，避免 dev 中间件与
  `transformIndexHtml` 重复注入导致主题脚本执行两次。

### 验证

- dev 与生产产物中 16 页全部带外壳，结构均为
  `.docs-root > .docs-columns > .container`
- 逐页脚本校验容器确实嵌在 `.docs-columns` 内，16/16 正确
- 生产产物实测：栅格 `220px 1045px`、侧导航与工具条均已挂载、sticky 生效
- `npm run check:all` 全绿

---

## 2026-10-26 · 第七批：组件页拆分 + 侧栏修复

**依据存档**：`archive/2026-10-26-v2-component-toolkit.md`

### 修复

- **侧栏隐藏后无法恢复**：`DocsToolbar` 的展开按钮写好了但没接线（死代码）。
  新增 `docs/src/docs/shell-state.ts` 承载共享状态 —— 侧栏、工具条、遮罩、Esc
  都读写同一份，形态持久化与窄屏强制收起也走同一处。
  窄屏覆盖层补了点遮罩关闭与 `Esc` 关闭。
- **侧栏项多了找不到当前页**：`UiSideNav` 暴露 `scrollActiveIntoView()`，
  侧栏挂载后自动滚到当前项（`block: "nearest"`，已在视野内不滚）。

### 新增

- **`UiSideNav` 一级默认图标**：`defaultIcon` 属性（默认 `circle`）。
  一级项没配 `icon` 时用它 —— mini 形态只剩图标，没有兜底整栏空白；
  统一图标也提示使用者该配图标。二级项不兜底（有文字）。
- **`UiSkeleton` 预设布局**：`preset` = `card` / `list` / `table` / `paragraph`，
  配 `rows` / `columns`。单块用法不变。
- **`docs/build-component-pages.mjs`**：Markdown 单一源 → 组件页生成器。
  - 零依赖的极简 Markdown 渲染（标题/段落/列表/表格/代码块/引用）
  - `<!-- demo: xxx -->` 占位 → 演示岛挂载点
  - 生成 `docs/src/docs/component-nav.ts`（侧栏数据）
  - `--check` 模式接入 `npm run check`
- **37 个组件页**：`docs/components/*.html`，每个六段 + 演示 + 可复制代码
- **15 个新演示岛**（`DemoExtras.ts`）：empty / skeleton / card / breadcrumb /
  list / steps / tooltip / icon / prose / page-head / visually-hidden /
  modal / drawer / popover / toast

### 修改

- `UiSideNav` 支持**三层**（原来只支持两级）：`expandedIds` 由单个 id 改为集合，
  展开一个分类不再收掉另一个；当前项的祖先链自动展开。
- `components.html` 降级为**总览页**：保留「怎么用」「Composable」「组件开发约定」，
  新增分类索引卡片（数据来自 `component-nav.ts`，不另抄清单）。
  浮层类 / 结构类 / 内容类 / 工具类 / 页面骨架四节拆到各组件页。
- `vite.config.ts`：`PAGES` 动态纳入 `docs/components/*.html`；外壳注入改为
  递归扫描（组件页在子目录，只扫顶层会漏 37 页）。
- `check-overflow.mjs`：`readPages` 扫组件目录，覆盖 16 → 53 页。

### 删除

- `docs/src/docs/DocsHeader.vue` —— 顶部导航删除后已无引用，死代码。

### 关键细节

- 生成器里 `<!-- demo: -->` 的判断必须放在循环**最前面**：段落分支会吞掉任意
  非空行，放后面永远轮不到。
- Markdown 源是 CRLF 时行尾带 `\r`，匹配一律先 `trim()`。
- `pageTemplate` 的解构参数名必须与渲染结果一致 —— 曾写成 `body` 而实际叫
  `html`，导致整页输出 `undefined`。

### 验证

- 37 个组件页：六段齐全、演示挂载成功、表格与代码块正常、复制按钮可用
- 侧栏：当前项高亮、祖先链自动展开、15 个组件链接可见
- `npm run check:all`：53 页 × 11 档 = 583 组合无溢出，136 项测试通过

### 补充（同批）

- 37 个组件页全部补上演示岛（新增 15 个，含上传/滑块/卡片式/多选/日期/
  页头/页脚/侧导航/主题/语言）
- 工具条「展开导航」按钮改为在 **mini 与 hidden 下都显示**：mini 下也需要
  一个直接回 full 的入口，点两下才展开没有意义
- `component-nav.ts` 去掉 `slugs` 中间字段，只保留 id / title / items

---

## 2026-10-26 · 第八批：布局细节修复 + v2.0.0 发布

### 修复

- **右侧页内导航消失**：`injectShell` 切片时漏掉了 `.container` 自己的闭合
  `</div>`，导致 `SHELL_CLOSE` 的收尾逐个错位 —— 目录被塞进正文容器内部、
  `.docs-root` 没有闭合。实测目录宽度 801px（应为 180）、top 3425px（应为 64）。
- **首帧侧栏空白**：以前 Vue 挂载前左列是空的，观感是「右侧内容先出现、
  左侧导航后出现」。现在外壳注入时带静态占位（品牌 + 灰色骨架），
  栅格列宽由 `<head>` 里写入的 `html[data-sidebar-mode]` 决定，
  不再依赖 `:has()` 等组件挂载后才成立。
- **组件页标题重复**：模板里渲染了 h1，Markdown 的 h1 又渲染一次。
  现在模板只留面包屑，标题由 Markdown 提供。
- **侧栏组装件显示英文名**：导航标题去掉 `Ui` 前缀与组件名
  （`UiField 字段容器` → `字段容器`），页面标题仍保留全名。

### 修改

- **一级导航全部配图标**：15 个页面项各配了一个 Tabler 图标
  （home / player-play / palette / layout-grid / cursor-text / square /
  star / sun-high / moon / file-text / box / list-search / photo /
  terminal / download）。
- **表单页与表单组件合并**：「表单」这一项下直接挂 15 个表单组件，
  不再分成「表单页」+「组件 · 表单字段」两个入口。读者不用在两处之间来回找。
  其余组件仍按分类收在「组件」下。

### 已知

- 生成器对 CRLF 文件敏感：`injectShell` 与 Markdown 解析都必须用 `\r?\n`
  或先 `trim()`。本轮有四处替换因写死 `\n` 而静默失败。

<!-- docs-flow:effective -->

> **规则生效点。** 下面第一个条目起，本日志执行「每条对应一份存档」：
> 每个条目必须有「依据存档」行；没有决策的轮次写 `依据存档：无新决策`。
> 此标记之前的条目是汇总引用，不为它们补写存档 —— 那等于伪造记录。
> 规则本体见 `DEVELOPMENT.md` §9。

## 2026-10-26 · 文档站收口与布局修复

**依据存档**：[archive/2026-10-26-文档站收口与布局修复.md](archive/2026-10-26-文档站收口与布局修复.md)

### 新增

- `scripts/lib/component-docs.mjs`：组件文档的解析层，供 `check-components` 与
  `gen-dev-inventory` 共用 —— 两份各写一遍正则会让两个脚本互相矛盾。
- `scripts/gen-dev-inventory.mjs`：生成 `DEVELOPMENT.md` §8 的组件清单（含 `--check`）。
- `scripts/check-docs-truth.mjs`：四条内容级检查（生成块最新 / 无历史叙述 /
  归属单一 / 存档指针有效），带 `--explain` 打印判定依据。
- `scripts/new-archive.mjs`（`npm run docs:new`）：建存档 + 追加日志条目。
- `scripts/install-hooks.mjs` + `.githooks/pre-commit`：挂在 `prepare` 上自动接钩子，
  提交前跑两条快检查。
- `docs/src/docs/demos/DemoLanding.vue`、`DemoInstallSteps.vue`：首页的两块活验证演示。
- `--side-nav-width` / `--side-nav-width-mini` 两个令牌；`UiPageHead` 的 `fluid` 属性。
- `check-overflow` 新增一条断言：探测 Foundation 是否真的加载到（CSS 变量 + 盒模型）。

### 修改

- `DEVELOPMENT.md`：§6 补命令与两个构建期陷阱；§8 组件清单改为生成块；
  §9 重写为三类文档的规则正文；§4 补首页的职责边界。
- `AGENTS.md`：退回纯索引 —— 删除 §3 的六条硬约束正文与 §4 的命令正文，改为指针。
- `docs/index.html`：重写为「开始使用」。定位与适用判断、运行环境、三分钟接入、
  换主色、接上之后长这样、分发与授权、常见问题、接下来去哪。
- `docs/docs.css`：阅读区改为整体居中；目录显隐改用容器查询；窄屏用属性前缀
  覆盖三态列宽；删除 `.card` 重定义。
- `docs/README.md`、`README.md`：退回入口，维护规则只留在 `DEVELOPMENT.md`。
- `src/styles/index.css`：把 `@layer a,b,c;` 移到全部 `@import` 之后 ——
  它写在前面会让 Vite 静默丢弃整批带 `layer()` 的导入。
- `src/styles/components-structure.css`：`.side-nav` 宽度改引用公共令牌。
- 静态卡片统一加 `card--pad`（38 处）；组件页生成器的模板未变，是产物重生成。
- `starter/`：去掉废弃的 `provideIconSprite()`，深浅色存储键改为 `ui-theme-mode`。
- `scripts/build-package.mjs`：整包纳入 `theme/`（README 教了用它换主色却没带），
  包 README 去掉「用图标（纯 HTML）」段与硬编码计数。

### 删除

- `docs/quick-start.html`、`docs/download.html`：并入首页。
- `docs/demo/download.css`、`docs/src/docs/quick-start.ts`：随页面一并删除。
- `docs/README.md` 里与 `DEVELOPMENT.md` 重复的维护约定段。
- `DEVELOPMENT.md §8` 手工维护的「当前缺口」表（7 处与实际相反）。

### 补记（同轮返工）

替换布局区块时把 `.docs-toc__*` 六条规则整段删掉了，页内目录退回浏览器
默认外观（蓝色带下划线、无竖线、无层级缩进）。同轮修正：

- 恢复 `.docs-toc__title` / `__list` / `__link` / `__item--h3 __link` /
  `__link:hover` / `__link--active`，默认色降到 `--text-muted`
  以强化「目录弱于主导航」。
- 布局从居中版式改为**后台式**：内容左贴边、主内容上限 1120、
  整块上限 1524（超出后右侧留白停止增长）、正文到目录间隔 64。
- 正文限宽 860（每行约 61 字），表格 / 代码块 / 卡片吃满 1120。
- 页脚容器改为跟随主内容左边缘，三种侧栏形态各算一次。
- 目录显隐阈值改为 1044（含左右留白 2×40），修正漏算导致的
  「中间一段目录仍显示、正文反被压到 656」。
- 新增 `scripts/check-docs-classes.mjs`：模板里的 `docs-*` 类必须在
  `docs.css` / `nav.css` 有定义，已接入 `npm run check`。

### 新增组件（同轮）

- `UiStepTabs` + `StepTabItem` 类型：可点击的步骤导航，tablist 语义、
  roving tabindex、← →、Home / End、无默认插槽。
- 样式在 `components-content.css` 的 `.step-tabs*`，与 `.steps` 共用圆点语汇；
  连接线用 `--border-default`（`--border-subtle` 在 16px 短线段上看不见）。
- i18n 新增 `stepTabs.label`（zh / en）。
- 文档页 `docs-dev/components/step-tabs.md`，六段齐全，含「与 `UiSteps` 的区别」。
- 6 个行为测试：默认选中、点击切换、roving tabindex、方向键循环、
  Home / End、受控模式、`start` 起始序号。
- 首页「三分钟接入」改由它承载四步，不再「上面一个步骤条 + 下面平铺四段」。

## 2026-10-27 · 颜色页收口与对比度检查

**依据存档**：[archive/2026-10-27-颜色页收口与对比度检查.md](archive/2026-10-27-颜色页收口与对比度检查.md)

### 新增

- `scripts/check-contrast.mjs`：逐页、浅色 + 深色双模式算文字对比度，
  低于 3:1 失败、3–4.5:1 提示。已接入 `npm run check:all` 与 `check:contrast`。
- `scripts/lib/docs-pages.mjs`：页面清单与预览服务的共享实现，
  `check-overflow` 与 `check-contrast` 共用，避免各维护一份解析。
- `--color-on-main` 令牌：压在语义色 main 上的文字色，深色模式自动翻成深字。
- `.prose .note--success` / `--error` / `--info` 三个发布变体
  （原来只有 `--warn`）。

### 修改

- `docs.css`：裸 `h1–h4 { color }` 不再覆盖自带文字色的表面
  （`.dark-panel` / `.tint-box` / `.card` / `.demo__darkstage`），
  修掉「深底上的近黑标题」（实测 1.46:1）。
- `docs.css`：页内目录的链接与标题改用 `--text-secondary`
  （`--text-muted` 只有 2.88:1，12px 文字需要 4.5:1）。
- `docs/demo/colors.css`：文字色样本的底板改为跟随主题，
  修掉深色模式下「浅字压白底」（1.1:1）。
- `docs/colors.html`：删 03「配色只有两层」整节；06 语义色压掉两套论证、
  删 token 表的「值」与「对比度」列、删教用户手写 CSS 的代码块；
  09 深色模式压成两行指引。整页 14,136 字 → 7,757 字。
- `docs/theme.html`：删与颜色页重复的 03 整节。
- `components.css`：`--text-muted` 从四处正文位置撤出（字符计数、滑块刻度、
  「选填」标记、`btn--danger` 的字色改为 `--color-on-main`）。
- `layout.html` / `typography.html` / `dark.html`：压缩三处最啰嗦的论证。
- `check-docs-truth.mjs`：历史叙述检查从「参考文档」扩展到「规范页」，
  扫描范围 40 + 13 个文件。
- `check-docs-truth.mjs`：新增小节序号连续性检查 —— 删节后没重排后续编号会失败。

### 删除

- 「副色 / 第二品牌色」概念在全仓的 6 处表述
  （`colors.html`、`theme.html`、`index.html`、`theme.config.json`、
  `color-core.mjs`、`build-theme.mjs`）。
- 颜色页里「为什么不让语义色跟随主色」的明度 / 彩度实测表与两段 note。
- 三处失效的交叉引用：`theme` 内部「见本页第 06 节」→ 04、
  `patterns` 的「主题页第 06 节」→ 04、`form` 的「组件页第 04 节」（该节从未存在）
  → 「各自的组件页」。

## 2026-10-27 · 后台式页脚与回到顶部

**依据存档**：[archive/2026-10-27-后台式页脚与回到顶部.md](archive/2026-10-27-后台式页脚与回到顶部.md)

### 新增

- `UiBackToTop` + 4 个行为测试：悬浮右下角的正圆图标按钮，滚过 400px 出现；
  Teleport 到 body、passive + rAF 节流、`prefers-reduced-motion` 用瞬时跳转。
- `--topbar-h` 令牌（48px）：侧栏品牌区、右侧工具条、目录 sticky 偏移
  与最大高度四处共用。
- `UiSiteFooter` 的 `compact` 属性：只有一行（品牌 · 版权 · 版本），
  不渲染链接栏。
- i18n `backToTop.label`。

### 修改

- `side-nav__brand` 高度 56px → `var(--topbar-h)`，与右侧工具条对齐。
- `docs.css` 三处硬编码 48px → `var(--topbar-h)`。
- `DocsFooter`：去掉五个链接分组与 tagline，改为 `compact` 形态。
- 外壳注入：页脚移进 `.docs-root__body`，成为内容列的最后一个子项；
  页面源码里的 `<div id="docs-footer">` 由外壳接管并摘除，
  避免两个同 id 挂载点。
- `docs/nav.css`：页脚不再按侧栏宽度补缩进（它已在内容列内）。

### 删除

- `FOOTER_GROUPS` 与 `FooterGroup` 接口 —— 页脚链接是左侧导航的第二份展示。
- 页脚里的「回到顶部」链接。

### 修复（同轮）

- `SideNavNode` mini 态：把图标放进 `UiTooltip` 而不是与它并列。
  并排时 tooltip 的空包裹盒既让图标偏左半个 gap（实测 4px），
  本身又是 0×0（hover 命中不了，tooltip 从未出现）。补 1 个测试。


- 阅读区从两列栅格改为 `display: block` + 目录绝对定位。
  页面有多个顶层区块时（`layout.html` 的 `.container` / `<section>` / `.stage`），
  第 3 个之后的区块会被排进 180px 的目录列，下半截整块塌陷。
- `check-overflow.mjs` 新增断言：顶层区块宽度 < 300px 即失败，
  宽档（≥1024）逐页检查。

## 2026-10-27 · 侧栏 mini 模式与浮层修复

**依据存档**：[archive/2026-10-27-侧栏-mini-模式与浮层修复.md](archive/2026-10-27-侧栏-mini-模式与浮层修复.md)

### 新增

- `SideNavList.vue` / `SideNavFlyoutList.vue`：两个中转组件，让
  `SideNavNode` 与 `SideNavFlyoutItems` 的递归链不出现组件自引用。
- `.side-nav__flyout-chevron` 等浮层内容样式：此前完全没有，
  浮层里的项是无样式的原生按钮。

### 修改

- `.side-nav__mode-btn`：改为文字独占整行居中，图标绝对定位到左侧。
  原来 flex centering 居中的是「图标 + 文字」整体，文字偏右 14px。
- `SideNavNode`：mini 模式下只渲染浮层一个按钮。原来父项按钮与浮层触发器
  同时渲染 —— 两个图标 + 一个带 2px outset 边框的原生 button。
- `SideNavFlyoutItems`：递归渲染，有 children 的项带 `chevron-right`
  并可展开下一层。原来只渲染一层，点了没反应。
- `UiSideNav`：新增 `onNodeToggle` / `toggleFlyout`，把 mini 的浮层展开状态
  与 full 的内联展开分开（共用 `expandedIds` 会让收起再展开时出现意外内联展开）。
- `UiPopover`：`maxHeight` 从「固定高度 320」改为「上限」；`focus()` 加
  `preventScroll: true`，修掉「打开菜单时主内容回跳到页顶」。
- 2 个新测试：mini 下单按钮单图标、浮层三级展开。

### 删除

- `SideNavNode` 里的组件自引用（改为经 `SideNavList` 中转）。

## 2026-10-27 · 栅格改为固定 12 列与 mobile-first

**依据存档**：[archive/2026-10-27-栅格改为固定12列与mobile-first.md](archive/2026-10-27-栅格改为固定12列与mobile-first.md)

### 新增

- 五档断点前缀的一整套跨列类：`sm`(640) / `md`(768) / `lg`(1024) /
  `xl`(1280) / `xxl`(1440)，每档 `.g-{档}-1…12` 与 `.g-{档}-start-1…11`。
  连基础类共 138 个。
- `layout.html` §08 重写为「怎么写响应式」：场景 → 写什么 的速查表，
  含「覆盖占比的写法」「自己写断点时」「两个不要省的地方」。
- `layout.html` §07 改为纯断点表（原内容与 §08 重复且过时）。
- `DEVELOPMENT.md` §11 新增「响应式（栅格）」两条硬约定。

### 修改

- `layout.css` 的 `.grid-12`：**列数恒为 12**，不再 12→8→4。
  间距改为按档递进（16 → 20 → 24）。
- `layout.css` 全部 `@media` 从 `max-width` 翻成 `min-width`：
  `.row--stack`、`.grid-rows-12`、`.stack`、`.section`、四个预设排布。
- `.grid-products` / `.grid-news` / `.grid-split` / `.grid-auto` 改写为
  mobile-first（基础档是最窄屏的排法）。
- `layout.html` §04「① 横向 12 栏」重写：删掉「平板 8 列 / 手机 4 列」
  两张演示图与「跨列份数随列数变」的整段论证，改成断点前缀表 + 与
  Bootstrap 一致的写法示例。
- 页面内所有 `.g-md-8` 演示改为新写法（`.g-12 g-md-8`）。

### 删除

- `layout.html` §08 里的「流式字号 `clamp(24px, 4vw, 44px)`」整行 ——
  本库字号是固定阶梯，从不用 clamp，列在推荐写法里自相矛盾。
- `.grid-12` 在 1023 / 767 两档改列数的规则，以及由此派生的
  「跨列份数换算」说明。
- `renderGrids()` 里生成「平板 8 格 / 手机 4 格」的两段代码。

## 2026-10-27 · 文档站断点对齐与遮罩修复

**依据存档**：[archive/2026-10-27-文档站断点对齐与遮罩修复.md](archive/2026-10-27-文档站断点对齐与遮罩修复.md)

- **「相邻色块」这条规则原有两份拷贝**：`surfaces.html` 的 02 圆角小节
  与 `patterns.html` 的 03 章各写了一遍，措辞略不同、错法相同。
  `surfaces.html` 改为指针（指向 patterns 03），正文保留在 patterns ——
  它属于「不报错但会坏」的工程陷阱，不是圆角的刻度问题。
  这一页只管「圆角有哪几档、每档用在哪」。

  原文把「gap ≥ 圆角半径」当成硬门槛，实测是错的：`gap: 1px` 配 8px 圆角
  就没有凹槽了（凹槽只在 gap 恰好为 0、两圆角相切时出现）。
  三档并列：直角贴边 / 细缝 1–2px / 彼此独立，各有适用场景，
  真正出错的只有「gap: 0 却保留圆角」一种。
  一并补上 5 行演示（三种正确形态 + 1px/2px 对照 + 错误示例），
  此前这一节只有表格没有渲染。
从 `0 2px` 改为 `2px 6px`。原来的上下为 0，
  行内背景块高度等于文字实际高度（16px 字号下 21px），色块严丝合缝贴着
  字形，看起来「被字撑满」。实测三档：0 2px → 块 21px 贴死；2px 6px →
  块 25px 有呼吸；4px 8px → 29px 已接近块级标签。
  ⚠️ 行内元素的上下 padding 不参与行盒计算，只向外溢出，所以行高不受影响
  （实测段落仍 28px）。反过来也意味着它不会自己腾空间 —— `text.css` 的
  头部注释写明「12px 及以下字号不要用 .text-mark」，小字强调改用 .text-em。

### 修复

- 侧栏选中项改为「白字 + primary-500 实心块」。此前的「品牌色文字 + 浅底」
  在深色下 `--surface-tint` 已退化成中性灰（`#4b4e4d`），品牌色只剩文字
  一处点缀，整栏读起来像黑白灰。primary-500 在两种模式下是同一个值
  （`#0e7c79`），白字压它恒为 5.03:1。
  - 父级「包含当前项」不再加底：只加粗 + 品牌文字。否则点开「组件」看某篇
    文档时父级与子级会同时是两个实心块。
  - 选中项里的 badge 改白底品牌字（原用 `--action-primary`，浅色下与
    item 底色相同，整个融掉）。
- **选中项在悬停时丢失选中态**：`.side-nav__item:hover`（0,2,0）压过
  `.side-nav__item--active`（0,1,0），一悬停底色就变回普通项。
  补 `.side-nav__item--active:hover` 显式声明。
- **check-contrast 量到过渡中间帧**：切主题后等 150ms，而
  `--motion-color` 正好是 `--duration-fast`（150ms）。实测深色下选中项
  读到 `fg=rgb(103,170,167)`，是「浅色值 → 深色值」的 93% 位置，
  由此得出 2.59:1 的假失败（真值 5.47）。等待改为 400ms。
- **窄屏侧栏遮罩只画到 220px 宽**：它渲染在 `.docs-root__sidebar` 内，
  而那个容器 `position: fixed; width: 220px; overflow: hidden` ——
  遮罩被裁到侧栏宽，右侧区域不变暗、点击也不关闭导航。
  改为 Teleport 到 body。（`overflow: hidden` 只裁绘制、不裁命中区，
  所以点击测试会误判为「正常」。）
- **宽屏下左侧导航消失（第二个原因）**：宽屏块里用 `inset: auto` 清窄屏的
  `inset: 0 auto 0 0`，把 `top: 0` 一起清掉了 —— sticky 没有偏移参照，
  退化成普通元素，侧栏跟着页面滚走（实测滚动 2400px 后 top=-2400）。
  改为逐项写回 `inset: 0 auto auto 0`。
- `check-overflow.mjs` 新增两条断言：宽档（≥880）下侧栏宽度必须 ≥200，
  且滚动 1200px 后 top 必须为 0。并把视口切换后的等待从 90ms 加到 320ms ——
  `.docs-root` 的 `grid-template-columns` 有 transition，视口一变会先量到
  中间值（实测 201px 而非 220px），造成假报。
- **宽屏下左侧导航消失**：`.docs-root` 的列宽只由 `html[data-sidebar-mode]`
  前缀规则给出，而该属性依赖的 `SIDEBAR_MODE_SCRIPT` 只定义未注入 ——
  首帧拿不到列宽，栅格塌成单列。给 `.docs-root` 补默认列宽，
  并把脚本真正写进 `<head>`。
- `docs.css` 三处旧三态列宽规则与新加的两档规则重复，删掉旧的三处。
- `nav.css` 全部 `#docs-header` / `.site-nav--docs` 规则是死代码
  （顶部横导航已删），连带的三个 `max-width` 断点也从未生效。整份重写，
  只剩品牌标记与页脚挂载点。

### 修改

- 页脚的 `compact` 变体改为跟随明暗。此前它整套颜色是深色方案的值
  （背景 `--color-ink-800` 固定深绿、文字用 `--color-neutral-100/300/400`），
  移到内容列之后就成了浅色页面里的一块深色 —— 与顶部工具条不一致。
  现在背景用 `--surface-page`、文字用 `--text-secondary`。
  ⚠️ 完整形态（非 compact）仍固定 ink-800，那是产品页脚的刻意选择：
     它在深浅两种模式下都该是页面最深的一层。两种意图不同，不要互相套用。
- compact 页脚高度对齐左侧「收起导航」条：`min-height` 用与侧栏底部区
  相同的算式（`control-h-sm + 2×space-2 + 边框`），两边顶边线连成一条。
  原高度 62 对应侧栏 49，差 13px。
- `docs.css` 删掉一条重复的 `border-top`（已挪进 compact 变体）。
- 表面页 §04「间距」重写为「什么元素用什么间距」，并删掉 4 个死别名。
  - 原节列 13 档刻度 + 7 个语义别名 + 一份 `<pre>` 声明拷贝，三份讲同一件事，
    且全节没有一个「用哪个类」。库里根本没有间距工具类（`utilities.css`
    只有 `u-sr-only` 一类），读者容易以为存在 `p-4` / `mt-3`。
  - 新结构：开头一句「不提供间距工具类」→ 元素/组件对照表（每行指向能直接用的类）
    → 解剖图演示（一个真实卡片标出三处间距）→ 刻度本身 → 自己写样式时。
  - 删掉 `--space-inline` / `--space-field` / `--space-stack` / `--space-block`：
    标称「实现时用这一组」，实际库里 0 引用，组件用的是原始刻度（52 处）。
    只保留有消费者的 `--space-grid` / `--space-card` / `--space-section`。
  - 底部警告改为两档：布局间距只走刻度；组件内部的 1–3px 字形补偿是例外，
    但只准留在组件样式里。原句「没有 2px、6px、10px 这些值」与库内 ~25 处
    实际用法直接矛盾。
- `base.css` 补上裸 `a` 的四态样式。此前 base.css 一条 a 规则都没有 ——
  只有 `.prose a`（限长文容器）与 `.link-brand`（要加类），
  于是任何裸链接都落到浏览器默认：未访问 `#0000EE` 蓝、
  `:visited` `#551A8B` 紫、`:active` `#EE0000` 红，且换主色不跟随。
  现在 `a` / `a:visited` 同色（`--text-brand`），`a:hover` / `a:active`
  只加粗下划线到 2px、不改颜色；`a:focus-visible` 给焦点环。
  visited 不单独取色的理由：变色适合链接列表（搜索结果、文档索引），
  正文链接不是这个场景，而浏览器默认紫色在一套品牌配色里很突兀。
- `docs.css` 修文档排版的间距缺口：
  - `h4` 缺 `margin-top`（全站此前没有 h4，所以没暴露）。它紧跟代码块时
    间距为 0 —— `pre` 只有 `margin-top`、`h4` 只有 `margin-bottom`，
    两个「单边距」相接就是零间隙。
  - 新增 `.code-block + .sub` / `.tablewrap + .sub` / `.note + .sub`
    相邻选择器（12px），替代 16 处行内 `style="margin-top:var(--space-3)"`。
    ⚠️ 必须写 `.code-block + .sub` 不能写 `pre + .sub`：每个 `<pre>` 在运行时
    被包进 `.code-block`，`pre` 的兄弟是那层包裹盒，写 pre 永远匹配 0 个。
- `docs.css` 断点方向改为 mobile-first：
  - 标题降档：`max-width: 767px` → 基础档写小字 + `min-width: 768px` 放大
  - 外壳（侧栏变覆盖层）：`max-width: 879px` → 基础档写覆盖层 + `min-width: 880px` 恢复栅格
  - 现在 `docs/nav.css` 与 `docs/docs.css` 各 0 处 `max-width`
- `check-overflow.mjs` 视口从 11 档扩到 15 档，覆盖五档栅格断点与外壳断点的
  **两侧边界**（639/640、767/768、879/880、1023/1024、1279/1280、1439/1440）。
- `DEVELOPMENT.md` 写明：**外壳断点与栅格档位是两套**，只有方向共享。

## 2026-10-28 · 自注册图标演示补实

**依据存档**：[archive/2026-10-28-自注册图标闭环.md](archive/2026-10-28-自注册图标闭环.md)

### 新增

- **演示岛 `registered-icon`**（`DemoRegisteredIcon`）：现场注册 `rocket` /
  `wide` / `my-brand` 三个图标，用真实组件渲染出六种取用方式 ——
  默认尺寸、换尺寸、非 24 视框、品牌、`UiIconButton`、与内置图标混排。

### 修改

- **图标页第 10 节「使用」补演示。** 这一节此前只有代码块，没有任何渲染结果 ——
  又是「有代码没效果」。现在代码上方挂演示岛，六个位置与六行代码一一对应，
  注册的名字也完全对齐（`rocket` / `wide` / `my-brand`）。
- **示例图标从 `shield-check` 改为 `rocket`。** `shield-check` 在精选集里，
  拿它当「自注册」的示例等于在教人覆盖内置图标，与上一节「内置的不必自己加」
  自相矛盾。`rocket` 是真 Tabler 名字且不在精选集里，是正确示例。
- **演示里「与内置图标并排」那一格真的混入了内置图标。** 上一版那格只有
  `rocket`（自注册），标签却写「和内置图标混用」—— 名不副实。现在并排两个按钮：
  `download`（精选集里的）与 `rocket`（自注册的），证明两者写法与视觉粗细一致。
- **`UiIcon.size` 的说明补一句**：非正方形视框按最长边等比缩放，不拉伸。
  演示里 `wide` 是 32×24 视框，`:size="32"` 渲染成 32×32 —— 这是 `width` /
  `height` 同时设成 size 的自然结果，不是缺陷，但文档要写明。

---

## 2026-10-28 · 自注册图标：闭环

**依据存档**：[archive/2026-10-28-自注册图标闭环.md](archive/2026-10-28-自注册图标闭环.md)

### 新增

| 项 | 内容 |
|---|---|
| `registerIcons` 对象形态 | `{ body, viewBox }`，支持非 24×24 视框。字符串形态仍是最短写法 |
| `getIcon()` | 返回 `{ body, viewBox }`，供上游工具用 |
| `listIcons()` | 已注册的全部名字（含内置），回答「我加了哪些」 |
| `DEFAULT_VIEW_BOX` | 常量 `"0 0 24 24"` |
| `BuiltinIconName` 等三个类型 | 从 `data.generated.ts` 生成，`UiIcon.name` 与 `UiIconButton.icon` 都用了 |
| 选择器「导入已有文件」 | 读回上次导出的 `my-icons.ts`（.ts / .js / .json），合并进已选 |
| 选择器「内置」标记 | 网格与 chip 都标出精选集里已有的名字 |

### 修改

- **`registerIcons` 改成响应式。** 表从普通对象改成 `Map` + 一个版本 ref，
  `getIcon` / `hasIcon` / `listIcons` 都读它。此前挂载之后再注册，表里查得到
  但 DOM 不更新 —— 异步注册（接口返回、路由懒加载）会静默失败。
- **`UiIcon` 自动识别填充图标。** 规则：标记里带 `fill="currentColor"` 且
  不含 `stroke=` 即按填充渲染。内置 9 个 `-filled` 全部命中，329 个线性图标
  零误判。`filled` 属性改为可选，显式传值时压过自动判断。
- **`UiIcon` 用 `getIcon()` 的 viewBox 渲染**，不再写死 `0 0 24 24`。
- **`UiIcon` 名查找失败时 `console.warn` 一次**（同一名字只警告一次）。
- **图标墙改由 `UiIcon` 渲染**（新增 `docs/src/docs/demos/IconWall.vue`，
  以及 `DemoIconWall` / `DemoBrandWall` 两个包装）。此前手写 `<svg><use>`，
  `-filled` 图标被 `.icon` 描一圈边，展示的比实际用上去胖一号。
- **图标选择器的选中项连标记一起存**（`localStorage` v2 键，读取时兼容 v1）。
  只存名字的话，刷新后已选清单画不出图标 —— 对应分片可能一个都没拉过。
  从 v1 迁移过来的选中项会在启动时补拉一次。
- **选择器导出的文件带版权声明**：Tabler 那行写全 `Copyright (c) 2020-2026
  Paweł Kuna`，品牌图标单独一行说明 CC0。
- **`tabler.svg` 文件头补版权声明**：原头只写了「授权：MIT（需保留版权声明）」，
  却没有声明本身。MIT 要求版权声明随副本分发。
- **`README.md` 新增「图标」一节**：内置名字清单的位置、`registerIcons` 用法、
  选择器地址、`listIcons` / `hasIcon`。此前包内两份文档一个字都没提图标能力。
- **文档站正文列表补样式。** 基础层 `* { padding: 0 }` 把列表的缩进一起清了，
  序号和圆点跑到内容框外看不见。`docs.css` 补 `ul`/`ol` 的 `padding-left`、
  项间距与嵌套缩进，排除 `.md-list` / `.pick__list` 等自带排版的列表。

### 修改（续）

- **图标页与选择器页收紧为商用文档写法。** 规范页是给要动手的人查的，不是
  论证现场。删掉设问式小节名（「为什么必须分成两套，不能合成一套」「为什么不在
  运行时调 API」），把结论并入表格或一句陈述；合并重复的注册说明；去掉
  「此前…现在…」的叙述。图标页 469 → 361 行，事实一条没少。
  选择器页的「三步」从三行散文收成一行，注册说明只留一份。

- **但收紧过头了：示例用法补回来。** 上一轮把选择器页的用法压成一句行内
  `<UiIcon name="rocket" />`，把「注册完怎么取用」这一整块压缩成了文字。
  现在两处都恢复成可复制代码：
  · 选择器页 01 节：注册之后四行示例（默认尺寸 / 换尺寸 / 品牌 logo /
    做成按钮）+ 一行放进按钮的写法
  · 图标页「手动注册」补 `import` 与 `// src/main.ts` 标注 —— 原来只有裸
    `registerIcons({...})`，读者不知道从哪 import
  · 图标页「使用」补四行示例，含非 24 视框的 `wide` 与混用内置图标的写法

  区别在于：现在只保留「怎么用」，不解释为什么这么设计。

### 修改（续）

- **内置图标在选择器里不可选。** 上一版只是标「内置」并加提示，实际仍能点 ——
  使用者点下去就得到一份遮蔽内置图标的副本。现在整格 `aria-disabled="true"`、
  虚线边框、名字划掉、角标「已内置」，点击另有 JS 守卫（`is-builtin` 直接 return）。
  用 `aria-disabled` 而不是 `disabled`：仍可聚焦、仍会被读屏念出来，
  使用者才知道「这个不用加」，而不是遇到一个凭空不能点的格子。
- **工具栏加「隐藏内置」开关。** 搜索常见词时内置格能占掉一半结果。
  默认关着 —— 先让人看到「这些已经不用自己加」。
- **状态行报出内置数量**：「命中 3 个，已显示 3 个（其中 1 个已内置，不可选）」。
- **导入旧文件时跳过内置并报出来**：「导入 2 个，3 个已内置、不用自己带」。
  旧文件里可能含已内置的名字（上一版还能选），静默丢掉会让人以为导入失败。
- **导出的文件带 `registerMyIcons()`。** 原先要写两行 `registerIcons`，
  现在一行 `registerMyIcons()` —— 界面图标与品牌图标一起注册。文件头也写明
  「注册的是整个文件，不需要每加一个图标就再写一次」。
- **文档补「注册之后怎么用」。** 此前只写了怎么注册，没写注册完怎么取用 ——
  「是什么类名」这个问题完全没答案。现在明确：没有类名，图标是 SVG 不是 CSS
  组件，名字就是唯一标识，交给 `UiIcon` 的 `name`；尺寸颜色由组件与 `.icon` 管。

### 修改（续）

- **底部操作条的「已选」改成图标条。** 原来印的是名字串
  （`alert-octagon-filled、alert-triangle-filled`）—— 挑完最后一眼要确认的是
  「加对了没有」，名字认不出来，图形认得出来。现在显示最近 8 个图标的图形，
  倒序（刚点的最左），超出折叠成 `+N`。完整名字在 03 节的 chip 上，那里同时有
  图标与名字，用于精确核对。
  - 导入结果、导出进度这类临时消息占用同一块位置，2.6 秒后回到图标条 ——
    两件事抢同一个位置比并排更省高度。
  - 图标的 `aria-hidden` 由 `iconSVG()` 给出，容器不再整体遮住，
    否则放在这里的临时消息读屏也会跳过。消息容器加 `role="status"`。

### 删除

- `docs/icon-picker.html` 里整段图标墙内联脚本（由 `IconWall.vue` 取代）。

### 顺带校正

- `.ip-cell` 的「内置」角标与 chip 内图标让选择器的视觉语言与图标墙一致。
- `docs/demo/icons.css` 的尺寸说明改用 `--text-heading` / `--text-secondary`
  两档，不再用 `--text-muted`（页面底上 2.88:1，12px 正文不够）。

## 2026-10-28 · 图标页收口与 UiIconButton

**依据存档**：[archive/2026-10-28-图标页收口与-UiIconButton.md](archive/2026-10-28-图标页收口与-UiIconButton.md)

### 新增

| 项 | 内容 |
|---|---|
| `UiIconButton` | 纯图标按钮。`icon` + `label` 必填，`size` md/sm 只改盒子（图标恒 20px），`tone` neutral/danger，`type` 默认 `button` |
| `.icon-btn--danger` | 破坏性操作的图标按钮配色。只换颜色，不动尺寸与点击区域 |
| `docs-dev/components/icon-button.md` | 六段契约 + 演示岛 `icon-button` |
| `DEVELOPMENT.md` §8 末「给精选集加图标（维护者）」 | 三个生成脚本的用法、`--add` / `--full` 的适用边界、可复现性说明 |

演示岛新增三个：`icon-interface`（04 组件接口，六个属性各一个渲染样例）、
`icon-sizes`（05 尺寸，替换原先手写的 `<svg><use>`）、`icon-button`（08 用法）。

### 修改

- **图标页 04 节补演示**：原文只有一段代码，讲的就是「五个属性各长什么样」，
  却一个都没渲染。
- **图标页 05 节改为演示岛**：原为手写 `<svg class="icon icon--16"><use
  href="../src/icons/tabler.svg#i-search">`，图标改名后不会有人发现它是空的。
- **图标页 09 无障碍**：纯图标按钮的推荐写法从 `aria-label="…"` 改为
  `UiIconButton label="…"`；补一句 `label` 必填、漏了在类型检查阶段报错。
- **图标选择器「已选」改为底部常驻操作条**：`.container` 的最后一个子元素 +
  `position: sticky; bottom: 0`。选中数 / 已选名字 / 清空 / 导出同条显示。
  包含块必须够高 —— 塞进 section 03 就只在页面最底部那一小段吸底。
- **选择器「清空」从工具栏挪到操作条**，并在无选中时一并禁用。
- **回到顶部气泡在图标选择器页抬升**：操作条占着右下角，气泡会压住「导出文件」。
  抬升量由 `ResizeObserver` 实测写进 `--ip-bar-h`，不写死数字。
- **表单页两处 `<use href="…/tabler.svg#i-…">` 改为 `<UiIcon>`**
  （输入框图标、按钮图标）。
- **演示岛摆位改为行内 `display:flex; flex-wrap:wrap`**：`docs/demo/components.css`
  的 `.cdemo__row` 只给了背景与内边距，没有 `display: flex`。图标页三个演示的
  间距、居中此前靠 `gap` 属性（在非 flex 容器里无效）。同页的
  `DemoThemeToggle` / `DemoLocaleProvider` 有同样问题，一并补上。
- **图标页尺寸演示的档位名改用 `--text-heading`**：原用 `--text-muted`
  （#949494），在页面底上只有 2.88:1，12px 文字按正文标准需要 4.5:1，
  `check-contrast` 判失败。现在档位名用 heading + medium，用途说明用 secondary。

### 删除

- **图标页 08 节的「纯 HTML」整段**（`<svg><use href="/src/icons/…">` ×2）。
  本库是 Vue 3 + 构建工具，使用方一定要构建；`docs/` 自身也跑在 Vite 上。
  这段给出的是不存在的第二条路。
- **全站 `file://` 论断**（5 处）：组件「双击 html 也能显示」、纯 HTML 在
  `file://` 下空白、选择器的 http 提示、`UiIcon.vue` 与
  `build-icon-data.mjs` / `data.generated.ts` 注释里的同一条理由。
  理由里换成仍然成立的两条：Vite 内联成 data URI 后 `<use>` 取不到 symbol
  （实测 bbox 0×0）、`<use>` 要求使用方部署 sprite 文件。
- **图标页 10 节的「情况二：进图标库共享」与「先查名字」里的仓库脚本用法**。
  `scripts/build-icons.mjs` 不在 npm 包里，使用方读了只会多一个
  「我是不是该改依赖包」的疑问。维护者流程移到 `DEVELOPMENT.md`。
- **选择器的 `.ip-actions` / `.ip-hint`** 两个类：功能并入 `.ip-bar`。
- **表单页 toast 段的「静态页」措辞**：「只有静态 HTML 能做」改为
  「要自己写结构」；组件页 toast 的「在静态页面里手写」改为「在自定义结构里手写」。

### 顺带校正

- 图标页与组件页里 `UiIcon name="close"` 改为 `name="x"` —— `close`
  不在精选集的 329 个界面图标里，照着写会渲染空白。文档自己在教一个错误的名字。

## 2026-10-29 · 预置主题与主题选择器

**依据存档**：[archive/2026-10-29-预置主题与主题选择器.md](archive/2026-10-29-预置主题与主题选择器.md)

### 新增

- `src/theme/presets.json`：十三套预置主题的唯一数据源（`default` + `onPrimary` + `presets[]`），按 OKLCH 色相从赤到紫排列。
- `scripts/build-theme-presets.mjs`：预置 → `[data-brand]` 变量块，带 `--check`，
  已接入 `npm run check`。校验 id 合法性、色值不重复、色阶不倒转不塌缩、
  动作色与品牌文字达标、深色方案达标，并强制「默认预置色 == theme.config.json」。
- `UiThemePicker.vue` + `useThemePreset.ts`：图标按钮 + 下拉菜单，写 `data-brand`，
  存 `localStorage["ui-theme-brand"]`，跨标签页同步。
- `docs-dev/components/theme-picker.md` 六段契约 + 演示岛 `theme-picker`。
- `.theme-switching` 守卫类从文档站演示样式移进 `src/styles/utilities.css`。
- `.dropdown__label` / `.theme-picker__swatch` / `.theme-picker__text` /
  `.theme-picker__line` / `.theme-picker__check` 五个类。
- `THEME_PRESETS` / `DEFAULT_THEME_PRESET` / `THEME_BRAND_INIT_SCRIPT` /
  `BRAND_ATTRIBUTE` / `BRAND_STORAGE_KEY` / `ThemePreset` 类型从包入口导出。
- `--solid-ring` / `--solid-badge-bg` 两个令牌：深色模式下实心品牌块的
  1px 半透明白色分离边，以及选中项角标的半透明叠加底色。
- `resolveBrand()` / `buildThemeVars()` / `buildDarkVars()` 增加 `options.onPrimary`
  （`"light"` / `"dark"`），用于固定实心面上的文字色并跳过自动翻转。
- `docs/theme-presets.browser.js`：给不打包的页面读预置清单（`docs/` 产物）。

### 修改

- 默认主色 `#0E7C79` → `#41B5C2`（碧青），连同 `theme.config.json`、`cli.mjs`
  的 `init` 模板、`colors.html`、`surfaces.html`、`config-spec.md`、
  `docs/README.md` 里的默认值引用。
- **预置色做背景时固定白字**：`presets.json` 与 `theme.config.json` 都声明
  `"onPrimary": "light"`。实心底用标准色（500 档）、文字固定白色，不再按
  3:1 自动翻深字，也不再为承载小号文字把底色升到 600。默认状态与「选中碧青」
  因此完全一致。
- **深色模式下预置实心底不提亮**：深品牌色不再换成掺白浅调，改由
  `--solid-ring` 提供轮廓分离（洒蓝、星灰绿、皇家紫、晶石紫压深色卡片
  只有 1.04–1.47:1）。
- **深色模式 hover / active 方向由文字色决定**：固定白字时往深走（600 / 700），
  否则往亮走。原来一律往亮走会把白字越压越糊（碧青深色 hover 只剩 2.03:1）。
- **侧栏选中项与角标改用成对变量**：选中项底 `--action-primary` + 字
  `--text-on-primary`；角标改半透明叠加（`--solid-badge-bg`），不再是
  「白底 + 品牌字」的反色 —— 那与主块对比度完全相同，主块临界时角标也临界。
- `select()` / `.btn--primary` / `.side-nav__item--active` 都带上 `--solid-ring`。
- **`check:contrast` 增加「声明成对」判据**：文字色等于 `--text-on-primary`
  且自身或祖先底色等于 `--action-primary` 时归入 declared 单独统计，
  不判失败；白字压到非品牌底仍照常失败。解析层补上 hex 形式（CSS 变量
  取出来是 `#rrggbb`，原来只认 `rgb()`）。
- `build-theme.mjs` 的「色阶明度步进比 ≤1.8」从硬校验降为提示，校验 23 → 22 项。
  碧青 1.89× 是触发点；它的其余各项全部达标，这条线卡的是观感不是可用性。
- `UiPopover.items()` 与应用面板关闭的查询同时认 `menuitem` /
  `menuitemradio` / `menuitemcheckbox`。
- `UiPopover` 点击菜单项与按 Esc 时把焦点还给触发器（`closeAndRestore()`）。
- 主题页章节重排：新增「03 主题选择器组件」，「怎么用 / 陷阱 / 校验」顺延为 04 / 05 / 06；
  「01 切换试试」→「01 预置主题」，按钮改由 `ThemePresets` 生成。
- `patterns.html` 指向主题页的「第 04 节」改为「第 05 节」。
- `docs/src/docs/DocsToolbar.vue` 工具条加 `UiThemePicker`。
- `docs/vite.config.ts` 在 `<head>` 最前面注入 `THEME_BRAND_INIT_SCRIPT`，
  注入标记改为 `/* docs:brand-init */`（`ui-theme-brand` 在主题页脚本里也有，
  用它判重会让那一页静默跳过注入）。
- `docs/theme-live.js`：检测到 `data-brand` 时不接管主色；应用自定义色时删
  `data-brand` 与存储并广播 `brandsync`；监听 `brandchange` 清掉自定义色。
- `docs/surfaces.html` 补 `color-core.browser.js` + `theme-live.js`（该页有 4 处
  `data-fill` 却一直没加载运行时，换主色后显示的是写死的旧值）。
- `DEVELOPMENT.md` §1 / §5 / §6 / §10 与「主题」小节：两条轴的表格、预置生成链路、
  22 项校验、`build:theme-presets` 命令。
- 版本 `2.2.0` → `2.3.0`。

### 变更（组件文档顺序与 UiField）

- 六段契约末两段对调：⑤ 边界、⑥ 交互与键盘。同步修改
  `scripts/lib/component-docs.mjs`（SECTIONS 与 boundaryBody 正则）、
  `scripts/check-components.mjs`、`docs-dev/components/README.md`、`DEVELOPMENT.md` §3，
  并用脚本机械换序 41 篇组件页（避免手误）。
- `field.md` 重写：外观六种状态各配一段代码 + `---` 分隔（`hr.rule` 的间距
  40px），基础用法分「包装现成控件 / 接入自绘控件」，补充插槽四个参数对应
  哪个 HTML 属性、名字可否自定义。演示岛原有 6 格与文档自相矛盾
  （合并了必填+帮助、多了文档没写的成功态），已在文档侧补齐对齐。
- `components-page.css`：`hr.rule` 间距 `--space-8` → `--space-10`，
  并去掉紧随其后的段落的上边距（否则两倍）。

### 修复（组件页演示样式缺失）

- 组件页生成模板补 `demo/form.css` 与 `demo/components.css`。此前只引
  `components-page.css`，`.demo__grid` / `.cdemo__row` 全部未定义，演示以
  默认块级排版堆叠。实测修复前 `.demo__grid` 为 `display: block`、`gap: normal`；
  修复后为 `grid` + 22px 双列。

### 修复与变更（表单组件标签关联）

- `UiSlider`：标签从 `<span class="field__label">` 改为走 `UiField`。单值模式
  `label for` 指向滑块；区间模式 `as="group"` + `aria-labelledby`，两端滑块各带
  `aria-label`。此前标签既非 `<label>` 也无 id，点标签不聚焦、读屏无字段名。
- `UiDatePicker` / `UiMultiSelect`：`labelId` 原先只生成不使用（`for` 指向不存在的
  id）。现在触发器绑定 `id`，并把 `labelId` / `describedBy` / `invalid` 接到
  `UiPopover`（透传到触发按钮）。
- `UiCheckboxGroup` / `UiRadioGroup` / `UiCardSelect` / `UiFilterChips` 改用
  `UiField as="group"`，删掉各自复制的 `legendId` / `hintId` / `errorId` /
  `describedBy` 计算；新增 `required` / `optional` 两个 prop 并在文档属性表登记。
- `UiField`：新增 `as`（`field` / `group`）与插槽参数 `labelId`；标签元素在两种
  模式下都带 id（非原生控件只能靠 `aria-labelledby`）。`defineExpose` 补 `labelId`。
- 测试：`v2-features.spec.ts` 新增 5 条（field 模式关联、group 模式关联、
  labelId 供非原生控件、v-for 逐项包裹、invalid 的 undefined 语义）。171 通过。
- 未迁移：`UiSwitch`（标签在开关右侧、`inline-flex`）与 `UiUpload`（hint 在
  上传框内部）—— 直接换会改变布局，记入 AGENTS 待办。

- 渲染器修复列表续行：`docs/build-component-pages.mjs` 原先只吃「以列表标记
  开头的行」，缩进续行被当作独立段落，生成「半句 li + 带前导空格的 p」。
  全库 107 处、33 页。现已支持续行（中文不补空格、西文补一个），残留 0。
- 注意：`p.sub` 那条 `padding-left: var(--space-5)` 的观感问题其实是这个
  解析器缺陷造成的，不要靠调 CSS 绕。

- 表格切分修复：`splitRow()` 跳过反斜杠转义的竖线，`cell()` 还原成 `|`。
  全库 23 篇文档、37 行含 `\|`，此前被裸 `split("|")` 拆成多格，
  `input` 属性表整表串行。新增断言：数据行列数 ≠ 表头列数时抛错
  （已验证无转义的裸竖线会让它失败）。
- 统计脚本口径注意：判「残留反斜杠」要用 `String.fromCharCode(92)`，
  正则里写 `/\|/` 在多层字符串转义下容易误报（本轮误报 80 处）。

- 「① 外观」改为配对布局：渲染器把「演示标记 + 紧邻代码块」合成
  `.demo-pair`（左演示右代码，`auto-fit` 响应式）。`input.md` 拆 8 个形式，
  演示岛 `DemoInput.vue` 改为按 `variant` 渲染单个形式，index.ts 用工厂注册。
- 配对实现里踩了一次：`replace(/^a|b$/g, "")` 的 `$` 只作用于最后一个分支，
  导致少删一个 `</div>`，代码块被嵌进演示格。改用捕获组取内容。
- 新增 `.demo-pair` / `.demo-pair__demo` / `.demo-pair__code` 三个类。
- 配对样式改为一卡两区：外层一张卡片，左演示透明、右代码 `surface-subtle`，
  中间 1px 分隔线（窄屏改为横向分隔线）。原先两栏各自成卡片，底色/圆角/边框
  各自为政，读起来像两块无关内容。
- 代码块在配对里用 `pre-wrap` + `overflow-wrap: anywhere` 换行，不挂横向滚动条
  （右栏只有半卡宽，一行 60–80 字符必然放不下；滚动条比换行难看得多）。
  单写 `padding` 简写会压掉 `.code-block > pre` 给复制按钮留的右内边距，
  已单独补回 `calc(var(--space-5) + 44px)`。

- 「④ 事件与插槽」规范化：事件表头 `名称/类型/触发时机` → `事件/参数/触发时机`，
  插槽表头 → `插槽/内容/位置`；全库 26 篇批量归一（列表格与事件表混用同一套
  「名称」表头，肉眼分不出哪张是哪张）。
- `input.md` 补事件代码两段、插槽配对演示（新岛 `DemoInputSlot.vue`，注册名
  `input-slot`），演示 `prefix` 的图标 / 货币符号 / 组合三种内容。
- `.demo-pair__demo` 不设 `max-height`：截断会让「左边半截、右边完整」，
  内容多的演示本来就要完整呈现。
- 待办：其余有插槽的组件页（modal / tabs / card / drawer / popover / tooltip 等）
  仍缺插槽代码示例，本轮只做了 `input`。

- `textarea.md` 整体梳理（与 `input` 同一标准）：外观拆 8 个形式、每个配
  「左演示 + 右代码」；基础用法补「计数怎么来的」「行数怎么定」；事件表补
  `@blur` / `@change` 透传示例；插槽段明确「没有插槽」并解释（中间整片是
  可编辑区，没有放额外内容的位置）。
- `DemoTextarea.vue` 改为按 `variant` 渲染单形式，index.ts 加
  `textareaVariant` 工厂与 8 个注册名。

### 文档（UiField 定位）

- `field.md` 重写：明确「用现成组件时不需要它」，`UiField` 是给自绘控件用的外壳。
  删除「包装现成控件」小节与那条 `UiInput` 示例（那段代码里根本没有 `UiField`）。
- 演示岛 `DemoFieldStructure.vue` 改用裸 `<input>`：此前塞的是 `UiInput`，
  看到的是 `UiInput` 自己的标签，与 `UiField` 无关。新增组模式一格。

### 修复（侧栏选中态）

- `.side-nav__item--active` 去掉 `box-shadow: var(--solid-ring)`。父级项也带
  `--active`（透明底），描边会在它上面画出一圈白框，与下一级实心块重叠。
- 删除 `.side-nav__sublist::before` 的左侧引导线：层级由缩进表达
  （顶级文字 20px、二级 40px），子级本来也没有图标，竖线是第三条重复线索。
- 新增 `.side-nav__item--active:not(.side-nav__item--parent)::before`：
  左侧 3px、60% 高的指示条。理由是深色下四个深预置
  （洒蓝 1.04:1、星灰绿 1.12:1、皇家紫 1.39:1、晶石紫 1.48:1）
  的实心色几乎等于侧栏底，只靠底色看不出选中。flyout 内的选中项同样加。
- 指示条加 `opacity: 0.45`：不透明时亮色模式下与侧栏底（同是白色）齐平，
  看起来像色块缺了一角。alpha 由实测选定 —— 深色下书签相对侧栏底仍有
  5:1 以上（保底作用不丢），亮色下相对块色 1.4–2:1（读作高亮而非缺口）。
- 已验证浅色 / 深色 × 多套预置下：无边框、无引导线、父级无指示条、
  书签 3×21.6px、右缘圆角、45% 透明。

### 变更（「恢复默认」改名）

- 颜色页按钮 `恢复默认` → `恢复出厂色`，补 `title` 与 `markReset()` 反馈。
  理由：主题选择器的「默认」槽 = 当前生效的项目主色（可能是自定义色），
  而该按钮正是丢弃它 —— 同名反义。
- 同步更新按钮内联注释与 URL 参数清理处的措辞（「恢复默认」→「回到出厂色」）。

### 修复（自定义主色跨页生效）

- 新增 `docs/theme-boot.js`：读 `localStorage["ui-theme-primary-css"]` 并写入
  `<style id="theme-live-vars">`。不含色彩数学，约 0.5 KB。
- `theme-live.js` 在 `apply()` 且 `persist` 时把算好的变量块存进该键，
  `reset()` 时清除；`ensureStyle()` / `clearVars()` 改为按 id 查元素，
  避免与 boot 脚本各建一份。
- `docs/vite.config.ts` 在 `</head>` 前注入 `theme-boot.js`；dev 与 build
  传同一口径的「相对 docs/ 路径」给 `browserScriptPrefix()` 计算前缀。
  该函数原先按 HTML 内容判断层级，构建后样式路径被 Vite 改写导致判据失效。
- `check-overflow` 增加「自定义色跨页生效」断言：在颜色页应用一个色，
  再抽查 typography / layout / icons / components/card 四页的
  `--color-primary-500` 必须等于它。已验证删掉 boot 注入会让它失败。

### 变更（主题 / 深色两页改为使用文档）

- 「主题」页重排为六节：预置主题 / 主色阶 / 设置主色 / 主题选择器组件 /
  运行时切换 / 生成器校验。补 `UiThemePicker` 的 `change` 事件、
  `ThemePreset` 字段表与可复制示例；删去推导原理段落。
- 「深色」页重排为九节：开启方式 / 深色取值一览 / 表面与层级 / 文字 /
  品牌色与实心按钮 / 语义色 / 组件差异 / 图片与媒体 / 验收清单与常见错误。
  「开启方式」拆成四条路径（`UiThemeToggle` / 防闪白 / `useTheme()` / 非 Vue），
  每条都有可复制代码与属性表。
- 两页的交叉引用同步：`surfaces.html` 指向深色页第 03 节；主题页指向第 09 节。
- `check-overflow` 增加「演示完整性」断言：主题页 `#scaleTable` 必须 10 行、
  深色页 `#fullTable` 13 行 / `#semanticRows` 4 行 / `#inkSteps` 3 格，
  且两页 `data-fill` 不得残留占位符。已验证删掉一个目标 id 会让它失败。

### 变更（自定义色进默认槽）

- `theme-live.js` 的 `injectVars()` 同时写 `--color-primary-default`，
  自定义色因此成为「默认」槽的色值；`apply()` 仍然移除 `data-brand`
  （用户按下应用就是要立刻看到自己的色）。
- `brandchange`（选中预置）不再调 `reset()`：预置块按更高特异性临时盖住
  注入块，自定义色留在存储与注入块里，切回默认自然露出。
- 启动时即使存在 `data-brand` 也注入自定义色（否则选着预置刷新后，
  `--color-primary-default` 会退回构建时的色）。
- `current()` 优先级改为「预置 > URL 参数 > 自定义存储 > CSS 默认值」——
  预置在场时返回实际生效色，色阶表才不会与画面不符。
- 新增 `--theme-on-primary-policy`（生成器写出，取值 light/dark/auto）。
  `brandOptions()` 据此决定预览口径：预置在场用预置的 `onPrimary`，
  默认槽用本项目配置的声明。
- 「颜色」页「应用」与回车给出确认反馈（`.picker__status`，保持到下次改色）；
  改色时清除旧反馈。
- `check-overflow` 增加两条断言：应用自定义色后 `--color-primary-default`
  必须变成它；切预置后必须仍保持它。已验证去掉同步逻辑会让它失败。

### 变更（默认色解耦）

- **「默认」从预置里独立出来。** 删掉 `presets.json` 的 `default` 字段与
  `DEFAULT_THEME_PRESET` 导出，生成器不再对账「某套预置 == theme.config.json」；
  新增 `--color-primary-default`（生成器写在 `:root`，预置块不覆盖）、
  `DEFAULT_BRAND_ID`、`DEFAULT_BRAND_COLOR_VAR`。
- `useThemePreset().setPreset("")` = 回到默认槽（移除 `data-brand` + 清存储）；
  `current` 空串表示默认槽，不再用「哪套预置」来表达它。
- `UiThemePicker` 菜单首项渲染默认槽（色块用 `--color-primary-default`，
  一半实色一半留白），与预置之间加一条分隔线；`change` 事件回到默认槽时传 `null`。
- 主题页 chip 栏同样加「默认」chip；`applyPreset("")` 移除属性。
- 「颜色」页「恢复默认」同时清 `data-brand` 与 `ui-theme-brand`。
- `check-overflow` 增加断言：切到预置后 `--color-primary-default` 不得变化
  （已验证注入旧行为会让它失败）。

### 变更（续）

- **预置菜单的副行从色值改为一句意象短句。** 色值对「挑哪一套」没有决策
  价值，空着又显得每一项单薄。`presets.json` 每套加 `line` 字段，
  组件渲染 `.theme-picker__line`。字号 12px（不是 `--fs-xs` 的 10px ——
  成句说明在 10px 下读不出来），颜色用 `--text-secondary` 以跟随深浅色。
  面板 `min-width` 220 → 236px。

### 修复

- **「颜色」页切预置主题后色阶不重算。** 该页的色阶条、表格与 01 节结论由页面
  脚本自己渲染，只监听 `themechange` 且要求 `detail.resolved`。而选中预置时
  `theme-live` 走的是 `reset()`，事件的 detail 只有 `{ hex: null }` —— 脚本直接
  `return`，于是「卡片色值变了、色阶条还是旧的」。
  现在 `themechange` 缺 `resolved` 时改用 `ThemeLive.resolved()` 现算。
- **`theme-live` 的 `resolved()` / `resolvedDark()` 不知道 `onPrimary` 声明。**
  预置固定白字后，页面脚本仍按自动判定算，会写出「文字 #0a0a0a」而页面实际
  渲染白字。新增 `ThemeLive.brandOptions()` 读 `data-brand` + `ThemePresets.onPrimary`。
- **「颜色」「深色」「表面」三页没加载 `theme-presets.browser.js`**，读不到
  预置的 `onPrimary` 声明 —— 补齐。`build-browser-core.mjs` 已生成该文件。
- **色阶 500 档的标号颜色与按钮口径不一致**：色阶条按 3:1 翻黑，而按钮用白字。
  现在 500 档用 `r.onPrimary`，其余九档仍按 3:1 翻转（浅档上白字看不见）。
- **`UiPopover` 内容超出视口时被裁且不能滚。** `size` 中间件只在「传了
  `maxHeight` 且小于可用空间」时设 `overflowY: auto`；没传时两值恒等，条件
  永远为假。十六项主题菜单正好超出视口，下半截点不到。
  改为写 `maxHeight` 后用 `scrollHeight > clientHeight` 实测再决定是否滚动。
  `.dropdown__panel` 补 `overscroll-behavior: contain`。
- **`check-overflow` 新增「主题切换后重算」断言**（colors / theme / dark 三页）：
  真的切一套预置再读 DOM，主色与色阶 500 档都必须跟着变。已验证它能抓住
  上面的回归（退回修复后该检查失败）。

### 删除

- 主题页里手写的五个色块按钮（青绿 / 自然绿 / 科技蓝 / 砖红 / 琥珀橙）与
  「默认」重置按钮 —— 预置清单改由 JSON 生成。
- 侧栏选中项角标的反色写法（`background: var(--text-on-primary)` +
  `color: var(--action-primary)`）—— 与主块对比度对称，主块临界时角标也临界。
- `docs/demo/theme.css` 里重复定义的 `.theme-switching` 规则。
- `UiThemePicker` 的 `defaultPreset` 属性与 `useThemePreset` 的同名选项 ——
  当前项只认 DOM 上实际生效的 `data-brand`，不再用存储值或默认值凑高亮。 

## 2026-10-29 · 表单组件页统一到 input / textarea 标准

**依据存档**：[archive/2026-10-29-表单组件页统一标准.md](archive/2026-10-29-表单组件页统一标准.md)

### 文档（12 个表单组件页）

`select` / `switch` / `checkbox-group` / `radio-group` / `segmented` /
`filter-chips` / `stepper` / `upload` / `slider` / `card-select` /
`multi-select` / `date-picker` 全部按 `input.md` 与 `textarea.md` 的标准重写：

- **① 外观**：一种形式一个小节，`<!-- demo: … -->` 紧跟一段 fenced 代码块，
  由渲染器合成 `.demo-pair`（左演示右代码）。原来整页只有一行
  「见文档站第 N 节」+ 一个合并演示。
- **④ 事件与插槽**：拆成 `### 事件` 与 `### 插槽`，各一张表。
  有事件的补代码示例；没有插槽的写明「没有插槽」并解释为什么（而不是留一句
  「无插槽」）。插槽表头统一 `插槽 | 内容 | 位置`。
- **②③⑤⑥** 补齐「和 X 怎么选」的取舍指引、完整属性表（含 option 类型字段表）、
  以陈述句开头的边界条目、逐条的键盘与读屏行为。

### 组件（本轮发现并修复的实现缺陷）

- **`UiCardSelect` 发布包里没有布局样式。** 容器用的是文档站的演示类
  `.demo__grid`（定义在 `docs/demo/form.css`），组件的列布局依赖一个不进
  发布包的文件。新增 `.choice-cards` 类承担网格；`columns` 属性此前只声明、
  从未绑到模板，现在通过内联 `grid-template-columns` 生效。
- **`UiMultiSelect` 的 `disabled` 没接到触发器。** 属性表里有、文档里写了，
  但模板从未使用 —— 传了 `disabled` 仍然能展开面板、标签上的 × 仍能删。
  现在透传到 `UiPopover`（触发按钮原生 `disabled`），并补 `.select-trigger:disabled`
  的灰底样式。
- **`UiDatePicker` 根本没有 `disabled` 属性**，演示岛却在传。补上并透传。
- **`UiDatePicker` 的 `min` / `max` 只是静默拦截点击**，超范围的日期看起来
  仍可点 —— 正是仓库明令避免的「点了没反应」。现在日期按钮带 `disabled`，
  样式划掉并禁止 hover。
- **`UiCardSelect` / `UiCheckboxGroup` / `UiRadioGroup` / `UiFilterChips` 的组
  容器缺 `aria-invalid`。** `UiField` 已经把 `invalid` 送进插槽，各组件却只用了
  `labelId` / `describedBy`。已补。
- **`UiPopover` 声明 `role="dialog"` 时面板本身没有 `role`。** 触发器写着
  `aria-haspopup="dialog"`，指向的容器却是普通 `div`。现在 `role === "dialog"`
  时面板带 `role="dialog"`。
- **`UiPopover` 打开 dialog 时焦点停在 `tabindex="-1"` 的容器上。** 用户还得
  先按 Tab 才能操作；现在把焦点交给面板内第一个输入控件（多选下拉的搜索框），
  没有则退回容器。
- **`UiMultiSelect` 面板内没有方向键导航。** `UiPopover` 的 `↑↓` 只对
  `role="menu"` 生效，多选下拉是 dialog 语义，十几项只能靠 Tab 逐个挪。
  面板内补 `ArrowUp` / `ArrowDown` 在 `.dropdown__item` 之间移动。
- **`.select-trigger.input--error` 的边框被后置的 `.select-trigger` 简写重置。**
  与 `.textarea.input--error` 同一个坑：必须双类选择器且放在基类之后。已补。
- **`docs/src/docs/demos/index.ts` 有重复的 import 绑定**（`DemoSelect` /
  `DemoSwitch` / `DemoSegmented` / `DemoStepper` 各导入两次，其中一次从
  `DemoExtras` 导入并不存在的同名导出）。这是 ESM 语法错误，整个 `main.ts`
  加载失败，**全部演示岛都不挂载**，页面上的 `.demo-pair__demo` 是空的。
  `vue-tsc` 与 `npm run check` 都不查这一层，只有浏览器里能看出来。
- **`UiDatePicker` 插槽解构的 `disabled` 覆盖了同名函数 `isDisabled(iso)`**，
  面板一展开就 `isDisabled is not a function`。解构改名 `fieldDisabled`。
  测试直接抓住了这条（4 个用例失败）。

### 演示岛

- `DemoStepper` / `DemoUpload` / `DemoSlider` / `DemoCardSelect` /
  `DemoMultiSelect` / `DemoDatePicker` 全部改为按 `variant` 渲染单个形式，
  `index.ts` 用 `variantOf()` 工厂注册；`multi-select` 增 `filled`（已选态）、
  `date-picker` 的 `range` 更名为 `limited`（它从来不是区间选择，只是限定了
  `min` / `max`，原名会让读者以为支持日期区间）。

### 文档（措辞校正）

- 九处「控件描边与标签同时变红」改为准确描述：`error` 只让控件描边变红，标签
  颜色不变（`.field__label` 没有错误态样式）。分组控件则完全不改变子项外观，
  只在下方显示错误行并给容器设 `aria-invalid`。

## 2026-10-29 · 选项级 disabled 的视觉与语义补齐

**依据存档**：[archive/2026-10-29-选项级禁用态.md](archive/2026-10-29-选项级禁用态.md)

### 修复

- **`UiSegmented` 的禁用项与非活动项完全一样。** `.segmented__item` 只有一条
  `color: var(--text-secondary)`，`:disabled` 没有任何规则，hover 也照样变亮 ——
  三项里第三项写着 `disabled: true`，看起来只是「没被选中」，点了没反应。
  现在补 `.segmented__item:disabled { opacity: .45; cursor: not-allowed }`，
  并给 hover 加 `:not(:disabled)`。用整块不透明度而不是只换文字色：分段控件的
  当前值可能恰好是一个被禁用的选项，覆盖 `color` 的话选中白块仍全亮。
- **`UiFilterChips` 的禁用项同样没有任何视觉。** `.checkline__item` 是胶囊外壳，
  真正的 `input` 被隐藏，所以 `input:disabled` 不会影响外壳。补
  `.checkline__item:has(input:disabled)`，口径与分段控件一致（45% + 禁止符）。
- **`MultiSelectOption.disabled` 从未绑到模板。** 类型里有、属性表里写了
  「该项不可勾选」，但 `v-for` 出来的 `button` 没有 `:disabled` —— 点得动、
  能进已选数组。补上绑定，`onPanelKeydown` 的候选集同步排除 `:disabled`
  （它原来只过滤 `[aria-disabled="true"]`）。
- **`.dropdown__item` 只认 `aria-disabled`，不认原生 `disabled`。** 上一条给
  `button` 加 `:disabled` 后如果没有这条规则，禁用项连灰都不灰。两种写法现在
  都归到同一组样式（`color: --text-muted` + `not-allowed` + `pointer-events: none`），
  hover 也加了 `:not(:disabled)`。

### 校验

- `v2-features.spec.ts` 新增 4 条：`UiSegmented` 禁用项 disabled、点不动、
  且被选中时仍保留 `aria-pressed`；`UiFilterChips` 禁用项 disabled 且点不动；
  `UiMultiSelect` 面板里的禁用项带 disabled 且点不动；`UiDatePicker` 超范围的
  日期格带 `disabled`（原来的用例只验证「点了不发事件」，看不出视觉上有没有灰）。
  已验证去掉 `:disabled` 绑定会让用例失败。175 通过。
- 演示岛补 `multi-select-option-disabled`（带一条禁用项的数据），文档
  「① 外观」相应拆成「单项禁用」与「整组禁用」两个小节。

### 口径

三处统一成同一条规则：**禁用项整块降到 45% 不透明度 + `cursor: not-allowed`**，
不用「只换文字色」。原因是一部分组件（分段控件、筛选胶囊）的非活动态本身就是
暗色文字，只换色区分不出来；而整块透明度对「已选中但被禁用」也成立。
复选框/单选/卡片选择是例外 —— 它们有单独的勾选框与卡片边框可以表达禁用，
已有 `--text-muted` + `control-disabled` 的实现，不改。

## 2026-10-29 · 分段控件选中态改为实心品牌块（v2.3.3）

**依据存档**：[archive/2026-10-29-分段控件选中态.md](archive/2026-10-29-分段控件选中态.md)

### 变更

- **`.segmented__item[aria-pressed="true"]` 从「白块浮起」改为实心品牌块**
  （`--action-primary` 底 + `--text-on-primary` 字，**不加描边、不加投影**），
  与 `.btn--primary`、`.checkline__item[checked]`、`.tabs__list--pill[selected]`
  统一。原写法的白块压 `--surface-subtle` 只有 1.10:1，而这组控件通常放在白
  卡片里，白块与卡片同色（1.00:1），只能靠 6% 的投影辨认；暗色下方向还反了
  （选中块 `#2c2e2f` 比轨道 `#4b4e4e` 更暗，读作凹陷）。实测数值见存档。
- 去掉 `box-shadow: 0 1px 2px rgba(10,10,10,.06)` —— 实色块上叠投影发脏。
- **补 `.segmented__item:focus-visible`**（之前完全没有）。`components.css`
  开头自己写着「所有交互态（hover / focus / disabled / error）都要定义」，
  这个类只做了 hover 与（上一轮补的）disabled。焦点环用 `--focus-ring`，
  只在键盘聚焦时出现，与选中态无关。
- **选中项不参与 hover 变色**：`hover:not(:disabled):not([aria-pressed="true"])`
  —— 它确实可以点，但点了不会变化，变色会暗示「可以点」。
- `classes.html` 的说明同步（由 `build-class-index` 从注释取，注释已拆成
  「一句短说明」+「上方长理由」两段 —— 长注释会被整段搬进表格撑满一屏）。
- `docs/form.html` 与 `segmented.md` 里「选中项浮起」的措辞改为「实心品牌块」，
  并说明深色下那圈 1px 半透明白边的作用。

### 为什么不是「品牌浅底 + 品牌文字」

量过了，走不通：亮色 `primary-50` 压轨道 1.05:1、`primary-100` 1.11:1；
暗色 `--surface-tint` 与 `--surface-subtle` 是同一个值（`#4b4e4e`，1.00:1），
`--surface-tint-2` 也只有 1.16:1。这与侧栏选中项当年的结论一致（那条注释里
已记过「深色下 --surface-tint 退化成中性灰」）。

### 已知代价（不做描边）

深色模式下 5 套预置的实心色与轨道几乎同亮度（胭脂红 1.08:1、晶石紫 1.09、
皇家紫 1.15、星灰绿 1.45、洒蓝 1.55）。试过用 `--solid-ring` 的半透明白边补，
实测白边压轨道 1.25–1.96:1、压实心块 1.58–1.93:1，能勾出轮廓 —— 但按
「选中态只用底色表达，不加边框」的要求，这块不保留描边。
这 5 套主题下选中项因此偏淡；要更强对比应改预置色值本身，不要回头加边框。

白字压实心色的对比度沿用既有政策（`presets.json` 的 `onPrimary: "light"`，
`check-contrast` 把这批成对取值单列、不判失败），分段控件不再是例外。

## 2026-10-29 · UiFilterChips 增加单选模式（v2.3.4）

**依据存档**：[archive/2026-10-29-筛选胶囊单选模式.md](archive/2026-10-29-筛选胶囊单选模式.md)

### 新增

- **`UiFilterChips` 的 `multiple` 属性**（默认 `true`）。传 `false` 切单选：
  一次只能选一颗，**再点当前项取消**，回到「不限」。
- 单选模式渲染 `<button aria-pressed>` 而非 `label + input`。不用 radio 的原因：
  原生 radio 点了不能取消，而筛选栏必须能回到「不限」；也不用 `role="radio"` +
  自管 `aria-checked` —— 那会让读屏用户期待方向键（radiogroup 的标准交互），
  而本组件是 Tab 逐个走，给出做不到的承诺比给粗略语义更糟。
- **`v-model` 类型不变**，单选模式仍是数组（长度 0 或 1）。这样 `defineProps`
  不需要按另一个 prop 收窄（SFC 里也表达不出来），调用方切换模式时不用改绑定
  变量、不用写类型守卫，两种模式可以共用同一份查询逻辑。

### 变更

- `.checkline__item` 同时服务 `label`（多选）与 `button`（单选），补
  `font: inherit` 与 `appearance` 相关的默认样式清除 —— 否则单选模式下会出现
  系统按钮的灰底、内边距与字体。选中态与禁用态的选择器都扩成两种写法：
  `:has(input:checked)` / `[aria-pressed="true"]`、`:has(input:disabled)` /
  `:disabled`。
- 组件顶部注释改写：从「多选胶囊」改为两种模式的说明，并写明与 `UiSegmented`
  的判据（能不能空、换不换行、是不是表单字段）。

### 文档

- `filter-chips.md`「① 外观」拆出「多选 · 默认」「单选」「单选 · 未选」三节；
  「② 基础用法」补单选模式的取法（`picked[0] ?? null`）；「③ 属性」加
  `multiple`；「⑤ 边界」新增三条（不强制有值、语义是 toggle 不是 radiogroup、
  与分段控件的区别）；「⑥ 交互与键盘」补互斥替换与再点取消。
- `segmented.md` 补「和 `UiFilterChips` 怎么选」，判据从「单选 / 多选」改为
  「能不能空」。这是本轮的核心：两个组件在单选时外观相似，靠「点当前项有没有
  反应」区分，比记「哪个是单选」可靠。
- 演示岛新增 `single`（已选）与 `single-cleared`（未选 + hint 说明可取消）
  两个变体，页面配对从 5 组增到 7 组。

### 测试

`form-fields.spec.ts` 新增 5 条：单选渲染 button 且走 `aria-pressed`、互斥替换、
再点取消回空数组、禁用项不响应、不传 `multiple` 时仍是 checkbox。180 通过。

## 2026-10-29 · 步进器宽度与单位位置（v2.3.5）

**依据存档**：[archive/2026-10-29-步进器宽度与单位.md](archive/2026-10-29-步进器宽度与单位.md)

### 修复

- **`UiStepper` 被拉满整行，右侧多出一大段空白边框。** `.stepper` 写的是
  `display: inline-flex`，但它在 `UiField` 的 `.field`（flex column）里是
  flex 子项 —— **flex 子项会被 blockify**，`inline-flex` 算成 `flex`，再被
  `align-items: stretch` 拉满容器宽度。实测宽度 320px，而内容只需 136px。
  新增 `.stepper-row` 作为外层横排容器并设 `align-self: flex-start`，
  宽度按内容取。
- **单位 `suffix` 在带边框的按钮组里面。** 它被渲染成 `.stepper` 的最后一个
  子元素，吃掉了右侧那截空白边框，也让人以为单位能点。现在挪到 `.stepper`
  外面、`.stepper-row` 里，与按钮组同级、间隔 8px；整组禁用时单位跟着变淡
  （`.stepper-row:has(.stepper--disabled) .stepper__suffix`），否则它会是
  唯一还全亮的元素。

### 文档

- `stepper.md`「① 外观」补「按内容取宽，不占满整行；单位在框外」；
  「③ 属性」的 `suffix` 说明补「显示在按钮组外面」；「⑤ 边界」新增两条
  （宽度不跟随容器、单位在框外）。
- `docs/form.html` 的纯 HTML 示例同步成新结构（`stepper-row` 包住
  `stepper` 与 `stepper__suffix`）—— 它原来教的是把单位写进框内。

### 测试

`form-fields.spec.ts` 新增 2 条：`suffix` 必须与 `.stepper` 同级且不在其内部；
`.stepper-row` 存在且单位与按钮组是它的直接子元素。已验证把 `suffix` 挪回
框内会让用例失败。182 通过。

### 记一笔

这轮的两次替换都先失败在 CRLF 上（待办 ③ 记过）。第一次改 `docs/form.html`
与 `UiStepper.vue` 的示例时断言 `count == 1` 直接为 0；排查时用
`repr()` 打出实际字节才看清是 `\r\n`。教训：在这个仓库里做跨行字符串替换，
不要凭 Read 的显示写匹配串，要用 `newline=""` 读进来后取实际片段。

## 2026-10-31 · 卡片式单选的圆圈选中态（v2.3.6）

**依据存档**：[archive/2026-10-31-卡片选中圆圈.md](archive/2026-10-31-卡片选中圆圈.md)

### 修复

- **`UiCardSelect` 选中时只有卡片边框变色，里面的单选圆圈完全不动。**
  根因是类名不匹配：所有勾选态规则写在
  `.choice__input:checked + .choice__mark` 上，而卡片里的 input 只有
  `choice-card__input` 这一个类。于是选中时：
  - 卡片边框变色 —— 这条走的是 `.choice-card:has(.choice-card__input:checked)`，
    类名对得上；
  - 圆圈不变 —— 实测选中态仍是 `--surface-card` 底 + `--border-strong` 边，
    `::after`（那个实心点）的 `transform` 是 `matrix(0,0,0,0,0,0)`（scale 0）。

  修法是让 input 同时带两个类：
  `class="choice__input choice-card__input"`。`choice-card__input` 是登记在
  `classes.html` 的公共类名、文档站手写示例也在用，不能删。
- 禁用态顺带一起修好：之前禁用卡片的圆圈同样是全亮的，现在跟着变灰
  （`--surface-subtle` 底 + `--border-subtle` 边）。

### 文档

- `docs/form.html` 里那段「卡片式复用同一套勾选标记」的说明改为
  「input 上两个类名都要写」，并说明只写别名时的后果。
- 同一页的卡片式示例与 `docs/surfaces.html` 的示例都补上 `choice__input` ——
  它们原来示范的是「只写 choice-card__input」，照抄会得到边框变、圆圈不变。

### 测试

`v2-features.spec.ts` 新增 1 条：input 必须同时带两个类，且 `.choice__mark`
必须是它的相邻兄弟（CSS 用的是 `+` 选择器，中间插一层就断）。
已验证退回单类名会让用例失败。183 通过。

## 2026-10-31 · 日期区间选择（v2.3.7）

**依据存档**：[archive/2026-10-31-日期区间选择.md](archive/2026-10-31-日期区间选择.md)

### 新增

- **`UiDatePicker` 的 `range` 属性**（配 `v-model:range`）。传了就进区间模式：
  `modelValue` 不参与，值是 `[起, 止]` 两个 ISO 字符串，允许 `["2026-10-01", ""]`
  表示只选了起点。与 `UiSlider` 的单值 / 区间双属性结构一致。
- **两步选择**：点第一下定起点、面板不关闭；点第二下定终点并关闭。
  第二次点击早于起点时**重启区间**而不是交换两端（交换会让用户困惑
  「我明明点的是结束」），也不是静默忽略（点了没反应）。
- **跨月 / 跨年高亮**：判断按 ISO 逐格算（`iso > start && iso < end`），
  所以跨月、跨年没有特例。42 格里的补齐格也参与判断。
- **面板顶部常驻行**：「起点 → 请选择结束日期」。翻到别的月份后起点会离开
  可视范围，没有这一行用户就失去参照。起点可点，跳回它所在的月份。
- **年月快速跳转**：点标题「2026 年 10 月」展开 12 个月一屏、上方可翻年。
  区间跨好几年时不用按十几次 `‹`。这是「允许跨几个月」这个要求的直接后果。
- **底部摘要**：完整区间时显示「2026-10-01 – 2026-10-07 · 共 7 天」，
  未选完时显示当前该选哪一端。
- i18n 新增 8 个键（`date.rangePlaceholder` / `rangePickEnd` / `rangePickStart` /
  `rangeDays` / `pickMonth` / `prevYear` / `nextYear` / `months`），中英都补。

### 修复（做区间时暴露出来的）

- **`docs/demo/form.css` 里有一整份 `.dp` 面板样式的复制品，且未进 `@layer`。**
  未分层样式优先级高于所有 `@layer` 内的规则，于是它压过了
  `src/styles/components.css` 里的同名规则 —— 区间中段的
  `.dp__d--in-range` 背景一直算成 `transparent`。
  这份复制品是组件样式进包之前的遗留（`UiDatePicker` 早已随包发布），已删除
  并在原处留了注释说明不要加回来。**这是「文档站演示样式压过组件样式」的
  第一例，根因是未分层。**
- `docs/form.html` 手写日历用的是旧类名 `--range` / `--rs` / `--re`，
  同步为 `--in-range` / `--range-start` / `--range-end`。
- **`UiDatePicker` 的 `open` 与 `UiPopover` 不同步。** 前者没给后者传
  `model-value`，所以 `UiPopover` 用的是自己的内部状态，而 `pick()` 里改
  `open.value` 完全没作用 —— 第二下选完面板不关。补 `:model-value="open"`。
- **组件内不再另存「等第二下」的状态。** 初版有 `pendingStart` ref 与
  `props.range` 两份状态，关面板重开时最明显（内部那份被清掉，props 里还留着
  起点）。现在完全从 props 推导：有起点没终点 = 等待终点。

### 测试

`v2-features.spec.ts` 新增 10 条区间用例：两步选择、起点未完成时面板不关、
早于起点时重启、跨月连续、跨年连续、单日区间两端圆角都保留、底部天数、
年月跳转、以及原有的单日用例不回归。191 通过。

另修了测试卫生问题：日期面板 Teleport 到 body，用例残留会让**别的 describe**
（`UiSideNav`）用 `document.querySelector` 抓到过期节点。`beforeEach` 与
`afterEach` 都要清 `.dp` / `.popover`。试过 `document.body.innerHTML = ""`，
它会把别处 `attachTo` 挂上的容器一起清掉，反而更糟。

### 已知不足

- **没有悬停预览**。用户明确说不做 —— 点第二下之后区间立刻完整显示，
  所以是「预览弱一点」，不是「结果不对」。已写进边界的陈述。
- **不做快捷预设**（近 7 天 / 近 30 天 / 本月）。用户确认不做。
- **日期格之间仍不能用方向键移动**，只能 `Tab` 逐个聚焦。这是既有短板，
  本轮没动。

## 2026-10-31 · 基线核对（v2.3.8）

依据存档：无新决策

（文档体系本身没变，这一轮只是修了一处排版事故并做核对）

### 修复

- **`DEVELOPMENT.md` §9 有两行标题**：`## 9. 文档体系（三类）---` 紧跟
  `## 9. 文档体系（三类）`。前者是一次编辑残留（标题后的 `---` 是分隔线没删干净）。
  这是唯一入口文档，目录里会出现两个「§9」，跳到第一个是空的。

### 核对

按 AGENTS §2 的索引逐条对了一遍，结论如下：

| 项 | 状态 |
|---|---|
| AGENTS.md 只做索引、不含具体值 | ✓ `check-docs-truth` 的「归属单一」守着 |
| 当前版本不写死 | ✓ 指向 `package.json` |
| DEVELOPMENT.md 十二个章节齐全 | ✓ §1–§12 |
| AGENTS 引用的 §3 / §4 / §9 / §12 都存在 | ✓ |
| 存档 17 份，全部被日志引用 | ✓ 「存档指针有效」双向校验 |
| 本轮 5 份存档（分段控件 / 步进器 / 筛选胶囊 / 卡片圆圈 / 日期区间） | ✓ |
| 参考文档无历史叙述 | ✓ 生效点之后零命中 |

**反向验证过检查确实在拦**（不是形同虚设）：往 `AGENTS.md` 塞 `--solid-ring`
会被「归属单一」打回；往 `DEVELOPMENT.md` 塞「早期版本」会被「无历史叙述」打回。

### 两次踩到的格式坑

1. 词表里**没有**「此前」，所以「此前」不算违规 —— 这是有意的（`DEVELOPMENT.md`
   §9 自述规则时就在用它）。词表只收「历史叙述才会用」的词。
2. **`依据存档：无新决策` 不能加粗。** 检查的正则是
   `依据存档[ 	]*[:：][ 	]*无新决策`，写成 `依据存档：无新决策` 时
   两个星号卡在中间，静默不匹配。而带链接的形式（`**依据存档**：[…](…)`）
   是允许加粗的 —— 两条正则不一致，只有无决策这一支这么严。
   规则文档第 402 行写的就是不加粗的写法，照抄即可。

顺带确认了词表的边界：**「此前」不在词表里**。这是有意的 —— `DEVELOPMENT.md`
§9 自述规则时就会用「此前条目是汇总引用」这类表述，收进词表会误伤。词表只收
「历史叙述才会用」的词（曾经 / 以前 / 早期版本 / 上一版 / 本次改动 / 迁移自）。

## 2026-10-31 · 文档站软导航与骨架屏（v2.4.0）

**依据存档**：[archive/2026-10-31-文档站软导航与骨架屏.md](archive/2026-10-31-文档站软导航与骨架屏.md)

### 新增

- **软导航**（`docs/src/docs/docs-nav.ts`）：点站内链接只替换
  `.docs-columns > .container`，侧栏 / 工具条 / 页脚保持同一个实例。
  整页重载会每次重画一次外壳，那正是「切页时左侧先闪一块空白灰框」的来源。
- **页级脚本生命周期**（`docs/page-runtime.js`，由外壳注入 `<head>`）：
  `DocsPage.on()` 登记全局监听、`observe()` 登记观察者、`timeout()` 登记定时器、
  `ready()` 代替 `window.load`（软导航下 load 不会触发）。切页时统一解绑。
- **切页骨架**（`DocsLoading.vue`）：用框架自己的 `UiSkeleton` 摆出
  标题 + 导语 + 区块标题 + 正文 + 表格。等待 > 140ms 才挂；历史导航不挂。
- **`check-overflow` 新增「软导航只换内容」断言**：外壳实例没换、正文容器
  恰好一个、页级脚本产物（色阶表 / 预置按钮）有内容、演示岛挂载成功。
- 构建期的 `markPageStyles`：按「每页都引 vs 只有本页引」的交集给产物 CSS
  打 `data-docs-page-style`，切页时据此加载 / 卸载。

### 修改

- **首屏侧栏占位重画**：由一整块 240px 灰矩形改成按分组排列的 36px 行 +
  组标题。灰矩形读作「导航加载失败」，按行排列才读作「马上会有内容」。
- **`DocsSidebar` 的当前页改由共享 ref 驱动**（`shell-state.ts` 的
  `currentFile`）。软导航不重建侧栏，props 只在挂载时传一次，切页后就过期。
- **`main.ts` 拆出 `mountPageContent` / `unmountPageContent`**：首屏与切页
  走同一组函数。演示岛与页内目录从此是「页级」实例，换内容前卸载。
- **各页脚本的全局监听改用 `DocsPage`**：`colors` / `theme` / `dark` /
  `layout` / `icon-picker` 五页；`icon-picker` 的搜索防抖定时器与
  `ResizeObserver` 一并登记。
- **`ThemeLive.fill()` 在切页后重跑**：`data-fill` 的色值来自当前主色，
  新内容插入后必须重新回填。
- **`DEVELOPMENT.md` §11** 新增「软导航」「首屏占位与切页骨架」两小节。

### 修复

- **`UiSideNav` 的折叠图标一直是空的**：`layout-sidebar-left-collapse` 不在
  精选集里，控制台每次挂载都报「图标未找到，渲染为空」。已补进 `manifest.json`
  并重建 sprite（329 → 330）。
- **`step-tabs` 组件页演示整块空白**：`DemoExtras.ts` 里 `UiBackToTop` 被错
  当成 props 传给了 `UiStepTabs`，参数错位导致 setup 抛错。演示岛从此有内容。
- **后退后内容不动**：`popstate` 触发时 `location` 已经是目标页，用它判断
  「是不是同页」永远相等，于是每次后退都被当成「只变了 hash」直接返回。
  改为跟踪已渲染的路径。
- **后退后滚动位置丢失**：内容是一次 fetch 后替换的，浏览器的自动恢复在
  新内容插入前跑完，落点常常是 0。改为 `history.state.scrollY` +
  `scrollRestoration = "manual"`。
- **`DocsLoading` 首次漏挂页内目录**：`mountLayout` 与 `mountPageContent`
  都调了 `mountToc`，第二次 mount 清掉第一次的 DOM，第一个实例连同它的
  IntersectionObserver 变成孤儿。

### 删除

- `docs/components/*.html` 里手写的 `<link rel="stylesheet" href="...">`
  改为带 `data-docs-page-style` 标记（由生成器产出，仍是生成物）。 

## 2026-10-31 · 模态框补完与组件页内容规范（v2.4.1）

**依据存档**：[archive/2026-10-31-模态框补完与组件页内容规范.md](archive/2026-10-31-模态框补完与组件页内容规范.md)

### 修复

- **`UiModal` 钉在左上角**：`base.css` 的 `* { margin: 0 }` 清零了原生
  `<dialog>` 居中依赖的 `margin: auto`。`.modal` 显式补回。
- **表单弹窗初始焦点落在关闭按钮**：内容渲染前就查表单控件，查不到退回
  「第一个可聚焦元素」。`useFocusTrap` 新增 `autoFocus: false`，由 `UiModal`
  在 `nextTick` 之后自己移焦；落点改为「第一个表单控件 → 取消按钮 → 兜底」。
- **关掉再开内容残留**：新增 `destroyOnClose`（默认开启）。
- **文档属性名与实现不一致**：`closeOnBackdrop` → `dismissOnBackdrop`。
- **`max-height` 用 `vh`**：手机键盘弹出时底部按钮被顶出屏幕，改 `dvh`。
- **嵌套上限不生效**：`openCount` 写在 `<script setup>` 顶层，每个实例各
  一份。移到普通 `<script>` 块（`acquireModalSlot` / `releaseModalSlot`）。

### 新增

- `UiModal`：`size`（四档）、`okText` / `cancelText` / `okType` / `okLoading`
  底部按钮、`cancel` / `close` 事件带 `reason`、`beforeClose`、
  `dismissOnEsc`、`description`、`initialFocus`、两层嵌套、进出场动画。
- 窄屏贴底时上面两角小一级（16 → 12px），底部直角。
- `useFocusTrap`：陷阱栈（嵌套时只有最上层拦 Tab）、`initialFocus`、
  `autoFocus`、`restoreFocus` 选项。
- `scripts/check-component-pages.mjs`：演示后必须紧跟代码块、演示岛已注册、
  六段齐全、⑤ 边界非空。接入 `npm run check` 与 `check:docs`。

### 文档

- `docs-dev/components/modal.md` 重写：11 个形式，每个演示紧跟代码块。
- 其余 26 个组件页补「① 外观」的代码块，与此前已规范的表单页对齐。
- `DEVELOPMENT.md` §4 新增「组件页的两种排版」「演示岛的拆分粒度」；
  §10 检查清单加一条；§11 新增「浮层组件的几条硬规则」（9 条）。

### 测试

新增 `src/vue/__tests__/modal.spec.ts` 18 项。总数 191 → 209。

## 2026-10-31 · 模态框插槽文档与演示对齐（v2.4.2）

依据存档：无新决策

（补 v2.4.1 留下的三处文档缺陷，组件行为不变）

### 修复

- **表单段的示例代码与演示对不上**：示例里写了一个 `UiField` +
  `#default="{ id, describedBy, invalid }"` 的裸 `input`，而演示用的是
  四个现成字段组件（`UiInput` / `UiSelect` / `UiTextarea`）。读者照抄示例
  会得到一个与页面上看到的不一样的东西。示例改成与演示逐字对应。
- **`initial-focus` 的选择器与演示不一致**：文档写 `#contact-name`，
  演示里是 `#demo-modal-name`。统一为 `#contact-name`。
- **演示区垂直居中**：右侧代码通常比左侧演示高得多，居中的效果是一个按钮
  吊在整块卡片正中间，看起来像悬空。改为顶部对齐（`justify-content:
  flex-start`）。

### 新增

- **标题插槽**有了演示与代码：图标 + 标题 + 状态徽章。并写明三点 -
  标题是 `<h2>`、插槽内容是行内；插槽里必须有文字（`aria-labelledby` 指向它，
  只放图标读屏就没有名字）；替换后不再读 `title` 属性。
- **自定义底部**的演示改成三个按钮（文字 / 描边 / 实心），并在正文里说清
  「替换能换来什么」：操作数量与主次由底部自己排。
- 插槽表加两列「替换掉什么 / 换来的效果」，`#title` 与 `#footer` 分别对应
  替换属性、替换默认按钮。

## 2026-10-31 · 抽屉补完与插槽演示归位（v2.4.3）

**依据存档**：[archive/2026-10-31-抽屉补完与插槽演示归位.md](archive/2026-10-31-抽屉补完与插槽演示归位.md)

### 修复

- **只传 `#footer` 插槽时底部完全不渲染**：`hasFooter` 只认 `okText` /
  `cancelText`，用插槽画底部（抽屉的默认用法）时整个底部不渲染。
  改用 `useSlots()` 把插槽算进来，`UiModal` 与 `UiDrawer` 同时修。
- **示例里写了不存在的类名**：抽屉页 `.drawer-title` / `.drawer-section` /
  `.drawer-label`、模态框页 `.modal-title`，既不在框架也没在页面定义；
  徽章 `tag--danger` 也不存在（框架是 `tag--error`）。改为把三行 CSS
  写进代码块，演示与示例用同一批类名（`.dialog-title` 等）。

### 新增

- `UiDrawer` 对齐 `UiModal`：`size`（sm/md/lg）、`description`、底部按钮属性、
  `cancel` / `close` 带 `reason`、`beforeClose`、`destroyOnClose`、
  `dismissOnEsc`、`initialFocus`、进出场动画（从贴边侧滑入）、窄屏满宽。
- 抽屉页外观段重写为**多区块表单**演示（三个 `<section>`，头尾固定中间滚动）。
- 标题插槽 / 底部插槽的演示从「① 外观」移到「④ 事件与插槽」，模态框页同步。
- `check-component-pages` 认识 `drawerVariants` 工厂（原先只认 `modalVariants`）。

### 说明

`destroyOnClose` 在两处默认值不同且刻意：`UiModal` 为 `true`（新建类重开
应空白），`UiDrawer` 为 `false`（筛选条件重开要保留）。已写进边界与单测。

### 测试

新增 `drawer.spec.ts` 9 项、`modal.spec.ts` 补 1 项。总数 209 → 218。

## 2026-10-31 · 浮层补完与菜单项渲染（v2.4.4）

**依据存档**：[archive/2026-10-31-浮层补完与菜单项渲染.md](archive/2026-10-31-浮层补完与菜单项渲染.md)

### 修复

- **触发器写死成 `<button>`，产生嵌套按钮**：`UiMultiSelect` 的触发内容里有
  「移除标签」的 ×，套在 button 里是非法 HTML。新增 `as` 属性
  （`button | div | span`），非 button 时补 `role` / `tabindex` / Enter / Space / ↓。
- **文档与实现相反两处**：`maxHeight` 默认值（文档 320 / 实现不设上限）；
  「点菜单项不会自动关」（实际会关，实现是对的）。
- **演示格裁掉浮层下半截**：`.demo-pair` 的 `overflow: hidden` 把
  `position: fixed` 的面板切掉。生成器按 `data-demo` 加 `.demo-pair--floating`。
- **动画选择器用裸 `[data-side]`** 会命中页面上任何带该属性的元素，
  改为带 `.popover` / `.dropdown__panel` 前缀。

### 新增

- `UiPopover` 的 `items` 数据驱动渲染：`key` / `label` / `icon` / `disabled` /
  `danger` / `href` / `role`，以及 `divider` / `group`。任一项有图标时整列
  留出图标位（对齐保证）。
- `select` 事件、`#item-<key>` 插槽、`disabled` 属性、方向感知进场动画。
- 文档补 12 种方向 × 对齐对照表，并说明 `start` / `end` 在两个方向上是两个轴。

### 说明

不做嵌套子菜单（保持能力边界）；插槽模式行为不变，三个既有使用方无需改代码。

### 测试

新增 `popover.spec.ts` 17 项。总数 219 → 236。

---

## 2026-11-02 · 插槽演示补齐四页（v2.4.5）

**依据存档**：[archive/2026-11-02-插槽演示补齐四页.md](archive/2026-11-02-插槽演示补齐四页.md)

### 新增

- 组件页插槽演示补齐四页，插槽表统一成「插槽 / 内容 / 替换掉什么 /
  换来的效果」四列（与模态框、抽屉同格式）：

  | 页 | 演示岛 | 内容 |
  |---|---|---|
  | `tabs` | `tabs-slots` | 具名插槽面板：标题 + 列表 + 徽章 |
  | `card` | `card-media` / `card-title` / `card-footer` | 媒体区、标题行徽章、价格 + 两个动作 |
  | `tooltip` | `tooltip-content` | `#content` 里放快捷键（`<kbd>`） |
  | `popover` | `popover-item-slot` / `popover-panel` | `#item-<key>` 两行菜单项、默认插槽表单面板 |

- 演示辅助类（`.tdemo__panel` / `.card-media-fill` / `.tdemo__kbd` /
  `.pdemo__two-line` 等）只存在于演示样式与示例代码里，不进框架；
  示例代码块把对应的几行 CSS 原样写出。

### 修复

- `v2-features.spec.ts` 的日期区间用例把「当前月」的日期写死成
  `2026-10-12`，从 2026 年 11 月起每天都失败。期望值改为按 `new Date()`
  计算 —— 空区间时面板本来就在当前月，组件没有回归。
- **组件页生成器不认缩进的代码围栏。** 文档里在列表项中解释 CSS 时写成
  「缩进两格 + ```」，那几行会落进段落分支，渲染成一行带字面反引号的正文
  （`modal` 页的 `.dialog-title` 那段就是这样，构建照常成功）。围栏正则改为
  允许前导空白，并按围栏缩进量去掉代码内容的公共缩进。

### 说明

`popover` 页补两条容易踩空的说明：`#item-<key>` 的两行内容要显式写
`white-space: normal`（`.dropdown__text` 默认单行省略）；不传 `items` 时
面板没有菜单语义，`select` 不会发出。

### 测试

236 项全过（含上述时间炸弹修复）；`check:overflow` 55 页 × 15 档无横向溢出。

---

## 2026-11-02 · 文字提示页整理（v2.4.6）

**依据存档**：[archive/2026-11-02-文字提示页整理.md](archive/2026-11-02-文字提示页整理.md)

### 修复

- **`aria-describedby` 挂在了不会读它的节点上**：写在包裹用的
  `span.tooltip-ref` 上，而读屏只念当前聚焦元素自己的描述。改为显示期间
  取插槽里第一个可聚焦元素挂上，关闭时还原原值。
- **聚焦也等 `delay`**：键盘用户按 Tab 过来还要等 200ms。改为悬停才等，
  聚焦立即出现，且描述同步挂上（不等 Vue 的微任务）。
- **悬停与聚焦共用一个 `open`**：鼠标移开会把键盘刚聚焦出来的提示一起关掉。
  拆成 `hovered` / `focused`，任一成立就显示。

### 修改

- `tooltip.md` 按六段重写：删掉与实现不符的「带箭头」；补四个首选方向的
  演示；`delay` 说明收紧为「悬停」；边界补「触发元素必须能接收焦点」
  「提示块 240px 上限且不接收指针事件」「没有受控开关」；插槽表改成四列。
- ② 基础用法补 `UiIcon` 的 import，与演示逐字对应。

### 测试

新增 `tooltip.spec.ts` 9 项（触发节奏、两种来源互不打断、描述挂载与还原）。
总数 236 → 245。

---

## 2026-11-02 · 轻提示页整理（v2.4.7）

**依据存档**：[archive/2026-11-02-轻提示页整理.md](archive/2026-11-02-轻提示页整理.md)

### 新增

- `ToastOptions.description`：可选的第二行说明，渲染成「短标题 + 说明」。
  不传时保持单行，现有调用不受影响。CSS 里的 `.toast__title` /
  `.toast__desc` 此前是死样式（组件只渲染 `message`），现在有了对应能力。

### 修复

- **演示是手写假 DOM**：`DemoToast` 手画三个 `.toast` 节点，展示的两段式
  组件渲染不出来。改写为 `DemoToast.vue`，五个按钮推入真实提示；
  卸载时 `clear()`，避免软导航切页后队列残留。
- **键盘关闭后焦点掉到 body**：`.toast-region` 加 `tabindex="-1"`，
  按钮有焦点时关闭才把焦点收回区域；鼠标点击不抢焦点。
- **页面自相矛盾**：① 写「右上角」「再多的排队」，⑤ 写「左下」「顶掉最早的」，
  实现是**右下 + 顶掉最早的**。两处都按实现改。

### 修改

- `toast.md` 按六段重写：属性表拆成容器属性 / `useToast()` 方法 / `options`
  三张；边界补「只接受纯文本」「模块级单例」「移动端满宽」；⑥ 写清焦点
  收回、读屏语义、不做悬停暂停、没有进出场动画。
- ① 的代码块改成完整可复制脚本，与演示逐字对应。

### 测试

新增 `toast.spec.ts` 7 项（单行 / 两段式、`role=alert`、`closable=false`、
polite 而非 assertive、键盘与鼠标关闭的焦点差异）。总数 245 → 252。

---

## 2026-11-02 · 轻提示属性段分组与推送参数演示（v2.4.7 补充）

**依据存档**：[archive/2026-11-02-轻提示页整理.md](archive/2026-11-02-轻提示页整理.md)

### 修改

- `toast.md` 的 ③ 段改名「属性、方法与参数」，拆成三个 h3 小节：
  **组件属性** / **推送方法** / **推送参数**。原先三张表连排、只有一句
  引导语，读者分不清哪张表写在组件上、哪张表调方法时用。
- 表里混着的英文参数名改回中文表述（`message` → 文案），
  真标识符（`duration` / `description` / `tone`）保留英文并补一句解释。
  方法表增加「返回」列，写明推入方法都返回 `id`。
- 新增演示岛 `toast-options`：三个按钮分别演示 `description`、`duration: 0`、
  缩短 `duration`，与代码块逐字对应。

### 新增（样式）

- `components-page.css` 给「引出表格的 h3」加左侧色条与上方分隔线。
  判据用 `:has(+ .tablewrap)` / `:has(+ p + .tablewrap)`，所以外观段里那些
  后面跟演示的变体标题不会被染色 —— 否则一页会出现七八条色条。

---

## 2026-11-02 · 标签页整理与演示排版标记（v2.4.8）

**依据存档**：[archive/2026-11-02-标签页整理与演示排版标记.md](archive/2026-11-02-标签页整理与演示排版标记.md)

### 新增（文档站能力）

- `<!-- demo-layout: stack -->` 标记：写在演示标记上一行，让该演示占满
  整行、代码在下面。用于横向需要空间的演示。
- `check-component-pages.mjs` 查两件事：标记值只能是 `stack`；标记后面必须
  紧跟演示标记 —— 写错或放错位置都不会静默退回左右分栏。

### 修复

- **药丸标签在左右分栏里被静默裁掉**：`.tabs__list` 的滚动条是隐藏的，
  半张卡片宽 320 时装不下 571 的内容，后两个标签完全看不到且没有任何提示。
  标签页的三个演示改用上下排（679px 全部可见）。
- **页面自相矛盾**：③ 说 `content` 支持「纯文字或简单 HTML」，⑤ 说
  「不做 XSS 过滤之外的解析」—— 实现是插值，HTML 会被转义，根本没有
  HTML 支持。两处统一为「纯文本」。
- **边界教了不生效的做法**：⑤ 说「想自定义标签请用具名插槽」—— 具名插槽
  替换的是面板，不是标签。改为如实说明标签内容不可自定义。
- **① 的演示与代码对不上**：演示是两形态合并的一个岛，代码给两段且数组
  用省略号。拆成 `tabs` / `tabs-pill` 两个岛，各自与代码逐字对应。

### 修改

- `tabs.md` 按六段重写；④ 的事件与插槽拆成两个 h3；⑤ 补「不支持禁用单个
  标签」「标签不换行且滚动条隐藏」；⑥ 补 Enter / Space、方向键同时切换
  面板、切换不移动焦点、不支持上下键。

### 说明

全站扫描过演示内的横向溢出：`list` 的 8px 是内边距、`step-tabs` 的 16px
是连接线伪元素，都不是裁切。

---

## 2026-11-02 · 表题层次（v2.4.9）

**依据存档**：[archive/2026-11-02-标签页整理与演示排版标记.md](archive/2026-11-02-标签页整理与演示排版标记.md)

### 修复

- **引出第二张表的短标签与表内单元格完全同档**：`TabItem：` 这类行是 14px
  正文 + 行内代码带底色，夹在两张表中间时读起来像「表还没结束」。
  生成器按三条判据（以冒号结尾、≤30 字、不含句读）给它加
  `sub--caption`，样式改成 12px / semibold、行内代码去底色 ——
  与表头同档、与表内正文（14px / 400）拉开。

  全站命中 9 处：`CardOption` / `ChipOption` / `ChoiceOption` /
  `SelectOption` / `RadioOption` / `MultiSelectOption` / `SegmentedOption`
  的字段、`TabItem`、`程序化 API`。

### 说明

- 判据放在生成期而不是 CSS：CSS 读不到文字长度与句读，只按
  `:has(+ .tablewrap)` 判断会把「四个方向 × 三种对齐 = 12 种组合，
  全部可用：」这类完整句子也压成 12px。
- 浅色模式对比度 5.06:1，深色模式用同一套语义令牌。

- **表题只写类型名，读者不知道那是什么。** `TabItem：` 这类标题凭空出现 ——
  前面的示例、代码、属性表里都没提过它，读者看不出它跟 `tabs` 属性是什么
  关系。八页的表题统一改成「`tabs` 数组里每一项（`TabItem`）的字段：」
  这种形式：先说是哪个属性里的每一项，再给类型名。属性表里 `tabs` /
  `options` 那行的说明也从「每项 `{ ... }`」改成指向下表。
  `locale-provider` 的「程序化 API：」改写成完整句子 —— 它不是表名，
  不该按表题处理（改完自动不再命中判据，正好验证了那条规则）。

---

## 2026-11-02 · 分页页整理（v2.4.10）

**依据存档**：[archive/2026-11-02-分页页整理.md](archive/2026-11-02-分页页整理.md)

### 修复

- **`totalPages < 2` 不渲染**：文档写死了这条，实现是无条件渲染 ——
  `totalPages=1` 时画出「上一页 1 下一页」三个按钮。
- **`page` 越界时 `aria-current` 失配**：页码序列钳了，`aria-current` 与
  两端禁用用的是原始值。传 `page=10, totalPages=5` 时一个页码都不高亮，
  读屏也听不到「当前在第几页」。
- **「至少 1 页」被算了三次**：页码序列、边界禁用、是否渲染各算一次，
  最后一处漏了。抽成 `pageCount` 与 `current` 两个 computed，三处同源。

### 修改

- `DemoPagination.vue` 拆成三个变体：`few`（5 页）/ `middle`（20 页停 10）/
  `last`（12 页停 12）。演示里的说明文字删掉 —— 它属于正文，
  放在演示里会与「演示 + 紧邻代码块」的配对冲突。
- 三个演示都改成上下排：20 页那个在半张卡片里会换行，「下一页」掉到第二行。
- `pagination.md` 按六段重写：② 补真实取数逻辑；⑤ 补「越界只钳显示、
  不改父级」与「不参与表单」；⑥ 补省略号 `aria-hidden`。

### 测试

新增 `pagination.spec.ts` 10 项（总页数不足、越界钳位、折叠序列）。
总数 252 → 262。

---

## 2026-11-02 · 页头页整理与数据驱动导航（v2.4.11）

**依据存档**：[archive/2026-11-02-页头页整理与数据驱动导航.md](archive/2026-11-02-页头页整理与数据驱动导航.md)

### 新增

- `UiSiteHeader` 补 `links` / `brand` / `home` / `activeHref` 四个属性。
  前三项是文档与演示一直在传、但组件从未声明的 —— 未声明的属性被挂到
  `<header>` 上，导航渲染成空 `<nav>`，品牌永远是「品牌」。
  演示页从上线起就是这个状态。
- `activeHref` 按 `href` **精确匹配**高亮当前项，带 `aria-current="page"`。

### 修复

- 插槽表写 `#brand`，组件里叫 `#logo`。
- ① 段讲了三种形态却只演示单行式。`DemoSiteHeader` 拆成
  `single` / `two` / `three` 三个变体，三种结构各自可见。
- 演示的 `href` 原本全写 `"#"`，按地址匹配会让四项同时高亮；
  改成不同地址，只高亮第一项。
- 三个演示改上下排：页头是整宽组件，塞进半张卡片时后两个链接被裁掉。

### 修改

- `site-header.md` 按六段重写：① 用表格说清三种形态的适用场景；
  ③ 补四个属性行与 `SiteNavLink` 字段表；④ 补 `#utility`；
  ⑤ 补 `sticky` / `stickyNav` 的 layout 限制与 `overlay` 的对比度责任；
  ⑥ 补窄屏 Tab 与自动滚入视野。

### 说明

页脚有同样的问题（`DemoSiteFooter` 传 `groups`，`UiSiteFooter` 没这个
属性），按「一页页过」的节奏下一轮补。

### 测试

新增 `site-header.spec.ts` 15 项。总数 262 → 277。

### 追加：三处视觉调整（同版本内）

- **图片 logo 演示**：新增 `logo-slot` 变体用 `#logo` 插槽放整张 logo。
  真实项目里图形与名称通常做在一张图里，塞进 `brand` 文字位是错的。
  页面补四件事：`alt` 必填、用 `height` + `width: auto`、
  用了插槽就别再传 `brand`、`overlay` 下要自己换浅色版本。
- **当前项去掉底块**：导航行上方紧贴分隔线，8px 圆角底块与直线相接
  像「贴纸压住了线」。改为品牌色文字 + 加粗，无背景；并补
  `.is-active:hover` —— 通用 hover 会把品牌色盖掉。导航行加 4px
  上下内边距，解决悬停底色压在分隔线上的同类问题。
- **三段式字号梯度**：工具条 32px / 12px / 浅灰底，导航行 50px / 14px，
  品牌行 76px / 18px。原来工具条 40px、字色与正文相同，只靠一条线区分，
  三段读起来像同一层的三行。

`site-header.spec.ts` 补 2 项（当前项唯一、三段 DOM 顺序），总数 277 → 279。

---

## 2026-11-02 · 页脚页整理与数据驱动链接栏（v2.4.12）

**依据存档**：[archive/2026-11-02-页脚页整理与数据驱动链接栏.md](archive/2026-11-02-页脚页整理与数据驱动链接栏.md)

### 新增

- `UiSiteFooter` 补 `groups` / `brand` 两个属性 —— 文档与演示一直在传，
  组件从未声明。未声明的属性被挂到 `<footer>` 上，链接栏渲染成空 `<nav>`，
  品牌永远是「品牌」。与页头同类问题，上一轮记进待办 ㉗。
- 导出 `FooterGroup` / `FooterLink` 类型。

### 修复

- **链接栏写死五列**：只有四组时右侧空出四分之一，像「最后一组没加载」。
  组件按 `groups.length` 给 `site-footer__cols--N` 修饰类；
  超过五组仍给五列，多出的换行。
- 插槽表把 `#brand`（品牌区下方的附加内容）误写成「品牌区」，
  替换品牌的是 `#logo`。两处分开写清。
- ⑤ 段「背景固定 ink-800」漏了 `compact` 例外（它跟随明暗）。

### 修改

- `DemoSiteFooter` 拆成 `full` / `compact` / `logo` 三个变体，
  后两个形态此前完全没演示。
- `site-footer.md` 按六段重写：① 用表格说清两种形态；补「用图片 logo」；
  ③ 补字段表；⑤ 补「最多五栏」「版权年份要自己传」「不吸底」；
  ⑥ 补窄屏列数与字号降档的原因。

### 测试

新增 `site-footer.spec.ts` 12 项。总数 279 → 291。

---

## 2026-11-03 · 页脚演示的上方空白（v2.4.13）

**依据存档**：[archive/2026-11-02-页脚页整理与数据驱动链接栏.md](archive/2026-11-02-页脚页整理与数据驱动链接栏.md)

### 修复

- **页脚演示顶部空出一大块**：`.site-footer` 自带 `margin-top`（与上方正文的
  距离），演示舞台上方没有正文，这段外边距变成纯空白 —— 实测品牌行之前
  188px（舞台 20 + 外边距 120 + 页脚内边距 48）。演示舞台里置零后为 68px。

### 修改

- `site-footer.md` ⑤ 段补一条边界：页脚自带 `margin-top`，嵌进卡片、抽屉、
  演示舞台这类容器时要自己置零，并给出写法。

---

## 2026-11-03 · 后台式页脚的品牌可省略（v2.4.14）

**依据存档**：[archive/2026-11-02-页脚页整理与数据驱动链接栏.md](archive/2026-11-02-页脚页整理与数据驱动链接栏.md)

### 修改

- **`compact` 形态不传 `brand` 时品牌块整块不渲染**。后台式左侧的产品名
  通常没有意义（用户已登录、侧栏有自己的 logo），原先不传会显示占位文字
  「品牌」，比空着更糟。
- 内容型不受影响：那一栏是它设计出来的，不传仍显示「品牌」——
  空着会像「没加载完」。
- 演示与代码同步去掉 `brand`；页面补一句「后台式不带品牌」。
- 属性表 `brand` 一行写明两种形态的差异。

### 测试

`site-footer.spec.ts` 补 2 项（不传 brand 时无品牌块、传 slot 时仍渲染）。
总数 291 → 293。

---

## 2026-11-03 · 页面标题区整理（v2.4.15）

**依据存档**：[archive/2026-11-03-页面标题区整理.md](archive/2026-11-03-页面标题区整理.md)

### 修复

- **`fluid` 属性文档里没有**：组件有四个属性、文档只列了三个。`fluid`
  是不渲染内层 `.container`，放进已有内边距的容器时必须传，否则多缩进一层。
- **① 段说元信息在「右侧」**，实现是在导语下方的一行。
- **⑤ 段说「`#meta` 不自动分隔」**，实现有 `gap` —— 缺的是分隔符
  （竖线、圆点），不是间距。原文会让读者把间距叠成两层。
- **演示造成 4 个 h1**：页面一个 + 三个演示各一个。在 `main.ts` 的
  `mountDemoIslands` 里把岛内 `<h1>` 统一降成 `<h2>`（保留属性与内容），
  这一页回到 1 个。视觉不受影响 —— 字号来自类，实测仍是 32px / 600。

### 新增

- 演示拆成 `default` / `compact` / `fluid` 三个变体。`fluid` 的演示外面套
  一个虚线框模拟外层容器 —— 直接放在舞台里时看不出缩进差别。

### 修改

- `page-head.md` 按六段重写：① 三部分改成自上而下的编号列表并写清
  「元信息在下方」；补「已经在容器里时用 fluid」小节与判断方法；
  ③ 补 `fluid`；⑤ 补「导语最宽 64 字符」「不提供返回按钮」。

### 测试

新增 `page-head.spec.ts` 10 项。总数 293 → 303。

---

## 2026-11-03 · 页面标题区：属性与插槽的区别（v2.4.16）

**依据存档**：[archive/2026-11-03-页面标题区整理.md](archive/2026-11-03-页面标题区整理.md)

### 修改

- ④ 段补「属性 vs 插槽」对照表，写清两者是同一块内容的两种写法、
  用了插槽同名属性被忽略；判据是「标题或导语里有没有第二个东西」。
- 新增两个演示：`title-slot`（标题里放图标 + 徽章）、
  `lead-slot`（导语里放链接）。此前只有表格，读者得自己想象。
- 补一句容易漏的说明：图标与徽章之间必须有 `gap`，`<h1>` 里默认是
  基线紧贴，那行 `inline-flex` 是必需的而不是美化。

---

## 2026-11-03 · 块前题头的间距方向（v2.4.17）

**依据存档**：[archive/2026-11-03-块前题头的间距方向.md](archive/2026-11-03-块前题头的间距方向.md)

### 修复

- **题头贴上段、远下文**：组件页里「说明 + 紧跟演示 / 代码块 / 表格」的
  那段说明是下一块的题头，但实测上边距 4px、下边距 16px —— 方向反了，
  视觉上读成「上一段的补充」。全站 41 页里 33 页存在。
- 处置：用 `:has(+ 块)` 只翻转「后面跟着块」的段落（20 / 8），并把后一块
  的 `margin-top` 收掉；列表形式的题头（③ 段的编号列表 + 紧跟演示）同样
  处理。排除 `.sub--caption` —— 表题另有规则，两条同时命中会打架。

### 新增

- `check-overflow` 的 `MEASURE` 增加 `leadInInverted` 断言：扫组件页里
  所有「段落或列表 → 紧跟块」，量 `below > above` 即报错，并打印
  「上 X / 下 Y」的具体数值。临时改回旧值验证过：33 页全部报出。

---

## 2026-11-03 · 带图页头（v2.4.18）

**依据存档**：[archive/2026-11-03-页面标题区整理.md](archive/2026-11-03-页面标题区整理.md)（追加）

### 新增

- `page-head.md` ① 段补「叠在背景图上（hero）」小节：`UiPageHead fluid`
  放进页面自己的 `.hero` 容器，背景用规范自带的 `.img-frame--scrim`。
  给出完整可复制的 HTML + CSS，含高度规则（70svh / min 420 / max 760）与
  白字反色。

### 说明

- **不加 `background` 属性、不新增 hero 组件。** 图片页第 02 节已经写明
  「hero 是自定义容器，本规范不发布 `.hero` 类」—— 理由写在那一节：
  比例要跟视口高度变、源图要够大且构图居中、遮罩深度取决于图。
  这些由页面决定，组件只负责标题、导语、元信息的排版。
- 这条差异记进 `page-head.md` ⑤ 段与 ① 段，避免下一轮再提一次。

---

## 2026-11-03 · `.hero` 发布为类 + 处理发现性（v2.4.19）

**依据存档**：[archive/2026-11-03-页面标题区整理.md](archive/2026-11-03-页面标题区整理.md)（追加）

### 决策反转

- **`.hero` 从「不发布」改为「发布为布局原语」**（2.4.18 的结论反转）。
  上一轮不发布的理由是它把高度 / 源图 / 遮罩 / 层级四件事耦合在一起；
  拆成 `.hero`（高度与分层）+ `.img-frame`（图片）+ `.img-frame--scrim`
  （遮罩）+ `UiPageHead`（文字）之后，它只剩「占多高」一个职责，
  与 `.container` 只剩「多宽」同类。
- **仍不做 Vue 组件**：无状态、无 a11y 角色、插槽只是透传。

### 新增

- `.hero` 进 `components.css`（不是 `layout.css`）：它要覆盖 `.img-frame`
  的 `position: relative`，而 **layer 优先级高于选择器权重** —— 放 layout
  层会被 components 层压过（第一版实测图片没铺满）。
- `.hero` 演示：CC0 图片（Wikimedia Commons）+ `.img-frame--none`
  + `--scrim` + `UiPageHead fluid`，接在 `page-head` 页 ① 段。
- **`src/styles/classes.json` 随包发布**：发布版只留 name / selector /
  kind / note / file（173 KB），文档站版保留 demos / snippet（254 KB）。
  `--check` 同时校验两份。
- README 加 24 行「预置类」速查表 —— 类名全部用脚本验证过真实存在
  （第一版 `.mono` 实为 `.text-mono`，验证时抓出）。

### 修改

- `docs/images.html` 第 02 节：`<!-- 不发布 .hero 类 -->` 的注释与手写的
  `.hero { height: 70svh … }` CSS 一并删掉，改为「规范已提供，不需要手写」
  + 指向 `components.css` 的 Hero 一节。
- `page-head.md` ① 段的 hero 小节重写：不再教读者手写高度规则，
  改为「三个类各管什么」+ 只写白字反色那几行。

---

## 2026-11-03 · 卡片页整理（v2.4.20）

**依据存档**：[archive/2026-11-03-卡片页整理.md](archive/2026-11-03-卡片页整理.md)

### 修复

- **默认插槽被包在 `<p>` 里**：`<p>` 只允许行内元素，插槽放 `<ul>` /
  `<div>` 会被浏览器拆成「空 `<p>` + 块」，SSR 水合也会失配。而 ④ 段
  承诺「正文里放多段文字、列表、链接」。改为：`text` 属性用 `<p>`，
  默认插槽用 `<div>`，共用 `.card__text` 类。
- **`padded=false` 只对卡片生效**：正文区拿到 `.card__body`（自带 24px）
  与底栏的硬编码 padding 都没跟着，结果「正文贴边、底栏还缩进」。
  补 `.card--flush` 覆盖这两处。
- **`interactive` 缺 `href` 时静默**：渲染出无地址的 `<a>`，不可聚焦、
  不被读屏当链接。加开发期 `console.warn`（不自动补 `href="#"` ——
  那会造出「点一下跳页顶」的假链接）。
- **示例教了不存在的类**：三处 `class="mono"` 改成 `.text-mono`。
  这是本仓库第四次出现这类错误。

### 修改

- ① 段改用表格说清三种形态；第三个演示补上操作按钮，与「价格、操作」对齐。
- 新增两个演示：`rich`（默认插槽放列表）、`flush`（`padded=false`）。
- ⑤ 段补「`text` 是纯文本，需要结构用插槽」「没有 loading / disabled 态」。

### 测试

新增 `card.spec.ts` 14 项。总数 303 → 317。

---

## 2026-11-03 · 卡片演示对位与文档站标题溢出（v2.4.21）

**依据存档**：[archive/2026-11-03-卡片页整理.md](archive/2026-11-03-卡片页整理.md)（追加）

### 修复

- **① 段一个演示岛配三段代码**：`gallery` 并排三张卡、代码给三段，对不上。
  拆成 `basic` / `interactive` 两个岛，各配一段。
- **底栏双重内边距**：卡片 24px + 底栏 24px = 49px，而标题只有 25px；
  正文与底栏之间还是 0。实测「内容挤在中间」就是这个。改为底栏不带
  内边距、只留 24px 上间距，三处距离一致。
- **文档站裸标题规则漏进演示区**（第四次）：
  `components-page.css` 的 `.component-doc h3 { margin-top: 24px }` 是
  后代选择器，命中卡片里的标题；`docs.css` 另有两组裸 `h1/h2/h3/` 把卡片
  标题撑到 24px（组件定义 20px）。全部收窄成直接子节点。

### 修改

- ④ 段的 `card-footer` 演示改为「只放一行说明」，与 ① 段的「价格 + 动作」
  不重复；新增 `card-footer-note` 变体。

---

## 2026-11-03 · 断言：文档站样式不得漏进演示区（v2.4.22）

**依据存档**：[archive/2026-11-03-卡片页整理.md](archive/2026-11-03-卡片页整理.md)（追加）

### 新增

- `check-overflow` 的 `PROBE_STYLE_LEAK`：把「层外且能命中演示区元素」的
  规则**逐条**禁用、逐条还原，比对组件元素的计算样式。变了 = 文档站
  漏进来了，报错时打印具体规则与属性值。

  **不用「期望值清单」**：那需要手抄「卡片标题应为 20px」，而真相在
  `src/styles` 里。抄一份就多一个会漂移的真相 —— 组件改了值、清单没改，
  检查开始说谎，比没有检查更糟。这个写法只问「关掉文档站样式后组件变不变」，
  不需要知道正确值，而且任何属性被污染都能抓到。

  判定「哪些元素是组件的」用 `docs/classes.json`（生成物），不手写第二份。
  演示自己的辅助类（`.card-media-fill` 等）不在其中，自动跳过。

- 只比非继承属性。`font-family` / `line-height` / `color` 会从祖先继承，
  关掉文档站样式后祖先变了、元素跟着变是正常的。

- 演示专用前缀（`shdemo__` / `phdemo__` / `tdemo__` 等）的规则跳过 ——
  它们是演示自己的样式，组件页示例代码块里写着同一份。命名约定在这里
  发挥作用。

### 修复（断言一上线就抓到的）

| 页面 | 问题 |
|---|---|
| `breadcrumb` / `list` / `steps` | 正文列表规则（`padding-left` / `margin-block` / `font-size`）命中组件的 `ul` / `ol` |
| `tabs` | 演示给 `.tag` 直接加 `margin`，污染组件类 |
| `page-head` | 标题被 `.container > h2` 压成 32px；`section` 的区块间距命中 hero 演示；`p` 的限宽撑宽导语 |
| `site-footer` | 演示舞台的 `margin-top: 0`（这是**有意覆盖**，已加跳过规则） |

修法：正文规则统一加 `:not([data-demo] *)` 排除整片演示区，不再点名单排。

### 说明

- 演示岛降级 h1→h2 时加 `data-demo-h2` 属性，标题规则用
  `:not([data-demo-h2])` 排除它 —— 否则按文档站的 h2 排版（32px），
  而它本来是组件的 h1（44px）。
- `docs/demo/components.css` 里给 `.tag` 加 margin 的规则改成给包裹行加
  `gap` —— 任何给组件类加盒模型属性的做法都会污染组件。

---

## 2026-11-03 · 新增「基础 → 排版」页（v2.4.23）

**依据存档**：[archive/2026-11-03-排版页与长文规则归属.md](archive/2026-11-03-排版页与长文规则归属.md)

### 起因

`prose` 是**排版规则集合**，不是组件。原先把整套规则塞在组件分类下，
只写了一句「长文本的排版容器」，读者既不知道有哪些规则，也找不到
「一篇文章该怎么排」的答案。用户指出这一点。

### 新增

- **新建 `docs/typesetting.html`（基础 → 排版）**，11 节：
  怎么用 / 行长与行高 / 标题与段落 / 段落与行内元素 / 列表 / 引用与分隔线 /
  代码块 / 表格 / 图片 / 提示块五变体 / 什么时候用与不用。
  每节都有活演示 + 可复制代码。
- 导航三处同步：`site.ts` 的 `NAV_LINKS`、`DocsSidebar.vue` 的 `GROUPS`、
  `vite.config.ts` 的 `PAGES`。
- `docs/demo/typesetting.css`：演示舞台，用左侧品牌色竖线标出 `.prose`
  的作用范围。

### 修改

- **`prose.md` 瘦身**：从「讲排版」改为「讲 `UiProse` 这个组件怎么用」，
  显式指向「基础 → 排版」。保留六段契约（`check-components` 按导出对账，
  删页会报「UiProse 缺少文档页」）。
- **字体页 §06 末尾加指针**：说明该节只讲「单个元素用多大字」，
  组合规则见「排版」。
- **`docs/docs.css` 与 `components-page.css` 的 `.note` 加
  `:not(.prose .note)`**：`.prose` 有自己的一套语义提示块
  （`note--warn` / `success` / `error` / `info`），而文档站的 `.note`
  在 `@layer` 之外会压过 `prose.css` 的变体 —— 实测五个变体的底色全变成
  同一个 `--surface-tint`，语义完全看不出来。这是「文档站样式漏进发布资产」
  的又一例，和之前四次同类。

### 测试

新增 `prose.spec.ts` 5 项（结构、narrow、插槽透传、属性面只有 narrow）。
总数 317 → 322。

---

## 2026-11-04 · 排版页六项修正 + 代码高亮（v2.4.24）

**依据存档**：[archive/2026-11-03-排版页与长文规则归属.md](archive/2026-11-03-排版页与长文规则归属.md)（追加）

用户六条反馈，逐条处置：

1. **导航「排版」没有图标**：`site.ts` 写的 `align-left` 不在运行时
   sprite 里（6286 个可选图标中有、已注册的 401 个里没有），渲染为空白。
   换成已注册的 `notes`。**图标名写错不报错、只渲染空白** —— 这是没有
   断言的盲区。
2. **行长描述像「卡死一个点」**：原文「720px 下 40 字一行，再宽串行、
   再窄断续」。改成给区间：`< 480px` 断续 / `480–720px` 舒适 /
   `> 720px` 串行，并说明「720 是上限而非目标值，下限由容器决定」。
3. **演示没有对应代码**：九处演示全是手写 div，页面里没有一段可复制代码。
   全部改为演示岛 + 紧邻代码块。
4. **「不做语法高亮」要改成有**：新增 `src/vue/prose/highlight.ts`，
   零依赖分词器，支持 html / css / js / ts / shell / json 六种。
   `UiProse` 挂载后自动给 `pre > code.language-xxx` 上色；提供
   `:highlight="false"` 交给外部库（highlight.js）。
5. **全页内容复核**：发现演示里的 `<h2>安装</h2>` 污染了页面大纲与右栏
   目录（多出一个假的「安装」章节）。加 `data-demo-heading` 标记，
   文档站的标题规则与 `DocsToc` 都排除它。
6. **08 表格与「组件里没有表格」**：不是缺组件，是两种东西。`.prose table`
   管「文章内容里的表格」（Markdown 渲染出来的）；数据表格（排序、分页、
   列固定、行选择）是另一个量级的产品，规范不提供。页面补了一个 note
   说明这个区分，并指出产品页表格用的是基础样式 + 手写 `<table>`。

### 顺带修的

- **`narrow=false` 之前是无效的**：只「不加 narrow 类」时基础样式自带
  720px 仍然生效。现在显式加 `prose--full`。单测钉住。
- **`check-component-pages` 现在也查手写页面**：`TEACHING_PAGES` 里的页面
  （目前只有 `typesetting.html`），每个 `data-demo` 后面必须紧跟 `<pre>`，
  且演示岛必须注册。实测能抓到「删掉代码块」。
- 文档站代码着色类补齐 `.s` / `.n` / `.f` / `.v`（原只有 `.k` / `.c` / `.x`），
  与 `prose` 的 `tok-*` 配色同源。

### 测试

`prose.spec.ts` 5 → 17 项（narrow 开关、高亮、分词器）。
总数 322 → 334。

### 补充：不限宽的对比演示（v2.4.25）

02 节讲 `narrow="false"` 时只有一行 CSS，没有实物。补一个并排演示：
左栏默认限宽、右栏取消，同一段话在两块里的换行次数不同。

**演示用了 2:3 的不等宽栅格** —— 演示舞台本身只有 670 左右宽，等宽分栏时
两个 `.prose` 一样宽，比不出 `max-width` 的差别（实测都是 329px）。
改成 2:3 + 左栏 `max-width: 300` 之后是 237 vs 368。

### 补充：排版页五处演示与说明修正（v2.4.26）

用户逐张截图指出五处问题，全部属实：

1. **六处演示与代码不符**：04 两段演示一段代码、05 说明文字不在代码里、
   06 三段内容只给引用块、08 缺 thead/tbody 且只一行、09 代码与演示不一致、
   07 有一处 `&lt;&lt;!--` 双重转义。
2. **图片要求写宽高是错的**：规则已是 `max-width: 100%; height: auto`，
   行为本身就是「宽则 100%、窄则原宽、高度等比」。改成说明行为，
   把首屏抖动作为可选优化单列。
3. **highlight.js 缺「要先装」**：补警告块 + `npm i highlight.js`。
4. **不限宽的左右并排不成立**：舞台 670 宽，并排每栏不到 340，
   `max-width` 从未生效。改上下两块（上 420 / 下 673）。
5. **删掉「与字体页的分工」**：自证式说明，读者自己能区分。

### 补充：em 不是斜体（v2.4.27）

排版页 04 节写着「强调用加粗或斜体」。实测：

| 元素 | 实际 | 说明 |
|---|---|---|
| `strong` | 400 → 600 | 提一档，16px 正文里偏弱 |
| `em` | 500、`font-style: normal` | **根本不是斜体** |

`em` 不是斜体是 `text.css` 的既定决定（注释：「中文没有真正的斜体，
浏览器用倾斜合成，笔画会糊。强调改用字重与颜色，不用倾斜」）。规则不改，
页面改成如实说明。

加粗不明显的问题不在规则（600 与标题同重，是对的），在演示只有一个词。
改成同一段里放加粗与未加粗两种，差别可见。04 节补一张四行的对照表。

## 2026-11-04 · 标题间距与图注、提示块代码（v2.4.28）

**依据存档**：[archive/2026-11-04-标题间距与图注、提示块代码.md](archive/2026-11-04-标题间距与图注、提示块代码.md)

用户三张截图，第一条是「这种基础规范错误，要避免」。三处问题的根因都
不在排版页本身，而在文档站的标题选择器。

### 新增

- `prose.css` 补 `figure` / `figcaption` 规则：`figure` 归零浏览器默认的
  40px 左右外边距，`figcaption` 次要色 12px、距图 8px。图注此前只在页面文字里
  被「描述」过一次，样式表里其实没有对应规则。
- `docs/check-structure.mjs` 的 `TRACKED` 扩到行内标签（`b` / `strong` /
  `em` / `i` / `code` / `figure` / `figcaption` / `h1`–`h6`）。
- `check-overflow` 新增 `headingLeadIn`：教学页的章节标题必须离上文更远、
  离下文更近。原来只有组件页（`.component-doc`）有这条断言。

### 修改

- `docs.css` 的标题规则补 `.container > section > h2/h3/h4`。它们是教学页
  实际的结构，早先只写了 `.container > h2`（直接子节点）—— 15 个页面里
  一条都没命中，标题一直用浏览器默认值（h2 24px、h3 18.72px、margin 0）。
  提示块下面的 `<h3>换成 highlight.js</h3>` 贴住上文就是这么来的。
- `h3.subhead` 补 `font-weight: 600`、`color: var(--text-heading)` 与
  `margin-bottom`。被新的标题规则排除后，它只剩浏览器默认的 700 字重。
- 排版页 09 节拆成两个演示：「不带图注」与「带图注」，各配一段代码。
- 排版页 10 节的代码块补全五个变体；演示改成一个 `.prose` 装五条。
- `DemoTypesetting.vue` 的 `image` 变体去掉那句改用 figure 的说明（它现在
  是独立演示了），并新增 `figure` 变体；`demos/index.ts` 注册
  `typesetting-figure`。
- `typography.html` §06 的提示块补上外层 `<b>` 的闭合 —— 它把后面三个
  `<section>` 全吞了进去，07–09 三节的标题因此不匹配文档站的标题规则。

### 删除

- `docs/demo/typesetting.css` 的 `.tsdemo__notes` 与它的 `.note` 归零规则 ——
  演示不再需要五个独立的 `.prose`，这层包裹在真实项目里也没有用途。

## 2026-11-04 · 斜体按字符生效（v2.4.29）

**依据存档**：[archive/2026-11-04-斜体按字符生效.md](archive/2026-11-04-斜体按字符生效.md)

### 新增

- `assets/fonts/latin/Geist-Italic-Variable.woff2`（73 KB，可变字重 100–900）。
  来源与正体同一仓库，SIL OFL 1.1。法国重音字符 `é è à ç ô û ï œ` 全部
  有真字面，不是子集。
- `fonts-latin.css` 新增 `font-style: italic` 的 `@font-face`。
- `check-overflow` 新增「斜体策略」断言：演示里的 `em` 必须是
  `italic` + `synthesis: none` + `500`，并用 `document.fonts.load()`
  确认斜体字面可获取（`check()` 只回答「当前是否已加载」，会因惰性下载误报）。

### 修改

- **`text.css` 的 `em` 从「一刀切直立」改为「按字符生效」**：
  `font-style: italic; font-synthesis-style: none; font-weight: 500`。
  西文拿到真斜体，中日韩因没有斜体字面而保持直立 —— 合成的倾斜会让汉字
  笔画发糊，这一条仍然成立，只是不再连累西文。
- 排版页 04 节：演示从四段加到五段（中文 `em` 与西文 `em` 各一段），
  对照表与 note 改写为「按字符、不按元素语言」。
- 字体页：05 节的斜体说明、08 节加载策略新增「斜体不 preload」一行、
  09 节实测数据改为「拉丁正体 1 个 · 68 KB / 斜体按需 1 个 · 72 KB」。
- `tokens.css`、`index.css`、`ARCHITECTURE.md`、`README.md`、
  `scripts/build-package.mjs` 的字体描述同步为「正体 + 斜体」。
- `DEVELOPMENT.md` §11 新增「字体与斜体」：两支文件、按字符生效、
  禁止按 `:lang()` 一刀切、禁止给斜体 preload，以及断言位置。

### 删除

- `<em>` 上原来的 `font-style: normal`。它修好了中文，却让西文强调
  只剩一档字重 —— 法文、德文的 `<em>` 斜体是排版惯例，不该被一起关掉。

## 2026-11-04 · prose 高亮演示与函数导出（v2.4.30）

**依据存档**：[archive/2026-11-04-prose-高亮演示与函数导出.md](archive/2026-11-04-prose-高亮演示与函数导出.md)

### 新增

- 组件页 ③ 段补两个演示：`prose-highlight-on`（默认给
  `pre > code.language-ts` 上色）与 `prose-highlight-off`
  （`:highlight="false"` 保持纯文本），都配代码块。演示岛在
  `DemoExtras.ts` 的 `DemoProseCode`，按 `variant` 切换。
- 组件页 ③ 段新增「配套函数」小节：`highlightProse` / `highlightCode` /
  `isSupportedLang` 的签名、用途与一段调用示例。
- `ARCHITECTURE.md` 与 `README.md` 同步这三个函数的说明。

### 修改

- 两个演示都用 `<!-- demo-layout: stack -->`。左右分栏时演示格只有约
  360px，多行代码块触发横向滚动、右侧代码面板折行 —— 这正是
  `demo-pair--stack` 存在的场景。
- 属性表下面补「语言写在类名上」的说明：`highlight` 只决定要不要上色，
  按哪种语言上色由每块代码自己的 `language-xxx` 决定。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。**没有给 `UiProse` 加 `lang` 属性** —— 理由见存档：一篇文章里通常
  同时有 shell / json / ts，容器级属性只能表达其中一种，且会与
  `language-xxx` 形成两份真相。
-

## 2026-11-05 · 侧栏品牌区的 mini 素材（v2.4.32）

**依据存档**：[archive/2026-11-04-侧边导航页整理与浮层导航修复.md](archive/2026-11-04-侧边导航页整理与浮层导航修复.md)（追加节「mini 下的品牌素材」）

### 新增

- `UiSideNav` 新增 `#brand-compact` 插槽，只在 `mini` 形态渲染。
  `#brand` 给 `full`、`#brand-compact` 给 `mini`，组件按 `mode` 自己选。
- 回退规则双向：只给 `#brand` 时 `mini` 用它（与改动前一致），
  只给 `#brand-compact` 时 `full` 用它，只传 `brand` 字符串时用默认色块。
  品牌区是否渲染的判断也扩到两个插槽。
- 组件页新增演示 `side-nav-brand-compact`（带形态切换按钮，可来回切）。

### 修改

- 组件页 ④ 段补品牌区尺寸口径表（48px 高 / 195px 可用宽 / 建议图高 24px /
  宽高比上限约 8:1）与三种形式的推荐尺寸。
- ⑤ 段修正一条错误建议：`mini` 下换素材**不能用 `<picture>` 的 `media`** ——
  它判断视口宽度，而 `mini` 是侧栏自身形态，视口不变。改用 `#brand-compact`。
- ⑤ 段补「插槽只能判断存在、判断不了内容」：`#brand` 里写 `v-if="false"`
  仍会渲染出空品牌区。
- `side-nav.md` 属性表的 `brand` 行指向两个插槽。
- 品牌区三处 CSS 代码块（`.brand-logo` / `.brand-row` 等 / `.brand-compact`）
  统一在首行加注「不是框架自带的类，是这一页示例自己的」—— 这几个类名看起来
  像框架自带的工具类，读者照着 `<img class="brand-logo">` 只复制模板部分时
  会得到一个按原始像素铺开的图，且没有任何报错。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

## 2026-11-04 · 侧边导航页整理与浮层导航修复

**依据存档**：[archive/2026-11-04-侧边导航页整理与浮层导航修复.md](archive/2026-11-04-侧边导航页整理与浮层导航修复.md)

### 新增

- 组件页拆成五个演示岛，各配逐字对应的代码：`side-nav`（full）、
  `side-nav-mini`（图标 + `defaultIcon` 兜底）、`side-nav-hidden`（宽度 0 +
  使用方自己的唤出按钮）、`side-nav-states`（角标 / 禁用 / 链接 / 三级缩进）、
  `side-nav-brand-slot`（`#brand` 插槽）。演示岛抽成
  `docs/src/docs/demos/DemoSideNav.vue`，按 `variant` 切换。
- `side-nav-hidden` 的外部按钮同时负责显示与收起：展开后按钮仍在，点一次
  就能再收回去。只在 `hidden` 时渲染按钮的话，点开一次就再也回不去，
  演示无法重复体验 —— 组件页代码与演示同步改成双向切换。
- `side-nav-brand-slot` 演示换成真实 `<img>` logo（`docs/demo/logo-demo.svg`，
  400×56 的横宽图：图形 + 全称文字做在一张里，正是客户最常见的形态）。
  品牌区放的是使用者自己做好的整张 logo 图，不是 `UiIcon` + 文字拼一个
  近似物 —— 后者会让读者照抄出一个与自家品牌无关的图形。
- 示例给出自适应规则 `.brand-logo { max-width: 100%; max-height: 100% }`，
  并在页面上标明它不是框架自带的类。只写 `height` 时横宽 logo 会被裁：
  实测 800×56 的图在 `height="24"` 下渲染成 343px，右侧裁掉 136px；
  两个 `max` 都写后缩到 195px 完整显示。
- ④ 段补「先说尺寸」表：品牌区 `--topbar-h`（48px）高、左右各 12px 内边距、
  可用宽约 195px、建议图高 24px、24px 时宽高比上限约 8:1。给出三种形式的
  推荐尺寸（整张图 400×56、纯图形 48×48、图文分开时图形 48×48 + 站点字号）。
- ④ 段新增「图形与文字分开」小节与演示 `side-nav-brand-text`：图形 `alt=""`
  （旁边已有名称，避免读屏念两遍）、行容器 `min-width: 0` + 名称
  `overflow/text-overflow` 让长名称省略（实测 294px 的名称压到 163px，
  右侧仍落在品牌区内）、图形高度与整张 logo 一致（24px）避免切换时跳动。
- ⑤ 段补两条实测边界：mini 形态（56px 宽）下横宽 logo 被压到 47×7px、
  图文形式文字被省略成几个点，必须换方形标识；品牌区 `overflow: hidden`，
  外溢会直接裁掉而不是撑开。
- 组件页 ③ 段补 `defaultIcon`（默认 `"circle"`），④ 段补
  `scrollActiveIntoView()` 与它的调用时机。
- `UiSideNav` 挂载、`activeId` 或 `groups` 变化时自动把当前项滚进视野 ——
  只调 `.side-nav__scroll` 自己的 `scrollTop`，不动页面滚动。

### 修改

- **mini 浮层里的叶子项按 `href` 渲染成 `<a>`。** 原先一律 `<button>`，
  文档站 mini 侧栏的 15 个站内链接全部点了不跳转。
- **mini 下当前页所在分组的触发器带实心选中底与 `aria-current="true"`。**
  原先整个 mini 侧栏没有任何「我在哪」的指示。
- **点浮层里的导航项后自动收起面板。** `UiPopover` 插槽模式只在命中
  `role="menuitem"` 时关闭，侧栏浮层没有这个 role，面板会一直挂着。
- **`hidden` 态整条导航加 `inert`。** 原先 Tab 仍能走进宽度为 0 的侧栏，
  焦点凭空消失。
- **形态切换按钮只在 `full` ↔ `mini` 之间往返。** 原三态循环在 `mini` 下
  文字写着「展开导航」却继续收成 `hidden`，而 `hidden` 下按钮自己也看不见 ——
  死路。`hidden` 的进出改由使用方在侧栏之外提供（文档站改为工具条按钮）。
- 禁用项在 `full` 父级、mini 触发器、浮层父项三处都不可点、不可聚焦。
- `UiPopover` 的 `Esc` 关闭移出菜单分支：插槽模式同样关闭并把焦点还给触发器。
- 文档站：`.docs-columns > .container :is(ul, ol) :is(ul, ol)` 补
  `:not([data-demo] *)` —— 三层嵌套的侧栏演示被套上 24px 缩进与 8px 外边距，
  分组被撑高 289 → 321px。
- 文档站：窄屏覆盖层展开期间不渲染工具条的侧栏按钮（它被侧栏盖住，
  看得见点不到），收起交给遮罩 / Esc / 点导航。
- 生成器在 `:root` 补输出 `--solid-ring` 与 `--solid-badge-bg`。原先只在
  `tokens.css` 里手写了兜底值，亮色下角标是白字压 90% 白底。
- 组件页 ⑤ / ⑥ 段修正三处与实现不符的描述：mini 子级是点击不是 hover、
  层级不限（三级是舒适上限）、`hidden` 的唤出按钮不在组件内；补
  「`mini` 下 `#brand` 插槽不自动隐藏」。

### 删除

- `DemoExtras.ts` 里的内联 `DemoSideNav`（拆到独立 `.vue`），
  `side-nav` 的「两段代码讲三种形态」写法。

## 2026-11-05 · 面包屑页整理与字段统一（v2.4.33）

**依据存档**：[archive/2026-11-05-面包屑页整理与字段统一.md](archive/2026-11-05-面包屑页整理与字段统一.md)

### 新增

- `BreadcrumbItem.label` 成为显示文字的正式字段（`text` 保留兼容，
  两者都给时 `label` 优先），取值集中在 `textOf()` 一处。
- 中间层没有 `href` 时新增 `.breadcrumb__text` 样式：中性色、不可聚焦，
  与当前页区分。
- 组件页新增两个演示：`breadcrumb-group`（中间层是分组、没有地址）与
  `breadcrumb-folded`（折叠后的结果：首项 + `…` + 末两项，
  详见 `foldPath()` 裁剪函数）。`DemoBreadcrumb` 改为按 `variant` 切换。
- `check-overflow` 新增「breadcrumb · 演示内容非空」断言：遍历
  `[data-demo^="breadcrumb"]` 的每一项，要求文字非空；折叠演示必须真的
  出现不带链接的「…」。这条守的是「数据驱动演示的字段名与实现脱节」——
  结构、配对、六段检查全部通过，页面却渲染成空 `<li>`。

### 修改

- **修复整条路径渲染成空白。** 模板读 `item.text`，而文档、演示、
  属性表全部写 `label` —— 三个空 `<li>`、两个空链接、一个空当前页，
  控制台无任何提示。
- 中间层没有 `href` 时不再复用 `.breadcrumb__current`。原实现让它加粗、
  用标题色，看起来就是当前页，却不带 `aria-current`。
- 空数组时不渲染 `<nav>`。
- 演示的 `href` 从 `"#"` 改为与代码块一致的页内锚点
  （`#home` / `#products` / …）。
- 组件页 ⑤ 段修正两处错误描述：层级深时是**换行**不是挤成一行；
  分隔符虽不可配置，但给了 `@layer overrides` 的覆盖写法。
- 组件页 ① 段删掉「层级多于三层时可只保留首项与末项」—— 组件没有这个能力。
- ① 段「层级深时」由「六级原路径 + 说明不折叠」改为「折叠后的实际结果 +
  `foldPath()` 裁剪函数」：原文那一节只演示了一条放得下的完整路径，
  既没显示折叠也没显示换行，等于什么都没演示。

### 删除

- 控件注释里「层级超过 4 级时，中间层要折叠成省略号」的说法（实现从未折叠，
  也与最终取舍相反）。

## 2026-11-05 · 列表页整理与可点语义（v2.4.34）

**依据存档**：[archive/2026-11-05-列表页整理与可点语义.md](archive/2026-11-05-列表页整理与可点语义.md)

### 新增

- `ListItem.href`：给了就渲染成 `<a>`，走原生导航，不需要 `interactive`。
  组件页、属性表、演示从第一版起就在写这个字段，实现里一直没有。
- 组件页 ① 段拆成四个演示，各自只演示一种行为：`list`（整列链接）、
  `list-buttons`（整列按钮，点了回显）、`list-rich`（五个字段齐全）、
  `list-plain`（无分隔线、不可点）。`DemoList` 按 `variant` 切换。
- 组件页写明全库链接字段统一叫 `href`（List / Breadcrumb / Card /
  Popover / SideNav / SiteHeader / SiteFooter 一致，没有 url / link / to
  这类别名）。
- `check-overflow` 新增「list · li 语义与可点元素」断言：每个
  `.list__item` 不许带 `role`；行元素只能是 `a` / `button` / `div`；
  有可点样式就必须真的是可点元素；**同一个演示岛不许混用链接项与按钮项**。

### 修改

- **`<li>` 不再带 `role="button"` 与 `tabindex`。** 原实现让 `<ul>` 里
  一个列表项都没有，读屏把整块读成空列表；可点的是内部新增的
  `.list__row`（`<a>` / `<button>` / `<div>`）。
- 键盘交给原生元素：不再自己接 `keydown.enter` / `keydown.space`，
  也就不再需要 `Space` 的 `preventDefault`。
- 新增 `.list__row` / `.list__row--interactive` 样式，`.list__item` 只留
  列表语义。悬停时整行加底色、标题与图标转品牌色。
- `.list` 用 `padding-inline: 8px` + `margin-inline: -8px` 做左右对齐；
  行用 `width: 100%`。原写法 `calc(100% + 16px)` + 负 margin 会让整行比
  父容器宽 16px，右侧 `meta` 被推出列表并判为横向溢出。
- 组件页属性表补齐 `ListItem` 的 `id` / `icon` / `meta` / `href` 四个字段
  （此前只写了 `title` / `desc` / `href`）。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

## 2026-11-05 · 步骤条页整理与读屏状态（v2.4.35）

**依据存档**：[archive/2026-11-05-步骤条页整理与读屏状态.md](archive/2026-11-05-步骤条页整理与读屏状态.md)

### 新增

- `StepItem.label` 成为显示文字的正式字段（`title` 保留兼容，两者都给时
  `label` 优先），取值集中在 `textOf()` 一处。
- 每步补一段仅读屏可见的状态文字（`u-sr-only` + 语言包
  `steps.done` / `steps.current` / `steps.pending`）。视觉三态的对勾、高亮、
  序号读屏拿不到，只靠 `aria-current` 时「已完成」与「未开始」听起来一样。
- 组件页新增三个演示：`steps-start`（停在第 1 步）、`steps-end`（走完最后
  一步）、`steps-many`（九步，看横向滚动）。`DemoSteps` 按 `variant` 切换。
- `check-overflow` 新增「steps · 标题与状态可见」断言：每步标题非空、
  每步有状态文字、`aria-current="step"` 恰好一个、序号标记带 `aria-hidden`。

### 修改

- **修复步骤标题全部为空。** 模板读 `item.label`，而文档、演示、属性表
  全部写 `title` —— 三个空标题，序号还在，看起来像「演示没写数据」。
- `.steps__item` 改为 `flex: 1 0 auto` + `min-width: 6.5em`，
  `.steps` 加 `overflow-x: auto` + `max-width: 100%`。原来 `flex: 1` +
  `min-width: 0` 会把每项压到 12px 宽（标题竖成一列）并横向溢出。
- `.steps__item` 加 `position: relative`。`u-sr-only` 是绝对定位，
  祖先无定位元素时会相对页面根定位、跑到滚动容器裁剪范围之外，
  把 `documentElement.scrollWidth` 撑宽（实测 880 视口溢出 129px）。
- 空数组时不渲染 `<ol>`。
- 组件页 ⑤ 段修正两处错误描述：**窄屏 ≤640px 会转纵向**（原文写「一直
  横向」）；步数多时**横向滚动**而不是「压缩间距」。
- 组件页移除 `StepItem.desc` —— 组件从未支持，CSS 里也没有对应类。

### 删除

- 文档里的 `desc` 字段（从未实现）。

## 2026-11-05 · 步骤导航页整理与折行连接线（v2.4.36）

**依据存档**：[archive/2026-11-05-步骤导航页整理与折行连接线.md](archive/2026-11-05-步骤导航页整理与折行连接线.md)

### 新增

- 组件页补三个演示：`step-tabs-five`（五步，折行后整组连接线关闭）、
  `step-tabs-zero`（`start="0"`，序号与数组下标对齐）、`step-tabs-dynamic`
  （步骤与内容都来自模拟接口，插槽名由 `v-for` 动态生成）。`DemoStepTabs`
  按 `variant` 切换；动态那个是独立岛 `DemoStepTabsDynamic`。
- 组件页新增「步骤与内容都来自接口」小节：动态插槽名 `#[step.id]` 的写法、
  加载占位、`active` 先于数据到达时的回退。
- `check-overflow` 新增「step-tabs · 选中项与折行连接线」断言：tab 文字非空、
  选中态恰好 1 个、可 Tab 聚焦恰好 1 个、可见面板恰好 1 个、
  折行后连接线必须全部关闭，且**折行演示本身必须真的折行**。
  该断言等待异步演示渲染完再取值（模拟接口 700ms 返回）。

### 修改

- **受控值不在 `steps` 里时回退到第一项。** 原实现直接拿 `modelValue` 比对，
  值不存在时所有面板 `display:none`、所有 tab `tabindex="-1"` ——
  整组既没内容也进不了 Tab 顺序，控制台无提示（实测可见面板 0、
  可聚焦 tab 0）。`modelValue` 为空字符串时同样回退。
- **折行后整组关闭连接线。** `:not(:last-child)` 排除不了每行的末项，
  5 步折成两行时第一行末项右边多出一截悬空短线。改为组件测量折行
  （`ResizeObserver` + `top` 比对）后加 `.step-tabs__list--wrapped`。
- 内部 `internal` 状态也跟随 `steps` 回落，避免受控改回非受控时跳回旧值。
- 组件页 ⑤ 段修正：原来只写「步骤多时换行（窄屏隐藏连接线）」，
  实际中宽下折行也会关线；补「受控值无效时回退」这条边界。
- 折行演示套一层 `max-width: 340px` 的窄舞台。演示列在宽屏下可达 560px，
  五步在那里正好排成一行 —— 实测 1920 视口下 `rows=1`，
  那一节讲的折行与连接线关闭完全看不到。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

## 2026-11-05 · 发版 tag 统一为注解式

依据存档：无新决策。只是把已经执行的发版方式写进规则，没有取舍争议。

### 修改

- `DEVELOPMENT.md` §7 新增「Tag 一律用注解式」：给出 `git tag -a` 的写法，
  用一张对照表说清轻量 tag 与注解式在 `git tag -n`、作者时间、GPG、
  `git describe` 四处的差别，并写明 `v2.4.28`–`v2.4.30` 是历史遗留的
  轻量 tag、不再改写。
- `v2.4.37` 本身就是注解式（`v2.4.37 · 六页组件页整理与八处实现缺陷`），
  与这条规则一致。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

## 2026-11-05 · 回到顶部页整理与真实组件演示（v2.4.37）

**依据存档**：[archive/2026-11-05-回到顶部页整理与真实组件演示.md](archive/2026-11-05-回到顶部页整理与真实组件演示.md)

### 新增

- `UiBackToTop` 新增可选属性 `to`（Teleport 目标，默认 `"body"`）。
  存在的理由是让演示能挂真实组件：舞台带 `transform` 时 `fixed` 相对舞台
  定位，按钮落在演示框右下角而不是整个视口。不传时行为不变。
- 组件页拆成两个演示：`back-to-top`（`offset: 0`，停在可见态）与
  `back-to-top-live`（默认 400，跟着页面滚动显隐）。两个都挂真实组件。
- `check-overflow` 新增「back-to-top · 真实组件与显隐方式」断言：
  演示里必须有 `.back-to-top` 且带图标与可访问名称；不许用 `display:none`
  控制显隐；第一个演示必须停在可见态。

### 修改

- **删掉模板里的 `v-show`。** 它加的是 `display: none`，而 CSS 明确写着
  「不用 display:none，否则过渡失效」—— 两者直接矛盾。实测滚动到位后
  opacity 在一帧内从 0 跳到 1，过渡一次都没跑。显隐完全交给
  `.back-to-top--visible`（`visibility: hidden` 本身就不会被聚焦）。
- **`offset: 0` 改为「始终显示」。** 原判断 `scrollY > 0` 让它在上方时
  反而隐藏，与「0 = 没有阈值」相反。
- 演示从手写的 `<button class="back-to-top">` 换成真实组件 —— 复制品在
  组件改尺寸、换图标时不会跟着变，违反「演示即真实组件」。
- 组件页 ⑥ 段修正：不可聚焦的原因是 `visibility: hidden`，不是
  `pointer-events: none`（后者只挡鼠标、挡不住 Tab）。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。 

## 2026-11-05 · 空状态页整理与插槽标签修正（v2.4.39）

**依据存档**：[archive/2026-11-05-空状态页整理与插槽标签修正.md](archive/2026-11-05-空状态页整理与插槽标签修正.md)

### 新增

- `UiEmpty` 新增 `titleTag`（`"p" | "h2" | "h3" | "h4" | "h5" | "h6"`，
  默认 `"p"`）：标题渲染成什么元素。空状态常是某个区块里唯一的内容，
  它就是那个区块的标题；由使用方按所在层级传，组件不猜。
- 组件页 ④ 段补齐三条插槽与多个动作的演示：`empty-icon` / `empty-title` /
  `empty-desc` / `empty-actions`。`DemoEmpty` 按 `variant` 切换，与
  `DemoList` / `DemoSteps` 同一套做法。
- `check-overflow` 新增「empty · 插槽演示与操作区」断言：每个演示岛标题
  非空；三条插槽演示必须真的出现替换后的标记；说明插槽外层必须是
  `<div>`；多个动作演示必须有 ≥2 个动作且操作区是居中 flex 行。

### 修改

- **插槽版标题与说明改用 `<div>`。** 原来统一用 `<p>`，而 `<p>` 的内容
  模型只允许行内元素 —— 插槽里放 `<ul>` / `<div>` 时浏览器会把它拆成
  「空 `<p>` + 块」，内容落到样式外面且 SSR 水合失配。属性版仍是 `<p>`。
- **`.empty__desc` 加 `max-width: 60ch` + `margin-inline: auto`。**
  实测 1120px 容器里 14px 一行排 52 个汉字，长说明读起来很累；
  60ch 约 40 个汉字，与正文行宽同一量级。
- **`.empty__action` 改为居中 flex 行**（`flex-wrap` + `gap`）。原来只有
  `margin-top`，两三个动作会贴左挤在一起。
- **`.empty__title` / `.empty__desc` 清掉浏览器默认外边距**（`margin: 0`
  再按令牌给 `margin-top`）。插槽版换成 `<div>` 后不会再多出默认边距。
- 组件页 ① 段把「一个岛演示两种语义」拆成两个演示，各自紧跟代码块。
- 组件页 ⑤ 段拆开重写：宽度由父容器决定、虚线框不可关、标题默认不是
  标题元素、属性是纯文本、不内置动作按钮。
- 组件页 ⑥ 段补三条：图标是装饰、`<img>` 要给 `alt=""`、异步变成空状态
  时不会主动播报（没有 `role="status"` / `aria-live`）。

### 删除

- 组件页 ⑤ 段「需要进入读屏的标题导航时，自己写外层结构」—— 有了
  `titleTag` 这条不再成立。

## 2026-11-05 · 骨架屏页整理与预设几何（v2.4.40）

**依据存档**：[archive/2026-11-05-骨架屏页整理与预设几何.md](archive/2026-11-05-骨架屏页整理与预设几何.md)

### 新增

- `UiSkeleton` 的预设形态接受 `label`：传了以后整组变成 `role="status"`
  + `aria-label`，不再写死 `aria-hidden`。原来的声明写着「仅单块有效」，
  而 props 定义里没有这一层限制 —— 传了静默失效。
- 组件页拆成五个演示岛：`skeleton`（card）、`skeleton-list`、
  `skeleton-table`、`skeleton-paragraph`、`skeleton-block`（单块自拼）。
  `DemoSkeleton` 按 `variant` 切换，与 DemoList / DemoSteps / DemoEmpty 同套。
- `check-overflow` 新增「skeleton · 预设几何与装饰语义」断言：五个演示都
  必须渲染出骨架块且默认 `aria-hidden`；card 预设的媒体位必须是 16:9、
  贴住卡片内沿、顶部圆角 ≥16px、媒体到第一行的间距等于正文 padding。
- `.skeleton-set__media` 形状类：`aspect-ratio: 16 / 9` +
  `border-radius: var(--radius-card) var(--radius-card) 0 0`。

### 修改

- **卡片预设的媒体位按真实卡片的几何重画。** 原来写死 `height: 112px`、
  `border-radius: var(--radius-lg)`（10px），放进 16px 圆角的 `.card` 里
  上沿露出方角，比例也随容器宽度漂移。
- **卡片预设的正文内边距改用 `--space-card`**（原为 `--space-3` 且左右为 0，
  文字贴住卡片边缘），并给 `.skeleton-set--card` 加 `gap: 0` —— 否则外层
  gap 与正文 padding 叠加，媒体到第一行是 32px 而非真实卡片的 24px。
- 演示舞台限宽 320px（`.skdemo`）：形状按父容器宽度算，铺满演示格时
  list 的头像行被拉成长带，看不出「贴近真实内容」。
- 单块演示从「一块 60% × 14px」改成三块 + `.sk-stack` 容器，同时演示
  「骨架块自带无外边距、行距由外层给」。
- 组件页 ② 基础用法重写：原示例把三块塞进 `.card` 却不给布局样式，
  照抄出来三块贴在一起。改为 `aria-busy` + `label` 的最小加载态写法。
- 组件页 ③ 段补齐四个漏写的属性：`preset` / `rows` / `columns` / `label`。
  原表只有 `width` / `height` / `radius`，而演示一直在用 `preset`。
- 组件页 ⑤ 段重写：删掉与实现矛盾的「动画不响应 prefers-reduced-motion
  以外的情况」（全局规则确实响应），补预设不可无限调、块间无自动间距、
  只有微光一种观感、媒体固定 16:9 四条真实边界。
- 组件页 ⑥ 段改正两处：删除「不响应指针事件」（CSS 没有这条规则），
  把 `aria-busy` 与 `label` 的关系写成两层信息而非二选一。

### 删除

- 组件页 ① 段旧的「演示把四种预设并排摆出来」—— 已拆成四个演示。

## 2026-11-09 · 命名去歧义与三页整理（v2.4.41）

**依据存档**：[archive/2026-11-09-命名去歧义与三页整理.md](archive/2026-11-09-命名去歧义与三页整理.md)

### 新增

- `docs/i18n.html`：语言包参考页（10 节）。讲三层结构与职责、内置文案清单、
  三种切换方式、注册新语言、回退链、做不到的七件事、相关 API。
  进了 `TEACHING_PAGES`，每个演示必须配代码块。
- 组件页 `locale-provider` 新增「自己的组件也要说多语言：用 `t()`」子节，
  含一个只用 `t()`、不含任何内置组件的演示。
- `check-overflow` 新增四条断言：
  - 「brand-picker · 菜单项数、默认槽与回显」：项数从 `presets.json` 数，
    切预置验 `data-brand` + `localStorage` + 回显，切默认验清空。
  - 「dark-mode-toggle · 三态图标与 aria」：点三次覆盖三态，system 态必须
    画显示器且移除 `data-theme`。
  - 「locale-provider · 切换后可见文案真的变」：读可见文字而非 aria-label。
  - 「icons · 数量与生成物一致」：从 `data.generated.ts` 数出真实条数对账。
- 组件测试补三条：`UiDarkModeToggle` 三态图标、aria 前缀、`UiBrandPicker`
  触发器的「主色：默认」。

### 修改

- **`UiThemeToggle` → `UiDarkModeToggle`，`UiThemePicker` → `UiBrandPicker`。**
  两者原名都带 `theme`，而「主题」页讲的是主色 —— 侧栏两个条目都以「主题」
  开头，读者分不清谁管哪条轴。现在各自对应自己的 `data` 属性。
  不保留旧名别名（产品未发布、无外部使用者）。
- **CSS 类名 `theme-picker__*` → `brand-picker__*`**（6 条）。
- **i18n 键名 `theme.*` → `darkMode.*`、`themePicker.*` → `brandPicker.*`**（8 条）。
  中英文语言包、`UiMessages` 类型、两个组件的 `t()` 调用、测试断言同步。
  菜单标题文案从「主题色」改为「主色」，`aria-label` 前缀从「外观」改为「明暗」。
- **修 `UiDarkModeToggle` 的图标死代码。** 模板按 `resolved` 判断图标，
  而 `resolved` 只有 light/dark，第三个分支（跟随系统 → 显示器）永远走不到：
  系统浅色时画太阳、系统深色时画月亮，用户看不出自己在系统态。改为先判 `mode`。
- **修图标数量：实际 330，文档写 329。** 参考页两处、`README.md`、
  `icon-picker.html`、`UiIcon.vue` 注释各写一份，长期一致地错。
- **修图标页 ① 段「默认 24」**：实现与属性表都是 20。
- **修图标页 ① 段演示与代码不成对**：三段代码块只配一个演示。
- **补图标页 ② 段的 `hasIcon()` / `listIcons()`**：⑤ 段让读者去查，但 ② 段
  从没介绍过这两个函数。
- **`locale-provider` 组件页瘦身**：注册语言、`t()` 之外的模块能力移到参考页，
  ⑤ 段第一条写明「不是 i18n 方案，只是它的组件入口」。
- **`icons.html` 从 12 节收到 10 节**：删掉与组件页重复的属性表、尺寸、用法、
  无障碍四节，改为指向组件页。
- **`docs/docs.css` 给标题加 `overflow-wrap: anywhere`**：改名后
  「UiDarkModeToggle 明暗模式切换」在 320px 下撑宽整页 34px。
- 文档站侧栏「指南」组新增「语言包」，`vite.config.ts` 的 PAGES 同步。

### 删除

- `docs/components/theme-picker.html`、`docs/components/theme-toggle.html`
  （旧名页面，未保留跳转 —— 未对外分享过）。

## 2026-11-10 · 图标按钮与仅读屏可见两页（v2.4.42）

**依据存档**：[archive/2026-11-10-图标按钮与仅读屏可见两页.md](archive/2026-11-10-图标按钮与仅读屏可见两页.md)

### 新增

- `UiIconButton` 新增 `title` 属性：默认取 `label`，可覆盖为动态文案
  （切换型按钮传「取消收藏」这类）。纯图标按钮原本对鼠标用户完全没有提示。
- `.icon-btn[aria-pressed="true"]` 的按下态样式（品牌底色 + 对应文字色）。
  原先 `aria-pressed` 能透传，但没有任何视觉反馈。
- 组件页两个新演示：`icon-button-toggle`（切换型，真能切）、
  `icon-button-icons`（线性 / 实心 / 品牌三种来源并排）。
- 组件页新演示 `visually-hidden-repeat`：三个相同的「查看详情」靠 sr-only
  补订单号 —— 演示「追加而非覆盖」这个 `aria-label` 做不到的场景。
- `check-overflow` 新增两条断言：
  - 「icon-button · 填充判断、title 与按下态」：三种图标来源各自的
    `icon--filled` 类；`title` 自动等于 `label`；按下态底色不等于未按下。
  - 「visually-hidden · 1px 裁剪与追加语义」：尺寸必须 1×1、必须 absolute、
    必须有 clip-path、不能吃掉点击；重复链接演示必须保留可见文字且不用
    `aria-label`。
- 组件测试补四条：`filled` 的三态、`title` 同源与覆盖、`aria-pressed` 透传。

### 修改

- **修 `UiIconButton` 的 `filled` 默认值：`false` → `undefined`。**
  `false` 会覆盖 `UiIcon` 的自动判断，使 9 个 `-filled` 图标与 71 个品牌
  logo 全被按描边渲染、多出一圈边。组件注释里恰好写着「品牌用描边渲染
  会多出一圈边」—— 它在犯自己警告过的错。
- 组件页 `icon-button` 按「将来会有 `UiButton`」的前提重写：① 段拆成
  「四种形态 / 切换型 / 三种图标来源」三块，每块演示与代码一一对应；
  ⑤ 段三条「直接用 `.icon-btn` 类」的绕过路径标注为过渡状态。
- 组件页 `visually-hidden` 重写：修掉 ① 与 ⑤ 关于焦点的自相矛盾；
  ⑤ 段补上「`u-sr-only` 会撑宽页面」（实测 129px）这条真实故障 ——
  它此前只写在 `AGENTS.md` 与存档里；新增「什么时候该用它」一节说明
  与 `aria-label` / `aria-describedby` 的区别；② 段的裸 `<svg>` 改为 `UiIcon`。
- 演示样式的链接改用独立类 `.order-link`，不碰发布类 `.link-brand` ——
  sr-only 的 span 就在 `.link-brand` 内部，任何作用于该链接的字号或
  margin 规则都会连带改掉它，被「样式漏进演示区」断言拦下。

### 删除

- 组件页 ⑥ 段「`Ctrl+F` 不会命中 sr-only 文字」的说法 —— 那是推断，
  未在本环境验证；改为实测确认的「鼠标点不到」。

---

## 2026-11-11 · 图片页与图上压字（v2.4.43）

**依据存档**：[`archive/2026-11-11-图片页与图上压字三档.md`](archive/2026-11-11-图片页与图上压字三档.md)

### 新增

| 位置 | 作用 |
|---|---|
| `scripts/bake-image.mjs` | 把压暗烘焙进像素：`--dir bottom\|top\|full`、`--alpha`、`--mid-ratio`、`--mid-offset`。用它替代 sharp 的合成合成——本环境里 SVG 渐变经 sharp 渲染恒为单色，只有逐像素计算才能得到真实渐变 |
| `src/styles/components.css` `.img-caption--top` / `--center` | 图上压字的另外两个位置。`--center` 用文字阴影而不是遮罩 |
| `docs/demo/hero-baked-demo.webp` | 烘焙示例图，由电脑桌面照生成，只用于第 10 节对比 |

### 删除

- **`.img-frame--scrim-full`（整图均匀压暗）。** 遮罩的语言是「局部强化」，
  均匀压暗是「整图降级」，与「让读者看清这张图」的目的相反。实测三档的
  白字对比度分别是 12.3:1 / 11.9:1 / 10.4:1，全都远超 AA —— 均匀压暗是
  用过剩的安全换掉了图片可读性。这个类是本轮新加、全库零引用，直接删除。

### 修改

| 位置 | 改动 |
|---|---|
| `docs/images.html` | 图上压字从「容器 + 遮罩」两层补成三层（+ `.img-caption`），配三个真实渲染的演示；第 10 节「烘焙」补上可直接运行的三种做法与三格对比（烘焙 / 未烘焙 / 未烘焙 + CSS 遮罩）；第 11 节「压字玻璃」改为跳转 `patterns.html#glass`，不再重复演示 |
| `docs/demo/patterns.css` | `.glass` 此前既无背景图也无模糊（一张 200px 高的卡片被 `blur(12px)` 糊成色块），补上真实背景与 `blur(4px)` |
| `docs/demo/images.css` | 接收 `.viewport-sim` / `.sims`——它们此前在 `demo/icons.css` 里，而 `icons.html` 从未用到，导致图片页那节塌成纯文本 |
| `src/styles/components.css` `.img-caption` | 底部定位之外补两个变体；`--center` 的文字阴影取「近而深」（2px + 8px 两层），避开大范围扩散的灰晕 |
| `docs/demo/*.css` 的演示图 | 全站统一为电脑桌面照 `hero-workspace-960.webp`，避免烘焙版被当作未压暗原图、造成双重压暗 |

### 修复

- **`docs/images.html` 声称「仓库存了这个脚本，一条命令」，但当时没有这个脚本。**
  现在有了，同时写明它**不在发布包内**（`package.json` 的 `files` 不含
  `scripts/`），npm 用户需自行实现或用 ImageMagick。
- **`check-docs-truth.mjs` 的章节编号检查只认裸 `<h2>`**，给标题加了
  `id`（为了锚点）就漏检。正则改为 `<h2(?:\s[^>]*)?>`。

### 检查

- `check-overflow.mjs` 的「图上压字三层」断言组：`.img-caption` 必须在页面上
  真实渲染（不能只出现在代码块里）、遮罩方向必须与文字位置成对
  （`scrim`→底部 / `scrim-top`→顶部）、居中那档不许配遮罩、
  已删除的 `--scrim-full` 不许再被提及。

## 2026-11-11 · 视口回归补 1920 档（v2.4.44）

**依据存档**：[`archive/2026-11-11-视口回归补-1920-档.md`](archive/2026-11-11-视口回归补-1920-档.md)

### 新增

| 位置 | 作用 |
|---|---|
| `scripts/check-overflow.mjs` `WIDTHS` 的 `1920` | 补上「内容列顶到上限之后」这一状态。实测宽度链：1440 → 主内容列 896（还在长）、1600 → 1056（还在长）、1920 → 1524 / 1120 **同时封顶**。之前 15 档没有一档在封顶之后 |
| `scripts/check-overflow.mjs` `PRIMARY_WIDTH = 1440` | 「每页只检查一次」的断言基准，与探测档位解耦 |

### 修改

| 位置 | 改动 |
|---|---|
| `scripts/check-overflow.mjs` 四处 `WIDTHS[WIDTHS.length - 1]` | 改为 `PRIMARY_WIDTH`：Foundation 是否生效、块前题头间距、章节标题间距、演示区样式污染。原来直接追加 1920 会把这四条静默挪到 1920 上跑，期望值是在 1440 下量的 |
| `ARCHITECTURE.md` `scripts/` 目录树 | 「视觉回归（16 页 × 11 档视口）」早就过期（实际 57 页），改为不带数量的表述 —— 派生事实不手写 |

### 检查

- 断言有效性经过验证：临时给 `.docs-columns > .container` 加
  `@media (min-width: 1800px) { min-width: 2400px }`，56 页全部在 1920
  被抓出「横向溢出 740px」，同一份改动在 15 档下**一项都不报**。
  验证后已还原，`git diff docs/docs.css` 为空。
- 全量：57 页 × 16 档 = **912 组合**无横向溢出、页头页脚均正常（原 855）。

## 2026-11-11 · 页面形态页与实现页改名（v2.5.0）

**依据存档**：[`archive/2026-11-11-页面形态页与实现页改名.md`](archive/2026-11-11-页面形态页与实现页改名.md)

### 新增

| 位置 | 作用 |
|---|---|
| `docs/pages.html` | 「页面形态」：列表 / 详情 / 表单 / 设置四种骨架。每个形态三段：可复制代码、**组件已替你处理什么**、**哪些是业务决定** |
| `docs/src/docs/demos/DemoPageShapes.vue` | 四个形态的演示岛（`shape-list` / `shape-detail` / `shape-form` / `shape-setting`），全部挂真实组件 |
| `docs/demo/pages.css` | 演示舞台 `.shapedemo` 与设置页分组小标题。骨架内部一律用发布类，不自造类名 |
| 侧栏 `pages.html`「页面形态」/ `patterns.html`「注意事项」 | 两个并列入口；图标分别换成 `dashboard` / `alert-triangle` |

### 修改

| 位置 | 改动 |
|---|---|
| `docs/patterns.html` | 页名「实现要点」→「注意事项」；导语改为「不报错但会坏」，并指向页面形态页；「见主题页第 05 节」补成真链接 |
| `scripts/check-component-pages.mjs` | `TEACHING_PAGES` 加 `pages.html` —— 形态页的演示就是骨架本身，演示与代码不一致等于教错 |
| `src/styles/utilities.css` | `u-scroll-x` 的注释原指「第 03 节」（那是相邻色块），改为第 04 节；两处「实现要点」改「注意事项」 |
| `docs/index.html` / `docs/README.md` | 首页「接下来去哪」加「搭页面」；README 的表补一行 |
| `docs/vite.config.ts` | `PAGES` 加 `pages` —— **这是页面清单的唯一源**，不加进去页面照常构建、`check` 全过，但 `check:overflow` 根本不测它 |
| `docs/surfaces.html` / `docs/images.html` | 指向旧页名的两处引用同步 |

### 修复

- **新增页面漏了 `PAGES`，视口回归仍然报「57 页」。** 第一次跑
  `check:overflow` 出来是 57 页 × 16 档，新页面完全没被测到 —— 而它在
  320px 下本来可能溢出。补进 `PAGES` 后为 58 页 × 16 档。
- **详情页面包屑与标题写同一串文字**，读者看到「订单 #A-20482」出现两遍。
  面包屑改为指层级（订单 / 详情）。
- **详情页代码块只列了 5 个字段中的 2 个**，与演示不符。补齐 5 个，
  并补上 `crumbs` 的写法。

### 检查

- 四个形态逐个截图核对：全部真实渲染（`data-demo` 子节点非空）、
  文案正确、320px 下 `scrollWidth === 320` 无溢出。
- 全量：**58 页 × 16 档 = 928 组合**无横向溢出、页头页脚均正常。

## 2026-11-11 · 侧栏补页面形态并加导航检查

**依据存档**：[archive/2026-11-11-侧栏补页面形态并加导航检查.md](archive/2026-11-11-侧栏补页面形态并加导航检查.md)

### 新增

| 位置 | 作用 |
|---|---|
| `scripts/check-docs-nav.mjs` | 对账 `PAGES` / `NAV_LINKS` / `GROUPS` 三份清单，已接进 `npm run check` |

### 修改

| 位置 | 改动 |
|---|---|
| `docs/src/docs/site.ts` | `NAV_LINKS` 加 `icon-picker.html`（图标 `select`） |
| `docs/src/docs/DocsSidebar.vue` | `GROUPS` 的「指南」组加 `pages.html`；「组件」组调整顺序；顶部注释改为「`files` 是白名单，漏了会被静默过滤」 |
| `package.json` | `check` 里插入 `check-docs-nav.mjs` |

### 修复

- **v2.5.0 的「页面形态」页没有出现在侧栏。** 页面构建正常、`check` 全过、
  928 组合无溢出，但 `GROUPS` 是白名单，没被收进去的页面被静默过滤。
  根因是 `DocsSidebar.vue` 的注释写着「这里不出现具体链接」，而代码里
  逐条枚举文件名 —— 注释与代码相反。
- **`icon-picker.html` 此前侧栏完全看不到。** 它在 `PAGES` 与 `GROUPS` 里，
  但不在 `NAV_LINKS`；`classes.html` 有六处指向它，读者只能偶然点进去。
  新检查第一次运行就报了出来。

## 2026-11-11 · 新增 UiButton 按钮组件（v2.6.0）

**依据存档**：[`archive/2026-11-11-新增-UiButton-按钮组件.md`](archive/2026-11-11-新增-UiButton-按钮组件.md)

### 新增

| 位置 | 作用 |
|---|---|
| `src/vue/components/UiButton.vue` | 带文字的按钮：六种色调 × 三档尺寸，`icon` / `trailing-icon` / `#icon` 插槽、`loading`、`block`、`pill`、`href` |
| `docs-dev/components/button.md` | 六段组件页；⑤ 边界写明链接形态的「半禁用」、不做下拉按钮、`ghost` 只适合深色面 |
| `docs/src/docs/demos/DemoButton.vue` | 五个演示岛（tone / size / icon / state / layout），加载态可点击触发 |

### 修改

| 位置 | 改动 |
|---|---|
| `src/styles/components.css` | 补 `.btn:focus-visible`（此前只有 `a` 与 `.icon-btn` 有焦点环）；重写 `.btn--loading` 着色；补 `.btn--disabled-link` 与 `.btn__icon` |
| `docs/src/docs/demos/index.ts` / `docs/build-component-pages.mjs` | 注册 `button-*` 五个岛；「通用」分组加 `button` |
| `src/vue/index.ts` | 导出 `UiButton` |
| `docs-dev/components/icon-button.md` | ⑤ 段三处「`UiButton` 提供后改用……」改成现在时 |
| `DEVELOPMENT.md` | 组件清单重跑（41 → 42） |

### 修复

- **`.btn` 一直没有 `:focus-visible`。** `a:focus-visible` 与
  `.icon-btn:focus-visible` 都用 `--focus-ring`，只有 `.btn` 靠浏览器默认
  outline。三种按钮同页是常态，焦点环不一致像某个控件坏了。
- **`.btn--loading` 的转圈在浅底按钮上不可见。** 旧写法给整个按钮
  `color: transparent !important`，再单独给 `::after` 指定白色 ——
  `btn--text`（透明底 + 品牌色字）上的转圈是白纸白线，什么都看不见；
  `btn--danger` / `btn--ghost` 从未被覆盖到。改为只让文字透明、转圈继承
  `currentColor`，六种色调一次全对。
- **加载态的文字改用透明而非 `visibility: hidden`。** 后者会把文字从
  无障碍树里拿掉，读屏用户在加载中听不到按钮名。

### 检查

- 五个演示逐个截图核对：按钮数量 6 / 3 / 5 / 4 / 4，六种色调的类名逐个
  比对（`btn--primary` … `btn--ghost`），控制台无错误。
- 加载态实测：转圈 `border` 为 `rgb(255,255,255)`、文字
  `rgba(0,0,0,0)`、`aria-busy="true"`，按钮宽度未跳动。
- 全量：**59 页 × 16 档 = 944 组合**无横向溢出、页头页脚均正常。

## 2026-11-11 · 按钮测试与导航归位（v2.6.1）

**依据存档**：[`archive/2026-11-11-按钮测试与导航归位.md`](archive/2026-11-11-按钮测试与导航归位.md)

### 新增

| 位置 | 作用 |
|---|---|
| `src/vue/__tests__/button.spec.ts` | 30 项：元素选择（`<button>` / `<a>`）、四种禁用语义、`loading` 的 `aria-busy` 与文字保留、纯图标 `label` 的两态、六种色调映射、三档尺寸、图标尺寸、`block` / `pill` |

### 修改

| 位置 | 改动 |
|---|---|
| `docs/build-component-pages.mjs` | `button` 从「通用」组移到「表单」组并排最前；`CATEGORIES` 的 `form.slugs` 首项改为 `button` |
| `DEVELOPMENT.md` | 组件清单重跑（分组变化） |

### 修复

- **`UiButton` 的三条决定此前没有任何东西守着。** 默认 `tone="secondary"`、
  `href + disabled` 的半禁用语义、纯图标时 `label` 的两态，三条都是
  「改完页面看起来一样」的回归 —— 截图与人眼验收都发现不了。
- **按钮在侧栏里归错了组。** 它此前在「通用」组，与 `icon` / `icon-button` /
  `visually-hidden` 这些基础设施并列；而按钮是页面上的主要动作与表单的
  提交出口，现在在「表单 → 按钮」排最前。

### 检查

- 新增 30 项单测，全套 **400 项通过**（原 370）。
- 侧栏实测：`按钮 → 字段容器 → 单行输入框`，当前项 `aria-current="page"`
  正确，截图核对无异常。
- 踩到一个断言错误并修正：`UiIcon` 的尺寸走 `.icon--16` / `.icon--20`
  类名，不是 `width` 属性 —— 按属性断言会得到 `undefined`。
- 全量：**59 页 × 16 档 = 944 组合**无横向溢出、页头页脚均正常。

## 2026-11-11 · 按钮语义色说明与 tag 信息档（v2.6.2）

**依据存档**：[`archive/2026-11-11-按钮语义色说明与-tag-信息档.md`](archive/2026-11-11-按钮语义色说明与-tag-信息档.md)

### 新增

| 位置 | 作用 |
|---|---|
| `button.md` ① 段「色调与语义色的分工」 | 写明按钮 `tone` 与语义色是两套东西、为什么不提供 success / warning / info（语义不成立 + 对比度不够），附四档 `main` 配白字的实测值 |
| `button.md` ① 段「纯图标按钮：这里和 UiIconButton 什么关系」 | 六行对照表 + 三条选型判据，附 `icon-button.html` 链接 |
| `button.md` ④ 段「两种用法各一个实例」 | `button-event` 演示：点击真实累加并反馈，`#icon` 插槽真实替换图标 |
| `src/styles/components.css` `.tag--info` | 语义标签的第四档。语义色系统 / Toast / 提示块都是四档，只有标签缺了「信息」 |

### 修改

| 位置 | 改动 |
|---|---|
| `docs-dev/components/icon-button.md` | 开头加「带文字的按钮用 UiButton」与选型判据，回链 `button.html` |
| `docs/src/docs/demos/DemoButton.vue` | 新增 `event` 变体 |
| `docs/src/docs/demos/index.ts` | 注册 `button-event` |
| `docs/surfaces.html` | 徽章演示补 `tag--info`（「审核中」），代码块同步；「三种语义色」改「四种」 |

### 修复

- **`.tag--info` 长期缺失。** 语义色是四档（颜色页第 05 节）、Toast 是四档、
  `prose` 提示块是四档，**只有标签是三档**。写「审核中」「已同步」这类
  中性状态时无处可归，只能借用 `tag--brand` —— 而 brand 跟着主色变，
  语义状态应该是固定的。

### 检查

- `tag--info` 实测渲染：底 `rgb(231,241,255)` / 字 `rgb(25,77,138)`，
  与 `--color-info-bg` / `--color-info-text` 一致；四档并排截图核对协调。
- `button-event` 实测：点两次从「保存」→「已保存 · 第 1 次」→「第 2 次」；
  `#icon` 插槽的 SVG 三条 path 全部进入，无控制台错误。
- `tag--info` 的类名索引 demo 从 `[]` 变为 `["surfaces"]`。
- 400 项测试通过，typecheck 通过。

## 2026-11-11 · 图标按钮居中修复（v2.6.3）

**依据存档**：[`archive/2026-11-11-图标按钮居中修复.md`](archive/2026-11-11-图标按钮居中修复.md)

### 新增

| 位置 | 作用 |
|---|---|
| `button.spec.ts` 两项 | 纯图标时不渲染 `.btn__label`；有文字时仍渲染（加载态要单独把它设透明） |

### 修改

| 位置 | 改动 |
|---|---|
| `UiButton.vue` | `.btn__label` 加 `v-if="$slots.default"` —— 纯图标时整个 span 不渲染 |
| `src/styles/components.css` `.btn--icon` | 加 `gap: 0`，作为手写类调用方的第二道防线 |
| `docs-dev/components/button.md` | 「（🔍 / 🗑）」改成「（搜索、删除）」 |

### 修复

- **纯图标按钮里的图标左偏 4px。** 实测 左 8 / 右 16。根因：`.btn` 有
  `gap: 8px`，而 `.btn__label` 是个空 `<span>` —— 宽度为 0，但它是**元素**，
  照样参与 flex 排布，内容宽变成「图标 16 + gap 8 + 空 span 0 = 24」，
  居中后图标左偏 `gap / 2 = 4px`。空元素不会因为宽度是 0 就从 flex 里消失。
- **组件页用 emoji（🔍 / 🗑）指代图标。** 它们在每个平台渲染成不同的写实
  图形，与页面里的线性图标混在一起，读者会以为页面上真有这两个图标；
  也与「自托管字体、不依赖系统字体」的定位矛盾。改成按钮的可访问名称。

### 检查

- 修复后实测：两个纯图标按钮均为 **左 12 / 右 12**，完全居中；
  `.btn__label` 不再渲染。
- 402 项测试通过（原 400），typecheck 通过。

## 2026-11-11 · 版本号改为按影响出号

**依据存档**：[`archive/2026-11-11-版本号改为按影响出号.md`](archive/2026-11-11-版本号改为按影响出号.md)

本轮不出号。

### 修改

| 位置 | 改动 |
|---|---|
| `DEVELOPMENT.md` §7 | 「每次推送都出一个补丁号」换成判定表：出号看「使用方看到什么变了」，不看提交次数；同一条工作线内修正自己刚造的缺陷不出号，并入原提交；推送后才发现的自造缺陷只能出新号（已发布 tag 不改写） |
| `DEVELOPMENT.md` §10 | 新增「几何要量，不要看」：盒子类改动必须用 `getBoundingClientRect()` 量居中、档位、间距三组数，量到的数写进日志 |

### 删除

- **「每次推送都出一个补丁号」这条规则。** 它让版本号变成提交计数器：
  v2.6.0 → 2.6.1 → 2.6.2 → 2.6.3 里有三个号是「修自己刚造出来的东西」，
  使用方看到四个版本，实际只该看到一个。

### 为什么配套加了「几何要量」

只改版本号规则，bug 数量不会减少。4px 那次的真教训不是「不该升号」，
而是**有截图却没量** —— 截图能证明「有东西」，证明不了「对」。居中差
4px 在缩略图里看不出来，在页面上是明显的偏。

## 2026-11-12 · 表格组件与无障碍修复（v2.7.0）

**依据存档**：[`archive/2026-11-12-表格组件与无障碍修复.md`](archive/2026-11-12-表格组件与无障碍修复.md)

### 新增

| 位置 | 作用 |
|---|---|
| `src/vue/components/UiTable.vue` | 插槽版表格。`caption` 必填、滚动容器可聚焦、`responsive="cards"`、`sticky-head` |
| `docs-dev/components/table.md` | 六段组件页，⑤ 边界写明「不做数据表格」「卡片模式依赖 data-label」 |
| `docs/src/docs/demos/DemoTable.vue` | 四个演示：caption 隐藏 / 可见 / 卡片模式 / 合计行 |
| `scripts/check-tables.mjs` | 守 caption、scope、tabindex+role+aria-label、卡片表 data-label |
| `scripts/fix-tables.mjs` | 批量补四类属性。`--dry` 预演 |
| `src/vue/__tests__/table.spec.ts` | 12 项：caption 必渲染、容器可聚焦、三个插槽位置、模式类 |

### 修改

| 位置 | 改动 |
|---|---|
| `src/styles/components.css` `.tablewrap` | 加 `container-type: inline-size`（卡片模式的容器查询基准）、`max-width: 100%`、`:focus-visible` 焦点环；**删掉 `table { min-width: 600px }`** |
| `src/styles/components.css` `th` / `td:first-child` | **删掉 `white-space: nowrap`**，改默认允许折行 + `.nowrap` 显式声明 |
| `src/styles/components.css` 新增 `.table--cards` / `.table--sticky` | 卡片模式（容器 640px）+ 表头吸顶 |
| `docs/build-component-pages.mjs` | 生成的表格补 caption / scope / tabindex / role / aria-label；表格 caption 取最近的 h2/h3 |
| 全部 `docs/*.html` | 176 个滚动容器、177 张表、613 个 th 批量补齐属性 |
| `package.json` | `check` 接入 `check-tables.mjs`；新增 `fix:tables` |

### 修复

- **182 个滚动容器零 `tabindex`** —— 键盘够不到被裁掉的列，**WCAG 2.1.1
  Level A** 缺陷（axe 规则 `scrollable-region-focusable`）。
- **613 个 `<th>` 零 `scope`** —— 读屏分不出行标与列标。
- **177 张表零 `<caption>`** —— 表格导航里全是「表格」。
- **`th` / `td:first-child` 的 `nowrap`** 让长表头与长首列撑宽整张表。
- **`min-width: 600px`** 让 2 列表格在 320px 上被迫滚一片空白。

### 检查

- 卡片模式实测：三档视口（1440 / 640 / 420）无障碍角色**完全一致**
  （table 1 / row 5 / cell 8 / columnheader 3 / rowheader 4）。
- 卡片等宽与行内等高实测：同一行内宽度与高度各自唯一，跨行独立。
- `th` 在卡片里的表头灰底已清掉（实测背景 `rgba(0,0,0,0)`）。
- 表格无障碍检查：**60 个文件 / 351 张表 / 1244 个 th / 350 个滚动容器全部合规**。
- 414 项测试通过（原 402），typecheck 通过。

## 2026-11-12 · 卡片模式加行数闸门

**依据存档**：[`archive/2026-11-12-卡片模式加行数闸门.md`](archive/2026-11-12-卡片模式加行数闸门.md)

本轮不出号（补 2.7.0 刚交付的边界，功能还没到使用方手里）。

### 修改

| 位置 | 改动 |
|---|---|
| `src/styles/components.css` | 卡片规则整段收进 `.table--cards:not(:has(tbody > tr:nth-child(10)))` 闸门，用 CSS 嵌套让条件只出现一次 |
| `docs-dev/components/table.md` ⑤ 边界 | 写明 ≥10 行不卡片化、传 `responsive="cards"` 也不生效、合计行不计数、动态增减行会实时切换 |
| `scripts/check-tables.mjs` | 新增一条：闸门选择器必须还在 |

### 为什么

≥10 行的表卡片化后，手机上约等于 10 屏 —— 既比不了行（跨行不可比是卡片
模式固有的代价），也找不到位置（没有行号、没有表头可回看）。这时候横向
滚动反而更好：表头一直在，行与行的关系还在。

**闸门交给 CSS 而不是作者传参**：行数常由接口决定，作者写模板时未必知道；
而 `:has` 能直接判断，且随数据变化自动跟随。规则一旦需要人记就一定会漏。

**用闸门而不是「先卡片化再撤销」**：闸门不生效时基座样式一个字不用改，
不存在「撤销漏了一条」的 bug。代价是条件要写十次，所以用 CSS 嵌套提成一层。

### 检查

- 实测对照（420px 容器）：4 行 → `tbody` 为 `grid`、`tr` 为 `block`、
  `::before` 为 `"属性："`；12 行 → `tbody` 为 `table-row-group`、
  `tr` 为 `table-row`、`::before` 为 `none`。
- 两种行数的无障碍角色正常：4 行 table 1 / row 5 / cell 4，
  12 行 table 1 / row 13 / cell 12。
- 闸门断言验证过：把选择器改回 `.table--cards`，检查立刻报错；恢复后全过。
- 全量 `check` 通过，351 张表无障碍完整。

## 2026-11-12 · 表头背景只给列头

**依据存档**：[`archive/2026-11-12-表头背景只给列头.md`](archive/2026-11-12-表头背景只给列头.md)

本轮不出号（补 2.7.0 刚交付的表格组件的缺陷）。

### 修改

| 位置 | 改动 |
|---|---|
| `src/styles/components.css` | 裸 `th` 选择器拆成 `thead th`（底色 + `fs-sm`）与 `tbody th`（只加粗 + 主色）；新增 `tfoot th, tfoot td` 的加重上边框 |

### 修复

- **每一行第一项带表头底色，形成贯穿到底的灰带。** 裸 `th` 选择器把
  「列头」与「行标题」当成同一种东西：`<tbody>` 里的 `<th scope="row">`
  与同行的 `<td>` 是兄弟，给它加列头底色，视觉上像「这一列被选中了」。
  同时它比数据小一档字号，一行里两种字号。
  成因：表格基座此前从没有过 `tbody th`（当时的表都没有行标题），
  本轮加上 `<th scope="row">` 才暴露。
- **`tfoot` 的上边框从来没实现。** `table.md` 写着「自带一条加重上边框」，
  而 `components.css` 里 `tfoot` 一行规则都没有 —— 又一处「文档声称有、
  实现里没有」。

### 检查

- 实测（浅色 / 深色两模式）：`thead th` 底色 `rgb(244,244,244)` /
  `rgb(75,78,78)`；`tbody th` 底色 `rgba(0,0,0,0)`，字号 14px 与
  同行 `<td>` 一致；`tfoot th` 上边框 **2px**，浅色
  `rgb(194,194,194)`、深色 `rgba(255,255,255,.28)`。
- 两模式截图核对：第一列灰带消失，合计行上方有明确分界。

## 2026-11-12 · 表格手写路径补演示

**依据存档**：[`archive/2026-11-12-表格手写路径补演示.md`](archive/2026-11-12-表格手写路径补演示.md)

本轮不出号（补 2.7.0 刚交付组件的文档缺口）。

### 新增

| 位置 | 作用 |
|---|---|
| `docs-dev/components/table.md` ② 段「不用组件：只用两个类」 | 两段完整 HTML（表格版 / 卡片版）+ 用法判断 |
| `docs/src/docs/demos/DemoTableCss.vue` | 两个手写演示岛，**故意不挂 `UiTable`** —— 演示的就是纯类名路径 |

### 修改

| 位置 | 改动 |
|---|---|
| `src/styles/components.css` | 基座选择器改成 `table, .table`，让 `.table` 成为正式钩子 |
| `docs-dev/components/table.md` ③ 段 | 把「需要自定义时用 .tablewrap + .table」这句挪进 ② 段展开，③ 段只留「其余属性不透传」 |

### 修复

- **文档让人用的 `.table` 类从来不存在。** 实测：`grep '^\.table\b'` 只命中
  `.table--sticky`，`classes.json` 里没有 `table`，文档里 `class="table"` 的
  实际用法 0 处、裸 `<table>` 247 处。基座样式一直挂在裸元素选择器上，
  而文档与 `UiTable.vue` 都在引用一个空定义。
  不会报错，也「看起来有样式」（裸 `table` 选择器命中了）—— 所以不会自己暴露。
- **修法是两条选择器写在同一条规则里**，不是新增一份 `.table` 声明：
  这个文件的注释开头就记着，表格样式曾被复制 6 遍、漂移出 4 个版本。

### 检查

- 两个手写演示实测（420px）：`table-css-plain` 保持 `table-row-group` /
  `table-row`；`table-css-cards` 变 `grid` / `block` 且 `::before` 为 `"属性："`。
  两者 `tabindex="0"`、`role="region"`、列头有底色、行标题背景透明。
- 截图核对：手写版与组件版外观一致，`tr.hl` 高亮行生效。
- `.table` 现在出现在 `classes.json` 里（此前不存在）。
- 组件页演示数 209 → 211。

## 2026-11-12 · 卡片模式铺开到全站表格

**依据存档**：[`archive/2026-11-12-卡片模式铺开到全站表格.md`](archive/2026-11-12-卡片模式铺开到全站表格.md)

本轮不出号（补 2.7.0 刚交付的卡片模式没铺开）。

### 修改

| 位置 | 改动 |
|---|---|
| `docs/build-component-pages.mjs` | ≤9 行的表自动加 `table table--cards` 与 `data-label`；表头为空的列跳过（空标签在卡片里只剩一个「：」） |
| `scripts/build-class-index.mjs` | `cs-table` 加 `table--cards`；四个固定列补死 `data-label`（31 组 ≤9 行，其余 20 组由行数闸门自动挡掉） |
| `scripts/fix-tables.mjs` | 新增第 ④ 步：≤9 行的表自动开卡片并补 `data-label`；独立页的产物跳过 `classes.html` |
| `DemoTable.vue` / `DemoTableCss.vue` | 卡片演示舞台 420 → **560px**（420 时只放得下 1 张卡，横排演示不到） |
| `table.md` | 两处卡片演示加 `demo-layout: stack`（左右分栏会把演示挤回 1 列） |
| `scripts/check-tables.mjs` | data-label 判定改成按列序号，跳过表头为空的列 |

### 修复

- **卡片模式只开了 1 张表（演示自己）。** 上一轮补了无障碍属性，但没开
  `table--cards` —— 而 CSS 的行数闸门只是上限（≥10 行不卡片化），不是开关。
  现在 **328 张表**开了卡片模式。
- **卡片演示在演示格里只放得下 1 张卡，横排完全没演示到。** 舞台 420px
  减去演示格内边距只剩约 330px。

### 检查

- 演示页实测（1440）：舞台 560px，**2 张/行 × 2 行，每张 274px 等宽**。
- 手机宽度实测（390）：
  - `layout` 页 18 张表全部 `grid`
  - `colors` 页 6 张中 5 张 `grid`，**10 行那张正确保持 `table-row-group`**
  - `components/table` 页短表 `grid`、长表与手写版保持表格
- 表格无障碍：351 张表 / 1244 个 th / 350 个滚动容器 / **328 张卡片表**全部合规。
- 组件页演示数 211，全部配代码块。

## 2026-11-12 · 卡片模式改默认并修宽度

**依据存档**：[`archive/2026-11-12-卡片模式改默认并修宽度.md`](archive/2026-11-12-卡片模式改默认并修宽度.md)

本轮不出号（补 2.7.0 刚交付组件的默认值与溢出隐患）。

### 修改

| 位置 | 改动 |
|---|---|
| `src/vue/components/UiTable.vue` | `responsive` 默认值 `"scroll"` → `"cards"`；要横滚时显式传 `"scroll"` |
| `src/styles/components.css` | 卡片网格 `minmax(240px, 1fr)` → `minmax(min(240px, 100%), 1fr)` |
| `docs-dev/components/table.md` ③ 段 | 属性表更新默认值，并写明 `scroll` 的使用场景（逐行纵向比数字） |
| `docs-dev/components/table.md` ⑤ 段 | 新增「卡片宽度不是定值」：给出 560/420/320 三档实测，说明 `--table-card-min` 的覆盖方式 |
| `src/vue/__tests__/table.spec.ts` | 「默认不带 table--cards」→「默认带」，并补一条 `responsive=scroll` 去掉类 |

### 修复

- **卡片模式默认关闭，第一个演示在手机上仍是横滚。** 用户看到的 `table-basic`
  没传 `responsive`，于是按默认横滚。而横滚时被裁掉的列既看不见、也没人知道
  该横着滑 —— 默认值应该选「多数情况对」的那个，长表已由行数闸门保护。
- **`minmax(240px, 1fr)` 的 240px 是硬下限，容器窄于 240 时整行溢出。**
  窄于 240 的容器会出现（侧栏里的表、手机上内嵌的卡片）。下限改为
  `min(240px, 100%)`，与 `docs.css` 既有写法一致。

### 检查

- 实测（393px，iPhone 16 模拟）：`table-basic` / `table-caption-visible` /
  `table-cards` / `table-foot` **四个演示全部 `tbody: grid`**，卡片宽 303 = 容器宽。
- 卡片宽度随容器实测：560 → 2 张 × 274；430 → 1 张 × 430；320 → 1 张 × 320，
  三档均 `scrollWidth === clientWidth`（无溢出）。
- 截图核对：手机宽度下每张卡占满宽度，字段「标签：值」两段清晰。
- 表格无障碍 352 张 / 329 张卡片表全部合规；414 项测试通过（新增 1 项）。

## 2026-11-12 · 表格外观演示改整行排版

**依据存档**：[`archive/2026-11-12-表格外观演示改整行排版.md`](archive/2026-11-12-表格外观演示改整行排版.md)

本轮不出号（补 2.7.0 刚交付组件的演示排版与说明）。

### 修改

| 位置 | 改动 |
|---|---|
| `docs-dev/components/table.md` ① 段 | `table-basic` / `table-caption-visible` / `table-foot` 三段演示加 `demo-layout: stack`，改整行排版 |
| `docs-dev/components/table.md` ① 段开头 | 写明「宽度够就一定是表格形态，但判据是表格自己的容器宽度，不是屏幕宽度」 |

### 修复

- **桌面 1440 下第一个演示显示的是卡片形态。** 演示默认左右分栏，左格只有
  **407px**，小于容器查询阈值 640 —— CSS 没错，是演示排版把容器挤窄了。
  改整行后演示格 854px，恢复表格形态。

### 检查

- 实测（1440）：`table-basic` / `table-caption-visible` / `table-foot` 容器
  **854px → `table-row-group`（表格）**；`table-cards` 容器 560px →
  `grid`（卡片，它就是演示卡片的）。
- 顺带量了整站真实情况，确认阈值 640 在真实页面里是健康的：

  | 视口 | 正文列宽 | 18 张表已卡片化 |
  |---|---|---|
  | 1440 | 896 | 0 |
  | 1280 | 736 | 0 |
  | 1024 | 724 | 0 |
  | 900 | 600 | 18 |
  | 768 | 720 | 0 |

  桌面各档正文列都在 724 以上，表格全部保持形态；只有 900px 一档正文掉到
  600（页内目录仍占位），才转卡片。

## 2026-11-12 · 新增折叠面板组件（v2.8.0）

**依据存档**：[`archive/2026-11-12-新增折叠面板组件.md`](archive/2026-11-12-新增折叠面板组件.md)

### 新增

| 位置 | 作用 |
|---|---|
| `src/vue/components/UiCollapse.vue` | 容器：受控 / 非受控、`accordion`、`update:expanded` 与 `toggle` 事件 |
| `src/vue/components/UiCollapseItem.vue` | 一项：原生 `<button>` 标题 + `inert` 面板 + `#header` / `#extra` / `#arrow` 插槽 |
| `src/vue/components/collapse-context.ts` | provide/inject 契约与 `CollapseName` 类型 |
| `src/styles/components.css` | `.collapse` 一套类；`0fr → 1fr` 高度过渡；三层结构（panel / body / content） |
| `docs-dev/components/collapse.md` | 六段组件页，6 个演示 |
| `docs-dev/components/collapse-item.md` | 子组件页（check-components 要求每个导出都有一页） |
| `docs/src/docs/demos/DemoCollapse.vue` | 6 个演示变体 |
| `src/vue/__tests__/collapse.spec.ts` | 17 项：语义、留 DOM、inert、手风琴、受控、禁用、单独使用 |

### 修改

| 位置 | 改动 |
|---|---|
| `docs/build-component-pages.mjs` | 「其他」组改成**显式定义**（`table`, `collapse`, `collapse-item`），不再靠 leftovers 兜底 |
| `src/vue/index.ts` | 导出两个组件与 `CollapseName` |

### 修复

- **`0fr` 的网格轨道不接受 padding。** 第一版把 `overflow: hidden` 与
  `padding-bottom` 写在同一个 `.collapse__body` 上，收起状态的面板高度是
  **16px**（正好等于 padding），内容没被藏起来。原因：`0fr` 的最小尺寸是
  「内容的最小内容尺寸」，而 padding 不可压缩，元素的 padding 也不会被
  自己的 `overflow` 裁掉。拆成三层后收起项 `grid-template-rows: 0px`、
  面板高 0。

### 检查

- 实测（Chromium，组件页）：三项 `aria-expanded` 为 `[true,false,false]`，
  `inert` 为 `[false,true,true]`，收起项 `panelH: 0`，箭头角度
  开 `-135°` / 收 `45°`。
- 键盘实测：点第二项能开；焦点在第三项时按 `Space` 也能开。
- 手风琴实测：开第二项后第一项自动收起（`[false,true,false]`）。
- 受控实测：点外部按钮，两项 `aria-expanded` 同时从 `true` 变 `false`。
- 禁用实测：`:enabled` 为 `false`，Tab 从第一项直接跳到第三项（跳过禁用项）。
- 内容留在 DOM：收起状态 `innerText` 仍含被折叠的文字。
- 432 项测试通过（新增 17 项）；45 个组件 / 218 个演示六段齐全。

## 2026-11-12 · 折叠面板补图标插槽

**依据存档**：[`archive/2026-11-12-折叠面板补图标插槽.md`](archive/2026-11-12-折叠面板补图标插槽.md)

本轮不出号（补 2.8.0 刚交付组件的插槽）。

### 新增

| 位置 | 作用 |
|---|---|
| `UiCollapseItem` 的 `#icon` 插槽 | 标题前的图标位，作用域 `{ open }` |
| `collapse.md` ① 段「标题前的图标」 | 演示 + 代码 + `aria-hidden` 与尺寸的说明 |
| `collapse.spec.ts` 两项 | `#icon` 给了才渲染、图标位在标题之前 |

### 修改

| 位置 | 改动 |
|---|---|
| `src/styles/components.css` `.collapse__header` | `gap` 从统一 12px 改成基础 8px + 分段补足（图标 +4、箭头 +8、摘要靠 `margin-inline-start: auto`） |
| `src/styles/components.css` 新增 `.collapse__icon` | `currentColor` 继承、`flex: none`、`margin-inline-end: 4px` |
| 两页插槽表 | 补 `#icon` 一行，注明「必须自带 `aria-hidden="true"`」 |
| `DemoCollapse.vue` | 新增 `icon` 变体（配送 / 售后 / 账号安全三项） |

### 修复

- **不能无条件渲染图标包装元素。** 空包装宽度为 0 但仍吃 flex 的 `gap`，
  会把没有图标的标题推右 8px —— 与 `UiButton` 纯图标偏移是同一个 bug 的
  两种表现（那次偏 `gap / 2` 因为居中，这里偏整个 `gap` 因为左对齐）。
  插槽用 `v-if` 控制自身，实测无图标时标题左偏移 **0**。

### 检查

- 实测：图标在标题左侧、间隙 12px；图标色与标题色一致
  `rgb(10,10,10)`；悬停后一起变 `rgb(3,118,129)`；
  无图标时标题左偏移 0 且不渲染空包装；SVG 带 `aria-hidden="true"`。
- 摘要仍靠右：摘要右缘距箭头左缘 15px。
- 434 项测试通过（新增 2 项）；219 个演示全配代码块。

## 2026-11-12 · 组件页文字整理与部件合并

**依据存档**：[`archive/2026-11-12-组件页文字整理与部件合并.md`](archive/2026-11-12-组件页文字整理与部件合并.md)

本轮不出号（纯文档整理与检查机制调整）。

### 新增

| 位置 | 作用 |
|---|---|
| `scripts/lib/component-docs.mjs` 的 `MERGED_INTO` | 部件可以不单独建页，但检查转嫁给父页（父页缺失或不达标照样失败） |
| `DEVELOPMENT.md` §3「部件与父组件共用一页」 | 说明 `MERGED_INTO` 的用法与「不是豁免」 |
| `DEVELOPMENT.md` §3「这一页是给使用者看的」 | 该写 / 不该写的对照表 |

### 修改

| 位置 | 改动 |
|---|---|
| `docs-dev/components/collapse.md` | 全文重写，7 个演示保留，删掉实现机制与论证 |
| `docs-dev/components/table.md` | 全文重写，删内部类名 / CSS 实现 / 重复三遍的判据 / WCAG 编号 / 实测角色数 |
| `docs/build-component-pages.mjs` | 「其他」组去掉 `collapse-item` |

### 删除

- **`docs-dev/components/collapse-item.md`。** 内容合并进 `collapse.md` 的
  ③ 属性表（拆成「容器」与「每一项」两张小表）。同一件事说两遍，措辞必然漂移。

### 具体删掉的内容

| 原文 | 为什么删 |
|---|---|
| 「尺寸建议 18px：用 20px 会让图标压过文字」 | 论证，不是用法。用户只选图标、不填像素 |
| 「组件不知道列名，`::before` 也不知道」 | 实现机制 |
| 「布局用 `repeat(auto-fill, minmax(min(240px, 100%), 1fr))`」 | CSS 实现 |
| 「判据是容器宽度，不是视口宽度」重复三遍 | 说一遍就够 |
| 「实测五类角色数量相同（1/5/8/3/2）」 | 实测过程 |
| 「WCAG 2.1.1（Level A）」 | 读者需要的是「Tab 能进去」，不是标准编号 |

**保留的数字**只有读者需要用来决策的那类，例如「10 行及以上的表不会卡片化」
—— 读者要知道自己那张 12 行的表会怎样。

### 检查

- 44 个组件页 / 45 个组件全部达标（`UiCollapseItem` 由 `collapse.md` 承担）。
- 两页实测：collapse 7 个演示、table 6 个演示全部渲染，零空演示、零控制台错误。
- 生成器自动清掉了已删页面的残留产物（`collapse-item.html`）。
- 434 项测试通过；218 个演示全配代码块。

## 2026-11-12 · 钉准组件页该写什么

**依据存档**：[`archive/2026-11-12-钉准组件页该写什么.md`](archive/2026-11-12-钉准组件页该写什么.md)

本轮不出号（纯规则措辞调整，组件页内容没有变化）。

### 修改

| 位置 | 改动 |
|---|---|
| `DEVELOPMENT.md` §3 | 判据从「不该写实测数字」改成「读者拿这个数字干什么」，附四行判定表 |

### 明确不改

上一轮定的「不该写实测数字」口径太粗。扫了 44 个组件页，命中 6 处
「疑似实现细节」，逐个看过之后**全部保留**：

| 位置 | 内容 | 为什么留 |
|---|---|---|
| `button` | 四档语义色的白字对比度 | 读者用来决定敢不敢用某一档 |
| `breadcrumb` | `.breadcrumb__item + .breadcrumb__item::before { content: "›" }` | 要自定义分隔符就得改这里 |
| `locale-provider` | `::after { content }` 里的文字不受控 | 能力边界 |
| `side-nav` | 「实测 800×56 的图被渲染成 343px」 | 支撑「logo 必须给对尺寸」 |
| `visually-hidden` | 「实测把整页撑宽 129px」 | 支撑「必须给滚动项加 `position: relative`」 |
| `table` | `--table-card-min` | 公开的覆盖钩子，不是内部实现 |

新判据区分四种数字：用来决策的（写）、用来改的公开钩子（写）、
支撑必须遵守的规则的（写但压成一句）、只是论证过程的（不写）。
要防的只有最后一格：**实现者的判断被当成使用者的须知**。

已审过的 43 个组件页不再重审 —— 用户在其它对话里已经逐页过完。

## 2026-11-12 · 发布 2.8.1（v2.8.1）

**依据存档**：[`archive/2026-11-12-发布-2.8.1.md`](archive/2026-11-12-发布-2.8.1.md)

### 修改

| 位置 | 改动 |
|---|---|
| `package.json` 等 7 处版本标记 | `2.8.0` → `2.8.1` |
| `CHANGELOG.md` | 补 `2.8.0` 与 `2.8.1` 两条面向使用方的条目 |

### 为什么这次出号

`v2.8.0` 之后三个提交当时都按「不出号」处理（补刚交付的功能 / 纯文档），
但它们**已经推送了**：`#icon` 是新能力，使用方拿到的代码里多了一个插槽；
文档整理也改变了他们查文档时看到的东西。

攒到一个补丁号发出去，让版本号重新对齐「使用方拿到什么」，比让
`package.json` 长期停在旧值更清楚。

**下一轮注意**：若这种「收尾」持续到第四个、第五个提交，就该先出号再继续 ——
否则 `package.json` 与 `git describe` 会一直对不上。

### 发现的缺口

**`CHANGELOG.md` 此前停在 `2.4.43`，中间 10 个版本没有面向使用方的条目**
（`2.4.44` / `2.5.0` / `2.5.1` / `2.6.0`–`2.6.3` / `2.7.0` / `2.8.0`）。
`check-version.mjs` 只查「历史条目不能消失」，不要求每版都有，所以一直没报。

本轮只补 2.8.0 与 2.8.1（本轮实际交付、上下文完整）。更早的 8 个版本
分散在多轮对话里，凭记忆补写会失真，留成明确待办。

## 2026-11-12 · 新增头像组件（v2.9.0）

**依据存档**：[`archive/2026-11-12-新增头像组件.md`](archive/2026-11-12-新增头像组件.md)

### 新增

| 位置 | 作用 |
|---|---|
| `src/vue/components/UiAvatar.vue` | 纯展示头像：图片 / 首字 / 人形图标三态回退，四档尺寸、两种形状 |
| `src/styles/components.css` `.avatar` 一套类 | 「画框」构造：边框 + 一圈页面底色间隔 + 内容 |
| `docs-dev/components/avatar.md` | 六段组件页，含 `UiPopover` 菜单示例与可复制样式 |
| `docs/src/docs/demos/DemoAvatar.vue` | 5 个演示：四档尺寸 / 形状 / 三种回退 / 菜单 / 表格行内 |
| `src/vue/__tests__/avatar.spec.ts` | 23 项：三态回退、首字取字、alt 三态、加载失败、形状尺寸 |

### 修改

| 位置 | 改动 |
|---|---|
| `src/vue/index.ts` | 导出 `UiAvatar` |
| `docs/build-component-pages.mjs` | 「其他」组加 `avatar` |

### 设计取舍

- **不含菜单。** 点击出菜单用 `UiPopover` 的 `#trigger` 插槽包一层 ——
  方向键、`aria-haspopup`、焦点管理它都已做好，重写一遍必然漂移。
- **首字回退不能省。** 一屏十个没上传头像的人，如果都显示同一个人形图标，
  读者分不出谁是谁。实测 Naive UI 的对应组件连 `alt` 都没有。
- **间隔随尺寸变**：`xs`/`sm` 1px、`md`/`lg` 2px。24px 里塞 2px 间隔会
  吃掉 25% 可用面积。
- **不做头像组** —— 社交产品需求，后台系统几乎不出现。

### 修复

- **模板顶层的注释会让组件变成 fragment。** 第一版把说明注释写在 `<template>`
  里、根 `<span>` 之前，Vue 把注释当成另一个根节点 —— 页面上完全正常，
  但 `wrapper.classes()` 返回 `[]`，8 个单测全红。注释一律放进根元素内部。
- **`interactive` 的焦点环写在头像上是死代码。** 实测焦点落在 `UiPopover`
  的触发容器上，头像永远拿不到 `:focus-visible`。环要写在外层，且必须用
  `:deep([role="button"])` —— `UiPopover` 是多根组件，`data-v-*` 属性落不到
  触发容器上。两段可复制的样式都写进了组件页。

### 检查

- 四档尺寸实测 24/32/40/48，字号 10/12/14/16 对齐现有档位。
- 间隔机制实测 `background-clip: padding-box` + 页面底色 `#f9f9f9`。
- 三种回退实测：图带 `alt="张三"`；首字「李」带 `role="img"` + `aria-label`；
  无名字为纯图标无 role；加载失败退回首字「王」。
- 菜单实测：`role="menu"`、3 项、Esc 关闭、Enter 可开。
- 焦点环实测 `rgba(39,149,161,.14) 0 0 0 3px`、圆角 `999px`。
- 457 项测试通过（新增 23 项）；46 个组件 / 223 个演示六段齐全。

## 2026-11-13 · 头像间隔失效修复

**依据存档**：[`archive/2026-11-13-头像间隔失效修复.md`](archive/2026-11-13-头像间隔失效修复.md)

本轮不出号（修 2.9.0 刚交付组件的缺陷）。

### 修改

| 位置 | 改动 |
|---|---|
| `src/styles/components.css` `.avatar` | `background-clip: padding-box` → `content-box`，并补 `padding: var(--avatar-gap)` |

### 修复

- **头像的边框与底色之间没有间隔。** 上一版写的是
  `background-clip: padding-box`，而 **padding box 就是边框以内的全部区域** ——
  底色会一直铺到边框内缘，零间隔。而且当时**根本没写 `padding`**，
  就算写了 `padding-box` 也会把 padding 区域一起涂上。

  正确做法两条缺一不可：`padding: var(--avatar-gap)` 让出空间，
  `background-clip: content-box` 让底色只画内容区。

### 检查

上一版只量了 `backgroundClip` 的计算值（返回 `"padding-box"`，与写的值
一致）就判定通过 —— **量的是「属性有没有生效」，不是「效果对不对」**。

这次改成量几何：

| 档 | 外框 | padding | 内容宽 | 实际间隔 |
|---|---|---|---|---|
| xs | 24 | 1px | 20 | 1 |
| sm | 32 | 1px | 28 | 1 |
| md | 40 | 2px | 34 | 2 |
| lg | 48 | 2px | 42 | 2 |

「实际间隔 = (外框 − 内容宽) / 2 − 边框」。4x 缩放截图确认
「边框 → 页面底色间隔 → 灰盘 → 首字」四层结构成立。
457 项测试通过，223 个演示全配代码块。

## 2026-11-13 · 发布 2.9.1（v2.9.1）

**依据存档**：[`archive/2026-11-13-发布-2.9.1.md`](archive/2026-11-13-发布-2.9.1.md)

### 修改

| 位置 | 改动 |
|---|---|
| `package.json` 等 7 处版本标记 | `2.9.0` → `2.9.1` |
| `CHANGELOG.md` | 补 2.9.1 条目（头像间隔修复） |

### 为什么出号

间隔修复提交（`f40dff5`）当时按「不出号」处理 —— 它修的是 2.9.0 刚交付
的组件。但它**已经推送了**，使用方拿到的代码里那个间隔仍然不存在。
出补丁号让版本号重新对齐「使用方拿到什么」。

与 2.8.1 是同一个判断：**「不出号」的前提是「还没推」**。

### 一个操作失误

写 `CHANGELOG.md` 时用 `node -e` 拼字符串，Markdown 反引号被 shell 当成
命令替换执行掉了；而且替换时把 `## [2.9.0]` 那行一起匹配掉，产生了重复标题。

**含反引号、`$`、括号的文本不要走 shell 单行拼接** —— 用文件写入工具。
本轮早前用 python heredoc 时也踩过中文与转义的问题。

## 2026-11-13 · 新增凹陷面令牌（v2.9.2）

**依据存档**：[`archive/2026-11-13-新增凹陷面令牌.md`](archive/2026-11-13-新增凹陷面令牌.md)

### 新增

| 位置 | 作用 |
|---|---|
| `src/styles/tokens.css` `--surface-inset` | 卡片里「比卡片暗一档」的小块（头像灰盘、将来进度槽与骨架块）。浅色 `#ededed` |
| `src/theme/color-core.mjs` `DARK_SURFACE_L.inset = 0.36` | 深色取值，插在 card（0.30）与 subtle（0.42）之间 |

### 修改

| 位置 | 改动 |
|---|---|
| `src/styles/components.css` `.avatar` | 灰盘从 `--surface-subtle` 改成 `--surface-inset` |

### 修复

- **头像的间隔在浅色下看不见。** 上一轮修好了「间隔没生成」，但用户仍看不出。
  逐像素采样才找到真因：浅色间隔 255 / 灰盘 244 = **1.10:1**，
  两个颜色只差 11 级，眼睛读不出来；深色是 2.02:1 所以清楚。

  **真问题不是分辨率，是对比度。** 我此前说「1x 屏可能看不出来」是没验证的
  猜测 —— 实测 DPR=1 下间隔清清楚楚有 2px 像素。

### 为什么必须新增令牌

试过两个不用新令牌的方案，都失败：

| 方案 | 失败原因 |
|---|---|
| 写死 `--color-neutral-200` | 它在深色没有覆盖，永远 `#ededed`，深色下会变成浅灰盘 |
| `color-mix(--surface-page, --border-default)` | 输入取错（间隔透出的是**卡片**底）；实测算出深色 47 vs 间隔 44 = 1.04:1 |

根本矛盾：**浅色下灰盘要比卡片暗、深色下要比卡片亮**，方向相反，
无法从同一组输入算出来。

### 检查

三层台阶实测：

| 主题 | 边框 | 灰盘 | 间隔 | 台阶 |
|---|---|---|---|---|
| 浅色 | 218 | 237 | 255 | 19 / 18 |
| 深色 | 79 | 59 | 44 | 20 / 15 |

457 项测试通过；223 个演示全配代码块。

## 2026-11-13 · 回退凹陷面令牌（v2.9.3）

**依据存档**：[`archive/2026-11-13-回退凹陷面令牌.md`](archive/2026-11-13-回退凹陷面令牌.md)

### 修改

| 位置 | 改动 |
|---|---|
| `src/styles/components.css` `.avatar` | 灰盘退回 `--surface-subtle` |
| `src/styles/tokens.css` | 删除 `--surface-inset` |
| `src/theme/color-core.mjs` | 删除深色的 `inset: 0.36` 一档 |

### 修复

- **2.9.2 把头像间隔改得更难看见。** 上一轮的推理是「三层要等距」，
  但这个模型把可见性的因果搞反了 —— 三层顺序是 `边框 → 间隔 → 灰盘`，
  而**间隔透出的就是卡片底色**，所以那条缝有多显眼取决于「灰盘离卡片色
  多远」，不是「三层是否等距」。

  逐像素剖面（灰阶）：

  | 主题 | 版本 | 边框 | 间隔 | 灰盘 | 间隔 vs 灰盘 |
  |---|---|---|---|---|---|
  | 深色 | 图1 subtle | 81 | 44 | 75 | **31** |
  | 深色 | 图2 inset | 81 | 44 | 59 | **15** |
  | 浅色 | 图1 subtle | 220 | 251 | 245 | 6 |
  | 浅色 | 图2 inset | 220 | 252 | 238 | 14 |

  深色下把灰盘推向边框、把缝填浅了一半；浅色下数字虽从 6 涨到 14，
  但亮区从「灰盘 + 间隔连成一片」被削成 **1px 细线**，缩略图上直接消失。

### 留下的教训

**「对比度数字」不能代替「这个图形在该尺度下能不能被认出来」。**
同样 1.10:1，在 40×40 的面上是「几乎同色」，在一条 2px 的缝上可能是
「完全看不出」。判断这类薄片元素要看**连续像素剖面**（三段灰度 + 各自宽度），
不是两两配对的比值。

### 检查

- 回退后剖面与 2.9.1 完全一致：深色 `81 / 44 / 75→75`，
  浅色 `220 / 251 / 245`。
- `--surface-inset` 已从 tokens、生成器、两套生成产物里完全清除。
- 457 项测试通过；223 个演示全配代码块。

---

## 2026-11-13 · 新增日历组件（v2.10.0）

**依据存档**：[`archive/2026-11-13-日历只做日期表面.md`](archive/2026-11-13-日历只做日期表面.md)

### 新增

| 位置 | 内容 |
|---|---|
| `src/vue/lunar/index.ts` | 农历 / 节气 / 传统节日，无依赖 |
| `src/vue/components/UiCalendar.vue` | 月历 + 周历双视图 |
| `src/styles/components.css` §22 | `.calendar` 整套类 |
| `src/vue/__tests__/calendar.spec.ts` | 47 项（农历 31 + 组件 16） |
| `docs-dev/components/calendar.md` | 六段 + 三个菜谱 |
| `docs/src/docs/demos/DemoCalendar.vue` | 8 个演示岛 |

### 决定

- **只做日期表面。** 八种后台场景全部收敛到「`#day` 插槽 + `pick` +
  `isDisabled` + 区间」。不做事件模型、不做拖拽改期、不做年月下拉、
  不碰时区。取舍与八场景对照表见存档。
- **周历是单周切片**，不是七列可滚动。
- **`v-model` + `pick` 分工**：前者给表单，后者给「点某天弹详情」——
  详情标题常要写农历，不该让调用方再算一遍。
- **农历函数单独导出**，不绑在组件上。

### 技术选择

- **节气用太阳视黄经**，弃用「寿星公式」系数表。后者实测算错 7 个已知日期
  （2024 春分/夏至/秋分/冬至、2026 冬至、2000 夏至/冬至），原因是按世纪
  分组 + 勘误表，闰年与下半年尤其容易差一天。天文公式无特例。
- **农历表 201 个打包整数**（1900–2100，约 1.4KB），逐日 73384 天连续性断言。
  连续性判的是 `(year, month*2+isLeap, day)` 的序数 —— 只判单调递增挡不住
  闰月排序错（闰月与普通月同号，排错也单调）。
- **roving tabindex**：整张网格一个 Tab 停靠点。实测 Naive 的日历 28 个格子
  零个可聚焦；反向错误是 42 个停靠点，两者都不可用。

### 本轮自己踩的坑

| 症状 | 原因 | 修法 |
|---|---|---|
| 格子内容顶在上沿 | flex column 只写 `align-items` | 补 `justify-content: center` |
| 周日起始时表头没转 | `date.weekdays` 固定周一起排 | 按 `weekStartsOn` 轮转数组 |
| 标题拼成 `2026 11 月` | `months[m]` 已含「月」 | 走 i18n 模板 `calendar.monthTitle` |
| `dayNameShort` 一个字有歧义 | 「一」= 初一/十一/廿一 | 删掉，用两字 `dayName` |
| 窄屏容器查询不生效 | `@container` 里改容器自身属性 | 改成改`.calendar__cell` |
| 非本月日子对比度 2.88:1 | 用了 `--text-muted`（禁用色） | 换 `--text-secondary`（可点必须 4.5:1） |
| 深色下月份边界看不出 | `body`(217) vs `secondary`(194) 差 23 级 | `heading`(244) vs `secondary`(194) 差 50 级 |
| 热力图选中态被色块盖住 | 插槽铺满就接管了内容 | 文档写明：铺满要自己画选中 |

### 检查

- 504 项测试通过（含日历 47）。
- `check` 全绿（46 个组件页 / 231 个演示配代码块 / 63 个文件表格无障碍）。
- `check:overflow` 63 页 × 16 档 = 1008 个组合无横向溢出。
- `check:contrast` 日历页 0 处新增（改色前 150 处）。

---

## 2026-11-13 · 日历归错分类 + 导航检查空转（补 v2.10.0）

**依据存档**：[`archive/2026-11-13-日历只做日期表面.md`](archive/2026-11-13-日历只做日期表面.md)

### 修复

1. **`UiCalendar` 从「表单字段」移到「其他」。** 它不是表单控件 ——
   和 `UiDatePicker` 是同一件事的两个层级（页面级表面 vs 浮层输入），
   不是同一分类的成员。读者在「其他」里找表格、折叠面板时也该找到日历。
2. **`scripts/check-docs-nav.mjs` 的 slug 正则换成能认引号的写法。**
   生成文件里是 `"slug": "calendar"`，原正则 `slug:\s*"..."` 一个都匹配不到
   —— **46 个组件页从来没被这项检查对账过**，那一圈检查在空集上通过。
   现在解析出 0 个 slug 会直接失败。
3. **`docs/build-component-pages.mjs` 的 leftovers 不再另起「其他」组**，
   改为并入已存在的那一组。原写法会产出两个 `id: "other"` 的分组，
   而侧栏用 `cat-${id}` 做子项 id，两组展开状态会互相串。

### 新增检查

- `check-docs-nav` 的「③b 每个组件页必须归进一个分类」：
  漏写 → 页面被并进「其他」（分类等于没定）；slug 拼错 → 多出一项空分类；
  同一 slug 在两个分类里 → 侧栏重复。三种都是硬失败。
  已实测：把 `calendar` 改成 `calander` 会同时报出两条。

### 教训

**「检查通过」只能在它真的看过东西时才成立。** 一个匹配不到任何东西的正则、
一个空集合、一次空转的循环，输出和「全部正确」长得一模一样。
解析类检查必须自带「我看到了几个」的下限断言。

---

## 2026-11-13 · 日历年月跳转与干支纪年（v2.10.2）

**依据存档**：[`archive/2026-11-13-日历只做日期表面.md`](archive/2026-11-13-日历只做日期表面.md)

### 新增

| 位置 | 内容 |
|---|---|
| `UiCalendar` | 月视图标题做成按钮，点开「年 + 十二月」面板 |
| `src/vue/lunar/index.ts` | `ganzhiOf()`；`LunarDate` 新增 `ganzhi` / `zodiac` |
| `src/styles/components.css` | `.calendar__title--button` / `__caret` / `__picker*` |
| 测试 | +12 项（干支 6 / 年月跳转 6） |

### 两处判断

1. **年月跳转只给月视图。** 「选某年某月」对七天切片没有意义 —— 选了
   落到哪一周也不明确。周视图要跳远，切回月视图选日期（`v-model` 会让
   周视图跟过去）。这是把存档里的「不做年月选择器」修正掉，不是推翻它：
   否决的是「为了跳远而在外层塞两个 UiSelect」，那个做法把页码状态
   推给了使用方。
2. **农历年用干支，不写公历数字。** 「农历 2026 年九月初一」是把两套
   纪年混着写。2026 年是丙午年（马）。干支按农历年算 —— 春节前仍属
   上一年的干支，这条有测试钉住（2026-02-16 = 乙巳，2026-02-17 = 丙午）。

### 本轮踩的坑

| 症状 | 原因 | 修法 |
|---|---|---|
| 面板里月份按钮 200px 宽 | 固定四列，宽容器下每格被拉满 | 按容器宽度 4 / 6 / 12 列 |
| 点日期后面板还开着 | `onCellClick` 没关面板 | 加 `pickerOpen.value = false` |
| 演示文案仍是「农历 2026 年」 | 只改了组件，漏了演示自己拼的字符串 | 演示改拼 `ganzhi` |
| 三个单测挂了 | `findAll(".calendar__head button")[1]` 按下标取，标题现在也是 button | 改成按 `aria-label` 取 |

### 漏掉的一条：农历函数有导出、没文档

`solarToLunar` / `solarTermOf` / `festivalOf` / `lunarInfoOf` / `LUNAR_RANGE`
从 2.10.0 就写在 `src/vue/index.ts` 里，但组件页 ④ 段一个字都没提。
这和 2.4.30 的 `highlightProse` 是同一类缺陷 —— **加了导出就要有文档**，
否则读者只能靠翻类型声明发现它。这次补了完整用法与降级示例。

---

## 2026-11-13 · 初一写月份、公历节日、假日色（v2.10.3）

**依据存档**：[`archive/2026-11-13-日历只做日期表面.md`](archive/2026-11-13-日历只做日期表面.md)

### 三条判断

1. **第二行的权重是四级，不是三级**：节日 > 节气 > 农历月份（仅初一）>
   农历日。少了第三级时，一串「初一、初二、初三」的月份边界无从判断 ——
   读者只看到「初一」，不知道是几月的初一。
2. **节日要认两套日期体系。** 只认农历节日得到的是**半年历**：
   中秋标出来了、国庆和五一没标。现在农历节日与公历节日合并成一张表，
   `FestivalEntry` 带一个 `holiday` 标记，`isHolidayOf()` 据此判断。
3. **假日色不复用 `--color-error-*`。** 红色在日历里表达「放假」，不是
   「出错」。两套值今天恰好同色相，但语义不同 —— 错误色将来若偏向橙红，
   节假日不该跟着变。新建 `--color-holiday` / `--color-holiday-bg`。

### 新增

| 位置 | 内容 |
|---|---|
| `src/vue/lunar/index.ts` | `SOLAR_FESTIVALS`（13 个公历节日）、`isHolidayOf()`、`festivalEntryOf()` |
| `src/styles/tokens.css` | `--color-holiday` / `--color-holiday-bg`（浅色） |
| `src/theme/color-core.mjs` | `DARK_SEMANTIC.holiday`（深色提亮） |
| `UiCalendar` | `CalendarCell.holiday`、`.calendar__lunar--month`、`.calendar__cell--holiday` |
| 测试 | +10（公历节日 4 / 假日 6 / 权重 8 中的新增部分） |

### 关键实现细节

- **`holiday` 不受 `lunar` 开关影响。** 国庆是公历事实，`:lunar="false"`
  时仍然标红；只有 `lunar` / `term` / `festival` 跟着开关走。
- **清明靠节气判，不能写死 4 月 5 日** —— 它每年在 4 月 4–6 日之间浮动。
  `isHolidayOf` 在节日表落空后再查 `solarTermOf(...) === "清明"`。
- **选中态不套假日红。** 品牌实心底上再压红字会糊成一片；选中那一格
  已经有更强的信号（实心底）。
- **公历节日不受农历 1900–2100 范围限制。** 2150 年的元旦照样标得出来 ——
  它不看农历表。这条有测试。
- **非本月弱化改成三层**：公历日降色 + 农历行降透明度。只改颜色时，
  深色下 194 与 244 的差在大面积里读不出来。

### 教训

**「一半正确」比「明显缺失」更难发现。** 只做农历节日时，日历看起来
完全正常 —— 中秋、端午、重阳都在，直到有人去找国庆。这类缺陷不会让
任何断言失败，只有把「完整的清单」摊开对照才看得见。

---

## 2026-11-13 · 非本月再降两档，新增 `--text-faint`（v2.10.4）

**依据存档**：[`archive/2026-11-13-日历只做日期表面.md`](archive/2026-11-13-日历只做日期表面.md)

### 问题

`--text-secondary` 对 `--text-heading` 的落差不够：深色下 7.7:1 对 12.4:1，
大面积里看不出来。翻月时读者判断不出哪几天属于当前月。

### 解法

新增一档 `--text-faint`，专门给「可点但明显次要」的内容：

| 主题 | 值 | 压白卡片 / 深卡片 | 对比本月 |
|---|---|---|---|
| 浅色 | `#727272` | 4.54:1 | 本月 19.8:1 |
| 深色 | `#989898` | 4.73:1 | 本月 12.4:1 |

**两档各自卡在 4.5:1 边界上方，不是同一个灰阶值** —— 深色下 `#727272`
只有 2.4:1。所以这一档必须由生成器按主题给，不能写一个色值两处用。

连同农历行的 55% 透明度、非本月假日红的 32%，总共三层落差。

### 为什么不直接降到禁用档

那些格子**可以点**。`--text-muted` 是禁用/占位档（浅色 3.03:1），拿它画
可点的日子等于把「可选」画成「不可选」。所以最淡只到 4.5:1，
再往下靠透明度叠出视觉层次（10px 的辅助字，且完整农历在下方详情条可查）。

### 检查

- `check-contrast` 日历页仍是 ✓（`--text-faint` 与透明度叠层都没被标出）。
- 实测深色 `rgb(152,152,152)` 对本月 `rgb(244,244,244)`；浅色
  `rgb(114,114,114)` 对 `rgb(10,10,10)`。

---

## 2026-11-13 · 日历页示例改为「场景」并做成真实流程（v2.10.5）

**依据存档**：[`archive/2026-11-13-日历只做日期表面.md`](archive/2026-11-13-日历只做日期表面.md)

### 改名

「菜谱一 / 二 / 三」→「场景一 / 二 / 三」。

**为什么不是「应用」。** 每个只有二三十行，读者会以为那是一个可部署的
完整产品。**为什么不是「示例」。** 页面上到处都是示例，这个词不增信息。
「场景」回答的是读者真正的问题：*什么业务下、这个插槽能支持到什么程度*。

### 内容

三个场景都从「格子里放什么」升级成**完整流程 + 弹出层**：

| 场景 | 格子 | 点开后 |
|---|---|---|
| 日程 | 条目数 | 抽屉列出当天的会议：时间、地点、负责人 |
| 预订 | 最低可享价 / 满 | 抽屉列出三种房型：床型、余量、价格 |
| 热力图 | 底色深浅 | 抽屉列出当天的提交：时间、仓库、作者 |

用 `UiDrawer` 不用 `UiModal`：看某天的明细是「顺便看一眼」，不该阻断
主流程；真要修改时才该开模态框。这条写进了文档。

### 三个自己踩的坑

1. **预订场景的默认选中日不能售罄。** 一开始三个场景共用 11-13，
   而那天正好在 `SOLD_OUT_DAYS` 里 —— 默认值自己不可点。改成各场景
   自己的默认日。
2. **热力图默认日要挑提交多的那天。** 11-13 的哈希结果是 0，
   点开是空列表，看不出这个场景能干什么。换成 11-12（9 条）。
3. **验证脚本要按 aria-selected 找当前格**，不能硬编码日期 ——
   硬编码时默认值一改，脚本点的还是旧的那天。

### 教训

**演示要演到「读者能判断要不要用」为止。** 只展示格子里的装饰，读者
学得会「怎么画一个点」，学不会「这组件能干多少活」。弹出层的存在与否，
是「示例」与「能照抄的实现」之间的分界线。

---

## 2026-11-13 · 发版 tag 落后 HEAD 一个提交（不出号）

依据存档：无新决策（流程缺陷，未改变任何发布内容）

### 问题

`v2.10.0` 到 `v2.10.5` 六个版本，**每一个**都是「提交 → 打 tag → 再提交
一次 AGENTS.md 快照」。于是：

```
v2.10.0  tag=bf5412d  commits after tag: 11
v2.10.1  tag=ab77a4a  commits after tag: 9
v2.10.2  tag=35cb54c  commits after tag: 7
v2.10.3  tag=a0b37a0  commits after tag: 5
v2.10.4  tag=4976ab3  commits after tag: 3
v2.10.5  tag=c65642e  commits after tag: 1
```

`git describe --tags` 从来报不出裸版本号，全是 `vX.Y.Z-1-gabcdef`。
使用者 clone 下来，HEAD 不是任何一个发布点。

### 根因

我在每次发版后都追加一个「docs(agents): 快照改为已发布状态」提交。
快照里要写「工作区：干净」，而那一行在打 tag 那一刻确实还写不出来 ——
于是自然就分成了两次提交。

**这个理由不成立。** 快照可以写「本轮改动已在 vX.Y.Z 提交里，工作区
干净」，等下一个版本再改；也可以把快照写进发版提交、并在提交前就把
工作区清干净。**tag 之后不许再有提交**是更硬的约束。

### 修法

1. `scripts/check-version.mjs` 新增第 5 项：`git describe --tags` 不等于
   当前版本、且 tag 之后还有提交时报警告（不阻断，因为已推的 tag 不改写）。
2. `DEVELOPMENT.md` §7 新增「发版顺序：快照并进发版提交」，
   把两次提交压成一次，并说明「工作区：干净」那一行该怎么处理。

### 教训

**版本号对账只看文件内容，不看 git 引用。** 那六个版本里 `npm run check`
一次都没报错 —— 因为所有文件都自洽，错的只是「tag 指向哪」。这类缺陷
只有把 git 也纳入对账才看得见。

## 2026-11-13 · 倒计时与数值动画（v2.11.0）

**依据存档**：[archive/2026-11-13-倒计时与数值动画.md](archive/2026-11-13-倒计时与数值动画.md)

### 新增

- **`UiCountdown`**：只收 `target`（时间戳或 `Date`）的倒计时，默认
  `HH:MM:SS`、超过一天带「N 天」。`format` / `now` / `announce` / `label`
  四个属性，`finish` 事件 + 默认插槽（`days` / `hours` / `minutes` /
  `seconds` / `total` / `finished`）。
- **`UiNumberAnimation`**：数值插值。`from` / `to` / `duration` /
  `precision` / `separator` / `locale` / `formatter` / `label`，`finish`
  事件与 `play()` 方法。
- `docs-dev/components/countdown.md`、`number-animation.md`：两篇六段齐全的
  组件页，共九个演示。
- `docs/src/docs/demos/DemoCountdown.vue`、`DemoNumberAnimation.vue`：
  四个倒计时场景（订单支付 / 验证码重发 / 活动开始 / 插槽排版）与五个
  数值动画形态（KPI / 百分比 / 金额格式 / 静态 / 目标值变化）。
- `src/vue/__tests__/countdown-number.spec.ts`：28 条断言，覆盖 finish
  只触发一次、`from === to` 也 finish、`duration: 0`、目标值中途变化、
  减少动效、`label` 追加语义、卸载后不再触发。
- 组件分类新增「数据展示」（`countdown` / `number-animation`）。
- i18n 新增两个键：`countdown.day`、`countdown.finished`。

### 修改

- `src/styles/components.css` 新增第 23 节：`.number-anim` / `.countdown`
  共用 `font-variant-numeric: tabular-nums`；倒计时 `white-space: nowrap`，
  走完后降到次要色。
- `src/vue/index.ts` 导出两个组件与 `CountdownParts` 类型。
- `docs/build-component-pages.mjs` 的 `CATEGORIES` 增加 `data` 分组。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

### 修出来的缺陷

1. **rAF 首帧时间戳可能是 0。** 原来的哨兵是 `startAt = 0`，
   时间戳为 0 时每一帧都会「重新记起点」，进度永远停在 0 ——
   测试里直接抓到。改成 `-1`。
2. **验证码演示里按钮文字被 flex 拆成三个子项。** `gap` 在中文括号
   与倒计时之间插了空格，渲染成「重新发送（ 00:00:58 ）」。改成单个
   `<span>` 包住。
3. **插槽演示的冒号渲染成两个方块。** Geist 的冒号字形本身是方点，
   44px 粗体下与汉字标点混淆。改用 `--font-mono` 的冒号（圆点），
   并把单位压在数字下方。
4. **两个演示的卡片样式与发布类重复。** 演示里手写了
   `padding` + `border` + `background` + `border-radius`，改用
   `.card` / `.card--pad`，示例代码各短 6–8 行。

## 2026-11-14 · 对比度失败档清零（v2.11.1）

**依据存档**：[archive/2026-11-14-对比度失败档清零.md](archive/2026-11-14-对比度失败档清零.md)

### 结果

`check:contrast` 的 3:1 失败档 **738 → 0**；3:1–4.5:1 提示档 1741 → 1359
（失败项没有挪进提示档，总数是下降的）。

### 新增

- `check-contrast.mjs` 的 `--json <path>`：把全量测量结果落盘。
  738 处只有 18 个聚类，逐行读分不清哪些是同一根因。
- `hasImageBehind` 现在认 `<img>` / `video` / `canvas` / `picture`，
  条件是 **DOM 顺序在文字之前** 且 **与文字矩形重叠**。

### 修改

- **24 处可读文字从 `--text-muted` 改为次要档**：`pre .c`、`.prose .tok-c`、
  `.cs-index__note`、`.drawer-label`、`.card-foot-note`、`.stdemo__*`、
  `.lpdemo__note`、`.tpdemo__lab`、`.txtrow .lv`、`.lab`、`.pop__empty`、
  `.focusdemo`、`.steps__marker`、`.step-tabs__marker`、`.list__meta`、
  `.site-header__utility`、`.side-nav__group-title`、`.pagination__ellipsis`、
  `.img-credit`、`.dp__dow`、`.calendar__dow-cell`、`.calendar__detail-label`、
  `.img-frame--fallback::after`。
- `.dp__d--muted`（前后补的日子）改用 `--text-faint` —— 那些格子可以点，
  与日历的「非本月弱化」同一条规则。
- `.img-frame--scrim*` 的遮罩强度 `.68/.52/82%` → `.78/.62/88%`。
  原值下 hero 导语的 p10 只有 3.15:1、底部 caption 的 p50 只有 4.16:1。
- `DEVELOPMENT.md` §6 补三条规则：`--text-muted` 的适用范围、图上压字要
  量像素、遮罩强度按实测定。
- `AGENTS.md` ⑦ 改写为「失败档已清零，提示档仍需定夺」。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

### 顺带修掉的两个真缺陷

1. **hero 图在生产构建里 404。** `DemoExtras.ts` 与 `DemoAvatar.vue` 用运行时
   字符串写图片路径，Vite 不处理、不哈希。dev 下正常，preview / 部署后
   hero 只剩渐变层 —— 白字压白底。两处都改为 `import`。
   实测 `dist-docs/docs/demo/hero-workspace.webp` 返回 404。
2. **放宽检查器时差点放过所有图片背景。** 第一版把检测范围放到「该层全部
   后代图片」，失败数从 4 直接变成 0 —— 那是把整页图片都当成背景。
   补上 DOM 顺序限定后才回到 64 处跳过。反向验证：注入 `#b0b0b0` 的正文
   （2.17:1），检查器仍报 8 处。

## 2026-11-14 · 图上压字像素对比度检查（v2.11.2）

**依据存档**：[archive/2026-11-14-图上压字像素对比度检查.md](archive/2026-11-14-图上压字像素对比度检查.md)

### 新增

- `scripts/lib/contrast-probe.mjs`：页面内对比度探针，两条检查共用。
  每条记录带 `probe`（页面上对应 `data-contrast-probe`）与 `exempt`。
- `scripts/check-image-contrast.mjs`：图上压字的逐像素检查。同一区域
  截图两次（一次隐藏文字取纯背景），按
  `显示色 = 字色·α + 背景色·(1-α)` 解覆盖率，只统计 α ≥ 0.85 的笔画；
  判据 p50 ≥ 4.5、p10 ≥ 2.5。共测 54 处、12 万笔画像素。
- `data-contrast-exempt="原因"` 反例声明：单独打印、不判失败、不静默跳过。

### 修改

- `package.json`：`check:contrast` 串上像素检查；`check:all` 改用
  `npm run check:contrast`（原来只跑第一条）。
- `DEVELOPMENT.md` §6 重写图上压字那一节：α 判据、三条踩坑、p10 的取值
  依据、反例机制。
- `AGENTS.md` ⑦ 改写。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

### 修出来的三个真缺陷

1. **`baked-css` 的注释与代码相反。** 注释说「刻意压的是上半部分」，
   代码却是均匀压满整图；且 `.55` 下 p50 只有 4.25 ——「用 CSS 补」那一格
   自己都没补够。统一到 `.72`，注释改正。
2. **`img-caption--center` 的说明文字没有阴影**，只有标题有：标题
   p10=9.63、说明 p10=2.81，同一张图同一位置。
3. **`img-caption--center` 的演示配图太亮**，而这一档的前提是「不压图、
   只靠文字阴影」，文档已写明「图很暗或文字落在深色物体上时应更换图片」。
   演示用的正是那种不该用的图，换成主体偏暗的一张。

### 笔画判据的两次返工

- 固定像素差阈值 90：遮罩加深后 p10 **反而下降**（.68 → 4.56、
  .78 → 4.28），差点把遮罩又调浅。
- 相对阈值（最大差的 60%）：被图上最亮那颗像素带偏，反例算出 p50=7.10。
- 最终按 α 覆盖率：反例正确落到 2.67。

### 反向验证

把 `.img-frame--scrim*` 削弱到 `.30/.20/70%`，检查报 **14 处失败**；
恢复 `.78/.62/88%` 后通过。另外验证了空集：判定写错时曾输出
「共测 0 处 + ✓ 全部达标」，现在 `checked.length === 0` 直接 exit 1。

## 2026-11-14 · 对比度检查覆盖全站与提示档定性（v2.11.3）

**依据存档**：[archive/2026-11-14-对比度检查覆盖全站与提示档定性.md](archive/2026-11-14-对比度检查覆盖全站与提示档定性.md)

### 覆盖

`check-image-contrast` 从「手写 3 页 × 单档视口 = 64 处」扩到
「全站 65 页 × 三档视口（1280 / 768 / 390）× 2 模式 = 162 处、37 万笔画
像素」。390 档一次抓出 4 处宽档下看不见的失败 —— 图片在窄屏被裁、
文字落点随之变化。

### 新增

- 每次运行报覆盖范围：扫了多少页、哪几页有图上压字、共多少处。
- `check-contrast` 的 3:1–4.5:1 档分三类报数：代码块语法高亮、
  表单占位符、演示与元信息；**演示与元信息逐条列出**。
- `data-contrast-exempt` 之外新增「纯装饰元素跳过」：只有图标、没有可见
  字符的容器不算文字节点（图标按 3:1 的图形标准，不套正文 4.5:1）。

### 修改

- `scripts/check-image-contrast.mjs`：页面清单改用 `readPages()`；循环
  加一层宽度；`rec` 带 `width`；汇总行改为「共扫 N 页 × 3 档」。
- `scripts/check-contrast.mjs`：阈值说明重写为三层；报告分三类。
- `scripts/lib/contrast-probe.mjs`：跳过无可见字符的装饰元素。
- `DEVELOPMENT.md` §6 补三条：覆盖范围要报出来、提示档三类、
  小舞台遮罩用像素停靠点。
- `AGENTS.md` ⑦ 改写。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

### 修出来的四处真缺陷

1. **玻璃演示的「采纳值」自己没达标**（0.54 档在 390 下 p50 4.41）→ 0.58。
2. **设备模拟器的遮罩用百分比，被 88–130px 的舞台压扁** —— 改成按实测
   几何的像素停靠点（0–56px 深、76px 衰减完）。
3. **`img-caption--center` 的说明文字没有阴影**（标题 p10 9.63、
   说明 2.81）。
4. **烘焙图演示的说明行用 82% 透明白**，在死压暗的图上只有 3.1:1 →
   实白。

第 2、4 条是同一类错误：**在小尺寸演示舞台上照搬真实页面的相对值**。

### 走错的三次

- 手写 `PAGES` → 漏页不报错。
- 从页面侧栏抓链接 → 侧栏是 Vue 运行时渲染的，load 完仍是占位骨架，
  实测只抓到 2 页。
- 一度把「失败的 3.11」当成遮罩不够，连着调了两轮遮罩都没变 ——
  实际是 `.baked-good` 那一格的**说明行透明度**，与遮罩无关。
  教训：数值分毫不变就说明改的不是那一处，该去定位元素而不是继续调参数。

### 反向验证

遮罩削弱到 `.30` → 报 **24 处失败**；恢复 `.78` → 通过。

## 2026-11-14 · 倒计时冒号对齐与数值卡宽度

**依据存档**：[archive/2026-11-14-倒计时冒号对齐与数值卡宽度.md](archive/2026-11-14-倒计时冒号对齐与数值卡宽度.md)

### 修改（组件页）

- `docs-dev/components/countdown.md`：插槽演示的每组拆成「数字行 + 单位行」
  两行结构，冒号独立一格、与数字行等高。实测原写法冒号底比数字底低 16px
  （整块对齐把单位行的高度算进去了）。
- `docs-dev/components/number-animation.md`：`.kpi-grid` 列宽下限
  160 → 200px，`.kpi-card` 与数值行加 `min-width: 0`；三卡并排那个演示
  改 `demo-layout: stack` 吃整行（演示格 407px 放不下三列 200px）。

### 对应的演示实现

- `DemoCountdown.vue`、`DemoNumberAnimation.vue` 同步改样式与标记。

### 为什么三层一起改

1. 只提列宽下限 → 演示格 407px 里 200×3 放不下，挤成单列，
   丢失「同一行指标」的并排对比。
2. 只改排版不提下限 → 407px 三列各 130px，`84,213`（150px）照样溢出。
3. 只加 `min-width: 0` → 数字可以被压缩，但会挤压而不是长大。

三层缺一都不成立。

### 量到的数

- 冒号：原 top 5831 / bottom 5908（数字组 5825–5892）；改后 top 5825、
  高度 44px = 数字行高。
- 卡片：1440 视口、演示格 407px、三列各 198px、数值行可用 148px，
  而 `84,213` 宽 150px —— 溢出 2px 起。
- 改后：整行 720px，三列各 232px；390 视口单列 300px，
  把数字换成 `1,248,000`（217px）仍有 58px 余量。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

## 2026-11-14 · 演示排版按内容高矮定

**依据存档**：[archive/2026-11-14-演示排版按内容高矮定.md](archive/2026-11-14-演示排版按内容高矮定.md)

### 新增

- `DEVELOPMENT.md` §4 的「演示排版」补第三种判据：**演示内容矮、代码长**
  → stack。判据是量的：内容高 ÷ 代码自然高度 < 0.5。前两种判据
  （交互被遮、内容被裁）都是**故障**，这一种只是难看，所以从来没被管过。

### 修改

- `countdown.md`：四个演示全部加 `<!-- demo-layout: stack -->`。
- `number-animation.md`：四个演示加 stack（`static` 原本已是）。

### 量到的数

左右分栏下 `.demo-pair__demo` 被右侧代码撑到同高，空白占 55%–96%：

| 演示 | 面板高 | 内容高 | 空白 | 代码高（→ stack 后） |
|---|---|---|---|---|
| countdown-payment | 1565 | 136 | 1429 | 1565 → 1329 |
| countdown-event | 1090 | 176 | 914 | 1090 → 897 |
| countdown-resend | 766 | 32 | 734 | 766 → 681 |
| countdown-slot | 2645 | 210 | 2435 | 2645 → 2257 |
| number-animation-kpi | 1176 | 192 | 984 | 1176 → 940 |
| number-animation-percent | 1306 | 185 | 1121 | 1306 → 1091 |
| number-animation-currency | 1241 | 192 | 1049 | 1241 → 1048 |
| number-animation-change | 1198 | 213 | 985 | 1198 → 983 |

代码宽度 447 → 894px，折行几乎消失（如 `countdown-payment`：原来 60 行
代码实排 72 行，改后 61 行）。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

### 教训

**「不报错的难看」也要有判据。** 前两种 stack 判据都是并排会坏（交互被遮、
内容被裁），有故障症状、能被断言抓到；左栏空白不报错、不溢出、页面能读，
于是从来没人量过它。判据进文档之后，同类问题在别的页也会被认出来。

## 2026-11-16 · 文档站部署与子路径支持

**依据存档**：[archive/2026-11-16-文档站部署与子路径支持.md](archive/2026-11-16-文档站部署与子路径支持.md)

### 新增

- `docs/DEPLOY.md`：三种部署方式（Cloudflare Pages / nginx / Docker）、
  子路径构建、部署后四项必查、以及「产物不发布到 npm」的说明。
- `docs/nginx.conf`：根路径 302、`try_files`、assets 长缓存、HTML
  no-cache、woff2 的 MIME、icon-data 的 gzip。
- `Dockerfile`（node 构建 + nginx 静态服务两阶段）+ `.dockerignore`。
- `scripts/check-docs-base.mjs`（`npm run check:base`，已接进 `check`）。

### 修改

- `docs/vite.config.ts`：新增 `DOCS_BASE` 环境变量（默认 `/`），
  dev 的根重定向插件同步认它。
- `DEVELOPMENT.md` §6 补 `build:docs` / `serve` 两条命令、部署文档指路、
  以及 Git Bash 的 `MSYS_NO_PATHCONV=1` 陷阱。

### 为什么必须支持子路径

产物里的资源路径是绝对的（`src="/assets/main-xxx.js"`、CSS 里 100 个
`url(/assets/*.woff2)`）。不设 base 就部署到 `example.com/ui-docs/`，
这些路径全部指向域名根、全部 404，**整站无样式** —— 而 dev 下完全正常。
这是又一条「dev 正常、生产坏掉」的路径，与 `@layer` 顺序同类。

### 验证做了什么、没做什么

本机**没有 Docker、也没有 nginx**（`command not found`），所以：

- **没做的**：Dockerfile 没有真正 build 过；nginx.conf 没跑过 `nginx -t`。
- **做了的**：① 用 Node 按 nginx.conf 的语义逐条实现并实测（根 302、
  HTML no-cache、woff2 → `font/woff2`、assets `immutable`，四项符合）；
  ② 子路径构建端到端实测（`DOCS_BASE=/ui-docs/` + 挂 `/ui-docs/` 访问：
  令牌生效、Geist 字体、侧栏 15 项、4 个演示全部挂载、**0 个 4xx**）；
  ③ 根路径构建同样四项回归，0 错误。

   这不等价于「Docker 镜像能跑起来」。首次真实部署要看构建日志。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

### 追加：base 一致性检查

`check-docs-base.mjs` 读产物，断言每个绝对路径都以 `DOCS_BASE` 开头，
并单独识别「base 混进盘符 / Program Files」。反向验证：
用 `/ui-docs/` 检查根路径产物报 806 项；用被 MSYS 转换的 base 会单独报
污染并给出正确写法。无产物时跳过（干净 clone 后 `check` 仍能过）。

## 2026-11-17 · package-lock 的 integrity 记错，从 git 装不上（v2.16.6）

**依据存档**：[archive/2026-11-17-时间线与灯箱取舍.md](archive/2026-11-17-时间线与灯箱取舍.md)

### 背景

推送 18 个提交与 12 个 tag 到 Gitee 之后，按「安装命令真的能装上」这一条
做验证 —— 结果是**装不上**。

### 修复

- **`package-lock.json` 里有三条 `integrity` 记错了**，都是 `@volar/*`
  （`vue-tsc` 的间接依赖）：`@volar/typescript`、`@volar/language-core`、
  `@volar/source-map`。真实值分别是 `sha512-/DgA5tgYFPf...`、
  `sha512-73fjwEV8wat6...`、`sha512-zym1ob/KwDDy...`。

  直接 `npm i @volar/typescript@2.4.30` 能成功（独立安装不读这份 lock）；
  但 `npm i <git地址>#v2.16.5` 会带上锁文件，于是：

  ```
  npm error code EINTEGRITY
  npm error sha512-Ja6yvWr... integrity checksum failed
       but got sha512-/DgA5tgYFPf...
  ```

  切换到官方源（`--registry=https://registry.npmjs.org`）同样失败 ——
  说明不是镜像同步问题，是锁文件本身坏了。

### 教训：修完一条不等于修完

第一次只修了 `@volar/typescript`（报错信息里出现的那条），推上去实测仍然
失败 —— 报的是下一条 `@volar/source-map`。于是改成**一次扫全部**：
把 199 个包的 `integrity` 与 registry 元数据逐个比对，扫出剩余两条。

⚠️ **报错一次只暴露一条，不要按报错修。** 这类数据损坏要批量校验。

### 为什么现在才发现

远端停在 `v2.10.5-2`，从来没人从这个仓库装过包。`check-version.mjs`
只对账文件内容，不看远端引用；`check` 也不校验 lock 的完整性。
**「安装命令对不对」只有真装一次才知道。**

### 验证方式变了

原来每轮只报「已提交并打 tag」，从不确认推送状态 —— 于是 18 个提交
积在本地。这次推送后做了三项验证：

| 验证 | 方法 |
|---|---|
| tag 在远端 | `git ls-remote --tags origin refs/tags/v2.16.5` |
| tag 在 HEAD 上 | `git describe --tags origin/main` 必须等于 `v2.16.5` |
| 装得上 | 干净目录跑 `npm i <git地址>#v2.16.6` |

### 仍未解决（写进 AGENTS 待办）

- **从 git 安装要跑一次完整构建**：`dist/` 不进版本库，`main` / `types`
  指向它，于是 `prepare` 必须在安装时执行 —— 使用方要下载 playwright、
  vite、vue-tsc 全套。这是既有设计，不是本轮引入，但一直没写进
  `ARCHITECTURE.md` §10「已知代价」。
- 三个可选方向：① 把 `dist/` 提交进 git（违反「生成产物不进版本库」）；
  ② `prepare` 拆成「开发时挂钩子」与「安装时构建」两段（仍要构建）；
  ③ 保持现状、文档写明，并推荐用 `dist-package.zip`。

## 2026-11-17 · 灯箱 close 事件从未发出（v2.16.5）

**依据存档**：[archive/2026-11-17-时间线与灯箱取舍.md](archive/2026-11-17-时间线与灯箱取舍.md)

### 修复

- **`close` 事件声明了、文档写了、实现从来没发过。** `defineEmits` 里
  有它、⑤ 段写着「关闭动画结束之后」，但 `requestClose` 里只
  `emit("update:open", false)`。

  这是**第三类「文档与实现不一致」**（前两类：找不到组件的属性、
  属性表有演示里没有）：

  | 类型 | 例子 |
  |---|---|
  | 文档写了、实现没有 | `UiList` 的 `href`（v2.4.34）、本轮的 `close` |
  | 实现有、文档没写 | `highlightProse` 三个函数（v2.11.x） |
  | 有事件、但被别的属性挡住 | `preview: false` 时 `image-preview`（v2.16.1） |

  现在在动画结束后发出，与 `update:open` 的时机区分开。

### 文档

- 补两个演示：`close` 的时机（页面上有「已关闭 N 次」可见反馈）、
  装饰图 `alt: ""`（读屏跳过）。
- `label` / `closeLabel` 判定为**不演示**：只影响读屏念什么，屏幕上
  没有可见变化，演示演不出来。写进 CHANGELOG 记录这个判断，避免下一轮
  又被当成遗漏。

### 测试

690 → 691。新增「关闭时发 update:open，动画结束后发 close」，
反向验证：注释掉 `emit("close")` → 这条失败。

⚠️ 两个事件都在 `requestClose` 的 `setTimeout` 里（等退场动画），
所以断言要等一小段。happy-dom 里 `getComputedStyle` 读不到 CSS 变量，
定时器近似 0ms，但仍要给 setTimeout 一次机会。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

## 2026-11-17 · 灯箱页改写给使用者（v2.16.4）

**依据存档**：[archive/2026-11-17-时间线与灯箱取舍.md](archive/2026-11-17-时间线与灯箱取舍.md)

### 变更

用户的判断标准很直接：**这是给使用方看的公开文档站，不是维护者笔记。**

逐段筛了一遍，删掉/改写了这些面向开发者的说法：

| 原文 | 问题 | 改成 |
|---|---|---|
| 「它 Teleport 到 `body`」 | 实现机制 | 「放在哪里都行 —— 它出现在整个屏幕之上」 |
| 「不复用 `UiModal`…覆盖比重写长」 | 内部选型 | 删掉（属于存档） |
| 「原生 `<dialog>` 的 `cancel` 事件，组件拦掉默认行为」 | 实现机制 | 「`Esc` 关闭」 |
| 「容器是 `role="dialog"`（`showModal` 自动带上）」 | ARIA 细节 | 「读屏会念出容器名字和每张图的替代文字」 |
| 「手势要单独一套触摸事件，约 200 行」 | 行数对读者无用 | 删掉行数 |
| 「先 open 再填数据这种异步用法失效」 | 用变量名讲场景 | 「有些场景要先打开、数据随后才到」 |
| 「计数是 `aria-hidden`」 | 属性名 | 「『第几张 / 共几张』不单独播报」（并说明原因） |
| 「不做缩略图条。4 张以内用不上」 | 数字被读成上限 | 「图少时用不上，图多时一条放不下」 |
| 演示 caption「2000×1200：超出容器」 | 暴露实现概念「容器」 | 「点一下可以看原始尺寸」 |

### 判据

`DEVELOPMENT.md` §3 已有这条：**只写会改变「你怎么写代码」的内容。**
判据是「读者拿这个数字/细节干什么」——

- 用来决策（要不要用）→ 写
- 用来改（公开覆盖钩子）→ 写
- 只是实现过程 → 不写

「Teleport 到 body」「复用 UiModal」属于「实现过程」，读者拿了没用。
而「点图片不关闭」「图片小于屏幕时按钮不可用」属于「用来决策」——
读者要知道这些才不会踩坑，所以留下。

### 删除

- 灯箱页里全部 ARIA 属性名、DOM 机制、行数估算。这些留在
  `docs-dev/CHANGELOG-DEV.md` 与存档里，维护者查得到。

## 2026-11-17 · 灯箱原尺寸的两种布局不一致（v2.16.2）

**依据存档**：[archive/2026-11-17-时间线与灯箱取舍.md](archive/2026-11-17-时间线与灯箱取舍.md)

### 修复

- **切「原尺寸」时图片跳 216px。** 适应态是 `.lightbox__viewport`
  `display: flex; align-items: center`（垂直居中），而 `--scroll` 态
  是 `display: block`（顶对齐）。一张**本来就完整显示**的图，点了
  「原尺寸」尺寸不变、位置却从居中跳到顶部。

- **原尺寸下顶部被裁。** 居中布局在图片比容器高时上下各裁一截
  （实测顶部超出 26px，标题看不到）。溢出态改 `align-items: flex-start`。

- **新增「能不能切」的判断。** 只有图片**自然尺寸超出显示区域**时
  才给按钮态与点击响应 —— 小于容器时切了也没视觉变化，反而触发一次
  布局重算。实测：640×360 与 200×434 两张都在 792px 高的容器里，
  原先都能点、都跳；现在按钮禁用、点图无反应。

### 三态行为（已实测）

| 情况 | 居中 | 按钮 | 点图 |
|---|---|---|---|
| 图片完整显示（640×360） | 上下各 216px | **禁用** | 无反应 |
| 图片被缩小过（2000×1200，适应 1320×792） | 居中 | 可用 | 切原尺寸 → 1408×845 |
| 原尺寸溢出 | 顶对齐（`gapTop: 0`） | 可用 | 切回适应 |

### 文档

- 灯箱演示加了一张 2000×1200 的图 —— 原先四张都在容器内完整显示，
  「原尺寸」功能在演示里一次都点不出来（这是「属性有、效果没有」的
  同一类问题：演示没覆盖到那条分支）。

- **时间线页的演示按「演示跟着它讲的那一段走」重排。** 原先 ① 段堆了
  8 个演示，属性表被推到 265 行 —— 读者翻到属性表时，前面演的是什么
  已经记不清。现在：

  | 段 | 演示 |
  |---|---|
  | ① 外观 | 审计 / 历史 / 图片布局 / 字段组合 / 横向 / 加载中（6 个） |
  | ③ 属性 | 属性表 + 字段表 + **圆点图标** |
  | ④ 事件与插槽 | 事件表 + **preview 与 image-preview** + `#item` |

  `icon` 是字段、`preview` 是事件相关 —— 放在各自该在的段里，
  而不是一律塞进「外观」。属性表因此从 265 行提前到 217 行。

### 测试

689 → 690（+1）。新增「初始状态下不可切」——happy-dom 没有真实尺寸，
`measure` 拿不到 `naturalWidth` 时必须**默认不可切**，而不是默认可切。
这条守着「没量到尺寸就当成能放大」的退化。

⚠️ 剩下的两态判定（居中 / 顶对齐、跳不跳）量不了 —— 只能浏览器实测，
数值记在上表。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

## 2026-11-17 · 时间线演示补齐与侧栏展开（v2.16.1）

**依据存档**：[archive/2026-11-17-时间线与灯箱取舍.md](archive/2026-11-17-时间线与灯箱取舍.md)

用户看了页面之后提的三条，全部成立。

### 修复

- **`preview: false` 让 `image-preview` 永远发不出来。** 图片按钮带
  `:disabled="!preview"`，而 disabled 的按钮收不到 click —— 文档却写着
  「无论 `preview` 真假都会发事件」，使用方也就没法接自己的查看器。
  现在按钮保持可用，`preview: false` 只决定「弹不弹内置灯箱」。

  ⚠️ 这条与「可点就必须真能点」是同一个道理的反面：**不可点也不该
  承诺有事件**。两个断言都加进单测，并做了反向验证（把 `disabled`
  加回去，两条立刻失败）。

### 文档

- **补三个该演没演的：**
  - `icon` 字段 —— 圆点图标。演示里三条分别用 `check` /
    `alert-triangle` / `package`，并带上 `tone` 一起看。
  - `preview: false` —— 点图只发事件、不弹灯箱，页面里有「已点 N 次」
    的可见反馈（否则读者不知道事件有没有发）。
  - `pendingText` —— 写进 `pending` 那段代码块。
- 灯箱页 `close` 事件补用途。

### 变更

- **侧栏默认展开一级分组。** 原来只展开「当前页所在的那条路径」，
  而组件有 53 页、分 8 个二级分类 —— 读时间线页时「浮层与反馈」是收起的，
  于是「灯箱在导航里没有」。

  ⚠️ 实现上踩了一次：**只在 `expandedIds` 的初始值里给是不够的。**
  挂载时 `props.groups` 还是空数组（侧栏分组由外层 computed 异步算出），
  初始值取到 `[]`，代码读起来却像「已默认展开」。改成在同名 watch 里补。

  ⚠️ 顺手改掉 `DocsSidebar.vue` 里「37 个组件平铺」这句 —— 实际是 53 个。
  数量写死在注释里就是第二份真相，加页面时它不会跟着变。

### 验证

- 单测 688 → 689（+1：`preview=false 点图能发出 image-preview`）。
- 浏览器实测：
  - `timeline-icons` 三条圆点都是 `.icon` 且 `tone` 类正确；
  - `timeline-preview-off` 点图 → 「已点 0 次」变「已点 1 次」、
    页面上 **0 个打开着的灯箱**；
  - `timeline-pending` 显示「正在加载更早的记录…」；
  - 侧栏「图片灯箱」链接存在且 `visible: true`，
    「组件」「浮层与反馈」两组都 `open: true`。
- 逐 demo 对账（静态 + 浏览器两轮）：六个时间线演示、两个灯箱演示、
  五个步骤条演示的**字段与属性全部能在演示岛里找到对应**。

### 逐项演示覆盖审计（本轮结论）

| 项 | 修复前 | 修复后 |
|---|---|---|
| `direction` | ✓ | ✓ |
| `items` / `label` / `order` | ✓ | ✓ |
| `pending` | ✓ | ✓ |
| `pendingText` | ✗ | ✓ 新增 |
| `preview`（含 false） | ✗ | ✓ 新增 |
| 字段 `icon` | ✗ | ✓ 新增 |
| 字段 `index` / `tone` / `author` / `meta` / `actions` / `images` / `time` / `title` / `desc` | ✓ | ✓ |
| 事件 `image-preview` | ✗（且实现有缺陷发不出） | ✓ 新增 + 修实现 |
| 灯箱 `open` / `index` / `images` | ✓ | ✓ |
| 灯箱 `close` | 文档有、无演示 | 文档补用途；不单独演示（它是同一次关闭的第二个事件，加了也是重复） |

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

## 2026-11-17 · 时间线、灯箱与步骤条纵向（v2.16.0）

**依据存档**：[archive/2026-11-17-时间线与灯箱取舍.md](archive/2026-11-17-时间线与灯箱取舍.md)

### 新增

- **`UiTimeline`**（`UiTimeline.vue` + `timeline.md` + 6 个演示）。
- **`UiLightbox`**（`UiLightbox.vue` + `lightbox.md` + 2 个演示）。
- **`UiSteps` 的 `direction="vertical"`**（`steps.md` 补一节演示）。
- `DemoTimeline.vue` 一个演示岛覆盖三组（9 个 variant）。

### 实现里踩到的四处坑

1. **CSS 特异性别写反。** 长图规则写成 `.timeline--vertical
   .timeline__image--long`（2 个类），被单图规则 `.timeline--vertical
   .timeline__images--1 .timeline__image`（3 个类）压过 —— 长图仍是
   43px 宽。用 CDP 的 `CSS.getMatchedStylesForNode` 读出匹配规则才定位到。
   现在 long 规则也带 `.timeline__images--1`，凑到 4 个类。

2. **横向图片高度必须按「区」固定，不能按「张」算比例。** 若每张都 16:9：
   1 张在 300px 卡里是 300×169、2 张各 150×84、3 张各 100×56 ——
   同一排卡片高度差三倍，横向滚动时像锯齿（截图确认）。
   改成图片区固定 `--timeline-image-row-h`，每张 `height: 100%` + cover。

3. **空心圆环会读成「未完成」。** 默认圆点原先是 24px 空心环，截图里
   看起来像「这条还没发生」——而时间线里每条都是已发生的事实。
   改成实心小点（8px）；语义色时小点变色、外环弱化成
   `--border-subtle`，避免两圈同色显笨重。

4. **灯箱 `::backdrop` 的 0.94 不够黑。** 像素采样：被遮住的页面文字在
   `rgb(23,24,24)`（约 9% 亮度）下仍能辨认轮廓，读者会不自觉去读背景。
   改成 0.97，采样降到 `rgb(16,18,18)`。不用纯黑 —— 纯黑会让图片边界消失。

### 其余实现决定

- **`UiLightbox` 不复用 `UiModal`**：全黑满屏无标题栏，套模态框要覆盖
  宽度、圆角、阴影、内边距、头部间距，覆盖比重写长。基座同样是原生
  `<dialog>` + `useFocusTrap` + `useScrollLock`。
- **图片本身也可点**（不只顶部按钮）。文档承诺「点图切原尺寸」，
  第一版只在按钮上做 —— 实测点图没反应，与文档矛盾。现在
  `role="button"` + `tabindex` + `aria-pressed`，光标两态：
  适应 `zoom-in` / 原尺寸 `zoom-out`（只写一种的话，切到原尺寸后
  光标还在说「点我放大」）。
- **横向容器 `tabindex="0"` + `role="region"`** —— 横向滚动是看到后面
  几项的**唯一**方式，与 `.tablewrap` 同一条硬规则。
- **`pending` 永远在视觉末尾**（`order="desc"` 时是数组开头）。
- **`pendingText` 默认走 i18n**（`timeline.pending`），新增四组 i18n 键
  （灯箱三个 + 时间线一个）。

### 测试

新增 `timeline-lightbox.spec.ts` 35 项，总数 653 → 688。

两组反向验证：
- 去掉图片截断 → `超过 4 张截断到 4` 失败；
- `order="desc"` 时把序号也反转 → `desc 时序号仍按数据顺序` 失败。

⚠️ 时间线的根是 **fragment**（`ol` + 灯箱两个节点），所以断言用
`w.find("ol.timeline")` 而不是 `w.element.tagName`。灯箱 Teleport 到
body，断言全部从 `document` 查 —— 与 `toast.spec.ts` 同一套写法。

### 验证做了什么

**浏览器实测（Playwright + 构建产物）：**

- 图片布局逐项对照（容器宽 854 / 正文宽 819）：

  | 场景 | 实测 | 期望 |
  |---|---|---|
  | 1 张 1:1 | 320×320 contain | 保原比例、≤416×320 ✓ |
  | 1 张 16:9 | 416×234 contain | ✓ |
  | 1 张 3:4 | 240×320 contain | ✓ |
  | 1 张 9:19.5 | 147×320 contain | ✓ |
  | 1 张 1:7.5 | **416×320 cover** | 超长图铺宽 ✓ |
  | 2 张 | 405×405 cover | 2 列 1:1 ✓ |
  | 3 张 | 267×267 cover | 3 列 1:1 ✓ |
  | 4 张 | 405×405 cover | 2×2 ✓ |

- 横向：`overflow-x: auto`、`scrollbar-width: thin`、`tabindex=0`、
  `role=region`、每项 300px、图片区总高 150px、`scrollW 940 > clientW 854`
  （滚动条会出现）。
- 灯箱：`open` / 计数 `1 / 4` / 2 个箭头 / 图片 640×360 contain /
  `body overflow: hidden`；`→` 切到 `2 / 4`；点图后加 `--long`、
  `max-height: none`、视口变可滚动；`Esc` 关闭后 body 恢复 `visible`。
- 像素采样：图片中心 `rgb(39,138,71)`、被遮住的页面 `rgb(16,18,18)`。

**没做的：**

- **没有真实触摸设备验证。** 灯箱的 `←` `→` 与「点图切尺寸」在触摸上
  的可用性只做了逻辑验证（点按等同于 click），没在真机上看过。
- **没有验证横向时间线在 iOS 上的滚动惯性** —— `overscroll-behavior-x`
  在 Safari 上是部分支持。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

## 2026-11-17 · 分页页码序列恒定宽度（v2.15.1）

**依据存档**：[archive/2026-11-16-描述列表与进度条组件化.md](archive/2026-11-16-描述列表与进度条组件化.md)

### 修复

- **页码序列的位置数会随当前页变化。** 实测数据（24 页）：

  | 当前页 | 序列 | 位置数 |
  |---|---|---|
  | 1 | `1 2 … 24` | 4 |
  | 2 | `1 2 3 … 24` | 5 |
  | 3 | `1 2 3 4 … 24` | 6 |
  | 4 | `1 … 3 4 5 … 24` | 7 |

  成因是「当前页前后各留一个」这种写法在**贴边**时会自然少几个 ——
  `start = max(2, cur-1)` 与 `end = min(total-1, cur+1)` 在 cur 小的时候
  会把区间压到只剩一个数。翻页时整行宽度跳三个按钮。

  用户报的是「换过之后再也回不去」，实际是「每一页的长度都不一样」——
  这类问题看属性值全对（`totalPages` 没变、按钮数没少），
  只有把每一页的序列都打出来才看得见。

- 现在固定 7 个位置，贴头/中间/贴尾三档。**没有重复数字**，
  当前页一定在列出的数字里（否则 `aria-current` 命中不了）。

### 文档

- 页码序列规则补了一张「贴头 / 中间 / 贴尾」对照表。
- 「每页条数」的演示与代码块改用 `ceil(总数 / 每页条数)` 算总页数。
  原演示把 `totalPages` 写死 24，换 20 条/页后仍显示 24 页 ——
  看起来像换档没生效。顺带在文档里写清「组件收的是总页数，不是总条数」。

### 测试

`pagination.spec.ts` 22 → 24 项，总数 651 → 653。

新增一条**遍历 24 页的循环断言**：每一页都必须是 7 个位置、
当前页必须在数字里、数字不能重复。反向验证：把实现退回旧版后，
3 条断言失败（贴头、贴尾、遍历）。

## 2026-11-17 · 三项漏功能补齐与演示补全（v2.15.0）

**依据存档**：[archive/2026-11-16-描述列表与进度条组件化.md](archive/2026-11-16-描述列表与进度条组件化.md)
（本轮无新决策 —— 三项都是把文档里已登记为「缺」的能力补上）

用户的原话：「不能文字里有，因为缺功能就挂着」。这条把 AGENTS.md
待办里 ㉓㉔㉕㉖ 四条从「只记着」变成「做掉」。

### 新增

- **`UiPagination`：`pageSizes` / `pageSize` / `showJump`**
  （`pagination.md` 的 ① 段两个演示 + ③④⑤⑥ 四段同步）。
  - `update:pageSize` 发出的同时**也发 `update:page: 1`** ——
    停在「第 7 页」而页大小从 10 变 50，读者看到的是完全不同的数据。
  - 跳页的三种输入都不报错：空值/非数字不动、越界钳制、当前页不动。
    只在回车或失焦时跳（边打字边跳会让「输入 12」先跳到第 1 页）。
  - 新增三个 i18n 键（zh-CN / en / messages 三处）。

- **`UiTabs`：`disabled` 与 `#tab-<id>` 插槽。**
  - 键盘在**可用项**之间循环 —— 只在 `props.tabs` 上取模会停到禁用项上，
    而它 `tabindex="-1"`、点不动，焦点落过去等于死路。
  - **当前项被禁用时退到第一个可用项，并发事件通知父级。**
    第一版只改了内部值，受控模式下 `activeId` 仍读 `modelValue`，
    界面会停在禁用项上 —— 单测抓到（`expected '乙（禁用）' to be '甲'`）。
  - 全部禁用时不退（退成空串会让所有面板隐藏、所有 tab 退出 Tab 顺序）。

- **`UiToast`：进出场动画、悬停暂停、`pause()` / `resume()`。**
  - 暂停实现用「剩余毫秒数」而不是「清掉再重开完整 duration」——
    后者会让「悬停 3.9 秒后移开」又多出 4 秒。这条有专门的反向验证：
    把实现改成清掉重开，`暂停不重置计时` 这条断言立刻失败。
  - 暂停同时挂在 `mouseenter` 与 `focusin` 上 —— 只做悬停的话，
    键盘用户 Tab 到关闭按钮上时计时照走。
  - 动画用 `TransitionGroup`（队列里同时有多条）；离场条目
    `position: absolute` 让下面的立刻上移，需要 `.toast-stack` 做定位祖先。
  - 减少动效时不做位移、过渡几乎瞬变。

### 修复

- **同页多个 `UiToast` 会让一条提示渲染多次。**
  文档站有 4 个 toast 演示岛，各挂了一个容器 —— 点一次「推入一条」
  出来 3 条。队列是模块级单例，容器有几个就渲染几份。
  现在只让主演示（gallery）挂容器，其余两个岛只调 `useToast()`。
  组件页 ⑤ 段把这条写成第一条警告。

- **演示件样式改了发布类的几何。** `DemoDescList` 把 `.desc-demo`
  （`max-width: 560px`）直接写在 `UiDescList` 上，class 透传到根 `<dl>`，
  宽度从 854px 被压成 560px。`check-overflow` 的「文档站样式漏进演示区」
  断言抓到（12 处），改成外层包裹。这条与 AGENTS.md ㉒ 是同一类：
  演示件只能约束舞台，不能约束发布类。

### 文档

- `desc-list.md`：补 `emptyText` 演示（组件无事件，缺的是这个属性）。
- `site-footer.md`：补 `#brand` 与默认插槽两个演示。
- 三份组件页的 ③④⑤⑥ 段同步更新，删掉已实现能力的「不做」条目。

### 验证

- 单测 625 → 651（+26）。关键几条都做过反向验证：
  - 暂停改成「清掉重开」→「不重置计时」失败；
  - 受控值指向禁用项 → 单测抓到界面没回退。
- 浏览器实测：
  - 分页：换页大小后当前页回 1；跳页输 30 到第 30 页、输 999 到第 40 页。
  - Tabs：禁用标签带 `disabled` 属性、自定义标签渲染出角标。
  - Toast：点一次只出 1 条（修复前 3 条）、悬停 3s 不消失、
    移开 4s 后消失、`clear()` 把 9 条一次清到 0、`transition-property`
    实测为 `opacity, transform`。
- `check-overflow` 抓到演示件样式污染（已修），全量重跑待完成。

### 说明

- 时间线未动，已按用户要求记进 AGENTS.md 待办 ㉗（四个待定问题）。

## 2026-11-17 · 描述列表堆叠间距与标签层级（v2.14.1）

**依据存档**：[archive/2026-11-16-描述列表与进度条组件化.md](archive/2026-11-16-描述列表与进度条组件化.md)

### 修复

- **`UiDescList` 堆叠后组内与组间间距反了。** 实测数据（深色 / 浅色相同）：

  | 位置 | 修复前 | 修复后 |
  |---|---|---|
  | 组内（标签 → 值） | 0px | 2px |
  | 组间（值 → 下一标签） | 4px | 12px |

  成因：堆叠模式把 `dl` 的 `gap` 设成 `space-1`，而 `subgrid` **只继承列、
  不继承行间距** —— 每行仍是自己的 grid，行内 `dt`/`dd` 的间距来自行内
  `gap`、行与行的间距来自 `dl` 的 `row-gap`，两者都成了 4px。
  现在堆叠模式一律 `row-gap: 0`，组内用 `margin-top: 2px`、组间用
  `margin-top: var(--space-3)`。

- **标签与值的层级在深色下塌了。** 浅色下 `#6b6b6b` vs `#262626`
  （5.33:1 vs 15.13:1，差 2.84 倍）分得开；深色下 `#c2c2c2` vs `#d9d9d9`
  （7.66:1 vs 9.67:1）**只差 1.26 倍**，堆叠后两行贴在一起，读者分不出
  哪个是标签。

  ⚠️ **没有改 `--text-secondary`**：它用在几十处（列表说明、帮助文字、
  元信息、图标），改它会波及全站，而这里是「两者之间的区分度不够」，
  不是「标签读不清」（7.66:1 远高于 4.5:1）。修法是加两层不依赖颜色的
  区分：标签字重 `500`、组内压紧组间拉开。

### 验证

- 浏览器实测（构建产物）：组内 2px / 组间 12px（修复前 0 / 4）；
  标签 `font-weight: 500`、`12px`、`#6b6b6b`（浅）/ `#c2c2c2`（深）；
  值 `14px`、`#262626`（浅）/ `#d9d9d9`（深）。行高 46px。
- 截图确认浅色与深色下分组都清楚。
- 单测 26 → 28 项：补两条结构断言（一组仍是同一行里的 `dt` + `dd`、
  标签带语义类）。⚠️ happy-dom 没有布局，量不到真实间距 —— 这条只在
  结构层面守「以后别把一对拆成两行」，数值靠上面的实测。

### 说明

- 深色下标签与值的颜色差异仍然是 1.26:1。这是接受的边界：要拉开就得
  动全局令牌，代价远大于收益。字重 + 间距已经足够分组。

## 2026-11-16 · 描述列表与进度条组件化（v2.14.0）

**依据存档**：[archive/2026-11-16-描述列表与进度条组件化.md](archive/2026-11-16-描述列表与进度条组件化.md)

### 新增

- **`UiDescList`**（`UiDescList.vue` + `desc-list.md` + 5 个演示）。
  此前只有 `.desc-list` 这个 CSS 类在 `components-content.css` 里，
  `pages.html` 拿它当详情页骨架推荐，`classes.html` 里三个类一直标
  「未演示」—— **规范与实现自相矛盾**，这比「缺一个组件」更严重。

  组件接手的不是样式，是三件手写会漏的事：
  `<dl>` 的语义分组、「字段存在但值为空」的占位、容器宽度断点。

- **`UiProgress`**（`UiProgress.vue` + `progress.md` + 4 个演示）。
  此前 `form.html` 明确写着「纯 CSS 类」。

  确定 / 不确定由「传不传 `value`」表达，**不是一个布尔属性** ——
  那样「不传」与「传 false」会成为两个状态，而它们语义完全相同。
  这与 `UiSwitch` 那类「可选布尔值不许兜底 false」正好相反：
  这里缺席本身就是有意义的取值。

  `aria-valuenow` 是它存在的核心理由：手写 `<div class="progress">`
  几乎一定漏掉它，而漏了之后读屏只念「进度条」。

- **`scripts/check-vue-template-comments.mjs`**，接进 `npm run check`。

### 变更

- `.desc-list` 的 CSS 从「外层 grid + 每行自己 grid」改为
  **外层定列宽 + 每行 `subgrid` 继承**。
  ⚠️ 这是浏览器实测抓到的：第一版每行独立 grid 时，左列按**自己那一行**
  的标签算 `max-content`，于是「客户」28px、「收货地址」56px，
  右列起点在 333 / 347 / 361 三档之间漂。实测数据见下。
  改用 subgrid 后左列统一 56px、右列 x 全部 361。
  subgrid 属 Baseline 2023（Safari 16+），本仓库基线 2024，可用。
- `.progress` 拆出 `--sm` / `--md` 两档高度；不确定态的
  `position: relative` 与减少动效的静态观感补上。
- `pages.html` 详情页骨架示例改用 `UiDescList`；说明表补一行空值处理。
- `form.html` 的进度条条目改为 `UiProgress`。

### 检查脚本的三版判据（值得记）

1. **「注释在第一个标签之前」** → 报 10 项，全是误报：`UiPopover` 本来
   就是触发器 + Teleport 两个根，`UiSteps` / `UiBreadcrumb` /
   `UiPagination` 的根都带 `v-if`。
2. **手写标签计数器** → 把注释里的 `<label>` 当成真实标签、
   又把 `</template>` 数进深度，判定失准。
3. **`@vue/compiler-sfc` 的 AST**（当前）→ 与 Vue 自己的判断完全一致。
   判据是「前导注释 + 恰好 1 个 element 根 + 该根没有 `v-if`」。

第 3 条里排除 `v-if` 是必须的：那类组件的 `v-if` 为假时根本没有元素
可取，「fragment」已经是它的契约、测试也按这个写 —— 给它报错等于要求
挪注释，而挪走没有任何收益。

### 验证做了什么

- 单测 26 项（`desc-progress.spec.ts`），总数 597 → 623。
  覆盖：`dl/dt/dd` 而非 `ul/li`、每对包在 row 里、空值三种写法、
  `0` 不算空、`#value` 拿到 `row`/`index`、默认插槽多值、
  `aria-valuenow` 四件套、不确定态**省略** `aria-valuenow`、
  `--pct` 而非内联 `width`、越界钳制、`max: 0` 不除零、
  到 100 不自动变成功色。
- 检查脚本反向验证：注入真故障（单根 + 前导注释）时精确报出那一个文件；
  还原后全绿。
- 浏览器实测（构建产物）：
  - 描述列表 6 行、6 个 `dt` + 6 个 `dd`、`tagName === "DL"`；
    **左标签 x 全部 281、右取值 x 全部 361**（修复前是 333/347/361 三档）；
    行高统一 24px。
  - 进度条 8 个：`sm` 4px / `md` 8px；62% → barW 347 / 560；
    100% → 560；不确定态 `aria-valuenow` 为 null（省略）；
    `max=5, value=2` → 读数「2 / 5」；`--pct` 由内联自定义属性给。
  - 控制台零错误。
- 截图确认：左列对齐、长备注折行、四种进度条（品牌 / 成功 / 失败 / 大号）
  都正确。

### 仍未落地

- **时间线（`UiTimeline`）**：用户要求先详细讨论。取舍未定。
- **标签输入**：用户尚不清楚它指什么，本轮未展开。
- 其余见 AGENTS.md 的「已知待办」。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

## 2026-11-16 · 树补默认节点形态演示（v2.13.2）

**依据存档**：[archive/2026-11-16-树形组件取舍.md](archive/2026-11-16-树形组件取舍.md)

### 变更

- **补「默认渲染」演示**：只用 `TreeItem.icon`、不写任何插槽。
  组件页原来写着「默认节点内容是图标 + 文字」，但页面上 5 个演示（后来 8 个）
  的图标全部来自 `#node` 插槽 —— **默认形态一次都没演过**，
  `TreeItem.icon` 这个字段也就没被验证。① 段与 ④ 段各引用一次
  （同一个演示岛，两处目的不同：①看外观、④看「插槽整块替换这一段」）。
- ④ 段补一句「展开箭头不算在 `icon` 里」：它由组件按「有没有子级」画，
  读者看到默认形态里有箭头时容易以为是 `icon` 配出来的。

### 验证

浏览器实测（构建产物）：`系统设置` 那棵树 8 行 → 8 个 `.tree__icon`，
逐个 `tagName === "svg"` 且都含 `<path>`；截图确认人形 / 盾牌 / 铃铛 /
卡 / 钥匙五种图标都真实画出；控制台零错误。

⚠️ 顺带记一个排查陷阱：`UiIcon` 把 `class` 合并到**它自己的 `<svg>`** 上，
所以 `.tree__icon` 本身就是 svg 元素 —— 用 `.tree__icon svg` 选会得到 0 个，
看着像「图标没渲染」。查图标数量要用 `.tree__icon` 并以 `tagName` 判。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

## 2026-11-16 · 树形组件点击缺陷与 ④ 段演示（v2.13.1）

**依据存档**：[archive/2026-11-16-树形组件取舍.md](archive/2026-11-16-树形组件取舍.md)

v2.13.0 已打 tag 推送候选，所以这批只能出新号（`DEVELOPMENT.md` §7）。
用户反馈两条，都成立。

### 修复

- **勾选框点了没反应。** `.ck` 当时只是 `aria-hidden` 的视觉件、没有
  `@click`，点它冒泡到 `.tree__row` 只触发选中。整个组件唯一能勾选的
  路径是键盘 `Space` —— 对指针用户等于「这个功能不存在」。
  加 `.tree__check` 作为点击靶：24×32 命中区（方块仍是 16px）、
  `@click.stop` 只调 `toggleCheck`、悬停描边提亮、禁用 `not-allowed`。
- **整树禁用时勾选框被隐藏。** `context.checkable` 写成了
  `props.checkable && !props.disabled`，于是只读树是空白。
  改成只看 `props.checkable`，禁用由 `toggleCheck` 内部判 `props.disabled`
  负责。这条是测试逼出来的：写「整树禁用时点方块没反应」的断言时，
  发现 `.tree__check` 根本不存在。
- **模板注释结尾写成 `*/}` 而不是 `-->`。** 这是本轮最隐蔽的一处：
  整段模板变成未闭合 HTML 注释、被当作文本输出，勾选框消失，
  而 `npm run check` 与 `vue-tsc` 全绿 —— `v-if` / `:class` 只是原样
  印在页面上。排查靠的是把 `wrapper.html()` 打出来看。

### 变更

- **组件页 ④ 段补了三个演示**（原来只有表格）：
  `tree-state`（三个 `v-model` 的当前值同时显示，证明互不牵连）、
  `tree-slot`（`#node` 作用域每个字段打在节点右边）、
  `tree-methods`（`expandAll` / `checkAll` 由外部按钮调用）。
  ④ 段原来只剩两张表 + 一张单行插槽表，读者学不到「这三个状态怎么用」。
- 删掉 ④ 段那张只有一行的插槽表：插槽名现在写在
  「### `#node` 插槽」的正文里，不必为一行单独立表。
  表格总数 390 → 389 是这一条造成的，不是漏了。

### 测试

40 → 43 项，总数 594 → 597。

**一条旧断言是缺陷的帮凶，已重写：** 原来写的是
「点方块 → 不发任何事件」，把缺陷当成了正确行为。这正是它一路绿到
用户手上的原因 —— 测试断言了实现细节，而不是真实交互。

新增三条：点方块 → 级联勾选且不改选中行；再点一次取消；禁用节点 /
整树禁用点方块无反应。反向验证：去掉 `@click.stop` 挂 2 条，
把 `disabled` 并回 `checkable` 挂 1 条。

### 验证做了什么

- 浏览器实测（Playwright + 构建产物）：点「导出订单」方块
  `aria-checked` false→true 且 `aria-selected` 仍为 false；再点回 false；
  点行只改选中不改勾选；状态面板依次变成 `["s1","s1-b","s2"]`；
  「全部展开」6→10 行；「全选」后 9 行 `aria-checked=true`；
  禁用树点未勾节点仍为 false、cursor `not-allowed`；正常树 cursor `pointer`；
  命中区实测 24×32；控制台零错误。
- 截图确认三种勾选态（已勾 / 半选 / 未勾 / 禁用）同屏可辨，
  且点方块后**行没有变蓝**。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

## 2026-11-16 · 树形组件取舍

**依据存档**：[archive/2026-11-16-树形组件取舍.md](archive/2026-11-16-树形组件取舍.md)

### 新增

- **`UiTree` 树形结构。** 展开 / 收起、行选中、级联勾选 + 半选、过滤、
  `#node` 作用域插槽、表单集成（包 `UiField as="group"`）。
  三个状态各自一个 `v-model:expanded` / `:checked` / `:selected`，
  **不设裸 `v-model`**：三者互相独立，让「裸 `v-model` 绑哪个」靠猜
  是口径混乱的源头。`expandAll()` / `checkAll()` 只给方法，不摆工具条。
- `UiTreeList.vue` / `UiTreeNode.vue`（内部组件，不导出）。
  递归经由 `UiTreeList` 中转一级 —— 模板里直接写自己的组件名会生成
  `_resolveComponent`，失败时静默渲染空内容。与 `SideNavList` 同一个坑。
- `tree-context.ts`：`TreeItem` / `TreeNodeScope` / `TreeContext` / `TREE_KEY`。
  节点字段与 `SideNavItem` 对齐（id / label / icon / disabled / children）。
- `src/styles/components.css` 第 24 节：`.tree` 一族。
  `.ck--mixed` 补上（半选用一根横杠，不用「勾 + 横杠」—— 16px 方框里会糊）。
- 单测 `src/vue/__tests__/tree.spec.ts` 40 项，总数 554 → 594（另有 SSR 实测，见「验证做了什么」）。
  重点守几条**不会报错的语义**：父级完成度是派生的（受控 `checked`
  只传叶子时父级也要显示勾选）、禁用节点不参与父级计算、换一份 `items`
  之后三个状态不丢、旧 id 不剪枝、过滤期间不改写 `v-model:expanded`、
  **根层也要过过滤**（只滤子级会让未命中的根节点漏出来 —— 浏览器实测抓到）。
- 组件页 `docs-dev/components/tree.md` + 演示岛 `DemoTree.vue`
  （权限 / 组织 / 分类三个真实场景，外加单选与整树禁用）。

### 修改

- `docs/form.html`：「树形选择」从「尚未纳入规范」移到「已由 Vue 组件实现」。
- `docs/index.html`：「不适合」里删掉「树」—— 现在有 `UiTree` 了。
- `docs/build-component-pages.mjs` 的 `CATEGORIES`：`tree` 归「表单字段」。
  依据是最强的场景是权限树（要 label、必填、错误提示，是表单控件），
  判据是「读者会在哪一类里找它」。
- `DEVELOPMENT.md` §8 组件清单（由 `gen:inventory` 生成）。

### 实现里定下来的四条

- **父级勾选态是派生的，不靠存储。** 后端通常只存叶子权限 id，`checked`
  就只有 `["a1","a2"]`；若父级只看集合成员，用户会看到「子级全勾了、
  父级还是半选」然后一直点父级。`normalizeChecked` 仍然存在，但它只影响
  **emitted 的数组**（后端要父菜单的 id），不影响画面。
- **禁用节点不参与父级完成度。** 禁用只是「不可改」，勾选结果是确定的事实，
  父级必须看它 —— 否则「点父级永远收不拢」。`checkAll` 也整支跳过禁用分支
  （否则会勾上那些界面上点不动的孙级）。
- **过滤期间用叠加层，不写 `v-model:expanded`。** `forcedExpanded` 给命中的
  父链、`collapsedOverride` 记用户临时收起；关键词一变 override 清空。
  直接往受控值里写会让「清空搜索后整棵树停在全部展开」，用户的折叠状态被吞。
- **过滤要从根开始，不能只滤子级。** 根列表原先直接传 `items`，浏览器实测
  时搜「后」会留下一个跟关键词毫无关系的「分公司」。单测原本也没覆盖 ——
  补了「根层的未命中节点也要滤掉」，并反向验证过它确实会失败。

### 验证做了什么、没做什么

**做了的：**

- **单测 40 项**，含反向验证：把 `checkedOf` 退回「只看集合成员」→ 2 项失败；
  把根列表退回 `items` → 1 项失败。两条都真会报。
- **浏览器实测**（Playwright + 真实构建产物）：5 棵树各恰好一个
  `tabindex="0"`；Space 级联（勾 root → 后代全勾，`order-delete` 保持未勾）；
  `aria-checked="mixed"` 出现在正确节点；组织树搜「后」→ `["hq","tech","be"]`；
  分类树「下移」→ 顺序变了而 `selected` 仍在 `software`；缩进 8/28/48px、
  行高 32px；控制台零错误。
- **键盘**：`↓`→`order-view`、`↑`→`order`、`End`→`billing`、`Home`→`order`；
  `←` 收起已展开项、再按 `←` 回父级。
- **对比度**：选中行文字 vs 选中底 —— 浅色 6.77:1、深色 8.84:1。
  焦点环实测渲染为 `0 0 0 3px rgba(39,149,161,.14)`，无浏览器默认描边。
- **SSR**：用构建产物 `dist/ui-standards.js` 跑 `createSSRApp` +
  `renderToString`，输出 1425 字节，`role="tree"` / `treeitem` / `group` /
  `aria-level` / `aria-checked` 全在。

**没做的，以及为什么：**

- **SSR 没有单测。** 试过写成 `tree.spec.ts` 里的两条，但 vitest 跑在
  happy-dom 里，`window` 与 `document` 都存在 —— 往组件里注入
  `window.innerWidth` 之后测试**照样全绿**。那是「检查在空集上通过」，
  与仓库一贯反对的假绿是同一类，所以删掉了。SSR 的证据只有上面那条
  构建产物实测。
  ⚠️ 顺带发现：`vite-node` 里跑 `renderToString` 会让所有用 `UiField`
  的组件崩（`Cannot read properties of null (reading 'ce')`），`UiInput` /
  `UiCheckboxGroup` 同样崩 —— 那是 dev 模式的编译上下文缺失，不是组件缺陷。
  要验 SSR 必须用 `dist/` 的产物，不能用 `vite-node`。
- **没有真实设备验证。** 触摸端「行内按钮常显」（`@media (hover: none)`）
  只验了 CSS 规则存在，没在真机上看过。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。**二维码不做组件**（判定与理由见存档）。

## 2026-11-16 · 描述列表与进度条组件化

**依据存档**：[archive/2026-11-16-描述列表与进度条组件化.md](archive/2026-11-16-描述列表与进度条组件化.md)

### 新增

- 

### 修改

- 

### 删除

-

## 2026-11-17 · 时间线与灯箱取舍

**依据存档**：[archive/2026-11-17-时间线与灯箱取舍.md](archive/2026-11-17-时间线与灯箱取舍.md)

### 新增

- 

### 修改

- 

### 删除

-

## 2026-11-18 · 轮播图取舍

**依据存档**：[archive/2026-11-18-轮播图取舍.md](archive/2026-11-18-轮播图取舍.md)

### 新增

- `docs-dev/archive/2026-11-18-轮播图取舍.md`：组件形态、高度、自动播放、
  过渡、`perView`、手势、无障碍六组共 43 条结论，以及 18 条否决项。
- **本轮只落决定，不落代码。** `UiCarousel` / `UiCarouselItem` 的实现、
  组件页、演示岛留到下一轮，按存档第九节的 12 属性 / 5 方法 / 2 事件开工。

### 修改

- 无（本轮没动任何现有文件，除本日志）。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

### 下一轮开工前必须读的三条

1. **高度不是属性，是「取最高那张」的 CSS 结果**；定高只走
   `--carousel-height`。这是本轮改得最彻底的一处 —— 上一版方案里
   `height` + 默认 `16 / 9` 已被否掉。
2. **内容是任意 HTML，组件不认识图片。** 子组件方案 + `label`，
   不做 `items`、不数 vnode。
3. **没有暂停按钮。** 代价写在组件页 ⑤ 段（纯读屏用户没有可见停止入口），
   不是「忘了做」。 

## 2026-11-18 · 轮播图实现（v2.17.0）

**依据存档**：[archive/2026-11-18-轮播图取舍.md](archive/2026-11-18-轮播图取舍.md)

### 新增

- `src/vue/components/carousel-context.ts`：父「子之间只传六个响应式值，
  不传翻页方法。序号从 DOM 位置取（`slideIndexOf`），不从 props 传 ——
  使用方在中间插一张时不该回去改后面所有的 index。
- `src/vue/components/UiCarousel.vue`（约 520 行）、`UiCarouselItem.vue`。
- `src/styles/components.css` §25 轮播图（约 330 行）。
- `docs-dev/components/carousel.md`（六段，七个演示）、
  `docs/src/docs/demos/DemoCarousel.vue`、`docs/demo/carousel-flower.mp4`
  （CC0 示例视频，MDN 交互示例用，只服务「视频播完自动切」这一个演示）。
- `src/vue/__tests__/carousel.spec.ts`（29 条）。
- i18n 新增五个键：`carousel.label` / `prev` / `next` / `slide` / `dots`。
- `MERGED_INTO` 增 `UiCarouselItem: "carousel"`；
  `build-component-pages.mjs` 的 `CATEGORIES.structure` 增 `carousel`。

### 修改

- 版本 `2.16.7` → `2.17.0`（新增组件 = 次版本），七处安装 tag 与首页
  版本标记一并改。
- `docs/classes.html` / `classes.json` 重新生成（785 个类）。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

### 浏览器实测（1440 / 820 两档，逐项量过）

| 项 | 实测 |
|---|---|
| 容器查询生效 | 858px 容器 → `--carousel-fit: 3`，每张 274px |
| 一屏张数 | 858px 三张；570px 两张；330px 一张 |
| 箭头不压内容 | 按钮 325 右边界 < 标题 365 左边界 |
| 纵向不压指示点 | 下按钮 5563 < 指示点 5579 |
| 纵向位移 | 每张高 360px，相邻位移 360px，无露边 |
| 卡片侧向预览 | 侧卡露出 12% 宽，缩放后预览宽度不变 |

### 实施中改掉的四个判断（都是量出来的，不是看出来的）

1. **`--carousel-fit` 的默认值必须写在 `@container` 之前。** 两者特异性
   相同，源顺序靠后的默认值会盖掉所有查询结果 —— 症状是「任何宽度都是
   1 张」，而 CSS 读起来完全正常。第一次写成「宽→窄」，914px 容器只得到
   2 张；各档必须**从窄到宽**写。
2. **按钮必须放在 `.carousel__viewport` 内部。** 相对外层定位时，
   纵向的「下」落到指示点上（5593+40=5633 > 5621）。
3. **裁剪层与留白层必须分开。** `overflow` 裁的是 padding box，
   把 `overflow: hidden` 与按钮槽的 padding 写在同一个元素上时，
   下一张会在槽里露出 48px 宽的边。
4. **卡片侧卡要换 `transform-origin`。** 默认 `center` 会把内侧边缘
   一起内收，露出的是一条 20px 窄缝而不是 12% 的预览。
   纵向每张必须 `height: 100%`：百分比位移相对元素自身高度，
   漏掉时下一张从底边露出 24px。

### 测试抓到的两个真实缺陷

- **首帧念「第 0 张，共 0 张」**：序号还没从 DOM 数出来时输出了 0。
  改为「序号未就位就不给名称」—— 空名称比错误名称好。
- **`pause()` 晚一帧才停**：`userPaused` 要等 watcher 跑完才 disarm，
  同一帧里推进计时器还会翻一张。改成 `pause()` 里直接 `disarm()`。

### 图上压字对比度（8 处失败 → 0）

`check-image-contrast` 报出 8 处，两类原因，都不是「配色偏好」：

1. **五处用了 `--text-inverse`，而它在深色模式下翻成 `#0a0a0a`。**
   hero 的底色是「图片 + 深色遮罩」、纵向与自动播放演示的底色是深色渐变
   —— 两种模式下都恒深。深色模式于是深底配深字，实测 1.20–1.58:1。
   与 `UiToast` 的 `--surface-dark` 是**同一条判例**（`components-overlay.css`
   早写着「这里不能用 --text-inverse」）：底色恒深，文字就恒浅，
   不要跟随主题翻转。改用固定的 `--color-neutral-0`。
2. **hero 遮罩中段只有 0.1**，小字「自有工厂」正好落在那里，
   p50 10.48 但 p10 1.34 —— 中位数好看、局部亮区把笔画咬断。
   渐变改成四段（0.88 / 0.62 / 0.16 / 0），文字带整体落进深区。

⚠️ **两处教训**：
- **`--text-inverse` 不是「浅色文字」的同义词。** 它的语义是
  「与页面正文相反」，深色模式下就是深色。压在恒深底色上必须用固定值。
- **对比度检查只看 p50 会漏。** p50 10.48 单项看是优秀，p10 1.34 才是
  用户真正读到断笔画的地方 —— 两个数要一起看。

### 卡片效果支持循环（推翻了先前的「卡片强制关 loop」）

用户要求「卡片效果加上 loop，一开始左右都有邻居」。实施后确认这条可行，
**第 22 条「卡片与多张并排都强制关 loop」对卡片不成立**：

- 卡片是逐张定位（每张按自己的距离位移），环只要把**距离**改成环形的就行
  —— 一个节点都不用克隆，所以「克隆带来的 aria 与焦点重复」这个理由
  在卡片上不存在。
- 环形距离取「最短的那一圈」：6 张时只落在 −3..3，不会出现长距离滑行。
- 少于 3 张不成环：两张时「上一张」与「下一张」是同一张。

### 实施中量出来的两条

1. **侧卡类的判据必须是 `|distance| === 1`，不能是 `distance < 0`。**
   后者让所有在左边的（−2、−3…）都吃到侧卡样式：它们变成 `opacity: 1`
   叠在同一条位置上，实测右侧多出一块色、左右露出宽度不对称。
   环形距离已经是最短路径，`|distance| === 1` 就是唯一的左右邻居。
2. **`aria-hidden` 与 `inert` 必须分开判**（台账新增第 36b 条）。
   先前把两者绑成同一个「可见集合」：环形下侧卡要么整块被藏掉
   （卡片效果失去预览），要么里面的链接抢走点击。现在前者跟可见集合、
   后者跟可交互集合。

### 实测（1440 视口，4 张卡）

| 项 | 数值 |
|---|---|
| 裁剪框 | 750px 宽 |
| 当前张 | 570px，居中 |
| 左右邻居 | 各露出 **90px**（= 12% × 750），左右对称 |
| 环形相邻 | 停在第一张时，左侧是第 4 张（距离 −1） |
| 转一圈 | 四次「下一张」回到第一张，全程按钮无禁用态 |

测试从 29 条增到 34 条（新增卡片环形 5 条），全库 725 条通过。

## 2026-11-19 · 演示样式与文档站外壳入层

依据存档：无新决策

> ⚠️ 「无新决策」这一行**不能加粗**。检查器的判据是
> `依据存档` 后直接跟冒号再跟「无新决策」；写成 `**依据存档**：` 时
> 中间隔了两个星号，正则匹配不到，检查报「缺少依据存档行」——
> 而肉眼读起来完全正常（本轮踩过）。

### 修改

- **`docs/demo/*.css`（16 个）整体包进 `@layer demo`。** 它们在层外时会
  **无条件压过所有组件样式**（`@layer` 的规则是「层内一律低于层外」，
  与特异性、书写顺序都无关）。实测与组件同名的有 `modal` / `drawer` /
  `dropdown__panel` / `page-head__title` / `card__text` / `tabs` / `tag` /
  `field` / `img-frame` / `hero` / `container` 等几十处。
- **`docs/docs.css`（文档站正文排版）与 `docs/nav.css`（外壳）包进
  `@layer shell`。** 它们与演示样式是两个所有者，都在层外时只能靠特异性
  打架 —— 实测首页文件清单的路径被 `code` 规则抢成灰底药丸
  （演示样式表明确写了 `background: none; padding: 0`）。
- `src/styles/index.css` 的层序声明：`… utilities → shell → demo → overrides`。
- 新增 `scripts/check-demo-layer.mjs`（接入 `npm run check`）：查每个演示
  样式表是否整表在 `@layer demo` 里、层序声明是否含 `demo` 与 `shell`、
  以及**两者的先后**。
- `check-overflow.mjs` 里两处「演示样式来自层外」的注释改成现行说法。

### 三条量出来的规则（都容易写反）

1. **后出现的层赢，所以 `shell` 必须排在 `demo` 之前。** 演示是「这一页的
   内容」，外壳是「所有页共用的排版」，内容该能覆盖外壳。先写成
   `demo → shell` 时实测不生效，首页路径仍是灰底药丸。
2. **独立的 `<link>` 样式表要靠自己声明层序。** `docs.css` / `nav.css`
   不经过 `index.css`，只靠 `index.css` 末尾那条声明时，`shell` 由
   `@layer shell {}` 块首次引入并排到后面 —— 两个文件各加了一条
   `@layer shell, demo;` 才稳定。
3. **入层后特异性要高过组件里的元素选择器。** 演示表里同类规则的对手可能
   是组件样式（如 `.prose code`，0,1,1）。层低的规则即使特异性更高也会输，
   所以首页那条改成 `.filelist__row .filelist__path`。

### 回归验证（1254 个采样元素，dev 与生产产物各比对一次）

- 改前改后**全站只剩一处可见变化**：`form` 页 `.checklist` 的上边距
  12 → 14px。原因是演示样式表里本来就写 14px，以前被文档站的区块间距
  压住，入层后按作者本意生效。
- 首页路径的 `padding` / `background` 恢复为 `0` / 透明，**dev 与
  `vite preview` 的生产产物一致** —— 这一条单独验过，因为「dev 正常、
  构建后垮」是这一层最典型的失败形态。
- 断言造过一次故障：把层序写成 `demo → shell`，新检查报错并给出方向。

### 未做

- 没有把 `docs/components-page.css` 等**页面级**样式表入层（它们只作用于
  组件页骨架，与演示样式无重名冲突）。
- 没有改任何演示样式的数值，除了上面那条特异性调整。

## 2026-11-19 · 安装包与文档站全面实测

依据存档：无新决策

### 怎么验的（不是看文档，是装一遍）

**npm 路径**：`npm pack` 出 tarball → 在空目录 `npm i` → 用 `vite build`
构建一个含按钮 / 图标 / 轮播的页面 → `vite preview` 起来量计算样式。

**zip 路径**：解压 `dist-package.zip` → 同样搭项目 → 构建 → 比对产物。

**文档站**：构建 71 页，逐页跑浏览器，抓控制台错误、空演示、死链。

### 结果：npm 路径可用，zip 路径断过

| 项 | 状态 |
|---|---|
| npm 安装 → 构建 | ✓ 字体 103 个进产物，按钮/图标/轮播全部渲染，零控制台错误 |
| zip 安装 → 构建 | ✗ **字体全部断链**（已修，见下） |
| 文档站 71 页 | ✓ 站内链接 943 条零死链；70 页零错误 |
| 唯一 404 | `avatar` 页的 `does-not-exist.webp` —— 那是「加载失败降级」演示，故意为之 |
| 演示真实性 | ✓ 抽查确认是真实 Vue 组件（`role="region"`、6 张 slide、3 张 inert） |

### 修掉四个真缺陷

1. **zip 包的字体路径全部断链（103 处）。** 源码里写 `../../assets/fonts/`
   （相对 `src/styles/` 指仓库的 `assets/fonts/`），而包的目录结构是
   `styles/` 与 `fonts/` 平级，同一路径指到包外。实测用 zip 构建时产物里
   **一个字体文件都没有**，中文静默掉到系统字体。
   修法：打包脚本复制样式后把路径重写成 `../fonts/`（**只改 zip 里的副本，
   源码不动** —— npm 路径的目录结构与源码同构，那个相对路径正好成立）。
2. **`UiThemePicker` 这个名字在两处仍是错的**（`brand-picker` 组件页与包
   README 模板）。库里叫 `UiBrandPicker`，且源码注释明确写着「不留
   `UiThemePicker` 别名」。文档里的代码块不参与编译，所以六段检查、
   `vue-tsc`、构建全都通过 —— 又一个「只有把示例当代码跑才会暴露」的缺陷。
3. **包 README 引用了不存在的 `THEME_BRAND_INIT_SCRIPT`。** 实际 API 是
   `brandInitScript(ids)`（`src/vue/theme/init-script.ts`）。
4. **包 README 没写 `@floating-ui/vue`。** zip 里是裸源码，漏装它时构建在
   `UiTooltip.vue` 处直接失败 —— 实测第一条报错就是它。

顺带澄清：`types/` 里只有 `vue-shim.d.ts`，是**给使用者项目认 `.vue` 导入
的补丁**，不是组件类型声明。README 原写「类型声明 0.4 KB」会误导，已改。

### 新增 `scripts/check-package.mjs`（已接入 npm run check）

查四件事：CSS 里每个 `url()` 在包内可解析、关键目录齐全、入口与版本一致、
源码里 import 的外部包必须在 README 里提到。

⚠️ **这个检查第一版是假绿。** 它用 `path.resolve` + `existsSync` 判断，
而检查跑在仓库里 —— `../../assets/fonts/x.woff2` 从 `dist-package/styles/`
解析正好落到仓库的 `assets/fonts/`，文件当然存在，于是把已经断掉的路径
判成 ✓。加「是否跳出包目录」的判断后才抓得到（造故障验证：101 项全报）。

`dist-package/` 不进版本库，所以没有它时**跳过而不失败**（否则 clone 下来
第一次 `npm run check` 就红，而原因只是还没打包）。

### 仍未解决

- **zip 解压后顶层铺开**（`Compress-Archive -Path "$OUT\*"` 压的是目录内容），
  文件会倒进用户当前目录。要加外层目录得改压缩方式，本轮未动。
- **`dist-docs/src/icons/` 出现在产物里** —— 那是图标页需要的静态资源
  （被 `<a href>` 直接引用），不是源码泄漏，但它让产物多了 4 个文件。
- **`tl-test.html`** 曾出现在旧产物里（本地调试残留，不在版本库）。
  清空 `dist-docs/` 重建后消失 —— 说明**构建不会清理旧产物**，
  发布前应 `rm -rf dist-docs` 再构建。

## 2026-11-19 · zip 外层目录 + 文档站构建前清理

依据存档：无新决策

### 1. zip 解压不再污染用户目录

打包脚本原来压的是目录**内容**（`Compress-Archive -Path "$OUT\*"`），
解压后 210 个文件直接倒进使用者当前目录 —— 与已有文件混在一起，
要清理都分不清哪些是包里的。

改成先把产物复制到一个按版本命名的暂存目录，再压**目录本身**，
解压得到 `ui-standards-2.17.0/`。

⚠️ 暂存那一步**不能用 `fs.cpSync`**：实测在「中文路径 + 两百多个文件」下
它会让 node **静默退出**（不抛异常、不打印、进程直接结束）——
第一次改完打包脚本时没有任何报错，只是压缩那段没执行、zip 还是旧结构。
改用脚本里已有的 `copyDir` 才正常。

端到端复验：解压 → 建项目 → `npm i vue vite @vitejs/plugin-vue
@floating-ui/vue` → `vite build` → 100 个 woff2 进产物、构建成功。

### 2. 文档站构建前显式清理

`build:docs` 串上 `clean:docs`（`scripts/clean-docs.mjs`）。

原因是 Vite 的 `emptyOutDir` 只管它自己写的那一层，而
`docs/vite.config.ts` 在 `closeBundle` 里还往 `outDir` 下拷
`src/icons/`、`docs/icon-data/`。实测放一个多余文件后重新构建，
它**不会消失** —— 旧产物会混进发布物（本轮真的见过：一个本地调试用的
`tl-test.html` 出现在构建产物里）。

⚠️ **这一步踩了两个坑，都指向同一件事：清目录必须校验结果。**

- 写成 package.json 里的 `node -e "...require('fs')..."` 时，
  引号在不同 shell 下解释不同，Git Bash 下**静默没删掉目录**。
  改成独立脚本文件。
- 就算独立成文件，`fs.rmSync(dir, { recursive: true, force: true })`
  在本仓库的 Windows + 中文路径下**返回成功但目录还在** ——
  `force: true` 把失败吞掉了，而脚本打印的还是「已清空」。
  改成手写递归删除，并且**删完必须 `existsSync` 校验**：
  没删干净就非零退出，不打印成功。


## 2026-11-19 · 图表规范页与选型（v2.18.0）

**依据存档**：[archive/2026-11-19-图表现范页与选型.md](archive/2026-11-19-图表现范页与选型.md)

### 新增

- **`docs/charts.html` 图表页。** 一级导航「图表」，放在「图标」之后 ——
  两者都是「往页面里放外部资产」的规范页，图表不是本库的组件。
  六节：选型对照 / 安装与按需注册 / 与令牌对齐 / 放进页面 / 无障碍 / 边界与验收。
- **三个图表演示岛**（`chart-bar` / `chart-line` / `chart-card`），以及
  `docs/src/docs/demos/` 下的六个新文件：`DemoChart.vue`（三个 variant）、
  `ChartPanel.vue`（图 + 数据表）、`useChart.ts`（挂载状态机）、
  `chart-theme.ts`（令牌 → ECharts 主题）、`chart-echarts.ts`（注册表）、
  `chart-runtime.ts`（动态加载）。
- **`docs/demo/charts.css`**，整表包在 `@layer demo` 里。

### 修改

- **`site.ts` / `docs/vite.config.ts` / `DocsSidebar.vue`** 三处同步：
  NAV_LINKS、PAGES、GROUPS 各加一行，`check-docs-nav` 对账通过
  （72 个构建页 / 18 个导航项）。
- **`package.json` 的 devDependencies 新增 `echarts@^6.1.0` 与
  `vue-echarts@^8.3.2`。** 只在仓库里用（文档站演示与类型检查），
  **不进发布包、不成为使用方的依赖**。
- **`docs/classes.json` / `docs/classes.html` 重新生成** —— 新页面引用了
  `.container` / `.tablewrap` / `tr.hl td`，演示索引跟着变。
- 版本 `2.17.1` → **`2.18.0`**（新增页面 = 次版本），七处安装 tag 与首页
  版本标记同步。

### 这一轮量出来的数据

| 量了什么 | 结果 |
|---|---|
| ECharts 默认色板压白卡片 | 九色里六个低于 3:1（最低 `#ffd10a` 1.46:1） |
| `var(--token)` 交给 ECharts | canvas 画成默认灰（像素 84,85,90）；SVG 得到 `fill="none"`，图形消失 |
| 字体就绪前后 canvas 像素 | 差值为 0；`measureText` 180 → 217.86 —— 字体确实加载了，画布没重绘 |
| tooltip 的 z-index | 源码写死 9999999；`extraCssText` 里的 `calc()` 能正常求值（125） |
| 按需注册后的图表 chunk | **194.77 KB gzip**（`571.86 KB` 原始体积）；命名空间导入会拖进地图解析与自定义图形，大到约 1.1 MB |
| 主包是否变大 | 没有：首页仍是 4 个 JS，`main` 165.27 KB gzip 未变；图表页 6 个 JS |

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

## 2026-11-19 · 瀑布流取舍

**依据存档**：[archive/2026-11-19-瀑布流取舍.md](archive/2026-11-19-瀑布流取舍.md)

### 新增

- **`docs-dev/archive/2026-11-19-瀑布流取舍.md`。** 记下「不做瀑布流组件」
  的结论、五个场景各自该用什么、以及将来翻案时要先看的代价清单。

### 修改

- **`AGENTS.md` §5 快照**：「待办」区新增瀑布流这条（已判定不做 + 翻案条件），
  并把两件更便宜的替代品（`.grid-flow` 预设、`useInfiniteScroll()`）
  记进「仍未落地」。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

### 这一轮定了什么

不做 `UiMasonry`。五个场景（商品列表 / 图片墙 / 卡片流 / 后台看板 /
设计案例展示）全部由现有资产覆盖 —— `.grid-products` / `.grid-auto` /
`.grid-news` / `.grid-12`，图片侧用 `.img-frame--1x1 / 3x2 / 4x3`
裁成统一比例。前提「图片可裁」已确认。

三条被识破的伪理由，写进存档避免下一轮重提：

- **「切换分类要平滑移动」反而是等高栅格更好做** —— `TransitionGroup` +
  `.xxx-move` 三行 CSS（`UiToast` 的 `.toast-move` 是现成先例）；
  瀑布流的位置是 JS 写进 `transform` 的，与 FLIP 抢同一个属性。
- **「无限加载」是布局无关需求** —— 该做成 composable 服务所有列表，
  不该塞进瀑布流。
- **「横着走的阅读顺序」是瀑布流自己要解决的问题**，不是它的价值。

### 没有出号的原因

纯文档改动（存档 + 内部日志 + 快照），使用方看到的东西没有任何变化，
按 `DEVELOPMENT.md` §7 落在「纯文档、纯措辞、纯检查脚本」那一行。

## 2026-11-23 · 演示岛双向对账与二维码页判定

**依据存档**：[archive/2026-11-23-演示岛双向对账与二维码页判定.md](archive/2026-11-23-演示岛双向对账与二维码页判定.md)

### 新增

- 演示岛注册的双向对账（`check-component-pages`）：`data-demo` 注册检查覆盖
  每一页手写 HTML；注册表反向对账，注册了却没人挂载的名字判失败。
  两个方向都做过故障注入验证。
- 本轮决定：二维码参考页不写，待办清单里「页面没落」一项关闭（依据同上存档）。

### 修改

- `DEVELOPMENT.md` §8（演示由组件产生）与 §10（检查机制）同步双向对账的现行描述。

### 删除

- `demos/index.ts` 里 8 个死注册：`card` / `upload` / `slider` / `card-select` /
  `multi-select` / `date-picker` / `calendar-keys` / `icon-sizes`，
  以及只剩注册行引用的 `DemoIconSizes` import。组件本体未动。

### 出号的原因

维护者判定出补丁号 v2.18.1：按 §7 纯检查脚本可不出号，出号是为了收束
基线 —— v2.18.0 之后悬着一个已推送的文档提交。发布包内容不变。

## 2026-11-23 · 区块栏目立项与两块试点

**依据存档**：[archive/2026-11-23-区块栏目立项与两块试点.md](archive/2026-11-23-区块栏目立项与两块试点.md)

**发布拆分**：本批按 §7 开发期豁免拆两个版本——v2.19.0（对既有资产的
修改与对齐，含 `.row--center` 语义变更的破坏点）先发，v3.0.0（区块
栏目）紧随。

### 新增

- **行的对齐补成一套两个轴**（`layout.css`），命名规则统一：主轴（水平）
  修饰不加前缀，交叉轴（垂直）带 `v-`；不写类 = 从左排、从顶排。
  - 水平：`.row--center`（居中）、`.row--end`（靠右，操作行固定写法）；
  - 垂直：`.row--v-center`（居中）、`.row--v-end`（靠底）—— 旧名
    `.row--center` 只管垂直、且没有靠底档的缺口就此关闭。
- `.divider`（`<hr>` 分割线）：页面级装配里给字段分组之间做轻分隔。
- 「布局」页 ⑤ 节整体重写：对齐类一览表 + 水平/垂直三档演示 + 分隔线
  演示，全部配可复制代码；类名速查全部转「有演示」。
- 方向立项：一级导航「区块」—— 装配层参考实现（真组件演示 + 完整可复制
  代码），不进发布包。命名按模式不按业务；准入判据四条；五段契约须接进
  检查。试点「表单页 · 新增/编辑」与「登录 / 注册」两块先行，跑通后放量。
- 试点两块落地：`docs/block-form.html` 与 `docs/block-login.html`（五段结构）、
  演示 SFC `DemoBlockForm.vue` / `DemoBlockLogin.vue`（无 variant，注册名
  `block-form` / `block-login`）、舞台样式 `docs/demo/blocks.css`。
  导航三处接线（PAGES / NAV_LINKS / GROUPS）。
- 栏目总览页 `docs/blocks.html`（区块组第一项）：这一栏放什么（与组件 /
  图表的三层分工表）、三步用法、五段导览、边界。两块页面的 ② 段去重 ——
  概念归总览拥有，页面只留本块接缝与链接。75 个构建页 / 21 个导航项。
- 契约检查 `scripts/check-blocks.mjs`（接进 `npm run check`）：五段齐全、
  `data-block-source` 指向真实 SFC、页面代码块与演示源码逐字符同源
  （导入行 `@/vue` ↔ `ui-standards` 归一后比对）。区块页同时加进
  `check-component-pages` 的教学页清单（演示必须紧跟代码块）。

### 修改

- **⚠️ 破坏性：`.row--center` 的语义由垂直居中改为水平居中**（原垂直
  居中行为移到 `.row--v-center`）。命名依据：row 的主轴是水平，
  主轴修饰不加前缀、交叉轴带 `v-`；旧语义在水平/垂直之间制造了
  「同名不同轴」。使用过 `.row--center` 做垂直居中的项目需改用
  `.row--v-center`。按 `DEVELOPMENT.md` §7 这属破坏性变更，收尾
  发版应出主版本。
- **修复软导航截断布局页**：换页逻辑只换第一个 `.container`，而
  `layout.html` 有多个顶层区块（通栏舞台 + 独立 section），侧栏点进
  去只剩第一节。改为换入 / 移除全部顶层内容块；`check:overflow`
  软导航探针补「多顶层区块页」双向覆盖（h2 全量对账 + 无残留）。
- 「表单页」装配：整页平铺不套卡片、组间 `.divider` 分割；两个开关
  成一行（`.row`）、操作行靠右（`.row--end`）；装配排版取向（一屏
  密度优先、操作靠右、分割线分组）写进 `DEVELOPMENT.md` §4 区块页
  小节，适用所有后续页面。新记组件缺口：UiField 无标签与控件同行
  的形态（进待办）。
- `DEVELOPMENT.md` §4 新增「区块页（装配层）」小节（定位、模式命名、
  五段契约、无 variant、同源机制、分工边界），§10 检查清单加
  `check-blocks` 一行。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

## 2026-11-24 · 字段横排形态与短值控件宽度

**依据存档**：[archive/2026-11-24-字段横排形态与短值控件宽度.md](archive/2026-11-24-字段横排形态与短值控件宽度.md)

### 新增

- 字段横排形态：容器级预设 `fields--h`（`components.css`，仅 ≥768 生效，
  窄屏自动回竖排）——带标签字段统一「标签列 + 控件列」，列宽令牌
  `--field-label-w`（默认 96px），标签右对齐、超宽换行，hint/error
  落控件列。一套 CSS 覆盖全部字段组件与 `UiField` 自绘。
  标签以控件行中心垂直居中（首行光学居中，多字换行向上下展开，
  `min-height: 0` 保证不参与行高计算——hint 贴合的结构防回归）；
  错误/帮助自动落控件列后续行。
- 「表单页」装配整表横排；发布设置一行三件（日期字段 264px 定宽 +
  两开关）；短值控件不全宽、装配层页头用
  `fluid` 进入排版取向。
- 字段组件页 ② 节补「横排形态」小节与两个演示岛（多字标签换行 /
  同行两字段其一多字看垂直对齐），⑤ 边界补容器预设的边界与
  高控件（textarea）标签趋近顶对齐的例外。
- page-head.md 的 fluid 小节补页面级装配指引（与字段、面包屑等
  平铺混排一律用 fluid，页头与内容共享左缘）。

### 修改

- 区块两块装配升级：整表横排、发布设置一行三件、页头 fluid 左缘
  对齐（实测页头/字段/组标题左缘三处偏差全 0）；演示代码注释全面
  面向使用者重写（清除文档站机制、维护者视角与失效引用三类内容）。
- 总览项改名：侧栏项「区块」→「总览」（原与分组同名），页面
  标题与 h1 改「区块总览」。
- 排版取向成文进 `DEVELOPMENT.md` §4 区块页小节：横排用容器预设、
  短值控件不全宽、装配层页头用 fluid、操作按钮靠右、组间分割线。
- 待办清单：UiField 横排缺口一项关闭（转正为本次实现）。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

## 2026-11-25 · 登录块改版与UiInput密码可见切换

**依据存档**：[archive/2026-11-25-登录块改版与UiInput密码可见切换.md](archive/2026-11-25-登录块改版与UiInput密码可见切换.md)

### 新增

- UiInput 新增 `passwordToggle` 属性（opt-in）：`type="password"` 时右侧
  眼睛按钮，明文 / 密文切换，`aria-label` + `aria-pressed` 随状态更新；
  i18n 新增 `input.showPassword` / `input.hidePassword`；右侧空间裁定
  扩展为「清除 = 眼睛 > 单位」。组件页 input.md ① ③ ⑤ ⑥ 段同步，
  新演示岛 `input-password`（DemoInput 变体 + 注册）。
- 登录块验证码行进装配：UiField 自绘（输入 + 占位图 + 刷新成组），
  图像与「验证码错误」判定标注为后端接缝；输入框 `flex: 1 1 100px`
  响应式折行（窄屏组走第二行）。推翻 ⑤ 段「验证码不在装配内」边界，
  边界段改为服务端职责的分层表述（前端生成前端校验不构成防护）。
- 补登录失败的演示分支：密码填 error → 「账号或密码错误」（密码标错 +
  Toast），触发改在用户接接口时整体替换的 setTimeout 里，不新增接缝。
  至此错误路径三条齐：留空验证（原生 required + 集中验证）、验证码
  错误、登录失败。
- 版本落定：本日两批（登录块改版 + 密码切换、UiTable 行选择）合并出
  **v3.1.1**（维护者指示：UiDataTable 与列表页留 3.2.x）。存档「版本」节
  里预计的 3.2.0 以本条为准。

### 修改

- **修 UiInput 既有缺陷**：wrap 内输入框无条件吃 40px 左内边距（给 prefix
  图标让位的），右侧按钮（清除 / 眼睛）并不需要它——清除单独用时文字
  凭空缩进，与无装饰输入框并排时两边内边距不一致（登录卡实测显形）。
  改为 `.input-wrap:has(.input-wrap__icon) .input` 按需让位。
- 登录块：密码字段启用 `password-toggle`；底部链接降辅助字号（`--fs-ui`）；
  字段保持竖排（横排 `fields--h` 先加后撤，判定见存档否决表）。
- 登录舞台 `.blockdemo__auth` 固定 `height: 480px` 改 `min-height` +
  `align-content: center`（实测卡片 526–554px，固定舞台全视口溢出
  46–74px）；`.login-page` 列轨显式 `minmax(0, 1fr)`（修 place-items:
  center 的 auto 轨收缩隐患）。
- block-login 页 ② ③ ④ ⑤ 段与 lead 同步改写（四处接缝、组成表、
  Tab 顺序、边界），页面代码块由 SFC 重新生成（check-blocks 同源）。
- 全篇文字按使用方标准过筛：删「现成组件没有这一形态」等选型理由、
  「真组件渲染」（交付形态概念归总览页）、撞库论证括注与 aria 属性名
  罗列；「验证码不构成防护」压成规则句保留（使用方的注意项，不是
  维护者的论证）。

### 删除

- 登录卡 `fields--h`（本轮中途撤回：窄卡竖排更合理，「表单页」区块已
  承担横排演示）；「密码可见切换不在装配内」边界条随能力落地删除。

## 2026-11-25 · UiTable行选择与列表页立项

**依据存档**：[archive/2026-11-25-UiTable行选择与列表页立项.md](archive/2026-11-25-UiTable行选择与列表页立项.md)

### 新增

- **UiTable 边界重画并收编行选择**（维护者提出、讨论成立）：新增部件
  UiTableCheck（表头 all 全选/半选 + 行内 value 勾选，登记 MERGED_INTO
  共用 table 页），UiTable 新增 selected-keys（受控）/ default-selected-keys
  （非受控）与 update:selectedKeys 事件，受控判据照 UiCollapse。键由部件
  挂载/卸载登记进上下文，全选与半选只统计已渲染的行；键值不随翻页丢失。
  勾选框复用 .choice 视觉类，读屏文案走 i18n（table.selectAll /
  table.selectRow）。table.md ①③④⑤⑥ 同步（新形态演示岛 table-select、
  属性与事件表、边界重画、键盘说明）。测试 +7（20/20）。
- **列表页区块立项（未实现，下一轮做）**：主形态与三条裁定见存档——
  行选择与批量工具条进装配（工具条由装配层拼）、筛选走表单式、
  服务端失败用演示暗号（搜索填 fail）。放量顺序：列表页 → 详情页 →
  后台外壳（先厘清与文档站自身外壳关系）→ Hero（先厘清与
  DemoLanding 关系）；仪表盘维持悬置。

### 修改

- 组件页 table.md 的「不做数据表格」边界句式重画：行选择移出否定清单
  并注明收编理由；行展开、列显隐等维持不做，TanStack 指引保留。

### 删除

- 
## 2026-11-25 · UiDataTable 数据表立项与落地

**依据存档**：[archive/2026-11-25-UiDataTable数据表立项.md](archive/2026-11-25-UiDataTable数据表立项.md)

### 新增

- **新组件 UiDataTable（数据驱动表格）**：columns + data 进，结构 /
  无障碍标签 / 行选择 / 客户端排序 / 客户端分页 / 空态由组件生成；
  异形格走作用域插槽 cell-<key>。与 UiTable（插槽壳，文档表）并存。
  行选择状态机抽取为 useTableSelection 组合式，两个表格组件共用。
  测试 +12（data-table.spec）。组件页 data-table.md 六段齐全，归
  「数据展示」分类；演示岛 data-table-basic / sort / select。
- 补 UiTableCheck 半选态的视觉样式（indeterminate 时实心底 + 横杠，
  与树勾选 ck--mixed 同形）——属性此前已设但没有对应视觉，实测发现。

### 修改

- 表格边界线重画：「客户端数据流水线收编（行选择 / 客户端排序 /
  客户端分页）；服务端协作与重数据需求（虚拟滚动 / 分组 / 树表 /
  列显隐 / 列拖拽重排 / 行展开）不做，仍指 TanStack」。列过滤与
  列拖拽重排被明确否决（论证见存档）。
- UiTable 的行选择状态实现迁移到共享组合式（行为不变，测试 20/20）。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。
## 2026-11-25 · UiDataTable 分页脚两处修正（自造缺陷，不出号）

**依据存档**：[archive/2026-11-25-UiDataTable数据表立项.md](archive/2026-11-25-UiDataTable数据表立项.md)

### 修复

- **换每页条数不生效且选择器漂移。** 切片条数直接读 prop，内置选择器
  只发事件不落状态——使用者换成 5 条/页后行数纹丝不动，选择器显示
  却漂成 5。改为内部状态（初值取 prop，prop 变化时同步），选择器一改
  立即生效；v-model:page-size 仍然可用。
- **单页时分页脚连同条数选择器一起消失。** UiPagination 新增 always
  属性（默认行为不变：单页自动隐藏）；UiDataTable 内嵌时传 always
  ——每页条数选择器必须始终可达，否则切到大页后回不去。
- 分页脚居右（与「操作按钮靠右」同理：右手鼠标是多数，缩短移动距离）。
  测试 +2（换条数立即生效、单页分页脚仍在）。
## 2026-11-26 · v3.2.0 发版（UiDataTable 与文档补全）

**依据存档**：[archive/2026-11-25-UiDataTable数据表立项.md](archive/2026-11-25-UiDataTable数据表立项.md)

### 新增

- DEVELOPMENT.md §7 补维护者版本指令与 a.b.c 数位的对应约定
  （升大版本 = a+1 / 次版本 = b+1 / 小版本 = c+1；出号仍按内容表）。
- 组件页 data-table.md ② 补「表头来自接口（动态列）」：columns 格式
  约定表（key/label 必需，align/sortable 可选）、直接赋值与字段映射
  两种接法、插槽名随 key 拼接；① 排序节把「排序由组件完成、
  sort-change 只是通知」说透，演示代码合并为一段完整可复制代码；
  ⑤ 补「sortable 只排当前给到的 data」与「卡片模式下不排序」。
## 2026-11-26 · 列表页区块落地

**依据存档**：[archive/2026-11-25-UiTable行选择与列表页立项.md](archive/2026-11-25-UiTable行选择与列表页立项.md)、[archive/2026-11-25-UiDataTable数据表立项.md](archive/2026-11-25-UiDataTable数据表立项.md)

### 新增

- 区块栏目第三块「**列表页**」（block-list.html + DemoBlockList.vue）：
  PageHead(fluid) + 筛选区（表单式：搜索 + 状态胶囊 + 查询/重置）+
  UiDataTable（选择列 + 日期排序 + 内置分页）+ 批量工具条
  （勾选后出现，btn--danger 批量删除）+ 三态（Skeleton / 内置空态 /
  查询失败暗号：搜索填 fail）。check-blocks 升至三页。
- 注册三处同步：vite PAGES、site.ts 侧栏（列表页 / list 图标）、
  DocsSidebar GROUPS；blocks.css 新增宽幅舞台 blockdemo__list
  （只留纵向呼吸——文档列 736 扣双层内边距会把表格压到 640 卡片化
  阈值上，桌面演示意外卡片化，实测踩过）。
- table.md 行选择节补「卡片模式全选」的 #foot 逃生门（tfoot 卡片化
  下可见，组件测试锁接线）。- 筛选区按维护者复核定稿：状态筛选改用 UiSegmented（分段按钮组，
  含「全部」档；胶囊形态被否——三态单选按钮组更有控件感，胶囊保留给
  密集多选场景）；筛选区收进 UiCollapse（默认展开，收起时已填条件
  保留）；fields--h 用于筛选区（标签与控件同行），关键词字段限宽
  352px（fields--h 下 = 标签列 + 间距 + 控件约 240）。

## 2026-11-27 · 详情页区块立项与三态演示装置

**依据存档**：[archive/2026-11-27-详情页区块立项与三态演示装置.md](archive/2026-11-27-详情页区块立项与三态演示装置.md)

### 新增

- 区块栏目第四块「详情页」（block-detail.html 五段齐全，check-blocks 升至四页）：
  面包屑 + PageHead(fluid) 页头（单号与状态胶囊进 meta）+ 8:4 两栏
  （UiDescList 语义分组信息区 + UiTimeline 流转记录侧栏，窄屏折纵排）+
  状态驱动操作区（仅待审渲染；通过直接执行，驳回走 UiModal、意见必填）+
  三态（挂载 800ms 段落骨架 / 失败与无此单整页替换 UiEmpty）。演示数据与
  列表页成对：A-1025 待审单展开，审批在本地演示数据上完成。
- **采购明细账单式全宽表格**（同轮补充定案）：行项目是同构数据，DescList
  形状不对——改 UiTable 文档表（无排序 / 分页 / 勾选，数据表是重装备，
  选型边界见表格组件页），横跨两栏保住账单形式（主栏 475px 会触发 640
  卡片化阈值）；合计行走 tfoot，金额列 `.num`，单元格带 data-label 供
  卡片化当列名；合计与明细行数字对得上（1850+480+70=2400）。
- **时间线节点升级**：审批人与意见进节点（author / desc，TimelineItem
  既有字段首版空着）；待审节点没人签字不写 author；独立意见块被否
  （同一份数据渲染两遍）。
- **附件区**：只读清单（文件名可点下载 + 大小弱化），演示里下载是占位
  toast；「详情页的附件查看」与「表单页的附件上传」是两种形态。
- **发布类新增 `.num`**（layout.css）：等宽数字 + 右对齐，账单 / 明细表
  金额列固定写法；放 layout.css 不放 utilities.css（后者立宪只收行为）；
  只管字形与对齐，字重与颜色由 tfoot 样式负责。
- **卡片化合计行实测补记**：390px 视口实测发现合计行 td 写
  `data-label="合计"` 会在卡片里与 th 的「合计（含税）」语义重复——
  修法是合计行 td 不写 data-label（`[data-label]::before` 有属性才渲染，
  桌面形态不受影响）。行项目的 td 照写 data-label，卡片化时当列名。
- 三态演示装置：页头下「演示视角」分段按钮组（正常 / 加载失败 / 无此单），
  注释明示复制时删除——详情页无天然输入框，列表页「搜索填 fail」暗号无处挂。
- 注册五处：check-blocks BLOCK_PAGES、vite PAGES、site.ts 侧栏
  （详情页 / id 图标——list-detail 不在站点精选图标集，会静默不画，检查
  逮住后改）、DocsSidebar 分组、demos/index.ts；blocks.css 新增
  blockdemo__detail（同列表舞台，只留纵向呼吸）。

### 修改

- 列表演示「详情」链接 toast 文案改为「详情装配见区块 · 详情页」，
  block-list.html 代码块同步重新生成；⑤ 边界补成对指引。两演示互不导航
  （软导航真跳转被否：演示代码混入文档站机制，复制即死链）。

### 删除

-

## 2026-11-27 · 演示叙事统一审批后台宇宙

**依据存档**：[archive/2026-11-27-演示叙事统一审批后台宇宙.md](archive/2026-11-27-演示叙事统一审批后台宇宙.md)

### 新增

- **故事圣经进存档**：宇宙规则四条（后台类共享 / 事实不共享机制 /
  业务只进演示数据 / 时间戳写死）、人物池（李冉、陈晓、王冕、赵一鸣、
  周雨、吴桐；审批人王总监）、主线对象 A-1025 全套事实、其余演示单据
  清单、发布路线图（3.x.x 完成区块 → git 发布 → 4.x.x 按反馈升级）。
  后续块立项先读它；跨块一致性靠圣经 + 走查，检查兜不住（明说）。
- **表单页重述为「设备采购申请单」**：控件映射零覆盖损失（标题→申请
  标题、频道→采购类型、作者→申请人宇宙人物池、标签多选→配套需求、
  正文→申请事由、定时发布→期望到货、置顶/评论→加急/无需比价、验证
  模式原样、成功 toast「已进入审批队列」）；**新增 UiUpload 附件组**
  （报价单/比价表，size="sm"，@select toast 占位），与详情页附件
  只读清单首尾呼应。
- **列表页新增 A-1030**（陈晓 · 设备采购 · 待审 · 11-25），暗示
  「刚有人交了新申请」；列表保持多品类混排。
- 详情页 ② 段成对指引扩成三块宇宙一句话。

### 修改

- 表单页 / 列表页页面代码块随演示 SFC 重新生成（check-blocks 同源）。
- 动态明细行编辑判缓收窄为**推迟到 4.x.x**（发布后按使用反馈）；
  登录页标题轻搭被否；跨页联动不做（均见存档否决表）。

### 删除

-

## 2026-11-27 · 后台外壳立项与壳页装配

**依据存档**：[archive/2026-11-27-后台外壳立项与壳页装配.md](archive/2026-11-27-后台外壳立项与壳页装配.md)

### 新增

- 区块栏目第五块「后台外壳」（block-shell.html 五段齐全，check-blocks 升至五页）：
  UiSideNav 侧栏（品牌区 + 树形菜单 + 形态切换）+ 装配层侧栏状态机
  （matchMedia 视口断点 1024/640：宽屏展开 → 中屏图标栏 → 窄屏遮罩抽屉）
  + 内容切换（activeId + 条件渲染：工作台 / 审批列表简版 UiDataTable /
  设置占位页）+ UiBackToTop（侧栏 sticky + 整页滚动所以可用——组件
  监听 window）。内容页是审批宇宙的页面：工作台待办 3 件
  （A-1025/A-1029/A-1030）与列表数据对得上；完整装配 ② 段指路各块，
  不重复第二份。
- 前置厘清落档：文档站外壳（多 createApp 实例 + 模块级状态）与区块
  外壳（单根应用 props/events）是两种架构，不重复——UiSideNav 注释
  与 shell-state.ts 头注释早已划界。
- 实现修正记录：组件 hidden 态是「0 宽 + inert」，抽屉不用它——
  抽屉走装配层 CSS（fixed 滑入 + 遮罩 + Esc 关闭），与文档站自身抽屉
  同一做法；组件只用 full/mini 两态。把手按钮在侧栏之外（组件规定的
  使用方职责）；窄屏断点三档由 matchMedia 驱动，跨断点覆盖手动切换。

### 修改

- **高度链配方成文**（DEVELOPMENT §11 新增「高度链（壳类装配）」小节）：
  本轮三次翻车的装配知识收进参考文档——挂载层补高度、grid/flex 子项
  禁写 height:100%（auto 行循环引用）、滚动区 min-height:0 及其
  window 级悬浮件代价。外壳块的防御性冗余 `:deep(.side-nav)` 随之
  删除（组件高度契约 `.side-nav` 根本就带，无需替它操心）。
- **页脚考察结论**：UiSiteFooter 是站点页脚（container 限宽 + 链接栏），
  壳内一行页脚是装配层的（硬套会教错人）；边界段写明。
- **UiSideNav 抽屉形态收编立项（排组件线，随快照待办）**：抽屉机制
  （媒体查询 + fixed + transform + 遮罩 + Esc）在文档站 DocsSidebar 与
  外壳块已各写一遍——抄两遍判据成立。组件 API 变更走组件流程独立
  立项，v3.5.0 的外壳块保留装配层实现并在 ⑤ 边界说明。

### 修改

- **发布类新增 `.group-label`（组名一行小标）**：「抄两遍」判据首次由自家
  仓库触发——表单块 `.purchase-form__group` 与详情块 `.detail-page__group`
  逐字重复，升为发布类统一为 `.group-label`；两块改引用、scoped 规则
  删除、页面代码块重生成。定义在 layout.css（.num 之后的「装配排版」位）。
- **视觉完整度返工（维护者看过渲染推翻两拍板，详见存档同轮补充）**：
  侧栏全高 + 壳定高（舞台 640px，复制方 100dvh）+ 内容区独立滚动；
  新增顶栏（把手 + 当前页名 + 语言下拉 + UiBrandPicker + UiDarkModeToggle，
  三件全是包内组件）；新增页脚；内容区内边距；工作台与设置页用
  UiCard 分组，设置页实体化（两个 UiSwitch 偏好开关）。
- **UiBackToTop 出局**（壳定高内容滚下监听 window 失效；取舍降格为
  ⑤ 边界说明）；UiCard / UiSwitch / UiBrandPicker / UiDarkModeToggle
  进资产清单。
- 注册五处（check-blocks / vite PAGES / site.ts 后台外壳 layout-sidebar
  图标 / DocsSidebar / demos/index.ts）；blocks.css 舞台改为固定高度
  640px（壳是定高滚动形态，没有高度不成立）。

### 删除

-

## 2026-11-27 · UiSideNav抽屉形态收编

**依据存档**：[archive/2026-11-27-UiSideNav抽屉形态收编.md](archive/2026-11-27-UiSideNav抽屉形态收编.md)

### 新增

- **UiSideNav 抽屉形态（组件能力，非破坏）**：`drawer`（fixed 挂载、
  off-canvas，使用方断点驱动）+ `drawerOpen`（`v-model:drawer-open`，
  滑入状态）。组件内接管：遮罩 Teleport 到 body（`sideNav.closeNav`
  新 i18n 键）、`Esc` 关闭、滑入时焦点进导航 + `Tab` 圈闭、关闭还原
  焦点、抽屉里点导航项顺手收抽屉（`navigate` 照发）。抽屉态恒以
  full 形态渲染。`side-nav.spec.ts` 新增七用例。
- 组件页（side-nav.md）：② 窄屏抽屉用法段、③ 属性 +2、④ 事件 +1、
  ⑤ 边界三条（drawer ≠ hidden、遮罩 Teleport 理由、模态表面与把手
  职责）、⑥ 抽屉键盘行为。
- 「后台外壳」区块改用组件抽屉态与 responsive 状态机：装配层的媒体查询 / fixed /
  transform / 遮罩 / Esc 全删（约 35 行 → 组件属性两行），代码块
  重生成、五页同源过。

### 修改

- **同轮补充 · responsive 内建状态机**：`responsive` 属性（默认 false）——
  ≥1024 full / 640–1023 mini / <640 drawer 自动切换，`mode` 由组件管理
  （update:mode 通知，初值也发）、跨出抽屉档顺手收抽屉（仅开着才发）。
  断点为组件常量 1024/640（取外壳参考实现）；覆盖属性不预建。
  外壳块 matchMedia 状态机整段删除（约 25 行），只剩把手与内容切换。
  测试替身陷阱入档：stub 的 matches 写静态属性会在 mount 时定格，
  必须写 getter（实测表现为「fire 后档位不变」）。
- **实测补记 · 关闭态遮罩拦截整页点击（维护者真机抓到）**：遮罩
  `opacity: 0` 只是看不见，fixed 全屏的它仍把页内导航与演示按钮全拦了
  （自动化测试用 JS click 绕过命中测试，没抓到）。修法：关闭态
  `pointer-events: none`、打开态恢复 `auto`。真机复测：关闭态页内
  导航可点、打开态拦截、关闭恢复。
- **实测补记 · responsive 态遮罩未渲染（维护者真机抓到）**：遮罩的
  渲染条件写成了手动档属性（`v-if="drawer"`），responsive 状态机的
  drawer 档滑入后**没有遮罩**——空白区域点击关不掉抽屉。修法：渲染
  条件改 `isDrawerForm`（手动档与 responsive 档共用）；测试补 responsive
  态遮罩断言。真机复测：滑入有遮罩、空白点击关闭。
- 双属性设计（`drawer` 形态 + `drawerOpen` 开合）的理由：transform
  过渡要求组件在开合间保持 fixed 挂载，单属性「关=回文档流」会让滑入
  动画变瞬移（完整论证见存档否掉表）。

### 删除

- 外壳块的装配层抽屉实现（媒体查询 fixed / transform / 遮罩样式 /
  Esc 监听——收编的直接收益）。

## 2026-11-28 · 布局页壳高度教学与配方类缓判

**依据存档**：[archive/2026-11-28-布局页壳高度教学与配方类缓判.md](archive/2026-11-28-布局页壳高度教学与配方类缓判.md)

### 新增

- 「布局」页新增第 09 节「做后台壳：高度与滚动」（用户向教学）：
  高度链三条配方以说人话形态教给使用方（每层补高度 / 容器里子项禁
  写 height:100% / 滚动层必须允许被压缩），并把「壳定高下 window 级
  悬浮件失效」的代价说在前头；完整成品指向「区块 · 后台外壳」。
  原「09 垂直节奏」顺延为 10，页 lead 补主题列举。

### 修改

- **措辞修正补丁（v3.7.1，维护者裁定出号）**：09 节类名补点
  （`.h-full`）、配方第 2 条统一用类名表述。撞上「tag 后无提交」
  规矩，出补丁号消掉 describe 落后。
- **配方类缓判 + 壳三件套否（判据入档）**：`.split`（固定轨+流体
  分栏）与 `.fill`（吃剩余高度的滚动层）维持不收编——全仓库只有
  外壳块一个消费者，抄一遍不够格；触发条件 = 第二个真实消费者出现。
  「壳三件套」组件路线否（与 stack/row/grid-12 并存 = 第二套布局
  心智；真收编时三件套包含配方类，先做配方类堵路）。原则表述落档：
  框架提供有语义的组合单元，不提供无语义的视觉参数；结构机制收编
  同走抄两遍判据，优先做成组件行为而非原子工具类。

### 删除

-

## 2026-11-28 · Hero区块立项与官网首屏装配

**依据存档**：[archive/2026-11-28-Hero区块立项与官网首屏装配.md](archive/2026-11-28-Hero区块立项与官网首屏装配.md)

### 新增

- 区块栏目第六块「官网首屏」（`docs/block-hero.html` + `DemoBlockHero.vue`
  + 舞台类 `.blockdemo__hero`）：深色 hero + overlay 玻璃页头（反白青鸾
  logo）+ 左文案右**截图轮播**（UiCarousel 默认形态，四屏文档站截图
  16:10 定高，静态 import 进构建）+ CTA 组，分列用发布类栅格
  （`grid-12` + `g-12 g-lg-6`）。演示品牌「青鸾」= 本库自有品牌
  （维护者裁定，推翻「宣传本库自身」否决项；文案同步改框架话术）。
  前置厘清结论：DemoLanding 是装后验证条不是 hero，「降级为首页演示
  的代码块化」证伪。准入四条逐条过，P0 最后一块落地，3.x.x 区块整体
  收尾。注册面六处：check-blocks / vite PAGES / site.ts / DocsSidebar /
  demos/index.ts / blocks.css。
- 文档站侧栏品牌区换青鸾 logo（`#brand` 插槽，深浅两版 img 随主题
  切换）；段内圈数字引用新类 `sec-ref` 回正到导语档（`.mono` 小字号
  下圈数字不可读），六个区块页统一换用。
- **UiCarousel 新增 `controls-tone` 属性**（维护者提出）：控件明暗档
  `auto | light | dark`，默认 auto（继承容器文字，零破坏）；箭头改纯
  图标后颜色继承在「图与容器明暗相反」时失效，此属性补上选择权。
  亮暗混杂不做逐张自适应（维护者裁定）。配套：tone 演示岛（深图配
  light）、属性表与边界条、spec 断言；hero 演示浅色截图配 `dark`
  成为真实用例。
- **UiCarousel 新增 `arrow-position` 属性**（维护者确认的语义化封装）：
  按钮在画面外（outside，默认，两侧槽不遮内容）或画面内（inside，
  贴图内缘窄容器内容最大化）。实现 = 档位类 + gutter 变量预设
  （inside 即收槽），价值在意图语义化与文档可发现性——此前 hero
  用变量覆盖表达同一意图。inside 与 controls-tone 强耦合（压图后
  auto 档可能与图明暗相反），文档写明配对建议与遮挡警告（组件注释
  里「按钮挡标题重叠 20px」的实测理由同步进边界段）。tone 岛一岛
  两属性完整演示；hero 删变量覆盖改用属性，列比 6:6 不动。
- **check:overflow 补两条区块验证断言**（纯检查脚本，不出号）：
  ① 演示岛空壳断言——挂载点存在但组件未挂出内容即失败（组件解析
  失败渲染空壳此前零拦截，静态对账测不出），慢加载给 800ms 二次
  确认防图表页误报；② 区块舞台撑破断言——`block-*.html` 页
  `.blockdemo` 内静态流内容超出舞台底缘即失败（浮层伸出是设计，
  absolute/fixed 豁免——表单页日历面板照常）。80 页 × 16 档
  验证通过，无假阳性。待办 #19 / #20 就此清账。
- **serve.cjs 监听局域网**：启动时打印手机可访问的地址——轮播
  触摸滑动的真机验证条件就绪（待维护者真机划一次确认，待办 #17）。
- **真机反馈：宽表格窄容器压扁，已修（v3.8.1）**。维护者真机
  （390px 手机）发现组件页属性表「说明」列一字宽竖排。根因两层：
  ① ≥10 行的表卡片化闸门关闭、退回横滚，但中文长文本列可逐字
  换行，表格总宽恒等于容器宽，横滚永不触发——修法：这类表保底
  `min-width: 640px`（卡片化阈值）在 tablewrap 内真正横滑，
  选择器用元素级 `table:has(...)`（手写裸表同样兜住）；
  ② 组件页生成器对 ≥10 行属性表输出裸 `<table>`（省卡片类的
  同时丢了 `.table` 基座钩子）——生成器改为恒带 `.table`。
  390 档截图与全量视口回归（1280 组合）验证通过。§7 的
  「不出号 ≠ 可以提交」盲区由同轮失误暴露并补明。
- **真机反馈二：卡片模式单元格 flex 布局缺陷（v3.8.2）**。维护者
  手机反馈「区块页组成表还是 100% 宽、高度很高」——排查揭出
  两层：① 全站 14 个手写页的表格是裸 <table>（无 .table
  .table--cards 类），窄屏卡片化体系对它们完全不生效——批量
  脚本补类 + 按 thead 列名补 data-label；② 卡片模式单元格用
  display:flex 排「标签：值」，inline 内容（span/b/文本段）被
  拆成独立 flex item 且 nowrap，长值压缩到一字一行竖排——
  改流式布局（标签为 inline 伪元素随文本折行）。**连带发现
  历史脚本叠加损坏**：dark/form/icons/images/typography 5 张表
  有 thead+tbody 双份重复（历史批量脚本 replace 叠加的产物），
  重建脚本统一去重补齐。检查器（check-tables）的报错行号在
  chunk 横跨时错位，靠全站结构扫描脚本定位。

### 修改

- 类名索引重新生成（新增 `.blockdemo__hero` / `.sec-ref`）。
- `docs/serve.cjs` 预览脚本修根：ROOT 从仓库根改指 `dist-docs`——
  产物搬进子目录后该脚本一直回源码（.ts 入口浏览器执行不了，
  外壳与演示岛全空），本地预览因此一直不可用。与本轮改动一起提交。
- **顺带修复两条既有检查失败**（stash 验证基线 v3.7.1 即失败，非本轮引入）：
  ① `DemoBlockShell` 320px 档横向溢出 18px——crumb 允许收缩（省略号）+
  ≤359.98px 藏语言下拉，SFC 改后 block-shell.html 代码块重新生成（同源
  检查通过）；② `check-overflow.mjs` 软导航断言 `h2Count: 9` → `10`——
  v3.7.0 布局页新增壳高度教学节后 h2 数变了，期望值没跟着更新（上一轮
  「check:all 全绿」声明不实：溢出探针的退出码被调用管道的 tail 吞掉，
  check:contrast 根本没跑到。本轮已用重定向取退出码的方式复核）。
- `DemoBlockHero` 按视口回归结果收窄：导航 4 项 → 3 项（单行式页头
  ≤6 项的舒服区间，极窄档放不下 4 项）、≤480px 藏登录链接。
  **对比度检查报的 4 处「图上压字失败」真凶是窄档文字叠文字**：
  390 档 nav（min-width:0 可收缩）容器被压到 65px，内容
  overflow:visible 画出容器与「登录」白字叠加——探针藏「定价」取
  纯背景时「登录」白笔画留在背景里，解出对比度 1.0。check:overflow
  抓不到（无横向溢出），对比度像素采样反而照了出来。三轮排查
  （光斑、页头元素两轮误判）与复现脚本定位法记入存档同轮补充。
  光斑中心同时下移避让页头横带（压进亮心会把 p10 拉到 1.9）。

### 删除

-

## 2026-12-01 · Toast多容器渲染修复

**依据存档**：[archive/2026-12-01-Toast多容器渲染修复.md](archive/2026-12-01-Toast多容器渲染修复.md)

### 新增

- `useToast.ts` 内部容器注册表（`useToastContainer()`，不进公开
  API）：多个 `<UiToast>` 并存时只有**最早挂载且仍在**的容器渲染
  队列，卸载交棒；最后一个容器卸载时队列与定时器一起清空。
  SSR（无 `document`）不参与竞选，渲染行为与之前一致。
- `toast.spec.ts` 多容器一组 4 用例：只渲染一份 / 卸载交棒 /
  非渲染者卸载无影响 / 末容器卸载清空。此前每个用例只挂一个
  容器，事故场景（一页 4 岛 4 容器，点一次出 3 条）测不出来。

### 修改

- `UiToast.vue`：Teleport 整体按「是否当前渲染者」挂载，非渲染者
  连空的 `.toast-region` 都不留（空区域会让读屏多出一个同名
  region）；组件头注释的「不要每个页面各放一个」改写为新规则。
- `docs-dev/components/toast.md`：⑤ 边界「容器只能放一个」等
  三条改写为新语义；② 清空段的「页面卸载时也该调它」改为
  「末容器卸载自动清空，运行中中途清才需要调」。
- `DemoToast.vue`：删除 `onBeforeUnmount(() => toast.clear())`
  绕法（被自动清空吸收）与事故记录注释；补全四个变体的清单
  （原来写着「两个变体」，clear / pause 是后来加的没跟上）。
- 区块演示（DemoBlock*）的手动 clear 与单容器用法**不动**：
  它们本来就是正确姿势，且受 check-blocks 逐字符比对约束。
- 同轮销账：**UiCarousel 触摸滑动真机验证完成**（待办 17，
  维护者手机划过确认无问题，无新决策）。

### 删除

-

## 2026-12-01 · 文档站外壳迁移抽屉态与responsive一致性修复

**依据存档**：[archive/2026-12-01-文档站外壳迁移抽屉态与responsive一致性修复.md](archive/2026-12-01-文档站外壳迁移抽屉态与responsive一致性修复.md)

### 新增

- `UiSideNav` responsive 态下宽档的形态切换真正生效：组件把
  full ↔ mini 写回自己的状态机（此前只 emit、组件不消费，点了等于
  没点）。语义：断点决定档位，宽档内展开/收窄是用户偏好；断点跨越
  时回到断点档，偏好让位。抽屉形态下该按钮不再渲染。
- `side-nav.spec.ts` 补 3 个 responsive 一致性用例：mini 档分组标题
  不渲染 / 形态按钮写回状态机 / 抽屉档无按钮。此前只断言类名与事件，
  测不出渲染分叉。
- 文档站抽屉把手进工具条（只在抽屉档渲染），替代原「展开导航」
  按钮；跨实例开合走 `shell-state.ts` 的模块级 `drawerOpen` 影子状态。

### 修改

- **`UiSideNav` responsive 一致性修复（v3.6.0 自带缺陷）**：模板与
  交互判档从 `props.mode` 改为 `effectiveMode`（分组标题、节点形态、
  mini 判定、按钮文案）——responsive 下 `props.mode` 停在默认值，
  图标栏档「栏已收窄、内容还是展开态」（父级点击内联展开撑破窄栏、
  无 tooltip）。手动档语义不变（两值相等，纯等价替换）。
- **文档站侧栏迁移到 `responsive` 状态机**（待办 7 销账）：私有实现
  整组删除——880 媒体查询状态机、Teleport 遮罩、document 级 Esc
  监听、导航后手动收起。栅格列宽改按 `data-sidebar-mode` 属性切
  （断点唯一真相在组件，docs.css 不再出现断点值）；首帧脚本改为
  组件断点的镜像预测，挂载当帧被组件真实档位覆盖。产品决策：
  抽屉断点 880→640；放弃 hidden 档与 full/mini 的 localStorage
  记忆（responsive 契约不接受外部 mode）。
- 组件页 `side-nav.md`：responsive 节补形态按钮语义；③ 表
  `showModeToggle` 与 `update:mode` 行对齐新行为。
- **探针抓到迁移的真回归并修复**：640–1023 档正文变窄后，「图片」页
  居中图注演示的裁切构图漂移，说明文字压到亮部（p10 1.83）。加深
  文字阴影的尝试被探针机理否掉（阴影只影响笔画边缘），按页面判据
  「更换图片，不要加遮罩」换成深色渐变内联 SVG（中心亮度不随裁切
  漂移）；正文「文字阴影适用于任意图片」的过强表述一并修正。
- `check-overflow.mjs` 侧栏断言更新：宽度量 `.side-nav` 侧栏条
  （容器自本轮起是恒 0 宽占位），断点跟组件档位（≥1024 约 220、
  640–1023 图标栏约 56——图标栏档断言为本轮新增），不在探针里
  另立断点真相。

### 删除

- 文档站私有抽屉实现：`shell-state.ts` 的断点状态机 / localStorage /
  matchMedia 监听，`DocsSidebar.vue` 的遮罩 Teleport 与 Esc 监听，
  `docs.css` 的 `.docs-overlay` 与 880 媒体查询栅格，工具条的
  full↔hidden 收起按钮。

## 2026-12-01 · 抽屉层叠回归真机修复

**依据存档**：[archive/2026-12-01-抽屉层叠回归真机修复.md](archive/2026-12-01-抽屉层叠回归真机修复.md)

v3.8.4 推送后维护者真机实测发现：抽屉动画正常，但菜单在半透明遮罩
下面看得见点不着，点一下就被遮罩收掉。

### 新增

- 抽屉可点性的标准验证法：抽屉打开后对菜单项中心做
  `elementFromPoint`（命中必须是菜单项自身而非遮罩）+ 真实点击
  菜单项验证软导航与抽屉关闭。500 / 390 两档 headless 真渲染跑通。
  上一轮的验证（点遮罩能关）走的是最上层的遮罩，照不出这个缺陷。

### 修改

- `docs.css` 抽屉档基座：容器补 `z-index: var(--z-modal)`。根因是
  v3.8.4 中性化容器时没覆盖基座 sticky 规则的
  `z-index: var(--z-sticky)`（100）——fixed + z-index 形成层叠
  上下文，整条 nav 被钉在 100 层，被 Teleport 到 body 的遮罩
  （119）盖住。full/mini 档的 sticky 块本就重新声明
  `--z-sticky`，不受影响。教训定性：**fixed + 非零 z-index 的
  容器，就是它包着的 fixed 浮层的实际层级上限**；旧私有实现正是
  用 `--z-modal` 容器压过自己的遮罩，迁移时丢了。

### 删除

- 

## 2026-12-01 · 字体页等宽演示窄屏修复

依据存档：无新决策

（演示样式的一行排版修复，四元素网格窄屏档漏了样张的显式列位，
无新决策）

### 修改

- `docs/demo/typography.css` 的 `.monopair` 窄屏档（≤900px）补
  `.monopair__sample{grid-column:2}`：网格四个子项里此前只有说明
  文字显式落列，渲染样张按自动流掉进 22px 的标记列——一字一行
  竖排（真机 390 实测；2026-10-21 v1.4.3 起潜伏的存量缺陷，
  非近期回归）。修复后样张一行排布，390 视口整页扫描无其他
  窄元素嫌疑。

## 2026-12-01 · 全站窄屏挤压审计与两处修复

依据存档：无新决策

（维护者要求全站表格与窄屏观感整体复查。静态盘点 198 张构建页
表格：197 张已卡化，唯一无卡化的是排版教学页刻意朴素的 prose
演示表与字重迷你表，各档视口均放得下，非缺陷；11 页的表格单元格
「伸出视口」全部核实在 .tablewrap 横滚容器内，属设计内行为。）

### 修复

- **布局页「六等分」演示格**（真机同族问题的最后一处）：四子项
  网格在手机上每格只剩几十像素，「笔记本电脑」一字一行。≤700px
  收成整行宽；三等分 / 对分 / 比例三块实测可读或教的正是并排，
  不收。
- **颜色页色阶条 hex 标签被剪**：`repeat(10,1fr)` 写死十列，390
  下每格约 33px 装不下标签，被 overflow:hidden 剪掉且不可滚达。
  改 `auto-fit + minmax(min(68px,100%),1fr)`（仓库标准处方），
  390 下 5 列两行、宽屏仍 10 列一行。

### 审计方法（可复用，本轮以临时脚本执行）

80 页 × 390/768/1280 真渲染扫描三类特征：①文本叶元素
宽 <24px 且高 >40px（一字一行）；②文本伸出视口且**无可滚达祖先**
（被 overflow:hidden 祖先剪掉——比横向溢出更隐蔽，scrollWidth
探针照不出来）；③无 tablewrap 祖先的可见表格。前两轮修复后的
误报源头是「横滚容器内的内容」——加「可滚达祖先」判断后归零。
若第三轮真机走查再撞同类问题，考虑把这套脚本产品化进检查机制
（需先裁定阈值与豁免清单，本轮未做）。

## 2026-12-01 · 页脚常驻底部与工具条版本号移除

依据存档：无新决策

（维护者两项指令的装配层执行：页脚固定在视口底部不随内容滚动；
工具条右上角的版本号去掉。无新决策——都是外壳装配决定，不涉组件
API 与令牌。）

### 修改

- `docs.css`：页脚改为 `position: fixed` 钉在视口底。三个接缝：
  ① `#docs-footer` 是 display:contents，fixed 落在内层
  `.site-footer`；② left 按侧栏档位让出导航列（full/mini 档），
  不让位会盖住侧栏底部的形态切换按钮；③ 正文列与回到顶部按钮
  按 `--docs-footer-h` 垫底，最后一段内容不被页脚盖住。
- `DocsFooter.vue`：ResizeObserver 把页脚实际高度写到 `<html>` 的
  `--docs-footer-h`——手机上版权折两行时垫底跟着变，写死会遮内容
  或留空隙。
- `DocsToolbar.vue`：版本号移除，整站只保留页脚一处（site.ts）。

### 验证

1280（full）/ 800（mini）/ 390（drawer）三档 headless 实测：
页中与页底两种滚动位置页脚底缘均钉在视口底（偏差 <2px）；
正文最后元素在页脚上缘之上；侧栏切换钮在让出的列里不受影响；
回到顶部下缘随页脚垫高 49/63px。

## 2026-12-02 · 全站文档去 AI 味（轻度档）

依据存档：无新决策

（维护者要求全站文字对齐「针对用户、客观、精炼、说清是干什么的
怎么用注意什么」。文风 rubric 沉淀为 `~/.zcode/skills/doc-voice/`，
六清四不清五纪律；档位与范围由维护者裁定：轻度、只动用户可见的
手写页与组件页、排除 classes.html 检索页与维护者文档。）

### 修改

- 全站定向扫描四类违规特征（一行双破折号 / 升华句 / 历史措辞 /
  营销词），共改 13 处、涉 7 个文件：patterns.html（长破折号拆句 ×2、
  坑史段移除、页尾冗余句删）、layout.html（双破折号改冒号加句号、
  升华句 ×2）、i18n.html / surfaces.html（升华句与双破折号）、
  step-tabs.md / page-head.md / field.md（升华句、成对破折号改
  括号）、toast.md（样页验收轮）。整体破折号密度降约一成，
  升华句清零。
- 判定为房子风格**保留**：每段一处的短促因果破折号、两侧都是
  具体事实的「不是 X，而是 Y」、列表项的标签分隔破折号、
  「开箱即用」（仓库既有词汇与演示虚构文案）。
- 体检结论：词层面本就干净（优雅 / 丝滑 / 强大 / 值得注意的是等
  经典 AI 词全站 0 处），AI 味集中在句法节奏——破折号密度与
  段尾升华是仅有的两处系统性信号，本轮处理完毕。

## 2026-12-03 · 开源发布与文档站双语

**依据存档**：[archive/2026-12-03-开源发布与文档站双语.md](archive/2026-12-03-开源发布与文档站双语.md)

### 新增

| 项 | 作用 |
|---|---|
| `LICENSE` | MIT（版权行：青鸾UI框架），开源发布的硬前提 |
| `README.en.md` | 英文版项目总览；与中文 README 互挂链接 |
| `docs/page-i18n.js` | 页面正文双语运行时（head 注入）：定 `<html lang>`、应用 data-i18n 标记、未译页横幅；软导航由 main.ts 的 mountPageContent 重放调用 |
| `docs/src/docs/DocsLangToggle.vue` | 工具条语言切换按钮：写 `ui-docs-lang` + `<html lang>` + `setUiLocale()`，调 DocsI18n.apply 并派发 `docs:langchange` |
| `docs/src/docs/site-i18n.ts` | 站点壳文案字典（zh 21 键 / en 全量，TS 约束防漏键）+ 组件页英文名 slug 派生 |
| `scripts/check-docs-i18n.mjs` | 页面双语字典双向对账（键引用 ↔ 字典、空值、形状、半成品），挂进 check 链 |
| `scripts/export-public.mjs` | 公开仓库导出：git ls-files 白名单 ∖ 内部黑名单 → 仓库外兄弟目录独立 git（实现见本轮后续提交） |

### 修改

- 壳文案迁入 site-i18n：`site.ts`（NavLink 加 labelEn）、`DocsSidebar` /
  `DocsToolbar` / `DocsFooter` / `DocsToc` / `DocsLoading` / `main.ts`
  （复制按钮、组件索引、语言恢复、langchange 善后）；品牌文案
  「通用 UI 规范」→ 青鸾UI框架 / Qingluan UI，页脚版权加 MIT。
- `docs-nav.ts`：parsePage 跳过 `application/json` 内联脚本（字典不是代码，
  重放会报语法错）；`vite.config.ts`：注入 page-i18n.js + 构建清单拷贝加同名；
  `docs.css` 加 `.docs-lang-notice`。
- 四个核心页双语（index / components / blocks / layout）：data-i18n 契约 +
  页内字典；layout 的生成文字（实测表 / 提示行）改走页面字典 `script` 节并
  自听 `docs:langchange` 重画。**踩坑**：字典放容器外会被软导航残留，
  已挪进 `.container` 并把两处字典查找收窄到容器内（详见存档）。
- i18n.html 口径对齐语言包实况（80 条 / 21 命名空间，02 节整表重写），
  06 节补「持久化与正文翻译属站点层」的说明。
- 内部指针清洗 20+ 处（scripts/ 与 docs-dev/components 首轮侦察漏扫，
  全量 grep 补齐）：src/vue 三处 CHANGELOG-DEV 简写、scripts/ 悬空 § 指针、
  ARCHITECTURE / DEPLOY / docs/README / index.html 的 DEVELOPMENT.md 引用、
  UiButton / UiTimeline / UiCarousel / blocks.css / chart-theme.ts 注释。
- `gen-dev-inventory` 与 `check-docs-truth` 对 DEVELOPMENT.md / AGENTS.md 的
  依赖改优雅降级（文件缺失则跳过），公开仓库 check 链可整链跑通。
- starter 安装串 `git+ssh` → `git+https`（匿名可装）；README/ARCHITECTURE/
  starter/docs-README 钉版随 3.9.0 联动；check-version 的 TAG_FILES 加
  `docs/index.html`（页面上的安装命令带钉版，也要机器守）。
- `DEVELOPMENT.md` §10 登记 check-docs-i18n；§11「i18n」增补站点双语纪律
  （状态源、键三处共用、字典契约、必须 zh/en 双份改）。

### 删除

- 临时端到端验证脚本（`.tmp-verify-lang.mjs`，跑完即删，不入库）。

## 2026-12-03 · 语言菜单与演示岛双语

**依据存档**：[archive/2026-12-03-语言菜单与演示岛双语.md](archive/2026-12-03-语言菜单与演示岛双语.md)

### 新增

| 项 | 作用 |
|---|---|
| `docs/src/docs/DocsLangMenu.vue` | 语言切换改下拉菜单（仿 UiBrandPicker：图标按钮 → UiPopover → menuitemradio 勾选），替换两态循环按钮；语言名各自语言书写，加语言只加数组项 |

### 修改

- `site-i18n.ts`：新增 `lang.*`（菜单）与 `di.*` / `dl.*`（首页两个演示岛）
  双侧键；演示文案属文档站，不进库语言包（UiMessages 是类型化契约）。
- `DemoInstallSteps.vue` / `DemoLanding.vue`：硬编码中文改走站点字典
  （useSiteT 响应式），随站点语言切换；代码块与注释保持原文（代码同源）。
- `DocsToolbar.vue` 接入 DocsLangMenu。
- 版本 3.9.1 全链：package.json / site.ts VERSION / README 与 ARCHITECTURE
  与 starter 与「开始使用」页钉版（含英文字典里的版本标记）。

### 删除

- `docs/src/docs/DocsLangToggle.vue`（两态循环按钮，菜单形态替代）。
- 临时端到端验证脚本（`.tmp-verify-menu.mjs`，跑完即删，不入库）。

## 2026-12-03 · 文档站上线 GitHub Pages

**依据存档**：[archive/2026-12-03-文档站上线-GitHub-Pages.md](archive/2026-12-03-文档站上线-GitHub-Pages.md)

### 新增

| 项 | 作用 |
|---|---|
| `.github/workflows/deploy-docs.yml` | 文档站部署：推 main 即 `DOCS_BASE=/qingluan-ui/ npm run build:docs` → 整树上传 Pages；workflow_dispatch 手动触发；并发组取消旧部署 |

### 修改

- README（中英）「文档站」一节补线上地址 `fer-apong.github.io/qingluan-ui/`。
- 版本 3.9.2 全链（package.json / site.ts VERSION / 四处钉版 / 首页中英版本标记）。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。


## 2026-12-03 · README 文档站入口前置

依据存档：无新决策（维护者指令：文档站链接往上放，Gitee 与 GitHub 共用同一份 README，改一处两边同步）。

### 修改

- README（中英）：「文档站」一节从页底移到页首导语之后；版本 3.9.3 全链联动。

## 2026-12-04 · 后台模板立项

**依据存档**：[archive/2026-12-04-后台模板立项.md](archive/2026-12-04-后台模板立项.md)

### 新增

| 项 | 作用 |
|---|---|
| `docs-dev/archive/2026-12-04-后台模板立项.md` | 路线图裁定：后台模板先行（纯前端、后端无关、主仓子目录随导出）；仪表盘翻案为「区块形态、排模板之后」；CMS 明确不自建 |

### 修改

- `AGENTS.md`：发布路线图增补后台模板立项与排序（模板 → 仪表盘区块 →
  官网模板；CMS 不自建）；待办增补模板实施项。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

## 2026-12-08 · 青鸾Admin全栈定型与分层命名

**依据存档**：[archive/2026-12-08-青鸾Admin全栈定型与分层命名.md](archive/2026-12-08-青鸾Admin全栈定型与分层命名.md)

### 新增

| 项 | 作用 |
|---|---|
| `docs-dev/DEVELOPMENT-ADMIN.md` | 平台层（青鸾Admin）唯一开发参考：定位与北极星、三层命名、目录与导出、技术基线、三层运行形态与切换三档边界、安全默认清单、协同开发模型、v1 范围与验收、快照节 |
| `docs-dev/archive/2026-12-08-青鸾Admin全栈定型与分层命名.md` | 本轮存档：Admin 翻案为全栈（后端 Java，否 .NET/Node/Go）、接活生产资料定位、三层命名、双模式设计与切换边界、安全默认、干扰源判定 |

### 修改

- `AGENTS.md`：§1 摘要表加平台层/产品层行；§2 选读表加
  `DEVELOPMENT-ADMIN.md` 路由；§5 快照整节重写（Admin 全栈定型、
  路线图修订）；待办 #9 参数更新（Java 后端 / 契约先行 / 验收两条 /
  代码生成器排 v1.x）；已判定不做增补站外干扰源一条。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

## 2026-12-08 · 等保二级友好基线

**依据存档**：[archive/2026-12-08-等保二级友好基线.md](archive/2026-12-08-等保二级友好基线.md)

### 新增

| 项 | 作用 |
|---|---|
| `docs-dev/archive/2026-12-08-等保二级友好基线.md` | 安全设计按等保二级友好定位（认证对象是部署系统，产品负责零改造过检）；审计日志升格依据；三级差异点后移判定 |

### 修改

- `docs-dev/DEVELOPMENT-ADMIN.md`：§6 安全默认按等保二级技术基线改写
  并增补三条（口令复杂度与定期更换、会话空闲超时自动退出、安全审计
  最小闭环）；§5 交付层补《等保二级部署清单》；§8 增补等保友好说明
  与三级差异点后移行；§11 快照更新。

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |。

## 2026-12-09 · 动效体系与滑块家族立项

**依据存档**：[archive/2026-12-09-动效体系与滑块家族立项.md](archive/2026-12-09-动效体系与滑块家族立项.md)

### 新增

| 项 | 作用 |
|---|---|
| `src/vue/composables/useGlide.ts` | 滑块家族指示器原语：CSS transition 版 FLIP（transform 落位 + width/height 尺寸过渡，全引擎零差异），减速缓动落位（**无形变无弹动**——形变方案走查对照后放弃，维护者裁定宁缺毋滥）、距离自适应时长（200–300ms）、可中断重定向、ResizeObserver 几何比对式重定位、SSR 与测试环境全兜底 |
| `docs-dev/DEVELOPMENT.md` §13「动效体系」 | 判据四条与红线、令牌与工具类、滑块家族三态规约、静止态不许挪动（对比度检查硬边界）、表格行悬停原则、验收门禁 |
| `docs-dev/archive/2026-12-09-动效体系与滑块家族立项.md` | 立项存档：审计结论（动效地基已存在、缺口三块）、判据修正（动效非 AI 味，零散动效才是）、毛玻璃否决、表格行变色不变形、滑块家族行为规约与三态矩阵、实现教训（检查器看不见兄弟元素） |

### 修改

| 位置 | 改动 |
|---|---|
| `src/styles/tokens.css` | 新增 `--motion-enter`（入场语义组合）；`--ease-spring` 曾随形变方案加入、同轮随方案放弃移除 |
| `src/styles/utilities.css` | 新增 `.rise-in` 一次性入场类（`--rise-i` 交错，步进 30ms） |
| `src/styles/components.css` | `tbody tr` 悬停着色（变色不变形）；Tabs pill 与 Segmented 的滑块层序（胶囊 z1、内容 z2、focus-visible 提 z）与胶囊样式 |
| `src/styles/components-structure.css` | SideNav 滑块层序与胶囊样式（静止态样式不动，胶囊只在滑行途中可见） |
| `src/styles/components-content.css` | `.steps__marker` 推进状态补颜色过渡（导向判据） |
| `src/vue/components/UiTabs.vue` / `UiSegmented.vue` / `UiSideNav.vue` | 接入 useGlide：挂载后启用滑块、激活变化滑行、结构变化跳切；Segmented 选项文字包 label 层 |
| `AGENTS.md` | §5 快照更新（动效立项与实现状态、Admin 两轮裁定的后续） |

### 走查修复（dev server 实测发现）

| 位置 | 改动 |
|---|---|
| `docs/src/docs/site-i18n.ts` | **存量缺陷**：组件分类已增至八个，站点字典只有前五个的 `cat.*` 键——`theme / common / other` 三键缺失，`t()` 返回 undefined，侧栏这三行文字为空。补齐中英各三键；「五个分类」注释同步更正。`check-docs-i18n` 不覆盖壳字典与 component-nav 的对账，属检查盲区（记入待办盲区思路，未立项） |
| `src/vue/components/UiSideNav.vue` | 滑块被结构跳切误触掐死（走查实测：胶囊永远瞬移）三处根因：① 结构监听混入 `props.groups`——文档站的 groups 是 computed，每次软导航因链接前缀重建对象而误触；② 路径自动展开 watch 每次导航重换 expandedIds 数组，身份变化被深度监听捕获；③ useGlide 的 ResizeObserver 无条件跳切——软导航换页瞬间页面滚动条闪现/消失，容器宽度抖动即触发。修正：①②改为序列化内容监听（内容不变不跳切），③改为「当前项几何真的变了才跳切」 |
| `src/vue/composables/useGlide.ts` | RO 回调改为几何比对式重定位：滚动条抖动不再掐死进行中的滑行。**卡顿教训：滑行严禁过渡 left/top（布局属性，逐帧强制重排，走查实测「卡顿不丝滑」）——落位必须走 transform（合成器动画）**；650ms 试验参数回调为距离自适应 200–300ms |
| `src/styles/tokens.css` + `useGlide.ts` | **引擎差异缺陷（走查实测：维护者浏览器无动画，仪器浏览器正常）**：`--ease-spring` 的行内注释写在值里且跨行——Chromium 剥离注释，Firefox 按规范保留注释原文，脚本读出的缓动是脏值，`animate()` 直接抛异常。修正：注释移到声明上方；读取侧加缓动合法性校验（非 `cubic-bezier(`/关键字开头一律用字面量兜底）；`animate` 加 try/catch 退化为直接定位。教训成文：**令牌值里不写行内注释** |
| `src/styles/components*.css` + `useGlide.ts` | 胶囊曾拆成两层并做方向性拉长（封顶 55%，正交恒定——首版 12% 正交微缩被走查否掉），**形变与弹动随后整体放弃**（对称缩放假弹、方向性形变不可逼近——维护者裁定宁缺毋滥），视觉回归胶囊本层、皮肤层与拉长代码移除 |

### 删除

| 项 | 原因 |
|---|---|
| `docs-dev/audit-motion.md` | 审计工作文档，内容已并入本条目对应的立项存档（按其文档头约定销项） |

## 2026-12-10 · adminV1数据宇宙与范围裁定

**依据存档**：[archive/2026-12-10-adminV1数据宇宙与范围裁定.md](archive/2026-12-10-adminV1数据宇宙与范围裁定.md)

### 新增

| 项 | 作用 |
|---|---|
| `docs-dev/archive/2026-12-10-adminV1数据宇宙与范围裁定.md` | adminV1 专项第一轮存档（四批）：一批——演示/正式双模式、v1 范围（平台域 + 站内信，业务域不进）、两级权限模型、宇宙规则（人物池/组织三层/审计种子/日期锚点/hint/恢复初始）、反清单、审批线定位；二批——技术地基（服务端会话非 JWT、会话作废三规则、Flyway、统一 API 形态、下载鉴权、离线重置、菜单前端过滤、上传 id 制、MSW mock、轮询兼心跳）与用户界面偏好（存账号、品牌色默认槽）；三批——页面清单与装配形态（**四类型标注**、左树右表、用户详情整页对账单风格、站内信双视角、交互约定、框架联动批次五件）；四批——接口清单裁定要点（40 条按域、轮询 30 秒、登录名规则、demo 权限点分配、真源 = contract/ yaml）；27 条否掉项含审批全进、层级发送规则、JWT、孔乙己入宇宙、hover 竖条、详情用抽屉、接口清单进参考文档等 |

### 修改

| 位置 | 改动 |
|---|---|
| `docs-dev/DEVELOPMENT-ADMIN.md` §5 | 新增「演示 / 正式双模式」数据形态块（demo 种子 / 正式干净初始化，开关留配置层与高危档同级） |
| `docs-dev/DEVELOPMENT-ADMIN.md` §4 | 技术基线表新增：会话（服务端会话非 JWT + 三条作废规则）、Flyway、口令哈希/CSRF、API 形态（统一前缀/错误/分页/防重/ISO8601）、契约 mock（MSW）；接缝行更新（contract/ 目录、MSW、契约对账）；前端行更新（路由表前端持有 + 权限点过滤） |
| `docs-dev/DEVELOPMENT-ADMIN.md` §6 | 新增第 11–13 条（下载走鉴权流式接口、写操作防重与分页上限、运行日志与审计分离且禁敏感信息）；原口令豁免条顺延为第 14 条、元规则第 15 条 |
| `docs-dev/DEVELOPMENT-ADMIN.md` §8 | 全节回填（第一批产出）：8.1 功能范围（平台域清单含组织维护/审计 CSV/个人中心、业务域不进）、8.2 权限模型（两级颗粒度、岗位不带权限、行级不进）、8.3 双模式、8.4 站内信边界（权限点发信 / 纯文本+附件 / 强制已读回执 / 就近折叠）、8.5 演示数据宇宙（人物池映射表、组织树三层、审计种子、日期锚点、hint 规则、恢复初始）、8.6 反清单；「明确后移」新增审批线+审批单（v1.x 薄形态）与站内信 WebSocket/富文本两行 |
| `docs-dev/DEVELOPMENT-ADMIN.md` §8 第二批 | 新增 8.7 契约公共约定（me 返回内容、登录名/显示名、上传 id 制、离线重置）、8.8 用户界面偏好（存账号、品牌色默认槽）；8.4 轮询 30 秒兼会话心跳；8.5 demo 权限点分配；「待专项」收窄为 contract 落盘随脚手架轮 |
| `docs-dev/DEVELOPMENT-ADMIN.md` §8 第三四批 | 新增 8.9 页面清单与装配约定（11 页按列表/表单/**详情**/面板四类型标注、用户管理左组织树右表、**用户详情整页 `/users/:id` 对账单风格规约七条 + 读进详情页改用抽屉 + 登录痕迹按权限裁剪**、站内信双视角页签+回执弹窗挂行、外壳顶栏四件、交互约定含抽屉 480px/窄屏全宽贴底、行反馈框架自带明示、框架联动批次前置）、8.10 接口域清单（40 条按域 + 关键约定：无物理删除/删除拒绝条件/改密全会话作废/轮询 30 秒写死/权限点枚举无接口/登录名全拼规则/demo 权限点分配；逐条真源 = contract/ yaml）；§11 快照更新（三四批裁定 + 框架联动批次五件 + 待专项清零） |
| `docs-dev/DEVELOPMENT-ADMIN.md` §11 | 快照更新（四批裁定全貌、框架联动批次五件、待专项清零、脚手架轮动作清单） |
| `AGENTS.md` §5 + 待办 | 快照更新（adminV1 专项第一轮四批裁定与当前状态）；待办优先级 2 新增第 8 条「Admin 倒逼的框架联动批次」五件；发布路线图句更新（框架批次先于 admin 页面层） |

### 删除

| 项 | 原因 |
|---|---|
| （无） | 本轮纯文档，无删除项 |

## 2026-12-10 · admin脚手架轮

**依据存档**：[archive/2026-12-10-admin脚手架轮.md](archive/2026-12-10-admin脚手架轮.md)

### 新增

| 项 | 作用 |
|---|---|
| `qingluan-admin/contract/` | OpenAPI 3.1 契约 40 条全量落盘（主文件 + components 公共模型 + paths 十域，12 文件）；权限点以 x-permission 标注每条操作；redocly bundle 校验全绿（跨文件 $ref 全解析）。修两处落盘即发现的自造错（跨文件相对路径、孤立 path 项） |
| `qingluan-admin/server/` | Spring Boot 3.5.16 Maven 工程：主类、启动自检骨架（数据库 / 数据目录检查，中文报错）、安全骨架占位（认证轮替换）、SPA 回退、`/api/health` 探针、集成测试骨架（mem H2）、application{,-demo,-prod}.yml（ISO8601 口径、日志轮转、prod 全环境变量）、Flyway 目录 + mvnw wrapper |
| `qingluan-admin/web/` | Vue 3 + pinia + vue-router + 青鸾UI 工程：路由表（前端持有、每页权限点 meta）、auth store（me / 权限点判断）、fetch 统一中文错误封装、登录 / 工作台 / 通用占位三页、MSW mock 骨架（宇宙子集手写数据）；`npm install + vue-tsc + vite build` 全绿 |
| `qingluan-admin/start-demo.cmd|.sh`、`README.md` | 一键启动脚本（demo profile）；公开说明（快速开始 / 换皮四配置点 / 开发模式） |

### 修改

| 位置 | 改动 |
|---|---|
| `qingluan-admin/server/pom.xml` | 首编译自造缺陷修复：补 `spring-boot-starter-jdbc`（缺它 DataSource 自动配置条件不满足，无 DataSource bean，集成测试上下文起不来）；补依赖后 `mvn test` 全绿（JDK 21.0.13 本机安装，winget + 用户级 JAVA_HOME） |
| `docs-dev/DEVELOPMENT-ADMIN.md` | §4 Spring Boot 钉版行更新（3.5.16）；§11 快照重写（脚手架轮状态 + 首编译通过 + 待办：建表轮、认证轮、CI、框架批次六件） |
| `AGENTS.md` | §5 快照新增脚手架轮完成段（含首编译通过、框架批次增至六件）；待办第 8 条补 ⑥（npm 包 types 死指针——exports 声明的声明目录在发布产物缺失，admin 垫片过关） |
| `.gitignore` | 新增 admin 构建产物条目（web/node_modules、web/dist、server/target、server/data 等） |

### 删除

| 项 | 原因 |
|---|---|
| （无） | 本轮纯新增脚手架，无删除项 |

## 2026-12-11 · admin建表轮

**依据存档**：[archive/2026-12-11-admin建表轮.md](archive/2026-12-11-admin建表轮.md)

### 新增

| 项 | 作用 |
|---|---|
| `server/src/main/resources/db/migration/V1__baseline.sql` | 基线十表：dept / users / role + role_permission + user_role / file / message + message_recipient / audit_login + audit_change / settings / app_meta；RBAC 规范化、审计无删改语义、偏好内联、上传底盘随机存储名 |
| `server/src/main/resources/db/demo/V900__demo_seed.sql` | 宇宙种子（仅 demo location）：九人物 / 五角色（新增单能力「消息发布员」）/ 十二部门 / 四消息七收件行（含强制已读回执状态）/ 九登录审计（含失败限流演示）/ 一授权变更 / 五业务参数；日期相对首启倒推、锚点写 app_meta；种子人物统一演示口令 bcrypt 实算、admin 行占位哈希（真实口令由认证轮首启发放）；日期函数 H2 原生（实测 MySQL 方言 DATE_FORMAT 在 H2 不存在，错误 90022） |
| `server/src/test/java/com/qingluan/admin/SeedUniverseTest.java` | 种子机器验证：八项计数断言（9/5/12/4/7/9/1/5），种子漂移即红灯；`mvn test` 两测试全绿 |

### 修改

| 位置 | 改动 |
|---|---|
| `server/src/main/resources/application-demo.yml` | Flyway 双 location：db/migration（与 prod 共用）+ db/demo（仅 demo；prod 显式单 location 排除种子） |
| `docs-dev/DEVELOPMENT-ADMIN.md` §11 | 快照重写（建表轮完成 + 待办：认证轮、恢复初始接口、CI、框架批次六件） |
| `AGENTS.md` §5 | 快照新增建表轮完成段 |

### 删除

| 项 | 原因 |
|---|---|
| （无） | 本轮纯新增建表与种子，无删除项 |

## 2026-12-11 · admin认证轮

**依据存档**：[archive/2026-12-11-admin认证轮.md](archive/2026-12-11-admin认证轮.md)

### 新增

| 项 | 作用 |
|---|---|
| `server/.../security/SessionStore.java` | 服务端会话存储：不透明令牌、单会话挤旧、滑动空闲过期、revokeAllForUser（改密/停用/角色变更三规则的机器接口）；会话带权限点快照 |
| `server/.../security/TokenAuthFilter.java` | 会话认证过滤器：cookie 校验 + 权限点填入 SecurityContext + CSRF 纵深第二道（写方法自定义头）+ 空闲超时读业务参数表（后台改即时生效） |
| `server/.../auth/`（AuthService / AuthController / DemoHintController / LoginRateLimiter / PasswordPolicy / CaptchaService） | 登录（限流 15 分钟窗 5 次、验证码开关即时生效、防枚举同文案、审计全接线）、登出、me（权限点+偏好+首登标记一次返回）、改密（固定复杂度规则 ≥10 位四类字符、全会话作废含当前、审计）、自绘图形验证码（一次性 5 分钟防重放）、demo hint（种子账号 + 固定演示口令 + admin 指引） |
| `server/.../config/SecurityConfig.java` | 安全骨架替换：STATELESS、公开面收敛四接口、@EnableMethodSecurity 兜底就绪、BCrypt |
| `server/.../common/`（ApiException / GlobalExceptionHandler） | 统一错误出口：{code, message 中文} 一种形状（业务 40x / 权限 403 / 会话 401 / 校验 / 500） |
| `server/.../bootstrap/AdminBootstrap.java` | 首启发放：随机 12 位四类口令 → bcrypt 写回 admin + 首登强制改密标记 → 写 data/admin-password.txt + 打印控制台（双通道）→ app_meta 标记不再重发 |
| `server/src/test/java/.../AuthFlowIntegrationTest.java` | 认证主干 11 项断言（CSRF / hint / 登录 / me / 失败审计 / 限流锁定 / 单会话挤旧 / 改密全流程 / 停用 / 验证码开关 / 首启发放），`mvn test` 13 测试全绿 |

### 修改

| 位置 | 改动 |
|---|---|
| `qingluan-admin/contract/` | 升 0.2.0：+`/auth/demo-hint`（x-demo-only 语义以 @Profile 实现机器边界）；redocly 校验全绿 |
| `server/.../bootstrap/StartupCheckRunner.java` | @Order(10) 显式先行（口令发放 @Order(20) 在自检之后） |
| `docs-dev/DEVELOPMENT-ADMIN.md` §11 | 快照重写（认证轮完成 + 待办：用户管理轮、其余域、前端接线轮、CI、框架批次六件） |
| `AGENTS.md` §5 | 快照新增认证轮完成段 |

### 删除

| 项 | 原因 |
|---|---|
| `server/.../config/SecuritySkeletonConfig.java` | permitAll 占位被真实认证实现替换（本轮新增 SecurityConfig） |

- 

### 删除

-

## 2026-12-11 · admin用户管理轮

**依据存档**：[archive/2026-12-11-admin用户管理轮.md](archive/2026-12-11-admin用户管理轮.md)

### 新增

| 项 | 作用 |
|---|---|
| `server/pom.xml`（MP 引入） | MyBatis-Plus 3.5.19：starter + **mybatis-plus-jsqlparser 独立构件**（3.5.9 起分页插件拆包，缺它编译不过——实测抓出） |
| `server/.../config/MybatisPlusConfig.java` + `entity/`（User / Dept / Role）+ `mapper/`（五个 Mapper，join 聚合走 SQL 注解） | MP 接线：@MapperScan、分页插件、实体三件 |
| `server/.../common/`（AuditService / RandomPasswords） | 审计出口统一（change / login 两口径）；随机口令生成共用（新增 / 重置 / 首启发放一处实现） |
| `server/.../user/`（UserService / UserController） | 用户域 7 条接口：列表（部门含下级 / 状态 / 关键词筛选）、详情、新增（一次性口令 + 首登标记）、编辑、启停（作废会话 + 自守卫）、重置密码（作废 + 审计）、改角色（作废 + 审计 + 自守卫）；@PreAuthorize 逐条 |
| `server/.../org/`（OrgService / OrgController） | 组织域 4 条接口：树（登录即可）、增（三层上限）、改（防环 + 子树超层校验）、删（有人 / 有子级分码拒绝）；审计全接线 |
| `server/src/test/java/.../UserOrgIntegrationTest.java` | 9 项断言（独立测试库 userorgtest 隔离套件状态）：权限兜底 403 实测、双筛选、一次性口令 E2E、停用 / 改角色会话作废实测、自守卫、组织 CRUD 五防线、挪部门路径更新 |

### 修改

| 位置 | 改动 |
|---|---|
| `server/.../auth/AuthService.java` | 迁移 MyBatis-Plus（用户 / 角色查询走 mapper，行为等价，AuthFlow 11 项全绿背书）；审计出口换 AuditService |
| `server/.../bootstrap/AdminBootstrap.java` | 随机口令生成换共用 RandomPasswords |
| `docs-dev/DEVELOPMENT-ADMIN.md` §11 | 快照重写（用户管理轮完成 + 待办：其余域、前端接线轮、CI、框架批次六件） |
| `AGENTS.md` §5 | 快照新增用户管理轮完成段 |

### 删除

| 项 | 原因 |
|---|---|
| （无） | 本轮无删除项 |

## 2026-12-11 · admin实现轮

**依据存档**：[archive/2026-12-11-admin实现轮.md](archive/2026-12-11-admin实现轮.md)

### 新增

| 项 | 作用 |
|---|---|
| `server/.../settings/`（Service / Controller / ResetDemoController / DemoResetService） | 设置读改（未知键 400 + 审计）+ 恢复初始接口（@Profile demo 交付版 404）：作废全会话 → FK 逆序清 13 表 → classpath 重跑 V900（锚点重置）→ 清 uploads → 口令重发（软重装） |
| `server/.../audit/AuditController.java` | 登录 / 变更两分页（筛选）+ CSV 导出（UTF-8 带 BOM，Excel 直开不乱码） |
| `server/.../profile/`（ProfileService / ProfileController） | 资料读改、头像引用、界面偏好持久化（枚举校验，存用户账号） |
| `server/.../dashboard/DashboardController.java` | 工作台聚合一条，审计块 / 参数速览按权限裁剪（无权限给空集） |
| `server/.../message/`（Service / Controller / Message 实体 / 两个 Mapper） | 站内信全链路：双视角分页、发送（收件人 ≤500 / 文本 ≤5000 / 附件 ≤5 校验）、读信即写强制回执、回执名单、全部 / 批量已读、软删、未读数兼心跳 |
| `server/.../file/`（FileService / FileController / StoredFile 实体 / FileMapper） | 上传底盘（扩展名白名单 10 类、大小读业务参数、年月目录随机存储名）+ 鉴权流式下载（RFC 5987 文件名） |
| `server/src/main/resources/db/migration/V2__message_attachment.sql` | 消息附件引用表——建表轮遗漏按「结构演进只增脚本」补上（Flyway 增量首次演习） |
| `server/src/test/java/.../DomainIntegrationTest.java` | 六域 6 项断言（独立测试库 domaintest，恢复初始固定最后跑），含恢复初始 E2E |

### 修改

| 位置 | 改动 |
|---|---|
| `server/.../security/SessionStore.java` | 新增 revokeAll()（恢复初始后作废全部会话） |
| `server/.../bootstrap/AdminBootstrap.java` | 发放逻辑提炼 issueIfNeeded() 公开方法（首启与恢复初始共用） |
| `server/.../settings/DemoResetService.java` | 种子脚本 classpath 加载（jar 内可用）+ FK 逆序 CLEAN_ORDER 含 V2 新表 |
| `docs-dev/DEVELOPMENT-ADMIN.md` §11 | 快照重写（后端全域收官 + 待办仅剩前端接线轮 / CI / 框架批次） |
| `AGENTS.md` §5 | 快照新增实现轮完成段 |

### 删除

| 项 | 原因 |
|---|---|
| （无） | 本轮无删除项 |

## 2026-12-11 · admin前端接线轮

**依据存档**：[archive/2026-12-11-admin前端接线轮.md](archive/2026-12-11-admin前端接线轮.md)

### 新增

| 项 | 作用 |
|---|---|
| `web/src/layouts/ShellLayout.vue` | 后台外壳：UiSideNav 三态（菜单由路由表 + 权限点过滤，navigate 接 router.push）+ 顶栏（面包屑 / 铃铛未读 30 秒轮询兼心跳 / 用户名 / 退出）+ 内容区 |
| `web/src/pages/LoginPage.vue`（重写） | 登录真实现：三态（登录 → 强制改密 → 回登录）——mustChangePassword=true 原地切改密表单（新口令 + 策略 hint），提交后全会话作废回登录页用新口令重登；demo hint 含 admin + 实际口令（后端读发放文件返回，仅 demo profile）；验证码自适应（AUTH_CAPTCHA_INVALID 驱动）；错误中文透传 |
| `web/src/pages/DashboardPage.vue`（重写） | 工作台装配：三计数 + 最近登录表 + 参数速览（后端按权限裁剪） |
| `web/src/pages/UsersPage.vue`（重写） | 用户管理装配：左组织树（UiTree）+ 右用户表（UiDataTable）+ 部门含下级筛选 + 关键词搜索 + 新增 / 编辑抽屉（角色勾选）+ 启停 + 重置密码弹窗（一次性明文）+ 分页 |
| `web/src/pages/MessagesPage.vue`（重写） | 站内信装配：双视角页签、读信抽屉（打开即写回执）、回执弹窗（已读 / 未读名单）、发送抽屉（选人目录，无目录权限诚实降级）、软删 |
| `web/src/pages/SettingsPage.vue`（重写） | 设置装配：动态参数表单（保存即时生效）+ 恢复初始按钮（仅 demo 构建，UiModal 确认后回登录页） |
| `web/src/api/client.ts`（重写） | 统一错误解析 + `onUnauthorized` 订阅（返回退订函数）+ `postForm` multipart |
| `web/src/stores/auth.ts` | +ensureMe（路由守卫只探一次）+reset |
| `web/src/router/index.ts`（重写） | 外壳嵌套路由 + 登录守卫（未登录带原地址跳登录、已登录回工作台、页面权限点不足进 403） |
| `web/src/ui-standards.d.ts` | 类型垫片全量声明补全：UiIcon / UiCard / UiPageHead / UiBrandPicker / UiDarkModeToggle / UiIconButton / UiTextarea / UiTabs / UiPagination / UiSwitch / UiDescList / DescItem / SideNavItem；UiPageHead 运行时被当原生元素渲染（与 types 死指针同源）——工作台页头先用朴素标题兜底，联动批次修复后换回 |
| `web/src/pages/SettingsPage.vue`（重写） | 裸 input 换 UiSwitch（布尔参数）/ UiInput（文本参数），组件自带 label + hint；表单口径「待提交」与框架开关语义的偏差以注释存档 |
| `web/src/pages/MessagesPage.vue` | 裸页签换 UiTabs、裸 textarea 换 UiTextarea；删自造页签 CSS 与死 switchBox 函数 |
| `web/src/pages/UsersPage.vue` | 自造分页按钮换 UiPagination |
| `web/src/pages/DashboardPage.vue`（重写） | 裸 dl 换 UiDescList、section 换 UiCard、UiPageHead 因包产物缺口先用朴素标题兜底 |

### 修改

| 位置 | 改动 |
|---|---|
| `web/src/layouts/ShellLayout.vue` | **走查修复 ④（导航整页加载）**：菜单项带 href 被组件渲染成 `<a>` 且不拦默认跳转，点菜单即整页加载——改为项不带 href（按钮形态），navigate 按 id 查路径 router.push，外壳常驻只换内容区 |
| `server/.../auth/AuthService.java` + `mapper/RoleMapper.java` | **走查修复 ⑥（真机浏览器）**：demo hint 角色全显示「普通员工」——对照表按 user_id 分组、查找却用 username（叠加 H2 别名小写化）；修正后浏览器实测角色正确（人事专员/安全审计员/消息发布员） |
| `web/src/pages/MessagesPage.vue` | **走查修复 ⑦**：页面级空态文案与 UiDataTable 内建空态重复——删页面级文案 |
| `web/src/layouts/ShellLayout.vue` | **走查修复 ③（视觉三连）**：品牌区接**青鸾真 logo**（双 img 彩版/反白 + 深色两半覆盖，口径照文档站 DocsSidebar；素材 = docs/demo/ 两支 SVG 入 public/）；菜单六项配内置图标（dashboard/users/shield/mail/history/settings，名经 UI_ICONS 清单核验）；顶栏文字按钮换无边框 UiIconButton（bell/user/logout，未读徽标叠 bell 上 + --solid-ring 轮廓） |
| `web/src/layouts/ShellLayout.vue`（重写） | **走查修复 ②：第一版外壳为自绘 flex，违反自家壳子规矩**（侧栏不满高 / 顶栏与品牌区不同高 / 无页脚 / 硬编码颜色深浅割裂）。照「后台外壳」区块装配骨架重写：100dvh + grid 高度链配方、UiSideNav responsive 三态（抽屉把手侧栏外）、顶栏 --topbar-h 同高 + UiBrandPicker/UiDarkModeToggle 三件套、内容区独立滚动、页脚压底、UiIcon 把手；全部颜色改令牌 |
| `web/src/api/client.ts` | **走查修复 ①（首次真机）**：fetch 封装漏发 CSRF 自定义头，登录被过滤器 403 拦截（后端行为正确、中文报错正常显示）——全部请求统一携带 `X-Requested-With`；头合并顺序锁定（init 不可覆盖凭据与安全头） |
| `web/src/pages/`（四页 + 登录页） | 硬编码颜色全部换令牌（--border-subtle / --text-secondary / --text-muted / --color-primary / --color-error-main / --surface-card / --surface-subtle），深浅模式自洽 |
| `web/src/ui-standards.d.ts` | 类型垫片补全：UiIcon / UiCard / UiPageHead / UiBrandPicker / UiDarkModeToggle + SideNavItem |
| `web/src/main.ts` | MSW 引导移除（mock 目录删除、msw 依赖卸载）——切真后端 |
| `web/src/App.vue` | UiToast 挂载 + 401 统一出口订阅（清登录态带原地址跳登录） |
| `server/src/main/resources/application.yml` + `web/vite.config.ts` + `qingluan-admin/README.md` | **端口钉 8090**（8080 被本机 IIS 站点占用，探针打到 IIS 404 的迷惑现场实测） |
| `server/.../AdminApplication.java` | 启动端口预检：绑定失败中文报错给三条修法（把本次故障变成承诺的样例） |
| `docs-dev/DEVELOPMENT-ADMIN.md` §11 | 快照重写（前端接线轮完成 / E2E 烟雾通过 / 四页占位待续批 / 契约缺口两处记账） |
| `AGENTS.md` §5 | 快照新增前端接线轮完成段 |

### 删除

| 项 | 原因 |
|---|---|
| `web/src/mock/`、msw 依赖 | 后端实现完成，mock 退役（裁定：退役就删干净，不留回退两套数据源） |

## 2026-12-11 · 框架组件对标分析

**依据存档**：[archive/2026-12-11-框架组件对标分析.md](archive/2026-12-11-框架组件对标分析.md)

### 新增

- 

### 修改

- 

### 删除

-

## 2026-12-11 · 框架联动批次实施（v3.11.0）

**依据存档**：[archive/2026-12-11-框架联动批次实施.md](archive/2026-12-11-框架联动批次实施.md)
（同日另有对标分析存档：`2026-12-11-框架组件对标分析.md`，其实施部分由本轮落地，
其中「现状」两处过期——UiPopover items 模式已是菜单语义、UiPagination 页码组已存在——
本轮核对后收敛范围，未新建 UiDropdownMenu、未改 UiPagination。）

### 新增

| 位置 | 内容 |
|---|---|
| `src/vue/components/UiBadge.vue` | 状态标签，六档语气，样式复用 `.tag` 类 |
| `src/vue/components/UiSeparator.vue` | 分割线，横向 `<hr>` / 纵向 `role="separator"` |
| `src/vue/components/UiAlert.vue` | 行内提示四档语气，error 打断播报，图标自动，`#actions` 动作区 |
| `src/vue/components/UiScrollArea.vue` | 细轨滚动条 + region 键盘可达（传 label 才有） |
| `src/styles/tokens.css` | 侧栏独立令牌族五槽（默认引用语义令牌，观感零变化）；`--chart-1..5`（引用语义色）；`--content-max: 1440px` |
| `src/styles/layout.css` | `.divider--v` 竖向分割线 |
| `src/styles/components.css` | `.alert` 族（语义四档 bg/text 配对）；`:where(.alert__actions) :where(.btn)` 兜默认墨（深色实测 2.96:1 → 修复，:where 归零特异性不抢变体） |
| `src/styles/components-structure.css` | `.scroll-area` 族；`.card__head / __heading / __desc / __actions` 结构化头部；侧栏内部类改引 sidebar 令牌族 |
| `docs-dev/components/{badge,separator,alert,scroll-area}.md` | 四份组件页（六段齐全） |
| `docs/src/docs/demos/Demo{Badge,Separator,Alert,ScrollArea}.vue` | 四个演示岛；DemoAlert 的重试按钮接真实交互（error→success 翻转，走查抓出「能点必须真能点」违例后补） |
| `src/vue/__tests__/{badge,separator,alert,scroll-area}.spec.ts` | 四份单测；card/drawer spec 追加结构化头部与 xl 档 |
| `DEVELOPMENT.md` §6 | build 链序规矩：`build:types` 必须排在 `vite build` 之后（清 outDir），types 死指针的根因成文 |

### 修改

| 位置 | 改动 |
|---|---|
| `src/styles/components-overlay.css` | 抽屉桌面档 md 380→480、lg 520→560、新增 xl=600；窄屏 ≤640px 整体改贴底 bottom sheet（86dvh 封顶、顶角 12px、sheet 动画） |
| `src/vue/components/UiDrawer.vue` | `DrawerSize` 加 `"xl"` |
| `src/vue/components/UiCard.vue` | `description` 属性 / `#description` / `#actions`；头部三件都不传时 DOM 不变 |
| `src/vue/components/UiDataTable.vue` + `table-context.ts` | `DataTableColumn.width` 列宽提示；操作列约定进组件页 |
| `src/vue/index.ts` | 四件新组件导出（含类型） |
| `package.json` | `build` 追加 `build:types`（排最后）；版本 3.11.0 |
| `docs/src/docs/demos/DemoBlockShell.vue` + `docs/block-shell.html` | 内容区容器查询排宽配方（两处同源过 check-blocks） |
| `docs/src/docs/demos/DemoDataTable.vue` + `DemoExtras.ts` | `actions` 变体（UiBadge 状态列 + 操作列 + 行内菜单） |
| `docs/charts.html` | 图表色板两处旧结论改写：五槽令牌为 ≤5 系列默认路径，六色候选值保留 |
| `docs-dev/components/{card,data-table,drawer}.md` | 三页同步加深内容 |
| `README.md` / `ARCHITECTURE.md` / `starter/package.json` / `docs/index.html` / `docs/src/docs/site.ts` | 安装命令与版本号 v3.11.0 |

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |（admin 的 ui-standards.d.ts 垫片等 admin 钉 v3.11.0 后由接线轮删）。

## 2026-12-12 · 走查回访修复（并入未发布的 v3.11.0）

**依据存档**：[archive/2026-12-12-走查回访修复.md](archive/2026-12-12-走查回访修复.md)
（维护者真机查看 v3.11.0 后回访四点，逐条讨论后落地，不发新号。）

### 新增

- 无

### 修改

| 位置 | 改动 |
|---|---|
| `docs-dev/components/scroll-area.md` | ② 基础用法改「父容器限定」主例（flex 剩余空间 + min-height:0）；写明演示的 max-height 是舞台需要。组件不动 |
| `src/styles/components-structure.css` | 卡片头部：动作区 `margin-top: -2px` 中心对齐标题行（28px 行 vs 32px 控件的机制）；副题 `margin-bottom: space-3` 与正文拉开分组间距。标题色核实已用 `--text-heading`（文字梯度顶档）不动 |
| `docs/src/docs/demos/DemoDataTable.vue` | 操作列触发器根因修复：内容误放默认插槽（items 模式下是面板内容），触发器成了空按钮——改为 `#trigger` 放裸 UiIcon + `class="icon-btn icon-btn--sm"` 挂 Popover 根（32px ghost） |
| `docs-dev/components/data-table.md` | 操作列示例同步规范触发器写法 + 警示注释 |
| `src/styles/components-overlay.css` | 抽屉与模态窄屏贴底块 `100vw` → `100%`：实测 500px 视口（经典滚动条 15px）下面板右缘溢出可视区 15px，右顶角被滚动条盖成直角；vw 含滚动条宽而 fixed 包含块不含（机制进存档） |
| `docs/src/docs/demos/DemoScrollArea.vue` + 注册 + `scroll-area.md` | ② 基础用法补渲染演示 `scroll-area-shell`（壳定高 + 头部固定 + 滚动区 flex 拿剩余）——维护者指出「有代码没显示效果」；全量审计 59 页后仅此一处缺口（其余 ② 的效果在 ① 或片段不可渲染），不立「② 必须挂演示」的通用规矩 |
| `DemoExtras.ts`（DemoCard head 变体）+ `card.md` | 维护者多轮回访打磨动作区：①「按钮还是大」——规格已到头（btn--sm 即文字按钮最小档，无 mini 档），体积感来自描边底色，改 `btn--text`，规矩成文：头部动作区用轻语气控件，描边/实心抢标题视觉；②「动作配图标」——改 `UiButton tone="text" size="sm" icon="columns"` 组件写法（raw button 换组件，icon 接线由组件保证），规矩补全：带文字的动作配图标，一排纯文字按钮显得乱 |

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |

## 2026-12-12 · admin钉版与页面装配续批

**依据存档**：[archive/2026-12-12-admin钉版与页面装配续批.md](archive/2026-12-12-admin钉版与页面装配续批.md)

### 新增

| 位置 | 内容 |
|---|---|
| `qingluan-admin/server/src/main/java/com/qingluan/admin/role/` | **角色域后端补齐**（实现轮漏掉、测试也未覆盖——「41 条全实现」对该域不实，前端一调即 500 才暴露）：RoleController + RoleService 四条契约、权限点白名单 20 键与种子同源、内置不可删、删除先摘成员关联、变更入审计 |
| `qingluan-admin/server/src/test/java/com/qingluan/admin/RoleDomainIntegrationTest.java` | 角色域集成测试四条（列表计数 / 新增校验与重名 / 编辑重建关联 / 内置保护与成员摘除）；另修 AuthFlow 两处过期断言（hint 含 admin 为接线轮裁定，旧断言过期两轮没人发现——接线轮没跑后端测试） |
| `qingluan-admin/web/src/pages/RolesPage.vue` | 角色管理：列表（权限点计数 / 内置 tag / ⋮ 菜单）+ 编辑抽屉（权限点六分组，Payload 分区块）+ 删除弹窗 |
| `qingluan-admin/web/src/pages/AuditPage.vue` | 审计：双页签 + 结果筛选 chips + 登录结果 UiBadge + CSV 导出 |
| `qingluan-admin/web/src/pages/ProfilePage.vue` | 个人中心三分区块：资料（头像）/ 界面偏好（保存写服务端）/ 改密 |
| `qingluan-admin/web/src/pages/UserDetailPage.vue` | 用户详情对账单风格：单据头 + 键值对 + 角色 tag + 登录痕迹（page:audit 裁剪）+ 时间线 |
| `DEVELOPMENT-ADMIN.md` §8.9 | 视觉方向裁定：shadcn-admin 纪律 + Payload 分区块融合，落地判据「1 秒分区」 |

### 修改

| 位置 | 改动 |
|---|---|
| `qingluan-admin/web/package.json` | ui-standards 钉 v3.11.0（npm 对 git 依赖改 spec 不自动重解析——须显式 install，凭「up to date」会拿旧版）；垫片 ui-standards.d.ts 删除，真类型收窄走 asRow 出口 |
| `qingluan-admin/web/src/api/client.ts` | 补 `download`（鉴权流式下载，错误按 JSON 解析中文错误） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 铃铛未读换 UiBadge；内容区抄容器查询排宽配方 |
| 四页页头 | UiPageHead fluid compact 替换朴素 h1（工作台 / 用户管理 / 站内信 / 系统设置） |
| 本仓 git | 发版提交 ec6d5c6 + tag v3.11.0；公开导出 472f433 + tag，gitee/github 双推 |

### 删除

- 无

### 追加（同日下半轮：偏好闭环 + v3.11.1 patch + MP 陷阱）

| 位置 | 内容 |
|---|---|
| `qingluan-admin/web/src/composables/usePreferenceSync.ts` | **偏好启动同步器**（§8.8 胶水件）：me.preference → html 属性 + 框架 init 脚本同键的本地存储（防闪缓存）；接进 auth store 的 ensureMe / login 两个咽喉点；custom 主色超出预置清单时下次首屏被框架 init 剥回默认——与框架口径一致，不另造持久化 |
| 本仓 `src/vue/index.ts` + 版本 v3.11.1 | **patch 出号**：补导出 `PopoverEntry` 族五类型 + `THEME_ATTRIBUTE`（typed 消费方缺口）；公开导出 adf796b + tag 双推 |
| `qingluan-admin/server/.../profile/ProfileService.java` | **MP null 更新陷阱修复**：updateById 默认忽略 null 字段，预置切回默认时 presetId 清不掉（kind=default 带残留 presetId 的矛盾数据，真机抓到）；改 LambdaUpdateWrapper 显式置空，真机往返验证 |
| 真机验证记录 | 偏好全链路（选色 → 保存服务端 → 硬刷新 → 同步器回放 data-brand + 存储 + 主色实值）；CSV 接口字节级验证（BOM 三字节在位 + Content-Disposition 文件名解析）；登录流实测（hint 真实点击） |
| 公开仓泄漏事故与回滚 | 第一次 v3.11.1 导出泄漏扫描失败但**提交与 tag 已先行落盘**（脚本顺序缺陷），泄漏的 UsersPage 注释进了公开历史并被推送；回滚：公开仓 reset 到 v3.11.0 重导 + 删 tag 强推修正（暴露窗口数分钟、无消费方）。**脚本顺序缺陷要修：先扫描后提交** |
| 真机夹具缺陷记账 | AuthFlow 测试 JVM 的首启发放覆写 `data/admin-password.txt`，与 demo 服务器共用 data/ 工作目录——hint 口令与演示库哈希错位、登录静默失败；测试应改用临时目录（待修） |

### 追加（同日第四轮：侧栏分组弱化，v3.11.3）

| 位置 | 内容 |
|---|---|
| 本仓 `components-structure.css` + 版本 v3.11.3 | 侧栏分组标题字重 semibold → regular——分组标题是「分区标记」不是正文，弱化靠字重（Payload 同款观感）；颜色保持次要色（不进 muted 的硬规矩不变） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 分组重排：工作台裸放顶部（无组标题——单项成组失衡），管理五项保留组标记（无标题分组 UiSideNav 天然支持） |

### 追加（同日第五轮：v3.11.4 重打）

| 位置 | 内容 |
|---|---|
| 本仓 `UiSideNav.vue` + `tokens.css` + `components-structure.css` + 版本 v3.11.4（tag 重打） | 分组间 UiSeparator（`groupIndex > 0` 渲染，描边跟随 --border-sidebar）；侧栏族补 faint 槽、组标题切 faint 色（4.5:1 压线过 AA）——维护者要求的颜色弱化落点。**分割线顶到侧栏左右边缘**：负外边距抵消滚动容器横向内边距（--side-nav-pad 随档自适应），两端留缝就不是分割线（维护者指认后修正，CSSOM 几何验证 flush） |
| 过程教训 | ① 多文件 python 批量编辑在中间断言失败时整体不落盘——UiSideNav 模板修复活了、tokens/CSS 两文件静默丢失，v3.11.4 首次发版缺了半截，真值核查（逐文件 grep + git show tag）才暴露；② tag 已推远端后重打：导出仓 reset 重导 + 删远端 tag 再推（复用泄漏回滚程序）；③ **npm 对 git 依赖的 tag→sha 解析被 package-lock 钉死**——同 spec 字符串重装会复用锁里的旧 commit（tag 重打后内容不更新，admin 侧分割线「没变化」的真正根因），解法 = 删锁条目 + 删包目录强制重解析 |

### 追加（同日第三轮：密度档 + 顶栏重排，v3.11.2）

| 位置 | 内容 |
|---|---|
| 本仓 `UiPageHead.vue` + `components-structure.css` | `dense` 密集档：标题降界面级 h3 + 留白压平——维护者指认「顶栏 + 页头重复占高」（1440 首屏对比 Payload）；UiSideNav 暴露 `toggleMode()`（顶栏外部开关与侧栏内按钮走同一方法，不碰 responsiveMode） |
| `qingluan-admin/web` 重钉 v3.11.2 | ShellLayout 顶栏重排：形态开关常驻左段（full↔mini 经 ref 调 toggleMode，抽屉态换把手）+ 面包屑随行；四页页头加 dense |

## 2026-12-14 · admin页面清单与权限编辑器轮

**依据存档**：[archive/2026-12-14-admin页面清单与权限编辑器轮.md](archive/2026-12-14-admin页面清单与权限编辑器轮.md)

### 新增

- 框架 v3.11.5：UiTree `cascadeOnly` 聚合子级（5 条组件测试）；
  UiDataTable `framed` 聚合外框（1 条结构测试）；组件页两份同步
- 框架 v3.11.6：表格五项对齐 shadcn-admin（同色同宽/表头去背景
  sticky 保底/首列全色/排序图标/密度作用域），1 条结构测试，全量
  809 绿；**图标优先原则成文**（语义可图标化一律图标/语言性内容
  不硬换/纯图标必带 aria-label）
- admin：`nav.config.ts` 页面清单唯一真源（菜单/路由/白名单四方
  派生）；`scripts/check-nav.mjs` 四方对账（含负向自测）；角色权限
  整页编辑器（左树右面板 + 搜索 + 组级整勾 + 保存往返真机验证）；
  角色信息抽屉瘦身、新增角色直跳配置页
- server：GET /roles/{id}（契约 0.3.0）+ 集成测试⑤；V901 清退
  幻影权限点 page:org；mvn 33 绿
- 发版节点：框架 v3.11.5 / v3.11.6 公开导出双推；admin/v0.2.0
  （钉 v3.11.5）→ admin/v0.2.1（钉 v3.11.6）

### 修改

- ShellLayout 菜单装配改消费清单（删 NAV_ITEMS/PATH_BY_ID）；
  路由表清单页由清单生成（组件映射失配启动即抛错）
- 表格样式（components.css）：表头规格全局演进（去背景/fs-ui/
  fw-medium），密度三件与首列色翻转为 `.datatable` 作用域——
  文档站裸表口径不动

### 删除

- 幻影权限点 page:org（白名单/种子/V901 三处）；ShellLayout 的
  NAV_ITEMS 常量与 PATH_BY_ID 映射

### 过程教训（记账）

- **TaskStop 不杀 node 子进程**：孤儿 vite 持 5174 服务旧框架、
  新实例静默挤 5175，假阳性骗过两道检查——换依赖后按 PID 杀
  进程树 + 以行为动作验证
- **npm file: 软链路径多一层直指盘根**（先 ls 验一眼再 install）
- **grep 字符类在大写处截断**造出契约漂移假象——对账交给脚本
- **导出脚本泄漏报告晚于提交**（既有缺陷）：本轮两段跑法绕过
  （先无 flag 扫描，0 命中再 --commit --tag），脚本待修

## 2026-12-15 · 页头动作槽

**依据存档**：[archive/2026-12-15-页头动作槽.md](archive/2026-12-15-页头动作槽.md)

### 新增

- 框架 v3.11.7：UiPageHead `#actions` 插槽（页面主动作与标题/导语
  同行右对齐，无槽零回归，2 条结构测试，组件页插槽表同步）
- admin 四页接入：新增角色/新增用户/写消息/导出 CSV 上标题行，
  页头到表格 122px → 43px（角色页实测）；面包屑裁定为留（shadcn
  顶栏无面包屑，不对称比较；详情页导航价值真实）
- lead 文案按页清理：角色管理教学句删除，审计/设置/用户页运营句
  保留；RolesPage 删除反馈回归 toast（useToast 通路）
- UsersPage 补 user:add 按钮级权限门（此前缺失）
- 发版节点：框架 v3.11.7 公开导出双推；admin/v0.2.2 钉 v3.11.7

## 2026-12-15 · 按钮重整与控件阶梯

**依据存档**：[archive/2026-12-15-按钮重整与控件阶梯.md](archive/2026-12-15-按钮重整与控件阶梯.md)

### 新增

- 框架 v3.11.8：主按钮摘深色 `--solid-ring` 白边（token 保留，
  SideNav 滑块兜底仍用）；**控件阶梯重对齐 32/36/40**（对齐 shadcn
  h-8/h-9/h-10，整组一起动不破成组契约），默认档圆角按既有判据
  回落 8px；admin 四页动作按钮配对应图标（plus/send/download/
  search，表单提交类保持纯文本）
- 发版节点：框架 v3.11.8 公开导出双推（github 两次瞬断第三次
  成功）；admin/v0.2.3 钉 v3.11.8

### 修改

- tokens.css 控件阶梯注释整段重写（记录 40→36 重对齐理由与 34px
  旧教训的延续）；button/input/stepper/switch/textarea 五份组件页
  与两份 demo 的阶梯数值同步 32/36/40
- UsersPage 补 user:add 按钮级权限门（此前缺失，行内其余按钮
  随后续轮次）

## 2026-12-15 · 状态徽标与悬停软化

**依据存档**：[archive/2026-12-15-状态徽标与悬停软化.md](archive/2026-12-15-状态徽标与悬停软化.md)

### 新增

- 框架 v3.11.9：UiBadge `variant: soft | outline`（outline 一条
  currentColor 规则六档 tone 免费获得；图标走默认插槽不加 API，
  2 条结构测试）；`--surface-hover` 行悬停软化档（color-mix 引用
  neutral-100，深色自动跟随）；**对比度验收重跑通过**；组件页
  插槽表与用法同步
- admin：状态列全面换 outline + 语义图标（用户/审计 circle-check
  与 circle-x、内置与角色标签 brand outline 纯文字），映射表落
  页面级（状态语义是业务的，框架不内置）
- 演示宇宙：V900 王总监 → 王志远（职务不进名称字段，登录名/id/
  审计/站内信全链同步）；追加 admin 收件两封（一读一未读，铃铛
  角标开盒即有真实数据）
- 发版节点：框架 v3.11.9 公开导出双推（github 两次瞬断后补推
  成功）；admin/v0.2.5 钉 v3.11.9

### 追加（同日修正轮：v3.11.10——v3.11.9 两个视觉缺陷）

| 位置 | 内容 |
|---|---|
| 本仓 `components.css` + `UiBadge.vue` + badge.md | outline 描边 currentColor → **--border-subtle**（深色下 currentColor 是亮色圈，语义文字越亮描边越亮，喧宾夺主；改与行线同源同弱度，语义由文字色承担）；--surface-hover 引用 neutral-100 → **--surface-subtle 半透明**（中性原阶不随深浅翻转，深色下混出半透明白洗、悬停反而变亮；改引 surface-subtle 让深色跟随生成器覆盖）。均维护者真机指认。描边弱化后实测与行线同色同弱度 |
| `qingluan-admin/web` 钉 v3.11.10（admin/v0.2.6） | 演示宇宙修正（王志远 + admin 收件）随 v3.11.9 已生效，本轮仅重钉 |

## 2026-12-15 · 站内信附件全链 + 目录选人（admin/v0.3.0）

**依据存档**：[archive/2026-12-15-页头动作槽.md](archive/2026-12-15-页头动作槽.md) 同日续轮

### 新增

- 契约 0.4.0：GET /messages/directory（message:send，与 page:user
  解耦——能发信就能选人），DirectoryDept 嵌套 schema
- server：directory 端点（部门树 + 直属人员，sort_order/姓名排序）
  + 集成测试⑤b（形状 + 无权限 403），34 绿；DemoAttachmentBootstrap
  （demo 档启动实体化种子附件——V900 只能种元数据行，字节实体迁移
  写不了文件系统，附件下载开盒即可用）
- V900：巡检报告附件种子（file f-01 + m-07 附件消息 + 引用行 +
  admin 未读收件）；王总监 → 王志远（职务不进名称字段，全链同步）
- web：站内信页重写——lead 删、UiTabs pill 形态、写消息抽屉三块
  铺满高度（内容/附件 ≤5 上传可移除/部门树选人跨部门累积）、详情
  居中 Modal（附件下载）、内容 hover 品牌色；UsersPage 补 user:add
  按钮级权限门
- 发版节点：admin/v0.3.0 钉框架 v3.11.10

### 修改

- 发送抽屉选人数据源从 /users?size=200（page:user 门）切到
  /messages/directory（message:send 门）——契约记账的选人缺口闭环

## 2026-12-15 · 站内信选人区与二次确认补课

**依据存档**：[archive/2026-12-15-站内信选人区与二次确认补课.md](archive/2026-12-15-站内信选人区与二次确认补课.md)

### 新增

- 消息删除确认弹窗（ok-type danger + okLoading，取消/确定两路径
  真机验过）；重置密码两段弹窗——确认段（确定重置/取消）→ 结果段
  （新口令仅显示一次/知道了）同窗切换，doReset 死接线修复
  （askResetOpen 无人调用，原弹窗永远卡「正在生成新口令…」）。
  E2E 回访实锤：5ddda11 的「二次确认三处」只有退出登录是真的。

### 修改

- 写消息抽屉选人区竖分割线贯通：抽屉体底内边距归零，竖线精确落
  页脚上沿（pickerBottom = footTop，gap 0）。scoped `:deep` 打不中
  传送内容（UiDrawer Teleport 根不继承页面作用域 id，规则在场、
  选择器永不匹配）→ 全局规则 `.drawer__body:has(.messages__picker)`
  锚定，口径进 drawer.md ⑤ 边界。
- hide-cancel 幽灵属性清退：UiModal 无此 prop（取消按钮显隐 =
  cancel-text 空串），写错被 Vue 当透明 attr 静默无效——admin 三处
  存量（消息详情/回执/重置）改正，口径进 modal.md ⑤ 边界。
- AGENTS.md 待办第 1 条扩充：插槽名/prop 名写错都静默。
- 发版节点：admin/v0.3.2（打在 8a434e0）；框架 v3.11.11 文档补课
  patch 双推。 

## 2026-12-15 · 分段计数角标插槽 + 页签未读徽标（v3.11.12/13 + admin/v0.3.3）

**依据存档**：[archive/2026-12-15-站内信选人区与二次确认补课.md](archive/2026-12-15-站内信选人区与二次确认补课.md) 同日续轮

### 新增

- 框架 v3.11.12：UiSegmented `#option` 作用域插槽（`{ option, active }`）
  ——原「没有插槽、放不了计数角标」的边界随 admin 站内信页签未读数
  真实需求翻案；不传插槽仍渲染 label 文字零回归（81 测试含回归
  保护），滑钮几何量在按钮元素上不受插槽影响；组件页补「计数角标」
  演示段

### 修改

- v3.11.13：演示与文档代码块补 active 分流口径——soft 暗红底压在
  品牌色选中底上发脏（真机实测），选中段换 outline（currentColor
  白描边白字），未选中段保持 soft 红提示；admin 不重钉（纯演示/
  文档改动）
- admin/v0.3.3：站内信页签未读数从括号文字换 UiBadge（#option 插槽
  + active 分流），钉框架 v3.11.12。**钉版教训再证**：npm 对 git
  依赖改 spec 后普通 install 不重解析（lock 仍指旧 commit），须命令
  行显式 spec install 强制重解析
- **demo 库口令失配救援**（数据事故，非代码）：admin 登录被拒——
  库内发放标记停在 14:00（恢复初始随重发），口令文件却是 15:48
  生成（疑似双进程竞态发放只落了文件没落库）。AUTO_SERVER=TRUE 并
  连 H2 直接把文件口令的 bcrypt 写回 admin 行，免停服恢复。hint 与
  实际口令失配的排障入口：先种子账号登录分流，再查库核对标记与
  文件时间戳

## 2026-12-16 · 视觉定标-shadcn对齐批次

**依据存档**：[archive/2026-12-16-视觉定标-shadcn对齐批次.md](archive/2026-12-16-视觉定标-shadcn对齐批次.md)

机制先行：admin v1 暂停后的开发模式重立——令牌真源 = shadcn/ui（钉
`e6e247e`）、装配锚 = shadcn-admin（钉 `de00d9a`）、#3 Shadcnblocks 后置对标 +
缺口检查表；六裁定槽（A 画布/B 灰阶/C 阴影/D 主按钮 保现值，E 开关勾选/F 侧栏
采 shadcn 密度）+ 非裁定槽按胜负手规则采。对齐批次一次性落地：

### 新增

- `--fs-title: 18px`：浮层标题档（模态/抽屉标题统一一档，shadcn text-lg 同值）；
  界面级字阶 4 档 → 5 档
- 全局滚动条收细（base.css：`scrollbar-width: thin` + 边框色，shadcn 对齐）

### 修改

- `tokens.css` + `color-core.mjs`（同步改，生成器比对护栏要求两处一致）：
  neutral-200 `#ededed`→`#e3e3e3`（≈shadcn --border 明度档）；radius-xl 12→14、
  radius-card 16→14（模态与卡片收敛一档）；控件 px-lg 20→24、控件圆角三档统一 8
- 控件描边单级化：input/textarea/select/trigger/chips/choice-card 从
  border-default 统一到 border-subtle；default 降级为悬停加深/空态虚线的强调档；
  输入件 + choice__mark 加 shadow-xs
- switch 44×24→32×18（thumb 16，sm 28×16/12）、checkbox 18→16px（radius 维持 4）
- 表格单元格 10/13→8/12（密度 + 修 13px 网格漂移）；浮层族圆角统一 8
  （面板 12→8、菜单项 8→6、tooltip 6→8）；侧栏 item 高 36→32、圆角 6→8
- 浮层标题：模态 fs-h4(20)→fs-title(18)、抽屉 fs-body(16)→fs-title(18)
- 徽章内边距 3/9→3/8（落 4px 网格）
- `check-overflow.mjs` 骨架屏断言改稳健写法：媒体位圆角对照卡片**实测值**，
  不再写死 16（定标后卡片 14 时旧断言误报，本轮实录）；顺带抓到 form.html
  lead 还停在 32/40/48 旧阶梯——12-15 轮漏改，一并修正
- 文档站同步：colors（灰阶 hex + 边框表）/surfaces（边框档位职责、圆角刻度
  注记、嵌套圆角算例、八组配方数值）/typography（5 档 + title 行 + 48px→40px）/
  form（lead 三号阶梯 32/36/40）；switch.md、popover.md 两处 md 源；
  59 组件页 + 类名索引再生

### 删除

- 无

### 验证

- check 全绿（含 zip 自洽 3.11.14）/ build+types 绿 / 815 测试全绿 /
  overflow 重跑通过 / contrast 双模式待后台回执
- 待办：admin file: 依赖真机走查四类型页 → v3.12.0 出号（走查记账后）

### 回访修正（用户真机走查反馈，同日）

- **开关小号档拨钮下偏隙**：sm 变体只覆盖尺寸没覆盖定位（轨道 16 装
  12 拨钮仍停 1px 定位，下方 3px 缝）。修：sm 定位 2px + 移动 12px；
  教训写进 CSS 注释——改变体尺寸必须连定位一起改
- **单选圆点半像素偏移**：几何对称但间隙 4.5 落半像素，渲染偏移。
  修：圆点 7→8px（间隙整数化 + 8/16 与 shadcn 同比例）
- **framed 双缺口**：配方泛化 `.tablewrap--framed`（UiTable/UiDataTable
  共享一份），UiTable 加 `framed` 属性，两个 md 各补外框演示 + UiTable
  属性行补 `framed`
- `.ck`（树勾选/行勾选）对齐 choice__mark 新配方（border-subtle +
  shadow-xs）——勾选框只有一个长相
- 三处旧值残留：开关注释（44×24）、卡片配方注释（圆角 16）、
  switch.md 小号标题（32px）
- 定标漏扫两处差异记偏差保留：alert 圆角（shadcn 10 / 我方 8）、
  页码按钮（shadcn 36 / 我方 32），理由进存档
- 演示注册：DemoTable/DemoDataTable 各加 framed 变体 + index.ts 两行 

### admin 走查（v3.12.0 定标真机验证，同日）

**依据存档**：[archive/2026-12-16-admin走查-v3.12.0定标真机验证.md](archive/2026-12-16-admin走查-v3.12.0定标真机验证.md)

- admin 钉 `ui-standards@v3.12.0` 真装验证（lock 解析到发布提交 cdec435）；
- 九页验收单 × 浅深两模式全过：定标观感全部落地（卡片 14、控件密度、
  浮层圆角 8、页签红点右上、细滚动条、浮层标题 18）
- **红档 2 处当场修**（admin/v0.3.5）：站内信视角切换不重拉数据
  （UiSegmented 只切模板分支，watch(box) 补拉）；回执接口错误静默吞掉
  （try/catch + toast.error，装配约定「反馈一律 toast」）
- 停车场 4 条（详情页孤儿路由 / 恢复初始按钮危险语义 / 偏好当前值不可见 /
  403/404 顺延）+ 观察项 2 条（IAB 自动化点击怪癖、首登强制改密未触发）
  → 批末会与维护者修改清单合并裁决
- 改密闭环实测：改密 → 跳登录带 redirect → 全会话作废 → 新口令登录成功；
  演示库 admin 口令已改为 `Ql@Walk#2026`（hint 实时同步），口令文件失效

### 批末裁决（走查停车场，同日）

**依据存档**：[archive/2026-12-16-admin走查-v3.12.0定标真机验证.md](archive/2026-12-16-admin走查-v3.12.0定标真机验证.md)

维护者逐条裁定停车场四项：

1. 用户详情孤儿路由——**保留不动**，入口等「后面会用到」时再加（记账防丢失）
2. 恢复初始确认钮——**跟从 danger 语义**：框架 UiModal 本有 `okType:"danger"`
   档（admin 没传），admin 侧补 `ok-type="danger"`，零框架改动
3. 偏好当前值不可见——**框架层补能力**：UiDarkModeToggle/UiBrandPicker 新增
   `show-value`（描边小号钮带当前值文字，默认关零回归）→ 框架 v3.12.1，
   admin 个人中心两行接入 → admin/v0.3.6
4. 403/404 抽查——**顺延**，后续调整时一并走

复验：偏好行显示「跟随系统（深色）」「默认」；确认恢复钮 danger 红实心。

## 2026-12-17 · UiCountBadge 计数角标组件——三处收编（v3.13.0 + admin/v0.3.7）

**依据存档**：[archive/2026-12-16-admin走查-v3.12.0定标真机验证.md](archive/2026-12-16-admin走查-v3.12.0定标真机验证.md)（维护者走查后提出「badge 方形不醒目」三连问，讨论裁定走 A 案：框架补组件 + 全量收编）

背景：计数角标在框架里没有组件——侧栏 `.side-nav__badge`、页签
`.tabs__count`、admin 铃铛（拿 UiBadge tone=error 的 soft 形态冒充）
三处各写各的，文档也没有「角标」条目，维护者找 badge 找不到是必然。

### 新增

- `UiCountBadge` 计数角标组件：胶囊 18px（单字符即圆）、字 fs-xs/600、
  白字；`tone` 双档（danger 警示红 / neutral 中性灰——页签菜单成排的
  安静计数，全刷红就是噪音）；`max` 截断**默认关**（页签的精确计数
  128 项不能糊成 99+，通知场景显式传 :max="99"——首测发现的
  设计修正）；默认插槽配 `.u-sr-only` 给读屏补单位
- 令牌 `--badge-count-bg: #bd3d37` **固定警示红双模式同值**：不引用
  语义 main——语义红深色被生成器提亮成浅色，白字压提亮红只剩
  ~1.8:1，角标闷成粉块（维护者看到的「不醒目」根源）。机器核算：
  白字压底 5.40:1、压深色画布 3.09:1。与节假日红同类的「固定警示红」
  裁定：语义各异，各自漂移互不牵连
- 组件页 count-badge.md（六段契约 + 三演示）+ badge.md 互链
  「标签 ≠ 角标」
- count-badge.spec.ts 六例

### 修改

- 收编三处：UiTabs 计数（原 .tabs__count）、SideNavNode /
  SideNavFlyoutItems 角标（原 .side-nav__badge）换用组件，
  **选中态反色规则保留**（选中药丸/实心块上的计数跟着反色，选择器
  改指 .count-badge）；两处散装 CSS 删除
- badge.md / dark-mode-toggle.md / brand-picker.md 属性文档随组件同步
- admin 铃铛：UiBadge tone=error → UiCountBadge :max=99（定位壳保留）
- admin 钉 v3.13.0

### 设计修正（首测自抓）

- 首版把 max 默认 99，测试当场翻车：页签 128 项被截成 99+——精确计数
  与通知近似是两种需求，截断改显式选择
- 中文读屏念「128项」不需要拉丁空格，断言随实际渲染修正

### 验证

- check 全绿（60 组件页）/ build+types / 822 测试全绿 / overflow +
  contrast 后台回执见提交前确认
- 发布链：v3.13.0 tag + 导出双推（文档站随推随部署）+ admin/v0.3.7

### UiCountBadge 补 dot 纯点形态（v3.13.1 + admin/v0.3.8）

维护者追问「要不要纯红点状态」——有真实消费者：站内信页签的手搓红点
`.messages__dot`（7px 裸 i 元素）正是第四处散装。裁定用 `dot` 属性
（显式）而非「不传数字变点」（隐式：与「空=不渲染」规则打架，类型也放宽）。

- 组件：`dot` 布尔（8px 圆、无数字——存在提示，数量不重要），
  `value` 随之改可选；tone 双档照旧（红点/灰点）
- 文档：① 外观补纯点演示段、③ 属性表、⑤ 边界补「计数与点是两种语义」
  （计数答「有几条」，点答「有没有」）
- admin：页签红点收编（定位壳保留，视觉全交组件）；教训实录——换组件
  漏 import，Vue 静默不渲染无报错（待办「静默失效」家族 +1：组件缺失版）
- 复验：页签 8×8 正圆警示红落文字右上角；铃铛 18px 计数无回归

### 复选框收编 + 反馈约定归位 + 档外字号清零（admin/v0.4.2）

**依据存档**：[archive/2026-12-16-admin走查-v3.12.0定标真机验证.md](archive/2026-12-16-admin走查-v3.12.0定标真机验证.md)（上笔提交时 cwd 错位漏写的记账，本笔补登）

- **裸复选框 ×5 → 框架 .choice 结构**：RolePermissionsPage ×3
  （整页授权含三态横杠 indeterminate / 单页 / 操作细配）、
  MessagesPage 选人列表、UsersPage 角色复选——浏览器默认蓝全部
  换品牌青，三态/读屏保留
- **反馈约定归位**：SettingsPage 保存反馈、ProfilePage 资料与头像
  反馈从内联文本 → toast（useToast 引入，补错误分支防静默吞错）；
  「初始口令仅显示一次」内联保留（特殊豁免）
- **档外字号清零**：admin 全源码 13px ×10 → var(--fs-sm)；
  重置口令 code 15px → fs-body + 等宽字形
- 复验：权限编辑器复选框品牌青与左树一致（真机截图）

### 三列表页翻页升级复杂格式（admin/v0.4.3）

维护者裁定：列表类都应有复杂翻页（页码+每页条数选择+跳页），表格下方居右。

- **站内信翻页 UI 补齐**：此前数据分页（page/size 传后端）但无翻页控件，
  仅显示第一页 20 条且无法翻页——双视角共用一份数据状态，翻页放表格后
- **用户管理/审计升级**：简版翻页（仅页码）→ 复杂格式（每页条数
  10/20/50 + 跳页输入），size 改 ref 支持选择器联动
- 三页翻页统一表格下方居右（scoped 样式）
- 模板 ref 解包教训实录：模板表达式里 page.value 会报 TS2551
  （模板自动解包，不需要 .value）

### 角色管理翻页补齐（admin/v0.4.4）

上批翻页升级漏了角色管理——「三列表页」清单对页面盘点不全（角色页当时
数据一次性全量拉取，误判为不需要翻页；角色量少也需要每页条数与窗口切片）。

- **客户端分页**：角色全量在本地（/roles 无分页），翻页只做窗口切片
  （pagedRows computed + size 10/20/50 + 单页常驻）
- **越界钳制**：行数收缩（末页唯一行被删 / 每页条数变大）后窗口可能
  悬空出空表——watch(totalPages) 钳回最后一页，条数变化回第 1 页
- **又一次漏 import**：UiPagination 用了没导，Vue 静默渲染原生
  `<uipagination>` 无报错——「静默失效」家族第二例（与页签红点同型），
  渲染层断言（DOM 探针）是唯一能抓住它的手段
- **顺带实锤版本盲区**：admin 子包 package.json 停在 0.3.6，v0.4.0 起
  四个标签连续漏 bump（对账脚本尚无 admin 子包规则——待办盲区这轮
  真咬了一口）。本版起手工对齐 0.4.4，check-version 补 admin 对账
  仍在待办清单

### 用户管理域大改：全栈批（admin/v0.5.0 + 框架 v3.13.2）

**定位纠偏后的第一批**：维护者裁定「这是落地开盒即用的产品，不是实验性
成品——该做的就做，不做记账拖延」。本批把「演示可砍」逻辑下线：批量
接口契约化（不再前端循环）、MFA 否决记账改立项（v0.6.0 待做）。

- **契约增量**：users 列表加 roleIds（逗号分隔多选 OR）；User schema 加
  isSystem；新端点 POST /users/batch-status（单事务全成全败，逐用户审计）
  与 DELETE /users/{id}（仅系统账号）；四条写路径补 409 LAST_ADMIN 语义。
  **顺手清掉契约 9 个存量 error**（nullable 3.0 语法 ×5 → 3.1 type 数组、
  message 死引用、auth 公开端点缺 security、DirectoryDept 定义错放
  parameters 段）——npx 升级 redocly 后现形，此前「redocly 全绿」是旧版
  工具的假绿。
- **自救账号不变式（last-admin）**：任意时刻「启用且拥有 page:user」的
  账号 ≥ 1，四条锁死路径统一校验——删系统账号 / 停用 / 摘角色 /
  **改角色权限集合**（RoleService，讨论中发现的第四路径）。锁定错误码
  LAST_ADMIN。终保险仍是既有离线重置命令。
- **admin 账号治理**：is_system 列（V3）+ V903 置位（**踩坑：V900 种子在
  V3 之后重插 admin 行，DEFAULT FALSE 覆盖置位——V3 的 UPDATE 是死代码，
  置位必须晚于种子**）；行内只留「删除」交棒，编辑/重置/停用全部禁用。
  **物理删除撞外键墙**（message 硬引用不可置空）→ 改 ghost 化交棒（V4
  deleted_at）：登录名立即释放（ghost-<id>）、口令资料清空、历史站内信
  与审计引用完整保留显示「已删除的系统账号」——与 GitHub @ghost 同款。
  契约 description 同步改「删除 = ghost 化」。
- **批量启停**：契约批量接口 + 逐用户审计（actor 同 target 异）；前端
  勾选含系统账号时整批禁用（后端 USER_SYSTEM_PROTECTED 整批拒绝兜底）；
  自锁语义扩展：批量含操作者自己整批 400。
- **页面大改**（T 字分割排版）：树卡片框退场，左右栏竖分割线贯通到底
  （页面级 grid 拉伸天然到底，不需要抽屉那次 Teleport 实测锚定）；
  虚拟根「全部部门」补「回到全量」入口（删页头 lead 副标题的连带缺口，
  不补则「当前范围在树里有明确体现」不成立）；树节点人数 = 子树累计
  （数据源 org/tree 的 users 数组，数字必须与点击后表格行数一致）；
  序号列跨页连续（(page-1)×size+i+1，页面侧拼字段不加框架 index 列）；
  勾选列开 UiDataTable selectable（框架能力页面没开，不是缺口）；状态
  筛选 UiSegmented 三段（互斥语义）；角色筛选 UiMultiSelect（带搜索
  多选浮层，A 方案——开关语义错位被否：三开关同开是「只看这三个」
  还是「排除」说不清）；双空态（被筛没 → 清除筛选 / 部门无人 → 回到
  全部部门，图标+动作走新 #empty 插槽）。
- **翻页条两段式**：总数居左（次要色）、控件居右——四页统一（用户/
  角色/站内信/审计）；审计页重复总数删；审计结果筛选 chips → segmented
  三段（chips 时代二值互斥却只给了两段，没「全部」退路口）。
- **框架 v3.13.2**：UiDataTable #empty 空态插槽（默认渲染不变）；
  check 绿 / 824 测试绿 / tag 双推验证。admin 重钉 3.13.2。
- **运维实录**：文件库已执行 V900+ 后补通用增量 → Flyway 拒绝乱序
  （Detected resolved migration not applied）→ demo 配置 out-of-order:
  true（增量幂等；交付版新库顺序执行不受影响）。
- 集成测试 8 项新增（UserAdminInvariantTest 独立库）：isSystem 可见 /
  roleIds OR 过滤 / 系统账号停用 409 / 业务用户删除 409 / 删唯一 admin
  409 / 批量语义三态 / 交棒全流程（授角色→会话作废重登→删 admin 204→
  登录名释放可重建） / 角色摘 page:user 409 + 保留放行。全量 42 绿。
  **测试设计教训**：操作者永远在幸存者集合里（能发请求说明有权限快照），
  停用/摘角色的 LAST_ADMIN 只能由第三方操作者触发——admin 自己停自己
  会先撞自锁 400，测不到不变式层；用 r-hr（人事专员）会话操作才打通。
- **组织架构页拆出再想**（维护者裁定：单独 vs 合并未定）；契约 org:add/
  edit/delete + 后端已就绪，page:org 清退记录（V901）里「拆独立组织页时
  随清单声明加回」的备忘继续有效。MFA（v0.6.0）已立项：TOTP 形态 +
  默认策略「仅管理员强制」待维护者最后确认。

**真机走查实录（admin/v0.5.0）**：深浅双模式全过（截图）。走查抓修四件——
① **org/tree 契约漂移实锤**：契约 DirectoryDept 写了 `users` 数组（required），
实现从没给过（树节点人数全 0 暴露）——后端补齐（ghost 行不计入活人名册），
这是「检查机制算不出内容对错」盲区的又一实例；② 树栏头「组织架构」与
UiTree label 重复渲染（栏头 div 删除，UiTree 的 field label 直接充当栏头）；
③ admin 姓名「系统」tag 换行挤落（nowrap 同行）；④ 批量弹窗文案动态读勾选
数（勾选清零后弹窗显示「0 人」坏文案——打开时刻固化快照）。另：根节点
人数 24 = headcount map 父子层都存值后全量 reduce 重复求和（改只取顶层）。
**表格行序观察**：orderByDesc(createdAt) 未生效于显示（admin 最老却在末行）
——存量行为非本批引入，记账待查。**JS click 陷阱家族 +1**：同一帧内连点
两行勾选，Vue 重渲染使第二个旧引用失效——分帧操作即正常，真实用户无此
问题（探测脚本口径，非产品 bug）。

### 口令夹具缺陷根治（admin/v0.5.1）——二次咬人当场修

维护者真机报「口令错误登不进」。取证链：库审计显示口令自 12-16 改密后
从未变过、发放标记仍是 12-15（**没有任何重新发放**）——`data/
admin-password.txt` 却在当天 16:34 被写入了 mem 库的随机口令。凶手是
**7 个 @SpringBootTest 测试类中漏配 `password-file` 的两个**
（SeedUniverseTest / PingIntegrationTest）：它们起新 mem 库时 bootstrap
走默认路径发放，把测试库的临时口令写进了 demo 服务器的口令文件——
正是上次记账过「测试应改临时目录待修」的同一夹具缺陷，当时只修了五个
集成测试类漏了这两个，二次咬人升级为当场修。**处置**：两类补配 target/
隔离 + 删除污染文件 + 全量复跑验证 data/ 不再被写（42 绿）。
**用户侧真相**：库口令一直有效（对齐过的那个），读被污染的文件试错才
登不进——「口令文件是发放时刻快照，改密即失效」的口径再次确认。

### admin 口令进登录页 hint——固定演示口令（admin/v0.5.2）

维护者报「登录页显示的口令是 Ql@Demo#2026（那是演示人物的）」——
**demo 模式下 admin 口令在 UI 上无任何可见来源**：原设计走口令文件
通道（接线轮裁定 admin 进 hint、hint 从文件读明文、改密回写文件），
但该通道三处皆坏——文件被测试污染过（v0.5.1）、改密即失效、已被删除。
**口令真相进库**：V904（demo 专属）把 admin 哈希固定为 Ql@Walk#2026
（取自真实改密后的有效值）+ must_change=FALSE + is_system=TRUE + 置
发放标记（bootstrap 启动时因标记在位跳过发放——随机口令不再覆盖固定
值，文件也不再写出）。hint 的 admin 条目改常量源
（AuthService.ADMIN_DEMO_PASSWORD），文件读写三处全删（通道退役）。
**AuthFlow 闭环钉住**：hint 口令真实登录成功——常量与种子哈希失同步
即测试红；六个测试类的 admin() 助手从读文件改常量（文件退役的最后
一批消费者）。**恢复初始连带修复**：DemoResetService 原来只重跑 V900
——V901+ 的治理增量（page:org 清退 / user:delete 授予 / is_system /
V904）全被软重装打回原形；改为按文件名序执行 db/demo 全部迁移，
admin 口令随 V904 回到固定值（不再随机漂移——本批的第二个坑顺手填掉）。
**实錄**：①V904 在文件库撞标记主键（老库 bootstrap 写过、测试库每轮
新建所以测试绿）——INSERT 改清后插；失败的迁移记录要手动清
flyway_schema_history 才能重跑；②**python replace 静默失败本会话咬人
四次**（测试 ③⑧⑫ 与 executeSeedScript）——replace 必须配 assert，
否则不匹配照样「ok」，行号法 + assert 是唯一可靠路径；③JSON 转义层
会把 python 源码的 `\n` 吃成真换行——文件里需要字面反斜杠时用
chr(92) 绕开。交付版不受影响：无 V904，首启随机发放照旧。

## 2026-12-18 · 几何语法批次①：选中语言统一浅染 + 分段控件外接盒归档

**依据存档**：[`archive/2026-12-18-几何语法批次-选中语言浅染与外接盒归档.md`](archive/2026-12-18-几何语法批次-选中语言浅染与外接盒归档.md)

### 改了什么（全部在基础层源码；admin 未动）

- **选中语言迁移**（品牌实心 → `--surface-tint-2` + `--text-on-tint`，与树选中
  同一配对）：`components-structure.css` 侧导航五处（主列选中、显式 hover、
  glide 胶囊、计数角标叠字色、mini 弹层触发器与列表项），随浅染退役左右两条
  3px 指示条；`components.css` 四处（分段选中 + glide、tabs pill 选中 + glide、
  btn-group pressed、checkline 选中 + 选中态 hover 显式覆盖）。控件态
  （勾选 / 开关 / 滑杆 / 进度）、主按钮、分页当前页保持实心不动（分页待议）。
- **分段控件外接盒归档**：`.segmented` 轨道底 `--surface-subtle` →
  `--control-track`（浅色 #f4f4f4 → #d9d9d9：页底上从 1.02:1 隐形变可见，
  深色与原渲染值几乎同值零回归）；圆角 `--radius-lg` → `--control-radius`；
  内件 `padding 6px` + 继承行高 24.5 → `line-height: 20px + padding 5px`，
  外接盒 42.5 → 36 全整数（实测四处同排控件渲染高一致）。tabs pill 轨道
  同款令牌修正（几何高度仍欠账，挂 Phase 2）。
- **文档同步**：`tokens.css` tint-2 职责注释补「全站选中态」；
  `docs-dev/components/segmented.md`、`tabs.md` 外观节重写。

### 为什么

打样实测三件事：品牌实心在导航/分段/tabs/checkline/btn-group 五处出场，
面积远超对标物（shadcn 全页品牌实心只有主按钮）；分段外接盒 42.5 且带
分数，是工具栏「高低不平」观感的机械来源；轨道用 surface 令牌在灰底页上
隐形，连带把盒子高度读矮。机制层沿用两条既有规约：glide 胶囊 = 移动的
选中态（只换颜料不换机制，12-09 动效裁定不翻案）；hover 必须显式写
（特异性教训，checkline 新增选中态 hover 覆盖即此）。

### 未做 / 欠账

package.json 未动（出号链待裁定）；分段 size 档（sm/lg）、tabs pill 几何、
分页当前页颜色、主按钮白字对比度（审计 2.44:1）仍挂 Phase 2 清单。

## 2026-12-18 · 几何语法批次②：挂账落地——分页浅染 / 实心面文字翻深 / 分段 size 档 / check:geometry

**依据存档**：[`archive/2026-12-18-几何语法批次②-挂账落地与实心面文字翻深.md`](archive/2026-12-18-几何语法批次②-挂账落地与实心面文字翻深.md)

### 改了什么

- **分页当前页转浅染**（追加裁定）：`components.css` pagination aria-current
  改 `--surface-tint-2`/`--text-on-tint`；`pagination.md` 外观节同步。
  「选中 = 浅染」全站收敛完毕，选中实心品牌块归零。
- **实心面文字自动翻深**（维护者二选一裁定「自动」）：`theme.config.json`
  删 `onPrimary: "light"`，`build-theme` 重算——`--text-on-primary` =
  `#0a0a0a`（白字压 500 仅 2.44:1，低于翻转线；深字 8.12:1），明暗两块
  同步，动作色保持 500 本色；生成器自检链全过。
- **UiSegmented 新增 `size` 属性**（sm/md/lg = 外接盒 32/36/40）：
  `UiSegmented.vue` 契约 + `components.css` `.segmented--sm/--lg`
  （行高 16/20/24 + padding 5，内件 = 档位 − 6 全整数）；
  `segmented.md` 属性表补行。
- **tabs pill 几何归档**：行高 20 + 上下 8 = 36（原继承行高离档）。
- **check:geometry 进检查链**：新夹具 `scripts/geometry-fixture.html` +
  `scripts/check-geometry.mjs`（Playwright file:// 量 border-box，
  15 盒式控件三档断言同高同整数），接入 `npm run check`。
  **首跑抓到 select-trigger 36.5**（继承 body 行高存量病）→ 已修
  （行高钉 20px，多选换行由 min-height + wrap 兜住）。

### 为什么

见批次②存档「为什么」节。要点：选中语言必须一次收敛；2.44:1 是审计
must-fix 而生成器自动判定机制现成；几何规矩只有进机器检查才不会衰减。

### 未做 / 欠账

组合层双轨（布局原语 / #toolbar 插槽 / 间距 lint）未动；真机走查与出号
（倾向 v3.14.0）待维护者启动。

## 2026-12-18 · 几何语法批次③：走查修复——选中项计数角标叠加特例退役

**依据存档**：[`archive/2026-12-18-几何语法批次②-挂账落地与实心面文字翻深.md`](archive/2026-12-18-几何语法批次②-挂账落地与实心面文字翻深.md)（同日走查追加，修复批次①②引入的回归）

维护者走查抓到：浅染选中项上的计数角标糊成白团。根因是两个批次的叠加
效应——批次①把角标文字改成 `--text-on-tint`（深色下近白），批次②翻深字
后 `--solid-badge-bg` 跟随生成器翻成浅色叠加层（给深字配的），两者配对
错位 = 白字压白底。tabs 药丸选中还有一处同款实心时代特例（白色 .22
叠加 + on-primary）。

**修法**：删掉侧导航与药丸选中两处角标特例（components-structure.css /
components.css），角标回归自身 neutral 档（subtle 底 + 次要字）——浅染底
上两模式都可读。下划线式选中角标（tint-2/on-tint 芯片形态）本就配对正确，
不动。教训入档：实心时代的「叠加层反色」技巧全部随浅染语言退役，不留
半特例。

## 2026-12-18 · 几何语法批次④：组合层双轨的基础侧落地——#toolbar/#bulk 插槽 + 布局原语 + 宪法成文

**依据存档**：[`archive/2026-12-18-几何语法批次-选中语言浅染与外接盒归档.md`](archive/2026-12-18-几何语法批次-选中语言浅染与外接盒归档.md)（裁定①双轨的本轮裁定：插槽属基础层组件修改，admin 页面组装单列）

### 改了什么

- **UiDataTable 新增 `#toolbar` / `#bulk` 插槽**：容器画在聚合外框之外
  （框住的是这张表），显隐归使用方，空态下工具栏仍渲染（筛空时搜索框
  是出口）；衔接间距归组件（`--space-3`，与内置分页同节奏）——页面
  不再自写 margin。测试 +3（渲染顺序 / 零回归 / 空态常驻），文档
  `data-table.md` 插槽表补行。
- **布局原语 `.row` / `.stack`**（layout.css「组合原语」节）：封闭集合、
  值内聚引令牌（8/16），页面组装不再自写间距；「不做值工具类」立场
  不变——不做的是暴露数值的类。prototype 里的 `.page-body` 不入册
  （与 `.stack` 同义，YAGNI）。
- **DEVELOPMENT.md §14「几何宪法」成文**：间距角色表（4/8/12/16/24
  唯一分配）、外接盒原则（含豁免表）、选中与重量语法（浅染配对 +
  叠加层反色特例禁令）、组合层双轨边界（admin 组装单列）。

### 为什么

「块与块间隔各处不同」的根治项是给组装胶水一个家：高频衔接进组件、
自由组合用语义原语、规矩成文进唯一开发参考。测试 827 全过、typecheck
0、check 链 0（含几何断言）。

### 未做 / 欠账

间距 lint（页面裸 margin/gap 报错）待接入；文档站「间距与节奏」
foundation 页待建（随 admin 批次用真实例子教）；admin 页面组装单列；
出号（倾向 v3.14.0）待维护者启动。

## 2026-12-18 · 对标 shadcn-admin：机制盘点、六项裁定与下一阶段规划成文（纯文档轮）

**依据存档**：[`archive/2026-12-18-对标shadcn-admin-机制盘点与下一阶段规划.md`](archive/2026-12-18-对标shadcn-admin-机制盘点与下一阶段规划.md)

本轮不改任何代码。克隆 satnaing/shadcn-admin v2.2.1 作参考仓（根目录
`shadcn-admin/`，已入 .gitignore），逐行核对源码产出十张机制图
（归档至 `docs/分析图/`），结合几何批次后续三件规划，形成下一阶段
工作分解与验收标准。

### 改了什么

- **新增对标存档**：shadcn-admin 十项机制盘点、差距分析（URL 状态 /
  滚动壳双模式 / 间距路线 / 工程护栏四缺口）、六项裁定（表面层级
  令牌 A0 · 三级间距制 · 右栏平铺制 · users 查询参数 URL 化 · 页壳
  滚动双模式 · 工程护栏）、工作分解 D1→A0→A→B→C 含验收标准。
- **DEVELOPMENT.md §14 增补「表面层级与页容器间距」小节**：表面层级
  三句（侧栏 neutral-50 / 内容区白 / 卡白+边框；右栏平铺制）、页容器
  三级间距制（L1 壳交界 0 margin / L2 页容器唯一数值 / L3 gap-only）。
  令牌随 A0 批次实施，本条为待实施目标。**维护者已确认全部六裁定与
  两项数值拍板**（深色侧栏目标值、settings 双栏 aside 与栏间距取值，
  见存档确认行）；十张机制图已入 git 跟踪（docs/分析图/）。
- **`docs/分析图/` 归档十张机制图**：架构 / 模块依赖 / 登录时序 /
  登录状态机 / 数据模型 / 路由流转 / 权限决策树 / 生命周期 /
  对外依赖 / 设计规范（均逐行核对自 v2.2.1 源码）。

### 关键事实（避免下轮重新踩）

shadcn-admin 本尊浅色是**单色表面**（`--sidebar` 引 `--background`，
分离靠边框与 inset 圆角阴影），并非「左灰右白」——那是 shadcn/ui
官方默认令牌。我们的 `--surface-sidebar` 当前为白、`--surface-page`
为灰，与右栏平铺裁定互相矛盾，故 A0 令牌调整是组装批次的前置项。
深色侧栏现差值过亮，收敛为亮一档约 4%。

### 未做 / 欠账

全部按对标存档第 4 节顺序执行：D1 CI 护栏 → A0 表面令牌 → A 组装
批次（UsersPage 改造 + UiPageShell + URL 状态化）→ B 间距 lint →
C 间距节奏页。

## 2026-12-21 · 侧栏分隔线与壳界线裁定（裁定七）+ 环境修复 + D1 本地落盘

**依据存档**：[`archive/2026-12-21-侧栏分隔线与壳界线裁定.md`](archive/2026-12-21-侧栏分隔线与壳界线裁定.md)

对标批次启动前两轮界面讨论的收敛成文：线的语义分层——**分组线
（列表内部）清退，界线（壳层交界）保留**。以两侧源码逐行核对与
shadcn-admin 浅深两态实拍为底座；本档为裁定七唯一出处，§14 成文
条款随 A0 实施时再入（与裁定四 / 五同款节奏）。

### 裁定

- **裁定七 · 侧栏分组语法**：UiSideNav 组间 Separator 与品牌区底线
  清退；组标签重订标（faint + regular → medium + 明确弱色档）；组间
  距成档（组间 ≥24px，行 < 项 < 组三级节奏）。三条旧注释成文前提
  作废（翻案记录见存档 §2）；翻案条件：单侧栏 ≥6 组且组内无标题。
- **壳界线（A0 三句增补）**：侧栏右缘线保留，A0 后壳界 = 面差 + 缘线
  双机制（= shadcn/ui 官方默认档）；线色默认 alias --border-subtle，
  走查可给独立轻档（neutral-100~200），深色对应值同批走查定。
- **挂走查**：顶栏底线（等 G2 滚影机制）、页脚顶线、组间距具体档位。
  裁定三边界重申：清退只限侧栏导航分组线，右栏 Separator / 下拉菜单
  分隔线 / 表格内线不动。

### 变更

| 文件 | 内容 |
|---|---|
| `docs-dev/archive/2026-12-21-侧栏分隔线与壳界线裁定.md` | 新建：事实底座（含当轮纠错记录）+ 裁定七 + 壳界线增补 + 验收标准（随 A0） |
| `docs-dev/DEVELOPMENT-ADMIN.md` §7 | server 的 Maven（启动 / 测试 / 打包）一律 JDK 21；`start-demo.cmd` 进程内探测 Adoptium `jdk-21*`，不依赖、不修改全局 `JAVA_HOME`（17 归其他项目） |
| `qingluan-admin/start-demo.cmd` | 重写：纯 ASCII + CRLF + 进程内 JDK 21 探测 + 失败 pause。原因：cmd.exe 按 GBK 解析 UTF-8 中文注释产生乱码命令，且 `chcp 65001` 后解析偏移错乱（试运行副本复现），唯一全代码页稳定的形态是纯 ASCII |
| `.github/workflows/check.yml` | 新建（D1 本地部分）：npm ci（frozen lockfile）→ `npm run check` → `npm run build`；Node 钉 24（LTS，engines ≥20.19）；触发与部署面照 `deploy-docs.yml` 模式（导出仓推 main）。远端验收（流水线绿）待推 |

### 环境事实（非裁定，随轮记录）

- 本机 JDK 21 在 `C:\Program Files\Eclipse Adoptium\`（不在
  `C:\Program Files\Java\`）；全局 `JAVA_HOME` 指向 17，归其他项目。
- 锁文件为 **npm**（package-lock.json）——12-18 存档 §4 D1 行
  「Node + pnpm 安装」系笔误，以本条为准，随 D1 出档更正。
- `npm run check` 全链为静态 node 脚本，零浏览器依赖（contrast /
  overflow 是独立脚本，不在 check 链内）——CI 门槛低于预想。

## 2026-12-21 · A0 批次——表面令牌落地 + 侧栏分组语法（裁定七实施）

**依据存档**：[`archive/2026-12-21-侧栏分隔线与壳界线裁定.md`](archive/2026-12-21-侧栏分隔线与壳界线裁定.md)、
12-18 对标存档裁定一

### 变更

| 文件 | 内容 |
|---|---|
| `src/styles/tokens.css` | 浅色表面：page → neutral-0（白）、sidebar → neutral-50；表面 / 侧栏族注释按 A0 现状改写 |
| `src/theme/color-core.mjs` | 深色表面阶梯新增 sidebar 档 L=0.222（默认主色 H 205.7 下命中拍板值 `#191c1c`，比页面亮一档 ≈4）；`buildDarkVars` 产出 `--surface-sidebar`；表面对应关系文档同步 |
| `src/theme/build-theme.mjs` | 深色块注释模板同步（阶梯含 0.222） |
| `src/styles/tokens.generated.css`、`theme-presets.generated.css` | 生成产物：深色两块 + 13 预置 ×2 的 `--surface-sidebar` 按各自色相推导 |
| `src/vue/components/UiSideNav.vue` | 组间 `UiSeparator` 清退（模板 + import）——裁定七 |
| `src/styles/components-structure.css` | `.side-nav__group-sep` 规则退场 → 组间距档（相邻组 `--space-6`）；品牌底线清退；组标题 `fw-regular → fw-medium`，注释按裁定七改写 |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 组间分割线的壳层死覆盖（:deep 两条）清退 |
| `src/styles/classes.json`、`docs/classes.json`、`docs/classes.html` | `build:classes` 重建（group-sep 条目退场，848 类） |
| `DEVELOPMENT.md` §14 | 表面三句转现状；裁定七条款 + 壳界「面差 + 缘线」成文 |

### 验收（存档 §5 逐条）

1. ✅ 组线清退 diff（组件两处 + 壳层零残留，源码级 grep 为证）+ 组标题
   medium + 组间距 `--space-6` 成档
2. ✅ 走查：浅色试金石全过（四组零线 / medium 锚点 / 24px 组距 / 品牌
   无线 / 面差+缘线）；深色 `#191c1c` 亮一档清晰、重心回内容区；UiCard
   白卡压白底 neutral-200 边框兜住（演示岛当场核）。mini 降级机器验证 ✓
   （900px → mini）
3. ✅ `check:contrast` 通过（exit 0；组标题 faint `#727272` 压 `#f9f9f9`
   实测 4.57:1 压线，升档预案不触发）
4. ✅ UiCard shadow 复核结论：浅色 border-only 兜底成立，无需加影

### 观察项 / 欠账

- responsive 升档语义：mini 后拓宽不自动回 full——既有行为（本轮未
  触碰状态机；页面说明只承诺「缩窄降级」），真机复核后决定是否入待办
- 抽屉态视觉走查欠一次（自动化点击超时，真机补）

## 2026-12-21 · B 批次——间距 lint 入链（三级间距制执法臂）

**依据存档**：[`archive/2026-12-18-对标shadcn-admin-机制盘点与下一阶段规划.md`](archive/2026-12-18-对标shadcn-admin-机制盘点与下一阶段规划.md)（裁定二）；规则口径 = §14 间距角色表

### 变更

| 文件 | 内容 |
|---|---|
| `scripts/check-spacing.mjs` | 新建：页面层间距 lint。规则 ① margin 做兄弟间距拦（L3 只允许 gap；纯 reset 与居中 auto 放行）② 刻度外裸值拦（px/rem/em 不经 `--space-N`）③ `--space-5` 角色表外语档拦（20px 正是三级制要消灭的中间档）；`@container` 块豁免、行内 `spacing-allow:` 标记豁免、文件级豁免表 = 欠账台账；**内嵌自检 10 用例**（拦截力被机器断言，含简写垂直分量 / 豁免标记 / 容器块等边角） |
| `package.json` | check 链接入 `check-spacing`（check-package 之后、component-pages `--check` 之前） |
| `DEVELOPMENT.md` §14 | 两处「待接入的间距 lint」转「`check:spacing` 已入链」+ 规则口径与台账机制成文 |

### 扫描面与存量

- 扫描面 v1：`qingluan-admin/web/src/pages + layouts`（12 文件）。
  组件内部 margin（组件自管）与 docs 演示块不在面内；blocks 扩围
  后续再议。padding 归 L2 页壳原语（A 批次），本 lint 不查。
- 存量处置：**9 页入豁免台账**——首跑实测全为 margin 做兄弟间距，
  Settings / Login / Messages 另有刻度外裸值（20 / 14 / 6 / 28px），
  UserDetail 用了角色表外的 `--space-5`。清理挂 A 批次后的间距小批
  （margin→gap 机械转换，父容器已 flex 者直接换），重写一个摘一条。
  DashboardPage 纯 gap 用法被正确放行（规则分辨力实证）。
- 批次顺序说明：A 批次挂起（等出号 v3.15.0 → admin 换钉，
  DEVELOPMENT-ADMIN §协同口径无 file: 通道），B / C 框架侧不受阻，
  顺延推进。

### 验收（存档 §4-B 逐条）

1. ✅ lint 接入 check 链（`npm run check` 全绿）
2. ✅ 裸 margin 兄弟间距用例被拦截——内嵌自检每次运行断言
3. ✅ 存量入豁免表（9 页 + 壳层 1，逐文件记原因与清理指针）

## 2026-12-21 · A 批次（首单元）——UsersPage URL 状态化 + 插槽消费（裁定四实施）

**依据存档**：[`archive/2026-12-18-对标shadcn-admin-机制盘点与下一阶段规划.md`](archive/2026-12-18-对标shadcn-admin-机制盘点与下一阶段规划.md)（裁定四 + A 范围首单元）

### 变更

| 文件 | 内容 |
|---|---|
| `qingluan-admin/web/src/pages/UsersPage.vue` | **URL 即状态**：page/size/关键词/状态/角色/部门迁至 route.query（默认值不出 URL；非法值 .catch() 语义回落默认——手写容错不引 zod）；列表加载由 query 的 watch 驱动，变更函数只写 query；筛选行进 UiDataTable `#toolbar`、批量条进 `#bulk`（衔接间距归组件）；主栏 flex column + gap（4 处 margin 清退） |
| `qingluan-admin/web/package-lock.json` | ui-standards 的 resolved 字段同步 v3.15.1 commit——spec 与 resolved 漂移是首装假成功（exit 0 但包装的还是 3.13.2）的根因 |

### 验收（存档 §4-A 首单元）

- ✅ vue-tsc 0 + vite build 0
- ✅ 视觉走查：/users 初始态（干净 URL、树 headcount、筛选行、表格、空态双分支文案）
- ⏳ URL 三条（刷新保持 / 非法回落 / 回退恢复）：机制由 route.query watch 设计保证；浏览器自动化走查受会话工具层抖动限制只完成初始态，余三条留 30 秒人工点验
- 📋 **`.row/.stack` 词表不硬套**：UsersPage 筛选行间距 12px（--space-3）≠ `.row` 的 24px（--gap-desktop），语义不匹配——硬套是为主题改设计；以 token gap 自写布局（L3 合规），词表演示落 C 页
- 📋 **orderByDesc 存疑记账销账**：后端 `UserService.java:182 orderByDesc(createdAt)` = 最新账号在前——「最老在末行」是有意设计非缺陷

### A 批次（次单元）——settings 内滚范式 + 右栏平铺审查

| 文件 | 内容 |
|---|---|
| `qingluan-admin/web/src/pages/SettingsPage.vue` | **内滚范式（裁定五，数值按拍板）**：单列表单页改双栏——左栏 aside 20%（锚点导航，主栏内滚时天然静止无需 sticky）+ 栏间距 48px（space-x-12）+ 右栏内滚（overflow-y auto + pb 48px 底呼吸）；页面占满壳内容区（height 100%），壳本身不再滚；**页面自带的 24px padding 清退**（页容器间距归壳，L2）；窄屏（<1024px）回落壳滚动（split 转纵向、内滚解除）；锚点导航走 scrollIntoView（裸 `href="#..."` 会被 vue-router 截胡成路由跳转） |

### 审查结论（零改动）

- ✅ **右栏平铺审查（裁定三）**：UserDetailPage 天生平铺——`user-detail__block` 分区 + 标题，无 UiCard 容器卡包裹，无需改动
- ✅ 视觉走查：/settings 双栏成立、右栏独立滚动条、页头通栏、深色渲染正常

### 检查盲区新账（入待办盲区区）

- **vue-tsc 不报模板 v-model 写 computed**：本地 ref 换 computed 后，模板 4 处 `v-model` 直绑 computed——类型全绿但运行时静默失败（输入框打不进字、筛选写不进 URL）。jsconf 直读 + 运行时行为才暴露；已改受控绑定（`:model-value` + `@update:model-value`）。此类检查 vue-tsc 无覆盖
- **Edit 工具回执 ≠ 落盘事实**：一次 Edit 报「not found」但内容实际落盘（git diff 证实）、一次「成功」但锚错位——本会话工具回执双向失真，仲裁只认 git diff + 编译器 + 构建三通道

---

## 2026-12-22 · 对标融合与壳层形态裁定（纯裁定轮 + 青鸾方形 mark 修毕）

**依据存档**：[`archive/2026-12-22-对标融合与壳层形态裁定.md`](archive/2026-12-22-对标融合与壳层形态裁定.md)

### 新增

| 文档 | 作用 |
|---|---|
| `docs-dev/archive/2026-12-22-对标融合与壳层形态裁定.md` | shadcn-admin 重做全对标（参考仓源码逐行 + 演示站实测双源互证）后的裁定唯一出处：对比度一行 / 工具行小档 / 子树不加线 / 品牌双区制 / admin 页脚清退 / 顶栏线清退 / tooltip 补课 / ⌘K 立项 / 折叠态记忆；含壳层观感批次序与验收标准 |

### 修改

| 文件 | 内容 |
|---|---|
| `AGENTS.md` §5 | 快照条目 + 壳层观感批次待办（按「数值与令牌名属 DEVELOPMENT.md」规矩只留指针——初版带值被 check-docs-truth 点名后已改，本轮检查器执法正确） |
| `qingluan-admin/web/public/QingLuan-logo-square.svg` | 青鸾方形 mark 修毕：去 7 条与蓝层 d 重复的冗余白层（导出事故——白层后置把蓝层完全盖住，原「彩版」实际渲染为白鸟、白底不可见），viewBox 方形化 92×92；浏览器渲染实测 7 层渐变蓝各 ×1 |
| `qingluan-admin/web/public/QingLuan-logo-square-inverse.svg` | 反色版重建：与彩版同几何 + 根 `currentColor` 单色（原文件与彩版渲染完全相同——反色版此前从未真正存在过）；深浅两态一份素材 |

### 壳层观感批次 · 步骤②（对比度一行，裁定一落地）

| 文件 | 内容 |
|---|---|
| `src/styles/tokens.css` | `--text-sidebar` 引用 secondary→body：侧栏项文字 = 可点正文（浅 5.1:1→14.4:1、深 9.8:1→12.3:1，对齐参考站全对比语言）；令牌族注释补对标出处。悬停/选中层级不变（strong 仍 heading、选中仍 tint-2/on-tint 配对） |

### 壳层观感批次 · 走查二轮 + 演示补课（同日）

| 文件 | 内容 |
|---|---|
| `src/styles/tokens.css` | **走查定档**：`--text-sidebar` 默认档 body→heading（维护者真机走查拍板「背景保留、文字趋黑趋白」；浅 ≈18.5:1 / 深 ≈15.5:1）；悬停文字信号退为仅底色 = 参考站同语言，strong 留稳定别名 |
| `src/vue/components/UiSideNav.vue` + `src/styles/components-structure.css` | 落款块与形态钮间距 16→8px（钮自带 padding 兜底）；无钮消费方由 `--solo` 条件自给 top 间距（admin 场景） |
| `docs/src/docs/demos/DemoSideNav.vue` + `demos/index.ts` + `docs/demo/components.css` | 补 `side-nav-foot-slot` 演示岛：show-mode-toggle 与 #foot **共存** = 冲突解法验收件（full/mini 两态；mask + currentColor 口径，资产 docs/demo/logo-mark.svg） |
| `docs/src/docs/demos/DemoDataTable.vue` + `docs-dev/components/data-table.md` | 工具行小档化（裁定二）：md 约定升「三件事」（槽内控件 `--sm`/32，36 档留给页面级主动作）；两个演示变体的工具行 input 跟 `input--sm`（doc-demo 同款） |
| `docs/docs.css` | TOC 两行（走查拍板）：链接 secondary→**body**（12px 小字 5.3→14:1，模糊感根因）；hover no-op 修复 secondary→**heading**（原规则同值零反馈） |
| `src/styles/components-structure.css` + `docs/demo/components.css` + `qingluan-admin/.../ShellLayout.vue` | **方案乙落地（拍板）**：mini 收敛归坑位——wrapper 自收 32 盒（与品牌区 mini 容器同尺寸，存档 mini 规格原文）、一级子盒 padding 归零居中、mark-first 文字盒外裁净；admin/demo 两处消费方 mini 规则退役（契约复制归零），md 契约改口 |
| `qingluan-admin/.../ShellLayout.vue` + `docs/src/docs/demos/DemoBlockShell.vue` | **⑤ 顶栏线清退（裁定六）**：admin 壳与外壳演示块的常驻底线拆除——内滚范式顶栏永不滚动、无需条件信号，分界靠高度带自身 |
| `docs/src/docs/demos/DemoBlockShell.vue` + `docs/block-shell.html` | **裁定五文档侧补齐（移植纪律拍板 2026-12-22）**：外壳演示块页脚清退（版本串迁落款块的口径进演示）——先文档站落实、走查过、再整体移植 admin |
| `docs/src/docs/main.ts` + `DocsFooter.vue`（删） + `docs/docs.css` | **裁定五文档站本体落地**：常驻底部状态栏拆除（挂载点/组件文件/footer-h 垫底全清，回顶按钮下缘不再垫高）；版本消费点迁 DocsSidebar #foot 落款块——文档站的版本可见消费点自此唯一。vite 注入的空挂载点暂留（display:contents 零渲染，随下批清） |
| `docs/src/docs/DocsSidebar.vue` | **dogfood 落款块**：mark（mask，资产 docs/demo/qingluan-logo-square-inverse.svg，url 大小写对齐磁盘实况）+ 青鸾UI + v{site.ts VERSION 单一真源}；链接 GitHub（REPO_URL 单一配置点）；mini 收敛零本侧规则（方案乙：坑位 32 盒管收敛） |
| `docs/src/docs/DocsToolbar.vue` + `docs/docs.css` | **裁定六文档站本体落地**：sticky 工具条常驻线拆除——文档站是页滚动+底穿范式（与 admin 内滚的"免信号"不同），常驻线换滚动条件信号（>10px 写 html[data-docs-scrolled]；浅=--shadow-xs 投影 / 深=内嵌白线） |
| `src/styles/components-structure.css` + `src/vue/components/UiSideNav.vue` | **落款块契约 v2（机制转向，对标实测）**：参考站两态量测——块体自身零变化（h-48/p-8/overflow-hidden 恒定），收起全靠 sidebar overflow-hidden 裁切。坑位改 flex 列容器（gap-2/p-2/无线），删除 solo 条件、mini 32 盒定高、`> *` padding 三组旧机制；**mini 收敛 = 纯轨道裁切，零 mini 规则、零状态切换**。新增约定类 `.side-nav__foot-mark`（与使用方类并存）：full 尺寸归使用方（推荐 32）、mini 收 24×24 归框架单一实现 |
| `docs/src/docs/demos/DemoSideNav.vue` + `docs/demo/components.css` + `docs/src/docs/DocsSidebar.vue` + `docs/docs.css` + `qingluan-admin/.../ShellLayout.vue` | **两行制 ×3 + 约定类挂接 ×3 + 尺寸让权 ×3**：块体右列改 grid 两行（上行名 truncate / 下行版本 xs·faint）——版本可见消费点唯一化；mark 挂约定类，自家规则不再写 width/height（层序教训：@layer demo 按层序压框架层，mini 态皮肤与坑位几何零竞争）；docs.css 假回执塞入的重复 __text 组清理；md 契约 v2（两行制/约定类/mini 语法/层序警告） |
| `docs-dev/components/side-nav.md` | #foot 小节挂 demo marker；示例代码补 title tooltip 与 hover 底色（与演示岛同款） |

### 壳层观感批次 · 走查三轮修复（mini 横滚条 + 滑块冻死，2026-12-22）

**现象**（维护者真机视频 + 本机复现）：mini 化后滚动区出横向滚动条、
选中胶囊裁成半截青块贴在左缘、图标列与底部开关/落款块中轴错开 5.5px。
**取证**：收起过程采样——对照观察器 25 次点火、胶囊 0 次重测（冻在
full 几何 201px；45px 滚动区横向溢出 160px = 滚动条 + 半截青块）。

| 文件 | 内容 |
|---|---|
| `src/vue/composables/useGlide.ts` | **根因修复**：目标查找抽 `findTarget`（按优先级试选择器、跳过不可见命中），`move()` 与 ResizeObserver 共用——此前 RO 硬编码第一条选择器，mini 化把叶子重构进浮层后栏内查无 `[aria-current="page"]`，观察器每次空转（`move()` 本有兜底链，RO 没有）；副修：move() 目标存在但不可见时从「退场」改为「落给下一条选择器」（与 mini 浮层触发器设计一致） |
| `src/styles/components-structure.css` | mini 态隐藏轨道滚动条（对标参考站 icon 态）：纵向滚动条吃掉 11px 内容宽，图标列按剩宽居中（中轴 22.5）与开关/落款按整条居中（28）错开——隐藏后内容宽回满 48，三心一线；横滚条在 mini 亦无从显示 |

**复验**（强刷真机采样）：胶囊全程跟手（t=127ms 已收到 71.2 → 终态
47.5 落位图标项）、hBar 全程 false、三心一线 27.5/27.5/28；演示岛
滑行回归正常（点第二项 y 711.8→832.8 平滑滑行）。闸门：类名索引
850 + check exit=0。⚠️ 使用方浏览器需强刷一次（#24：@import 子资源
强缓存——此前走查见「落款块文字未藏」属旧缓存，非代码缺陷）。

### 壳层观感批次 · 走查四轮修复（mini 形态钮图标不居中，2026-12-23）

**现象**（维护者 DevTools 截图定位）：mini 态形态钮图标趴左缘，与
轨道图标中轴错位 5.5px，且比轨道图标大一圈。根因：形态钮按展开态
设计——block 容器 + 文字居中 + 图标绝对定位钉左（`left: 8px`，防
「图标+间隙+文字」整体居中把文字带偏 14px 的成例）；mini 下文字
退场，图标仍钉在原地。上轮 mini 规则只覆盖了 `foot-brand` 容器，
形态钮在 `side-nav__foot` 容器漏网。

| 文件 | 内容 |
|---|---|
| `src/styles/components-structure.css` | mini 态形态钮图标改中轴锚定（`left: 50%` + `translate(-50%,-50%)`）——与宽度无关的锚定，供坑位宽度各异的消费方复用 |
| `src/vue/components/UiSideNav.vue` | 形态钮图标 20→16（对齐轨道图标 / shadcn size-4；上轮 20→16 清扫只扫了菜单项漏了本钮），模板处补注 |

**胶囊「无图标」排查结论**：证伪。`getClientRects` 实测 painted、
图标心与胶囊心重合、与胶囊底对比度 5.46:1（rgb(194,194,194) on
rgb(0,76,83)）——先前探针用 `offsetHeight` 判 SVG 可见性是无效指标
（SVG 无此属性恒 0），连续多轮「可见/不可见」读数全部作废，教训
记入本条。走查所见图标缺席应为强刷前残影或收起动画瞬时态；若
维护者刷新后仍见空胶囊，取胶囊中心图标的 computed color 再查。

### 壳层观感批次 · 走查四轮修复（胶囊图标「无色」，2026-12-23）

**更正上一条**：胶囊「无图标」**不是证伪，是真缺陷**——维护者两张
DevTools 对照图（正常项 color #F4F4F4 / 触发器图标无色）定位成功。
上一条的「证伪」结论错误，教训：**painted + 5.46:1 只证明「画了且
够对比」，不证明「颜色配对正确」**——194 灰 on 深青在维护者主题的
tint-2 底上实际撞色不可辨（探针主题与维护者主题不同值，对比度
数值不可跨主题移植）。

**病根（层叠拦断，12-18 角标白团事件同构）**：胶囊按设计落在浮层
触发器上（mini 态当前分支的宏观标记），`button.side-nav__flyout
.side-nav__item--active` 的 on-tint 是按钮层的——内层
`.side-nav__flyout-trigger` 自己有 `color: var(--text-secondary)`
直接规则，**继承打不过直接规则**，图标吃的是 secondary 灰；选中
底换了、字色没跟着换。与 910 行 `.side-nav__text` 显式压色完全
同一病（当年走查抓过一次，这次是它的浮层触发器版）。

| 文件 | 内容 |
|---|---|
| `src/styles/components-structure.css` | 选中浮层触发器的内层 span 显式压 `--text-on-tint`（含 hover 链），与 1070 行按钮选中底成对；注释记病根与教训 |

**复验**：图标 rgb(194,194,194) → rgb(244,244,244)（on-tint，
与正常项同值）、内层 span 同步、对比度 5.46 → **8.84:1**、
painted ✓。闸门：类名索引 850 + check exit=0。

### 壳层观感批次 · 走查五轮修复（胶囊图标隐身真因：层叠遮挡，2026-12-23）

**更正上一条的「病根」结论**：字色被拦断（secondary 灰）是真的，
但只是**次要缺陷**——真正的病根是**胶囊把图标整个压在身下**：
z2 抬升规则 `.side-nav__item > *` 要求元素带 `side-nav__item`
类名，浮层触发器按钮只有 `side-nav__flyout` +
`side-nav__item--active`，类名对不上、抬升落空，图标被 z1
不透明胶囊盖住。此前四轮探针（颜色 / 命中 / 矩形 / 对比度）
全部「正常」的根因：**胶囊 pointer-events:none，命中测试天生
探不到它**——elementFromPoint 永远穿过胶囊摸到下面的图标，
被误读成「图标在上层」。教训：**pointer-events:none 的覆盖层
只有层叠判定（z-index / position 计算）和像素能作证，命中
测试与盒测量全部失明**；维护者两张 DevTools 对照图 +
「你先自己看看自己的截图」的要求是本轮唯一有效证据来源。

| 文件 | 内容 |
|---|---|
| `src/styles/components-structure.css` | 补 `.side-nav--glide .side-nav__flyout.side-nav__item--active > *` 抬升（z2，与「各项内容浮在胶囊上」同一条契约），注释记病根与探针盲区教训 |

**复验（双像素证据，首次自己看图后再交付）**：文档站左栏 mini +
落款岛 mini 各截一帧——胶囊上图标清晰浮现（此前同视角为实心空
胶囊）；真探针层叠判定 occluded true→false（span z-auto/static →
z2/relative）。闸门：类名索引 850 + check exit=0。

### 壳层观感批次 · 走查六轮收尾（形态钮颜色统一 + 双 v，2026-12-23）

| 文件 | 内容 |
|---|---|
| `src/styles/components-structure.css` | 形态钮色档与轨道项统一：base `--text-secondary`→`--text-sidebar`（钮本按导航项的样子造，低一档在 mini 态与其它图标分家）；hover 同步轨道项令牌（`--surface-sidebar-accent` + `--text-sidebar-strong`）——查令牌确认 sidebar-accent 本就引用 surface-subtle，bg 改动是无值差的口径统一，hover 字色若留 heading（=sidebar 同值）会成 no-op |
| `docs/src/docs/DocsSidebar.vue` | **双 v 修复（模板侧）**：title 与 ver 两个消费点去掉自加的 `v` 前缀——VERSION 常量自带 v，模板再补一个就渲染「vv3.15.1」（走查实锤） |
| `docs/src/docs/site.ts` | VERSION **保持带 v（结论反转）**：check-version.mjs 用 `/v(\d+\.\d+\.\d+)/` 提取比对，「常量带 v」是检查器固化的合同——曾试裸值化被 check 抓红（exit=1：`site.ts 的 VERSION 是 3.15.1 · 2026-12-21，package.json 是 3.15.1`），回退并在常量注释与消费点处记明口径（admin 侧 `v{{ pkg.version }}` 是另一套合同：真源裸值、视图装饰，两仓不必一致） |

**复验（先自己看图）**：full 态截图——落款「v3.15.1 · 2026-12-21」单 v、
收起导航行与轨道项同色调；mini 态截图——形态钮图标与轨道图标同色。
数值旁证：verText 与 title 均为单 v。闸门：类名索引 850 +
check 中途因裸值红一次、回退后 exit=0。

### admin 换钉教训入参考文档（npm git 依赖不重解析，2026-12-23）

`DEVELOPMENT-ADMIN.md` §9 增补「换钉强制重装」程序：npm 对 git 依赖的
tag→sha 由 package-lock 说了算，spec 变更不触发重解析（本轮实踩 spec
已指 v3.16.0、锁里仍是 4d147cd；与 v3.11.x tag 重打事故同根因，二次
踩坑）。程序三步：显式 `npm install <git-url>#tag` 强制重解析 → 核对
node_modules 实际 version 与锁内 resolved sha → build 验证。

### admin 真机走查收口 + 换钉教训入档 + 过期注释清退（2026-12-23）

| 项 | 内容 |
|---|---|
| **三验收件全过** | ① 落款块：full 态 mark+名+版本双行链接公开仓（#f4f4f4，高 64 落底）；mini 态纯 mark + title tooltip，56×56 坑位居中。② mini 三件：小章 ✓；`side-nav__scroll` 计算 `scrollbar-width:none` ✓；6 个导航项图标轴心=项轴心=27.5 零偏差 ✓（admin 壳层形态钮在顶栏，侧栏内无形态钮，图标中轴落在轨道项上验）。③ 侧栏对比度四档全过 4.5 线：普通项 15.6 / 选中项 8.84（与上轮探针一致）/ 分组标题 5.95 / 落款 15.6；侧栏底 #191c1c 与拍板值一致 |
| `docs-dev/DEVELOPMENT-ADMIN.md` | §9 增补「换钉强制重装」程序（npm git 依赖 tag→sha 由 lockfile 说了算，spec 变更不触发重解析；显式 install 强制重解析 → 核对 node_modules version 与锁内 resolved sha → build 验证）；§11 快照整节重写（12-12 旧账归 git log） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 过期注释清退三处：「#foot 插槽生效前本块不渲染」两句改事实（v3.16.0 已生效且实测渲染）；gap 4px 覆盖删除（核 v3.16.0 框架源已带 `.side-nav__list{gap:4px}`，删后复验 listGap=4px 无回归）；图标 16px 覆盖经核 dist/CSS 确认框架侧栏无 16 档默认、仍承重，注释改现状 |
| **观察项（非缺陷）** | ① Playwright 角色定位器可操作性等待在本站反复超时，hit-test 干净（elementFromPoint 命中按钮自身 svg），CUA 坐标路径全一次成功——仪器怪象记录，真机人工不受影响；② 真后端 8090 会话空闲超时按真实计时，走查轮间隔超窗即 401 统一出口踢回 `/login?redirect=…`，重登回跳正常——行为正确 |
| **教训** | 子串匹配坑再现：`name:"登录"`（Playwright 默认子串）曾误中「退出登录」——可交互定位一律 exact 或用演示账号块；走查被后端会话超时打断时，验收证据要在掉线前取齐（本轮即如此，掉线只损失了「还原 full 态」一步） |

### 折叠态记忆落码（storageKey opt-in，2026-12-23）

12-22 裁定八（localStorage，机制不照抄 cookie）落码。

| 文件 | 内容 |
|---|---|
| `src/vue/components/UiSideNav.vue` | 新 prop `storageKey`（opt-in，不传零存储读写、行为不变）：宽档（≥1024）内用户经 `toggleMode` 切出的 full / mini 写入该键；`apply()` 在宽档先读记忆再落默认——挂载（=刷新）与断点回宽档都恢复。窄档两态由断点接管，记忆不参与不写入；写只发生在用户 toggle 路径（机器 apply 不写，防 resize 把机器档盖成「用户偏好」）；读白名单只有 full/mini，脏值视为没记；SSR 与隐私模式 try/catch 吞掉（useTheme 同口径）。仅 responsive 态有意义（受控消费方自持状态）。toggleMode 注释补例外句：断点仍决定档位、偏好只在档位内生效 |
| `docs/src/docs/DocsSidebar.vue` | 接线 `storage-key="ui-docs-sidenav-mode"`（键随 `ui-docs-lang` 惯例） |
| `qingluan-admin/web/src/layouts/ShellLayout.vue` | 接线 `storage-key="ui-admin-sidenav-mode"`。⚠️ admin 钉发布包，框架改动随下个出号 + 换钉生效——本环只验 docs 壳 |
| `src/vue/__tests__/side-nav.spec.ts` | +2 用例：宽档 toggle 写入 + 重挂载恢复 + 跨档往返恢复；不传键不读写、断点跨越仍重置偏好（原语义钉死）。happy-dom localStorage 是占位对象，照 v2-features.spec 惯例装最小 memoryStorage。15/15 绿 |
| `docs-dev/components/side-nav.md` | responsive 节补记忆语义段 + ③ 属性表增 `storageKey` 行；`build-component-pages` 重生成（check 首跑抓欠同步，按病历修） |

**复验（docs 壳真机，双方向）**：full → 点形态钮 → mini（类 + 存储
`mini` + html 属性 + 栅格 56px 四证齐）→ 刷新 → mini 保持 ✓；切回
full → 刷新 → full 保持（栅格 220）✓。首读 `navW:220` 与 mini 类
并存的矛盾是滑块过渡中途读数（1200ms 等待落在动画窗口内），落定后
四证齐——**过渡期读数不可作判定，等落定再量**。

**消费链备忘**：docs 站 `@/vue` 别名直连框架源即改即验；admin 吃
发布包，待出号链（下一版随 MultiSelect 档位小批一并出或单独出）
+ 换钉后在 admin 壳复验刷新保持。

### MultiSelect 尺寸档小批 + UsersPage 工具行同档（2026-12-23）

| 文件 | 内容 |
|---|---|
| `src/vue/components/UiMultiSelect.vue` | 新 prop `size`（sm/md/lg，默认 md）：类投影到触发器（`select-trigger--sm/--lg`，md 不挂类保持 DOM 干净）。族规照 UiInput——同令牌同档同高（外接盒） |
| `src/styles/components.css` | `.select-trigger--sm/--lg` 两块，落位在 wrap 变体之后（同特异度靠源序压 min-height）；圆角不另写（基准 `--radius-input` 已统一 8）；多选带 tag 属内容增长控件，档位 = 基准高只准单向增长 |
| `scripts/geometry-fixture.html` | 32/40 两档各加 select-trigger 断言——机器实测 32 / 40 整数过 |
| `src/vue/__tests__/multi-select.spec.ts` | 新建 +2 用例（档位类投影；高度像素不在此量，归几何断言）。62 → 64 用例全绿 |
| `docs-dev/components/multi-select.md` | ③ 属性表增 `size` 行；生成页重跑 |
| `qingluan-admin/web/src/pages/UsersPage.vue` | 工具行四件同档转 sm：UiInput / UiSegmented 加 `size="sm"`、搜索钮加 `btn--sm`、UiMultiSelect 加 `size="sm"`——**多选件随下个出号 + 换钉才在 admin 生效**（钉 v3.16.0 无此 prop，现为惰性穿透），注释已记生效边界；admin build 绿（2.29s） |

### admin 换钉 v3.17.0 + 真机复验收口（2026-12-23）

- 换钉三步程序首次实战走完（§9 程序）：强制 install → 实装 3.17.0 +
  锁内 resolved sha 6465209 双核 → build 绿（1.63s）。
- 折叠记忆真机四拍全绿：收→写 mini→刷新保持→展→写 full→刷新保持
  （键 `ui-admin-sidenav-mode`）；多选档工具行四件 32px 双读一致
  （field/segmented/field/btn 同档，v3.17.0 size 档 admin 侧首次生效）。
- **换钉后 dev server 必须重启（「缓存钉旧」族第三例）**：vite
  optimizeDeps 预构建缓存钉旧包，新 prop 被当透明属性穿透
  （storageKey undefined 实锤，runtime 探针抓到）——重启 --force
  自愈。与 tag 重打 / npm git 依赖不重解析同根因：spec 变更不触发
  重解析，tag→sha 由锁与预构建说了算。
- 仪器教训补记：本会话工具回执漂移 9 例（重读灌水 / 零宽字符入路径
  / 渲染层伪造调用），采信纪律实战有效——退出码 + 首读 + 短串双读
  协议（两次一致才采信）+ 截图像素作证，零误判落地。

### tooltip 补课三件（欠账 #6 闭环，2026-12-23）

12-22 记账第一项落地：触摸触发 + 内容排版 + 箭头，一批三件。

| 件 | 内容 |
|---|---|
| **触摸触发** | `pointerdown`（touch/pen）点按开 / 再点收 / 点外面收；iOS 不合成 hover/focus，这是唯一入口。**不用 preventDefault**——合成鼠标事件全是幂等 no-op，滚动与触发器自身点击语义零风险。外部点收挂 watch(open)（与 Esc 同模式增删）；面板 pointer-events:none → 点它=点穿，目标永不在面板里，只查触发器 contains。`touched` 第三状态进 open 计算式；closeAll 清三个（Esc 收触摸开的提示由 spec 钉死） |
| **箭头** | 对齐参考站带箭头形态：10px 方块 rotate(45°) 成菱形、`background: inherit` 与泡体同深无缝、`data-side` 四边贴缘（±4px 探出约 6px 指着触发器）。floating-ui `arrow` 中间件 + **getter 形态 middleware**——arrowEl 在 v-if 渲染后才有值，getter 随 ref 重算（arrow 对 null 元素优雅跳过）；`placement: side` 解构绑 `:data-side`（flip 后最终侧） |
| **内容排版** | 欠账 #6 后半：`#content` 插槽可放结构化内容，排版归组件——p/ul/ol 边距归零（UA 默认边距撑破紧凑泡体）、列表左对齐（泡体居中排版，列表居中没法读）、kbd/code 小样归组件（描边+等宽+键帽底 2px）。demo 的 .tdemo__kbd 退役（组件接管，demo 反而变简单） |

**spec +7（16/16 绿）**：触摸五拍（点按开 / 再点收 / 点外收 / 鼠标 pointerdown
不动 / **Esc 收触摸开的**——closeAll 漏清 touched 的回归防线）+ 箭头两拍
（存在性 + data-side=flip 后最终侧）。事件构造不赌 happy-dom 的
PointerEvent——手派 Event 补 pointerType，DOM 无关。

**组件页**：① 外观箭头句 / ④ 排版归组件 + demo 简化 / ⑤ 触摸两则
（**瞬态不变**——关键信息依旧不能只放提示里；链接触发器点按仍走链接）/
⑥ 触摸行 + 箭头行 + 受控开关三源。

**像素验证（docs 站双拍）**：top → 箭头泡下缘指下 ✓；right → 箭头泡左缘
指左 ✓（`ARROW-LEFT -4px` 数据与截图互证）；同深无缝、居中对准触发器。

**仪器**：漂移累计 11 例（新增形态：**伪造读码结果**——UiTooltip
「现状吃透」整段汇报系漂移碎片拼接，已撤回；三通道双读重建后采信）。
原子探针 + 短串双读 + git diff 仲裁（回执层漂移 12 例中 git diff 通道
零漂移——此后一切以 git diff 为准，回执只看 exit code）。

### tooltip 配色灰度化 + 箭头撤（2026-12-23，欠账 #6 完全闭环）

维护者视觉裁定（临时页 #d9d9d9 双拍拍板）：箭头难看且对不准、深色泡
带品牌色青调。客观复盘后方向成立——且**灰度方案比品牌色提案更贴参考
站机制**（参考站两主题 --primary 彩度 0.042/0.013 ≈ 灰阶反转面，其
暗色 tooltip 本就是近白泡——我方恒深才是偏离参考站暗色的那一方）。

| 文件 | 内容 |
|---|---|
| `tokens.css` | +2 令牌对：`--surface-float` / `--text-on-float`（浮层反馈面，主题反转灰阶——浅=neutral-900 泡×neutral-0 字，暗=neutral-100 泡×neutral-900 字；三段式与 color-scheme 同构：基值 + `[data-theme="dark"]` + `@media` 跟随）。恒灰阶预置无关不进生成器；`#1c3235` 青调感知实锚（grep tokens.generated.css:42） |
| `components-content.css` | .tooltip 接线（对偶令牌）+ 箭头块撤（-22 行）+「与 Toast 同理」注释改写（恒深 → 主题反转灰阶） |
| `components-overlay.css` | .toast 接线 + 631-634 警告段改写（「--text-inverse 深底深字」前提随恒深撤销消失）+ close hover 白洗硬编码 → `color-mix(in srgb, var(--text-on-float) 12%, transparent)`（--surface-hover 先例，暗主题浅泡上的 hover 反馈修正） |
| `UiTooltip.vue` | 箭头撤净：span/data-side/import/ref/middleware getter→静态数组（触摸+排版保留） |
| spec | -2 箭头用例（14/14 绿） |
| 组件页 | ① 箭头句撤 + 恒灰阶句、⑥ 箭头行撤 |

**裁定链**：#28 雷拆（灰度对主题无关，一次机检守终身 vs 品牌色×白字×
13 预置逐套验）；Toast 同语言（「同理」注释保真）；箭头撤收益 -35 行。

**差异清单 +2**：① 箭头撤——参考站带箭头（几何挤：offset 6px vs 探出
7px 尖端插进触发器缘；信息冗余：邻近+高对比已建立关联；维护者视觉
主权）② Toast 偏离通知类恒深惯例（有意识偏离，通知语境可另裁）。

**消费面边界**：--surface-dark 保留（footer/侧栏仍青调 ink-800，各自
裁定未动）；组件层 surface-dark 引用清零（grep 双文件 =0 实锚）。

### 出号 v3.17.1（tooltip 灰度配色 + 触摸触发 + 排版归组件；箭头净撤，2026-12-23）

使用方可见净变化（vs v3.17.0）：

| 件 | 内容 |
|---|---|
| **触摸触发** | `pointerdown`（touch/pen）点按开 / 再点收 / 点外收——iOS 不合成 hover/focus，唯一入口；**不用 preventDefault**（合成鼠标事件全是幂等 no-op，滚动与触发器点击语义零风险）；`touched` 第三态进 open；Esc closeAll 含 touched（漏清卡死防线，spec 钉住） |
| **配色灰度化** | 新令牌对 `--surface-float` / `--text-on-float`（三段式：基值 + `[data-theme="dark"]` + `@media` 跟随，与 color-scheme 同构）：浅主题恒深灰 neutral-900（替换品牌调 ink-800 #1c3235 青调），暗主题恒浅灰 neutral-100（治暗页暗泡不可见）。**零 #28 雷**：灰阶对主题无关，一次机检守终身（vs 品牌色×白字×13 预置逐套验） |
| **排版归组件** | 面板级 p/ul/ol 边距归零 + 列表左对齐 + kbd/code 小样归组件（demo `.tdemo__kbd` 退役，消费方不再各自手写） |
| **箭头净撤** | a43875c 的箭头在 v3.17.0 tag 之后、无 tag 含它——§7「自造缺陷推送前修正」，净撤零感知。-35 行（middleware arrow / arrowEl / data-side / 四边 CSS / spec 两拍）；差异清单 +1（参考站带箭头：几何挤 offset 6px vs 探出 7px + 信息冗余 + 简化） |
| **Toast 跟** | 同入 `--surface-float`；close hover 白洗硬编码 → `color-mix(in srgb, var(--text-on-float) 12%, transparent)`（--surface-hover 先例，零新令牌）；偏离通知类恒深惯例（差异清单 +1，通知语境可另裁） |

**验证**：spec 14 绿（-2 箭头用例）；像素双拍（`#d9d9d9` 目验定稿——维护者两档回调 #f4f4f4 刺白 → #e3e3e3 仍偏白 → 定稿）；组件层 surface-dark 引用清零（grep 双文件 =0，footer/侧栏保留各自裁定）。

**发版闸注记**：check:overflow 存量红（1365 项，壳层/页脚/软导航域——与本批
浮层配色零机制交集 + 运行时反证 footer@320px 挂载实见；v3.17.0 发版时链死
第一段、overflow 从未执行，本次首曝光）——归因留专项（仪器漂移期 stash
对照被污染不可靠），欠账清单 +1。check:contrast 浅深两模式全扫 ✓。

**消费链**：admin 换钉 v3.17.1 随发版提交预告，链后三步程序实装。

### check:overflow 存量红 1365 归因收口：页脚断言对齐裁定五清退后口径（2026-12-24）

**依据存档**：[archive/2026-12-22-对标融合与壳层形态裁定.md](archive/2026-12-22-对标融合与壳层形态裁定.md) 裁定五——本轮无新决策，属存量欠账清偿 + 检查口径同步；归因过程与仪器教训记本条，不另立存档。

**归因（git -S 追史 + HEAD 全量重跑双证）**：

- 1365 = 85 页 × 16 档 × 1（页脚断言）+ 5（软导航探针）。页脚断言
  `#docs-footer .site-footer` 在全部组合各红一次，侧导航/工具条同断言全绿。
  **1365 > total 1360 本身就是指纹**：失败数超过组合总数 = 每组合各红一条
  + 组合口径之外的探针再叠 5 条。上轮「视口集中 320-880 窄档」「总量 2720」
  系对失败列表的误读（index@320 只是打印首项）。
- 根因：v3.16.0（ea5afa3）裁定五拆除文档站页脚（DocsFooter 组件 +
  main.ts 挂载删除，版本消费点迁 DocsSidebar #foot 落款块），check-overflow
  的页脚断言与软导航 shellKept 探针漏在清退范围外；彼时 check 链死在
  第一段、overflow 从未执行，v3.17.0 / v3.17.1 发版均未曝光——2026-12-24
  本轮首跑首曝光。
- 上轮「footer@320px 挂载实见（dev server）」反证系**探针口径错位**：
  `#docs-footer` 是 vite 构建期注入的静态空壳 div（永远在），断言探的是
  其内 `.site-footer` 内容——两边探的不是同一个东西，反证回答的是
  另一道题。
- 与浮层配色零机制交集（9801af7 实锚 + 本轮 HEAD 重测一致）。

**小修（口径类十处，check-overflow.mjs）**：页脚断言改探
`#docs-sidebar .side-nav__foot-mark` 落款块（外壳骨架底部锚点 + 兼守
「版本可见消费点唯一」契约）；软导航探针改侧栏 + 工具条两件套（落款块
随侧栏实例走，单独探等于重复）；页头页脚措辞与注释同步。

**重跑**：build:docs + 全量爬查 → **✓ 85 页 × 16 档 = 1360 组合全绿**
（含软导航五探针、落款块全档位含抽屉档、全部专项断言）。

**残留清单（挂「壳层清尾批」，非顺手范围）**：vite 注入的空挂载点
（v3.16.0 条目既记账「随下批清」）+ vite.config.ts 页脚段过期注释、
docs-nav.ts 两处 exclusion、nav.css / docs.css 三条死样式、
check-docs-classes.mjs 挂载点清单条目——挂载点拆除时一并清，需软导航
五探针真机走查保驾。

**仪器教训**：反证探针必须探断言探的**同一个选择器**——探宿主 div
与探内容是两道题；「挂载实见」类反证要先对齐口径再采信。

## 2026-12-24 · 命令面板与导航进度条形态裁定

**依据存档**：[archive/2026-12-24-命令面板与导航进度条形态裁定.md](archive/2026-12-24-命令面板与导航进度条形态裁定.md)

**纯裁定轮（未落码，大组件不抢跑）**。12-22 存档 §8-2 立项的形态缺口
本轮定版，八条结论 + 七项否决落档；三处待定项维护者全按建议拍板。

### 新增

- **形态裁定存档**（五节 + 否决表）：① 归属——`UiCommandPalette` 进
  框架（浮层家族，UiModal/UiPopover/UiDrawer 同层；焦点陷阱/键盘导航/
  aria/i18n 一次做对，先例 UiCountBadge）+ 导航进度条 **admin 胶水**
  （框架路由无关，呈现 ~40 行不值得六段契约全套；useInfiniteScroll
  判例）；② 触发——⌘K/Ctrl+K 全局键（输入焦点让位）+ 顶栏放大镜钮
  （kbd 小样复用 UiTooltip 批次组件体系）；③ 数据源 = admin 路由表
  meta **单一真源**（title/icon/permission，无权页不出现）——不建第二份
  面板清单；④ 进度条 = 视口顶 fixed 2px 通栏 + indeterminate 爬行 →
  减速 → 淡出，reduced-motion 跳变、pointer-events:none；⑤ 宽度 560
  （抽屉复杂档族规，否参考仓 640）；⑥ 钮位面包屑右侧铃铛左侧。

### 修改

- 无产品代码。

### 删除

- 无。

### UiCommandPalette 落码 + admin 接线 + 出号 v3.18.0（2026-12-24）

**依据存档**：[archive/2026-12-24-命令面板与导航进度条形态裁定.md](archive/2026-12-24-命令面板与导航进度条形态裁定.md)（五节裁定 + 七项否决；维护者三拍板全按建议）。

| 文件 | 内容 |
|---|---|
| `src/vue/components/UiCommandPalette.vue` | 新组件：与 UiModal 同骨架（原生 dialog + showModal、useFocusTrap autoFocus:false、useScrollLock、退场动画 target 比对 + 400ms 兜底、关闭显式还原焦点）；过滤 = label + keywords 子串不分大小写；↑↓ 循环跳置灰、Enter 执行；aria-activedescendant 模式（焦点恒在输入框）；current → 置灰 + aria-current="page"、disabled 同置灰；空态 role="status"；重复 item.id 打开告警；打开清查询 |
| `src/styles/components-overlay.css` | +.command-palette 段：顶对齐 min(20dvh,180px)、宽 min(560px,…)、surface-card/radius-card/shadow-modal 令牌；选中 --surface-tint-2/--text-on-tint（侧栏同语言）；字号 --fs-ui、muted --text-muted 全走既有令牌 |
| `src/vue/i18n/{messages,zh-CN,en}.ts` | +commandPalette.label / placeholder / empty（zh-CN + en） |
| `src/vue/index.ts` | +UiCommandPalette 与 CommandPaletteItem / Group 类型导出 |
| `src/vue/__tests__/command-palette.spec.ts` | +14 用例——全套 850 绿 |
| `docs/src/docs/demos/DemoCommandPalette.vue` + index.ts | 两演示岛**字面量注册**。工厂教训：先按 modal 模式写了 commandPaletteVariants 工厂 → 检查器静态扫描拼名是 `<camelCase前缀>-<键>`，与 kebab 注册名对不上（commandPalette-nav ≠ command-palette-nav），双向对账 4 红抓回 → 弃工厂改字面量（两变体不值工厂），检查器零改动 |
| `docs-dev/components/command-palette.md` | 六段组件页。标题合同教训：首版自拟段题（②动作组/③数据源/④无障碍）被 check-components 抓红——六段段题是固定合同（①外观②基础用法③属性④事件与插槽⑤边界⑥交互与键盘），照合同重排 |
| `docs/build-component-pages.mjs` | 浮层分类 slugs +command-palette（首版落「其他」有 ⚠，归位浮层家族） |
| `qingluan-admin/web`（接线，随换钉 v3.18.0 生效） | ShellLayout：⌘K/Ctrl+K 全局键（输入类控件让位）+ 触发钮（面包屑右、铃铛左，kbd 小样）+ 面板装配（数据源 = nav.config 单一真源：与侧栏同一把权限筛子同一套分组、current = 路由前缀命中；主题三态 = 与顶栏 toggle 同口径——本地会话 + 存储防闪，服务端持久化仍走个人中心唯一写路径）；+`components/RouteProgress.vue` 胶水件（fixed 2px 顶条、beforeEach → 爬行、afterEach/onError → 冲线淡出、reduced-motion 1ms、pointer-events:none） |

**验证链**：typecheck 0 错；vitest 850/850（+14 新）；npm run check rc=0（86 构建页 / 64 组件 / 61 组件页全同步）；check:overflow 86 页 × 16 档 = 1376 组合全绿（新组件页过全档扫描）；check:contrast rc=0。

**出号**：v3.18.0（新增组件 = 次版本，§7 表）。版本点位六处：package.json、lock×2、site.ts VERSION、starter 安装行、index.html 徽章×4。

### admin 真机走查 + 关态残留修复 v3.18.1（2026-12-24）

**走查（admin dev 5174 + IAB 真浏览器，admin 账号实登）**——交互科目全绿：
⌘K 触发钮落位（面包屑右、铃铛左，kbd 小样）✓ / 面板数据 nav.config 单源
（管理 / 系统和安全 / 主题三组，权限筛与侧栏同把）✓ / current 置灰随路由
（/dashboard 工作台灰、/users 用户管理灰）✓ / 「用」过滤精确收窄、空组隐藏
✓ / ↓ 跳灰轨迹逐拍验证（a0 工作台 → a1 角色管理跳过灰的 /users 项 → a2 站内信）
✓ / Enter 导航（/users、/audit 实落）✓ / **真 Esc**（CUA 真键——合成 Escape
不触发原生 cancel 是浏览器语义，不算数）关面板 + 焦点还原触发钮 ✓ /
主题动作翻浅色 + 存储防闪（与顶栏 toggle 同口径）✓ / **进度条当场逮住**
（导航期 .route-progress 2px × 1270px 爬行中）✓。

**缺陷（推送后首发，出 v3.18.1）**：`.command-palette` 基础规则误写
`display: flex`——作者层压过 UA 的 `dialog:not([open]) { display:none }`
（作者层恒赢，与特异性无关）。关着的面板以实体箱留在文档流：a11y 树全程
在场（读屏幽灵面板）、admin 100dvh 壳内落折叠线下、文档站页尾实体箱拦截
点击。**为什么三层检查都没抓**：spec 只断言 open 属性（happy-dom 不算
computed display）；docs 爬查不查关态可见性；对比度只管颜色。修复 = flex
挪进 `[open]` 态 + **check:overflow 新增全站兜底断言**（任何
dialog:not([open]) 计算样式必须 none——modal/drawer/未来 dialog 类组件
一次入网终身机检，§10「能变成检查的别写成注意事项」）。修复在 docs 站
真浏览器双拍：关态可见数 0、开启态 display:flex + 顶部 144px=20dvh 精确。

**仪器怪象补记**：IAB Playwright 对顶栏触发钮的 locator click 两度超时，
但 elementFromPoint 证明命中测试干净（按钮本体接点）——改原生
`btn.click()` 全通。与 12-23 观察项（Playwright 可操作性超时但 hit-test
干净）同族，仪器层记账不改产品。

**环境实锚**：上会话残留 dev 进程（PID 19272）持 5174 锁但端口无响应，
optimizeDeps 钉 v3.17.1——「换钉后 dev server 必须重启」族第四例，杀之
重起即愈。

### 对标批次收官：C 项「间距与节奏」页 + knip 接入（2026-12-24，不出号）

**依据存档**：[archive/2026-12-18-对标shadcn-admin-机制盘点与下一阶段规划.md](archive/2026-12-18-对标shadcn-admin-机制盘点与下一阶段规划.md) §3-C（foundation 页）+ 裁定六（工程护栏 knip）——纯文档 + 纯检查 + 死代码清理，§7 不出号，随下个出号并入公开导出。

**C 项**（`docs/spacing.html` + `demo/spacing.css` + 三处登记 PAGES / NAV_LINKS / DocsSidebar GROUPS，87 页 / 26 导航项）：

- 五节：三级间距制（L1 交界 0 / L2 页容器 p-4 lg:p-6 / L3 gap 单腿）→ 刻度与角色（三档角色 + space-5 页面层禁用）→ 题头方向（离上文远、离下文近）→ **shadcn 实测对照表**（刻度 / margin / 一致性来源 / 中间档四维，数据出自对标存档实测）→ 检查与豁免（两条规则 + 三通道）。
- **防第二份真相设计**：刻度标尺不做数值表格——条形宽度直接吃 `var(--space-N)`，令牌调整自动跟随，页面零数值文本（§9 硬规矩③的落地变体）。

**knip**（devDependency + `knip.json` + `check:knip` 挂 check 链尾——CI 随链生效，裁定六验收③「knip 接入」兑现）：

- 首跑 34 项 → triage 清零：
- **真死代码删除**：DemoExtras 七个死演示导出（150 行——index 全从独立 .vue 引，DemoExtras 内副本零引用）+ UiModal.getOpenModalCount（诊断函数全库零引用）。
- **幽灵依赖显式化**：sharp（bake-image.mjs 在用但树里根本没有——历史产出在、依赖丢失，**现状是坏的，装回救活**）+ @vue/compiler-sfc（check-vue-template-comments 在用，此前靠 hoist）。
- **豁免三件（删前必核的第三次胜利）**：SideNavList / SideNavFlyoutItems / SideNavFlyoutList——knip 的 vue 解析对 .vue→.vue 链失明，四级活链（UiSideNav:114→Node:128→{List, FlyoutItems}→FlyoutList:63）被误报孤儿；grep 实锚后全走豁免不删，**直接删即断侧栏**。待 knip 升级复验。
- 三个组件类型（BadgeVariant / PopoverTriggerAs / SkeletonPreset）文件内自用被 `ignoreExportsUsedInFile` 覆盖；收编公开 API = 加导出扩面，须随次版本出号——候选记账不抢跑。

**orderByDesc 存疑销账**：服务端 UserService 显式 `orderByDesc(createdAt)`（最新在前）为有意行为，URL 化后排序参数化——非缺陷，记账销。

**出号判定**：无使用方可见变化 → 不出号；公开导出随下个出号带走本批。

### UiDataTable 固定列 + 出号 v3.19.0（2026-12-24）

**依据**：admin 真机走查暴露的行锚丢失 + 操作栏不可达（20+ 列业务表横滚时）；对标 Element/Ant/Arco 全员标配的准入能力。

| 文件 | 内容 |
|---|---|
| `src/vue/components/table-context.ts` | DataTableColumn +`fixed?: "left" \| "right"` |
| `src/vue/components/UiDataTable.vue` | sticky 定位（colStyle 注入 left/right 偏移量）；偏移量 = 同侧前置固定列宽度之和 + 勾选列 40px；fixed 列缺 width dev warn；勾选列联动固定；滚动侦测（wrapRef + ResizeObserver → overflowLeft/Right → 阴影类切换） |
| `src/styles/components.css` | +.table--fixed（border-collapse 改 separate + spacing: 0——collapse 下 sticky 边框不跟）；固定格 sticky + surface-page 底色 + 悬停同步 + 分界线 + 滚动阴影 |
| `src/vue/__tests__/datatable-fixed.spec.ts` | +9 用例（fixed 类归属 / 偏移量 / 累加 / 无 fixed 退化 / 缺 width warn / 勾选列联动）——全套 859 绿 |
| `docs-dev/components/data-table.md` | ③ 属性补固定列文档 + ① 外观补 demo（data-table-fixed）+ 代码块 |
| `docs/src/docs/demos/DemoDataTable.vue` + index.ts | +fixed 变体（七列宽表，姓名钉左 + 操作钉右） |

**实现要点**：
- border-collapse collapse → separate + spacing: 0（collapse 下 sticky 边框不跟；只有 border-bottom 的设计下视觉等价）
- 底色用 surface-page + 悬停同步 surface-hover（否则悬停色撕成两截）
- 阴影按滚动位置出现/消失（can-scroll-left/right → box-shadow 切换）

**验证**：typecheck 0 / 859/859 / check rc=0（61 页 / 868 类）/ build 绿。

**出号**：v3.19.0（新增组件能力 = 次版本，§7 表）。点位八处对账。

### admin 间距清欠：九页三级间距制转化 + 豁免台账清零（2026-12-24，不出号）

**依据**：check-spacing 豁免台账（2026-12-21 首跑挂账 9 页）+ 间距与节奏页口径。纯样式转化，§7 不出号。

39 处违规 → 0（8 页转化 + ShellLayout/UsersPage 首跑后已自愈零违规 + 1 处 spacing-allow 题头例外）：

| 页 | 违规 | 转化 |
|---|---|---|
| AuditPage | 4 | 根 flex col gap space-4 统一节奏；pager/toolbar/filters/message margin 全撤 |
| LoginPage | 6 | 卡片 flex col gap space-4；hint 嵌套 gap space-2；裸值 14/6/20/24/8 归刻度 |
| MessagesPage | 6 | 根 gap space-4；两个 Modal 包页面自有栈（detail/receipts gap space-4 + attach/receipt-group gap space-2）；chip 圆点改父 gap；divider margin 撤（父栈管） |
| ProfilePage | 5 | 三个 .profile__block flex col gap space-4；title/hint/identity/actions/error margin 全撤 |
| RolePermissionsPage | 6 | 面板 flex col gap space-4；panel-head 嵌套 gap space-1（title+hint 紧配）；section 嵌套 gap space-2（title→rows） |
| RolesPage | 1 | pager margin-top 撤（根 gap 管） |
| SettingsPage | 5 | gap 48px→space-12（裁定五拍板值的令牌化）；其余归 space-3/4；h2 题头方向走 spacing-allow |
| UserDetailPage | 4 | 根 gap space-6（页面节奏）；块间 border 分隔改 padding-top space-4（margin 撤）；块内 gap space-3；empty margin→padding |
| ShellLayout / UsersPage | 0 | 首跑后已自愈（壳层本 L1/L2 + UsersPage 装配替换已治），台账白摘 |

**验收**：check-spacing 12 文件 × 0 豁免 × 0 违规 ✓ + admin build 872ms ✓ + npm run check rc=0 ✓。

**仪器教训**：RolePermissionsPage 的 Read 工具返回编造内容（完全不同的文件），sed 小窗行号互证才拿到真态；`<template v-if>` 换 `<div v-if>` 时闭合标签遗留 `</template>` 导致 build 炸——vue-tsc --noEmit 不查模板标签配对，build 才是模板结构跑不掉的闸。

## 2026-12-25 · v3.19.1 出号（useTheme 同键共享仓 + 固定列防挤压随包）+ admin 细节轮 + CI 红因双收口

依据存档：无新决策

### v3.19.1 出号链

- **useTheme #19 根治**（532c942）：同键多实例共享仓按 storageKey 分桶（模块仓 Map，SSR 路径不缓存防跨请求泄漏）；一处切换处处原地跟上（`watch(mode, apply)` 重放属性与 theme-color，发起方不必是写 DOM 的那颗）。spec +1（多实例同源互跟；「独立键循环顺序」是既有用例补独立键防共享仓串味）。
- **UiDataTable 固定列防挤压随包**：d7fa5da 的 colStyle `min-width` 落在 v3.19.0 tag 之后未出号——**「fix(demo) 提交混入组件行为改动」是流程漏洞**，钉版消费方（admin）吃不到，固定列在钉版只钉不撑、列照旧被压（tag 内 0 处 min-width 实锤）。教训成文：组件行为改动混进演示修正提交 = 第二份真相的提交易 variant，出号链必须以「使用方可见差异」为准逐提交过闸。
- 发版提交 e5d3388 + tag v3.19.1：点位八处对账 + CHANGELOG 公开条目 + 发版快照并入；门禁 overflow 1392 组合 / contrast 双模式 / 结构链 / typecheck / 测试 860 全绿后动 tag；导出 fcf7f50 推双远端。
- **admin 换钉**（605b47b）：三步程序，锁 resolved fcf7f50 双核一致，build 绿 1.9s。

### admin 真机走查（换钉后闭环）

- **固定列**（94e2fd4）：UsersPage 全员显式列宽 + fixed left（勾选/序号/姓名）right（操作）。真机复验：横滚条出现、两端钉住、行高从折行竖排（~101px）回单行、状态徽章不折行；1280 实测容器 762 < Σ918（含勾选列）→ 横滚 ~156px。用户走查抓出「变形态」后归因到钉版缺防挤压，换钉即愈。
- **⌘K 主题同步**：钉版实锤复现 #19（⌘K 执行主题动作后顶栏 toggle label 停旧值）→ v3.19.1 换钉后闭环（浅色动作 → 顶栏图标原地跟太阳；恢复跟随系统态收尾）。触发钮/键逻辑（CDP press 通道打不到 handler 是仪器限制，同形合成事件钉住）/过滤/导航/关态全项过。

### Payload 分区块逐页对账

- SettingsPage 五参数语义归堆三块（登录与会话/账号与口令/上传，8db4ad5）：分区标题 + 组间细线 + 左栏锚点随块走；未知参数进「其他」兜底块不静默丢（后端将来加参数不丢展示）。Profile/UserDetail 免动（已是分区块/对账单形态）——对账结论：表单型页欠账清零。

### 公开仓 CI 红因双收口（悬账两版，本轮闭环）

- **现象**：v3.19.0 与 v3.19.1 的公开 CI Check 均红，本地与导出树 `npm run check` 全绿；注解只点名「check 失败： npm run check:knip」。
- **诊断路**：Actions 日志匿名不可见 → check-run 注解 API 无鉴权可读，但注解只带脚本名 → **run-check-ci.mjs 增强为失败注解携带脚本输出尾**（捕获 stdout/stderr、% 转义 %0A 换行）→ 导出推送一轮，注解尾巴吐出 `MODULE_NOT_FOUND` 栈——**真因根本不是 knip**。
- **真因**：执行器对链条目一律 `node` 前缀拼 args，链尾 `npm run check:knip` 被拼成 `node npm run check:knip` → MODULE_NOT_FOUND。knip 入链（12-24）起 CI 就没绿过，knip 背锅两版。
- **二轮收口（注解增强后的复跑仍红，尾巴吐的还是 MODULE_NOT_FOUND）**：npm 派发首版把 npm-cli.js 路径写死 Windows 布局（`<prefix>/node_modules/`），CI 的 Linux 布局在 `<prefix>/lib/node_modules/` → 派发自身 MODULE_NOT_FOUND。修成双布局探测（win/linux 前缀各试一个）+ PATH 兜底（Linux shebang 直启 / Windows shell）。
- **环境事实入账**：export-public 同步时清空目标树（.git 除外）——每轮导出后本地 CI 复现树要重新 `npm ci`；本轮 test4 的 ERR_MODULE_NOT_FOUND（@vue/compiler-sfc）即撞在重导出后的空树上，属环境非回归。
- **复验**：修后导出树经执行器全链跑绿（npm 前缀尾条目含）；CI 复跑双绿（Check 入链以来首绿 + Deploy）。
- **方法论沉淀**：①「注解只带脚本名」的公开可观测设计在链里混入非 node 条目那天起就注定失明——失败输出必须进注解；②本地复现树（导出目录直接 npm ci + 跑链）是 CI 红的第一诊断现场，Node/OS 差异用「同文件同锁文件换执行器绿」逐项排除。

### 仪器漂移记账（本轮环境）

- Read/浏览器探针/node_repl 多通道轮番返回编造或乱码内容（键形对不上代码、几何读数与算术矛盾、 fabricated 截图描述）——采信口径收缩为「git 实锚 + 任务退出码 + 真实截图」三通道；单发探针双读不一致一律作废重测。上轮「Read 工具两度编造」教训本轮以更大幅度复现。
- dev server 陈旧进程持 5174（「换钉后 dev 必须重启」族再 +1 例）——换钉复验前杀旧起新已入流程肌肉记忆。

## 2026-12-25 · v3.19.2 出号（固定列表宽语义反转：宽屏摊满）+ admin 换钉三档验收闭环

依据存档：无新决策

### 宽屏挤边根因与修法（用户走查驱动）

- **现象**：1697 视口下工具行+表格挤在左边 ~1030px，右侧大片空白（用户红框截图）。
- **根因**：组件 inline 直写表格 `min-width:Σpx`，同属性**盖掉样式表 `.table--fixed` 的 `min-width:100%` 保底**——宽容器下表宽回落到 auto 的内容宽（≈Σ），摊满从不发生。CSS 与 inline 打架，inline 赢。
- **修法**（3e1b82a）：`.table--fixed` 改 **width:100% + min-width:max(100%, var(--table-min-w))**——摊满与下限在 CSS 里 max() 合成；组件 inline 从 `min-width:Σpx` 改传 `--table-min-w` 变量。两处一个语义：表格永远摊满放得下的宽度，放不下才横滚。
- **设计模型修正（用户质疑驱动）**：上一版「视口三档」是错的——正确变量是 (容器宽, Σ列宽, 列内容性质)。**分界线 = 容器 vs Σ列宽，无视口档位**：1920+20 列照样滚+钉（固定列有滚动时工作、无滚动时隐形，永不退化）；列 width 语义升格为「窄屏硬底线 + 宽屏分摊基准」，不可折行列给足 width 即可，不新增 API。超宽屏列少摊满被摊得很宽：摊满优于留白，分列设计归排版（维护者拍板）。
- spec +4 三态合同（变量传递/含勾选列/inline 不直写 min-width/CSS max 合成）13 绿；组件页补表宽行为合同。

### 出号链与三档真机验收

- 发版 00b250e + tag v3.19.2（八点位 + CHANGELOG + 快照并入；导出树全链复验绿后动 tag）→ 导出 37fc2c5 推 gitee/github 双远端 → admin 换钉 v3.19.2（130848e，锁 resolved 37fc2c5 双核一致，build 绿 1.7s）。
- **三档真机验收（/users 全真实种子 9 行）**：1440 临界档——容器 ~933 ≈ Σ958 摊满 + 微滚 ~25px 贴线、操作钉右、无空白带 ✓；1920 满宽档——完全摊满无滚、余量按内容比例分摊（部门列宽绰单行、角色列自然折行）、状态徽章完整 ✓；1280 横滚档——表撑到 Σ 出横滚、操作钉右恒可达、行高单行无回归 ✓。
- 用户最初投诉的「挤边 + 右侧空白」三档全部消失。

### 流程教训（本轮环境）

- **shell cwd 漂移伪装成「通道编造」**：上轮 dev 会话的 `cd qingluan-admin/web` 持久化后，后续相对路径全部双层解析报错——回执「乱码/路径不存在」实为**错误 cwd 下的正确执行**。判据升级：回执异常先核 cwd（`pwd`）再怀疑通道；长会话一律仓库根起命令或绝对路径。

## 2026-12-25 · v3.19.3 出号（固定列窄容器钉列降级 pin + 分界线余量化）+ admin 换钉三档验收

依据存档：无新决策

### 背景（用户 pad 走查驱动）

用户 pad 截图暴露两问题：①固定列表格 chrome（宽度/底色/错位）泄漏进卡片态；②卡片态操作列裸 ⋮ 不可读。业界调研（shadcn-admin 本地源码 + 若依/Element/AntD 知识积累）定调：后台表格移动端正解 = **桌面优先横滚兜底**（A 阵营压倒性主流；Vuetify/Quasar 的卡片化是显式可选能力；Atlassian/Material 主张移动重设计页面）。拍板：admin 业务列表显式 `responsive="scroll"`（不随 <10 行阈值漂成卡片），固定列钉两端保留。

### 框架改动（出号 v3.19.3）

- **列定义新增 `pin: "always" | "wide"`**（默认 wide=窄容器跟滚，参考站语义；勾选列内置恒钉）。窄容器 <700px（容器查询，按表格容器宽非视口——侧栏/树占用自动计入）未 pin 固定列整体退场（position:static + 底色/分界线透明，hover 同 Specificity 压制）。
- **固定列宽与偏移全量 CSS 变量化**（--cell-w/--cell-min-w/--cell-left/--cell-right，样式表消费）：钉列生死由样式表状态机裁决，inline 掌权会盖不住（--table-min-w 同构教训二度）。
- **恒显 1px 分界线并入余量条件**：分界线只随 `.datatable--overflow-*` 类出现（无滚动余量不显竖线——深色主题下恒显竖线形似边框破坏视觉体系，用户走查实锤）。
- spec +5（pin 默认/always/勾选内置/变量传递/CSS 合同）18 绿；组件页补钉列降级与分界线行为。
- **省略号手法的诚实结论**：auto 布下列随内容自撑宽，省略号在「列被 min-width 锁死」的固定布局才需要（参考站是 table-fixed 布局）——我们 auto 布局下不需要做（列自适应内容已被 1440 截图证实：wangzhiyuan 完整显示）。

### 出号链与三档真机验收

- 发版 bc460ee + tag v3.19.3（八点位 + CHANGELOG + §5 快照并入；VER/TRUTH/PKG/CHECK 四门禁绿）→ 导出 04d0415 推 gitee/github 双远端 → admin 换钉 v3.19.3（锁 resolved 04d0415 双核一致，build 绿 1.6s）。
- **admin 列配置**（UsersPage）：勾选/序号/姓名三列恒钉（勾选内置+序号显式 pin always——序号不钉会在勾选与姓名之间留 64px 窥视缝露滚动内容，真机实锤后修正）、操作列跟滚（900 视口下 ⋮ 钉右改为跟滚，减少钉占宽）；`responsive="scroll"` 显式（业务列表不随行数漂卡片）。
- **三档真机验收（/users 真实种子 9 行，截图四张）**：900 退场档——无卡片化 ✓、横滚生效 ✓、滚到最右勾选/序号/姓名三列钉左连贯（窥视缝修正后）、操作 ⋮ 到位、无竖线 ✓；1280 双端钉档——回归无变化 ✓；1920 满宽档——完全摊满无滚、部门路径全部单行 ✓。

### 流程教训（本轮环境）

- **shell cwd 漂移**：`cd qingluan-admin/web` 持久化后相对路径双层解析（`docs/build-component-pages.mjs` MODULE_NOT_FOUND）——回执异常先核 `pwd`。
- **通道捏造与真实写入并存**：多轮 Edit 回执路径捏造（同字异形文件名）但 Read 复核落盘真实且正确——采信口径维持「Read 工具实锚 + git 实锚」，回执文字仅作线索。

## 2026-12-25 · v3.19.4 出号（固定列滚动提示去实线）+ admin 换钉真机确认

依据存档：无新决策

- **用户走查二连**：v3.19.3 的分界线余量化后，横滚中的 1px inset 实线仍在（滚到哪侧哪侧出线，贯穿全表的硬线看着难受）——余量提示只留 3px 柔和投影，inset 实线分量删除。钉列与滚动列的分隔交由阴影表达（参考站 drop-shadow 同思路）。
- 出号链：发版 1fe6670 + tag v3.19.4 → 导出 c12a367 推 gitee ✓ / github 首推网络超时、后台重试任务挂起自动补推 → admin 换钉 v3.19.4（7cfeb90，resolved c12a367 双核一致，build 绿 1.8s）→ 真机确认：1280 横滚中无实线 ✓ / 1920 无滚无线 ✓。

## 2026-12-25 · admin 被删事故：恢复 + 防线三层收紧（后端 50275b1）

依据存档：无新决策

### 事故链（全实锤）

- 用户以 admin 登录在用户管理页删除了 admin 自身（交棒删除）——**判定通过**：`ensurePageUserSurvivor` 数「持 page:user 的活账号」，王志远（人事专员，enabled，持 page:user + user:assignRole 等 10 点）计数 = 1 → 删除合法。
- **后果**：admin ghost 化（username→ghost、口令清、角色撤），王志远虽能进用户管理页但**无 role:*/settings:* 权限**——无力重建管理员；AdminBootstrap 的自救发放被 `admin_password_issued` 一次性标记永久关闭 → 登录死锁。
- **恢复**：停后端 → H2 嵌入式直改库（username 恢复 admin / V904 固定哈希 / r-admin 角色重挂 / status enabled）→ 重启后端 → Ql@Walk#2026 登录验证 ✓。AUTO_SERVER 外连走局域网 IP 被防火墙拦（嵌入式直开的前置是停后端）；恢复 SQL 存档于会话记录。
- **二次删除澄清**：恢复后 admin 又变 ghost——初判「测试又删」为误（集成测试的内联 properties 隔离 mem 库 admintest 早已生效，mvn test 从未触碰文件库）；真因 = 用户浏览器在第一删后用**仍有效的 admin 会话**再次执行删除，打到当时**未含新防线的后端进程**（防线代码部署晚于该进程启动）→ 放行。处置：二次恢复 + 后端换新防线进程——**再删会被 409 LAST_ADMIN 拦**（王志远不持 r-admin 角色，新判定锚角色）。会话不落库（内存 store），后端重启即全部失效——「重启后端 = 踢全部会话」是恢复操作的隐含步骤。

### 防线三层（50275b1）

1. **交棒判定换锚**：删除 is_system 账号的幸存者判定从 page:user 改为「持有系统管理员角色（r-admin）」——page:user 只代表能看列表（人事专员也有），不代表能接管系统。
2. **assignRoles 拒绝变更 is_system 账号的角色**——防摘除 r-admin 制造「is_system 账号但无系统管理员角色」的无锚态（判定绕开的变体路径）。
3. **r-admin 角色锁**（RoleService.update）：名称不可改、权限点集合只允许追加——权限点删减的效果等同删除角色。删除入口的 ROLE_BUILTIN 拒绝已有。

### 白名单漂移双补（连带 bug）

PERMISSION_WHITELIST 与种子不同源两处：page:org（V900 即有、白名单长期缺失）/ user:delete（V902 追加时漏改）——凡提交含缺失点的角色编辑全部 400。全量提交（21 点）撞出。防线判定的 SQL（countPageUserSurvivors 家族）不受此影响。

### 测试

- 测试⑧按新裁定改写：r-admin 权限移除 → ROLE_SYSTEM_PERM 400；全量幂等提交 → 200。LAST_ADMIN 角色路径判定保留（自建角色摘 page:user 场景仍由它兜底）。
- 42/42 绿。运维必备案：**H2 嵌入式恢复法**（停后端 → RunScript 直改 → 重启；AUTO_SERVER 外连在本机防火墙下不可用）与 **admin_password_issued 标记的一次性语义**（ghost 后无自救通道）。

## 2026-12-25 · v3.19.5 出号（UiDataTable 加载骨架 + 页面过渡令牌/类）+ admin 壳层批一落地 + 换钉

依据存档：无新决策

### 框架（v3.19.5）

- **UiDataTable 加载骨架**：`loading` prop（此前 admin 一直传死 prop 的透明属性陷阱转正）——表体渲染 5 行骨架（列对齐表头、块宽 70%、aria-hidden），`.table-skel` 样式。spec +2（20/20）。
- **页面过渡令牌/约定类**：`--motion-page-out/in/shift` + `.page-*` transition 类（退场下滑+淡出 140ms / 入场从下上滑+淡入 180ms；reduced-motion 直通）。文档站 MPA 无真实路由过渡，观感由后续演示岛模拟（本版未含演示岛，组件页合同段已文档化）。

### admin 壳层批一（098d135）+ 换钉（5a1dd5f）

- 侧栏开关下移底部（show-mode-toggle 重开；抽屉把手保留顶栏）/搜索框左置伪输入框（<1024 收缩 icon）/面包屑行（末节 --text-brand 主题色、随滚无 sticky）/内边距四边 space-6。
- PageHead 九页下线：列表页动作钮迁工具行右端（UsersPage 新增用户/RolesPage 新增角色/AuditPage 导出 CSV 入 filters 右端/MessagesPage 写消息独立 pagebar 行）；Settings/Profile 直接分组开始；Dashboard 速览卡片直接开始（统计句删除——速览卡片自带计数）；详情页单据头保留。
- UsersPage 骨架接入：树+表格 UiSkeleton（延迟显形 300ms——快网直出内容，骨架一闪而过反而难看）。
- **省略号手法的诚实结论**：auto 布下列随内容自撑宽，参考站的 truncate 在我们固定布局才需要——1440 截图 wangzhiyuan 完整显示即证，不做。

### 三档真机验收（900/1280/1920，截图三张）

- 900 退场档：无卡片化（responsive 显式 scroll）✓、横滚生效 ✓、左钉组连贯 ✓、无竖线 ✓、面包屑/搜索框/开关下移全部生效 ✓。
- 1280 双端钉档：回归无变化 ✓。1920 满宽档：摊满无滚 ✓。
- **admin 二删误判修正**：集成测试的内联 properties 隔离（mem 库 admintest）早已生效，mvn test 从未触碰文件库——「测试二删」实为**恢复后旧会话仍有效 + 当时后端进程无防线**（防线部署晚于该进程启动）的组合窗口；后端重启即踢全部会话（内存 store）。详见当日 admin 事故条目。

## 2026-12-25 · admin 壳层批一（面包屑独立行/搜索框左置/开关下移/内边距32/骨架接入/PageHead 下线）+ v3.19.6 补出号

依据存档：无新决策

### 壳层批一（098d135 / cb33d87）

- 侧栏开关下移底部（show-mode-toggle 重开；抽屉把手保留顶栏——关着的抽屉无底部）/搜索框左置伪输入框（<1024 收缩 icon）/面包屑行/内边距四边 32/PageHead 九页下线（列表页动作钮迁工具行右端、Dashboard 速览卡片直接开始、详情页单据头保留）/UsersPage 骨架接入（树+表格 UiSkeleton、延迟显形 300ms、死 :loading 清理）。

### 面包屑独立行重构（cb33d87，sticky 版三破绽复盘）

sticky 版三破绽（用户走查红框）：左右缩进 32px 不满宽（两侧漏滚动内容）、阴影宽度跟着不满、top:-32 让顶栏切换钮浮入固定区。重构 = **面包屑移出滚动容器成独立固定行**（在滚动容器外天然不随滚、左右到边、下缘余量投影挂整行满宽）。滚动侦测 data-scrolled 挂自身。

### v3.19.6 补出号（离场纯淡出 + 时长 300ms）

- **双滚动条根修**：离场 `translateY(20px)` 在离场瞬间撑出 html 瞬态滚动条（与 content 滚动条并存 = 用户走查双条）。离场改**纯淡出 120ms** 快速让位，入场保留 180ms 上滑+淡入——总感知 300ms（用户拍板时长）。
- **白名单漂移双补**：page:org（V900 即有、白名单长期缺）/ user:delete（V902 追加漏改）——全量提交才撞出。

### pad 态定调（业界调研实锚）

后台表格移动端正解 = 桌面优先横滚兜底（shadcn-admin 本地源码 `max-md:sticky` 只钉勾选+姓名 + 若依/Element/AntD 全线横滚无卡片变换；Vuetify/Quasar 卡片化是显式可选能力；Atlassian/Material 主张移动重设计页面）。admin 业务列表显式 `responsive="scroll"`，不随 <10 行阈值漂卡片。

## 2026-12-26 · admin 壳层批二（双滚动条根治/页面动效摘除/四边 48/面包屑并入顶栏）→ admin/v0.5.4

依据存档：无新决策（维护者五项走查拍板 + 四项确认）

### 双滚动条根治（持续态第二病灶，与动画无关）

- 真凶 = 框架 `.u-sr-only`（position:absolute，utilities.css 标准写法）在 UiPagination「每页条数」（UiPagination.vue:38）等处的实例：`shell__content` 为 static 时其包含块落到文档级，**逃逸内容区裁剪**，静态位置把文档撑到 1221px（视口 720）→ 根级滚动条与内容区滚动条并存（走查图1实锚，修前根可滚 501px 实测）。v3.19.6 修的「离场位移瞬态滚动条」是另一回事——彼条与动画相关，本条持续态与动画无关，勿混记账。
- **修复 = `shell__content` 加 `position: relative` 一行**：内容区成为 absolute 后代的包含块，裁剪闭合；每个带分页的列表页（audit/users/roles/messages）及 Steps/Countdown 等其他 sr-only 使用者一并受益。
- 修后实锚：文档 720 = 视口、根滚动 0、全页唯一滚动容器 shell__content。
- **候选留裁定（未动）**：框架给 `.u-sr-only` 加 `top:0; left:0` 钉到包含块左上，根治此类逃逸、全体使用方受益——走出号链。

### 页面动效摘除（维护者拍板）

- `<transition name="page" mode="out-in">` 摘除 → 裸 `<router-view />`（ShellLayout）。框架 `.page-*` 约定类与令牌保留（文档站演示岛不受影响），admin 侧无需框架出号；「时长加到 300ms」诉求随之注销（原全程 120+180 已是 300ms）。

### 内容区 padding 收归壳层（四边 48）

- `shell__content` padding = `var(--space-12)`（48 四边）；topbar 行与面包屑行左右同步 48——三线齐缘实测（侧栏右缘 220，搜索框/面包屑/内容首块全落 268）。
- 九页清根容器 padding：audit/dashboard/roles/profile/user-detail/roleperm/placeholder/messages/users（原各页 16/24、四边16、32 混用不一，收敛后根零 padding、壳层单一出处）；LoginPage 独立布局不动。
- <640 档维持 12/16/20；顺手把窄屏 topbar 行/面包屑行（原恒 32）与 content（12/16）的错位一并收敛到 16。

### 面包屑并入顶栏（header 两行制）

- 第一行搜索+工具钮（--topbar-h 高度带不变），第二行位置导航（末节主题色保留）；滚动投影信号从面包屑行迁 header 下缘（滚动显影/回顶摘除实测）。
- 与 12-25 批一「面包屑独立行」裁定的关系：**非翻案**——sticky 三破绽的解法本就是移出滚动容器，并入 header 后仍在滚动容器外，天然不随滚；纯 DOM 归组变化。

### 复验

- admin build 绿 2.27s；根 check EXIT=0（开场与收尾各一次）；浏览器走查：登录→audit→切 users 全绿（单滚动条/48/对齐/阴影显影与摘除/无过渡类残留），截图目检。
- 环境插曲：dev server 与后端中途掉线（非本轮所致），start-demo.cmd + npm run dev 后台拉起后继续。
- 发版：单提交并快照（§7 顺序），注解 tag `admin/v0.5.4`，push origin main --follow-tags。公开导出链（export-public.mjs 双远端）随下次框架出号一并走。

## 2026-12-26 · 框架批 v3.20.0（树选中两层制 + label-visible + 79a1f4c 红测补账）

依据存档：无新决策（admin users 页走查拍板，讨论轮客观核验后执行）

### 树选中两层制（选中语言修订）

- `.tree__row--selected` 去 tint 底，改品牌文字（`--text-brand`）+ medium 字重——树是「页内选择」（筛部门、选节点），与主导航同屏同色混淆域（走查实锚：users 页左树选中与左侧导航选中同为浅底色块）。hover 照旧灰底不塌缩；v3.14.0 选浅底的动机（勾选框白勾可读）随底色移除自然消失。
- DEVELOPMENT §14「选中与重量语法」修订为**两层制**：导航级浅染（侧栏/分段/tabs pill/btn-group/checkline/分页），页内选择级（树）品牌文字。
- 使用面核查：UiTree 消费者 = admin users/站内信选人/角色权限三树 + 文档站演示岛——全部随新语言，一致性走查随 admin 批验收。

### UiTree `label-visible` + UiField `label-sr-only`

- UiField 增 `labelSrOnly`（标签挂 `u-sr-only`，元素与 labelId 都保留——`aria-labelledby` 连线不断）；UiTree 增 `labelVisible`（默认 true）透传。动机：树作侧栏过滤器唯一控件时可见标题冗余（users 页拍板「组织架构几个字不要」）；`display:none` 会把 aria 名称断掉，sr-only 是唯一正确路径。
- 命名沿用 UiTable `captionVisible` 惯例；组件页 props 表 + 单选节选中观感说明同步。

### 79a1f4c 红测补账

- v3.19.7（滚动提示视觉全面移除）删了 `.datatable--overflow-right` 柔影规则但漏同步 `datatable-fixed.spec.ts` 的样式表合同——红测自那笔推送起挂着（871 里 1 红）。断言改「彻底不存在」防视觉表达回流，测试名同步。教训同「fix(demo) 混入组件行为改动未出号」一类：**组件视觉改动必须连 spec 合同一起过**，check 链当时没跑 test（check ≠ check:all）是漏网条件。

### 版本点位与发版

- **3.20.0**（次版本：新增 prop = 使用方可见新能力）。点位九处：package.json/lock、site.ts（带日期）、README、ARCHITECTURE、docs/index.html ×3、starter/package.json（check-version 抓漏一处）、dist-package（build:package 重跑）。类名索引与组件页重生成（CSS 改动后 build-class-index 是必须步骤，首跑抓红）。check:all 全绿后发版。

## 2026-12-26 · admin 批三（users 页四项调整 + roleperm 对齐两层制）→ admin/v0.5.5

依据存档：无新决策（走查七项拍板 + 讨论轮客观核验，1a/7A/A 底/双批量条转正均维护者裁定）

### users 页四项（3/5/6 + 批量条转正）

- **树减法**：去图标（#node 插槽整删——同种建筑图标零信息量，层级由缩进表达）、去人数（headcount/totalCount 死代码随删）、去可见标题（`label-visible="false"`，框架新 prop）。
- **分割线撤**：`.users__tree` 去 border-right——竖线与表格框是双线缝；树与表之间靠两侧 padding 留白分界（16+16）。
- **筛选行通栏**：`.users__toolbar` 从 DataTable `#toolbar` 插槽移到页面级（树与表之上），新增用户居右；页面根改 flex 列 gap=space-4（与 audit 筛选行同拍）。
- **双批量条转正**：上份 #bulk / 下份自由区，是有意设计（长列表从上往下勾选后免回滚操作）——两处补注释防未来误删；下份间距归框架 `datatable__foot`（本轮框架批）。

### roleperm 对齐两层制

- 角色权限树的行内容是自定义插槽标签（`.roleperm__node-label`，页面自上灰色），不吃框架 `.tree__label` 选中规则——底色移除后选中态几乎不可见。页面补 `:deep(.tree__row--selected .roleperm__node-label)` 品牌色 + medium（admin 本地，自定义插槽标签的选中色由页面对齐是两层制的边界约定）。

### 验收与发版

- 换钉三步程序全过且**三层首次对齐**（spec v3.20.0 = 导出 tag v3.20.0 = node_modules 实装 3.20.0；v3.19.7 的 tag/实装错位不再重演）。
- 浏览器走查：users 通栏/树/两层选中/无分割线/双批量条 12-12 间距全绿 + 截图；roleperm 选中品牌色生效；站内信抽屉选人树勾选行白勾在无底选中色下可读。
- 环境坑一笔：换钉后 Vite 预构建缓存（.vite）不清会导致 dev server 继续供旧包——且旧 server 进程未被 TaskStop 杀净、占着 5174 让新 server 漂到 5175（「Port in use」日志是唯一线索）。**换钉后必须：杀净旧进程 + 清 .vite + 重启 + 核对端口号**。
- 发版：admin/v0.5.5 注解 tag，push origin。公开导出链随下次框架出号一并走。

## 2026-12-28 · admin 批四（角色权限页全项调整：单据化/手风琴/保存安全网/成员弹层）→ admin/v0.5.6

依据存档：无新决策（users 页走查同一设计思路在第二张页面的落地，讨论轮逐条拍板）

### 页头单据化（主体识别缺失修复）

- 走查实锚：改谁的角色权限，页面上没有一处固定回答——角色名只出现在右面板标题里且随左树选择漂移（选中「系统与安全」组时标题跟着变）。页头改为单据头：角色名（h1）+ 内置/自建标记 + 角色说明（RoleDetail.description 原本就没展示）进页头。
- 返回与保存并列右上（返回灰 outline / 保存青 primary，颜色区分）——原「返回角色列表」chevron 链接独占一行清退；与用户详情页的返回模式对齐。

### 右面板改手风琴（走查主诉：细配要绕路）

- 原交互：组视图每页只有「整页授权」勾 + 页名小按钮，点页名进单页细配模式——需要靠一行提示文字教用户（发现性差），且进出的模式切换没有返回路。
- 改为组内页面手风琴：收起态=摘要行（整页授权勾 + 页名 + N 项操作 + X/Y 计数），点行展开=页面访问 + 操作清单就地细配；多块可同开（对比跨页权限是真实需求）、默认全收起、切换组整组重置；展开块箭头转向。
- 「点页面名进单页细配」教学提示随之删除重写。

### 保存安全网（两级）

- **矛盾组合拦截**：勾了操作权限但页面访问没勾的页面，保存拦截并指名道姓（「用户管理（8 项操作）…请先补勾页面访问」）——原版这种矛盾组合能静默存进去（给了钥匙没给进门权限）。
- **内置角色二次确认**：内置角色保存前弹确认框（权限变更直接影响 N 个成员账号）；拦截提示持续显示、成功提示 3 秒自动消退（原来「已保存」永驻）。

### 成员数弹层（替代跳转方案）

- 「1 个成员」从死文字变成弹层触发：只读名单（姓名可点新标签开用户详情——本页可能有未保存改动，原地跳会丢）+ 底部出口「去用户管理维护成员」（跳 /users?roles=，用户页 URL 已支持角色参数，零改动）。
- 懒加载（第一次点才请求 GET /users?roleIds=，后端已支持零改动）；空态/人多滚动兜底。明确不做：弹层内直接增删成员（成员管理归用户页，双入口两套逻辑）。
- 角色说明字段顺手展示进页头。

### 验收

- build 绿；真机全项：页头单据化/标题 sr-only/左栏去框/手风琴展开收起/矛盾拦截消息精确指名（「用户管理（8 项操作）…」）/内置确认弹窗出现与取消/成员弹层名单与出口——全绿 + 截图目验。
- 仪器怪象再记一笔：CUA 真点击对页名按钮/手风琴行两次不触发（hit-test 干净），程序化 click 状态机正常；登录页通知文字把登录按钮往下顶后按旧坐标点空——坐标类点击必须运行时量、且注意通知文字引起的布局位移。

### 环境实录

- 后端与前端 dev server 在长会话中途先后死亡（非本轮改动所致），均后台拉起后继续；验收证据在掉线前/重启后分两段取齐。

## 2026-12-28 · admin 批五（角色权限页第二轮微调：页头合并一行/说明弱化/提示右置/栅格响应式）→ admin/v0.5.7

依据存档：无新决策（v0.5.6 落地后走查的四条微调，维护者逐条拍板并纠偏一处理解偏差——「去底色」指的是成员数触发器不是返回按钮）

### 页头合并一行（单据行）

- 返回/保存不再独占一行，与角色名同行居右；角色名+内置标+成员数+角色说明全归一行。返回保持 outline 现状（走查纠偏：去底色指的是成员数触发器）。角色说明弱化：fs-sm + text-muted、同行、超长省略（title 悬停看全文，max-width 50%）。
- 保存结果/拦截提示改独占一行（页头与分割区之间）——单行页头里塞长提示会挤压。

### 操作说明右置弱化 + 栅格响应式

- 面板题头改横排基线对齐（flex-wrap）：说明移到「管理」标题右侧，fs-sm + text-muted；窄屏自然掉行回原位。
- 操作清单栅格 `repeat(auto-fill, minmax(220px, 1fr))`——面板宽自动多列、窄自动降列，不写死两列（220 实测按最长操作文案「分配角色 user:assignRole」定）。

### 技术坑一笔（scoped 不生效）

- 成员数触发器的去底色规则首版不生效：UiPopover 是多根组件（触发器 + Teleport），页面 scoped 属性落不到触发元素上——`:deep()` 穿透解决（`.roleperm__head :deep(.roleperm__members)`）。同构坑预期会再遇：多根组件的样式覆写一律走 :deep。

### 验收与发版

- build 绿；真机核验：单行页头（角色名/内置/成员数/说明同行，返回+保存居右）/成员触发器无底色/说明 12px 灰/操作说明右置基线对齐/操作栅格响应式/手风琴与保存链路不回归 + 截图目验。
- 发版：admin/v0.5.7 注解 tag，push origin。

## 2026-12-28 · admin 批六（角色权限页微调补丁：页头间隔 + 成员触发器形态）→ admin/v0.5.8

依据存档：无新决策（v0.5.7 落地后走查两项）

### 页头与分割区的间隔补齐

- 走查实锚：单行页头的返回/保存按钮底边直接压着右面板顶边框，中间没有间隔——页根 `.roleperm` 补 `gap: var(--space-4)`（页头/提示行/分割区统一节奏，间距 lint 合法词表内）。

### 成员数触发器改 as="span"（替代手写覆盖）

- v0.5.7 用 `:deep()` 手写覆盖去触发器底色；本轮换更干净的方案——UiPopover 自带 `as` 选项，触发器改用 span 渲染（天生无按钮底色/边框），手写覆盖整段退役。组件自动补 role="button" + Tab 聚焦，键盘可达性不减；弹层开合回归 ✓。

### 验收与发版

- build 绿；真机核验：页头底边与面板顶边间隔 16px、成员触发器 span 无底色无边框、弹层开合与手风琴不回退 + 截图目验。
- 发版：admin/v0.5.8 注解 tag，push origin。

## 2026-12-28 · admin 批七（面包屑行下内边距清退：内容区顶距成为唯一间距所有者）→ admin/v0.5.9

依据存档：无新决策（走查实锚「面包屑与内容间 64px 宽带」的归因修复——面包屑行独立行时期的遗留下内边距 16px 与内容区顶距 48px 视觉叠加）

### 修复

- `.shell__topbar-crumbs` 清退下内边距（space-4 归零）：面包屑与内容的间距由 content 顶部 48 独自承担——叠加出 64 的宽带回到 48，与左右留白等距（间距语言收敛为两句：壳到内容 48，内容内部 16）。壳层一处改动全站页面统一生效。

### 验收与发版

- build 绿；真机实测：面包屑行底 → 工具行顶 = 48（改前 64），红框空带消失 + 截图目验。
- 发版：admin/v0.5.9 注解 tag，push origin。

## 2026-12-28 · admin 批八续（audit 页走查三项：空态双态化/导出反馈/死代码清理）→ admin/v0.5.11

依据存档：无新决策（users/站内信 同一设计思路在审计页的落地，维护者拍板「都做+响应式」，另批时间范围筛选进下一全栈批）

### 空态双态化（users 页同款）

- 原空态 = 框架默认「暂无数据」，无动作引导（搜不存在的关键词实测）。补 UiEmpty 双态：被筛没（「没有匹配条件的审计记录」+「清除筛选」动作钮）/ 真没有（「暂无审计记录」自然文案）。clearFilters 清关键词+结果回默认并重查。

### 导出反馈补齐（装配约定「反馈一律提示」的漏项）

- 原导出全静默：成功无反馈、失败无提示（点了没反应）。message 死状态复活为反馈位：成功 flash「导出完成，请查看浏览器下载」，失败 hold「导出失败：原因」。

### 死代码清理

- `message` ref 声明+模板渲染但从未赋值（纯死代码）——复活为导出反馈位（见上）。

### 验收与发版

- build 绿；真机：搜不命中 → 空态双态（标题/说明/清除筛选钮）全现形、点清除筛选恢复 189 条 ✓ + 截图目验。
- 发版：admin/v0.5.11 注解 tag，push origin。

## 2026-12-28 · admin 批九全栈（audit 时间档筛选：默认30天/预置档/URL 化/导出跟随）→ admin/v0.5.12

依据存档：无新决策（audit 页走查拍板「时间档筛选+URL 化+导出跟随」的全栈批，默认30天走「筛选预置值」不与自定义日期冲突）

### 契约（audit.yaml）

- /logins、/changes、/export 三接口加 `days` query 参数（integer ≥1，缺省 = 不限时间）——前端时间档由此承载。

### 后端（AuditController）

- `daysFilter()` 私有方法：days 参数解析 + 截止时间**在 Java 侧算好以参数下发**（`AND at >= ?`）——SQL 里不写 NOW() 变体，H2（演示）与生产库方言无关；缺省/非法/非正静默忽略 = 不限时间（与 page/size 容错同口径）。
- /logins、/changes、/export 三接口接入；导出同步支持 keyword/success 筛选（原导出不带任何筛选条件——筛了 30 天失败记录导出的却是全量历史，审计场景硬伤，走查拍板连带修）。
- mvn test 42 全绿（JDK21）；接口实测：全量 190 / days=1 → 17 / days=30 → 190。

### 前端（AuditPage）

- 筛选行加时间档分段（全部/近 7 天/近 30 天/近 90 天，默认近 30 天）；days 入 load 与导出查询；hasActiveFilter 含时间档（偏离 30 天即「被筛没」）；清除筛选 = 回默认态（30 天 + 全部结果 + 清关键词）。
- 空态文案三分支：被筛没 / 默认 30 天没记录（提示切「全部」）/ 真没有。

### 诚实的提示

- 演示数据全在 30 天内——默认 30 天在演示环境看不到差异（days=30 → 190 = 全量），要等数据变老才显形；近 7 天 → 78 条可作区分度验证。

### 验收与发版

- build 绿；真机全项：days 生效（7 天 → 78 条、全部 → 190 条）/ 空态双态联动 / 清除筛选回默认态（关键词空/结果全部/时间档 30 天/共 190 条）+ 截图目验。
- 发版：admin/v0.5.12 注解 tag，push origin。

## 2026-12-28 · admin 批八（站内信页走查五项：工具行合并/删除钮统一/骨架屏/双空态/数据先行）→ admin/v0.5.10

依据存档：无新决策（users/roleperm 同一设计思路在站内信页的落地，维护者逐条拍板）

### 工具行通栏（写消息按钮孤行清退）

- 走查实锚：写消息 primary 独占一行（36px），与分段控件分居两行——页头到表格空心带 100px+。合并为一行：左=视角分段（含未读红点角标），右=写消息 primary——users 页工具行同款。`.messages__pagebar` 包装层随删。

### 删除钮统一（全站唯一裸文字行内删除）

- 收到的列表行尾「删除」裸文字 → `UiIconButton trash danger sm`——与 users 页行内操作同款；删除仍走二次确认弹窗。

### 数据先行替代 900ms 硬等待

- 视角切换原为硬等 900ms 再换内容（历史包袱：防滑块动画与重渲染同帧互吃）。改为**数据先行**：滑块照飞（动效纯视觉），数据到达即上屏——快数据毫秒级返回不再陪等，慢数据不卡滑块。900ms 硬等待清退。

### 骨架屏 + 双空态

- 补 UiSkeleton（300ms 延迟显形，users 页同款——原来切换/翻页是旧内容原地等）。
- 双视角各配 UiEmpty 空态（#action 插槽：我发送的空态给「写一条消息」主按钮直通写消息抽屉——UiEmpty 既有用法，users 页筛选空态同款）。

### 验收与发版

- build 绿；真机核验：工具行合并（分段左/写消息右、间距 16）、删除图标钮 ×2、双空态（收到的=引导文案、我发送的=带主按钮动作）、数据先行切换无 900ms 等待 + 截图目验。
- 发版：admin/v0.5.10 注解 tag，push origin。
