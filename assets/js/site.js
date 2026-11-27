// Shared behaviour for every page: theme toggle, year stamp, copy buttons, rack.
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- theme toggle ---------- */
  document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
    var sync = function () {
      var dark = root.getAttribute("data-theme") === "dark";
      btn.setAttribute("aria-pressed", String(dark));
      btn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    };
    sync();
    btn.addEventListener("click", function () {
      var dark = root.getAttribute("data-theme") !== "dark";
      if (dark) root.setAttribute("data-theme", "dark");
      else root.removeAttribute("data-theme");
      try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch (e) {}
      sync();
    });
  });

  /* ---------- year ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* ---------- copy buttons ---------- */
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = document.getElementById(btn.getAttribute("data-copy"));
      if (!target || !navigator.clipboard) return;
      navigator.clipboard.writeText(target.innerText).then(function () {
        var label = btn.textContent;
        btn.textContent = "Copied";
        setTimeout(function () { btn.textContent = label; }, 1600);
      });
    });
  });

  /* ---------- print ---------- */
  document.querySelectorAll("[data-print]").forEach(function (btn) {
    btn.addEventListener("click", function () { window.print(); });
  });

  /* ---------- rack ---------- */
  var rack = document.querySelector("[data-rack]");
  if (!rack) return;

  var detail = document.getElementById("rack-detail");
  var units = Array.prototype.slice.call(rack.querySelectorAll("button.unit"));

  function select(unit, moveFocus) {
    units.forEach(function (u) { u.setAttribute("aria-pressed", String(u === unit)); });
    var tpl = document.getElementById(unit.getAttribute("data-detail"));
    if (tpl && detail) {
      detail.replaceChildren(tpl.content.cloneNode(true));
    }
    if (moveFocus) unit.focus();
  }

  units.forEach(function (unit, i) {
    unit.addEventListener("click", function () { select(unit, false); });
    unit.addEventListener("keydown", function (e) {
      var next = null;
      if (e.key === "ArrowDown") next = units[(i + 1) % units.length];
      else if (e.key === "ArrowUp") next = units[(i - 1 + units.length) % units.length];
      else if (e.key === "Home") next = units[0];
      else if (e.key === "End") next = units[units.length - 1];
      if (next) { e.preventDefault(); select(next, true); }
    });
  });

  // The one orchestrated moment on the page: units power on top to bottom.
  if (reduceMotion) {
    rack.classList.add("powered");
  } else {
    var dots = rack.querySelectorAll(".led-dot");
    dots.forEach(function (d, i) { d.style.transitionDelay = (i * 28) + "ms"; });
    requestAnimationFrame(function () {
      setTimeout(function () { rack.classList.add("powered"); }, 250);
    });
  }
})();
