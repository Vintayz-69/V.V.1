/* Crop Image: drag a box (free or a fixed shape such as square or 16:9) over a picture, turn or
   flip it if needed, and save the part inside the box as JPG, PNG or WebP. Runs in the browser. */

(function () {
  "use strict";

  var I = window.ToolNestImage;
  var P = window.ToolNestPDF;

  // ---------------------------------------------------------------- Box maths (tested)

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  // Moves box by dx, dy (picture pixels), keeping it inside a W × H picture.
  function moveBox(box, dx, dy, W, H) {
    return {
      x: Math.round(clamp(box.x + dx, 0, W - box.width)),
      y: Math.round(clamp(box.y + dy, 0, H - box.height)),
      width: box.width,
      height: box.height
    };
  }

  /*
   * Drags one handle of box by dx, dy. handle: "n", "s", "e", "w", "ne", "nw", "se" or "sw";
   * the opposite side or corner stays put. ratio: width ÷ height to keep (0 = free). The box
   * stays inside the W × H picture and at least 1 pixel each way.
   */
  function resizeBox(box, handle, dx, dy, ratio, W, H) {
    var right = box.x + box.width;
    var bottom = box.y + box.height;
    var ax = handle.indexOf("w") >= 0 ? right : box.x; // anchor
    var ay = handle.indexOf("n") >= 0 ? bottom : box.y;
    var roomW = handle.indexOf("w") >= 0 ? ax : W - ax;
    var roomH = handle.indexOf("n") >= 0 ? ay : H - ay;
    var w = box.width;
    var h = box.height;
    if (handle.indexOf("e") >= 0) w = right + dx - ax;
    if (handle.indexOf("w") >= 0) w = ax - (box.x + dx);
    if (handle.indexOf("s") >= 0) h = bottom + dy - ay;
    if (handle.indexOf("n") >= 0) h = ay - (box.y + dy);
    w = clamp(w, 1, roomW);
    h = clamp(h, 1, roomH);
    if (ratio > 0) {
      // Follow whichever side moved more, compared with its size.
      var sideways = handle === "e" || handle === "w";
      var upDown = handle === "n" || handle === "s";
      var useW = sideways || (!upDown && Math.abs(w - box.width) / box.width >= Math.abs(h - box.height) / box.height);
      if (!useW) w = h * ratio;
      w = clamp(w, 1, Math.min(roomW, roomH * ratio));
      h = w / ratio;
    }
    w = Math.max(1, Math.round(w));
    h = Math.max(1, Math.round(h));
    var x = handle.indexOf("w") >= 0 ? ax - w : ax;
    var y = handle.indexOf("n") >= 0 ? ay - h : ay;
    // Side handles with a fixed shape grow the other way evenly, kept inside the picture.
    if (ratio > 0 && (handle === "e" || handle === "w")) y = Math.round(clamp(box.y + (box.height - h) / 2, 0, H - h));
    if (ratio > 0 && (handle === "n" || handle === "s")) x = Math.round(clamp(box.x + (box.width - w) / 2, 0, W - w));
    return { x: x, y: y, width: w, height: h };
  }

  /*
   * A box after one number is typed in by hand. key: "x", "y", "width" or "height".
   * Free shape: typing how far from the left (or top) moves that edge and keeps the right (or
   * bottom) edge inside the picture. Fixed shape: the shape is kept, whatever is typed.
   */
  function typedBox(box, key, value, ratio, W, H) {
    var b = { x: box.x, y: box.y, width: box.width, height: box.height };
    var n = Math.round(value);
    if (key === "x") {
      b.x = clamp(n, 0, ratio > 0 ? W - b.width : W - 1);
      b.width = Math.min(b.width, W - b.x);
    } else if (key === "y") {
      b.y = clamp(n, 0, ratio > 0 ? H - b.height : H - 1);
      b.height = Math.min(b.height, H - b.y);
    } else {
      if (key === "width") {
        b.width = clamp(n, 1, ratio > 0 ? Math.max(1, Math.min(W, Math.round(H * ratio))) : W);
        if (ratio > 0) b.height = clamp(Math.round(b.width / ratio), 1, H);
      } else {
        b.height = clamp(n, 1, ratio > 0 ? Math.max(1, Math.min(H, Math.round(W / ratio))) : H);
        if (ratio > 0) b.width = clamp(Math.round(b.height * ratio), 1, W);
      }
      b.x = Math.min(b.x, W - b.width);
      b.y = Math.min(b.y, H - b.height);
    }
    return b;
  }

  // The same part of the picture after it's flipped, or turned a quarter left or right.
  // W × H is the picture's size before.
  function movedBox(box, how, W, H) {
    if (how === "flip") return { x: W - box.x - box.width, y: box.y, width: box.width, height: box.height };
    if (how === "right") return { x: H - box.y - box.height, y: box.x, width: box.height, height: box.width };
    return { x: box.y, y: W - box.x - box.width, width: box.height, height: box.width };
  }

  // Quarter turns to the right after pressing a turn button. On a flipped picture they count the
  // other way, because the flip is drawn last.
  function nextTurns(turns, how, flipped) {
    return (turns + ((how === "right") !== flipped ? 1 : 3)) % 4;
  }

  // "16:9" → 1.7778; "free" → 0; "original" → W ÷ H
  function ratioOf(value, W, H) {
    if (value === "original") return W / H;
    var m = /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/.exec(String(value));
    return m ? Number(m[1]) / Number(m[2]) : 0;
  }

  // Size of a w × h picture after `turns` quarter turns.
  function turnedSize(w, h, turns) {
    return turns % 2 ? { width: h, height: w } : { width: w, height: h };
  }

  window.ToolNestCalc = {
    moveBox: moveBox, resizeBox: resizeBox, typedBox: typedBox, movedBox: movedBox, nextTurns: nextTurns, ratioOf: ratioOf,
    turnedSize: turnedSize, centerBox: I.centerBox, outName: I.outName
  };
  if (!document.getElementById("pdf-tool")) return;

  // ---------------------------------------------------------------- Page wiring

  var el = function (id) { return document.getElementById(id); };
  var stage = el("cr-stage");
  var view = el("cr-view");
  var boxEl = el("cr-box");
  var runBtn = el("pdf-run");
  var format = el("cr-format");
  var quality = el("cr-quality");
  var fields = { x: el("cr-x"), y: el("cr-y"), width: el("cr-w"), height: el("cr-h") };

  var state = null; // { name, type, transparent, base (decoded), turns, flip, W, H (after turning), box }
  var typing = null; // the box as it was when someone started typing in a number field

  if (!I.canSave("image/webp")) {
    var webp = format.querySelector("option[value=webp]");
    webp.disabled = true;
    webp.textContent = "WebP (your browser can't save WebP)";
  }

  var ui = P.initTool({
    onFiles: function (files) {
      var file = files.filter(I.isImage)[0];
      if (!file) {
        ui.setStatus("Please choose a JPG, PNG, WebP or other picture file.", "error");
        return;
      }
      ui.clearResult();
      ui.setStatus("Opening your picture…", "busy");
      I.open(file).then(function (pic) {
        if (state) I.release(state.base);
        state = { name: file.name, type: pic.type, transparent: pic.transparent, base: pic.source, turns: 0, flip: false };
        P.fillFileCard(file.name, I.sizeText(I.widthOf(pic.source), I.heightOf(pic.source)) + " · " + P.formatBytes(file.size));
        build();
        showQuality();
        var notes = I.warnings([{ name: file.name, moving: pic.moving, cut: pic.cut }]);
        if (files.length > 1) notes.unshift("This tool crops one picture at a time, so we opened the first one.");
        ui.setStatus(notes.join(" "));
        ui.showWork();
      }).catch(function (err) {
        if (!err || !err.forVisitor) console.error(err);
        ui.setStatus(P.messageOf(err), "error");
      });
    },
    onReset: function () {
      if (state) I.release(state.base);
      state = null;
    }
  });

  function ratio() {
    var v = document.querySelector("input[name=cr-ratio]:checked").value;
    return state ? ratioOf(v, state.W, state.H) : 0;
  }

  // Draws the picture, turned and flipped as chosen, so that it fills W × H of the context.
  var QUARTERS = [[1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1], [0, -1, 1, 0]];
  function drawTurned(ctx) {
    var w = I.widthOf(state.base);
    var h = I.heightOf(state.base);
    var q = QUARTERS[state.turns];
    ctx.translate(state.W / 2, state.H / 2);
    if (state.flip) ctx.scale(-1, 1); // mirror left to right as seen on screen, after turning
    ctx.transform(q[0], q[1], q[2], q[3], 0, 0);
    ctx.drawImage(state.base, -w / 2, -h / 2, w, h);
  }

  // Shows the picture turned and flipped as chosen. box: the part to select (or none, to start
  // with as much as fits the chosen shape).
  function build(box) {
    var turned = turnedSize(I.widthOf(state.base), I.heightOf(state.base), state.turns);
    var W = state.W = turned.width;
    var H = state.H = turned.height;

    // The on-screen copy: up to 1,600 pixels across is plenty for a preview.
    var scale = Math.min(1600 / W, 1600 / H, 1);
    view.width = Math.max(1, Math.round(W * scale));
    view.height = Math.max(1, Math.round(H * scale));
    var ctx = view.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.scale(view.width / W, view.height / H);
    drawTurned(ctx);
    stage.style.aspectRatio = W + " / " + H;
    stage.style.setProperty("--ratio", String(W / H));
    ["x", "width"].forEach(function (k) { fields[k].max = W; });
    ["y", "height"].forEach(function (k) { fields[k].max = H; });
    setBox(box || I.centerBox(W, H, ratio()));
  }

  // Turns or flips the picture. The box stays on the same part of it, unless a fixed shape such
  // as 16:9 would end up on its side.
  function change(how) {
    if (!state) return;
    var r = ratio();
    var keepBox = how === "flip" || r === 0 || r === 1;
    var box = keepBox ? movedBox(state.box, how, state.W, state.H) : null;
    if (how === "flip") state.flip = !state.flip;
    else state.turns = nextTurns(state.turns, how, state.flip);
    build(box);
  }

  function setBox(box) {
    state.box = box;
    var b = box;
    boxEl.style.left = (b.x / state.W * 100) + "%";
    boxEl.style.top = (b.y / state.H * 100) + "%";
    boxEl.style.width = (b.width / state.W * 100) + "%";
    boxEl.style.height = (b.height / state.H * 100) + "%";
    Object.keys(fields).forEach(function (k) {
      if (!typing || document.activeElement !== fields[k]) fields[k].value = b[k];
    });
    boxEl.setAttribute("aria-label", "Crop box, " + I.sizeText(b.width, b.height) + ", starting " + b.x + " px from the left and " + b.y + " px from the top. Use the arrow keys to move it, or the boxes below to type exact numbers.");
    el("cr-size").textContent = I.sizeText(b.width, b.height);
    stage.classList.toggle("is-locked", ratio() > 0);
  }

  // ---- Dragging the box or its handles (mouse, pen and touch)
  var drag = null;
  stage.addEventListener("pointerdown", function (e) {
    if (!state) return;
    var handle = e.target.getAttribute("data-handle");
    if (!handle && !boxEl.contains(e.target)) return;
    e.preventDefault();
    typing = null;
    var rect = stage.getBoundingClientRect();
    drag = { handle: handle || "move", startX: e.clientX, startY: e.clientY, box: state.box, scale: state.W / rect.width, id: e.pointerId };
    stage.setPointerCapture(e.pointerId);
    stage.classList.add("is-dragging");
  });
  stage.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = (e.clientX - drag.startX) * drag.scale;
    var dy = (e.clientY - drag.startY) * drag.scale;
    setBox(drag.handle === "move"
      ? moveBox(drag.box, dx, dy, state.W, state.H)
      : resizeBox(drag.box, drag.handle, dx, dy, ratio(), state.W, state.H));
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    stage.classList.remove("is-dragging");
  }
  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  // ---- Keyboard: arrows move the box (Shift for bigger steps), Alt + arrows change its size
  boxEl.addEventListener("keydown", function (e) {
    if (!state) return;
    var keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    var k = keys[e.key];
    if (!k) return;
    e.preventDefault();
    var step = Math.max(1, Math.round((e.shiftKey ? 0.05 : 0.01) * Math.max(state.W, state.H)));
    if (e.altKey) setBox(resizeBox(state.box, "se", k[0] * step, k[1] * step, ratio(), state.W, state.H));
    else setBox(moveBox(state.box, k[0] * step, k[1] * step, state.W, state.H));
  });

  // ---- Typed numbers
  Object.keys(fields).forEach(function (key) {
    fields[key].addEventListener("input", function () {
      if (!state) return;
      if (!typing) typing = state.box;
      var n = I.typedNumber(fields[key].value);
      if (String(fields[key].value).trim() === "" || !isFinite(n)) return; // still typing
      // Always from the box as it was before typing, so the 5 and 50 of "500" leave no mark.
      setBox(typedBox(typing, key, n, ratio(), state.W, state.H));
    });
    fields[key].addEventListener("change", function () {
      typing = null;
      if (state) setBox(state.box);
    });
    fields[key].addEventListener("blur", function () {
      typing = null;
      if (state) setBox(state.box);
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll("input[name=cr-ratio]"), function (r) {
    r.addEventListener("change", function () {
      if (state) setBox(I.centerBox(state.W, state.H, ratio()));
    });
  });

  el("cr-left").addEventListener("click", function () { change("left"); });
  el("cr-right").addEventListener("click", function () { change("right"); });
  el("cr-flip").addEventListener("click", function () { change("flip"); });
  el("cr-all").addEventListener("click", function () { if (state) setBox(I.centerBox(state.W, state.H, ratio())); });

  function showQuality() {
    var type = I.saveType(state || { type: "" }, format.value);
    el("cr-quality-field").hidden = type === "image/png";
    el("cr-quality-out").textContent = quality.value + "%";
  }
  format.addEventListener("change", showQuality);
  quality.addEventListener("input", showQuality);

  runBtn.addEventListener("click", function () {
    if (!state) return;
    var type = I.saveType(state, format.value);
    var b = state.box;
    ui.run(runBtn, "Cropping your picture…", function () {
      // Straight from the opened picture, so the part you keep has all its pixels.
      var room = I.roomFor(b.width, b.height, type);
      var canvas = I.newCanvas(room.width, room.height);
      var ctx = canvas.getContext("2d");
      if (type === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, room.width, room.height);
      }
      ctx.imageSmoothingEnabled = room.shrunk; // pixel for pixel, unless it had to be made smaller
      ctx.imageSmoothingQuality = "high";
      ctx.scale(room.width / b.width, room.height / b.height);
      ctx.translate(-b.x, -b.y);
      drawTurned(ctx);
      return I.encode(canvas, type, Number(quality.value) / 100).then(function (out) {
        canvas.width = canvas.height = 0;
        var f = {
          name: I.outName(state.name, out.type, "-cropped"),
          bytes: out.bytes,
          type: out.type,
          detail: I.sizeText(room.width, room.height)
        };
        var notes = [];
        if (room.shrunk) notes.push("This picture was too big for your browser to save at full size, so we made the biggest copy it can handle.");
        if (state.transparent && out.type === "image/jpeg") notes.push("JPG can't be see-through, so transparent areas are now white. Choose PNG or WebP to keep them.");
        ui.showResult({
          title: "Your picture is cropped",
          summary: I.sizeText(b.width, b.height) + ", cut from " + I.sizeText(state.W, state.H) + ".",
          note: notes.join(" "),
          files: [f],
          noun: I.TYPES[out.type] ? I.TYPES[out.type].name : "picture"
        });
        I.previewInResult(f.bytes, f.type);
      });
    });
  });

  showQuality();
})();
