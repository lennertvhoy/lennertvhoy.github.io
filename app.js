(function () {
  "use strict";

  var THEME_KEY = "lvh-theme";
  var root = document.documentElement;
  var themeToggle = document.getElementById("theme-toggle");
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll(".filter-btn"));
  var toolRows = Array.prototype.slice.call(document.querySelectorAll("#project-grid .tool"));
  var catalogSearch = document.getElementById("catalog-search");
  var catalogEmpty = document.getElementById("catalog-empty");
  var filterStatus = document.getElementById("filter-status");
  var totalCount = toolRows.length;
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
      themeToggle.setAttribute("aria-label", theme === "light" ? "Switch to dark theme" : "Switch to light theme");
    }
    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch (e) {
        // Ignore storage errors under strict privacy modes.
      }
    }
  }

  root.classList.add("interactive");
  applyTheme(getActiveTheme(), false);

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var next = getActiveTheme() === "light" ? "dark" : "light";
      applyTheme(next, true);
    });
  }

  /* ---------------- Reading Depth (Overview | Practical | Deep Dive) ---------------- */

  var DEPTH_KEY = "lvh-depth";
  var depthChoice = document.getElementById("depth-choice");
  var depthStatus = document.getElementById("depth-status");
  var depthDescriptions = {
    overview: "Introductions, recordings and short exercises",
    practical: "Hands-on examples and checks",
    deep: "Technical details and evidence"
  };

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
    if (!Object.prototype.hasOwnProperty.call(depthDescriptions, next)) return;
    root.setAttribute("data-depth", next);
    depthChoice.value = next;
    depthStatus.textContent = depthDescriptions[next];
    if (persist) {
      try {
        localStorage.setItem(DEPTH_KEY, next);
      } catch (e) {
        // Ignore storage errors under strict privacy modes.
      }
      syncDepthUrl(next);
    }
  }

  depthChoice.addEventListener("change", function () {
    applyDepth(depthChoice.value, true);
  });
  applyDepth(root.getAttribute("data-depth") || "overview", false);

  window.addEventListener("storage", function (ev) {
    if (ev.key === THEME_KEY && (ev.newValue === "dark" || ev.newValue === "light")) {
      applyTheme(ev.newValue, false);
    } else if (ev.key === DEPTH_KEY && ev.newValue) {
      applyDepth(ev.newValue, false);
    }
  });

  // Preserve the published anchors in local previews. Only the two homepage
  // destinations are in-page links. Guides and Labs belong to other sites.
  var mast = document.querySelector(".masthead");
  var mainNav = mast.querySelector("nav");
  var currentLinks = mainNav.querySelectorAll('a[href*="#"]');
  currentLinks.forEach(function (link) {
    if (link.origin !== location.origin) {
      link.addEventListener("click", function (event) {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        location.hash = link.hash;
      });
    }
  });

  var navLinks = mainNav.querySelectorAll("a");
  var sections = ["writing", "knowledge", "labs", "tools"].map(function (id) {
    return document.getElementById(id);
  });
  var previousSection = -1;
  var updateQueued = false;
  function showLocation() {
    updateQueued = false;
    var active = 0;
    var threshold = Math.max(mast.offsetHeight + 40, window.innerHeight * 0.28);
    sections.forEach(function (section, i) {
      if (section.getBoundingClientRect().top <= threshold) active = i;
    });
    // A centred control can be in use while the preceding section is still on screen.
    var focused = document.activeElement;
    if (focused && focused.closest(".catalog-controls")) {
      var rect = focused.getBoundingClientRect();
      if (rect.top >= mast.offsetHeight && rect.bottom <= innerHeight) active = 3;
    }
    if (active === previousSection) return;
    previousSection = active;
    mast.setAttribute("data-lvh-active", active === 1 ? "guides" : sections[active].id);
    navLinks.forEach(function (link, i) {
      if (i === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  function queueLocation() {
    if (!updateQueued) window.requestAnimationFrame(showLocation);
    updateQueued = true;
  }
  window.addEventListener("scroll", queueLocation, { passive: true });
  window.addEventListener("resize", queueLocation);
  document.addEventListener("focusin", queueLocation);
  document.addEventListener("toggle", queueLocation, true);
  document.addEventListener("click", queueLocation);
  showLocation();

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

    toolRows.forEach(function (card) {
      var categories = (card.getAttribute("data-categories") || "").split(/\s+/).filter(Boolean);
      var catMatch = activeCategory === "all" || categories.indexOf(activeCategory) !== -1;
      var textMatch = true;

      if (tokens.length > 0) {
        var repoName = card.querySelector("h3 a").pathname.split("/").pop();
        var hay = [card.textContent, repoName, card.getAttribute("data-tags")].join(" ").toLowerCase();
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
    queueLocation();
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

  // A bookmark on a disclosure should show its contents on arrival.
  function showLinkedDetails() {
    var target = document.getElementById(location.hash.slice(1));
    if (target && target.tagName === "DETAILS" && !target.open) {
      target.open = true;
      target.scrollIntoView();
    }
  }
  window.addEventListener("hashchange", showLinkedDetails);
  showLinkedDetails();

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

  var testingTerms = "tests green bug shipped passing test passed misses missed bugs missing row browser exercise no installation";
  var examples = [
    {
      kind: "Experiment",
      title: "Boundary Chess",
      subtitle: "See how a scoring rule penalised two methods that each found a best move.",
      url: "#boundary-chess",
      keywords: "archived chess engine walkthrough tied moves king escape"
    },
    {
      kind: "Experiment",
      title: "Coding agent benchmark replay",
      subtitle: "Recount saved results and check which rule was missing from the quiz assignment.",
      url: "#benchmark-replay",
      keywords: "stateport-scaffolding-bench 316 trials 36 138 studystate assessment"
    }
  ];
  var FALLBACK_ITEMS = [
    {
      kind: "Field note",
      title: "Why Passing Tests Can Miss a Bug",
      subtitle: "If a quiz program accepts the same attempt number twice, who made the mistake? I found the rule in my hidden test. I’d left it out of the assignment.",
      url: "https://lennertvhoy.github.io/field-notes/harness-benchmark/",
      keywords: "harness benchmark agents.md hidden tests projectstate studystate field note #02 quiz attempts duplicate IDs"
    },
    {
      kind: "Summary",
      title: "Programmeert een AI-assistent beter met meer instructies? [NL]",
      subtitle: "Test je alleen geldige invoer? Dan kan zelfs een programma dat alles aanvaardt de test doorstaan. Bij 36 van de 138 voltooide proeven in de cloud slaagde de code voor alle zichtbare tests, maar niet voor elke verborgen test. Eén eis ontbrak in mijn opdracht.",
      url: "harness-benchmark/index.html",
      keywords: "harness benchmark nederlands instructies tests"
    },
    {
      kind: "Essay",
      title: "What can you recover after a crash?",
      subtitle: "Your laptop shuts down just after you order a lesson. Did the order go through? Try checking before you pay twice. This browser exercise illustrates a proposed feature for StatePort, an app that saves work on your computer.",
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
      subtitle: "Set Git or your coding assistant to check important rules automatically.",
      url: "https://lennertvhoy.github.io/Lenny_Guides/prompts/agent-failure-modes/",
      keywords: "rules vanish agent forgets instructions ignored hooks compaction"
    },
    {
      kind: "Symptom",
      title: "Tests green, bug shipped",
      subtitle: "Compare a one-row test with a case where two rows share a number.",
      url: "https://lennertvhoy.github.io/Lenny_Guides/interactive/mutation-testing-lab/",
      keywords: "tests green bug shipped mock correlated verifier mutation"
    },
    {
      kind: "Symptom",
      title: "Quota vanishing fast",
      subtitle: "If each turn resends the full history, the cost adds up. Save a summary to a file and start a fresh chat.",
      url: "https://lennertvhoy.github.io/Lenny_Guides/interactive/context-burn-simulator/",
      keywords: "quota tokens context burn 5h window subagent cost"
    },
    {
      kind: "Guide",
      title: "Governing AI Agents (10 Chapters + 38 Prompts + PDF)",
      subtitle: "Decide what to delegate and how to check the work independently. Try six limits on agent actions, shared project notes, 38 prompt templates and four workflows that link prompts together.",
      url: "https://lennertvhoy.github.io/governing-ai-agents/",
      keywords: "governing ai agents guide pdf memory verification limits checklist prompts 38 prompt templates scenario templates copy-paste chained prompts prompt workflows recipes worktree blueprint forge virtual desktop layer 9 execution shapes multi-agent patterns 5 patterns"
    },
    {
      kind: "Field note",
      title: "An Autonomous, Tor-Routed AI Agent on a Consumer GPU",
      subtitle: "An AI agent on my gaming PC took about three minutes to check a small invoicing app I’d written for the test. It found a flaw I’d missed. Then I thought about how many other people already owned a PC like mine.",
      url: "https://lennertvhoy.github.io/field-notes/tor-routed-agent/",
      keywords: "tor tor-routed local AI agent see and send GPU field notes security audit autonomous consumer gaming PC patience"
    },
    {
      kind: "Guide",
      title: "Diagnose a problem",
      subtitle: "Start with a symptom and find the first check to run for a coding assistant, a test or a Linux system.",
      url: "https://lennertvhoy.github.io/Lenny_Guides/diagnostics/",
      keywords: "diagnostics troubleshooting symptom index broken"
    },
    {
      kind: "Lab",
      title: "Would your tests catch a missing order?",
      subtitle: "A customer places two orders. The export keeps only the second. Change the tests until they catch the missing first order.",
      url: "https://lennertvhoy.github.io/Lenny_Guides/interactive/mutation-testing-lab/",
      keywords: "mutation testing lab csv exporter assertions " + testingTerms
    },
    {
      kind: "Lab",
      title: "What does a long chat cost?",
      subtitle: "See how much text a long chat sends back to the model. Compare the cost with starting from a short summary.",
      url: "https://lennertvhoy.github.io/Lenny_Guides/interactive/context-burn-simulator/",
      keywords: "context burn simulator tokens quota cost"
    },
    {
      kind: "Lab",
      title: "When should you review what you learned?",
      subtitle: "Spread the same number of reviews across a year or do them all at once. Compare the estimated chances of remembering the answer.",
      url: "https://lennertvhoy.github.io/Lenny_Guides/interactive/fsrs-readiness-visualizer/",
      keywords: "fsrs spaced repetition cramming study memory decay"
    },
    {
      kind: "Lab",
      title: "Which mouse setting works better?",
      subtitle: "Compare time on target with fixed sensitivity and a speed boost for fast swipes. Explore the curve on a phone. Timed rounds need a desktop browser, mouse and keyboard.",
      url: "https://lennertvhoy.github.io/wayland-raw-accel/",
      keywords: "wayland mouse accel 3d aim benchmark sensitivity evdev uinput"
    }
  ];

  var LENNY_GUIDES_BASE = "https://lennertvhoy.github.io/Lenny_Guides/";
  var LENNY_GUIDES_INDEX_URL = "https://lennertvhoy.github.io/Lenny_Guides/search/search_index.json";
  var CURATED_TIER_BONUS = 1000;
  var DUTCH_QUERY_RE = /\b(nl|nederlands|dutch|gids|gidsen|probleem|diagnosticeren|bewust|delegeren|veiligheidsgrenzen|veiligheid|studenten|studentenopstelling|opstelling|gespreid|herhalen|interactieve|oefeningen|fouten|uitgelichte|onderdelen|werkwijze|stappenplan|handleiding|uitleg|waarom|wanneer|hoeveel|zonder|tussen|omdat|samenvatting|bijhouden|controle|afspraken|zelfstandig)\b/i;

  var curatedItems = FALLBACK_ITEMS.concat(examples);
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
    window.fetch("public-index.json", { cache: "no-cache" })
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
              keywords: [lab.title, lab.category, lab.summary, lab.id === "mutation-testing-lab" ? testingTerms : ""].join(" ")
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

        if (data.ai_agents_guide && data.ai_agents_guide.pdf_url) {
          var guide = data.ai_agents_guide;
          pushItem({
            kind: "PDF",
            title: guide.title + " · Teaching edition",
            subtitle: guide.pdf_pages + " pages · " + guide.pdf_size_mib + " MiB",
            url: guide.pdf_url,
            keywords: "printable download classroom"
          });
        }

        if (data.field_notes && Array.isArray(data.field_notes.articles)) {
          data.field_notes.articles.forEach(function (art) {
            pushItem({
              kind: "Field note",
              title: art.title,
              subtitle: art.summary || "",
              url: art.url,
              keywords: [art.title, art.summary, "field note"].concat(art.keywords || []).join(" ")
            });
          });
        }

        if (Array.isArray(data.active_repositories)) {
          data.active_repositories.forEach(function (repo) {
            // Search the public tool name as well as the repository slug.
            var row = toolRows.find(function (tool) {
              return tool.querySelector("h3 a").href === repo.url;
            });
            var label = row ? row.querySelector("h3 a").textContent : "";
            var summary = repo.summary || repo.description || "";
            if (row && row.querySelector("p")) {
              // Keep search in step with the visible card, including privacy and setup limits.
              summary = row.querySelector("p").textContent;
            }
            pushItem({
              kind: repo.archived ? "Archived Tool" : "Tool",
              title: repo.title || label || repo.name,
              subtitle: summary,
              url: repo.download_url || (/_Template$/.test(repo.name) ? repo.url : (repo.homepage || repo.url)),
              keywords: [label, repo.name, repo.category, repo.stack, repo.summary, repo.archived ? "archived" : ""].concat(repo.topics || []).join(" ")
            });
          });
        }

        if (Array.isArray(data.essays)) {
          data.essays.forEach(function (essay) {
            pushItem({
              kind: essay.language === "nl-BE" ? "Summary" : "Essay",
              title: essay.title,
              subtitle: essay.summary,
              // A local Firefox preview can read the index but opens a directory URL as a file listing.
              url: essay.url.replace("https://lennertvhoy.github.io/", "").replace(/\/$/, "/index.html"),
              keywords: (essay.keywords || []).join(" ")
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

        if (Array.isArray(data.stateport_pages)) {
          data.stateport_pages.forEach(pushItem);
        }

        if (Array.isArray(data.archived_repositories)) {
          data.archived_repositories.forEach(function (repo) {
            pushItem({
              kind: "Archived Tool",
              title: repo.name,
              subtitle: repo.summary || repo.description || "",
              url: repo.url,
              keywords: [repo.name, repo.category, repo.stack, repo.summary, "archived"].concat(repo.topics || []).join(" ")
            });
          });
        }

        if (built.length > 0) {
          curatedItems = built.concat(examples);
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
    // The full guide index is on the published origin. Local previews use the bundled catalog.
    if (new URL(LENNY_GUIDES_INDEX_URL).origin !== window.location.origin) {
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

  // Prefer complete words to pieces of unrelated words. Retain the old substring
  // search for partial input, but sort those hits below exact matches across both indexes.
  function matchesWord(field, token) {
    var from = 0;
    while ((from = field.indexOf(token, from)) !== -1) {
      var end = from + token.length;
      if ((from === 0 || !/[\p{L}\p{N}]/u.test(field[from - 1])) &&
          (end === field.length || !/[\p{L}\p{N}]/u.test(field[end]))) return true;
      from += 1;
    }
    return false;
  }

  function scoreItem(item, tokens) {
    if (tokens.length === 0) {
      return CURATED_TIER_BONUS;
    }
    var titleLow = item.title.toLowerCase();
    var hay = (item.kind + " " + item.title + " " + item.subtitle + " " + (item.keywords || "")).toLowerCase();
    var score = 0;
    var whole = true;
    for (var i = 0; i < tokens.length; i += 1) {
      var tok = tokens[i];
      if (hay.indexOf(tok) === -1) {
        return 0;
      }
      // A word in the final URL component identifies a specific article.
      // Give it more weight than the same keyword on its directory page.
      if (titleLow.indexOf(tok) === -1 && item.url.startsWith("https://lennertvhoy.github.io/StatePort-Site/") &&
          item.url.split("/").pop().split(/[.\-]/).includes(tok)) {
        score += 3;
      }
      if (matchesWord(titleLow, tok)) {
        score += 6;
      } else if (matchesWord(hay, tok)) {
        score += 2;
      } else {
        whole = false;
        score += titleLow.indexOf(tok) !== -1 ? 1 : 0.25;
      }
    }
    // A project name should take readers to its homepage before secondary resources.
    if (item.kind === "StatePort" && item.url.endsWith("/StatePort-Site/")) {
      score += 1;
    }
    // A passing test that missed a fault is different from rejecting a valid file.
    if (item.kind === "Lab" && item.url.endsWith("/mutation-testing-lab/") &&
        (tokens.includes("mutation") || (tokens.includes("green") && tokens.includes("bug")) ||
         (tokens.includes("missed") && tokens.includes("bugs")))) {
      score += 12;
    }
    return (whole ? CURATED_TIER_BONUS : 0) + score;
  }

  function scoreFederatedItem(item, tokens, q) {
    var pageLow = item.pageTitle.toLowerCase();
    var headLow = item.heading.toLowerCase();
    var bodyLow = item.body.toLowerCase();
    var hay = pageLow + " " + headLow + " " + bodyLow;
    var score = 0;
    var whole = true;

    for (var i = 0; i < tokens.length; i += 1) {
      var tok = tokens[i];
      if (hay.indexOf(tok) === -1) {
        return 0;
      }
      if (!matchesWord(hay, tok)) whole = false;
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
    return (whole ? CURATED_TIER_BONUS / 2 : 0) + score;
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
    var tokens = q ? q.split(/[\s,?!]+/).filter(Boolean) : [];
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
      if (scored.some(function (hit) { return hit.score >= CURATED_TIER_BONUS / 2; })) {
        scored = scored.filter(function (hit) { return hit.score >= CURATED_TIER_BONUS / 2; });
      }
      scored.sort(function (a, b) {
        return b.score - a.score;
      });
    }

    var maxVisible = tokens.length ? 48 : 24;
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
    if (!preserveSelection) cmdkList.scrollTop = 0;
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
        cmdkCount.textContent = "Showing " + filteredItems.length + " of " + scored.length + " matches";
      } else {
        cmdkCount.textContent = filteredItems.length + (filteredItems.length === 1 ? " match" : " matches");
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
      if (ev.isComposing) return;
      if (ev.key === "Escape") {
        // The native search input otherwise clears the query and keeps the dialog open.
        ev.preventDefault();
        closeCmdk();
      } else if (ev.key === "ArrowDown") {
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
    var AUDIO_KEY = "lvh-audio-hub-tour-v2";
    var tourDuration = Number(audioEl.dataset.duration);
    var pendingSeek = null;
    var userSought = false;
    var savedPos = 0;

    try {
      var parsedSaved = parseFloat(localStorage.getItem(AUDIO_KEY) || "0");
      var resumeCeiling = audioEl.duration && isFinite(audioEl.duration) ? audioEl.duration - 3 : tourDuration - 3;
      if (parsedSaved > 2 && parsedSaved < resumeCeiling) {
        savedPos = parsedSaved;
      }
    } catch (e) {}

    function clampAudioSeek(sec) {
      var dur = isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : tourDuration;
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

    // Load the native player's duration when readers choose to open it.
    // The full page does not need to fetch audio to show the written tour.
    var tourDetails = audioEl.closest("details");
    if (tourDetails) {
      tourDetails.addEventListener("toggle", function () {
        if (tourDetails.open && audioEl.preload === "none" && audioEl.readyState === 0) {
          audioEl.preload = "metadata";
        }
      });
    }
    var elapsed = document.getElementById("tour-position");
    function clockText(seconds) {
      var t = Math.floor(seconds || 0);
      return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
    }
    var pausedLabel = playBtn && playBtn.textContent;
    function syncAudioUi() {
      if (playBtn) {
        playBtn.textContent = audioEl.paused ? pausedLabel : "Pause";
        playBtn.setAttribute("aria-label", audioEl.paused ? "Play audio orientation" : "Pause audio orientation");
      }
      var cur = pendingSeek !== null ? pendingSeek : (audioEl.currentTime || 0);
      if (elapsed) {
        elapsed.textContent = clockText(cur) + " / " + clockText(tourDuration);
      }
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

})();
