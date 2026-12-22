/* Freelance Invoice Generator and Quote Generator — 100% browser-based invoice, quote and PDF
 * maker (LEGAL.md §9). The quote page uses the same script: <div id="invoice-app" data-doc="quote">. */
(function () {
  "use strict";

  var T = window.ToolNest;

  // Whole cents, rounding half up. toPrecision clears floating-point noise first
  // (100.01 × 0.5 is stored as 50.00499…, which should round to 50.01).
  // Refunds round the same way as charges, so a credit cancels its invoice exactly.
  function cents(x) {
    var c = Math.round(Number((Math.abs(x) * 100).toPrecision(12)));
    return x < 0 && c ? -c : c;
  }

  // A line's amount, rounded to the cent exactly as it's shown on the invoice.
  function lineAmount(qty, rate) { return cents((Number(qty) || 0) * (Number(rate) || 0)) / 100; }

  // Each amount is rounded once, and everything after is worked out in whole cents, so the
  // lines add up to the subtotal and subtotal − discount + tax = total, to the cent, on screen and in the PDF.
  function calculate(v) {
    var items = v.items || [];
    var subtotalC = 0;
    for (var i = 0; i < items.length; i++) subtotalC += cents((Number(items[i].qty) || 0) * (Number(items[i].rate) || 0));
    var discountPct = Number(v.discountPct) || 0;
    var taxPct = Number(v.taxPct) || 0;
    var discountC = cents(subtotalC / 100 * (discountPct / 100));
    if (Math.abs(discountC) > Math.abs(subtotalC)) discountC = subtotalC;
    var taxableC = subtotalC - discountC; // below 0 for a refund or credit
    var taxC = cents(taxableC / 100 * (taxPct / 100));
    return {
      subtotal: subtotalC / 100,
      discount: discountC / 100,
      taxable: taxableC / 100,
      tax: taxC / 100,
      total: (taxableC + taxC) / 100
    };
  }

  var CURRENCIES = {
    USD: "$",
    GBP: "£",
    CAD: "C$",
    AUD: "A$"
  };

  // What the tax line is called. Pounds start on VAT and Australian dollars on GST, the names used
  // there; the rest start on plain "Tax", because the right name depends on the state or province.
  var TAX_NAMES = ["Tax", "VAT", "GST", "HST", "Sales tax"];
  function taxNameFor(currency) { return currency === "GBP" ? "VAT" : currency === "AUD" ? "GST" : "Tax"; }
  function cleanTaxName(name) { return TAX_NAMES.indexOf(name) !== -1 ? name : "Tax"; }

  function known(currency) { return Object.prototype.hasOwnProperty.call(CURRENCIES, currency); }

  // "$1,500.00", and "-$20.00" for a credit. Rates can show up to 4 decimals, because $0.125 a word
  // printed as "$0.13" wouldn't match its own total.
  function moneyIn(currency, amount, decimals) {
    var n = Number(amount) || 0;
    var digits = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2, maximumFractionDigits: decimals || 2
    }).format(Math.abs(n));
    return (n < 0 && /[1-9]/.test(digits) ? "-" : "") + (known(currency) ? CURRENCIES[currency] : "$") + digits;
  }

  function qtyText(q) { return String(Math.round((Number(q) || 0) * 1e4) / 1e4); }

  // Dates in words, so nobody mixes up the day and the month: "December 22, 2026" for US and
  // Canadian dollars, "22 December 2026" otherwise.
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function dateWords(iso, currency) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m || !MONTHS[m[2] - 1]) return "";
    var month = MONTHS[m[2] - 1], day = Number(m[3]);
    return currency === "USD" || currency === "CAD" ? month + " " + day + ", " + m[1] : day + " " + month + " " + m[1];
  }

  // Rows worth printing: a row with no description and no amount is left out.
  function filledItems(items) {
    return (items || []).filter(function (it) {
      return String(it.desc || "").trim() !== "" || lineAmount(it.qty, it.rate) !== 0;
    });
  }

  // Turns an opened draft file into a document this page can use, or null if it isn't one of our drafts.
  // A quote's draft opened as an invoice (or the other way round) keeps the people, lines and notes, but
  // not its number or dates.
  function cleanDraft(parsed, blank, kind) {
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.items) || !("clientName" in parsed)) return null;
    var other = (parsed.kind === "quote" || parsed.kind === "invoice") && parsed.kind !== kind;
    var next = {};
    var num = function (v) { v = Number(v); return isFinite(v) ? v : 0; };
    Object.keys(blank).forEach(function (k) {
      var v = parsed[k];
      if (k === "items") {
        next.items = parsed.items.filter(function (it) { return it && typeof it === "object"; }).map(function (it) {
          return { desc: it.desc == null ? "" : String(it.desc), qty: num(it.qty), rate: num(it.rate) };
        });
        if (!next.items.length) next.items = blank.items;
      } else if (k === "discountPct" || k === "taxPct") {
        next[k] = num(v) >= 0 && num(v) <= 100 ? num(v) : 0;
      } else if (k === "currency") {
        next[k] = known(v) ? v : "USD";
      } else if (k === "taxName") {
        next[k] = cleanTaxName(v); // drafts saved before the choice existed said "Tax"
      } else if (k === "invoiceDate" || k === "dueDate") {
        next[k] = !other && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : (other || !(k in parsed) ? blank[k] : "");
      } else if (k === "invoiceNumber" && other) {
        next[k] = "";
      } else {
        next[k] = v == null ? blank[k] : String(v);
      }
    });
    return { doc: next, other: other };
  }

  /*
   * Moving a price from one tool to the next (project pricing → quote → deposit and balance invoices).
   * Only numbers travel, after "#" in the link, which browsers never send to a server (LEGAL.md §2):
   * #price=3680&deposit=50&part=deposit&currency=USD&tax=0&taxname=VAT. Names, addresses and notes never go in it.
   * Returns null if the link doesn't hold a usable price.
   */
  function readHandover(hash) {
    var p = {};
    String(hash || "").replace(/^#/, "").split("&").forEach(function (part) {
      var i = part.indexOf("=");
      if (i < 1) return;
      try { p[decodeURIComponent(part.slice(0, i))] = decodeURIComponent(part.slice(i + 1)); } catch (e) { /* skip */ }
    });
    if (p.price == null || p.price === "") return null;
    var price = Number(p.price);
    if (!isFinite(price) || price <= 0 || price > 1e9) return null;
    var deposit = p.deposit == null || p.deposit === "" ? 0 : Number(p.deposit);
    if (!isFinite(deposit) || deposit < 0 || deposit > 100) deposit = 0;
    var tax = p.tax == null || p.tax === "" ? 0 : Number(p.tax);
    if (!isFinite(tax) || tax < 0 || tax > 100) tax = 0;
    return {
      price: cents(price) / 100,
      deposit: deposit,
      part: p.part === "deposit" || p.part === "balance" ? p.part : "full",
      tax: tax,
      taxName: TAX_NAMES.indexOf(p.taxname) !== -1 ? p.taxname : null,
      currency: known(p.currency) ? p.currency : null
    };
  }

  // The line item and note a handover link fills in. The deposit is rounded to the cent and the
  // balance is what's left, the same way as the project pricing calculator, so they add up to the price.
  function handoverDoc(h, currency) {
    var priceC = cents(h.price);
    var depositC = cents(priceC / 100 * (h.deposit / 100));
    var balanceC = priceC - depositC;
    var m = function (c) { return moneyIn(currency, c / 100); };
    var split = h.deposit > 0 && h.deposit < 100;
    var pct = function (n) { return String(Math.round(n * 100) / 100); };
    var doc = { items: [], notes: "", taxPct: h.tax, deposit: depositC / 100, balance: balanceC / 100 };
    if (h.part === "deposit" && h.deposit > 0) {
      doc.items.push({ desc: "Deposit (" + pct(h.deposit) + "% of the " + m(priceC) + " project price)", qty: 1, rate: depositC / 100 });
      if (balanceC > 0) doc.notes = "The balance of " + m(balanceC) + " is due when the work is finished.";
    } else if (h.part === "balance" && split) {
      doc.items.push({ desc: "Balance (" + pct(100 - h.deposit) + "% of the " + m(priceC) + " project price)", qty: 1, rate: balanceC / 100 });
      doc.notes = "The deposit of " + m(depositC) + " was invoiced separately.";
    } else {
      doc.items.push({ desc: "Project fee", qty: 1, rate: priceC / 100 });
      if (split) doc.notes = pct(h.deposit) + "% deposit (" + m(depositC) + ") before work starts, and the balance (" + m(balanceC) + ") when the work is finished.";
    }
    return doc;
  }

  // Which parts of a document still hold the worked example's details (or its "[your …]" gaps).
  function exampleLeftovers(s, ex) {
    var same = function (k) { return !!s[k] && !!ex[k] && String(s[k]).trim() === String(ex[k]).trim(); };
    var found = [];
    if (same("senderName") || same("senderEmail") || same("senderAddress")) found.push("your name and address");
    if (same("clientName") || same("clientEmail") || same("clientAddress")) found.push("the client's details");
    if (same("invoiceNumber")) found.push("the number");
    var exDescs = (ex.items || []).map(function (it) { return String(it.desc || "").trim(); }).filter(Boolean);
    if ((s.items || []).some(function (it) { return exDescs.indexOf(String(it.desc || "").trim()) !== -1; })) found.push("line items");
    if (same("notes") || /\[your /i.test(s.notes || "")) found.push("payment details and notes");
    return found;
  }

  calculate.exampleLeftovers = exampleLeftovers;
  calculate.moneyIn = moneyIn;
  calculate.taxNameFor = taxNameFor;
  calculate.qtyText = qtyText;
  calculate.dateWords = dateWords;
  calculate.filledItems = filledItems;
  calculate.cleanDraft = cleanDraft;
  calculate.lineAmount = lineAmount;
  calculate.readHandover = readHandover;
  calculate.handoverDoc = handoverDoc;
  // The nearest text the PDF fonts can draw for a letter they don't have: "\u0141ukasz" prints as
  // "Lukasz", like in our letter makers. null if there's nothing close (emoji, other scripts).
  var NEAR = { "\u0141": "L", "\u0142": "l", "\u0110": "D", "\u0111": "d", "\u0131": "i", "\u0126": "H", "\u0127": "h", "\u20b9": "Rs ",
    "\u2212": "-", "\u2010": "-", "\u2011": "-", "\u202f": " ", "\u2009": " ", "\u200b": "", "\u200d": "", "\ufe0f": "" };
  function nearestLatin(ch) {
    if (Object.prototype.hasOwnProperty.call(NEAR, ch)) return NEAR[ch];
    var base = ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return /^[ -~]+$/.test(base) ? base : null;
  }
  calculate.nearestLatin = nearestLatin;

  window.ToolNestCalc = calculate;

  // If running in Node test sandbox without full DOM, exit early.
  var app = document.getElementById("invoice-app");
  if (!app) return;

  // Words that differ between an invoice and a quote (in the PDF and file names).
  var KIND = app.getAttribute("data-doc") === "quote" ? "quote" : "invoice";
  var WORDS = {
    invoice: { title: "INVOICE", docName: "Invoice", number: "INV-001", dueLabel: "Due date: ", party: "BILLED TO:",
               total: "Total Due:", notes: "PAYMENT INSTRUCTIONS & NOTES", draft: "invoice-draft" },
    quote: { title: "QUOTE", docName: "Quote", number: "QUO-001", dueLabel: "Valid until: ", party: "PREPARED FOR:",
             total: "Total:", notes: "TERMS & NOTES", draft: "quote-draft" }
  }[KIND];

  // The worked example. It only appears when the visitor presses "Load example", and the page
  // flags any example detail still left in, so nobody sends a client the example's name or bank details.
  var exampleInvoice = {
    currency: "USD",
    docTitle: "invoice",
    senderName: "Sarah Chen Design",
    senderEmail: "sarah@chencreative.com",
    senderAddress: "Seattle, WA, United States",
    clientName: "Acme Digital Studio",
    clientEmail: "accounts@acmedigital.com",
    clientAddress: "San Francisco, CA",
    invoiceNumber: "INV-2026-001",
    invoiceDate: "2026-09-28",
    dueDate: "2026-10-12",
    items: [
      { desc: "Brand Identity & Logo Suite", qty: 1, rate: 2500 },
      { desc: "Website UI Design (Figma)", qty: 25, rate: 85 },
      { desc: "Design System Guidelines", qty: 1, rate: 750 }
    ],
    discountPct: 5,
    taxPct: 0,
    notes: "Payment is appreciated within 14 days.\nDirect deposit / Wire details:\nBank: [your bank's name]\nAccount: [your account number]\nRouting / SWIFT: [your routing or SWIFT code]"
  };

  var exampleQuote = {
    currency: "GBP",
    senderName: "Oak & Pixel Studio",
    senderEmail: "hello@oakandpixel.example.com",
    senderAddress: "Bristol, United Kingdom",
    clientName: "Harbour Coffee Co.",
    clientEmail: "owner@harbourcoffee.example.com",
    clientAddress: "Bath, United Kingdom",
    invoiceNumber: "QUO-2026-014",
    invoiceDate: "2026-09-30",
    dueDate: "2026-10-30",
    items: [
      { desc: "Website design (5 pages)", qty: 1, rate: 1800 },
      { desc: "Copywriting, per page", qty: 5, rate: 120 },
      { desc: "Online shop set-up", qty: 1, rate: 650 }
    ],
    discountPct: 0,
    taxPct: 20,
    notes: "This quote is valid for 30 days.\n50% deposit to start, balance on launch.\nPrices include two rounds of changes."
  };
  var EXAMPLE = KIND === "quote" ? exampleQuote : exampleInvoice;
  var startCurrency = T && T.initialCurrency ? T.initialCurrency() : "USD";
  if (!CURRENCIES[startCurrency]) startCurrency = "USD";
  EXAMPLE.currency = startCurrency;
  EXAMPLE.taxName = taxNameFor(startCurrency);

  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function todayIso(plusDays) {
    var d = new Date();
    d.setDate(d.getDate() + (plusDays || 0));
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  EXAMPLE.invoiceDate = todayIso();
  EXAMPLE.dueDate = todayIso(KIND === "quote" ? 30 : 14);

  // What the page opens with: nothing but today's date and the visitor's currency.
  function blankDoc() {
    var currency = (state && state.currency) || startCurrency;
    return {
      currency: currency,
      taxName: taxNameFor(currency),
      docTitle: "invoice",
      senderName: "", senderEmail: "", senderAddress: "",
      clientName: "", clientEmail: "", clientAddress: "",
      invoiceNumber: "",
      invoiceDate: todayIso(),
      dueDate: "",
      items: [{ desc: "", qty: 1, rate: 0 }],
      discountPct: 0,
      taxPct: 0,
      notes: ""
    };
  }

  var state = null;
  state = blankDoc();

  var typed = false; // something on the page came from the visitor, so ask before replacing it
  var dirty = false; // typed since the last draft or PDF, so warn before the page closes
  var taxPicked = false; // the visitor (or their draft) chose the tax name, so the currency doesn't change it
  function touched() { typed = true; dirty = true; }
  function replaceDoc(next, keepTaxName) {
    state = next;
    taxPicked = !!keepTaxName;
    typed = false;
    dirty = false;
    populateForm();
    update();
  }

  function getCurrencySymbol() {
    return CURRENCIES[state.currency] || "$";
  }

  // Invoices show "C$" and "A$" so a client can't mistake Canadian or Australian dollars for US dollars.
  function formatMoney(amount) {
    return moneyIn(state.currency, amount);
  }
  function formatRate(rate) {
    return moneyIn(state.currency, rate, 4);
  }

  // Reads a typed number the way every calculator does ("1,500" and "$1,500" are both 1500). Text that
  // isn't a number counts as 0, and the box is marked so the visitor can see why.
  function numberIn(input) {
    var n = window.ToolNest.readNumber(input);
    var ok = isFinite(n);
    input.setAttribute("aria-invalid", ok || input.value.trim() === "" ? "false" : "true");
    return ok ? n : 0;
  }

  // A percentage has to be from 0 to 100; anything else is marked and counts as 0.
  function percentIn(input) {
    var n = numberIn(input);
    if (n >= 0 && n <= 100) return n;
    input.setAttribute("aria-invalid", "true");
    return 0;
  }
  var BAD_BOX = '#inv-discount[aria-invalid="true"], #inv-tax[aria-invalid="true"], .inv-item-row [aria-invalid="true"]';

  function readFromForm() {
    state.currency = document.getElementById("inv-currency").value;
    var titleBox = document.getElementById("inv-title");
    state.docTitle = titleBox && titleBox.value === "tax" ? "tax" : "invoice";
    state.senderName = document.getElementById("inv-from-name").value;
    state.senderEmail = document.getElementById("inv-from-email").value;
    state.senderAddress = document.getElementById("inv-from-address").value;
    state.clientName = document.getElementById("inv-to-name").value;
    state.clientEmail = document.getElementById("inv-to-email").value;
    state.clientAddress = document.getElementById("inv-to-address").value;
    state.invoiceNumber = document.getElementById("inv-number").value;
    state.invoiceDate = document.getElementById("inv-date").value;
    state.dueDate = document.getElementById("inv-due").value;
    state.discountPct = percentIn(document.getElementById("inv-discount"));
    state.taxPct = percentIn(document.getElementById("inv-tax"));
    state.taxName = cleanTaxName(document.getElementById("inv-tax-name").value);
    state.notes = document.getElementById("inv-notes").value;

    var rows = document.querySelectorAll(".inv-item-row");
    var items = [];
    rows.forEach(function (row) {
      var desc = row.querySelector(".item-desc").value;
      var qty = numberIn(row.querySelector(".item-qty"));
      var rate = numberIn(row.querySelector(".item-rate"));
      items.push({ desc: desc, qty: qty, rate: rate });
    });
    state.items = items;
  }

  function populateForm() {
    document.getElementById("inv-currency").value = state.currency;
    var titleBox = document.getElementById("inv-title");
    if (titleBox) titleBox.value = state.docTitle === "tax" ? "tax" : "invoice";
    document.getElementById("inv-from-name").value = state.senderName || "";
    document.getElementById("inv-from-email").value = state.senderEmail || "";
    document.getElementById("inv-from-address").value = state.senderAddress || "";
    document.getElementById("inv-to-name").value = state.clientName || "";
    document.getElementById("inv-to-email").value = state.clientEmail || "";
    document.getElementById("inv-to-address").value = state.clientAddress || "";
    document.getElementById("inv-number").value = state.invoiceNumber || "";
    document.getElementById("inv-date").value = state.invoiceDate || "";
    document.getElementById("inv-due").value = state.dueDate || "";
    document.getElementById("inv-discount").value = state.discountPct || 0;
    document.getElementById("inv-tax").value = state.taxPct || 0;
    document.getElementById("inv-tax-name").value = cleanTaxName(state.taxName);
    document.getElementById("inv-notes").value = state.notes || "";

    var tbody = document.getElementById("inv-items-body");
    tbody.innerHTML = "";
    (state.items || []).forEach(function (item) {
      addItemRow(item.desc, item.qty, item.rate);
    });
  }

  function addItemRow(desc, qty, rate) {
    var tbody = document.getElementById("inv-items-body");
    var tr = document.createElement("tr");
    tr.className = "inv-item-row";
    tr.innerHTML = [
      '<td><input type="text" class="item-desc" aria-label="Description" placeholder="Work description" autocomplete="off"></td>',
      '<td><input type="text" inputmode="decimal" class="item-qty num" aria-label="Quantity or hours" placeholder="1" autocomplete="off"></td>',
      '<td><input type="text" inputmode="decimal" class="item-rate num" aria-label="Rate" placeholder="0.00" autocomplete="off"></td>',
      '<td class="item-total num"></td>',
      '<td><button type="button" class="btn-del-item" aria-label="Remove item" title="Remove">&times;</button></td>'
    ].join("");

    tr.querySelector(".item-desc").value = desc || "";
    tr.querySelector(".item-qty").value = qty != null ? qty : 1;
    tr.querySelector(".item-rate").value = rate != null ? rate : 0;
    tr.querySelector(".item-total").textContent = formatMoney(lineAmount(qty, rate));
    tbody.appendChild(tr);

    tr.querySelectorAll("input").forEach(function (inp) {
      inp.addEventListener("input", function () {
        var q = numberIn(tr.querySelector(".item-qty"));
        var r = numberIn(tr.querySelector(".item-rate"));
        tr.querySelector(".item-total").textContent = formatMoney(lineAmount(q, r));
        update();
      });
    });

    tr.querySelector(".btn-del-item").addEventListener("click", function () {
      var next = tr.nextElementSibling || tr.previousElementSibling;
      tr.remove();
      if (!next) { // the only row: leave an empty one to type in
        addItemRow("", 1, 0);
        next = tbody.lastElementChild;
      }
      next.querySelector(".item-desc").focus();
      touched();
      update();
    });
  }

  // "Tax invoice" is the wording Australia's GST rules ask for; quotes always say "QUOTE".
  function titleText() {
    return KIND === "invoice" && state.docTitle === "tax" ? "TAX INVOICE" : WORDS.title;
  }

  function update() {
    readFromForm();
    var r = calculate(state);

    var prevTitle = document.getElementById("prev-title");
    if (prevTitle) prevTitle.textContent = titleText();

    // Update symbols in form
    document.querySelectorAll(".inv-cur-sym").forEach(function (el) {
      el.textContent = getCurrencySymbol();
    });

    // Update preview
    document.getElementById("prev-sender-name").textContent = state.senderName || "Your Name / Business";
    document.getElementById("prev-sender-email").textContent = state.senderEmail || "";
    document.getElementById("prev-sender-address").textContent = state.senderAddress || "";

    document.getElementById("prev-client-name").textContent = state.clientName || "Client Name / Business";
    document.getElementById("prev-client-email").textContent = state.clientEmail || "";
    document.getElementById("prev-client-address").textContent = state.clientAddress || "";

    document.getElementById("prev-inv-num").textContent = state.invoiceNumber || "No number yet";
    document.getElementById("prev-inv-date").textContent = dateWords(state.invoiceDate, state.currency) || "—";
    document.getElementById("prev-inv-due").textContent = dateWords(state.dueDate, state.currency) || "—";

    var prevItems = document.getElementById("prev-items-list");
    prevItems.innerHTML = "";
    var shown = filledItems(state.items);
    (shown.length ? shown : state.items.slice(0, 1)).forEach(function (it) {
      var row = document.createElement("tr");
      var q = Number(it.qty) || 0;
      var rate = Number(it.rate) || 0;
      // textContent, not innerHTML, so typed text (or an opened draft) can never add HTML to the page.
      [it.desc || "Item", qtyText(q), formatRate(rate), formatMoney(lineAmount(q, rate))].forEach(function (val, k) {
        var td = document.createElement("td");
        if (k > 0) td.className = "num";
        td.textContent = val;
        row.appendChild(td);
      });
      prevItems.appendChild(row);
    });

    document.getElementById("prev-subtotal").textContent = formatMoney(r.subtotal);

    var discRow = document.getElementById("prev-discount-row");
    if (r.discount !== 0) {
      discRow.style.display = "";
      document.getElementById("prev-discount").textContent = formatMoney(-r.discount);
      document.getElementById("prev-discount-label").textContent = "Discount (" + state.discountPct + "%)";
    } else {
      discRow.style.display = "none";
    }

    var taxRow = document.getElementById("prev-tax-row");
    if (r.tax !== 0) {
      taxRow.style.display = "";
      document.getElementById("prev-tax").textContent = formatMoney(r.tax);
      document.getElementById("prev-tax-label").textContent = state.taxName + " (" + state.taxPct + "%)";
    } else {
      taxRow.style.display = "none";
    }

    document.getElementById("prev-total").textContent = formatMoney(r.total);

    var prevNotes = document.getElementById("prev-notes");
    if (state.notes && state.notes.trim()) {
      prevNotes.textContent = state.notes;
      document.getElementById("prev-notes-box").style.display = "";
    } else {
      document.getElementById("prev-notes-box").style.display = "none";
    }

    document.getElementById("inv-check").hidden = !document.querySelector(BAD_BOX);

    // Flag example details left in, on the preview itself.
    var flag = document.getElementById("prev-example-flag");
    if (flag) {
      var left = exampleLeftovers(state, EXAMPLE);
      flag.hidden = !left.length;
      if (left.length) flag.textContent = "Example details still here: " + left.join(", ") + ". Replace them before you send this.";
    }

    // Quote page: links that start the deposit and balance invoices from this quote (numbers only).
    var toInvoice = document.getElementById("quote-to-invoice");
    if (toInvoice) {
      var depBox = document.getElementById("quote-deposit");
      var dep = window.ToolNest.readNumber(depBox);
      var depOk = depBox.value.trim() !== "" && isFinite(dep) && dep >= 0 && dep <= 100;
      depBox.setAttribute("aria-invalid", depOk ? "false" : "true");
      var base = toInvoice.getAttribute("data-invoice-url");
      var link = function (part) {
        return base + "#price=" + r.taxable + "&deposit=" + (depOk ? dep : 0) + "&part=" + part +
          "&currency=" + encodeURIComponent(state.currency) + "&tax=" + (Number(state.taxPct) || 0) +
          "&taxname=" + encodeURIComponent(state.taxName);
      };
      var depLink = document.getElementById("quote-deposit-invoice");
      var balLink = document.getElementById("quote-balance-invoice");
      var usable = r.taxable > 0 && depOk;
      depLink.hidden = !usable || dep === 0 || dep === 100;
      balLink.hidden = !usable;
      depLink.href = link("deposit");
      balLink.href = dep > 0 && dep < 100 ? link("balance") : link("full");
      balLink.textContent = dep > 0 && dep < 100 ? "Invoice the balance" : "Invoice the full amount";
      document.getElementById("quote-invoice-note").hidden = usable;
    }
  }

  // Shown before the PDF is made: who it's for, the dates and the money, in one place.
  function checkBeforeDownload() {
    var r = calculate(state);
    var lines = ["Check before you download:", ""];
    lines.push("Number: " + (String(state.invoiceNumber || "").trim() || "none yet"));
    lines.push("From: " + (String(state.senderName || "").trim() || "your name isn't filled in"));
    lines.push((KIND === "quote" ? "For: " : "To: ") + (String(state.clientName || "").trim() || "no client name yet"));
    lines.push((KIND === "quote" ? "Quote date: " : "Invoice date: ") + (dateWords(state.invoiceDate, state.currency) || "none"));
    lines.push((KIND === "quote" ? "Valid until: " : "Due date: ") + (dateWords(state.dueDate, state.currency) || "none set"));
    lines.push("Discount: " + (Number(state.discountPct) || 0) + "%" + (r.discount !== 0 ? " (" + formatMoney(-r.discount) + ")" : ""));
    lines.push(state.taxName + ": " + (Number(state.taxPct) || 0) + "%" + (r.tax !== 0 ? " (" + formatMoney(r.tax) + ")" : ""));
    lines.push((KIND === "quote" ? "Total: " : "Total due: ") + formatMoney(r.total));
    var left = exampleLeftovers(state, EXAMPLE);
    if (left.length) lines.push("", "Example details still here: " + left.join(", ") + ".");
    if (document.querySelector(BAD_BOX)) lines.push("", document.getElementById("inv-check").textContent);
    if (state.dueDate && state.invoiceDate && state.dueDate < state.invoiceDate) {
      lines.push("", KIND === "quote" ? "The valid until date is before the quote date." : "The due date is before the invoice date.");
    }
    if (!filledItems(state.items).length) lines.push("", "There are no line items yet.");
    lines.push("", "Press OK to download the PDF, or Cancel to go back and change it.");
    return window.confirm(lines.join("\n"));
  }

  // --- PDF Export with pdf-lib ---
  var A4 = [595.28, 841.89]; // A4 in points (width x height)

  async function downloadPdf() {
    readFromForm();
    if (!checkBeforeDownload()) return;
    var btn = document.getElementById("btn-download-pdf");
    var origText = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = "Generating PDF...";

    try {
      if (!window.PDFLib) {
        alert("PDF library is loading. Please try again in a few moments.");
        return;
      }
      readFromForm();
      var PDFDocument = window.PDFLib.PDFDocument;
      var StandardFonts = window.PDFLib.StandardFonts;
      var rgb = window.PDFLib.rgb;

      var pdfDoc = await PDFDocument.create();
      pdfDoc.setTitle((WORDS.docName + " " + (state.invoiceNumber || "")).trim());
      var page = pdfDoc.addPage(A4);
      var font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      var fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

      var navy = rgb(0.04, 0.11, 0.20);
      var subtle = rgb(0.39, 0.45, 0.55);
      var textDark = rgb(0.06, 0.09, 0.16);
      var borderGray = rgb(0.88, 0.91, 0.94);
      var bgLight = rgb(0.96, 0.97, 0.98);

      var margin = 45;
      var width = A4[0] - margin * 2;
      var right = margin + width;
      var top = 800;
      var bottom = 50;
      var y = top;

      // The built-in PDF fonts only cover Western European letters. Anything else
      // (for example emoji or non-Latin scripts) is swapped for "?" and the visitor is told.
      var replaced = false;
      var okChar = {};
      function safe(str) {
        return Array.from(String(str == null ? "" : str).replace(/\t/g, " ")).map(function (ch) {
          if (ch === "\n") return ch;
          if (!(ch in okChar)) {
            try { font.encodeText(ch); fontBold.encodeText(ch); okChar[ch] = true; } catch (e) { okChar[ch] = false; }
          }
          if (okChar[ch]) return ch;
          var near = nearestLatin(ch);
          if (near !== null) return near;
          replaced = true;
          return "?";
        }).join("");
      }

      // Split text into lines that fit maxWidth; very long words are broken up.
      function wrap(str, f, size, maxWidth) {
        var lines = [];
        safe(str).split("\n").forEach(function (para) {
          var line = "";
          para.split(" ").forEach(function (word) {
            var test = line ? line + " " + word : word;
            if (f.widthOfTextAtSize(test, size) <= maxWidth) { line = test; return; }
            if (line) lines.push(line);
            line = word;
            while (line.length > 1 && f.widthOfTextAtSize(line, size) > maxWidth) {
              var cut = line.length - 1;
              while (cut > 1 && f.widthOfTextAtSize(line.slice(0, cut), size) > maxWidth) cut--;
              lines.push(line.slice(0, cut));
              line = line.slice(cut);
            }
          });
          lines.push(line);
        });
        return lines;
      }

      function text(str, x, size, f, color) {
        page.drawText(safe(str), { x: x, y: y, size: size, font: f, color: color });
      }
      function textRight(str, xRight, size, f, color) {
        str = safe(str);
        page.drawText(str, { x: xRight - f.widthOfTextAtSize(str, size), y: y, size: size, font: f, color: color });
      }
      function newPage() {
        page = pdfDoc.addPage(A4);
        y = top;
      }
      // Start a new page when the next block would not fit.
      function room(needed) {
        if (y - needed < bottom) newPage();
      }

      // Header
      y -= 20;
      text(titleText(), margin, 24, fontBold, navy);
      var issued = dateWords(state.invoiceDate, state.currency);
      var due = dateWords(state.dueDate, state.currency);
      if (issued) textRight("Date: " + issued, right, 10, font, textDark);
      y -= 16;
      if (due) textRight(WORDS.dueLabel + due, right, 10, fontBold, navy);
      wrap(state.invoiceNumber, font, 11, 310).forEach(function (ln, k) {
        if (k) y -= 13;
        text(ln, margin, 11, font, subtle);
      });
      y -= 34;
      page.drawLine({ start: { x: margin, y: y }, end: { x: right, y: y }, thickness: 1, color: borderGray });
      y -= 25;

      // From and Billed to, side by side
      var colW = 240;
      var toX = margin + 260;
      text("FROM:", margin, 9, fontBold, subtle);
      text(WORDS.party, toX, 9, fontBold, subtle);
      y -= 16;
      var fromLines = wrap(state.senderName, fontBold, 12, colW);
      var toLines = wrap(state.clientName, fontBold, 12, colW);
      var fromSmall = wrap([state.senderEmail, state.senderAddress].filter(Boolean).join("\n"), font, 10, colW);
      var toSmall = wrap([state.clientEmail, state.clientAddress].filter(Boolean).join("\n"), font, 10, colW);
      var i;
      for (i = 0; i < Math.max(fromLines.length, toLines.length); i++) {
        if (fromLines[i]) text(fromLines[i], margin, 12, fontBold, textDark);
        if (toLines[i]) text(toLines[i], toX, 12, fontBold, textDark);
        y -= 15;
      }
      for (i = 0; i < Math.max(fromSmall.length, toSmall.length); i++) {
        if (fromSmall[i]) text(fromSmall[i], margin, 10, font, subtle);
        if (toSmall[i]) text(toSmall[i], toX, 10, font, subtle);
        y -= 13;
      }
      y -= 22;

      // Line items table: the description wraps, the numbers are right-aligned.
      var descW = 250;
      var qtyRight = margin + 320;
      var rateRight = margin + 410;
      var amountRight = right - 10;
      function tableHeader() {
        page.drawRectangle({ x: margin, y: y - 7, width: width, height: 24, color: bgLight });
        text("Description", margin + 10, 10, fontBold, navy);
        textRight("Qty", qtyRight, 10, fontBold, navy);
        textRight("Rate", rateRight, 10, fontBold, navy);
        textRight("Amount", amountRight, 10, fontBold, navy);
        y -= 24;
      }
      tableHeader();

      filledItems(state.items).forEach(function (it) {
        var q = Number(it.qty) || 0;
        var r = Number(it.rate) || 0;
        var lines = wrap(it.desc || "Item", font, 9.5, descW);
        var needed = lines.length * 12 + 12;
        // Keep a row on one page, unless it's longer than a page: then it runs on to the next.
        if (y - (needed <= top - 24 - bottom ? needed : 24) < bottom) {
          newPage();
          tableHeader();
        }
        textRight(qtyText(q), qtyRight, 9.5, font, textDark);
        textRight(formatRate(r), rateRight, 9.5, font, textDark);
        textRight(formatMoney(lineAmount(q, r)), amountRight, 9.5, font, textDark);
        lines.forEach(function (ln, k) {
          text(ln, margin + 10, 9.5, font, textDark);
          if (k === lines.length - 1) return;
          y -= 12;
          if (y < bottom) {
            newPage();
            tableHeader();
          }
        });
        y -= 8;
        page.drawLine({ start: { x: margin, y: y }, end: { x: right, y: y }, thickness: 0.5, color: borderGray });
        y -= 14;
      });

      // Totals, right-aligned
      var calcRes = calculate(state);
      room(90);
      y -= 6;
      var totX = margin + 300;
      text("Subtotal:", totX, 10, font, subtle);
      textRight(formatMoney(calcRes.subtotal), amountRight, 10, font, textDark);
      y -= 16;
      if (calcRes.discount !== 0) {
        text("Discount (" + state.discountPct + "%):", totX, 10, font, subtle);
        textRight(formatMoney(-calcRes.discount), amountRight, 10, font, textDark);
        y -= 16;
      }
      if (calcRes.tax !== 0) {
        text(state.taxName + " (" + state.taxPct + "%):", totX, 10, font, subtle);
        textRight(formatMoney(calcRes.tax), amountRight, 10, font, textDark);
        y -= 16;
      }
      page.drawLine({ start: { x: totX, y: y + 4 }, end: { x: right, y: y + 4 }, thickness: 1, color: borderGray });
      y -= 12;
      text(WORDS.total, totX, 12, fontBold, navy);
      textRight(formatMoney(calcRes.total), amountRight, 13, fontBold, navy);
      y -= 35;

      // Payment instructions and notes (wrapped, continuing on a new page if needed)
      if (state.notes && state.notes.trim()) {
        room(40);
        text(WORDS.notes, margin, 9, fontBold, subtle);
        y -= 14;
        wrap(state.notes, font, 9, width).forEach(function (ln) {
          room(12);
          text(ln, margin, 9, font, textDark);
          y -= 12;
        });
      }

      // More than one page: say which invoice each page belongs to.
      var pages = pdfDoc.getPages();
      if (pages.length > 1) pages.forEach(function (p, n) {
        page = p;
        y = 26;
        textRight(WORDS.docName + " " + String(state.invoiceNumber || "").slice(0, 60) + "  |  Page " + (n + 1) + " of " + pages.length, right, 8, font, subtle);
      });

      var pdfBytes = await pdfDoc.save();
      var blob = new Blob([pdfBytes], { type: "application/pdf" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = fileName(WORDS.docName) + ".pdf";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      dirty = false;
      if (replaced) {
        alert("Your PDF is ready. Some characters (such as emoji or non-Latin letters) can't be shown in the PDF font, so they appear as \"?\". Please check the PDF before you send it.");
      }
    } catch (err) {
      console.error(err);
      alert("Error generating PDF: " + err.message);
    } finally {
      btn.disabled = false;
      btn.innerHTML = origText;
    }
  }

  // --- Draft Save and Open (Local file only, LEGAL.md §9) ---
  function fileName(fallback) {
    return String(state.invoiceNumber || "").replace(/[\\/:*?"<>|]+/g, "-").replace(/^[\s.]+|[\s.]+$/g, "") || fallback;
  }

  function saveDraft() {
    readFromForm();
    var data = JSON.stringify(Object.assign({ kind: KIND }, state), null, 2);
    var blob = new Blob([data], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = fileName(WORDS.draft) + ".json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    dirty = false;
  }

  function openDraft(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (e) {
      var parsed = null;
      try { parsed = JSON.parse(e.target.result); } catch (err) { /* not a draft: told below */ }
      var opened = cleanDraft(parsed, blankDoc(), KIND);
      if (!opened) {
        alert("This file isn't an invoice or quote draft saved from ToolNest, so nothing was changed.");
        return;
      }
      if (typed && !window.confirm("Open this draft? It replaces what's on the page now.")) return;
      replaceDoc(opened.doc, true);
      var note = document.getElementById("handover-note");
      note.hidden = !opened.other;
      if (opened.other) {
        note.textContent = KIND === "invoice"
          ? "Opened from your quote. Add an invoice number and a due date, and check the notes before you send it."
          : "Opened from your invoice. Add a quote number and a valid until date, and check the notes before you send it.";
      }
    };
    reader.readAsText(file);
  }

  // Bind Events
  document.getElementById("btn-add-item").addEventListener("click", function () {
    addItemRow("", 1, 0);
    update();
    document.getElementById("inv-items-body").lastElementChild.querySelector(".item-desc").focus();
  });

  app.addEventListener("input", function (e) { if (e.target.type !== "file") touched(); });
  window.addEventListener("beforeunload", function (e) {
    if (!dirty) return;
    e.preventDefault();
    e.returnValue = "";
  });
  // Browsers can put typed text back after Back or Reload, so read the form again.
  window.addEventListener("pageshow", function () { setTimeout(update, 0); });

  // Runs before the update below, which reads the form.
  document.getElementById("inv-tax-name").addEventListener("change", function () { taxPicked = true; });
  document.getElementById("inv-currency").addEventListener("change", function () {
    if (!taxPicked) document.getElementById("inv-tax-name").value = taxNameFor(this.value);
  });
  document.querySelectorAll("#inv-currency, #inv-title, #inv-from-name, #inv-from-email, #inv-from-address, #inv-to-name, #inv-to-email, #inv-to-address, #inv-number, #inv-date, #inv-due, #inv-discount, #inv-tax, #inv-tax-name, #inv-notes").forEach(function (inp) {
    inp.addEventListener("input", update);
    inp.addEventListener("change", update);
  });

  document.getElementById("btn-download-pdf").addEventListener("click", downloadPdf);
  document.getElementById("btn-save-draft").addEventListener("click", saveDraft);
  document.getElementById("btn-load-example").addEventListener("click", function () {
    if (typed && !window.confirm("Load the example? It replaces what you've typed.")) return;
    var example = JSON.parse(JSON.stringify(EXAMPLE));
    example.currency = state.currency;
    example.taxName = taxNameFor(state.currency);
    replaceDoc(example);
  });
  document.getElementById("btn-clear").addEventListener("click", function () {
    if (!window.confirm("Clear everything and start a blank " + WORDS.docName.toLowerCase() + "?")) return;
    replaceDoc(blankDoc());
  });
  var depositBox = document.getElementById("quote-deposit");
  if (depositBox) depositBox.addEventListener("input", update);

  var fileInput = document.getElementById("inv-file-draft");
  fileInput.addEventListener("change", function (e) {
    if (e.target.files && e.target.files[0]) {
      openDraft(e.target.files[0]);
      e.target.value = ""; // so the same file can be opened again
    }
  });

  // Initial load: blank, or filled from a price passed on by another of our tools.
  var handover = readHandover(window.location.hash);
  if (handover) {
    if (handover.currency) state.currency = handover.currency;
    state.taxName = handover.taxName || taxNameFor(state.currency);
    taxPicked = !!handover.taxName;
    var filled = handoverDoc(handover, state.currency);
    state.items = filled.items;
    state.notes = filled.notes;
    state.taxPct = filled.taxPct;
    if (depositBox && handover.deposit > 0) depositBox.value = String(handover.deposit);
    // The numbers are in the form now, so take them out of the address bar.
    if (window.history && history.replaceState) history.replaceState(null, "", location.pathname + location.search);
    var arrived = document.getElementById("handover-note");
    if (arrived) arrived.hidden = false;
    typed = true;
  }
  populateForm();
  update();
})();
