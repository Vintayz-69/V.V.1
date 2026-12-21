/* UK Self Assessment late penalty calculator: late filing penalties, late payment penalties and
   interest for the 2025 to 2026 return. Every figure and date rule comes from
   assets/data/penalties-uk.js. */
(function () {
  "use strict";

  var P = window.ToolNestPenaltiesUK;
  var DAY = 86400000;

  function round2(n) { return Math.round(n * 100 + 1e-7) / 100; }

  function parse(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN;
  }
  function iso(ms) { return new Date(ms).toISOString().slice(0, 10); }
  function addDays(s, n) { return iso(parse(s) + n * DAY); }
  function daysBetween(a, b) { return Math.round((parse(b) - parse(a)) / DAY); }

  // Same day n months later; if that month is shorter, its last day (31 January + 3 months = 30 April).
  function addMonths(s, n) {
    var d = new Date(parse(s));
    var y = d.getUTCFullYear(), m = d.getUTCMonth() + n, day = d.getUTCDate();
    var last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return iso(Date.UTC(y, m, Math.min(day, last)));
  }

  // The key dates for a deadline. "Last day" dates: file or pay on that day and that penalty doesn't apply.
  function schedule(deadline) {
    var F = P.lateFiling, L = P.latePayment;
    var dailyStart = addDays(addMonths(deadline, F.dailyAfterMonths), 1);
    var firstLast = addDays(deadline, L.firstAfterDays);
    var penaltyDate = addDays(firstLast, 1);
    return {
      deadline: deadline,
      dailyStart: dailyStart,
      dailyEnd: addDays(dailyStart, F.dailyMaxDays - 1),
      gearedLast: F.taxGeared.map(function (g) { return addMonths(deadline, g.afterMonths); }),
      paymentLast: [firstLast].concat(L.laterAfterMonths.map(function (n) {
        return addDays(addMonths(penaltyDate, n), -1);
      }))
    };
  }

  // HMRC late payment interest rate on a day (% a year). After `checkedUpTo` the latest rate is assumed.
  function rateOn(day) {
    var rates = P.interest.rates;
    for (var i = 0; i < rates.length; i++) if (rates[i].from <= day) return rates[i].rate;
    return rates[rates.length - 1].rate;
  }

  // Simple interest for each day from the day after the due date up to and including the day paid.
  function interest(tax, deadline, paid) {
    var total = 0, days = Math.max(0, daysBetween(deadline, paid));
    for (var i = 1; i <= days; i++) total += tax * rateOn(addDays(deadline, i)) / 100 / 365;
    return { amount: round2(total), days: days };
  }

  // v: { tax, filed, paid } with dates as YYYY-MM-DD; optional deadline (defaults to the data file's).
  function calculate(v) {
    var deadline = v.deadline || P.deadline;
    var s = schedule(deadline);
    var F = P.lateFiling, L = P.latePayment;
    var tax = v.tax;

    var initial = v.filed > deadline ? F.initial : 0;
    var dailyDays = v.filed >= s.dailyStart ? Math.min(F.dailyMaxDays, daysBetween(s.dailyStart, v.filed) + 1) : 0;
    var daily = dailyDays * F.daily;
    var geared = F.taxGeared.map(function (g, i) {
      return v.filed > s.gearedLast[i] ? Math.max(g.minimum, round2(g.rate * tax)) : 0;
    });
    var latePaymentOne = round2(L.rate * tax);
    var paymentCount = tax > 0 ? s.paymentLast.filter(function (d) { return v.paid > d; }).length : 0;
    var payment = round2(paymentCount * latePaymentOne);
    var intr = tax > 0 ? interest(tax, deadline, v.paid) : { amount: 0, days: 0 };
    var filing = round2(initial + daily + geared[0] + geared[1]);

    return {
      schedule: s,
      initial: initial,
      dailyDays: dailyDays,
      daily: daily,
      geared6: geared[0],
      geared12: geared[1],
      filing: filing,
      paymentCount: paymentCount,
      paymentEach: latePaymentOne,
      payment: payment,
      penalties: round2(filing + payment),
      interest: intr.amount,
      daysLate: intr.days,
      rate: rateOn(v.paid > deadline ? v.paid : addDays(deadline, 1)),
      assumedRate: v.paid > P.interest.checkedUpTo,
      total: round2(filing + payment + intr.amount)
    };
  }

  window.ToolNestCalc = { calculate: calculate, schedule: schedule, addMonths: addMonths, rateOn: rateOn, interest: interest, data: P };
  if (!document.getElementById("calc-form")) return;

  var T = window.ToolNest;
  var filed = document.getElementById("filed");
  var paid = document.getElementById("paid");
  var money = function (n) { return T.formatMoney(n, "GBP"); };
  var longDate = function (s) {
    return new Date(parse(s)).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  };

  function timeline(r) {
    var s = r.schedule;
    var rows = [
      [longDate(addDays(s.deadline, 1)), "Return late: £" + P.lateFiling.initial + " penalty. Unpaid tax starts to build interest", r.initial ? money(r.initial) : "None"],
      [longDate(addDays(s.paymentLast[0], 1)), "Tax still unpaid: 5% of it", r.paymentCount >= 1 ? money(r.paymentEach) : "None"],
      [longDate(s.dailyStart), "Return still late: £" + P.lateFiling.daily + " a day, up to 90 days (to " + longDate(s.dailyEnd) + ")", r.daily ? money(r.daily) + " (" + r.dailyDays + " days)" : "None"],
      [longDate(addDays(s.gearedLast[0], 1)), "Return still late: 5% of the tax or £300, whichever is more", r.geared6 ? money(r.geared6) : "None"],
      [longDate(addDays(s.paymentLast[1], 1)), "Tax still unpaid: another 5%", r.paymentCount >= 2 ? money(r.paymentEach) : "None"],
      [longDate(addDays(s.gearedLast[1], 1)), "Return still late: another 5% or £300 (can be more)", r.geared12 ? money(r.geared12) : "None"],
      [longDate(addDays(s.paymentLast[2], 1)), "Tax still unpaid: another 5%", r.paymentCount >= 3 ? money(r.paymentEach) : "None"]
    ];
    document.getElementById("timeline-body").innerHTML = T.tableRows(rows, -1);
  }

  T.setupCalculator({
    keepCurrency: true,
    rules: { tax: { min: 0, max: 100000000 } },
    defaults: { tax: "2000", filed: "2027-03-15", paid: "2027-03-15" },
    outputs: ["out-total", "out-penalties", "out-filing", "out-initial", "out-daily", "out-geared", "out-payment", "out-interest", "out-days"],
    check: function () {
      var problems = {};
      if (!(parse(filed.value) >= parse("2026-04-06") && parse(filed.value) <= parse("2029-12-31"))) problems.filed = "Enter a date from 6 April 2026 to 2029.";
      if (!(parse(paid.value) >= parse("2026-04-06") && parse(paid.value) <= parse("2029-12-31"))) problems.paid = "Enter a date from 6 April 2026 to 2029.";
      return problems;
    },
    onInvalid: function () {
      document.getElementById("timeline-body").innerHTML = '<tr><td colspan="3">Fix the boxes above to see your dates.</td></tr>';
    },
    render: function (v) {
      var r = calculate({ tax: v.tax, filed: filed.value, paid: paid.value });
      T.setText("out-total", money(r.total));
      T.setText("out-penalties", money(r.penalties));
      T.setText("out-filing", money(r.filing));
      T.setText("out-initial", money(r.initial));
      T.setText("out-daily", r.dailyDays ? money(r.daily) + " (" + r.dailyDays + " days)" : money(0));
      T.setText("out-geared", money(r.geared6 + r.geared12));
      T.setText("out-payment", r.paymentCount ? money(r.payment) + " (" + r.paymentCount + " × 5%)" : money(0));
      T.setText("out-interest", money(r.interest));
      T.setText("out-days", T.formatNumber(r.daysLate));
      T.setText("out-note", r.total === 0
        ? "No penalties or interest: you filed and paid by 31 January 2027."
        : r.assumedRate
          ? "Interest uses HMRC's rate of " + T.formatNumber(r.rate, 2) + "% a year and assumes it doesn't change. It moves with Bank Rate."
          : "Interest uses HMRC's late payment rate of " + T.formatNumber(r.rate, 2) + "% a year.");
      timeline(r);
    }
  });
})();
