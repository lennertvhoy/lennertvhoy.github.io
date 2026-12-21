/* Synchronously apply saved theme and reading depth before first paint. */
(function () {
  "use strict";
  var root = document.documentElement;
  try {
    var savedTheme = localStorage.getItem("lvh-theme");
    if (savedTheme === "light" || savedTheme === "dark") {
      root.setAttribute("data-theme", savedTheme);
    }
  } catch (e) {}
  try {
    var depth = "";
    var m = /[?&]depth=(overview|practical|deep)(?:&|$)/i.exec(window.location.search || "");
    if (m) {
      depth = m[1].toLowerCase();
    } else {
      var savedDepth = localStorage.getItem("lvh-depth");
      if (savedDepth === "overview" || savedDepth === "practical" || savedDepth === "deep") {
        depth = savedDepth;
      }
    }
    root.setAttribute("data-depth", depth || "overview");
  } catch (e) {
    root.setAttribute("data-depth", "overview");
  }
})();
