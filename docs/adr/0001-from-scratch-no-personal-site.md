# 从零开始，不继承 personal-site 资产

虽然 `/Users/rich/Desktop/claude/personal-site/` 已有一个完整的 Netlify 个人主页（含 Decap CMS、博客、3 次 git commit），但其架构是**博客为主**的模板风格，与新需求（以 app 展示为核心、无博客）不匹配。我们选择从零构建 `rich-homepage`，不迁移 personal-site 的代码。

## Status

Accepted · 2026-08-09

## Considered Options

- **整体迁移 personal-site**（带 blog + admin + Decap CMS）
- **并行保留两份**
- **从零开始**，按当前需求重新设计

## Decision

从零开始。

## Consequences

- 短期：多花时间搭骨架（约 1–2 小时搭建基础结构）
- 长期：架构干净，无历史包袱（无未使用的 CMS、博客路由）
- personal-site 保留作为参考源（不删除），但**不作为依赖**
- 决策不可逆：开始写代码后，回头再决定"还是迁移 personal-site 吧"会显著浪费工作量
