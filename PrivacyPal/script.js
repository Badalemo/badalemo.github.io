// PrivacyPal shared helpers. Loaded on every PrivacyPal page.
window.PrivacyPal = (function () {
  "use strict";
  var toastEl = document.getElementById("toast");
  var timer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(timer);
    timer = setTimeout(function () { toastEl.classList.remove("show"); }, 1800);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy]");
    if (b && document.getElementById(b.getAttribute("data-copy")).textContent.trim()) toast("Copied to clipboard");
  });

  // Uniform random integer in [0, max) from the Web Crypto API (no modulo bias).
  function randomInt(max) {
    var limit = Math.floor(0x100000000 / max) * max;
    var buf = new Uint32Array(1);
    do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
    return buf[0] % max;
  }
  return { toast: toast, randomInt: randomInt };
})();
