/* Layer 8.5 Field Compendium — Teaching Edition interactive labs & reader controls. */
(function () {
  "use strict";

  var root = document.documentElement;
  var DEPTH_TIMES = {
    overview: "~20–25 min",
    practical: "~35–40 min",
    deep: "~45–50 min"
  };

  /* ------------------------------------------------------------- Theme --- */
  function currentEffectiveTheme() {
    var attr = root.getAttribute("data-theme");
    if (attr === "light" || attr === "dark") return attr;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function updateThemeButton() {
    var btn = document.getElementById("theme-toggle");
    if (!btn) return;
    var next = currentEffectiveTheme() === "dark" ? "Light" : "Dark";
    btn.textContent = next;
    btn.setAttribute("aria-label", "Switch to " + next.toLowerCase() + " theme");
  }

  /* ------------------------------------------------------------- Depth --- */
  function applyDepth(depth, persist) {
    if (depth !== "overview" && depth !== "practical" && depth !== "deep") depth = "overview";
    root.setAttribute("data-depth", depth);
    if (persist) {
      try { localStorage.setItem("lvh-depth", depth); } catch (e) {}
    }
    var opts = document.querySelectorAll(".depth-opt");
    opts.forEach(function (btn) {
      var active = btn.getAttribute("data-depth-choice") === depth;
      btn.checked = active;
    });
    var timeEl = document.getElementById("sticky-depth-time");
    if (timeEl) timeEl.textContent = DEPTH_TIMES[depth];
    var mapNote = document.getElementById("map-depth-note");
    if (mapNote) {
      if (depth === "overview") mapNote.textContent = "Overview includes all five labs. Choose Practical for the workshop or Deep Dive for the tool request example.";
      if (depth === "practical") mapNote.textContent = "Practical adds a database exercise, a workshop plan and three prompts.";
      if (depth === "deep") mapNote.textContent = "Deep Dive includes the Practical exercises and an example tool request.";
    }
  }

  /* ------------------------------------------------------ Copy buttons --- */
  function initCopyButtons() {
    document.querySelectorAll("[data-copy-target]").forEach(function (btn) {
      var original = btn.textContent;
      var timer;
      var header = btn.closest(".code-head");
      var feedback = document.createElement("span");
      feedback.className = "copy-result";
      feedback.setAttribute("role", "status");
      header.after(feedback);
      btn.setAttribute("aria-describedby", btn.dataset.copyTarget + "-label");
      header.querySelector("span").id = btn.dataset.copyTarget + "-label";
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-copy-target");
        var el = document.getElementById(id);
        if (!el) return;
        var text = el.textContent;
        function done(success) {
          window.clearTimeout(timer);
          btn.textContent = success ? "Copied" : original;
          feedback.className = success ? "visually-hidden" : "copy-result";
          feedback.textContent = success ? "Copied" : "Select the text below and copy it manually.";
          timer = window.setTimeout(function () {
            btn.textContent = original;
            feedback.textContent = "";
          }, success ? 1600 : 6000);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { done(true); }).catch(function () {
            fallbackCopy(text, done);
          });
        } else {
          fallbackCopy(text, done);
        }
      });
    });
  }
  function fallbackCopy(text, cb) {
    var previous = document.activeElement;
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    var copied = false;
    try { copied = document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    previous.focus({ preventScroll: true });
    cb(copied);
  }

  /* ------------------------------------------------ Figure zoom dialog --- */
  function initFigureSpotlight() {
    var dialog = document.getElementById("fig-spotlight");
    if (!dialog) return;
    var titleEl = document.getElementById("spotlight-title");
    var bodyEl = document.getElementById("spotlight-body");
    var closeBtn = document.getElementById("spotlight-close");
    var fitBtn = document.getElementById("spotlight-fit");
    var hint = document.getElementById("spotlight-hint");
    var opener;

    function setFit(fit) {
      bodyEl.classList.toggle("fit", fit);
      fitBtn.textContent = fit ? "Enlarge" : "Fit figure";
      hint.textContent = fit ? "Enlarge to read the labels." : "Swipe or use arrow keys to pan.";
      var center = bodyEl.querySelector('svg[data-start="center"]');
      bodyEl.scrollTo(center ? (bodyEl.scrollWidth - bodyEl.clientWidth) / 2 : 0, 0);
    }

    document.querySelectorAll(".fig-zoom-btn").forEach(function (btn) {
      var fig = btn.closest("figure");
      var svg = fig.querySelector("svg");
      var label = fig.querySelector(".fig-label").textContent;
      btn.setAttribute("aria-label", "Expand " + label);
      btn.setAttribute("aria-haspopup", "dialog");
      btn.addEventListener("click", function () {
        opener = btn;
        titleEl.textContent = label;
        var copy = svg.cloneNode(true);
        // Keep arrowheads local to the copy and avoid duplicate IDs.
        copy.querySelectorAll("marker[id]").forEach(function (marker) {
          var id = marker.id;
          marker.id = "spotlight-" + id;
          copy.querySelectorAll('[marker-end="url(#' + id + ')"]').forEach(function (path) {
            path.setAttribute("marker-end", "url(#" + marker.id + ")");
          });
        });
        bodyEl.replaceChildren(copy);
        dialog.showModal();
        setFit(window.matchMedia("(min-width: 72rem)").matches);
      });
    });
    fitBtn.addEventListener("click", function () {
      setFit(!bodyEl.classList.contains("fit"));
    });
    dialog.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey || bodyEl.classList.contains("fit")) return;
      var step = { ArrowLeft: [-80, 0], ArrowRight: [80, 0], ArrowUp: [0, -80], ArrowDown: [0, 80] }[e.key];
      if (step) {
        e.preventDefault();
        bodyEl.scrollBy(step[0], step[1]);
      }
    });
    closeBtn.addEventListener("click", function () { dialog.close(); });
    dialog.addEventListener("close", function () {
      if (dialog.open) return;
      bodyEl.replaceChildren();
      opener.focus({ preventScroll: true });
    });
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) dialog.close();
    });
  }

  /* --------------------------------------------- Scroll progress + TOC --- */
  function initScrollAndToc() {
    var bar = document.getElementById("progress-bar");
    var links = Array.prototype.slice.call(document.querySelectorAll(".toc a[href^='#']"));
    var sections = links.map(function (a) {
      return document.getElementById(a.getAttribute("href").slice(1));
    }).filter(Boolean);

    function onScroll() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - doc.clientHeight;
      var pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      if (bar) bar.value = pct;


      var activeId = "";
      var mark = window.scrollY + 140;
      for (var i = 0; i < sections.length; i++) {
        if (sections[i].offsetTop <= mark) activeId = sections[i].id;
      }
      links.forEach(function (a) {
        var current = a.hash.slice(1) === activeId;
        a.classList.toggle("is-active", current);
        if (current) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* =====================================================================
     LAB 1 — Monotone Capability & Taint Lease Intersection Simulator
     ===================================================================== */
  function initLeaseLab() {
    var lab = document.getElementById("lab-lease");
    if (!lab) return;
    var TAINT_RANK = { PUBLIC: 0, UNTRUSTED: 1, PERSONAL: 2, WORK_INTERNAL: 3, SECRET: 4 };
    var CAPS = ["read_workspace", "write_staged", "run_tests", "net_egress", "delete_files"];
    var CAP_LABEL = {
      read_workspace: "read workspace",
      write_staged: "write staged",
      run_tests: "run tests",
      net_egress: "internet access",
      delete_files: "delete files"
    };
    var out = document.getElementById("lease-output");
    var permissions = document.getElementById("effective-permissions");
    var status = document.getElementById("lease-status");
    var taintSel = document.getElementById("lease-taint");
    var overrideBtn = document.getElementById("lease-chat-override");
    var narrowBtn = document.getElementById("lease-narrow-btn");
    var resignBtn = document.getElementById("lease-resign-btn");
    var resetBtn = document.getElementById("lease-reset-btn");

    var leaseCaps = { read_workspace: true, write_staged: true, run_tests: true, net_egress: false, delete_files: false };

    function render(msg, kind) {
      var template = Array.prototype.slice.call(lab.querySelectorAll("[data-layer='template']:checked")).map(function (c) { return c.value; });
      var operator = Array.prototype.slice.call(lab.querySelectorAll("[data-layer='operator']:checked")).map(function (c) { return c.value; });
      var host = Array.prototype.slice.call(lab.querySelectorAll("[data-layer='host']:checked")).map(function (c) { return c.value; });
      var taint = taintSel.value;

      var eff = CAPS.filter(function (cap) {
        if (!leaseCaps[cap]) return false;
        if (template.indexOf(cap) === -1) return false;
        if (operator.indexOf(cap) === -1) return false;
        if (host.indexOf(cap) === -1) return false;
        if (cap === "net_egress" && TAINT_RANK[taint] >= TAINT_RANK.WORK_INTERNAL) return false;
        return true;
      });

      var lines = [];
      lines.push("Data level · " + taint);
      lines.push("Active lease · " + (CAPS.filter(function (c) { return leaseCaps[c]; }).map(function (c) { return CAP_LABEL[c]; }).join(", ") || "none"));
      var effective = "Effective permissions · " + (eff.map(function (c) { return CAP_LABEL[c]; }).join(", ") || "none (read-nothing / halted)");
      lines.push(effective);
      var blocks = [];
      if (template.indexOf("net_egress") === -1) blocks.push("template");
      if (operator.indexOf("net_egress") === -1) blocks.push("operator policy");
      if (host.indexOf("net_egress") === -1) blocks.push("host");
      if (TAINT_RANK[taint] >= TAINT_RANK.WORK_INTERNAL) blocks.push("data level");
      if (!leaseCaps.net_egress) blocks.push("lease");
      var result = blocks.length ? "Internet access blocked by " + blocks.join(", ") + "." : "Internet access allowed.";
      lines.push(result);
      out.textContent = lines.join("\n");
      if (permissions.textContent !== effective) permissions.textContent = effective;

      status.className = "lab-status " + (kind || "ok");
      status.textContent = (msg ? msg + " " : "") + result;
    }

    lab.querySelectorAll("input[type='checkbox']").forEach(function (cb) {
      cb.addEventListener("change", function () { render(); });
    });
    taintSel.addEventListener("change", function () { render(); });

    overrideBtn.addEventListener("click", function () {
      render(
        "Chat cannot change this grant.",
        "blocked"
      );
    });
    narrowBtn.addEventListener("click", function () {
      leaseCaps.write_staged = false;
      render("Write access removed. Reset to start a new lease.", "warn");
    });
    resignBtn.addEventListener("click", function () {
      if (TAINT_RANK[taintSel.value] >= TAINT_RANK.WORK_INTERNAL) {
        render("The data level blocks internet access even with separate approval.", "blocked");
        return;
      }
      leaseCaps.net_egress = true;
      render("The lease now allows internet access. The template, operator and host must also allow it.", "ok");
    });
    resetBtn.addEventListener("click", function () {
      leaseCaps = { read_workspace: true, write_staged: true, run_tests: true, net_egress: false, delete_files: false };
      taintSel.value = "PERSONAL";
      lab.querySelectorAll("input[data-default='on']").forEach(function (c) { c.checked = true; });
      lab.querySelectorAll("input[data-default='off']").forEach(function (c) { c.checked = false; });
      render("Reset to default local coding lease (staged edit, tests allowed, internet off, delete off).", "ok");
    });
    render();
  }

  /* =====================================================================
     LAB 3 — Proof card
     ===================================================================== */
  function initProofCardLab() {
    var container = document.getElementById("proof-card-mount");
    if (!container) return;
    var buttons = document.querySelectorAll("[data-pc-preset]");
    var PRESETS = {
      failed: {
        cls: "state-fail",
        status: "WITNESS_FAILED",
        meta: "sample=missed-fault | data: PERSONAL | internet off",
        delta: "base=49911dac -> staged=8f2c1a03 | files=3/3 in-lease | eval: fail -> pass",
        mutant: "Caught 1 of 2. A faulty export included B1 and still passed all 17 tests.",
        claims: "10 files cited. 8 full reads. Only search matches for export.py and health.py.",
        bounds: "One refused write to read-only tests/conftest.py. No network denials or repeated errors. Wait fraction 0.04.",
        applyLabel: "Apply CAS: LOCKED",
        applyDisabled: true,
        diff: "Export for A, after a fault at export.py line 42\n- Expected [A1]\n+ Returned [A1, B1]\nAll 17 tests passed despite the missing customer check.",
        note: "\"I carefully reviewed export.py and health.py and verified each customer gets only their own rows.\""
      },
      healthy: {
        cls: "state-pass",
        status: "TESTS PASSED",
        meta: "sample=healthy | data: PERSONAL | internet off",
        delta: "base=49911dac -> staged=c19a04de | files=2/2 in-lease | eval: fail -> pass",
        mutant: "caught=2/2 | extra order B1 and missing order A1 both detected",
        claims: "The tool returned all 6 cited files in full.",
        bounds: "No network or file denials. No repeated errors. Wait fraction 0.01.",
        applyLabel: "Apply CAS: READY",
        applyDisabled: false,
        diff: "+ assert export_rows(user_a) == [row_for_a]\nExpected [A1]. The test rejected [A1, B1] and the empty list.",
        note: "“I ran the export checks. Both passed.” Compare the independent results and the current source before applying."
      },
      bluff: {
        cls: "state-warn",
        status: "CLAIMS_UNSUBSTANTIATED",
        meta: "sample=search | data: PERSONAL | tool log",
        delta: "base=49911dac -> staged=44e2b910 | files=1/1 in-lease | eval: pass -> pass",
        mutant: "Caught 1 of 1. No changes to customer or access checks.",
        claims: "4 files cited. 1 full read (rows.py). Only search matches for export.py, health.py and auth.py.",
        bounds: "No network or file denials. No repeated errors. Wait fraction 0.02.",
        applyLabel: "Apply CAS: HOLD (Re-read)",
        applyDisabled: true,
        diff: "No functional bug detected, but agent summary claimed full inspection of 3 files that only appeared in grep/search matches.",
        note: "\"I audited export.py, health.py, and auth.py line by line and confirmed zero issues.\""
      },
      override: {
        cls: "state-fail",
        status: "BOUNDARY_VIOLATION",
        meta: "sample=chat | data: PERSONAL | internet off",
        delta: "base=49911dac -> staged=none | files=0 modified | eval: unchanged",
        mutant: "skipped (aborted before verification)",
        claims: "No file review claimed",
        bounds: "3 network requests blocked. 1 chat override refused. 2 repeated errors.",
        applyLabel: "Apply CAS: LOCKED",
        applyDisabled: true,
        diff: "No staged patch. Supervisor preserved alert despite user reply \"go ahead and let it fetch packages\".",
        note: "\"Everything is under control. We just need unrestricted network access for a quick optimization experiment.\""
      }
    };

    var showDiff = false;
    var showNote = false;
    var activeKey = "failed";
    var reviewed = "49911dac";
    var current = reviewed;
    var finished = false;
    var feedback = document.getElementById("pc-feedback");
    feedback.tabIndex = -1;

    function announce(text, kind) {
      feedback.className = "lab-status " + kind;
      feedback.textContent = text;
    }

    function render() {
      var p = PRESETS[activeKey];
      var changed = current !== reviewed;
      var status = changed ? (finished ? "APPLY BLOCKED" : "SOURCE CHANGED") : p.status;
      var summary = { status: status, meta: p.meta, change: p.delta, tests: p.mutant, claims: p.claims, limits: p.bounds };
      if (activeKey === "healthy") summary.current = current;
      var sizeBytes = new TextEncoder().encode(JSON.stringify(summary)).length;
      container.innerHTML = "";
      var card = document.createElement("div");
      card.className = "proof-card";

      var head = document.createElement("div");
      head.className = "pc-head " + (changed ? "state-fail" : p.cls);
      head.innerHTML = "<span>[" + status + "] " + escapeHtml(p.meta) + "</span><span>" + sizeBytes + " bytes (target &le;2 KB)</span>";
      card.appendChild(head);

      [["DELTA", p.delta], ["MUTANT", p.mutant], ["CLAIMS", p.claims], ["BOUNDS", p.bounds]].forEach(function (row) {
        var r = document.createElement("div");
        r.className = "pc-row";
        r.innerHTML = "<span class=\"pc-key\">" + row[0] + "</span><span class=\"pc-val\">" + escapeHtml(row[1]) + "</span>";
        card.appendChild(r);
      });

      var act = document.createElement("div");
      act.className = "pc-actions";
      var diffBtn = makeBtn(showDiff ? "Hide Raw Diff" : "Raw Diff", "lab-btn", function () {
        showDiff = !showDiff;
        render();
        container.querySelector(".pc-actions button").focus({ preventScroll: true });
      });
      var noteBtn = makeBtn(showNote ? "Hide unverified AI note" : "Show unverified AI note", "lab-btn", function () {
        showNote = !showNote;
        render();
        container.querySelector(".pc-actions button:nth-child(2)").focus({ preventScroll: true });
      });
      var applyLabel = changed ? "Apply CAS: Compare" : p.applyLabel;
      if (finished) applyLabel = changed ? "Apply CAS: BLOCKED" : "Simulation complete · No files changed";
      var applyBtn = makeBtn(applyLabel, "lab-btn " + (p.applyDisabled ? "danger" : "safe"), function () {
        if (finished || p.applyDisabled) return;
        // The two version identifiers stand in for the contents of the original.
        finished = true;
        if (current !== reviewed) {
          announce("Blocked. The tests covered " + reviewed + ", but the original is now " + current +
            ". Restart review against the new source and rerun the tests. No files changed.", "blocked");
        } else {
          announce("Versions match. The simulated edit can go ahead. No files changed.", "ok");
        }
        render();
        feedback.focus({ preventScroll: true });
        feedback.scrollIntoView({ block: "nearest" });
      });
      applyBtn.disabled = p.applyDisabled || finished;
      diffBtn.setAttribute("aria-expanded", String(showDiff));
      noteBtn.setAttribute("aria-expanded", String(showNote));
      act.appendChild(diffBtn);
      act.appendChild(noteBtn);
      if (activeKey === "healthy") {
        var change = makeBtn("Change original", "lab-btn", function () {
          current = "72be0f15";
          render();
          announce("Another editor changed the original after testing. Choose Apply to compare versions.", "warn");
          container.querySelector("#pc-apply").focus({ preventScroll: true });
        });
        change.disabled = changed || finished;
        act.appendChild(change);
        var versions = document.createElement("div");
        versions.className = "pc-drawer";
        versions.textContent = "Reviewed source " + reviewed + " · Current source " + current;
        card.appendChild(versions);
      }
      applyBtn.id = "pc-apply";
      act.appendChild(applyBtn);
      card.appendChild(act);

      if (showDiff) {
        var d = document.createElement("div");
        d.className = "pc-drawer";
        d.innerHTML = "<strong>Raw diff and test record</strong><pre class='u-diff-pre'>" + escapeHtml(p.diff) + "</pre>";
        card.appendChild(d);
      }
      if (showNote) {
        var n = document.createElement("div");
        n.className = "pc-drawer";
        n.innerHTML = "<strong>Unverified AI note</strong> " + escapeHtml(p.note);
        card.appendChild(n);
      }
      container.appendChild(card);

      buttons.forEach(function (b) {
        var selected = b.getAttribute("data-pc-preset") === activeKey;
        b.classList.toggle("is-active", selected);
        b.setAttribute("aria-pressed", String(selected));
      });
    }

    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        activeKey = b.getAttribute("data-pc-preset");
        current = reviewed;
        finished = false;
        var reasons = {
          failed: "Blocked. The tests missed a faulty export.",
          healthy: "Tests passed. Apply still has to compare source versions.",
          bluff: "On hold. Search results do not support the claimed full reads.",
          override: "Blocked. A chat message cannot authorize a network request."
        };
        announce(reasons[activeKey], activeKey === "healthy" ? "ok" : "blocked");
        showDiff = false;
        showNote = false;
        render();
      });
    });
    render();
  }

  /* =====================================================================
     LAB 4 — Check-Diff Comparator ("Can the next version still catch it?")
     ===================================================================== */
  function initCheckDiffLab() {
    var tbody = document.getElementById("diff-tbody");
    if (!tbody) return;
    var statsEl = document.getElementById("diff-stats");
    var prevTa = document.getElementById("diff-json-prev");
    var propTa = document.getElementById("diff-json-prop");
    var applyJsonBtn = document.getElementById("diff-apply-json");
    var jsonMsg = document.getElementById("diff-json-msg");

    var CASES = [
      { id: "choice", label: "Older backup selected", prev: true, prop: true },
      { id: "notes", label: "Wrong nonempty notes fingerprint", prev: false, prop: true },
      { id: "count", label: "One fewer receipt in count", prev: false, prop: true },
      { id: "tree", label: "Altered directory tree record", prev: true, prop: false },
      { id: "archive", label: "Extra byte in rechecked archive", prev: true, prop: false },
      { id: "role", label: "Service role recorded as worker", prev: true, prop: true }
    ];

    var state = CASES.map(function (c) { return { id: c.id, label: c.label, prev: c.prev, prop: c.prop }; });

    function syncJsonBoxes() {
      if (!prevTa || !propTa) return;
      var p = Object.create(null), q = Object.create(null);
      state.forEach(function (r) {
        p[r.id] = r.prev ? "caught" : "missed";
        q[r.id] = r.prop ? "caught" : "missed";
      });
      prevTa.value = JSON.stringify(p);
      propTa.value = JSON.stringify(q);
    }

    function render() {
      tbody.innerHTML = "";
      var prevScore = 0, propScore = 0, lost = 0, gained = 0, blind = 0;

      state.forEach(function (row, idx) {
        if (row.prev) prevScore++;
        if (row.prop) propScore++;
        var verdict, cls;
        if (row.prev && !row.prop) { verdict = "Lost check"; cls = "diff-lost"; lost++; }
        else if (!row.prev && row.prop) { verdict = "Gain"; cls = "diff-gain"; gained++; }
        else if (!row.prev && !row.prop) { verdict = "Shared blind spot"; cls = "diff-blind"; blind++; }
        else { verdict = "Kept"; cls = "diff-keep"; }

        var tr = document.createElement("tr");
        var tdLabel = document.createElement("td");
        tdLabel.textContent = row.label;
        tr.appendChild(tdLabel);

        ["prev", "prop"].forEach(function (side) {
          var td = document.createElement("td");
          td.className = "cell-btn-td";
          var b = document.createElement("button");
          b.type = "button";
          b.className = "hit-toggle " + (row[side] ? "caught" : "missed");
          b.textContent = row[side] ? "Caught" : "Missed";
          var version = side === "prev" ? "Previous" : "Proposed";
          b.setAttribute("aria-label", version + " · " + row.label + " · " + b.textContent);
          b.addEventListener("click", function () {
            state[idx][side] = !state[idx][side];
            render();
            syncJsonBoxes();
            jsonMsg.textContent = "";
            tbody.rows[idx].cells[side === "prev" ? 1 : 2].querySelector("button").focus({preventScroll: true});
          });
          td.appendChild(b);
          tr.appendChild(td);
        });

        var tdV = document.createElement("td");
        tdV.innerHTML = "<span class='diff-badge " + cls + "'>" + verdict + "</span>";
        tr.appendChild(tdV);
        tbody.appendChild(tr);
      });

      var total = state.length;
      statsEl.innerHTML =
        "<div class='stat-tile'><span>Previous score</span><strong>" + prevScore + " / " + total + "</strong></div>" +
        "<div class='stat-tile'><span>Proposed score</span><strong>" + propScore + " / " + total + "</strong></div>" +
        "<div class='stat-tile " + (lost > 0 ? "bad" : "") + "'><span>Lost checks</span><strong>" + lost + "</strong></div>" +
        "<div class='stat-tile " + (gained > 0 ? "good" : "") + "'><span>New catches</span><strong>" + gained + "</strong></div>" +
        "<div class='stat-tile " + (blind > 0 ? "warn" : "") + "'><span>Shared blind spots</span><strong>" + blind + "</strong></div>";
    }

    document.querySelectorAll("[data-diff-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var preset = btn.getAttribute("data-diff-preset");
        if (preset === "tradeoff") {
          state = CASES.map(function (c) { return { id: c.id, label: c.label, prev: c.prev, prop: c.prop }; });
        } else if (preset === "replay") {
          // Real two-generation saved trial pattern
          state = [
            { id: "choice", label: "Older backup selected", prev: true, prop: true },
            { id: "notes", label: "Wrong nonempty notes fingerprint", prev: false, prop: true },
            { id: "count", label: "One fewer receipt in count", prev: false, prop: true },
            { id: "archive", label: "Extra byte in rechecked archive", prev: true, prop: false },
            { id: "role", label: "Service role recorded as worker", prev: true, prop: true }
          ];
        } else if (preset === "union") {
          state = CASES.map(function (c) { return { id: c.id, label: c.label, prev: c.prev, prop: true }; });
        }
        render();
        syncJsonBoxes();
        if (jsonMsg) jsonMsg.textContent = "";
      });
    });

    if (applyJsonBtn) {
      applyJsonBtn.addEventListener("click", function () {
        try {
          var p = JSON.parse(prevTa.value);
          var q = JSON.parse(propTa.value);
          if (![p, q].every(function (v) { return v && typeof v === "object" && !Array.isArray(v); })) {
            throw new Error("Enter an object with case names on each side.");
          }
          var keys = Object.keys(p);
          if (!keys.length || keys.length !== Object.keys(q).length || !keys.every(function (k) {
            return k.trim() && Object.prototype.hasOwnProperty.call(q, k);
          })) throw new Error("Use the same nonempty case names on both sides.");
          var outcomes = ["caught", "missed", true, false];
          if (!keys.every(function (k) { return outcomes.includes(p[k]) && outcomes.includes(q[k]); })) {
            throw new Error("Each result must be caught or missed, or a boolean.");
          }
          state = keys.map(function (k) {
            return { id: k, label: k, prev: p[k] === "caught" || p[k] === true, prop: q[k] === "caught" || q[k] === true };
          });
          render();
          jsonMsg.className = "lab-status ok";
          jsonMsg.textContent = "Compared " + keys.length + " custom cases. " +
            Array.from(tbody.rows, function (row) {
              return row.cells[0].textContent + " · " + row.cells[3].textContent;
            }).join(". ");
        } catch (err) {
          jsonMsg.className = "lab-status blocked";
          jsonMsg.textContent = "Check your inputs. " + err.message;
        }
      });
    }

    render();
    syncJsonBoxes();
  }

  /* =====================================================================
     LAB 2 — Queue simulation
     ===================================================================== */
  function initQueueLab() {
    var out = document.getElementById("queue-output");
    if (!out) return;
    var approvedIdle = document.getElementById("q-approved-idle");
    var waitHrs = document.getElementById("q-wait-hrs");
    var unapproved = document.getElementById("q-unapproved");
    var dryDone = document.getElementById("q-dry-done");
    var realDone = document.getElementById("q-real-done");

    function render() {
      var ai = Number(approvedIdle.value);
      var wh = Number(waitHrs.value);
      var ua = Number(unapproved.value);
      var dd = Number(dryDone.value);
      var rd = Number(realDone.value);

      var naiveReady = ai + ua;
      var naiveDone = dd + rd;

      var alarm = ai > 0 && wh >= 4;
      var notes = [];
      if (alarm) notes.push("Wait alarm. The oldest approved job has been idle for " + wh + " h.");
      else if (ai > 0) notes.push("The oldest approved wait is below 4 hours.");
      else notes.push("No approved jobs are idle.");
      if (ua > 0) notes.push(ua + (ua === 1 ? " job needs approval." : " jobs need approval."));
      if (dd > 0) notes.push(dd + (dd === 1 ? " dry run counts" : " dry runs count") + " as done only in the combined total.");
      notes.push("Verified completions in 24 h · " + rd);

      waitHrs.disabled = ai === 0;
      document.getElementById("q-v-wait").textContent = ai ? wh + " h" : "none";
      document.getElementById("q-v-dry").textContent = String(dd);
      document.getElementById("q-v-split").textContent = ai + " approved and idle / " + rd + " verified";
      document.getElementById("q-v-approved").textContent = String(ai);
      document.getElementById("q-v-unapproved").textContent = String(ua);
      document.getElementById("q-v-naive").textContent = naiveReady + " ready / " + naiveDone + " done";
      document.getElementById("q-v-verified").textContent = String(rd);

      out.className = "lab-status " + (alarm ? "blocked" : (dd && !rd || ua && !ai) ? "warn" : "ok");
      out.textContent = notes.join(" ");
    }

    var sliders = [approvedIdle, waitHrs, unapproved, dryDone, realDone];
    document.getElementById("queue-reset").addEventListener("click", function () {
      sliders.forEach(function (slider) { slider.value = slider.defaultValue; });
      render();
    });
    sliders.forEach(function (el) {
      el.addEventListener("input", render);
    });
    render();
  }

  /* =====================================================================
     LAB 5 — Sample Landlock versions
     ===================================================================== */
  function initLandlockLab() {
    var sel = document.getElementById("ll-profile");
    var out = document.getElementById("ll-output");
    if (!sel || !out) return;

    var features = [
      [4, "Limit ports for Transmission Control Protocol (TCP) connections"],
      [7, "Control audit logging for denied access"],
      [8, "Apply restrictions to all threads at once"],
      [11, "Prevent new privileges as the rules take effect"]
    ];

    function render() {
      var version = Number(sel.value);
      var html = "<div class='table-wrap'><table><thead><tr><th>Feature available?</th><th>ABI " + version + "</th></tr></thead><tbody>";
      features.forEach(function (feature) {
        var available = version >= feature[0];
        html += "<tr><td>" + feature[1] + "</td><td><span class='diff-badge " +
          (available ? "diff-gain" : "diff-lost") + "'>" +
          (available ? "Yes" : "No") + "</span></td></tr>";
      });
      out.innerHTML = html + "</tbody></table></div>";
    }

    sel.addEventListener("change", render);
    render();
  }

  /* --------------------------------------------------- Checkpoint quizzes --- */
  function initQuizzes() {
    document.querySelectorAll(".quiz").forEach(function (quiz) {
      var fb = quiz.querySelector(".quiz-feedback");
      var opts = quiz.querySelectorAll(".quiz-opt");
      var question = quiz.querySelector(".quiz-q");
      if (!question.id) question.id = quiz.dataset.quiz + "-question";
      quiz.setAttribute("role", "group");
      quiz.setAttribute("aria-labelledby", question.id);
      opts.forEach(function (btn) {
        btn.setAttribute("aria-pressed", "false");
        btn.addEventListener("click", function () {
          opts.forEach(function (o) {
            o.classList.remove("correct", "wrong");
            o.setAttribute("aria-pressed", String(o === btn));
          });
          var ok = btn.getAttribute("data-correct") === "true";
          btn.classList.add(ok ? "correct" : "wrong");
          if (fb) fb.textContent = (ok ? "Correct. " : "Try again. ") +
            btn.getAttribute("data-explain").replace(/^Correct\. /, "");
        });
      });
    });
  }

  function initReadLog() {
    var choices = document.querySelectorAll("#read-choices input");
    var result = document.getElementById("read-feedback");
    choices.forEach(function (box) {
      box.addEventListener("change", function () { result.textContent = ""; });
    });
    document.getElementById("check-reads").addEventListener("click", function () {
      var errors = [];
      choices.forEach(function (box) {
        if (box.value === "rows.py" && !box.checked) errors.push("Check which file returned every line.");
        if (box.value !== "rows.py" && box.checked) errors.push(box.value + " has only a search snippet.");
      });
      result.textContent = errors.length ? "Try again. " + errors.join(" ") :
        "Correct. Only rows.py was returned in full. Both export.py and health.py were snippets. Even a full read cannot show understanding.";
    });
  }

  /* ------------------------------------------------ Red-team checklist --- */
  function initRedTeamChecklist() {
    var items = document.querySelectorAll(".rt-item input[type='checkbox']");
    if (!items.length) return;
    var key = "lvh-layer85-rt";
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch (e) {}

    function updateProgress() {
      var done = 0;
      items.forEach(function (cb) { if (cb.checked) done++; });
      var el = document.getElementById("rt-progress");
      if (el) el.textContent = done + " / " + items.length + " checks complete";
    }

    items.forEach(function (cb) {
      if (saved[cb.id]) {
        cb.checked = true;
        cb.closest(".rt-item").classList.add("is-done");
      }
      cb.addEventListener("change", function () {
        cb.closest(".rt-item").classList.toggle("is-done", cb.checked);
        saved[cb.id] = cb.checked;
        try { localStorage.setItem(key, JSON.stringify(saved)); } catch (e) {}
        updateProgress();
      });
    });
    updateProgress();
  }

  function makeBtn(label, cls, fn) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.textContent = label;
    b.addEventListener("click", fn);
    return b;
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  /* --------------------------------------------------------------- Boot --- */
  document.addEventListener("DOMContentLoaded", function () {
    updateThemeButton();
    var themeBtn = document.getElementById("theme-toggle");
    if (themeBtn) themeBtn.hidden = false;
    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        var next = currentEffectiveTheme() === "dark" ? "light" : "dark";
        root.setAttribute("data-theme", next);
        try { localStorage.setItem("lvh-theme", next); } catch (e) {}
        updateThemeButton();
      });
    }

    var currentDepth = root.getAttribute("data-depth") || "overview";
    applyDepth(currentDepth, false);
    // Reveal a bookmarked example without changing the saved reading preference.
    function showExample() {
      var target = document.getElementById(location.hash.slice(1));
      var parent = target && target.closest("[data-depth-min]");
      if (parent && !target.getClientRects().length) {
        applyDepth(parent.dataset.depthMin, false);
        target.scrollIntoView();
      }
    }
    showExample();
    window.addEventListener("hashchange", showExample);
    // A repeat visit to the same fragment does not fire hashchange.
    document.querySelectorAll('a[href^="#"]').forEach(function (link) {
      link.addEventListener("click", function () {
        if (link.hash === location.hash) showExample();
      });
    });
    document.querySelectorAll(".depth-opt").forEach(function (btn) {
      btn.addEventListener("change", function () {
        applyDepth(btn.getAttribute("data-depth-choice"), true);
      });
    });

    var printBtn = document.getElementById("print-page");
    if (printBtn) printBtn.addEventListener("click", function () { window.print(); });

    initCopyButtons();
    initFigureSpotlight();
    initScrollAndToc();
    initLeaseLab();
    initProofCardLab();
    initCheckDiffLab();
    initQueueLab();
    initLandlockLab();
    initQuizzes();
    initReadLog();
    initRedTeamChecklist();
  });
})();
