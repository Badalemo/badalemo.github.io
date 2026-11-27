// Show the requested path in the 404 terminal (textContent, never HTML).
(function () {
  var el = document.getElementById("path404");
  if (el) el.textContent = location.origin + location.pathname;
})();
