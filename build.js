#!/usr/bin/env node
/**
 * build.js —— 扫描 apps/*.md，解析 frontmatter，生成索引供前端读取。
 * 零第三方依赖。每次 Netlify 部署前运行：`node build.js`
 *
 * 输入：apps/*.md（每个文件 = 一个 app 的元数据 + 双语长描述）
 * 输出：
 *   - site/content/apps.json        —— 所有 app 的索引（前端首页 grid 用）
 *   - site/apps/<slug>.html         —— 每个 app 的可分享详情页
 *
 * 支持的 YAML 子集：
 *   key: value           （标量）
 *   key: [a, b, c]       （inline 数组）
 *   key:                 （数组键，下一行起 `- item`）
 *   key: |               （块字符串，下一行起缩进内容）
 *
 * 不支持嵌套对象。所有双语字段用 _zh / _en 后缀（扁平 schema）。
 */
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const APPS_DIR = path.join(ROOT, "apps");
const SITE_DIR = path.join(ROOT, "site");
const OUT_INDEX = path.join(SITE_DIR, "content", "apps.json");
const OUT_APPS_DIR = path.join(SITE_DIR, "apps");

/* ---------- frontmatter parser (flat only) ---------- */
function parseFrontmatter(raw) {
  const m = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: raw };
  return { data: parseFlat(m[1]), body: m[2] };
}

function parseFlat(src) {
  const lines = src.split("\n");
  const data = {};
  let arrayKey = null;       // 当前打开的数组 key
  let arrayIndent = -1;      // 数组声明行的缩进
  let blockKey = null;       // 当前打开的块字符串 key
  let blockIndent = -1;      // 块字符串声明行的缩进
  let blockBuf = [];

  const flushBlock = () => {
    if (blockKey !== null) {
      data[blockKey] = blockBuf.join("\n").replace(/\n+$/, "");
      blockKey = null;
      blockBuf = [];
    }
  };
  const closeArray = () => { arrayKey = null; arrayIndent = -1; };

  for (let raw of lines) {
    if (!raw.trim() || raw.trim().startsWith("#")) continue;
    const indent = raw.match(/^(\s*)/)[1].length;
    const trimmed = raw.slice(indent);

    // block scalar content line: 还在 block 中 + 缩进比 block key 大
    if (blockKey !== null && indent > blockIndent) {
      blockBuf.push(trimmed);
      continue;
    }

    // array item: `  - value`
    const aItem = trimmed.match(/^-\s+(.*)$/);
    if (aItem) {
      if (blockKey) flushBlock();
      if (arrayKey && indent > arrayIndent) {
        data[arrayKey].push(unquote(aItem[1].trim()));
        continue;
      }
      // 否则忽略（schema 不允许更深嵌套）
      continue;
    }

    // key: value
    const colon = trimmed.indexOf(":");
    if (colon === -1) continue;
    const key = trimmed.slice(0, colon).trim();
    const rest = trimmed.slice(colon + 1).trim();

    // 任何新 key 都会关闭 array 和 block
    if (blockKey) flushBlock();
    closeArray();

    if (rest === "") {
      // array key —— 等待后续 `- item`
      data[key] = [];
      arrayKey = key;
      arrayIndent = indent;
    } else if (rest === "|") {
      // block scalar —— 等待后续缩进行
      blockKey = key;
      blockIndent = indent;
      blockBuf = [];
    } else if (rest.startsWith("[") && rest.endsWith("]")) {
      // inline array
      const inner = rest.slice(1, -1);
      data[key] = inner.split(",").map(s => unquote(s.trim()));
    } else {
      data[key] = unquote(rest);
    }
  }
  flushBlock();
  return data;
}

function unquote(s) {
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  return s;
}

/* ---------- markdown helpers (very minimal) ---------- */
function renderMarkdown(md) {
  if (!md) return "";
  const lines = md.split("\n");
  let html = [];
  let inList = false;
  let para = [];

  const flushPara = () => {
    if (para.length) {
      const text = para.join(" ").trim();
      if (text) html.push(`<p>${inline(text)}</p>`);
      para = [];
    }
  };
  const flushList = () => {
    if (inList) { html.push("</ul>"); inList = false; }
  };

  for (const line of lines) {
    const t = line.trim();
    if (!t) { flushPara(); flushList(); continue; }
    if (t.startsWith("## ")) {
      flushPara(); flushList();
      html.push(`<h2>${inline(t.slice(3))}</h2>`);
    } else if (t.startsWith("- ")) {
      flushPara();
      if (!inList) { html.push("<ul>"); inList = true; }
      html.push(`<li>${inline(t.slice(2))}</li>`);
    } else {
      flushList();
      para.push(t);
    }
  }
  flushPara();
  flushList();
  return html.join("\n");
}

function inline(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
}

/* ---------- HTML template for detail page ---------- */
function renderAppDetail(app) {
  return `<!DOCTYPE html>
<html lang="zh-CN" data-theme="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${app.name_zh} · Rich 的主页</title>
  <meta name="description" content="${app.short_zh}" />
  <meta property="og:title" content="${app.name_zh}" />
  <meta property="og:description" content="${app.short_zh}" />
  <meta property="og:image" content="../${app.og}" />
  <meta property="og:type" content="website" />
  <link rel="icon" href="../assets/favicon.svg" type="image/svg+xml" />
  <link rel="stylesheet" href="../assets/style.css" />
</head>
<body>
  <nav class="nav">
    <div class="nav-inner">
      <a href="../index.html" class="brand">Rich</a>
      <div class="nav-links">
        <a href="../index.html" data-i18n="nav_home">首页</a>
        <a href="../now.html" data-i18n="nav_now">现在</a>
        <button class="theme-toggle" id="theme-toggle" aria-label="切换主题">🌙</button>
        <button class="lang-toggle" id="lang-toggle" aria-label="切换语言">EN</button>
      </div>
    </div>
  </nav>

  <main class="container detail">
    <a href="../index.html" class="back-link" data-i18n="back">← 返回首页</a>
    <h1>${app.name_zh}</h1>
    <p class="lead">${app.short_zh}</p>

    <div class="meta">
      <span class="badge badge-${app.status}">${app.status}</span>
      <span class="badge">${app.category}</span>
      ${(app.stack || []).map(s => `<span class="badge badge-stack">${s}</span>`).join(" ")}
      ${(app.platforms || []).map(p => `<span class="badge badge-platform">${p}</span>`).join(" ")}
    </div>

    ${app.demo ? `<p><a class="cta" href="${app.demo}" target="_blank" rel="noopener">试玩 Demo →</a></p>` : ""}
    ${app.repo ? `<p><a class="cta-secondary" href="${app.repo}" target="_blank" rel="noopener">查看源码</a></p>` : ""}

    <section class="long-description">
      ${renderMarkdown(app.long_zh)}
    </section>

    ${app.gallery && app.gallery.length ? `
    <section class="gallery">
      ${app.gallery.map(src => `<img src="../${src}" alt="${app.name_zh}" loading="lazy" />`).join("\n")}
    </section>` : ""}
  </main>

  <footer class="footer">
    <p>© 2026 Rich · 用 vibe coding 制作</p>
  </footer>

  <script src="../assets/main.js"></script>
</body>
</html>`;
}

/* ---------- main ---------- */
function build() {
  if (!fs.existsSync(APPS_DIR)) {
    console.error("找不到 apps 目录：" + APPS_DIR);
    process.exit(1);
  }

  const files = fs.readdirSync(APPS_DIR).filter(f => f.endsWith(".md"));
  const apps = [];

  for (const file of files) {
    const raw = fs.readFileSync(path.join(APPS_DIR, file), "utf8");
    const { data } = parseFrontmatter(raw);
    apps.push(data);
  }

  apps.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  fs.mkdirSync(path.dirname(OUT_INDEX), { recursive: true });
  fs.writeFileSync(OUT_INDEX, JSON.stringify(apps, null, 2) + "\n", "utf8");
  console.log(`✓ 索引：${OUT_INDEX}（${apps.length} 个 app）`);

  fs.mkdirSync(OUT_APPS_DIR, { recursive: true });
  for (const app of apps) {
    const html = renderAppDetail(app);
    const out = path.join(OUT_APPS_DIR, `${app.slug}.html`);
    fs.writeFileSync(out, html, "utf8");
  }
  console.log(`✓ 详情页：${apps.length} 个`);
}

build();
