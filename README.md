# ToolNest by Vintayz 🧮

> **Brand:** the website is **Vintayz** (vintayz.com). **ToolNest** is its calculators part. Set in `build.py` (`BRAND`, `OWNER`, `DOMAIN`).

Free, fast, and accurate calculators and tools. We start with money tools for **freelancers and self-employed people in the United States, United Kingdom, Canada, and Australia**, then grow into a one-stop tool site for every field, all on **one domain**.

**Project started:** 28 September 2026. Day 1 of a new era. 🚀

---

## 1. Key Decisions

| Decision | Choice | Why |
|---|---|---|
| Target countries | 🇺🇸 United States, 🇬🇧 United Kingdom, 🇨🇦 Canada, 🇦🇺 Australia | Four high-paying, English-speaking markets |
| Country rollout | Global tools serve all four from day one. Tax tools launch one country at a time: US → UK → Canada → Australia | Every country has its own tax system, so tax tools are 4x the work and must be built carefully |
| Currency | Selector on global tools: USD, GBP, CAD, AUD | One page serves every country |
| First audience | Freelancers and self-employed people | Real money questions, high advertiser value, less crowded than mortgage/loan tools |
| Domain | One `.com`, each topic as a subfolder | A `.com` works for all four countries (a `.co.uk` would tie you to one), trust is shared across sections, and there's only one yearly cost |
| Tech stack | Plain HTML, CSS, and JavaScript | Fast pages, free hosting, easy to build with AI help |
| Hosting | Cloudflare Pages, GitHub Pages, or Netlify (free) | Calculators run in the browser, so no server is needed |
| Income | Display ads + affiliate links, premium ad networks later | Ads pay per visit, affiliates pay per signup |

---

## 2. Roadmap

We build **one section at a time**. The next stage starts only after the current one is live and getting traffic.

| Stage | Section | URL | Status |
|---|---|---|---|
| 1 | Freelancer money tools | `/freelance/`, `/us/`, `/uk/`, `/ca/`, `/au/` | 🟢 Built (39 tools, including Invoice Generator, Timesheet, Business Days, UK VAT, Retainer, and new US, UK, Canada and Australia tools) |
| 2 | Salary and career calculators | `/career/` | 🟢 Active (Salary to Hourly, Pay Rise, Overtime, Job Offer Comparison, UK Take-Home Pay, UK Holiday Entitlement, UK Redundancy Pay) |
| Extra | PDF tools (merge, split, compress, convert…) | `/pdf/` | 🟢 Built (15 tools, including Sign PDF, Add Text, Edit PDF Properties and PDF to Text), waiting to launch |
| 3 | Resume maker and cover letter tools | `/resume-maker/` | 🟢 Resume makers (US, UK, Canada, Australia), Cover Letter Maker and Resignation Letter Maker built |
| 4 | Business tools (invoices, margins, sales tax) | `/business/` | 🟢 Active (Profit Margin, Break-Even, Payment Fees, ROAS, Customer Lifetime Value, Quote Generator) |
| 5 | Health, education, unit converters, and more | `/education/` | 🟢 Active (Word Counter, Citation Generator, College GPA, Weighted Grade, UK Degree Classification, Final Grade) |
| Extra | Image tools (resize, compress, convert, crop) | `/image/` | 🟢 Built (4 tools, pictures never uploaded) |
| Extra | Date & time tools | `/time/` | 🟢 Built (days between dates, add or subtract days, week number, time zone converter) |
| Extra | Popular everyday and developer tools | `/tools/`, `/dev/`, `/time/` | 🟢 Built (QR code generator, password generator, random number generator, discount calculator, colour converter, Base64, online timer and stopwatch) |
| Extra | Text tools | `/text/` | 🟢 Built (case converter, text compare, remove duplicate lines) |
| Extra | Brain games (to bring in more visitors) | `/games/` | 🟢 Built (15 games: Solitaire, Mine Finder, Word Search, Four in a Row, Snake, Sudoku, Number Merge Puzzle, Memory Match, Sliding Puzzle, Nonogram, Typing Speed Test, Reaction Time Test, Mental Math Test, Number Memory Test, Sequence Memory Test) |

---

## 3. Stage 1 Checklist: Freelancer Money Tools

### Phase A: Global evergreen tools (pure math, serve all 4 countries, currency selector)
- [x] Freelance hourly rate calculator ⭐ **build this first**
- [x] Contractor day rate calculator (UK contractors often price by the day)
- [x] Project pricing calculator
- [x] Hourly to annual income calculator
- [x] Billable hours calculator
- [x] Late payment interest calculator

### Phase B: Money planning tools
- [x] Emergency fund calculator for freelancers
- [x] Retirement savings calculator (global compound-growth planner; SEP IRA / Solo 401(k) limits could be a later US tool)
- [x] Income smoothing calculator for irregular pay

### Phase C: Country tax tools (high value, verify every number, see Section 7)

Build one country completely before starting the next.

#### C1: 🇺🇸 United States → `/us/` (tax year 2026)
- [x] Self-employment tax calculator
- [x] Quarterly estimated tax calculator
- [x] 1099 vs W-2 comparison calculator
- [x] Freelancer take-home pay calculator
- [x] Business mileage deduction calculator
- [x] Home office deduction calculator

#### C2: 🇬🇧 United Kingdom → `/uk/` (tax year 2026 to 2027)
- [x] Self-employed tax and National Insurance calculator
- [x] Self Assessment payments on account calculator
- [x] Sole trader vs limited company calculator
- [x] Business mileage allowance calculator
- [x] Working from home expenses calculator

#### C3: 🇨🇦 Canada → `/ca/` (tax year 2026; federal + CPP exact, provincial is the visitor's estimate)
- [x] Self-employed tax calculator (including CPP contributions)
- [x] Quarterly tax instalments calculator
- [x] Employee vs contractor comparison calculator
- [x] GST/HST calculator (simple and popular, can be built early)

#### C4: 🇦🇺 Australia → `/au/` (income year 2026–27)
- [x] Sole trader tax calculator (including Medicare levy)
- [x] GST calculator (simple and popular, can be built early)
- [x] Employee vs contractor comparison calculator
- [x] Voluntary super contribution calculator

### Phase D: Bridge to Stage 4
- [x] Freelance invoice generator

---

## 4. Folder Structure and How to Build

Only the `public/` folder is published. Everything else (plans, legal notes, source files) stays private.

```
toolnest/
├── README.md                  # This file
├── LEGAL.md                   # Legal rulebook: read before any change
├── CLAUDE.md                  # Instructions Claude Code reads automatically
├── AGENTS.md                  # Instructions for other AI tools
├── build.py                   # Page builder: shared header, footer, icons, page list
├── src/pages/                 # Page content (edit these, not public/**/index.html)
│   ├── home.html
│   ├── freelance.html
│   ├── hourly-rate.html ...   # One file per tool
│   └── privacy-policy.html ...
├── tests/run-tests.js         # Checks every calculator against hand-worked examples
├── tests/pdf-tests.js         # Checks every PDF tool (run by run-tests.js)
├── tests/browser-tests.js     # Opens every page in Chrome: no errors, phone width, calculators react, share links, embeds
└── public/                    # THE WEBSITE: deploy this folder
    ├── index.html, about/, contact/, privacy-policy/, terms/, disclaimer/
    ├── freelance/<tool-name>/index.html
    ├── sitemap.xml, robots.txt, favicon.svg   # generated by build.py
    ├── _headers                               # security headers for Cloudflare Pages
    └── assets/
        ├── css/style.css      # One stylesheet for the whole site
        ├── fonts/             # Self-hosted Inter font + its licence (OFL.txt)
        ├── js/common.js       # Shared helpers, calculator wiring, animations
        ├── js/tools/*.js      # One script per calculator (the formulas live here)
        ├── js/us-tax.js, uk-tax.js, ca-tax.js, au-tax.js   # Shared tax engines per country
        ├── js/pdf-common.js   # Shared PDF engine and page wiring for the /pdf/ tools
        ├── vendor/            # Self-hosted pdf-lib (MIT) and pdf.js (Apache 2.0) with their licences
        └── data/              # ALL official figures, one file per country (with sources)
            ├── tax-us.js, tax-uk.js, tax-ca.js, tax-au.js
            └── rates-uk.js    # UK late payment interest + Bank Rate history
```

**To change the site:**
1. Edit the page in `src/pages/`, a tool script in `public/assets/js/tools/`, or the layout in `build.py`.
2. Run `python build.py` to regenerate every page, the sitemap and robots.txt.
3. If you added a page or changed a page title, run `node og-images.js` and then `python build.py` again. It makes the page's social share picture in `public/assets/og/` (needs Playwright; without it, the page uses the general picture).
4. Run `node tests/run-tests.js`. All tests must pass before publishing.
5. If you changed pages, layout or scripts, run `node tests/browser-tests.js` too (about 2 minutes; needs Playwright; to go faster, run parts `1/4`, `2/4`, `3/4` and `4/4` at the same time).

**Embedded calculators:** `build.py` also makes `public/embed/<tool path>/` for every calculator, so other websites can show it in a frame (the "Add this calculator to your website" box on each calculator page). They are hidden from search engines and are the only pages other sites may frame (`HEADERS` in `build.py`). Don't edit them by hand.

**To add a new tool:** add it to `TOOLS` and `PAGES` in `build.py`, create `src/pages/<name>.html` and `public/assets/js/tools/<name>.js`, add 3+ test examples to `tests/run-tests.js`, then build and test.

**Cloudflare Pages settings:** build command: *(none)*, build output directory: `public`.

**URL structure (decided 2026-09-28: hybrid):**
- **Global tools** (same maths everywhere) have **one page each** in `/freelance/`, with a currency selector. Never copy them into country folders: near-identical pages count as duplicate content.
- **Country hubs** `/us/` and `/uk/` are live. Each links to the global tools and explains what's different in that country, with official IRS or GOV.UK sources.
- **Country tax tools** go inside their hub, e.g. `/us/self-employment-tax-calculator/` or `/uk/self-employed-tax-calculator/`. Their content is genuinely different, so no hreflang is needed.

---

## 5. Tool Page Template

Every tool page follows the same structure. This helps users, helps Google understand the page, and keeps quality consistent.

1. **H1 title** that matches what people search, e.g. "Freelance Hourly Rate Calculator"
2. **One-line intro** explaining what the tool does
3. **The calculator itself**, near the top of the page
4. **How to use it**, in 3 to 4 short steps
5. **How it's calculated**, showing the formula in plain words
6. **Worked example** with real numbers
7. **FAQ** with 3 to 5 questions people actually ask
8. **Related tools** linking to other calculators on the site
9. **Disclaimer and "Last updated" date**

Per-page SEO checklist:
- [ ] Unique `<title>` under ~60 characters
- [ ] Meta description under ~155 characters
- [ ] One H1 only
- [ ] Page works well on mobile
- [ ] Links to at least 2 related tools
- [ ] Added to `sitemap.xml`

---

## 6. First Tool Spec: Freelance Hourly Rate Calculator

**Inputs**

| Field | Example |
|---|---|
| Currency | USD (options: USD, GBP, CAD, AUD) |
| Desired yearly take-home income | $60,000 |
| Yearly business expenses (software, equipment, insurance) | $6,000 |
| Estimated total tax rate | 25% |
| Weeks off per year (vacation, holidays, sick days) | 4 |
| Hours worked per week | 40 |
| Billable percentage (time actually paid by clients) | 70% |

**Formula**

```
Working weeks        = 52 − weeks off
Billable hours/year  = working weeks × hours per week × billable %
Pre-tax profit       = desired take-home ÷ (1 − tax rate)
Revenue needed       = pre-tax profit + business expenses
Hourly rate          = revenue needed ÷ billable hours/year
```

Expenses are added *after* the tax step because business expenses are generally deductible, so tax applies to profit rather than total revenue.

**Worked example (use this to test the tool)**

```
Working weeks        = 52 − 4             = 48
Billable hours/year  = 48 × 40 × 0.70     = 1,344
Pre-tax profit       = 60,000 ÷ 0.75      = 80,000
Revenue needed       = 80,000 + 6,000     = 86,000
Hourly rate          = 86,000 ÷ 1,344     ≈ $63.99/hour
```

**Outputs to show:** hourly rate, day rate (8 hours), and monthly revenue target (revenue needed ÷ 12 ≈ $7,166.67).

---

## 7. Accuracy Rules (Non-Negotiable)

Money and tax tools are "Your Money or Your Life" content. Mistakes can hurt real people and damage the site's reputation with Google.

1. **Every tax figure comes from the country's official tax authority**, and the tool page links to it:

   | Country | Official source | Tax year | Update data file before |
   |---|---|---|---|
   | 🇺🇸 US | IRS (irs.gov) | 1 January – 31 December | January |
   | 🇬🇧 UK | HMRC (gov.uk) | 6 April – 5 April | 6 April |
   | 🇨🇦 Canada | CRA (canada.ca) | 1 January – 31 December | January |
   | 🇦🇺 Australia | ATO (ato.gov.au) | 1 July – 30 June | 1 July |

   Useful US resources include the IRS Self-Employment Tax page, Form 1040-ES (estimated tax), the standard mileage rates page, and Publication 587 (Business Use of Your Home).
2. **Each country's yearly figures live in its own data file** (`tax-us.js`, `tax-uk.js`, etc.), with the tax year clearly labelled. Never hard-code tax numbers inside individual tools.
3. **Yearly update:** new figures are usually announced a few months before each tax year starts (for example in government budgets or official announcements). Update the data file and every "Last updated" date before the dates in the table above.
4. **Test before publishing:** check every calculator against at least 3 examples worked out by hand or with an official IRS worksheet.
5. **Always show a disclaimer:** results are estimates, not tax or financial advice.

---

## 8. Content Rules

- AI helps write code and first drafts. **A human reviews, tests, and improves everything** before it goes live.
- No mass-produced or thin pages. Every page must be genuinely useful on its own.
- Add something original to each page: a clear worked example, a helpful tip, or a comparison people can't easily find elsewhere.
- Quality over quantity. Ten excellent tools beat fifty mediocre ones.

---

## 9. Legal Rules

All legal rules live in **[LEGAL.md](LEGAL.md)**, the single rulebook for the owner and for AI assistants. Read it before adding any page, tool, script, affiliate link or ad.

AI assistants get the rules automatically: Claude Code reads [CLAUDE.md](CLAUDE.md), and other AI tools read [AGENTS.md](AGENTS.md). Both point to LEGAL.md.

**Still to do before launch** (details in LEGAL.md):
- [ ] Replace `[Your full name]` on the About, Contact, Terms and Privacy Policy pages (edit the files in `src/pages/`, then run `python build.py`)
- [ ] Create the real contact email and replace `hello@toolnest.com` everywhere
- [ ] Turn on Cloudflare Web Analytics (cookie-free). Anything else means following LEGAL.md section 4 first.
- [ ] Trademark-search the final brand name before buying the domain (LEGAL.md section 10)

---

## 10. Launch Checklist

- [x] Choose final brand name and buy a `.com` (check the **renewal** price, not just the first-year price)
- [x] Create a GitHub repository and push this README
- [x] Connect the repo to free hosting (Cloudflare Pages: no build command, output directory `public`)
- [x] Point the domain to the hosting
- [x] Build the shared layout: header, footer, `style.css`
- [x] Build and test the Freelance Hourly Rate Calculator
- [x] Build and test all Phase A tools (101 automated checks pass)
- [x] Premium design, mobile layout and minimal animation
- [x] Create About, Contact, Privacy Policy, Terms, and Disclaimer pages (drafts: review before launch, replace the contact email)
- [x] Add `sitemap.xml` and `robots.txt` (update the domain once bought)
- [x] **Cloudflare Web Analytics:** Cloudflare dashboard → your Pages project → Metrics → enable Web Analytics (cookie-free, already allowed by the security headers and named in the privacy policy)
- [x] **Google Search Console:** add a "Domain" property and verify with the DNS record in Cloudflare (no code needed). Or use a "URL prefix" property and paste the HTML-tag code into `GOOGLE_SITE_VERIFICATION` in `build.py`, then rebuild and deploy
- [ ] In Search Console, submit `https://<your-domain>/sitemap.xml`
- [ ] After 2–4 weeks: Search Console → Performance → filter **Country = United States / United Kingdom** to see which searches bring each audience, then adjust page titles
- [x] No Google Analytics unless you first add a cookie consent banner (LEGAL.md section 4)
- [ ] Share tools genuinely where freelancers ask pricing and tax questions (answer the question first, link only when it truly helps)

---

### Telling search engines (after every deploy that adds pages)

1. **Google:** Search Console → Sitemaps → submit `https://vintayz.com/sitemap.xml` (once; Google re-reads it). For an important new page, use URL Inspection → Request indexing.
2. **IndexNow:** after each deploy, run `python indexnow.py 2026-10-11` (the date of your oldest change) to tell Bing and other IndexNow search engines about new and changed pages straight away. It sends only page addresses.
3. **AI search:** `public/llms.txt` lists every section and tool in plain text. `build.py` makes it, so it stays up to date.

**Growing the site:** see [GROWTH.md](GROWTH.md) for why traffic is slow, the 8-week plan and what to measure every Monday.

## 11. Monetization Plan

| When | What |
|---|---|
| Now | No ads. Focus fully on building great tools. |
| 2026-10-14 | AdSense said **"Low-value content"** (needs attention). Plan: no new tools for now; make existing pages deeper and more useful (write and review them yourself, never bulk AI text); check Search Console → Indexing → Pages; request a review only after a few weeks of indexing and real search visitors. |
| ~10–15 quality tools + steady search traffic | Apply for Google AdSense. If you get EU/UK visitors, AdSense requires a Google-certified cookie consent banner. |
| Alongside ads | Affiliate links for tools freelancers need (accounting, invoicing, business banking). Always disclose affiliate links clearly. |
| When traffic qualifies | Move to a premium ad network (e.g. Mediavine, Raptive) for higher earnings per visit. |

---

## 12. Budget

| Item | Yearly cost |
|---|---|
| Domain (.com) | ~₹800–1,200 first year (renewal may be higher) |
| Hosting | ₹0 |
| Code and tools | ₹0 |
| **Total** | **About the price of one domain** |

---

## 13. Milestones

| Month | Goal |
|---|---|
| 1 | Domain, hosting, layout, and all Phase A global tools live (with currency selector) |
| 2 | Phase B tools, essential pages, Search Console set up, simple GST calculators for Canada and Australia |
| 3 | 🇺🇸 US tax tools, each verified against IRS sources |
| 4–5 | 🇬🇧 UK tax tools, promotion, first backlinks, AdSense application |
| 6+ | 🇨🇦 Canada and 🇦🇺 Australia tax tools, start planning Stage 2 |

**Realistic expectation:** most new sites earn very little for the first 6–12 months. Consistency is what wins.

---

## 14. Progress Log

| Date | Update |
|---|---|
| 2026-09-28 | Project started. README created. First tool chosen: Freelance Hourly Rate Calculator. |
| 2026-09-28 | Target countries set: US, UK, Canada, Australia. Global tools first, tax tools one country at a time. |
| 2026-09-28 | Built shared layout, homepage, freelancer section page, Freelance Hourly Rate Calculator (tested against 3 examples), legal pages, sitemap and robots.txt. |
| 2026-09-28 | Legal pass for US + UK (solo operator in India): removed browser storage (no cookie banner needed), rewrote Privacy Policy, Terms, Disclaimer, Contact and About. Added Legal Compliance checklist. |
| 2026-09-28 | Created LEGAL.md (legal rulebook), CLAUDE.md and AGENTS.md so the owner and every AI follow the same rules. |
| 2026-09-28 | Premium redesign (navy fintech style, self-hosted Inter font, dark hero, results panel, mobile result bar, minimal animation). Added page builder (build.py), moved the site into public/, added security headers. Built all Phase A tools: contractor day rate, project pricing, hourly to annual, billable hours, late payment interest (UK figures verified on GOV.UK, legislation.gov.uk and the Bank of England). 101 automated checks pass. |
| 2026-09-28 | Added `/us/` and `/uk/` country hubs (hybrid structure: global tools stay single, country tax tools go in hubs). US/UK links with flags in header, footer and homepage. Official links and holiday counts checked on IRS, OPM and GOV.UK. |
| 2026-09-28 | Built Phase B (emergency fund, retirement savings, income smoothing) and all Phase C country tax tools: US (6), UK (5), Canada (4), Australia (4), plus /canada/ and /australia/ hubs. Every figure checked on IRS, SSA/IRS, GOV.UK/HMRC, CRA and ATO/Treasury sources. 30 tools, 39 pages, 383 automated checks pass. |
| 2026-09-29 | Shortened Canada and Australia URLs to `/ca/` and `/au/` to match `/us/` and `/uk/`. Old `/canada/` and `/australia/` links send visitors to the new pages with permanent (301) redirects in `public/_redirects`. |
| 2026-09-29 | Built four country resume makers under `/resume-maker/`: US Resume Builder (Letter, CareerOneStop), UK CV Maker (A4, National Careers Service), Canadian Resume Builder (Letter, Job Bank) and Australian Resume Builder (A4, Workforce Australia). Shared engine in `assets/js/resume.js`, country settings in `assets/js/tools/resume-*.js`. Live preview, PDF made in the browser, copy as text, draft files, privacy warnings. Tests check headings, privacy checks, paper sizes and page counts. |
| 2026-09-29 | Added `/pdf/` section with 11 PDF tools that run fully in the browser (files never uploaded): merge, split, compress, rotate, delete pages, extract pages, rearrange pages, JPG to PDF, PDF to JPG, page numbers, watermark. Self-hosted pdf-lib and pdf.js. 157 automated checks in `tests/pdf-tests.js`; every tool also tested end to end in Chrome under the real security headers, at 390px and desktop. Header fixed to fit 390px phones. |
| 2026-09-29 | Header menu reordered: Home, Calculators, PDF tools, Resume, Country (a drop-down with US, UK, Canada and Australia that works without JavaScript and stores nothing), About, Rate calculator. Checked in Chrome from 360px to 1280px: no overflow, and the menu works with mouse, keyboard and Escape. |
| 2026-09-29 | New logo and favicon: a gold serif "T" whose foot is the open jaw of a wrench, in a thin gold frame on navy, drawn by hand as SVG in `build.py` (our own work, no licence needed). Replaces the blue bar-chart mark in the header, footer and browser tab. |
| 2026-09-30 | Expanded audience reach across 3 new fields: launched Stage 1 Phase D (Freelance Invoice Generator with browser PDF export and draft persistence), Stage 2 (`/career/`: Salary to Hourly Calculator), Stage 4 (`/business/`: Profit Margin & Markup, Break-Even Analysis, Payment Processing Fee Calculator), and Stage 5 (`/education/`: Word Counter & Readability Analyzer, College 4.0 GPA Calculator). 66 pages, 749 automated tests passing. |
| 2026-09-30 | Filled the gaps in every section with 15 new tools: UK VAT calculator, UK take-home pay (PAYE with student loans and pension), UK holiday entitlement, UK statutory redundancy pay, pay rise, overtime, timesheet, business days (US and UK public holidays), quote generator, cover letter maker, citation generator (APA, MLA, Harvard), UK degree classification, final grade, Sign PDF and PDF to Text. New official figures (VAT, student loans, holiday, redundancy cap, bank holidays) checked on GOV.UK and OPM and stored in `public/assets/data/`. 81 pages, 939 automated tests passing; every new page checked in Chrome at 390px and 1280px under the real security headers. |
| 2026-09-30 | Built Part 1 (New Sectors: Developer Tools `/dev/` [JSON Formatter, WCAG Color Contrast], Personal Finance `/finance/` [Compound Interest, Mortgage Calculator], Health & Fitness `/health/` [TDEE, WHO BMI], Everyday Utilities `/tools/` [Tip & Bill Split, Universal Unit Converter]), Part 2 (Deepened Career & Business: US Salaried Take-Home Pay 2026 with official IRS/FICA rates, E-Commerce ROAS & Break-Even Calculator), and Ref Img (One-Click Print / PDF Summary for all calculators via `@media print`). 95 pages built, 1,052 automated tests passing (0 failed). |
| 2026-09-30 | International SEO Architecture: built localized country URLs under `/us/`, `/uk/`, `/ca/`, `/au/`, and a dedicated `/global/` hub for all 22 core multi-currency calculators (110 localized calculator pages + `/global/` hub = 206 total pages). Features bidirectional `hreflang` alternates (`en-US`, `en-GB`, `en-CA`, `en-AU`, `x-default`), self-referential canonicals, pre-rendered localized currencies/affixes, Country navigation menu with Worldwide (Global) entry, and localized JSON-LD breadcrumbs and offers. All 1,052 automated tests passing (0 failed). |

| 2026-10-05 | Added `/games/` (Brain Games): Typing Speed Test (WPM and accuracy, our own practice passages), Reaction Time Test (average of 5 tries), Sudoku (new puzzle each time with exactly one solution, three levels, notes, hints, check), Number Merge Puzzle (2048-style, swipe or arrow keys, one undo) and Memory Match (16 or 24 cards). Shared helpers in `assets/js/games-common.js`. Added to the Calculators menu, the footer and the homepage. Nothing is stored. Tests cover every number on the game pages; all pages checked in Chrome at 390px and 1280px, light and dark, under the real security headers. |
| 2026-10-05 | One new tool in every section: Retainer Calculator (`/freelance/`), Customer Lifetime Value (`/business/`), Job Offer Comparison (`/career/`), Weighted Grade (`/education/`), Savings Goal (`/finance/`), Unix Timestamp Converter (`/dev/`), Percentage Calculator (`/tools/`), Edit PDF Properties (`/pdf/`), Resignation Letter Maker (`/resume-maker/`), Federal Tax Bracket Calculator 2026 (`/us/`), Dividend Tax Calculator 2026/27 (`/uk/`), CPP and EI Calculator 2026 (`/ca/`) and Take-Home Pay Calculator 2026–27 (`/au/`). Country tools use only the existing official data files. The cover letter's page layout moved into `resume.js` (`letterLayout`) so both letter makers share it. Every worked example is checked in `tests/run-tests.js` or `tests/pdf-tests.js`. |
| 2026-10-06 | Five more games in `/games/` (10 in all): Klondike Solitaire (draw 1 or 3, tap to move, unlimited undo, auto-finish), Mine Finder (minesweeper-style, three board sizes, first tap always safe, flag mode for phones), Word Search (five themes with our own word lists, easy and hard), Mental Math Test (60 seconds, three levels) and Number Memory Test. The games hub now has Classic games, Puzzles and Skill tests sections; the homepage shows Typing test, Sudoku and Solitaire. Tests cover every number and rule the pages quote; all pages checked in Chrome at 390px and 1280px, light and dark, under the real security headers. |
| 2026-10-09 | Status check: the site is live at vintayz.com on Cloudflare Pages. Cloudflare Web Analytics and Google Search Console are set up, and AdSense has been applied for (the AdSense script stays off until LEGAL.md section 5 is done). Still to do: Bing Webmaster Tools. Earlier changes not logged here: on 2026-10-01 the BMI/TDEE tools and the 110 country copies plus `/global/` were switched off (see LEGAL.md change log); on 2026-10-05 the monthly expenses calculator was added and the mortgage calculator got a yearly breakdown; on 2026-10-06 the AdSense publisher ID was changed. 118 pages, 1,605 automated tests passing. |
| 2026-10-09 | SEO and internal links: titles over 60 characters now end in "| Vintayz" so search results show them in full; "Last updated" dates fixed (mortgage 5 October, homepage 6 October, hub pages now take the newest date of their tools automatically); 62 "Related tools" links changed so every tool is linked from at least two other tools (the October tools had been linked only from their hub); every hub page now ends with "More free tools" links to all other sections. 1,605 automated tests passing. |
| 2026-10-09 | Five more games in `/games/` (15 in all): Sliding Puzzle (3×3, 4×4, 5×5; every puzzle solvable), Four in a Row (computer at three levels, looking up to 6 moves ahead, or 2 players), Nonogram (5×5, 10×10, 15×15, drag to fill, X marks), Sequence Memory Test and Snake (three speeds, arrow keys, swipe or buttons). They use the shared win/lose colour animations. Tests cover every number and rule the pages quote; all pages checked in Chrome at 390px and 1280px, light and dark, under the real security headers. |
| 2026-10-11 | Three new sections. **Image tools** (`/image/`): Resize, Compress (by quality or under a size such as 200 KB), Convert (JPG, PNG, WebP) and Crop (shapes, turn, flip), sharing `assets/js/image-common.js` on top of the PDF tools' drop zone; pictures never leave the device and hidden EXIF data (GPS) isn't copied. **Date & time** (`/time/`): Days Between Dates, Add or Subtract Days, Week Number (ISO and US style) and a Time Zone Converter with a working-hours meeting planner, sharing `assets/js/date-common.js`. **Text tools** (`/text/`): Case Converter, Text Compare (Myers diff, by line or word) and Remove Duplicate Lines and Sort. Added to the Calculators menu, footer and homepage. Also fixed the "All Developer Tools tools" button label and unreadable result text in the Unix timestamp converter's light form. 137 pages, 1,864 automated tests passing; every new page checked in Chrome at 390px and 1280px, light and dark, under the real security headers. |
| 2026-10-11 | More tools and SEO for the whole site. **7 new tools** chosen for high search demand: QR Code Generator (link, text, Wi-Fi, email, phone; PNG and SVG; self-hosted qrcode-generator, MIT), Password Generator, Random Number Generator and List Picker, Discount Calculator, Color Converter, Base64 Encode and Decode, and Online Timer and Stopwatch. **SEO:** new All tools A–Z page (every tool one click from the menu, footer and homepage, with search); richer structured data (WebSite and Organization on the homepage, description and dateModified on every tool, CollectionPage with an ItemList of tools on every hub); "Which tool do I need?" guides and FAQs on 9 hub pages (previously 168–300 words); 3 titles and 1 description shortened to fit search results; homepage "Browse all tools" now opens the All tools page instead of the freelancer page; `llms.txt` for AI search; IndexNow key and `indexnow.py` for Bing. Every page checked with an audit script (titles, descriptions, one H1, sitemap, broken links: none). QR codes checked by decoding them with OpenCV. Fixed: QR download could be cancelled when a box lost focus. 145 pages, 1,956 automated tests passing; new pages checked in Chrome at 390px and 1280px, light and dark, under the real security headers. |
| 2026-10-13 | Easier to find everything, and 8 more tools. **Navigation:** the header menu is now "Tools" (it holds PDF, resume, image, text, date, developer tools and games, not only calculators) with PDF and Resume inside it too; a search button in the header opens the All tools page ready to type (to make room for it, the header's own Resume link is hidden up to 740px wide, PDF below 360px, and Home from 961 to 1100px; all three stay in the Tools menu or behind the logo; header checked every 5px from 320 to 1300px); the homepage has a "Find a tool" box, a chip for every section with its number of tools, and 14 popular tools across sections. Checked: every tool is listed on its own section page and on the All tools page. **New tools:** Fuel Cost Calculator, Unit Price Calculator (`/tools/`), Sales Tax Calculator (`/business/`, your own rate), Commission Calculator (`/career/`), UUID Generator, URL Encode and Decode, Hash Generator and Regex Tester (`/dev/`). 153 pages, 2,037 automated tests passing. |
| 2026-10-16 | Fixes after the AdSense "low-value content" review. Real owner name on About, Contact, Privacy Policy and Terms (it still said "[Your full name]"); working contact email (hello@toolnest.com couldn't receive mail). New About page: who runs the site, how figures are checked, how mistakes are fixed. Homepage links to it. Eight tool pages rewritten in plain words with tested worked examples and "what this doesn't include" sections: compound interest, break-even, profit margin, salary to hourly, hourly to annual, tip, unit converter and ROAS. Unsourced claims removed. 8 new tests (2,045 checks). |
| 2026-10-16 | Site tidied up. **Homepage:** instead of about 100 tool cards in 16 sections, it now has search and popular tools, six "Start here" freelancer tools, the four countries, and category cards in groups of four (Money and work, Files and documents, Everyday and study, Brain games), each showing how many tools it has (`HOME_CATEGORIES` and `SECTION_BLURBS` in `build.py`, `{{categories:GROUP}}`). **Footer:** 17 columns cut to five groups that link to section pages, two columns on phones. **Order:** sections now follow one order everywhere (Tools menu, All tools page, llms.txt): money and work, countries, files, everyday, study, games. |
| 2026-10-16 | Thin pages made deeper (plain words, tested examples, "what this doesn't cover"): JSON formatter, colour contrast checker, URL encoder, hash generator, final grade, Australia GST, Canada GST/HST and US take-home pay. Unsourced claims removed from the contrast page (legal claims, "eye strain") and the US take-home page (list of states with no income tax). Canada GST/HST small supplier threshold ($30,000) checked on canada.ca and moved into `tax-ca.js`. **2 new freelancer tools:** Effective Hourly Rate Calculator and Freelance Rate Increase Calculator (`/freelance/`), pure maths, no official figures, each with 3 hand-worked tests. 2,085 checks. |
| 2026-10-20 | 2 new tools chosen for search demand and fit with the money focus: **Pro Rata Salary Calculator** (`/career/`: part-time and part-year pay, FTE, day-pattern table) and **Invoice Due Date Calculator** (`/freelance/`: Net 7 to 90, EOM, 2/10 net 30 discount with its yearly cost, days left or overdue, links to the late payment interest calculator). Both linked from related tools (salary to hourly, UK holiday, late payment, invoice generator). Phone result bar now wraps long dates. 3,055 checks passing; both pages checked in Chrome at 390px and 1280px, light and dark, under the real security headers. |
| 2026-10-20 | 6 more tools: **UK Statutory Sick Pay** and **UK Maternity and Paternity Pay** (`/career/`), **Stamp Duty (England and NI)** and **Capital Gains Tax 2026 to 2027** (`/uk/`), **Simple Interest** and **Net Worth** (`/finance/`). New data files `statutory-pay-uk.js` and `property-tax-uk.js`; every GOV.UK worked example matches in the tests. Linked from related tools (UK holiday, redundancy, dividend tax, mortgage, compound interest, emergency fund). The phone result bar now shows only the main figure (6 pages overflowed before; scanned all 71 bars at 320px and 390px). 3,172 checks passing; all new pages checked in Chrome at 390px and 1280px, light and dark, under the real security headers. |
| 2026-11-05 | Growth review (see GROWTH.md): the site's code is healthy (all 183 pages load, under 1 second on phones, no layout shift, no script errors), but it is 38 days old, no other website mentions or links to it yet, and it grew to 183 pages very fast. **Fixed:** the UK and US mileage calculators had not updated since 30 September, and the Making Tax Digital checker's year list was empty, because the footer's `id="year"` matched their year drop-down; the footer now uses `footer-year` and the build stops if a page repeats an id. **New:** "Copy link to these numbers" on 83 calculators (numbers after `#`, never sent to a server; privacy policy updated), a social share picture for every page (`og-images.js`), and five tools' notes now read their figures from the data files. 3,828 checks passing; all 186 pages checked in Chrome at 390px with no script errors. |
| 2026-11-10 | **Embedded calculators:** every calculator (87) now has "Add this calculator to your website": other sites paste a short code and the calculator appears on their page in a frame, with a "Calculator by ToolNest" link. `build.py` makes noindex pages in `public/embed/`, only the calculator shows, links open in a new tab, an optional line resizes the frame to fit, and only `/embed/*` may be framed (`X-Frame-Options: DENY` stays on every other page). Privacy policy and terms updated (LEGAL.md change log). **Browser tests:** `node tests/browser-tests.js` opens all 191 pages and 87 embeds in Chrome under the real headers: no script errors, nothing wider than 390px, every calculator reacts, share links reopen the same results, embeds work on another website, normal pages can't be framed (986 checks). Tested by putting the old mileage bug back: it fails. Merged the owner's Dusk Ridge pages from main. |
| 2026-12-15 | Owner review fixes (see VINTAYZ-OWNER-REVIEW.md and LEGAL.md change log). **Money adds up to the cent** in project pricing, invoices and quotes. **Invoices and quotes open blank**, dated today, with "Load example", example flags on the preview and a check before every PDF. **Connected tools:** hourly rate → project pricing → quote → deposit and balance invoices → effective hourly rate, carrying numbers only. Project pricing shows the extra work a price covers. **Search** understands questions and shows the best match first. **Homepage:** interactive example (billable 50–80%) and three starting points (Price my work, Estimate my take-home pay, Get paid). Games hidden from Google (`GAMES_INDEXED = False`). HSTS header added. New guide (noindex until reviewed): one project from estimate to final payment. 4,058 unit checks and 1,004 browser checks pass. |
| 2026-12-17 | Working days calendar update prepared locally. The monthly UK and US tables and CSVs for 2026–2028 are built from `public/assets/data/holidays.js`. Check the next OPM schedule for observed New Year dates in December. The build expects the object in that file to be valid JSON. Run `node og-images.js freelance/business-days-calculator/` to generate a missing card for that path without removing any others. See GROWTH.md for the measurement plan. The page's FAQ now answers "how many working days/hours in 2027", per month, and 2026/2028, and carries FAQPage markup made from the visible FAQ (`faq_schema=True` in `build.py`; tests check they match). Google only shows FAQ rich results for government and health sites, so this is for clear answers, Bing and AI search. |
| 2026-12-21 | Weekly check (Search Console, 7 days to 19 December): **0 clicks, 3 impressions, average position 5.7**. Pages with impressions: Australia voluntary super (2), Australia hub, home, Australia employee vs contractor, Australia resume builder, about, Australia take-home pay, Australia GST, invoice generator, business hub (1 each). No off-topic page had an impression. Live check today: all 170 sitemap pages return 200, none has noindex (header or meta), every canonical points to itself, robots.txt allows all, so nothing technical is blocking Google. Working days calendar confirmed live (page, 2026 to 2028 CSVs, sitemap date 2026-12-17, share picture). **Changed:** the 59 off-topic pages (PDF, image, text, date and time, developer, everyday, student, "More free tools") are now noindex and out of the sitemap (`OFF_TOPIC_INDEXED = False`), like the games; sitemap 170 → 111 pages. 4,278 unit checks and 1,015 browser checks pass. |
| 2026-12-21 | **US self-employment tax and freelancer take-home pay calculators: tax year 2027** (wage base $192,300 from 2027 Pub 926; QBI thresholds from Rev. Proc. 2026-35 §3.28), so it can rank for 2027 searches before slower sites update. The shared US engine (`us-tax.js`) now takes an optional year (`ToolNestUS.figures(year)`); with no year every tool still gives 2026 results. Still waiting on the IRS for 2027: Form 1040-ES due dates, mileage rate. Phone result bar label now follows heading changes. |
| 2026-12-21 | **Canada CPP and EI calculator: 2027** with the lower 5.75% CPP rate (base 4.75%, Bill C-30), new CPP, CPP2 and EI limits, a 2026 vs 2027 table and a 2027 salary table. `tax-ca.js` `nextYear` holds CPP and EI only; 2027 federal brackets and basic personal amount were added on 2026-12-22 (next line). **January:** recheck the CRA CPP page (the cut needs provincial consent and a federal order). |
| 2026-12-22 | **Canada self-employed tax calculator: 2027** (brackets, basic personal amount and 11.5% self-employed CPP from CRA T4127 Jan 2027), with Jordan's worked 2027 example and a 2027 table. `ca-tax.js` now takes an optional year (`ToolNestCA.figures(year)`); with no year every tool gives 2026 results. Removed the unsourced "4–8% provincial" hint. |
| 2026-12-22 | **S corp vs sole proprietor calculator: 2027** (same 2027 IRS figures; first example: $2,791.75 more as an S corp, $22 more than 2026). |
| 2026-12-22 | Late payment page: Bank Rate held at 4% on 17 December 2026, next decision 4 February 2027, so 12% from 1 January 2027 unless it changes before 31 December. **After 31 December:** confirm the rate, add nothing if unchanged, move `checkedUpTo` past 2026-12-31 so the tool fills in 12% for 2027. |
| 2026-12-22 | **New tool: Self Assessment late penalty calculator** (`/uk/self-assessment-penalty-calculator/`), for the 31 January 2027 deadline: £100, £10 a day from 1 May, 6 and 12-month penalties, 5% late payment penalties (unpaid after 2 March, 2 August 2027 and 2 February 2028) and HMRC interest (8% from 24 November 2026), with a dated timeline for the visitor's own dates. Rules and the interest table only in the new `penalties-uk.js`, from GOV.UK and HMRC manuals SAM61220–61250 and SALF308A; HMRC's worked examples (2013 payment dates, 1 May daily start, £470) are in the tests. Linked from the UK hub, self-employed tax, tax deadlines and payments on account pages. Payments on account FAQ corrected: the 5% late payment penalties don't apply to payments on account (SAM61250). 4,470 tests passing. **Update by January 2028:** the 2026 to 2027 return moves people in Making Tax Digital to the new points-based penalties; after each Bank Rate change, add HMRC's new interest rate. |
| 2026-12-22 | UK hub: a dated note at the top gathers the 31 January 2027 tools (2025 to 2026 tax, payments on account, late penalties, deadlines). **After 31 January 2027:** change or remove the note. |
