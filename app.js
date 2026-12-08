(function () {
  "use strict";

  var THEME_KEY = "lvh-theme";
  var root = document.documentElement;
  var themeToggle = document.getElementById("theme-toggle");
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll(".filter-btn"));
  var projectCards = Array.prototype.slice.call(document.querySelectorAll(".project-card"));
  var filterStatus = document.getElementById("filter-status");
  var totalCount = projectCards.length;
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

  /* ---------------- Category Filter & Card Jump ---------------- */

  function applyFilter(category) {
    var visibleCount = 0;

    projectCards.forEach(function (card) {
      var categories = (card.getAttribute("data-categories") || "").split(/\s+/);
      var match = category === "all" || categories.indexOf(category) !== -1;
      card.hidden = !match;
      if (match) {
        visibleCount += 1;
      }
    });

    filterButtons.forEach(function (btn) {
      var isActive = btn.getAttribute("data-filter") === category;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    if (filterStatus) {
      filterStatus.textContent = "Showing " + visibleCount + " of " + totalCount;
    }
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var category = btn.getAttribute("data-filter") || "all";
      applyFilter(category);
    });
  });

  function focusCardById(cardId) {
    var el = document.getElementById(cardId);
    if (!el) {
      return;
    }
    if (el.classList.contains("project-card") && el.hidden) {
      applyFilter("all");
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

  /* ---------------- Ecosystem Architecture Map ---------------- */

  var ARCH_NODES = {
    "projectstate": {
      title: "ProjectState_Template",
      short: "ProjectState",
      layer: "State & Agent Workflows",
      stack: "Python · AI Workflows",
      desc: "Outcome-first repository workflow and host hooks that keep coding agents aligned with real product journeys instead of drifting across chat logs.",
      cardId: "repo-projectstate",
      filterCategory: "ai-state",
      primaryUrl: "https://github.com/lennertvhoy/ProjectState_Template",
      primaryLabel: "Open GitHub",
      edges: ["studystate", "cognitionstate", "stateport", "supportplane", "krita-mcp", "rocm-gpu-tts", "lenny-guides"]
    },
    "studystate": {
      title: "StudyState_Template",
      short: "StudyState",
      layer: "State & Agent Workflows",
      stack: "Python · FSRS-5 Learning",
      desc: "Repo-native AI study brain stored in plain Markdown and YAML, combining FSRS-5 spaced repetition scheduling with evidence-graded mastery checks.",
      cardId: "repo-studystate",
      filterCategory: "teaching",
      primaryUrl: "https://github.com/lennertvhoy/StudyState_Template",
      primaryLabel: "Open GitHub",
      edges: ["projectstate", "cidr-converter", "lenny-guides"]
    },
    "cognitionstate": {
      title: "cognitionstate-template",
      short: "CognitionState",
      layer: "State & Agent Workflows",
      stack: "Python · Research Template",
      desc: "Deterministic cognitive-architecture state template with typed YAML contracts, reproducible Python runtime cycles, and explicit truth and safety boundaries.",
      cardId: "repo-cognitionstate",
      filterCategory: "creative-research",
      primaryUrl: "https://github.com/lennertvhoy/cognitionstate-template",
      primaryLabel: "Open GitHub",
      edges: ["projectstate", "boundary-chess", "the-last-light"]
    },
    "stateport": {
      title: "StatePort-Source & StatePort-Site",
      short: "StatePort",
      layer: "State & Agent Workflows",
      stack: "Python · AGPL-3.0",
      desc: "Local platform for durable, user-owned AI applications with inspectable state, explicit approvals, and verifiable receipts — paired with static documentation.",
      cardId: "repo-stateport",
      filterCategory: "ai-state",
      primaryUrl: "https://lennertvhoy.github.io/StatePort-Site/",
      primaryLabel: "Docs Site",
      secondaryUrl: "https://github.com/lennertvhoy/StatePort-Source",
      secondaryLabel: "Source",
      edges: ["projectstate", "supportplane", "krita-mcp", "rocm-gpu-tts"]
    },
    "supportplane": {
      title: "SupportPlane",
      short: "SupportPlane",
      layer: "State & Agent Workflows",
      stack: "TypeScript / K8s · Governed Support AI",
      desc: "Governed AI support cockpit for IT teams and service desks with policy gates, human approvals, audit logs, and a self-hosted Kubernetes sandbox.",
      cardId: "repo-supportplane",
      filterCategory: "ai-state",
      primaryUrl: "https://github.com/lennertvhoy/SupportPlane",
      primaryLabel: "Open GitHub",
      edges: ["projectstate", "stateport", "lenny-guides"]
    },
    "wayland-raw-accel": {
      title: "wayland-raw-accel",
      short: "wayland-raw-accel",
      layer: "Linux & Local AI Tooling",
      stack: "C / JS · Linux & Input",
      desc: "Fail-safe userspace evdev-to-uinput Raw Accel proxy for Wayland with DPI sensitivity curves, Hyprland auto-switching, and a standalone 3D Canvas aim benchmark.",
      cardId: "repo-wayland-raw-accel",
      filterCategory: "linux-systems",
      primaryUrl: "https://lennertvhoy.github.io/wayland-raw-accel/",
      primaryLabel: "3D Aim Benchmark",
      secondaryUrl: "https://github.com/lennertvhoy/wayland-raw-accel",
      secondaryLabel: "Source",
      edges: ["omarchy-theme", "lenny-guides"]
    },
    "krita-mcp": {
      title: "krita-mcp",
      short: "krita-mcp",
      layer: "Linux & Local AI Tooling",
      stack: "Python / Qt6 · Local AI / MCP",
      desc: "Zero-dependency 26-tool MCP server and Krita 6 Python Unix-socket bridge plugin giving local coding agents direct, auditable canvas and layer control.",
      cardId: "repo-krita-mcp",
      filterCategory: "linux-systems",
      primaryUrl: "https://github.com/lennertvhoy/krita-mcp",
      primaryLabel: "Open GitHub",
      edges: ["projectstate", "stateport", "omarchy-theme", "sumi-cosmos"]
    },
    "rocm-gpu-tts": {
      title: "rocm-gpu-tts",
      short: "rocm-gpu-tts",
      layer: "Linux & Local AI Tooling",
      stack: "Python / ROCm · Local AI",
      desc: "Socket-activated AMD ROCm neural text-to-speech daemon (VoxCPM2) with SpeechML markup, Dutch/English normalization, chaptered rendering, and VRAM guardrails.",
      cardId: "repo-rocm-gpu-tts",
      filterCategory: "linux-systems",
      primaryUrl: "https://github.com/lennertvhoy/rocm-gpu-tts",
      primaryLabel: "Open GitHub",
      edges: ["projectstate", "stateport", "the-last-light", "lenny-guides"]
    },
    "omarchy-theme": {
      title: "omarchy-warm-catppuccin-theme",
      short: "omarchy-warm-catppuccin-theme",
      layer: "Linux & Local AI Tooling",
      stack: "Omarchy · Lua · MIT",
      desc: "Warm, restrained Catppuccin Mocha color variant for the Omarchy Linux desktop with synchronized Hyprland, bar, Neovim, and terminal palettes.",
      cardId: "card-omarchy-warm-catppuccin-theme",
      filterCategory: "linux-systems",
      primaryUrl: "https://github.com/lennertvhoy/omarchy-warm-catppuccin-theme",
      primaryLabel: "Open GitHub",
      secondaryUrl: "https://lennertvhoy.github.io/Lenny_Guides/linux/arch-omarchy-daily-driver/",
      secondaryLabel: "Omarchy Guide",
      edges: ["wayland-raw-accel", "krita-mcp", "lenny-guides"]
    },
    "boundary-chess": {
      title: "boundary-chess-engine",
      short: "boundary-chess-engine",
      layer: "Research & Generative Art",
      stack: "Rust · AGPL-3.0",
      desc: "Rust research engine for Infinite Chess studying artificial boundaries, king escape topology, and verified static containment certificates, paired with an egui visual inspector.",
      cardId: "repo-boundary-chess",
      filterCategory: "creative-research",
      primaryUrl: "https://github.com/lennertvhoy/boundary-chess-engine",
      primaryLabel: "Open GitHub",
      edges: ["cognitionstate", "sumi-cosmos"]
    },
    "sumi-cosmos": {
      title: "sumi-cosmos",
      short: "sumi-cosmos",
      layer: "Research & Generative Art",
      stack: "Python / Blender · Generative Art",
      desc: "Headless Blender and procedural composition pipeline turning 3D architectural relief passes into Japanese sumi-e ink-and-cosmos artwork.",
      cardId: "repo-sumi-cosmos",
      filterCategory: "creative-research",
      primaryUrl: "https://github.com/lennertvhoy/sumi-cosmos",
      primaryLabel: "Open GitHub",
      edges: ["krita-mcp", "boundary-chess"]
    },
    "lenny-guides": {
      title: "Lenny Guides — Field Manual",
      short: "Lenny Guides",
      layer: "Writing, Book & Almanac",
      stack: "Bilingual (EN / NL) · MkDocs",
      desc: "Four years of daily AI workflows, prompt patterns, failure postmortems, Linux and Wayland setups, local AI tuning, and networking runbooks.",
      cardId: "card-lenny-guides",
      primaryUrl: "https://lennertvhoy.github.io/Lenny_Guides/",
      primaryLabel: "Open Almanac",
      secondaryUrl: "https://github.com/lennertvhoy/Lenny_Guides",
      secondaryLabel: "Source",
      edges: ["projectstate", "studystate", "supportplane", "wayland-raw-accel", "rocm-gpu-tts", "omarchy-theme", "the-last-light", "cidr-converter"]
    },
    "the-last-light": {
      title: "The Last Light",
      short: "The Last Light",
      layer: "Writing, Book & Almanac",
      stack: "22 Chapters · CC BY-SA 4.0",
      desc: "An open-source 22-chapter book exploring AI systems, human agency, and conscious delegation — what we gain when tools carry the load, and what must remain ours to judge.",
      cardId: "card-the-last-light",
      primaryUrl: "https://lennertvhoy.github.io/Lenny_Guides/book/",
      primaryLabel: "Read Book",
      edges: ["cognitionstate", "rocm-gpu-tts", "lenny-guides"]
    },
    "cidr-converter": {
      title: "LenniesAmazingCIDRConverter",
      short: "LenniesAmazingCIDRConverter",
      layer: "Writing, Book & Almanac",
      stack: "PowerShell · Teaching Tool",
      desc: "Dutch PowerShell 7 CLI that calculates equal-split, host-based, and VLSM IPv4 subnets step by step and verifies student exercises with a built-in self-check.",
      cardId: "repo-cidr-converter",
      filterCategory: "teaching",
      primaryUrl: "https://github.com/lennertvhoy/LenniesAmazingCIDRConverter",
      primaryLabel: "Open GitHub",
      edges: ["studystate", "lenny-guides"]
    }
  };

  var archCanvas = document.getElementById("arch-canvas");
  var archWires = document.getElementById("arch-wires");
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

  function renderArchWires() {
    if (!archCanvas || !archWires) {
      return;
    }
    var canvasRect = archCanvas.getBoundingClientRect();
    if (!canvasRect.width || !canvasRect.height) {
      return;
    }

    var nodeEls = {};
    archButtons.forEach(function (btn) {
      nodeEls[btn.getAttribute("data-node")] = btn;
    });

    if (wirePairs.length === 0) {
      wirePairs = getUniqueWirePairs();
    }

    var svgNS = "http://www.w3.org/2000/svg";
    archWires.setAttribute("viewBox", "0 0 " + Math.round(canvasRect.width) + " " + Math.round(canvasRect.height));
    while (archWires.firstChild) {
      archWires.removeChild(archWires.firstChild);
    }

    wirePairs.forEach(function (pair) {
      var a = nodeEls[pair[0]];
      var b = nodeEls[pair[1]];
      if (!a || !b) {
        return;
      }
      var ra = a.getBoundingClientRect();
      var rb = b.getBoundingClientRect();

      var ax = ra.left - canvasRect.left + ra.width / 2;
      var ay = ra.top - canvasRect.top + ra.height / 2;
      var bx = rb.left - canvasRect.left + rb.width / 2;
      var by = rb.top - canvasRect.top + rb.height / 2;

      // Prefer side ports when nodes sit in different columns.
      if (Math.abs(ra.left - rb.left) > 40) {
        if (ra.left < rb.left) {
          ax = ra.right - canvasRect.left;
          bx = rb.left - canvasRect.left;
        } else {
          ax = ra.left - canvasRect.left;
          bx = rb.right - canvasRect.left;
        }
      }

      var dx = Math.max(28, Math.abs(bx - ax) * 0.45);
      var cx1 = ax < bx ? ax + dx : ax - dx;
      var cx2 = ax < bx ? bx - dx : bx + dx;
      var pathData = "M " + ax.toFixed(1) + " " + ay.toFixed(1) +
        " C " + cx1.toFixed(1) + " " + ay.toFixed(1) +
        ", " + cx2.toFixed(1) + " " + by.toFixed(1) +
        ", " + bx.toFixed(1) + " " + by.toFixed(1);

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

  function selectArchNode(nodeId) {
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
          selectArchNode(edgeId);
        });
        archEdgeChips.appendChild(chip);
      });
    }

    if (archActions) {
      while (archActions.firstChild) {
        archActions.removeChild(archActions.firstChild);
      }
      if (spec.cardId) {
        var jumpBtn = document.createElement("button");
        jumpBtn.type = "button";
        jumpBtn.className = "btn btn-primary btn-sm";
        jumpBtn.textContent = "Jump to card";
        jumpBtn.addEventListener("click", function () {
          focusCardById(spec.cardId);
        });
        archActions.appendChild(jumpBtn);
      } else if (spec.filterCategory) {
        var filterLinkBtn = document.createElement("button");
        filterLinkBtn.type = "button";
        filterLinkBtn.className = "btn btn-secondary btn-sm";
        filterLinkBtn.textContent = "Filter Linux & Systems";
        filterLinkBtn.addEventListener("click", function () {
          applyFilter(spec.filterCategory);
          var workSection = document.getElementById("work");
          if (workSection) {
            workSection.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        });
        archActions.appendChild(filterLinkBtn);
      }

      if (spec.primaryUrl) {
        archActions.appendChild(createLinkEl(spec.primaryUrl, spec.primaryLabel || "Open", "btn btn-secondary btn-sm"));
      }
      if (spec.secondaryUrl) {
        archActions.appendChild(createLinkEl(spec.secondaryUrl, spec.secondaryLabel || "Source", "card-link card-link--muted"));
      }
    }
  }

  archButtons.forEach(function (btn) {
    var nodeId = btn.getAttribute("data-node");
    btn.addEventListener("click", function () {
      selectArchNode(nodeId);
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
    selectArchNode(selectedNodeId);
    window.requestAnimationFrame(renderArchWires);
    if (typeof ResizeObserver === "function") {
      var resizeObserver = new ResizeObserver(function () {
        window.requestAnimationFrame(renderArchWires);
      });
      resizeObserver.observe(archCanvas);
    } else {
      window.addEventListener("resize", renderArchWires);
    }
  }

  /* ---------------- Command Palette (Cmd+K / /) ---------------- */

  var CMDK_ITEMS = [
    // Interactive tools & live demos
    {
      id: "tool-delegation-router",
      kind: "Interactive",
      title: "Conscious Delegation & Compute Router",
      sub: "Decision router across deterministic scripts, local AI, bulk & frontier lanes",
      tags: "interactive router compute delegation routing llm cost model",
      url: "https://lennertvhoy.github.io/Lenny_Guides/interactive/delegation-router/",
      dest: "Almanac ↗"
    },
    {
      id: "tool-aim-benchmark",
      kind: "Live Demo",
      title: "3D Aim Benchmark (wayland-raw-accel)",
      sub: "Live playable 3D Canvas aim benchmark for mouse acceleration curves",
      tags: "3d aim benchmark wayland raw accel sensitivity canvas interactive playable",
      url: "https://lennertvhoy.github.io/wayland-raw-accel/",
      dest: "Live ↗"
    },

    // All public repos (12 featured cards + StatePort-Site + Lenny_Guides + profile + portfolio source)
    {
      id: "repo-item-projectstate",
      kind: "Repo",
      title: "ProjectState_Template",
      sub: "Outcome-first repository workflow and host hooks for coding agents",
      tags: "python ai state workflow hooks template flagship",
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
      dest: "Live ↗"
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
      cardId: "card-omarchy-warm-catppuccin-theme",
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
      title: "Lenny_Guides (Field Manual)",
      sub: "Bilingual EN/NL MkDocs almanac for AI workflows, Linux & networking",
      tags: "mkdocs almanac field manual docs en nl github",
      url: "https://lennertvhoy.github.io/Lenny_Guides/",
      cardId: "card-lenny-guides",
      dest: "Card ↓"
    },
    {
      id: "repo-item-profile-readme",
      kind: "Repo",
      title: "lennertvhoy (Profile README)",
      sub: "GitHub profile repository powering the @lennertvhoy overview",
      tags: "github profile readme markdown lennertvhoy",
      url: "https://github.com/lennertvhoy/lennertvhoy",
      dest: "GitHub ↗"
    },
    {
      id: "repo-item-portfolio-source",
      kind: "Repo",
      title: "lennertvhoy.github.io (Source)",
      sub: "Source repository for this static portfolio & Complete Public Index",
      tags: "portfolio source html css js github pages mit lennertvhoy.github.io",
      url: "https://github.com/lennertvhoy/lennertvhoy.github.io",
      dest: "GitHub ↗"
    },

    // Archived public repositories (3)
    {
      id: "repo-item-nixos-homelab",
      kind: "Archived",
      title: "nixos-homelab",
      sub: "Declarative NixOS workstation flake, superseded by Arch/Omarchy",
      tags: "nixos homelab flake linux arch omarchy archived",
      url: "https://github.com/lennertvhoy/nixos-homelab",
      dest: "Archive ↗"
    },
    {
      id: "repo-item-vib-single-cell",
      kind: "Archived",
      title: "vib_single_cell_project",
      sub: "Single-cell RNA-seq bioinformatics notebook on public GEO GSE161529",
      tags: "bioinformatics scrna-seq single-cell scanpy gse161529 jupyter archived",
      url: "https://github.com/lennertvhoy/vib_single_cell_project",
      dest: "Archive ↗"
    },
    {
      id: "repo-item-game-center",
      kind: "Archived",
      title: "Game_Center",
      sub: "Dutch Cisco Packet Tracer subnetting & routing lab",
      tags: "cisco packet tracer networking subnetting routing dutch lab archived",
      url: "https://github.com/lennertvhoy/Game_Center",
      dest: "Archive ↗"
    },

    // Public Profiles
    {
      id: "profile-github",
      kind: "Profile",
      title: "GitHub (@lennertvhoy)",
      sub: "All 16 active and 3 archived public GitHub repositories",
      tags: "github profile lennertvhoy repos",
      url: "https://github.com/lennertvhoy",
      dest: "GitHub ↗"
    },
    {
      id: "profile-linkedin",
      kind: "Profile",
      title: "LinkedIn",
      sub: "Public LinkedIn profile for Lennert Van Hoyweghen",
      tags: "linkedin profile lennert van hoyweghen",
      url: "https://www.linkedin.com/in/lennert-van-hoyweghen-952217119/",
      dest: "LinkedIn ↗"
    },

    // Lenny Guides Almanac sections
    {
      id: "almanac-prompt-armory",
      kind: "Almanac",
      title: "Prompt Armory",
      sub: "Scoped worker briefs, negative constraints & diff-only prompt patterns",
      tags: "prompts armory patterns briefs constraints almanac",
      url: "https://lennertvhoy.github.io/Lenny_Guides/prompts/prompt-patterns/",
      dest: "Almanac ↗"
    },
    {
      id: "almanac-postmortem-museum",
      kind: "Almanac",
      title: "Postmortem Museum",
      sub: "623-turn 153M-token loop, silent stalls & real agent failure modes",
      tags: "postmortem museum failure modes 623 153m tokens loops",
      url: "https://lennertvhoy.github.io/Lenny_Guides/prompts/agent-failure-modes/",
      dest: "Almanac ↗"
    },
    {
      id: "almanac-linux-wayland",
      kind: "Almanac",
      title: "Linux / Wayland",
      sub: "Raw mouse input, pointer acceleration & Hyprland display ergonomics",
      tags: "linux wayland hyprland raw accel input monitors",
      url: "https://lennertvhoy.github.io/Lenny_Guides/linux/wayland-raw-accel-and-input/",
      dest: "Almanac ↗"
    },
    {
      id: "almanac-mullvad-tailscale",
      kind: "Almanac",
      title: "Mullvad + Tailscale",
      sub: "VPN kill switch coexistence, split tunneling & local SSH reachability",
      tags: "mullvad tailscale vpn split tunnel networking wireguard",
      url: "https://lennertvhoy.github.io/Lenny_Guides/systems/mullvad-and-tailscale/",
      dest: "Almanac ↗"
    },
    {
      id: "almanac-rocm-local-ai",
      kind: "Almanac",
      title: "ROCm Local AI",
      sub: "Local AMD ROCm TTS, VRAM guardrails & warm/cold systemd units",
      tags: "rocm amd gpu local ai tts vram inference",
      url: "https://lennertvhoy.github.io/Lenny_Guides/local-ai/rocm-local-tts-and-vram/",
      dest: "Almanac ↗"
    },
    {
      id: "almanac-dotfiles",
      kind: "Almanac",
      title: "Dotfiles & Arch / Omarchy",
      sub: "Daily-driver Arch + Omarchy workstation layout, configs & systemd hygiene",
      tags: "dotfiles arch omarchy hyprland config systemd",
      url: "https://lennertvhoy.github.io/Lenny_Guides/linux/arch-omarchy-daily-driver/",
      dest: "Almanac ↗"
    },
    {
      id: "almanac-timeline",
      kind: "Interactive",
      title: "2022–2026 Builder Timeline",
      sub: "Interactive filterable timeline spanning 4 years of AI, Linux, tools & writing",
      tags: "timeline history 2022 2023 2024 2025 2026 archive milestones interactive",
      url: "https://lennertvhoy.github.io/Lenny_Guides/interactive/timeline/",
      dest: "Timeline ↗"
    },
    {
      id: "almanac-open-problems",
      kind: "Almanac",
      title: "Ideas & Open Problems",
      sub: "Unsolved agent, verification & local-systems boundaries still under study",
      tags: "ideas open problems research questions unknowns almanac",
      url: "https://lennertvhoy.github.io/Lenny_Guides/ideas/ideas-and-open-problems/",
      dest: "Almanac ↗"
    },
    {
      id: "almanac-project-graveyard",
      kind: "Almanac",
      title: "Project Graveyard",
      sub: "Retired tools and archived experiments with honest notes on why they stopped",
      tags: "project graveyard retired archived experiments postmortem",
      url: "https://lennertvhoy.github.io/Lenny_Guides/ideas/project-graveyard/",
      dest: "Almanac ↗"
    },

    // Book & Page sections
    {
      id: "book-the-last-light",
      kind: "Book",
      title: "The Last Light",
      sub: "22-chapter open-source book on AI, cognitive debt & human agency (CC BY-SA 4.0)",
      tags: "book last light 22 chapters human agency conscious delegation",
      url: "https://lennertvhoy.github.io/Lenny_Guides/book/",
      dest: "Book ↗"
    },
    {
      id: "page-ecosystem",
      kind: "Section",
      title: "Ecosystem Architecture Map",
      sub: "Interactive 4-layer map connecting state, Linux/AI, research & writing",
      tags: "architecture map layers graph connections",
      cardId: "ecosystem",
      dest: "Section ↓"
    },
    {
      id: "page-directory",
      kind: "Section",
      title: "Complete Public Index (#directory)",
      sub: "Filterable index of all 7 live sites/apps, 16 active repos, 3 archives & 2 profiles",
      tags: "directory index complete catalog all repos live sites archives profiles",
      cardId: "directory",
      dest: "Section ↓"
    }
  ];

  var cmdkDialog = document.getElementById("cmdk-dialog");
  var cmdkTrigger = document.getElementById("cmdk-trigger");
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

    // Direct substring match in title
    var titlePos = titleLower.indexOf(q);
    if (titlePos !== -1) {
      var exactIndices = [];
      for (var i = 0; i < q.length; i += 1) {
        exactIndices.push(titlePos + i);
      }
      var bonus = titlePos === 0 ? 180 : 140;
      return { score: bonus - titlePos, titleIndices: exactIndices };
    }

    // Multi-token match across all fields
    var tokens = q.split(/\s+/).filter(Boolean);
    if (tokens.length > 1) {
      var allTokensFound = tokens.every(function (tok) {
        return hayLower.indexOf(tok) !== -1;
      });
      if (allTokensFound) {
        return { score: 95, titleIndices: [] };
      }
    }

    // Substring match in subtitle/tags
    if (hayLower.indexOf(q) !== -1) {
      return { score: 80, titleIndices: [] };
    }

    // Fuzzy subsequence match on title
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

    // Fuzzy subsequence match across haystack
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
      if (cmdkDialog && !cmdkDialog.open && !isEditableElement(document.activeElement)) {
        e.preventDefault();
        openPalette();
      }
    }
  });

  /* ---------------- Complete Public Index (#directory) ---------------- */

  var dirFilterButtons = Array.prototype.slice.call(document.querySelectorAll(".dir-filter-btn"));
  var dirRows = Array.prototype.slice.call(document.querySelectorAll("#dir-list .dir-row"));
  var dirSearchInput = document.getElementById("dir-search");
  var dirStatus = document.getElementById("dir-status");
  var dirEmpty = document.getElementById("dir-empty");
  var activeDirFilter = "all";

  function applyDirectoryFilters() {
    if (dirRows.length === 0) {
      return;
    }
    var query = dirSearchInput ? dirSearchInput.value.toLowerCase().trim() : "";
    var tokens = query ? query.split(/\s+/).filter(Boolean) : [];
    var visibleCount = 0;

    dirRows.forEach(function (row) {
      var cat = row.getAttribute("data-dir-cat") || "";
      var catMatch = activeDirFilter === "all" || cat === activeDirFilter;
      var textMatch = true;

      if (tokens.length > 0) {
        var hay = (row.textContent + " " + (row.getAttribute("data-dir-tags") || "")).toLowerCase();
        textMatch = tokens.every(function (tok) {
          return hay.indexOf(tok) !== -1;
        });
      }

      var show = catMatch && textMatch;
      row.hidden = !show;
      if (show) {
        visibleCount += 1;
      }
    });

    if (dirStatus) {
      dirStatus.textContent = "Showing " + visibleCount + " of " + dirRows.length;
    }
    if (dirEmpty) {
      dirEmpty.hidden = visibleCount > 0;
    }
  }

  dirFilterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      activeDirFilter = btn.getAttribute("data-dir-filter") || "all";
      dirFilterButtons.forEach(function (other) {
        var isActive = other === btn;
        other.classList.toggle("is-active", isActive);
        other.setAttribute("aria-pressed", String(isActive));
      });
      applyDirectoryFilters();
    });
  });

  if (dirSearchInput) {
    dirSearchInput.addEventListener("input", applyDirectoryFilters);
  }
})();
