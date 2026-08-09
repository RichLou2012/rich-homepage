/* ==========================================================================
   Rich's Homepage — main.js
   Vanilla JS. Handles: theme toggle, language toggle, app grid rendering,
   tab filtering, modal with URL sync.
   No dependencies.
   ========================================================================== */
(() => {
  "use strict";

  const STORAGE_THEME = "rh:theme";
  const STORAGE_LANG = "rh:lang";
  const DEFAULT_LANG = "zh";

  /* ---------- state ---------- */
  let state = {
    theme: localStorage.getItem(STORAGE_THEME) || "dark",
    lang: localStorage.getItem(STORAGE_LANG) || DEFAULT_LANG,
    apps: [],
    profile: null,
    i18n: null,
    activeTab: "all",
  };

  /* ---------- data loading ---------- */
  async function loadJSON(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`Failed to load ${url}: ${r.status}`);
    return r.json();
  }

  async function loadData() {
    const tasks = [loadJSON("content/i18n.json")];
    // profile + apps only needed on pages that use them
    if (document.querySelector("[data-needs-profile]")) tasks.push(loadJSON("content/profile.json"));
    if (document.querySelector("[data-needs-apps]")) tasks.push(loadJSON("content/apps.json"));
    const [i18n, profile, apps] = await Promise.all(tasks);
    state.i18n = i18n;
    state.profile = profile;
    state.apps = (apps || []).filter(a => a.status !== "archived");
  }

  /* ---------- i18n helpers ---------- */
  function t(key) {
    return (state.i18n && state.i18n[state.lang] && state.i18n[state.lang][key]) || key;
  }

  function applyI18n() {
    document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";
    document.querySelectorAll("[data-i18n]").forEach(el => {
      const key = el.getAttribute("data-i18n");
      // skip if element has data-i18n-keep (e.g. theme/lang toggle buttons keep their glyph)
      if (el.hasAttribute("data-i18n-keep")) {
        el.textContent = el.getAttribute("data-i18n-keep");
        return;
      }
      el.textContent = t(key);
    });
    // aria-label
    document.querySelectorAll("[data-i18n-aria]").forEach(el => {
      el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria")));
    });
    // title
    document.title = t("site_title");
    // OG meta for current lang (best-effort)
    const desc = document.querySelector('meta[name="description"]');
    if (desc && state.profile) {
      desc.setAttribute("content", state.profile.bio[state.lang]);
    }
    // hero/profile
    if (state.profile) {
      document.querySelectorAll("[data-profile-eyebrow]").forEach(el => el.textContent = t("hero_eyebrow"));
      document.querySelectorAll("[data-profile-name]").forEach(el => el.textContent = state.profile.name);
      document.querySelectorAll("[data-profile-tagline]").forEach(el => el.textContent = state.profile.tagline[state.lang]);
      document.querySelectorAll("[data-profile-bio]").forEach(el => el.textContent = state.profile.bio[state.lang]);
    }
    // toggles
    const themeBtn = document.getElementById("theme-toggle");
    if (themeBtn) {
      themeBtn.textContent = state.theme === "dark" ? t("theme_toggle") : (state.lang === "zh" ? "🌙" : "☀️");
    }
    const langBtn = document.getElementById("lang-toggle");
    if (langBtn) langBtn.textContent = t("lang_toggle");
  }

  /* ---------- theme ---------- */
  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
  }

  function toggleTheme() {
    state.theme = state.theme === "dark" ? "light" : "dark";
    localStorage.setItem(STORAGE_THEME, state.theme);
    applyTheme();
    applyI18n(); // refresh toggle glyph
  }

  /* ---------- language ---------- */
  function toggleLang() {
    state.lang = state.lang === "zh" ? "en" : "zh";
    localStorage.setItem(STORAGE_LANG, state.lang);
    applyI18n();
    renderApps(); // re-render to pick up localized fields
  }

  /* ---------- app grid ---------- */
  function renderApps() {
    const grid = document.querySelector("[data-app-grid]");
    if (!grid) return;
    const empty = document.querySelector("[data-app-empty]");
    const visible = state.apps.filter(a => state.activeTab === "all" || a.category === state.activeTab);
    grid.innerHTML = "";
    if (!visible.length) {
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;

    for (const app of visible) {
      const card = document.createElement("a");
      card.className = "app-card";
      card.href = `apps/${app.slug}.html`;
      card.setAttribute("data-app-slug", app.slug);

      const thumbSrc = app.thumb ? `apps/../${app.thumb}` : null;
      const thumb = thumbSrc
        ? `<div class="app-card-thumb"><img src="${thumbSrc}" alt="" loading="lazy" onerror="this.parentElement.textContent='${app.name_zh}'" /></div>`
        : `<div class="app-card-thumb">${app.name_zh}</div>`;

      card.innerHTML = `
        ${thumb}
        <h3 class="app-card-title">${app[`name_${state.lang}`]}</h3>
        <p class="app-card-desc">${app[`short_${state.lang}`]}</p>
        <div class="app-card-meta">
          <span class="badge badge-${app.status}">${app.status}</span>
          <span class="badge">${app.category}</span>
        </div>
      `;
      grid.appendChild(card);
    }
  }

  /* ---------- tabs ---------- */
  function bindTabs() {
    document.querySelectorAll("[data-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-tab]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        state.activeTab = btn.getAttribute("data-tab");
        renderApps();
      });
    });
  }

  /* ---------- toggles ---------- */
  function bindToggles() {
    const themeBtn = document.getElementById("theme-toggle");
    if (themeBtn) themeBtn.addEventListener("click", toggleTheme);
    const langBtn = document.getElementById("lang-toggle");
    if (langBtn) langBtn.addEventListener("click", toggleLang);
  }

  /* ---------- init ---------- */
  async function init() {
    applyTheme();
    try {
      await loadData();
    } catch (e) {
      console.error("数据加载失败", e);
    }
    applyI18n();
    bindToggles();
    bindTabs();
    renderApps();
  }

  // run when DOM ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
