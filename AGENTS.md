# AGENTS.md · 每次对话从这里开始

这份文件的用途只有一个：**让新一次对话在 2 分钟内进入可动手状态**，并把所有
"该怎么做"的判断交给唯一参考文档。

它**只做索引**，不复制规则、不复制数值。同一条约束如果在两处各写一份，改一处
忘一处就会留下两条互相矛盾的规则 —— 这个仓库为此付出过代价，所以规矩现在
由 `npm run check` 强制执行，见 `DEVELOPMENT.md` §9。

---

## 1. 三十秒摘要

| 项 | 内容 |
|---|---|
| 是什么 | 有取舍的 Vue 3 组件工具包：Foundation CSS + 开箱即用的组件 |
| 不是什么 | 不是全能框架；不提供视觉工具类；不为凑数量加组件 |
| 运行环境 | Vue 3 + 构建工具，后端无关；不提供 Vue 2 / 无框架版本 |
| 唯一可变项 | 主色 |
| 发布物 | 仓库根即 npm 包；另产出整包 zip |
| 当前版本 | 唯一来源是 `package.json`，`scripts/check-version.mjs` 负责对账 |
| 浏览器基线 | Baseline 2024 |

---

## 2. 唯一入口：`DEVELOPMENT.md`

**开发本仓库的一切内容，只读这一份。** 它只写当前正确，不写沿革。

| 你要做的事 | 读哪里 |
|---|---|
| 定位、不可违反的边界、要跑什么命令 | `DEVELOPMENT.md` |
| 加组件 / 改组件 API / 写组件页 | `DEVELOPMENT.md` §3 |
| 改文档站、写规范页 | `DEVELOPMENT.md` §4、§12 |
| 文档怎么记（改了什么该写在哪） | `DEVELOPMENT.md` §9 |
| 某个决定**为什么**这样定 | `docs-dev/archive/` 对应存档 |
| 这轮改了什么、依据哪份存档 | `docs-dev/CHANGELOG-DEV.md` |
| 使用方视角的架构与授权说明 | `ARCHITECTURE.md`、`docs/config-spec.md` |
| 查某个类名 / 某个组件 | `docs/classes.html`、`docs/components/`（均为生成物） |

**`ARCHITECTURE.md` 不是开发文档** —— 它在 `package.json` 的发布清单里，随包发给
使用方。维护者的规则只存在于 `DEVELOPMENT.md`。

**不要通读**：`CHANGELOG.md`、`docs-dev/CHANGELOG-DEV.md`（历史）、
`docs/classes.html`、`docs/components/`、`dist-docs/`、`dist-package/`。

---

## 3. 每次对话的固定开场

按顺序三件事，比读任何总结都准：

1. `git log` 看上次提交（要短格式就加 `-10`）—— 唯一真实的变更记录
2. `git status` 看手上有什么没提交
3. `npm run check` 看病历：结构、类名索引、版本号、组件文档、参考文档可信度

第三条同时会跑 §2 列出的那些检查。它失败时**先修它，再动手** —— 检查失败意味着
"当前该怎么做"这一层已经和代码脱节，带着它改只会放大偏差。

---

## 4. 这份文件怎么维护

**只有 §5 每次改。其余部分不是"不常改"，而是"不该常改"。**

| 层 | 内容 | 什么时候动 |
|---|---|---|
| **索引层** | §1 摘要、§2 选读表、§3 开场 | 项目结构变了才动（换目录、加检查、改发布流程） |
| **派生层** | 版本号、页面数、类名数、包体积 | **不写死**，一律指向源头或由脚本算出 |
| **快照层** | §5 当前状态 | 每次对话结束覆盖写 |

判断标准：一条信息如果"每次都可能变"，它就不该以文字形式存在这里，而应该由
脚本算出来 —— 否则它就是第二份真相，出错时没有任何东西会报错。

---

## 5. 当前状态（每次对话**结束**时覆盖这一节）

> **这是快照，不是日志。** 整节重写，不追加。「上次改了什么」不写在这里 ——
> 那是 `git log` 与 `docs-dev/CHANGELOG-DEV.md` 的活。

- 工作区：干净。`v2.4.43` 已发布并推送 —— 注解式 tag 在远端，`git describe`
  报的就是它，没有待提交改动
- 基线：`v2.4.43` 是当前基线 —— 图片页把「图上压字」从两层补成三层，
  烘焙从「只提标准」变成可执行脚本，类名速查页补上「由组件自动加的类」
  这一类。历史版本交给 `git log` 与 `CHANGELOG.md`
- 进行中：组件页按「一页页过」整理。已过 25 页：modal / drawer / tabs /
  card / popover / tooltip / toast / pagination / site-header / site-footer /
  prose / side-nav / breadcrumb / list / steps / step-tabs / back-to-top /
  empty / skeleton / brand-picker / dark-mode-toggle / locale-provider / icon /
  icon-button / visually-hidden。
  参考页另行过：classes（分组索引两层级 + 第四类「不要自己写」）、
  images（图上压字三层 + 烘焙三法）、patterns（玻璃卡片要有真实背景）。
  其中 tooltip、toast、pagination、site-header、site-footer、side-nav、
  breadcrumb、list、steps、step-tabs、back-to-top、empty、skeleton、
  brand-picker、dark-mode-toggle、locale-provider、icon、icon-button、
  visually-hidden 各修出了真缺陷；
  step-tabs 另补了「步骤与内容都来自接口」
  的动态插槽演示
  prose 补齐了高亮演示与三个函数的文档；side-nav 修出 5 个（含文档站
  mini 侧栏所有站内链接点了不跳转）；breadcrumb 的路径文字此前完全不显示；
  list 的 `<li>` 被 `role="button"` 顶掉（读屏读成空列表）且 `href` 不存在；
  steps 的标题完全不显示、且读屏分不出三态；step-tabs 的受控值无效时
  整组失联（无面板、不可聚焦）且折行后多出悬空连接线；back-to-top 的
  淡入淡出从未生效（`v-show` 的 `display:none` 让过渡一次都不跑）；
  empty 的标题与说明插槽用 `<p>` 包着（块级内容会被写成「空段落 + 块」）、
  说明不限宽、多个动作贴左挤在一起；skeleton 的卡片预设把媒体尺寸与圆角
  写死，塞进真实卡片里露方角、比例随容器宽度漂移，正文左右无边距，
  `label` 在预设形态静默失效，属性表漏了 `preset` / `rows` /
  `columns` / `label`；dark-mode-toggle 的「跟随系统」图标是死代码
  （按 `resolved` 判断，「跟随系统」这一态永远画不到）；
  brand-picker 的 `change` 事件类型与 `useThemePreset` 返回值文档写错；
  locale-provider 的演示只改 `aria-label`、屏幕上什么都不变；
  icon 的默认尺寸写成 24（实现是 20），图标数量写 329（实际 330）；
  icon-button 的 `filled` 默认值写成 `false`，压掉了自动填充判断
  （9 个 `-filled` + 71 个品牌 logo 全被多描一圈边）、没有 `title`、
  按下态没有样式；visually-hidden 的 ①⑤ 两段关于焦点自相矛盾
- 版本：`2.4.43`。**图上压字是三层：容器锁比例、遮罩垫在文字下、文字块
  自己贴边。遮罩方向必须与文字位置一致**，否则文字落在没压暗的地方。
  **不许再做「整图均匀压暗」那一档** —— 它把图片整体降级，实测白字对比度
  已是 AA 的两倍多，代价是读者看不清图。文字居中时用文字阴影，不去压图。
  **遮罩强度不做档位类**：强度取决于图片多亮、不是版式，靠类名猜级数
  没有意义；要微调就覆盖起止强度变量。**烘焙脚本不在发布包内**（只服务
  出图环节），页面必须写明，否则 npm 用户会去找一个不存在的文件。
  上一版 2.4.42：**透传可选布尔值时不许给 `false` 兜底** ——
  `true` / `false` / 未指定是三态，两态表达会把「自动判断」关掉。
  `UiIconButton` 的 `filled` 就是这么错的。
  **`u-sr-only` 用绝对定位：放在任何滚动容器里都必须给滚动项加
  `position: relative`**，否则它相对页面根定位、跑到裁剪范围外把整页撑宽，
  而视觉上毫无异常。实测量级见存档。这条要写在组件的 ⑤ 段，不能只写在
  这里 —— 使用方看不到维护者文档。
  **sr-only 是「追加」，`aria-label` 是「覆盖」**：要保留可见文字并补信息
  用前者，要换掉名称用后者，补描述用 `aria-describedby`。
  **演示样式不许改发布类**：sr-only 的 span 就在链接内部，
  任何作用于该链接的字号或 margin 规则都会连带改掉它。
  **`UiIconButton` 与未来的 `UiButton` 是两个组件**：`label` 必填、
  图标尺寸固定、无插槽这三条是类型约束，合并会退化成「有时生效」；
  两者的 `size` 档位、`tone` 命名、焦点环与禁用态约定必须对齐。
  上一版 2.4.41：**两个颜色轴的名字里不许再出现 `theme`**：
  `UiDarkModeToggle` 改明暗（`data-theme`）、`UiBrandPicker` 改主色
  （`data-brand`），名字与 `data` 属性一一对应。被否掉的候选：
  `ColorScheme`（指配色方案）、`ThemeMode`（仍带 theme）、
  `Appearance`（撞组件页「① 外观」章节名）。
  **组件页自足、参考页管全景**：组件页回答「怎么用」（属性、插槽、`t()`
  的调用方式），参考页回答「为什么 / 还有哪些 / 哪些做不到」（清单、规格、
  授权、回退链）。同一份属性表不许在两页各写一遍。
  **「演示必须演得出来」的判定标准是可见文字**，不是 aria-label ——
  只改 aria-label 的演示在屏幕上什么都没发生。
  **「元素缺失」在断言里必须是硬失败**，不能只提示后继续比较：
  空串等于空串会让断言静默通过。
  **数量类事实从生成物数出来**，不手抄：图标数来自 `data.generated.ts`、
  预置套数来自 `presets.json`。
  上一版 2.4.40：**`UiSkeleton` 的预设形状必须与真实内容的几何一致**：
  卡片预设的媒体比例、圆角、正文内边距全部照真实卡片取，外层行距归零，
  不许让 padding 与 gap 叠加（数值与令牌见组件页 ⑤ 段）。
  **`label` 两种模式都生效** —— 不传是纯装饰（`aria-hidden`），
  传了就是 `role="status"`；不许再声明成「仅单块有效」。
  **演示舞台要给真实宽度**，铺满演示格会把预设形状拉长，那一节就什么都
  演示不到。**属性表必须覆盖演示里用到的每个属性** —— `preset` 长期在
  演示里、属性表却没有，读者查不到它的可选值。
  上一版 2.4.39：**`UiEmpty` 的标题与说明：属性版用 `<p>`、插槽版用
  `<div>`** —— `<p>` 的内容模型只允许行内元素，插槽里放 `<ul>` / `<div>`
  时浏览器会把它拆成「空 `<p>` + 块」，内容落到样式外面，SSR 水合也失配。
  **标题要不要进标题导航，由使用方传 `titleTag` 决定**（默认 `"p"`，
  组件不知道自己在页面第几层，不许替它猜）。**说明要限宽**（约 40 个汉字
  一行，令牌见组件页），**操作区是居中 flex 行**，多个动作并排不贴左。
  上一版 2.4.38 是发版 tag 的规则：**发版一律 `git tag -a`**（轻量 tag
  `git describe` 默认跳过，会报出「上一个注解式 tag + 几个提交」）。
  上一版 2.4.37：
  **`UiBackToTop` 的显隐只能靠修饰类与 visibility，
  不许用 `v-show` / `display:none`** —— 那会让 CSS 里的过渡一次都不跑，
  按钮变成「突然蹦出来」。`offset` 传 0 表示「始终显示」，
  不是「滚动超过 0 才显示」。演示必须挂真实组件；新增的 `to` 属性
  就是为「把 `fixed` 按钮限定在带 `transform` 的舞台里」而加的。
  上一版 2.4.36：
  **受控组件的值不在可选项里时必须回退到第一项** ——
  不许出现「所有面板隐藏、所有 tab 退出 Tab 顺序」的空状态（使用者输入
  通常来自接口或权限过滤，首帧必然出现过一帧不匹配）。**列表折行后
  连接线要整组关掉**：`:not(:last-child)` 排除不了每行的末项，会留下指向
  空白的短线；CSS 判不出行信息，只能由组件测量后加修饰类。
  **演示必须强制出现它要演示的行为** —— 折行演示要套窄舞台，否则宽屏下
  五步排成一行，那一节什么都没演示到。
  上一版 2.4.35：
  **`StepItem` 的显示文字字段是 `label`，`title` 只是
  兼容名**。视觉三态（对勾 / 高亮 / 序号）读屏拿不到，所以每步都追加一段
  `u-sr-only` 状态文字 —— **`u-sr-only` 是绝对定位：放在任何滚动容器里
  都必须给滚动项加 `position: relative`**，否则它相对页面根定位、跑到裁剪
  范围外把整页撑宽，而视觉上毫无异常。滚动容器自身还要 `max-width: 100%`，
  `overflow-x: auto` 只裁绘制、不约束尺寸。
  上一版 2.4.34：
  **`UiList` 可点的是 `<li>` 内部的 `.list__row`
  （`<a>` / `<button>` / `<div>`），`<li>` 必须保持 listitem 角色** ——
  不许再把 `role="button"` 与 `tabindex` 放到 `<li>` 上（那会让 `<ul>`
  在无障碍树里变成空列表）。`href` 与 `interactive` 是两个维度：
  有 `href` 是链接、`interactive` 让其余项变按钮。**一个演示岛只演示一种
  行为**，不许混用（外观相同、行为不同，读者无法预判）。`check-overflow`
  的「list · li 语义与可点元素」守着这三条。
  **全库链接字段统一叫 `href`**（List / Breadcrumb / Card / Popover /
  SideNav / SiteHeader / SiteFooter），没有 `url` / `link` / `to` 别名 ——
  新增组件时沿用，不要另立名字。
  上一版 2.4.33：**`BreadcrumbItem` 的显示文字字段是 `label`，`text` 只是
  兼容名**（两者都给时 `label` 优先）。这是第二次「文档与演示一直在用、
  实现里不存在」的字段缺陷（前一次是页头的 `links` / `brand`）——
  结构检查抓不到它，只有把演示渲染出来看文字才发现。中间层没有 `href`
  时用 `.breadcrumb__text`，**不许复用 `.breadcrumb__current`**：
  那会让分组看起来像当前页，却不带 `aria-current`。
  上一版 2.4.32：
  **`UiSideNav` 的品牌区有两份素材：`#brand` 管 `full`、
  `#brand-compact` 管 `mini`**，缺一个时互相回退。mini 的品牌区只剩一个
  图标位，横排字标与图文形式在那里都读不出品牌 —— 尺寸口径与推荐图规格
  见组件页 ④ 段，不要在这里复述数值。
  **给 mini 换素材不许用 `<picture>` 的 `media`**（它判断视口宽度，而
  `mini` 是侧栏自身形态，视口不变），也不许拿组件内部形态类名当 CSS 钩子
  （内部类名不是公开契约）。取舍见本轮存档的追加节。
  同批：**`UiSideNav` 的形态切换按钮只管 `full` ↔ `mini`，
  不许让它进入 `hidden`** —— 按钮在侧栏内部，`hidden` 宽度归零后它自己
  也看不见，是死路。`hidden` 的唤出入口必须由使用方放在侧栏之外
  （文档站放工具条）。同批修掉：mini 浮层里 `href` 项要渲染成 `<a>`
  （原先一律 `<button>`，文档站 mini 侧栏 15 个站内链接全部点了不跳转）、
  点浮层项后要关面板、`hidden` 态要带 `inert`（否则 Tab 走进不可见区域）、
  mini 下当前页所在分组的图标要带选中底与 `aria-current="true"`。
  取舍见 `docs-dev/archive/2026-11-04-侧边导航页整理与浮层导航修复.md`。
  **`mini` 的子级是点击浮层、不是 hover**（页面曾这么写），所以触摸设备
  可用；层级不受限，三级是舒适上限。
  上一版 2.4.30：**`UiProse` 的语言选择在类名上，不在属性上**：
  `highlight` 只决定要不要内置上色，按哪种语言上色由每块代码自己的
  `language-xxx` 决定 —— 一篇文章里通常同时有 shell / json / ts，
  容器级属性只能表达其中一种。**不要重新提给 `UiProse` 加 `lang` /
  `langs` 属性**。`highlightProse` / `highlightCode` / `isSupportedLang`
  三个导出此前「有导出、没文档」，现已写进组件页 ③ 段、
  `ARCHITECTURE.md` 与 `README.md`。
  上一版 2.4.29：**`<em>` 的斜体改为按字符生效**，西文用 Geist 的真斜体
  字面（随包新增斜体文件，按需下载、不要 preload），中日韩没有斜体字形，
  靠 `font-synthesis-style: none` 挡住合成倾斜、保持直立，字重都是 500。
  **禁止用 `:lang(zh) em { font-style: normal }` 一刀切** —— 中文页里夹的
  西文强调会被一起关掉；浏览器本来就逐字符选字体。规则见 `DEVELOPMENT.md`
  §11「字体与斜体」，断言在 `check-overflow` 的「斜体策略」。
  此前那一版 2.4.28 是文档站标题：15 个页面的章节标题此前一直在用浏览器
  默认值（标题选择器只写了直接子节点，而教学页的标题包在 `<section>` 里），
  结果章节标题比规范档位低一档、且没有外边距，提示块下面的小标题直接贴住
  上文。同轮还修了字体页一个未闭合的 `<b>`（它吞掉了后面三个 section），
  补了 `prose.css` 的 `figure` / `figcaption` 规则（图注此前只有文字描述、
  没有样式），排版页 09 图注与 10 提示块都改成「演示 + 完整代码」。
  结构检查扩到行内标签，溢出检查新增「章节标题间距方向」断言。
  取舍见 `docs-dev/archive/2026-11-04-标题间距与图注、提示块代码.md`。
  **教学页的标题结构是 `.container > section > h2`**，改标题选择器时
  必须带上这一层，同时不能改成后代选择器（会重新漏进演示区）。
  上一版 2.4.28 是排版页的 `em` 不是斜体（`text.css` 关掉了），
  原文写成「强调用加粗或斜体」是错的；加粗 400→600 在演示里看不出差别，
  改成同段对照 + 四行标签对照表。2.4.27 的结论只对中文成立，2.4.29 已改回。
- 版本规则：**修 bug 升补丁；补齐既有组件的缺失能力也走补丁**（使用方无需
  改用法）；新增组件、结构变化走次版本（`DEVELOPMENT.md` §7）
- 方向：**有取舍的 Vue 3 组件工具包**。不要重新提出纯 HTML / Vue 2 版本或
  跨框架行为层 —— 依据与否决项见 `docs-dev/archive/2026-10-26-v2-component-toolkit.md`。
  也不要重提「列数随断点变」的栅格模型（`2026-10-27-栅格改为固定12列与mobile-first.md`）、
  「file:// 双击预览」（`2026-10-28-图标页收口与-UiIconButton.md`）、
  「随包图标 CLI」与「选择器只存名字按需拉分片」（`2026-10-28-自注册图标闭环.md`）、
  「预置主题运行时算色 / 复用 data-theme / 首帧写默认预置」
  （`2026-10-29-预置主题与主题选择器.md`）、
  「把文档站改成 Vue Router SPA / iframe 装内容 / 每个页面手写 init+destroy」
  （`2026-10-31-文档站软导航与骨架屏.md`）
- 文档流：三类文档（参考 / 存档 / 日志）的规则在 `DEVELOPMENT.md` §9，
  由 `scripts/check-docs-truth.mjs` 强制；钩子由 `npm install` 自动接上
- 文档站：首页是「开始使用」；阅读区是后台式（左贴边、主内容 1120、
  页内目录绝对定位）。**外壳断点 880 与栅格五档是两套**，只有方向共享
- 浮层：模态框与抽屉都用原生 `<dialog>`。**9 条硬规则在 `DEVELOPMENT.md` §11
  「浮层组件的几条硬规则」**（`margin: auto` 必须显式写、窄屏贴底、
  退场动画等 `animationend`、`dvh`、提交中只拦主动关闭、确定不自动关、
  初始焦点三级顺序、嵌套计数器必须在普通 `<script>`、演示类不要与组件同名）。
  第 10 条：**`hasFooter` 必须把 `#footer` 插槽算进来**（`useSlots()`），
  只认 `okText` / `cancelText` 会让「只写插槽」的调用方得到一个消失的底部
- 组件页：每个演示后面**必须紧跟**一个代码块（中间插说明也不行）。
  由 `scripts/check-component-pages.mjs` 强制。演示区需要交互或本身很宽时，
  生成器会上下排而不是左右并排 —— 不要为了统一强行并排。
  **示例代码必须与演示逐字对应**（同一个 id、同一组字段），否则读者照抄
  得到的东西与看到的不一致；演示格顶部对齐，不垂直居中
- 软导航：站内链接由 `docs/src/docs/docs-nav.ts` 统一拦截，只替换
  `.docs-columns > .container`。**页级脚本的全局监听必须用 `window.DocsPage`
  登记**（`P.on` / `P.ready` / `P.timeout` / `P.observe`），否则切页后旧闭包
  会继续响应主题切换与缩放。规则见 `DEVELOPMENT.md` §11「软导航」，
  断言在 `check-overflow` 的「软导航只换内容」
- 组件页：`docs-dev/components/*.md` 是唯一源，`docs/components/*.html`
  由 `npm run build:component-pages` 生成，**不要手改产物**
- 图标：使用方走 `registerIcons()` / `registerMyIcons()`（文档站「图标」页第 10 节
  + 包内 README）；维护者走 `UI_ICONS` + 三个生成脚本（`DEVELOPMENT.md` §8）。
  `data.generated.ts` 同时生成图标名联合类型，`UiIcon.name` 用它
- 主题：两条独立的轴 —— 深浅色写 `<html data-theme>`（`UiDarkModeToggle`），
  预置主色写 `<html data-brand>`（`UiBrandPicker`）。预置清单只有
  `src/theme/presets.json` 一份（13 套，按 OKLCH 色相从赤到紫排列），
  改完跑 `npm run build:theme-presets`。
  **预置色做背景固定用白字**，不按对比度翻深；深色模式下实心底也不提亮。
  **「默认」是独立槽位**（项目自己生成的主色），不绑在任何一套预置上；
  自定义色与预置是**可逆覆盖**，不是二选一。
  规则与理由见 `DEVELOPMENT.md` §11「主题」
- 规范页写法：**给要动手的人查的，不是论证现场**。不写设问式小节名、
  不写「此前…现在…」、不解释为什么这么设计。示例用法必须给可复制代码
- 已知待办：
  ① 文档站双语（组件内置文案已可切，站点本身仍是中文）
  ② 演示岛 `data-demo` 写错名字只警告，不阻断构建
  ③ 生成器对 CRLF 敏感 —— 新增的字符串匹配一律用行尾可选的正则或先 `trim()`
  ④ `.g-xl-*` / `.g-xxl-*` 无演示，`classes.html` 里标为「未演示」
  ⑤ `docs/demo/*.css` 仍有 2 处 `max-width`（仅演示件，不进发布包）
  ⑥ 文档站里还有 7 处行内 `margin-top` 是个别调整，未收敛
  ⑦ `check-contrast` 的 3:1–4.5:1 区间长期积压 1200+ 处（其中 844 处是
     代码块的 `span.k` 语法高亮），这一档要么是噪声、要么 UI 配色系统性偏浅，需定夺
  ⑧ 图标选择器只有搜索、没有分类浏览
  ⑨ 图标页第 02 节的「覆盖 95% 日常场景」已删，若要加回需先给测量方法
  ⑩ `package-lock.json` 的 version 字段此前两次发版未同步，2.2.0 已修 ——
     以后升版本时一并改
  ⑪ 十三套预置里有 5 套明度在推荐带边界外（枫叶橙 79.3%、洒蓝 32.1%、
     星灰绿 32.3%、皇家紫 40.3%、晶石紫 42.7%），只打警告；
     色阶无倒转/塌缩，观感需人工复核
  ⑫ 固定白字后有 4 套白字对比度低于 3:1（枫叶橙 1.95、春夜绿 2.40、
     碧青 2.44、梅洛粉 2.93）—— 设计声明的结果，
     `check:contrast` 已识别为成对取值；若将来要做强对比版本需另立取舍线
  ⑬ 自定义主色的跨页生效由 `check-overflow` 的「自定义色跨页生效」断言守着
     （抽查 typography / layout / icons / components/card）；新增需要运行时
     算色的页面时，若用到 `data-fill` 仍需自己引 `color-core` + `theme-live`
  ⑭ 主题 / 深色两页的演示完整性由 `check-overflow` 的「演示完整性」断言守着
     （表格行数 + `data-fill` 不得残留占位符）；改这两页时同步更新期望值
  ⑮ 预置切换的重算由 `check-overflow` 里的「主题切换重算」断言守着
     （colors / theme / dark 三页）；新增依赖主色的页面时把页名加进去
  ⑯ `UiSwitch`（标签在开关右侧、inline-flex）与 `UiUpload`（hint 在框内）
     尚未改用 `UiField` —— 直接换会改布局，需要先决定这两种形态怎么表达
  ⑰ `build-package.mjs` 的浏览器脚本清单是手写的 —— 新增 `docs/*.browser.js`
     或普通 `<script src>` 时容易漏拷（构建后那页脚本报错，dev 下正常）
  ⑱ 演示岛与 `main.ts` 的加载链没有任何静态检查：`demos/index.ts` 曾出现重复
     import 绑定（ESM 语法错误，整个 `main.ts` 不执行，全站演示静默空白），
     `vue-tsc` 与 `npm run check` 都没拦住，只有打开页面才看得见。
     排查「演示区空白」先看浏览器控制台，不要先怀疑 CSS
  ⑲ 插槽演示已覆盖所有声明具名插槽的页（表单类 + modal / drawer / tabs /
     card / page-head / popover / side-nav / site-header / site-footer /
     tooltip / empty）；list / steps / skeleton 本来就没有插槽，文档已写明。
     `#item-<key>` 写错名字会静默回退到 `label`，目前没有静态检查
  ㉓ `UiTooltip` 不支持触摸触发（不监听 `touchstart` / `pointerdown`），
     `#content` 里也没有排版能力。两者都要先定它和 `UiPopover` 的分工；
     提示块 `pointer-events: none`，里的文字选不中
  ㉔ `UiToast` 没有进出场动画（移除是即时切换），也没有悬停暂停。
     要加得先定「移除动画期间队列怎么算」—— 现在顶掉最早的是立刻消失。
     演示岛卸载时会 `clear()`，因为队列是模块级单例
  ㉕ `UiTabs` 不支持禁用单个标签，标签内容也不能自定义（具名插槽只替换
     面板）。两者都要先定「当前项恰好被禁用」时的行为，与分段控件那条约
     取舍线相同。`content` 是纯文本、不解析 HTML
  ㉖ `UiPagination` 没有「每页条数选择」与「跳至第 N 页」，也没有尺寸档。
     加跳页输入框要处理空值、越界、回车提交三种情况，另立需求
  ㉗ `UiSiteFooter` 的 `#brand` 与默认插槽没有演示（地址电话、非链接列）；
     社交图标没有内置。`UiSiteHeader` 的 `#nav` 插槽替换后不做结构校验，
     写歪了构建期看不出来
  ㉑ `docs/*.html` 里有一批**手写**的纯 HTML 示例不经过组件，组件改了它们不会
     跟着变。已经踩过两次：`form.html` 把步进器的单位写在框内、`form.html` +
     `surfaces.html` 的卡片示例只写 `choice-card__input`（漏了 `choice__input`）。
     改组件结构或类名时，先 `grep` 一遍手写示例
  ㉒ **`docs/demo/*.css` 未进 `@layer`，优先级高于所有组件样式**（层内规则一律
     低于层外规则）。曾经的 `.dp` 复制品因此长期压过 `UiDatePicker` 的正式
     样式，区间中段高亮直接不生效，而 CSS 怎么读都是对的。
     往 `docs/demo/*.css` 加规则前，先确认这个类不是组件自己的
  ⑳ 分段控件的选中态只用底色表达，**不要加描边/投影去补救**。
     深色下 5 套深色预置（胭脂红 / 晶石紫 / 皇家紫 / 星灰绿 / 洒蓝）
     的选中块与轨道亮度接近，看起来偏淡 —— 这是接受的边界；
     要改就改预置色值，理由见 `components.css` 的注释
  ㉓ **教学页标题的字号没有自动断言**。`headingLeadIn` 只守「离上文远、
     离下文近」的方向；字号是否等于规范档位仍是人眼看。要机械化就得写一份
     「各级标题应为多少」的期望值，那会与 `tokens.css` 形成第二份真相 ——
     暂不做，改标题相关规则时人工量一遍 h1–h4 的实际字号
  ㉔ 手写页的标题选择器必须带 `.container > section >` 这一层，且不能改成
     后代选择器（`bd5dd12` 与 v2.4.28 各踩过一头：前者漏了这层导致 15 页
     标题静默退化，后者一度想用 `:is()` 后代写法会重新漏进演示区）
