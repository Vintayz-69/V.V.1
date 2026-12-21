/*
 * Canada figures for tax year 2026 — the ONLY place these numbers live (LEGAL.md §2, §6).
 * Checked 2026-09-28 against (CRA / Canada.ca):
 *   Federal rates and brackets: https://www.canada.ca/en/revenue-agency/services/tax/individuals/tax-rates-brackets/current-year.html
 *   Basic personal amount:      https://www.canada.ca/en/revenue-agency/programs/about-canada-revenue-agency-cra/federal-government-budgets/basic-personal-amount.html
 *   CPP:   https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html
 *   CPP2:  https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/calculating-deductions/making-deductions/second-additional-cpp-contribution-rates-maximums.html
 *   CPP tax treatment (base = credit, enhanced/CPP2 = deduction):
 *          https://www.canada.ca/en/revenue-agency/news/2023/05/the-canada-pension-plan-enhancement--businesses-individuals-and-self-employed-what-it-means-for-you.html
 *   EI:    https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/employment-insurance-ei/ei-premium-rates-maximums.html
 *   Instalments: https://www.canada.ca/en/revenue-agency/services/payments/payments-cra/individual-payments/income-tax-instalments.html
 *   GST/HST rates: https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/charge-collect-which-rate/calculator.html
 *   PST: B.C. https://www2.gov.bc.ca/gov/content/taxes/sales-taxes/pst ,
 *        Saskatchewan https://www.saskatchewan.ca/business/taxes-licensing-and-reporting/provincial-taxes-policies-and-bulletins/provincial-sales-tax ,
 *        Manitoba https://www.gov.mb.ca/finance/taxation/taxes/retail.html
 *   QST is not pre-filled: visitors enter it from Revenu Québec.
 *   GST/HST small supplier threshold ($30,000 in one calendar quarter or over four in a row; most businesses),
 *     checked 2026-10-16: https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/when-register-charge.html
 *
 * nextYear (2027 CPP, CPP2, EI and federal income tax), checked 2026-12-21 against the "New 2027" rows on the CRA CPP, CPP2
 *   and EI pages above (CPP and CPP2 pages dated 2026-11-09), and CRA T4127 Payroll Deductions Formulas,
 *   124th edition, effective January 1, 2027 (page dated 2026-11-30), which gives the split: base 4.75%,
 *   first additional 1% — https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/t4127-payroll-deductions-formulas/t4127-jan/t4127-jan-payroll-deductions-formulas-computer-programs.html
 *   The base rate cut (4.95% to 4.75% each) is in Bill C-30 (45-1), Royal Assent 18 June 2026 —
 *   https://www.parl.ca/DocumentViewer/en/45-1/bill/C-30/royal-assent — and Finance Canada's release
 *   https://www.canada.ca/en/department-finance/news/2026/06/legislation-passes-to-implement-measures-from-the-spring-economic-update-2026.html
 *   (found via official search results). It also needs provincial consent and a federal order to come into force;
 *   the CRA's 2027 tables already use it. Recheck the CRA CPP page in January.
 *   2027 federal brackets, rates and basic personal amount (added 2026-12-21): CRA T4127 (Jan 2027), Table 8.1
 *   (thresholds 60,044 / 120,088 / 186,157 / 265,203; rates 0.14 / 0.205 / 0.26 / 0.29 / 0.33), the BPAF
 *   formula in chapter 2 ($16,879, reduced to $15,214 between $186,157 and $265,203) and "K1 = 0.14 × TC"
 *   (credit rate); thresholds and BPA also on the CRA indexation page (dated 2026-12-14) —
 *   https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html
 *   T4127 notes some income tax changes in it are "announced" and apply "if enacted as proposed".
 *
 * TO UPDATE: every January (CRA publishes new brackets, CPP and EI in November/December).
 */
window.ToolNestTaxCA = {
  year: 2026,
  checked: "2026-09-28",

  federalBrackets: [[58523, 0.14], [117045, 0.205], [181440, 0.26], [258482, 0.29], [Infinity, 0.33]],
  creditRate: 0.14, // lowest federal rate, used for non-refundable credits
  basicPersonalAmount: { max: 16452, min: 14829, phaseOutStart: 181440, phaseOutEnd: 258482 },

  cpp: {
    ympe: 74600, basicExemption: 3500, rate: 0.0595, baseRate: 0.0495, // each of employee / employer
    yampe: 85000, cpp2Rate: 0.04
  },
  ei: { maxInsurable: 68900, employeeRate: 0.0163, employerMultiplier: 1.4 }, // outside Quebec

  instalments: {
    threshold: 3000, quebecThreshold: 1800,
    dueDates: ["2026-03-15", "2026-06-15", "2026-09-15", "2026-12-15"]
  },

  // GST/HST registration: most businesses must register above this much in taxable sales (charities and
  // public service bodies use other thresholds). Quoted on the GST/HST calculator page.
  gstSmallSupplierThreshold: 30000,

  // Tax year 2027 (see the note at the top). Used by the CPP and EI and self-employed tax calculators.
  nextYear: {
    year: 2027,
    checked: "2026-12-21",
    federalBrackets: [[60044, 0.14], [120088, 0.205], [186157, 0.26], [265203, 0.29], [Infinity, 0.33]],
    creditRate: 0.14,
    basicPersonalAmount: { max: 16879, min: 15214, phaseOutStart: 186157, phaseOutEnd: 265203 },
    cpp: {
      ympe: 76700, basicExemption: 3500, rate: 0.0575, baseRate: 0.0475, // each of employee / employer
      yampe: 87400, cpp2Rate: 0.04
    },
    ei: { maxInsurable: 70800, employeeRate: 0.0164, employerMultiplier: 1.4 } // outside Quebec
  },

  // GST/HST rate and provincial sales tax (null = enter it yourself).
  salesTax: {
    AB: { name: "Alberta", type: "GST", rate: 0.05, pst: 0 },
    BC: { name: "British Columbia", type: "GST", rate: 0.05, pst: 0.07 },
    MB: { name: "Manitoba", type: "GST", rate: 0.05, pst: 0.07 },
    NB: { name: "New Brunswick", type: "HST", rate: 0.15, pst: 0 },
    NL: { name: "Newfoundland and Labrador", type: "HST", rate: 0.15, pst: 0 },
    NS: { name: "Nova Scotia", type: "HST", rate: 0.14, pst: 0 },
    NT: { name: "Northwest Territories", type: "GST", rate: 0.05, pst: 0 },
    NU: { name: "Nunavut", type: "GST", rate: 0.05, pst: 0 },
    ON: { name: "Ontario", type: "HST", rate: 0.13, pst: 0 },
    PE: { name: "Prince Edward Island", type: "HST", rate: 0.15, pst: 0 },
    QC: { name: "Quebec", type: "GST", rate: 0.05, pst: null },
    SK: { name: "Saskatchewan", type: "GST", rate: 0.05, pst: 0.06 },
    YT: { name: "Yukon", type: "GST", rate: 0.05, pst: 0 }
  }
};
