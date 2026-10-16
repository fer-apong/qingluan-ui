# UI Design Standards

两套 UI 规范并存于此仓库：

| 目录 | 内容 | 状态 |
|---|---|---|
| `general/` | **通用 UI 规范**——从真实项目泛化而来，跨项目复用。规范页 + 可引用资产 + 主色生成器。 | **现行版本，新项目从这里开始** |
| `design/` | 泛化前的项目版本（北京多良），保留作历史参考与决策记录（参考站实测、字体选型、副色策略试验）。 | 存档，不再维护 |

## 快速开始

```bash
node general/serve.cjs
# → http://127.0.0.1:5189/  （根地址会跳到 general/index.html）
```

- 通用规范怎么用：见 [`general/README.md`](general/README.md)
- 全部规则速查：见 `general/index.html` 的「核心决策速查」
- 换主色：改 `general/theme.config.json`，跑 `node general/build-theme.mjs`

## 仓库结构

```
general/                 通用 UI 规范（现行）
  ├─ *.html              9 个规范页（总览 / 颜色 / 布局 / 字体 / 表面 / 主题 / 表单 / 图片 / 图标）
  ├─ base.css            基础层（每个页面都要引，排最前）
  ├─ tokens.css          设计令牌（手工维护）+ 引入 tokens.generated.css
  ├─ tokens.generated.css 主色阶（生成器输出，勿手改）
  ├─ layout.css          容器 / 栅格 / 断点 / 节奏
  ├─ components.css      表单与交互组件样式
  ├─ fonts.css           中文思源黑体 101 分包
  ├─ fonts-latin.css     英文 Geist
  ├─ icons.svg           图标 sprite（41 个）
  ├─ theme.config.json   主色配置（换项目改这里）
  ├─ build-theme.mjs     色阶生成器 + 校验
  ├─ config-spec.md      后台配置规格
  └─ serve.cjs           本地预览服务器（5189 端口）

design/                  项目版本（存档）
assets/fonts/            字体文件（两套规范共用）
```

## 维护约定

- `general/` 与 `design/` 的资产结构一致；同步修改时以 `general/` 为准。
- 文档与生成结果不一致时，以生成器输出为准，并同步修正文档。
- 只改 `theme.config.json` 换主色；不要手工编辑 `tokens.generated.css`。
