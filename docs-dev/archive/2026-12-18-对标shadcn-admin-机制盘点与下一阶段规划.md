# 对标 shadcn-admin：机制盘点与下一阶段规划（2026-12-18）

> 动因：克隆 `satnaing/shadcn-admin` v2.2.1 作参考仓（本仓根目录
> `shadcn-admin/`，已入 .gitignore），逐行核对源码后产出十张机制图
> （`docs/分析图/`），结合已立项的三件规划（admin 页面组装批次、间距
> lint 接入 check 链、文档站「间距与节奏」页），形成下一阶段的工作分解
> 与验收标准。
>
> 性质：**纯文档轮**——本轮不改任何代码；全部代码改动按下文工作分解
> 顺序执行。本档是唯一出处：裁定内容、理由、验收标准都在这里，
> `DEVELOPMENT.md` §14 只保留「现在怎么做」的成文条款。

## 1. shadcn-admin 机制盘点（十项，全部逐行核实）

| # | 机制 | 实测要点 |
|---|---|---|
| 1 | 单色表面 + 边框分层 | `--sidebar: var(--background)`：浅色全白、深色全同暗（L≈12.9%）；inset 变体用圆角 + shadow-sm 区分内容区。**注意：shadcn-admin 本尊不是「左灰右白」——那是 shadcn/ui 官方默认令牌（sidebar 98% 灰 / dark 10% 亮一档）** |
| 2 | 容器查询双轨取宽 | `SidebarInset` 声明 `@container/content`；`Main` 用 `@7xl/content:max-w-7xl` 居中——按内容区宽度响应而非视口，侧栏开合自动跟随 |
| 3 | 侧栏三态体系 | 展开 16rem / 移动抽屉 18rem / icon 态 3rem+1rem=64px；⌘B 折叠；cookie 记忆 7 天；默认 variant=inset |
| 4 | Header 语义件 | h-16 / sticky top-0 / z-50；滚动 >10px → shadow + bg-background/20 + backdrop-blur-lg；children 插槽注入动作区 |
| 5 | URL 即状态 | users 页 `validateSearch` 声明 page/pageSize/status/role，zod `.catch()` 容错——筛选/排序/分页全在 URL，可分享可回退 |
| 6 | 页面滚动双模式 | `Main fixed`（flex grow + overflow-hidden，内容区内部滚动）vs `Main auto`（页面滚动）；settings 范式：lg:w-1/5 sticky 侧栏 + ContentSection 内滚（pb-12） |
| 7 | 间距单刻度 | 全量 Tailwind 4px 步进；margin 归零（padding + gap 两腿）；零 lint、零规范文档——一致性靠体系不靠检查 |
| 8 | 四页面范式 | 登录（h-svh 居中 + max-w-sm）/ 仪表盘（统计卡 sm:2/lg:4 + 图表 lg:cols-7）/ 设置（1/5 sticky + 双栏 48px + max-w-xl）/ 表格（工具行 + URL 态）——全站 24 路由皆由其一构成 |
| 9 | 运行时兜底 | QueryCache 全局拦截：401 → reset + navigate('/sign-in'+redirect)；500 → /500（PROD）；403 半成品（navigate 被注释）——redirect 参数闭环可回跳 |
| 10 | 工程护栏 | GitHub Actions（frozen-lockfile → lint → build）· vitest 浏览器测试（Playwright Chromium）· knip 死代码 · commitizen；外部依赖 0（仅 Google Fonts CDN）、.env 0 |

## 2. 差距分析

### 四个差距（shadcn 有 → 我们缺）

- **G1 URL 状态缺位**：admin users 页查询参数未 URL 化（且存在
  `orderByDesc(createdAt)` 显示顺序存疑记账）。
- **G2 滚动壳双模式缺位**：`.row/.stack` 解决行序，页面滚动模型
  （auto 页滚 / fixed 内滚）未成体系——sticky 侧栏与工具条行为依赖它。
- **G3 间距一致性路线差**：他们单刻度 + margin 归零，无检查也不乱；
  我们规划 lint（落地后是机器可查的增量优势），但合法值清单必须先单一化。
- **G4 工程护栏缺位**：我们的 check 链在本地且可被跳过、无 CI、无浏览器
  级测试、无 knip。

### 双方领先面

- 我们领先：真后端全栈（认证 / 口令 / 迁移 / AuthFlow 闭环测试）·
  文档站 170 页 · check 静态检查链 · 插槽式组件 API（`#toolbar/#bulk`
  比页面自由组合更收敛）· 本轮十张机制图。
- 对方领先：薄约定 · 状态外置 · 纯模板零后端（我们做不到也不必做）。

## 3. 本轮六项裁定（内容 / 为什么 / 验收标准）

> **维护者已确认（2026-12-18）**：本档全部裁定与验收标准成立；两项
> 数值同步拍板——深色侧栏目标值 #191c1c、settings 双栏 aside 取
> lg:w-1/5（20%·sticky）+ 栏间距 space-x-12（48px），比照 shadcn
> 实测。代码待批次启动后实施。

### 裁定一 · 表面层级（代码名 A0，改令牌）

- **内容**：浅色 `--surface-page` → 白（neutral-0）、`--surface-sidebar`
  → 灰（neutral-50）；深色新增 `--surface-sidebar` 独立值 #191c1c
  （比 page 亮一档 ≈4%，收敛现差值 11.6%）。表面三句：**侧栏
  neutral-50 / 内容区白 / 卡白 + 边框（浮起靠边框不靠色差）**。
- **为什么**：裁定三（右栏平铺）只有白底才成立——灰底平铺时控件白底块
  与灰底高频交错显脏；且 shadcn/ui 官方与 shadcn-admin 最终都选了
  「内容区白」。深色侧栏略亮是深色 UI 惯例，但现差值过亮会把视觉重心
  推向导航区。
- **验收**：①令牌 diff 合入（theme 侧 3 行）；②浅/深两轮走查
  （卡片类页面重点：白底白卡可见性由 v3.12 加深的 neutral-200 边框兜住，
  UiCard shadow 复核）；③`check:contrast` 通过；④UiCard 浮起逻辑
  （浅色 border-only）复核结论入档。

### 裁定二 · 三级间距制（问题一裁定）

- **内容**：L1 壳层交界 0 margin（交界归布局组件）；L2 页容器唯一数值
  `p-4 lg:p-6`（由页壳原语自带）；L3 组件间距只允许 gap（`.row/.stack`），
  禁止 margin 做兄弟间距。
- **为什么**：shadcn 实测 margin 归零后「双倍间距」自由度消失，这是一致
  性的真正来源；三级制把隐含规范显式化，同时成为间距 lint 的规则口径。
- **验收**：①条款入 §14（本档成文）；②页壳原语实现自带 L2；③lint
  规则以本表为规则口径（B 阶段）。

### 裁定三 · 右栏平铺制（问题二裁定）

- **内容**：右栏内容柱直接平铺于页面表面；**「容器卡」禁止**——卡只包
  数据块（分组边界），分区用 Separator。
- **为什么**：白底平铺时控件与底同色，包大白卡只增加一层嵌套；卡的语义
  是分组边界不是页面容器。
- **验收**：①条款入 §14；②组装批次代码评审按此审查（右栏整列包白卡
  = 打回）。

### 裁定四 · URL 状态化

- **内容**：users 页查询参数（page/pageSize/筛选/排序）写入 URL
  search（对齐 validateSearch + zod `.catch()` 容错模式），可分享、
  可回退；顺带解决 `orderByDesc` 显示顺序存疑记账。
- **为什么**：G1；URL 化把「页内易失状态」升级为「可分享协议」，对
  admin 的表格页是质变。
- **验收**：①users 页刷新后筛选/分页保持；②非法参数 `.catch` 回落
  默认值；③浏览器回退恢复上一组筛选。

### 裁定五 · 滚动壳双模式

- **内容**：页壳原语提供 auto（页面滚动）/ fixed（内部滚动）两变体；
  settings 内滚范式（aside lg:w-1/5 sticky + 栏间距 space-x-12 +
  ContentSection 内滚 pb-12）随组装批次落地。双栏数值已拍板（见本节
  顶部维护者确认）。
- **为什么**：G2；sticky 侧栏与工具条行为取决于壳的模式。
- **验收**：①两变体各一个落地页面；②settings 范式 sticky 行为走查
  通过。

### 裁定六 · 工程护栏

- **内容**：GitHub Actions（frozen-lockfile → check → build）·
  浏览器级测试覆盖登录流与 UsersPage 核心交互 · knip 接入 ·
  admin 前端 401 → /sign-in?redirect 闭环核对（缺则补）。
- **为什么**：G4；check 链内容已厚但缺强制执行层（钩子可跳过 + 无 CI）。
- **验收**：①CI 在远端绿；②至少一条浏览器级测试入 CI；③knip 报告
  清零或入豁免表；④401 闭环核对结论入档。

## 4. 下一阶段工作分解（顺序 D1 → A0 → A → B → C）

### D1 · CI 护栏（先行，量级最低杠杆最大）

- 范围：新增 workflow；Node + pnpm 安装 → `npm run check` → build。
- 验收：远端流水线绿；主分支保护或至少失败可见。

### A0 · 表面令牌调整（组装批次前置）

- 范围：主题令牌 3 行 diff（裁定一）；UiCard shadow 复核。
- 验收：裁定一验收 ①–④ 全过；「间距与节奏」页素材表同步。

### A · admin 页面组装批次

- 范围：UsersPage 消费 `#toolbar/#bulk` 与 `.row/.stack`（原计划）；
  UiPageShell 原语（L2 + 滚动双模式）；users URL 状态化（裁定四）；
  settings 内滚范式落地（裁定五）；右栏平铺制审查（裁定三）。
- 验收：UsersPage 改造后功能零回归；URL 态三条验收全过；范式走查
  对照 `docs/分析图/frontend-规则.svg` ③ 层通过。

### B · 间距 lint

- 范围：lint 接入 check 链；规则口径 = 三级间距制 + 间距角色表 +
  容器查询类名白名单（`@container/content` / `@7xl/content`）。
- 验收：现有源码跑 lint 的存量清零或入豁免表；裸 margin 兄弟间距
  用例被拦截。

### C · 文档站「间距与节奏」页

- 范围：单刻度说明 + 三级间距制 + 表面三句 + 右栏平铺制 +
  shadcn 实测对照表（数据源：`docs/分析图/frontend-规则.svg`）。
- 验收：页面过 `check` 链与组件页标准；四范式图解入页。

## 5. 与既有机制的关系

- **§14 几何宪法**：裁定二 / 三随本档成文增补（「表面层级与页容器间距」
  小节）；裁定四 / 五的条款随 A 批次实施时再入 §14。
- **v3.12 视觉定标冻结值**：A0 增补「表面层级」冻结；neutral-200 边框
  定标不变（恰好兜住白底白卡的可见性）。
- **check:geometry**：不涉（几何档位不变）；B 阶段的间距 lint 是新增
  检查项，非几何断言扩展。
- **动效红线（12-09）与已判定不做清单**：均不涉。

## 6. 风险与回滚

- **A0**：走查不通过 → 令牌单行回滚（page 回灰即回到现状），无数据
  迁移。
- **裁定四 URL 化**：旧链接无参数 → `.catch` 回落默认值，天然兼容。
- **D1 CI**：首跑存量失败 → 以豁免表记录并立限期清理，不阻塞合入。
- 本档若被推翻：仅作废规划，已归档十张图为客观实测不受影响。
