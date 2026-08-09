# Rich's Homepage

个人主页 —— 展示我用 vibe coding 方式快速构建的应用。

纯静态站点，零运行时依赖。Netlify 部署。

## 技术栈

- **HTML + CSS + 原生 JS** —— 无构建工具，无框架
- **System font stack** —— 不引外部字体
- **Markdown + frontmatter** —— 每个 app 一个 `apps/<slug>.md`
- **Netlify** —— 自动部署

## 目录结构

```
.
├── apps/                       每个 app 一份 md
│   └── _example-tool.md        示例（占位，可删）
├── build.js                    扫描 apps/*.md → 生成索引 + 详情页
├── netlify.toml                Netlify 部署配置
├── site/                       发布目录（Netlify 发布这个）
│   ├── index.html              首页
│   ├── now.html                现在页
│   ├── 404.html                自定义 404
│   ├── apps/                   生成的 app 详情页
│   ├── assets/                 CSS / JS / favicon
│   └── content/                生成的数据 + 源 i18n
│       ├── apps.json           build.js 生成
│       ├── profile.json        个人信息
│       └── i18n.json           双语 UI 文案
├── AGENTS.md                   Agent 入口
├── CONTEXT.md                  领域词汇表
└── docs/
    ├── agents/                 Agent 技能配置
    └── adr/                    架构决策记录
```

## 本地开发

```bash
# 1. 安装（零依赖，但需要 Node）
node --version  # 需要 18+

# 2. 重新生成索引和详情页（修改 apps/*.md 后必跑）
node build.js

# 3. 本地预览
npx serve site
# 或
python3 -m http.server -d site 8000
```

打开 http://localhost:8000 或 http://localhost:3000（取决于 serve 输出）。

## 加一个新 app

1. 在 `apps/` 下新建 `<slug>.md`（slug 是 URL 友好的英文短名）
2. 参考 `apps/_example-tool.md` 填 12 个字段
3. 把图片放到 `apps/images/<slug>-xxx.png`
4. `node build.js` 重新生成索引和详情页
5. `git push`，Netlify 自动部署

## 部署

`main` 分支直推 → Netlify 自动跑 `node build.js` → 发布 `site/` 目录。

详见 [docs/adr/0001-from-scratch-no-personal-site.md](docs/adr/0001-from-scratch-no-personal-site.md) 起的 ADR 系列。

## License

MIT —— 见 [LICENSE](LICENSE)。
