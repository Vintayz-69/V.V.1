# If I owned Vintayz

**Owner's review · 15 December 2026 · Recommendations only**

I would make Vintayz the place a freelancer goes from **“What should I charge?” to a quote they can send to a client.** The site already has most of what it takes. My first investment would be making the numbers reliable across that whole journey.

The strongest parts are worth keeping. Visitors can use the tools without signing up, see the arithmetic behind a result, check sources and make documents in their browser. I would keep the other categories available through search and the directory while giving freelancers the clearest route through the [homepage](https://vintayz.com/).

## What I'd fix first

### 1. Make every cent add up

I reproduced two rounding errors using the local calculator code. Both could leave a freelancer explaining a discrepancy to a client.

| Where | How to reproduce | Current result | Expected result |
| --- | --- | --- | --- |
| [Project pricing](https://vintayz.com/freelance/project-pricing-calculator/) | 1 hour at $100.01, $0 costs, 0% buffer, 50% deposit | $50.01 deposit + $50.01 balance = $100.02 | $50.01 deposit + $50.00 balance = $100.01 |
| [Invoice](https://vintayz.com/freelance/invoice-generator/) and [quote](https://vintayz.com/business/quote-generator/) | 1 item at $100.01, 50% discount, 0% tax | $50.01 discount and $50.01 due | With a $50.01 discount, $50.00 is due |

I would round the deposit or discount once and calculate the remainder in whole cents. The [milestone calculator](https://vintayz.com/freelance/milestone-payment-calculator/) already gives the last payment the remaining cents. I'd use that principle across the site and test that the on-screen figures and downloaded PDFs agree.

### 2. Keep sample details out of real invoices

The invoice editor opens with example customers, bank details, a 5% discount and dates from September and October 2026. The quote example includes a 20% tax setting. Someone replacing just the names and prices could send the wrong payment instructions, discount, tax or date.

I'd open a blank document dated today, leave payment instructions empty and make **Load example** a separate action. Examples should stay clearly labelled in the preview. Before export, show the recipient, dates, discount, tax and amount due together. Keep **Save draft** and **Open draft** for people who want to return later.

### 3. Make search understand the questions the site invites

The [About page](https://vintayz.com/about/) opens with three excellent freelancer questions. I tried all three against the local [All tools](https://vintayz.com/all-tools/) search index. **Every one returned zero matches.**

| Search I tried | What I'd show first |
| --- | --- |
| How much should I charge? | Freelance hourly rate, then project pricing |
| How much tax should I set aside? | A choice of country, then the relevant tax estimates |
| What happens in a quiet month? | Income smoothing, then emergency fund |
| Unpaid invoice | Invoice due date and late payment interest, as currently shown for “overdue invoice” |
| 1099 vs W2 | The same comparison that already appears for “1099 vs W-2” |

I'd start with a short list of common phrases, spelling variants and synonyms. Rank the closest tool first and show useful suggestions when nothing matches. These five searches can become repeatable tests. All of this can run in the browser without logging search terms.

### 4. Put the important assumptions beside the answer

The [hourly rate calculator](https://vintayz.com/freelance/freelance-hourly-rate-calculator/) starts with a 25% tax estimate and 70% billable time. A visitor who changes only their income goal can easily miss how much those defaults affect the answer.

I'd label those values as examples and put **Help me estimate this** beside each field. The tax field can point to the country tools and the time field to [billable hours](https://vintayz.com/freelance/billable-hours-calculator/). On tax results, keep the selected year, major exclusions, source and date checked within easy reach of the amount.

## What I'd add

### One connected path from rate to invoice

The existing **Next step** links take visitors to the right pages. In the project code, those links open the destination without carrying over the previous price. This is the first feature I would build after the fixes.

| After the visitor… | Offer this action | What carries forward |
| --- | --- | --- |
| Calculates a rate | **Price a project at this rate** | Hourly rate and currency |
| Prices a project | **Create a quote for $3,680** | Project price, currency and agreed deposit split |
| Gets approval | **Create a deposit invoice** | Deposit amount, remaining balance and project reference |
| Finishes the work | **Check what I earned per hour** | Fee and costs, with a blank field for actual hours |

Only carry values forward when the visitor asks. For sensitive details, keep the work in the same open page or let the visitor open a draft they downloaded. Keep client details, income goals, costs and private notes out of URLs and analytics. A client-facing quote should show the agreed scope and price, with internal calculations kept private.

**My acceptance test** would be to complete this on a phone. Starting with the site's example of 40 hours at $75, $200 costs and a 15% buffer, I should be able to produce a $3,680 quote and a $1,840 deposit invoice without retyping a price or removing sample customer details.

### Show how much extra work a quote can absorb

The project calculator already shows what happens at several percentages of overtime. I'd add the exact point at which the freelancer falls below their target rate.

> **This quote covers 6 hours 24 minutes of extra work at your target rate.**

In the [worked example](https://vintayz.com/freelance/project-pricing-calculator/), subtracting $200 of costs from the $3,680 price leaves $3,480. At $75 an hour, that covers 46.4 hours. The estimate was 40 hours. That gives the freelancer a concrete way to judge an extra revision request. If the target rate is zero, skip this calculation.

### Make the homepage easier to choose from

The homepage repeats several tools across popular links, featured cards and recent updates. I'd keep search near the top and test three clear starting points.

| **Price my work** | **Estimate my take-home pay** | **Get paid** |
| --- | --- | --- |
| Hourly rate, day rate, project quote | Country, tax year, income type | Invoice, due date, overdue payment |

I'd keep the existing $63.99/hour example and make it interactive. Let visitors change billable time from 70% to 60% and see the required rate rise to **$74.65/hour**, with the other assumptions unchanged. That small interaction demonstrates why the calculator is useful before someone fills out a full form.

## Where I'd spend the next month

| When | Priority | How I'd judge it |
| --- | --- | --- |
| Now through 6 January | Follow the existing [growth plan](GROWTH.md) pause on new tools. Fix the money and document issues, check the five searches and complete scheduled figure reviews. | The displayed totals reconcile, a fresh PDF contains no example details, and each search leads to a relevant tool. |
| First week after the pause | Try the connected quote journey with five freelancers using fictional numbers on phones. | Aim for at least four to finish without help. Write down where they hesitate or have to retype a value. |
| Following week | Improve the step that caused the most trouble. Publish one detailed, human-reviewed guide following the same project from estimate through final payment. | A reader can repeat the example, make the documents and see what happens if the work takes longer. |

For growth, I'd compare the last 28 days of Search Console queries and pages with the previous 28 days. I'd choose three pages already getting relevant impressions and improve how directly each answers the search. I'd also offer the existing calculator embeds to a few freelancer educators whose readers could use them, with a specific worked example for each.

I'd postpone new categories, a rebrand, accounts and a full redesign. I would keep ads away from inputs, results and download buttons. The next decision should come from watching people finish a real task and reviewing actual search data.

---

**Review scope.** I reviewed publicly available versions of the homepage and selected calculators, the local project files and the growth plan. I reproduced the search and rounding results with the local JavaScript. Public page snapshots can differ from the current deployment. I did not inspect private traffic, revenue or Search Console reports. The growth and usability targets above are proposals.
