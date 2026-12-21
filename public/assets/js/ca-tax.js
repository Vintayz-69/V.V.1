/*
 * Shared Canada tax engine (federal + CPP). Figures come only from window.ToolNestTaxCA.
 * Provincial tax is an estimate entered by the visitor.
 */
(function () {
  "use strict";

  var D = window.ToolNestTaxCA;

  // The figures for a year: the main year's, or the nextYear block (2027) when it holds a full set.
  // No year, or any other year, means the main year, so every tool behaves as before.
  function figures(year) {
    var N = D.nextYear;
    return N && N.federalBrackets && N.cpp && Number(year) === N.year ? N : D;
  }

  function bracketTax(taxable, year) {
    var tax = 0;
    var lower = 0;
    figures(year).federalBrackets.forEach(function (b) {
      if (taxable > lower) tax += (Math.min(taxable, b[0]) - lower) * b[1];
      lower = b[0];
    });
    return tax;
  }

  function basicPersonalAmount(netIncome, year) {
    var b = figures(year).basicPersonalAmount;
    var share = Math.min(1, Math.max(0, (b.phaseOutEnd - netIncome) / (b.phaseOutEnd - b.phaseOutStart)));
    return b.min + (b.max - b.min) * share;
  }

  // CPP on self-employment earnings (both halves).
  function selfEmployedCpp(earnings, year) {
    var c = figures(year).cpp;
    var cpp1 = Math.max(0, Math.min(earnings, c.ympe) - c.basicExemption) * c.rate * 2;
    var cpp2 = Math.max(0, Math.min(earnings, c.yampe) - c.ympe) * c.cpp2Rate * 2;
    var employeeHalf = cpp1 / 2;
    var baseCredit = employeeHalf * (c.baseRate / c.rate);   // base part of the employee share → credit
    var enhanced = employeeHalf - baseCredit;                // enhanced part of the employee share → deduction
    return {
      cpp1: cpp1,
      cpp2: cpp2,
      total: cpp1 + cpp2,
      deduction: cpp1 / 2 + enhanced + cpp2,
      creditAmount: baseCredit
    };
  }

  // Employer's CPP for an employee's salary.
  function employerCpp(salary, year) {
    var c = figures(year).cpp;
    return Math.max(0, Math.min(salary, c.ympe) - c.basicExemption) * c.rate +
      Math.max(0, Math.min(salary, c.yampe) - c.ympe) * c.cpp2Rate;
  }

  function selfEmployed(earnings, provincialPct, year) {
    var F = figures(year);
    var cpp = selfEmployedCpp(earnings, year);
    var netIncome = Math.max(0, earnings - cpp.deduction);
    var bpa = basicPersonalAmount(netIncome, year);
    var federal = Math.max(0, bracketTax(netIncome, year) - F.creditRate * (bpa + cpp.creditAmount));
    var provincial = netIncome * (provincialPct / 100);
    var total = federal + provincial + cpp.total;
    return {
      cpp: cpp,
      netIncome: netIncome,
      bpa: bpa,
      federal: federal,
      provincial: provincial,
      total: total,
      takeHome: earnings - total,
      effectiveRate: earnings > 0 ? total / earnings : 0,
      year: F.year
    };
  }

  window.ToolNestCA = {
    data: D,
    figures: figures,
    bracketTax: bracketTax,
    basicPersonalAmount: basicPersonalAmount,
    selfEmployedCpp: selfEmployedCpp,
    employerCpp: employerCpp,
    selfEmployed: selfEmployed
  };
})();
