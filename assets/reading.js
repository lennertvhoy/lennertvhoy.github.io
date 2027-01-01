/* Reading options for the notebook. All content is available without JavaScript. */
(() => {
  "use strict";
  const root = document.documentElement;
  const one = (q, n = document) => n.querySelector(q);
  const many = (q, n = document) => [...n.querySelectorAll(q)];
  const byId = (id) => document.getElementById(id);
  const levels = ["overview", "practical", "deep"];
  const lang = root.lang.split("-")[0];
  const labels = {
    nl: ["Overzicht", "Praktijk", "Verdieping", "Leesniveau"],
    fr: ["Aperçu", "Pratique", "En détail", "Niveau de lecture"],
  }[lang] || ["Overview", "Practical", "Deep Dive", "Reading depth"];
  const make = (tag, cls, name) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (name) el.textContent = name;
    return el;
  };
  const bar = make("nav", "ov-bar");
  bar.setAttribute("aria-label", labels[3]);
  const brand = make("span", "ov-brand", labels[3]);
  bar.append(brand);
  const items = levels.map((level, i) => {
    const b = make("button", "ov-option", labels[i]);
    b.type = "button";
    b.dataset.mode = level;
    b.setAttribute("aria-pressed", "false");
    bar.append(b);
    return b;
  });
  const article = one("article.md-content__inner");
  const host =
    article || one("main.wrap") || one("body > .page") || one("body > main");
  if (!host) return;
  let mode = "overview";
  const rank = (level) => levels.indexOf(level);
  const groups = many("[data-ov-level]").map((first) => {
    const {
      readingPart: number,
      ovTitle: label,
      ovLevel: level,
    } = first.dataset;
    const nodes = many('[data-reading-part="' + number + '"]');
    const btn = make("button", "ov-fold", label);
    btn.type = "button";
    btn.dataset.part = number;
    const sign = make("span", "ov-sign");
    sign.setAttribute("aria-hidden", "true");
    btn.prepend(sign);
    btn.setAttribute(
      "aria-controls",
      nodes
        .map((el, i) => {
          if (!el.id) el.id = "ov-block-" + number + "-" + i;
          return el.id;
        })
        .join(" "),
    );
    const group = { level, nodes, btn, open: false };
    btn.addEventListener("click", () => {
      group.open = !group.open;
      paint(group);
      refresh();
      const t = fragment(location.hash);
      if (
        !group.open &&
        t &&
        (group.nodes.some((n) => n.contains(t)) ||
          (["labs", "tools", "knowledge"].includes(t.id) && t.contains(first)))
      ) {
        const u = new URL(location.href);
        u.hash = "";
        history.replaceState(history.state, "", u);
      }
    });
    (first.matches("span") ? first.parentElement : first).before(btn);
    return group;
  });
  host.prepend(bar);
  const readTime = byId("read-time");
  const estimate = make("span", "ov-time");
  if (readTime) readTime.after(estimate);
  function paint(g) {
    const exposed = rank(mode) >= rank(g.level);
    const expanded = exposed || g.open;
    g.btn.hidden = exposed;
    g.btn.setAttribute("aria-expanded", String(expanded));
    g.nodes.forEach((n) => {
      n.toggleAttribute("data-ov-folded", !expanded);
      if (n.classList.contains("ov-material")) n.inert = !expanded;
      if (!expanded) {
        const media = n.matches("audio,video") ? [n] : many("audio,video", n);
        media.forEach((m) => {
          if (!m.paused) m.pause();
        });
      }
    });
  }
  const hiddenSections = many(
    'nav.contents ol a[href^="#"],nav.hb-toc ol a[href^="#"]',
  );
  let queued = false;
  function locationMarker() {
    if (queued || !hiddenSections.length) return;
    queued = true;
    // The original scroll trackers considered display:none sections to be at the top.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        queued = false;
        let active;
        for (const a of hiddenSections) {
          const el = fragment(a.hash);
          if (
            el &&
            el.getClientRects().length &&
            el.getBoundingClientRect().top <= innerHeight * 0.33
          )
            active = a;
        }
        if (scrollY + innerHeight >= root.scrollHeight - 3)
          active = hiddenSections.at(-1);
        for (const a of hiddenSections) {
          if (a === active) a.setAttribute("aria-current", "location");
          else a.removeAttribute("aria-current");
        }
      }),
    );
  }
  window.addEventListener("scroll", locationMarker, { passive: true });
  window.addEventListener("resize", locationMarker);
  window.addEventListener("load", locationMarker);
  function refresh(estimateTime = false) {
    if (readTime && estimateTime) {
      const words = one("article.prose").innerText.trim().split(/\s+/).length;
      estimate.textContent = Math.max(1, Math.round(words / 230)) + " min read";
    }
    window.dispatchEvent(new Event("resize"));
  }
  function choose(level, save = false) {
    mode = levels.includes(level) ? level : "overview";
    root.dataset.ovMode = mode;
    const native =
      byId("depth-choice") || one('[data-depth-choice="' + mode + '"]');
    if (native) {
      if (native.localName === "select") native.value = mode;
      else native.checked = true;
      // Match the original widgets without changing the saved preference on other sites.
      root.dataset.depth = mode;
    }
    if (save)
      try {
        sessionStorage.setItem("lvh-reading-mode", mode);
      } catch {}
    items.forEach((b, i) =>
      b.setAttribute("aria-pressed", String(levels[i] === mode)),
    );
    groups.forEach((g) => {
      g.open = false;
      paint(g);
    });
    if (save) {
      const u = new URL(location.href);
      u.searchParams.set("depth", mode);
      const t = fragment(u.hash);
      if (t && !t.getClientRects().length) u.hash = "";
      history.replaceState(history.state, "", u);
    }
    refresh(true);
  }
  function fragment(hash) {
    try {
      return hash && byId(decodeURIComponent(hash.slice(1)));
    } catch {
      return null;
    }
  }
  function reveal(hash, scroll) {
    const target = fragment(hash === "#catalog" ? "#tools" : hash);
    if (!target) return;
    const depth = target.closest("[data-depth-min]")?.dataset.depthMin;
    if (depth && rank(depth) > rank(mode)) choose(depth);
    const index = ["tools", "labs", "knowledge"].includes(target.id);
    let changed = false;
    for (const g of groups) {
      if (g.btn.hidden || g.open) continue;
      if (
        g.nodes.some((n) => n.contains(target) || (index && target.contains(n)))
      ) {
        g.open = true;
        paint(g);
        changed = true;
      }
    }
    for (let p = target; p; p = p.parentElement) {
      if (p.tagName === "DETAILS" && !p.open) {
        p.open = true;
        changed = true;
      }
    }
    if (changed) refresh();
    if (scroll && (changed || target.closest("[data-reading-part]") || index)) {
      requestAnimationFrame(() =>
        target.scrollIntoView({ block: "start", behavior: "instant" }),
      );
    }
  }
  function restore(scroll = true) {
    let preference;
    try {
      preference = sessionStorage.getItem("lvh-reading-mode");
    } catch {}
    choose(
      new URL(location.href).searchParams.get("depth") ||
        preference ||
        root.dataset.depth ||
        "overview",
    );
    reveal(
      location.hash ||
        (new URL(location.href).searchParams.has("category") ? "#tools" : ""),
      scroll,
    );
  }
  items.forEach((b) => (b.onclick = () => choose(b.dataset.mode, true)));
  const shortPath = (p) => p.replace(/index\.html$/, "");
  document.addEventListener(
    "click",
    (e) => {
      const a = e.target.closest("a[href]");
      if (
        !a ||
        e.defaultPrevented ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.shiftKey ||
        a.target === "_blank" ||
        a.hasAttribute("download")
      )
        return;
      if (
        a.origin === location.origin &&
        shortPath(a.pathname) === shortPath(location.pathname) &&
        a.hash
      ) {
        reveal(a.hash, false);
        if (
          a.search !== location.search &&
          !a.search &&
          a.href !== location.href
        ) {
          e.preventDefault();
          if (a.hash !== location.hash) location.hash = a.hash;
          else fragment(a.hash)?.scrollIntoView();
        }
      }
    },
    true,
  );
  window.addEventListener("hashchange", () => {
    reveal(location.hash, true);
  });
  window.addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    reveal(location.hash, false);
    refresh();
  });
  // Expanding a reference to a heading should not change depth in other tabs.
  window.addEventListener("storage", (e) => {
    if (e.key === "lvh-depth" && byId("depth-choice")) {
      root.dataset.depth = mode;
      byId("depth-choice").value = mode;
    }
  });
  let moved = false;
  for (const type of ["pointerdown", "wheel", "touchstart", "keydown"]) {
    window.addEventListener(
      type,
      () => {
        moved = true;
      },
      { passive: true, once: true },
    );
  }
  window.addEventListener(
    "load",
    () => {
      if (!moved) reveal(location.hash, true);
    },
    { once: true },
  );
  root.classList.add("ov-ready");
  restore();
})();
