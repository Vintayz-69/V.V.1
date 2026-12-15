/* Project Pricing Calculator. */
(function () {
  "use strict";

  var T = window.ToolNest;

  // Whole cents, rounding half up. toPrecision clears floating-point noise first
  // (100.01 × 0.5 is stored as 50.00499…, which should round to 50.01).
  function cents(x) { return Math.round(Number((x * 100).toPrecision(12))); }

  // Every money amount is rounded to the cent once, and the last part (buffer, balance)
  // is what's left, so labour + costs + buffer = price and deposit + balance = price exactly.
  function calculate(v) {
    var labourC = cents(v.hours * v.rate);
    var costsC = cents(v.costs);
    var bufferC = cents((labourC + costsC) / 100 * (v.buffer / 100));
    var priceC = labourC + costsC + bufferC;
    var depositC = cents(priceC / 100 * (v.deposit / 100));
    var price = priceC / 100;
    var r = {
      labour: labourC / 100,
      buffer: bufferC / 100,
      price: price,
      deposit: depositC / 100,
      balance: (priceC - depositC) / 100,
      effective: (price - costsC / 100) / v.hours
    };
    // How many hours the fee (after costs) pays for at the hourly rate the visitor typed.
    // Past the estimate, the extra hours are the extra work the quote can absorb.
    if (v.rate > 0) {
      r.coveredHours = (price - costsC / 100) / v.rate;
      r.extraHours = r.coveredHours - v.hours;
    }
    return r;
  }

  // 6.4 → "6 hours 24 minutes"
  function hoursText(h) {
    var mins = Math.round(h * 60);
    if (mins <= 0) return "None";
    var hh = Math.floor(mins / 60);
    var mm = mins % 60;
    var parts = [];
    if (hh) parts.push(hh + (hh === 1 ? " hour" : " hours"));
    if (mm) parts.push(mm + (mm === 1 ? " minute" : " minutes"));
    return parts.join(" ");
  }

  calculate.hoursText = hoursText;
  window.ToolNestCalc = calculate;
  if (!document.getElementById("calc-form")) return;

  T.setupCalculator({
    rules: {
      hours: { min: 0.5, max: 10000 },
      rate: { min: 0, max: 100000 },
      costs: { min: 0, max: 100000000 },
      buffer: { min: 0, max: 100 },
      deposit: { min: 0, max: 100 }
    },
    defaults: { hours: "40", rate: "75", costs: "200", buffer: "15", deposit: "50" },
    outputs: ["out-price", "out-deposit", "out-balance", "out-labour", "out-costs", "out-buffer", "out-effective"],
    onInvalid: function () {
      document.getElementById("whatif-body").innerHTML =
        '<tr><td colspan="3">Fix the highlighted fields above to see this table.</td></tr>';
    },
    render: function (v, currency) {
      var money = function (n) { return T.formatMoney(n, currency); };
      var r = calculate(v);
      T.setText("out-price", money(r.price));
      T.setText("out-deposit", money(r.deposit));
      T.setText("out-balance", money(r.balance));
      T.setText("out-labour", money(r.labour));
      T.setText("out-costs", money(v.costs));
      T.setText("out-buffer", money(r.buffer));
      T.setText("out-effective", money(r.effective));
      T.setText("out-extra", r.extraHours == null ? "Enter a rate above 0" : hoursText(r.extraHours));

      // Carry the price on to the next tool, numbers only, after "#" (LEGAL.md §2).
      var toQuote = document.getElementById("to-quote");
      var toEffective = document.getElementById("to-effective");
      if (toQuote) {
        toQuote.href = toQuote.href.split("#")[0] + "#price=" + r.price + "&deposit=" + v.deposit + "&currency=" + encodeURIComponent(currency);
        toQuote.textContent = "Create a quote for " + money(r.price);
      }
      // The visitor types the hours the work really took there, so that box arrives empty.
      if (toEffective) {
        toEffective.href = toEffective.href.split("#")[0] + "#currency=" + encodeURIComponent(currency) + "&fee=" + r.price +
          "&feePct=0&expenses=" + v.costs + (v.rate > 0 ? "&target=" + v.rate : "") + "&hours=";
      }

      var overruns = [0, 10, 25, 50, 100];
      var rows = overruns.map(function (o) {
        var actual = v.hours * (1 + o / 100);
        var label = o === 0 ? "As estimated" : o + "% longer";
        return [label, T.formatNumber(actual), money((r.price - v.costs) / actual)];
      });
      document.getElementById("whatif-body").innerHTML = T.tableRows(rows, 0);
    }
  });
})();
