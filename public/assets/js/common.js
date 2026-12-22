/* ToolNest shared helpers — used by every page. Stores nothing on the visitor's device (LEGAL.md §2). */

(function () {
  "use strict";

  // Each currency is shown the way people in that country expect to read it.
  var CURRENCIES = {
    USD: { locale: "en-US", symbol: "$" },
    GBP: { locale: "en-GB", symbol: "£" },
    CAD: { locale: "en-CA", symbol: "C$" },
    AUD: { locale: "en-AU", symbol: "A$" }
  };

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function formatMoney(amount, currency, decimals) {
    var info = CURRENCIES[currency] || CURRENCIES.USD;
    var digits = typeof decimals === "number" ? decimals : 2;
    if (Math.abs(amount) < 0.5 / Math.pow(10, digits)) amount = 0; // never "-$0.00"
    return new Intl.NumberFormat(info.locale, {
      style: "currency",
      currency: currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    }).format(amount);
  }

  // Whole numbers show no decimals; anything else shows one.
  function formatNumber(value, decimals) {
    var digits = typeof decimals === "number" ? decimals : (value % 1 ? 1 : 0);
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    }).format(value);
  }

  // Guess a sensible default from the URL path or browser language.
  function initialCurrency() {
    var path = (typeof window !== "undefined" && window.location && window.location.pathname) ? window.location.pathname : "";
    if (path.indexOf("/uk/") !== -1) return "GBP";
    if (path.indexOf("/ca/") !== -1) return "CAD";
    if (path.indexOf("/au/") !== -1) return "AUD";
    if (path.indexOf("/us/") !== -1) return "USD";

    var lang = (navigator.language || "").toUpperCase();
    if (lang.indexOf("-GB") !== -1) return "GBP";
    if (lang.indexOf("-CA") !== -1) return "CAD";
    if (lang.indexOf("-AU") !== -1) return "AUD";
    return "USD";
  }

  // What people type or paste around a number: "1,500", "$1,500", "£1 500", "20%".
  function cleanNumber(text) {
    return String(text).replace(/[,\s$£€%]/g, "");
  }

  // Reads a number from an input; returns NaN for blank or non-numeric text.
  function readNumber(input) {
    var raw = cleanNumber(input.value);
    if (raw === "") return NaN;
    return Number(raw);
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  // Soft highlight when a result changes.
  function pulse(el) {
    if (!el || reduceMotion) return;
    el.classList.remove("pulse");
    void el.offsetWidth; // restart the animation
    el.classList.add("pulse");
  }

  /*
   * Share links: "Copy link to these numbers" puts the form's numbers after "#" in the page's
   * address, e.g. /uk/self-employed-tax-calculator/#profit=52000&region=ruk. Browsers never send
   * the part after "#" to any server, so the numbers only go where the visitor pastes or sends the
   * link (LEGAL.md §2). Opening such a link fills the form in.
   * Only number boxes, dates, drop-downs, ticks and options are shared, never typed words (they
   * could hold a name): a form with a word box, a text area or a box without an id gets no button.
   */
  var SHARE_KEY = /^[A-Za-z][A-Za-z0-9_-]{0,39}$/;
  var SHARE_MAX_VALUE = 40;
  var SHARE_MAX_PAIRS = 40;

  // [["profit", "52000"], ["region", "ruk"]] → "profit=52000&region=ruk"
  function encodeShare(pairs) {
    return pairs.map(function (p) {
      return encodeURIComponent(p[0]) + "=" + encodeURIComponent(p[1]);
    }).join("&");
  }

  // "#profit=52000&region=ruk" → [["profit", "52000"], ["region", "ruk"]]; null if it isn't a share link.
  // Odd keys, very long values and anything past 40 pairs are ignored.
  function decodeShare(hash) {
    var text = String(hash || "").replace(/^#/, "");
    if (text.indexOf("=") === -1) return null;
    var pairs = [];
    text.split("&").forEach(function (part) {
      var i = part.indexOf("=");
      if (pairs.length >= SHARE_MAX_PAIRS || i < 1) return;
      var key;
      var value;
      try {
        key = decodeURIComponent(part.slice(0, i));
        value = decodeURIComponent(part.slice(i + 1).replace(/\+/g, " "));
      } catch (e) {
        return;
      }
      if (SHARE_KEY.test(key) && value.length <= SHARE_MAX_VALUE) pairs.push([key, value]);
    });
    return pairs.length ? pairs : null;
  }

  function isNumberBox(el) {
    return el.type === "number" || (el.type === "text" && /^(decimal|numeric)$/.test(el.getAttribute("inputmode") || ""));
  }

  function shareKey(el) {
    return el.type === "radio" ? el.name : el.id;
  }

  // The form's boxes in page order, or null if the form has anything that mustn't go in a link.
  function shareFields(form) {
    var fields = [];
    var ok = true;
    Array.prototype.forEach.call(form.elements, function (el) {
      if (el.tagName === "BUTTON" || el.tagName === "FIELDSET" || el.tagName === "OUTPUT" || /^(button|submit|reset)$/.test(el.type)) return;
      var allowed = isNumberBox(el) || el.type === "date" || el.type === "checkbox" || el.type === "radio" || el.type === "select-one";
      if (!allowed || !SHARE_KEY.test(shareKey(el) || "")) ok = false;
      else fields.push(el);
    });
    return ok && fields.length ? fields : null;
  }

  // Current values of the boxes the visitor can see.
  function sharePairs(fields) {
    var pairs = [];
    fields.forEach(function (el) {
      if (el.closest("[hidden]")) return;
      if (el.type === "radio") {
        if (el.checked) pairs.push([el.name, el.value]);
      } else if (el.type === "checkbox") {
        pairs.push([el.id, el.checked ? "1" : "0"]);
      } else {
        var value = String(el.value);
        if (isNumberBox(el)) value = cleanNumber(value);
        if (value.length <= SHARE_MAX_VALUE) pairs.push([el.id, value]);
      }
    });
    return pairs;
  }

  // Fills the form from a link, in page order, so a drop-down that fills in other boxes (such as a
  // preset) runs first and the link's own numbers then win. Returns false if a value didn't fit.
  function applyShare(fields, pairs) {
    var wanted = {};
    pairs.forEach(function (p) { wanted[p[0]] = p[1]; });
    var allFit = true;
    var used = {};
    fields.forEach(function (el) {
      var key = shareKey(el);
      if (!Object.prototype.hasOwnProperty.call(wanted, key)) return;
      var value = wanted[key];
      if (el.type === "radio") {
        if (el.value !== value) return;
        el.checked = true;
      } else if (el.type === "checkbox") {
        el.checked = value === "1";
      } else if (el.type === "select-one") {
        var known = Array.prototype.some.call(el.options, function (o) { return o.value === value; });
        if (!known) return;
        el.value = value;
      } else {
        el.value = value;
        if (el.value !== value) return; // e.g. a date box given something that isn't a date
      }
      used[key] = true;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    });
    Object.keys(wanted).forEach(function (key) { if (!used[key]) allFit = false; });
    return allFit;
  }

  var LINK_ICON = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>';

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return Promise.reject(new Error("no clipboard"));
  }

  function initShare(form) {
    var fields = shareFields(form);
    var actions = form.querySelector(".form-actions");
    if (!fields || !actions) return;

    // On phones the button opens the phone's own share menu (Messages, WhatsApp, email, copy).
    var phone = !!(navigator.share && window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
    var button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-sm btn-ghost btn-share";
    button.id = "share-link";
    button.innerHTML = LINK_ICON + (phone ? " Share these numbers" : " Copy link to these numbers");
    var status = document.createElement("p");
    status.className = "share-status";
    status.setAttribute("role", "status");
    var privacy = actions.querySelector(".privacy-note");
    if (privacy) {
      actions.insertBefore(button, privacy);
      actions.insertBefore(status, privacy.nextSibling);
    } else {
      actions.appendChild(button);
      actions.appendChild(status);
    }

    function say(html) {
      status.innerHTML = html;
    }

    function showLink(url) {
      say('Copy this link: <input class="share-url" type="text" readonly aria-label="Link to these numbers">');
      var box = status.querySelector("input");
      box.value = url;
      box.focus();
      box.select();
    }

    button.addEventListener("click", function () {
      // Inside a calculator shown on another website (/embed/), link to the full page on our site.
      var canonical = document.body.classList.contains("embed") && document.querySelector('link[rel="canonical"]');
      var page = canonical ? canonical.href : location.origin + location.pathname;
      var url = page + "#" + encodeShare(sharePairs(fields));
      var sent = "Anyone who opens the link sees these numbers. They're in the link itself, not saved by us.";
      if (phone) {
        navigator.share({ title: document.title, url: url }).then(function () {
          say(sent);
        }, function (e) {
          if (!e || e.name !== "AbortError") showLink(url);
        });
        return;
      }
      copyText(url).then(function () {
        say("<strong>Link copied.</strong> " + sent);
      }, function () {
        showLink(url);
      });
    });

    var pairs = decodeShare(location.hash);
    if (!pairs) return;
    function fill() {
      var allFit = applyShare(fields, pairs);
      if (!allFit) say("Some numbers in this link couldn't be filled in, so check the boxes above.");
      // Once the visitor changes something, take the old numbers out of the address bar,
      // so copying the address can't share numbers that no longer match the page.
      function tidy(e) {
        if (!e.isTrusted) return;
        form.removeEventListener("input", tidy);
        form.removeEventListener("change", tidy);
        if (decodeShare(location.hash) && window.history && history.replaceState) {
          history.replaceState(null, "", location.pathname + location.search);
        }
      }
      form.addEventListener("input", tidy);
      form.addEventListener("change", tidy);
    }
    // Wait until the tool's own script has finished setting up (some add listeners after this runs).
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () { setTimeout(fill, 0); });
    } else {
      setTimeout(fill, 0);
    }
  }

  /*
   * Wires up a calculator form.
   *   rules:    { inputId: { min, max } } — numeric inputs to validate
   *   defaults: { elementId: value } — restored by the #reset button
   *   outputs:  [ids] — cleared to "—" when inputs are invalid
   *   check:    optional (values) => { inputId: "message" } for cross-field problems
   *   render:   (values, currency) => void
   *   onInvalid: optional () => void
   *   share:    false to leave out the "Copy link to these numbers" button
   * Inputs inside a hidden .field are skipped.
   */
  function setupCalculator(opts) {
    var form = document.getElementById(opts.form || "calc-form");
    var currencySelect = document.getElementById("currency");
    var mainResult = document.querySelector(".result-main");
    var lastMain = "";
    var flagged = []; // fields marked invalid by opts.check on the last run

    if (currencySelect && !opts.keepCurrency) currencySelect.value = initialCurrency();

    function markField(input, ok, message) {
      var field = input.closest(".field");
      field.classList.toggle("invalid", !ok);
      input.setAttribute("aria-invalid", ok ? "false" : "true");
      var msg = field.querySelector(".error-msg");
      if (msg) {
        if (!msg.dataset.base) msg.dataset.base = msg.textContent;
        msg.textContent = message || msg.dataset.base;
      }
    }

    function readAll() {
      var values = {};
      var valid = true;
      flagged.forEach(function (id) { markField(document.getElementById(id), true); });
      flagged = [];
      Object.keys(opts.rules).forEach(function (id) {
        var input = document.getElementById(id);
        var field = input.closest(".field");
        if (field.hidden) {
          markField(input, true);
          return;
        }
        var rule = opts.rules[id];
        if (rule.optional && String(input.value).trim() === "") {
          markField(input, true);
          values[id] = null;
          return;
        }
        var n = readNumber(input);
        var ok = isFinite(n) && n >= rule.min && n <= rule.max;
        markField(input, ok);
        if (!ok) valid = false;
        values[id] = n;
      });
      if (valid && opts.check) {
        var problems = opts.check(values) || {};
        Object.keys(problems).forEach(function (id) {
          markField(document.getElementById(id), false, problems[id]);
          flagged.push(id);
          valid = false;
        });
      }
      return valid ? values : null;
    }

    function update() {
      var currency = currencySelect ? currencySelect.value : "USD";
      document.querySelectorAll("[data-currency-symbol]").forEach(function (el) {
        el.textContent = CURRENCIES[currency].symbol;
      });

      var values = readAll();
      if (!values) {
        (opts.outputs || []).forEach(function (id) { setText(id, "—"); });
        if (opts.onInvalid) opts.onInvalid();
        lastMain = "";
        return;
      }
      opts.render(values, currency);

      if (mainResult && mainResult.textContent !== lastMain) {
        if (lastMain) pulse(mainResult);
        lastMain = mainResult.textContent;
      }
    }

    var bar = initResultBar(form, mainResult);
    var baseUpdate = update;
    update = function () {
      baseUpdate();
      if (!bar) return;
      // Only the main figure (the first <span>), not the small words after it, so it fits on a phone.
      var text = (mainResult.firstElementChild || mainResult).textContent.replace(/\s+/g, " ").trim();
      bar.value.textContent = text;
      // Some headings change with the form (e.g. "for 2027" when the tax year changes), so copy it each time.
      if (bar.heading) bar.label.textContent = bar.heading.textContent.replace(/\s+/g, " ").trim();
      bar.link.classList.toggle("result-bar-long", text.length > 16); // long values, such as dates, may wrap
    };

    form.addEventListener("input", update);
    form.addEventListener("change", update);
    form.addEventListener("submit", function (e) { e.preventDefault(); });

    var reset = document.getElementById("reset");
    if (reset && opts.defaults) {
      reset.addEventListener("click", function () {
        Object.keys(opts.defaults).forEach(function (id) {
          var el = document.getElementById(id);
          if (el.type === "checkbox") el.checked = opts.defaults[id];
          else el.value = opts.defaults[id];
        });
        if (opts.onReset) opts.onReset();
        update();
      });
    }

    var actions = form.querySelector(".form-actions");
    if (actions && !form.querySelector(".btn-print")) {
      var printBtn = document.createElement("button");
      printBtn.type = "button";
      printBtn.className = "btn btn-sm btn-ghost btn-print";
      printBtn.id = "print-summary";
      printBtn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg> Print summary';
      printBtn.addEventListener("click", function () { window.print(); });
      var privacy = actions.querySelector(".privacy-note");
      if (privacy) actions.insertBefore(printBtn, privacy);
      else actions.appendChild(printBtn);
    }

    update();
    if (opts.share !== false && !form.querySelector(".btn-share")) initShare(form);
    return { update: update };
  }

  // Phones: a small bar pinned to the bottom shows the main result while the form is on
  // screen and the full results panel isn't. Hidden on wider screens by CSS.
  function initResultBar(form, mainResult) {
    var panel = document.querySelector(".calc-results");
    if (!panel || !mainResult || !("IntersectionObserver" in window)) return null;
    if (!panel.id) panel.id = "results";

    var link = document.createElement("a");
    link.className = "result-bar";
    link.href = "#" + panel.id;
    var label = document.createElement("span");
    label.className = "result-bar-label";
    var heading = panel.querySelector("h2");
    label.textContent = heading ? heading.textContent : "Result";
    var value = document.createElement("strong");
    link.appendChild(label);
    link.appendChild(value);
    document.body.appendChild(link);

    var formVisible = false;
    var panelVisible = false;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.target === form) formVisible = e.isIntersecting;
        else panelVisible = e.isIntersecting;
      });
      link.classList.toggle("show", formVisible && !panelVisible);
    }, { threshold: 0 });
    observer.observe(form);
    observer.observe(panel);
    return { link: link, value: value, label: label, heading: heading };
  }

  // Builds table rows from arrays of cells; the row matching `highlight` is marked "yours".
  function tableRows(rows, highlightIndex) {
    return rows.map(function (cells, i) {
      var cls = i === highlightIndex ? ' class="is-yours"' : "";
      return "<tr" + cls + ">" + cells.map(function (c, j) {
        return j === 0 ? "<td>" + c + "</td>" : '<td class="num">' + c + "</td>";
      }).join("") + "</tr>";
    }).join("");
  }

  // Gentle fade-up for content below the fold. Content above the fold is never hidden.
  function initReveal() {
    if (reduceMotion || !("IntersectionObserver" in window)) return;
    var targets = document.querySelectorAll(
      "main .section-head, main .card-grid > li, main .feature, main .country, main .content > h2, main .content > .table-wrap, main .content > .formula, main .content > .faq, main .content > .steps"
    );
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("revealed");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px" });

    var fold = window.innerHeight;
    targets.forEach(function (el) {
      if (el.getBoundingClientRect().top < fold) return;
      var siblings = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.transitionDelay = Math.min(siblings % 3, 2) * 70 + "ms";
      el.classList.add("reveal");
      observer.observe(el);
    });
  }

  // 3D tilt for [data-tilt] elements: the point under the cursor sinks back into the screen.
  // Mouse/trackpad only; skipped for touch screens and reduced-motion users.
  function initTilt() {
    if (reduceMotion || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    var MAX = 10; // degrees

    document.querySelectorAll("[data-tilt]").forEach(function (el) {
      var rect = null;
      var frame = 0;
      var px = 0;
      var py = 0;

      function apply() {
        frame = 0;
        var nx = Math.max(-1, Math.min(1, ((px - rect.left) / rect.width) * 2 - 1));
        var ny = Math.max(-1, Math.min(1, ((py - rect.top) / rect.height) * 2 - 1));
        el.style.setProperty("--ry", (nx * MAX).toFixed(2) + "deg");
        el.style.setProperty("--rx", (-ny * MAX).toFixed(2) + "deg");
        el.style.setProperty("--mx", ((nx + 1) * 50).toFixed(1) + "%");
        el.style.setProperty("--my", ((ny + 1) * 50).toFixed(1) + "%");
      }

      el.addEventListener("pointerenter", function () {
        rect = el.getBoundingClientRect(); // measured flat, so tilting doesn't feed back
        el.classList.add("is-tilting");
      });
      el.addEventListener("pointermove", function (e) {
        if (!rect) rect = el.getBoundingClientRect();
        px = e.clientX;
        py = e.clientY;
        if (!frame) frame = requestAnimationFrame(apply);
      });
      el.addEventListener("pointerleave", function () {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        rect = null;
        el.classList.remove("is-tilting");
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
      });
    });
  }

  window.ToolNest = {
    CURRENCIES: CURRENCIES,
    formatMoney: formatMoney,
    formatNumber: formatNumber,
    initialCurrency: initialCurrency,
    readNumber: readNumber,
    setText: setText,
    setupCalculator: setupCalculator,
    tableRows: tableRows,
    encodeShare: encodeShare,
    decodeShare: decodeShare
  };

  // The header's Calculators and Country menus are <details> elements and work on their own; this also
  // opens them when the mouse moves over them, plays a short closing animation (style.css), and closes
  // them on Escape, on a click outside, and when keyboard focus moves away.
  function initNavMenus() {
    var menus = document.querySelectorAll(".nav-menu");
    if (!menus.length) return;
    var CLOSE_DELAY = 200; // ms the mouse can be outside before the menu closes
    var CLOSE_ANIMATION = 140; // matches menu-out in style.css
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function open(menu) {
      clearTimeout(menu.navTimer);
      menu.classList.remove("is-closing");
      menu.open = true;
      Array.prototype.forEach.call(menus, function (other) {
        if (other !== menu) close(other);
      });
    }

    function close(menu) {
      clearTimeout(menu.navTimer);
      menu.hoverOpened = false;
      if (!menu.open || menu.classList.contains("is-closing")) return;
      if (reduceMotion) {
        menu.open = false;
        return;
      }
      menu.classList.add("is-closing");
      menu.navTimer = setTimeout(function () {
        menu.classList.remove("is-closing");
        menu.open = false;
      }, CLOSE_ANIMATION);
    }

    function closeOutside(target) {
      Array.prototype.forEach.call(menus, function (menu) {
        if (menu.open && !menu.contains(target)) close(menu);
      });
    }

    Array.prototype.forEach.call(menus, function (menu) {
      // Only a real mouse opens on hover; a tap on a phone still works like a click.
      menu.addEventListener("pointerenter", function (e) {
        if (e.pointerType !== "mouse") return;
        if (!menu.open) menu.hoverOpened = true;
        open(menu);
      });
      menu.addEventListener("pointerleave", function (e) {
        if (e.pointerType !== "mouse" || !menu.open) return;
        clearTimeout(menu.navTimer);
        menu.navTimer = setTimeout(function () { close(menu); }, CLOSE_DELAY);
      });
      // Clicking the button toggles the menu (Enter and Space also send a click). A click right after
      // hovering keeps the menu open instead of shutting the menu the mouse just opened.
      menu.querySelector("summary").addEventListener("click", function (e) {
        e.preventDefault();
        if (menu.open && !menu.hoverOpened && !menu.classList.contains("is-closing")) close(menu);
        else open(menu);
        menu.hoverOpened = false;
      });
    });

    document.addEventListener("click", function (e) { closeOutside(e.target); });
    document.addEventListener("focusin", function (e) { closeOutside(e.target); });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      Array.prototype.forEach.call(menus, function (menu) {
        if (!menu.open) return;
        close(menu);
        menu.querySelector("summary").focus();
      });
    });
  }

  // Light/dark switch in the header. theme.js has already set data-theme on <html> from the
  // device's setting; the switch flips it for this page. Nothing is stored (LEGAL.md §2), so the
  // next page follows the device again.
  function initThemeSwitch() {
    var button = document.getElementById("theme-toggle");
    if (!button) return;
    var root = document.documentElement;
    var chosen = false; // pressed on this page?

    function isDark() {
      return root.getAttribute("data-theme") === "dark";
    }

    function show() {
      button.setAttribute("aria-checked", isDark() ? "true" : "false");
      button.title = isDark() ? "Switch to light mode" : "Switch to dark mode";
    }

    button.hidden = false;
    show();
    button.addEventListener("click", function () {
      chosen = true;
      root.setAttribute("data-theme", isDark() ? "light" : "dark");
      show();
    });

    // If the device changes between light and dark (e.g. at sunset), follow it, unless the
    // visitor has used the switch on this page.
    var media = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)");
    if (media && media.addEventListener) {
      media.addEventListener("change", function (e) {
        if (chosen) return;
        root.setAttribute("data-theme", e.matches ? "dark" : "light");
        show();
      });
    }
  }

  // "Add this calculator to your website": copies the embed code (build.py embed_box).
  function initEmbedCopy() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-copy-embed]"), function (button) {
      var box = button.closest(".embed-box");
      var code = box.querySelector(".embed-code");
      var status = box.querySelector(".embed-status");
      button.addEventListener("click", function () {
        copyText(code.value).then(function () {
          status.textContent = "Code copied. Paste it into your page's HTML.";
        }, function () {
          code.focus();
          code.select();
          status.textContent = "Press Ctrl+C (or Cmd+C) to copy the selected code.";
        });
      });
    });
  }

  // Inside a calculator shown on another website: tell that page how tall the calculator is, so
  // its optional resize line (build.py EMBED_RESIZE) can fit the frame. Only a number is sent.
  function initEmbedResize() {
    if (!document.body || !document.body.classList.contains("embed") || window.parent === window) return;
    var last = 0;
    var frame = 0;
    function send() {
      frame = 0;
      var height = Math.ceil(document.body.getBoundingClientRect().height) + 2;
      if (height === last) return;
      last = height;
      window.parent.postMessage({ toolnestHeight: height }, "*");
    }
    function queue() {
      if (!frame) frame = requestAnimationFrame(send);
    }
    if ("ResizeObserver" in window) new ResizeObserver(queue).observe(document.body);
    window.addEventListener("load", queue);
    queue();
  }

  // Formula boxes and tables that are wider than the screen scroll sideways. Keyboard users can
  // only scroll them if they can reach them with Tab, so they become reachable, but only while
  // there is something to scroll (LEGAL.md section 3: the page works with the keyboard only).
  function initScrollFocus() {
    if (!("ResizeObserver" in window)) return;
    function headingBefore(el) {
      for (var e = el; e; e = e.previousElementSibling) if (/^H[1-4]$/.test(e.tagName)) return e.textContent.trim();
      return "";
    }
    function update(el) {
      if (el.scrollWidth > el.clientWidth + 1) {
        if (el.tabIndex === 0) return;
        el.tabIndex = 0;
        el.setAttribute("role", "group");
        el.setAttribute("aria-label", (headingBefore(el) || (el.classList.contains("formula") ? "Formula" : "Table")) + " (scrolls sideways)");
      } else if (el.hasAttribute("tabindex")) {
        ["tabindex", "role", "aria-label"].forEach(function (name) { el.removeAttribute(name); });
      }
    }
    Array.prototype.forEach.call(document.querySelectorAll(".formula, .table-wrap"), function (el) {
      if (el.hasAttribute("tabindex") || el.hasAttribute("role") || el.hasAttribute("aria-label")) return;
      var watch = new ResizeObserver(function () { update(el); });
      watch.observe(el);
      if (el.firstElementChild) watch.observe(el.firstElementChild); // the table inside can grow by itself
    });
  }

  function onReady() {
    initThemeSwitch();
    initScrollFocus();
    var yearEl = document.getElementById("footer-year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();
    initNavMenus();
    initReveal();
    initTilt();
    initEmbedCopy();
    initEmbedResize();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", onReady);
  else onReady();
})();
