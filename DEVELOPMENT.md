# DEVELOPMENT.md · 开发参考文档

> **这是开发本仓库时唯一需要读的文档。**
>
> 它只写"当前该怎么做"，不写"以前怎么做过"。被推翻的决策、旧方案、迁移过程
> 一律不在本文出现 —— 那是 `docs-dev/archive/` 的职责。
>
> 文档体系的三条规矩见本文 §9。改本文时同步写 `docs-dev/CHANGELOG-DEV.md`。

---

## 1. 定位与取舍

**这是一个有取舍的 Vue 3 组件工具包，不是全能框架。**

| 项 | 内容 |
|---|---|
| 是什么 | Foundation CSS + 开箱即用的 Vue 3 组件（数量随真实需要增长） |
| 不是什么 | 不是全能框架；不提供视觉工具类；不为凑数量加组件 |
| 运行环境 | **Vue 3 + 构建工具（Vite 等）**。不提供 Vue 2 版本，不提供无框架版本 |
| 后端 | **无关**。数据可以写在页面里、放静态 JSON、走 REST API 或模板变量 |
| 唯一可变项 | 主色（`src/styles/theme.config.json` 的 `primary`） |

**"开箱即用"的定义**：使用者给数据或属性，就得到完整的 UI 与交互，不需要
自己写状态管理、键盘处理或无障碍连线，也不应该需要碰组件内部结构。

判断一个组件是否合格，看它是否满足 §3 的六段契约。缺一段就当没做完。

---

## 2. 三条不可违反的边界

1. **使用者只通过 props / 事件 / 插槽交互。** 能用属性解决的，不允许要求用户
   写内部类名或覆盖样式。给不了属性就是"做不到"，要写进组件的"边界"段。
2. **演示与代码必须同源。** 文档站上看到的每个演示，必须由页面上那段可复制
   代码产出。不允许"演示一份、代码块另一份"。
3. **组件只处理前端。** 不假设后端语言、不内置请求逻辑、不绑定数据来源。

---

## 3. 组件契约（六段，缺一不可）

每个组件在 `docs-dev/components/<组件名>.md` 有一页，固定六段：

| 段 | 回答的问题 | 常见缺陷 |
|---|---|---|
| ① 外观 | 长什么样 | 只给截图、不给能跑的代码 |
| ② 基础用法 | 复制这一段就能用 | 片段缺 import、缺必需 props |
| ③ 属性表 | 参数名、类型、默认值、可选值 | 漏掉默认值，读者猜 |
| ④ 事件与插槽 | 怎么拿回调、怎么塞自定义内容 | 只写事件名，不写触发时机 |
| ⑤ 交互与键盘 | 点、Tab、方向键、Esc 分别发生什么 | 只写鼠标行为 |
| ⑥ 边界 | 做不到什么 | 空着 —— 这一条空着视为未完成 |

第 ⑥ 段不是免责声明，是省时间的信息。例如"原生 select 展开后的选项面板
由系统渲染，CSS 改不了"——读者提前知道，就不会花半天去试。

**状态由组件自己管。** 受控 / 非受控两种用法都要能用：传 `modelValue` 就是
受控，不传就组件自己维护内部状态。

---

## 4. 文档站标准

文档站是**使用者看的**，不是维护者看的。顺序固定：

```
外观演示（能点） → 基础用法（可复制） → 属性表 → 事件与插槽 → 交互与键盘 → 边界
```

规矩：

- **演示即用法。** 演示必须挂真实组件渲染，不允许为了好看手写一份静态标记。
- **能点就必须真能点。** 演示里看起来可点的东西，点下去必须真的有反应。
  做不到就别画成可点的样子。
- **数值指向源头。** 页面里写 `var(--token)` 或变量名，不复述像素值。
  说明书里的实测数字要标明测量条件。
- **运行环境写在显眼处。** 快速开始与下载页都要写明：Vue 3 + 构建工具，
  后端无关，不提供纯 HTML / Vue 2 版本。

---

## 5. 目录

```
src/styles/          样式资产（令牌、布局、组件样式、工具类）
  theme.config.json    唯一可变项：主色
  tokens.generated.css 生成产物，勿手改
src/vue/             Vue 3 组件与 composables
src/theme/           主题生成器 + 色彩数学（build-theme.mjs / color-core.mjs）
                     ← 属于随包发布的资产，使用方项目也会调用
src/icons/           图标源（组件已内置数据，通常无需复制）
assets/fonts/        字体
docs/                文档站源码（页面、演示样式、构建配置）
docs-dev/            开发文档：参考文档、组件页、存档、内部日志
scripts/             仓库自己的生成与校验脚本（不进使用方项目）
```

**`docs/` 与 `docs-dev/` 的分工**：`docs/` 给使用者看，`docs-dev/` 给维护者看。
`docs/` 里不允许出现"以前如何"，`docs-dev/` 里不允许把过期结论当现行规范。

### 文档站与发布包的解耦

**硬规矩：发布资产不得依赖 `docs/`。** 依赖方向只能是 `docs/` → `src/`，反向一条都不许有。

已验证的方式：把 `src/` 和 `package.json` 单独复制到空目录（不带 `docs/`），
`node src/theme/build-theme.mjs` 能正常跑完；`--config` + `--out` 的用户侧用法也正常。

`npm pack` 的实际内容（约 132 个文件）：`dist/`、`src/styles/`、`src/theme/`、
`src/icons/`、`assets/fonts/`、`ARCHITECTURE.md`、`README.md`。**零 `docs/` 文件。**

对应的职责划分：

| 产物 | 谁生成 | 随包发布 |
|---|---|---|
| `src/styles/tokens.generated.css` | `src/theme/build-theme.mjs` | 是 |
| `src/styles/tokens.json` | 同上 | 是 |
| `docs/color-core.browser.js` | `docs/build-browser-core.mjs` | **否** |
| `dist/` | `npm run build` | 是 |

浏览器版色彩数学必须由文档站自己生成（`predev` / `prebuild:docs` 已挂钩子）。
它曾放在生成器里写，结果是随包发布的脚本反向依赖 `docs/` —— 删掉 `docs/` 后
生成器因 ENOENT 直接崩溃。

---

## 6. 命令

```bash
npm run dev            # 文档站开发服务
npm run build:theme    # 重算色阶（改主色后必跑）
npm run check          # 结构配对 + 类名索引 + 版本号
npm run check:all      # check + typecheck + 测试 + 视口回归（改完必跑）
```

`check:all` 里最容易被忽略的是 `check:overflow`：它跑**生产构建产物**，
逐页逐档检查横向溢出、页头页脚挂载，并把运行时错误变成失败。dev 下正常、
构建后失效的问题只能靠它抓。

---

## 7. 版本与发布

- 唯一来源是 `package.json` 的 `version`；`scripts/check-version.mjs` 负责对账
  所有安装 tag、页面标记与 `AGENTS.md` 快照。
- **一个主题一个补丁号**：同一批未发布的改动合并成一个版本，只有打了 tag 才算发布。
- 破坏性变更（组件 API 改名、令牌改名、移除类）或"推荐用法变了"时升主版本。
- `CHANGELOG.md` 面向使用者，按版本组织；内部变更日志见 §9。

---

## 8. 现有组件与缺口

组件的真实清单以 `src/vue/index.ts` 的导出为准 —— 本文不抄列表，避免第二份真相。

按六段契约的完成度分三档：

| 档位 | 含义 |
|---|---|
| **达标** | 六段齐全，演示由组件渲染，有行为测试 |
| **待补** | 组件存在且能用，但缺属性表 / 边界说明 / 可复制示例 |
| **空白** | 文档里有这个控件的视觉规范，但没有组件 |

### 表单字段类（v2 已补齐）

以下九类已有组件 + 六段文档页 + 测试，文档站演示由组件渲染：

`UiField` / `UiInput` / `UiTextarea` / `UiSelect` / `UiSwitch` /
`UiCheckboxGroup` / `UiRadioGroup` / `UiSegmented` / `UiFilterChips` / `UiStepper`

这批组件的共同契约：标签关联、错误关联、必填 / 禁用语义全部由组件接好，
使用者只写"字段叫什么、值是什么、错在哪"。

### 当前缺口

| 控件 | 状态 |
|---|---|
| 文件上传 | 空白：只有样式，无组件 |
| 滑块 | 空白：只有样式，无组件 |
| 多选下拉 / 级联 | 空白：文档里是自绘示意，建议先补多选 |
| 卡片式选择 | 空白：`.choice-card` 有样式，无组件 |
| 日期选择 | 空白：文档建议用原生 `input[type=date]`，暂无组件 |
| 药丸式标签页 | 待补：`UiTabs` 不支持图标与计数角标 |
| 滑块 / 上传的进度反馈 | 待补：`.progress` 是纯 CSS 类 |

### 文档站演示机制

演示由 `docs/src/docs/demos/` 下的 Demo 组件渲染，页面里只写
`<div data-demo="名字"></div>`，由 `main.ts` 按名字挂载。新增演示的步骤：

1. 在 `demos/` 写一个 Demo 组件，内部用真实 UI 组件
2. 在 `demos/index.ts` 的 `FORM_DEMOS` 注册名字
3. 页面里加挂载点

**每个演示岛会拿到独立的 `idPrefix`** —— 多个 `createApp` 各自从 0 开始编号，
不设前缀会让不同岛的字段撞 id，标签的 `for` 指向别处的输入框。

---

## 9. 文档体系

三份东西，职责不重叠：

| 文档 | 位置 | 性质 | 什么时候改 |
|---|---|---|---|
| **参考文档**（本文 + 组件页） | `DEVELOPMENT.md`、`docs-dev/components/` | 动态更新，只写当前正确 | 每次影响"怎么做"的改动 |
| **存档** | `docs-dev/archive/YYYY-MM-DD-主题.md` | 冻结，永不修改 | 每轮对话结束时新建 |
| **内部变更日志** | `docs-dev/CHANGELOG-DEV.md` | 只追加 | 每次改动参考文档时 |

**硬规矩：**

1. 参考文档里出现"以前 / 曾经 / 早期版本"这类字眼即为违规 —— 历史只准进存档。
2. 每个组件的第 ⑥ 段"边界"为空，视为该组件未完成。
3. 被推翻的决策必须留档：存档里记录"决定了什么、为什么、否掉了哪些选项"，
   否则下一轮对话会重新提一遍已经被否掉的方案。

**已落地的检查**：`scripts/check-components.mjs` 按 `src/vue/index.ts` 的导出对账，
缺页面、缺任一六段标题、或「边界」段为空都会让 `npm run check` 失败。
另做反向检查：文档里有页面但组件已不存在时也报错。

排查提示用 `node scripts/check-components.mjs --list`，它只列缺口不判失败。

**为什么这样分**：线性追加的总结最终会让"当前该怎么做"散落在十几份文档里，
读者不知道信哪一份。参考文档保证只有一个答案，存档保证答案变过的原因可追溯。

---

## 10. 检查机制

能算出来的就不要靠人记：

- 版本号一致性 → `scripts/check-version.mjs`
- 类名与速查表同步 → `scripts/build-class-index.mjs --check`
- HTML 容器配对 → `docs/check-structure.mjs`
- 视口与运行时错误 → `scripts/check-overflow.mjs`
- 主题可用性（23 项）→ `src/theme/build-theme.mjs` 内置校验

新增组件时同步考虑：这条规则能不能变成一条可执行检查？能就别写成注意事项。

---

## 11. 交付给使用方的四步

做完 v2 之后，新用户应该只做这四件事：

```bash
npm i ui-standards
npx ui-theme init        # 写配置 + 自动接线样式入口
npx ui-theme build       # 生成令牌到 src/styles/
```

```ts
// main.ts
import "ui-standards/styles";
```

```vue
<!-- App.vue -->
<UiLocaleProvider locale="zh-CN">
  <UiThemeToggle />
  <UiTabs :tabs="tabs" />
</UiLocaleProvider>
```

不需要复制文件、不需要手动改 `@import` 顺序、不需要自己接 i18n 或明暗切换。

### 主题

- `useTheme()` 三态：`light` / `dark` / `system`，写 `<html data-theme>`。
- 跟随系统时**移除**该属性，让 `prefers-color-scheme` 生效。
- 首屏闪白必须靠 `THEME_INIT_SCRIPT` 内联进 `<head>`，组件在 `onMounted`
  才接管，来不及阻止第一帧。

### i18n

- 只翻**组件内置文案**（aria-label、默认标题、占位提示）。
- 业务文案不进语言包 —— 否则语言包会变成第二份业务数据。
- 内置 `zh-CN` / `en`；其他语言用 `registerUiLocale()`。
- **CSS 里不能写会被翻译的文字**（`content: "选填"` 已改为组件渲染）。

### 文档站

- 独立包：`docs/package.json`，`file:..` 依赖框架。
- 三栏布局由 `main.ts` 在运行时包裹，页面源码仍只有正文。
- 演示由 `demos/` 下的真实组件渲染；代码块运行时注入复制按钮。

### 文档站外壳（v2.1）

```
┌──────────┬──────────────────────────────┐
│ 品牌      │ 工具条 版本 · 明暗            │
│ 导航      ├──────────────────┬───────────┤
│ (sticky)  │ 正文             │ 本页目录   │
└──────────┴──────────────────┴───────────┘
```

- 左栏是 `UiSideNav`（三态：full / mini / hidden，形态存 localStorage）
- 右栏工具条与页内目录都 sticky
- **sticky 的前提**：祖先链上不能有 `overflow` 非 `visible` 的容器。
  `docs.css` 顶部的 `html { overflow-x: clip }` 是必须的 —— 写成 `hidden`
  会让 sticky 相对 html 生效，表现就是「跟着页面滚走」。
- 顶部横导航已删除；16 个页面的 `#docs-header` 挂载点已清空

### 外壳注入（不要在运行时包容器）

文档站的三栏外壳由 `docs/vite.config.ts` 的 `docs-shell` 插件在**构建期/服务期**
写进 HTML，`main.ts` 只往已存在的挂载点里挂组件。

**为什么**：运行时用 JS 包裹会让正文先以全宽渲染一帧，用户看到「主内容全屏 →
缩进」。MPA 每次导航都重走一遍。

改动这一块时要注意三件事：

1. dev 与 build 路径不同 —— dev 用 `configureServer` 中间件，build 用 `closeBundle`；
   `transformIndexHtml` 在 MPA 下不保证触发。
2. 各页正文闭合模式不统一（有的前面有内联 `<script>`），定位用
   「页脚注释之前、最后一个行首 `</div>`」。
3. 仓库 HTML 是 CRLF，匹配一律用 `
?
`。

## 12. 组件页生成（Markdown 单一源）

`docs-dev/components/*.md` 是组件说明的**唯一源**，站点页由它生成：

```bash
npm run build:component-pages          # 生成 docs/components/*.html + component-nav.ts
node docs/build-component-pages.mjs --check   # 校验产物是否最新（已接入 npm run check）
```

规矩：

- **不要手改 `docs/components/*.html`**，也不要手改 `component-nav.ts`。
- 组件页里要放演示时写 `<!-- demo: input -->`，生成器会输出挂载点，
  演示组件在 `docs/src/docs/demos/index.ts` 注册。
- 新增组件页的流程：写 `docs-dev/components/<slug>.md` → 在 `CATEGORIES`
  里归组 → 跑生成器 → 补演示岛（可选）。

**为什么不做两份**：站点页与 Markdown 各写一遍，迟早分叉 —— 这个仓库已经
因为「演示一份、代码块另一份」吃过亏。

### 侧栏三层

`UiSideNav` 的层级是「页面 → 分类 → 组件页」。展开状态用 `expandedIds`
集合而不是单个 id：展开一个分类不该收掉另一个。当前项所在的祖先链会自动展开。

**默认图标**：一级项没配 `icon` 时用 `defaultIcon`（默认 `circle`）。
mini 形态只剩图标，没有兜底整栏会空白。
