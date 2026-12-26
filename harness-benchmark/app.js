/* Progressive enhancement for lennertvhoy.github.io/harness-benchmark/
 * Summary, chart links and sample questions work without JS.
 */
(function () {
  "use strict";

  var THEME_KEY = "lvh-theme";
  var root = document.documentElement;

  function detectInitialTheme() {
    try {
      var saved = localStorage.getItem(THEME_KEY);
      if (saved === "light" || saved === "dark") {
        return saved;
      }
    } catch (e) {}
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
      return "light";
    }
    return "dark";
  }

  root.setAttribute("data-theme", detectInitialTheme());

  document.addEventListener("DOMContentLoaded", function () {
    /* 1. Theme toggle synced with the rest of lennertvhoy.github.io */
    var themeBtn = document.getElementById("hb-theme-toggle");
    function updateThemeButton() {
      if (!themeBtn) return;
      var isLight = root.getAttribute("data-theme") === "light";
      themeBtn.textContent = isLight ? "Donker" : "Licht";
      themeBtn.setAttribute("aria-label", isLight ? "Schakel naar donker thema" : "Schakel naar licht thema");
    }
    if (themeBtn) {
      themeBtn.hidden = false;
      updateThemeButton();
      themeBtn.addEventListener("click", function () {
        var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
        root.setAttribute("data-theme", next);
        updateThemeButton();
        try {
          localStorage.setItem(THEME_KEY, next);
        } catch (e) {}
      });
    }

    /* 2. Print button */
    var printBtn = document.getElementById("hb-print-btn");
    if (printBtn) {
      printBtn.hidden = false;
      printBtn.addEventListener("click", function () {
        window.print();
      });
    }

    /* 3. Accessible copy buttons for diagnostic prompts (works offline + fallback) */
    var copyButtons = Array.prototype.slice.call(document.querySelectorAll("[data-copy-target]"));
    copyButtons.forEach(function (btn) {
      btn.hidden = false;
      btn.addEventListener("click", function () {
        var targetId = btn.getAttribute("data-copy-target");
        var statusId = btn.getAttribute("data-copy-status");
        var codeEl = targetId ? document.getElementById(targetId) : null;
        var statusEl = statusId ? document.getElementById(statusId) : null;
        if (!codeEl) return;
        var text = codeEl.textContent || "";

        function announce(msg) {
          if (statusEl) {
            statusEl.textContent = msg;
            window.setTimeout(function () {
              if (statusEl.textContent === msg) statusEl.textContent = "";
            }, 3500);
          }
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(
            function () { announce("Gekopieerd naar het klembord."); },
            function () { fallbackCopy(text, announce); }
          );
        } else {
          fallbackCopy(text, announce);
        }
      });
    });

    function fallbackCopy(text, announce) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        announce(ok ? "Gekopieerd naar het klembord." : "Selecteer de tekst en kopieer met Ctrl+C.");
      } catch (e) {
        announce("Selecteer de tekst en kopieer met Ctrl+C.");
      }
    }

    // A link may point to the chart list itself or to a download inside it.
    function showBookmark() {
      var target = document.getElementById(location.hash.slice(1));
      var panel = target && target.closest("details");
      if (panel && !panel.open) {
        panel.open = true;
        target.scrollIntoView();
      }
    }
    window.addEventListener("hashchange", showBookmark);
    showBookmark();

    /* 4. Sticky TOC scroll-spy */
    var tocLinks = Array.prototype.slice.call(document.querySelectorAll(".hb-toc ol a"));
    var sections = tocLinks.map(function (link) {
      return document.getElementById(link.hash.slice(1));
    });
    var activeIdx = -1;
    var ticking = false;

    function updateToc() {
      ticking = false;
      var idx = -1;
      var threshold = window.innerHeight * 0.3;
      sections.forEach(function (sec, i) {
        if (sec && sec.getBoundingClientRect().top <= threshold) {
          idx = i;
        }
      });
      if (window.innerHeight + window.scrollY >= root.scrollHeight - 4) {
        idx = tocLinks.length - 1;
      }
      if (idx === activeIdx) return;
      if (activeIdx >= 0 && tocLinks[activeIdx]) {
        tocLinks[activeIdx].removeAttribute("aria-current");
      }
      activeIdx = idx;
      if (activeIdx >= 0 && tocLinks[activeIdx]) {
        tocLinks[activeIdx].setAttribute("aria-current", "location");
      }
    }

    function scheduleToc() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateToc);
      }
    }

    if (tocLinks.length > 0) {
      window.addEventListener("scroll", scheduleToc, { passive: true });
      window.addEventListener("resize", scheduleToc);
      updateToc();
    }
  });
})();
