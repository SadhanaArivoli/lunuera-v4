/*
 * Luna launcher + consent gate for the ElevenLabs conversational agent.
 *
 * Nothing contacts an outside service until the visitor clicks "Start talking
 * with Luna" in the consent dialog. The ElevenLabs embed script is only added
 * to the page after that click, and the choice is remembered for this browser
 * session only. With no agentId configured this file does nothing and the
 * button keeps opening the simple, rule-based Guide page.
 *
 * Luna's look (hair, skin, expression, top, accessories) is the visitor's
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

  /* ---------- Luna's customizable face ---------- */
  var HAIR = [["#a385c9", "Lavender"], ["#4a2f24", "Dark brown"], ["#9c5a2c", "Brown"], ["#8f3b24", "Auburn"], ["#f2c84b", "Blonde"], ["#1c1c1c", "Black"], ["#b9b4bd", "Grey"], ["#7da8d4", "Blue"], ["#f4a9c0", "Pink"]];
  var STYLES = [["short", "Short"], ["long", "Long"], ["curly", "Curly"], ["braids", "Two braids"], ["ponytail", "Ponytail"], ["bun", "Bun"]];
  var SKIN = [["#fbe3d0", "Fair"], ["#f3c98b", "Light"], ["#d9a8a0", "Rosy"], ["#c8893f", "Tan"], ["#8a5524", "Brown"], ["#4a2f24", "Deep"], ["#33201a", "Very deep"]];
  var EXPRESSIONS = [["soft", "Soft smile"], ["calm", "Calm eyes"], ["focused", "Focused"], ["bright", "Bright"], ["thinking", "Thinking"]];
  var TOPS = [["crew", "Plain"], ["collar", "Collar"], ["hoodie", "Hoodie"], ["stripes", "Stripes"]];
  var AURA = [["#c98a6b", "Terracotta"], ["#8fa889", "Sage"], ["#a385c9", "Lavender"], ["#7ec4a8", "Mint"], ["#7da8d4", "Sky"], ["#d8a5b3", "Rose"], ["#d6b85c", "Gold"]];
  var HEADWEAR = [["none", "None"], ["headband", "Headband"], ["tiara", "Tiara"], ["beanie", "Beanie"], ["beret", "Beret"], ["headphones", "Headphones"]];
  var HAIR_ACC = [["none", "None"], ["clip", "Hair clip"], ["bow", "Bow"], ["flower", "Flower"], ["butterfly", "Butterfly"], ["stars", "Stars"]];
  var GLASSES = [["none", "None"], ["round", "Round"], ["square", "Square"], ["cateye", "Cat-eye"]];
  var EARS = [["none", "None"], ["hoops", "Hoops"], ["studs", "Studs"]];
  var NECK = [["none", "None"], ["scarf", "Scarf"], ["necklace", "Necklace"]];
  var FACE = [["none", "None"], ["freckles", "Freckles"]];
  var ACCENT = [["#b06a52", "Terracotta"], ["#8465af", "Purple"], ["#d07a93", "Rose"], ["#6f8a72", "Sage"], ["#c9a03e", "Gold"], ["#5b8fc7", "Sky"]];
  var OPTIONS = {
    hair: HAIR, style: STYLES, skin: SKIN, expression: EXPRESSIONS, top: TOPS, aura: AURA,
    head: HEADWEAR, hairAcc: HAIR_ACC, glasses: GLASSES, ears: EARS, neck: NECK, face: FACE, accent: ACCENT,
  };
  var DEFAULT_LOOK = {
    hair: "#a385c9", style: "long", skin: "#d9a8a0", expression: "soft", top: "crew", aura: "#c98a6b",
    head: "none", hairAcc: "clip", glasses: "none", ears: "none", neck: "none", face: "none", accent: "#b06a52",
  };
  // Looks saved before accessories had their own slots used one "accessory" value.
  var LEGACY_ACCESSORY = {
    glasses: ["glasses", "round"], earrings: ["ears", "hoops"], scarf: ["neck", "scarf"], freckles: ["face", "freckles"],
    headband: ["head", "headband"], tiara: ["head", "tiara"], beanie: ["head", "beanie"], beret: ["head", "beret"], headphones: ["head", "headphones"],
    clip: ["hairAcc", "clip"], bow: ["hairAcc", "bow"], flower: ["hairAcc", "flower"], butterfly: ["hairAcc", "butterfly"], stars: ["hairAcc", "stars"],
  };

  function inList(list, value) {
    return list.some(function (item) { return item[0] === value; });
  }
  function readLook() {
    var look = {};
    Object.keys(DEFAULT_LOOK).forEach(function (k) { look[k] = DEFAULT_LOOK[k]; });
    try {
      var saved = JSON.parse(localStorage.getItem(AVATAR_KEY) || "null");
      if (saved && typeof saved === "object") {
        if (typeof saved.accessory === "string" && !("hairAcc" in saved)) {
          var slot = LEGACY_ACCESSORY[saved.accessory];
          look.hairAcc = "none";
          if (slot) look[slot[0]] = slot[1];
        }
        Object.keys(OPTIONS).forEach(function (k) {
          if (inList(OPTIONS[k], saved[k])) look[k] = saved[k];
        });
      }
    } catch (e) { /* fall back to the default look */ }
    return look;
  }
  function writeLook(look) {
    try { localStorage.setItem(AVATAR_KEY, JSON.stringify(look)); } catch (e) { /* not saved; fine */ }
  }

  var INK = "#2b2440";
  function shade(opacity) { return 'fill="' + INK + '" opacity="' + opacity + '"'; }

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
        '<path d="M64 31 C80 24 91 40 88 60" stroke="' + INK + '" stroke-opacity="0.12" stroke-width="1.6" fill="none"/>';
    }
    if (style === "bun") {
      return '<circle cx="50" cy="22" r="10.5" fill="' + color + '"/>' +
        '<path d="M42.5 18 Q50 13.5 57.5 18" stroke="' + INK + '" stroke-opacity="0.14" stroke-width="1.6" fill="none" stroke-linecap="round"/>';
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
  function hairFront(style, color, tie) {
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
            '<path d="M' + (x - 3.6) + ' ' + (61.5 + i * 6) + ' Q' + x + ' ' + (64 + i * 6) + ' ' + (x + 3.6) + ' ' + (61.5 + i * 6) + '" stroke="' + INK + '" stroke-opacity="0.16" stroke-width="1.2" fill="none"/>';
        }
        cap += '<rect x="' + (x - 3.4) + '" y="93" width="6.8" height="3.4" rx="1.7" fill="' + tie + '"/>' +
          '<path d="M' + (x - 3) + ' 96 L' + x + ' 102 L' + (x + 3) + ' 96 Z" fill="' + color + '"/>';
      });
    }
    if (style === "ponytail") cap += '<circle cx="66" cy="31.5" r="3.4" fill="' + tie + '"/>';
    if (style === "bun") cap += '<rect x="44" y="25" width="12" height="3.4" rx="1.7" fill="' + tie + '"/>';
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

  function topSvg(top, color) {
    var body = "M13 108 C15 93 30 88 50 88 C70 88 85 93 87 108 Z";
    var s = '<path d="' + body + '" fill="' + color + '"/>';
    if (top === "stripes") {
      s += '<clipPath id="luna-top"><path d="' + body + '"/></clipPath><g clip-path="url(#luna-top)" fill="#fff" opacity="0.55">' +
        '<rect x="0" y="93" width="100" height="2.6"/><rect x="0" y="99" width="100" height="2.6"/></g>';
    }
    if (top === "hoodie") {
      s += '<path d="M32 90.5 Q50 79 68 90.5 Q50 97.5 32 90.5 Z" ' + shade(0.18) + '/>' +
        '<g stroke="#fff" stroke-opacity="0.8" stroke-width="1.3" stroke-linecap="round"><path d="M46 93.5 L45.2 101"/><path d="M54 93.5 L54.8 101"/></g>';
    } else if (top === "collar") {
      s += '<path d="M41.5 88 L50 93.5 L45.5 97.5 Z" fill="#fff"/><path d="M58.5 88 L50 93.5 L54.5 97.5 Z" fill="#fff"/>';
    } else {
      s += '<path d="M41 88.5 Q50 95 59 88.5" stroke="' + INK + '" stroke-opacity="0.18" stroke-width="2" fill="none" stroke-linecap="round"/>';
    }
    return s;
  }

  function browsSvg(expression, ink) {
    var pairs = {
      soft: ["M37 45.5 Q41.5 43.5 46 45", "M54 45 Q58.5 43.5 63 45.5"],
      calm: ["M37.5 46.5 Q41.5 45.5 45.5 46.5", "M54.5 46.5 Q58.5 45.5 62.5 46.5"],
      focused: ["M37 44.5 Q41.5 44.5 46 46.5", "M54 46.5 Q58.5 44.5 63 44.5"],
      bright: ["M37 44 Q41.5 41.5 46 43.5", "M54 43.5 Q58.5 41.5 63 44"],
      thinking: ["M37 45.5 Q41.5 44.5 46 45.5", "M54 43.5 Q58.5 40.5 63 43"],
    };
    var p = pairs[expression] || pairs.soft;
    return '<g stroke="' + ink + '" stroke-opacity="0.85" stroke-width="1.9" fill="none" stroke-linecap="round"><path d="' + p[0] + '"/><path d="' + p[1] + '"/></g>';
  }

  function eyesSvg(expression, animate, ink) {
    if (expression === "calm") {
      return '<path d="M38 54 Q42 57 46 54" stroke="' + ink + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
        '<path d="M54 54 Q58 57 62 54" stroke="' + ink + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
    }
    var r = expression === "focused" || expression === "thinking" ? 3 : expression === "bright" ? 3.8 : 3.4;
    var blink = animate ? '<animate attributeName="ry" values="' + r + ';' + r + ';0.4;' + r + '" keyTimes="0;0.93;0.96;1" dur="5.5s" repeatCount="indefinite"/>' : "";
    var s = '<ellipse cx="42" cy="54" rx="' + r + '" ry="' + r + '" fill="' + ink + '">' + blink + '</ellipse>' +
      '<ellipse cx="58" cy="54" rx="' + r + '" ry="' + r + '" fill="' + ink + '">' + blink + '</ellipse>';
    // small catchlights keep the eyes readable on every skin tone
    if (!animate) s += '<circle cx="43.1" cy="52.8" r="' + (expression === "bright" ? 1.1 : 0.8) + '" fill="#fff"/><circle cx="59.1" cy="52.8" r="' + (expression === "bright" ? 1.1 : 0.8) + '" fill="#fff"/>';
    return s;
  }

  function glassesSvg(kind) {
    var g = '<g stroke="' + INK + '" stroke-width="2.1" fill="#fff" fill-opacity="0.18" stroke-linejoin="round" opacity="0.9">';
    if (kind === "round") {
      g += '<circle cx="42" cy="54" r="7"/><circle cx="58" cy="54" r="7"/><path d="M49 53.5 Q50 52.5 51 53.5" fill="none"/>';
    } else if (kind === "square") {
      g += '<rect x="34.5" y="48.5" width="14" height="11" rx="2.6"/><rect x="51.5" y="48.5" width="14" height="11" rx="2.6"/><path d="M48.5 53 L51.5 53" fill="none"/>';
    } else if (kind === "cateye") {
      var lens = '<path d="M34 49.5 Q38 47.5 48.5 48.5 Q49.5 49 49 52 Q48 59.5 42 59.5 Q36 59.5 34.5 53 Q34 51.5 32.5 47.5 Z"/>';
      g += lens + '<g transform="translate(100 0) scale(-1 1)">' + lens + '</g><path d="M49 52.5 L51 52.5" fill="none"/>';
    } else {
      return "";
    }
    return g + "</g>";
  }

  function headwearSvg(kind, accent) {
    if (kind === "headband") {
      return '<path d="M24.5 49 C27 35 37.5 29.5 50 29.5 C62.5 29.5 73 35 75.5 49" stroke="' + accent + '" stroke-width="4.2" fill="none" stroke-linecap="round"/>';
    }
    if (kind === "tiara") {
      return '<path d="M35 34 L38 26.5 L42.5 31 L50 21.5 L57.5 31 L62 26.5 L65 34 Q50 30.5 35 34 Z" fill="#d6b85c" stroke="#b98a2e" stroke-width="0.8" stroke-linejoin="round"/>' +
        '<circle cx="50" cy="27.5" r="2.2" fill="' + accent + '"/><circle cx="39.5" cy="30.5" r="1.3" fill="#7da8d4"/><circle cx="60.5" cy="30.5" r="1.3" fill="#7da8d4"/>';
    }
    if (kind === "beanie") {
      return '<path d="M23 44 C23 28 35 19.5 50 19.5 C65 19.5 77 28 77 44 Z" fill="' + accent + '"/>' +
        '<g stroke="' + INK + '" stroke-opacity="0.14" stroke-width="1.4"><path d="M36 24 L35 41"/><path d="M50 20 L50 41"/><path d="M64 24 L65 41"/></g>' +
        '<rect x="21" y="39.5" width="58" height="8.5" rx="4.25" fill="' + accent + '"/><rect x="21" y="39.5" width="58" height="8.5" rx="4.25" ' + shade(0.18) + '/>' +
        '<circle cx="50" cy="17" r="5.2" fill="#fff" opacity="0.9"/>';
    }
    if (kind === "beret") {
      return '<g transform="rotate(-10 55 32)"><ellipse cx="55" cy="32.5" rx="25" ry="8.5" fill="' + accent + '"/>' +
        '<ellipse cx="55" cy="35.5" rx="20" ry="3" ' + shade(0.2) + '/><rect x="54" y="21" width="2.4" height="4.5" rx="1.2" fill="' + accent + '"/></g>';
    }
    if (kind === "headphones") {
      return '<g fill="none" stroke="' + accent + '" stroke-width="4" stroke-linecap="round"><path d="M24 50 C24 32 36 23 50 23 C64 23 76 32 76 50"/>' +
        '<rect x="18" y="50" width="10" height="19" rx="4.5" fill="' + accent + '" stroke="none"/>' +
        '<rect x="72" y="50" width="10" height="19" rx="4.5" fill="' + accent + '" stroke="none"/></g>';
    }
    return "";
  }

  function hairAccSvg(kind, accent) {
    if (kind === "clip") {
      return '<g transform="rotate(-14 34 36)"><rect x="28" y="31" width="18" height="8" rx="4" fill="' + accent + '"/><circle cx="47" cy="35" r="3" fill="#fff" opacity="0.82"/></g>';
    }
    if (kind === "bow") {
      return '<g transform="rotate(12 68 32)" fill="' + accent + '"><path d="M68 32 L57 25 Q55 32 57 39 Z"/><path d="M68 32 L79 25 Q81 32 79 39 Z"/><circle cx="68" cy="32" r="3.4" fill="#fff" opacity="0.85"/></g>';
    }
    if (kind === "flower") {
      var f = '<g fill="' + accent + '">';
      for (var p = 0; p < 5; p++) {
        var t = (p * 72 - 90) * Math.PI / 180;
        f += '<circle cx="' + (68 + 4.2 * Math.cos(t)).toFixed(1) + '" cy="' + (33 + 4.2 * Math.sin(t)).toFixed(1) + '" r="3.4"/>';
      }
      return f + '<circle cx="68" cy="33" r="2.6" fill="#f2c84b"/></g>';
    }
    if (kind === "butterfly") {
      return '<g transform="rotate(-18 33 37)"><ellipse cx="29" cy="34" rx="4.6" ry="3.6" fill="' + accent + '"/><ellipse cx="37" cy="34" rx="4.6" ry="3.6" fill="' + accent + '"/>' +
        '<ellipse cx="29.8" cy="39.4" rx="3.2" ry="2.6" fill="#fff" opacity="0.75"/><ellipse cx="36.2" cy="39.4" rx="3.2" ry="2.6" fill="#fff" opacity="0.75"/>' +
        '<rect x="32" y="31" width="2" height="11" rx="1" fill="' + INK + '"/></g>';
    }
    if (kind === "stars") {
      return '<g fill="' + accent + '" opacity="0.9"><path d="M29 32 L31 37 L36 39 L31 41 L29 46 L27 41 L22 39 L27 37 Z"/>' +
        '<path d="M72 31 L73.5 34.5 L77 36 L73.5 37.5 L72 41 L70.5 37.5 L67 36 L70.5 34.5 Z"/></g>';
    }
    return "";
  }

  // opts.animate adds a slow blink (only used for the on-page launcher, and only
  // when nobody has asked for reduced motion).
  function luminance(hex) {
    var n = parseInt(hex.slice(1), 16);
    return (0.2126 * (n >> 16 & 255) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255)) / 255;
  }

  function faceSvg(look, opts) {
    var animate = !!(opts && opts.animate);
    // on deeper skin tones, features switch to colours that still stand out
    var deep = luminance(look.skin) < 0.3;
    var ink = deep ? "#100a0c" : INK;
    var lips = deep ? "#f0aab5" : INK;
    var accent = look.accent || DEFAULT_LOOK.accent;
    var mouth = { focused: "M43 66 Q50 69 57 66", thinking: "M45 66 Q50 64 55 66", calm: "M42 65 Q50 70 58 65" }[look.expression] || "M42 64 Q50 72 58 64";
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="256" height="256">' +
      '<rect width="100" height="100" fill="#fbf5ec"/>' +
      '<circle cx="50" cy="50" r="45" fill="' + look.aura + '" opacity="0.22"/>' +
      '<g transform="translate(0 -4)">' +
      topSvg(look.top, look.aura) +
      hairBack(look.style, look.hair) +
      // neck, ears, head
      '<rect x="43" y="74" width="14" height="16" rx="6" fill="' + look.skin + '"/>' +
      '<rect x="43" y="74" width="14" height="16" rx="6" ' + shade(0.1) + '/>' +
      '<circle cx="24.5" cy="60" r="4.6" fill="' + look.skin + '"/><circle cx="75.5" cy="60" r="4.6" fill="' + look.skin + '"/>' +
      '<circle cx="50" cy="56" r="26" fill="' + look.skin + '"/>' +
      // soft shadow the fringe casts on the forehead
      '<clipPath id="luna-head"><circle cx="50" cy="56" r="26"/></clipPath>' +
      '<g clip-path="url(#luna-head)"><g transform="translate(0 2.6)" opacity="0.12">' + hairFront(look.style, INK, INK) + '</g></g>' +
      eyesSvg(look.expression, animate, ink) +
      '<circle cx="37" cy="62" r="4.2" fill="#f2a9bf" opacity="0.75"/><circle cx="63" cy="62" r="4.2" fill="#f2a9bf" opacity="0.75"/>' +
      '<path d="' + mouth + '" stroke="' + lips + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
    if (look.face === "freckles") {
      s += '<g fill="#8a4a2e" opacity="0.8">' +
        [[34.5, 58.5], [38, 59.5], [35.5, 61.5], [40.5, 61], [65.5, 58.5], [62, 59.5], [64.5, 61.5], [59.5, 61]].map(function (d) {
          return '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="0.9"/>';
        }).join("") + "</g>";
    }
    s += hairFront(look.style, look.hair, accent) +
      // a light sheen across the top of the hair
      '<path d="M33.5 34 Q40.5 29.6 48.5 29.2" stroke="#fff" stroke-opacity="0.3" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
      browsSvg(look.expression, deep ? "#100a0c" : INK) +
      glassesSvg(look.glasses);
    if (look.ears === "hoops") {
      s += '<g fill="none" stroke="#b98a2e" stroke-width="2"><circle cx="24.5" cy="68" r="3"/><circle cx="75.5" cy="68" r="3"/></g>';
    } else if (look.ears === "studs") {
      s += '<g fill="' + accent + '" stroke="#fff" stroke-width="0.6"><circle cx="24.5" cy="64.5" r="1.8"/><circle cx="75.5" cy="64.5" r="1.8"/></g>';
    }
    if (look.neck === "scarf") {
      s += '<path d="M33 85 Q50 95 67 85 L69 91.5 Q50 103 31 91.5 Z" fill="' + accent + '"/>' +
        '<path d="M57 92 L60.5 106 L67.5 104 L64 90 Z" fill="' + accent + '"/><path d="M57 92 L60.5 106 L67.5 104 L64 90 Z" ' + shade(0.2) + '/>' +
        '<g stroke="#fff" stroke-opacity="0.45" stroke-width="1.2"><path d="M40 91 L41 95"/><path d="M50 93 L50 97.5"/><path d="M60 91 L59 95"/></g>';
    } else if (look.neck === "necklace") {
      s += '<path d="M42 87.5 Q50 95.5 58 87.5" stroke="#d6b85c" stroke-width="1.1" fill="none"/><circle cx="50" cy="93.4" r="2.2" fill="' + accent + '" stroke="#d6b85c" stroke-width="0.8"/>';
    }
    s += headwearSvg(look.head, accent) + hairAccSvg(look.hairAcc, accent);
    return s + "</g></svg>";
  }
  function faceUri(look, opts) {
    // encodeURIComponent leaves ( ) ' ! * alone; the widget puts this address
    // inside a CSS url(...) in its call view, so those must be escaped too.
    var encoded = encodeURIComponent(faceSvg(look, opts)).replace(/[()'!*]/g, function (c) {
      return "%" + c.charCodeAt(0).toString(16).toUpperCase();
    });
    return "data:image/svg+xml;charset=utf-8," + encoded;
  }
  function prefersStill() {
    return document.documentElement.classList.contains("reduce-motion") ||
      !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function randomLook() {
    var look = {};
    Object.keys(OPTIONS).forEach(function (k) {
      var list = OPTIONS[k];
      look[k] = list[Math.floor(Math.random() * list.length)][0];
    });
    return look;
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
    if (img) img.src = faceUri(readLook(), { animate: !prefersStill() });
  }
  refreshLauncherFace();
  // Stop or restart the blink when "Reduce motion" is switched in Make this easier.
  if (window.MutationObserver) {
    new MutationObserver(refreshLauncherFace).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  }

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
    var surprise = el("button", { type: "button", class: "luna-chip luna-surprise" }, "Surprise me");
    surprise.addEventListener("click", function () {
      var next = randomLook();
      Object.keys(next).forEach(function (k) { apply(k, next[k]); });
    });
    panel.appendChild(surprise);
    group("Hair colour", "hair", HAIR, true);
    group("Hair style", "style", STYLES, false);
    group("Skin", "skin", SKIN, true);
    group("Expression", "expression", EXPRESSIONS, false);
    group("Top", "top", TOPS, false);
    group("Top colour", "aura", AURA, true);
    group("On the head", "head", HEADWEAR, false);
    group("In the hair", "hairAcc", HAIR_ACC, false);
    group("Glasses", "glasses", GLASSES, false);
    group("Ears", "ears", EARS, false);
    group("Around the neck", "neck", NECK, false);
    group("Face", "face", FACE, false);
    group("Accessory colour", "accent", ACCENT, true);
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
    card.appendChild(el("p", {}, "Luna runs on an outside service, ElevenLabs. Nothing is sent until you press start. After that, what you say or type is processed, and may be recorded and stored, by that service and the AI providers it uses, and your browser contacts ElevenLabs and a few services it uses to load Luna's parts. Please don't share last names, addresses, school names, or medical details."));
    card.appendChild(el("p", {}, "Luna is meant for people 13 and older. If you are under 18, ask a parent or guardian before you start."));
    card.appendChild(el("p", { class: "luna-howto" }, "After you press start, Luna begins listening. Allow your microphone when your browser asks, or use the small chat bubble to type instead."));
    var crisis = el("p", { class: "luna-consent-crisis" });
    crisis.appendChild(document.createTextNode("If you need help right now, call or text 988 (U.S.), call 116 123 (UK and Ireland), or open "));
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
    var card = el("div", { class: "luna-consent-card luna-look-card" });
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
