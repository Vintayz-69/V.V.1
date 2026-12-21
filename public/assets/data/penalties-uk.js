/*
 * UK Self Assessment penalties for late returns and late payments, and HMRC's late payment
 * interest rate: the ONLY place these figures live (LEGAL.md §2, §6). Checked 2026-12-22.
 *
 * Penalties (the "current" penalties, which apply to the 2025 to 2026 return due 31 January 2027):
 *   https://www.gov.uk/self-assessment-tax-returns/penalties
 *     "an initial £100 penalty"; "after 3 months, additional daily penalties of £10 per day, up to a
 *     maximum of £900"; "after 6 months, a further penalty of 5% of the tax due or £300, whichever is
 *     greater"; "after 12 months, another 5% or £300 charge, whichever is greater"; late payment
 *     "penalties of 5% of the tax unpaid at: 30 days, 6 months, 12 months"; plus interest.
 *   https://www.gov.uk/self-assessment-tax-returns/deadlines
 *     online return and payment by 11:59pm on 31 January 2027 (paper return 31 October 2026).
 *   https://www.gov.uk/hmrc-internal-manuals/self-assessment-manual/sam61230 (updated 7 December 2026)
 *     daily penalties start "three months after the return due date", "as from 1 May (three months
 *     after the online filing date)", £10 a day up to 90 days, "up to and including the day the return
 *     was received" (example: online due 31/01/2012, filed 16/06/2012, £470).
 *   https://www.gov.uk/hmrc-internal-manuals/self-assessment-manual/sam61240 (updated 7 December 2026)
 *     6 and 12 months: "the greater of £300 Or 5 per cent of the amount of tax shown in the return";
 *     HMRC "can increase the late filing (tax geared) penalty charged at 12 months" for behaviour.
 *   https://www.gov.uk/hmrc-internal-manuals/self-assessment-legal-framework/salf308a (updated 13 October 2026)
 *     5% of tax "still unpaid more than 30 days from the due date", then 5% of tax still unpaid
 *     "after the end of the period of 5 months" and "11 months beginning with the penalty date"
 *     (example: due 31 January 2013, penalties if unpaid on 2 March 2013, 2 August 2013, 2 February 2014).
 *   https://www.gov.uk/hmrc-internal-manuals/self-assessment-manual/sam61250 (updated 7 December 2026)
 *     late payment penalties apply to balancing payments, "but not interest, late filing penalties
 *     or payments on account".
 *   https://www.gov.uk/guidance/penalties-for-making-tax-digital-for-income-tax (updated 19 November 2026)
 *     joined Making Tax Digital on 6 April 2026: "The current penalties still apply to your 2025 to
 *     2026 tax return deadline of 31 January 2027."
 *
 * Interest:
 *   https://www.gov.uk/government/publications/rates-and-allowances-hmrc-interest-rates-for-late-and-early-payments/rates-and-allowances-hmrc-interest-rates
 *     (updated 6 November 2026) late payment interest is "base rate plus 4% from 6 April 2025";
 *     "8.00% from 24 November 2026", 7.75% from 9 January 2026, 8.00% from 27 August 2025.
 *   The rate can change after `interest.checkedUpTo` (the next Bank Rate decision is 4 February 2027);
 *   the calculator assumes the last rate here carries on and the page says so.
 *
 * TO UPDATE: for the 2026 to 2027 return (due 31 January 2028) check the Making Tax Digital page:
 * people in Making Tax Digital move to the new points-based penalties for that return. Check the
 * interest rate table after every Bank Rate change, add the new rate at the top, move `checkedUpTo`,
 * then run `node tests/run-tests.js`.
 */
window.ToolNestPenaltiesUK = {
  checked: "2026-12-22",
  taxYear: "2025 to 2026",
  deadline: "2027-01-31",           // online return and payment
  paperDeadline: "2026-10-31",
  lateFiling: {
    initial: 100,
    dailyAfterMonths: 3,            // daily penalties start the day after deadline + 3 months
    daily: 10,
    dailyMaxDays: 90,
    taxGeared: [                    // if the return still isn't in after deadline + n months
      { afterMonths: 6, rate: 0.05, minimum: 300 },
      { afterMonths: 12, rate: 0.05, minimum: 300 }
    ]
  },
  latePayment: {
    rate: 0.05,
    firstAfterDays: 30,             // unpaid at the end of the 30th day after the due date
    laterAfterMonths: [5, 11]       // unpaid after 5 and 11 months beginning with the penalty date
  },
  interest: {
    checkedUpTo: "2026-12-22",
    rates: [                        // newest first; % a year
      { from: "2026-11-24", rate: 8.00 },
      { from: "2026-01-09", rate: 7.75 },
      { from: "2025-08-27", rate: 8.00 }
    ]
  }
};
