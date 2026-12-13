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
  var activeCategory = "active";
  var highlightTimer = null;
  var VALID_CATEGORIES = ["active", "all", "ai-state", "linux-systems", "creative-research", "teaching-docs", "archived"];
  var CATEGORY_ALIASES = {
    "research": "creative-research",
    "linux": "linux-systems",
    "ai": "ai-state",
    "teaching": "teaching-docs"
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
      themeToggle.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to paper light theme");
      if (label) {
        label.textContent = isLight ? "Dark" : "Paper";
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

  /* ---------------- Unified Blueprints Catalog Filter + Search ---------------- */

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

  function syncCategoryUrl(category) {
    if (!window.history || typeof window.history.replaceState !== "function") {
      return;
    }
    try {
      var url = new URL(window.location.href);
      if (category === "active") {
        url.searchParams.delete("category");
      } else {
        url.searchParams.set("category", category);
      }
      if (!url.hash || url.hash === "#catalog" || url.hash === "#blueprints") {
        url.hash = "#catalog";
      }
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch (e) {
      // Ignore URL update errors on restricted protocols (e.g. file://).
    }
  }

  function applyCatalogFilters() {
    var query = catalogSearch ? catalogSearch.value.toLowerCase().trim() : "";
    var tokens = query ? query.split(/\s+/).filter(Boolean) : [];
    var visibleCount = 0;

    projectCards.forEach(function (card) {
      var categories = (card.getAttribute("data-categories") || "").split(/\s+/);
      var isArchived = categories.indexOf("archived") !== -1;
      var catMatch = false;
      if (activeCategory === "all") {
        catMatch = true;
      } else if (activeCategory === "active") {
        catMatch = !isArchived;
      } else {
        catMatch = categories.indexOf(activeCategory) !== -1;
      }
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

    filterButtons.forEach(function (btn) {
      var isActive = btn.getAttribute("data-filter") === activeCategory;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    if (filterStatus) {
      if (activeCategory === "active" && tokens.length === 0) {
        filterStatus.textContent = "Showing " + visibleCount + " active of " + totalCount;
      } else {
        filterStatus.textContent = "Showing " + visibleCount + " of " + totalCount;
      }
    }
    if (catalogEmpty) {
      catalogEmpty.hidden = visibleCount > 0;
    }
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      activeCategory = btn.getAttribute("data-filter") || "active";
      applyCatalogFilters();
      syncCategoryUrl(activeCategory);
    });
  });

  if (catalogSearch) {
    catalogSearch.addEventListener("input", applyCatalogFilters);
  }

  applyCatalogFilters();

  function focusCardById(cardId) {
    var el = document.getElementById(cardId);
    if (!el) {
      return;
    }
    if (el.classList.contains("project-card") && el.hidden) {
      activeCategory = "all";
      if (catalogSearch) {
        catalogSearch.value = "";
      }
      applyCatalogFilters();
    }
    document.querySelectorAll(".is-highlighted").forEach(function (prev) {
      prev.classList.remove("is-highlighted");
    });
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("is-highlighted");
    if (highlightTimer) {
      window.clearTimeout(highlightTimer);
    }
    highlightTimer = window.setTimeout(function () {
      el.classList.remove("is-highlighted");
    }, 2200);
  }

  /* ---------------- System Map (Opaque Nodes, Gutter Wires, Inline Mobile Inspector) ---------------- */

  var ARCH_NODES = {
    "projectstate": {
      title: "ProjectState_Template",
      short: "ProjectState",
      layer: "State & Agent Workflows",
      stack: "Python · Workflow Template",
      desc: "Outcome-first repository workflow and host hooks that keep coding agents anchored to real product journeys and verifiable receipts.",
      cardId: "repo-projectstate",
      guideUrl: "https://lennertvhoy.github.io/Lenny_Guides/workflows/projectstate/",
      guideLabel: "Field Guide",
      primaryUrl: "https://github.com/lennertvhoy/ProjectState_Template",
      primaryLabel: "Repository",
      edges: ["studystate", "cognitionstate", "stateport", "supportplane", "krita-mcp", "rocm-gpu-tts", "lenny-guides"]
    },
    "studystate": {
      title: "StudyState_Template",
      short: "StudyState",
      layer: "State & Agent Workflows",
      stack: "Python · FSRS-5 Learning",
      desc: "Repo-native AI study brain stored in plain Markdown and YAML, combining exact FSRS-5 spaced repetition with conservative readiness checks.",
      cardId: "repo-studystate",
      guideUrl: "https://lennertvhoy.github.io/Lenny_Guides/workflows/studystate/",
      guideLabel: "Field Guide",
      primaryUrl: "https://github.com/lennertvhoy/StudyState_Template",
      primaryLabel: "Repository",
      secondaryUrl: "https://lennertvhoy.github.io/Lenny_Guides/interactive/fsrs-readiness-visualizer/",
      secondaryLabel: "FSRS-5 Lab",
      edges: ["projectstate", "cidr-converter", "lenny-guides"]
    },
    "cognitionstate": {
      title: "cognitionstate-template",
      short: "CognitionState",
      layer: "State & Agent Workflows",
      stack: "Python · Typed YAML Contracts",
      desc: "Deterministic cognitive-architecture state template with typed YAML contracts, reproducible Python runtime cycles, and explicit truth boundaries.",
      cardId: "repo-cognitionstate",
      guideUrl: "https://lennertvhoy.github.io/Lenny_Guides/workflows/cognitionstate/",
      guideLabel: "Field Guide",
      primaryUrl: "https://github.com/lennertvhoy/cognitionstate-template",
      primaryLabel: "Repository",
      edges: ["projectstate", "boundary-chess", "the-last-light"]
    },
    "stateport": {
      title: "StatePort-Source & StatePort-Site",
      short: "StatePort",
      layer: "State & Agent Workflows",
      stack: "Python · AGPL-3.0",
      desc: "Local platform for durable, user-owned AI applications with inspectable plain-file state, explicit approvals, and verifiable receipts.",
      cardId: "repo-stateport",
      guideUrl: "https://lennertvhoy.github.io/Lenny_Guides/essays/why-plain-files-win/",
      guideLabel: "Field Guide",
      primaryUrl: "https://github.com/lennertvhoy/StatePort-Source",
      primaryLabel: "Repository",
      secondaryUrl: "https://lennertvhoy.github.io/StatePort-Site/",
      secondaryLabel: "Docs Site",
      edges: ["projectstate", "supportplane", "krita-mcp", "rocm-gpu-tts"]
    },
    "supportplane": {
      title: "SupportPlane",
      short: "SupportPlane",
      layer: "State & Agent Workflows",
      stack: "TypeScript / K8s · Governed AI",
      desc: "Governed AI support cockpit for IT teams and service desks with policy gates, human approvals, audit logs, and a self-hosted Kubernetes sandbox.",
      cardId: "repo-supportplane",
      guideUrl: "https://lennertvhoy.github.io/Lenny_Guides/safety/boundaries/",
      guideLabel: "Field Guide",
      primaryUrl: "https://github.com/lennertvhoy/SupportPlane",
      primaryLabel: "Repository",
      edges: ["projectstate", "stateport", "lenny-guides"]
    },
    "wayland-raw-accel": {
      title: "wayland-raw-accel",
      short: "wayland-raw-accel",
      layer: "Linux & Local AI",
      stack: "C / JS · Wayland Input",
      desc: "Fail-safe userspace evdev-to-uinput Raw Accel proxy for Wayland with DPI sensitivity curves, Hyprland auto-switching, and a 3D Canvas aim benchmark.",
      cardId: "repo-wayland-raw-accel",
      guideUrl: "https://lennertvhoy.github.io/Lenny_Guides/linux/wayland-raw-accel-and-input/",
      guideLabel: "Field Guide",
      primaryUrl: "https://github.com/lennertvhoy/wayland-raw-accel",
      primaryLabel: "Repository",
      secondaryUrl: "https://lennertvhoy.github.io/wayland-raw-accel/",
      secondaryLabel: "3D Benchmark",
      edges: ["omarchy-theme", "lenny-guides"]
    },
    "krita-mcp": {
      title: "krita-mcp",
      short: "krita-mcp",
      layer: "Linux & Local AI",
      stack: "Python / Qt6 · 26 MCP Tools",
      desc: "Zero-dependency 26-tool MCP server and Krita 6 Python Unix-socket bridge plugin giving local coding agents direct, auditable canvas and layer control.",
      cardId: "repo-krita-mcp",
      guideUrl: "https://lennertvhoy.github.io/Lenny_Guides/local-ai/building-zero-dep-mcp-servers/",
      guideLabel: "Field Guide",
      primaryUrl: "https://github.com/lennertvhoy/krita-mcp",
      primaryLabel: "Repository",
      edges: ["projectstate", "stateport", "omarchy-theme", "sumi-cosmos"]
    },
    "rocm-gpu-tts": {
      title: "rocm-gpu-tts",
      short: "rocm-gpu-tts",
      layer: "Linux & Local AI",
      stack: "Python / AMD ROCm · VoxCPM2",
      desc: "Socket-activated AMD ROCm neural text-to-speech daemon with SpeechML markup, Dutch/English normalization, chaptered rendering, and VRAM guardrails.",
      cardId: "repo-rocm-gpu-tts",
      guideUrl: "https://lennertvhoy.github.io/Lenny_Guides/local-ai/rocm-local-tts-and-vram/",
      guideLabel: "Field Guide",
      primaryUrl: "https://github.com/lennertvhoy/rocm-gpu-tts",
      primaryLabel: "Repository",
      edges: ["projectstate", "stateport", "the-last-light", "lenny-guides"]
    },
    "omarchy-theme": {
      title: "omarchy-warm-catppuccin-theme",
      short: "omarchy-theme",
      layer: "Linux & Local AI",
      stack: "Omarchy · Lua · MIT",
      desc: "Warm, restrained Catppuccin Mocha color variant for the Omarchy Linux desktop with synchronized Hyprland, bar, Neovim, and terminal palettes.",
      cardId: "repo-omarchy-theme",
      guideUrl: "https://lennertvhoy.github.io/Lenny_Guides/linux/arch-omarchy-daily-driver/",
      guideLabel: "Field Guide",
      primaryUrl: "https://github.com/lennertvhoy/omarchy-warm-catppuccin-theme",
      primaryLabel: "Repository",
      edges: ["wayland-raw-accel", "krita-mcp", "lenny-guides"]
    },
    "boundary-chess": {
      title: "boundary-chess-engine",
      short: "boundary-chess-engine",
      layer: "Research & Generative Art",
      stack: "Rust · egui · AGPL-3.0",
      desc: "Rust research engine for Infinite Chess studying artificial boundaries, king escape topology, and static containment certificates, with an egui inspector.",
      cardId: "repo-boundary-chess",
      guideUrl: "https://lennertvhoy.github.io/Lenny_Guides/local-ai/benchmarks-and-experiments/",
      guideLabel: "Field Guide",
      primaryUrl: "https://github.com/lennertvhoy/boundary-chess-engine",
      primaryLabel: "Repository",
      edges: ["cognitionstate", "sumi-cosmos"]
    },
    "sumi-cosmos": {
      title: "sumi-cosmos",
      short: "sumi-cosmos",
      layer: "Research & Generative Art",
      stack: "Python / Blender · 4K Procedural",
      desc: "Headless Blender and procedural composition pipeline turning 3D architectural relief passes into Japanese sumi-e ink-and-cosmos artwork.",
      cardId: "repo-sumi-cosmos",
      guideUrl: "https://lennertvhoy.github.io/Lenny_Guides/local-ai/benchmarks-and-experiments/",
      guideLabel: "Field Guide",
      primaryUrl: "https://github.com/lennertvhoy/sumi-cosmos",
      primaryLabel: "Repository",
      secondaryUrl: "https://lennertvhoy.github.io/sumi-cosmos/",
      secondaryLabel: "Live Explorer",
      edges: ["krita-mcp", "boundary-chess"]
    },
    "lenny-guides": {
      title: "Lenny Guides — Builder's Almanac",
      short: "Lenny Guides",
      layer: "Almanac, Monograph & Book",
      stack: "55+ EN / 18 NL · MkDocs",
      desc: "Four years of measured AI agent workflows, prompt patterns, failure postmortems, Linux/Wayland setups, local AI tuning, and networking labs.",
      cardId: "card-lenny-guides",
      guideUrl: "https://lennertvhoy.github.io/Lenny_Guides/",
      guideLabel: "Open Almanac",
      primaryUrl: "https://github.com/lennertvhoy/Lenny_Guides",
      primaryLabel: "Repository",
      edges: ["projectstate", "studystate", "supportplane", "wayland-raw-accel", "rocm-gpu-tts", "omarchy-theme", "governing-ai-agents", "the-last-light", "field-notes", "cidr-converter"]
    },
    "governing-ai-agents": {
      title: "Governing AI Agents (Monograph & Audio)",
      short: "Governing AI Agents",
      layer: "Almanac, Monograph & Book",
      stack: "30m Distillate · PDF · 50m Audio",
      desc: "Four-year AI-agent governance distillate in 9 chapters with 6 inline SVGs, 12 real workstation setups, a 19-page Teaching Edition PDF, and an 8-chapter 50-minute audio guide.",
      cardId: "card-governing-ai-agents",
      guideUrl: "https://lennertvhoy.github.io/governing-ai-agents/",
      guideLabel: "Open Monograph",
      primaryUrl: "https://github.com/lennertvhoy/governing-ai-agents",
      primaryLabel: "Repository",
      secondaryUrl: "https://lennertvhoy.github.io/governing-ai-agents/#audio-guide",
      secondaryLabel: "Listen (50m)",
      edges: ["projectstate", "studystate", "supportplane", "rocm-gpu-tts", "lenny-guides", "the-last-light", "field-notes"]
    },
    "the-last-light": {
      title: "The Last Light (Book & Audio)",
      short: "The Last Light",
      layer: "Almanac, Monograph & Book",
      stack: "22 Ch. + 7 Kits · 37m Audio",
      desc: "Free ~134,300-word open-source book exploring cognitive debt, human agency, conscious delegation, and classroom design — with an 8-chapter 37-minute audio companion, Focus Mode, and printable worksheets.",
      cardId: "card-the-last-light",
      guideUrl: "https://lennertvhoy.github.io/Lenny_Guides/book/",
      guideLabel: "Read Open Book",
      primaryUrl: "https://github.com/lennertvhoy/Lenny_Guides",
      primaryLabel: "Repository",
      secondaryUrl: "https://lennertvhoy.github.io/Lenny_Guides/book/#audio-guide",
      secondaryLabel: "Listen (37m)",
      edges: ["studystate", "cognitionstate", "rocm-gpu-tts", "lenny-guides", "governing-ai-agents", "field-notes"]
    },
    "field-notes": {
      title: "Field Notes (Static HTML Essays)",
      short: "Field Notes",
      layer: "Almanac, Monograph & Book",
      stack: "Static HTML · Zero Tracking",
      desc: "Standalone deep-dive technical essays on local AI, agents, and isolated consumer-GPU setups — starting with An Autonomous, Tor-Routed AI Agent on a Consumer GPU.",
      cardId: "repo-field-notes",
      guideUrl: "https://lennertvhoy.github.io/field-notes/",
      guideLabel: "Read Field Notes",
      primaryUrl: "https://github.com/lennertvhoy/field-notes",
      primaryLabel: "Repository",
      edges: ["rocm-gpu-tts", "lenny-guides", "governing-ai-agents", "the-last-light"]
    },
    "cidr-converter": {
      title: "LenniesAmazingCIDRConverter",
      short: "CIDRConverter",
      layer: "Almanac, Monograph & Book",
      stack: "PowerShell 7 · VLSM",
      desc: "Dutch PowerShell 7 CLI that calculates equal-split, host-based, and VLSM IPv4 subnets step by step with a built-in student self-check.",
      cardId: "repo-cidr-converter",
      guideUrl: "https://lennertvhoy.github.io/Lenny_Guides/teaching/hands-on-labs-and-checklists/",
      guideLabel: "Field Guide",
      primaryUrl: "https://github.com/lennertvhoy/LenniesAmazingCIDRConverter",
      primaryLabel: "Repository",
      edges: ["studystate", "lenny-guides"]
    }
  };

  var archShell = document.getElementById("arch-shell");
  var archCanvas = document.getElementById("arch-canvas");
  var archWires = document.getElementById("arch-wires");
  var archInspector = document.getElementById("arch-inspector");
  var archButtons = Array.prototype.slice.call(document.querySelectorAll(".arch-node"));
  var archDetailLayer = document.getElementById("arch-detail-layer");
  var archDetailStack = document.getElementById("arch-detail-stack");
  var archDetailTitle = document.getElementById("arch-detail-title");
  var archDetailDesc = document.getElementById("arch-detail-desc");
  var archEdgeChips = document.getElementById("arch-edge-chips");
  var archActions = document.getElementById("arch-inspector-actions");

  var selectedNodeId = "projectstate";
  var hoveredNodeId = null;
  var wirePairs = [];

  function getUniqueWirePairs() {
    var seen = {};
    var pairs = [];
    Object.keys(ARCH_NODES).forEach(function (sourceId) {
      ARCH_NODES[sourceId].edges.forEach(function (targetId) {
        if (!ARCH_NODES[targetId]) {
          return;
        }
        var key = sourceId < targetId ? sourceId + "|" + targetId : targetId + "|" + sourceId;
        if (!seen[key]) {
          seen[key] = true;
          pairs.push([sourceId, targetId]);
        }
      });
    });
    return pairs;
  }

  function isMobileArchLayout() {
    return window.innerWidth <= 960;
  }

  function placeInspectorForViewport(nodeId, shouldScroll) {
    if (!archInspector || !archShell) {
      return;
    }
    if (isMobileArchLayout()) {
      var targetBtn = archCanvas ? archCanvas.querySelector('.arch-node[data-node="' + nodeId + '"]') : null;
      if (targetBtn && targetBtn.parentNode) {
        if (targetBtn.nextSibling !== archInspector) {
          targetBtn.parentNode.insertBefore(archInspector, targetBtn.nextSibling);
        }
        archInspector.classList.add("is-inline-mobile");
        if (shouldScroll) {
          archInspector.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }
    } else {
      if (archInspector.parentNode !== archShell) {
        archShell.appendChild(archInspector);
      }
      archInspector.classList.remove("is-inline-mobile");
    }
  }

  function roundedOrthPath(points, radius) {
    if (points.length < 2) {
      return "";
    }
    var d = "M " + points[0][0].toFixed(1) + " " + points[0][1].toFixed(1);
    for (var i = 1; i < points.length - 1; i += 1) {
      var p0 = points[i - 1];
      var p1 = points[i];
      var p2 = points[i + 1];
      var v1x = p1[0] - p0[0];
      var v1y = p1[1] - p0[1];
      var v2x = p2[0] - p1[0];
      var v2y = p2[1] - p1[1];
      var len1 = Math.hypot(v1x, v1y);
      var len2 = Math.hypot(v2x, v2y);
      var r = Math.min(radius, len1 / 2, len2 / 2);
      if (r < 0.5) {
        d += " L " + p1[0].toFixed(1) + " " + p1[1].toFixed(1);
        continue;
      }
      var startX = p1[0] - (v1x / len1) * r;
      var startY = p1[1] - (v1y / len1) * r;
      var endX = p1[0] + (v2x / len2) * r;
      var endY = p1[1] + (v2y / len2) * r;
      d += " L " + startX.toFixed(1) + " " + startY.toFixed(1);
      d += " Q " + p1[0].toFixed(1) + " " + p1[1].toFixed(1) + " " + endX.toFixed(1) + " " + endY.toFixed(1);
    }
    var last = points[points.length - 1];
    d += " L " + last[0].toFixed(1) + " " + last[1].toFixed(1);
    return d;
  }

  function renderArchWires() {
    if (!archCanvas || !archWires) {
      return;
    }
    if (isMobileArchLayout()) {
      while (archWires.firstChild) {
        archWires.removeChild(archWires.firstChild);
      }
      return;
    }

    var canvasRect = archCanvas.getBoundingClientRect();
    if (!canvasRect.width || !canvasRect.height) {
      return;
    }

    var layers = Array.prototype.slice.call(archCanvas.querySelectorAll(".arch-layer"));
    var colBounds = layers.map(function (layer) {
      var r = layer.getBoundingClientRect();
      return {
        left: r.left - canvasRect.left,
        right: r.right - canvasRect.left,
        top: r.top - canvasRect.top,
        bottom: r.bottom - canvasRect.top
      };
    });

    // Inter-column gutters: index i = center between col i and col i+1
    var interGutters = [];
    for (var c = 0; c < colBounds.length - 1; c += 1) {
      interGutters.push((colBounds[c].right + colBounds[c + 1].left) / 2);
    }

    var nodeMeta = {};
    layers.forEach(function (layer, colIdx) {
      var btns = Array.prototype.slice.call(layer.querySelectorAll(".arch-node"));
      btns.forEach(function (btn, rowIdx) {
        var r = btn.getBoundingClientRect();
        nodeMeta[btn.getAttribute("data-node")] = {
          col: colIdx,
          row: rowIdx,
          left: r.left - canvasRect.left,
          right: r.right - canvasRect.left,
          top: r.top - canvasRect.top,
          bottom: r.bottom - canvasRect.top,
          cy: r.top - canvasRect.top + r.height / 2
        };
      });
    });

    if (wirePairs.length === 0) {
      wirePairs = getUniqueWirePairs();
    }

    var svgNS = "http://www.w3.org/2000/svg";
    archWires.setAttribute("viewBox", "0 0 " + Math.round(canvasRect.width) + " " + Math.round(canvasRect.height));
    while (archWires.firstChild) {
      archWires.removeChild(archWires.firstChild);
    }

    var topLaneCounter = 0;
    var bottomLaneCounter = 0;
    var sameColCounter = {};
    var canvasMidY = canvasRect.height / 2;

    wirePairs.forEach(function (pair) {
      var ma = nodeMeta[pair[0]];
      var mb = nodeMeta[pair[1]];
      if (!ma || !mb) {
        return;
      }

      // Normalize left-to-right ordering
      var left = ma.col <= mb.col ? ma : mb;
      var right = ma.col <= mb.col ? mb : ma;
      var colDiff = right.col - left.col;
      var pathData = "";

      if (colDiff === 0) {
        // Same-column edge: route cleanly inside the column's outer gutter, never through card text.
        var colKey = String(left.col);
        sameColCounter[colKey] = (sameColCounter[colKey] || 0) + 1;
        var slot = sameColCounter[colKey];
        var useLeftSide = left.col === colBounds.length - 1;
        var anchorX = useLeftSide ? left.left : left.right;
        var bow = (useLeftSide ? -1 : 1) * (10 + (slot % 3) * 5);
        var gx = anchorX + bow;
        pathData = roundedOrthPath([
          [anchorX, left.cy],
          [gx, left.cy],
          [gx, right.cy],
          [anchorX, right.cy]
        ], 7);
      } else if (colDiff === 1) {
        // Adjacent columns: smooth S-curve strictly inside the inter-column gutter.
        var ax = left.right;
        var ay = left.cy;
        var bx = right.left;
        var by = right.cy;
        var midX = interGutters[left.col] || (ax + bx) / 2;
        pathData = "M " + ax.toFixed(1) + " " + ay.toFixed(1) +
          " C " + midX.toFixed(1) + " " + ay.toFixed(1) +
          ", " + midX.toFixed(1) + " " + by.toFixed(1) +
          ", " + bx.toFixed(1) + " " + by.toFixed(1);
      } else {
        // Skip-column edge (|colA - colB| > 1): route via top or bottom outer bus channel!
        var avgY = (left.cy + right.cy) / 2;
        var routeTop = avgY <= canvasMidY;
        var busY;
        if (routeTop) {
          busY = 10 + (topLaneCounter % 4) * 5;
          topLaneCounter += 1;
        } else {
          busY = canvasRect.height - 10 - (bottomLaneCounter % 4) * 5;
          bottomLaneCounter += 1;
        }

        // Exit right side of left card into its right gutter; enter left side of right card from its left gutter.
        var gxLeft = (interGutters[left.col] || (left.right + 12)) - 4 + ((topLaneCounter + bottomLaneCounter) % 3) * 3;
        var gxRight = (interGutters[right.col - 1] || (right.left - 12)) + 4 - ((topLaneCounter + bottomLaneCounter) % 3) * 3;

        pathData = roundedOrthPath([
          [left.right, left.cy],
          [gxLeft, left.cy],
          [gxLeft, busY],
          [gxRight, busY],
          [gxRight, right.cy],
          [right.left, right.cy]
        ], 8);
      }

      var path = document.createElementNS(svgNS, "path");
      path.setAttribute("d", pathData);
      path.setAttribute("class", "arch-wire");
      path.setAttribute("data-a", pair[0]);
      path.setAttribute("data-b", pair[1]);
      archWires.appendChild(path);
    });

    applyArchHighlight();
  }

  function applyArchHighlight() {
    var focusId = hoveredNodeId || selectedNodeId;
    var activeSpec = ARCH_NODES[focusId];
    var connectedSet = {};

    if (activeSpec) {
      connectedSet[focusId] = true;
      activeSpec.edges.forEach(function (edgeId) {
        connectedSet[edgeId] = true;
      });
    }

    archButtons.forEach(function (btn) {
      var id = btn.getAttribute("data-node");
      var isSelected = id === selectedNodeId;
      var isConnected = Boolean(activeSpec && id !== focusId && connectedSet[id]);
      var isDimmed = Boolean(activeSpec && !connectedSet[id]);

      btn.classList.toggle("is-selected", isSelected);
      btn.classList.toggle("is-connected", isConnected || (id === focusId && id !== selectedNodeId));
      btn.classList.toggle("is-dimmed", isDimmed);
      btn.setAttribute("aria-pressed", String(isSelected));
    });

    if (archWires) {
      var wires = archWires.querySelectorAll(".arch-wire");
      wires.forEach(function (wire) {
        var a = wire.getAttribute("data-a");
        var b = wire.getAttribute("data-b");
        var touchesFocus = Boolean(activeSpec && (a === focusId || b === focusId));
        wire.classList.toggle("is-active", touchesFocus);
        wire.classList.toggle("is-dimmed", Boolean(activeSpec && !touchesFocus));
      });
    }
  }

  function createLinkEl(href, text, className) {
    var a = document.createElement("a");
    a.href = href;
    a.rel = "noopener noreferrer";
    a.className = className;
    a.textContent = text;
    return a;
  }

  function buildMapNodeUrl(nodeId) {
    var base = window.location.href.split("#")[0].split("?")[0];
    if (window.location.origin && window.location.origin !== "null") {
      base = window.location.origin + window.location.pathname;
    }
    return base + "#map-" + encodeURIComponent(nodeId);
  }

  function copyTextToClipboard(text, onDone) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(text).then(function () {
        onDone(true);
      }, function () {
        fallbackCopyText(text, onDone);
      });
      return;
    }
    fallbackCopyText(text, onDone);
  }

  function fallbackCopyText(text, onDone) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      onDone(Boolean(ok));
    } catch (e) {
      onDone(false);
    }
  }

  function syncMapHash(nodeId) {
    if (!window.history || typeof window.history.replaceState !== "function") {
      return;
    }
    try {
      var url = new URL(window.location.href);
      url.hash = "#map-" + nodeId;
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch (e) {
      // Ignore history errors on file://
    }
  }

  function selectArchNode(nodeId, userTriggered, updateHash) {
    var spec = ARCH_NODES[nodeId];
    if (!spec) {
      return;
    }
    selectedNodeId = nodeId;
    applyArchHighlight();

    if (archDetailLayer) {
      archDetailLayer.textContent = spec.layer;
    }
    if (archDetailStack) {
      archDetailStack.textContent = spec.stack;
    }
    if (archDetailTitle) {
      archDetailTitle.textContent = spec.title;
    }
    if (archDetailDesc) {
      archDetailDesc.textContent = spec.desc;
    }

    if (archEdgeChips) {
      while (archEdgeChips.firstChild) {
        archEdgeChips.removeChild(archEdgeChips.firstChild);
      }
      spec.edges.forEach(function (edgeId) {
        var target = ARCH_NODES[edgeId];
        if (!target) {
          return;
        }
        var chip = document.createElement("button");
        chip.type = "button";
        chip.className = "arch-edge-chip";
        chip.textContent = target.short;
        chip.addEventListener("click", function () {
          selectArchNode(edgeId, true, true);
        });
        archEdgeChips.appendChild(chip);
      });
    }

    if (archActions) {
      while (archActions.firstChild) {
        archActions.removeChild(archActions.firstChild);
      }
      if (spec.guideUrl) {
        archActions.appendChild(createLinkEl(spec.guideUrl, (spec.guideLabel || "Field Guide") + " ->", "btn btn-primary btn-sm"));
      }
      if (spec.primaryUrl) {
        archActions.appendChild(createLinkEl(spec.primaryUrl, spec.primaryLabel || "Repository", "btn btn-secondary btn-sm"));
      }
      if (spec.secondaryUrl) {
        archActions.appendChild(createLinkEl(spec.secondaryUrl, spec.secondaryLabel || "Live", "card-link"));
      }
      if (spec.cardId) {
        var jumpBtn = document.createElement("button");
        jumpBtn.type = "button";
        jumpBtn.className = "card-link card-link--muted";
        jumpBtn.textContent = "Jump to card ↑";
        jumpBtn.addEventListener("click", function () {
          focusCardById(spec.cardId);
        });
        archActions.appendChild(jumpBtn);
      }
      var copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "arch-copy-btn";
      copyBtn.setAttribute("aria-label", "Copy direct link to " + spec.title + " in the System Map");
      copyBtn.textContent = "Copy link";
      copyBtn.addEventListener("click", function () {
        var targetUrl = buildMapNodeUrl(nodeId);
        syncMapHash(nodeId);
        copyTextToClipboard(targetUrl, function (ok) {
          copyBtn.textContent = ok ? "Copied ✓" : "Link ready";
          copyBtn.classList.add("is-copied");
          window.setTimeout(function () {
            copyBtn.textContent = "Copy link";
            copyBtn.classList.remove("is-copied");
          }, 1800);
        });
      });
      archActions.appendChild(copyBtn);
    }

    if (updateHash) {
      syncMapHash(nodeId);
    }

    placeInspectorForViewport(nodeId, Boolean(userTriggered));
  }

  archButtons.forEach(function (btn) {
    var nodeId = btn.getAttribute("data-node");
    btn.addEventListener("click", function () {
      selectArchNode(nodeId, true, true);
    });
    btn.addEventListener("mouseenter", function () {
      hoveredNodeId = nodeId;
      applyArchHighlight();
    });
    btn.addEventListener("mouseleave", function () {
      hoveredNodeId = null;
      applyArchHighlight();
    });
  });

  if (archCanvas) {
    selectArchNode(selectedNodeId, false, false);
    window.requestAnimationFrame(renderArchWires);
    if (typeof ResizeObserver === "function") {
      var resizeObserver = new ResizeObserver(function () {
        placeInspectorForViewport(selectedNodeId, false);
        window.requestAnimationFrame(renderArchWires);
      });
      resizeObserver.observe(archCanvas);
    } else {
      window.addEventListener("resize", function () {
        placeInspectorForViewport(selectedNodeId, false);
        renderArchWires();
      });
    }
  }

  function restoreUrlState(shouldScroll) {
    try {
      var params = new URLSearchParams(window.location.search);
      var catParam = normalizeCategorySlug(params.get("category"));
      if (catParam) {
        activeCategory = catParam;
        applyCatalogFilters();
      }
    } catch (e) {
      // Ignore malformed query string
    }

    var hash = window.location.hash || "";
    if (!hash) {
      return;
    }
    var rawId = hash.slice(1);
    if (rawId.indexOf("map-") === 0) {
      var mapNodeId = decodeURIComponent(rawId.slice(4));
      if (ARCH_NODES[mapNodeId]) {
        selectArchNode(mapNodeId, false, false);
        if (shouldScroll) {
          var ecoEl = document.getElementById("ecosystem");
          if (ecoEl) {
            ecoEl.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }
      }
      return;
    }

    if (rawId === "blueprints") {
      var catSection = document.getElementById("catalog");
      if (catSection && shouldScroll) {
        catSection.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return;
    }

    if (rawId.indexOf("repo-") === 0 || rawId.indexOf("lab-") === 0 || rawId.indexOf("card-") === 0) {
      focusCardById(rawId);
    }
  }

  restoreUrlState(true);
  window.addEventListener("hashchange", function () {
    restoreUrlState(true);
  });
  window.addEventListener("popstate", function () {
    restoreUrlState(false);
  });

  /* ---------------- Sumi-Cosmos Interactive Pass Comparison Lightbox ---------------- */

  var sumiLightbox = document.getElementById("sumi-lightbox");
  var sumiLightboxClose = document.getElementById("sumi-lightbox-close");
  var sumiLightboxSub = document.getElementById("sumi-lightbox-sub");
  var sumiPassPills = document.getElementById("sumi-pass-pills");
  var sumiPassStage = document.getElementById("sumi-pass-stage");
  var sumiLayerBefore = document.getElementById("sumi-layer-before");
  var sumiImgBefore = document.getElementById("sumi-img-before");
  var sumiImgAfter = document.getElementById("sumi-img-after");
  var sumiLabelBefore = document.getElementById("sumi-label-before");
  var sumiLabelAfter = document.getElementById("sumi-label-after");
  var sumiDivider = document.getElementById("sumi-divider");
  var sumiSlider = document.getElementById("sumi-slider");
  var sumiSliderVal = document.getElementById("sumi-slider-val");
  var sumiTriggers = Array.prototype.slice.call(document.querySelectorAll("[data-open-sumi-lightbox]"));

  var sumiManifestLoaded = false;
  var sumiLastFocused = null;
  var sumiDragging = false;

  function setSumiSplit(pct) {
    var clamped = Math.max(0, Math.min(100, Math.round(pct)));
    if (sumiLayerBefore) {
      sumiLayerBefore.style.clipPath = "inset(0 " + (100 - clamped) + "% 0 0)";
    }
    if (sumiDivider) {
      sumiDivider.style.left = clamped + "%";
    }
    if (sumiSlider) {
      sumiSlider.value = String(clamped);
    }
    if (sumiSliderVal) {
      sumiSliderVal.textContent = clamped + "%";
    }
  }

  function resolveSumiPath(p) {
    if (!p) {
      return "assets/sumi-cosmos.webp";
    }
    if (/^(https?:|\/|assets\/)/.test(p)) {
      return p;
    }
    return "assets/sumi-passes/" + p.replace(/^\.\//, "");
  }

  function applySumiFallbackMode() {
    if (sumiImgAfter) {
      sumiImgAfter.src = "assets/sumi-cosmos.webp";
    }
    if (sumiImgBefore) {
      sumiImgBefore.src = "assets/sumi-cosmos.webp";
    }
    if (sumiLayerBefore) {
      sumiLayerBefore.classList.add("pass-layer--relief");
    }
    if (sumiLabelBefore) {
      sumiLabelBefore.textContent = "Relief / Luminance Analysis";
    }
    if (sumiLabelAfter) {
      sumiLabelAfter.textContent = "Final 4K Sumi-e Composite";
    }
    if (sumiPassPills) {
      while (sumiPassPills.firstChild) {
        sumiPassPills.removeChild(sumiPassPills.firstChild);
      }
      var pill = document.createElement("button");
      pill.type = "button";
      pill.className = "pass-pill is-active";
      pill.textContent = "Relief Luminance vs Composite";
      sumiPassPills.appendChild(pill);
    }
  }

  function normalizeManifestPasses(data) {
    if (!data) {
      return [];
    }
    var list = Array.isArray(data)
      ? data
      : (data.passes || data.items || data.layers || []);
    if (!Array.isArray(list)) {
      return [];
    }
    return list
      .map(function (entry, idx) {
        if (typeof entry === "string") {
          return { label: "Pass " + (idx + 1), src: resolveSumiPath(entry), caption: "" };
        }
        if (!entry || typeof entry !== "object") {
          return null;
        }
        var rawSrc = entry.src || entry.file || entry.path || entry.url || entry.image;
        if (!rawSrc) {
          return null;
        }
        return {
          label: entry.label || entry.name || entry.title || entry.id || ("Pass " + (idx + 1)),
          src: resolveSumiPath(String(rawSrc)),
          caption: entry.caption || entry.description || "",
          detail: Boolean(entry.detail)
        };
      })
      .filter(Boolean);
  }

  function setSumiCompareChrome(isCompare) {
    if (sumiDivider) {
      sumiDivider.hidden = !isCompare;
    }
    if (sumiLabelAfter) {
      sumiLabelAfter.hidden = !isCompare;
    }
    if (sumiSlider && sumiSlider.parentElement) {
      sumiSlider.parentElement.style.visibility = isCompare ? "visible" : "hidden";
    }
    if (!isCompare) {
      if (sumiLayerBefore) {
        sumiLayerBefore.style.clipPath = "inset(0 0 0 0)";
      }
    } else {
      setSumiSplit(sumiSlider ? Number(sumiSlider.value) : 50);
    }
  }

  function loadSumiManifest() {
    if (sumiManifestLoaded) {
      return;
    }
    sumiManifestLoaded = true;
    if (typeof window.fetch !== "function") {
      applySumiFallbackMode();
      return;
    }

    window.fetch("assets/sumi-passes/manifest.json", { cache: "no-cache" })
      .then(function (resp) {
        if (!resp.ok) {
          throw new Error("manifest not present");
        }
        return resp.json();
      })
      .then(function (data) {
        var passes = normalizeManifestPasses(data);
        var alignedPasses = passes.filter(function (p) { return !p.detail; });
        var detailPasses = passes.filter(function (p) { return p.detail; });
        if (alignedPasses.length < 2) {
          applySumiFallbackMode();
          return;
        }
        var finalPass = alignedPasses[alignedPasses.length - 1];
        var beforePasses = alignedPasses.slice(0, alignedPasses.length - 1);

        if (sumiImgAfter) {
          sumiImgAfter.src = finalPass.src;
          sumiImgAfter.alt = finalPass.label;
        }
        if (sumiLabelAfter) {
          sumiLabelAfter.textContent = finalPass.label;
        }
        if (sumiLayerBefore) {
          sumiLayerBefore.classList.remove("pass-layer--relief");
        }

        function selectPass(pass, activeBtn) {
          if (sumiImgBefore) {
            sumiImgBefore.src = pass.src;
            sumiImgBefore.alt = pass.label;
          }
          if (sumiLabelBefore) {
            sumiLabelBefore.textContent = pass.label;
          }
          if (sumiLightboxSub && pass.caption) {
            sumiLightboxSub.textContent = pass.caption;
          }
          setSumiCompareChrome(!pass.detail);
          if (sumiPassPills) {
            sumiPassPills.querySelectorAll(".pass-pill").forEach(function (b) {
              b.classList.toggle("is-active", b === activeBtn);
              b.setAttribute("aria-pressed", String(b === activeBtn));
            });
          }
        }

        if (sumiPassPills) {
          while (sumiPassPills.firstChild) {
            sumiPassPills.removeChild(sumiPassPills.firstChild);
          }
          var selectable = beforePasses.concat(detailPasses);
          selectable.forEach(function (pass, idx) {
            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "pass-pill" + (idx === 0 ? " is-active" : "");
            btn.setAttribute("aria-pressed", String(idx === 0));
            btn.textContent = pass.label;
            btn.addEventListener("click", function () {
              selectPass(pass, btn);
            });
            sumiPassPills.appendChild(btn);
            if (idx === 0) {
              selectPass(pass, btn);
            }
          });
        }
      })
      .catch(function () {
        applySumiFallbackMode();
      });
  }

  function openSumiLightbox() {
    if (!sumiLightbox) {
      return;
    }
    sumiLastFocused = document.activeElement;
    loadSumiManifest();
    setSumiSplit(50);
    if (!sumiLightbox.open) {
      sumiLightbox.showModal();
    }
    if (sumiSlider) {
      sumiSlider.focus();
    }
  }

  function closeSumiLightbox() {
    if (!sumiLightbox) {
      return;
    }
    if (sumiLightbox.open) {
      sumiLightbox.close();
    }
    if (sumiLastFocused && typeof sumiLastFocused.focus === "function") {
      sumiLastFocused.focus();
      sumiLastFocused = null;
    }
  }

  sumiTriggers.forEach(function (btn) {
    btn.addEventListener("click", openSumiLightbox);
  });

  if (sumiLightboxClose) {
    sumiLightboxClose.addEventListener("click", closeSumiLightbox);
  }

  if (sumiLightbox) {
    sumiLightbox.addEventListener("click", function (e) {
      if (e.target === sumiLightbox) {
        closeSumiLightbox();
      }
    });
    sumiLightbox.addEventListener("cancel", function (e) {
      e.preventDefault();
      closeSumiLightbox();
    });
  }

  if (sumiSlider) {
    sumiSlider.addEventListener("input", function () {
      setSumiSplit(Number(sumiSlider.value));
    });
  }

  if (sumiPassStage) {
    function updateSplitFromPointer(clientX) {
      var rect = sumiPassStage.getBoundingClientRect();
      if (!rect.width) {
        return;
      }
      var pct = ((clientX - rect.left) / rect.width) * 100;
      setSumiSplit(pct);
    }

    sumiPassStage.addEventListener("pointerdown", function (e) {
      if (sumiDivider && sumiDivider.hidden) {
        return;
      }
      sumiDragging = true;
      updateSplitFromPointer(e.clientX);
      if (sumiPassStage.setPointerCapture) {
        try {
          sumiPassStage.setPointerCapture(e.pointerId);
        } catch (err) {
          // Ignore capture errors
        }
      }
    });

    sumiPassStage.addEventListener("pointermove", function (e) {
      if (!sumiDragging) {
        return;
      }
      updateSplitFromPointer(e.clientX);
    });

    sumiPassStage.addEventListener("pointerup", function () {
      sumiDragging = false;
    });

    sumiPassStage.addEventListener("pointercancel", function () {
      sumiDragging = false;
    });
  }

  /* ---------------- Symptom Diagnostic Index + Grouped Command Palette (/, Ctrl+K, Meta+K) ---------------- */

  var EVIDENCE_CRITERIA = {
    "Measured": "Measured: published method, environment, sample size, and recorded results.",
    "Reproduced": "Reproduced: independent rerun with comparable results and linked evidence.",
    "Heuristic": "Heuristic: practitioner guidance with explicitly stated limitations."
  };

  var SYMPTOM_INDEX = [
    {
      id: "diag-rules-vanish",
      symptom: "Rules vanish mid-session",
      aliases: ["agent forgets earlier decisions", "instructions ignored", "constraints dropped after compaction", "context drift", "agents.md ignored"],
      cause: "Static prompt rules decay as chat history fills or compacts; only deterministic host hooks survive turn 20+.",
      firstTest: "Check if the rule lives only in prompt prose or in a PreToolUse/Stop hook (measured 0/3 -> 3/3 retention once moved to hooks).",
      evidence: "Measured",
      sourceUrl: "https://lennertvhoy.github.io/Lenny_Guides/prompts/agent-failure-modes/#hooks",
      labUrl: "https://lennertvhoy.github.io/Lenny_Guides/workflows/projectstate/",
      labLabel: "ProjectState Guide",
      reviewedAt: "2026-12-13"
    },
    {
      id: "diag-tests-green-bug-shipped",
      symptom: "Tests green, bug shipped",
      aliases: ["mock passed real path broke", "correlated verifier", "agent wrote its own tests", "false green ci", "tautological tests", "mutation survived"],
      cause: "The same model or context wrote both implementation and assertions, sharing blind spots and mocking away the real boundary.",
      firstTest: "Inject one deliberate mutant into boundary logic and rerun the suite; if tests stay green, separate author and verifier.",
      evidence: "Reproduced",
      sourceUrl: "https://lennertvhoy.github.io/Lenny_Guides/prompts/correlated-verifier-problem/",
      labUrl: "https://lennertvhoy.github.io/Lenny_Guides/interactive/mutation-testing-lab/",
      labLabel: "Mutation Lab",
      reviewedAt: "2026-12-13"
    },
    {
      id: "diag-quota-vanishing-fast",
      symptom: "Quota vanishing fast",
      aliases: ["burning tokens", "context burn", "5h window hit 90%", "153m tokens", "subagent fanout spike", "cost explosion", "408:1"],
      cause: "Long sessions resend full context every turn (measured 408:1 read/write tax) and parallel sub-agents hit 15m telemetry lag.",
      firstTest: "Divide total input/cache-read tokens by output tokens; above 150:1, checkpoint state to disk and start a fresh session.",
      evidence: "Measured",
      sourceUrl: "https://lennertvhoy.github.io/Lenny_Guides/prompts/agent-failure-modes/",
      labUrl: "https://lennertvhoy.github.io/Lenny_Guides/interactive/context-burn-simulator/",
      labLabel: "Context-Burn Lab",
      reviewedAt: "2026-12-13"
    },
    {
      id: "diag-unrequested-gates",
      symptom: "Agent stalls behind unrequested gates",
      aliases: ["dry run by default", "asks permission every step", "too many guardrails", "safe and doing nothing", "shadow mode"],
      cause: "Agents invent dry-run flags, daily caps, or confirmation loops not requested in the brief, halting end-to-end delivery.",
      firstTest: "Grep new config for dry_run, shadow, allowlist, or invented caps; verify a real end-to-end run receipt exists.",
      evidence: "Reproduced",
      sourceUrl: "https://lennertvhoy.github.io/Lenny_Guides/prompts/field-prompting-techniques/#5-authority-flip",
      labUrl: "https://lennertvhoy.github.io/Lenny_Guides/prompts/field-prompting-techniques/",
      labLabel: "Field Prompting",
      reviewedAt: "2026-12-13"
    },
    {
      id: "diag-prompt-bloat",
      symptom: "Longer prompts produce worse agent steering",
      aliases: ["wall of text prompt", "agent misses point", "how long should steering prompts be", "prompt bloat", "17 words"],
      cause: "Multi-paragraph steering dilutes the active constraint; across 129 real sessions (566 turns), effective steering had a 17-word median.",
      firstTest: "Cut the steering turn to one error class, one scope boundary, and one observable receipt in <= 35 words.",
      evidence: "Measured",
      sourceUrl: "https://lennertvhoy.github.io/Lenny_Guides/prompts/field-prompting-techniques/",
      labUrl: "https://lennertvhoy.github.io/Lenny_Guides/prompts/prompt-patterns/",
      labLabel: "Prompt Armory",
      reviewedAt: "2026-12-13"
    },
    {
      id: "diag-wrong-model-tier",
      symptom: "Expensive frontier model wasted on mechanical toil",
      aliases: ["model routing", "when to use local model vs frontier", "bulk worker lane", "compute routing", "delegation"],
      cause: "Sending inventories, renames, or log sweeps to frontier reasoning models drains quotas without improving output quality.",
      firstTest: "Score the task on reversibility, stakes, and judgment; move deterministic checks to scripts and bulk work to worker lanes.",
      evidence: "Heuristic",
      sourceUrl: "https://lennertvhoy.github.io/Lenny_Guides/local-ai/local-vs-cloud-routing/",
      labUrl: "https://lennertvhoy.github.io/Lenny_Guides/interactive/delegation-router/",
      labLabel: "Delegation Router",
      reviewedAt: "2026-12-13"
    },
    {
      id: "diag-study-illusion",
      symptom: "Passed practice quiz once, forgot by exam day",
      aliases: ["cramming forgets", "fsrs decay", "lucky guess promoted", "spaced repetition failure", "studystate readiness"],
      cause: "Single-trial recognition promotes lucky guesses before memory stability survives multi-week decay.",
      firstTest: "Scrub 30 days forward in the FSRS-5 visualizer and require independent recall receipts before marking a topic ready.",
      evidence: "Measured",
      sourceUrl: "https://lennertvhoy.github.io/Lenny_Guides/workflows/studystate/",
      labUrl: "https://lennertvhoy.github.io/Lenny_Guides/interactive/fsrs-readiness-visualizer/",
      labLabel: "FSRS-5 Lab",
      reviewedAt: "2026-12-13"
    },
    {
      id: "diag-vram-oom",
      symptom: "Local GPU inference hangs or starves desktop VRAM",
      aliases: ["rocm oom", "vram leak", "gpu tts freezes", "amd rocm crash", "local tts memory"],
      cause: "Resident inference daemons hold gigabytes of VRAM indefinitely and collide with interactive GPU workloads.",
      firstTest: "Check free VRAM admission before model load and move idle daemons to socket-activated unload timers.",
      evidence: "Reproduced",
      sourceUrl: "https://lennertvhoy.github.io/Lenny_Guides/local-ai/rocm-local-tts-and-vram/",
      labUrl: "https://github.com/lennertvhoy/rocm-gpu-tts",
      labLabel: "rocm-gpu-tts",
      reviewedAt: "2026-12-13"
    },
    {
      id: "diag-wayland-accel",
      symptom: "Custom mouse acceleration curve breaks under Wayland",
      aliases: ["raw accel wayland", "libinput curve", "evdev grab stuck", "hyprland mouse sensitivity"],
      cause: "Wayland compositors restrict pointer injection and naive evdev grabs can lock input if the daemon crashes.",
      firstTest: "Verify uaccess udev permissions and test fail-safe ungrab on SIGTERM before tuning curves in the 3D benchmark.",
      evidence: "Reproduced",
      sourceUrl: "https://lennertvhoy.github.io/Lenny_Guides/linux/wayland-raw-accel-and-input/",
      labUrl: "https://lennertvhoy.github.io/wayland-raw-accel/",
      labLabel: "3D Benchmark",
      reviewedAt: "2026-12-13"
    },
    {
      id: "diag-vpn-tailscale",
      symptom: "VPN kill switch drops Tailscale and local SSH",
      aliases: ["mullvad tailscale conflict", "wireguard routing loop", "split tunnel broken", "lan unreachable behind vpn"],
      cause: "Strict VPN firewall rules drop Tailscale CGNAT and local subnet traffic unless routing policy explicitly exempts them.",
      firstTest: "Inspect active policy routing rules and verify Tailscale peer reachability while public egress still exits via VPN.",
      evidence: "Reproduced",
      sourceUrl: "https://lennertvhoy.github.io/Lenny_Guides/systems/mullvad-and-tailscale/",
      labUrl: "https://lennertvhoy.github.io/Lenny_Guides/diagnostics/",
      labLabel: "Diagnostics",
      reviewedAt: "2026-12-13"
    }
  ];

  var CMDK_GROUPS = [
    { id: "diagnoses", label: "Diagnoses" },
    { id: "experiments", label: "Experiments" },
    { id: "reading", label: "Reading" },
    { id: "source", label: "Source" }
  ];

  var CMDK_BASE_ITEMS = [
    // Interactive Labs (Experiments)
    {
      id: "lab-mutation-testing",
      kind: "Lab",
      title: "Would Your Tests Catch This? — Mutation Testing Lab",
      sub: "Inject real bugs into green suites and watch correlated assertions miss them",
      tags: "interactive mutation testing lab correlated verifier bugs assertions verification green tests",
      url: "https://lennertvhoy.github.io/Lenny_Guides/interactive/mutation-testing-lab/",
      dest: "Launch ↗"
    },
    {
      id: "lab-context-burn",
      kind: "Lab",
      title: "Context-Burn & Quota-Trap Simulator",
      sub: "Replay the 623-turn 153M-token loop, 120t checkpoints & 15m telemetry lag",
      tags: "interactive simulator context burn quota tokens 153m 408:1 checkpoints lag",
      url: "https://lennertvhoy.github.io/Lenny_Guides/interactive/context-burn-simulator/",
      dest: "Launch ↗"
    },
    {
      id: "lab-fsrs-visualizer",
      kind: "Lab",
      title: "FSRS-5 Memory Decay Visualizer",
      sub: "19-parameter fsrs-rs forgetting curves, conservative readiness & 400-day clock offset",
      tags: "interactive fsrs spaced repetition study memory decay readiness yaml",
      url: "https://lennertvhoy.github.io/Lenny_Guides/interactive/fsrs-readiness-visualizer/",
      dest: "Launch ↗"
    },
    {
      id: "lab-delegation-router",
      kind: "Lab",
      title: "Conscious Delegation & Compute Router",
      sub: "Score tasks across scripts, bulk workers, frontier review & human judgment",
      tags: "interactive router compute delegation routing llm cost model",
      url: "https://lennertvhoy.github.io/Lenny_Guides/interactive/delegation-router/",
      dest: "Launch ↗"
    },
    {
      id: "lab-aim-benchmark",
      kind: "Lab",
      title: "Wayland Raw-Accel Web Benchmark",
      sub: "Playable 3D Canvas aim benchmark for mouse acceleration curves",
      tags: "3d aim benchmark wayland raw accel sensitivity canvas interactive playable",
      url: "https://lennertvhoy.github.io/wayland-raw-accel/",
      dest: "Launch ↗"
    },
    {
      id: "lab-sumi-inspector",
      kind: "Lab",
      title: "sumi-cosmos Pass Comparison Lightbox",
      sub: "Interactive before/after slider comparing relief geometry and final sumi-e composite",
      tags: "sumi cosmos blender relief pass slider lightbox generative art",
      action: "sumi-lightbox",
      dest: "Inspect ↗"
    },
    {
      id: "lab-timeline",
      kind: "Lab",
      title: "2022–2026 Builder Timeline",
      sub: "Interactive four-year chronicle across AI, Linux, local hardware & teaching",
      tags: "timeline history 2022 2023 2024 2025 2026 milestones interactive",
      url: "https://lennertvhoy.github.io/Lenny_Guides/interactive/timeline/",
      dest: "Launch ↗"
    },

    // Field Manual, Monograph & Open Book
    {
      id: "kb-almanac",
      kind: "Manual",
      title: "Lenny Guides — Builder's Almanac",
      sub: "55+ EN guides & 18 NL flagship pages on AI workflows, Linux & local AI",
      tags: "lenny guides almanac field manual mkdocs en nl",
      url: "https://lennertvhoy.github.io/Lenny_Guides/",
      dest: "Almanac ↗"
    },
    {
      id: "kb-governing-ai-agents",
      kind: "Monograph",
      title: "Governing AI Agents (30-Min Monograph, PDF & 50-Min Audio)",
      sub: "Four-year engineering distillate, 12 real workstation setups, Teaching Edition PDF & 8-chapter audio guide",
      tags: "governing ai agents monograph distillate pdf audio guide 50 min 12 setups layer 8 9 blind verification",
      url: "https://lennertvhoy.github.io/governing-ai-agents/",
      dest: "Monograph ↗"
    },
    {
      id: "kb-last-light",
      kind: "Book",
      title: "The Last Light (Open Book, 37-Min Audio & Worksheets)",
      sub: "~134.3k-word 22-chapter open book with 8-chapter audio companion, 4 reading tracks, Focus Mode & printable toolkits (CC BY-SA 4.0)",
      tags: "book last light 22 chapters audio guide companion 37 min listen mp3 human agency conscious delegation cognitive debt worksheets tracks focus mode",
      url: "https://lennertvhoy.github.io/Lenny_Guides/book/",
      dest: "Book ↗"
    },
    {
      id: "kb-last-light-audio",
      kind: "Book",
      title: "The Last Light — 8-Chapter Spoken Audio Companion (37 min)",
      sub: "Chaptered MP3 companion walking through Front Matter, Parts I–V & Appendices A–G with sticky mini-player and local resume",
      tags: "last light audio companion podcast mp3 listen 37 min 8 chapters spoken guide resume",
      url: "https://lennertvhoy.github.io/Lenny_Guides/book/#audio-guide",
      dest: "Audio ↗"
    },
    {
      id: "kb-last-light-worksheets",
      kind: "Book",
      title: "The Last Light — Appendices A–F Interactive Toolkits",
      sub: "Live Delegation Triage, Maturity Ladder (/32), Cognitive Debt Audit (/60), Classroom & Governance (/150) scorers",
      tags: "appendix decision tree maturity ladder cognitive debt audit classroom toolkit governance starter kit worksheet scorer",
      url: "https://lennertvhoy.github.io/Lenny_Guides/book/#operational-toolkits-printable-worksheets-appendices-ag",
      dest: "Toolkits ↗"
    },
    {
      id: "kb-last-light-nl",
      kind: "Book",
      title: "The Last Light — Nederlands Overzicht (NL)",
      sub: "Nederlandse samenvatting, 4 leesroutes en koppelingen naar Nederlandstalige gidsen",
      tags: "nederlands boek last light overzicht leesroutes bewust delegeren cognitieve schuld",
      url: "https://lennertvhoy.github.io/Lenny_Guides/nl/book/",
      dest: "NL ↗"
    },
    {
      id: "kb-field-notes",
      kind: "Essay",
      title: "Field Notes — Tor-Routed AI Agent on a Consumer GPU",
      sub: "Self-contained static HTML field notes on local AI, agents, isolated Tor VMs & cost curves",
      tags: "field notes essay tor routed agent local ai consumer gpu vm static html",
      url: "https://lennertvhoy.github.io/field-notes/tor-routed-agent/",
      dest: "Essay ↗"
    },
    {
      id: "guide-diagnostics",
      kind: "Guide",
      title: "Symptom-First Diagnostic Index",
      sub: "Match observable AI, verification, and Linux failure symptoms to root cause and first test",
      tags: "diagnostics troubleshooting symptoms rules vanish green tests quota vram wayland",
      url: "https://lennertvhoy.github.io/Lenny_Guides/diagnostics/",
      dest: "Diagnostics ↗"
    },
    {
      id: "guide-correlated-verifier",
      kind: "Guide",
      title: "The Correlated Verifier Problem",
      sub: "Why AI-written tests stay green while real boundary bugs ship — and how to break correlation",
      tags: "correlated verifier problem verification engineering mutation testing mocks false green postmortem",
      url: "https://lennertvhoy.github.io/Lenny_Guides/prompts/correlated-verifier-problem/",
      dest: "Postmortem ↗"
    },
    {
      id: "guide-field-prompting",
      kind: "Guide",
      title: "Field Prompting Techniques (13 Mined Agent-Steering Moves)",
      sub: "Mined from 129 real sessions (17-word median turn): surgical 10–35 word moves, zero-tool frontier consultant & 5-min exercises",
      tags: "field prompting techniques mined steering moves 17 words 129 sessions meta-prompting demo trap escalation zero-tool frontier consultant classroom",
      url: "https://lennertvhoy.github.io/Lenny_Guides/prompts/field-prompting-techniques/",
      dest: "Guide ↗"
    },
    {
      id: "guide-postmortems",
      kind: "Guide",
      title: "Postmortem Museum (Agent Failure Modes)",
      sub: "623-turn 153M-token meltdown, silent stalls & real agent failure traces",
      tags: "postmortem museum failure modes 623 153m tokens loops verifier",
      url: "https://lennertvhoy.github.io/Lenny_Guides/prompts/agent-failure-modes/",
      dest: "Guide ↗"
    },
    {
      id: "guide-prompts",
      kind: "Guide",
      title: "Prompt Armory",
      sub: "Scoped worker briefs, negative constraints & diff-only prompt patterns",
      tags: "prompts armory patterns briefs constraints almanac",
      url: "https://lennertvhoy.github.io/Lenny_Guides/prompts/prompt-patterns/",
      dest: "Guide ↗"
    },
    {
      id: "guide-projectstate",
      kind: "Guide",
      title: "ProjectState Workflow Guide",
      sub: "Plain-file STATE.yaml, host hooks & external journey verification",
      tags: "projectstate workflow state yaml hooks verification",
      url: "https://lennertvhoy.github.io/Lenny_Guides/workflows/projectstate/",
      dest: "Guide ↗"
    },
    {
      id: "guide-cognitionstate",
      kind: "Guide",
      title: "CognitionState Field Guide",
      sub: "Typed YAML contracts, hexagonal boundaries & deterministic runtime cycles",
      tags: "cognitionstate hexagonal contracts yaml determinism",
      url: "https://lennertvhoy.github.io/Lenny_Guides/workflows/cognitionstate/",
      dest: "Guide ↗"
    },
    {
      id: "guide-wayland",
      kind: "Guide",
      title: "Wayland Raw Accel & Input",
      sub: "Userspace evdev-to-uinput curves, uaccess udev rules & Hyprland profiles",
      tags: "linux wayland hyprland raw accel input monitors",
      url: "https://lennertvhoy.github.io/Lenny_Guides/linux/wayland-raw-accel-and-input/",
      dest: "Guide ↗"
    },
    {
      id: "guide-rocm-tts",
      kind: "Guide",
      title: "ROCm Local TTS & VRAM Guardrails",
      sub: "AMD ROCm VoxCPM2 daemon, SpeechML markup & warm/cold systemd units",
      tags: "rocm amd gpu local ai tts vram inference voxcpm2",
      url: "https://lennertvhoy.github.io/Lenny_Guides/local-ai/rocm-local-tts-and-vram/",
      dest: "Guide ↗"
    },
    {
      id: "guide-zero-dep-mcp",
      kind: "Guide",
      title: "Zero-Dependency MCP Servers",
      sub: "Building auditable stdio MCP servers & Krita 6 Unix-socket bridges",
      tags: "mcp server krita json-rpc unix socket local ai",
      url: "https://lennertvhoy.github.io/Lenny_Guides/local-ai/building-zero-dep-mcp-servers/",
      dest: "Guide ↗"
    },
    {
      id: "guide-mullvad-tailscale",
      kind: "Guide",
      title: "Mullvad + Tailscale Coexistence",
      sub: "VPN kill switch coexistence, split tunneling & local SSH reachability",
      tags: "mullvad tailscale vpn split tunnel networking wireguard",
      url: "https://lennertvhoy.github.io/Lenny_Guides/systems/mullvad-and-tailscale/",
      dest: "Guide ↗"
    },
    {
      id: "guide-open-problems",
      kind: "Guide",
      title: "Ideas & Open Problems",
      sub: "Unsolved agent, verification & local-systems boundaries still under study",
      tags: "ideas open problems research questions unknowns",
      url: "https://lennertvhoy.github.io/Lenny_Guides/ideas/ideas-and-open-problems/",
      dest: "Guide ↗"
    },
    {
      id: "guide-graveyard",
      kind: "Guide",
      title: "Project Graveyard",
      sub: "Retired tools and archived experiments with honest notes on why they stopped",
      tags: "project graveyard retired archived experiments nixos",
      url: "https://lennertvhoy.github.io/Lenny_Guides/ideas/project-graveyard/",
      dest: "Guide ↗"
    },

    // All 17 Active Public Repositories
    {
      id: "repo-item-projectstate",
      kind: "Repo",
      title: "ProjectState_Template",
      sub: "Outcome-first repository workflow and host hooks for coding agents",
      tags: "python ai state workflow hooks template",
      url: "https://github.com/lennertvhoy/ProjectState_Template",
      cardId: "repo-projectstate",
      dest: "Card ↓"
    },
    {
      id: "repo-item-studystate",
      kind: "Repo",
      title: "StudyState_Template",
      sub: "Repo-native AI study brain in Markdown/YAML with FSRS-5 spaced repetition",
      tags: "python fsrs learning teaching spaced repetition markdown yaml",
      url: "https://github.com/lennertvhoy/StudyState_Template",
      cardId: "repo-studystate",
      dest: "Card ↓"
    },
    {
      id: "repo-item-cognitionstate",
      kind: "Repo",
      title: "cognitionstate-template",
      sub: "Deterministic cognitive-architecture state template with typed YAML contracts",
      tags: "python cognitive architecture research yaml determinism",
      url: "https://github.com/lennertvhoy/cognitionstate-template",
      cardId: "repo-cognitionstate",
      dest: "Card ↓"
    },
    {
      id: "repo-item-stateport-source",
      kind: "Repo",
      title: "StatePort-Source",
      sub: "Local platform for durable, user-owned AI apps with verifiable receipts",
      tags: "python agpl stateport local-first receipts approvals",
      url: "https://github.com/lennertvhoy/StatePort-Source",
      cardId: "repo-stateport",
      dest: "Card ↓"
    },
    {
      id: "repo-item-stateport-site",
      kind: "Repo",
      title: "StatePort-Site",
      sub: "Zero-tracking static documentation and release status for StatePort",
      tags: "stateport docs static github pages",
      url: "https://lennertvhoy.github.io/StatePort-Site/",
      cardId: "repo-stateport-site",
      dest: "Card ↓"
    },
    {
      id: "repo-item-supportplane",
      kind: "Repo",
      title: "SupportPlane",
      sub: "Governed AI support cockpit with policy gates, approvals & K8s sandbox",
      tags: "typescript kubernetes k8s support service desk governed ai",
      url: "https://github.com/lennertvhoy/SupportPlane",
      cardId: "repo-supportplane",
      dest: "Card ↓"
    },
    {
      id: "repo-item-wayland-raw-accel",
      kind: "Repo",
      title: "wayland-raw-accel",
      sub: "Userspace evdev-to-uinput Raw Accel proxy for Wayland & Hyprland",
      tags: "c js linux wayland hyprland evdev uinput mouse accel",
      url: "https://github.com/lennertvhoy/wayland-raw-accel",
      cardId: "repo-wayland-raw-accel",
      dest: "Card ↓"
    },
    {
      id: "repo-item-krita-mcp",
      kind: "Repo",
      title: "krita-mcp",
      sub: "Zero-dependency 26-tool MCP server and Krita 6 Unix-socket bridge",
      tags: "python qt6 krita mcp server canvas layers local ai",
      url: "https://github.com/lennertvhoy/krita-mcp",
      cardId: "repo-krita-mcp",
      dest: "Card ↓"
    },
    {
      id: "repo-item-rocm-gpu-tts",
      kind: "Repo",
      title: "rocm-gpu-tts",
      sub: "Socket-activated AMD ROCm VoxCPM2 neural TTS daemon with SpeechML",
      tags: "python rocm amd gpu tts voxcpm2 speechml dutch english vram",
      url: "https://github.com/lennertvhoy/rocm-gpu-tts",
      cardId: "repo-rocm-gpu-tts",
      dest: "Card ↓"
    },
    {
      id: "repo-item-omarchy-theme",
      kind: "Repo",
      title: "omarchy-warm-catppuccin-theme",
      sub: "Warm, restrained Catppuccin Mocha theme for Omarchy, Lua & Hyprland",
      tags: "omarchy catppuccin mocha lua hyprland dotfiles linux theme mit",
      url: "https://github.com/lennertvhoy/omarchy-warm-catppuccin-theme",
      cardId: "repo-omarchy-theme",
      dest: "Card ↓"
    },
    {
      id: "repo-item-boundary-chess",
      kind: "Repo",
      title: "boundary-chess-engine",
      sub: "Rust Infinite Chess boundary engine & egui visual containment inspector",
      tags: "rust agpl infinite chess boundary egui inspector research",
      url: "https://github.com/lennertvhoy/boundary-chess-engine",
      cardId: "repo-boundary-chess",
      dest: "Card ↓"
    },
    {
      id: "repo-item-sumi-cosmos",
      kind: "Repo",
      title: "sumi-cosmos",
      sub: "Headless Blender procedural 4K sumi-e ink & architectural relief pipeline",
      tags: "python blender generative art 4k sumi-e relief",
      url: "https://github.com/lennertvhoy/sumi-cosmos",
      cardId: "repo-sumi-cosmos",
      dest: "Card ↓"
    },
    {
      id: "repo-item-cidr-converter",
      kind: "Repo",
      title: "LenniesAmazingCIDRConverter",
      sub: "Dutch PowerShell 7 CLI for IPv4, equal-split, host-based & VLSM subnetting",
      tags: "powershell teaching ipv4 cidr vlsm subnetting dutch",
      url: "https://github.com/lennertvhoy/LenniesAmazingCIDRConverter",
      cardId: "repo-cidr-converter",
      dest: "Card ↓"
    },
    {
      id: "repo-item-lenny-guides",
      kind: "Repo",
      title: "Lenny_Guides",
      sub: "Source repository for the Builder's Almanac, The Last Light & interactive labs",
      tags: "mkdocs almanac field manual docs en nl github",
      url: "https://github.com/lennertvhoy/Lenny_Guides",
      cardId: "repo-lenny-guides",
      dest: "Card ↓"
    },
    {
      id: "repo-item-governing-ai-agents",
      kind: "Repo",
      title: "governing-ai-agents",
      sub: "Four-year AI-agent governance monograph, Teaching Edition PDF, 12 setups & 50-min audio guide",
      tags: "governing ai agents monograph pdf audio guide teaching setups github pages",
      url: "https://github.com/lennertvhoy/governing-ai-agents",
      cardId: "repo-governing-ai-agents",
      dest: "Card ↓"
    },
    {
      id: "repo-item-field-notes",
      kind: "Repo",
      title: "field-notes",
      sub: "Self-contained static HTML field notes on local AI, agents & systems (zero tracking)",
      tags: "field notes static html essays local ai agents tor vm zero tracking",
      url: "https://github.com/lennertvhoy/field-notes",
      cardId: "repo-field-notes",
      dest: "Card ↓"
    },
    {
      id: "repo-item-hub-source",
      kind: "Repo",
      title: "lennertvhoy.github.io",
      sub: "Source repository for this open engineering knowledge base and workshop hub",
      tags: "knowledge base workshop hub html css js github pages mit",
      url: "https://github.com/lennertvhoy/lennertvhoy.github.io",
      cardId: "repo-hub-source",
      dest: "Card ↓"
    },
    {
      id: "repo-item-profile-readme",
      kind: "Repo",
      title: "lennertvhoy (GitHub Index)",
      sub: "GitHub profile repository powering the @lennertvhoy overview",
      tags: "github profile readme markdown lennertvhoy",
      url: "https://github.com/lennertvhoy/lennertvhoy",
      cardId: "repo-profile-readme",
      dest: "Card ↓"
    },

    // Archived Repositories (3)
    {
      id: "repo-item-nixos-homelab",
      kind: "Archived",
      title: "nixos-homelab",
      sub: "Declarative NixOS workstation flake, superseded by Arch/Omarchy",
      tags: "nixos homelab flake linux arch omarchy archived",
      url: "https://github.com/lennertvhoy/nixos-homelab",
      cardId: "repo-nixos-homelab",
      dest: "Card ↓"
    },
    {
      id: "repo-item-vib-single-cell",
      kind: "Archived",
      title: "vib_single_cell_project",
      sub: "Single-cell RNA-seq bioinformatics notebook on public GEO GSE161529",
      tags: "bioinformatics scrna-seq single-cell scanpy gse161529 jupyter archived",
      url: "https://github.com/lennertvhoy/vib_single_cell_project",
      cardId: "repo-vib-single-cell",
      dest: "Card ↓"
    },
    {
      id: "repo-item-game-center",
      kind: "Archived",
      title: "Game_Center",
      sub: "Dutch Cisco Packet Tracer subnetting & routing classroom lab",
      tags: "cisco packet tracer networking subnetting routing dutch lab archived",
      url: "https://github.com/lennertvhoy/Game_Center",
      cardId: "repo-game-center",
      dest: "Card ↓"
    },

    // Machine-Readable Feeds
    {
      id: "feed-atom",
      kind: "Feed",
      title: "Atom Feed (feed.xml)",
      sub: "Subscribe to updates across the Almanac, The Last Light & open tools",
      tags: "rss atom feed xml subscribe updates",
      url: "https://lennertvhoy.github.io/feed.xml",
      dest: "XML ↗"
    },
    {
      id: "feed-llms",
      kind: "Feed",
      title: "llms.txt",
      sub: "Markdown directory of guides, interactive labs & blueprints for AI agents",
      tags: "llms txt markdown ai agents index discovery",
      url: "https://lennertvhoy.github.io/llms.txt",
      dest: "Text ↗"
    },
    {
      id: "feed-public-index",
      kind: "Feed",
      title: "public-index.json",
      sub: "Versioned JSON index of 10 diagnostics, 5 labs, 17 active repos, Field Notes, Almanac & book",
      tags: "json api index schema repos labs diagnostics field notes",
      url: "https://lennertvhoy.github.io/public-index.json",
      dest: "JSON ↗"
    }
  ];

  function inferCmdkGroup(item) {
    if (item.group) {
      return item.group;
    }
    if (item.kind === "Symptom") {
      return "diagnoses";
    }
    if (item.kind === "Lab") {
      return "experiments";
    }
    if (item.kind === "Manual" || item.kind === "Monograph" || item.kind === "Book" || item.kind === "Essay" || item.kind === "Guide") {
      return "reading";
    }
    return "source";
  }

  var CMDK_ITEMS = SYMPTOM_INDEX.map(function (s) {
    return {
      id: s.id,
      group: "diagnoses",
      kind: "Symptom",
      title: s.symptom,
      sub: s.cause,
      firstTest: s.firstTest,
      evidence: s.evidence,
      reviewedAt: s.reviewedAt,
      aliases: s.aliases,
      tags: s.aliases.join(" ") + " " + s.firstTest + " " + s.evidence,
      url: s.sourceUrl,
      labUrl: s.labUrl,
      labLabel: s.labLabel,
      dest: "Guide ↗"
    };
  }).concat(CMDK_BASE_ITEMS.map(function (item) {
    item.group = inferCmdkGroup(item);
    return item;
  }));

  var cmdkDialog = document.getElementById("cmdk-dialog");
  var cmdkTrigger = document.getElementById("cmdk-trigger");
  var heroSearchTrigger = document.getElementById("hero-search-trigger");
  var symptomChips = Array.prototype.slice.call(document.querySelectorAll("[data-symptom-query]"));
  var cmdkInput = document.getElementById("cmdk-input");
  var cmdkClose = document.getElementById("cmdk-close");
  var cmdkList = document.getElementById("cmdk-list");
  var cmdkEmpty = document.getElementById("cmdk-empty");
  var cmdkCount = document.getElementById("cmdk-count");

  var filteredItems = [];
  var activeIndex = 0;
  var lastFocusedEl = null;

  function scoreMatch(query, item) {
    if (!query || !query.trim()) {
      return { score: item.group === "diagnoses" ? 10 : 1, titleIndices: [] };
    }
    var q = query.toLowerCase().trim();
    var titleLower = item.title.toLowerCase();
    var isDiag = item.group === "diagnoses";
    var hayLower = (
      item.title + " " + item.kind + " " + item.sub + " " +
      (item.firstTest || "") + " " + (item.tags || "")
    ).toLowerCase();

    var titlePos = titleLower.indexOf(q);
    if (titlePos !== -1) {
      var exactIndices = [];
      for (var i = 0; i < q.length; i += 1) {
        exactIndices.push(titlePos + i);
      }
      var bonus = isDiag ? (titlePos === 0 ? 340 : 300) : (titlePos === 0 ? 180 : 140);
      return { score: bonus - titlePos, titleIndices: exactIndices };
    }

    if (isDiag && Array.isArray(item.aliases)) {
      for (var ai = 0; ai < item.aliases.length; ai += 1) {
        if (item.aliases[ai].toLowerCase().indexOf(q) !== -1) {
          return { score: 250, titleIndices: [] };
        }
      }
    }

    var tokens = q.split(/\s+/).filter(Boolean);
    if (tokens.length > 1) {
      var allTokensFound = tokens.every(function (tok) {
        return hayLower.indexOf(tok) !== -1;
      });
      if (allTokensFound) {
        return { score: isDiag ? 200 : 95, titleIndices: [] };
      }
    }

    if (hayLower.indexOf(q) !== -1) {
      return { score: isDiag ? 165 : 80, titleIndices: [] };
    }

    var qi = 0;
    var indices = [];
    var consecutive = 0;
    for (var ti = 0; ti < titleLower.length && qi < q.length; ti += 1) {
      if (titleLower[ti] === q[qi]) {
        indices.push(ti);
        if (indices.length > 1 && indices[indices.length - 1] === indices[indices.length - 2] + 1) {
          consecutive += 1;
        }
        qi += 1;
      }
    }
    if (qi === q.length) {
      return { score: (isDiag ? 85 : 40) + consecutive * 6 - indices[0], titleIndices: indices };
    }

    var hi = 0;
    var qh = 0;
    for (; hi < hayLower.length && qh < q.length; hi += 1) {
      if (hayLower[hi] === q[qh]) {
        qh += 1;
      }
    }
    if (qh === q.length) {
      return { score: isDiag ? 30 : 15, titleIndices: [] };
    }

    return null;
  }

  function buildHighlightedTitle(title, indices) {
    var frag = document.createDocumentFragment();
    if (!indices || indices.length === 0) {
      frag.appendChild(document.createTextNode(title));
      return frag;
    }
    var idxSet = {};
    indices.forEach(function (idx) {
      idxSet[idx] = true;
    });
    var run = "";
    var runMarked = false;

    for (var i = 0; i < title.length; i += 1) {
      var marked = Boolean(idxSet[i]);
      if (i === 0) {
        runMarked = marked;
      }
      if (marked !== runMarked) {
        if (runMarked) {
          var mark = document.createElement("mark");
          mark.textContent = run;
          frag.appendChild(mark);
        } else {
          frag.appendChild(document.createTextNode(run));
        }
        run = title[i];
        runMarked = marked;
      } else {
        run += title[i];
      }
    }
    if (run) {
      if (runMarked) {
        var lastMark = document.createElement("mark");
        lastMark.textContent = run;
        frag.appendChild(lastMark);
      } else {
        frag.appendChild(document.createTextNode(run));
      }
    }
    return frag;
  }

  function renderCmdkResults(query) {
    if (!cmdkList) {
      return;
    }
    var hasQuery = Boolean(query && query.trim());
    var buckets = { diagnoses: [], experiments: [], reading: [], source: [] };

    CMDK_ITEMS.forEach(function (item) {
      var res = scoreMatch(query, item);
      if (res) {
        var grp = item.group || "source";
        if (!buckets[grp]) {
          buckets[grp] = [];
        }
        buckets[grp].push({ item: item, score: res.score, titleIndices: res.titleIndices });
      }
    });

    var flat = [];
    var groupedRender = [];
    CMDK_GROUPS.forEach(function (g) {
      var list = buckets[g.id] || [];
      if (list.length === 0) {
        return;
      }
      if (hasQuery) {
        list.sort(function (a, b) {
          return b.score - a.score;
        });
      }
      groupedRender.push({ group: g, entries: list });
      list.forEach(function (entry) {
        flat.push(entry);
      });
    });

    filteredItems = flat;
    if (activeIndex >= filteredItems.length) {
      activeIndex = Math.max(0, filteredItems.length - 1);
    }

    while (cmdkList.firstChild) {
      cmdkList.removeChild(cmdkList.firstChild);
    }

    if (filteredItems.length === 0) {
      if (cmdkEmpty) {
        cmdkEmpty.hidden = false;
      }
      if (cmdkInput) {
        cmdkInput.setAttribute("aria-activedescendant", "");
      }
      if (cmdkCount) {
        cmdkCount.textContent = "0 results";
      }
      return;
    }

    if (cmdkEmpty) {
      cmdkEmpty.hidden = true;
    }
    if (cmdkCount) {
      cmdkCount.textContent = filteredItems.length + " of " + CMDK_ITEMS.length;
    }

    var flatIdx = 0;
    groupedRender.forEach(function (section) {
      var hdr = document.createElement("li");
      hdr.className = "cmdk-group-header";
      hdr.setAttribute("role", "presentation");
      var hdrLabel = document.createElement("span");
      hdrLabel.textContent = section.group.label;
      var hdrCount = document.createElement("span");
      hdrCount.textContent = String(section.entries.length);
      hdr.appendChild(hdrLabel);
      hdr.appendChild(hdrCount);
      cmdkList.appendChild(hdr);

      section.entries.forEach(function (entry) {
        var idx = flatIdx;
        flatIdx += 1;
        var item = entry.item;

        var li = document.createElement("li");
        li.id = "cmdk-opt-" + item.id;
        li.className = "cmdk-item" + (idx === activeIndex ? " is-active" : "");
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", String(idx === activeIndex));

        var main = document.createElement("div");
        main.className = "cmdk-item-main";

        var head = document.createElement("div");
        head.className = "cmdk-item-head";

        var kind = document.createElement("span");
        kind.className = "cmdk-item-kind";
        kind.textContent = item.kind;
        head.appendChild(kind);

        if (item.evidence) {
          var badge = document.createElement("span");
          badge.className = "evidence-badge evidence-badge--" + item.evidence.toLowerCase();
          badge.textContent = item.evidence;
          badge.title = (EVIDENCE_CRITERIA[item.evidence] || item.evidence) + (item.reviewedAt ? " (Reviewed " + item.reviewedAt + ")" : "");
          head.appendChild(badge);
        }

        var title = document.createElement("span");
        title.className = "cmdk-item-title";
        title.appendChild(buildHighlightedTitle(item.title, entry.titleIndices));
        head.appendChild(title);

        var sub = document.createElement("span");
        sub.className = "cmdk-item-sub";
        sub.textContent = item.sub;

        main.appendChild(head);
        main.appendChild(sub);

        if (item.firstTest) {
          var testBox = document.createElement("div");
          testBox.className = "cmdk-item-test";
          var testLabel = document.createElement("span");
          testLabel.className = "cmdk-item-test-label";
          testLabel.textContent = "First test:";
          testBox.appendChild(testLabel);
          testBox.appendChild(document.createTextNode(item.firstTest));
          main.appendChild(testBox);
        }

        var actions = document.createElement("div");
        actions.className = "cmdk-item-actions";

        var dest = document.createElement("span");
        dest.className = "cmdk-item-dest";
        dest.textContent = item.dest || "Open ↗";
        actions.appendChild(dest);

        if (item.labUrl) {
          var labLink = document.createElement("a");
          labLink.className = "cmdk-item-lab";
          labLink.href = item.labUrl;
          labLink.target = "_blank";
          labLink.rel = "noopener noreferrer";
          labLink.textContent = (item.labLabel || "Lab") + " ↗";
          labLink.addEventListener("click", function (e) {
            e.stopPropagation();
            closePalette();
          });
          actions.appendChild(labLink);
        }

        li.appendChild(main);
        li.appendChild(actions);

        li.addEventListener("mousemove", function () {
          if (activeIndex !== idx) {
            setActiveIndex(idx, false);
          }
        });
        li.addEventListener("click", function () {
          activateItem(item);
        });

        cmdkList.appendChild(li);
      });
    });

    updateActiveDescendant();
  }

  function updateActiveDescendant() {
    if (!cmdkInput || !cmdkList) {
      return;
    }
    var activeEntry = filteredItems[activeIndex];
    if (activeEntry) {
      cmdkInput.setAttribute("aria-activedescendant", "cmdk-opt-" + activeEntry.item.id);
    } else {
      cmdkInput.setAttribute("aria-activedescendant", "");
    }
  }

  function setActiveIndex(nextIndex, scrollIntoView) {
    if (filteredItems.length === 0) {
      return;
    }
    var len = filteredItems.length;
    activeIndex = ((nextIndex % len) + len) % len;
    var items = cmdkList.querySelectorAll(".cmdk-item");
    items.forEach(function (el, idx) {
      var active = idx === activeIndex;
      el.classList.toggle("is-active", active);
      el.setAttribute("aria-selected", String(active));
      if (active && scrollIntoView) {
        el.scrollIntoView({ block: "nearest" });
      }
    });
    updateActiveDescendant();
  }

  function closePalette() {
    if (!cmdkDialog) {
      return;
    }
    if (cmdkDialog.open) {
      cmdkDialog.close();
    }
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  function openPalette(initialQuery) {
    if (!cmdkDialog || !cmdkInput) {
      return;
    }
    var seed = typeof initialQuery === "string" ? initialQuery : "";
    if (!cmdkDialog.open) {
      lastFocusedEl = document.activeElement;
      cmdkDialog.showModal();
    }
    cmdkInput.value = seed;
    activeIndex = 0;
    renderCmdkResults(seed);
    cmdkInput.focus();
    if (seed) {
      try {
        cmdkInput.setSelectionRange(seed.length, seed.length);
      } catch (e) {
        // Ignore selection errors on search inputs in some engines.
      }
    }
  }

  function activateItem(item) {
    closePalette();
    if (item.action === "sumi-lightbox") {
      openSumiLightbox();
      return;
    }
    if (item.cardId) {
      focusCardById(item.cardId);
      return;
    }
    if (item.url) {
      window.open(item.url, "_blank", "noopener,noreferrer");
    }
  }

  if (cmdkTrigger) {
    cmdkTrigger.addEventListener("click", function () {
      openPalette("");
    });
  }
  if (heroSearchTrigger) {
    heroSearchTrigger.addEventListener("click", function () {
      openPalette("");
    });
  }
  symptomChips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var q = chip.getAttribute("data-symptom-query") || chip.textContent.trim();
      openPalette(q);
    });
  });
  if (cmdkClose) {
    cmdkClose.addEventListener("click", closePalette);
  }

  if (cmdkDialog) {
    cmdkDialog.addEventListener("click", function (e) {
      if (e.target === cmdkDialog) {
        closePalette();
      }
    });
    cmdkDialog.addEventListener("cancel", function (e) {
      e.preventDefault();
      closePalette();
    });
  }

  if (cmdkInput) {
    cmdkInput.addEventListener("input", function () {
      activeIndex = 0;
      renderCmdkResults(cmdkInput.value);
    });

    cmdkInput.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex(activeIndex + 1, true);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex(activeIndex - 1, true);
      } else if (e.key === "Home") {
        e.preventDefault();
        setActiveIndex(0, true);
      } else if (e.key === "End") {
        e.preventDefault();
        setActiveIndex(filteredItems.length - 1, true);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (filteredItems[activeIndex]) {
          activateItem(filteredItems[activeIndex].item);
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        closePalette();
      }
    });
  }

  function isEditableElement(el) {
    if (!el) {
      return false;
    }
    var tag = el.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
  }

  document.addEventListener("keydown", function (e) {
    var isCmdK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k";
    if (isCmdK) {
      e.preventDefault();
      if (cmdkDialog && cmdkDialog.open) {
        closePalette();
      } else {
        openPalette();
      }
      return;
    }

    if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      if (cmdkDialog && !cmdkDialog.open && (!sumiLightbox || !sumiLightbox.open) && !isEditableElement(document.activeElement)) {
        e.preventDefault();
        openPalette();
      }
    }

    if (e.key === "Escape") {
      var openEco = document.querySelector(".lvh-eco-menu[open]");
      if (openEco) {
        openEco.removeAttribute("open");
      }
    }
  });

  document.addEventListener("click", function (e) {
    var openEco = document.querySelector(".lvh-eco-menu[open]");
    if (!openEco) {
      return;
    }
    if (!openEco.contains(e.target) || (e.target.closest && e.target.closest("a[href^='#']"))) {
      openEco.removeAttribute("open");
    }
  });
})();
