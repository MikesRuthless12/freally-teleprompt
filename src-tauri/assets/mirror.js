/* The LAN mirror page's script (FT-12), served at /mirror.js so the page's
   Content-Security-Policy can say script-src 'self' rather than allowing
   inline script (Gemini's review, S-9, 2026-12-01). */
(function () {
  "use strict";
  var KEY = new URLSearchParams(location.search).get("k") || "";
  /* Ten times a second while the prompter plays; once a second while it is paused, enough to
     notice play or a seek, instead of fetching the whole script ten times a second for ever
     (nothing moves while idle, the fleet's rule). */
  var POLL_MS = 100;
  var IDLE_POLL_MS = 1000;
  var pollTimer = 0;
  /* The viewer's own font size, remembered per device. It is deliberately
     local: changing it here must not change what the talent sees. */
  var FONT_KEY = "ft-mirror-font";
  var track = document.getElementById("track");
  var guide = document.getElementById("guide");
  var empty = document.getElementById("empty");
  var status = document.getElementById("status");
  var bar = document.getElementById("bar");

  var fontPx = parseFloat(localStorage.getItem(FONT_KEY) || "") || 34;
  var script = null; // the script text currently laid out
  var spans = []; // one element per visible character
  var guidePct = 12;

  function applyFont() {
    fontPx = Math.max(14, Math.min(140, fontPx));
    track.style.fontSize = fontPx + "px";
    try {
      localStorage.setItem(FONT_KEY, String(fontPx));
    } catch (err) {
      /* private browsing: the size just does not persist */
    }
  }

  /* One span per VISIBLE character, in reading order, so span N is exactly
     character offset N — the same contract the desktop surfaces keep. */
  function layout(text) {
    track.textContent = "";
    spans = [];
    var lines = text.split("\n");
    for (var l = 0; l < lines.length; l++) {
      var row = document.createElement("div");
      var chars = Array.from(lines[l]);
      for (var c = 0; c < chars.length; c++) {
        var span = document.createElement("span");
        span.textContent = chars[c];
        row.appendChild(span);
        spans.push(span);
      }
      if (chars.length === 0) row.appendChild(document.createTextNode(" "));
      track.appendChild(row);
    }
    empty.style.display = text.trim() ? "none" : "flex";
  }

  var litCount = 0;
  function render(offset, accent) {
    var total = spans.length;
    if (total === 0) return;
    var live = Math.max(0, Math.min(total, offset));
    var i0 = Math.max(0, Math.min(total - 1, Math.floor(live)));
    var pad = (guidePct / 100) * window.innerHeight;
    var y0 = spans[i0].offsetTop - pad;
    var y1 = i0 + 1 < total ? spans[i0 + 1].offsetTop - pad : y0;
    var y = y0 + (live - Math.floor(live)) * (y1 - y0);
    track.style.transform = "translateY(" + -y + "px)";
    /* Repaint only the characters that changed since the last sample. */
    var lit = Math.max(0, Math.min(total, Math.round(live)));
    var i;
    if (lit > litCount) {
      for (i = litCount; i < lit; i++) spans[i].style.color = accent;
    } else if (lit < litCount) {
      for (i = lit; i < litCount; i++) spans[i].style.color = "";
    }
    litCount = lit;
  }

  function applyLook(look) {
    if (!look) return;
    /* Mirrors ui/src/lib/fonts.ts — a unit test asserts every stack here
       matches, because this page is served to a browser that never loads
       the app bundle and so cannot import that table.

       The Noto families are named but NOT served: shipping ~14 MB of font
       files to a phone over the LAN, on every poll-driven page load, would
       be a poor trade for a read-only mirror. Android already has Noto and
       will use it; everything else falls through to the device's own
       fonts, which cover its own languages. */
    var noto =
      "'Noto Sans Variable', 'Noto Sans Arabic Variable', 'Noto Sans Devanagari Variable', " +
      "'Noto Sans JP Variable', 'Noto Sans KR Variable', 'Noto Sans SC Variable'";
    var families = {
      system:
        "'Noto Sans Variable', system-ui, -apple-system, 'Segoe UI', sans-serif, " +
        noto,
      sans:
        "'Noto Sans Variable', Inter, 'Helvetica Neue', Arial, sans-serif, " +
        noto,
      serif: "Georgia, 'Times New Roman', serif, " + noto,
      mono: "ui-monospace, 'Cascadia Mono', Consolas, monospace, " + noto,
      rounded: "Nunito, 'Trebuchet MS', system-ui, sans-serif, " + noto,
      slab: "Rockwell, 'Courier New', Georgia, serif, " + noto,
    };
    track.style.fontFamily = families[look.fontFamily] || families.system;
    track.style.fontWeight = String(look.fontWeight || 500);
    track.style.lineHeight = String(look.lineHeight || 1.5);
    track.style.color = look.textColor || "#ffffff";
    track.style.paddingLeft = (look.marginPct || 0) + "%";
    track.style.paddingRight = (look.marginPct || 0) + "%";
    guidePct = look.guidePct || 12;
    guide.style.top = guidePct + "%";
  }

  var failures = 0;
  /* What the last poll already drew, so an unchanged sample touches nothing:
     restyling the track forces a layout pass over every span, ten times a
     second, while nothing moves (Gemini's review, O-4). */
  var lastLook = "";
  var lastOffset = -1;
  function next(delay) {
    clearTimeout(pollTimer);
    pollTimer = setTimeout(poll, delay);
  }
  function poll() {
    fetch("/state?k=" + encodeURIComponent(KEY), { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error(String(response.status));
        return response.json();
      })
      .then(function (state) {
        failures = 0;
        status.className = "";
        status.textContent = state.playing ? "playing" : "paused";
        var look = JSON.stringify(state.look || null);
        var relaid = false;
        if (look !== lastLook) {
          lastLook = look;
          applyLook(state.look);
          relaid = true;
        }
        if (state.script !== script) {
          script = state.script;
          litCount = 0;
          layout(script);
          relaid = true;
        }
        if (relaid || state.offset !== lastOffset) {
          lastOffset = state.offset;
          render(state.offset, "#6ea8fe");
        }
        next(state.playing ? POLL_MS : IDLE_POLL_MS);
      })
      .catch(function (err) {
        failures++;
        status.className = "bad";
        /* One dropped poll is a hiccup; several in a row is worth saying. */
        if (failures > 3) status.textContent = "not connected — " + err.message;
        next(IDLE_POLL_MS);
      });
  }

  document.getElementById("bigger").addEventListener("click", function () {
    fontPx += 4;
    applyFont();
  });
  document.getElementById("smaller").addEventListener("click", function () {
    fontPx -= 4;
    applyFont();
  });

  /* The bar gets out of the way while reading and comes back on a touch. */
  var hideTimer = 0;
  function reveal() {
    bar.classList.remove("faded");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      bar.classList.add("faded");
    }, 4000);
  }
  document.addEventListener("pointerdown", reveal);
  window.addEventListener("resize", function () {
    if (script !== null) render(litCount, "#6ea8fe");
  });

  applyFont();
  reveal();
  poll();
})();
