/*
 * Page translation that runs on this device, using the browser's built-in translator
 * (the Translator API in current Chrome and Edge). Nothing is sent to a Luneura server,
 * and the page address is not sent to any translation website.
 *
 * It translates visible text one block at a time. Menus and labels that Luneura already
 * translates by hand (marked data-i18n) are left alone, and so are names, email
 * addresses, short day and month abbreviations and anything marked translate="no".
 * The first time a language is used, the browser may download a small language pack.
 */
(function () {
  "use strict";

  var SKIP = [
    "script", "style", "noscript", "code", "pre", "textarea", "input", "select", "svg",
    "[contenteditable]", "[translate='no']", "#journal-text", "a[href^='mailto:']",
    ".language-controls", ".luna-consent", "elevenlabs-convai", "[data-i18n]"
  ].join(",");
  var NAMES = /^(luneura|luna|elevenlabs|spotify|amazon|asdrp|google|chrome|edge|safari|firefox|iep|504)$/i;
  var SHORT_DATES = /^(sun|mon|tue|wed|thu|fri|sat|jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\.?$/i;
  var MESSAGES = {
    en: {
      working: "Translating this page on your device…",
      download: "Downloading the language pack…",
      done: "Translated on this device. Some words may be wrong.",
      unsupported: "Your browser cannot translate pages on this device. Use your browser's own Translate option instead (right-click the page).",
      failed: "The page could not be translated. Try again, or use your browser's own Translate option."
    },
    es: {
      working: "Traduciendo esta página en tu dispositivo…",
      download: "Descargando el paquete de idioma…",
      done: "Traducido en este dispositivo. Algunas palabras pueden ser incorrectas.",
      unsupported: "Tu navegador no puede traducir páginas en este dispositivo. Usa la opción Traducir de tu navegador.",
      failed: "No se pudo traducir la página. Inténtalo de nuevo o usa la opción Traducir de tu navegador."
    },
    fr: {
      working: "Traduction de cette page sur votre appareil…",
      download: "Téléchargement du module de langue…",
      done: "Traduit sur cet appareil. Certains mots peuvent être inexacts.",
      unsupported: "Votre navigateur ne peut pas traduire les pages sur cet appareil. Utilisez l'option Traduire de votre navigateur.",
      failed: "La page n'a pas pu être traduite. Réessayez ou utilisez l'option Traduire de votre navigateur."
    }
  };

  // Decide whether a piece of text is worth sending to the translator.
  function shouldTranslateText(text) {
    var t = String(text || "").trim();
    if (t.length < 3) return false;
    if (!/[A-Za-z]{2,}/.test(t)) return false;
    if (/@|https?:\/\//i.test(t)) return false;
    if (NAMES.test(t) || SHORT_DATES.test(t)) return false;
    if (/^[A-Z0-9 .:·&/+-]{1,6}$/.test(t)) return false;
    return true;
  }

  var target = "en";
  var enginePromise = null;
  var engineLang = null;
  var runId = 0;
  var touched = new Set();
  var done = new WeakSet();
  var original = new WeakMap();
  var cache = new Map();
  var observer = null;
  var timer = null;
  var statusEl = null;

  function supported() { return typeof window.Translator === "function"; }

  function say(key) {
    var set = MESSAGES[target] || MESSAGES.en;
    var text = key ? (set[key] || MESSAGES.en[key]) : "";
    if (!statusEl) {
      var host = document.querySelector(".language-controls");
      if (!host) return;
      statusEl = document.createElement("p");
      statusEl.className = "translate-status";
      statusEl.setAttribute("role", "status");
      statusEl.setAttribute("translate", "no");
      host.appendChild(statusEl);
    }
    statusEl.textContent = text;
  }

  function textNodes() {
    var roots = document.querySelectorAll("main, header, .site-footer, #preferences-panel");
    var found = [];
    roots.forEach(function (root) {
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      var node;
      while ((node = walker.nextNode())) {
        var parent = node.parentElement;
        if (!parent || done.has(node) || !shouldTranslateText(node.nodeValue)) continue;
        if (parent.closest(SKIP)) continue;
        found.push(node);
      }
    });
    return found;
  }

  // Creating a translator can download a language pack, and the browser only allows that
  // while the click that asked for it is still fresh. So this is called straight from the
  // click, before anything else waits, and the same translator is reused afterwards.
  function getTranslator(lang) {
    if (enginePromise && engineLang === lang) return enginePromise;
    engineLang = lang;
    enginePromise = window.Translator.create({
      sourceLanguage: "en",
      targetLanguage: lang,
      monitor: function (m) {
        m.addEventListener("downloadprogress", function (e) {
          if (!statusEl || !e || typeof e.loaded !== "number") return;
          var set = MESSAGES[target] || MESSAGES.en;
          statusEl.textContent = set.download + " " + Math.round(e.loaded * 100) + "%";
        });
      }
    }).catch(function (error) {
      enginePromise = null;
      engineLang = null;
      throw error;
    });
    return enginePromise;
  }

  async function translateNode(node, lang, engine) {
    var raw = node.nodeValue;
    var lead = raw.match(/^\s*/)[0];
    var trail = raw.match(/\s*$/)[0];
    var core = raw.trim();
    var key = lang + "|" + core;
    var out = cache.get(key);
    if (out === undefined) {
      out = await engine.translate(core);
      cache.set(key, out);
    }
    if (!node.isConnected || node.nodeValue !== raw) return;
    original.set(node, raw);
    touched.add(node);
    done.add(node);
    node.nodeValue = lead + out + trail;
  }

  async function translateNew() {
    if (target === "en") return;
    var id = ++runId;
    var nodes = textNodes();
    if (!nodes.length) return;
    var engine;
    say("working");
    try { engine = await getTranslator(target); }
    catch (e) { say(e && e.name === "NotSupportedError" ? "unsupported" : "failed"); return; }
    try {
      for (var i = 0; i < nodes.length; i += 6) {
        if (id !== runId) return;
        await Promise.all(nodes.slice(i, i + 6).map(function (n) { return translateNode(n, target, engine); }));
      }
      if (id === runId) say("done");
    } catch (e) {
      say("failed");
    }
  }

  function restoreEnglish() {
    runId++;
    touched.forEach(function (node) {
      if (node.isConnected && original.has(node)) node.nodeValue = original.get(node);
      done.delete(node);
    });
    touched.clear();
    say("");
  }

  function watch() {
    if (observer || !document.body) return;
    observer = new MutationObserver(function () {
      if (target === "en") return;
      clearTimeout(timer);
      timer = setTimeout(translateNew, 250);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  // Called when someone picks a language (a click, so the browser may download a pack).
  async function setLanguage(lang) {
    var wasTranslated = target !== "en";
    if (wasTranslated) restoreEnglish();
    target = lang || "en";
    document.documentElement.lang = target;
    if (target === "en") { say(""); return true; }
    if (!supported()) { say("unsupported"); return false; }
    watch();
    getTranslator(target).catch(function () {});
    await translateNew();
    return true;
  }

  // Called on page load with the saved language. Only translates when no download is needed.
  async function init(lang) {
    if (!lang || lang === "en" || !supported()) return;
    try {
      var availability = await window.Translator.availability({ sourceLanguage: "en", targetLanguage: lang });
      if (availability !== "available") return;
    } catch (e) { return; }
    target = lang;
    watch();
    await translateNew();
  }

  var api = { setLanguage: setLanguage, init: init, supported: supported, shouldTranslateText: shouldTranslateText };
  if (typeof window !== "undefined") window.PageTranslate = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
