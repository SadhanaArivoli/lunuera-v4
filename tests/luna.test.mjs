import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (p) => readFile(new URL(p, import.meta.url), "utf8");
const [html, lunaJs, lunaConfig, appJs] = await Promise.all([
  read("../index.html"),
  read("../luna/luna.js"),
  read("../luna/luna-config.js"),
  read("../app.js"),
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
  for (const group of ["Hair colour", "Hair style", "Skin", "Glow", "Expression", "Accessory"]) {
    assert.match(lunaJs, new RegExp(`group\\("${group}"`));
  }
  assert.match(lunaJs, /Reset to the original Luna/);
  assert.match(lunaJs, /inList\(HAIR, saved\.hair\)/);
  assert.match(lunaJs, /inList\(STYLES, saved\.style\)/);
});

test("Luna's face renders every hair style and accessory as plain SVG", () => {
  const faceSvg = new Function(`${lunaJs.slice(lunaJs.indexOf("  function hairBack"), lunaJs.indexOf("  function faceUri"))}; return faceSvg;`)();
  const list = name => [...lunaJs.match(new RegExp(`var ${name} = (\\[.*\\]);`))[1].matchAll(/\["([a-z]+)"/g)].map(m => m[1]);
  const styles = list("STYLES"), accessories = list("ACCESSORIES");
  assert.deepEqual(styles, ["short", "long", "curly", "braids", "ponytail", "bun"]);
  for (const style of styles) for (const accessory of accessories) {
    const svg = faceSvg({ hair: "#a385c9", style, skin: "#d9a8a0", aura: "#a385c9", expression: "soft", accessory });
    assert.match(svg, /^<svg [^>]*>[\s\S]*<\/svg>$/);
    assert.doesNotMatch(svg, /undefined|NaN/, `${style}/${accessory}`);
    assert.equal((svg.match(/<g\b/g) || []).length, (svg.match(/<\/g>/g) || []).length, `${style}/${accessory} groups balanced`);
  }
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
