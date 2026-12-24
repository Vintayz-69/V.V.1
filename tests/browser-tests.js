/*
 * Browser tests — open every page in Chrome and use it like a visitor. Run after
 * `python build.py`:   node tests/browser-tests.js          (every page, about 2 minutes)
 *                      node tests/browser-tests.js mileage  (only pages whose address has "mileage")
 *                      node tests/browser-tests.js 1/4      (part 1 of 4: run all four parts at the same
 *                                                            time to test every page much faster)
 *
 * Needs Playwright (already in Claude Code cloud sessions). Without it, says so and stops.
 * Serves public/ itself with the headers from public/_headers, the way Cloudflare does, so
 * the real Content-Security-Policy and framing rules apply. Checks:
 *   1. every page loads with no script errors and nothing wider than a 390px, 360px or 320px phone
 *   2. every calculator's results change when a number is changed (the mileage tools failed
 *      this from 30 September to 5 November 2026 without anyone noticing)
 *      ...and every drop-down changes something (until 22 December 2026 the US take-home calculator
 *      ignored filing status and compound interest ignored how often interest is added)
 *      ...and formula boxes and tables that scroll sideways can be reached with the keyboard
 *   3. "Copy link to these numbers" opens the same results
 *   4. every embedded calculator works inside another website's page, and normal pages
 *      can't be put in a frame
 */
"use strict";

const fs = require("fs");
const http = require("http");
const path = require("path");

const PUBLIC = path.join(__dirname, "..", "public");
const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".txt": "text/plain",
  ".xml": "application/xml", ".mjs": "text/javascript", ".pdf": "application/pdf", ".ico": "image/x-icon"
};

// public/_headers, applied like Cloudflare: rules in order, "! Name" removes a header an earlier
// rule set, and a header set twice is joined with ", ".
function headerRules() {
  const rules = [];
  let current = null;
  for (const line of fs.readFileSync(path.join(PUBLIC, "_headers"), "utf8").split("\n")) {
    if (!line.trim()) continue;
    if (!/^\s/.test(line)) rules.push(current = { pattern: line.trim(), lines: [] });
    else current.lines.push(line.trim());
  }
  return rules;
}

function headersFor(urlPath, rules) {
  const out = new Map();
  for (const rule of rules) {
    const re = new RegExp("^" + rule.pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$");
    if (!re.test(urlPath)) continue;
    for (const line of rule.lines) {
      if (line.startsWith("! ")) { out.delete(line.slice(2).trim().toLowerCase()); continue; }
      const i = line.indexOf(":");
      const name = line.slice(0, i).trim();
      const value = line.slice(i + 1).trim();
      const old = out.get(name.toLowerCase());
      out.set(name.toLowerCase(), [name, old ? old[1] + ", " + value : value]);
    }
  }
  return [...out.values()];
}

function startSite() {
  const rules = headerRules();
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(req.url.split(/[?#]/)[0]);
    let file = path.join(PUBLIC, urlPath);
    if (!file.startsWith(PUBLIC)) { res.writeHead(403); res.end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!fs.existsSync(file)) { res.writeHead(404); res.end("Not found"); return; }
    for (const [name, value] of headersFor(urlPath, rules)) res.setHeader(name, value);
    res.setHeader("Content-Type", TYPES[path.extname(file)] || "application/octet-stream");
    res.end(fs.readFileSync(file));
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

// Another website (a different port is a different origin) with one of our pages in a frame.
function startHost(site) {
  const server = http.createServer((req, res) => {
    const src = new URL(req.url, "http://x").searchParams.get("src") || "/";
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><h1>Someone's blog</h1>
<iframe id="f" src="${site}${src}" style="width:100%;max-width:760px;height:1100px"></iframe>`);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

function allPages() {
  const pages = [];
  (function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      if (name === "assets") continue;
      if (fs.statSync(full).isDirectory()) walk(full);
      else if (name === "index.html") pages.push("/" + path.relative(PUBLIC, dir).split(path.sep).join("/") + (dir === PUBLIC ? "" : "/"));
    }
  })(PUBLIC);
  return pages.sort();
}

let passed = 0;
let failed = 0;
function check(label, ok, detail) {
  if (ok) passed++;
  else {
    failed++;
    console.log(`FAIL  ${label}${detail ? ": " + detail : ""}`);
  }
}

// Changes the calculator's boxes one at a time until the results panel changes: number boxes
// (halved, then doubled, or 7 if empty), then drop-downs (another choice), then dates (40 days
// later). Small changes can rightly leave a result alone (a flat rate, a cap), so it tries big ones.
// Returns true if any change showed in the results.
async function resultsReact(frame) {
  const results = () => frame.$eval(".calc-results", (e) => e.innerText).catch(() => "");
  const start = await results();
  const changed = async () => {
    await frame.waitForTimeout(60);
    return (await results()) !== start;
  };
  for (const box of await frame.$$(".calculator input[inputmode]")) {
    if (!(await box.isVisible())) continue;
    const value = await box.inputValue();
    const n = Number(value.replace(/,/g, ""));
    const tries = value && isFinite(n) && n > 0 ? [n * 0.5, n * 2].map((x) => String(Math.round(x * 100) / 100)) : ["7"];
    for (const next of tries) {
      await box.fill(next, { timeout: 2000 }).catch(() => {});
      if (await changed()) return true;
    }
  }
  for (const select of await frame.$$(".calculator select")) {
    if (!(await select.isVisible())) continue;
    const other = await select.evaluate((e) => [...e.options].map((o) => o.value).find((v) => v !== e.value));
    if (other === undefined) continue;
    await select.selectOption(other);
    if (await changed()) return true;
  }
  for (const date of await frame.$$(".calculator input[type=date]")) {
    if (!(await date.isVisible())) continue;
    await date.evaluate((e) => {
      const d = new Date((e.value || "2026-01-01") + "T00:00:00Z");
      d.setUTCDate(d.getUTCDate() + 40);
      e.value = d.toISOString().slice(0, 10);
      e.dispatchEvent(new Event("input", { bubbles: true }));
      e.dispatchEvent(new Event("change", { bubbles: true }));
    });
    if (await changed()) return true;
  }
  return false;
}

// Drop-downs that rightly change nothing at the example numbers, with numbers where they do.
const DROPDOWN_NUMBERS = {
  "/ca/tax-instalments-calculator/": { current: "2500", last: "2500", before: "2500" }, // Quebec's $1,800 limit
  "/uk/dividend-tax-calculator/": { other: "45000" },          // Scottish rates on the salary
  "/uk/director-salary-calculator/": { custom: "45000" },      // the same
  "/uk/marriage-allowance-calculator/": { higher: "45000" }    // over Scotland's income limit only
};

// Ids of the calculator's visible drop-downs where no choice changes anything on the page.
async function deadDropdowns(page, url) {
  for (const [id, value] of Object.entries(DROPDOWN_NUMBERS[url] || {})) await page.fill("#" + id, value);
  await page.waitForTimeout(60);
  return page.evaluate(async () => {
    const wait = () => new Promise((r) => setTimeout(r, 30));
    const fire = (e) => ["input", "change"].forEach((t) => e.dispatchEvent(new Event(t, { bubbles: true })));
    const main = document.querySelector("main");
    const seen = () => main.innerText + [...main.querySelectorAll(".field")].map((f) => f.hidden).join();
    const dead = [];
    for (const select of document.querySelectorAll("#calc-form select")) {
      if (!select.offsetParent || select.options.length < 2) continue;
      const first = select.value;
      const before = seen();
      let changed = false;
      for (const option of select.options) {
        if (option.value === first) continue;
        select.value = option.value;
        fire(select);
        await wait();
        if (seen() !== before) { changed = true; break; }
      }
      select.value = first;
      fire(select);
      await wait();
      if (!changed) dead.push(select.id);
    }
    return dead;
  });
}

// "$1,500" must mean the same as "1500" in a calculator's first number box. The invoice and quote
// generators read "1,500" as 0 until 22 December 2026.
async function readsCommas(page, selector) {
  const box = page.locator(selector).first();
  if (!(await page.locator(selector).count())) return true;
  const seen = async (text) => {
    await box.fill(text);
    await page.waitForTimeout(60);
    return page.evaluate(() => document.querySelector("main").innerText);
  };
  const plain = await seen("1500");
  return (await seen("1,500")) === plain && (await seen("$1,500")) === plain;
}

async function main() {
  let chromium;
  try {
    ({ chromium } = require("playwright"));
  } catch (e) {
    console.log("Playwright isn't installed here, so the browser tests didn't run.");
    return;
  }
  const site = await startSite();
  const host = await startHost(`http://127.0.0.1:${site.address().port}`);
  const SITE = `http://127.0.0.1:${site.address().port}`;
  const HOST = `http://127.0.0.1:${host.address().port}`;
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ["clipboard-read", "clipboard-write"] });
  const arg = process.argv[2] || "";
  // "2/4" = every 4th page starting from the 2nd. Together the parts cover every page exactly once.
  const split = /^(\d+)\/(\d+)$/.exec(arg);
  const part = split ? Number(split[1]) : 1;
  const parts = split ? Number(split[2]) : 1;
  if (part < 1 || part > parts) throw new Error(`There is no part ${arg}`);
  const only = split ? "" : arg;
  const pages = allPages().filter((p) => p.includes(only)).filter((p, i) => i % parts === part - 1);
  const embeds = pages.filter((p) => p.startsWith("/embed/"));
  const normal = pages.filter((p) => !p.startsWith("/embed/"));
  let calculators = 0;
  let shared = 0;

  for (const url of normal) {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    // The Dusk Ridge "join" page opens the Android app; don't follow it.
    await page.route(/^intent:|play\.google\.com/, (route) => route.abort());
    await page.goto(SITE + url);
    await page.waitForTimeout(80);

    if (await page.$("#calc-form .result-main, #calc-form ~ .calc-results")) {
      calculators++;
      check(`${url} results change when a number changes`, await resultsReact(page.mainFrame()));
      if (await page.$("#share-link")) {
        shared++;
        const before = await page.$eval(".calc-results", (e) => e.innerText);
        await page.click("#share-link");
        await page.waitForTimeout(80);
        const link = await page.evaluate(() => navigator.clipboard.readText());
        const copy = await context.newPage();
        copy.on("pageerror", (e) => errors.push("shared link: " + e.message));
        await copy.goto(link);
        await copy.waitForTimeout(250);
        check(`${url} share link opens the same results`, (await copy.$eval(".calc-results", (e) => e.innerText)) === before, link);
        check(`${url} share link fills every box`, !(await copy.$eval(".share-status", (e) => e.textContent).catch(() => "")), link);
        await copy.close();
      }
    }
    if (url === "/freelance/business-days-calculator/") {
      await page.selectOption("#region", "us");
      await page.click('[data-range="2027"]');
      check("2027 annual shortcut uses US holidays", await page.innerText("#out-main") === "249 working days");
      check("2027 annual US hours", await page.innerText("#out-hours") === "1,992");
      check("2027 holiday list names next year's observed holiday", (await page.innerText("#out-holidays")).includes("2028"));
      await page.selectOption("#mode", "add");
      await page.fill("#count", "1.5");
      check("fractional day rejected", await page.getAttribute("#count", "aria-invalid") === "true");
      await page.click('[data-range="2028"]');
      check("2028 shortcut returns to counting", await page.innerText("#out-main") === "250 working days");
      for (const w of [320, 390, 1280]) {
        await page.setViewportSize({ width: w, height: 844 });
        check("monthly tables fit at " + w, await page.evaluate(() => {
          const tables = [...document.querySelectorAll(".work-calendar")];
          return tables.length === 3 && tables.every(t => t.offsetWidth <= t.parentElement.clientWidth + 1)
            && document.documentElement.scrollWidth <= innerWidth;
        }));
      }
      await page.setViewportSize({ width: 390, height: 844 });
      const download = page.waitForEvent("download", { timeout: 5000 });
      await page.click('a[download][href$="working-days-2027.csv"]');
      const file = await download;
      check("2027 spreadsheet downloads", file.suggestedFilename() === "working-days-2027.csv" && !(await file.failure()));
    }
    if (await page.$("#calc-form select")) {
      await page.goto(SITE + url);
      await page.waitForTimeout(80);
      const dead = await deadDropdowns(page, url);
      check(`${url} every drop-down changes something`, dead.length === 0, dead.join(", "));
    }
    if (await page.$("#calc-form")) {
      check(`${url} reads "$1,500" as 1500`, await readsCommas(page, '#calc-form input[inputmode="decimal"]:visible'));
    } else if (await page.$(".item-rate")) {
      await page.fill(".item-qty", "1");
      check(`${url} reads "$1,500" as 1500`, await readsCommas(page, ".item-rate"));
      check(`${url} shows the $1,500 line`, (await page.innerText(".item-total")).includes("1,500.00"));
    }
    // The resume makers with the example filled in: an empty form fitted a phone, but the first job
    // added made the page 500px wide until 22 December 2026.
    if (await page.$("#resume-app")) {
      await page.waitForSelector(".rp-sheet");
      await page.click("#rf-example");
      await page.waitForTimeout(300);
      check(`${url} example fills the form`, (await page.$$(".rf-entry")).length > 1);
      const nameBox = page.locator("#rf-name");
      await nameBox.fill("\u0915\u0941\u0923\u093e\u0932");
      await page.click("#rp-download");
      check(`${url} says when the PDF can't show a name`, (await page.innerText(".rp-status")).includes("can't show your name"));
    }
    const stuck = await page.evaluate(() => [...document.querySelectorAll(".formula, .table-wrap")]
      .filter((e) => e.scrollWidth > e.clientWidth + 1 && e.tabIndex !== 0).length);
    check(`${url} sideways-scrolling boxes work with the keyboard`, stuck === 0, `${stuck} can't be reached`);
    // Invoice and quote: the example, with a big but ordinary first line, must fit too.
    if (await page.$("#btn-load-example")) {
      await page.click("#btn-load-example");
      await page.evaluate(() => {
        const boxes = document.querySelector(".inv-items-table tbody tr").querySelectorAll("input");
        [[1, "160"], [2, "1250"]].forEach(([i, v]) => { boxes[i].value = v; boxes[i].dispatchEvent(new Event("input", { bubbles: true })); });
      });
      check(`${url} shows the big line in the preview`, (await page.innerText(".inv-paper")).includes("$200,000.00"));
      check(`${url} description box is wide enough on a phone`, (await page.locator(".item-desc").first().boundingBox()).width > 220);
      await page.fill("#inv-tax", "20");
      await page.selectOption("#inv-currency", "GBP");
      check(`${url} calls the tax VAT for pounds`, (await page.innerText("#prev-tax-label")) === "VAT (20%)");
      await page.selectOption("#inv-tax-name", "Sales tax");
      await page.selectOption("#inv-currency", "AUD");
      check(`${url} keeps the tax name the visitor chose`, (await page.innerText("#prev-tax-label")) === "Sales tax (20%)");
      await page.selectOption("#inv-currency", "USD");
      // Work is never replaced without asking (dialogs are dismissed here, which means Cancel).
      await page.fill("#inv-to-name", "My real client");
      await page.click("#btn-load-example");
      check(`${url} asks before the example replaces typed work`, (await page.inputValue("#inv-to-name")) === "My real client");
      const notDraft = { name: "resume.json", mimeType: "application/json", buffer: Buffer.from('{"name":"Hannah","jobs":[]}') };
      await page.setInputFiles("#inv-file-draft", notDraft);
      await page.waitForTimeout(150);
      check(`${url} keeps typed work when the wrong file is opened`, (await page.inputValue("#inv-to-name")) === "My real client");
      await page.fill("#inv-discount", "-10");
      check(`${url} marks a discount outside 0 to 100%`, await page.isVisible("#inv-check") && !(await page.isVisible("#prev-discount-row")));
    }
    // PDF tools that list files: a long file name must not widen the page.
    if (await page.$("#pdf-tool #file-list")) {
      await page.evaluate(() => {
        document.getElementById("pdf-work").hidden = false;
        document.getElementById("file-list").innerHTML = '<li class="file-item"><div class="file-thumb"></div><div class="file-info"><span class="file-name">' +
          "Statement_for_a_very_long_client_name_".repeat(4) + '.pdf</span></div><div class="file-actions"><button class="icon-btn"></button><button class="icon-btn"></button><button class="icon-btn"></button></div></li>';
      });
      await page.setViewportSize({ width: 320, height: 844 });
      check(`${url} leaves room for file names on a phone`, (await page.locator(".file-name").boundingBox()).width > 120);
    }
    // Image tools, with pictures made here: a photo over 16 million pixels (refused until
    // 24 December 2026), an ordinary one, and a file that isn't a picture.
    if (url.startsWith("/image/") && await page.$("#pdf-tool")) {
      const made = await page.evaluate(() => [[5000, 3400], [600, 400]].map(([w, h]) => {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#3b82f6";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#dc2626";
        ctx.fillRect(0, 0, w / 4, h / 4); // a red corner, top left
        return c.toDataURL("image/jpeg", 0.8).split(",")[1];
      }));
      const [big, small] = made.map((b64, i) => ({ name: i ? "small.jpg" : "phone.jpg", mimeType: "image/jpeg", buffer: Buffer.from(b64, "base64") }));
      const broken = { name: "broken.jpg", mimeType: "image/jpeg", buffer: Buffer.from("<html>404</html>") };
      if (url.includes("crop")) {
        await page.setInputFiles("#pdf-input", small);
        await page.waitForSelector("#pdf-work", { state: "visible" });
        await page.fill("#cr-w", "150");
        await page.fill("#cr-h", "100");
        await page.click("#cr-flip");
        await page.click("#cr-right");
        const corner = await page.evaluate(() => {
          const c = document.getElementById("cr-view");
          return [...c.getContext("2d").getImageData(c.width - 9, c.height - 9, 1, 1).data].slice(0, 3);
        });
        check(`${url} turns a flipped picture the right way`, corner[0] > 180 && corner[2] < 90, corner.join(","));
        const at = await page.evaluate(() => ["cr-x", "cr-y", "cr-w", "cr-h"].map((id) => document.getElementById(id).value).join(","));
        check(`${url} keeps the box on the same part after turning`, at === "300,450,100,150", at);
        await page.evaluate(() => document.getElementById("cr-1-1").click());
        await page.fill("#cr-w", "9999");
        await page.press("#cr-w", "Tab");
        check(`${url} a square stays square when a size is typed`, (await page.inputValue("#cr-w")) === "400" && (await page.inputValue("#cr-h")) === "400");
      } else {
        await page.setInputFiles("#pdf-input", [big, broken, small]);
        await page.waitForFunction(() => document.getElementById("pdf-status").classList.contains("is-error"));
        check(`${url} opens the good pictures and names the bad one`, (await page.$$(".file-item")).length === 2 && (await page.innerText("#pdf-status")).includes("broken.jpg"));
        if (url.includes("resize")) {
          check(`${url} shows no errors before anything is typed`, (await page.$$("#pdf-work .field.invalid")).length === 0 && (await page.inputValue("#rs-width")) === "");
          await page.fill("#rs-width", "4999");
        }
        await page.click("#pdf-run");
        check(`${url} nothing can be changed while it works`, await page.evaluate(() => document.getElementById("pdf-work").inert || !document.getElementById("pdf-result").hidden));
        await page.waitForFunction(() => !document.getElementById("pdf-result").hidden || document.getElementById("pdf-status").classList.contains("is-error"), null, { timeout: 60000 });
        check(`${url} handles a photo over 16 million pixels`, /(5,000|4,999) × 3,\d{3} px/.test(await page.innerText("#pdf-result")), (await page.innerText("#pdf-status")).slice(0, 120));
        await page.setViewportSize({ width: 320, height: 844 });
        const overlap = await page.evaluate(() => [...document.querySelectorAll(".result-files li")].some((li) => {
          const text = document.createRange();
          text.selectNodeContents(li.querySelector(".result-file-meta"));
          return text.getBoundingClientRect().right > li.querySelector("a").getBoundingClientRect().left;
        }));
        check(`${url} keeps the details clear of the Download links on a phone`, !overlap);
      }
    }
    for (const phone of [390, 360, 320]) {
      await page.setViewportSize({ width: phone, height: 844 });
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      check(`${url} fits a ${phone}px phone`, width <= phone, `${width}px wide`);
    }
    check(`${url} has no script errors`, errors.length === 0, errors.join(" | "));
    await page.close();
  }

  // Embedded calculators inside another website's page.
  for (const url of embeds) {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`${HOST}/?src=${encodeURIComponent(url)}`);
    await page.waitForTimeout(150);
    const frame = page.frames().find((f) => f.url().startsWith(SITE));
    const loaded = !!frame && !!(await frame.$("#calc-form").catch(() => null));
    check(`${url} loads inside another website`, loaded);
    if (loaded) {
      check(`${url} works inside another website`, await resultsReact(frame));
      const shown = await frame.evaluate(() => [...document.querySelectorAll(".embed-main > *")].filter((e) => getComputedStyle(e).display !== "none").length);
      check(`${url} shows only the calculator`, shown === 1, `${shown} sections shown`);
    }
    check(`${url} has no script errors`, errors.length === 0, errors.join(" | "));
    await page.close();
  }

  // Normal pages must not load inside another website's frame (X-Frame-Options: DENY).
  for (const url of only || part > 1 ? [] : ["/", "/uk/self-employed-tax-calculator/", "/privacy-policy/"]) {
    const page = await context.newPage();
    await page.goto(`${HOST}/?src=${encodeURIComponent(url)}`);
    await page.waitForTimeout(150);
    const frame = page.frames().find((f) => f.url().startsWith(SITE));
    const body = frame ? await frame.evaluate(() => document.body ? document.body.innerText.length : 0).catch(() => 0) : 0;
    check(`${url} can't be framed by another website`, body === 0);
    await page.close();
  }

  await browser.close();
  site.close();
  host.close();
  console.log(`\nBrowser tests: ${normal.length} pages, ${calculators} calculators (${shared} with share links), ${embeds.length} embedded calculators`);
  console.log(`${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
