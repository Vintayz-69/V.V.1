/*
 * Shared US federal tax engine. Figures come only from window.ToolNestTaxUS (assets/data/tax-us.js).
 * Simplified: federal only, standard deduction, no credits, QBI only below the threshold.
 */
(function () {
  "use strict";

  var D = window.ToolNestTaxUS;
  var N = D.nextYear;

  // The figures for a tax year: the main year's, or 2027 from the nextYear block. nextYear only holds what
  // changes with the year; rates set in law and the Additional Medicare thresholds (not indexed for
  // inflation) come from the main block. Estimated tax: 2027 has its own due dates and shares the $1,000 and
  // safe harbor rules. Mileage isn't here for 2027 on purpose, so nothing can use 2026 rates by mistake. No year, or any other year, means the main year.
  var NEXT = N && N.selfEmployment && N.qbi ? {
    year: N.year,
    checked: N.checked,
    brackets: N.brackets,
    standardDeduction: N.standardDeduction,
    selfEmployment: {
      netEarningsFactor: D.selfEmployment.netEarningsFactor,
      minimumNetEarnings: D.selfEmployment.minimumNetEarnings,
      socialSecurityRate: D.selfEmployment.socialSecurityRate,
      socialSecurityWageBase: N.selfEmployment.socialSecurityWageBase,
      medicareRate: D.selfEmployment.medicareRate
    },
    additionalMedicare: D.additionalMedicare,
    qbi: { rate: D.qbi.rate, threshold: N.qbi.threshold },
    estimatedTax: N.estimatedTax ? Object.assign({}, D.estimatedTax, { dueDates: N.estimatedTax.dueDates }) : undefined
  } : null;

  function figures(year) {
    return NEXT && Number(year) === NEXT.year ? NEXT : D;
  }

  // Tax on taxable income using the bracket table for a filing status.
  function incomeTax(taxable, status, year) {
    var tax = 0;
    var lower = 0;
    var table = figures(year).brackets[status];
    for (var i = 0; i < table.length && taxable > lower; i++) {
      var upper = table[i][0];
      tax += (Math.min(taxable, upper) - lower) * table[i][1];
      lower = upper;
    }
    return tax;
  }

  function marginalRate(taxable, status, year) {
    var table = figures(year).brackets[status];
    for (var i = 0; i < table.length; i++) if (taxable <= table[i][0]) return table[i][1];
    return table[table.length - 1][1];
  }

  // Schedule SE. wages = W-2 wages subject to Social Security (they use up the wage base first).
  function selfEmploymentTax(profit, status, wages, year) {
    var F = figures(year);
    var se = F.selfEmployment;
    wages = wages || 0;
    var net = Math.max(0, profit) * se.netEarningsFactor;
    if (net < se.minimumNetEarnings) {
      return { netEarnings: net, socialSecurity: 0, medicare: 0, total: 0, deductibleHalf: 0, additionalMedicare: 0 };
    }
    var ssBase = Math.max(0, Math.min(net, se.socialSecurityWageBase - wages));
    var socialSecurity = ssBase * se.socialSecurityRate;
    var medicare = net * se.medicareRate;
    var total = socialSecurity + medicare;
    // Form 8959: threshold is reduced (not below zero) by wages.
    var threshold = Math.max(0, F.additionalMedicare.threshold[status] - wages);
    var additionalMedicare = Math.max(0, net - threshold) * F.additionalMedicare.rate;
    return {
      netEarnings: net,
      socialSecurity: socialSecurity,
      medicare: medicare,
      total: total,
      deductibleHalf: total / 2,
      additionalMedicare: additionalMedicare
    };
  }

  // Federal income tax from AGI and qualified business income, with the standard deduction and the
  // QBI deduction (below the threshold only).
  function federalIncomeTax(agi, qbi, status, year) {
    var F = figures(year);
    var beforeQbi = Math.max(0, agi - F.standardDeduction[status]);
    var qbiApplies = beforeQbi <= F.qbi.threshold[status];
    var qbiDeduction = qbiApplies ? F.qbi.rate * Math.min(Math.max(0, qbi), beforeQbi) : 0;
    return { tax: incomeTax(beforeQbi - qbiDeduction, status, year), qbiDeduction: qbiDeduction, qbiApplies: qbiApplies, taxable: beforeQbi - qbiDeduction };
  }

  // Full federal estimate for a self-employed person with no other income.
  function estimate(profit, status, year) {
    var F = figures(year);
    var se = selfEmploymentTax(profit, status, 0, year);
    var agi = Math.max(0, profit - se.deductibleHalf);
    var beforeQbi = Math.max(0, agi - F.standardDeduction[status]);
    var qbiIncome = Math.max(0, profit - se.deductibleHalf);
    var qbiApplies = beforeQbi <= F.qbi.threshold[status];
    var qbiDeduction = qbiApplies ? F.qbi.rate * Math.min(qbiIncome, beforeQbi) : 0;
    var taxable = beforeQbi - qbiDeduction;
    var incTax = incomeTax(taxable, status, year);
    var total = incTax + se.total + se.additionalMedicare;
    return {
      se: se,
      agi: agi,
      year: F.year,
      standardDeduction: F.standardDeduction[status],
      qbiApplies: qbiApplies,
      qbiDeduction: qbiDeduction,
      taxable: taxable,
      incomeTax: incTax,
      marginalRate: marginalRate(taxable, status, year),
      total: total,
      takeHome: profit - total,
      effectiveRate: profit > 0 ? total / profit : 0
    };
  }

  window.ToolNestUS = {
    data: D,
    figures: figures,
    years: [D.year].concat(NEXT ? [NEXT.year] : []),
    incomeTax: incomeTax,
    marginalRate: marginalRate,
    selfEmploymentTax: selfEmploymentTax,
    federalIncomeTax: federalIncomeTax,
    estimate: estimate,
    STATUS_LABELS: { single: "Single", mfj: "Married filing jointly", mfs: "Married filing separately", hoh: "Head of household" }
  };
})();
