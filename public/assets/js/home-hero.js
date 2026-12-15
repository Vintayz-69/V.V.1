/* Homepage example card: tap a billable share (50% to 80%) and the example rate updates.
   It uses the hourly rate calculator's own formula (tools/hourly-rate.js), with the worked
   example's other numbers unchanged. Nothing is sent or stored (LEGAL.md §2). */
(function () {
  "use strict";

  var calc = window.ToolNestCalc;
  var box = document.getElementById("hero-try");
  if (!calc || !box) return;

  var EXAMPLE = { income: 60000, expenses: 6000, tax: 25, weeksOff: 4, hours: 40 };
  var usd = function (n) {
    return "$" + new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
  };
  var buttons = Array.prototype.slice.call(box.querySelectorAll("[data-billable]"));

  function show(pct) {
    var r = calc({ income: EXAMPLE.income, expenses: EXAMPLE.expenses, tax: EXAMPLE.tax, weeksOff: EXAMPLE.weeksOff, hours: EXAMPLE.hours, billable: pct });
    document.getElementById("hero-rate").textContent = usd(r.hourly);
    document.getElementById("hero-day").textContent = usd(r.day);
    document.getElementById("hero-hours").textContent = new Intl.NumberFormat("en-US").format(Math.round(r.billableHours));
    document.getElementById("hero-billable").textContent = pct + "%";
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(Number(b.getAttribute("data-billable")) === pct)); });
  }

  buttons.forEach(function (b) {
    b.addEventListener("click", function () { show(Number(b.getAttribute("data-billable"))); });
  });
  box.hidden = false;
})();
