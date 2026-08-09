# 不埋 analytics

网站不集成任何访问统计（Google Analytics / Plausible / Umami / Cloudflare Analytics 等）。

## Status

Accepted · 2026-08-09

## Considered Options

- **不埋**（零追踪）
- **Plausible / Umami**（轻量、GDPR 友好、SaaS 或自托管）
- **Google Analytics**（功能强，但脚本重、需 cookie banner）

## Decision

不埋。

## Consequences

- 失去访问数据 —— 无法量化"哪个 app 被点最多"、"访客从哪来"
- 零隐私顾虑：无需 cookie banner、无需隐私政策页（已在 ADR 中确认不做 privacy.html）
- 零脚本加载：首屏更快（暗色首页 + System font + 无 JS 追踪 = 极快）
- 未来如要加，**Plausible 一行 script** 即可升级，无需重新设计
