/* The diagrams, records and both conclusions remain available without this file. */
(function () {
  "use strict";
  var root = document.documentElement;
  var theme = window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  try {
    var saved = localStorage.getItem("lvh-theme");
    if (saved === "light" || saved === "dark") theme = saved;
  } catch (e) { /* A local file may not have persistent preferences. */ }
  root.dataset.theme = theme;

  document.addEventListener("DOMContentLoaded", function () {
    var toggle = document.getElementById("theme");
    function labelTheme() {
      var next = root.dataset.theme === "light" ? "Dark" : "Light";
      toggle.textContent = next;
      toggle.setAttribute("aria-label", "Switch to " + next.toLowerCase() + " theme");
    }
    labelTheme();
    toggle.hidden = false;
    toggle.addEventListener("click", function () {
      root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
      labelTheme();
      try { localStorage.setItem("lvh-theme", root.dataset.theme); } catch (e) {}
    });

    document.querySelectorAll(".prediction").forEach(function (group) {
      var answers = group.querySelectorAll("button");
      var feedback = group.querySelector('[role="status"]');
      answers.forEach(function (answer) {
        answer.addEventListener("click", function () {
          answers.forEach(function (other) {
            other.setAttribute("aria-pressed", String(answer === other));
          });
          feedback.textContent = (answer.dataset.answer === "true" ? "Correct. " : "Try again. ") +
            answer.dataset.feedback;
        });
      });
      group.hidden = false;
    });

    var practice = document.getElementById("practice");
    if (practice) {
      var saving = document.getElementById("saving");
      var payment = document.getElementById("payment");
      var feedback = document.getElementById("feedback");
      var key = document.getElementById("answer-key");
      var reveal = document.getElementById("show-answer");
      var download = document.getElementById("download-answers");
      var attempts = [];
      var recordUrl;

      function cents(text) {
        var match = /^€?\s*(\d{1,6})(?:[.,](\d{1,2}))?$/.exec(text.trim());
        return match ? 100 * Number(match[1]) + Number(((match[2] || "") + "00").slice(0, 2)) : null;
      }
      function euros(value) {
        return "€" + (value / 100).toFixed(2).replace(/\.00$/, "");
      }
      function showKey(show) {
        key.hidden = !show;
        reveal.setAttribute("aria-expanded", String(show));
        reveal.textContent = show ? "Hide the calculation" : "Show the calculation";
      }
      function saveAttempt(saved, paid) {
        attempts.push("Try " + (attempts.length + 1) + ". You entered " + euros(saved) + " for the saving and " + euros(paid) + " for the price.");
        var entry = document.createElement("li");
        entry.textContent = attempts[attempts.length - 1].replace(/^Try [0-9]+\. /, "");
        document.getElementById("record-on-paper").appendChild(entry);
        var text = [
          "Discounts",
          "A practice copy of the fictional study lesson. All prices are in euros.",
          "",
          "A jacket costs €80. It is 15% off. How much do you save?",
          "The original answer was €68. That is the price you pay. You save €12.",
          "",
          "The €68 answer suggests the student mixed up the price and the saving. The next question asks for both amounts.",
          "A backpack costs €60. It is 10% off. How much do you save, and how much do you pay?",
          attempts.join("\n"),
          "",
          "Check your work",
          "Ten percent of €60 is €6. Subtract €6 from €60 and you pay €54.",
          "",
          "In this fictional lesson, permission to share was withdrawn.",
          "The student also asked an online tutor for a train fare exercise. The request was called r1.",
          "A computer shut down before the reply arrived. Whether the tutor accepted the request is unknown.",
          "This copy cannot authorize sharing or a payment."
        ].join("\n") + "\n";
        if (recordUrl) URL.revokeObjectURL(recordUrl);
        recordUrl = URL.createObjectURL(new Blob([text], {type: "text/plain;charset=utf-8"}));
        download.href = recordUrl;
        document.getElementById("save-record").hidden = false;
      }
      showKey(false);
      practice.hidden = false;
      reveal.addEventListener("click", function () { showKey(key.hidden); });
      practice.addEventListener("input", function (event) {
        event.target.removeAttribute("aria-invalid");
        feedback.textContent = "";
      });
      practice.addEventListener("submit", function (event) {
        event.preventDefault();
        var saved = cents(saving.value);
        var paid = cents(payment.value);
        if (saved === null || paid === null) {
          var field = saved === null ? saving : payment;
          field.setAttribute("aria-invalid", "true");
          feedback.textContent = "Enter the " + (saved === null ? "saving" : "price you pay") +
            " in euros. Use a number such as 2 or 2.50. A decimal comma works too.";
          field.focus();
          return;
        }
        saveAttempt(saved, paid);
        var result;
        if (saved === 600 && paid === 5400) {
          result = "Both amounts are right. You’ve separated the discount from the price you pay.";
        } else if (saved === 5400) {
          result = "€54 is what you pay. That’s the same mix-up as the €68 jacket answer.";
        } else if (saved === 600) {
          result = "You found the €6 saving. Take it off the €60 price to find what you pay.";
        } else if (paid === 5400) {
          result = "You got the final price right. The saving is the difference between €60 and €54.";
        } else {
          result = "Find one tenth of €60 first. That’s the saving. Take it off the original price.";
        }
        feedback.textContent = "Try " + attempts.length + ". " + result;
        showKey(true);
      });
    }

    var slider = document.getElementById("reading");
    if (slider) {
      // Read the exact sample coordinates from the printed graph too.
      var plot = document.querySelector(".plot");
      var samples = function (selector) {
        return plot.querySelector(selector).getAttribute("points").trim().split(/\s+/).map(function (pair) {
          return pair.split(",").map(Number);
        });
      };
      var used = samples(".used");
      var available = samples(".available");
      var cursor = plot.querySelector(".cursor");
      var readout = document.getElementById("memory-values");
      function inspectReading() {
        var i = Number(slider.value) - 1;
        var seconds = used[i][0];
        var time = Math.floor(seconds / 60) + " min " + seconds % 60 + " s";
        var line = "Reading " + slider.value + " of " + used.length + " at " + time + ". " +
          "Linux and related programs used " + used[i][1].toLocaleString("en-US") +
          " MiB. Windows had " + available[i][1].toLocaleString("en-US") + " MiB available.";
        cursor.setAttribute("x1", seconds);
        cursor.setAttribute("x2", seconds);
        readout.textContent = line;
        document.querySelectorAll("[data-seconds]").forEach(function (button) {
          button.setAttribute("aria-pressed", String(Number(button.dataset.seconds) === seconds));
        });
        slider.setAttribute("aria-valuetext", line);
      }
      slider.max = used.length;
      slider.value = used.findIndex(function (point) { return point[0] === 31; }) + 1;
      slider.addEventListener("input", inspectReading);
      document.querySelectorAll("[data-seconds]").forEach(function (button) {
        button.addEventListener("click", function () {
          var target = Number(button.dataset.seconds);
          slider.value = used.findIndex(function (point) { return point[0] === target; }) + 1;
          inspectReading();
        });
      });
      inspectReading();
      cursor.setAttribute("visibility", "visible");
      slider.parentElement.hidden = false;
    }

    var records = document.getElementById("attempts");
    if (records) {
      var panel = document.querySelector(".score-controls");
      var outcome = panel.querySelector("output");

      // Only chain 20, build 4 has two rows. All other builds passed.
      function compare() {
        var last = records.lastElementChild.querySelector("td");
        var counted = 19 + Number(last.dataset.pass === "true");
        var first = records.querySelector('[data-attempt="1"] td');
        var agreed = 19 + Number(first.dataset.pass === "true");
        outcome.textContent = "The old scorer keeps the " + (counted === 20 ? "pass" : "failure") +
          ". It counts " + counted + " of 20 chains as complete." +
          (records.firstElementChild.dataset.attempt === "2" ?
            " The agreed rule still counts " + agreed + " of 20. Attempt 1 is now the lower row." : "");
      }
      document.getElementById("reverse").addEventListener("click", function () {
        records.appendChild(records.firstElementChild);
        compare();
      });
      compare();
      panel.hidden = false;
      document.querySelector(".both-orders").hidden = true;
    }

    var links = Array.from(document.querySelectorAll(".contents a"));
    var chapters = links.map(function (link) {
      return document.getElementById(link.hash.slice(1));
    });
    var active = -1;
    var queued = false;
    var inputCount = 0;
    function rememberInput() { inputCount += 1; }
    ["wheel", "pointerdown", "touchstart", "keydown"].forEach(function (name) {
      window.addEventListener(name, rememberInput, { passive: true });
    });
    function locate() {
      queued = false;
      var index = -1;
      chapters.forEach(function (section, i) {
        if (section.getBoundingClientRect().top <= window.innerHeight * 0.33) index = i;
      });
      if (window.innerHeight + window.scrollY >= root.scrollHeight - 2) index = links.length - 1;
      if (index === active) return;
      if (active >= 0) links[active].removeAttribute("aria-current");
      active = index;
      if (active >= 0) links[active].setAttribute("aria-current", "location");
    }
    function schedule() {
      if (!queued) {
        queued = true;
        window.requestAnimationFrame(locate);
      }
    }
    // A browser can position a fragment before the responsive layout has settled.
    // Leave history restoration and scrolls that the reader has started alone.
    function settleFragment() {
      var target = document.getElementById(window.location.hash.slice(1));
      if (!target || !target.closest("main")) return;
      var initialInput = inputCount;
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          var header = document.querySelector(".essay-mast");
          var boundary = getComputedStyle(header).position === "sticky" ?
            header.getBoundingClientRect().bottom : 0;
          var top = target.getBoundingClientRect().top;
          if (initialInput !== inputCount || window.location.hash !== "#" + target.id) return;
          var margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
          var belowMargin = getComputedStyle(root).scrollBehavior !== "smooth" && top > margin + 2;
          if ((top < boundary || belowMargin) && Math.abs(top) < window.innerHeight / 2) {
            target.scrollIntoView({ block: "start", behavior: "instant" });
          }
          locate();
        });
      });
    }
    var navigation = window.performance.getEntriesByType && window.performance.getEntriesByType("navigation")[0];
    if (!navigation || navigation.type === "navigate") {
      window.addEventListener("load", settleFragment, { once: true });
    }
    window.addEventListener("hashchange", settleFragment);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    locate();
  });
}());
