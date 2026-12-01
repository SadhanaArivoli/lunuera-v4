import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (p) => readFile(new URL(p, import.meta.url), "utf8");
const [html, lunaJs, lunaConfig, appJs, lunaCss] = await Promise.all([
  read("../index.html"),
  read("../luna/luna.js"),
  read("../luna/luna-config.js"),
  read("../app.js"),
  read("../luna/luna.css"),
]);

test("index.html loads Luna's files locally but never an outside script directly", () => {
  assert.match(html, /luna\/luna\.css/);
  assert.match(html, /luna\/luna-config\.js/);
  assert.match(html, /luna\/luna\.js/);
  assert.doesNotMatch(html, /elevenlabs|unpkg\.com/i);
});

test("the ElevenLabs embed is only added after the visitor agrees", () => {
  // The widget script is a local, pinned copy, and is only added inside loadScript, which only start() calls.
  assert.doesNotMatch(lunaJs, /unpkg\.com|https?:\/\/[^"]*elevenlabs/);
  assert.match(lunaJs, /vendor\/elevenlabs-convai\/index\.js/);
  assert.match(lunaJs, /function start\(\)[\s\S]*loadScript/);
  assert.match(lunaJs, /launcher\.addEventListener\("click"[\s\S]*openDialog\(\)/);
  assert.match(lunaJs, /Not now/);
});

test("consent is session-only and the avatar look is device-only, both under the luneura-v4 prefix", () => {
  assert.match(lunaJs, /sessionStorage\.(get|set)Item\(CONSENT_KEY/);
  assert.doesNotMatch(lunaJs, /localStorage\.[a-zA-Z]+\(CONSENT_KEY/);
  assert.match(lunaJs, /luneura-v4-luna-consent/);
  assert.match(lunaJs, /luneura-v4-luna-avatar/);
  // Clear-all-data in My Luneura removes every luneura-v4- key, including the look.
  assert.match(appJs, /startsWith\("luneura-v4-"\)/);
});

test("Luna's look can be customized and is limited to known options", () => {
  for (const group of ["Hair colour", "Hair style", "Skin", "Expression", "Top", "Top colour", "On the head", "In the hair", "Glasses", "Ears", "Around the neck", "Face", "Accessory colour"]) {
    assert.match(lunaJs, new RegExp(`group\\("${group}"`));
  }
  assert.match(lunaJs, /Reset to the original Luna/);
  assert.match(lunaJs, /Surprise me/);
  assert.match(lunaJs, /if \(inList\(OPTIONS\[k\], saved\[k\]\)\) look\[k\] = saved\[k\];/);
});

// Load the avatar code (pure functions, no DOM) so it can be exercised directly.
const avatar = (() => {
  const code = lunaJs.slice(lunaJs.indexOf("  var HAIR = "), lunaJs.indexOf("  function prefersStill"));
  const store = new Map();
  const localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
  const api = new Function("localStorage", "AVATAR_KEY", `${code}; return { faceSvg, readLook, OPTIONS, DEFAULT_LOOK };`)(localStorage, "luneura-v4-luna-avatar");
  return { ...api, store };
})();

test("Luna's face renders every option in every slot as well-formed SVG", () => {
  const { faceSvg, OPTIONS, DEFAULT_LOOK } = avatar;
  assert.deepEqual(OPTIONS.style.map(o => o[0]), ["short", "long", "curly", "braids", "ponytail", "bun"]);
  const check = (look, label) => {
    const svg = faceSvg(look, { animate: true });
    assert.match(svg, /^<svg [^>]*>[\s\S]*<\/svg>$/, label);
    assert.doesNotMatch(svg, /undefined|NaN|null/, label);
    assert.equal((svg.match(/<g\b/g) || []).length, (svg.match(/<\/g>/g) || []).length, `${label}: groups balanced`);
  };
  for (const [key, list] of Object.entries(OPTIONS)) {
    for (const [value] of list) for (const [style] of OPTIONS.style) check({ ...DEFAULT_LOOK, style, [key]: value }, `${key}=${value}/${style}`);
  }
});

test("accessories can be combined, one per slot", () => {
  const svg = avatar.faceSvg({ ...avatar.DEFAULT_LOOK, head: "beanie", glasses: "round", face: "freckles", ears: "studs", neck: "scarf", hairAcc: "bow" });
  for (const mark of ['cx="50" cy="17"', 'cx="42" cy="54" r="7"', 'cx="34.5" cy="58.5"', 'cx="24.5" cy="64.5"', "M33 85 Q50 95 67 85", "M68 32 L57 25"]) {
    assert.ok(svg.includes(mark), `missing ${mark}`);
  }
});

test("looks saved with the old single accessory are carried over", () => {
  const { readLook, store } = avatar;
  store.set("luneura-v4-luna-avatar", JSON.stringify({ hair: "#1c1c1c", skin: "#d9a8a0", accessory: "glasses" }));
  assert.equal(readLook().glasses, "round");
  assert.equal(readLook().hairAcc, "none");
  store.set("luneura-v4-luna-avatar", JSON.stringify({ accessory: "none" }));
  assert.equal(readLook().hairAcc, "none");
  store.set("luneura-v4-luna-avatar", JSON.stringify({ accessory: "beanie", hair: "<script>" }));
  assert.equal(readLook().head, "beanie");
  assert.equal(readLook().hair, avatar.DEFAULT_LOOK.hair);
});

test("the launcher blink and sway respect reduced motion", () => {
  assert.match(lunaJs, /faceUri\(readLook\(\), \{ animate: !prefersStill\(\) \}\)/);
  assert.match(lunaJs, /classList\.contains\("reduce-motion"\)/);
  assert.match(lunaCss, /@media \(prefers-reduced-motion: no-preference\)[\s\S]*html:not\(\.reduce-motion\) \.luna-launcher \.luna-face/);
});

test("Luna can be switched off by clearing the agent id", () => {
  assert.match(lunaConfig, /agentId:\s*"/);
  assert.match(lunaJs, /if \(!cfg\.agentId/);
});

test("the consent dialog offers a way out and crisis information", () => {
  assert.match(lunaJs, /988/);
  assert.match(lunaJs, /Use the simple Guide instead/);
  assert.match(lunaJs, /Escape/);
});

test("Trust page discloses Luna's outside processing", () => {
  assert.match(appJs, /Luna, the optional voice and text guide/);
  assert.match(appJs, /ElevenLabs/);
  assert.match(appJs, /only after you agree/);
});

test("Luna's look can be changed any time from the preferences panel without contacting anything", () => {
  assert.match(lunaJs, /Customize Luna's look/);
  assert.match(lunaJs, /#preferences-panel \.appearance-controls/);
  assert.match(lunaJs, /function openLookDialog\(\)[\s\S]*?nothing is sent anywhere/);
});

test("Luna can only open a fixed list of Luneura spaces and never an outside link", () => {
  assert.match(lunaJs, /clientTools = \{ open_space: openSpace \}/);
  assert.match(lunaJs, /hasOwnProperty\.call\(SPACES, key\)/);
  assert.match(lunaJs, /setAttribute\("data-route", route\)/);
  // The tool navigates by data-route only: no window.location, no outside URLs, no eval.
  const toolSource = lunaJs.slice(lunaJs.indexOf("function openSpace"), lunaJs.indexOf("function mountWidget"));
  assert.doesNotMatch(toolSource, /window\.open|location\.|https?:|eval\(|innerHTML/);
  // The draft is length-limited and only ever stored via the site's own data-seed-message path.
  assert.match(toolSource, /slice\(0, 280\)/);
});

test("the launcher carries an obvious pencil badge that opens the look customizer", () => {
  assert.match(lunaJs, /luna-look-pin/);
  assert.match(lunaJs, /lookPin\.addEventListener\("click", openLookDialog\)/);
});

test("a calm 'Luna is resting' note replaces a raw widget failure, triggered only by the widget's own error line", () => {
  assert.match(lunaJs, /Luna is resting right now/);
  assert.match(lunaJs, /var FAILURE = \/An error occurred/);
  assert.match(lunaJs, /watchForFailure\(widgetEl\)/);
  assert.match(lunaJs, /data-route": "guide"/);
});
