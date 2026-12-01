/*
 * Luna launcher + consent gate for the ElevenLabs conversational agent.
 *
 * Nothing contacts an outside service until the visitor clicks "Start talking
 * with Luna" in the consent dialog. The ElevenLabs embed script is only added
 * to the page after that click, and the choice is remembered for this browser
 * session only. With no agentId configured this file does nothing and the
 * button keeps opening the simple, rule-based Guide page.
 *
 * Luna's look (hair, skin, aura, expression, accessory) is the visitor's
 * choice, drawn locally as an SVG and saved only in this browser.
 */
(function () {
  "use strict";
  var cfg = window.LUNA_CONFIG || {};
  if (!cfg.agentId || window.__LUNEURA_CINEMATIC__) return;
  var launcher = document.querySelector(".guide-access");
  if (!launcher) return;

  var CONSENT_KEY = "luneura-v4-luna-consent";
  var AVATAR_KEY = "luneura-v4-luna-avatar";
  var SCRIPT_SRC = cfg.scriptPath || "vendor/elevenlabs-convai/index.js"; // local copy, pinned to v0.27.1
  var widgetEl = null;
  var lookPin = null;
  var scriptState = "idle"; // idle | loading | ready | failed
  var dialog = null;
  var lastFocus = null;

  /* ---------- Luna's customizable face (port of the original LunaAvatar) ---------- */
  var HAIR = [["#a385c9", "Lavender"], ["#4a2f24", "Dark brown"], ["#f2c84b", "Blonde"], ["#1c1c1c", "Black"], ["#9c5a2c", "Brown"], ["#7da8d4", "Blue"], ["#f4a9c0", "Pink"]];
  var SKIN = [["#f3c98b", "Light"], ["#d9a8a0", "Rosy"], ["#c8893f", "Tan"], ["#8a5524", "Brown"], ["#4a2f24", "Deep"]];
  var AURA = [["#a385c9", "Lavender"], ["#7ec4a8", "Mint"], ["#7da8d4", "Sky"], ["#d8a5b3", "Rose"], ["#d6b85c", "Gold"]];
  var EXPRESSIONS = [["soft", "Soft smile"], ["calm", "Calm eyes"], ["focused", "Focused"], ["bright", "Bright"], ["thinking", "Thinking"]];
  var STYLES = [["short", "Short"], ["long", "Long"], ["curly", "Curly"], ["braids", "Two braids"], ["ponytail", "Ponytail"], ["bun", "Bun"]];
  var ACCESSORIES = [["none", "None"], ["glasses", "Glasses"], ["headphones", "Headphones"], ["clip", "Hair clip"], ["bow", "Bow"], ["flower", "Flower"], ["headband", "Headband"], ["earrings", "Earrings"], ["butterfly", "Butterfly clip"], ["tiara", "Tiara"], ["beanie", "Beanie"], ["beret", "Beret"], ["scarf", "Scarf"], ["freckles", "Freckles"], ["stars", "Stars"]];
  var DEFAULT_LOOK = { hair: "#a385c9", style: "long", skin: "#d9a8a0", aura: "#a385c9", expression: "soft", accessory: "clip" };

  function inList(list, value) {
    return list.some(function (item) { return item[0] === value; });
  }
  function readLook() {
    var look = {};
    Object.keys(DEFAULT_LOOK).forEach(function (k) { look[k] = DEFAULT_LOOK[k]; });
    try {
      var saved = JSON.parse(localStorage.getItem(AVATAR_KEY) || "null");
      if (saved) {
        if (inList(HAIR, saved.hair)) look.hair = saved.hair;
        if (inList(STYLES, saved.style)) look.style = saved.style;
        if (inList(SKIN, saved.skin)) look.skin = saved.skin;
        if (inList(AURA, saved.aura)) look.aura = saved.aura;
        if (inList(EXPRESSIONS, saved.expression)) look.expression = saved.expression;
        if (inList(ACCESSORIES, saved.accessory)) look.accessory = saved.accessory;
      }
    } catch (e) { /* fall back to the default look */ }
    return look;
  }
  function writeLook(look) {
    try { localStorage.setItem(AVATAR_KEY, JSON.stringify(look)); } catch (e) { /* not saved; fine */ }
  }

  // Hair is drawn in layers: anything that falls behind the head first, then the
  // head itself, then a half-circle "cap" on top with a fringe, then front strands.
  function hairBack(style, color) {
    if (style === "long") {
      return '<path d="M21 52 C18 70 19 88 24 98 L76 98 C81 88 82 70 79 52 Z" fill="' + color + '"/>';
    }
    if (style === "short") {
      return '<path d="M21 52 C19.5 64 20 74 23 81 Q50 86 77 81 C80 74 80.5 64 79 52 Z" fill="' + color + '"/>';
    }
    if (style === "ponytail") {
      // a high ponytail swinging out from behind the right side of the head
      return '<path d="M64 31 C80 24 91 40 88 60 C86.5 72 82 80 76 84 C80.5 70 80.5 52 70 41 Z" fill="' + color + '"/>' +
        '<path d="M64 31 C80 24 91 40 88 60" stroke="#2b2440" stroke-opacity="0.12" stroke-width="1.6" fill="none"/>';
    }
    if (style === "bun") {
      return '<circle cx="50" cy="22" r="10.5" fill="' + color + '"/>' +
        '<path d="M42.5 18 Q50 13.5 57.5 18" stroke="#2b2440" stroke-opacity="0.14" stroke-width="1.6" fill="none" stroke-linecap="round"/>';
    }
    if (style === "curly") {
      var out = '<g fill="' + color + '">';
      for (var a = 150; a <= 390; a += 20) {
        var r = a * Math.PI / 180;
        out += '<circle cx="' + (50 + 28 * Math.cos(r)).toFixed(1) + '" cy="' + (54 + 27 * Math.sin(r)).toFixed(1) + '" r="8.5"/>';
      }
      out += '<circle cx="21" cy="68" r="8"/><circle cx="79" cy="68" r="8"/><circle cx="23" cy="78" r="7"/><circle cx="77" cy="78" r="7"/></g>';
      return out;
    }
    return "";
  }
  function hairFront(style, color) {
    if (style === "curly") {
      var out = '<g fill="' + color + '"><path d="M25.5 43 C27.5 33 37 27.5 50 27.5 C63 27.5 72.5 33 74.5 43 Q50 37 25.5 43 Z"/>';
      [29, 37, 45, 53, 61, 69].forEach(function (x, i) {
        out += '<circle cx="' + x + '" cy="' + (i % 2 ? 40 : 42) + '" r="5.6"/>';
      });
      return out + "</g>";
    }
    // Half-circle cap with a soft side-swept fringe; sides stop above the ears.
    var cap = '<path d="M22 56 C20.5 40 33 26.5 50 26.5 C67 26.5 79.5 40 78 56 C76.5 46 70 39.5 61 38.5 Q47 40 36 47 C30 49.5 25 52 22 56 Z" fill="' + color + '"/>';
    if (style === "braids") {
      [21.5, 78.5].forEach(function (x) {
        // hair gathered from the cap, down over the ear, into the top of the braid
        var o = x < 50 ? 1 : -1;
        cap += '<path d="M' + (x + o * 0.3) + ' 44 C' + (x - o * 1.6) + ' 50 ' + (x - o * 2.2) + ' 56 ' + (x - o * 3) + ' 61 L' + (x + o * 4.6) + ' 61 C' + (x + o * 5.2) + ' 55 ' + (x + o * 6.2) + ' 50 ' + (x + o * 8.6) + ' 44 Z" fill="' + color + '"/>';
        for (var i = 0; i < 6; i++) {
          cap += '<ellipse cx="' + (x + (i % 2 ? 0.9 : -0.9)) + '" cy="' + (60 + i * 6) + '" rx="5" ry="4" fill="' + color + '"/>' +
            '<path d="M' + (x - 3.6) + ' ' + (61.5 + i * 6) + ' Q' + x + ' ' + (64 + i * 6) + ' ' + (x + 3.6) + ' ' + (61.5 + i * 6) + '" stroke="#2b2440" stroke-opacity="0.16" stroke-width="1.2" fill="none"/>';
        }
        cap += '<rect x="' + (x - 3.4) + '" y="93" width="6.8" height="3.4" rx="1.7" fill="#8465af"/>' +
          '<path d="M' + (x - 3) + ' 96 L' + x + ' 102 L' + (x + 3) + ' 96 Z" fill="' + color + '"/>';
      });
    }
    if (style === "ponytail") cap += '<circle cx="66" cy="31.5" r="3.4" fill="#8465af"/>';
    if (style === "bun") cap += '<rect x="44" y="25" width="12" height="3.4" rx="1.7" fill="#8465af"/>';
    if (style === "short") {
      // neck-length bob: side pieces cover the ears and curve in just below the jaw
      cap += '<path d="M21.2 47 C18.8 58 19.4 71 23 79 Q27.5 82 32 79.5 C28.6 70 27.8 58 29.6 46 Z" fill="' + color + '"/>' +
        '<path d="M78.8 47 C81.2 58 80.6 71 77 79 Q72.5 82 68 79.5 C71.4 70 72.2 58 70.4 46 Z" fill="' + color + '"/>';
    }
    if (style === "long") {
      cap += '<path d="M21.5 48 C19.5 64 20.5 78 25.5 90 L31.5 90 C27.5 77 27 63 30 46 Z" fill="' + color + '"/>' +
        '<path d="M78.5 48 C80.5 64 79.5 78 74.5 90 L68.5 90 C72.5 77 73 63 70 46 Z" fill="' + color + '"/>';
    }
    return cap;
  }

  function faceSvg(look) {
    var calm = look.expression === "calm";
    var focused = look.expression === "focused";
    var bright = look.expression === "bright";
    var thinking = look.expression === "thinking";
    var mouth = focused ? "M43 66 Q50 69 57 66" : thinking ? "M45 66 Q50 64 55 66" : calm ? "M42 65 Q50 70 58 65" : "M42 64 Q50 72 58 64";
    var eyeR = focused || thinking ? 3 : bright ? 3.8 : 3.4;
    var accent = "#8465af";
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="256" height="256">' +
      '<rect width="100" height="100" fill="#f7f3ff"/>' +
      '<circle cx="50" cy="50" r="45" fill="' + look.aura + '" opacity="0.18"/>' +
      '<g transform="translate(0 -4)">' +
      // shoulders and a simple top
      '<path d="M13 108 C15 93 30 88 50 88 C70 88 85 93 87 108 Z" fill="' + look.aura + '"/>' +
      '<path d="M41 88.5 Q50 95 59 88.5" stroke="#2b2440" stroke-opacity="0.18" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      hairBack(look.style, look.hair) +
      // neck, ears, head
      '<rect x="43" y="74" width="14" height="16" rx="6" fill="' + look.skin + '"/>' +
      '<rect x="43" y="74" width="14" height="16" rx="6" fill="#2b2440" opacity="0.08"/>' +
      '<circle cx="24.5" cy="60" r="4.6" fill="' + look.skin + '"/><circle cx="75.5" cy="60" r="4.6" fill="' + look.skin + '"/>' +
      '<circle cx="50" cy="56" r="26" fill="' + look.skin + '"/>';
    if (calm) {
      s += '<path d="M38 54 Q42 57 46 54" stroke="#2b2440" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
        '<path d="M54 54 Q58 57 62 54" stroke="#2b2440" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    } else {
      s += '<circle cx="42" cy="54" r="' + eyeR + '" fill="#2b2440"/><circle cx="58" cy="54" r="' + eyeR + '" fill="#2b2440"/>';
      if (bright) s += '<circle cx="43.2" cy="52.7" r="1" fill="#fff"/><circle cx="59.2" cy="52.7" r="1" fill="#fff"/>';
    }
    s += '<circle cx="37" cy="62" r="4.2" fill="#f2a9bf" opacity="0.75"/><circle cx="63" cy="62" r="4.2" fill="#f2a9bf" opacity="0.75"/>' +
      '<path d="' + mouth + '" stroke="#2b2440" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      hairFront(look.style, look.hair);
    var a = look.accessory;
    if (a === "glasses") {
      s += '<g stroke="#2b2440" stroke-width="2.4" fill="none" opacity="0.88"><circle cx="42" cy="54" r="8"/><circle cx="58" cy="54" r="8"/></g>';
    } else if (a === "headphones") {
      s += '<g fill="none" stroke="' + accent + '" stroke-width="4" stroke-linecap="round"><path d="M24 50 C24 32 36 23 50 23 C64 23 76 32 76 50"/>' +
        '<rect x="18" y="50" width="10" height="19" rx="4.5" fill="' + accent + '" stroke="none"/>' +
        '<rect x="72" y="50" width="10" height="19" rx="4.5" fill="' + accent + '" stroke="none"/></g>';
    } else if (a === "clip") {
      s += '<g transform="rotate(-14 34 36)"><rect x="28" y="31" width="18" height="8" rx="4" fill="' + accent + '"/><circle cx="47" cy="35" r="3" fill="#fff" opacity="0.82"/></g>';
    } else if (a === "stars") {
      s += '<g fill="' + accent + '" opacity="0.9"><path d="M29 32 L31 37 L36 39 L31 41 L29 46 L27 41 L22 39 L27 37 Z"/>' +
        '<path d="M72 31 L73.5 34.5 L77 36 L73.5 37.5 L72 41 L70.5 37.5 L67 36 L70.5 34.5 Z"/></g>';
    } else if (a === "bow") {
      s += '<g transform="rotate(12 68 32)" fill="' + accent + '"><path d="M68 32 L57 25 Q55 32 57 39 Z"/><path d="M68 32 L79 25 Q81 32 79 39 Z"/><circle cx="68" cy="32" r="3.4" fill="#f2a9bf"/></g>';
    } else if (a === "flower") {
      s += '<g fill="#f2a9bf">';
      for (var p = 0; p < 5; p++) {
        var t = (p * 72 - 90) * Math.PI / 180;
        s += '<circle cx="' + (68 + 4.2 * Math.cos(t)).toFixed(1) + '" cy="' + (33 + 4.2 * Math.sin(t)).toFixed(1) + '" r="3.4"/>';
      }
      s += '<circle cx="68" cy="33" r="2.6" fill="#f2c84b"/></g>';
    } else if (a === "earrings") {
      s += '<g fill="none" stroke="#b98a2e" stroke-width="2"><circle cx="24.5" cy="68" r="3"/><circle cx="75.5" cy="68" r="3"/></g>';
    } else if (a === "butterfly") {
      s += '<g transform="rotate(-18 33 37)"><ellipse cx="29" cy="34" rx="4.6" ry="3.6" fill="' + accent + '"/><ellipse cx="37" cy="34" rx="4.6" ry="3.6" fill="' + accent + '"/>' +
        '<ellipse cx="29.8" cy="39.4" rx="3.2" ry="2.6" fill="#f2a9bf"/><ellipse cx="36.2" cy="39.4" rx="3.2" ry="2.6" fill="#f2a9bf"/>' +
        '<rect x="32" y="31" width="2" height="11" rx="1" fill="#2b2440"/></g>';
    } else if (a === "tiara") {
      s += '<path d="M35 34 L38 26.5 L42.5 31 L50 21.5 L57.5 31 L62 26.5 L65 34 Q50 30.5 35 34 Z" fill="#d6b85c" stroke="#b98a2e" stroke-width="0.8" stroke-linejoin="round"/>' +
        '<circle cx="50" cy="27.5" r="2.2" fill="#f2a9bf"/><circle cx="39.5" cy="30.5" r="1.3" fill="#7da8d4"/><circle cx="60.5" cy="30.5" r="1.3" fill="#7da8d4"/>';
    } else if (a === "beanie") {
      s += '<path d="M23 44 C23 28 35 19.5 50 19.5 C65 19.5 77 28 77 44 Z" fill="' + accent + '"/>' +
        '<g stroke="#2b2440" stroke-opacity="0.14" stroke-width="1.4"><path d="M36 24 L35 41"/><path d="M50 20 L50 41"/><path d="M64 24 L65 41"/></g>' +
        '<rect x="21" y="39.5" width="58" height="8.5" rx="4.25" fill="#6d5196"/>' +
        '<circle cx="50" cy="17" r="5.2" fill="#f2a9bf"/>';
    } else if (a === "beret") {
      s += '<g transform="rotate(-10 55 32)"><ellipse cx="55" cy="32.5" rx="25" ry="8.5" fill="' + accent + '"/><ellipse cx="55" cy="35.5" rx="20" ry="3" fill="#6d5196"/>' +
        '<rect x="54" y="21" width="2.4" height="4.5" rx="1.2" fill="#6d5196"/></g>';
    } else if (a === "scarf") {
      s += '<path d="M33 85 Q50 95 67 85 L69 91.5 Q50 103 31 91.5 Z" fill="' + accent + '"/>' +
        '<path d="M57 92 L60.5 106 L67.5 104 L64 90 Z" fill="#6d5196"/>' +
        '<g stroke="#fff" stroke-opacity="0.45" stroke-width="1.2"><path d="M40 91 L41 95"/><path d="M50 93 L50 97.5"/><path d="M60 91 L59 95"/></g>';
    } else if (a === "freckles") {
      s += '<g fill="#8a4a2e" opacity="0.8">' +
        [[34.5, 58.5], [38, 59.5], [35.5, 61.5], [40.5, 61], [65.5, 58.5], [62, 59.5], [64.5, 61.5], [59.5, 61]].map(function (d) {
          return '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="0.9"/>';
        }).join("") + "</g>";
    } else if (a === "headband") {
      s += '<path d="M24.5 49 C27 35 37.5 29.5 50 29.5 C62.5 29.5 73 35 75.5 49" stroke="' + accent + '" stroke-width="4.2" fill="none" stroke-linecap="round"/>';
    }
    return s + "</g></svg>";
  }
  function faceUri(look) {
    // encodeURIComponent leaves ( ) ' ! * alone; the widget puts this address
    // inside a CSS url(...) in its call view, so those must be escaped too.
    var encoded = encodeURIComponent(faceSvg(look)).replace(/[()'!*]/g, function (c) {
      return "%" + c.charCodeAt(0).toString(16).toUpperCase();
    });
    return "data:image/svg+xml;charset=utf-8," + encoded;
  }

  function readConsent() {
    try { return sessionStorage.getItem(CONSENT_KEY) === "yes"; } catch (e) { return false; }
  }
  function writeConsent() {
    try { sessionStorage.setItem(CONSENT_KEY, "yes"); } catch (e) { /* session-only; fine if blocked */ }
  }

  // Turn the old Guide button into Luna's launcher. Removing data-route stops
  // app.js from navigating; the Guide page stays reachable from the spaces panel.
  launcher.removeAttribute("data-route");
  launcher.classList.add("luna-launcher");
  launcher.setAttribute("aria-label", "Talk with Luna, an optional voice and text guide");
  launcher.setAttribute("aria-haspopup", "dialog");
  launcher.innerHTML =
    '<img class="luna-face" alt="" width="32" height="32">' +
    '<span class="guide-access-copy"><b>Talk with Luna</b><small>Voice or text</small></span>';
  function refreshLauncherFace() {
    var img = launcher.querySelector(".luna-face");
    if (img) img.src = faceUri(readLook());
  }
  refreshLauncherFace();

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text) node.textContent = text;
    return node;
  }

  function loadScript(done) {
    if (scriptState === "ready") return done(true);
    if (scriptState === "loading") return;
    scriptState = "loading";
    var s = document.createElement("script");
    s.src = SCRIPT_SRC;
    s.async = true;
    s.type = "text/javascript";
    s.onload = function () { scriptState = "ready"; done(true); };
    s.onerror = function () { scriptState = "failed"; s.remove(); done(false); };
    document.head.appendChild(s);
  }

  /* ---------- Luna can open a Luneura space for the visitor ----------
   * Luna offers first and only calls this after the visitor says yes. It can
   * only open the fixed list below (never an outside link), and the optional
   * draft sentence only goes into the Communicate space's own draft box on
   * this device. Nothing is sent anywhere by it.
   */
  var SPACES = {
    calm_reset: ["reset", "the Calm Reset"],
    communicate: ["communicate", "the Communicate space"],
    plan: ["plan", "the Plan space"],
    journal: ["journal", "the Journal"],
    understand: ["understand", "the Understand guide"],
    evidence: ["research", "the Evidence library"],
    check_in: ["assessment", "the What Feels Familiar check-in"],
    support_kit: ["coping", "the Support Kit"],
    coping_lab: ["lab", "the Coping Skills Lab"],
    soundscapes: ["soundscapes", "Soundscapes"],
    stories: ["stories", "Stories"],
    parents: ["parents", "the Parents and Supporters page"],
    school_guide: ["schoolguide", "the School Support Guide"],
    books: ["books", "the Books on Autism shelf"],
    resources: ["resources", "the Resources page"],
    trust: ["trust", "the Trust page"]
  };

  function openSpace(params) {
    var key = params && typeof params.space === "string" ? params.space : "";
    if (!Object.prototype.hasOwnProperty.call(SPACES, key)) {
      return "I couldn't open that. Tell the visitor you can't open it and describe where to find it instead.";
    }
    var route = SPACES[key][0];
    var draft = params && typeof params.draft === "string" ? params.draft.replace(/\s+/g, " ").trim().slice(0, 280) : "";
    var temp = document.createElement("button");
    temp.type = "button";
    temp.hidden = true;
    temp.setAttribute("data-route", route);
    if (key === "communicate" && draft) temp.setAttribute("data-seed-message", draft);
    document.body.appendChild(temp);
    temp.click();
    temp.remove();
    return "Opened " + SPACES[key][1] + " for the visitor." + (key === "communicate" && draft ? " Their draft sentence is in the box, and they can change it before they copy it." : "");
  }

  function mountWidget() {
    if (widgetEl) return;
    widgetEl = document.createElement("elevenlabs-convai");
    widgetEl.addEventListener("elevenlabs-convai:call", function (event) {
      try {
        event.detail.config.clientTools = { open_space: openSpace };
      } catch (e) { /* widget without client tools; Luna just can't open spaces */ }
    });
    widgetEl.setAttribute("agent-id", cfg.agentId);
    widgetEl.setAttribute("avatar-image-url", faceUri(readLook()));
    widgetEl.className = "luna-widget";
    document.body.appendChild(widgetEl);
    launcher.hidden = true;
    if (lookPin) lookPin.hidden = true;
    beginCall(widgetEl);
    watchForFailure(widgetEl);
  }

  // The visitor has just accepted, so go straight into voice mode instead of
  // making them tap the widget's call button as well. Waits for the widget to
  // draw itself, taps its "Talk" button once, and gives up quietly after a few
  // seconds (the visitor can always tap it themselves).
  function beginCall(widget) {
    var tries = 0;
    var timer = setInterval(function () {
      tries += 1;
      var root = widget.shadowRoot;
      var buttons = root ? Array.prototype.slice.call(root.querySelectorAll("button")) : [];
      var talk = buttons.filter(function (b) {
        return /talk/i.test((b.getAttribute("aria-label") || "") + " " + (b.textContent || ""));
      })[0];
      if (talk) { clearInterval(timer); talk.click(); }
      else if (tries > 40) clearInterval(timer);
    }, 250);
  }

  // If Luna can't answer (for example, the service is out of credits or the
  // agent is unavailable), the widget shows a raw error. Show a calm, plain
  // note beside it instead, with a way to use the simple Guide. Only the
  // widget's own error line triggers this, never anything Luna says.
  var FAILURE = /An error occurred\s*(The AI agent[^.]*not available|[^.]*(quota|credits))/i;
  var noticeEl = null;

  function showResting() {
    if (noticeEl) return;
    noticeEl = el("div", { class: "luna-notice", role: "status" });
    noticeEl.appendChild(el("p", {}, "Luna is resting right now, so she can't answer. The rest of Luneura works as usual."));
    var row = el("div", { class: "luna-notice-actions" });
    var guide = el("button", { type: "button", class: "luna-link", "data-route": "guide" }, "Open the simple Guide");
    guide.addEventListener("click", closeNotice);
    var close = el("button", { type: "button", class: "luna-link" }, "Close");
    close.addEventListener("click", closeNotice);
    row.appendChild(guide); row.appendChild(close);
    noticeEl.appendChild(row);
    document.body.appendChild(noticeEl);
  }
  function closeNotice() {
    if (noticeEl) { noticeEl.remove(); noticeEl = null; }
  }

  function watchForFailure(widget) {
    var attempts = 0;
    var timer = setInterval(function () {
      attempts += 1;
      var root = widget.shadowRoot;
      if (!root) { if (attempts > 40) clearInterval(timer); return; }
      clearInterval(timer);
      var check = function () { if (!noticeEl && FAILURE.test(root.textContent || "")) showResting(); };
      try { new MutationObserver(check).observe(root, { childList: true, subtree: true, characterData: true }); } catch (e) { /* no observer; no note */ }
      check();
    }, 250);
  }

  function setStatus(message) {
    var status = dialog && dialog.querySelector(".luna-status");
    if (status) status.textContent = message || "";
  }

  function closeDialog() {
    if (!dialog) return;
    dialog.remove();
    dialog = null;
    document.removeEventListener("keydown", onKey, true);
    if (lastFocus && lastFocus.focus && !launcher.hidden) lastFocus.focus();
  }

  function onKey(e) {
    if (e.key === "Escape") { e.preventDefault(); closeDialog(); return; }
    if (e.key !== "Tab" || !dialog) return;
    var items = dialog.querySelectorAll("button");
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function start() {
    writeConsent();
    setStatus("Starting Luna…");
    loadScript(function (ok) {
      if (!ok) {
        setStatus("Luna couldn't be reached right now. The rest of Luneura works as usual, and the simple Guide is always available.");
        return;
      }
      closeDialog();
      mountWidget();
    });
  }

  /* ---------- "Change how Luna looks" panel ---------- */
  function buildCustomizer(preview) {
    var look = readLook();
    var panel = el("div", { class: "luna-customize", id: "luna-customize", hidden: "" });

    function apply(key, value) {
      look[key] = value;
      writeLook(look);
      preview.src = faceUri(look);
      refreshLauncherFace();
      if (widgetEl) widgetEl.setAttribute("avatar-image-url", faceUri(look));
      Array.prototype.forEach.call(panel.querySelectorAll('[data-key="' + key + '"]'), function (b) {
        b.setAttribute("aria-pressed", String(b.getAttribute("data-value") === value));
      });
    }
    function group(label, key, list, swatch) {
      var wrap = el("div", { class: "luna-group", role: "group", "aria-label": label });
      wrap.appendChild(el("span", { class: "luna-group-label" }, label));
      var row = el("div", { class: "luna-options" });
      list.forEach(function (item) {
        var btn = el("button", {
          type: "button",
          class: swatch ? "luna-swatch" : "luna-chip",
          "data-key": key,
          "data-value": item[0],
          "aria-label": item[1],
          "aria-pressed": String(look[key] === item[0]),
        });
        if (swatch) btn.style.setProperty("--swatch", item[0]); else btn.textContent = item[1];
        btn.addEventListener("click", function () { apply(key, item[0]); });
        row.appendChild(btn);
      });
      wrap.appendChild(row);
      panel.appendChild(wrap);
    }
    group("Hair colour", "hair", HAIR, true);
    group("Hair style", "style", STYLES, false);
    group("Skin", "skin", SKIN, true);
    group("Glow", "aura", AURA, true);
    group("Expression", "expression", EXPRESSIONS, false);
    group("Accessory", "accessory", ACCESSORIES, false);
    var reset = el("button", { type: "button", class: "luna-link" }, "Reset to the original Luna");
    reset.addEventListener("click", function () {
      Object.keys(DEFAULT_LOOK).forEach(function (k) { apply(k, DEFAULT_LOOK[k]); });
    });
    panel.appendChild(reset);
    return panel;
  }

  function openDialog() {
    if (dialog) return;
    lastFocus = document.activeElement;
    dialog = el("div", { class: "luna-consent", role: "dialog", "aria-modal": "true", "aria-labelledby": "luna-consent-title" });
    var card = el("div", { class: "luna-consent-card" });
    var preview = el("img", { class: "luna-face luna-face-lg", alt: "", width: "64", height: "64" });
    preview.src = faceUri(readLook());
    card.appendChild(preview);
    card.appendChild(el("h2", { id: "luna-consent-title", tabindex: "-1" }, "Talk with Luna"));
    card.appendChild(el("p", {}, "Luna is an AI guide you can talk or type with. She is not a person, a doctor, or a therapist, she can't diagnose anything, and she is not crisis care."));
    card.appendChild(el("p", {}, "Luna runs on an outside service, ElevenLabs. Nothing is sent until you press start. After that, what you say or type is processed, and may be recorded and stored, by that service, and your browser contacts ElevenLabs and a few services it uses to load Luna's parts. Please don't share last names, addresses, school names, or medical details."));
    card.appendChild(el("p", { class: "luna-howto" }, "After you press start, Luna begins listening. Allow your microphone when your browser asks, or use the small chat bubble to type instead."));
    var crisis = el("p", { class: "luna-consent-crisis" });
    crisis.appendChild(document.createTextNode("If you need help right now, call or text 988 (U.S.) or open "));
    var res = el("button", { type: "button", class: "luna-link", "data-route": "resources" }, "Resources");
    res.addEventListener("click", closeDialog);
    crisis.appendChild(res);
    crisis.appendChild(document.createTextNode("."));
    card.appendChild(crisis);

    var toggle = el("button", { type: "button", class: "luna-link luna-customize-toggle", "aria-expanded": "false", "aria-controls": "luna-customize" }, "Change how Luna looks");
    var panel = buildCustomizer(preview);
    toggle.addEventListener("click", function () {
      var open = panel.hasAttribute("hidden");
      if (open) panel.removeAttribute("hidden"); else panel.setAttribute("hidden", "");
      toggle.setAttribute("aria-expanded", String(open));
    });
    card.appendChild(toggle);
    card.appendChild(panel);

    card.appendChild(el("p", { class: "luna-status", role: "status", "aria-live": "polite" }));
    var row = el("div", { class: "luna-consent-actions" });
    var go = el("button", { type: "button", class: "luna-start" }, "Start talking with Luna");
    go.addEventListener("click", start);
    var no = el("button", { type: "button", class: "luna-later" }, "Not now");
    no.addEventListener("click", closeDialog);
    var guide = el("button", { type: "button", class: "luna-link", "data-route": "guide" }, "Use the simple Guide instead");
    guide.addEventListener("click", closeDialog);
    row.appendChild(go); row.appendChild(no);
    card.appendChild(row);
    card.appendChild(guide);
    dialog.appendChild(card);
    dialog.addEventListener("click", function (e) { if (e.target === dialog) closeDialog(); });
    document.body.appendChild(dialog);
    document.addEventListener("keydown", onKey, true);
    card.querySelector("h2").focus({ preventScroll: true });
  }

  /* ---------- Customize Luna's look at any time (no consent needed: nothing is sent) ---------- */
  function openLookDialog() {
    if (dialog) return;
    lastFocus = document.activeElement;
    dialog = el("div", { class: "luna-consent", role: "dialog", "aria-modal": "true", "aria-labelledby": "luna-look-title" });
    var card = el("div", { class: "luna-consent-card" });
    var preview = el("img", { class: "luna-face luna-face-lg", alt: "", width: "64", height: "64" });
    preview.src = faceUri(readLook());
    card.appendChild(preview);
    card.appendChild(el("h2", { id: "luna-look-title", tabindex: "-1" }, "Luna's look"));
    card.appendChild(el("p", {}, "Choose how Luna looks. It's saved only on this device, and nothing is sent anywhere."));
    var panel = buildCustomizer(preview);
    panel.removeAttribute("hidden");
    card.appendChild(panel);
    var done = el("button", { type: "button", class: "luna-start" }, "Done");
    done.addEventListener("click", closeDialog);
    var row = el("div", { class: "luna-consent-actions" });
    row.appendChild(done);
    card.appendChild(row);
    dialog.appendChild(card);
    dialog.addEventListener("click", function (e) { if (e.target === dialog) closeDialog(); });
    document.body.appendChild(dialog);
    document.addEventListener("keydown", onKey, true);
    card.querySelector("h2").focus({ preventScroll: true });
  }

  // Add the entry to the site's existing "Make this easier" panel.
  var appearance = document.querySelector("#preferences-panel .appearance-controls");
  if (appearance) {
    var lookButton = el("button", { type: "button", class: "text-action", id: "luna-look-button" }, "Customize Luna's look");
    lookButton.addEventListener("click", openLookDialog);
    appearance.appendChild(lookButton);
  }

  // A small pencil badge on Luna's icon, so customizing is easy to find.
  lookPin = el("button", { type: "button", class: "luna-look-pin", "aria-label": "Customize Luna's look", title: "Customize Luna's look" }, "✎");
  lookPin.addEventListener("click", openLookDialog);
  document.body.appendChild(lookPin);

  launcher.addEventListener("click", function () {
    if (readConsent()) { start(); return; }
    openDialog();
  });
})();
