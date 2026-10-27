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
