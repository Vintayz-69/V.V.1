/* All tools page: filters the A to Z list as you type. Uses the matching rules in tool-search.js.
   What you type isn't sent anywhere or saved (LEGAL.md §2). */
(function () {
  "use strict";

  var input = document.getElementById("az-search");
  if (!input || !window.ToolNestSearch) return;
  var S = window.ToolNestSearch;
  var groups = Array.prototype.slice.call(document.querySelectorAll(".az-group"));
  var status = document.getElementById("az-status");
  var none = document.getElementById("az-none");
  var total = document.querySelectorAll(".az-list li").length;
  var bestBox = document.getElementById("az-best");
  var bestLink = document.getElementById("az-best-link");
  var best = null;

  function filter() {
    var q = input.value;
    var shown = 0;
    var top = -1;
    best = null;
    groups.forEach(function (g) {
      var any = false;
      Array.prototype.forEach.call(g.querySelectorAll("li"), function (li) {
        var words = li.getAttribute("data-search");
        var ok = !q.trim() || S.matches(words, q);
        li.hidden = !ok;
        if (ok) {
          any = true;
          shown++;
          // The closest tool goes first: its name, then its other words (A to Z order breaks ties).
          var link = li.querySelector("a");
          var points = q.trim() && link ? S.score(link.textContent, words, q) : -1;
          if (points > top) { top = points; best = link; }
        }
      });
      g.hidden = !any;
    });
    none.hidden = shown > 0;
    status.textContent = q.trim() ? shown + (shown === 1 ? " tool matches." : " tools match.") : total + " free tools.";
    var showBest = !!(q.trim() && best && shown > 1);
    if (bestBox) {
      bestBox.hidden = !showBest;
      if (showBest) {
        bestLink.textContent = best.textContent;
        bestLink.href = best.href;
      }
    }
  }

  // From the header search button (#search) or the homepage box (#q=words).
  function fromHash() {
    var h = window.location.hash;
    if (h.indexOf("#q=") === 0) {
      try { input.value = decodeURIComponent(h.slice(3)); } catch (e) { input.value = ""; }
      filter();
    }
    if (h === "#search" || h.indexOf("#q=") === 0) input.focus();
  }

  input.addEventListener("input", filter);
  window.addEventListener("hashchange", fromHash);
  input.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    var first = best || document.querySelector(".az-list li:not([hidden]) a");
    if (first && input.value.trim()) first.click();
  });
  filter();
  fromHash();
})();
