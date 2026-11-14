# DEVELOPMENT.md · 开发参考文档

> **这是开发本仓库时唯一需要读的文档。**
>
> 它只写"当前该怎么做"。被推翻的决策、未采用的方案、迁移过程一律不在本文
> 出现 —— 那是 `docs-dev/archive/` 的职责。
>
> 文档体系分三类，各自的写入时机与检查见本文 §9。

---

## 1. 定位与取舍

**这是一个有取舍的 Vue 3 组件工具包，不是全能框架。**

| 项 | 内容 |
|---|---|
| 是什么 | Foundation CSS + 开箱即用的 Vue 3 组件（数量随真实需要增长） |
| 不是什么 | 不是全能框架；不提供视觉工具类；不为凑数量加组件 |
| 运行环境 | **Vue 3 + 构建工具（Vite 等）**。不提供 Vue 2 版本，不提供无框架版本 |
| 后端 | **无关**。数据可以写在页面里、放静态 JSON、走 REST API 或模板变量 |
| 唯一可变项 | 主色（`src/styles/theme.config.json` 的 `primary`）。预置主题是它上面的有限切换：`src/theme/presets.json` |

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
| ⑤ 边界 | 做不到什么 | 空着 —— 这一条空着视为未完成 |
| ⑥ 交互与键盘 | 点、Tab、方向键、Esc 分别发生什么 | 只写鼠标行为 |

第 ⑥ 段不是免责声明，是省时间的信息。例如"原生 select 展开后的选项面板
由系统渲染，CSS 改不了"——读者提前知道，就不会花半天去试。

**状态由组件自己管。** 受控 / 非受控两种用法都要能用：传 `modelValue` 就是
受控，不传就组件自己维护内部状态。

### 部件与父组件共用一页

像 `UiCollapseItem` 之于 `UiCollapse` 这种「父组件的部件」，**不单独建页** ——
单独建页等于把同一件事说两遍，使用者查父组件时属性表里本来就该同时看到
两边。登记在 `scripts/lib/component-docs.mjs` 的 `MERGED_INTO` 里。

⚠️ 这不是豁免检查：合并后检查的是**父页**（必须存在、六段齐全）。
父页不存在会直接报错。要新增合并，改 `MERGED_INTO` 那一张表。

### 这一页是给使用者看的

**只写会改变「你怎么写代码」的内容。** 判据：

| 该写 | 不该写 |
|---|---|
| 属性、默认值、可选值 | 为什么这么设计（→ 存档） |
| 复制的代码片段 | 实现机制、内部类名 |
| 做不到什么 | 我们踩过什么坑、怎么发现的 |
| 键盘与读屏行为 | 实测过程（怎么量出来的） |

**判据不是「有没有数字」，是「读者拿这个数字干什么」。**

| 数字的用途 | 例子 | 判定 |
|---|---|---|
| 用来**决策**：要不要用、能不能用 | 「10 行以上不卡片化」 | 写 |
| 用来**改**：这是公开的覆盖钩子 | 「改下限用 `--table-card-min`」 | 写 |
| 支撑一条**必须遵守的规则** | 「不加 `position: relative` 会把整页撑宽」 | 写，但压成一句 |
| 只是**论证过程**：为什么这么定 | 「建议 18px，20px 会压过文字」 | 不写 |

最后一行是这一条要防的东西：**实现者的判断被当成使用者的须知**。
读者只选图标、不填像素，就不该读到尺寸建议 —— 要建议就落进演示代码，
让代码说话。

CSS 选择器同理：「改这个类的 `::before` 换分隔符」是**怎么改**（写）；
「内部用 grid 布局保证等高」是**怎么实现的**（不写）。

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
- **运行环境写在显眼处。** 首页「开始使用」写明了框架、构建工具、Node、
  浏览器基线、后端无关、不提供纯 HTML / Vue 2 版本。

### 组件页的两种排版

**有东西可看的形式，一律「演示 + 代码」成对**，由生成器按「演示标记 +
紧邻代码块」自动排成左右两栏。

**演示与代码不适合并排时，就上下放。** 典型是表单字段类：演示区要跟用户
交互（弹窗、下拉、日期面板），右边的代码块在演示展开时会被遮住；
或者演示本身很宽（表格、`UiSteps`、`UiSideNav`），分栏后两边都挤。
判断标准是「并排之后两边是否都还能看清」，不是「一律左右」。

改写上下排的方法：在演示标记**上一行**写 `<!-- demo-layout: stack -->`。
必须写上一行 —— 插在演示与代码块之间会破坏「演示后紧跟代码块」这条。

**判据是量过的，不是看着像。** 横向溢出的典型症状是「滚动条被隐藏 +
内容被裁」：`UiTabs` 的药丸式在半张卡片宽时，后两个标签完全看不到，
读起来像「组件只支持两个标签」。这类问题构建期没有任何提示，
只能打开页面量 `scrollWidth` 与 `clientWidth`。

无论哪种排版，**每个 `<!-- demo: xxx -->` 后面必须紧跟一个代码块**——
先写一段说明、再贴代码也不行：那样代码不再属于上面那个演示。
`scripts/check-component-pages.mjs` 强制这一条，并同时检查演示岛是否注册、
六段是否齐全、第 ⑤ 段是否为空、排版标记是否写在正确位置。

### 演示岛的拆分粒度

**一个形式一个岛。** 演示岛渲染了五种外观时，右侧只能贴一段「五种都算上」
的代码，读者对不上具体哪一块。表单类组件已经这么做了
（`demo: input-sm` / `input-lg` / `input-error`…），其余组件页按同一标准改。

拆法有两种，按复杂度选：

| 情况 | 做法 | 例子 |
|---|---|---|
| 只差一组 props | 一个 `.vue` + `variant` 属性，`index.ts` 用工厂批量注册 | `DemoInput.vue`、`DemoModal.vue` |
| 每个形式结构差别大 | 各自一个 `.vue` | `DemoLanding.vue`、`IconWall.vue` |

「见文档站某页」不能代替外观描述。组件页是使用者唯一的入口，让他跳到别处
才能知道长什么样，等于那一页没写完。


### 首页的职责

首页回答「这适不适合我、怎么开始」，不是目录页 —— 侧栏已经完整列出所有页面，
再放一份卡片目录就是第二份真相。因此首页**不放**：

- 页面清单卡片（侧栏即目录）
- 关键数值速查表（各规范页各自的开头已有摘要，`classes.html` 可查）
- 文件清单（`README.md` 与包内 `MANIFEST.md` 拥有）
- 组件数量、类名数量、页数 —— 派生数据，写下来必然过期

首页可以放的是别处没有的：适用判断、运行环境、接入步骤、验收清单、授权。

---

## 5. 目录

```
src/styles/          样式资产（令牌、布局、组件样式、工具类）
  theme.config.json    唯一可变项：主色
  tokens.generated.css 生成产物，勿手改
src/vue/             Vue 3 组件与 composables
src/theme/           主题生成器 + 色彩数学（build-theme.mjs / color-core.mjs）
                     + 预置主题清单 presets.json
                     ← 属于随包发布的资产，使用方项目也会调用
src/icons/           图标源（组件已内置数据，通常无需复制）
assets/fonts/        字体
docs/                文档站源码（页面、演示样式、构建配置）
docs-dev/            开发文档：参考文档、组件页、存档、内部日志
scripts/             仓库自己的生成与校验脚本（不进使用方项目）
```

**`docs/` 与 `docs-dev/` 的分工**：`docs/` 给使用者看，`docs-dev/` 给维护者看。
`docs/` 里只写规范结论，`docs-dev/` 里不允许把过期结论当现行规范。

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
| `src/styles/theme-presets.generated.css` | `scripts/build-theme-presets.mjs` | 是 |
| `docs/color-core.browser.js` | `docs/build-browser-core.mjs` | **否** |
| `docs/theme-presets.browser.js` | 同上 | **否** |
| `dist/` | `npm run build` | 是 |

浏览器版色彩数学必须由文档站自己生成（`predev` / `prebuild:docs` 已挂钩子）。
它曾放在生成器里写，结果是随包发布的脚本反向依赖 `docs/` —— 删掉 `docs/` 后
生成器因 ENOENT 直接崩溃。

---

## 6. 命令

```bash
npm run dev               # 文档站开发服务
npm run build:theme       # 重算色阶（改主色后必跑）
npm run build:theme-presets  # 重算预置主题的变量块（改 presets.json 后必跑）
npm run check             # 结构配对 + 类名索引 + 预置产物 + 版本号 + 组件文档 + 文档流 + 产物新鲜度
npm run check:all         # check + typecheck + 测试 + 视口回归（改完必跑）
npm run docs:new          # 建本轮存档 + 追加日志条目
npm run gen:inventory     # 重新生成 §8 的组件清单
```

`check:all` 里最容易被忽略的是两条跑**生产构建产物**的 Playwright 检查：

**`check:overflow`** 逐页逐档检查横向溢出、页头页脚挂载、**Foundation 是否真的
加载到**，并把运行时错误变成失败。dev 下正常、构建后失效的问题只能靠它抓。

最后那条断言不是冗余：`src/styles/index.css` 里 `@layer a,b,c;` 一旦写在
`@import` 之前，浏览器照常工作（dev 正常），而 Vite 的 @import 内联器会把
整批带 `layer()` 的导入丢掉，生产 CSS 从 199 KB 掉到 10.7 KB，整站有结构无样式。
「不溢出」这类断言查不出它，必须显式探测样式是否生效。

**`check:contrast`** 逐页在**浅色与深色两种模式下**算每个文字节点的
「文字色 vs 实际背景色」对比度，低于 3:1 判失败（3–4.5:1 只提示）。

为什么需要它 —— 同一个缺陷出过三次，每次都是「结构完整、不报错、不溢出、
dev 下可能还正常」：

1. `docs.css` 无层重定义 `.card`，压掉 `.card--flat` 的通透背景
2. `@layer` 写在 `@import` 前，生产构建丢掉整个 Foundation
3. `docs.css` 的裸 `h3 { color: var(--text-heading) }` 压过 `.dark-panel`
   继承的浅色，深底上出现近黑标题（1.46:1）

前两次只修了那一处，第三次就又来了。对比度是唯一能把这类「颜色上错了」
变成可计算结论的手段。阈值定在 3:1 而不是 4.5:1，是因为 3–4.5 区间里有上千处
代码块的语法高亮与次要文字，卡 4.5 会让检查一上线就被忽略；而「深底深字」
这类故障一定落在 3:1 以下。

**`--text-muted` 是禁用 / 占位档，不是「次要文字」档。** 它压白卡片只有
3.03:1、压代码底色 2.76:1 —— 按正文标准四档都不够。凡是要读的文字（代码
注释、元信息、说明、分组标题、星期行、来源署名）一律用 `--text-secondary`
（浅色 4.85:1 起）；**只有真正的不可用态**才用 `--text-muted`。层次靠字号
与字重表达，不靠把颜色压到读不出来。可点但不属于当前视图的内容用
`--text-faint`（两档都卡在 4.5:1 上方）。

**图上压字必须量像素，不能只算属性。** 检查器只认「文字色 vs 背景色」，
背景是图片时算出来的永远是白字压白底的 1:1，既不能证明可读、也不能证明
不可读。这类位置要**逐像素采样**：同一区域截图两次（一次隐藏文字取纯背景），
只在字形真正覆盖的像素上算对比度，看 p10 与 p50。
`check:contrast` 的 `hasImageBehind` 对「DOM 在文字之前且与文字矩形重叠」的
`img` / `video` / `canvas` / `picture` 判为图片背景并跳过 —— 这两个限定缺一
不可，放宽一条就会把整页图片都当成背景、把真实缺陷一起跳过。

**遮罩强度按实测定，不按观感猜。** `.img-frame--scrim*` 的
`--scrim-from` / `--scrim-mid` / `--scrim-until` 是量出来的：`.68 / .52 / 82%`
下 hero 导语的 p10 只有 3.15:1，`.78 / .62 / 88%` 才到 4.21:1。改这三个值要
重跑像素采样，三个数一起报。

### 改样式表时的一个额外陷阱

`docs.css` **不在 `@layer` 里**，而 `src/styles/index.css` 声明了层 ——
无层规则稳定赢过分层规则。所以不要在 `docs.css` 里定义与发布类同名的规则：
一条 `.card { padding: … }` 就足以让 `.card--flat` 的「去掉背景与边框」失效，
而演示与旁边的文字说明会正好相反。文档页要用发布类时，直接写
`class="card card--pad"`。

---

## 7. 版本与发布

- 唯一来源是 `package.json` 的 `version`；`scripts/check-version.mjs` 负责对账
  所有安装 tag、页面标记与 `AGENTS.md` 快照。
- **出号看的是「使用方看到什么变了」，不是「发生了多少次提交」。**

| 这一批改了什么 | 出号 |
|---|---|
| 破坏性变更（组件 API 改名、令牌改名、移除类）或「推荐用法变了」 | 主版本 |
| 新增组件、新增页面、结构变化 | 次版本 |
| 使用方可见的行为变化或缺陷修补 | 补丁号 |
| 同一条工作线内、修正**自己刚造出来**的缺陷 | **不出号** |
| 纯文档、纯措辞、纯检查脚本 | **不出号** |

- **自造缺陷在推送前修正，并入原提交**（`git commit --amend` 或继续追加），
  不单独出号 —— 那个版本还没被任何人拿到，多一个号只是把版本号当计数器。
- **推送之后才发现的自造缺陷，只能出新号。** 已发布的 tag 不改写（见下），
  所以「不出号」的前提是「还没推」。这也是为什么推送前要把检查跑完。
- 不出号的改动照样写日志与存档，只是不动 `package.json`、`package-lock.json`、
  `docs/package.json`、`site.ts` 与各处安装 tag；日志标题不带版本号即可。
- 出号时同一批改动合并成一次提交与一个版本，打 tag 后推送；上述几处一起改。
- `CHANGELOG.md` 面向使用者，按版本组织；内部变更日志见 §9。

### 发版顺序：快照并进发版提交，tag 打在最后一个提交上

**tag 之后不许再有提交。** `git describe --tags` 是使用者判断「我拿到的是
哪个版本」的唯一可靠答案；它一旦报出 `vX.Y.Z-1-gabcdef`，说明 tag 落后
HEAD 一个提交，clone 下来看到的 HEAD 不是任何一个发布点。

所以发版是**一次**提交，不是两次：

```bash
npm run check:all          # 检查跑完再动 tag
# 代码 + 版本号 + 两处日志 + AGENTS.md §5 快照，全放进同一个提交
git add -A && git commit -m "..."
git tag -a vX.Y.Z -m "vX.Y.Z · 摘要"
git push origin main --follow-tags
```

**AGENTS.md §5 的快照必须写在发版提交里**，不能等打完 tag 再「补一次
快照提交」—— 那正是 `v2.10.0`–`v2.10.5` 六个版本全部差一个提交的原因：
每次都「提交 → 打 tag → 再提交快照」。快照里的「工作区：干净」在打 tag
那一刻还写不出来，就写「本轮改动已提交，tag 已打」，下一轮再改。

`check-version.mjs` 现在会检查这条：tag 之后还有提交就报警告。

### Tag 一律用注解式

发版用 `git tag -a vX.Y.Z -m "vX.Y.Z · 一句话摘要"`，不要用轻量 tag
（`git tag vX.Y.Z`）。两者都只是给提交起名字，差别在「名字本身是不是对象」：

| | 轻量 | 注解式 |
|---|---|---|
| `git tag -n` 有说明 | 无 | 有 |
| 作者与时间 | 无 | 有 |
| 可 GPG 签名 | 否 | 是 |
| `git describe` 认它 | **不认** | 认 |

最后一行是唯一会改变结果的差别：`git describe` 默认只看注解式 tag，
所以轻量 tag 会被跳过、报出「上一个注解式 tag + 后面几个提交」。
`v2.4.28`–`v2.4.30` 是历史遗留的轻量 tag，**不再改写**（改写已发布的
引用要强推，指向的提交虽然不变，但没有收益）。`v2.4.37` 起一律注解式。

---

## 8. 现有组件与缺口

组件的真实清单以 `src/vue/index.ts` 的导出为准。**下面这张表由脚本生成，
不要手改** —— 手工维护的存在性、数量、状态，只要代码一动就会与事实脱节，
而且脱节时不报错。

```bash
npm run gen:inventory          # 重新生成下面这段
node scripts/gen-dev-inventory.mjs --check   # 只校验是否最新（已接入 npm run check）
```

「六段」列的判定与 `check-components.mjs` 共用同一份解析
（`scripts/lib/component-docs.mjs`）—— 两个脚本各写一遍正则，迟早一个说
达标、另一个说缺段。

<!-- gen:inventory:start -->
<!-- 由 npm run gen:inventory 生成，勿手改。新增组件后重跑。 -->

49 个组件，49 个六段齐全，49 个有演示岛。真实清单以 `src/vue/index.ts` 的导出为准，本表由脚本对账。

**表单字段**

| 组件 | 文档页 | 六段 | 演示岛 |
|---|---|---|---|
| `UiButton` | `button.md` | ✓ | ✓ |
| `UiField` | `field.md` | ✓ | ✓ |
| `UiInput` | `input.md` | ✓ | ✓ |
| `UiTextarea` | `textarea.md` | ✓ | ✓ |
| `UiSelect` | `select.md` | ✓ | ✓ |
| `UiSwitch` | `switch.md` | ✓ | ✓ |
| `UiCheckboxGroup` | `checkbox-group.md` | ✓ | ✓ |
| `UiRadioGroup` | `radio-group.md` | ✓ | ✓ |
| `UiSegmented` | `segmented.md` | ✓ | ✓ |
| `UiFilterChips` | `filter-chips.md` | ✓ | ✓ |
| `UiStepper` | `stepper.md` | ✓ | ✓ |
| `UiUpload` | `upload.md` | ✓ | ✓ |
| `UiSlider` | `slider.md` | ✓ | ✓ |
| `UiCardSelect` | `card-select.md` | ✓ | ✓ |
| `UiMultiSelect` | `multi-select.md` | ✓ | ✓ |
| `UiDatePicker` | `date-picker.md` | ✓ | ✓ |

**浮层与反馈**

| 组件 | 文档页 | 六段 | 演示岛 |
|---|---|---|---|
| `UiModal` | `modal.md` | ✓ | ✓ |
| `UiDrawer` | `drawer.md` | ✓ | ✓ |
| `UiPopover` | `popover.md` | ✓ | ✓ |
| `UiTooltip` | `tooltip.md` | ✓ | ✓ |
| `UiToast` | `toast.md` | ✓ | ✓ |
| `UiTabs` | `tabs.md` | ✓ | ✓ |
| `UiPagination` | `pagination.md` | ✓ | ✓ |

**结构与导航**

| 组件 | 文档页 | 六段 | 演示岛 |
|---|---|---|---|
| `UiSiteHeader` | `site-header.md` | ✓ | ✓ |
| `UiSiteFooter` | `site-footer.md` | ✓ | ✓ |
| `UiPageHead` | `page-head.md` | ✓ | ✓ |
| `UiCard` | `card.md` | ✓ | ✓ |
| `UiProse` | `prose.md` | ✓ | ✓ |
| `UiSideNav` | `side-nav.md` | ✓ | ✓ |
| `UiBreadcrumb` | `breadcrumb.md` | ✓ | ✓ |
| `UiList` | `list.md` | ✓ | ✓ |
| `UiSteps` | `steps.md` | ✓ | ✓ |
| `UiStepTabs` | `step-tabs.md` | ✓ | ✓ |
| `UiBackToTop` | `back-to-top.md` | ✓ | ✓ |

**内容占位**

| 组件 | 文档页 | 六段 | 演示岛 |
|---|---|---|---|
| `UiEmpty` | `empty.md` | ✓ | ✓ |
| `UiSkeleton` | `skeleton.md` | ✓ | ✓ |

**数据展示**

| 组件 | 文档页 | 六段 | 演示岛 |
|---|---|---|---|
| `UiCountdown` | `countdown.md` | ✓ | ✓ |
| `UiNumberAnimation` | `number-animation.md` | ✓ | ✓ |

**主题与语言**

| 组件 | 文档页 | 六段 | 演示岛 |
|---|---|---|---|
| `UiBrandPicker` | `brand-picker.md` | ✓ | ✓ |
| `UiDarkModeToggle` | `dark-mode-toggle.md` | ✓ | ✓ |
| `UiLocaleProvider` | `locale-provider.md` | ✓ | ✓ |

**通用**

| 组件 | 文档页 | 六段 | 演示岛 |
|---|---|---|---|
| `UiIcon` | `icon.md` | ✓ | ✓ |
| `UiIconButton` | `icon-button.md` | ✓ | ✓ |
| `UiVisuallyHidden` | `visually-hidden.md` | ✓ | ✓ |

**其他**

| 组件 | 文档页 | 六段 | 演示岛 |
|---|---|---|---|
| `UiTable` | `table.md` | ✓ | ✓ |
| `UiCollapse` | `collapse.md` | ✓ | ✓ |
| `UiAvatar` | `avatar.md` | ✓ | ✓ |
| `UiCalendar` | `calendar.md` | ✓ | ✓ |

**其他**

| 组件 | 文档页 | 六段 | 演示岛 |
|---|---|---|---|
| `UiCollapseItem` | `collapse.md` | ✓ | ✓ |

<!-- gen:inventory:end -->

**这里不写"计划做什么"。** 未建的控件、待补的能力属于路线图，写进参考文档
就一定会过期 —— 上表里不达标的行就是当前的缺口，需要时用
`node scripts/check-components.mjs --list` 看实时结果。

### 演示由组件产生

演示由 `docs/src/docs/demos/` 下的 Demo 组件渲染，页面里只写
`<div data-demo="名字"></div>`，由 `main.ts` 按名字挂载。新增演示的步骤：

1. 在 `demos/` 写一个 Demo 组件，内部用真实 UI 组件
2. 在 `demos/index.ts` 的 `FORM_DEMOS` 注册名字
3. 页面里加挂载点

**每个演示岛会拿到独立的 `idPrefix`** —— 多个 `createApp` 各自从 0 开始编号，
不设前缀会让不同岛的字段撞 id，标签的 `for` 指向别处的输入框。

### 图标（两层）

| 层 | 谁在用 | 加图标的方式 |
|---|---|---|
| 使用方 | 装了包的项目 | `registerIcons()` 写在自己源码里。文档站「图标」页第 10 节 |
| 维护者 | 本仓库 | 改 `UI_ICONS` 清单 + 跑三个生成脚本，进发布包 |

使用方的流程（也是文档站要写清的）：图标选择器挑 → 导出 `my-icons.ts` →
放进项目 → 入口 `registerIcons()`。补图标时把上次的文件导回选择器接着挑。

**维护者这边：**

```bash
# 1. 把名字写进 scripts/build-icons.mjs 的 UI_ICONS 分类列表
node scripts/build-icons.mjs        # 2. sprite + manifest
node scripts/build-icon-data.mjs    # 3. 组件读的图标数据 + 名字联合类型
# 4. 提交 src/icons/ 下的 svg、manifest.json、data.generated.ts
```

| 参数 | 用途 | 长期方案 |
|---|---|---|
| `--list=<正则>` | 在 6,286 + 3,739 个名字里搜 | 是，只读 |
| `--add=a,b` | 本次生成临时追加 | **否**，下次不带就消失 |
| `--full` | 打全量 Tabler（2.1 MB / gzip 340 KB） | 否，应急出口 |

**三个生成脚本各自守一条不变量：**

- `build-icons.mjs` 在 `tabler.svg` 头里写 Tabler 的版权声明（MIT 强制要求）。
- `build-icon-data.mjs` 断言内置图标全是 24×24 视框 —— 内置数据只存标记，
  视框统一按 24×24 处理。混进别的视框会静默变形，所以在这里拦住。
- `build-icon-catalog.mjs` 断言两个全量库同样是 24×24，理由同上
  （选择器导出的文件也只写名字 → 标记）。

`data.generated.ts` 的文件头与名字联合类型都由模板拼出，**改注释要改模板
再重跑**，不要直接编辑产物。

---

## 9. 文档体系（三类）

三类，读者不同，能不能过期也不同：

| | 参考文档 | 存档 | 变更日志 |
|---|---|---|---|
| **回答什么** | 现在怎么做 | 当时为什么这么定 | 这轮改了什么 |
| **位置** | 本文 + `docs-dev/components/` | `docs-dev/archive/YYYY-MM-DD-主题.md` | `docs-dev/CHANGELOG-DEV.md` |
| **读者** | 要动手的人 | 想推翻某个决定的人 | 想知道"这行为什么改"的人 |
| **允许过期** | **不允许**，过期即缺陷 | 允许，冻结不再改 | 允许，它就是历史 |
| **什么时候写** | 做法一变就改 | 每轮对话一份 | 每次改参考文档时追加 |

**"唯一入口"不等于"唯一文件"。** 37 篇组件页塞进本文会有几百 KB，读不动。
约束是：从本文出发能到达每一篇，且入口里全是当前正确的。这两件事靠脚本对账
（见 §10），不靠人记。

### 按改动类型决定写什么

| 改了什么 | 参考文档 | 存档 | 日志 |
|---|---|---|---|
| 规范页里的用户可见内容 | — | — | 一行 |
| "现在该怎么做"变了 | 改它 | — | 一行 |
| 新增 / 删除 / 改组件 API | 组件页 + 重跑 `gen:inventory` | 有取舍时 | 一行 |
| 新定或推翻一个方向 | 改它 | **必写** | 条目 + 指向存档 |
| 错别字 / 排版 | 改它 | — | 一行（可并入下次） |

判断标准一句话：**这次改动会不会让"下一个人该怎么做"发生变化？**
会 → 参考文档；变化背后有被否掉的选项 → 存档；都不会 → 只留日志一行。

### 脚手架与检查

```bash
npm run docs:new -- --title="入门页合并"   # 建存档 + 追加日志条目骨架（三栏已填好）
npm run check                              # 含 check-docs-truth 与 check-components
```

`docs:new` 存在的意义是让**正确的路径成为最短路径**。规则要靠人记一遍，
就一定会被绕过。

四条内容级检查（结构完整由 `check-components` 负责，这里不重复）：

| 检查 | 失败条件 |
|---|---|
| 生成块最新 | `DEVELOPMENT.md` 的组件清单与源码不一致 |
| 无历史叙述 | 参考文档出现描述过去状态的措辞（词表在 `scripts/check-docs-truth.mjs`） |
| 归属单一 | `AGENTS.md` 含代码块、令牌名或像素值 |
| 存档指针有效 | 日志条目指向不存在的存档；或存档没被任何条目引用 |

**违规词表故意窄，且零豁免。** 加白名单是这个检查烂掉的第一步 ——
一旦允许例外，例外就会增殖。所以规则本体的措辞也改成了不含这些词的表述。

**日志从 `<!-- docs-flow:effective -->` 往后严格判定**：该标记之后每个条目
必须有「依据存档」，没有决策也要显式写「无新决策」；标记之前的条目只提示。
回头给更早的批次补写存档等于伪造记录，不做。

**内容质量算不出来。** 存档写得敷衍、边界段凑字数、"这算不算一个决策"，
脚本都判断不了。它们靠脚手架降低摩擦 + 发布前一次人工过。

### 硬规矩

1. 每个组件的第 ⑥ 段"边界"为空，视为该组件未完成（脚本判 ≥10 字符）。
2. 被推翻的决策必须留档，否则下一轮对话会重新提一遍已经否掉的方案。
3. 参考文档里凡是「清单 / 数量 / 存在性 / 状态」这类能由源码算出的事实，
   **必须是生成块**，不许手写。

---

## 10. 检查机制

能算出来的就不要靠人记：

- 版本号一致性 → `scripts/check-version.mjs`
- 类名与速查表同步 → `scripts/build-class-index.mjs --check`
- HTML 容器配对 → `docs/check-structure.mjs`
- 视口与运行时错误 → `scripts/check-overflow.mjs`
- 组件页内容规范 → `scripts/check-component-pages.mjs`：
  每个演示后面必须紧跟代码块、演示岛必须已注册、六段齐全、⑤ 边界非空
- 主题可用性（22 项）→ `src/theme/build-theme.mjs` 内置校验；预置主题的
  数据完整性（id 合法、色值不重复、色阶与文字色达标）→
  `scripts/build-theme-presets.mjs`

新增组件时同步考虑：这条规则能不能变成一条可执行检查？能就别写成注意事项。

### 几何要量，不要看

截图能证明「有东西」，证明不了「对」。居中、间距、档位高度这类差异在
缩略图里看不出来，而在页面上是明显的偏。

新增或改动组件的盒子时，用 `getBoundingClientRect()` 量三组数：

| 量什么 | 判据 |
|---|---|
| 居中 | 左右间隙相等（纯图标、居中文案） |
| 档位 | 实际高度等于该档令牌值（`sm` / 默认 / `lg` 各量一次） |
| 间距 | 图标与文字的间隙等于 `gap`，不是「看着差不多」 |

**零宽元素照样吃 `gap`。** `flex` 的 `gap` 按**元素个数**分配，一个宽度为 0
的空 `<span>` 仍是元素 —— 内容宽会变成「主内容 + gap」，居中后偏「gap 的一半」。
条件渲染的包装元素要用 `v-if` 整个不渲染，只让它宽度为 0 不够。

量出来的数要写进日志（哪一档、量到多少），否则「量过了」和「以为量过了」
在事后无法区分。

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
  <UiDarkModeToggle />
  <UiTabs :tabs="tabs" />
</UiLocaleProvider>
```

不需要复制文件、不需要手动改 `@import` 顺序、不需要自己接 i18n 或明暗切换。

### 响应式（栅格）

两条规则是硬约定，改栅格时必须一起守住：

1. **12 列恒定，任何宽度都不变。** 跨列类说的是「占 12 份里的几份」，
   所以 `.g-6` 永远是 50%。列数一变（旧模型是 12→8→4），
   同一个类名在不同宽度表达不同比例：平板上写两个 `.g-6` 会得到
   6/8 + 6/8 = 150%，直接换行 —— 布局在某个宽度崩掉还不报错。
2. **mobile-first。** 基础类不带前缀、在所有宽度生效；`sm`(640) / `md`(768) /
   `lg`(1024) / `xl`(1280) / `xxl`(1440) 五档前缀在「该档及以上」生效。
   新写任何 `@media` 都用 `min-width`，不要用 `max-width` ——
   两套方向混在一起时谁的规则生效几乎无法预测。

**文档站外壳的断点与栅格档位是两套。** 外壳用 `880`（侧栏变覆盖层），
它由「侧栏 220 + 正文最低可读宽」推出来，与 `sm/md/lg/xl/xxl` 没有对应关系。
**不要为了「对齐栅格」把它改成 1024 或 768** —— 那会让平板宽度下侧栏突然
变成覆盖层，正文宽度跳跃。两者的关系只有一条：都用 `min-width`（同一个方向）。

只有**预设排布**（`.grid-products` / `.grid-news` / `.grid-split`）按断点变列数。
它们的语义是固定的（品类卡、新闻列表），变列数就是它们的职责；
栅格工具类相反，列数恒定、只改占比。

### 主题

两条独立的轴，互不干扰，可以并排放在页头：

| 轴 | 写哪里 | 组件 | 数据来源 |
|---|---|---|---|
| 深浅色 | `<html data-theme>` | `UiDarkModeToggle` / `useTheme()` | 无（三态固定） |
| 主色（预置） | `<html data-brand>` | `UiBrandPicker` / `useThemePreset()` | `src/theme/presets.json` |

- `useTheme()` 三态：`light` / `dark` / `system`。跟随系统时**移除**该属性，
  让 `prefers-color-scheme` 生效。
- 预置主题：十三套写在 `presets.json`，按 OKLCH 色相从赤到紫排列，`scripts/build-theme-presets.mjs` 为每套
  输出 `[data-brand="<id>"]` 的浅色/深色变量块到
  `src/styles/theme-presets.generated.css`。加一套 = 改 JSON + 跑
  `npm run build:theme-presets`，组件与文档站都跟着变。
- **「默认」是独立槽位，不是预置里的一员。** 没选过时页面上没有 `data-brand`，
  用的是 `theme.config.json` 生成的默认主色；选择器把它渲染成菜单第一项，
  色值取自 `--color-primary-default`（生成器写在 `:root`，`[data-brand]` 块
  不覆盖它）。所以使用方换了自己的品牌色后，「默认」跟着变，碧青仍是
  普通预置。**不再要求某套预置等于 `theme.config.json`** —— 那会把默认绑死
  在某一套上，用户一改配置就没有「回到我的品牌色」这一项。
- 切换时要过 `.theme-switching` 守卫（`utilities.css`）：属性值来自会变的
  CSS 变量时，带 transition 的属性会卡在旧值。用同步强制重排移除，不用 rAF。
- 首屏闪必须靠两个内联脚本写进 `<head>`：`THEME_INIT_SCRIPT`（深浅色）与
  `THEME_BRAND_INIT_SCRIPT`（预置）。组件都在 `onMounted` 才接管，来不及阻止
  第一帧。预置脚本要插在 `<head>` **最前面** —— 「主题 / 颜色 / 深色」三页
  在 head 里就加载了 `theme-live.js`，它按 `data-brand` 决定是否接管主色。
- **自定义主色要跨页生效，必须区分「算色」与「搬运」。** 只有
  colors / theme / dark / surfaces 四页加载 `color-core` + `theme-live`
  （约 30 KB，且需要交互）；其余页面用 `docs/theme-boot.js`（< 1 KB）：
  「颜色」页把算好的变量块文本存进 `localStorage["ui-theme-primary-css"]`，
  boot 脚本读出来写进 `<style>`。构建期把 boot 注入到每个 `</head>` 前。
  **新增规范页时不需要做任何事** —— 注入是统一的；但新增需要`data-fill`
  的页面时仍要自己引 `color-core` + `theme-live`。
- 自定义任意主色（`ThemeLive` / `?primary=` / 「颜色」页）与预置是
  **可逆覆盖**关系，不是二选一：
  · 应用自定义色 → 写进注入块（含 `--color-primary-default`）并移除 `data-brand`；
  · 选中预置 → 只加 `data-brand`，预置块按更高特异性临时盖住注入块；
  · 回到默认 → 移除 `data-brand`，自定义色重新露出。
  预置**不再**清掉自定义色 —— 清了就等于用户切一圈回来丢了配色。
- 凡是「现在该按哪套规则算」都必须有**不随选择变化的来源**：
  · 默认槽色值 → `--color-primary-default`（不是 `--color-primary-500`，
    那个跟着 `data-brand` 变）；
  · 文字色口径 → `--theme-on-primary-policy`（生成器写，预置块不覆盖）。
  「颜色」页的预览按后者推导，否则会写出与实际产物不符的结论。
- **预置色做背景固定用白字。** `presets.json` 顶层 `"onPrimary": "light"`，
  `theme.config.json` 也声明同一个值（否则默认状态与「选中碧青」长得不一样）。
  实心底取标准色（500 档）、文字固定白色，**不按 3:1 自动翻深**，也**不为了
  承载小号文字升到 600**。实测值仍由生成器打印；`check:contrast` 把
  「字 = `--text-on-primary` 且自身或祖先底 = `--action-primary`」识别为
  声明成对、单独统计，白字压非品牌底仍照常失败。
- **深色模式下预置实心底不提亮。** 原推导会把深品牌色换成掺白浅调以确保压卡片
  可见；声明固定白字后保持标准色，用 `--solid-ring`（内嵌 1px 半透明白边）
  提供轮廓 —— 深品牌色压深色卡片的亮度差只有 1.04–1.47:1。hover / active 的
  方向由文字色决定：白字往深走，否则往亮走。

### 字体与斜体

- **拉丁字体带真斜体。** `assets/fonts/latin/` 里有两支：`Geist-Variable.woff2`
  （正体，68 KB）与 `Geist-Italic-Variable.woff2`（斜体，73 KB）。斜体独立成
  文件是刻意的 —— 浏览器只在页面真的出现斜体字符时才取它，没用到的页面不付这笔
  流量。**不要给它加 `<link rel="preload">`**：那会让所有页面都下载它。
- **`<em>` 的斜体按字符生效，不按元素语言。** 规则在 `text.css`：

  ```css
  em { font-style: italic; font-synthesis-style: none; font-weight: var(--fw-medium); }
  ```

  西文（拉丁 / 希腊 / 西里尔）有真斜体字面，直接拿到倾斜；中日韩没有斜体字形，
  `font-synthesis-style: none` 让浏览器**不做合成倾斜**，汉字保持直立 ——
  合成倾斜会把汉字笔画糊掉。浏览器本来逐字符选字体，所以一个 `em` 里混排的
  中英文会自动各取所需。
- **不要用 `:lang(zh) em { font-style: normal }` 这类按元素语言的一刀切。**
  中文页面里夹一句英文强调，那句话是拉丁字母，理应拿到真斜体；按元素语言判断
  会把它一起关掉。
- 断言：`check-overflow` 的「斜体策略」检查演示里的 `em` 计算样式为 `italic`、
  合成为 `none`、字重 500，并用 `document.fonts.load()` 确认斜体字面真的能取到。

### i18n

- 只翻**组件内置文案**（aria-label、默认标题、占位提示）。
- 业务文案不进语言包 —— 否则语言包会变成第二份业务数据。
- 内置 `zh-CN` / `en`；其他语言用 `registerUiLocale()`。
- **CSS 里不能写会被翻译的文字**（`content: "选填"` 已改为组件渲染）。

### 文档站

- 独立包：`docs/package.json`，`file:..` 依赖框架。
- 演示由 `demos/` 下的真实组件渲染；代码块运行时注入复制按钮。
- 点导航只换右侧内容，外壳不重建（见 §11「软导航」）。

### 文档站外壳（后台式）

```
┌──────────┬────────────────────────────────────────┐
│ 品牌      │ 工具条 版本 · 明暗                      │
│ 导航      ├───────────────────────┬────────────────┤
│ (sticky)  │ 主内容（左贴边，≤1120） │ 本页目录（180） │
└──────────┴───────────────────────┴────────────────┘
```

**内容左贴边，不居中。** 文档站是工具，不是宣传页；居中会在左侧多出一条
无功能的留白，也和本项目在真实后台里的排版不一致。

- 左栏是 `UiSideNav`（三态：full / mini / hidden，形态存 localStorage），
  宽度取公共令牌 `--side-nav-width`，**顶天立地**，不随内容滚动
- 左栏品牌区与右栏工具条是同一条横带，高度都取 `--topbar-h`。
  写死在两处就一定会错开几像素，看起来像没对齐
- 品牌区下方**保留**分割线：它是「应用名」与「导航列表」之间唯一的分界，
  去掉后品牌名会和第一个分组标题挨在一起，两级标题分不开
- 右栏工具条与页内目录都 sticky
- **页脚在右侧内容列内**（`.docs-root__body` 的最后一个子项），不是整条通栏。
  宽度跟随内容列，`margin-top: auto` 把它压到列底。只有一行
  （`UiSiteFooter` 的 `compact` 形态）：品牌 · 版权 · 版本。
  **页脚不放导航链接** —— 左侧栏已完整列出所有页面，再铺一版就是第二份数据
- 「回到顶部」是悬浮按钮（`UiBackToTop`），不在页脚放链接：
  放在页脚等于要求用户先滚到底才能用，而它解决的正是「不想滚到底」
- **页内目录绝对定位，不占栅格列。** 页面里可以有多个顶层区块
  （`layout.html` 的 `.stage` 刻意通栏，用来演示 `.container` 的真实宽度），
  目录如果是栅格列，第 2、3 个区块会被依次排进 180px 的目录列 ——
  上半截正常、下半截整块塌进窄栏。`check:overflow` 有一条断言专门查
  「顶层区块宽度 < 300px」。
- **sticky 的前提**：祖先链上不能有 `overflow` 非 `visible` 的容器。
  `docs.css` 顶部的 `html { overflow-x: clip }` 是必须的 —— 写成 `hidden`
  会让 sticky 相对 html 生效，表现就是「跟着页面滚走」。

**尺寸只有一个来源**：`docs.css` 的 `.docs-columns` 上定义了四个变量
（主内容上限 / 段落上限 / 目录宽 / 间隔）。改布局只改那四个，正文列、
目录列、阈值计算全部引用它们。

**「正文窄、数据宽」是刻意的。** 段落、列表、提示块限宽到段落上限
（每行约 61 字），表格 / 代码块 / 卡片 / 演示件吃满主内容上限。
全列同宽会让正文每行 89 字，宽屏读起来很累；只限正文则保留了数据元素
需要的宽度。代价是宽屏下右边缘有参差，这是取舍不是缺陷。

**目录的层级必须弱于主导航**：主导航 14px、有图标、有激活底色；
目录 12px 无图标、默认低对比（`--text-muted`），只在悬停 / 激活时提亮；
h3 子项再小一档并缩进。

**目录显隐用容器查询，不用视口断点。** 侧栏三种形态下同一个视口宽度会
给出三种不同的可用宽，任何单一视口断点在其中两种下都是错的。阈值必须
把左右留白算进去 —— 漏掉它时阈值偏高 80px，中间有一段目录仍显示、
正文反被压窄。

### 文档站类名必须在样式里有定义

改布局时曾把 `docs-toc__*` 整段规则连着删掉，目录退回浏览器默认的蓝色
下划线链接：结构还在、不报错、也不溢出 —— 所有既有检查都对它沉默。
`scripts/check-docs-classes.mjs` 专门堵这个盲区：模板（`.vue` / `main.ts` /
外壳注入）里用到的 `docs-*` 类，必须在 `docs/docs.css` 或 `nav.css` 里有定义。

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

### 软导航（点导航只换右侧内容）

**整页重载会重画一次外壳**：侧栏先显示占位、导航要等 Vue 重新挂载，
快速连点时尤其明显。现在点站内链接只替换 `.docs-columns` 里的 `.container`，
侧栏、工具条、页脚保持同一个实例。

三件事**必须一起做到**，只做一半比不做更糟：

| 要做的事 | 在哪里 | 漏掉的后果 |
|---|---|---|
| 换内容 + 换页级样式 | `docs/src/docs/docs-nav.ts` | 新页面缺演示件样式；旧页面样式残留 |
| 重放页级脚本 | 同上（按原顺序执行内联 / 外链脚本） | 颜色页色阶表、主题页预置按钮是空的 |
| 卸载旧实例 | `main.ts` 的 `unmountPageContent` | 演示岛与页内目录的观察者留在已移除的节点上 |

**页级脚本登记全局监听必须用 `DocsPage`**（`docs/page-runtime.js`，由外壳注入）：

```js
var P = window.DocsPage || { on: function (t, ty, h) { t.addEventListener(ty, h); } };
P.on(document, "themechange", render);   // 切页时自动解绑
P.ready(function () { /* 相当于 window.load，但切页后也会执行 */ });
```

`window.load` 在软导航下**不会触发** —— 那次 load 在首屏就过去了。
用 `P.ready()` 代替；`P.timeout()` / `P.observe()` 分别登记定时器与观察者。

**哪些脚本不重放**：`type="module"`（入口）、`theme-boot.js`、
`page-runtime.js`、以及写入 `<html>` 属性的外壳初始化脚本（按标记跳过）。
主题运行时三件套（`color-core` / `theme-presets` / `theme-live`）按需加载并
用 `window` 上的入口做幂等判断，避免重复执行。

**首屏与切页走同一组函数**（`mountPageContent` / `unmountPageContent`），
不要为「第一次」单写一套 —— 两套行为一定会在某处分叉。

**失败一律退回整页跳转。** 软导航是优化，不是新的失败点：抓不到 HTML、
找不到 `.container`、样式加载失败，都不能让用户停在旧页面上。

**历史记录**：`pushState` 前把当前 `scrollY` 存进 state，后退时按它还原
（浏览器的自动恢复会在新内容插入前跑完，落点常常是 0）。因此
`history.scrollRestoration = "manual"`。判断「是不是同一页」要看**已渲染的
路径**，不能读 `location` —— `popstate` 触发时地址已经变了。

`npm run check:overflow` 里有一条「软导航只换内容」断言，逐条验证：
外壳实例没换、正文容器恰好一个、页级脚本产物（色阶表 / 预置按钮）有内容、
演示岛挂载成功。

### 首屏占位与切页骨架

两处骨架都要求**形状贴近真实内容**，否则「灰块 → 真内容」会跳一下：

- 侧栏占位（`docs/vite.config.ts` 的 `SIDEBAR_PLACEHOLDER`）：按分组画出
  若干条 36px 高的行 + 组标题，**不能是一整块灰矩形** —— 那样看起来像
  「导航加载失败」。
- 切页骨架（`DocsLoading.vue`）：标题 + 导语 + 区块标题 + 正文 + 表格。
  等待超过 140ms 才挂，本机开发下不闪；历史前进 / 后退不挂（那一下应该即时）。

骨架用的是框架自己的 `UiSkeleton` —— 组件库的骨架屏第一个使用方是文档站。

### 浮层组件的几条硬规则

模态框与抽屉都基于原生 `<dialog>` + `showModal()`。以下几条是踩出来的，
改这两个组件时不要回退：

**1. `margin: auto` 必须显式写。** 原生 dialog 靠 UA 的 `margin: auto` 在
`inset: 0` 里居中，而 `base.css` 的 `* { margin: 0 }` 进了作者层 ——
作者样式稳定赢过 UA 样式，面板会被钉在左上角（实测 top: 0 left: 0）。

**2. 宽屏居中、窄屏贴底。** 窄屏（≤640px）从底部升起，上面两角比桌面档
小一级（`--radius-card` 16 → `--radius-xl` 12），底部直角。贴底的两角是
「贴住边缘」的观感，用桌面档会显得过圆。位移用 `translate`，不用 `top`。

**3. 退场动画要等它跑完再 `close()`。** 原生 `close()` 立即移除，没有
退场时间。组件加 `modal--closing` 类，等 `animationend`（`target` 必须
比对根元素，否则子元素的一次动画会被误认），再用 400ms 超时兜底。
系统开了「减少动态效果」时直接跳过等待。

**4. `max-height` 用 `dvh` 不用 `vh`。** 手机键盘弹出时 `vh` 不变、
可见区变小，长表单的底部按钮会被键盘顶到看不见的地方。

**5. 提交中只拦「用户主动关闭」。** `okLoading` 为真时 Esc、遮罩、X、取消
全部失效；父组件自己置 `open = false` 必须仍然生效，否则请求结束就关不掉。

**6. 确定按钮不自动关闭。** 关闭是「提交成功」的结果。自动关就没机会显示
提交中，也没机会在失败时让用户看到错误。

**7. 初始焦点的默认顺序**：正文第一个表单控件 → 底部取消按钮 → 第一个
可聚焦元素。表单弹窗打开就能直接输入；确认类弹窗的落点是「最不危险」那个。
**不要简化成「第一个可聚焦元素」** —— 那是右上角的关闭按钮。

**8. 嵌套层数计数器必须在普通 `<script>` 块里。** `<script setup>` 顶层的
运行时语句会被编译进 `setup()`，每个实例一份 —— 三层嵌套就是三个独立的
计数器，「最多两层」永远触发不了（实测三层同时打开才发现）。

**9. 页级/演示样式不要与组件同名。** `docs/demo/*.css` 不在 `@layer` 里，
同名的 `.modal__*` 规则会无条件压过组件样式。演示辅助类用独立前缀
（`.dialog-title` / `.drawer-section`，单横线，与 BEM 元素名区分）。

**10. `hasFooter` 必须把 `#footer` 插槽算进来。** 只认 `okText` /
`cancelText` 时，用插槽画底部的调用方会得到一个**完全不渲染的底部** ——
按钮消失、没有任何报错。抽屉默认不传这两个属性，「只写插槽」就是它的默认
用法，等于默认用法直接坏掉。写法：`Boolean(useSlots().footer) || …`。

**11. 浮层的触发器元素不能写死成 `<button>`。** 使用方的触发内容里可能
已经有自己的按钮（`UiMultiSelect` 的「移除标签」×），套在 `<button>` 里
就是嵌套按钮 —— 非法 HTML。`UiPopover` 用 `as="button | div | span"`，
非 button 时组件补 `role="button"` / `tabindex="0"` / Enter / Space / ↓。

**12. 菜单项由组件渲染才算「对齐有保证」。** 手写菜单项时「有的带图标
有的不带」标签左边缘一定参差，任何文档约定都管不住。`UiPopover` 的
`items` 模式：任一项有图标就整列为图标留位。

**13. 含浮层的演示格不能 `overflow: hidden`。** 浮层面板是 `position:
fixed`，装在裁剪容器里会被切掉下半截，看起来像「菜单只显示了几项」。
生成器按 `data-demo` 名加 `.demo-pair--floating`（`overflow: visible`）。

**14. 示例代码里出现的类名，必须真的存在。** 有两种合法做法：用框架自带的
类（`.tag` / `.tag--error`），或者把自定义 CSS 一并写进代码块。**不许写一个
既不在框架、也不在示例 CSS 里的类名** —— 读者复制过去什么都变不了。
这个错误在这个仓库已经出现过三次（`choice-card__input`、步进器单位、
插槽辅助类），所以写成硬规则。

## 12. 组件页生成（Markdown 单一源）

`docs-dev/components/*.md` 是组件说明的**唯一源**，站点页由它生成：

```bash
npm run build:component-pages          # 生成 docs/components/*.html + component-nav.ts
node docs/build-component-pages.mjs --check   # 校验产物是否最新（已接入 npm run check）
```

规矩：

- **不要手改 `docs/components/*.html`**，也不要手改 `component-nav.ts`。
- 演示需要整行宽度时，在演示标记**上一行**写 `<!-- demo-layout: stack -->`，
  生成器给它加 `.demo-pair--stack`（演示占满整行、代码在下面）。
- **表题由生成器识别，不靠手写类名。** 紧跟表格、以冒号结尾、够短且不含
  句读的段落（`TabItem：`、`SegmentedOption 的字段：`）会被加
  `sub--caption`，样式上与表内单元格拉开层次。判据里有「文字长度」和
  「有没有逗号」，这两件事 CSS 读不到，所以必须在生成期算 —— 只按
  `:has(+ .tablewrap)` 判断会把完整句子也压成表题。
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
