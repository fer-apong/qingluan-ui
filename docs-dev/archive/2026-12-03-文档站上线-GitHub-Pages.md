# 存档 · 2026-12-03 · 文档站上线 GitHub Pages

> **本文冻结，不再修改。**
> 它记录这一轮对话的结论与否决项。后续涉及同一主题的决定先读这里，
> 避免重新提出已经被否掉的方案。
>
> 现行做法见 `DEVELOPMENT.md`；变更记录见 `docs-dev/CHANGELOG-DEV.md`。

---

## 决定了什么

- **文档站部署到 GitHub Pages**：仓库地址
  `https://fer-apong.github.io/qingluan-ui/`（项目页子路径，无自定义域名）。
  部署由 `.github/workflows/deploy-docs.yml` 承担：推 main 即构建部署，
  也支持 Actions 页手动触发（workflow_dispatch）。
- workflow 里 `DOCS_BASE=/qingluan-ui/` 重建（DEPLOY.md 第三节同一条
  机制），并在产物根补一个 meta 跳转页——`/ → docs/index.html` 对齐
  nginx.conf 里的 302，静态托管上没有服务器重定向的对应物。
- 首次启用要在仓库 Settings → Pages → Source 选「GitHub Actions」，
  然后手动跑一次 workflow（一次性网页操作，维护者做）。
- 国内入口**暂不做**：Gitee Pages 需实名 + 人工审核且近年对新仓库基本
  停摆；国内云 OSS+CDN 需要备案域名。两样条件都不具备，先单入口。
- 版本 **3.9.2**（patch）：部署基建 + README 补线上地址，无功能变更。

## 为什么

- 双入口各取所长是理想形态，但国内入口的两个候选都被现实卡住
  （Gitee Pages 停摆 / 无备案域名），GitHub Pages 是当下唯一零成本、
  零门槛、推送即部署的路径。国内可达性波动是已知代价，接受。
- 子路径构建本地实测通过（产物 `src="/qingluan-ui/assets/…"` 与
  DEPLOY.md 的期望一致）；Git Bash 下的 MSYS 路径转换坑只在本地，
  workflow 跑在 Linux 上不受影响。
- 双语是同页切换，一份部署服务两种语言，不存在分站与部署翻倍问题。

## 否掉了哪些选项

| 选项 | 否掉的理由 |
|---|---|
| Gitee Pages 当国内入口 | 实名 + 人工审核，近年对新仓库基本停摆，不能当默认路径；条件放宽后可随时补 |
| 国内云 OSS+CDN | 需要备案域名，维护者暂无；体验最佳，条件具备时翻案 |
| Cloudflare Pages | 可用但多一个第三方账号与接线；先单入口，需要时再加 |
| 单独的 docs 仓库做 Pages | 多一个仓库多一份同步；qingluan-ui 仓库自带 Pages 能力，workflow 直读构建产物 |
| 部署 dist-docs/docs 子目录 | assets 引用以站点根为基准（/qingluan-ui/assets/…），必须整树上传；根跳转用补的 meta 页解决 |

## 仍未落地

- 国内入口（Gitee Pages 能开 / 备案域名到位时翻案）
- README 的「在线阅读」地址依赖 Pages 首次部署成功后人工点开确认
- 首次启用 Pages 的网页操作（Source 选 GitHub Actions + 手动跑一次）

## 版本

3.9.1 → **3.9.2**（patch）：部署基建与文档地址，无功能变更。
