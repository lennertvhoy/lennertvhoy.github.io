(function () {
  "use strict";

  var THEME_KEY = "lvh-theme";
  var root = document.documentElement;
  var themeToggle = document.getElementById("theme-toggle");
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll(".filter-btn"));
  var projectCards = Array.prototype.slice.call(document.querySelectorAll("#project-grid .project-card"));
  var catalogSearch = document.getElementById("catalog-search");
  var catalogEmpty = document.getElementById("catalog-empty");
  var filterStatus = document.getElementById("filter-status");
  var totalCount = projectCards.length;
  var activeCategory = "all";
  var VALID_CATEGORIES = ["all", "ai-workflows", "linux-local-ai", "teaching"];
  var CATEGORY_ALIASES = {
    "active": "all",
    "ai": "ai-workflows",
    "ai-state": "ai-workflows",
    "linux": "linux-local-ai",
    "linux-systems": "linux-local-ai",
    "teaching-docs": "teaching"
  };

  /* ---------------- Theme ---------------- */

  function getActiveTheme() {
    return root.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function applyTheme(theme, persist) {
    root.setAttribute("data-theme", theme);
    if (themeToggle) {
      var isLight = theme === "light";
      var label = themeToggle.querySelector(".theme-label");
      themeToggle.setAttribute("aria-pressed", String(isLight));
      themeToggle.setAttribute("aria-label", "Light theme");
      if (label) {
        label.textContent = isLight ? "Dark" : "Light";
      }
    }
    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch (e) {
        // Ignore storage errors under strict privacy modes.
      }
    }
  }

  applyTheme(getActiveTheme(), false);

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var next = getActiveTheme() === "light" ? "dark" : "light";
      applyTheme(next, true);
    });
  }

  /* ---------------- Reading Depth (Overview | Practical | Deep Dive) ---------------- */

  var DEPTH_KEY = "lvh-depth";
  var DEPTH_ORDER = ["overview", "practical", "deep"];
  var DEPTH_RANK = { overview: 0, practical: 1, deep: 2 };
  var DEPTH_STATUS_COPY = {
    overview: "Overview mode: plain-English starting points, spoken audio tour, and browser labs with no install.",
    practical: "Practical mode: copy-paste prompt templates, 19-entry symptom diagnostics, classroom exercises, and extra workflow links across cards.",
    deep: "Deep Dive mode: local GPU isolation, correlated-verifier analysis, zero-dependency Model Context Protocol (MCP), parallel Git quarantine, and all architecture cross-links."
  };
  var depthStatusEl = document.getElementById("depth-status");

  function getActiveDepth() {
    var d = root.getAttribute("data-depth") || "overview";
    return Object.prototype.hasOwnProperty.call(DEPTH_RANK, d) ? d : "overview";
  }

  function syncDepthUrl(depth) {
    try {
      var u = new URL(window.location.href);
      if (depth === "overview") {
        u.searchParams.delete("depth");
      } else {
        u.searchParams.set("depth", depth);
      }
      window.history.replaceState(null, "", u.toString());
    } catch (e) {
      // Ignore history API errors on restricted origins.
    }
  }

  function applyDepth(next, persist) {
    if (!Object.prototype.hasOwnProperty.call(DEPTH_RANK, next)) {
      return;
    }
    root.setAttribute("data-depth", next);
    Array.prototype.slice.call(document.querySelectorAll('.depth-opt[data-depth-choice]')).forEach(function (btn) {
      var isActive = btn.getAttribute("data-depth-choice") === next;
      btn.setAttribute("aria-checked", isActive ? "true" : "false");
      btn.setAttribute("tabindex", isActive ? "0" : "-1");
    });
    if (depthStatusEl && DEPTH_STATUS_COPY[next]) {
      depthStatusEl.textContent = DEPTH_STATUS_COPY[next];
    }
    if (persist) {
      try {
        localStorage.setItem(DEPTH_KEY, next);
      } catch (e) {
        // Ignore storage errors under strict privacy modes.
      }
      syncDepthUrl(next);
    }
  }

  Array.prototype.slice.call(document.querySelectorAll('[role="radiogroup"][aria-label="Reading depth"]')).forEach(function (group) {
    var radios = Array.prototype.slice.call(group.querySelectorAll('.depth-opt[data-depth-choice]'));
    radios.forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyDepth(btn.getAttribute("data-depth-choice"), true);
      });
      btn.addEventListener("keydown", function (ev) {
        var idx = DEPTH_ORDER.indexOf(btn.getAttribute("data-depth-choice"));
        var nextIdx = -1;
        if (ev.key === "ArrowRight" || ev.key === "ArrowDown") {
          nextIdx = (idx + 1) % DEPTH_ORDER.length;
        } else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") {
          nextIdx = (idx + DEPTH_ORDER.length - 1) % DEPTH_ORDER.length;
        } else if (ev.key === "Home") {
          nextIdx = 0;
        } else if (ev.key === "End") {
          nextIdx = DEPTH_ORDER.length - 1;
        }
        if (nextIdx >= 0) {
          ev.preventDefault();
          applyDepth(DEPTH_ORDER[nextIdx], true);
          if (radios[nextIdx]) {
            radios[nextIdx].focus();
          }
        }
      });
    });
  });

  applyDepth(getActiveDepth(), false);

  window.addEventListener("storage", function (ev) {
    if (ev.key === THEME_KEY && (ev.newValue === "dark" || ev.newValue === "light")) {
      applyTheme(ev.newValue, false);
    } else if (ev.key === DEPTH_KEY && ev.newValue && Object.prototype.hasOwnProperty.call(DEPTH_RANK, ev.newValue)) {
      applyDepth(ev.newValue, false);
    }
  });

  /* ---------------- Mobile Nav Overflow Cue ---------------- */

  var mobileNav = document.querySelector(".mobile-nav");
  var mobileNavInner = mobileNav ? mobileNav.querySelector(".mobile-nav-inner") : null;

  function syncMobileNavOverflow() {
    if (!mobileNav || !mobileNavInner) {
      return;
    }
    var hasMoreRight = mobileNavInner.scrollWidth - mobileNavInner.clientWidth - mobileNavInner.scrollLeft > 2;
    mobileNav.classList.toggle("has-overflow-right", hasMoreRight);
  }

  if (mobileNav && mobileNavInner) {
    mobileNavInner.addEventListener("scroll", syncMobileNavOverflow, { passive: true });
    window.addEventListener("resize", syncMobileNavOverflow);
    syncMobileNavOverflow();
  }

  /* ---------------- Tools Filter + Search ---------------- */

  function normalizeCategorySlug(raw) {
    if (!raw) {
      return null;
    }
    var slug = String(raw).toLowerCase().trim();
    if (CATEGORY_ALIASES[slug]) {
      slug = CATEGORY_ALIASES[slug];
    }
    return VALID_CATEGORIES.indexOf(slug) !== -1 ? slug : null;
  }

  function applyCatalogFilters() {
    var query = catalogSearch ? catalogSearch.value.toLowerCase().trim() : "";
    var tokens = query ? query.split(/\s+/).filter(Boolean) : [];
    var visibleCount = 0;
    var countsByCat = {
      all: 0,
      "ai-workflows": 0,
      "linux-local-ai": 0,
      teaching: 0
    };

    projectCards.forEach(function (card) {
      var categories = (card.getAttribute("data-categories") || "").split(/\s+/).filter(Boolean);
      var catMatch = activeCategory === "all" || categories.indexOf(activeCategory) !== -1;
      var textMatch = true;

      if (tokens.length > 0) {
        var hay = (card.textContent + " " + (card.getAttribute("data-tags") || "")).toLowerCase();
        textMatch = tokens.every(function (tok) {
          return hay.indexOf(tok) !== -1;
        });
      }

      if (textMatch) {
        countsByCat.all += 1;
        categories.forEach(function (cat) {
          if (Object.prototype.hasOwnProperty.call(countsByCat, cat)) {
            countsByCat[cat] += 1;
          }
        });
      }

      var show = catMatch && textMatch;
      card.hidden = !show;
      if (show) {
        visibleCount += 1;
      }
    });

    filterButtons.forEach(function (btn) {
      var cat = btn.getAttribute("data-filter");
      var countEl = btn.querySelector(".filter-count");
      if (countEl && Object.prototype.hasOwnProperty.call(countsByCat, cat)) {
        countEl.textContent = String(countsByCat[cat]);
      }
    });

    if (filterStatus) {
      filterStatus.textContent = "Showing " + visibleCount + " of " + totalCount + " tools";
    }
    if (catalogEmpty) {
      catalogEmpty.hidden = visibleCount !== 0;
    }
  }

  function setActiveCategory(category) {
    activeCategory = normalizeCategorySlug(category) || "all";
    filterButtons.forEach(function (btn) {
      var isActive = btn.getAttribute("data-filter") === activeCategory;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
    applyCatalogFilters();
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setActiveCategory(btn.getAttribute("data-filter"));
    });
  });

  if (catalogSearch) {
    catalogSearch.addEventListener("input", applyCatalogFilters);
  }

  var catalogReset = document.getElementById("catalog-reset");
  if (catalogReset) {
    catalogReset.addEventListener("click", function () {
      if (catalogSearch) {
        catalogSearch.value = "";
      }
      var allBtn = document.querySelector('.filter-btn[data-filter="all"]');
      if (allBtn) {
        allBtn.click();
      } else {
        setActiveCategory("all");
      }
      if (catalogSearch) {
        catalogSearch.focus();
      }
    });
  }

  // Support old #catalog bookmarks by scrolling to #tools
  if (window.location.hash === "#catalog") {
    var toolsEl = document.getElementById("tools");
    if (toolsEl) {
      toolsEl.scrollIntoView();
    }
  }

  // Apply URL ?category= if supplied
  try {
    var params = new URLSearchParams(window.location.search);
    var initCat = normalizeCategorySlug(params.get("category"));
    if (initCat) {
      setActiveCategory(initCat);
    } else {
      applyCatalogFilters();
    }
  } catch (e) {
    applyCatalogFilters();
  }

  /* ---------------- Command Palette (Dynamic from public-index.json + fallback) ---------------- */

  var cmdkDialog = document.getElementById("cmdk-dialog");
  var cmdkInput = document.getElementById("cmdk-input");
  var cmdkList = document.getElementById("cmdk-list");
  var cmdkEmpty = document.getElementById("cmdk-empty");
  var cmdkCount = document.getElementById("cmdk-count");
  var cmdkTrigger = document.getElementById("cmdk-trigger");
  var heroSearchTrigger = document.getElementById("hero-search-trigger");
  var cmdkClose = document.getElementById("cmdk-close");
  var cmdkKbd = document.getElementById("cmdk-kbd");
  var heroCmdkKbd = document.getElementById("hero-cmdk-kbd");
  var symptomChips = Array.prototype.slice.call(document.querySelectorAll("[data-symptom-query]"));

  var isMac = Boolean(
    (navigator.userAgentData && /mac/i.test(navigator.userAgentData.platform || "")) ||
    (navigator.platform && /mac/i.test(navigator.platform))
  );
  var shortcutLabel = isMac ? "⌘K" : "Ctrl+K";
  if (cmdkKbd) {
    cmdkKbd.textContent = shortcutLabel;
  }
  if (heroCmdkKbd) {
    heroCmdkKbd.textContent = shortcutLabel;
  }

  var FALLBACK_ITEMS = [
    {
      kind: "Essay",
      title: "What can StatePort do that a folder can’t?",
      subtitle: "StatePort runs study and project apps on your computer. A student mixes up the €12 saving and the €68 price of an €80 jacket. A new tutor can use that wrong answer five years later. Can a saved lesson also tell you whether a paid request went through? Try the lesson without installing anything.",
      url: "stateport-recovery/index.html",
      keywords: "stateport studystate projectstate lesson recover offline backup study app permissions quine self-hosting rebuild verification score discount wrong answer export memory rust"
    },
    {
      kind: "Essay",
      title: "How to test a StatePort replacement",
      subtitle: "StatePort runs apps on your computer. Check memory use, recover a lesson and see how a failed test disappeared from the score.",
      url: "stateport-recovery/tests.html",
      keywords: "stateport testing memory windows wsl2 python rust go sqlite quine self-hosting permissions agent governance outbox recovery study experiment upgrade"
    },
    {
      kind: "Symptom",
      title: "Rules vanish mid-session",
      subtitle: "Move key rules from prompt text into deterministic git or agent hooks.",
      url: "https://lennertvhoy.github.io/Lenny_Guides/prompts/agent-failure-modes/",
      keywords: "rules vanish agent forgets instructions ignored hooks compaction"
    },
    {
      kind: "Symptom",
      title: "Tests green, bug shipped",
      subtitle: "Tests written by the same model share its blind spots. Inject one deliberate bug to verify.",
      url: "https://lennertvhoy.github.io/Lenny_Guides/interactive/mutation-testing-lab/",
      keywords: "tests green bug shipped mock correlated verifier mutation"
    },
    {
      kind: "Symptom",
      title: "Quota vanishing fast",
      subtitle: "Long chats resend full history every turn. Checkpoint state to a file and start fresh.",
      url: "https://lennertvhoy.github.io/Lenny_Guides/interactive/context-burn-simulator/",
      keywords: "quota tokens context burn 5h window subagent cost"
    },
    {
      kind: "Guide",
      title: "Governing AI Agents (10 Chapters + 38 Prompts + PDF)",
      subtitle: "Plain-English guide to shared plain-file memory, independent checks, six real limits, 38 curated copy-paste prompt templates, and 4 chained prompt workflows.",
      url: "https://lennertvhoy.github.io/governing-ai-agents/",
      keywords: "governing ai agents guide pdf memory verification limits checklist prompts 38 prompt templates scenario templates copy-paste chained prompts prompt workflows recipes worktree blueprint forge virtual desktop layer 9 execution shapes multi-agent patterns 5 patterns"
    },
    {
      kind: "Guide",
      title: "An Autonomous, Tor-Routed AI Agent on a Consumer GPU",
      subtitle: "15-minute deep dive on running a local coding agent inside a Tor-only VM on a 16 GB AMD GPU.",
      url: "https://lennertvhoy.github.io/field-notes/tor-routed-agent/",
      keywords: "tor local ai gpu field notes security audit"
    },
    {
      kind: "Guide",
      title: "Symptom-First Diagnostic Index",
      subtitle: "Match an observable agent, test, or Linux failure directly to the first concrete check.",
      url: "https://lennertvhoy.github.io/Lenny_Guides/diagnostics/",
      keywords: "diagnostics troubleshooting symptom index broken"
    },
    {
      kind: "Lab",
      title: "Would Your Tests Catch This? (Mutation Testing Lab)",
      subtitle: "Inject real bugs into a CSV exporter and watch which assertions actually catch them.",
      url: "https://lennertvhoy.github.io/Lenny_Guides/interactive/mutation-testing-lab/",
      keywords: "mutation testing lab csv exporter assertions bugs"
    },
    {
      kind: "Lab",
      title: "Context-Burn & Token-Cost Simulator",
      subtitle: "Simulate quadratic chat token growth, 120-turn resets, and parallel worker quota spikes.",
      url: "https://lennertvhoy.github.io/Lenny_Guides/interactive/context-burn-simulator/",
      keywords: "context burn simulator tokens quota cost"
    },
    {
      kind: "Lab",
      title: "Spaced-Repetition Memory Decay Visualizer (FSRS-5)",
      subtitle: "Compare cramming vs spaced repetition over 365 days using the FSRS-5 memory model.",
      url: "https://lennertvhoy.github.io/Lenny_Guides/interactive/fsrs-readiness-visualizer/",
      keywords: "fsrs spaced repetition cramming study memory decay"
    },
    {
      kind: "Lab",
      title: "3D Aim Curve A/B Benchmark (Wayland Raw Accel)",
      subtitle: "Compare linear sensitivity vs a custom speed curve on identical 3D tracking paths.",
      url: "https://lennertvhoy.github.io/wayland-raw-accel/",
      keywords: "wayland mouse accel 3d aim benchmark sensitivity evdev uinput"
    }
  ];

  var LENNY_GUIDES_BASE = "https://lennertvhoy.github.io/Lenny_Guides/";
  var LENNY_GUIDES_INDEX_URL = "https://lennertvhoy.github.io/Lenny_Guides/search/search_index.json";
  var CURATED_TIER_BONUS = 1000;
  var DUTCH_QUERY_RE = /\b(nl|nederlands|dutch|gids|gidsen|probleem|diagnosticeren|bewust|delegeren|veiligheidsgrenzen|veiligheid|studenten|studentenopstelling|opstelling|gespreid|herhalen|interactieve|oefeningen|fouten|uitgelichte|onderdelen|werkwijze|stappenplan|handleiding|uitleg|waarom|wanneer|hoeveel|zonder|tussen|omdat|samenvatting|bijhouden|controle|afspraken|zelfstandig)\b/i;

  var curatedItems = FALLBACK_ITEMS.slice();
  var curatedPageUrls = Object.create(null);
  var federatedItems = [];
  var federatedState = "idle";
  var filteredItems = [];
  var activeIdx = 0;
  var cmdkReturnFocus = null;

  function normalizePageUrl(url) {
    if (!url) {
      return "";
    }
    return String(url).split("#")[0].replace(/\/+$/, "").toLowerCase();
  }

  function rebuildCuratedPageUrls(items) {
    var map = Object.create(null);
    items.forEach(function (item) {
      var norm = normalizePageUrl(item.url);
      if (norm) {
        map[norm] = true;
      }
    });
    curatedPageUrls = map;
  }

  function stripHtml(raw) {
    if (!raw) {
      return "";
    }
    return String(raw)
      .replace(/<[^>]+>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, "\"")
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function truncateText(text, maxLen) {
    if (!text || text.length <= maxLen) {
      return text || "";
    }
    return text.slice(0, maxLen - 1).replace(/\s+$/, "") + "…";
  }

  function isDutchQuery(q) {
    return Boolean(q && DUTCH_QUERY_RE.test(q));
  }

  rebuildCuratedPageUrls(curatedItems);

  function loadIndexItems() {
    if (typeof window.fetch !== "function") {
      return;
    }
    window.fetch("public-index.json")
      .then(function (resp) {
        if (!resp.ok) {
          throw new Error("HTTP " + resp.status);
        }
        return resp.json();
      })
      .then(function (data) {
        var built = [];
        var seen = Object.create(null);

        function pushItem(item) {
          var key = (item.kind + "|" + item.title + "|" + item.url).toLowerCase();
          if (seen[key]) {
            return;
          }
          seen[key] = true;
          built.push(item);
        }

        if (Array.isArray(data.diagnostics)) {
          data.diagnostics.forEach(function (d) {
            pushItem({
              kind: "Symptom",
              title: d.symptom,
              subtitle: d.first_test || d.cause || "",
              url: d.source_url || d.lab_url || "https://lennertvhoy.github.io/Lenny_Guides/diagnostics/",
              keywords: [d.symptom, d.cause, d.first_test].concat(d.aliases || []).join(" ")
            });
          });
        }

        if (Array.isArray(data.interactive_labs)) {
          data.interactive_labs.forEach(function (lab) {
            pushItem({
              kind: "Lab",
              title: lab.title,
              subtitle: lab.summary || "",
              url: lab.url,
              keywords: [lab.title, lab.category, lab.summary].join(" ")
            });
          });
        }

        if (data.ai_agents_guide && data.ai_agents_guide.url) {
          pushItem({
            kind: "Guide",
            title: data.ai_agents_guide.title,
            subtitle: data.ai_agents_guide.summary || "",
            url: data.ai_agents_guide.url,
            keywords: "governing ai agents guide pdf chapters memory verification limits prompts 38 prompt templates scenario templates copy-paste chained prompts prompt workflows recipes worktree blueprint forge virtual desktop layer 9 execution shapes multi-agent patterns 5 patterns"
          });
        }

        if (Array.isArray(data.essays)) {
          data.essays.forEach(function (essay) {
            pushItem({
              kind: "Essay",
              title: essay.title,
              subtitle: essay.summary,
              // A local Firefox preview can read the index but opens a directory URL as a file listing.
              url: essay.url.replace("https://lennertvhoy.github.io/", "").replace(/\/$/, "/index.html"),
              keywords: (essay.keywords || []).join(" ")
            });
          });
        }

        if (data.field_notes && Array.isArray(data.field_notes.articles)) {
          data.field_notes.articles.forEach(function (art) {
            pushItem({
              kind: "Deep Dive",
              title: art.title,
              subtitle: art.summary || "",
              url: art.url,
              keywords: [art.title, art.summary, "tor local ai gpu field note"].join(" ")
            });
          });
        }

        if (data.guides && Array.isArray(data.guides.featured_guides)) {
          data.guides.featured_guides.forEach(function (g) {
            pushItem({
              kind: "Guide",
              title: g.title,
              subtitle: g.summary || "",
              url: g.url,
              keywords: [g.title, g.section, g.summary].join(" ")
            });
          });
        }

        if (Array.isArray(data.experiments)) {
          data.experiments.forEach(function (exp) {
            pushItem({
              kind: "Experiment",
              title: exp.title,
              subtitle: exp.summary || "",
              url: exp.url,
              keywords: [exp.title, exp.category, exp.summary, "sumi-cosmos blender ink art pipeline"].join(" ")
            });
          });
        }

        if (Array.isArray(data.active_repositories)) {
          data.active_repositories.forEach(function (repo) {
            pushItem({
              kind: repo.archived ? "Archived Tool" : "Tool",
              title: repo.name,
              subtitle: repo.summary || repo.description || "",
              url: repo.homepage || repo.url,
              keywords: [repo.name, repo.category, repo.stack, repo.summary, repo.archived ? "archived" : ""].concat(repo.topics || []).join(" ")
            });
          });
        }

        if (Array.isArray(data.archived_repositories)) {
          data.archived_repositories.forEach(function (repo) {
            pushItem({
              kind: "Archived Tool",
              title: repo.name,
              subtitle: repo.summary || repo.description || "",
              url: repo.homepage || repo.url,
              keywords: [repo.name, repo.category, repo.stack, repo.summary, "archived"].concat(repo.topics || []).join(" ")
            });
          });
        }

        if (built.length > 0) {
          curatedItems = built;
          rebuildCuratedPageUrls(curatedItems);
          if (cmdkDialog && cmdkDialog.open) {
            renderCmdk(cmdkInput ? cmdkInput.value : "", true);
          }
        }
      })
      .catch(function () {
        // Keep FALLBACK_ITEMS silently on file:// or offline fetch errors.
      });
  }

  function parseFederatedDocs(docs) {
    if (!Array.isArray(docs)) {
      return [];
    }
    var pageTitleByPath = Object.create(null);
    docs.forEach(function (doc) {
      if (!doc || typeof doc.location !== "string") {
        return;
      }
      var loc = doc.location;
      if (loc.indexOf("#") === -1) {
        var pathKey = loc.replace(/\/+$/, "");
        pageTitleByPath[pathKey] = stripHtml(doc.title || "");
      }
    });

    var parsed = [];
    docs.forEach(function (doc) {
      if (!doc || typeof doc.location !== "string") {
        return;
      }
      var loc = doc.location;
      var hashIdx = loc.indexOf("#");
      var pagePath = (hashIdx === -1 ? loc : loc.slice(0, hashIdx)).replace(/\/+$/, "");
      var isSection = hashIdx !== -1;
      var fullUrl = LENNY_GUIDES_BASE + loc.replace(/^\/+/, "");
      var title = stripHtml(doc.title || "");
      var pageTitle = pageTitleByPath[pagePath] || title;
      var body = stripHtml(doc.text || "");
      if (!title && !body) {
        return;
      }
      var displayTitle = isSection && pageTitle && title !== pageTitle
        ? title + " — " + pageTitle
        : (title || pageTitle);
      var subText = body || (isSection ? pageTitle : "");
      parsed.push({
        kind: isSection ? "Guide Section" : "Guide",
        title: displayTitle,
        subtitle: truncateText(subText, 130),
        url: fullUrl,
        pageUrl: normalizePageUrl(fullUrl),
        pageTitle: pageTitle,
        heading: isSection ? title : "",
        body: body,
        isSection: isSection,
        isNl: loc === "nl" || loc.indexOf("nl/") === 0
      });
    });
    return parsed;
  }

  function ensureFederatedIndex() {
    if (federatedState !== "idle" || typeof window.fetch !== "function") {
      return;
    }
    federatedState = "loading";
    window.fetch(LENNY_GUIDES_INDEX_URL)
      .then(function (resp) {
        if (!resp.ok) {
          throw new Error("HTTP " + resp.status);
        }
        return resp.json();
      })
      .then(function (data) {
        federatedItems = parseFederatedDocs(data && data.docs);
        federatedState = "loaded";
        if (cmdkDialog && cmdkDialog.open) {
          renderCmdk(cmdkInput ? cmdkInput.value : "", true);
        }
      })
      .catch(function () {
        federatedState = "error";
      });
  }

  loadIndexItems();

  function scoreItem(item, tokens) {
    if (tokens.length === 0) {
      return CURATED_TIER_BONUS;
    }
    var titleLow = item.title.toLowerCase();
    var hay = (item.kind + " " + item.title + " " + item.subtitle + " " + (item.keywords || "")).toLowerCase();
    var score = 0;
    for (var i = 0; i < tokens.length; i += 1) {
      var tok = tokens[i];
      if (hay.indexOf(tok) === -1) {
        return 0;
      }
      if (titleLow.indexOf(tok) !== -1) {
        score += 4;
      } else {
        score += 1;
      }
    }
    return CURATED_TIER_BONUS + score;
  }

  function scoreFederatedItem(item, tokens, q) {
    var pageLow = item.pageTitle.toLowerCase();
    var headLow = item.heading.toLowerCase();
    var bodyLow = item.body.toLowerCase();
    var hay = pageLow + " " + headLow + " " + bodyLow;
    var score = 0;

    for (var i = 0; i < tokens.length; i += 1) {
      var tok = tokens[i];
      if (hay.indexOf(tok) === -1) {
        return 0;
      }
      if (pageLow.indexOf(tok) !== -1) {
        score += 12;
      } else if (headLow.indexOf(tok) !== -1) {
        score += 5;
      } else {
        score += 1;
      }
    }

    if (q.length >= 3) {
      if (pageLow.indexOf(q) !== -1) {
        score += 6;
      } else if (headLow.indexOf(q) !== -1) {
        score += 3;
      }
    }
    if (!item.isSection) {
      score += 0.5;
    }
    return score;
  }

  function updateActiveOption(shouldScroll) {
    if (!cmdkList) {
      return;
    }
    var nodes = cmdkList.querySelectorAll(".cmdk-item");
    if (nodes.length === 0) {
      if (cmdkInput) {
        cmdkInput.removeAttribute("aria-activedescendant");
      }
      return;
    }
    nodes.forEach(function (node, idx) {
      var isAct = idx === activeIdx;
      node.classList.toggle("is-active", isAct);
      node.setAttribute("aria-selected", String(isAct));
      if (isAct && cmdkInput) {
        cmdkInput.setAttribute("aria-activedescendant", node.id);
        if (shouldScroll) {
          node.scrollIntoView({ block: "nearest" });
        }
      }
    });
  }

  function restoreCmdkFocus() {
    var target = cmdkReturnFocus;
    cmdkReturnFocus = null;
    if (cmdkInput) {
      cmdkInput.setAttribute("aria-expanded", "false");
      cmdkInput.removeAttribute("aria-activedescendant");
    }
    if (target && typeof target.focus === "function" && document.contains(target)) {
      target.focus();
    }
  }

  function openItem(item) {
    if (!item || !item.url) {
      return;
    }
    closeCmdk();
    window.location.href = item.url;
  }

  function renderCmdk(rawQuery, preserveSelection) {
    if (!cmdkList) {
      return;
    }
    var prevUrl = preserveSelection && filteredItems[activeIdx] ? filteredItems[activeIdx].url : null;
    var prevIdx = preserveSelection ? activeIdx : 0;

    var q = (rawQuery || "").toLowerCase().trim();
    var tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    var allowNl = isDutchQuery(q);

    var activeFederated = [];
    for (var f = 0; f < federatedItems.length; f += 1) {
      var fed = federatedItems[f];
      if (curatedPageUrls[fed.pageUrl]) {
        continue;
      }
      if (fed.isNl && !allowNl) {
        continue;
      }
      activeFederated.push(fed);
    }

    var totalIndexedCount = curatedItems.length + activeFederated.length;
    var scored = [];

    curatedItems.forEach(function (item) {
      var sc = scoreItem(item, tokens);
      if (sc > 0) {
        scored.push({ item: item, score: sc });
      }
    });

    if (tokens.length > 0 && activeFederated.length > 0) {
      var bestFedByPage = Object.create(null);
      activeFederated.forEach(function (item) {
        var sc = scoreFederatedItem(item, tokens, q);
        if (sc > 0) {
          var prev = bestFedByPage[item.pageUrl];
          if (!prev || sc > prev.score) {
            bestFedByPage[item.pageUrl] = { item: item, score: sc };
          }
        }
      });
      Object.keys(bestFedByPage).forEach(function (key) {
        scored.push(bestFedByPage[key]);
      });
    }

    if (tokens.length > 0) {
      scored.sort(function (a, b) {
        return b.score - a.score;
      });
    }

    var maxVisible = tokens.length > 0 ? 24 : 24;
    filteredItems = scored.slice(0, maxVisible).map(function (entry) {
      return entry.item;
    });

    if (preserveSelection && filteredItems.length > 0) {
      var matchedIdx = -1;
      if (prevUrl) {
        for (var m = 0; m < filteredItems.length; m += 1) {
          if (filteredItems[m].url === prevUrl) {
            matchedIdx = m;
            break;
          }
        }
      }
      activeIdx = matchedIdx !== -1 ? matchedIdx : Math.min(prevIdx, filteredItems.length - 1);
    } else {
      activeIdx = 0;
    }

    cmdkList.textContent = "";
    filteredItems.forEach(function (item, idx) {
      var isAct = idx === activeIdx;
      var li = document.createElement("li");
      li.className = "cmdk-item" + (isAct ? " is-active" : "");
      li.id = "cmdk-opt-" + idx;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(isAct));

      var link = document.createElement("a");
      link.className = "cmdk-item-link";
      link.href = item.url;
      link.tabIndex = -1;

      var badge = document.createElement("span");
      badge.className = "cmdk-item-kind";
      badge.textContent = item.kind;

      var main = document.createElement("span");
      main.className = "cmdk-item-main";

      var title = document.createElement("span");
      title.className = "cmdk-item-title";
      title.textContent = item.title;

      var sub = document.createElement("span");
      sub.className = "cmdk-item-sub";
      sub.textContent = item.subtitle;

      main.appendChild(title);
      main.appendChild(sub);
      link.appendChild(badge);
      link.appendChild(main);
      li.appendChild(link);

      li.addEventListener("mouseenter", function () {
        activeIdx = idx;
        updateActiveOption(false);
      });
      link.addEventListener("click", function (ev) {
        if (!ev.metaKey && !ev.ctrlKey && !ev.shiftKey && !ev.altKey && ev.button === 0) {
          closeCmdk();
        }
      });

      cmdkList.appendChild(li);
    });

    if (cmdkEmpty) {
      cmdkEmpty.hidden = filteredItems.length !== 0;
    }
    if (cmdkCount) {
      if (scored.length > filteredItems.length) {
        cmdkCount.textContent = "Showing " + filteredItems.length + " of " + scored.length + " matches (" + totalIndexedCount + " indexed)";
      } else {
        cmdkCount.textContent = filteredItems.length + " of " + totalIndexedCount + " items";
      }
    }
    if (cmdkInput) {
      var isOpen = Boolean(cmdkDialog && cmdkDialog.open);
      if (isOpen && filteredItems.length > 0) {
        cmdkInput.setAttribute("aria-expanded", "true");
        cmdkInput.setAttribute("aria-activedescendant", "cmdk-opt-" + activeIdx);
      } else {
        cmdkInput.setAttribute("aria-expanded", "false");
        cmdkInput.removeAttribute("aria-activedescendant");
      }
    }
  }

  function openCmdk(initialQuery) {
    if (!cmdkDialog) {
      return;
    }
    ensureFederatedIndex();
    if (!cmdkDialog.open) {
      cmdkReturnFocus = document.activeElement;
      if (typeof cmdkDialog.showModal === "function") {
        cmdkDialog.showModal();
      } else {
        cmdkDialog.setAttribute("open", "");
      }
    }
    if (cmdkInput) {
      cmdkInput.value = initialQuery || "";
      renderCmdk(cmdkInput.value, false);
      cmdkInput.focus();
      cmdkInput.select();
    }
  }

  function closeCmdk() {
    if (!cmdkDialog || !cmdkDialog.open) {
      return;
    }
    if (typeof cmdkDialog.close === "function") {
      cmdkDialog.close();
    } else {
      cmdkDialog.removeAttribute("open");
      restoreCmdkFocus();
    }
  }

  if (cmdkTrigger) {
    cmdkTrigger.addEventListener("click", function () {
      openCmdk("");
    });
  }
  if (heroSearchTrigger) {
    heroSearchTrigger.addEventListener("click", function () {
      openCmdk("");
    });
  }
  if (cmdkClose) {
    cmdkClose.addEventListener("click", closeCmdk);
  }
  if (cmdkDialog) {
    cmdkDialog.addEventListener("click", function (ev) {
      if (ev.target === cmdkDialog) {
        closeCmdk();
      }
    });
    cmdkDialog.addEventListener("close", restoreCmdkFocus);
  }

  symptomChips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      openCmdk(chip.getAttribute("data-symptom-query") || "");
    });
  });

  if (cmdkInput) {
    cmdkInput.addEventListener("input", function () {
      renderCmdk(cmdkInput.value, false);
    });
    cmdkInput.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowDown") {
        ev.preventDefault();
        if (filteredItems.length > 0) {
          activeIdx = (activeIdx + 1) % filteredItems.length;
          updateActiveOption(true);
        }
      } else if (ev.key === "ArrowUp") {
        ev.preventDefault();
        if (filteredItems.length > 0) {
          activeIdx = (activeIdx - 1 + filteredItems.length) % filteredItems.length;
          updateActiveOption(true);
        }
      } else if (ev.key === "Enter") {
        if (filteredItems[activeIdx]) {
          ev.preventDefault();
          var activeLink = cmdkList ? cmdkList.querySelector("#cmdk-opt-" + activeIdx + " .cmdk-item-link") : null;
          if (activeLink) {
            activeLink.click();
          } else {
            openItem(filteredItems[activeIdx]);
          }
        }
      }
    });
  }

  document.addEventListener("keydown", function (ev) {
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "k") {
      ev.preventDefault();
      if (cmdkDialog && cmdkDialog.open) {
        closeCmdk();
      } else {
        openCmdk("");
      }
      return;
    }
    if (ev.key === "/" && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
      var tag = document.activeElement ? document.activeElement.tagName.toLowerCase() : "";
      if (tag !== "input" && tag !== "textarea" && tag !== "select") {
        ev.preventDefault();
        openCmdk("");
      }
    }
  });

  /* ---------------- Hub Spoken Audio Orientation ---------------- */
  var audioEl = document.getElementById("hub-audio-el");
  if (audioEl) {
    var playBtn = document.getElementById("hub-audio-play");
    var backBtn = document.getElementById("hub-audio-back");
    var fwdBtn = document.getElementById("hub-audio-fwd");
    var speedBtn = document.getElementById("hub-audio-speed");
    var chBtns = Array.prototype.slice.call(document.querySelectorAll(".hub-audio-ch"));
    var SPEEDS = [1, 1.25, 1.5, 2];
    var speedIdx = 0;
    var AUDIO_KEY = "lvh-audio-hub-tour-v1";
    var pendingSeek = null;
    var userSought = false;
    var savedPos = 0;

    try {
      var parsedSaved = parseFloat(localStorage.getItem(AUDIO_KEY) || "0");
      var resumeCeiling = audioEl.duration && isFinite(audioEl.duration) ? audioEl.duration - 3 : 137;
      if (parsedSaved > 2 && parsedSaved < resumeCeiling) {
        savedPos = parsedSaved;
      }
    } catch (e) {}

    function clampAudioSeek(sec) {
      var dur = isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : 140.92;
      return Math.max(0, Math.min(dur, sec));
    }

    function syncSpeedUi() {
      if (!speedBtn) {
        return;
      }
      var rate = audioEl.playbackRate || 1;
      var rounded = Math.round(rate * 100) / 100;
      speedBtn.textContent = rounded + "x";
      var matched = SPEEDS.indexOf(rounded);
      if (matched !== -1) {
        speedIdx = matched;
      }
    }

    function syncAudioUi() {
      if (playBtn) {
        playBtn.textContent = audioEl.paused ? "Play (2:21)" : "Pause";
        playBtn.setAttribute("aria-label", audioEl.paused ? "Play audio orientation" : "Pause audio orientation");
      }
      var cur = pendingSeek !== null ? pendingSeek : (audioEl.currentTime || 0);
      var active = 0;
      chBtns.forEach(function (btn, idx) {
        var start = parseFloat(btn.getAttribute("data-seek") || "0");
        if (cur >= start - 0.3) {
          active = idx;
        }
      });
      chBtns.forEach(function (btn, idx) {
        var isAct = idx === active;
        btn.classList.toggle("is-active", isAct);
        btn.setAttribute("aria-pressed", String(isAct));
      });
    }

    function seekAudio(target, playOnSeek) {
      userSought = true;
      var clamped = clampAudioSeek(target);
      if (audioEl.readyState < 1) {
        pendingSeek = clamped;
        audioEl.load();
        if (playOnSeek) {
          audioEl.play().catch(function () {});
        }
      } else {
        pendingSeek = null;
        audioEl.currentTime = clamped;
        if (playOnSeek) {
          audioEl.play().catch(function () {});
        }
      }
      syncAudioUi();
    }

    audioEl.addEventListener("loadedmetadata", function () {
      if (pendingSeek !== null) {
        var target = clampAudioSeek(pendingSeek);
        pendingSeek = null;
        audioEl.currentTime = target;
      } else if (!userSought && savedPos > 2 && isFinite(audioEl.duration) && savedPos < audioEl.duration - 3) {
        audioEl.currentTime = savedPos;
      }
      syncAudioUi();
    });

    if (playBtn) {
      playBtn.addEventListener("click", function () {
        if (audioEl.paused) {
          audioEl.play().catch(function () {});
        } else {
          audioEl.pause();
        }
      });
    }
    if (backBtn) {
      backBtn.addEventListener("click", function () {
        var base = pendingSeek !== null ? pendingSeek : (audioEl.currentTime || 0);
        seekAudio(base - 15, audioEl.readyState < 1);
      });
    }
    if (fwdBtn) {
      fwdBtn.addEventListener("click", function () {
        var base = pendingSeek !== null ? pendingSeek : (audioEl.currentTime || 0);
        seekAudio(base + 30, audioEl.readyState < 1);
      });
    }
    if (speedBtn) {
      speedBtn.addEventListener("click", function () {
        speedIdx = (speedIdx + 1) % SPEEDS.length;
        audioEl.playbackRate = SPEEDS[speedIdx];
        syncSpeedUi();
      });
    }
    chBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = parseFloat(btn.getAttribute("data-seek") || "0");
        seekAudio(target, true);
      });
    });
    audioEl.addEventListener("play", syncAudioUi);
    audioEl.addEventListener("pause", syncAudioUi);
    audioEl.addEventListener("seeked", syncAudioUi);
    audioEl.addEventListener("ratechange", syncSpeedUi);
    audioEl.addEventListener("timeupdate", function () {
      syncAudioUi();
      if (pendingSeek === null) {
        try {
          localStorage.setItem(AUDIO_KEY, String(Math.floor(audioEl.currentTime || 0)));
        } catch (e) {}
      }
    });

    syncAudioUi();
    syncSpeedUi();
  }

  /* ---------------- CSP-Safe Spotlight Lightbox ---------------- */
  var spotlightDialog = null;
  var spotlightImg = null;
  var spotlightCaption = null;
  var spotlightClose = null;
  var spotlightReturnFocus = null;

  function ensureSpotlightDialog() {
    if (spotlightDialog) {
      return spotlightDialog;
    }
    var existing = document.querySelector("dialog.spotlight-dialog");
    if (existing) {
      spotlightDialog = existing;
      spotlightImg = existing.querySelector(".spotlight-img");
      spotlightCaption = existing.querySelector(".spotlight-caption");
      spotlightClose = existing.querySelector(".spotlight-close");
      return spotlightDialog;
    }

    spotlightDialog = document.createElement("dialog");
    spotlightDialog.className = "spotlight-dialog";
    spotlightDialog.setAttribute("aria-label", "Image preview");

    var bar = document.createElement("div");
    bar.className = "spotlight-bar";

    spotlightCaption = document.createElement("p");
    spotlightCaption.className = "spotlight-caption";

    spotlightClose = document.createElement("button");
    spotlightClose.type = "button";
    spotlightClose.className = "spotlight-close";
    spotlightClose.setAttribute("aria-label", "Close image preview");
    spotlightClose.textContent = "Close (ESC)";

    var stage = document.createElement("div");
    stage.className = "spotlight-stage";

    spotlightImg = document.createElement("img");
    spotlightImg.className = "spotlight-img";
    spotlightImg.alt = "";

    bar.appendChild(spotlightCaption);
    bar.appendChild(spotlightClose);
    stage.appendChild(spotlightImg);
    spotlightDialog.appendChild(bar);
    spotlightDialog.appendChild(stage);
    document.body.appendChild(spotlightDialog);

    spotlightClose.addEventListener("click", closeSpotlight);
    spotlightDialog.addEventListener("click", function (ev) {
      if (ev.target === spotlightDialog) {
        closeSpotlight();
      }
    });
    spotlightDialog.addEventListener("close", restoreSpotlightFocus);

    return spotlightDialog;
  }

  function restoreSpotlightFocus() {
    var target = spotlightReturnFocus;
    spotlightReturnFocus = null;
    if (target && typeof target.focus === "function" && document.contains(target)) {
      target.focus();
    }
  }

  function closeSpotlight() {
    if (!spotlightDialog || !spotlightDialog.open) {
      return;
    }
    if (typeof spotlightDialog.close === "function") {
      spotlightDialog.close();
    } else {
      spotlightDialog.removeAttribute("open");
      restoreSpotlightFocus();
    }
  }

  function openSpotlightFromTrigger(trigger) {
    if (!trigger) {
      return;
    }
    var imgEl = trigger.tagName && trigger.tagName.toLowerCase() === "img"
      ? trigger
      : trigger.querySelector("img");
    var attrSrc = (trigger.getAttribute("data-spotlight") || "").trim();
    var src = (attrSrc && attrSrc !== "true")
      ? attrSrc
      : (imgEl ? (imgEl.currentSrc || imgEl.getAttribute("src") || "") : "");
    if (!src) {
      return;
    }

    var figCaptionEl = trigger.querySelector ? trigger.querySelector("figcaption") : null;
    var altText = imgEl ? (imgEl.getAttribute("alt") || "") : "";
    var captionText = (trigger.getAttribute("data-spotlight-caption") || "").trim()
      || (figCaptionEl ? figCaptionEl.textContent.trim() : "")
      || altText;

    ensureSpotlightDialog();
    spotlightReturnFocus = document.activeElement || trigger;

    if (spotlightImg) {
      spotlightImg.src = src;
      spotlightImg.alt = altText || captionText;
    }
    if (spotlightCaption) {
      spotlightCaption.textContent = captionText;
      spotlightCaption.hidden = !captionText;
    }

    if (!spotlightDialog.open) {
      if (typeof spotlightDialog.showModal === "function") {
        spotlightDialog.showModal();
      } else {
        spotlightDialog.setAttribute("open", "");
      }
    }
    if (spotlightClose) {
      spotlightClose.focus();
    }
  }

  Array.prototype.slice.call(document.querySelectorAll("[data-spotlight]")).forEach(function (el) {
    var tag = el.tagName ? el.tagName.toLowerCase() : "";
    if (tag !== "button" && tag !== "a") {
      if (!el.hasAttribute("tabindex")) {
        el.setAttribute("tabindex", "0");
      }
      if (!el.hasAttribute("role")) {
        el.setAttribute("role", "button");
      }
    }
  });

  document.addEventListener("click", function (ev) {
    if (!ev.target || typeof ev.target.closest !== "function") {
      return;
    }
    var trigger = ev.target.closest("[data-spotlight]");
    if (!trigger) {
      return;
    }
    if (ev.target.closest("a") && ev.target.closest("a") !== trigger) {
      return;
    }
    ev.preventDefault();
    openSpotlightFromTrigger(trigger);
  });

  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Enter" && ev.key !== " ") {
      return;
    }
    if (!ev.target || typeof ev.target.closest !== "function") {
      return;
    }
    var trigger = ev.target.closest("[data-spotlight]");
    if (!trigger || trigger !== ev.target) {
      return;
    }
    var tag = trigger.tagName ? trigger.tagName.toLowerCase() : "";
    if (tag === "button" || tag === "a") {
      return;
    }
    ev.preventDefault();
    openSpotlightFromTrigger(trigger);
  });

  /* ---------------- 30-Second Video Overview Chapter Seek ---------------- */
  var videoEls = Array.prototype.slice.call(document.querySelectorAll(".video-player"));
  videoEls.forEach(function (vid) {
    vid.addEventListener("play", function () {
      videoEls.forEach(function (other) {
        if (other !== vid && !other.paused) {
          other.pause();
        }
      });
    });
  });

  Array.prototype.slice.call(document.querySelectorAll(".media-seek[data-video-target]")).forEach(function (btn) {
    btn.addEventListener("click", function () {
      var targetId = btn.getAttribute("data-video-target");
      var video = targetId ? document.getElementById(targetId) : null;
      if (!video) {
        return;
      }
      var sec = parseFloat(btn.getAttribute("data-seek") || "0");
      if (!isFinite(sec) || sec < 0) {
        sec = 0;
      }
      function jumpAndPlay() {
        try {
          video.currentTime = sec;
        } catch (e) {}
        var p = video.play();
        if (p && typeof p.catch === "function") {
          p.catch(function () {});
        }
      }
      if (video.readyState >= 1) {
        jumpAndPlay();
      } else {
        video.addEventListener("loadedmetadata", function onMeta() {
          video.removeEventListener("loadedmetadata", onMeta);
          jumpAndPlay();
        });
        video.load();
      }
    });
  });
})();
