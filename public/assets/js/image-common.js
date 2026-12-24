/* ToolNest image helpers, shared by the /image/ tools (resize, compress, convert, crop).
 *
 * Pictures are opened, changed and saved by the visitor's own browser, using a <canvas>.
 * Nothing is uploaded and nothing is stored on the device (LEGAL.md §2 and §9). The drop zone,
 * status line, results panel and ZIP file come from pdf-common.js, which must load first.
 *
 * The site's Content-Security-Policy allows pictures only from our own domain and data: URLs,
 * so previews are drawn on canvases rather than shown from blob: URLs.
 */

(function () {
  "use strict";

  var P = window.ToolNestPDF;

  // Every browser can draw this many pixels. Most can draw far more, so bigger pictures are tried
  // first (see roomFor): phones now take photos of 24, 48 and 50 million pixels.
  var MAX_PIXELS = 16000000;
  var MOST_PIXELS = 65000000; // a 64-megapixel photo; needs about 260 MB of memory
  var LOW_MEMORY_PIXELS = 26000000; // for devices with 4 GB of memory or less
  var MAX_SIDE = 32767;
  var MAX_SIDE_WEBP = 16383; // the WebP format can't be longer than this

  var TYPES = {
    "image/jpeg": { ext: "jpg", name: "JPG" },
    "image/png": { ext: "png", name: "PNG" },
    "image/webp": { ext: "webp", name: "WebP" }
  };

  // ---------------------------------------------------------------- Pure helpers (tested)

  /*
   * The new size of a w × h picture.
   *   { mode: "percent", percent }                    → both sides × percent ÷ 100
   *   { mode: "pixels", width, height, keepRatio }    → width and/or height (either may be empty)
   * With keepRatio and both sides given, the picture fits inside width × height without
   * stretching. Without keepRatio, an empty side stays as it was. Sides are rounded to whole
   * pixels and never go below 1. Returns { width, height } or null if nothing was asked for.
   */
  function fitSize(w, h, o) {
    var nw;
    var nh;
    if (o.mode === "percent") {
      if (!(o.percent > 0)) return null;
      nw = w * o.percent / 100;
      nh = h * o.percent / 100;
    } else {
      var tw = o.width > 0 ? o.width : 0;
      var th = o.height > 0 ? o.height : 0;
      if (!tw && !th) return null;
      if (o.keepRatio && tw && th) {
        // Use one typed side exactly, and round only the other. (Scaling both by the smaller
        // fraction turned a typed 333 × 221 into 332 × 221.)
        var byWidth = { width: tw, height: Math.max(1, Math.round(h * tw / w)) };
        var byHeight = { width: Math.max(1, Math.round(w * th / h)), height: th };
        if (byWidth.height > th) return byHeight;
        if (byHeight.width > tw) return byWidth;
        return byWidth.height >= byHeight.height && byWidth.width >= byHeight.width ? byWidth : byHeight;
      }
      if (o.keepRatio) {
        var scale = tw ? tw / w : th / h;
        nw = w * scale;
        nh = h * scale;
      } else {
        nw = tw || w;
        nh = th || h;
      }
    }
    return { width: Math.max(1, Math.round(nw)), height: Math.max(1, Math.round(nh)) };
  }

  /*
   * Sizes to draw through when shrinking a lot. Halving at each step, then one last step to the
   * exact size, gives a smoother result than one big jump. Returns [{ width, height }, ...],
   * always ending with the target.
   */
  function downscaleSteps(sw, sh, tw, th) {
    var steps = [];
    var w = sw;
    var h = sh;
    while (w / 2 >= tw && h / 2 >= th && w / 2 >= 1 && h / 2 >= 1 && (w > tw * 2 || h > th * 2)) {
      w = Math.round(w / 2);
      h = Math.round(h / 2);
      steps.push({ width: w, height: h });
    }
    if (!steps.length || steps[steps.length - 1].width !== tw || steps[steps.length - 1].height !== th) {
      steps.push({ width: tw, height: th });
    }
    return steps;
  }

  /*
   * The file type to save as. choice: "same" | "jpg" | "png" | "webp". "same" keeps JPG, PNG and
   * WebP; GIF, BMP, SVG and icons (sharp-edged graphics) become PNG; anything else (such as HEIC
   * or AVIF photos) becomes JPG, because browsers can't save in those formats. A see-through
   * picture never becomes JPG by "same", because that would fill its see-through parts.
   */
  function outputType(inputType, choice, transparent) {
    if (choice === "jpg") return "image/jpeg";
    if (choice === "png") return "image/png";
    if (choice === "webp") return "image/webp";
    var t = String(inputType || "").toLowerCase();
    if (t === "image/jpg" || t === "image/pjpeg") t = "image/jpeg";
    if (TYPES[t]) return t;
    if (transparent || /gif|bmp|svg|icon/.test(t)) return "image/png";
    return "image/jpeg";
  }

  // outputType for an opened picture in this browser. Safari can't save WebP, and would quietly
  // save a photo as a huge PNG, so there a WebP photo becomes a JPG.
  function saveType(item, choice) {
    var type = outputType(item.type, choice, item.transparent);
    if (type === "image/webp" && !canSave(type)) return item.transparent ? "image/png" : "image/jpeg";
    return type;
  }

  /*
   * What a file really is, from its first bytes, because names lie: websites often save a WebP
   * picture as "photo.jpg". Returns { type, moving, cut }.
   *   type:   "image/jpeg", "image/heic", ... or "" if we don't know it
   *   moving: an animated GIF, PNG or WebP (only the first frame can be saved)
   *   cut:    a JPG whose end is missing, so part of the picture will be blank
   */
  function inspect(bytes) {
    function text(at, n) {
      var s = "";
      for (var i = at; i < at + n && i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
      return s;
    }
    var out = { type: "", moving: false, cut: false };
    var brand = text(4, 4) === "ftyp" ? text(8, 4) + text(16, 24) : "";
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      out.type = "image/jpeg";
      out.cut = isCutShort(bytes);
    } else if (text(1, 3) === "PNG" && bytes[0] === 0x89) {
      out.type = "image/png";
      out.moving = pngMoves(bytes);
    } else if (text(0, 4) === "GIF8") {
      out.type = "image/gif";
      out.moving = gifMoves(bytes);
    } else if (text(0, 4) === "RIFF" && text(8, 4) === "WEBP") {
      out.type = "image/webp";
      out.moving = text(12, 4) === "VP8X" && (bytes[20] & 2) !== 0;
    } else if (/avi[fs]/.test(brand)) out.type = "image/avif";
    else if (/hei[cxms]|hev[cx]|mif1|msf1/.test(brand)) out.type = "image/heic";
    else if (text(0, 2) === "BM") out.type = "image/bmp";
    else if (/^(II\*\u0000|MM\u0000\*)$/.test(text(0, 4))) out.type = "image/tiff";
    else if (bytes[0] === 0 && bytes[1] === 0 && bytes[2] === 1 && bytes[3] === 0) out.type = "image/x-icon";
    else if (/<svg[\s>]/i.test(text(0, 2000))) out.type = "image/svg+xml";
    return out;
  }

  // A whole JPG has an "end of image" mark after its picture data; a half-downloaded one doesn't.
  // (In the picture data itself, FF is always followed by 00, so FF D9 can't appear by chance.)
  function isCutShort(bytes) {
    for (var i = bytes.length - 2; i > 1; i--) {
      if (bytes[i] !== 0xff) continue;
      if (bytes[i + 1] === 0xd9) return false;
      if (bytes[i + 1] === 0xda) return true;
    }
    return true;
  }

  function pngMoves(bytes) {
    var pos = 8;
    while (pos + 12 <= bytes.length) {
      var name = String.fromCharCode(bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]);
      if (name === "acTL") return bytes[pos + 11] > 1 || bytes[pos + 10] > 0;
      if (name === "IDAT") return false;
      pos += 12 + (bytes[pos] * 16777216 + bytes[pos + 1] * 65536 + bytes[pos + 2] * 256 + bytes[pos + 3]);
    }
    return false;
  }

  function gifMoves(bytes) {
    var frames = 0;
    var pos = 13 + (bytes[10] & 0x80 ? 3 * Math.pow(2, (bytes[10] & 7) + 1) : 0);
    function skipBlocks() {
      while (pos < bytes.length && bytes[pos]) pos += bytes[pos] + 1;
      pos++;
    }
    while (pos < bytes.length) {
      if (bytes[pos] === 0x21) {
        pos += 2;
        skipBlocks();
      } else if (bytes[pos] === 0x2c) {
        if (++frames > 1) return true;
        var flags = bytes[pos + 9];
        pos += 11 + (flags & 0x80 ? 3 * Math.pow(2, (flags & 7) + 1) : 0);
        skipBlocks();
      } else return false;
    }
    return false;
  }

  // Largest w × h of the same shape with at most maxPixels pixels and maxSide on each side.
  function shrinkToRoom(w, h, maxPixels, maxSide) {
    var scale = Math.min(1, Math.sqrt(maxPixels / (w * h)), maxSide / w, maxSide / h);
    if (scale === 1) return { width: w, height: h, shrunk: false };
    return { width: Math.max(1, Math.floor(w * scale)), height: Math.max(1, Math.floor(h * scale)), shrunk: true };
  }

  // A typed number, with or without its unit: "1,200 px" → 1200, "" → 0, "abc" → NaN.
  function typedNumber(text) {
    var raw = String(text).replace(/[,\s]/g, "").replace(/(px|%|kb|k)$/i, "");
    if (raw === "") return /\S/.test(String(text)) ? NaN : 0;
    return /^(\d+(\.\d*)?|\.\d+)$/.test(raw) ? Number(raw) : NaN;
  }

  // ["a.jpg"] → "a.jpg"; ["a", "b"] → "a and b"; more → "a and 4 more"
  function someNames(names) {
    if (names.length <= 2) return names.join(" and ");
    return names[0] + " and " + (names.length - 1) + " more";
  }

  // [{ name, message }] → one line for each different message, so ten HEIC photos give one line.
  function problemText(problems) {
    var order = [];
    var byMessage = {};
    problems.forEach(function (p) {
      if (!byMessage[p.message]) {
        byMessage[p.message] = [];
        order.push(p.message);
      }
      byMessage[p.message].push(p.name);
    });
    return order.map(function (m) { return someNames(byMessage[m]) + ": " + m; }).join(" ");
  }

  // "Holiday photo.JPEG", "image/png", "-800x600" → "Holiday photo-800x600.png"
  function outName(name, type, suffix) {
    var ext = (TYPES[type] || TYPES["image/png"]).ext;
    return P.baseName(name).replace(/^document$/, "image") + (suffix || "") + "." + ext;
  }

  // Percentage smaller (positive) or bigger (negative), to one decimal place.
  function percentSaved(before, after) {
    if (!(before > 0)) return 0;
    return Math.round((1 - after / before) * 1000) / 10;
  }

  // 4032, 3024 → "4,032 × 3,024 px"
  function sizeText(w, h) {
    return w.toLocaleString("en-US") + " × " + h.toLocaleString("en-US") + " px";
  }

  /*
   * Finds the highest quality that makes a file no bigger than `target` bytes.
   *   measure(quality, scale) → Promise of the file size in bytes at that quality (0–1) and
   *   size (1 = full size).
   *   longest: the picture's longest side in pixels at full size (optional)
   * Quality is searched between 0.4 and 0.95. If 0.4 is still too big, the picture is made
   * smaller (scale) and the search runs again, up to 6 times: at the same file size, fewer
   * pixels at a fair quality look better than all the pixels at a very low one. Below 600 pixels
   * (or without `longest`), quality may go down to 0.1 before the picture is made smaller.
   * Resolves { quality, scale, size, met } — met is false if the target couldn't be reached.
   */
  function searchQuality(measure, target, longest) {
    var HIGH = 0.95;
    var best = null;

    function search(scale) {
      var LOW = longest * scale > 600 ? 0.4 : 0.1;
      return measure(HIGH, scale).then(function (topSize) {
        if (topSize <= target) return { quality: HIGH, scale: scale, size: topSize, met: true };
        return measure(LOW, scale).then(function (lowSize) {
          if (lowSize > target) return { quality: LOW, scale: scale, size: lowSize, met: false };
          var lo = LOW;
          var hi = HIGH;
          var found = { quality: LOW, scale: scale, size: lowSize, met: true };
          var i = 0;
          function step() {
            if (i++ >= 7) return Promise.resolve(found);
            var mid = Math.round((lo + hi) / 2 * 1000) / 1000;
            return measure(mid, scale).then(function (size) {
              if (size <= target) {
                lo = mid;
                found = { quality: mid, scale: scale, size: size, met: true };
              } else {
                hi = mid;
              }
              return step();
            });
          }
          return step();
        });
      });
    }

    var tries = 0;
    function attempt(scale) {
      return search(scale).then(function (r) {
        best = r;
        if (r.met || ++tries >= 6 || scale < 0.05) return best;
        // Shrink by a bit more than the size difference suggests (file size follows area).
        var next = scale * Math.min(0.9, Math.sqrt(target / r.size) * 0.95);
        return attempt(Math.round(next * 10000) / 10000);
      });
    }
    return attempt(1);
  }

  // The crop box of the given aspect ratio (width ÷ height), as large as fits, centred.
  function centerBox(w, h, ratio) {
    if (!(ratio > 0)) return { x: 0, y: 0, width: w, height: h };
    var bw = w;
    var bh = Math.round(w / ratio);
    if (bh > h) {
      bh = h;
      bw = Math.round(h * ratio);
    }
    return { x: Math.round((w - bw) / 2), y: Math.round((h - bh) / 2), width: bw, height: bh };
  }

  // ---------------------------------------------------------------- Browser helpers

  function isImage(file) {
    return /^image\//.test(file.type) || /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif|ico|tiff?)$/i.test(file.name);
  }

  // Which formats this browser can save. Safari, for example, can't make WebP files.
  var canSaveCache = {};
  function canSave(type) {
    if (!(type in canSaveCache)) {
      var c = document.createElement("canvas");
      c.width = c.height = 1;
      var url = "";
      try { url = c.toDataURL(type); } catch (e) { url = ""; }
      canSaveCache[type] = url.indexOf("data:" + type) === 0;
    }
    return canSaveCache[type];
  }

  // Why a picture didn't open, from what the file really is (see inspect).
  function cantOpen(type, size) {
    if (!size) return "This file is empty. If it came from a phone or an online drive, it may not have finished downloading.";
    if (type === "image/heic") return "Your browser can't open iPhone HEIC photos. Open this page in Safari, or on the iPhone choose Settings → Camera → Formats → Most Compatible to take JPG photos.";
    if (type === "image/tiff") return "Most browsers can't open TIFF pictures. Open it in a photo app and save it as JPG or PNG first.";
    if (type === "image/avif") return "Your browser can't open AVIF pictures. Try an up-to-date Chrome, Edge, Firefox or Safari.";
    if (type) return "This picture seems to be damaged, so it can't be opened. Try getting a new copy of it.";
    return "Your browser can't open this file as a picture. JPG, PNG, WebP, GIF and BMP work everywhere.";
  }

  /*
   * Opens a file and finds out what the tools need to know about it.
   * Resolves { source, type, moving, cut, transparent }; rejects with a message for the visitor.
   */
  function open(file) {
    return P.readFile(file).then(function (bytes) {
      var info = inspect(bytes);
      var size = bytes.length;
      bytes = null;
      return (size ? decode(file, info.type) : Promise.reject(new Error("empty"))).then(function (source) {
        if (!widthOf(source) || !heightOf(source)) throw new Error("no size");
        return {
          source: source,
          type: info.type || file.type,
          moving: info.moving,
          cut: info.cut,
          transparent: info.type === "image/jpeg" ? false : hasTransparency(source)
        };
      }).catch(function () {
        throw P.userError(cantOpen(info.type, size));
      });
    });
  }

  // A decoded picture the right way up (browsers apply the photo's rotation setting).
  // type: what the file really is, if known, for files whose name says something else.
  function decode(file, type) {
    if (window.createImageBitmap) {
      return createImageBitmap(file).catch(function () {
        return decodeWithImg(file, type);
      });
    }
    return decodeWithImg(file, type);
  }

  // Fallback for SVG and older browsers: a data: URL (blob: URLs are blocked by our security policy).
  function decodeWithImg(file, type) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = function () { reject(P.userError(cantOpen(type, file.size))); };
        img.src = reader.result;
      };
      reader.onerror = function () { reject(P.userError("We couldn't read that file.")); };
      reader.readAsDataURL(type && type !== file.type ? file.slice(0, file.size, type) : file);
    });
  }

  function widthOf(source) { return source.naturalWidth || source.width; }
  function heightOf(source) { return source.naturalHeight || source.height; }

  function release(source) {
    if (source && source.close) source.close();
  }

  function newCanvas(w, h) {
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  function mostPixels() {
    return navigator.deviceMemory && navigator.deviceMemory <= 4 ? LOW_MEMORY_PIXELS : MOST_PIXELS;
  }

  // The biggest size of this shape worth trying in this browser, without testing it (quick).
  function sizeLimit(w, h, type) {
    return shrinkToRoom(w, h, mostPixels(), type === "image/webp" ? MAX_SIDE_WEBP : MAX_SIDE);
  }

  // Can this browser really draw a canvas this big? Too-big canvases fail without an error: they
  // stay empty. So we paint the last pixel and look at it.
  var works = {};
  function canvasWorks(w, h) {
    if (w * h <= MAX_PIXELS && w <= MAX_SIDE_WEBP && h <= MAX_SIDE_WEBP) return true;
    var key = w + "x" + h;
    if (!(key in works)) {
      var c = newCanvas(w, h);
      try {
        var ctx = c.getContext("2d", { willReadFrequently: true });
        ctx.fillRect(w - 1, h - 1, 1, 1);
        works[key] = ctx.getImageData(w - 1, h - 1, 1, 1).data[3] > 0;
      } catch (e) {
        works[key] = false;
      }
      c.width = c.height = 0;
    }
    return works[key];
  }

  /*
   * The size a w × h picture can be saved at in this browser: { width, height, shrunk }. Nearly
   * always the same size; shrunk is true if it had to be made smaller.
   */
  function roomFor(w, h, type) {
    var first = sizeLimit(w, h, type);
    if (canvasWorks(first.width, first.height)) return first;
    var second = shrinkToRoom(first.width, first.height, MAX_PIXELS, MAX_SIDE_WEBP);
    second.shrunk = true;
    return second;
  }

  function checkSize(w, h, type) {
    var room = roomFor(w, h, type);
    if (room.shrunk) {
      throw P.userError("That's too big for your browser to draw (" + sizeText(w, h) + "). The biggest it can make in this shape is " + sizeText(room.width, room.height) + ".");
    }
  }

  /*
   * Draws source at w × h, shrinking in halving steps for a smooth result. background: a colour
   * painted first (needed for JPG, which can't be transparent), or "" to keep transparency.
   * The caller checks the size first, with roomFor or checkSize.
   */
  function render(source, w, h, background) {
    var sw = widthOf(source);
    var sh = heightOf(source);
    var steps = downscaleSteps(sw, sh, w, h);
    var current = source;
    for (var i = 0; i < steps.length; i++) {
      var s = steps[i];
      var last = i === steps.length - 1;
      var c = newCanvas(s.width, s.height);
      var ctx = c.getContext("2d");
      if (last && background) {
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, s.width, s.height);
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(current, 0, 0, s.width, s.height);
      if (current !== source) current.width = current.height = 0;
      current = c;
    }
    return current;
  }

  // canvas → Promise of { bytes, type } (type is what the browser actually made).
  function encode(canvas, type, quality) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (!blob) return reject(P.userError("Your browser ran out of memory saving this picture. Try a smaller size."));
        blob.arrayBuffer().then(function (buf) {
          resolve({ bytes: new Uint8Array(buf), type: blob.type || type });
        }, reject);
      }, type, quality);
    });
  }

  // Does the picture have see-through parts? Checked on a small copy, so it's quick.
  function hasTransparency(source) {
    var w = widthOf(source);
    var h = heightOf(source);
    var scale = Math.min(1, 256 / Math.max(w, h));
    var c = newCanvas(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)));
    var ctx = c.getContext("2d");
    ctx.drawImage(source, 0, 0, c.width, c.height);
    var data;
    try { data = ctx.getImageData(0, 0, c.width, c.height).data; } catch (e) { return false; }
    for (var i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
    return false;
  }

  // A small preview canvas of a source, fitting inside maxW × maxH.
  function thumbnail(source, maxW, maxH) {
    var w = widthOf(source);
    var h = heightOf(source);
    var scale = Math.min(maxW / w, maxH / h, 1);
    var c = newCanvas(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)));
    var ctx = c.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, c.width, c.height);
    return c;
  }

  // Shows a finished picture under the download button, so it can be checked before saving.
  function previewInResult(bytes, type, label) {
    var result = document.getElementById("pdf-result");
    if (!result || !window.createImageBitmap) return;
    createImageBitmap(new Blob([bytes], { type: type })).then(function (bmp) {
      var fig = P.el("figure", "img-result-preview");
      var canvas = thumbnail(bmp, 1200, 900);
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", label || "Preview of the new picture");
      fig.appendChild(canvas);
      fig.appendChild(P.el("figcaption", "", "Preview of the new picture"));
      release(bmp);
      var again = result.querySelector(".btn-ghost-dark");
      result.insertBefore(fig, again || null);
    }, function () {});
  }

  // Things to know before saving: animation that will stop, and pictures with a missing end.
  function warnings(items) {
    var names = function (key) { return items.filter(function (it) { return it[key]; }).map(function (it) { return it.name; }); };
    var moving = names("moving");
    var cutOff = names("cut");
    var out = [];
    if (moving.length) out.push(someNames(moving) + (moving.length === 1 ? " is animated. Only its first frame is saved." : " are animated. Only the first frame of each is saved."));
    if (cutOff.length) out.push(someNames(cutOff) + (cutOff.length === 1 ? " seems to have its end missing, so part of it may be blank." : " seem to have their ends missing, so parts of them may be blank.") + " Try getting a new copy.");
    return out;
  }

  /*
   * Wiring for tools that work on a list of pictures (resize, compress, convert).
   *   opts.process(item, index, count) → Promise of { name, bytes, type, detail }
   *     item = { file, name, type, size, width, height, transparent, moving, cut }
   *     A picture that can't be done is left out and named in the note; the others still finish.
   *     Set shrunk on the result if the picture had to be made smaller to fit the browser.
   *   opts.result(files) → { title, summary, note } for the results panel
   *   opts.onChange(items): called when pictures are added or removed
   * Element ids follow the PDF tool template, plus #file-list, #images-summary and #pdf-run.
   */
  function listTool(opts) {
    var items = [];
    var list = document.getElementById("file-list");
    var runBtn = document.getElementById("pdf-run");
    var summary = document.getElementById("images-summary");

    var ui = P.initTool({
      onFiles: addFiles,
      onReset: function () {
        items = [];
        draw();
      }
    });

    function addFiles(files) {
      var pictures = files.filter(isImage);
      var problems = [];
      if (!pictures.length) {
        ui.setStatus("Please choose JPG, PNG, WebP or other picture files.", "error");
        return;
      }
      ui.clearResult();
      ui.setStatus(pictures.length === 1 ? "Opening your picture…" : "Opening " + pictures.length + " pictures…", "busy");
      pictures.reduce(function (chain, file) {
        return chain.then(function () {
          return open(file).then(function (pic) {
            var thumb = P.el("div", "file-thumb is-drawn");
            thumb.appendChild(thumbnail(pic.source, 104, 128));
            items.push({
              file: file, name: file.name, type: pic.type, size: file.size,
              width: widthOf(pic.source), height: heightOf(pic.source), thumb: thumb,
              transparent: pic.transparent, moving: pic.moving, cut: pic.cut
            });
            release(pic.source);
          }).catch(function (err) {
            problems.push({ name: file.name, message: P.messageOf(err) });
          });
        });
      }, Promise.resolve()).then(function () {
        draw();
        if (items.length) ui.showWork();
        var skipped = files.length - pictures.length;
        var bad = [];
        if (skipped) bad.push(skipped === 1 ? "1 file was skipped because it isn't a picture." : skipped + " files were skipped because they aren't pictures.");
        if (problems.length) bad.push(problemText(problems));
        ui.setStatus(bad.concat(warnings(items)).join(" "), bad.length ? "error" : "");
      });
    }

    function remove(index) {
      items.splice(index, 1);
      draw();
      if (!items.length) {
        ui.startOver();
        return;
      }
      var li = list.children[Math.min(index, items.length - 1)];
      if (li) li.querySelector("[data-act='remove']").focus();
    }

    function draw() {
      list.textContent = "";
      items.forEach(function (item, i) {
        var li = P.el("li", "file-item is-short");
        li.appendChild(item.thumb);
        var info = P.el("div", "file-info");
        info.appendChild(P.el("span", "file-name", item.name));
        info.appendChild(P.el("span", "file-meta", sizeText(item.width, item.height) + " · " + P.formatBytes(item.size)));
        li.appendChild(info);
        var actions = P.el("div", "file-actions");
        var del = P.iconButton("remove", "Remove " + item.name, function () { remove(i); }, "danger");
        del.dataset.act = "remove";
        actions.appendChild(del);
        li.appendChild(actions);
        list.appendChild(li);
      });
      runBtn.disabled = items.length === 0;
      if (summary) summary.textContent = items.length === 1 ? "1 picture" : items.length + " pictures";
      if (opts.onChange) opts.onChange(items);
    }

    runBtn.addEventListener("click", function () {
      if (!items.length) return;
      var count = items.length;
      ui.run(runBtn, count === 1 ? "Working on your picture…" : "Working on " + count + " pictures…", function () {
        var files = [];
        var problems = [];
        var used = {};
        return items.reduce(function (chain, item, i) {
          return chain.then(function () {
            if (count > 1) ui.setStatus("Picture " + (i + 1) + " of " + count + "…", "busy");
            return opts.process(item, i, count).then(function (f) {
              // Two pictures with the same name would overwrite each other in the ZIP file.
              var name = f.name;
              var n = 2;
              while (used[name.toLowerCase()]) name = f.name.replace(/(\.[a-z0-9]+)$/i, " (" + n++ + ")$1");
              used[name.toLowerCase()] = true;
              f.name = name;
              files.push(f);
            }).catch(function (err) {
              if (!err || !err.forVisitor) console.error(err);
              problems.push({ name: item.name, message: P.messageOf(err) });
            }).then(P.yieldToBrowser);
          });
        }, Promise.resolve()).then(function () {
          if (!files.length) throw P.userError(count === 1 ? problems[0].message : problemText(problems));
          var r = opts.result(files);
          var types = files.map(function (f) { return f.type; });
          var one = types.every(function (t) { return t === types[0]; });
          var small = files.filter(function (f) { return f.shrunk; });
          var notes = [];
          if (problems.length) notes.push("Not done: " + problemText(problems));
          if (files.length > 1) notes.push("Download them one by one, or all together as a ZIP file.");
          if (small.length) notes.push((small.length === files.length ? (files.length === 1 ? "This picture was" : "These pictures were") : someNames(small.map(function (f) { return f.name; })) + (small.length === 1 ? " was" : " were")) + " too big for your browser to save at full size, so we made the biggest copy it can handle.");
          if (r.note) notes.push(r.note);
          ui.showResult({
            title: r.title,
            summary: r.summary,
            note: notes.concat(warnings(items)).join(" "),
            files: files,
            noun: one ? (TYPES[types[0]] || { name: "picture" }).name : "picture",
            zipName: r.zipName || "pictures.zip"
          });
          if (files.length === 1) previewInResult(files[0].bytes, files[0].type);
        });
      });
    });

    return { ui: ui, items: function () { return items; } };
  }

  window.ToolNestImage = {
    MAX_PIXELS: MAX_PIXELS,
    TYPES: TYPES,
    fitSize: fitSize,
    downscaleSteps: downscaleSteps,
    outputType: outputType,
    saveType: saveType,
    inspect: inspect,
    shrinkToRoom: shrinkToRoom,
    typedNumber: typedNumber,
    problemText: problemText,
    cantOpen: cantOpen,
    outName: outName,
    percentSaved: percentSaved,
    sizeText: sizeText,
    searchQuality: searchQuality,
    centerBox: centerBox,
    isImage: isImage,
    canSave: canSave,
    decode: decode,
    open: open,
    warnings: warnings,
    widthOf: widthOf,
    heightOf: heightOf,
    release: release,
    newCanvas: newCanvas,
    sizeLimit: sizeLimit,
    roomFor: roomFor,
    checkSize: checkSize,
    render: render,
    encode: encode,
    hasTransparency: hasTransparency,
    thumbnail: thumbnail,
    previewInResult: previewInResult,
    listTool: listTool
  };
})();
