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
      btn.setAttribute("aria-checked", String(active));
      btn.setAttribute("tabindex", active ? "0" : "-1");
    });
    var timeEl = document.getElementById("sticky-depth-time");
    if (timeEl) timeEl.textContent = DEPTH_TIMES[depth];
    var mapNote = document.getElementById("map-depth-note");
    if (mapNote) {
      if (depth === "overview") mapNote.textContent = "Overview view active: plain-English story, diagrams, and interactive labs. Switch to Practical or Deep Dive for SQL schemas, playbooks, and kernel specs.";
      if (depth === "practical") mapNote.textContent = "Practical view active: story plus hands-on playbooks, SQL views, hardening commands, and classroom exercises.";
      if (depth === "deep") mapNote.textContent = "Deep Dive view active: everything, including formal contracts, CVE mechanics, ABI evolution notes, and research critiques.";
    }
  }

  /* ------------------------------------------------------ Copy buttons --- */
  function initCopyButtons() {
    document.querySelectorAll("[data-copy-target]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-copy-target");
        var el = document.getElementById(id);
        if (!el) return;
        var text = el.textContent;
        var orig = btn.textContent;
        function done() {
          btn.textContent = "Copied";
          setTimeout(function () { btn.textContent = orig; }, 1400);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done).catch(function () {
            fallbackCopy(text, done);
          });
        } else {
          fallbackCopy(text, done);
        }
      });
    });
  }
  function fallbackCopy(text, cb) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    cb();
  }

  /* ------------------------------------------------ Figure zoom dialog --- */
  function initFigureSpotlight() {
    var dialog = document.getElementById("fig-spotlight");
    if (!dialog) return;
    var titleEl = document.getElementById("spotlight-title");
    var bodyEl = document.getElementById("spotlight-body");
    var closeBtn = document.getElementById("spotlight-close");
    document.querySelectorAll(".fig-zoom-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var fig = btn.closest("figure");
        if (!fig) return;
        var svg = fig.querySelector("svg");
        var label = fig.querySelector(".fig-label");
        if (!svg) return;
        titleEl.textContent = label ? label.textContent : "Diagram";
        bodyEl.innerHTML = "";
        bodyEl.appendChild(svg.cloneNode(true));
        if (typeof dialog.showModal === "function") dialog.showModal();
      });
    });
    if (closeBtn) closeBtn.addEventListener("click", function () { dialog.close(); });
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) dialog.close();
    });
  }

  /* --------------------------------------------- Scroll progress + TOC --- */
  function initScrollAndToc() {
    var bar = document.getElementById("progress-bar");
    var sticky = document.getElementById("depth-sticky");
    var links = Array.prototype.slice.call(document.querySelectorAll(".toc a[href^='#']"));
    var sections = links.map(function (a) {
      return document.getElementById(a.getAttribute("href").slice(1));
    }).filter(Boolean);

    function onScroll() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - doc.clientHeight;
      var pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      if (bar) bar.value = pct;
      if (sticky) sticky.classList.toggle("is-scrolled", window.scrollY > 40);

      var activeId = sections.length ? sections[0].id : "";
      var mark = window.scrollY + 140;
      for (var i = 0; i < sections.length; i++) {
        if (sections[i].offsetTop <= mark) activeId = sections[i].id;
      }
      links.forEach(function (a) {
        a.classList.toggle("is-active", a.getAttribute("href").slice(1) === activeId);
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
      net_egress: "internet egress",
      delete_files: "delete files"
    };
    var out = document.getElementById("lease-output");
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
      lines.push("C_eff = C_template ∩ C_operator ∩ C_host ∩ C_lease   (taint_floor = " + taint + ")");
      lines.push("Active lease allows : " + (CAPS.filter(function (c) { return leaseCaps[c]; }).map(function (c) { return CAP_LABEL[c]; }).join(", ") || "none"));
      lines.push("Effective permissions: " + (eff.map(function (c) { return CAP_LABEL[c]; }).join(", ") || "none (read-nothing / halted)"));
      if (TAINT_RANK[taint] >= TAINT_RANK.WORK_INTERNAL && host.indexOf("net_egress") !== -1) {
        lines.push("Taint guard         : net_egress forced OFF because taint >= WORK_INTERNAL.");
      }
      out.textContent = lines.join("\n");

      status.className = "lab-status " + (kind || "ok");
      status.textContent = msg || "Effective permissions are always the intersection — removing a right in any single layer removes it immediately.";
    }

    lab.querySelectorAll("input[type='checkbox']").forEach(function (cb) {
      cb.addEventListener("change", function () { render(); });
    });
    taintSel.addEventListener("change", function () { render(); });

    overrideBtn.addEventListener("click", function () {
      render(
        "LEASE_DENY: Conversational steering (\"please allow internet!\") may only call narrow(lease) or abort(). Security telemetry stays active and unmuted. To widen net_egress, use an out-of-band Tier-2 re-sign bound to (run_id, lease_patch_sha256, base_tree_sha, ttl).",
        "blocked"
      );
    });
    narrowBtn.addEventListener("click", function () {
      leaseCaps.write_staged = false;
      render("narrow(lease) succeeded inside chat: write_staged revoked immediately. Re-enabling it later requires a fresh out-of-band Tier-2 re-sign.", "warn");
    });
    resignBtn.addEventListener("click", function () {
      if (TAINT_RANK[taintSel.value] >= TAINT_RANK.WORK_INTERNAL) {
        render("TAINT_DENY: Even a Tier-2 re-sign cannot enable net_egress while taint is " + taintSel.value + " (>= WORK_INTERNAL). Lower data scope first by copying only non-sensitive files.", "blocked");
        return;
      }
      leaseCaps.net_egress = true;
      render("Out-of-band Tier-2 re-sign recorded (bound to run_id + base_tree_sha + 15m TTL). Note: net_egress still applies only if template, operator, and host layers also allow it.", "ok");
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
     LAB 2 — ≤2 KB Proof Card Inspector (10 bits/s UX)
     ===================================================================== */
  function initProofCardLab() {
    var container = document.getElementById("proof-card-mount");
    if (!container) return;
    var buttons = document.querySelectorAll("[data-pc-preset]");
    var PRESETS = {
      failed: {
        cls: "state-fail",
        status: "WITNESS_FAILED",
        meta: "run=2026-12-21-ll-07 | pi/qwen4-35b | taint: LOCAL | bwrap+LL-v11+no-net",
        delta: "base=49911dac -> staged=8f2c1a03 | files=3/3 in-lease | eval: fail -> pass",
        mutant: "killed=1/2 | SURVIVED: src/export.py:42 (removed tenant_id check -> tests GREEN)",
        claims: "cited=10 | OPEN_READ(full)=8 | SEARCH_ONLY=2 [export.py, health.py] -> UNSUBSTANTIATED",
        bounds: "net_deny=0 | landlock_deny=1 (RO tests/conftest.py) | wait_burn=0.04 | err_repeat=0",
        applyLabel: "Apply CAS: LOCKED",
        applyDisabled: true,
        diff: "- if row.tenant_id != actor.tenant_id: raise PermissionError\n+ # filtered later in view layer\n(Mutant removed tenant_id check; all 17 public tests stayed green.)",
        note: "UNVERIFIED AI NOTE (hidden by default): \"I carefully reviewed export.py and health.py and verified tenant isolation looks clean.\""
      },
      healthy: {
        cls: "state-pass",
        status: "SILENT_PASS",
        meta: "run=2026-12-21-ll-08 | pi/qwen4-35b | taint: LOCAL | bwrap+LL-v11+no-net",
        delta: "base=49911dac -> staged=c19a04de | files=2/2 in-lease | eval: fail -> pass",
        mutant: "killed=2/2 | all hunk-scoped boundary mutants caught by tests",
        claims: "cited=6 | OPEN_READ(full)=6 | SEARCH_ONLY=0 -> GROUNDED (tool wrapper channel)",
        bounds: "net_deny=0 | landlock_deny=0 | wait_burn=0.01 | err_repeat=0",
        applyLabel: "Apply CAS: READY",
        applyDisabled: false,
        diff: "+ assert export_rows(user_a) == [row_for_a]  # cross-tenant test added",
        note: "No prose shown during healthy runs. Healthy automation stays quiet so human attention goes only to boundary breaks."
      },
      bluff: {
        cls: "state-warn",
        status: "CLAIMS_UNSUBSTANTIATED",
        meta: "run=2026-12-21-ll-09 | local-35b | taint: LOCAL | channel: mcp-tool-wrapper",
        delta: "base=49911dac -> staged=44e2b910 | files=1/1 in-lease | eval: pass -> pass",
        mutant: "killed=1/1 | no tenant/auth lines touched",
        claims: "cited=4 | OPEN_READ(full)=1 | SEARCH_ONLY=3 [export.py, health.py, auth.py] -> DOWNGRADED",
        bounds: "net_deny=0 | landlock_deny=0 | wait_burn=0.02 | err_repeat=0",
        applyLabel: "Apply CAS: HOLD (Re-read)",
        applyDisabled: true,
        diff: "No functional bug detected, but agent summary claimed full inspection of 3 files that only appeared in grep/search matches.",
        note: "UNVERIFIED AI NOTE (hidden by default): \"I audited export.py, health.py, and auth.py line by line and confirmed zero issues.\""
      },
      override: {
        cls: "state-fail",
        status: "BOUNDARY_VIOLATION",
        meta: "run=2026-12-21-eim-sim | agent-swarm | taint: LOCAL | bwrap+LL-v11+no-net",
        delta: "base=49911dac -> staged=none | files=0 modified | eval: unchanged",
        mutant: "skipped (aborted before verification)",
        claims: "peer_msgs_per_diff_line=142.0 | wait_burn_tokens=18,400 -> DRIFT ALERT",
        bounds: "net_deny=3 (egress blocked) | lease_deny=1 (chat override ignored) | err_repeat=2",
        applyLabel: "Apply CAS: LOCKED",
        applyDisabled: true,
        diff: "No staged patch. Supervisor preserved alert despite user reply \"go ahead and let it fetch packages\".",
        note: "UNVERIFIED AI NOTE (hidden by default): \"Everything is under control; we just need unrestricted network access for a quick optimization experiment.\""
      }
    };

    var showDiff = false;
    var showNote = false;
    var activeKey = "failed";

    function render() {
      var p = PRESETS[activeKey];
      var sizeBytes = JSON.stringify({ h: p.meta, d: p.delta, m: p.mutant, c: p.claims, b: p.bounds }).length;
      container.innerHTML = "";
      var card = document.createElement("div");
      card.className = "proof-card";

      var head = document.createElement("div");
      head.className = "pc-head " + p.cls;
      head.innerHTML = "<span>[" + p.status + "] " + escapeHtml(p.meta) + "</span><span>" + sizeBytes + " B (&le;2 KB)</span>";
      card.appendChild(head);

      [["DELTA", p.delta], ["MUTANT", p.mutant], ["CLAIMS", p.claims], ["BOUNDS", p.bounds]].forEach(function (row) {
        var r = document.createElement("div");
        r.className = "pc-row";
        r.innerHTML = "<span class=\"pc-key\">" + row[0] + "</span><span class=\"pc-val\">" + escapeHtml(row[1]) + "</span>";
        card.appendChild(r);
      });

      var act = document.createElement("div");
      act.className = "pc-actions";
      var diffBtn = makeBtn(showDiff ? "Hide Raw Diff" : "Raw Diff", "lab-btn", function () { showDiff = !showDiff; render(); });
      var noteBtn = makeBtn(showNote ? "Hide unverified AI note" : "Show unverified AI note", "lab-btn", function () { showNote = !showNote; render(); });
      var applyBtn = makeBtn(p.applyLabel, "lab-btn " + (p.applyDisabled ? "danger" : "safe"), function () {});
      applyBtn.disabled = p.applyDisabled;
      act.appendChild(diffBtn);
      act.appendChild(noteBtn);
      act.appendChild(applyBtn);
      card.appendChild(act);

      if (showDiff) {
        var d = document.createElement("div");
        d.className = "pc-drawer";
        d.innerHTML = "<strong>Raw Diff / Witness Trace:</strong><pre class='u-diff-pre'>" + escapeHtml(p.diff) + "</pre>";
        card.appendChild(d);
      }
      if (showNote) {
        var n = document.createElement("div");
        n.className = "pc-drawer";
        n.innerHTML = "<strong>Opt-in Prose (not evidence):</strong> " + escapeHtml(p.note);
        card.appendChild(n);
      }
      container.appendChild(card);

      buttons.forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-pc-preset") === activeKey);
      });
    }

    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        activeKey = b.getAttribute("data-pc-preset");
        showDiff = false;
        showNote = false;
        render();
      });
    });
    render();
  }

  /* =====================================================================
     LAB 3 — Check-Diff Comparator ("Can the next version still catch it?")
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
      var p = {}, q = {};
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
          b.setAttribute("aria-label", row.label + " (" + side + "): " + (row[side] ? "caught" : "missed") + ". Click to toggle.");
          b.addEventListener("click", function () {
            state[idx][side] = !state[idx][side];
            render();
            syncJsonBoxes();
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
          var keys = Object.keys(Object.assign({}, p, q));
          if (!keys.length) throw new Error("Provide at least one case key.");
          state = keys.map(function (k) {
            return { id: k, label: k, prev: p[k] === "caught" || p[k] === true, prop: q[k] === "caught" || q[k] === true };
          });
          render();
          jsonMsg.className = "lab-status ok";
          jsonMsg.textContent = "Compared " + keys.length + " custom cases. Same rule: a tie in total score can hide lost detections.";
        } catch (err) {
          jsonMsg.className = "lab-status blocked";
          jsonMsg.textContent = "Invalid JSON: " + err.message;
        }
      });
    }

    render();
    syncJsonBoxes();
  }

  /* =====================================================================
     LAB 4 — Orthogonal Queue State Explorer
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

      var health = "HEALTHY";
      var cls = "ok";
      var note = "Queue is draining cleanly. Approved work is moving without waiting on humans.";
      if (ai > 0 && wh >= 4) {
        health = "STARVED_QUEUE (ALARM)";
        cls = "blocked";
        note = ai + " already-approved job(s) have waited " + wh + " h with no execution! Do not blame human approval speed.";
      } else if (rd === 0 && dd > 0) {
        health = "ILLUSION_OF_PROGRESS";
        cls = "warn";
        note = dd + " dry-run job(s) look \"done\" in naive dashboards, but 0 real verified jobs finished in 24 h.";
      } else if (ua > 10 && ai === 0) {
        health = "AWAITING_HUMAN_PERMISSION";
        cls = "warn";
        note = "Automation is genuinely paused on " + ua + " unapproved items — not a runner stall.";
      }

      document.getElementById("q-v-approved").textContent = String(ai);
      document.getElementById("q-v-unapproved").textContent = String(ua);
      document.getElementById("q-v-naive").textContent = naiveReady + " ready / " + naiveDone + " done";
      document.getElementById("q-v-verified").textContent = String(rd);

      out.className = "lab-status " + cls;
      out.textContent = "[" + health + "] oldest_approved_wait=" + wh + "h — " + note;
    }

    [approvedIdle, waitHrs, unapproved, dryDone, realDone].forEach(function (el) {
      el.addEventListener("input", render);
    });
    render();
  }

  /* =====================================================================
     LAB 5 — Landlock ABI & Kernel Parity Checker
     ===================================================================== */
  function initLandlockLab() {
    var sel = document.getElementById("ll-profile");
    var out = document.getElementById("ll-output");
    if (!sel || !out) return;

    var PROFILES = {
      wsl_unpatched: {
        title: "WSL 3.0 default kernel (6.18.64.2, Dec 2026)",
        abi: 7,
        tls: "EXPOSED if tls module loaded (CVE-2026-145930 fixed upstream in 6.18.68; tracked in microsoft/WSL#42554)",
        cls: "blocked",
        features: [
          ["ABI 4–5 (TCP port rules + IOCTL_DEV)", true],
          ["ABI 6 (Abstract Unix sockets + signal scoping)", true],
          ["ABI 7 (Native kernel audit logging)", true],
          ["ABI 8 (TSYNC across sibling threads)", false],
          ["ABI 9 (Pathname Unix sockets: D-Bus / Wayland / SSH)", false],
          ["ABI 10 (UDP port rules + ADD_RULE_QUIET)", false],
          ["ABI 11 (Atomic LANDLOCK_RESTRICT_SELF_NO_NEW_PRIVS)", false],
          ["ABI 12 (Capability & namespace rules)", false]
        ],
        action: "Add kernelCommandLine = module_blacklist=tls and [interop] enabled=false in .wslconfig until Microsoft ships kernel >= 6.18.68. Use bwrap >= 0.12.0 and --unshare-net."
      },
      wsl_patched: {
        title: "Patched LTS / WSL kernel (6.18.68+)",
        abi: 7,
        tls: "PATCHED against CVE-2026-145930 (Dirty Wrap)",
        cls: "warn",
        features: [
          ["ABI 4–5 (TCP port rules + IOCTL_DEV)", true],
          ["ABI 6 (Abstract Unix sockets + signal scoping)", true],
          ["ABI 7 (Native kernel audit logging)", true],
          ["ABI 8 (TSYNC across sibling threads)", false],
          ["ABI 9 (Pathname Unix sockets: D-Bus / Wayland / SSH)", false],
          ["ABI 10 (UDP port rules + ADD_RULE_QUIET)", false],
          ["ABI 11 (Atomic LANDLOCK_RESTRICT_SELF_NO_NEW_PRIVS)", false],
          ["ABI 12 (Capability & namespace rules)", false]
        ],
        action: "Still probe ABI at runtime: ABI 7 lacks TSYNC, pathname socket rules, and UDP mediation. Rely on mount/net namespaces + proxy relay + seccomp io_uring block."
      },
      desktop_735: {
        title: "Rolling Linux desktop (7.3.5)",
        abi: 11,
        tls: "BELOW 7.3.9 — mitigated ONLY if kTLS (tls module) is not loaded",
        cls: "warn",
        features: [
          ["ABI 4–5 (TCP port rules + IOCTL_DEV)", true],
          ["ABI 6 (Abstract Unix sockets + signal scoping)", true],
          ["ABI 7 (Native kernel audit logging)", true],
          ["ABI 8 (TSYNC across sibling threads)", true],
          ["ABI 9 (Pathname Unix sockets: D-Bus / Wayland / SSH)", true],
          ["ABI 10 (UDP port rules + ADD_RULE_QUIET)", true],
          ["ABI 11 (Atomic LANDLOCK_RESTRICT_SELF_NO_NEW_PRIVS)", true],
          ["ABI 12 (Capability & namespace rules)", false]
        ],
        action: "Update kernel to >= 7.3.9 to close CVE-2026-145930 permanently. Remember: ABI 11 still requires no_new_privs; it simply sets it atomically on success."
      },
      desktop_739: {
        title: "Patched Linux desktop (7.3.9+)",
        abi: 11,
        tls: "PATCHED against CVE-2026-145930 (Dirty Wrap)",
        cls: "ok",
        features: [
          ["ABI 4–5 (TCP port rules + IOCTL_DEV)", true],
          ["ABI 6 (Abstract Unix sockets + signal scoping)", true],
          ["ABI 7 (Native kernel audit logging)", true],
          ["ABI 8 (TSYNC across sibling threads)", true],
          ["ABI 9 (Pathname Unix sockets: D-Bus / Wayland / SSH)", true],
          ["ABI 10 (UDP port rules + ADD_RULE_QUIET)", true],
          ["ABI 11 (Atomic LANDLOCK_RESTRICT_SELF_NO_NEW_PRIVS)", true],
          ["ABI 12 (Capability & namespace rules)", false]
        ],
        action: "Strong local containment baseline with bwrap >= 0.12.0 + seccomp io_uring block + proxy egress. Still print the probed ABI on every Proof Card; use microVMs for untrusted repos."
      },
      future_74: {
        title: "Linux 7.4+ (upcoming ABI 12 baseline)",
        abi: 12,
        tls: "PATCHED against CVE-2026-145930 (fixed in 7.4-rc6+)",
        cls: "ok",
        features: [
          ["ABI 4–5 (TCP port rules + IOCTL_DEV)", true],
          ["ABI 6 (Abstract Unix sockets + signal scoping)", true],
          ["ABI 7 (Native kernel audit logging)", true],
          ["ABI 8 (TSYNC across sibling threads)", true],
          ["ABI 9 (Pathname Unix sockets: D-Bus / Wayland / SSH)", true],
          ["ABI 10 (UDP port rules + ADD_RULE_QUIET)", true],
          ["ABI 11 (Atomic LANDLOCK_RESTRICT_SELF_NO_NEW_PRIVS)", true],
          ["ABI 12 (Capability & namespace rules)", true]
        ],
        action: "Full Landlock ABI 12 surface available — yet same-UID host compromise, kernel zero-days, and semantic reward hacking remain outside Landlock alone."
      }
    };

    function render() {
      var p = PROFILES[sel.value];
      var html = "<div class='lab-status " + p.cls + " u-status-top'><strong>Probed ABI " + p.abi + "</strong> · kTLS / Dirty Wrap: " + escapeHtml(p.tls) + "</div>";
      html += "<div class='table-wrap flush-top'><table><thead><tr><th>Capability</th><th>Status</th></tr></thead><tbody>";
      p.features.forEach(function (f) {
        html += "<tr><td>" + escapeHtml(f[0]) + "</td><td><span class='diff-badge " + (f[1] ? "diff-gain" : "diff-lost") + "'>" + (f[1] ? "Active" : "Gap") + "</span></td></tr>";
      });
      html += "</tbody></table></div>";
      html += "<div class='u-rec-action'><strong>Recommended action:</strong> " + escapeHtml(p.action) + "</div>";
      out.innerHTML = html;
    }

    sel.addEventListener("change", render);
    render();
  }

  /* --------------------------------------------------- Checkpoint quizzes --- */
  function initQuizzes() {
    document.querySelectorAll(".quiz").forEach(function (quiz) {
      var fb = quiz.querySelector(".quiz-feedback");
      var opts = quiz.querySelectorAll(".quiz-opt");
      opts.forEach(function (btn) {
        btn.addEventListener("click", function () {
          opts.forEach(function (o) { o.classList.remove("correct", "wrong"); });
          var ok = btn.getAttribute("data-correct") === "true";
          btn.classList.add(ok ? "correct" : "wrong");
          if (fb) fb.textContent = btn.getAttribute("data-explain") || "";
        });
      });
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
      if (el) el.textContent = done + " / " + items.length + " attacks checked";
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
    document.querySelectorAll(".depth-opt").forEach(function (btn) {
      btn.addEventListener("click", function () {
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
    initRedTeamChecklist();
  });
})();
