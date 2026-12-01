/*
 * Shared UK tax engine. Figures come only from window.ToolNestTaxUK (assets/data/tax-uk.js).
 * Simplified: one source of income at a time, no pension relief, student loans or Marriage Allowance.
 */
(function () {
  "use strict";

  var D = window.ToolNestTaxUK;

  // The figures for a tax year: this year's, or the previousYear block (e.g. "2025 to 2026").
  // Anything else, including no year, means this year, so other tools behave as before.
  function figures(year) {
    return D.previousYear && year === D.previousYear.taxYear ? D.previousYear : D;
  }

  function personalAllowance(adjustedNetIncome, F) {
    F = F || D;
    var excess = Math.max(0, adjustedNetIncome - F.allowanceTaperStart);
    return Math.max(0, F.personalAllowance - Math.floor(excess / 2));
  }

  // Apply a band table to an amount of taxable income, starting `start` pounds into the bands.
  function applyBands(amount, table, start) {
    var tax = 0;
    var pos = start || 0;
    var end = pos + amount;
    var lower = 0;
    for (var i = 0; i < table.length; i++) {
      var upper = table[i][0];
      var from = Math.max(lower, pos);
      var to = Math.min(upper, end);
      if (to > from) tax += (to - from) * table[i][1];
      lower = upper;
    }
    return tax;
  }

  function incomeTax(taxable, region, F) {
    return applyBands(taxable, (F || D).bands[region || "ruk"], 0);
  }

  function class4(profit, F) {
    var c = (F || D).class4;
    var main = Math.max(0, Math.min(profit, c.upperProfitsLimit) - c.lowerProfitsLimit) * c.mainRate;
    var upper = Math.max(0, profit - c.upperProfitsLimit) * c.upperRate;
    return main + upper;
  }

  function employeeNI(salary) {
    var c = D.class1;
    return Math.max(0, Math.min(salary, c.upperEarningsLimit) - c.primaryThreshold) * c.employeeMainRate +
      Math.max(0, salary - c.upperEarningsLimit) * c.employeeUpperRate;
  }

  function employerNI(salary) {
    return Math.max(0, salary - D.class1.secondaryThreshold) * D.class1.employerRate;
  }

  function corporationTax(profit) {
    var c = D.corporationTax;
    if (profit <= 0) return 0;
    if (profit <= c.lowerLimit) return profit * c.smallProfitsRate;
    if (profit >= c.upperLimit) return profit * c.mainRate;
    return profit * c.mainRate - (c.upperLimit - profit) * c.marginalFraction;
  }

  // Dividend tax. Dividends sit on top of other taxable income and use UK-wide bands (Scotland too).
  // The £500 allowance is taxed at 0% but still uses up band space.
  function dividendTax(dividends, otherTaxable) {
    var d = D.dividends;
    var bands = D.bands.ruk;
    var ratesByBand = [d.basicRate, d.higherRate, d.additionalRate];
    var allowance = Math.min(dividends, d.allowance);
    var start = otherTaxable + allowance;
    var taxed = dividends - allowance;
    var tax = 0;
    var lower = 0;
    for (var i = 0; i < bands.length; i++) {
      var upper = bands[i][0];
      var from = Math.max(lower, start);
      var to = Math.min(upper, start + taxed);
      if (to > from) tax += (to - from) * ratesByBand[i];
      lower = upper;
    }
    return tax;
  }

  // year: optional, e.g. "2025 to 2026"; leave it out for this tax year.
  function soleTrader(profit, region, year) {
    var F = figures(year);
    var pa = personalAllowance(profit, F);
    var taxable = Math.max(0, profit - pa);
    var it = incomeTax(taxable, region, F);
    var ni = class4(profit, F);
    var total = it + ni;
    return {
      taxYear: F.taxYear,
      personalAllowance: pa,
      taxable: taxable,
      incomeTax: it,
      class4: ni,
      class2Treated: profit >= F.class2.smallProfitsThreshold,
      total: total,
      takeHome: profit - total,
      effectiveRate: profit > 0 ? total / profit : 0
    };
  }

  // A one-director company that pays a salary and pays out the rest of its profit as dividends.
  // v: { profit, salary, companyCosts, region, employmentAllowance: the company can claim it }
  function limitedCompany(v) {
    var erNI = employerNI(v.salary);
    if (v.employmentAllowance) erNI = Math.max(0, erNI - D.class1.employmentAllowance);
    var eeNI = employeeNI(v.salary);
    var companyProfit = Math.max(0, v.profit - v.salary - erNI - (v.companyCosts || 0));
    var corpTax = corporationTax(companyProfit);
    var dividends = companyProfit - corpTax;
    var pa = personalAllowance(v.salary + dividends);
    var salaryTaxable = Math.max(0, v.salary - pa);
    var paLeft = Math.max(0, pa - v.salary);
    var salaryTax = incomeTax(salaryTaxable, v.region);
    var divTax = dividendTax(Math.max(0, dividends - paLeft), salaryTaxable);
    var takeHome = v.salary - eeNI - salaryTax + dividends - divTax;
    return {
      employerNI: erNI,
      employeeNI: eeNI,
      companyProfit: companyProfit,
      corporationTax: corpTax,
      dividends: dividends,
      salaryTax: salaryTax,
      dividendTax: divTax,
      totalTax: erNI + eeNI + corpTax + salaryTax + divTax,
      takeHome: takeHome
    };
  }

  window.ToolNestUK = {
    data: D,
    figures: figures,
    personalAllowance: personalAllowance,
    applyBands: applyBands,
    incomeTax: incomeTax,
    class4: class4,
    employeeNI: employeeNI,
    employerNI: employerNI,
    corporationTax: corporationTax,
    dividendTax: dividendTax,
    soleTrader: soleTrader,
    limitedCompany: limitedCompany
  };
})();
