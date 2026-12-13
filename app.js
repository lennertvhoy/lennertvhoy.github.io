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
  var highlightTimer = null;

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

    filterButtons.forEach(function (btn) {
      var isActive = btn.getAttribute("data-filter") === activeCategory;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    if (filterStatus) {
      filterStatus.textContent = "Showing " + visibleCount + " of " + totalCount;
    }
    if (catalogEmpty) {
      catalogEmpty.hidden = visibleCount > 0;
    }
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      activeCategory = btn.getAttribute("data-filter") || "all";
      applyCatalogFilters();
    });
  });

  if (catalogSearch) {
    catalogSearch.addEventListener("input", applyCatalogFilters);
  }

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
      edges: ["krita-mcp", "boundary-chess"]
    },
    "lenny-guides": {
      title: "Lenny Guides — Builder's Almanac",
      short: "Lenny Guides",
      layer: "Almanac, Book & Teaching",
      stack: "55+ EN / 14 NL · MkDocs",
      desc: "Four years of measured AI agent workflows, prompt patterns, failure postmortems, Linux/Wayland setups, local AI tuning, and networking labs.",
      cardId: "card-lenny-guides",
      guideUrl: "https://lennertvhoy.github.io/Lenny_Guides/",
      guideLabel: "Open Almanac",
      primaryUrl: "https://github.com/lennertvhoy/Lenny_Guides",
      primaryLabel: "Repository",
      edges: ["projectstate", "studystate", "supportplane", "wayland-raw-accel", "rocm-gpu-tts", "omarchy-theme", "the-last-light", "cidr-converter"]
    },
    "the-last-light": {
      title: "The Last Light",
      short: "The Last Light",
      layer: "Almanac, Book & Teaching",
      stack: "22 Chapters · CC BY-SA 4.0",
      desc: "Free ~134,000-word open-source book exploring AI systems, cognitive debt, human agency, and conscious delegation.",
      cardId: "card-the-last-light",
      guideUrl: "https://lennertvhoy.github.io/Lenny_Guides/book/",
      guideLabel: "Read Open Book",
      primaryUrl: "https://github.com/lennertvhoy/Lenny_Guides",
      primaryLabel: "Repository",
      edges: ["cognitionstate", "rocm-gpu-tts", "lenny-guides"]
    },
    "cidr-converter": {
      title: "LenniesAmazingCIDRConverter",
      short: "CIDRConverter",
      layer: "Almanac, Book & Teaching",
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

  function selectArchNode(nodeId, userTriggered) {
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
          selectArchNode(edgeId, true);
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
        jumpBtn.textContent = "Jump to card ↓";
        jumpBtn.addEventListener("click", function () {
          focusCardById(spec.cardId);
        });
        archActions.appendChild(jumpBtn);
      }
    }

    placeInspectorForViewport(nodeId, Boolean(userTriggered));
  }

  archButtons.forEach(function (btn) {
    var nodeId = btn.getAttribute("data-node");
    btn.addEventListener("click", function () {
      selectArchNode(nodeId, true);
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
    selectArchNode(selectedNodeId, false);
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

  /* ---------------- Command Palette (/, Ctrl+K, Meta+K) ---------------- */

  var CMDK_ITEMS = [
    // Interactive Labs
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

    // Field Manual & Open Book
    {
      id: "kb-almanac",
      kind: "Manual",
      title: "Lenny Guides — Builder's Almanac",
      sub: "55+ EN guides & 14 NL flagship pages on AI workflows, Linux & local AI",
      tags: "lenny guides almanac field manual mkdocs en nl",
      url: "https://lennertvhoy.github.io/Lenny_Guides/",
      dest: "Almanac ↗"
    },
    {
      id: "kb-last-light",
      kind: "Book",
      title: "The Last Light (Open Book)",
      sub: "~134k-word 22-chapter open book on AI, cognitive debt & human agency (CC BY-SA 4.0)",
      tags: "book last light 22 chapters human agency conscious delegation friction",
      url: "https://lennertvhoy.github.io/Lenny_Guides/book/",
      dest: "Book ↗"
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
      sub: "Structured JSON index of all 17 active repos, 4 labs, Field Notes, Almanac & book",
      tags: "json api index schema repos labs field notes",
      url: "https://lennertvhoy.github.io/public-index.json",
      dest: "JSON ↗"
    }
  ];

  var cmdkDialog = document.getElementById("cmdk-dialog");
  var cmdkTrigger = document.getElementById("cmdk-trigger");
  var heroSearchTrigger = document.getElementById("hero-search-trigger");
  var cmdkInput = document.getElementById("cmdk-input");
  var cmdkClose = document.getElementById("cmdk-close");
  var cmdkList = document.getElementById("cmdk-list");
  var cmdkEmpty = document.getElementById("cmdk-empty");
  var cmdkCount = document.getElementById("cmdk-count");

  var filteredItems = CMDK_ITEMS.slice();
  var activeIndex = 0;
  var lastFocusedEl = null;

  function scoreMatch(query, item) {
    if (!query) {
      return { score: 1, titleIndices: [] };
    }
    var q = query.toLowerCase().trim();
    var titleLower = item.title.toLowerCase();
    var hayLower = (item.title + " " + item.kind + " " + item.sub + " " + item.tags).toLowerCase();

    var titlePos = titleLower.indexOf(q);
    if (titlePos !== -1) {
      var exactIndices = [];
      for (var i = 0; i < q.length; i += 1) {
        exactIndices.push(titlePos + i);
      }
      var bonus = titlePos === 0 ? 180 : 140;
      return { score: bonus - titlePos, titleIndices: exactIndices };
    }

    var tokens = q.split(/\s+/).filter(Boolean);
    if (tokens.length > 1) {
      var allTokensFound = tokens.every(function (tok) {
        return hayLower.indexOf(tok) !== -1;
      });
      if (allTokensFound) {
        return { score: 95, titleIndices: [] };
      }
    }

    if (hayLower.indexOf(q) !== -1) {
      return { score: 80, titleIndices: [] };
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
      return { score: 40 + consecutive * 6 - indices[0], titleIndices: indices };
    }

    var hi = 0;
    var qh = 0;
    for (; hi < hayLower.length && qh < q.length; hi += 1) {
      if (hayLower[hi] === q[qh]) {
        qh += 1;
      }
    }
    if (qh === q.length) {
      return { score: 15, titleIndices: [] };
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
    var scored = [];
    CMDK_ITEMS.forEach(function (item) {
      var res = scoreMatch(query, item);
      if (res) {
        scored.push({ item: item, score: res.score, titleIndices: res.titleIndices });
      }
    });

    if (query.trim()) {
      scored.sort(function (a, b) {
        return b.score - a.score;
      });
    }

    filteredItems = scored;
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

    filteredItems.forEach(function (entry, idx) {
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

      var title = document.createElement("span");
      title.className = "cmdk-item-title";
      title.appendChild(buildHighlightedTitle(item.title, entry.titleIndices));

      head.appendChild(kind);
      head.appendChild(title);

      var sub = document.createElement("span");
      sub.className = "cmdk-item-sub";
      sub.textContent = item.sub;

      main.appendChild(head);
      main.appendChild(sub);

      var dest = document.createElement("span");
      dest.className = "cmdk-item-dest";
      dest.textContent = item.dest || "Open ↗";

      li.appendChild(main);
      li.appendChild(dest);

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

  function openPalette() {
    if (!cmdkDialog || !cmdkInput) {
      return;
    }
    if (cmdkDialog.open) {
      return;
    }
    lastFocusedEl = document.activeElement;
    cmdkInput.value = "";
    activeIndex = 0;
    renderCmdkResults("");
    cmdkDialog.showModal();
    cmdkInput.focus();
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
    cmdkTrigger.addEventListener("click", openPalette);
  }
  if (heroSearchTrigger) {
    heroSearchTrigger.addEventListener("click", openPalette);
  }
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
  });
})();
