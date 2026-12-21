/* US Salaried Take-Home Pay Calculator, tax year 2026 or 2027 — runs in the browser only.
 * All figures come from tax-us.js through us-tax.js (IRS and SSA sources listed there). */
(function () {
  "use strict";

  var T = window.ToolNest;
  var US = window.ToolNestUS;

  // v.year is optional: 2026 or 2027 (the main year if left out).
  function calculate(v) {
    var F = US.figures(v.year);
    var payroll = US.data.employerPayroll; // the employee pays the same 6.2% and 1.45% as the employer
    var salary = Math.max(0, Number(v.salary) || 0);
    var status = v.status || "single";
    var preTax = Math.max(0, Number(v.preTax) || 0); // e.g. 401(k), HSA
    var stateRate = Math.max(0, Number(v.stateRate) || 0) / 100;

    // FICA Taxes
    var ssTax = Math.min(salary, F.selfEmployment.socialSecurityWageBase) * payroll.socialSecurityRate;
    var medTax = salary * payroll.medicareRate;
    var addlMed = Math.max(0, salary - F.additionalMedicare.threshold[status]) * F.additionalMedicare.rate;
    var totalFica = ssTax + medTax + addlMed;

    // Federal Income Tax
    var adjustedWage = Math.max(0, salary - preTax);
    var taxableIncome = Math.max(0, adjustedWage - F.standardDeduction[status]);
    var fedTax = US.incomeTax(taxableIncome, status, v.year);

    // State Tax Estimate
    var stateTax = adjustedWage * stateRate;

    var totalTaxes = fedTax + totalFica + stateTax;
    var netAnnual = Math.max(0, salary - totalTaxes - preTax);
    var netMonthly = netAnnual / 12;
    var netBiweekly = netAnnual / 26;
    var netWeekly = netAnnual / 52;
    var effectiveTaxRate = salary > 0 ? (totalTaxes / salary) * 100 : 0;

    return {
      year: F.year,
      salary: salary,
      netAnnual: Math.round(netAnnual * 100) / 100,
      netMonthly: Math.round(netMonthly * 100) / 100,
      netBiweekly: Math.round(netBiweekly * 100) / 100,
      netWeekly: Math.round(netWeekly * 100) / 100,
      fedTax: Math.round(fedTax * 100) / 100,
      ssTax: Math.round(ssTax * 100) / 100,
      medTax: Math.round((medTax + addlMed) * 100) / 100,
      totalFica: Math.round(totalFica * 100) / 100,
      stateTax: Math.round(stateTax * 100) / 100,
      totalTaxes: Math.round(totalTaxes * 100) / 100,
      effectiveTaxRate: Math.round(effectiveTaxRate * 10) / 10,
      taxableIncome: Math.round(taxableIncome * 100) / 100
    };
  }

  window.ToolNestCalc = calculate;

  if (!document.getElementById("calc-form")) return;

  var OUTPUTS = [
    "out-net-monthly",
    "out-net-biweekly",
    "out-net-annual",
    "out-net-weekly",
    "out-fed-tax",
    "out-fica-tax",
    "out-state-tax",
    "out-effective-rate"
  ];

  T.setupCalculator({
    rules: {
      salary: { min: 0, max: 100000000 },
      preTax: { min: 0, max: 10000000 },
      stateRate: { min: 0, max: 15 }
    },
    defaults: { salary: "75000", status: "single", "tax-year": String(US.data.year), preTax: "0", stateRate: "0" },
    outputs: OUTPUTS,
    render: function (v) {
      var money = function (n) { return T.formatMoney(n, "USD"); };
      // setupCalculator only passes on number boxes, so the drop-downs are read here.
      v.status = document.getElementById("status").value;
      v.year = Number(document.getElementById("tax-year").value);
      var r = calculate(v);

      T.setText("out-year", String(r.year));
      T.setText("out-net-monthly", money(r.netMonthly));
      T.setText("out-net-biweekly", money(r.netBiweekly));
      T.setText("out-net-annual", money(r.netAnnual));
      T.setText("out-net-weekly", money(r.netWeekly));
      T.setText("out-fed-tax", money(r.fedTax));
      T.setText("out-fica-tax", money(r.totalFica));
      T.setText("out-state-tax", money(r.stateTax));
      T.setText("out-effective-rate", r.effectiveTaxRate + "%");
    }
  });
})();
