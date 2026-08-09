# 无 Decap CMS，纯仓库编辑

内容管理完全在 Git 仓库内（Markdown + JSON 文件），不集成 Decap CMS 或任何 headless CMS。所有改动通过 `git push` 完成，Netlify 自动部署。

## Status

Accepted · 2026-08-09

## Considered Options

- **Decap CMS**（Git-based，与 Netlify 集成好，admin UI 友好）
- **Contentful / Sanity** 等 SaaS headless CMS
- **纯仓库编辑**（直接 commit Markdown）

## Decision

纯仓库编辑。

## Consequences

- 写文章 / 改 app 描述需要 `git push`（**非技术协作者不可用** —— 但本站只有 Rich 自己维护）
- 无 admin UI，无可视化编辑（**Netlify Deploy Preview** 提供每次 commit 的预览 URL 作为补偿）
- 未来如要给非技术协作者开放后台，需要重新评估（很可能直接降级到"管理员帮我 `git push`"）
- 零维护：CMS 版本升级、schema migration、权限管理都不会发生
