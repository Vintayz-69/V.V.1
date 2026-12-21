/*
 * US federal tax figures for tax year 2026 — the ONLY place these numbers live (LEGAL.md §2, §6).
 * Checked 2026-09-28 against:
 *   Brackets, standard deduction, QBI thresholds: IRS Rev. Proc. 2025-32 — https://www.irs.gov/pub/irs-drop/rp-25-32.pdf
 *     and https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2026-including-amendments-from-the-one-big-beautiful-bill
 *   Social Security wage base: IRS Topic 751 — https://www.irs.gov/taxtopics/tc751
 *   SE tax rates, Additional Medicare thresholds, $400 rule: https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes
 *   92.35% rule, due dates, 110% rule: 2026 Form 1040-ES — https://www.irs.gov/pub/irs-pdf/f1040es.pdf
 *   $1,000 rule and 90%/100% safe harbor: https://www.irs.gov/businesses/small-businesses-self-employed/estimated-taxes
 *   Mileage: https://www.irs.gov/tax-professionals/standard-mileage-rates
 *   Home office simplified method: https://www.irs.gov/businesses/small-businesses-self-employed/simplified-option-for-home-office-deduction
 *
 *
 * nextYear (tax year 2027), brackets and standard deduction checked 2026-11-17 against:
 *   IRS Rev. Proc. 2026-35, section 3.01 (tables 1 to 4) and 3.15(1) — https://www.irs.gov/pub/irs-drop/rp-26-35.pdf
 *     and https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2027-taxpayers-continue-to-benefit-from-the-working-families-tax-cuts
 * Added 2026-12-21:
 *   Social Security wage base $192,300: 2027 Publication 926 ("For use in 2027", What's New) —
 *     https://www.irs.gov/pub/irs-pdf/p926.pdf; same figure on SSA's contribution and benefit base page
 *     (https://www.ssa.gov/oact/cola/cbb.html, blocks automated reading, so confirmed via official search results).
 *   QBI threshold amounts: Rev. Proc. 2026-35, section 3.28(1).
 *   Not repeated here because they don't change with the year: the 12.4% and 2.9% self-employment rates and the
 *   92.35% and $400 rules (set in law; the 6.2% and 1.45% rates confirmed for 2027 in Publication 926), and the
 *   Additional Medicare Tax thresholds ("not indexed for inflation", Form 8959 instructions —
 *   https://www.irs.gov/pub/irs-pdf/i8959.pdf). The engine (us-tax.js) takes those from the main block.
 * Added 2026-12-22:
 *   Estimated tax due dates for 2027: IRS payment options page ("Current Year 2027 (Quarters due April 15, 2027,
 *     June 15, 2027, September 15, 2027 and January 18, 2028)", reviewed 15 December 2026) —
 *     https://www.irs.gov/payments/electronic-funds-withdrawal-and-credit-or-debit-card-payment-options-for-individuals
 *     and the same rule (15th of months 4, 6, 9 and 1) in 2027 Publication 509 — https://www.irs.gov/publications/p509
 *   The $1,000, 90%, 100% and 110% rules come from the main block. Check them against the 2027 Form 1040-ES once it's out.
 *   Not yet published, so nothing for 2027 here: mileage.
 *   Used by the tax bracket, self-employment tax, quarterly estimated tax, W-2 take-home pay, tax set-aside, freelancer take-home pay and S corp calculators. Every other tool stays on 2026 until the
 *   January update, when nextYear's figures move up and the rest of 2027 is added.
 *
 * TO UPDATE (every January, and when the IRS announces mid-year changes): replace the figures below,
 * change `year` and `checked`, then run `node tests/run-tests.js` and fix the examples.
 */
window.ToolNestTaxUS = {
  year: 2026,
  checked: "2026-09-28",

  // [upper limit of bracket, rate]. Filing statuses: single, mfj (married filing jointly),
  // mfs (married filing separately), hoh (head of household).
  brackets: {
    single: [[12400, 0.10], [50400, 0.12], [105700, 0.22], [201775, 0.24], [256225, 0.32], [640600, 0.35], [Infinity, 0.37]],
    mfj: [[24800, 0.10], [100800, 0.12], [211400, 0.22], [403550, 0.24], [512450, 0.32], [768700, 0.35], [Infinity, 0.37]],
    mfs: [[12400, 0.10], [50400, 0.12], [105700, 0.22], [201775, 0.24], [256225, 0.32], [384350, 0.35], [Infinity, 0.37]],
    hoh: [[17700, 0.10], [67450, 0.12], [105700, 0.22], [201750, 0.24], [256200, 0.32], [640600, 0.35], [Infinity, 0.37]]
  },
  standardDeduction: { single: 16100, mfj: 32200, mfs: 16100, hoh: 24150 },

  selfEmployment: {
    netEarningsFactor: 0.9235, // only 92.35% of net profit is subject to SE tax
    minimumNetEarnings: 400,   // no SE tax below this
    socialSecurityRate: 0.124,
    socialSecurityWageBase: 184500,
    medicareRate: 0.029
  },
  additionalMedicare: {
    rate: 0.009,
    threshold: { single: 200000, mfj: 250000, mfs: 125000, hoh: 200000 }
  },
  employerPayroll: { socialSecurityRate: 0.062, medicareRate: 0.0145 },

  // Section 199A: below the threshold, the deduction is 20% of QBI (capped at 20% of taxable income).
  qbi: { rate: 0.20, threshold: { single: 201750, mfj: 403500, mfs: 201775, hoh: 201750 } },

  estimatedTax: {
    minimumOwed: 1000,
    currentYearPct: 90,
    priorYearPct: 100,
    highIncomePriorYearPct: 110,
    highIncomeAGI: { single: 150000, mfj: 150000, mfs: 75000, hoh: 150000 },
    dueDates: ["2026-04-15", "2026-06-15", "2026-09-15", "2027-01-15"]
  },

  // Business standard mileage rates in dollars per mile. 2026 changed on 1 July.
  mileage: {
    2026: [{ from: "2026-01-01", to: "2026-06-30", rate: 0.725 }, { from: "2026-07-01", to: "2026-12-31", rate: 0.76 }],
    2025: [{ from: "2025-01-01", to: "2025-12-31", rate: 0.70 }]
  },

  homeOffice: { simplifiedRatePerSqFt: 5, simplifiedMaxSqFt: 300 },

  // Tax year 2027, from IRS Rev. Proc. 2026-35 (published 5 November 2026) and 2027 Publication 926.
  // See the note at the top of this file for what is and isn't here.
  nextYear: {
    year: 2027,
    checked: "2026-11-17",
    brackets: {
      single: [[12800, 0.10], [52025, 0.12], [109125, 0.22], [208325, 0.24], [264550, 0.32], [661375, 0.35], [Infinity, 0.37]],
      mfj: [[25600, 0.10], [104050, 0.12], [218250, 0.22], [416650, 0.24], [529100, 0.32], [793650, 0.35], [Infinity, 0.37]],
      mfs: [[12800, 0.10], [52025, 0.12], [109125, 0.22], [208325, 0.24], [264550, 0.32], [396825, 0.35], [Infinity, 0.37]],
      hoh: [[18250, 0.10], [69650, 0.12], [109100, 0.22], [208300, 0.24], [264550, 0.32], [661350, 0.35], [Infinity, 0.37]]
    },
    standardDeduction: { single: 16600, mfj: 33200, mfs: 16600, hoh: 24925 },
    selfEmployment: { socialSecurityWageBase: 192300 },
    qbi: { threshold: { single: 208300, mfj: 416600, mfs: 208325, hoh: 208300 } },
    estimatedTax: { dueDates: ["2027-04-15", "2027-06-15", "2027-09-15", "2028-01-18"] }
  }
};
