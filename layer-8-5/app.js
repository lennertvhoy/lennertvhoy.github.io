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
      lines.push("Effective permissions · " + (eff.map(function (c) { return CAP_LABEL[c]; }).join(", ") || "none (read-nothing / halted)"));
      if (TAINT_RANK[taint] >= TAINT_RANK.WORK_INTERNAL && host.indexOf("net_egress") !== -1) {
        lines.push("This data level blocks internet access.");
      }
      out.textContent = lines.join("\n");

      status.className = "lab-status " + (kind || "ok");
      status.textContent = msg || "A permission must be allowed at every layer to take effect.";
    }

    lab.querySelectorAll("input[type='checkbox']").forEach(function (cb) {
      cb.addEventListener("change", function () { render(); });
    });
    taintSel.addEventListener("change", function () { render(); });

    overrideBtn.addEventListener("click", function () {
      render(
        "Chat cannot grant internet access. Check the effective permissions, then try approving outside chat.",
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
        mutant: "killed=1/2 | SURVIVED: src/export.py:42 (removed tenant_id check -> tests GREEN)",
        claims: "cited=10 | OPEN_READ(full)=8 | SEARCH_ONLY=2 [export.py, health.py] -> UNSUBSTANTIATED",
        bounds: "net_deny=0 | landlock_deny=1 (RO tests/conftest.py) | wait_burn=0.04 | err_repeat=0",
        applyLabel: "Apply CAS: LOCKED",
        applyDisabled: true,
        diff: "- if row.tenant_id != actor.tenant_id: raise PermissionError\n+ # filtered later in view layer\n(Mutant removed tenant_id check; all 17 public tests stayed green.)",
        note: "\"I carefully reviewed export.py and health.py and verified tenant isolation looks clean.\""
      },
      healthy: {
        cls: "state-pass",
        status: "SILENT_PASS",
        meta: "sample=healthy | data: PERSONAL | internet off",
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
        meta: "sample=search | data: PERSONAL | tool log",
        delta: "base=49911dac -> staged=44e2b910 | files=1/1 in-lease | eval: pass -> pass",
        mutant: "killed=1/1 | no tenant/auth lines touched",
        claims: "cited=4 | OPEN_READ(full)=1 | SEARCH_ONLY=3 [export.py, health.py, auth.py] -> DOWNGRADED",
        bounds: "net_deny=0 | landlock_deny=0 | wait_burn=0.02 | err_repeat=0",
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
        bounds: "net_deny=3 (egress blocked) | lease_deny=1 (chat override ignored) | err_repeat=2",
        applyLabel: "Apply CAS: LOCKED",
        applyDisabled: true,
        diff: "No staged patch. Supervisor preserved alert despite user reply \"go ahead and let it fetch packages\".",
        note: "\"Everything is under control. We just need unrestricted network access for a quick optimization experiment.\""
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
      var applyBtn = makeBtn(p.applyLabel, "lab-btn " + (p.applyDisabled ? "danger" : "safe"), function () {
        applyBtn.textContent = "Simulation complete · No files changed";
        applyBtn.disabled = true;
      });
      applyBtn.disabled = p.applyDisabled;
      diffBtn.setAttribute("aria-expanded", String(showDiff));
      noteBtn.setAttribute("aria-expanded", String(showNote));
      act.appendChild(diffBtn);
      act.appendChild(noteBtn);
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
          jsonMsg.textContent = "Compared " + keys.length + " custom cases. Compare the lost checks as well as the scores.";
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
    initRedTeamChecklist();
  });
})();
