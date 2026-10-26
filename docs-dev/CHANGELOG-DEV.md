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
