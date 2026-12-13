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
      themeToggle.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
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

    projectCards.forEach(function (card) {
      var categories = (card.getAttribute("data-categories") || "").split(/\s+/);
      var catMatch = activeCategory === "all" || categories.indexOf(activeCategory) !== -1;
      var textMatch = true;

      if (tokens.length > 0) {
        var hay = (card.textContent + " " + (card.getAttribute("data-tags") || "")).toLowerCase();
        textMatch = tokens.every(function (tok) {
          return hay.indexOf(tok) !== -1;
        });
      }

      var show = catMatch && textMatch;
      card.hidden = !show;
      if (show) {
        visibleCount += 1;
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
  var symptomChips = Array.prototype.slice.call(document.querySelectorAll("[data-symptom-query]"));

  if (cmdkKbd && navigator.platform && /mac/i.test(navigator.platform)) {
    cmdkKbd.textContent = "⌘K";
  }

  var FALLBACK_ITEMS = [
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
      title: "Governing AI Agents (9 Chapters + PDF)",
      subtitle: "Plain-English guide to shared plain-file memory, independent checks, and six real limits.",
      url: "https://lennertvhoy.github.io/governing-ai-agents/",
      keywords: "governing ai agents guide pdf memory verification limits checklist"
    },
    {
      kind: "Guide",
      title: "An Autonomous, Tor-Routed AI Agent on a Consumer GPU",
      subtitle: "15-minute deep dive on running a local coding agent inside a Tor-only VM on a 16 GB AMD GPU.",
      url: "https://lennertvhoy.github.io/field-notes/tor-routed-agent/",
      keywords: "tor local ai gpu field notes ledgerlite security audit"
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
            keywords: "governing ai agents guide pdf chapters memory verification limits"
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
              kind: "Tool",
              title: repo.name,
              subtitle: repo.summary || repo.description || "",
              url: repo.homepage || repo.url,
              keywords: [repo.name, repo.category, repo.stack, repo.summary].concat(repo.topics || []).join(" ")
            });
          });
        }

        if (built.length > 0) {
          curatedItems = built;
          rebuildCuratedPageUrls(curatedItems);
          if (cmdkDialog && cmdkDialog.open) {
            renderCmdk(cmdkInput ? cmdkInput.value : "");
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
          renderCmdk(cmdkInput ? cmdkInput.value : "");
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

  function updateActiveOption() {
    if (!cmdkList) {
      return;
    }
    var nodes = cmdkList.querySelectorAll(".cmdk-item");
    nodes.forEach(function (node, idx) {
      var isAct = idx === activeIdx;
      node.classList.toggle("is-active", isAct);
      node.setAttribute("aria-selected", String(isAct));
      if (isAct && cmdkInput) {
        cmdkInput.setAttribute("aria-activedescendant", node.id);
        node.scrollIntoView({ block: "nearest" });
      }
    });
  }

  function openItem(item) {
    if (!item || !item.url) {
      return;
    }
    closeCmdk();
    window.location.href = item.url;
  }

  function renderCmdk(rawQuery) {
    if (!cmdkList) {
      return;
    }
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

    filteredItems = scored.slice(0, 14).map(function (entry) {
      return entry.item;
    });
    activeIdx = 0;

    cmdkList.textContent = "";
    filteredItems.forEach(function (item, idx) {
      var li = document.createElement("li");
      li.className = "cmdk-item" + (idx === 0 ? " is-active" : "");
      li.id = "cmdk-opt-" + idx;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(idx === 0));

      var badge = document.createElement("span");
      badge.className = "cmdk-kind";
      badge.textContent = item.kind;

      var body = document.createElement("span");
      body.className = "cmdk-item-body";

      var title = document.createElement("span");
      title.className = "cmdk-item-title";
      title.textContent = item.title;

      var sub = document.createElement("span");
      sub.className = "cmdk-item-sub";
      sub.textContent = item.subtitle;

      body.appendChild(title);
      body.appendChild(sub);
      li.appendChild(badge);
      li.appendChild(body);

      li.addEventListener("mouseenter", function () {
        activeIdx = idx;
        updateActiveOption();
      });
      li.addEventListener("click", function () {
        openItem(item);
      });

      cmdkList.appendChild(li);
    });

    if (cmdkEmpty) {
      cmdkEmpty.hidden = filteredItems.length !== 0;
    }
    if (cmdkCount) {
      cmdkCount.textContent = filteredItems.length + " of " + totalIndexedCount + " items";
    }
    if (cmdkInput && filteredItems.length > 0) {
      cmdkInput.setAttribute("aria-activedescendant", "cmdk-opt-0");
    }
  }

  function openCmdk(initialQuery) {
    if (!cmdkDialog) {
      return;
    }
    ensureFederatedIndex();
    if (!cmdkDialog.open) {
      if (typeof cmdkDialog.showModal === "function") {
        cmdkDialog.showModal();
      } else {
        cmdkDialog.setAttribute("open", "");
      }
    }
    if (cmdkInput) {
      cmdkInput.value = initialQuery || "";
      renderCmdk(cmdkInput.value);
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
  }

  symptomChips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      openCmdk(chip.getAttribute("data-symptom-query") || "");
    });
  });

  if (cmdkInput) {
    cmdkInput.addEventListener("input", function () {
      renderCmdk(cmdkInput.value);
    });
    cmdkInput.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowDown") {
        ev.preventDefault();
        if (filteredItems.length > 0) {
          activeIdx = (activeIdx + 1) % filteredItems.length;
          updateActiveOption();
        }
      } else if (ev.key === "ArrowUp") {
        ev.preventDefault();
        if (filteredItems.length > 0) {
          activeIdx = (activeIdx - 1 + filteredItems.length) % filteredItems.length;
          updateActiveOption();
        }
      } else if (ev.key === "Enter") {
        if (filteredItems[activeIdx]) {
          ev.preventDefault();
          openItem(filteredItems[activeIdx]);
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

    try {
      var savedPos = parseFloat(localStorage.getItem(AUDIO_KEY) || "0");
      if (savedPos > 2 && savedPos < 120) {
        audioEl.addEventListener("loadedmetadata", function onMeta() {
          audioEl.removeEventListener("loadedmetadata", onMeta);
          if (savedPos < audioEl.duration - 3) {
            audioEl.currentTime = savedPos;
          }
        });
      }
    } catch (e) {}

    function syncAudioUi() {
      if (playBtn) {
        playBtn.textContent = audioEl.paused ? "Play (2:06)" : "Pause";
        playBtn.setAttribute("aria-label", audioEl.paused ? "Play audio orientation" : "Pause audio orientation");
      }
      var cur = audioEl.currentTime || 0;
      var active = 0;
      chBtns.forEach(function (btn, idx) {
        var start = parseFloat(btn.getAttribute("data-seek") || "0");
        if (cur >= start - 0.3) {
          active = idx;
        }
      });
      chBtns.forEach(function (btn, idx) {
        btn.classList.toggle("is-active", idx === active);
      });
    }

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
        audioEl.currentTime = Math.max(0, (audioEl.currentTime || 0) - 15);
      });
    }
    if (fwdBtn) {
      fwdBtn.addEventListener("click", function () {
        var dur = isFinite(audioEl.duration) ? audioEl.duration : 126;
        audioEl.currentTime = Math.min(dur, (audioEl.currentTime || 0) + 30);
      });
    }
    if (speedBtn) {
      speedBtn.addEventListener("click", function () {
        speedIdx = (speedIdx + 1) % SPEEDS.length;
        audioEl.playbackRate = SPEEDS[speedIdx];
        speedBtn.textContent = SPEEDS[speedIdx] + "x";
      });
    }
    chBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = parseFloat(btn.getAttribute("data-seek") || "0");
        audioEl.currentTime = target;
        audioEl.play().catch(function () {});
        syncAudioUi();
      });
    });
    audioEl.addEventListener("play", syncAudioUi);
    audioEl.addEventListener("pause", syncAudioUi);
    audioEl.addEventListener("timeupdate", function () {
      syncAudioUi();
      try {
        localStorage.setItem(AUDIO_KEY, String(Math.floor(audioEl.currentTime || 0)));
      } catch (e) {}
    });
  }
})();
