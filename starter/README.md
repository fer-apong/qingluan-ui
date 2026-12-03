# 新项目模板

Vite + Vue 3 + TypeScript + ui-standards。**只依赖发布资产，不引用规范站。**

## 起步

```bash
cd starter
npm install
npm run dev          # → http://127.0.0.1:5173
```

## 换主色

改规范仓库里的 `src/styles/theme.config.json`，回到仓库根跑：

```bash
node src/theme/build-theme.mjs
```

然后重新装依赖（git 依赖需要重新拉取）：

```bash
npm install ui-standards
```

> 更省事的做法是用 `file:` 协议在本地联调：
> `"ui-standards": "file:.."`，改完源码直接生效，不需要重装。

## 结构

```
starter/
├─ index.html          ← 含防闪烁脚本（head 内同步执行）
├─ src/
│  ├─ main.ts          引 ui-standards/styles + 挂载
│  ├─ App.vue          示例页：页头 / 标题区 / 卡片 / 浮层 / 标签页 / 长文
│  └─ env.d.ts
├─ vite.config.ts
└─ tsconfig.json
```

## 接入要点

| 事项 | 做法 | 为什么 |
|---|---|---|
| 样式引入 | 只 `import "ui-standards/styles"` | 顺序在 index.css 里固定，逐个 import 会乱 |
| 深浅色 | `<head>` 内同步脚本读 localStorage | 放到 body 末尾会让首屏先亮后暗 |
| 组件 | 从 `ui-standards` 具名导入 | 支持 tree-shaking |
| 布局 | 用 `.container` / `.grid-*` / token | 不要自建栅格，否则换主色时对不上 |
| 覆盖样式 | `@layer overrides { … }` | 不改规范文件也能稳定覆盖 |

## 不要做的事

- 不要在组件里写 `<style scoped>` —— 设计系统的类名必须可预测、可覆盖
- 不要自定义间距/字号 —— 只用 `--space-*` / `--fs-*`
- 不要给 `z-index` 写任意数值 —— 用 `--z-sticky` / `--z-overlay` / `--z-modal` / `--z-toast`
