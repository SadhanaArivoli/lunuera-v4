const main = document.querySelector("#scene-main");
const live = document.querySelector(".live-region");

// ---- storage helpers -------------------------------------------------------
function readJSON(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch { return fallback; }
}
function writeJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

// ---- Intentional personal knowledge -------------------------------------------
// One coherent store for fragments the user explicitly chooses to keep. Existing
// saved research/resources/stories and reusable cards remain in their established
// stores and are read into the scrapbook as intentional saved content.
function personalKnowledge(){
  const raw=readJSON("luneura-v4-personal-knowledge",[]);
  return Array.isArray(raw)?raw.filter(item=>item&&item.id&&item.type).map(item=>Object.assign({},item,{text:item.text??item.body??"",note:item.note||item.detail||"",source:item.source||item.label||"My Luneura"})):[];
}
function savePersonalKnowledge(items){writeJSON("luneura-v4-personal-knowledge",items);}
function keepKnowledge(item){
  item=Object.assign({},item,{text:item.text??item.body??"",note:item.note||item.detail||"",source:item.source||item.label||"My Luneura"});
  const items=personalKnowledge(),existing=items.find(x=>x.type===item.type&&x.sourceId===item.sourceId);
  if(existing){Object.assign(existing,item,{id:existing.id,createdAt:existing.createdAt});}
  else items.push(Object.assign({id:`memory-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,createdAt:new Date().toISOString(),note:"",order:items.length},item));
  savePersonalKnowledge(items);return existing?.id||items[items.length-1].id;
}
function removeKnowledge(id){savePersonalKnowledge(personalKnowledge().filter(item=>item.id!==id));}
function knowledgeByType(type){return personalKnowledge().filter(item=>item.type===type).sort((a,b)=>(a.order||0)-(b.order||0));}
function isKnowledgeKept(type,sourceId){return personalKnowledge().some(item=>item.type===type&&item.sourceId===sourceId);}
function escapeHTML(value=""){return String(value).replace(/[&<>'"]/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"})[char]);}
function scrapbookSettings(){const s=Object.assign({title:"My Luneura",subtitle:"My private planner, scrapbook, and collection",cover:"linen",accent:"terracotta",paper:"warm",type:"editorial",tabs:"paper",tape:"linen",bookmark:"coral",decor:"botanical",density:"cozy",startPage:1,customizerOpen:false,lastPage:0},readJSON("luneura-v4-scrapbook-settings",{}));const coverMap={honey:"warm",peach:"warm",sage:"cloth",sky:"paper"},paperMap={cream:"warm",white:"plain",linen:"lined"},accentMap={sage:"green",deep:"ink"};s.cover=coverMap[s.cover]||s.cover;s.paper=paperMap[s.paper]||s.paper;s.accent=accentMap[s.accent]||s.accent;return s;}

// ---- Journal ---------------------------------------------------------------
// Real multi-entry journal: dated entries, browsable, customizable paper.
// Entries are local-only. One legacy key ("...journal-draft") is migrated
// into the first entry the first time the new format is read.
let sessionJournalEntries = [];
function journalPrivacyMode(){
  const saved=localStorage.getItem("luneura-v4-journal-privacy-choice");
  if(saved==="device") return "device";
  if(sessionStorage.getItem("luneura-v4-journal-session")==="true") return "session";
  if(localStorage.getItem("luneura-v4-journal-entries")||localStorage.getItem("luneura-v4-journal-draft")) return "device";
  return null;
}
function writeJournalEntries(entries){
  if(journalPrivacyMode()==="session") sessionJournalEntries=entries;
  else writeJSON("luneura-v4-journal-entries",entries);
}
function journalEntries() {
  if(journalPrivacyMode()==="session") return sessionJournalEntries;
  let entries = readJSON("luneura-v4-journal-entries", null);
  if (entries === null) {
    const legacy = localStorage.getItem("luneura-v4-journal-draft");
    entries = legacy && legacy.trim() ? [{ id: "e0", date: new Date().toISOString(), text: legacy }] : [];
    if(legacy&&legacy.trim()) writeJournalEntries(entries);
  }
  return entries;
}
function journalPrivacyChoice(){return `<aside class="privacy-choice" role="dialog" aria-labelledby="privacy-choice-h" aria-describedby="privacy-choice-d"><span class="privacy-choice-tab">Before private writing</span><h2 id="privacy-choice-h">Where should this journal live?</h2><p id="privacy-choice-d">Device saving uses this browser profile. If other people use the same profile, they may be able to open your writing.</p><div><button class="primary-action" data-journal-privacy="device"><strong>Save on this device</strong><small>Keep entries after this tab closes</small></button><button class="text-action" data-journal-privacy="session"><strong>Use without saving</strong><small>Writing disappears on refresh or close</small></button></div><button class="text-action" data-route="trust">Learn exactly how privacy works →</button></aside>`;}
function journalSettings() {
  return Object.assign({ cover: "#b06a52", paper: "lined", tint: "#fbf7ee", font: "clean", marker: "sunrise" }, readJSON("luneura-v4-journal-settings", {}));
}
let activeEntryId = null;
const JOURNAL_STICKERS = [
  ["calm","icon:calm","Calm"],["happy","icon:happy","Happy"],["tender","icon:tender","Tender"],["overwhelmed","icon:overwhelmed","Overwhelmed"],["sad","icon:sad","Sad"],["frustrated","icon:frustrated","Frustrated"],["hopeful","icon:hopeful","Hopeful"],
  ["flower","icon:flower","Flower"],["star","icon:star","Star"],["leaf","icon:leaf","Leaf"],["moon","icon:moon","Moon"],["bubbles","icon:bubbles","Bubbles"],["bow","icon:bow","Bow"]
  ,["heart-icon","icon:heart","Heart outline"],["sparkle-icon","icon:sparkle","Sparkle outline"],["sun-icon","icon:sun","Sun outline"],["cloud-icon","icon:cloud","Cloud outline"]
];
function journalStickerVisual(item){const icon=item[1].replace("icon:","");if(!item[1].startsWith("icon:"))return `<span>${item[1]}</span>`;const face=(mouth,extra="")=>`<circle cx="12" cy="12" r="9"/><path d="M9 10h.01M15 10h.01"/>${mouth}${extra}`;const paths={calm:face(`<path d="M8 15c2.5 1.5 5.5 1.5 8 0"/>`,`<path d="M7.5 9.5 9 9M15 9l1.5.5"/>`),happy:face(`<path d="M8 14s1.5 3 4 3 4-3 4-3"/>`),tender:face(`<path d="M9 15c2 1 4 1 6 0"/>`,`<path d="M7 7.8 9 9l2-1.2M13 7.8 15 9l2-1.2"/>`),overwhelmed:face(`<path d="M8 16c2-2 6-2 8 0"/>`,`<path d="m7.5 8 3 3m0-3-3 3m6-3 3 3m0-3-3 3"/>`),sad:face(`<path d="M8 17c2-2.3 6-2.3 8 0"/>`),frustrated:face(`<path d="M8 16h8"/>`,`<path d="m7.5 8 3 1M16.5 8l-3 1"/>`),hopeful:`<path d="M5 17h11a4 4 0 0 0 .3-8A6 6 0 0 0 5 7.5 4.8 4.8 0 0 0 5 17Z"/><path d="M17 4v-2M20 5l1.5-1.5M20 8h2"/>`,flower:`<circle cx="12" cy="12" r="2"/><path d="M12 10c-3-5 3-6 2 0 5-3 6 3 0 2 3 5-3 6-2 0-5 3-6-3 0-2-3-5 3-6 2 0Z"/>`,star:`<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/>`,leaf:`<path d="M20 4C12 4 5 7 5 14c0 3 2 5 5 5 7 0 10-7 10-15Z"/><path d="M5 20c3-5 7-8 12-11"/>`,moon:`<path d="M20 15.5A9 9 0 0 1 8.5 4 9 9 0 1 0 20 15.5Z"/>`,bubbles:`<circle cx="8" cy="15" r="4"/><circle cx="16" cy="8" r="3"/><circle cx="18" cy="17" r="2"/>`,bow:`<path d="M12 11C8 6 3 6 3 10s5 4 9 1Zm0 0c4-5 9-5 9-1s-5 4-9 1Z"/><circle cx="12" cy="11" r="2"/><path d="m10.5 13-2 7 3.5-2 3.5 2-2-7"/>`,heart:`<path d="M12 20.3 4.4 13A5 5 0 0 1 11.5 6L12 6.6l.5-.6a5 5 0 0 1 7.1 7Z"/>`,sparkle:`<path d="m12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6Z"/><path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7Z"/>`,sun:`<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>`,cloud:`<path d="M6 18h11a4 4 0 0 0 .3-8A6 6 0 0 0 6 8.5 4.8 4.8 0 0 0 6 18Z"/>`};return `<svg class="journal-line-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[icon]}</svg>`;}
function journalStickerMarkup(entry){return (entry?.stickers||[]).map((sticker,index)=>{const item=JOURNAL_STICKERS.find(([id])=>id===sticker.kind)||JOURNAL_STICKERS[0];return `<button class="journal-entry-sticker sticker-${sticker.kind}" data-journal-sticker-id="${sticker.id}" style="--sticker-x:${sticker.x}%;--sticker-y:${sticker.y}%;--sticker-r:${sticker.rotation||0}deg;--sticker-z:${index+2}" aria-label="${item[2]} sticker. Drag to move; double click to remove." title="Drag to move · double-click to remove">${journalStickerVisual(item)}</button>`;}).join("");}

// ---- Journal word patterns ---------------------------------------------------
// Deterministic, no AI: a word counts only if it shows up in 2+ *different* entries
// (never a single mention treated as a pattern), after stripping common filler words
// that would otherwise dominate any journal's word counts without meaning anything.
const JOURNAL_STOPWORDS = new Set(["the","a","an","and","or","but","is","was","were","be","been","being","to","of","in","on","at","for","with","this","that","these","those","its","it's","i'm","i've","i'll","i'd","my","me","we","us","you","your","you're","he","she","they","them","his","her","our","their","as","so","if","not","no","do","does","did","have","has","had","having","will","would","can","could","should","just","like","up","out","about","into","than","then","when","what","who","how","there","here","all","some","more","very","really","get","got","go","going","went","felt","feel","feeling","feelings","today","day","one","also","still","because","even","much","many","things","thing","kind","sort","little","was","were","been","that's","don't","didn't","wasn't","really"]);
function journalWordCounts(entries) {
  const perWordEntries = new Map();
  entries.forEach(entry => {
    const seenInEntry = new Set();
    (entry.text || "").toLowerCase().replace(/[^a-z0-9'\s]/g, " ").split(/\s+/).filter(Boolean).forEach(w => {
      if (w.length < 4 || JOURNAL_STOPWORDS.has(w) || seenInEntry.has(w)) return;
      seenInEntry.add(w);
      if (!perWordEntries.has(w)) perWordEntries.set(w, new Set());
      perWordEntries.get(w).add(entry.id);
    });
  });
  return Array.from(perWordEntries.entries())
    .map(([word, ids]) => ({ word, count: ids.size }))
    .filter(w => w.count >= 2)
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}
function journalPatternsPanel() {
  const entries = journalEntries();
  if (entries.length < 3) return "";
  const words = journalWordCounts(entries);
  if (!words.length) return `<div class="journal-patterns"><span class="journal-patterns-tape" aria-hidden="true"></span><h2>Words that come up often</h2><p class="journal-patterns-note">Nothing has repeated across entries yet — that's normal this early on.</p></div>`;
  const maxCount = words[0].count, minCount = words[words.length - 1].count;
  const cloud = words.map((w, i) => {
    const t = maxCount === minCount ? 1 : (w.count - minCount) / (maxCount - minCount);
    const size = Math.round(13 + t * 12);
    const opacity = (0.55 + t * 0.45).toFixed(2);
    return `<span class="journal-word" style="--jw-size:${size}px;--jw-opacity:${opacity};--jw-rot:${(i % 2 ? 1 : -1) * (i % 3)}deg" title="Written in ${w.count} entries">${w.word}</span>`;
  }).join("");
  return `<div class="journal-patterns">
    <span class="journal-patterns-tape" aria-hidden="true"></span>
    <h2>Words that come up often</h2>
    <p class="journal-patterns-note">From your ${entries.length} saved entries — sized by how often each word repeats. Not an interpretation, just what recurs.</p>
    <div class="journal-word-cloud" role="list" aria-label="Recurring words in your journal">${cloud}</div>
  </div>`;
}

function journalPreviewSvg() {
  return `<svg class="jp-preview" viewBox="0 0 340 260" aria-hidden="true">
    <defs><linearGradient id="jp-shadow" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#000" stop-opacity=".16"/><stop offset="100%" stop-color="#000" stop-opacity="0"/></linearGradient></defs>
    <ellipse cx="175" cy="240" rx="140" ry="14" fill="url(#jp-shadow)"/>
    <g transform="rotate(-3 170 130)">
      <path d="M20 20 Q170 2 320 20 L316 232 Q170 250 24 232Z" fill="#f6efdd"/>
      <path d="M170 12 L166 244" stroke="#e4d8b8" stroke-width="1.4"/>
      <g stroke="#cbbd93" stroke-width="1" opacity=".7">
        <line x1="40" y1="60" x2="152" y2="54"/><line x1="40" y1="82" x2="152" y2="76"/><line x1="40" y1="104" x2="140" y2="99"/>
        <line x1="188" y1="52" x2="300" y2="58"/><line x1="188" y1="74" x2="300" y2="80"/><line x1="188" y1="96" x2="286" y2="101"/>
      </g>
      <path class="jp-ink" d="M44 132 Q70 126 96 133 Q118 139 146 130" fill="none" stroke="#3d4a44" stroke-width="2.2" stroke-linecap="round"/>
      <path class="jp-ink jp-ink-b" d="M44 154 Q80 148 128 155" fill="none" stroke="#3d4a44" stroke-width="2.2" stroke-linecap="round"/>
    </g>
    <path d="M300 6 L316 6 L316 76 L308 66 L300 76Z" fill="var(--journal-cover, #b06a52)"/>
  </svg>`;
}

function journalScene() {
  const entries = journalEntries().slice().sort((a, b) => new Date(b.date) - new Date(a.date));
  if (!activeEntryId && entries.length) activeEntryId = entries[0].id;
  const active = entries.find(e => e.id === activeEntryId);
  const settings = journalSettings();
  const fmt = iso => new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

  if(!journalPrivacyMode()) return `<section class="scene journal-experience" aria-labelledby="journal-h"><header class="exp-head"><p class="exp-kicker">The journal</p><h1 id="journal-h">Your journal, actually yours</h1><p class="exp-lede">Write freely. Nothing is scored or interpreted. First, choose whether this browser should keep your writing.</p></header>${journalPrivacyChoice()}<button class="return-home" data-route="home">Return home</button></section>`;

  return `<section class="scene journal-experience" aria-labelledby="journal-h" style="--journal-tint:${settings.tint}">
    <header class="exp-head">
      <p class="exp-kicker">The journal</p>
      <h1 id="journal-h">Your journal, actually yours</h1>
      <p class="exp-lede">Write freely. Nothing is scored, interpreted, or sent anywhere — ${journalPrivacyMode()==="session"?"this session is not saved":"entries stay in this browser profile"}.</p>
    </header>

    <div class="journal-layout" id="journal-layout">
      <aside class="journal-rail" aria-label="Your entries">
        <button class="journal-new" data-action="journal-new">+ New entry</button>
        ${entries.length > 3 ? `<label class="visually-hidden" for="journal-search">Search entries</label><input id="journal-search" type="search" placeholder="Search entries…" autocomplete="off"/>` : ""}
        <ul class="journal-list">
          ${entries.length ? entries.map(e => {const mood=(e.stickers||[]).map(s=>JOURNAL_STICKERS.find(([id])=>id===s.kind)).find(item=>item&&!["flower","star","leaf","moon","bubbles","bow"].includes(item[0]));return `<li><button class="journal-list-item ${e.id === activeEntryId ? "is-active" : ""}" data-entry="${e.id}" aria-current="${e.id === activeEntryId}">
            <span class="jli-date">${fmt(e.date)}</span>
            <span class="jli-snippet">${mood?`<i class="jli-mood" aria-label="${mood[2]}">${journalStickerVisual(mood)}</i>`:""}${(e.text || "Empty entry").slice(0, 42)}${e.text && e.text.length > 42 ? "…" : ""}</span>
          </button></li>`;}).join("") : `<li class="journal-empty">No entries yet. Start whenever you're ready.</li>`}
        </ul>
        ${journalPatternsPanel()}
      </aside>

      <div class="journal-page-wrap">
        <div class="journal-page paper-${settings.paper} font-${settings.font} marker-${settings.marker} entry-design-${active?.design||"plain"}" id="journal-page">
          <div class="scrap-note" aria-hidden="true"><span>no perfect words needed</span></div>
          ${settings.marker !== "none" ? `<span class="journal-marker" aria-label="Page marker: ${settings.marker}">${settings.marker}</span>` : ""}
          ${active ? `
            <div class="journal-page-head">
              <span>${fmt(active.date)}</span>
              <div class="journal-page-actions">
                <button class="journal-save" data-action="journal-save" data-entry="${active.id}">Save</button>
                <button class="journal-delete" data-action="journal-delete" data-entry="${active.id}" aria-label="Delete this entry">Delete</button>
              </div>
            </div>
            <textarea id="journal-text" aria-label="Journal entry text" placeholder="Start anywhere. Fragments count.">${active.text || ""}</textarea>
            <div class="journal-sticker-layer" aria-label="Stickers on this entry">${journalStickerMarkup(active)}</div>
            <details class="journal-keepsake"><summary>Keep a separate note in My Luneura</summary><p>Your full entry never appears there automatically. Write only the fragment you intentionally want to keep.</p><label>Scrapbook note<textarea data-journal-keepsake-draft placeholder="A short thought I want to remember…"></textarea></label><button class="text-action" data-keep-journal-note="${active.id}">Keep this separate note</button></details>
          ` : `<div class="journal-blank"><p>Nothing written yet.</p><button class="primary-action" data-action="journal-new">Start a new entry</button></div>`}
        </div>
        <p class="privacy-note">${journalPrivacyMode()==="session"?"Session only · disappears on refresh or close":"Saved in this browser profile · people sharing it may be able to open this"} · writing is optional</p>
      </div>

      <aside class="journal-customize" aria-label="Personalize your journal">
        <details class="journal-personalize-drawer">
        <summary><span>Decorate this journal</span><small>Paper, type, entry themes & stickers</small><b aria-hidden="true">+</b></summary>
        <div class="journal-personalize-body">
        <h2>Personalize</h2>
        <fieldset>
          <legend>Cover</legend>
          <div class="swatches">
            ${["#b06a52", "#6f8a72", "#5c7a86", "#8a718f", "#9a8a6f"].map(c => `<button data-journal-set="cover" data-value="${c}" style="--swatch:${c}" class="${settings.cover === c ? "is-active" : ""}" aria-label="Cover color ${c}" aria-pressed="${settings.cover === c}"></button>`).join("")}
          </div>
        </fieldset>
        <fieldset>
          <legend>Paper</legend>
          <div class="option-row">
            ${["lined", "dotted", "blank"].map(p => `<button data-journal-set="paper" data-value="${p}" class="${settings.paper === p ? "is-active" : ""}" aria-pressed="${settings.paper === p}">${p[0].toUpperCase() + p.slice(1)}</button>`).join("")}
          </div>
        </fieldset>
        <fieldset>
          <legend>Page tint</legend>
          <div class="swatches">
            ${["#fbf7ee", "#f3f0e3", "#eef2ee", "#f5eef1"].map(t => `<button data-journal-set="tint" data-value="${t}" style="--swatch:${t}" class="${settings.tint === t ? "is-active" : ""}" aria-label="Page tint ${t}" aria-pressed="${settings.tint === t}"></button>`).join("")}
          </div>
        </fieldset>
        <fieldset>
          <legend>Writing style</legend>
          <div class="option-row">
            ${[["clean","Modern"],["serif","Book"],["hand","Handwritten"],["mono","Typewriter"]].map(([value,label]) => `<button data-journal-set="font" data-value="${value}" class="${settings.font === value ? "is-active" : ""}" aria-pressed="${settings.font === value}">${label}</button>`).join("")}
          </div>
        </fieldset>
        <fieldset>
          <legend>Page marker</legend>
          <div class="option-row marker-options">
            ${["sunrise", "steady", "remember", "none"].map(value => `<button data-journal-set="marker" data-value="${value}" class="${settings.marker === value ? "is-active" : ""}" aria-pressed="${settings.marker === value}">${value === "none" ? "No marker" : value[0].toUpperCase() + value.slice(1)}</button>`).join("")}
          </div>
        </fieldset>
        ${active ? `<fieldset class="entry-design-controls"><legend>This entry's design</legend><div class="option-row design-options">${[["plain","Simple"],["sunset","Sunset"],["garden","Garden"],["night","Night sky"],["doodle","Doodles"]].map(([value,label])=>`<button data-journal-entry-design="${value}" class="${(active.design||"plain")===value?"is-active":""}" aria-pressed="${(active.design||"plain")===value}">${label}</button>`).join("")}</div></fieldset>
        <fieldset class="journal-sticker-picker"><legend>Emotion stickers</legend><p>Tap one, then drag it anywhere on your page.</p><div>${JOURNAL_STICKERS.slice(0,7).map(item=>`<button data-add-journal-sticker="${item[0]}" aria-label="Add ${item[2]} sticker">${journalStickerVisual(item)}<small>${item[2]}</small></button>`).join("")}</div></fieldset>
        <fieldset class="journal-sticker-picker decoration-picker"><legend>Cute extras</legend><div>${JOURNAL_STICKERS.slice(7).map(item=>`<button data-add-journal-sticker="${item[0]}" aria-label="Add ${item[2]} sticker">${journalStickerVisual(item)}<small>${item[2]}</small></button>`).join("")}</div></fieldset>`:""}
        </div></details>
      </aside>
    </div>
    <button class="return-home" data-route="home">Return home</button>
  </section>`;
}

// ---- Coping / support kit ---------------------------------------------------
const KIT_ITEMS = [
  { id: "headphones", name: "Noise-canceling headphones", what: "Over-ear headphones that reduce background sound.", when: "Loud, unpredictable, or crowded environments.", why: "Lowering incoming sound can reduce the effort spent filtering it out, without needing to explain why.", evidence: "Widely used sensory accommodation; strong anecdotal and clinical-practice support, though rigorous controlled studies are limited.", caution: "Can make it harder to hear speech or hazards — consider transparency-mode options where safety matters." },
  { id: "earplugs", name: "Earplugs", what: "Small, discreet sound dampeners.", when: "Situations where headphones would stand out or aren't practical.", why: "A lower-profile way to reduce sound intensity while staying aware of your surroundings.", evidence: "Common low-cost accommodation; effectiveness varies by plug type and fit.", caution: "Over-use in very quiet settings can heighten sensitivity to normal sound over time." },
  { id: "sunglasses", name: "Sunglasses", what: "Tinted lenses that reduce visual brightness and glare.", when: "Bright, fluorescent-lit, or visually busy spaces.", why: "Cuts glare and visual intensity that can otherwise be tiring to filter.", evidence: "Well established for light sensitivity broadly; autism-specific research is smaller but consistent.", caution: "Can reduce visibility indoors or at night — situational, not constant, use for most people." },
  { id: "stim", name: "A stim or fidget item", what: "Something small to hold, click, spin, or squeeze.", when: "Moments of stress, boredom, focus, or excess energy.", why: "Repetitive movement can help regulate attention and nervous-system state.", evidence: "Growing evidence that stimming serves a real regulatory function rather than being purely disruptive.", caution: "Some environments restrict visible stimming — a quieter option may help there, not because stimming is wrong." },
  { id: "water", name: "Water or a snack", what: "Something to eat or drink that's easy to have on hand.", when: "Long stretches away from home, or after something demanding.", why: "Hunger and dehydration amplify overwhelm and are easy to miss when focused on getting through something.", evidence: "Basic physiological regulation — well supported generally, not autism-specific.", caution: "None beyond ordinary dietary considerations." },
  { id: "hoodie", name: "Comfort clothing", what: "A hoodie, soft layer, or familiar texture.", when: "Cold, overstimulating, or emotionally difficult moments.", why: "Deep pressure and familiar texture can be calming, and covering up can reduce a feeling of exposure.", evidence: "Related to broader evidence on deep-pressure and proprioceptive input; direct clothing studies are limited.", caution: "None significant — mainly a matter of setting appropriateness." },
  { id: "weighted", name: "A weighted lap pad", what: "A small weighted item for your lap or shoulders.", when: "Anxious, restless, or hard-to-settle moments.", why: "Deep pressure input is calming for many people.", evidence: "Mixed but generally positive research on weighted items for anxiety and sleep; effect sizes are modest.", caution: "Not a substitute for addressing the source of distress when that's possible." },
  { id: "card", name: "A prepared communication card", what: "A card that states a need without requiring speech in the moment.", when: "When speaking becomes difficult under stress.", why: "Removes the added load of producing speech while still communicating something true.", evidence: "Widely used in AAC (augmentative and alternative communication) practice with strong practical support.", caution: "Works best when people around you already know it exists." },
  { id: "breathing", name: "A breathing or grounding prompt", what: "A short written script for slowing down — count, name, breathe.", when: "Rising anxiety or a spiraling thought loop.", why: "Externalizing a simple structure can be easier to follow than trying to self-direct from inside overwhelm.", evidence: "Grounding techniques have reasonable general anxiety-reduction evidence; not autism-specific.", caution: "Not effective for shutdown or sensory overload — it targets anxious spiraling specifically." },
];

function kitState() {
  return readJSON("luneura-v4-kit-items", []);
}
function kitRecords(){return readJSON("luneura-v4-kit-records",{});}
const KIT_CONTEXTS=["Home","School","University","Work","Travel","Social situations","Recovery","Other"];
let inspectedItem = null;

function itemIcon(id) {
  const icons = {
    headphones: `<path d="M4 15v-3a8 8 0 0 1 16 0v3" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="2" y="14" width="5" height="7" rx="2" fill="currentColor" opacity=".85"/><rect x="17" y="14" width="5" height="7" rx="2" fill="currentColor" opacity=".85"/>`,
    earplugs: `<ellipse cx="9" cy="12" rx="3.4" ry="4.4" fill="currentColor" opacity=".85"/><ellipse cx="16" cy="12" rx="3.4" ry="4.4" fill="currentColor" opacity=".6"/>`,
    sunglasses: `<circle cx="7" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="17" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M11 12h2M3 12H1m22 0h-2" stroke="currentColor" stroke-width="1.6"/>`,
    stim: `<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="2.4" fill="currentColor"/>`,
    water: `<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11Z" fill="currentColor" opacity=".8"/>`,
    hoodie: `<path d="M6 21V11a6 6 0 0 1 12 0v10M6 21h12M9 8a3 3 0 0 1 6 0" fill="none" stroke="currentColor" stroke-width="1.6"/>`,
    weighted: `<rect x="4" y="9" width="16" height="10" rx="3" fill="currentColor" opacity=".8"/><path d="M8 9V7a4 4 0 0 1 8 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/>`,
    card: `<rect x="3" y="6" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7 11h10M7 14h6" stroke="currentColor" stroke-width="1.4"/>`,
    breathing: `<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="3 4"/><circle cx="12" cy="12" r="3.5" fill="currentColor" opacity=".7"/>`,
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[id] || icons.stim}</svg>`;
}

function kitScene() {
  const kit = kitState();
  const item = KIT_ITEMS.find(i => i.id === inspectedItem);
  const records=kitRecords(); const record=item?Object.assign({contexts:[],outcome:"",note:""},records[item.id]||{}):null;
  return `<section class="scene kit-experience" aria-labelledby="kit-h">
    <header class="exp-head">
      <p class="exp-kicker">The support kit</p>
      <h1 id="kit-h">Build the kit that works for you</h1>
      <p class="exp-lede">Explore what each support actually does, then choose only what fits. Nothing here is automatically correct for everyone.</p>
    </header>

    <div class="kit-layout">
      <div class="kit-shelf" role="group" aria-label="Available supports">
        <p class="kit-shelf-note"><strong>Things that might help</strong><span>Drag one into your kit, or tap it to learn more.</span></p>
        ${KIT_ITEMS.map(i => `<button class="kit-item ${kit.includes(i.id) ? "is-packed" : ""} ${inspectedItem === i.id ? "is-inspected" : ""}" data-inspect="${i.id}" data-drag-item="${i.id}" draggable="${!kit.includes(i.id)}" aria-pressed="${inspectedItem === i.id}">
          <span class="kit-item-icon">${itemIcon(i.id)}</span>
          <span class="kit-item-name">${i.name}</span>
          ${kit.includes(i.id) ? `<span class="kit-item-badge" aria-hidden="true">In kit</span>` : ""}
        </button>`).join("")}
      </div>

      <div class="kit-detail" aria-live="polite">
        ${item ? `
          <h2>${item.name}</h2>
          <dl class="kit-facts">
            <div><dt>What it is</dt><dd>${item.what}</dd></div>
            <div><dt>When it might help</dt><dd>${item.when}</dd></div>
            <div><dt>Why it might help</dt><dd>${item.why}</dd></div>
            <div><dt>What evidence suggests</dt><dd>${item.evidence}</dd></div>
            <div><dt>When it may not help</dt><dd>${item.caution}</dd></div>
          </dl>
          <button class="primary-action" data-pack-item="${item.id}">${kit.includes(item.id) ? "Remove from my kit" : "Add to my kit"}</button>
          ${kit.includes(item.id)?`<section class="kit-learning" aria-labelledby="kit-learning-h"><p class="exp-kicker">Personal field note</p><h3 id="kit-learning-h">Where might this help?</h3><div class="kit-contexts" role="group" aria-label="Contexts for ${item.name}">${KIT_CONTEXTS.map(context=>`<button data-kit-context="${context}" data-kit-id="${item.id}" aria-pressed="${record.contexts.includes(context)}">${context}</button>`).join("")}</div><h3>After trying it</h3><div class="kit-outcomes" role="group" aria-label="Did this support help?">${[["yes","Yes"],["little","A little"],["unsure","Not sure"],["no","No"]].map(([value,label])=>`<button data-kit-outcome="${value}" data-kit-id="${item.id}" aria-pressed="${record.outcome===value}">${label}</button>`).join("")}</div><label>Optional note<textarea data-kit-note="${item.id}" placeholder="Where did it help—or not help?">${record.note||""}</textarea></label><button class="primary-action" data-keep-kit-learning="${item.id}">${isKnowledgeKept("support",item.id)?"Update what I kept ✓":"Keep what I learned"}</button><p>This only enters My Luneura when you choose to keep it. No score, streak, or judgment.</p></section>`:""}
        ` : `<p class="kit-detail-empty">Choose something on the shelf to learn what it is, when it might help, and what evidence actually says — before deciding whether it belongs in your kit.</p>`}
      </div>

      <aside class="kit-case soft-kit ${kit.length ? "is-filled" : ""}" aria-label="Your personal support kit" data-kit-drop-zone>
        <div class="kit-handle" aria-hidden="true"></div>
        <div class="kit-open-frame">
          <div class="soft-kit-lid" aria-hidden="true">
            <span class="kit-lid-pocket"><i></i><i></i><i></i></span>
            <b>Luneura</b><small>take what helps</small>
          </div>
          <div class="kit-zipper" aria-hidden="true"><span></span></div>
          <div class="soft-kit-body">
            <header><div><p>My support kit</p><span>Drag supports into an open space</span></div><strong>${kit.length} / ${KIT_ITEMS.length}</strong></header>
            <div class="kit-pocket-grid" data-kit-drop-zone>
              ${kit.length ? kit.map(id => { const i = KIT_ITEMS.find(x => x.id === id); return `<div class="kit-pocket is-packed">${itemIcon(id)}<span>${i ? i.name : id}</span><button data-pack-item="${id}" aria-label="Remove ${i ? i.name : id} from your kit">×</button></div>`; }).join("") : `<div class="kit-pocket kit-pocket-empty"><span>Drop something here</span><small>You can change your kit anytime.</small></div>`}
              ${Array.from({length: Math.max(0, Math.min(3, 4 - kit.length))}, (_, index) => `<div class="kit-pocket open-slot" aria-hidden="true"><span>${index === 0 && kit.length ? "open space" : ""}</span></div>`).join("")}
            </div>
            <p class="kit-case-empty">Private · saved only on this device</p>
          </div>
        </div>
      </aside>
    </div>
    <button class="return-home" data-route="home">Return home</button>
  </section>`;
}

// ---- Research library --------------------------------------------------------
const RESEARCH_LIBRARY = [
  { id: "masking", title: "What we know about camouflaging and masking", topic: "Masking", evidence: "Mixed methods", depth: "8 min read", blurb: "Why many autistic people, especially women, learn to hide autistic traits — and what it costs.",
    studied: "Researchers interviewed and surveyed autistic adults about consciously or unconsciously adapting behavior to appear less autistic in social settings.",
    found: "Masking is common, often begins in childhood, and is more frequently reported by women and late-diagnosed adults. It correlates with exhaustion, anxiety, and delayed diagnosis.",
    limitations: "Most samples are self-selected and skew toward people already engaged with autism research or communities, so prevalence estimates may not generalize.",
    everyday: "If you find yourself rehearsing conversations or feeling drained after socializing that looked fine from outside, that's a documented and named experience, not a personal failing.",
    citation: "Hull et al. (2017, 2021), 'Camouflaging in autism spectrum disorder' — synthesis of qualitative and survey studies.",
    who: "92 autistic adults took part in in-depth qualitative interviews about camouflaging strategies, motivations, and consequences.",
    fullCitation: "Hull, L., Petrides, K. V., Allison, C., Smith, P., Baron-Cohen, S., Lai, M. C., & Mandy, W. (2017). 'Putting on My Best Normal': Social Camouflaging in Adults with Autism Spectrum Conditions. Journal of Autism and Developmental Disorders, 47(8), 2519–2534.",
    link: "https://doi.org/10.1007/s10803-017-3166-5" },
  { id: "sensory", title: "Sensory processing differences across the lifespan", topic: "Sensory processing", evidence: "Neuroscience, survey", depth: "6 min read", blurb: "How sensory input can be experienced as more intense, less filtered, or differently prioritized.",
    studied: "Sensory sensitivity questionnaires and some neuroimaging comparing autistic and non-autistic responses to sound, light, texture, and touch.",
    found: "Autistic people report both hyper- and hypo-sensitivity, sometimes to the same input in different contexts. Sensory differences are now a formal diagnostic criterion.",
    limitations: "Self-report measures dominate; objective physiological correlates are less consistent across studies than the self-report pattern suggests.",
    everyday: "Sensory overwhelm in a specific environment isn't 'overreacting' — it reflects a documented, measurable difference in how input is processed.",
    citation: "Robertson & Baron-Cohen (2017), 'Sensory perception in autism' — review, Nature Reviews Neuroscience.",
    who: "A review synthesizing human and animal studies of sensory processing differences in autism, spanning behavioral, neuroimaging, and computational research.",
    fullCitation: "Robertson, C. E., & Baron-Cohen, S. (2017). Sensory perception in autism. Nature Reviews Neuroscience, 18, 671–684.",
    link: "https://doi.org/10.1038/nrn.2017.112" },
  { id: "burnout", title: "Autistic burnout as a distinct experience", topic: "Autistic burnout", evidence: "Qualitative", depth: "7 min read", blurb: "A state of exhaustion, skill loss, and reduced tolerance that researchers now treat as its own phenomenon.",
    studied: "In-depth interviews with autistic adults describing periods of severe, prolonged exhaustion.",
    found: "Burnout is described as distinct from clinical depression, often triggered by prolonged masking or unaccommodated demands, and can include temporary loss of previously reliable skills.",
    limitations: "Still an emerging research area — no formal diagnostic criteria yet, and most evidence is qualitative rather than measured longitudinally.",
    everyday: "If skills that used to feel automatic suddenly take real effort, that's a recognized pattern, worth reducing demands for rather than pushing through.",
    citation: "Raymaker et al. (2020), 'Having All of Your Internal Resources Exhausted' — Autism in Adulthood.",
    who: "A community-based participatory study combining 19 interviews with autistic adults and 19 public internet sources describing burnout.",
    fullCitation: "Raymaker, D. M., Teo, A. R., Steckler, N. A., Lentz, B., Scharer, M., Delos Santos, A., Kapp, S. K., Hunter, M., Joyce, A., & Nicolaidis, C. (2020). 'Having All of Your Internal Resources Exhausted Beyond Measure and Being Left with No Clean-Up Crew': Defining Autistic Burnout. Autism in Adulthood, 2(2), 132–143.",
    link: "https://doi.org/10.1089/aut.2019.0079" },
  { id: "executive", title: "Executive function differences", topic: "Executive function", evidence: "Cognitive science", depth: "6 min read", blurb: "Planning, task-switching, and starting tasks can work differently, independent of intelligence or motivation.",
    studied: "Cognitive tasks measuring planning, working memory, and cognitive flexibility in autistic vs. non-autistic participants.",
    found: "Group-level differences appear in some but not all executive function domains; individual variation within autistic samples is large.",
    limitations: "Findings are inconsistent across studies, partly due to different tasks measuring 'executive function' in different ways.",
    everyday: "Difficulty starting a task you're motivated to do isn't laziness — it can reflect a real difference in how initiation is wired, not how much you care.",
    citation: "Demetriou et al. (2018), meta-analysis, Molecular Psychiatry.",
    who: "A meta-analysis pooling 235 studies and 14,081 participants (6,816 autistic, 7,265 non-autistic) across executive function tasks.",
    fullCitation: "Demetriou, E. A., Lampit, A., Quintana, D. S., et al. (2018). Autism spectrum disorders: a meta-analysis of executive function. Molecular Psychiatry, 23, 1198–1204.",
    link: "https://doi.org/10.1038/mp.2017.75" },
  { id: "communication", title: "Communication style differences, not deficits", topic: "Communication", evidence: "Mixed methods", depth: "5 min read", blurb: "The 'double empathy problem': miscommunication often runs both directions, not just from autistic people.",
    studied: "Comparisons of how well autistic-to-autistic, non-autistic-to-non-autistic, and mixed pairs understand each other.",
    found: "Autistic people communicate effectively with other autistic people at rates comparable to non-autistic pairs; cross-neurotype misunderstanding runs both ways.",
    limitations: "Newer framework with a smaller evidence base than older deficit-focused models; more replication is ongoing.",
    everyday: "Struggling to connect with a specific person doesn't mean you communicate poorly in general — mismatch can be mutual.",
    citation: "Milton (2012), 'double empathy problem'; Crompton et al. (2020) empirical replication.",
    who: "Milton's 2012 paper is a theoretical framework, not a study; Crompton et al. (2020) tested it directly with 72 participants passed through 8-person 'diffusion chain' storytelling games, comparing autistic-only, non-autistic-only, and mixed chains.",
    fullCitation: "Milton, D. E. M. (2012). On the ontological status of autism: the 'double empathy problem'. Disability & Society, 27(6), 883–887. Crompton, C. J., Ropar, D., Evans-Williams, C. V. M., Flynn, E. G., & Fletcher-Watson, S. (2020). Autistic peer-to-peer information transfer is highly effective. Autism, 24(7), 1704–1712.",
    link: "https://doi.org/10.1177/1362361320919286" },
  { id: "friendships", title: "Friendship and social connection", topic: "Friendships", evidence: "Qualitative, survey", depth: "5 min read", blurb: "What autistic adults say actually makes relationships work — and what commonly gets in the way.",
    studied: "Interviews and surveys asking autistic adults to describe successful and unsuccessful relationships.",
    found: "Shared interests, direct communication, and predictability are consistently described as supportive; ambiguity and unstated social rules are consistently described as draining.",
    limitations: "Largely self-report from those willing to be interviewed — may underrepresent more isolated experiences.",
    everyday: "Preferring fewer, deeper, more direct friendships over broad social circles is a pattern, not a shortcoming.",
    citation: "Sedgewick et al. (2019), 'Friends and Lovers' — Autism in Adulthood.",
    who: "A mixed-methods study comparing autistic and non-autistic women's own descriptions of friendships and romantic relationships.",
    fullCitation: "Sedgewick, F., Crane, L., Hill, V., & Pellicano, E. (2019). Friends and Lovers: The Relationships of Autistic and Neurotypical Women. Autism in Adulthood, 1(2), 112–123.",
    link: "https://doi.org/10.1089/aut.2018.0028" },
  { id: "school", title: "School experiences and accommodation gaps", topic: "School", evidence: "Survey, education research", depth: "6 min read", blurb: "Why classroom accommodations often miss autistic girls and women specifically.",
    studied: "Surveys of educators and autistic students about recognition, accommodation, and outcomes in school settings.",
    found: "Autistic girls are diagnosed later on average and are more likely to be missed by teachers who expect more visibly 'typical' presentations of autism.",
    limitations: "Much of the data is from Western, English-speaking school systems and may not generalize globally.",
    everyday: "Not being identified early isn't evidence you weren't really struggling — recognition gaps are a documented, systemic pattern.",
    citation: "Hebron & Bond (2019); Tomlinson et al. (2022), school-based surveys.",
    who: "Tomlinson et al. surveyed and interviewed adolescent autistic girls about mainstream secondary school experiences; Hebron & Bond's edited volume gathers contributions from autistic women, girls, and education and medical professionals.",
    fullCitation: "Tomlinson, C., Bond, C., & Hebron, J. (2022). The mainstream school experiences of adolescent autistic girls. European Journal of Special Needs Education, 37(2). Hebron, J., & Bond, C. (Eds.) (2019). Education and Girls on the Autism Spectrum: Developing an Integrated Approach. Jessica Kingsley Publishers (book, ISBN 978-1-78592-460-6 — no DOI).",
    link: "https://doi.org/10.1080/08856257.2021.1878657" },
  { id: "workplace", title: "Workplace disclosure and accommodation", topic: "Workplace", evidence: "Survey", depth: "5 min read", blurb: "What autistic adults report about disclosing at work, and what accommodations actually help.",
    studied: "Employment surveys asking about disclosure decisions, workplace accommodations requested, and outcomes.",
    found: "Disclosure outcomes are highly context-dependent; flexible communication norms and predictable structure are the most consistently requested and helpful accommodations.",
    limitations: "Employment research skews toward people already employed, likely underrepresenting those excluded from the workforce entirely.",
    everyday: "There's no single 'right' disclosure choice — the evidence supports deciding based on your specific workplace, not a general rule.",
    citation: "Romualdez et al. (2021), 'People Might Understand Me Better' — Autism in Adulthood.",
    who: "An interview-based study of autistic adults' decisions and experiences around disclosing an autism diagnosis at work.",
    fullCitation: "Romualdez, A. M., Heasman, B., Walker, Z., Davies, J., & Remington, A. (2021). 'People Might Understand Me Better': Diagnostic Disclosure Experiences of Autistic Individuals in the Workplace. Autism in Adulthood, 3(2), 157–167.",
    link: "https://doi.org/10.1089/aut.2020.0063" },
  { id: "diagnosis", title: "Late and adult diagnosis experiences", topic: "Diagnosis experiences", evidence: "Qualitative", depth: "6 min read", blurb: "What adults commonly describe after receiving an autism diagnosis later in life.",
    studied: "Interviews with adults diagnosed after age 18, often after decades of unexplained difficulty.",
    found: "Common reactions include relief, grief for time lost to misunderstanding, and a shift in self-narrative from 'broken' to 'different.' Reactions vary widely and both relief and grief often coexist.",
    limitations: "Retrospective interviews are subject to memory and narrative reconstruction over time.",
    everyday: "A complicated emotional reaction to diagnosis — relief and grief together — is a documented, common pattern, not a sign you're diagnosing yourself wrong.",
    citation: "Lewis (2016); Stagg & Belcher (2019), qualitative interview studies.",
    who: "Lewis surveyed 77 adults via open-ended questions about realizing an autism diagnosis; Stagg & Belcher interviewed 9 adults aged 52–54 diagnosed later in life.",
    fullCitation: "Lewis, L. F. (2016). Realizing a diagnosis of autism spectrum disorder as an adult. International Journal of Mental Health Nursing, 25(4), 346–354. Stagg, S. D., & Belcher, H. (2019). Living with autism without knowing: Receiving a diagnosis in later life. Health Psychology and Behavioral Medicine, 7(1), 348–361.",
    link: "https://doi.org/10.1111/inm.12200" },
  { id: "gender", title: "Gender differences in presentation and recognition", topic: "Gender differences", evidence: "Epidemiology, qualitative", depth: "7 min read", blurb: "Why diagnostic criteria historically built on studies of boys under-identify autistic girls and women.",
    studied: "Comparisons of diagnostic rates, presentation patterns, and diagnostic tool performance across genders.",
    found: "Girls and women are diagnosed later on average, often present with more internalized traits and more developed masking, and are more often first diagnosed with anxiety or depression instead.",
    limitations: "Historical diagnostic tools were validated primarily on boys, which may itself be shaping what gets measured as a 'gender difference.'",
    everyday: "If your traits don't match a checklist built on boys' presentations, that's a known limitation of the checklist, not proof you're not autistic.",
    citation: "Lai et al. (2015); Loomes et al. (2017), meta-analyses on sex/gender ratio and presentation.",
    who: "Lai et al. is a scene-setting review of sex/gender research in autism; Loomes et al. is a meta-analysis of prevalence studies estimating a true male-to-female ratio closer to 3:1 than the commonly assumed 4:1.",
    fullCitation: "Lai, M.-C., Lombardo, M. V., Auyeung, B., Chakrabarti, B., & Baron-Cohen, S. (2015). Sex/Gender Differences and Autism: Setting the Scene for Future Research. Journal of the American Academy of Child & Adolescent Psychiatry, 54(1), 11–24. Loomes, R., Hull, L., & Mandy, W. P. L. (2017). What Is the Male-to-Female Ratio in Autism Spectrum Disorder? A Systematic Review and Meta-Analysis. Journal of the American Academy of Child & Adolescent Psychiatry, 56(6), 466–474.",
    link: "https://doi.org/10.1016/j.jaac.2017.03.013" },
  { id: "sleep", title: "Sleep differences and autistic wellbeing", topic: "Sleep", evidence: "Systematic review", depth: "6 min read", blurb: "Why winding down, staying asleep, and waking rested can be harder for autistic people.",
    studied: "Reviews of sleep diaries, questionnaires, and physiological sleep measures across autistic children and adults.", found: "Sleep difficulties are reported more often in autistic groups and can interact with sensory sensitivity, anxiety, and daytime energy.", limitations: "Many studies focus on children, use parent report, or cannot show whether sleep differences are a cause or effect of other difficulties.", everyday: "A gentler sensory wind-down and predictable sleep cues may be more useful than treating sleep as a willpower problem.", citation: "Carmassi et al. (2019), systematic review of sleep disturbances in autism.", who: "A systematic review of 103 studies covering sleep disturbances, circadian rhythm disruption, and melatonin in autistic children and adults.", fullCitation: "Carmassi, C., Palagini, L., Caruso, D., Masci, I., Nobili, L., Vita, A., & Dell'Osso, L. (2019). Systematic Review of Sleep Disturbances and Circadian Sleep Desynchronization in Autism Spectrum Disorder. Frontiers in Psychiatry, 10, 366.", link: "https://doi.org/10.3389/fpsyt.2019.00366" },
  { id: "interoception", title: "Interoception: noticing signals from inside the body", topic: "Body signals", evidence: "Review, experimental", depth: "6 min read", blurb: "Research on noticing hunger, pain, temperature, emotion, and other internal signals.",
    studied: "Self-report and laboratory tasks examining how autistic people notice and interpret internal bodily sensations.", found: "Many autistic people report unusually faint, intense, or hard-to-interpret body signals, though task-based findings are mixed.", limitations: "Interoception is measured in several different ways and results do not yet point to one universal autistic pattern.", everyday: "External reminders for food, water, rest, or temperature can help when body signals arrive late or unclearly.", citation: "DuBois et al. (2016), review of interoception in autism.", who: "A narrative review summarizing existing research on how autistic people notice and interpret internal bodily signals.", fullCitation: "DuBois, D., Ameis, S. H., Lai, M.-C., Casanova, M. F., & Desarkar, P. (2016). Interoception in Autism Spectrum Disorder: A review. International Journal of Developmental Neuroscience, 52, 104–111.", link: "https://doi.org/10.1016/j.ijdevneu.2016.05.001" },
  { id: "menstrual", title: "Menstruation, hormones, and sensory change", topic: "Hormones & periods", evidence: "Survey, qualitative", depth: "7 min read", blurb: "What autistic people report about periods, sensory changes, mood, and support needs.",
    studied: "Surveys and interviews about menstrual experiences, emotion regulation, daily living, and sensory changes.", found: "Some autistic people report stronger sensory distress, difficulty identifying cycle-related changes, and increased support needs around menstruation.", limitations: "The evidence base is small and mostly self-report; individual experiences vary substantially.", everyday: "Tracking energy and sensory needs across a cycle may reveal useful patterns without assuming every change is hormonal.", citation: "Steward et al. (2018), 'Life is Much More Difficult to Manage During Periods'.", who: "An online survey of 123 autistic and 114 non-autistic respondents about menstruation experiences.", fullCitation: "Steward, R., Crane, L., Roy, E. M., Remington, A., & Pellicano, E. (2018). 'Life is Much More Difficult to Manage During Periods': Autistic Experiences of Menstruation. Journal of Autism and Developmental Disorders, 48(12), 4287–4292.", link: "https://doi.org/10.1007/s10803-018-3664-0" },
  { id: "eating", title: "Food, eating, and sensory preferences", topic: "Food & eating", evidence: "Review", depth: "6 min read", blurb: "How texture, predictability, body signals, and anxiety can shape eating.", studied: "Reviews of food selectivity, sensory profiles, mealtime experiences, and eating-disorder overlap in autistic people.", found: "Sensory properties and a need for predictability frequently shape food choices; restrictive eating can have several different causes and needs individualized support.", limitations: "Research often groups ordinary preferences, nutrition concerns, and clinical eating disorders together even though they need different responses.", everyday: "A reliable safe food can be a support, not a failure; changes work best when sensory needs and nutrition are considered together.", citation: "Leader et al. (2020), study of feeding problems and autism.", who: "136 autistic children and adolescents were assessed for feeding problems alongside GI symptoms, challenging behavior, and sensory issues.", fullCitation: "Leader, G., Tuohy, E., Chen, J. L., Mannion, A., & Gilroy, S. P. (2020). Feeding Problems, Gastrointestinal Symptoms, Challenging Behavior and Sensory Issues in Children and Adolescents with Autism Spectrum Disorder. Journal of Autism and Developmental Disorders, 50(4), 1401–1410.", link: "https://doi.org/10.1007/s10803-019-04357-7" },
  { id: "anxiety", title: "Anxiety and intolerance of uncertainty", topic: "Anxiety", evidence: "Meta-analysis, review", depth: "7 min read", blurb: "Why uncertainty and unpredictable demands can carry an extra cognitive and emotional load.", studied: "Studies comparing anxiety, intolerance of uncertainty, sensory sensitivity, and repetitive thinking in autistic and non-autistic groups.", found: "Anxiety is common in autistic people, and difficulty tolerating uncertainty appears to explain part—but not all—of that increased risk.", limitations: "Common anxiety measures may not fully capture autistic experiences, and correlation does not establish a single cause.", everyday: "Previewing what will happen, naming unknowns, and making backup plans can reduce load without pretending uncertainty can disappear.", citation: "Jenkinson et al. (2020), meta-analysis of intolerance of uncertainty and anxiety in autism.", who: "A systematic review and meta-analysis of 12 studies (10 pooled quantitatively) on intolerance of uncertainty and anxiety in autistic people.", fullCitation: "Jenkinson, R., Milne, E., & Thompson, A. (2020). The relationship between intolerance of uncertainty and anxiety in autism: A systematic literature review and meta-analysis. Autism, 24(8), 1933–1944.", link: "https://doi.org/10.1177/1362361320932437" },
  { id: "strengths", title: "Autistic strengths without romanticizing struggle", topic: "Strengths", evidence: "Qualitative, survey", depth: "5 min read", blurb: "Research on focused interests, honesty, pattern recognition, and other self-identified strengths.", studied: "Autistic adults were asked to identify strengths they associate with being autistic and the contexts that help those strengths show up.", found: "Commonly named strengths include deep focus, memory, attention to detail, creativity, integrity, and distinctive problem-solving.", limitations: "No strength is universal, and strengths-based language should not be used to dismiss disability or support needs.", everyday: "The same trait can be a strength in one environment and exhausting in another; fit and support matter.", citation: "Russell et al. (2019), 'Mapping the Autistic Advantage'.", who: "28 semi-structured interviews with autistic adults about self-identified strengths and the contexts that support them.", fullCitation: "Russell, G., Kapp, S. K., Elliott, D., Elphick, C., Gwernan-Jones, R., & Owens, C. (2019). Mapping the Autistic Advantage from the Accounts of Adults Diagnosed with Autism: A Qualitative Study. Autism in Adulthood, 1(2), 124–133.", link: "https://doi.org/10.1089/aut.2018.0035" },
];
let researchQuery = "";
let researchDetailId = null;
let pendingResearchQuery = "";
let researchMoreOpen = false;

function researchResultsFor(query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return RESEARCH_LIBRARY.filter(r => r.title.toLowerCase().includes(q) || r.topic.toLowerCase().includes(q) || r.blurb.toLowerCase().includes(q));
}
function evidenceLabel(raw=""){
  const value=raw.toLowerCase();
  if(value.includes("meta")||value.includes("systematic")||value.includes("review")) return "Systematic or narrative review";
  if(value.includes("qualitative")) return "Qualitative research";
  if(value.includes("guidance")) return "Clinical guidance";
  if(value.includes("survey")||value.includes("neuroscience")||value.includes("cognitive")||value.includes("epidemiology")) return "Research study";
  return "Mixed research";
}
function researchCompleteness(detail){
  const sourceChecked = Boolean(detail.fullCitation && detail.link);
  return {who:detail.who||"Participant details are not yet included in this seed summary.",notProve:detail.notProve||"This does not prove that every autistic person has this experience, that autism is its only possible explanation, or that one strategy will help everyone.",publication:detail.publication||detail.citation,fullCitation:detail.fullCitation||"Complete author, journal, volume, pages, and identifier still need editorial verification.",link:detail.link||null,sourceChecked,sourceStatus:sourceChecked?"Citation checked — author, journal, year, and link confirmed against the published source.":"Citation not yet checked — treat bibliographic details as unverified.",summaryReview:detail.summaryReview||"Independent review pending. This summary has not been checked by a clinician, academic, or autistic advisory reviewer.",lastContentUpdate:detail.lastContentUpdate||"August 2026"};
}

function researchScene() {
  if (pendingResearchQuery) { researchQuery = pendingResearchQuery; pendingResearchQuery = ""; }
  const saved = readJSON("luneura-v4-research-saved", []);
  const results = researchResultsFor(researchQuery);
  const detail = RESEARCH_LIBRARY.find(r => r.id === researchDetailId);
  const suggested = ["Masking", "Sensory processing", "Autistic burnout", "Executive function", "Communication"];
  const moreSuggested = ["Friendships", "School", "Workplace", "Diagnosis experiences", "Gender differences", "Sleep", "Body signals", "Hormones & periods", "Food & eating", "Anxiety", "Strengths"];

  return `<section class="scene research-experience" aria-labelledby="research-h">
    <div class="research-monitor" aria-label="Evidence workstation">
      <div class="monitor-camera" aria-hidden="true"></div>
      <div class="research-screen">
    <header class="exp-head">
      <p class="exp-kicker">The research library</p>
      <h1 id="research-h">Search what's actually known</h1>
      <p class="exp-lede">Dense studies, turned into plain language — including what's uncertain, not just what's reassuring.</p>
    </header>

    <div class="research-stage">
      <div class="research-search-bar">
        <div class="rsb-stack" aria-hidden="true"><span></span><span></span></div>
        <label class="visually-hidden" for="research-input">Search research</label>
        <input id="research-input" type="search" placeholder="Search research…" value="${researchQuery.replace(/"/g, "&quot;")}" autocomplete="off"/>
        <div class="research-suggested" role="group" aria-label="Suggested topics">
          ${suggested.map(t => `<button data-research-suggest="${t}" class="${researchQuery.toLowerCase() === t.toLowerCase() ? "is-active" : ""}">${t}</button>`).join("")}
          <button class="research-more-button" data-research-more aria-expanded="${researchMoreOpen}">More <span aria-hidden="true">${researchMoreOpen ? "−" : "+"}</span></button>
        </div>
        ${researchMoreOpen ? `<div class="research-more-menu" aria-label="More research searches"><p>More topics to explore</p>${moreSuggested.map(t => `<button data-research-suggest="${t}" class="${researchQuery.toLowerCase() === t.toLowerCase() ? "is-active" : ""}">${t}<span>Search →</span></button>`).join("")}</div>` : ""}
      </div>

      ${detail ? `
        <article class="research-detail research-slip is-pulled">
          <button class="text-action research-back" data-action="research-back">← Back to results</button>
          <p class="research-detail-topic">${detail.topic} · ${evidenceLabel(detail.evidence)} · ${detail.depth}</p>
          <h2>${detail.title}</h2>
          <p class="research-detail-blurb">${detail.blurb}</p>
          <div class="evidence-label"><span>${evidenceLabel(detail.evidence)}</span><small>${detail.evidence}</small></div>
          <dl class="research-facts">
            <div><dt>What researchers studied</dt><dd>${detail.studied}</dd></div>
            <div><dt>Who was studied</dt><dd class="${detail.who?"":"research-incomplete"}">${researchCompleteness(detail).who}</dd></div>
            <div><dt>What they found</dt><dd>${detail.found}</dd></div>
            <div><dt>What this does not prove</dt><dd>${researchCompleteness(detail).notProve}</dd></div>
            <div><dt>Important limitations</dt><dd>${detail.limitations}</dd></div>
            <div><dt>Why it might matter</dt><dd>${detail.everyday}</dd></div>
            <div><dt>Evidence type</dt><dd>${evidenceLabel(detail.evidence)} <small>(${detail.evidence})</small></dd></div>
            <div><dt>Publication information</dt><dd>${researchCompleteness(detail).publication}</dd></div>
            <div><dt>Full citation</dt><dd class="research-citation ${detail.fullCitation?"":"research-incomplete"}">${researchCompleteness(detail).fullCitation}</dd></div>
            <div><dt>Link or DOI</dt><dd class="${researchCompleteness(detail).link?"":"research-incomplete"}">${researchCompleteness(detail).link?`<a href="${researchCompleteness(detail).link}" target="_blank" rel="noopener noreferrer">Open publication ↗</a>`:"Not yet added—editorial verification required."}</dd></div>
            <div><dt>Source details</dt><dd class="${researchCompleteness(detail).sourceChecked?"research-source-checked":"research-incomplete"}">${researchCompleteness(detail).sourceStatus}</dd></div>
            <div><dt>Summary review</dt><dd class="research-review-pending">${researchCompleteness(detail).summaryReview}</dd></div>
            <div><dt>Last content update</dt><dd>${researchCompleteness(detail).lastContentUpdate}</dd></div>
          </dl>
          <div class="research-actions"><button class="primary-action" data-research-save="${detail.id}">${saved.includes(detail.id) ? "Saved ✓" : "Save this summary"}</button><button class="text-action" data-route="journal">Reflect in Journal</button><button class="text-action" data-route="communicate">Prepare words</button>${detail.id==="sensory"?`<button class="text-action" data-route="coping">Explore supports</button>`:""}${detail.id==="burnout"?`<button class="text-action" data-route="plan">Reduce today’s plan</button>`:""}</div>
          <p class="research-editorial-note">Incomplete fields are marked rather than filled with guessed publication details. <button data-route="trust">How research works →</button></p>
        </article>
      ` : researchQuery ? `
        <div class="research-results" aria-live="polite">
          <p class="research-count">${results.length} result${results.length === 1 ? "" : "s"} for "${researchQuery}"</p>
          ${results.map((r, i) => `<button class="research-result research-slip" style="--tilt:${(i % 2 ? 1 : -1) * (1 + (i % 3))}deg" data-research-open="${r.id}">
            <span class="research-result-meta">${r.topic} · ${r.evidence} · ${r.depth}</span>
            <strong>${r.title}</strong>
            <small>${r.blurb}</small>
          </button>`).join("") || `<p class="research-empty">Nothing matched that search. Try one of the suggested topics above.</p>`}
        </div>
      ` : `<p class="research-empty">Search a topic, or choose one of the suggestions above to see what's actually been studied.</p>`}
    </div>

    ${saved.length && !detail ? `<aside class="research-drawer"><h2>Citation drawer <span>(${saved.length})</span></h2><ul>${saved.map(id => { const r = RESEARCH_LIBRARY.find(x => x.id === id); return r ? `<li><button data-research-open="${r.id}">${r.title}</button></li>` : ""; }).join("")}</ul></aside>` : ""}
      </div>
      <div class="monitor-stand" aria-hidden="true"><span></span></div>
    </div>
    <button class="return-home" data-route="home">Return home</button>
  </section>`;
}

// ---- Check-in: tactile mood tiles, not a face -----------------------------
const EMOTIONS = [
  { id: "low", label: "Low", description: "Quiet, low energy, not much to say right now", next: "reset", tile: "#a9b7bd", texture: "still" },
  { id: "okay", label: "Okay", description: "Steady, open, nothing urgent", next: "home", tile: "#c9a877", texture: "grain" },
  { id: "overwhelmed", label: "Overwhelmed", description: "A lot happening at once, hard to think", next: "coping", tile: "#8a7f8f", texture: "dense" },
  { id: "anxious", label: "Anxious", description: "On edge, bracing for something", next: "communicate", tile: "#c9a2a2", texture: "radiate" },
  { id: "frustrated", label: "Frustrated", description: "Tense, on the verge of snapping", next: "coping", tile: "#af6f5c", texture: "crack" },
  { id: "good", label: "Good", description: "Warm, comfortable, things feel okay", next: "journal", tile: "#d99d7a", texture: "glow" },
];

function moodTileSvg(emotion) {
  const t = emotion.tile;
  const textures = {
    still: `<path d="M20 60 Q50 66 80 60" stroke="#7c8b91" stroke-width="1.4" fill="none" opacity=".6"/><path d="M26 74 Q50 79 74 74" stroke="#7c8b91" stroke-width="1.2" fill="none" opacity=".5"/>`,
    grain: `<path d="M18 40 Q50 34 82 40M18 56 Q50 51 82 56M18 72 Q50 68 82 72" stroke="#a3814f" stroke-width="1.3" fill="none" opacity=".55"/>`,
    dense: `<path d="M22 30h56M22 42h56M22 54h56M22 66h56M22 78h56" stroke="#635a6b" stroke-width="1.6" fill="none" opacity=".5"/>`,
    radiate: `<g stroke="#8f6262" stroke-width="1.4" opacity=".6"><path d="M50 20v14M50 86v14M20 50h14M86 50h14M29 29l10 10M81 29l-10 10M29 81l10-10M81 81l-10-10"/></g>`,
    crack: `<path d="M30 22 L46 52 L34 60 L58 78 L48 58 L64 50 L52 24" stroke="#7c3d2c" stroke-width="2" fill="none" stroke-linejoin="round" opacity=".65"/>`,
    glow: `<circle cx="50" cy="50" r="26" fill="none" stroke="#f0c39c" stroke-width="1.4" opacity=".55"/><circle cx="50" cy="50" r="15" fill="none" stroke="#f0c39c" stroke-width="1.2" opacity=".5"/>`,
  };
  return `<svg class="mood-tile-svg" viewBox="0 0 100 100" aria-hidden="true">
    <rect x="8" y="8" width="84" height="84" rx="14" fill="${t}"/>
    <rect x="8" y="8" width="84" height="40" rx="14" fill="#fff" opacity=".08"/>
    ${textures[emotion.texture] || ""}
    <rect x="8.5" y="8.5" width="83" height="83" rx="13.5" fill="none" stroke="rgba(0,0,0,.12)"/>
  </svg>`;
}

let selectedEmotion = (() => {
  try { return localStorage.getItem("luneura-v4-current-emotion") || null; }
  catch { return null; }
})();

// ---- Check-in history & patterns -------------------------------------------------
// Deterministic, non-diagnostic pattern-reading over saved check-ins: plain counts and a
// recent-vs-earlier comparison, no invented insights, nothing sent anywhere.
const EASIER_MOODS = new Set(["okay", "good"]);
const HARDER_MOODS = new Set(["low", "overwhelmed", "anxious", "frustrated"]);
function moodTone(id) { return EASIER_MOODS.has(id) ? "easier" : HARDER_MOODS.has(id) ? "harder" : "neutral"; }
function checkinHistory() { return readJSON("luneura-v4-checkin-history", []); }
function saveCheckinEntry(emotionId, note) {
  const history = checkinHistory();
  history.unshift({ id: "c" + Date.now(), emotion: emotionId, note: (note || "").trim(), date: new Date().toISOString() });
  writeJSON("luneura-v4-checkin-history", history.slice(0, 60));
}
function checkinFrequency(history) {
  const counts = {};
  history.forEach(h => { counts[h.emotion] = (counts[h.emotion] || 0) + 1; });
  return EMOTIONS.map(e => ({ ...e, count: counts[e.id] || 0 })).filter(e => e.count > 0).sort((a, b) => b.count - a.count);
}
const TREND_COPY = {
  "more-harder": "A few more harder-feeling check-ins recently than earlier on.",
  "more-easier": "A few more easier-feeling check-ins recently than earlier on.",
  "steady": "About the same mix of check-ins recently as earlier on.",
};
function checkinTrend(history) {
  if (history.length < 4) return null;
  const mid = Math.ceil(history.length / 2);
  const ratio = arr => arr.length ? arr.filter(h => moodTone(h.emotion) === "harder").length / arr.length : 0;
  const delta = ratio(history.slice(0, mid)) - ratio(history.slice(mid));
  return delta >= 0.15 ? "more-harder" : delta <= -0.15 ? "more-easier" : "steady";
}
function checkinPatterns() {
  const history = checkinHistory();
  if (history.length < 4) return "";
  const trend = checkinTrend(history);
  return `<div class="checkin-patterns">
    <h2>Your recent check-ins</h2>
    <p class="checkin-patterns-note">Based on your last ${history.length} check-ins on this device — a plain reflection of what you've picked, not a diagnosis or a score.</p>
    <div class="checkin-freq" role="list">${checkinFrequency(history).map(e => `<div class="checkin-freq-chip" role="listitem" style="--tone-color:${e.tile}"><span>${e.label}</span><b>${e.count}</b></div>`).join("")}</div>
    ${trend ? `<p class="checkin-trend">${TREND_COPY[trend]}</p>` : ""}
  </div>`;
}

function checkin() {
  return `<section class="scene checkin-scene" aria-labelledby="checkin-title">
    <p class="exp-kicker">Check in with yourself</p>
    <h1 id="checkin-title">How are you showing up right now?</h1>
    <p class="checkin-sub">You do not have to find the perfect word. Pick what feels closest.</p>
    <div class="mood-grid" role="radiogroup" aria-labelledby="checkin-title">
      ${EMOTIONS.map(e => `<button type="button" class="mood-tile ${selectedEmotion === e.id ? "selected" : ""} ${selectedEmotion && selectedEmotion !== e.id ? "dimmed" : ""}" role="radio" aria-checked="${selectedEmotion === e.id}" data-emotion="${e.id}" aria-label="${e.label} — ${e.description}">
        ${moodTileSvg(e)}
        <span class="mood-tile-label">${e.label}</span>
      </button>`).join("")}
    </div>
    ${checkinPatterns()}
    ${selectedEmotion ? `<div class="checkin-followup"><p>That makes sense.</p><label class="checkin-note-field">Anything going on? <span>(optional)</span><input type="text" id="checkin-note" maxlength="140" placeholder="A word or two, if you want"></label><button class="primary" data-action="checkin-continue">Continue</button></div>` : ""}
  </section>`;
}

// ---- Calm reset --------------------------------------------------------------
const resetSteps = [
  ["Notice", "Find one thing your body is already telling you."],
  ["Reduce", "Lower one source of input if you can."],
  ["Anchor", "Choose one steady sight, sound, or sensation."],
  ["Decide", "Stop here or choose one small next action."],
];
const RESET_ACTIONS = [
  ["Turn down one sound", "Look away from bright light", "Move to a safer-feeling place"],
  ["Dim the screen", "Make one less decision", "Remove one uncomfortable thing"],
  ["Hold something familiar", "Find one steady sound", "Let my body be still or move"],
  ["Send: I need quiet", "Ask someone to stay nearby", "Do nothing for two minutes"],
];

function reset() {
  return `<section class="scene reset-experience" aria-labelledby="reset-h">
    <header class="exp-head">
      <p class="exp-kicker">Calm reset</p>
      <h1 id="reset-h">Make things easier right now</h1>
      <p class="exp-lede">Reduce input, find a safer-feeling place, choose whether you need words, or simply recover. You can stop at any point.</p>
    </header>
    <div class="reset-card">
      <div class="reset-stepper">${resetSteps.map((_, i) => `<span data-step-dot="${i}" class="${i === 0 ? "done" : ""}"></span>`).join("")}</div>
      <div class="result-card" id="reset-result"><p class="exp-kicker">Step 1 of 4</p><h2>${resetSteps[0][0]}</h2><p>${resetSteps[0][1]}</p><div class="reset-options">${RESET_ACTIONS[0].map(a => `<button data-reset-choice="${a}">${a}</button>`).join("")}</div><p class="reset-response" aria-live="polite">Choose one, or skip this step.</p></div>
      <button class="primary-action" data-action="next-reset">Next step</button>
      <button class="primary-action quiet-button" data-action="leave-reset">Stop here</button>
    </div>
    <button class="return-home" data-route="home">Return home</button>
  </section>`;
}

// ---- Communicate ---------------------------------------------------------------
const MESSAGE_TEMPLATES = [
  ["Ask for an adjustment", "I would be able to participate more fully if we could adjust this. What I need is…"],
  ["I need more time", "I know this matters. I need more time before I can answer."],
  ["Words are difficult", "I am listening, but speaking is difficult right now. Can I write instead?"],
  ["I need the plan", "Could you tell me what will happen, in what order, and when it will end?"],
  ["That did not feel okay", "I need to pause. Something about that interaction did not feel okay to me."],
  ["Set a boundary", "I am not available for that. I can offer this instead: …"],
  ["Decline without explaining", "No, I’m not able to do that. Thank you for understanding."],
  ["Ask for written information", "Could you send the important information in writing so I can process it and respond?"],
  ["Repair a misunderstanding", "I think we understood that differently. What I meant was…"],
  ["Ask for recovery time", "I need some quiet recovery time before I can continue or make a decision."],
  ["Healthcare access need", "Appointments are easier for me when I know what will happen and can have extra processing time."],
];
const COMMUNICATE_CONTEXTS = ["Text", "Email", "Conversation", "School", "University", "Work", "Family", "Friends", "Relationships", "Healthcare"];
const CONTEXT_STARTERS={School:"I need to explain something that affects me at school: ",University:"A change that would help me participate at university is: ",Work:"A workplace adjustment that would help is: ",Family:"I want my family to understand that: ",Friends:"I want to clear up something with a friend: ",Relationships:"A boundary or need I want to communicate is: ",Healthcare:"Something that helps me during healthcare appointments is: "};
let selectedCommCard = 0;
let commCardFlipped = false;
function communicationCards(){ return [...MESSAGE_TEMPLATES.map(([title,text],i)=>({id:`built-${i}`,title,text,custom:false})),...readJSON("luneura-v4-custom-flashcards",[]).map(card=>({...card,custom:true}))]; }

function communicate() {
  const savedDraft = localStorage.getItem("luneura-v4-communicate-draft") || "";
  const ownKnowledge=personalKnowledge().filter(x=>x.type==="noticed"||x.type==="support").slice(0,4);
  const cards=communicationCards(); if(selectedCommCard>=cards.length) selectedCommCard=0; const card=cards[selectedCommCard]; const cardName=card.title, cardText=card.text;
  return experienceShell("communicate", "communicate-h", "The communication space", "Prepare what you want to say", "Choose a context and a starting sentence, edit it until it's right, then copy it when you're ready. Nothing sends automatically.", `
    <div class="context-row" role="group" aria-label="Choose a context">
      ${COMMUNICATE_CONTEXTS.map((c, i) => `<button class="chip" data-context="${i}" aria-pressed="false">${c}</button>`).join("")}
    </div>
    <div class="message-tools"><span>Make it feel:</span>${[["warm","Warmer"],["direct","More direct"],["short","Shorter"],["formal","More formal"]].map(([v,l]) => `<button data-message-tone="${v}">${l}</button>`).join("")}</div>
    ${ownKnowledge.length?`<aside class="saved-knowledge-strip"><strong>Use something you already know</strong><p>Nothing is inserted until you choose it.</p><div>${ownKnowledge.map(x=>`<button data-use-memory-in-message="${x.id}">${escapeHTML(x.title)}</button>`).join("")}</div></aside>`:""}
    <div class="flashcard-deck" aria-label="Communication flashcards">
      <div class="flashcard-stack" aria-hidden="true"><i></i><i></i></div>
      <div class="flashcard-stage">
        <button class="message-flashcard ${commCardFlipped?"is-flipped":""}" data-flip-card aria-label="Flip card: ${cardName}">
          <span class="flashcard-face flashcard-front"><span class="flashcard-number">${String(selectedCommCard+1).padStart(2,"0")} / ${String(cards.length).padStart(2,"0")}</span><small>${card.custom?"My saved card":"Situation"}</small><strong>${cardName}</strong><em>Flip for words →</em></span>
          <span class="flashcard-face flashcard-back"><span class="flashcard-number">Luneura phrase card</span><small>Try saying</small><strong>${cardText}</strong><em>Flip to see the situation →</em></span>
        </button>
      </div>
      <div class="flashcard-controls"><button data-card-prev aria-label="Previous flashcard">← Previous</button><span>${selectedCommCard+1} of ${cards.length}</span><button data-card-next>Next →</button></div>
      <button class="primary-action flashcard-use" data-message="${selectedCommCard}" data-copy="${cardText}">Use these words</button>
      <button class="text-action" data-duplicate-flashcard="${card.id}">Duplicate this card</button>${card.custom?`<button class="text-action danger" data-delete-flashcard="${card.id}">Delete this card</button>`:""}
    </div>
    <div class="surface-card phone-surface">
      <span class="surface-label">Private draft</span>
      <textarea id="phone-message" aria-label="Your message draft" placeholder="Choose a starting sentence, or write your own.">${savedDraft}</textarea>
      <label class="flashcard-title-field">Card title <input id="flashcard-title" maxlength="48" placeholder="e.g. Ask my professor for more time"></label>
      <div class="surface-actions"><button class="primary-action" data-action="copy-message">Copy</button><button class="text-action" data-action="save-message">Save draft</button><button class="text-action" data-action="make-flashcard">Save as reusable card</button></div>
      <p class="communication-boundary">Nothing sends automatically. Saved drafts and cards stay in this browser profile.</p>
    </div>
  `);
}

// ---- Plan ----------------------------------------------------------------------
const PLAN_TASKS = ["Reply to one message", "Prepare what I need", "Ask one question", "Rest before deciding"];
function allPlanTasks() { return [...PLAN_TASKS, ...readJSON("luneura-v4-custom-plan-tasks", [])]; }
function planState() { return readJSON("luneura-v4-plan-state", {}); }
let selectedPlanDay = null;
let plannerView = "week";
let plannerCursor = new Date();
function plannerSettings(){return Object.assign({theme:"sage",sticky:"sunshine"},readJSON("luneura-v4-planner-settings",{}));}
function plannerNotes(){const raw=readJSON("luneura-v4-plan-days",{});return Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,(Array.isArray(v)?v:[v]).map(note=>typeof note==="string"?{text:note,color:"sunshine"}:note)]));}
function noteText(note){return typeof note==="string"?note:note.text;}
function plannerDateKey(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
function plannerDayButton(d, notes, extra="") { const key=plannerDateKey(d); const isToday=d.toDateString()===new Date().toDateString(); return `<article class="calendar-day ${isToday?"is-today":""} ${selectedPlanDay===key?"is-selected":""} ${extra}"><button class="calendar-day-select" data-plan-day="${key}" aria-pressed="${selectedPlanDay===key}" aria-label="${d.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"})}"><span>${d.toLocaleDateString(undefined,{weekday:"short"})}</span><b>${d.getDate()}</b></button><div class="day-stickies">${(notes[key]||[]).slice(0,3).map((note,i)=>`<i class="mini-sticky sticky-${note.color||"sunshine"}">${noteText(note)}<button data-delete-plan-note="${key}" data-note-index="${i}" aria-label="Delete note">×</button></i>`).join("")}</div>${(notes[key]||[]).length>3?`<small class="more-notes">+${notes[key].length-3} more</small>`:""}</article>`; }
function plannerGrid(notes){
  if(plannerView==="month"){const year=plannerCursor.getFullYear(),month=plannerCursor.getMonth(),first=new Date(year,month,1),count=new Date(year,month+1,0).getDate();return `<div class="calendar-month">${Array.from({length:first.getDay()},()=>`<span class="calendar-blank"></span>`).join("")}${Array.from({length:count},(_,i)=>plannerDayButton(new Date(year,month,i+1),notes)).join("")}</div>`;}
  if(plannerView==="day"){const key=plannerDateKey(plannerCursor);return `<div class="calendar-day-view"><div class="day-page"><span>${plannerCursor.toLocaleDateString(undefined,{weekday:"long"})}</span><strong>${plannerCursor.toLocaleDateString(undefined,{month:"long",day:"numeric"})}</strong><button data-plan-day="${key}">+ Add a sticky note</button></div><div class="day-note-board">${(notes[key]||[]).map((note,i)=>`<article class="planner-sticky sticky-${note.color||"sunshine"}"><p>${noteText(note)}</p><button data-delete-plan-note="${key}" data-note-index="${i}">Delete</button></article>`).join("")||`<p class="empty-day">No notes here. A blank day is allowed.</p>`}</div></div>`;}
  const start=new Date(plannerCursor);start.setDate(plannerCursor.getDate()-plannerCursor.getDay());return `<div class="calendar-week">${Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);return plannerDayButton(d,notes)}).join("")}</div>`;
}

function plan() {
  const state = planState();
  const tasks = allPlanTasks();
  const nowTask = localStorage.getItem("luneura-v4-plan") || "";
  const zone = i => tasks[i] === nowTask ? "now" : (state[i] || "later");
  const later = tasks.map((t, i) => [t, i]).filter(([, i]) => zone(i) === "later");
  const notToday = tasks.map((t, i) => [t, i]).filter(([, i]) => zone(i) === "not-today");
  const today = new Date(); const notes=plannerNotes(); const settings=plannerSettings();
  const remembered=personalKnowledge().find(x=>x.type==="support"||x.type==="noticed");

  return `<section class="scene plan-experience" aria-labelledby="plan-h">
    <header class="exp-head quiet-head">
      <p class="exp-kicker">Planning</p>
      <h1 id="plan-h">One manageable next step</h1>
      <p class="exp-lede">Not a productivity system. Sort what's in your head, then do the one thing in NOW.</p>
    </header>
    ${remembered?`<aside class="planner-memory"><span>Something you chose to keep</span><p>${escapeHTML(remembered.text)}</p><button data-use-memory-in-plan="${remembered.id}">Make room for this</button><button data-dismiss-memory>Not today</button></aside>`:""}
    <div class="scrap-calendar planner-${plannerView} theme-${settings.theme}"><div class="calendar-tape" aria-hidden="true"></div><header><div><span>${plannerCursor.toLocaleDateString(undefined,{month:"long"})}</span><strong>${plannerCursor.getFullYear()}</strong></div><div class="planner-view-switch" role="group" aria-label="Planner view">${["month","week","day"].map(view=>`<button data-planner-view="${view}" aria-pressed="${plannerView===view}">${view}</button>`).join("")}</div></header><div class="planner-customize"><span>Planner cover</span>${[["sage","Sage"],["peach","Peach"],["sky","Sky"]].map(([v,l])=>`<button data-planner-theme="${v}" aria-pressed="${settings.theme===v}"><i class="swatch swatch-${v}"></i>${l}</button>`).join("")}<button class="planner-reset" data-planner-reset-month>Reset ${plannerCursor.toLocaleDateString(undefined,{month:"long"})}</button></div><div class="planner-nav"><button data-planner-move="prev" aria-label="Previous">←</button><button data-planner-today>Today</button><p>${plannerView==="month"?"See the whole month":plannerView==="week"?"A gentle week—not a streak.":plannerCursor.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"})}</p><button data-planner-move="next" aria-label="Next">→</button></div>${plannerGrid(notes)}<p class="calendar-hint">Choose a date, then pin as many sticky notes as you need. Reset only clears the month you are viewing.</p></div>
    <form class="plan-add" data-action="add-plan"><input id="plan-new-task" maxlength="80" placeholder="${selectedPlanDay?"Add a small note to the selected day…":"Add what is on your mind…"}" aria-label="New task">${selectedPlanDay?`<div class="sticky-picker" role="group" aria-label="Sticky note color">${[["sunshine","Yellow"],["mint","Mint"],["blush","Pink"],["sky","Blue"]].map(([v,l])=>`<button type="button" data-sticky-color="${v}" aria-pressed="${settings.sticky===v}" title="${l}"><i class="sticky-dot sticky-${v}"></i><span>${l}</span></button>`).join("")}</div>`:""}<button class="primary-action">${selectedPlanDay?"Pin to day":"Add to Later"}</button></form>
    <div class="plan-triage">
      <div class="plan-zone plan-zone-now">
        <p class="pz-label">Now</p>
        ${nowTask ? `<div class="plan-now-card"><strong>${nowTask}</strong><div><button data-keep-now-today>Keep in today’s planner</button><button data-open-book-planner>Choose a day</button><button data-action="clear-task">Remove</button></div></div>` : `<p class="pz-empty">Choose one thing from Later.</p>`}
      </div>
      <div class="plan-zone plan-zone-later">
        <p class="pz-label">Later</p>
        <div class="plan-chip-row">${later.map(([t, i]) => `<div class="plan-chip-wrap"><button class="plan-chip" data-plan-now="${i}">${t}</button><button class="plan-chip-x" data-plan-notoday="${i}" aria-label="Not today: ${t}">×</button></div>`).join("") || `<p class="pz-empty">Nothing waiting.</p>`}</div>
      </div>
      <div class="plan-zone plan-zone-notoday">
        <p class="pz-label">Not today</p>
        <div class="plan-chip-row">${notToday.map(([t, i]) => `<button class="plan-chip quiet" data-plan-later="${i}">${t}</button>`).join("") || `<p class="pz-empty">Empty.</p>`}</div>
      </div>
    </div>
    <button class="return-home" data-route="home">Return home</button>
  </section>`;
}

// ---- Understand ------------------------------------------------------------------
const UNDERSTAND_TOPICS = [
  { name: "Masking", note: "Some autistic people adapt their behavior to expectations — it can be skilled, tiring, protective, or all three.", x: 20, y: 16 },
  { name: "Sensory patterns", note: "Sensory needs can shift with context, fatigue, health, and stress.", x: 70, y: 12 },
  { name: "Burnout", note: "A state of exhaustion, skill loss, and reduced tolerance — distinct from ordinary tiredness.", x: 45, y: 42 },
  { name: "Executive function", note: "Planning, starting, and switching between tasks can work differently, independent of intelligence or motivation.", x: 16, y: 62 },
  { name: "Communication", note: "Misunderstanding often runs in both directions, not just from the autistic person.", x: 78, y: 50 },
  { name: "Identity", note: "Late recognition is common — many women reach adulthood before their experiences are understood as autistic.", x: 46, y: 80 },
  { name: "Friendships", note: "Shared interests, direct communication, and predictability are consistently described as what makes connection work.", x: 82, y: 80 },
];
const UNDERSTAND_LINKS = [[0, 2], [1, 2], [2, 3], [2, 5], [4, 6], [5, 4]];
let understandOpen = null;

function understand() {
  const t = understandOpen !== null ? UNDERSTAND_TOPICS[understandOpen] : null;
  return `<section class="scene understand-experience explore-field-guide" aria-labelledby="understand-h">
    <header class="exp-head"><p class="exp-kicker">Explore</p><h1 id="understand-h">A field guide to your patterns</h1><p class="exp-lede">Open a field note. Keep what helps you understand yourself; leave what does not.</p></header>
    <div class="explore-desk">
      <nav class="explore-tabs" aria-label="Explore a topic">${UNDERSTAND_TOPICS.map((topic,i)=>`<button class="explore-tab ${understandOpen===i?"is-open":""}" data-understand="${i}" style="--tab:${i}"><span>${String(i+1).padStart(2,"0")}</span><strong>${topic.name}</strong><small>${["social energy","body + environment","capacity","getting started","shared meaning","self-understanding","connection"][i]}</small></button>`).join("")}</nav>
      <article class="explore-note ${t?"is-open":""}" id="understand-result" aria-live="polite">
        <div class="explore-tape" aria-hidden="true"></div>
        ${t?`<span class="explore-note-number">FIELD NOTE ${String(understandOpen+1).padStart(2,"0")}</span><h2>${t.name}</h2><div class="understand-layers"><section><h3>What it can feel like</h3><p>${t.note}</p></section><section><h3>Why it might happen</h3><p>Context, sensory load, uncertainty, health, stress, and available energy can all matter. One explanation will not fit everyone.</p></section><section><h3>How it can vary</h3><p>It may be obvious, quiet, delayed, occasional, or different across home, school, work, and relationships.</p></section><section><h3>Something to notice</h3><p>What happens before, during, and after—and what changes when demands or sensory input are reduced?</p></section><section><h3>Words you could use</h3><p>“This can take more energy than it looks like. What helps me is…”</p></section></div><div class="explore-prompts"><span>What might help next?</span><button data-route="research" data-seed-research="${t.name}">See what research says</button>${understandOpen===1?`<button data-route="coping">Explore sensory supports</button>`:""}${understandOpen===2?`<button data-route="plan">Reduce today’s plan</button>`:""}<button data-route="journal">Reflect privately</button><button data-route="communicate" data-seed-message="I want to explain what ${t.name.toLowerCase()} can be like for me: ">Prepare words</button></div>`:`<span class="explore-note-number">START ANYWHERE</span><h2>No label required.</h2><p>Choose one of the tabs. Each is a lens—not a checklist or verdict.</p><div class="explore-doodle" aria-hidden="true">✦</div>`}
      </article>
    </div>
    <button class="return-home" data-route="home">Return home</button>
  </section>`;
}

// ---- Stories ------------------------------------------------------------------
const STORIES = [
  { roman: "I", title: "I stopped rehearsing every expression", by: "Mara, 31 · 4 min read", accent: "#af4f2c", tag: "being seen", stamp: "UNMASKING",
    quote: "I used to plan my face for a whole conversation before I walked into the room.",
    body: "I rehearsed reactions the way some people rehearse speeches — which eyebrow, how long to hold a smile, when to laugh half a second after everyone else. It worked, mostly. Nobody noticed. I noticed. By the time I got home most days I had nothing left for anyone who actually mattered. Learning the word for what I was doing didn't make it stop overnight, but it gave me permission to occasionally just not. To let my face be whatever it already was." },
  { roman: "II", title: "The diagnosis did not change me", by: "Nadia, 46 · 6 min read", accent: "#33564f", tag: "permission", stamp: "LATE DISCOVERY",
    quote: "I was forty-four. Nothing about me was different the next morning.",
    body: "People expect a diagnosis to be a before-and-after photo. Mine wasn't. I was exactly the same person I'd been the day before — same sensitivities, same way of loving people too specifically, same exhaustion after gatherings I'd smiled through for decades. What changed was the sentence I told myself afterward. Not what is wrong with me but oh, that's just how I'm built. The relief wasn't in becoming someone new. It was in finally being allowed to be who I already was." },
  { roman: "III", title: "Friendship became clearer when I asked directly", by: "Leah, 19 · 3 min read", accent: "#8c6a24", tag: "connection", stamp: "FRIENDSHIP",
    quote: "I used to guess what people meant. Now I just ask, and it turns out most people don't mind.",
    body: "In school I spent so much energy decoding what a look meant, or whether a joke was about me, that there was nothing left to actually be a friend with. At nineteen I started just asking. Are you upset with me? Did you mean that as a joke? It felt rude the first dozen times. Nobody has ever actually been offended. If anything, people relaxed — they didn't have to manage my guessing anymore either." },
  { roman: "IV", title: "Burnout looked like laziness from the outside", by: "Priya, 27 · 5 min read", accent: "#6a3a52", tag: "being seen", stamp: "BURNOUT",
    quote: "I stopped being able to do things I'd done easily for years, and everyone thought I'd just stopped trying.",
    body: "The hardest year of my life looked, from the outside, like I'd gotten lazy. I couldn't answer emails I used to answer without thinking. Showers took planning. I hadn't stopped caring — I'd run out of the thing underneath caring that lets you act on it. Nobody had a name for that except burnout, and even that undersold it. What helped wasn't pushing through. It was people believing me before I could prove it." },
];
let storyOpen = null;
let storyFilter = "all";

function stories() {
  const s = storyOpen !== null ? STORIES[storyOpen] : null;
  const savedStories = readJSON("luneura-v4-saved-stories", []);
  const visibleStories = STORIES.map((story,index)=>({story,index})).filter(({story})=>storyFilter==="all"||story.tag===storyFilter||storyFilter==="saved"&&savedStories.includes(index));
  const savedFeeling = s ? localStorage.getItem(`luneura-v4-story-feeling-${storyOpen}`) : null;
  return `<section class="scene stories-experience" aria-labelledby="stories-h" style="${s ? `--story-accent:${s.accent}` : ""}">
    <header class="exp-head story-archive-head">
      <p class="exp-kicker">Stories</p>
      <h1 id="stories-h">${s ? s.title : "A listening collection"}</h1>
      ${s ? `<p class="exp-lede"><strong>Editorial composite story.</strong> It combines recurring experiences and is not presented as one real person's testimony. Take what resonates; leave the rest.</p>` : `<p class="exp-lede">Open an editorial composite story inspired by recurring autistic experiences. These are perspectives, not instructions or universal accounts.</p>`}
    </header>
    ${s ? `
      <div class="story-letter-desk">
        <nav class="story-chapters" aria-label="Choose a story">${STORIES.map((story, i) => `<button class="chapter-tab ${storyOpen === i ? "is-open" : ""}" data-story="${i}" style="--tab-accent:${story.accent}" aria-label="Story ${story.roman}: ${story.title}">${story.roman}</button>`).join("")}</nav>
        <div class="open-envelope" aria-hidden="true"><i></i><b>${s.stamp}</b></div>
        <article class="story-reading">
          <div class="story-letter-meta"><span>EDITORIAL COMPOSITE ${s.roman}</span><em>${s.tag}</em></div>
          <blockquote class="story-pullquote">${s.quote}</blockquote>
          <p class="story-byline">${s.by}</p>
          <p class="story-body">${s.body}</p><div class="story-resonance"><span>This felt…</span>${["familiar","hopeful","complicated","new to me"].map(value=>`<button data-story-feeling="${value}" aria-pressed="${savedFeeling===value}">${value}</button>`).join("")}</div>
          <div class="story-actions"><button class="primary-action" data-story-save="${storyOpen}">${savedStories.includes(storyOpen) ? "Kept in My Luneura ✓" : "Keep in My Luneura"}</button><button class="text-action" data-route="understand">Explore this topic</button><button class="text-action" data-route="journal">Write privately</button><button class="text-action" data-story-next>Another perspective →</button><button class="text-action" data-story-close>Back to the archive</button></div>
          <label class="story-reflect"><span>Write in the margin</span><small>Private · saved on this device</small><textarea id="story-note" placeholder="What stayed with you?">${readJSON("luneura-v4-story-notes", {})[storyOpen] || ""}</textarea></label>
        </article>
      </div>
    ` : `
      <div class="story-mailroom">
        <aside class="story-sorter"><p>What would help today?</p><div>${[["all","Any voice"],["being seen","Feel understood"],["permission","Permission"],["connection","Connection"],["saved","My pocket"]].map(([value,label])=>`<button data-story-filter="${value}" aria-pressed="${storyFilter===value}">${label}${value==="saved"?` <small>${savedStories.length}</small>`:""}</button>`).join("")}</div><button class="story-shuffle" data-story-shuffle>Surprise me ✦</button><span>These are individual accounts, not instructions or universal experiences.</span></aside>
        <div class="story-teasers" aria-live="polite">
        ${visibleStories.map(({story, index},position) => `<button class="story-teaser story-envelope" data-story="${index}" style="--tab-accent:${story.accent};--letter:${position}">
          <span class="envelope-stamp">COMPOSITE · ${story.stamp}</span><span class="teaser-roman">${story.roman}</span>
          <span class="envelope-to">A letter about <b>${story.tag}</b></span><blockquote>${story.quote}</blockquote>
          <p>${story.by}</p><i aria-hidden="true">open letter →</i>
        </button>`).join("")}
        ${visibleStories.length?"":`<div class="story-empty-pocket"><span>♡</span><strong>Your pocket is empty.</strong><p>Save any letter you want to find again.</p></div>`}
        </div>
      </div>
    `}
    <button class="return-home" data-route="home">Return home</button>
  </section>`;
}

// ---- Parents / supporters -------------------------------------------------------
function parents() {
  const topics = [
    ["Listen before fixing", "What support sounds like when a teen is already overwhelmed.", ["Ask: Do you want listening, ideas, or practical help?", "Lower demands before asking for an explanation.", "Believe distress even when it looks quiet."]],
    ["Learn about masking", "Why appearing fine does not always mean feeling fine.", ["Check in after—not only during—social events.", "Treat recovery time as a need, not a reward.", "Avoid praising someone only for seeming less autistic."]],
    ["Plan together", "How to offer structure without removing autonomy.", ["Offer two workable choices.", "Write the sequence down.", "Agree which details stay private."]],
    ["When speech gets difficult", "Support communication without demanding spoken explanations.", ["Offer writing, pointing, or silence.", "Ask one question at a time.", "Return to the conversation later by agreement."]],
    ["After school exhaustion", "A capable-looking day can still use every available resource.", ["Reduce questions on arrival.", "Protect decompression time.", "Review demands only after recovery."]],
    ["Shutdown or overwhelm", "Treat reduced response as a sign to lower pressure, not increase it.", ["Reduce noise, people, and language.", "Ask what feels safer.", "Review what helped afterward, without blame."]],
    ["Change and uncertainty", "Unexpected change can require real processing time.", ["Say what changed and what stayed the same.", "Write the new sequence.", "Allow disappointment without arguing it away."]],
    ["Solitude and recovery", "Time alone can be regulation, not rejection.", ["Agree how to signal safety.", "Avoid making rest conditional.", "Ask when reconnection would feel manageable."]],
    ["Task initiation", "Difficulty starting is not proof of laziness or defiance.", ["Reveal hidden steps.", "Offer a starting bridge.", "Check whether the task, timing, or environment is the barrier."]],
  ];
  return experienceShell("parents", "parents-h", "For parents & supporters", "Understand the person, not manage the behavior", "Centered on understanding, consent, and practical support.", `
    <div class="parent-clipboard">
      <div class="clipboard-clip" aria-hidden="true"><span></span></div>
      <div class="clipboard-paper">
        <div class="clipboard-heading"><span>Shared support sheet</span><em>Use together · skip anything</em></div>
        <div class="choice-list">${topics.map(([name, note, steps], i) => `<button class="choice" data-parent="${i}" data-parent-steps="${steps.join("|")}" aria-label="${name} — ${note}"><span class="clipboard-box" aria-hidden="true"></span><strong>${name}</strong><small>${note}</small></button>`).join("")}</div>
        <div class="result-card" id="parent-result"><strong>Choose a topic to work through together.</strong><p>Each sheet turns advice into a few specific, optional actions.</p></div>
        <label class="clipboard-notes">Notes we both agree can be kept<textarea id="parent-notes" placeholder="What helped? What should we try differently?">${localStorage.getItem("luneura-v4-parent-notes") || ""}</textarea></label>
      </div>
    </div>
  `, "parents");
}

// ---- Notice Your Patterns ------------------------------------------------------
// A non-scored reflection. Choices are kept as words, never converted into a
// number, rank, profile, classification, or inference about autism.
const PATTERN_AREAS = [
  {id:"sensory",name:"Sensory environments",note:"sound, light, texture, movement",experiences:["Busy or unpredictable places can take more energy than other people realize.","After a noisy or demanding day, I sometimes need quiet before I can talk, decide things, or do anything else.","The same sensory input can feel manageable one day and too much on another."],routes:["understand","research","coping","journal","communicate"]},
  {id:"social",name:"Social energy",note:"preparation, connection, recovery",experiences:["I may enjoy people and still need significant recovery time afterward.","I sometimes prepare or rehearse before conversations that look spontaneous from the outside.","A social plan can be good and tiring at the same time."],routes:["understand","research","journal","communicate"]},
  {id:"communication",name:"Communication",note:"finding words and shared meaning",experiences:["When I am stressed, spoken words may become slower, harder, or unavailable.","Direct language is often easier for me than hints or unstated expectations.","I may understand what I want to say only after a conversation has ended."],routes:["understand","research","communicate","journal"]},
  {id:"change",name:"Change & predictability",note:"plans, transitions, unknowns",experiences:["Unexpected changes can take time to absorb even when the new plan is reasonable.","Knowing what will happen, in what order, can free up energy for the experience itself.","Moving between tasks or places can be harder than either task on its own."],routes:["understand","plan","communicate","journal"]},
  {id:"starting",name:"Starting & switching",note:"tasks, steps, momentum",experiences:["I can care about a task and still have trouble beginning it.","A task with several hidden steps can feel much larger than it looks.","Stopping one activity and starting another may require a deliberate bridge."],routes:["understand","research","plan","journal"]},
  {id:"recovery",name:"Recovery",note:"rest after demanding situations",experiences:["After holding things together, I may need more recovery than people expect.","When demands stay high for too long, familiar tasks can become much harder.","Reducing input and decisions can help me regain access to myself."],routes:["understand","research","coping","plan","communicate"]},
  {id:"masking",name:"Masking",note:"hiding, copying, rehearsing",experiences:["I sometimes change my expression, movement, or words so other people will read me as expected.","Appearing fine can use a lot of energy even when nobody notices the effort.","I may not know what feels natural until I am somewhere I feel safe."],routes:["understand","research","journal","communicate"]},
  {id:"body",name:"Body signals & overload",note:"hunger, tension, shutdown, overwhelm",experiences:["I may notice hunger, pain, tension, or exhaustion later than I wish I had.","Overload can look like needing to leave, going quiet, crying, becoming irritable, or losing words.","A smaller demand can become the final thing when many demands have already accumulated."],routes:["understand","coping","reset","journal","communicate"]},
];
let patternState = {step:"intro",mode:"self",area:null,index:0,choices:{}};
const PATTERN_RESPONSES = [["familiar","Familiar"],["sometimes","Sometimes"],["unsure","Not sure"],["not-me","Not for me"]];
function patternArea(){return PATTERN_AREAS.find(area=>area.id===patternState.area);}
function patternActionLabel(route){return ({understand:"Understand this",research:"See what research says",coping:"Explore supports",journal:"Write about it",communicate:"Prepare words",plan:"Make space in my plan",reset:"Open a calm reset"})[route]||"Explore";}
function assessment(){
  if(patternState.step==="intro") return `<section class="scene assessment-experience pattern-experience" aria-labelledby="patterns-h"><div class="assessment-desk"><div class="assessment-folder pattern-folder"><p class="exp-kicker">Notice your patterns</p><h1 id="patterns-h">Explore what feels familiar</h1><p>This is a place to notice experiences and decide what, if anything, you want to explore next. It does not measure autism and it cannot tell you why an experience happens.</p><p class="pattern-welcome">You are welcome if you are diagnosed, self-identify, are questioning, or are simply curious about your experiences. Stress, anxiety, ADHD, trauma, sensory differences, personality, and life circumstances can overlap with many of these experiences.</p><div class="pattern-paths"><button data-pattern-mode="self"><strong>Notice for myself</strong><span>Choose an area and reflect privately</span></button><button data-pattern-mode="together"><strong>Notice together</strong><span>For a supporter and the person they support</span></button></div><p class="assessment-privacy">No score · skip anything · choose your own next step</p></div></div><button class="return-home" data-route="home">Return home</button></section>`;
  if(patternState.step==="together") return `<section class="scene assessment-experience pattern-experience"><header class="exp-head"><p class="exp-kicker">Notice together</p><h1>Be curious before making a conclusion</h1><p class="exp-lede">A supporter can notice what happens outside. Only she can tell you what it feels like inside—and sometimes she may not have words yet.</p></header><div class="notice-together-board">${[["What have you noticed?","Describe the situation without assigning a motive."],["What has she told you?","Use her words when possible. Do not replace them with your interpretation."],["What could you ask?","Try: ‘What part was hardest?’ or ‘Would you like ideas or just company?’"],["What could you try together?","Choose one small, optional change. Make sure no is allowed."],["Did it actually help?","Ask later. Keep, change, or stop the idea based on her experience."]].map(([h,p],i)=>`<article><span>0${i+1}</span><h2>${h}</h2><p>${p}</p></article>`).join("")}</div><div class="pattern-footer-actions"><button class="primary-action" data-pattern-back="intro">Back</button><button class="text-action" data-route="parents">Open the supporter workspace →</button></div><button class="return-home" data-route="home">Return home</button></section>`;
  if(patternState.step==="areas") return `<section class="scene assessment-experience pattern-experience"><header class="exp-head"><p class="exp-kicker">Choose one area</p><h1>What would you like to notice?</h1><p class="exp-lede">Start anywhere. Choosing an area does not say anything about a diagnosis.</p></header><div class="pattern-area-grid">${PATTERN_AREAS.map((area,i)=>`<button data-pattern-area="${area.id}"><span>${String(i+1).padStart(2,"0")}</span><strong>${area.name}</strong><small>${area.note}</small></button>`).join("")}</div><button class="text-action pattern-start-over" data-pattern-back="intro">← Back</button><button class="return-home" data-route="home">Return home</button></section>`;
  if(patternState.step==="reflect") {const area=patternArea(),text=area.experiences[patternState.index];return `<section class="scene assessment-experience pattern-experience"><div class="pattern-reflect-wrap"><header><p>${area.name}</p><span>${patternState.index+1} of ${area.experiences.length}</span></header><article class="pattern-card"><span class="pattern-paperclip" aria-hidden="true"></span><h1>${text}</h1><div class="pattern-responses">${PATTERN_RESPONSES.map(([value,label])=>`<button data-pattern-response="${value}">${label}</button>`).join("")}<button class="text-action" data-pattern-skip>Skip this</button></div><p>There is no right answer, and nothing here is compared with anyone else.</p></article><button class="text-action" data-pattern-finish>Finish this area now</button></div><button class="return-home" data-route="home">Return home</button></section>`;}
  const noticed=Object.entries(patternState.choices).filter(([,value])=>value==="familiar"||value==="sometimes"); const area=patternArea();
  return `<section class="scene assessment-experience pattern-experience"><header class="exp-head"><p class="exp-kicker">Here’s what felt familiar</p><h1>You noticed ${area.name.toLowerCase()}</h1><p class="exp-lede">These are simply the experiences you marked as familiar or sometimes. They are not a diagnosis, score, or explanation of why they happen.</p></header><div class="pattern-summary"><div class="pattern-noticed-list">${noticed.length?noticed.map(([index,value])=>{const sourceId=`${area.id}-${index}`,kept=isKnowledgeKept("noticed",sourceId);return `<article><span>${value==="familiar"?"Familiar":"Sometimes"}</span><p>${area.experiences[Number(index)]}</p><button class="text-action" data-keep-pattern="${sourceId}" data-pattern-area-id="${area.id}" data-pattern-index="${index}">${kept?"Kept in My Luneura ✓":"Keep this in My Luneura"}</button></article>`;}).join(""):`<article><p>You did not mark anything as familiar. That is useful too—there is nothing you need to prove.</p></article>`}</div><aside><p>What might help next?</p><h2>You choose where this goes</h2>${area.routes.map(route=>`<button data-route="${route}" ${route==="research"?`data-seed-research="${area.name}"`:""} ${route==="communicate"?`data-seed-message="I want to explain what ${area.name.toLowerCase()} can be like for me: "`:""}>${patternActionLabel(route)} <span>→</span></button>`).join("")}<button class="text-action" data-pattern-another>Notice another area</button><button class="text-action" data-pattern-restart>Start fresh</button></aside></div><button class="return-home" data-route="home">Return home</button></section>`;
}

// ---- Resources --------------------------------------------------------------------
const RESOURCE_CATEGORIES = [
  { id: "awn", name: "AWN Network", kind: "Community + guides", location: "US / online", url: "https://awnnetwork.org/resource-library/", note: "Autistic-led resources for women, girls, nonbinary people, and people of marginalized genders." },
  { id: "awg", name: "Autistic Women’s Group", kind: "Free peer groups", location: "Worldwide / online", url: "https://autisticwomensgroup.com/", note: "Free online meetings for diagnosed, self-identified, and questioning autistic women and marginalized genders; camera and microphone are optional." },
  { id: "girls-network", name: "Autistic Girls Network", kind: "Guides + education", location: "UK / online", url: "https://autisticgirlsnetwork.org/", note: "Neurodivergent-led information for girls, women, families, educators, professionals, and employers." },
  { id: "nas-women", name: "National Autistic Society", kind: "Women and girls guide", location: "UK / online", url: "https://www.autism.org.uk/advice-and-guidance/identity/autistic-women-and-girls", note: "An overview of recognition, masking, diagnosis barriers, and autistic women’s experiences." },
  { id: "awa", name: "Autistic Women’s Alliance", kind: "Advocacy + community", location: "US / online", url: "https://www.autisticwomensalliance.org/", note: "An autistic-led nonprofit supporting autistic people from historically underrepresented genders." },
  { id: "awe", name: "Autistic Women Everywhere", kind: "Worldwide resource", location: "Global / online", url: "https://www.autisticwomeneverywhere.com/", note: "A free autistic-run international resource for autistic women and gender-diverse people." },
  { id: "aane", name: "AANE", kind: "Community + coaching", location: "US / online", url: "https://aane.org/", note: "Programs, groups, and practical information for autistic and otherwise neurodivergent people, families, and professionals." },
  { id: "aspects", name: "Spectrum Women", kind: "Articles + lived experience", location: "Global / online", url: "https://www.spectrumwomen.com/", note: "Writing and resources centered on autistic women’s lived experiences across the lifespan." },
  { id: "autistica", name: "Autistica", kind: "Research + participation", location: "UK / online", url: "https://www.autistica.org.uk/", note: "Autism research information, participation opportunities, and practical resources." },
  { id: "thinking", name: "Thinking Person’s Guide to Autism", kind: "Articles + advocacy", location: "Global / online", url: "https://thinkingautismguide.com/", note: "Autistic-informed essays, evidence discussion, and practical guidance for autistic people and supporters." },
  { id: "embrace", name: "Embrace Autism", kind: "Self-reflection resources", location: "Canada / online", url: "https://embrace-autism.com/", note: "Educational articles and commonly used self-reflection questionnaires; online material is not a diagnosis." },
  { id: "autangel", name: "AutAngel", kind: "Peer community", location: "UK / online", url: "https://autangel.org.uk/", note: "Autistic-led community projects, peer groups, and events with an emphasis on autonomy and connection." },
];
let resourceCategory = null;
let resourceQuery = "";

function resources() {
  const saved = readJSON("luneura-v4-resources-saved", []);
  const visibleResources = RESOURCE_CATEGORIES.filter(c => !resourceQuery || `${c.name} ${c.kind} ${c.location} ${c.note}`.toLowerCase().includes(resourceQuery.toLowerCase()));
  return `<section class="scene resources-experience" aria-labelledby="resources-h">
    <header class="exp-head">
      <p class="exp-kicker">Resource finder</p>
      <h1 id="resources-h">Where would you like to go next?</h1>
      <p class="exp-lede">A small, curated set of external autism and women-focused organizations. Luneura does not rank or endorse every service they may offer—check fit, location, cost, and privacy for yourself.</p>
    </header>
    <div class="urgent-help-banner" role="region" aria-labelledby="urgent-help-h">
      <p class="urgent-help-kicker">If you need help right now</p>
      <h2 id="urgent-help-h">Luneura is not built for emergencies. Here is where to go instead.</h2>
      <p>If you or someone else may be in immediate danger, contact your local emergency number, or one of the crisis lines below.</p>
      <div class="urgent-help-list">
        <a class="urgent-help-item" href="tel:988"><strong>988 Suicide &amp; Crisis Lifeline</strong><span>Call or text 988 · US · 24/7</span></a>
        <a class="urgent-help-item" href="https://www.crisistextline.org" target="_blank" rel="noopener noreferrer"><strong>Crisis Text Line</strong><span>Text HOME to 741741 (US/Canada) · Text SHOUT to 85258 (UK) · 24/7</span></a>
        <a class="urgent-help-item" href="https://www.iasp.info/resources/Crisis_Centres/" target="_blank" rel="noopener noreferrer"><strong>Outside the US or UK</strong><span>International Association for Suicide Prevention's directory of local crisis centers</span></a>
      </div>
      <p class="urgent-help-note">These are independent, external services. Luneura does not operate, monitor, or receive anything from them.</p>
    </div>
    <div class="resource-catalog"><div class="catalog-tabs" aria-hidden="true"><span>COMMUNITY</span><span>GUIDES</span><span>WORLDWIDE</span></div><div class="resource-search"><input id="resource-search" type="search" value="${resourceQuery}" placeholder="Search peer groups, guides, location…"><span>${visibleResources.length} found</span></div>
    <div class="resource-funnel ${resourceCategory ? "is-narrowed" : ""}" role="group" aria-label="Choose a category">
      ${visibleResources.map(c => `<button class="funnel-chip ${resourceCategory === c.id ? "is-anchored" : ""} ${resourceCategory && resourceCategory !== c.id ? "is-receded" : ""}" data-resource-cat="${c.id}" aria-pressed="${resourceCategory === c.id}"><strong>${c.name}</strong><small>${c.kind}<br>${c.location}</small></button>`).join("") || `<p>No exact matches. Try “online”, “peer”, or “guides”.</p>`}
    </div>
    <div class="resource-results" aria-live="polite">
      ${resourceCategory ? (() => {
        const cat = RESOURCE_CATEGORIES.find(c => c.id === resourceCategory);
        return `<div class="result-card resource-found"><span class="resource-meta">${cat.kind} · ${cat.location}</span><strong>${cat.name}</strong><p>${cat.note}</p><div class="resource-actions"><a class="primary-action" href="${cat.url}" target="_blank" rel="noopener noreferrer">Visit site ↗</a><button class="text-action" data-resource-save="${cat.id}">${saved.includes(cat.id) ? "Saved ✓" : "Save for later"}</button><button class="text-action" data-route="communicate" data-seed-message="Questions I want to ask ${cat.name}: ">Prepare questions</button></div></div>`;
      })() : `<p class="research-empty">Choose an organization to see what it offers before opening its website.</p>`}
    </div>
    ${saved.length ? `<div class="research-saved"><h2>Saved (${saved.length})</h2><ul>${saved.map(id => { const c = RESOURCE_CATEGORIES.find(x => x.id === id); return c ? `<li>${c.name}</li>` : ""; }).join("")}</ul></div>` : ""}
    </div><button class="return-home" data-route="home">Return home</button>
  </section>`;
}
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>IEPs and 504 Plans for Autism — A Parent's Guide</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
:root{
  --ink:#17293D; --teal:#3E7C8C; --teal-deep:#2C5C68; --paper:#EFF4F7;
  --card:#FFFFFF; --amber:#C98A3E; --sage:#6B8F71; --line:#D8E2E8; --muted:#5B6E7C; --radius:14px;
}
*{box-sizing:border-box;}
html,body{margin:0;padding:0;background:var(--paper);color:var(--ink);font-family:'Inter',sans-serif;}
h1,h2,h3{font-family:'Fraunces',serif;font-weight:600;letter-spacing:-0.01em;margin:0 0 .4em;}
.mono{font-family:'IBM Plex Mono',monospace;}
.wrap{max-width:820px;margin:0 auto;padding:32px 20px 90px;}
.topbar{display:flex;align-items:center;justify-content:space-between;padding:8px 0 28px;border-bottom:1px solid var(--line);margin-bottom:32px;}
.topbar .brand{font-family:'Fraunces',serif;font-size:1.05rem;font-weight:600;color:var(--teal-deep);}
.topbar .brand span{color:var(--muted);font-family:'Inter',sans-serif;font-weight:400;font-size:.85rem;}
.hero h1{font-size:2.1rem;line-height:1.2;}
.hero p.lede{font-size:1.1rem;color:var(--muted);line-height:1.6;max-width:640px;}
.disclaimer{background:#FBF3E6;border:1px solid #EAD3A9;border-radius:10px;padding:14px 16px;font-size:.85rem;color:#6B4F22;margin:20px 0 8px;}
section{margin-top:52px;}
section h2{font-size:1.4rem;margin-bottom:14px;}
p{line-height:1.65;}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);padding:26px;}
table{width:100%;border-collapse:collapse;background:var(--card);border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;}
th,td{text-align:left;padding:12px 16px;border-bottom:1px solid var(--line);font-size:.92rem;vertical-align:top;}
th{background:#F7FBFC;font-family:'IBM Plex Mono',monospace;font-size:.72rem;text-transform:uppercase;letter-spacing:.05em;color:var(--teal-deep);}
tr:last-child td{border-bottom:none;}
.steps{counter-reset:step;display:flex;flex-direction:column;gap:0;}
.step{display:flex;gap:18px;padding:20px 0;border-bottom:1px solid var(--line);}
.step:last-child{border-bottom:none;}
.step-num{counter-increment:step;font-family:'Fraunces',serif;font-weight:600;font-size:1.3rem;color:var(--teal-deep);min-width:34px;}
.step-num::before{content:counter(step);}
.step h3{font-size:1.05rem;margin-bottom:6px;}
.step .meta{font-family:'IBM Plex Mono',monospace;font-size:.72rem;color:var(--amber);text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px;}
.letter{background:#F7FBFC;border:1px dashed var(--line);border-radius:12px;padding:22px 24px;font-family:'IBM Plex Mono',monospace;font-size:.86rem;line-height:1.7;white-space:pre-wrap;margin-top:14px;}
.copy-row{display:flex;justify-content:flex-end;margin-top:10px;}
.btn{font-family:'Inter',sans-serif;font-weight:600;font-size:.88rem;padding:10px 18px;border-radius:999px;border:1px solid var(--line);background:#fff;color:var(--teal-deep);cursor:pointer;}
.btn:hover{border-color:var(--teal-deep);}
.btn.copied{background:var(--sage);color:#fff;border-color:var(--sage);}
ul.tick{list-style:none;padding:0;margin:0;}
ul.tick li{position:relative;padding:8px 0 8px 26px;line-height:1.55;}
ul.tick li::before{content:"";position:absolute;left:0;top:14px;width:8px;height:8px;border-radius:50%;background:var(--teal);}
.accom-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:6px;}
@media(max-width:600px){.accom-grid{grid-template-columns:1fr;}}
.accom-card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px 18px;}
.accom-card .cat{font-family:'IBM Plex Mono',monospace;font-size:.7rem;text-transform:uppercase;letter-spacing:.05em;color:var(--teal-deep);margin-bottom:6px;}
.faq{border-top:1px solid var(--line);}
.faq-item{border-bottom:1px solid var(--line);padding:16px 0;}
.faq-item h3{font-size:.98rem;margin-bottom:6px;}
.faq-item p{color:var(--muted);font-size:.92rem;margin:0;}
.res-list{display:flex;flex-direction:column;gap:10px;margin-top:6px;}
.res-item{display:flex;flex-direction:column;gap:2px;padding:12px 0;border-bottom:1px solid var(--line);}
.res-item strong{font-size:.95rem;}
.res-item span{color:var(--muted);font-size:.85rem;}
footer.legal{margin-top:50px;text-align:center;font-size:.75rem;color:var(--muted);}
</style>
</head>
<body>
<div class="wrap">
  <div class="topbar">
    <div class="brand">School Support Guide <span>&nbsp;/ IEPs &amp; 504 Plans</span></div>
  </div>

  <div class="hero">
    <h1>IEPs and 504 Plans for an Autistic Child</h1>
    <p class="lede">A plain-language walkthrough of the two main paths to school-based support in the U.S. — what each one covers, how eligibility works for autism specifically, and the exact steps to request one.</p>
    <div class="disclaimer">This is educational information, not legal advice. Special education law (IDEA and Section 504) is federal, but timelines and procedures vary by state and district — check your state's Parent Training and Information (PTI) Center or a special education advocate/attorney for anything specific to your situation.</div>
  </div>

  <section>
    <h2>IEP vs. 504 Plan, at a glance</h2>
    <table>
      <tr><th></th><th>IEP</th><th>504 Plan</th></tr>
      <tr>
        <td>Governed by</td>
        <td>IDEA (Individuals with Disabilities Education Act)</td>
        <td>Section 504 of the Rehabilitation Act</td>
      </tr>
      <tr>
        <td>What it provides</td>
        <td>Specially designed instruction, related services (speech, OT, behavioral support), and individualized goals</td>
        <td>Accommodations and access changes within the general education setting — no specialized instruction</td>
      </tr>
      <tr>
        <td>Eligibility standard</td>
        <td>Has one of 13 disability categories <em>and</em> needs specialized instruction because of it</td>
        <td>Has a physical or mental impairment that substantially limits a major life activity (a lower bar than IDEA)</td>
      </tr>
      <tr>
        <td>Typical fit for autism</td>
        <td>When support needs affect academic progress and require specialized teaching, therapies, or a modified curriculum</td>
        <td>When a child can access general education with accommodations alone (extra time, sensory breaks, preferential seating)</td>
      </tr>
      <tr>
        <td>Review cycle</td>
        <td>Annual IEP review; full re-evaluation at least every 3 years</td>
        <td>Reviewed periodically — no fixed federal schedule, usually yearly in practice</td>
      </tr>
    </table>
    <p style="margin-top:14px;color:var(--muted);font-size:.9rem;">A child can only hold one at a time in practice — a child with an IEP is already covered by the stronger law, so IEP services include what a 504 would offer. Some children move from an IEP to a 504 later if they no longer need specialized instruction but still benefit from accommodations.</p>
  </section>

  <section>
    <h2>How to request one: step by step</h2>
    <div class="card">
      <div class="steps">
        <div class="step">
          <div class="step-num"></div>
          <div>
            <div class="meta">Start here</div>
            <h3>Put your request in writing</h3>
            <p>Email or mail a written request for a special education evaluation to your child's principal and the special education coordinator/director. Keep a dated copy. A verbal request at pickup doesn't start the legal clock — a written one does.</p>
          </div>
        </div>
        <div class="step">
          <div class="step-num"></div>
          <div>
            <div class="meta">Consent</div>
            <h3>Sign the consent form</h3>
            <p>The school will send a consent form before evaluating. Signing it starts the evaluation timeline — federal law sets a 60-day default, though some states use a different number of days (some count school days, not calendar days). Check your state's specific rule.</p>
          </div>
        </div>
        <div class="step">
          <div class="step-num"></div>
          <div>
            <div class="meta">Evaluation</div>
            <h3>The school evaluates across all suspected areas</h3>
            <p>For autism, this typically includes cognitive, academic, speech-language, occupational (sensory/motor), and social-emotional/behavioral assessments — done by a team, not one person. You can submit outside evaluations (a private neuropsych or developmental-pediatric report) as part of the record.</p>
          </div>
        </div>
        <div class="step">
          <div class="step-num"></div>
          <div>
            <div class="meta">Eligibility meeting</div>
            <h3>The team reviews results together — with you</h3>
            <p>You're a required member of this meeting, not just informed after the fact. The team decides whether your child qualifies under one of the 13 IDEA categories (autism is its own category) or meets the 504 standard.</p>
          </div>
        </div>
        <div class="step">
          <div class="step-num"></div>
          <div>
            <div class="meta">If eligible</div>
            <h3>The plan gets written</h3>
            <p>For an IEP, federal law requires the plan be finalized within 30 days of the eligibility determination. Goals should be specific and measurable. For a 504, there's no fixed federal deadline, but it should follow promptly — usually within a few weeks.</p>
          </div>
        </div>
        <div class="step">
          <div class="step-num"></div>
          <div>
            <div class="meta">Ongoing</div>
            <h3>Review and adjust</h3>
            <p>IEPs are reviewed at least annually (sooner if you request it) and re-evaluated at least every three years. If something isn't working, you can call an IEP meeting at any time — you don't have to wait for the annual date.</p>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section>
    <h2>Sample evaluation request letter</h2>
    <p>Edit the bracketed parts, then send it by email (so you have a timestamp) or certified mail.</p>
    <div class="letter" id="letter-text">[Date]

[Principal's Name]
[School Name and Address]

RE: Written Request for Special Education Evaluation — [Child's Full Name], DOB [Date of Birth]

Dear [Principal's Name],

I am writing to formally request that [Child's Name], a student at [School Name] in [Grade], be evaluated for special education eligibility under the Individuals with Disabilities Education Act (IDEA).

I believe my child may have a disability — specifically, autism — that is affecting their access to and progress in the general education curriculum. [Optional: briefly note specific concerns, e.g. "struggles with transitions, sensory sensitivity in the classroom, and difficulty following multi-step instructions."]

[Optional: "I have attached a copy of a recent evaluation/diagnosis from [provider name] for the team's reference."]

Please treat this letter as my formal written request to begin the evaluation process, and send me the consent form needed to proceed. I understand the district has 60 days (or my state's applicable timeline) from the date of my consent to complete the evaluation, and I look forward to being included as a full member of the evaluation and eligibility team.

Please confirm receipt of this letter at your earliest convenience.

Sincerely,
[Your Name]
[Phone Number] · [Email Address]</div>
    <div class="copy-row">
      <button class="btn" id="copy-btn">Copy letter</button>
    </div>
  </section>

  <section>
    <h2>Your rights along the way</h2>
    <div class="card">
      <ul class="tick">
        <li>The school needs your written consent before evaluating — they can't proceed without it.</li>
        <li>You're a required member of every eligibility and planning meeting, not just notified afterward.</li>
        <li>If you disagree with the school's evaluation, you can request an Independent Educational Evaluation (IEE) — and in many cases the district must pay for it or defend its own evaluation at a hearing.</li>
        <li>The school must give you written notice ("Prior Written Notice") any time it proposes or refuses to change your child's identification, evaluation, or services — including if they decline your evaluation request.</li>
        <li>You can bring an advocate, family member, or outside professional to any meeting.</li>
        <li>If your child already has private evaluations (developmental pediatrician, neuropsychologist, SLP), you can submit them as part of the record — the school isn't limited to its own testing.</li>
        <li>You can file a formal complaint with your state education agency or the U.S. Department of Education's Office for Civil Rights if you believe the process wasn't followed.</li>
      </ul>
    </div>
  </section>

  <section>
    <h2>Accommodations and supports often used for autism</h2>
    <p style="color:var(--muted);">Every plan should be individualized — this is a starting list to bring ideas to the table, not a menu to check off.</p>
    <div class="accom-grid">
      <div class="accom-card"><div class="cat">Sensory</div>Noise-reducing headphones, a quiet space to decompress, flexible seating, lighting adjustments</div>
      <div class="accom-card"><div class="cat">Communication</div>Visual schedules, AAC device access and support, extra processing time before responding</div>
      <div class="accom-card"><div class="cat">Transitions</div>Advance warning before switching activities, a consistent daily structure, a visual countdown</div>
      <div class="accom-card"><div class="cat">Social</div>Structured peer support (a lunch group, social skills group), a designated check-in adult</div>
      <div class="accom-card"><div class="cat">Academic</div>Modified assignments, extended time, breaking multi-step directions into smaller pieces</div>
      <div class="accom-card"><div class="cat">Related services</div>Speech-language therapy, occupational therapy, school-based counseling or behavioral support</div>
    </div>
  </section>

  <section>
    <h2>Common questions</h2>
    <div class="faq">
      <div class="faq-item">
        <h3>My child is already diagnosed with autism outside of school — do they automatically get an IEP?</h3>
        <p>No. A medical or clinical diagnosis doesn't automatically qualify a child for an IEP. The school still has to find that the autism affects educational performance and requires specialized instruction. The diagnosis is strong supporting evidence, though, and can shorten the school's own evaluation process.</p>
      </div>
      <div class="faq-item">
        <h3>What if the school says my child is "doing fine" and doesn't need an evaluation?</h3>
        <p>You still have the right to request a formal evaluation in writing, and the school must either proceed or give you written notice explaining why they're refusing. "Doing fine" academically doesn't rule out real struggles with sensory regulation, transitions, or social communication that a 504 or IEP could support.</p>
      </div>
      <div class="faq-item">
        <h3>Can we start with a 504 and move to an IEP later if needed?</h3>
        <p>Yes. If a 504 Plan isn't enough — your child isn't making adequate progress even with accommodations — that itself is a reason to request a full IDEA evaluation for an IEP.</p>
      </div>
      <div class="faq-item">
        <h3>Does my child need a specific test score or diagnosis label to qualify?</h3>
        <p>No single score decides it. Eligibility teams look at the whole picture — testing, teacher input, classroom observation, and your input as the parent — against the legal standard, not a cutoff number.</p>
      </div>
    </div>
  </section>

  <section>
    <h2>Where to go for more help</h2>
    <div class="res-list">
      <div class="res-item"><strong>Your state's Parent Training and Information (PTI) Center</strong><span>Federally funded, free, state-specific guidance — search "[your state] Parent Training and Information Center."</span></div>
      <div class="res-item"><strong>Your school district's special education office</strong><span>Ask for the district's Section 504/IDEA parent handbook — most districts publish one.</span></div>
      <div class="res-item"><strong>A special education advocate or attorney</strong><span>Worth considering if a request is denied, delayed, or you disagree with an eligibility decision.</span></div>
      <div class="res-item"><strong>U.S. Department of Education, Office for Civil Rights</strong><span>Where to file a complaint about a Section 504 process specifically.</span></div>
    </div>
  </section>

  <footer class="legal">This page is educational and does not constitute legal advice. Laws and timelines vary by state — verify current requirements with your state education agency.</footer>
</div>

<script>
document.getElementById('copy-btn').addEventListener('click', async ()=>{
  const text = document.getElementById('letter-text').innerText;
  const btn = document.getElementById('copy-btn');
  try{
    await navigator.clipboard.writeText(text);
    btn.textContent = 'Copied ✓';
    btn.classList.add('copied');
    setTimeout(()=>{ btn.textContent='Copy letter'; btn.classList.remove('copied'); }, 2000);
  }catch(e){
    btn.textContent = 'Select the text above to copy';
  }
});
</script>
</body>
</html>

// ---- Luneura Guide shell -------------------------------------------------------
// UI copy and future service boundaries stay separate from the route renderer.
// No provider, translation, safety inference, chat history, or memory exists yet.
const GUIDE_LANGUAGES=[{id:"en",label:"English",status:"current"}];
const GUIDE_COPY={en:{
  eyebrow:"Luneura Guide",title:"Talk it through.",lede:"Write in the language that feels easiest.",
  intro:"The Luneura Guide is being designed to help you find where to start, understand something, or prepare what you want to say.",
  development:"Luneura’s conversational guide is in development.",developmentDetail:"It is being designed to support multiple languages and help people find, understand, and use Luneura’s tools.",
  languageNote:"You’ll also be able to write in the language that feels easiest. More languages will be named only when they are genuinely available."
}};
const GUIDE_ARCHITECTURE=Object.freeze({provider:null,translation:null,safetyRouting:null,persistence:"none",requiresExplicitKeep:true});
const GUIDE_MODES=[
  {id:"find",label:"Find where to start",prompt:"I’m not sure what I need.",detail:"Describe what is making today difficult. The future Guide can help narrow the choices, then you decide which Luneura tool to open.",routes:[["reset","Calm Reset"],["journal","Journal"],["coping","Support Kit"],["plan","Plan"],["assessment","Notice Your Patterns"]]},
  {id:"understand",label:"Help me understand",prompt:"Explain something in a way that makes sense to me.",detail:"Ask about a concept or a Luneura topic. Future explanations will need to distinguish reviewed Luneura information, research sources, and general explanation.",routes:[["understand","Understand"],["research","Research"],["stories","Stories"],["resources","Resources"]]},
  {id:"say",label:"Help me say it",prompt:"Help me prepare what I want to communicate.",detail:"Describe the situation in your own words or language. The future Guide can help you prepare language, then you choose whether to move it into Communicate.",routes:[["communicate","Open Communicate"]]}
];
let guideMode="find";
function guide(){
  const copy=GUIDE_COPY.en,mode=GUIDE_MODES.find(x=>x.id===guideMode)||GUIDE_MODES[0];
  return `<section class="scene guide-experience" aria-labelledby="guide-h">
    <header class="guide-head"><div><p class="exp-kicker">${copy.eyebrow}</p><h1 id="guide-h">${copy.title}</h1><p class="guide-language-promise">${copy.lede}</p><p>${copy.intro}</p></div><aside class="guide-dev-note"><strong>${copy.development}</strong><p>${copy.developmentDetail}</p></aside></header>
    <div class="guide-workspace">
      <nav class="guide-mode-rail" aria-label="Choose how the Guide may help">${GUIDE_MODES.map((item,i)=>`<button data-guide-mode="${item.id}" aria-pressed="${item.id===guideMode}"><span>0${i+1}</span><b>${item.label}</b><small>${item.prompt}</small></button>`).join("")}</nav>
      <section class="guide-conversation" aria-label="Luneura Guide conversation preview">
        <header><div><span>Current starting point</span><h2>${mode.label}</h2></div><label>Language<select aria-label="Guide language" disabled>${GUIDE_LANGUAGES.map(x=>`<option value="${x.id}">${x.label} · current interface</option>`).join("")}</select></label></header>
        <div class="guide-thread" role="log" aria-live="polite" aria-label="Conversation preview"><p class="guide-preview-label">Interface preview · no conversation is running</p><article class="guide-message guide-message-user"><span>You</span><div><h3>${mode.prompt}</h3><p>Your future message would appear here. Nothing typed below is sent or saved.</p></div></article><article class="guide-message guide-message-response"><span>Luneura Guide</span><div><h3>Guide responses will appear here.</h3><p>${mode.detail}</p><div class="guide-route-strip">${mode.routes.map(([route,label])=>`<button data-route="${route}">${label} →</button>`).join("")}</div><footer>Based on — a future reviewed Luneura topic or source</footer></div></article></div>
        <div class="guide-language-principle"><span>When communication matters</span><strong>Keep the original and translated versions visible together.</strong><p>This is a design principle for the future translation layer. Translation is not active yet.</p></div>
        <form class="guide-composer" aria-label="Future Guide message composer" onsubmit="return false"><div class="guide-composer-top"><label for="guide-message">What would you like to talk through?</label><span>Preview only · not sent or saved</span></div><div class="guide-compose-row"><textarea id="guide-message" rows="3" placeholder="Type a draft here to preview the conversation…"></textarea><button type="submit" disabled aria-describedby="guide-send-status">Send</button></div><div><button type="button" data-guide-clear-draft>Clear draft</button><small id="guide-send-status">Sending will become available only after the service and privacy safeguards are reviewed.</small></div></form>
        <p class="guide-session-note">No conversation is running or being saved. Anything you eventually keep in Journal, Plan, Communicate, Support Kit, or My Luneura will require a separate, explicit choice.</p>
      </section>
      <aside class="guide-action-drawer"><p>Future user-chosen actions</p>${[["journal","Write privately"],["communicate","Make a communication card"],["plan","Add something to Plan"],["profile","Keep something in My Luneura"],["resources","Find outside support"]].map(([route,label])=>`<button data-route="${route}">${label}<span>→</span></button>`).join("")}<div><strong>Need urgent help?</strong><p>The Guide will not provide emergency support. Use local emergency or crisis services when someone may be in immediate danger.</p><button data-route="resources">Open resources →</button></div></aside>
    </div>
    <footer class="guide-boundary"><strong>The Guide will help you use Luneura. It will not replace it.</strong><span>Not therapy · not diagnosis · not crisis care · not automatic personal memory</span><button data-route="trust">Read privacy and boundaries →</button></footer>
  </section>`;
}

// ---- Trust, privacy & how Luneura works ---------------------------------------
function trust(){
  return `<section class="scene trust-experience" aria-labelledby="trust-h">
    <header class="exp-head"><p class="exp-kicker">Trust, privacy & how Luneura works</p><h1 id="trust-h">Clear boundaries, in plain language</h1><p class="exp-lede">Luneura should earn trust through transparency—not by implying credentials or certainty it does not have.</p></header>
    <div class="trust-ledger">
      <article><span>01</span><h2>What Luneura is</h2><p>A private, interactive self-understanding and preparation space. You can journal, prepare words, plan, explore supports, read plain-language research, and keep what is useful.</p></article>
      <article><span>02</span><h2>What it is not</h2><p>It is not diagnosis, a screener, therapy, medical treatment, crisis care, a clinical record, or a replacement for individual professional support.</p></article>
      <article><span>03</span><h2>Who can use it</h2><p>Diagnosed, self-identifying, questioning, and curious users are welcome. Recognizing an experience here does not mean someone is autistic; many experiences have several possible explanations.</p></article>
      <article><span>04</span><h2>How content is created right now</h2><p>This preview combines plain-language product writing, cited research seed material, practical tools, and illustrative lived-experience stories. It has <strong>not yet undergone independent clinical, academic, accessibility, or autistic-advisory review</strong>. No partnership or validation is implied.</p></article>
      <article><span>05</span><h2>How research summaries work</h2><p>Summaries separate what was studied, what was found, what was not proved, and important limitations. A single study never applies to everyone. Some seed references are incomplete and are labeled as such rather than filled with invented details.</p><button class="text-action" data-route="research">Open the research library →</button></article>
      <article><span>06</span><h2>How saving works</h2><p>Luneura currently uses this browser’s local storage. Information is not automatically sent to a Luneura account or server. Someone using the same browser profile may be able to open it. Browser clearing can erase it, and another browser or device will not automatically have it.</p><button class="text-action" data-route="profile">Manage local data →</button></article>
      <article><span>07</span><h2>Shared or managed devices</h2><p>A family, school, work, library, or shared browser may not be a private place to write. Journal offers a session-only choice before the first sensitive save. Session-only writing disappears when this tab is closed or refreshed.</p></article>
      <article><span>08</span><h2>Urgent or clinical help</h2><p>Luneura cannot monitor safety or respond in an emergency. If someone may be in immediate danger, contact local emergency or crisis support. Questions about diagnosis, medication, or medical symptoms belong with an appropriately qualified professional.</p></article>
      <article><span>09</span><h2>Review and corrections</h2><p>This implementation records its limitations honestly, but a formal editorial owner, review schedule, correction channel, independent professional review, and compensated autistic advisory process still need to be established before broader recommendation claims are appropriate.</p><p class="trust-reviewed">Product information reviewed in this preview: August 2026</p></article>
      <article><span>10</span><h2>Luneura Guide is a future feature</h2><p>The conversational Guide is in development. There is no AI provider, working chat service, translation service, or persistent Guide memory connected in this version. The current page demonstrates the intended interaction and boundaries only.</p><button class="text-action" data-route="guide">Open the Guide shell →</button></article>
      <article><span>11</span><h2>Future Guide data handling is not decided</h2><p>Most current Luneura data stays in this browser profile. A future conversational service may need to send message text to a server or model provider. Provider, retention, training, deletion, security, and international data-handling details must be selected, reviewed, and documented before launch. The local-first statement above must not be assumed to cover future Guide conversations.</p></article>
    </div>
    <button class="return-home" data-route="home">Return home</button>
  </section>`;
}

// ---- Readable summary (shareable with a trusted professional) --------------------
// Plain-text reformatting of the user's own saved data. No new interpretation is added.
function buildLuneuraSummaryText() {
  const lines = ["Luneura Summary", `Prepared: ${new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}`, ""];

  const history = checkinHistory();
  if (history.length) {
    lines.push("CHECK-INS", `${history.length} check-ins saved on this device.`);
    checkinFrequency(history).forEach(e => lines.push(`- ${e.label}: ${e.count}`));
    const trend = checkinTrend(history);
    if (trend) lines.push(TREND_COPY[trend]);
    lines.push("");
  }

  const kept = personalKnowledge();
  if (kept.length) {
    lines.push("THINGS I INTENTIONALLY KEPT");
    kept.forEach(item => lines.push(`- ${item.title}: ${item.text}${item.note ? ` — ${item.note}` : ""}`));
    lines.push("");
  }

  const kit = kitState();
  if (kit.length) {
    lines.push("SUPPORT KIT", ...kit.map(id => { const item = KIT_ITEMS.find(i => i.id === id); return `- ${item ? item.name : id}`; }), "");
  }

  const planNow = localStorage.getItem("luneura-v4-plan") || "";
  if (planNow) lines.push("CURRENT FOCUS", planNow, "");

  lines.push("This summary includes intentional keeps only. Full Journal entries are excluded. Luneura does not interpret or send this information anywhere automatically.");
  return lines.join("\n");
}

// ---- Legacy My Luneura renderer retained only as a migration reference ----------
let profileBookPage=0;
let profileBookDirection="next";
let scrapbookTurning=false;
function turnScrapbookTo(nextPage,direction,focusSelector){
  if(scrapbookTurning||nextPage===profileBookPage)return;
  scrapbookTurning=true;profileBookDirection=direction;
  const commit=()=>{profileBookPage=nextPage;const settings=scrapbookSettings();settings.lastPage=profileBookPage;writeJSON("luneura-v4-scrapbook-settings",settings);main.innerHTML=profile();enhanceScrapbook();scrapbookTurning=false;document.querySelector(focusSelector)?.focus({preventScroll:true});};
  const paper=main.querySelector(".sb-paper");
  if(!paper||document.documentElement.classList.contains("reduce-motion")){commit();return;}
  const sign=direction==="next"?-1:1;
  paper.style.transformOrigin=direction==="next"?"left center":"right center";
  paper.animate([{transform:"perspective(1600px) rotateY(0deg)",opacity:1},{transform:`perspective(1600px) rotateY(${sign*68}deg) translateX(${sign*-24}px)`,opacity:.35}],{duration:300,easing:"cubic-bezier(.55,.05,.75,.4)",fill:"forwards"}).finished.then(commit).catch(commit);
}
function legacyProfile() {
  const entries = journalEntries().slice().sort((a,b)=>new Date(b.date)-new Date(a.date));
  const kit = kitState();
  const kitRecordsSaved=kitRecords();
  const saved = readJSON("luneura-v4-research-saved", []);
  const resourcesSaved = readJSON("luneura-v4-resources-saved", []);
  const customCards=readJSON("luneura-v4-custom-flashcards",[]); const usedCardIds=readJSON("luneura-v4-used-flashcards",[]); const allCommCards=communicationCards(); const usedCards=usedCardIds.map(id=>allCommCards.find(card=>card.id===id)).filter(Boolean); const savedStories=readJSON("luneura-v4-saved-stories",[]); const planDays=plannerNotes();
  const today=new Date(),year=today.getFullYear(),month=today.getMonth(),monthName=today.toLocaleDateString(undefined,{month:"long"});
  const monthDays=Object.entries(planDays).filter(([key])=>{const d=new Date(`${key}T12:00:00`);return d.getFullYear()===year&&d.getMonth()===month;});
  const entryMood=entry=>(entry.stickers||[]).map(s=>JOURNAL_STICKERS.find(([id])=>id===s.kind)).find(Boolean);
  const scrapbook=scrapbookSettings();
  const firstOfMonth=new Date(year,month,1),daysInMonth=new Date(year,month+1,0).getDate();
  const bookPages=[
    `<div class="book-cover-page"><span>MY LUNEURA</span><h2>Things that help me be me</h2><p>A personal scrapbook of journal pages, plans, supports, flashcards, and things worth keeping.</p><div class="book-cover-counts"><b>${entries.length}<small>journal pages</small></b><b>${monthDays.reduce((n,[,notes])=>n+notes.length,0)}<small>planner notes</small></b><b>${customCards.length+usedCards.length}<small>phrase cards</small></b><b>${kit.length}<small>kit supports</small></b></div><em>${monthName} ${year}</em></div>`,
    `<div class="book-spread book-journal-spread"><div class="book-margin-note"><b>Journal scraps</b><p>${entries.length?"Little pieces of what I noticed.":"This page is waiting for you."}</p><button data-route="journal">Add a page →</button></div><div class="book-photo-grid">${entries.length?entries.slice(0,6).map((entry,index)=>{const mood=entryMood(entry);return `<button data-profile-entry="${entry.id}" class="book-journal-scrap entry-design-${entry.design||"plain"}" style="--scrap-r:${index%2?1.5:-1.5}deg"><span>${new Date(entry.date).toLocaleDateString(undefined,{month:"short",day:"numeric"})}</span>${mood?`<i>${journalStickerVisual(mood)}</i>`:""}<p>${(entry.text||"A blank page").slice(0,64)}</p></button>`;}).join(""):`<button class="book-empty-scrap" data-route="journal">＋ Start your first journal page</button>`}</div></div>`,
    `<div class="book-spread book-calendar-spread"><aside><div class="planner-washi" aria-hidden="true"></div><span>${monthName.toUpperCase()}</span><h2>Notes & little plans</h2><div class="book-note-list">${monthDays.length?monthDays.slice(0,5).map(([key,notes],index)=>`<button data-profile-plan-day="${key}" class="sticky-${notes[0]?.color||["sunshine","mint","blush"][index%3]}"><b>${new Date(`${key}T12:00:00`).getDate()}</b><span>${notes.map(noteText).join(", ")}</span></button>`).join(""):`<p>Add sticky notes, gentle plans, or reminders to your month.</p>`}</div><button data-route="plan">Open full planner →</button></aside><div class="book-month"><header><div><small>MONTHLY VIEW</small><strong>${monthName}</strong></div><span>${year}</span></header><div class="book-weekdays">${["SUN","MON","TUE","WED","THU","FRI","SAT"].map(d=>`<b>${d}</b>`).join("")}</div><div class="book-month-grid">${Array.from({length:firstOfMonth.getDay()},()=>`<i></i>`).join("")}${Array.from({length:daysInMonth},(_,i)=>{const d=new Date(year,month,i+1),key=plannerDateKey(d),notes=planDays[key]||[];return `<button data-profile-plan-day="${key}" class="${notes.length?"has-note":""} ${d.toDateString()===today.toDateString()?"is-today":""}"><span>${i+1}</span>${notes.length?`<small class="book-day-note sticky-${notes[0].color||"sunshine"}">${noteText(notes[0]).slice(0,18)}</small>`:""}</button>`;}).join("")}</div><footer><span>choose any day to open it</span><button data-route="plan">＋ add a sticky</button></footer></div></div>`,
    `<div class="book-spread book-flashcard-spread"><section><span>COMMUNICATION DECK</span><h2>Words I can reach for</h2><p>Cards you made or used are gathered here, so useful words do not disappear when you need them.</p><button data-route="communicate">Open flashcards →</button></section><div class="book-flashcard-deck">${[...customCards,...usedCards.filter(card=>!customCards.some(custom=>custom.id===card.id))].slice(0,6).map((card,index)=>`<button data-route="communicate" class="${card.custom===false?"was-used":"was-added"}" style="--card-r:${index%2?1.4:-1.4}deg"><span>${card.custom===false?"USED":"MY CARD"}</span><strong>${card.title}</strong><p>${card.text}</p><i>${String(index+1).padStart(2,"0")}</i></button>`).join("")||`<button class="book-empty-flashcard" data-route="communicate"><strong>Make your first card</strong><p>Save words for asking, explaining, pausing, or setting a boundary.</p></button>`}</div></div>`,
    `<div class="book-spread book-kit-spread"><section><span>PACKED WITH CARE</span><h2>My support kit</h2><div>${kit.length?kit.map(id=>{const item=KIT_ITEMS.find(i=>i.id===id);return `<article>${itemIcon(id)}<b>${item?.name||id}</b></article>`;}).join(""):`<button data-route="coping">＋ Pack a support</button>`}</div><button data-route="coping">Change my kit →</button></section><aside><h2>Things I kept</h2>${savedStories.slice(0,2).map(id=>`<p><span>LETTER</span>${STORIES[id]?.title||"Saved story"}</p>`).join("")}${saved.slice(0,2).map(id=>`<p><span>EVIDENCE</span>${RESEARCH_LIBRARY.find(r=>r.id===id)?.title||id}</p>`).join("")}${customCards.slice(0,2).map(card=>`<p><span>FLASHCARD</span>${card.title}</p>`).join("")}${!savedStories.length&&!saved.length&&!customCards.length?`<p class="book-empty-keepsake">Nothing tucked in yet.</p>`:""}</aside></div>`
  ];
  profileBookPage=Math.max(0,Math.min(profileBookPage,bookPages.length-1));
  return `<section class="scene profile-experience" aria-labelledby="profile-h">
    <header class="exp-head">
      <p class="exp-kicker">My Luneura</p>
      <h1 id="profile-h">Your scrapbook, all together</h1>
      <p class="exp-lede">A personal collection of what you have written, planned, packed, and saved. Most saved items live in this browser profile${journalPrivacyMode()==="session"?"; this journal session is temporary":""}.</p>
    </header>
    <aside class="book-customizer" aria-label="Customize scrapbook"><div><strong>Make the book yours</strong><small>Changes apply to the whole scrapbook and PDF.</small></div><fieldset><legend>Cover</legend>${["honey","peach","sage","sky"].map(value=>`<button data-scrapbook-set="cover" data-value="${value}" class="swatch-${value}" aria-label="${value} cover" aria-pressed="${scrapbook.cover===value}"></button>`).join("")}</fieldset><fieldset><legend>Rings</legend>${["lilac","coral","teal","gold"].map(value=>`<button data-scrapbook-set="rings" data-value="${value}" class="ring-${value}" aria-label="${value} rings" aria-pressed="${scrapbook.rings===value}"></button>`).join("")}</fieldset><fieldset class="book-option-set"><legend>Paper</legend>${[["cream","Warm"],["white","White"],["linen","Linen"]].map(([value,label])=>`<button data-scrapbook-set="paper" data-value="${value}" aria-pressed="${scrapbook.paper===value}">${label}</button>`).join("")}</fieldset><fieldset class="book-option-set"><legend>Decorations</legend>${[["botanical","Leaves"],["stars","Stars"],["hearts","Hearts"],["minimal","None"]].map(([value,label])=>`<button data-scrapbook-set="decor" data-value="${value}" aria-pressed="${scrapbook.decor===value}">${label}</button>`).join("")}</fieldset></aside>
    <div class="my-flipbook cover-${scrapbook.cover} rings-${scrapbook.rings} paper-${scrapbook.paper} decor-${scrapbook.decor}" aria-label="My Luneura scrapbook">
      <div class="book-tabs" aria-hidden="true"><span>Cover</span><span>Journal</span><span>Planner</span><span>Cards</span><span>Kit</span></div>
      <div class="book-rings" aria-hidden="true">${Array.from({length:8},()=>`<i></i>`).join("")}</div>
      <div class="book-paper turn-${profileBookDirection}" data-book-page="${profileBookPage}"><span class="book-page-decor" aria-hidden="true"></span>${bookPages[profileBookPage]}<i class="book-page-curl" aria-hidden="true"></i></div>
      <div class="book-print-pages" aria-hidden="true">${bookPages.map((page,index)=>`<section><div class="print-book-frame"><div class="print-book-rings">${Array.from({length:7},()=>`<i></i>`).join("")}</div><div class="print-book-tabs"><i></i><i></i><i></i></div><span class="book-page-decor"></span><header>My Luneura · Page ${index+1} of ${bookPages.length}</header>${page}<small class="print-page-number">${index+1}</small></div></section>`).join("")}</div>
      <nav class="book-controls" aria-label="Scrapbook pages"><button data-profile-book="prev" ${profileBookPage===0?"disabled":""}>← Previous</button><span>Page ${profileBookPage+1} of ${bookPages.length}</span><button data-profile-book="next" ${profileBookPage===bookPages.length-1?"disabled":""}>Next →</button></nav>
      <button class="book-download" data-action="print-scrapbook">Download / save as PDF</button>
    </div>
    <details class="my-scrapbook-index"><summary>Browse the same collection as cards</summary>
    <div class="my-scrapbook-board">
      <section class="my-journal-stack" aria-labelledby="my-journal-title"><div class="my-board-tape" aria-hidden="true"></div><header><span>01</span><div><h2 id="my-journal-title">Journal pages</h2><p>${entries.length} private entr${entries.length===1?"y":"ies"}</p></div><button data-route="journal">Open journal →</button></header><div class="my-page-grid">
        ${entries.length?entries.slice(0,6).map((entry,index)=>{const mood=entryMood(entry);return `<button class="my-page-preview entry-design-${entry.design||"plain"}" data-profile-entry="${entry.id}" style="--page-tilt:${index%2?1.2:-1.2}deg"><span>${new Date(entry.date).toLocaleDateString(undefined,{month:"short",day:"numeric"})}</span>${mood?`<i>${journalStickerVisual(mood)}</i>`:""}<p>${(entry.text||"A blank page").slice(0,80)}${entry.text?.length>80?"…":""}</p><b>open page</b></button>`;}).join(""):`<button class="my-empty-page" data-route="journal"><span>＋</span><strong>Start your first page</strong><small>Words, fragments, and stickers all count.</small></button>`}
      </div></section>
      <section class="my-planner-book" aria-labelledby="my-planner-title"><header><span>02</span><div><h2 id="my-planner-title">${monthName} planner</h2><p>${monthDays.reduce((n,[,notes])=>n+notes.length,0)} sticky notes this month</p></div><button data-route="plan">Open planner →</button></header><div class="my-planner-week">${Array.from({length:7},(_,offset)=>{const d=new Date(today);d.setDate(today.getDate()-today.getDay()+offset);const key=plannerDateKey(d),notes=planDays[key]||[];return `<button data-profile-plan-day="${key}" class="${d.toDateString()===today.toDateString()?"is-today":""}"><span>${d.toLocaleDateString(undefined,{weekday:"short"})}</span><b>${d.getDate()}</b>${notes.slice(0,2).map(note=>`<i class="sticky-${note.color||"sunshine"}">${noteText(note)}</i>`).join("")}</button>`;}).join("")}</div><p class="my-planner-note">A small look at this week · choose a day to add or move notes</p></section>
      <section class="my-kit-pouch" aria-labelledby="my-kit-title"><div class="my-kit-handle" aria-hidden="true"></div><header><span>03</span><div><h2 id="my-kit-title">My support kit</h2><p>${kit.length} support${kit.length===1?"":"s"} packed</p></div><button data-route="coping">Open kit →</button></header><div class="my-kit-items">${kit.length?kit.map(id=>{const item=KIT_ITEMS.find(i=>i.id===id);return `<div>${itemIcon(id)}<span>${item?.name||id}</span></div>`;}).join(""):`<button data-route="coping"><span>＋</span>Pack something that helps</button>`}</div></section>
      <section class="my-keepsake-pocket" aria-labelledby="my-keepsakes-title"><header><span>04</span><div><h2 id="my-keepsakes-title">Things I kept</h2><p>Research, resources, stories & cards</p></div></header><div>${savedStories.slice(0,2).map(id=>`<button data-route="stories"><span>Letter</span><b>${STORIES[id]?.title||"Saved story"}</b></button>`).join("")}${saved.slice(0,2).map(id=>{const research=RESEARCH_LIBRARY.find(r=>r.id===id);return `<button data-route="research"><span>Evidence</span><b>${research?.title||id}</b></button>`;}).join("")}${customCards.slice(0,2).map(card=>`<button data-route="communicate"><span>Flashcard</span><b>${card.title}</b></button>`).join("")}${!savedStories.length&&!saved.length&&!customCards.length?`<p>Nothing tucked in here yet. Save anything you want to find again.</p>`:""}</div></section>
    </div></details>
    <details class="local-data-manager"><summary>Manage everything saved on this device</summary><div class="local-data-body">${customCards.map(c=>`<div><span>Flashcard · ${c.title}</span><button data-local-delete="flashcard" data-id="${c.id}">Delete</button></div>`).join("")}${resourcesSaved.map(id=>`<div><span>Resource · ${RESOURCE_CATEGORIES.find(c=>c.id===id)?.name||id}</span><button data-local-delete="resource" data-id="${id}">Delete</button></div>`).join("")}${savedStories.map(id=>`<div><span>Story · ${STORIES[id]?.title||id}</span><button data-local-delete="story" data-id="${id}">Delete</button></div>`).join("")}${Object.keys(kitRecordsSaved).map(id=>`<div><span>Support note · ${KIT_ITEMS.find(item=>item.id===id)?.name||id}</span><button data-local-delete="kit-record" data-id="${id}">Delete</button></div>`).join("")}${Object.entries(planDays).map(([id,notes])=>`<div><span>Calendar · ${id}: ${notes.map(noteText).join(", ")}</span><button data-local-delete="plan-day" data-id="${id}">Delete</button></div>`).join("")||`<p>Nothing extra saved yet.</p>`}</div></details>
    <div class="profile-danger">
      <h2>Local data</h2>
      <p>Saved Luneura items use this browser's local storage — nothing is automatically uploaded to a Luneura account or server. Other people using this browser profile may be able to open them. Browsers can erase them when site data is cleared.${journalPrivacyMode()==="session"?" Your current journal session is held only in this open page and disappears on refresh or close.":""}</p>
      <p>A readable summary is also available if you want something to bring to a therapist, doctor, or school — it's a plain reformatting of what you've already saved, never sent anywhere automatically.</p>
      <div class="profile-danger-actions">
        <button class="text-action" data-action="export-summary">Download a readable summary</button>
        <button class="text-action" data-action="export-data">Download my data</button>
        <button class="text-action danger" data-action="clear-all-data">Clear all local data</button>
      </div>
    </div>
    <button class="return-home" data-route="home">Return home</button>
  </section>`;
}

// ---- My Luneura: intentional personal field book ---------------------------------
function savedResearchItems(){return readJSON("luneura-v4-research-saved",[]).map(id=>{const item=RESEARCH_LIBRARY.find(x=>x.id===id);return item&&{id:`research-${id}`,type:"learned",sourceId:id,title:item.title,text:item.summary||item.takeaway||"Saved research",source:"Research"};}).filter(Boolean);}
function savedResourceItems(){return readJSON("luneura-v4-resources-saved",[]).map(id=>{const item=RESOURCE_CATEGORIES.find(x=>x.id===id);return item&&{id:`resource-${id}`,type:"learned",sourceId:id,title:item.name,text:item.description||"Saved outside resource",source:"Resource"};}).filter(Boolean);}
function savedStoryItems(){return readJSON("luneura-v4-saved-stories",[]).map(id=>{const item=STORIES[id];return item&&{id:`story-${id}`,type:"learned",sourceId:id,title:item.title,text:"Editorial composite story saved to revisit",source:"Editorial story"};}).filter(Boolean);}
function shareSelection(){return readJSON("luneura-v4-share-selection",[]);}
function scrapbookCandidates(){
  const cards=readJSON("luneura-v4-custom-flashcards",[]).map(c=>({id:`card-${c.id}`,type:"words",sourceId:c.id,title:c.title,text:c.text,source:"My flashcard"}));
  return [...personalKnowledge(),...cards,...savedResearchItems(),...savedResourceItems(),...savedStoryItems()];
}
function fieldPiece(item,index){return `<article class="field-piece type-${item.type}" style="--piece-tilt:${index%2?1:-1}deg"><span>${escapeHTML(item.source||item.type)}</span><h3>${escapeHTML(item.title||"Something I kept")}</h3><p>${escapeHTML(item.text||"")}</p>${personalKnowledge().some(x=>x.id===item.id)?`<label>My note<textarea data-memory-note="${item.id}" placeholder="Add context for future me">${escapeHTML(item.note||"")}</textarea></label><div><button data-memory-move="up" data-id="${item.id}" aria-label="Move earlier">↑</button><button data-memory-move="down" data-id="${item.id}" aria-label="Move later">↓</button><button data-memory-remove="${item.id}">Remove</button></div>`:`<button data-scrap-remove="${item.id}">Remove from scrapbook</button>`}</article>`;}
function fieldEmpty(route,title,text){return `<button class="field-empty" data-route="${route}"><strong>${title}</strong><span>${text}</span><b>Open this space →</b></button>`;}
function fieldProfileV1(){
  const settings=scrapbookSettings(), all=scrapbookCandidates();
  const noticed=all.filter(x=>x.type==="noticed"), helps=all.filter(x=>x.type==="support"), words=all.filter(x=>x.type==="words"), learned=all.filter(x=>x.type==="learned"), journalKeeps=all.filter(x=>x.type==="journal");
  const nextStep=localStorage.getItem("luneura-v4-plan")||"";
  const pages=[
    `<section class="field-cover"><p>MY LUNEURA</p><h2>A field book for knowing myself</h2><p>Only things I intentionally keep appear here. My private Journal stays separate unless I write a separate keepsake.</p><nav>${[[1,"Things I noticed"],[2,"What helps"],[3,"Words I saved"],[4,"Things I learned"],[5,"What I’m trying"]].map(([i,t])=>`<button data-profile-page="${i}"><span>0${i}</span>${t}</button>`).join("")}</nav><small>Private · local to this browser · editable</small></section>`,
    `<section class="field-section"><header><span>01</span><div><p>THINGS I NOTICED</p><h2>Patterns worth remembering</h2></div></header><div class="field-pieces">${noticed.length?noticed.map(fieldPiece).join(""):fieldEmpty("assessment","Notice something gently","Explore experiences without scores or diagnosis.")}</div></section>`,
    `<section class="field-section"><header><span>02</span><div><p>WHAT HELPS</p><h2>Support that has earned a place</h2></div></header><div class="field-pieces">${helps.length?helps.map(fieldPiece).join(""):fieldEmpty("coping","Try a support","Keep what you learn after trying something.")}</div></section>`,
    `<section class="field-section"><header><span>03</span><div><p>WORDS I SAVED</p><h2>Language I can reach for</h2></div></header><div class="field-pieces">${words.length?words.map(fieldPiece).join(""):fieldEmpty("communicate","Make a flashcard","Save language for asking, explaining, pausing, or setting a boundary.")}</div></section>`,
    `<section class="field-section"><header><span>04</span><div><p>THINGS I LEARNED</p><h2>Research, resources & perspectives</h2></div></header><div class="field-pieces">${learned.length?learned.map(fieldPiece).join(""):fieldEmpty("research","Keep something useful","Saved evidence, outside resources, and editorial stories gather here.")}</div></section>`,
    `<section class="field-section"><header><span>05</span><div><p>WHAT I’M TRYING</p><h2>One next step, with room to change</h2></div></header>${nextStep?`<article class="next-step-slip"><span>MY CURRENT FOCUS</span><p>${escapeHTML(nextStep)}</p><button data-route="plan">Open planner →</button></article>`:fieldEmpty("plan","Choose one gentle next step","A plan can be changed, moved, or removed.")}<div class="journal-keeps"><h3>Journal keepsakes</h3><p>These are separate notes you explicitly chose to keep—not your Journal entries.</p><div class="field-pieces">${journalKeeps.length?journalKeeps.map(fieldPiece).join(""):fieldEmpty("journal","Write a separate keepsake","Your full private Journal is never added automatically.")}</div></div></section>`
  ];
  profileBookPage=Math.max(0,Math.min(profileBookPage,pages.length-1));
  const selected=shareSelection(), selectedItems=all.filter(x=>selected.includes(x.id));
  return `<section class="scene fieldbook-experience" aria-labelledby="profile-h"><header class="exp-head"><p class="exp-kicker">My Luneura</p><h1 id="profile-h">The things I chose to keep</h1><p class="exp-lede">A private, editable field book built from intentional keeps across Luneura. Nothing is interpreted or shared automatically.</p></header>
  <aside class="fieldbook-customizer"><strong>Make the book feel like yours</strong><div><label>Mood<select data-scrapbook-set="mood">${[["warm","Warm"],["quiet","Quiet"],["clear","Clear"],["deep","Deep"]].map(([v,l])=>`<option value="${v}" ${settings.mood===v?"selected":""}>${l}</option>`).join("")}</select></label><label>Paper<select data-scrapbook-set="paper">${[["cream","Cream"],["white","White"],["linen","Linen"]].map(([v,l])=>`<option value="${v}" ${settings.paper===v?"selected":""}>${l}</option>`).join("")}</select></label><label>Accent<select data-scrapbook-set="accent">${[["terracotta","Terracotta"],["sage","Sage"],["ink","Ink"]].map(([v,l])=>`<option value="${v}" ${settings.accent===v?"selected":""}>${l}</option>`).join("")}</select></label></div></aside>
  <div class="my-fieldbook mood-${settings.mood} paper-${settings.paper} accent-${settings.accent}"><nav class="fieldbook-tabs" aria-label="Field book sections">${["Cover","Noticed","Helps","Words","Learned","Trying"].map((x,i)=>`<button data-profile-page="${i}" aria-current="${i===profileBookPage?"page":"false"}">${x}</button>`).join("")}</nav><div class="fieldbook-binding" aria-hidden="true">${Array.from({length:8},()=>"<i></i>").join("")}</div><div class="fieldbook-paper">${pages[profileBookPage]}</div><div class="fieldbook-print" aria-hidden="true">${pages.map((page,i)=>`<section><header>My Luneura · ${i+1} / ${pages.length}</header>${page}<footer>Intentional keeps only · full Journal excluded · ${new Date().toLocaleDateString()}</footer></section>`).join("")}</div><nav class="book-controls"><button data-profile-book="prev" ${profileBookPage===0?"disabled":""}>← Previous</button><span>Page ${profileBookPage+1} of ${pages.length}</span><button data-profile-book="next" ${profileBookPage===pages.length-1?"disabled":""}>Next →</button></nav></div>
  <section class="share-workbench"><header><p>WHAT I WANT SOMEONE TO KNOW</p><h2>Choose exactly what to share</h2><p>Nothing is selected by default. Your private Journal is not available here; only separate keepsakes can be chosen.</p></header><div class="share-builder"><div>${all.length?all.map(x=>`<label><input type="checkbox" data-share-item="${x.id}" ${selected.includes(x.id)?"checked":""}><span><b>${escapeHTML(x.title)}</b><small>${escapeHTML(x.source||x.type)}</small></span></label>`).join(""):`<p>Keep something first, then return here to build a shareable page.</p>`}</div><article class="share-preview"><span>MY LUNEURA · SELECTED BY ME</span>${selectedItems.length?selectedItems.map(x=>`<section><h3>${escapeHTML(x.title)}</h3><p>${escapeHTML(x.text)}</p>${x.note?`<small>${escapeHTML(x.note)}</small>`:""}</section>`).join(""):`<p>Your selected items will appear here.</p>`}<footer>Shared intentionally · ${new Date().toLocaleDateString()}</footer></article></div><div class="share-actions"><button data-action="copy-share" ${selectedItems.length?"":"disabled"}>Copy selected view</button><button data-action="download-share" ${selectedItems.length?"":"disabled"}>Download selected view</button><button data-action="print-scrapbook">Print / save scrapbook as PDF</button></div></section>
  <details class="local-data-manager"><summary>Manage saved items and privacy</summary><div class="local-data-body"><p>Saved items live in this browser profile. Other people using it may be able to open them. Clearing browser data can erase them.</p><button class="text-action" data-action="export-data">Download all raw local data</button><button class="text-action danger" data-action="clear-all-data">Clear all local data</button></div></details><button class="return-home" data-route="home">Return home</button></section>`;
}

// ---- My Luneura: personal planner + scrapbook hybrid -----------------------------
let profileCalendarCursor=new Date();
let profileCalendarDay=plannerDateKey(new Date());
let profileFlashcardOpen=null;
let profileFlashcardShowAll=false;
function bookOption(settings,key,value,label){return `<option value="${value}" ${settings[key]===value?"selected":""}>${label}</option>`;}
function scrapbookCalendar(notes){
  const year=profileCalendarCursor.getFullYear(),month=profileCalendarCursor.getMonth(),first=new Date(year,month,1),count=new Date(year,month+1,0).getDate();
  return `<div class="sb-calendar"><div class="sb-weekdays">${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(x=>`<span>${x}</span>`).join("")}</div><div class="sb-month-grid">${Array.from({length:first.getDay()},()=>"<i></i>").join("")}${Array.from({length:count},(_,i)=>{const d=new Date(year,month,i+1),key=plannerDateKey(d),dayNotes=notes[key]||[];const dayLabel=d.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"})+(dayNotes.length?`, ${dayNotes.length} note${dayNotes.length>1?"s":""}`:"")+(key===profileCalendarDay?", selected":"");return `<button data-sb-day="${key}" aria-label="${dayLabel}" class="${key===profileCalendarDay?"is-selected":""} ${d.toDateString()===new Date().toDateString()?"is-today":""}"><b aria-hidden="true">${i+1}</b>${dayNotes.slice(0,2).map(n=>`<span class="sticky-${n.color||"sunshine"}" aria-hidden="true">${escapeHTML(noteText(n).slice(0,18))}</span>`).join("")}${dayNotes.length>2?`<small aria-hidden="true">+${dayNotes.length-2}</small>`:""}</button>`;}).join("")}</div></div>`;
}
function profile(){
  const settings=scrapbookSettings(),entries=journalEntries().slice().sort((a,b)=>new Date(b.date)-new Date(a.date)),notes=plannerNotes(),kit=kitState(),records=kitRecords(),cards=readJSON("luneura-v4-custom-flashcards",[]),usedIds=readJSON("luneura-v4-used-flashcards",[]),usedCards=usedIds.map(id=>communicationCards().find(c=>c.id===id)).filter(Boolean),knowledge=personalKnowledge(),helps=knowledge.filter(x=>x.type==="support"),noticed=knowledge.filter(x=>x.type==="noticed"),keepsakes=knowledge.filter(x=>x.type==="journal"),saved=[...savedResearchItems(),...savedResourceItems(),...savedStoryItems()],all=scrapbookCandidates(),selected=shareSelection(),selectedItems=all.filter(x=>selected.includes(x.id)),now=localStorage.getItem("luneura-v4-plan")||"";
  const selectedNotes=notes[profileCalendarDay]||[],monthLabel=profileCalendarCursor.toLocaleDateString(undefined,{month:"long",year:"numeric"});
  const deck=[...cards,...usedCards.filter(c=>!cards.some(x=>x.id===c.id))];
  const pages=[
    `<section class="sb-cover"><div class="sb-cover-mark">LUNEURA · PRIVATE BOOK</div><h2>${escapeHTML(settings.title)}</h2><p>${escapeHTML(settings.subtitle)}</p><div class="sb-cover-date">${new Date().toLocaleDateString(undefined,{month:"long",year:"numeric"})}</div><button class="sb-open-book" data-profile-page="${settings.startPage||1}">Open my book →</button><small>Local to this browser · nothing shared automatically</small></section>`,
    `<section class="sb-page sb-planner-page"><header><span>PLANNER</span><h2>${monthLabel}</h2><div><button data-sb-month="prev" aria-label="Previous month">←</button><button data-sb-today>Today</button><button data-sb-month="next" aria-label="Next month">→</button></div></header><div class="sb-planner-layout"><div>${scrapbookCalendar(notes)}</div><aside class="sb-day-margin"><span>${new Date(`${profileCalendarDay}T12:00:00`).toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"})}</span>${now?`<article class="sb-now-slip"><small>NOW</small><p>${escapeHTML(now)}</p><button data-keep-now-in-planner>Keep on this day</button></article>`:""}<form data-sb-calendar-add><input id="sb-calendar-note" maxlength="90" placeholder="Add a small note…" aria-label="Calendar note"><button>Add</button></form><div class="sb-day-notes">${selectedNotes.length?selectedNotes.map((n,i)=>`<article class="sticky-${n.color||"sunshine"}"><p>${escapeHTML(noteText(n))}</p><button data-delete-plan-note="${profileCalendarDay}" data-note-index="${i}">Remove</button></article>`).join(""):`<p>Give this day only as much structure as you need.</p>`}</div><button data-route="plan">Open NOW / LATER / NOT TODAY →</button></aside></div></section>`,
    `<section class="sb-page sb-journal-index"><header><span>JOURNAL</span><h2>Your private writing stays here</h2><button data-route="journal">Open Journal →</button></header><div class="sb-journal-layout"><ol>${entries.length?entries.slice(0,30).map((e,i)=>`<li><button data-profile-entry="${e.id}"><span>${String(i+1).padStart(2,"0")}</span><b>${new Date(e.date).toLocaleDateString(undefined,{month:"long",day:"numeric",year:"numeric"})}</b><small>Open private entry →</small></button></li>`).join(""):`<li class="sb-empty-line"><button data-route="journal"><b>Your writing will stay here.</b><small>Start a private Journal entry →</small></button></li>`}</ol><aside><div class="sb-privacy-note"><strong>Private by design</strong><p>This index shows dates only. Full Journal text never appears around the scrapbook automatically.</p></div><h3>Journal keepsakes</h3>${keepsakes.length?keepsakes.slice(0,8).map(fieldPiece).join(""):fieldEmpty("journal","Keep a small thought","Choose a separate sentence or note from inside your Journal.")}</aside></div></section>`,
    `<section class="sb-page sb-support-page"><header><span>MY SUPPORTS</span><h2>Things I keep nearby</h2><button data-route="coping">Open Support Kit →</button></header><div class="sb-support-layout"><div class="sb-kit-pocket"><span>IN MY KIT</span>${kit.length?kit.map(id=>{const item=KIT_ITEMS.find(x=>x.id===id);return `<article>${itemIcon(id)}<b>${escapeHTML(item?.name||id)}</b></article>`;}).join(""):`<button data-route="coping">Things you decide are worth keeping can live here.</button>`}</div><div class="sb-support-notes"><h3>What I’ve learned</h3>${helps.length?helps.slice(0,12).map((x,i)=>fieldPiece(x,i)).join(""):`<p class="sb-empty-copy">Try a support, record what happened, and explicitly keep what you learned.</p>`}${Object.entries(records).filter(([,r])=>r.outcome||r.note).slice(0,6).map(([id,r])=>{const item=KIT_ITEMS.find(x=>x.id===id);return `<article class="sb-trial-slip"><b>${escapeHTML(item?.name||id)}</b><span>${escapeHTML(r.contexts?.join(" · ")||"Context not noted")}</span><p>${escapeHTML(r.note||"Trial recorded in Support Kit")}</p></article>`;}).join("")}</div></div></section>`,
    `<section class="sb-page sb-flashcards-page"><header><span>FLASHCARDS</span><h2>Words I can reach for</h2><button data-route="communicate">Open Communication →</button></header><form class="sb-card-maker" data-sb-card-create><input id="sb-card-title" maxlength="48" placeholder="Card title" aria-label="Flashcard title"><textarea id="sb-card-text" maxlength="280" placeholder="Words I want nearby…" aria-label="Flashcard text"></textarea><button>Create card</button></form><div class="sb-card-deck">${deck.length?(profileFlashcardShowAll?deck:deck.slice(0,20)).map((c,i)=>`<article class="sb-phrase-card ${profileFlashcardOpen===c.id?"is-open":""}" style="--card-r:${i%2?1:-1}deg"><button class="sb-card-face" data-sb-card-flip="${c.id}"><span>${c.custom===false?"USED CARD":"MY CARD"}</span><strong>${escapeHTML(c.title)}</strong><p>${profileFlashcardOpen===c.id?escapeHTML(c.text):"Turn over to read →"}</p></button><div><button data-copy-card="${c.id}">Copy</button><button data-duplicate-flashcard="${c.id}">Duplicate</button>${c.custom===false?"":`<button data-sb-card-move="up" data-id="${c.id}" aria-label="Move card earlier">↑</button><button data-sb-card-move="down" data-id="${c.id}" aria-label="Move card later">↓</button><button data-delete-flashcard="${c.id}">Remove</button>`}</div></article>`).join(""):`<button class="sb-empty-card" data-route="communicate"><b>Keep words you want nearby.</b><span>Create a communication card →</span></button>`}</div>${deck.length>20?`<button class="text-action sb-show-all" data-toggle-flashcard-show-all>${profileFlashcardShowAll?"Show fewer cards":`Show all ${deck.length} cards`}</button>`:""}</section>`,
    `<section class="sb-page sb-saved-page"><header><span>CLIPPINGS</span><h2>Things I saved to return to</h2></header><div class="sb-clipping-board">${saved.length?saved.slice(0,24).map((x,i)=>`<article class="sb-clipping clipping-${x.source.toLowerCase().replace(/\W/g,"-")}" style="--clip-r:${i%3-1}deg"><span>${escapeHTML(x.source)}</span><h3>${escapeHTML(x.title)}</h3><p>${escapeHTML(x.text)}</p><button data-scrap-remove="${x.id}">Remove</button></article>`).join(""):`<div class="sb-empty-clippings"><p>Research, outside resources, and editorial stories you save will be clipped here.</p><button data-route="research">Explore evidence</button><button data-route="resources">Find resources</button><button data-route="stories">Open stories</button></div>`}</div></section>`,
    `<section class="sb-page sb-noticed-page"><header><span>THINGS I’VE NOTICED</span><h2>About me, in my own words</h2><button data-route="assessment">Notice another pattern →</button></header><p class="sb-page-intro">Only observations you explicitly keep appear here. They are not scores, diagnoses, or Luneura’s interpretation.</p><div class="field-pieces">${noticed.length?noticed.slice(0,20).map(fieldPiece).join(""):fieldEmpty("assessment","Nothing to prove or complete","Keep an observation only when it feels useful to you.")}</div></section>`,
    `<section class="sb-page sb-share-page"><header><span>SHARE / PREPARE</span><h2>What I want someone to know</h2></header><p class="sb-page-intro">Create this from your book. Nothing is selected by default, and this is your description—not a clinical document.</p><div class="share-builder"><div>${all.length?all.map(x=>`<label><input type="checkbox" data-share-item="${x.id}" ${selected.includes(x.id)?"checked":""}><span><b>${escapeHTML(x.title)}</b><small>${escapeHTML(x.source||x.type)}</small></span></label>`).join(""):`<p>Keep something first, then return here.</p>`}</div><article class="share-preview"><span>SELECTED BY ME</span>${selectedItems.length?selectedItems.map(x=>`<section><h3>${escapeHTML(x.title)}</h3><p>${escapeHTML(x.text)}</p>${x.note?`<small>${escapeHTML(x.note)}</small>`:""}</section>`).join(""):`<p>Your chosen items will appear here.</p>`}<footer>Shared intentionally · ${new Date().toLocaleDateString()}</footer></article></div><div class="share-actions"><button data-action="copy-share" ${selectedItems.length?"":"disabled"}>Copy selected view</button><button data-action="download-share" ${selectedItems.length?"":"disabled"}>Download selected view</button></div></section>`
  ];
  if(profileBookPage===null||profileBookPage===undefined)profileBookPage=Number(settings.lastPage)||0;
  profileBookPage=Math.max(0,Math.min(profileBookPage,pages.length-1));
  const labels=["Cover","Planner","Journal","Supports","Flashcards","Saved","Noticed","Share"];
  const printPages=pages.map((p,i)=>`<section><header>${escapeHTML(settings.title)} · ${labels[i]}</header>${p}<footer>Private personal book · full Journal text excluded · ${new Date().toLocaleDateString()}</footer></section>`).join("");
  return `<section class="scene scrapbook-experience" aria-labelledby="profile-h"><header class="exp-head"><p class="exp-kicker">My Luneura</p><h1 id="profile-h">Your book inside Luneura</h1><p class="exp-lede">A private planner, Journal doorway, support collection, flashcard deck, and scrapbook of things you chose to keep.</p></header><details class="sb-customizer"><summary>Customize my book</summary><div class="sb-custom-grid"><label>Title<input data-scrapbook-text="title" maxlength="54" value="${escapeHTML(settings.title)}"></label><label>Subtitle<input data-scrapbook-text="subtitle" maxlength="90" value="${escapeHTML(settings.subtitle)}"></label><label>Cover<select data-scrapbook-set="cover">${[["linen","Linen"],["cloth","Cloth"],["paper","Paper"],["minimal","Minimal"],["dark","Dark notebook"],["warm","Warm journal"]].map(([v,l])=>bookOption(settings,"cover",v,l)).join("")}</select></label><label>Accent<select data-scrapbook-set="accent">${[["terracotta","Terracotta"],["seaglass","Sea glass"],["coral","Muted coral"],["green","Quiet green"],["ochre","Warm ochre"],["blue","Dusty blue"],["plum","Plum"],["ink","Ink"]].map(([v,l])=>bookOption(settings,"accent",v,l)).join("")}</select></label><label>Paper<select data-scrapbook-set="paper">${[["warm","Warm plain"],["plain","Plain"],["lined","Lined"],["dots","Dot grid"],["grid","Subtle grid"],["cool","Cool paper"]].map(([v,l])=>bookOption(settings,"paper",v,l)).join("")}</select></label><label>Typography<select data-scrapbook-set="type">${[["editorial","Editorial"],["classic","Classic"],["soft","Soft"],["hand-accent","Handwritten accent"]].map(([v,l])=>bookOption(settings,"type",v,l)).join("")}</select></label><label>Tabs<select data-scrapbook-set="tabs">${[["paper","Paper tabs"],["minimal","Minimal tabs"],["index","Index tabs"]].map(([v,l])=>bookOption(settings,"tabs",v,l)).join("")}</select></label><label>Tape<select data-scrapbook-set="tape">${[["linen","Linen"],["paper","Paper"],["none","None"]].map(([v,l])=>bookOption(settings,"tape",v,l)).join("")}</select></label><label>Bookmark<select data-scrapbook-set="bookmark">${[["coral","Coral"],["sage","Sage"],["ochre","Ochre"],["ink","Ink"],["none","None"]].map(([v,l])=>bookOption(settings,"bookmark",v,l)).join("")}</select></label><label>Open first<select data-scrapbook-set="startPage">${labels.slice(1).map((l,i)=>bookOption(settings,"startPage",i+1,l)).join("")}</select></label></div><button data-reset-scrapbook-appearance>Reset appearance only</button><p>Accessibility preferences stay separate and always take priority for readability.</p></details><div class="personal-scrapbook cover-${settings.cover} accent-${settings.accent} paper-${settings.paper} type-${settings.type} tabs-${settings.tabs} tape-${settings.tape} bookmark-${settings.bookmark}"><nav class="sb-tabs" aria-label="My Luneura sections">${labels.map((l,i)=>`<button data-profile-page="${i}" aria-current="${i===profileBookPage?"page":"false"}">${l}</button>`).join("")}</nav><span class="sb-bookmark" aria-hidden="true"></span><div class="sb-binding" aria-hidden="true">${Array.from({length:9},()=>"<i></i>").join("")}</div><main class="sb-paper">${pages[profileBookPage]}</main><div class="fieldbook-print" aria-hidden="true">${printPages}</div><nav class="sb-page-nav"><button data-profile-book="prev" ${profileBookPage===0?"disabled":""}>← Previous</button><span>${labels[profileBookPage]} · ${profileBookPage+1} of ${pages.length}</span><button data-profile-book="next" ${profileBookPage===pages.length-1?"disabled":""}>Next →</button></nav></div><div class="sb-export-row"><button data-action="print-scrapbook">Print / save my book as PDF</button><details class="local-data-manager"><summary>Privacy & local data</summary><div class="local-data-body"><p>Content and appearance stay in this browser profile. Other people using it may be able to open them. Full Journal text is excluded from scrapbook pages and selected-share export.</p><button data-action="export-data">Download raw local data</button><button class="danger" data-action="clear-all-data">Clear all local data</button></div></details></div><button class="return-home" data-route="home">Return home</button></section>`;
}

// ---- shared shell for lighter-touch routes ----------------------------------------
function experienceShell(place, id, kicker, title, description, panel, extraClass) {
  return `<section class="scene experience-shell place-${place} ${extraClass || ""}" aria-labelledby="${id}">
    <header class="exp-head">
      <p class="exp-kicker">${kicker}</p>
      <h1 id="${id}">${title}</h1>
      <p class="exp-lede">${description}</p>
    </header>
    <div class="exp-panel">${panel}</div>
    <button class="return-home" data-route="home">Return home</button>
  </section>`;
}

// ---- Home: a completely new editorial composition, not a room ---------------------
const HOME_TOUR_STEPS = [
  { title: "Welcome to Luneura", body: "A private, interactive space to understand yourself, find what helps, and keep useful things close. It is not a diagnosis, and it does not replace professional care." },
  { title: "Journal", route: "journal", body: "Write privately, whenever you want. Entries stay on this device — nothing is shared automatically." },
  { title: "Support kit", route: "coping", body: "Try different supports, record what actually helped, and build a kit that's genuinely yours." },
  { title: "Communicate", route: "communicate", body: "Prepare words in advance for moments that are hard to explain in the moment." },
  { title: "Calm reset", route: "reset", body: "A guided way to step back when things feel like a lot. Nothing is forced, and you can stop anytime." },
  { title: "Plan", route: "plan", body: "Sort what's actually happening into Now, Later, and Not Today — not an overwhelming to-do list." },
  { title: "Understand", route: "understand", body: "Plain-language explanations of common autistic experiences, without labels or checklists." },
  { title: "Evidence", route: "research", body: "Real, cited research on autism — what's known, what isn't, and where it came from." },
  { title: "Notice patterns", route: "assessment", body: "A reflective set of questions about yourself — never a score, a diagnosis, or a percentage." },
  { title: "Stories", route: "stories", body: "First-person perspectives from other autistic people, clearly labeled as editorial, not case studies." },
  { title: "Resources", route: "resources", body: "A curated list of outside organizations and support — including where to go for urgent help." },
  { title: "Parents & supporters", route: "parents", body: "Guidance for the people around you — observing and asking, rather than assuming." },
  { title: "My Luneura", route: "profile", body: "Everything you choose to keep — journal pages, kit items, plans — lives together in your own private scrapbook." },
  { title: "Trust", route: "trust", body: "How Luneura works: what's local, what's cited, what's not medical advice, and what to do in a crisis." },
  { title: "That's everything", body: "Explore in any order — nothing here needs to be finished, and nothing is required." },
];
let homeTourOpen = false;
let homeTourStep = 0;
let homeNeedOpen = null;
function homeTourModal() {
  const step = HOME_TOUR_STEPS[homeTourStep];
  const last = homeTourStep === HOME_TOUR_STEPS.length - 1;
  return `<div class="home-tour-overlay">
    <div class="home-tour-card" role="dialog" aria-modal="true" aria-labelledby="home-tour-title">
      <button class="home-tour-close" data-action="home-tour-close" aria-label="Close tour">×</button>
      <p class="home-tour-step-label">Step ${homeTourStep + 1} of ${HOME_TOUR_STEPS.length}</p>
      <h2 id="home-tour-title" tabindex="-1">${step.title}</h2>
      <p>${step.body}</p>
      ${step.route ? `<button class="home-tour-goto" data-action="home-tour-goto" data-tour-route="${step.route}">Go to this page →</button>` : ""}
      <div class="home-tour-dots" aria-hidden="true">${HOME_TOUR_STEPS.map((_, i) => `<i class="${i === homeTourStep ? "is-active" : ""}"></i>`).join("")}</div>
      <div class="home-tour-actions">
        <button class="text-action" data-action="home-tour-close">Skip</button>
        <div>
          ${homeTourStep > 0 ? `<button data-action="home-tour-prev">← Back</button>` : ""}
          ${last ? `<button class="primary" data-action="home-tour-close">Get started →</button>` : `<button class="primary" data-action="home-tour-next">Next →</button>`}
        </div>
      </div>
    </div>
  </div>`;
}

function home() {
  const homeFlows = globalThis.LuneuraHomeFlows;
  const bookSettings = scrapbookSettings();
  const entries = journalEntries().slice().sort((a, b) => new Date(b.date) - new Date(a.date));
  const kit = kitState();
  const planText = localStorage.getItem("luneura-v4-plan") || "";

  const journalPeek = entries.length
    ? { example: false, text: entries[0].text || "A blank page, waiting.", meta: `Entry ${entries.length} · saved in this browser` }
    : { example: true, text: "Loud hallway before first period. Put my headphones on and it actually helped.", meta: "Example entry — yours will look like this" };
  const kitNames = kit.map(id => KIT_ITEMS.find(i => i.id === id)?.name).filter(Boolean);
  const kitPeek = kitNames.length
    ? { example: false, items: kitNames.slice(0, 3), meta: `${kitNames.length} kept in your kit` }
    : { example: true, items: ["Noise-reducing headphones", "A scripted exit line", "Something to fidget with"], meta: "Example kit — build your own" };
  const plannerPeek = planText
    ? { example: false, text: planText, meta: "Your current plan · saved in this browser" }
    : { example: true, text: "Tuesday: quiet morning, appointment at 2, recovery time afterward.", meta: "Example planner — yours will appear here" };
  const activeNeed = homeFlows?.panel(homeNeedOpen);
  let lastRoute = "";
  try { lastRoute = localStorage.getItem("luneura-v4-last-space") || ""; } catch {}
  const routeLabels = { journal:"Journal", coping:"Support kit", communicate:"Communication", plan:"Plan", assessment:"Notice patterns", understand:"Explore", research:"Evidence", reset:"Calm reset", stories:"Stories", resources:"Resources", parents:"Parents & supporters" };
  const hasPersonalData = entries.length > 0 || kit.length > 0 || Boolean(planText);

  return `<section class="scene home-experience" aria-labelledby="home-h">
    <div class="home-canvas">
      <div class="home-intro">
        <p class="exp-kicker">Private support for autistic girls and women</p>
        <h1 id="home-h" tabindex="-1"><span>Understand yourself.</span><br>Find what helps.</h1>
        <p class="home-lede"><strong>Luneura is a private self-support website.</strong> Use its interactive tools to notice your patterns, cope with overwhelm, prepare what to say, and organize everyday life in a way that works for you.</p>
        <div class="home-definition" aria-label="What Luneura is and is not">
          <div><span aria-hidden="true">✓</span><p><strong>It is</strong> a place to journal, plan, make communication cards, build a coping kit, read research, and find outside support.</p></div>
          <div><span aria-hidden="true">—</span><p><strong>It is not</strong> a diagnosis, treatment, social network, or replacement for professional help.</p></div>
        </div>
        <div class="home-purpose"><span>No account needed</span><span>Saved on this device</span><span>Delete anytime</span></div>
      </div>

      <section class="home-scrapbook-hub" aria-labelledby="home-book-title">
        <div class="home-book-wrap">
          <button class="home-book cover-${bookSettings.cover} accent-${bookSettings.accent} paper-${bookSettings.paper} type-${bookSettings.type} tape-${bookSettings.tape} bookmark-${bookSettings.bookmark}" data-route="profile" aria-label="Open My Luneura scrapbook">
            <span class="home-book-rings" aria-hidden="true"></span>
            <span class="home-book-tape" aria-hidden="true"></span><span class="home-book-bookmark" aria-hidden="true"></span>
            <span class="home-book-title" id="home-book-title">${escapeHTML(bookSettings.title)}</span>
            <strong>${escapeHTML(bookSettings.subtitle)}</strong>
            <small>${entries.length} journal ${entries.length===1?"entry":"entries"} · ${kit.length} kit ${kit.length===1?"item":"items"}${planText?" · plan started":""}</small>
            ${["Planner","Supports","Journal","More"].map((label,i)=>`<i class="home-book-tab" style="--tab-i:${i}">${label}</i>`).join("")}
          </button>
          <button class="home-open-book" data-route="profile">Open My Luneura →</button>
        </div>
        <svg class="home-book-connectors" aria-hidden="true"></svg>
        <div class="home-book-previews" aria-label="A preview of what your scrapbook can contain">
          <button class="hm-peek-card hm-peek-plan" data-route="plan">
            <div class="hm-peek-head"><h3>Planner</h3>${plannerPeek.example ? `<span class="hm-peek-tag">Example preview</span>` : `<span class="hm-peek-tag is-yours">Your saved data</span>`}</div>
            <div class="hm-mini-calendar" aria-hidden="true"><b>M</b><b>T</b><b>W</b><b>T</b><b>F</b><i></i><i></i><i class="has-note"></i><i></i><i></i></div>
            <p>${escapeHTML(plannerPeek.text.slice(0, 92))}${plannerPeek.text.length>92?"…":""}</p>
            <small>${plannerPeek.meta}</small>
          </button>
          <button class="hm-peek-card hm-peek-kit" data-route="coping">
            <div class="hm-peek-head"><h3>Support kit</h3>${kitPeek.example ? `<span class="hm-peek-tag">Example preview</span>` : `<span class="hm-peek-tag is-yours">Your saved data</span>`}</div>
            <ul>${kitPeek.items.map(name => `<li>${escapeHTML(name)}</li>`).join("")}</ul>
            <small>${kitPeek.meta}</small>
          </button>
          <button class="hm-peek-card hm-peek-journal" data-route="journal">
            <div class="hm-peek-head"><h3>Journal</h3>${journalPeek.example ? `<span class="hm-peek-tag">Example preview</span>` : `<span class="hm-peek-tag is-yours">Your saved data</span>`}</div>
            <p>${escapeHTML(journalPeek.text.slice(0, 100))}${journalPeek.text.length > 100 ? "…" : ""}</p>
            <small>${journalPeek.meta}</small>
          </button>
        </div>
        <nav class="home-book-more" aria-label="More pages inside My Luneura"><span>Also inside your book</span><button data-route="communicate">Flashcards</button><button data-route="profile">Saved</button><button data-route="assessment">Noticed</button><button data-route="profile">Share</button></nav>
      </section>

      <section class="home-need-first" aria-labelledby="home-need-title">
        <header>
          <div><p class="exp-kicker">Start with what you need</p><h2 id="home-need-title">What would help right now?</h2></div>
          <span>Pick one. You do not need to use everything.</span>
        </header>
        ${activeNeed ? `<div class="home-need-panel" aria-live="polite">
          <button class="home-need-back" data-home-need-back>← All starting points</button>
          <h3 tabindex="-1" id="home-need-panel-title">${activeNeed.title}</h3>
          <p>${activeNeed.note}</p>
          <div class="home-need-actions">${activeNeed.actions.map((action, index) => `<button class="${action.primary ? "is-primary" : ""}" ${action.route ? `data-route="${action.route}"` : "data-home-explore"}${action.seedMessage ? ` data-seed-message="${escapeHTML(action.seedMessage)}"` : ""}>
            <span>${String(index + 1).padStart(2,"0")}</span><strong>${action.label}</strong>${action.detail ? `<small>${action.detail}</small>` : ""}${action.development ? `<em>In development</em>` : ""}<b aria-hidden="true">→</b>
          </button>`).join("")}</div>
        </div>` : `<div class="home-need-choices">${(homeFlows?.choices || []).map((choice, index) => `<button data-home-need="${choice.id}"><span>${String(index + 1).padStart(2,"0")}</span><strong>${choice.label}</strong><small>${choice.note}</small><b aria-hidden="true">→</b></button>`).join("")}</div>`}
      </section>

      ${hasPersonalData || routeLabels[lastRoute] ? `<aside class="home-returning" aria-label="Continue in Luneura"><div><span>Welcome back</span><strong>Your things are still here.</strong></div>${hasPersonalData ? `<button data-route="profile">Open My Luneura →</button>` : ""}${routeLabels[lastRoute] ? `<button data-route="${lastRoute}">Continue ${routeLabels[lastRoute]} →</button>` : ""}</aside>` : ""}

    </div>
    ${homeTourOpen ? homeTourModal() : ""}
  </section>`;
}

function worldMemory() {
  try {
    return {
      journal: journalEntries().length > 0,
      bag: kitState().length,
      plan: localStorage.getItem("luneura-v4-plan") || ""
    };
  } catch { return { journal: false, bag: 0, plan: "" }; }
}

const routes = { home, checkin, coping: kitScene, reset, journal: journalScene, communicate, plan, understand, stories, profile, parents, assessment, research: researchScene, resources, guide, trust };
let currentRoute = "home";
let resetStep = 0;

function enhanceScrapbook(){
  const customizer=main.querySelector(".sb-customizer"),book=main.querySelector(".personal-scrapbook"),paper=main.querySelector(".sb-paper");
  if(!customizer||!book||customizer.dataset.enhanced)return;
  const settings=scrapbookSettings();
  customizer.dataset.enhanced="true";
  customizer.open=Boolean(settings.customizerOpen);
  const summary=customizer.querySelector("summary");
  if(summary)summary.innerHTML="<span>Customize my book</span><small>Colors, paper, type & decorations</small>";
  const presets=document.createElement("div");
  presets.className="sb-theme-presets";
  presets.innerHTML='<span>Start with a look</span><button data-scrapbook-preset="sunset">Sunset scrapbook</button><button data-scrapbook-preset="garden">Pressed garden</button><button data-scrapbook-preset="postcard">Soft postcard</button><button data-scrapbook-preset="studio">Clean studio</button>';
  presets.querySelectorAll("button").forEach(button=>button.setAttribute("aria-pressed",String(settings.preset===button.dataset.scrapbookPreset)));
  customizer.querySelector(".sb-custom-grid")?.before(presets);
  const grid=customizer.querySelector(".sb-custom-grid");
  if(grid){
    const decor=document.createElement("label");decor.textContent="Decorations";decor.innerHTML+=' <select data-scrapbook-set="decor"><option value="botanical">Pressed leaves</option><option value="stars">Tiny stars</option><option value="hearts">Soft hearts</option><option value="none">None</option></select>';decor.querySelector("select").value=settings.decor;grid.append(decor);
    const density=document.createElement("label");density.textContent="Page spacing";density.innerHTML+=' <select data-scrapbook-set="density"><option value="cozy">Cozy scrapbook</option><option value="airy">Airy pages</option><option value="compact">Compact</option></select>';density.querySelector("select").value=settings.density;grid.append(density);
  }
  book.classList.add(`decor-${settings.decor}`,`density-${settings.density}`);
  if(paper)paper.classList.add(`turn-${profileBookDirection}`);
}
const scrapbookEnhancerObserver=new MutationObserver(()=>{if(currentRoute==="profile")enhanceScrapbook();});
scrapbookEnhancerObserver.observe(main,{childList:true,subtree:true});

function enhanceHomeConnectors(){
  const svg=main.querySelector(".home-book-connectors");
  const tabs=main.querySelectorAll(".home-book-tab");
  const cards=main.querySelectorAll(".home-book-previews .hm-peek-card");
  if(!svg||!tabs.length||!cards.length)return;
  const svgRect=svg.getBoundingClientRect();
  if(svgRect.width<1||svgRect.height<1)return;
  svg.setAttribute("viewBox",`0 0 ${svgRect.width} ${svgRect.height}`);
  const paths=[];
  tabs.forEach((tab,i)=>{
    const card=cards[i];
    if(!card)return;
    const tabRect=tab.getBoundingClientRect(),cardRect=card.getBoundingClientRect();
    const x1=tabRect.right-svgRect.left,y1=tabRect.top+tabRect.height/2-svgRect.top;
    const x2=cardRect.left-svgRect.left,y2=cardRect.top+cardRect.height/2-svgRect.top;
    const midX=(x1+x2)/2;
    paths.push(`M${x1.toFixed(1)} ${y1.toFixed(1)} C${midX.toFixed(1)} ${y1.toFixed(1)} ${midX.toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`);
  });
  svg.innerHTML=paths.map(d=>`<path d="${d}"/>`).join("");
}
let homeConnectorResizeTimer=null;
window.addEventListener("resize",()=>{
  if(currentRoute!=="home")return;
  clearTimeout(homeConnectorResizeTimer);
  homeConnectorResizeTimer=setTimeout(enhanceHomeConnectors,120);
});
document.addEventListener("keydown",event=>{
  if(event.key==="Escape"&&homeTourOpen){
    homeTourOpen=false;
    main.innerHTML=home();
    main.querySelector("#home-h")?.focus({preventScroll:true});
  }
});

function render(route, announce = true) {
  currentRoute = routes[route] ? route : "home";
  document.body.dataset.currentRoute = currentRoute;
  if (currentRoute !== "journal") activeEntryId = null;
  if (currentRoute !== "coping") inspectedItem = null;
  if (currentRoute !== "research") researchDetailId = null;
  if (currentRoute !== "understand") understandOpen = null;
  if (currentRoute !== "stories") storyOpen = null;
  if (currentRoute === "home") {
    homeNeedOpen = null;
  } else {
    try { localStorage.setItem("luneura-v4-last-space", currentRoute); } catch {}
  }
  main.innerHTML = routes[currentRoute]();
  if(currentRoute==="profile")enhanceScrapbook();
  if(currentRoute==="home"){requestAnimationFrame(enhanceHomeConnectors);setTimeout(enhanceHomeConnectors,300);}
  if (!document.documentElement.classList.contains("reduce-motion")) {
    main.animate([{ opacity: .3, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.75,.2,1)" });
  }
  if (typeof placesPanel !== "undefined" && placesPanel) {
    placesPanel.hidden = true;
    placesButton.setAttribute("aria-expanded", "false");
  }
  document.querySelectorAll("[data-route]").forEach(button => {
    if (button.closest("nav")) button.toggleAttribute("aria-current", button.dataset.route === currentRoute);
  });
  if (announce) {
    live.textContent = `${currentRoute === "home" ? "Home" : currentRoute} opened`;
    main.focus({ preventScroll: true });
  }
  history.replaceState(null, "", `#${currentRoute}`);
}

document.addEventListener("click", event => {
  if(event.target.closest("[data-guide-clear-draft]")){const field=document.querySelector("#guide-message");if(field){field.value="";field.focus();}live.textContent="Guide draft cleared. Nothing was saved.";return;}
  const guideChoice=event.target.closest("[data-guide-mode]");
  if(guideChoice){guideMode=guideChoice.dataset.guideMode;main.innerHTML=guide();document.querySelector(`[data-guide-mode="${guideMode}"]`)?.focus({preventScroll:true});live.textContent=`${GUIDE_MODES.find(x=>x.id===guideMode)?.label||"Guide mode"} selected`;return;}
  if(event.target.closest("[data-home-all-spaces]")){placesPanel.hidden=false;placesButton.setAttribute("aria-expanded","true");placesPanel.querySelector("button")?.focus();return;}
  const homeNeed = event.target.closest("[data-home-need]");
  if(homeNeed){homeNeedOpen=homeNeed.dataset.homeNeed;main.innerHTML=home();main.querySelector("#home-need-panel-title")?.focus({preventScroll:true});live.textContent="A smaller set of choices is open";return;}
  if(event.target.closest("[data-home-need-back]")){homeNeedOpen=null;main.innerHTML=home();main.querySelector("#home-need-title")?.focus({preventScroll:true});live.textContent="All starting points are shown";return;}
  if(event.target.closest("[data-home-explore]")){placesPanel.hidden=false;placesButton.setAttribute("aria-expanded","true");placesPanel.querySelector("button")?.focus();live.textContent="All Luneura spaces are open";return;}
  if (event.target.closest("#places-button")) {
    placesPanel.hidden = !placesPanel.hidden;
    placesButton.setAttribute("aria-expanded", String(!placesPanel.hidden));
    return;
  }
  const routeButton = event.target.closest("[data-route]");
  if (routeButton) {
    if(routeButton.dataset.seedResearch) pendingResearchQuery=routeButton.dataset.seedResearch;
    if(routeButton.dataset.seedMessage) localStorage.setItem("luneura-v4-communicate-draft",routeButton.dataset.seedMessage);
    return render(routeButton.dataset.route);
  }

  // ---- homepage live modules ----
  if (event.target.closest("[data-action='home-tour-next']")) {
    homeTourStep = Math.min(homeTourStep + 1, HOME_TOUR_STEPS.length - 1);
    main.innerHTML = home();
    main.querySelector("#home-tour-title")?.focus({ preventScroll: true });
    return;
  }
  if (event.target.closest("[data-action='home-tour-prev']")) {
    homeTourStep = Math.max(homeTourStep - 1, 0);
    main.innerHTML = home();
    main.querySelector("#home-tour-title")?.focus({ preventScroll: true });
    return;
  }
  if (event.target.closest("[data-action='home-tour-close']")) {
    homeTourOpen = false;
    main.innerHTML = home();
    main.querySelector("#home-h")?.focus({ preventScroll: true });
    return;
  }
  const tourGoto = event.target.closest("[data-action='home-tour-goto']");
  if (tourGoto) {
    homeTourOpen = false;
    return render(tourGoto.dataset.tourRoute);
  }
  const homeResearchOpen = event.target.closest("[data-home-research-open]");
  if (homeResearchOpen) {
    researchDetailId = homeResearchOpen.dataset.homeResearchOpen;
    researchQuery = document.querySelector("#home-research-quick")?.value || "";
    return render("research");
  }

  // ---- check-in ----
  const emotionOption = event.target.closest("[data-emotion]");
  if (emotionOption) {
    selectedEmotion = emotionOption.dataset.emotion;
    try { localStorage.setItem("luneura-v4-current-emotion", selectedEmotion); } catch {}
    main.innerHTML = checkin();
    document.querySelector(`[data-emotion="${selectedEmotion}"]`)?.focus({ preventScroll: true });
    const emotion = EMOTIONS.find(item => item.id === selectedEmotion);
    live.textContent = `${emotion.label} selected. ${emotion.description}. Continue is now available.`;
    return;
  }
  if (event.target.closest("[data-action='checkin-continue']")) {
    const emotion = EMOTIONS.find(item => item.id === selectedEmotion);
    if (emotion) {
      const noteEl = document.getElementById("checkin-note");
      saveCheckinEntry(selectedEmotion, noteEl ? noteEl.value : "");
      render(emotion.next);
    }
    return;
  }

  // ---- journal ----
  const journalPrivacy=event.target.closest("[data-journal-privacy]");
  if(journalPrivacy){if(journalPrivacy.dataset.journalPrivacy==="device"){localStorage.setItem("luneura-v4-journal-privacy-choice","device");sessionStorage.removeItem("luneura-v4-journal-session");}else{sessionStorage.setItem("luneura-v4-journal-session","true");sessionJournalEntries=[];}main.innerHTML=journalScene();live.textContent=journalPrivacy.dataset.journalPrivacy==="device"?"Journal will stay in this browser":"Journal is session only";return;}
  const bookMove=event.target.closest("[data-profile-book]");
  if(bookMove){const direction=bookMove.dataset.profileBook,nextPage=profileBookPage+(direction==="next"?1:-1);turnScrapbookTo(nextPage,direction,`[data-profile-book="${direction}"]`);return;}
  const profilePage=event.target.closest("[data-profile-page]");
  if(profilePage){const nextPage=Number(profilePage.dataset.profilePage),direction=nextPage>profileBookPage?"next":"prev";turnScrapbookTo(nextPage,direction,`[data-profile-page="${nextPage}"]`);return;}
  const scrapbookPreset=event.target.closest("[data-scrapbook-preset]");
  if(scrapbookPreset){const presets={sunset:{cover:"warm",accent:"terracotta",paper:"warm",type:"hand-accent",tabs:"paper",tape:"paper",bookmark:"coral",decor:"stars",density:"cozy"},garden:{cover:"cloth",accent:"green",paper:"lined",type:"classic",tabs:"index",tape:"linen",bookmark:"sage",decor:"botanical",density:"airy"},postcard:{cover:"paper",accent:"blue",paper:"cool",type:"soft",tabs:"paper",tape:"paper",bookmark:"ochre",decor:"hearts",density:"cozy"},studio:{cover:"minimal",accent:"ink",paper:"plain",type:"editorial",tabs:"minimal",tape:"none",bookmark:"none",decor:"none",density:"compact"}},settings=scrapbookSettings(),presetName=scrapbookPreset.dataset.scrapbookPreset;Object.assign(settings,presets[presetName],{preset:presetName,customizerOpen:true});writeJSON("luneura-v4-scrapbook-settings",settings);main.innerHTML=profile();enhanceScrapbook();live.textContent="Scrapbook style applied";document.querySelector(`[data-scrapbook-preset="${presetName}"]`)?.focus({preventScroll:true});return;}
  const scrapbookSet=event.target.closest("[data-scrapbook-set]");
  if(scrapbookSet&&scrapbookSet.tagName==="BUTTON"){const field=scrapbookSet.dataset.scrapbookSet;const settings=scrapbookSettings();settings[field]=scrapbookSet.dataset.value;settings.customizerOpen=true;writeJSON("luneura-v4-scrapbook-settings",settings);main.innerHTML=profile();enhanceScrapbook();live.textContent="Scrapbook updated";document.querySelector(`[data-scrapbook-set="${field}"]`)?.focus({preventScroll:true});return;}
  if(event.target.closest("[data-reset-scrapbook-appearance]")){const current=scrapbookSettings(),fresh={title:"My Luneura",subtitle:"My private planner, scrapbook, and collection",cover:"linen",accent:"terracotta",paper:"warm",type:"editorial",tabs:"paper",tape:"linen",bookmark:"coral",decor:"botanical",density:"cozy",startPage:1,customizerOpen:true,lastPage:current.lastPage||0};writeJSON("luneura-v4-scrapbook-settings",fresh);main.innerHTML=profile();enhanceScrapbook();live.textContent="Book appearance reset. Your content was not changed.";document.querySelector("[data-reset-scrapbook-appearance]")?.focus({preventScroll:true});return;}
  const sbMonth=event.target.closest("[data-sb-month]");
  if(sbMonth){profileCalendarCursor.setMonth(profileCalendarCursor.getMonth()+(sbMonth.dataset.sbMonth==="next"?1:-1));profileCalendarDay=plannerDateKey(new Date(profileCalendarCursor.getFullYear(),profileCalendarCursor.getMonth(),1));main.innerHTML=profile();return;}
  if(event.target.closest("[data-sb-today]")){profileCalendarCursor=new Date();profileCalendarDay=plannerDateKey(new Date());main.innerHTML=profile();return;}
  const sbDay=event.target.closest("[data-sb-day]");
  if(sbDay){profileCalendarDay=sbDay.dataset.sbDay;main.innerHTML=profile();return;}
  if(event.target.closest("[data-keep-now-in-planner]")){const value=localStorage.getItem("luneura-v4-plan");if(value){const days=plannerNotes();days[profileCalendarDay]=[...(days[profileCalendarDay]||[]),{text:value,color:"mint"}];writeJSON("luneura-v4-plan-days",days);main.innerHTML=profile();live.textContent="Current NOW item kept on the selected day";}return;}
  if(event.target.closest("[data-toggle-flashcard-show-all]")){profileFlashcardShowAll=!profileFlashcardShowAll;main.innerHTML=profile();document.querySelector("[data-toggle-flashcard-show-all]")?.focus({preventScroll:true});return;}
  const sbFlip=event.target.closest("[data-sb-card-flip]");
  if(sbFlip){const id=sbFlip.dataset.sbCardFlip;if(profileFlashcardOpen===id&&id.startsWith("card-")){const cards=readJSON("luneura-v4-custom-flashcards",[]),card=cards.find(c=>c.id===id);if(card){const title=prompt("Edit this card title",card.title);if(title===null)return;const words=prompt("Edit the words on this card",card.text);if(words===null)return;card.title=title.trim()||card.title;card.text=words.trim()||card.text;writeJSON("luneura-v4-custom-flashcards",cards);live.textContent="Flashcard updated";}main.innerHTML=profile();document.querySelector(`[data-sb-card-flip="${id}"]`)?.focus({preventScroll:true});return;}profileFlashcardOpen=profileFlashcardOpen===id?null:id;main.innerHTML=profile();document.querySelector(`[data-sb-card-flip="${id}"]`)?.focus({preventScroll:true});return;}
  const sbMove=event.target.closest("[data-sb-card-move]");
  if(sbMove){const cards=readJSON("luneura-v4-custom-flashcards",[]),index=cards.findIndex(c=>c.id===sbMove.dataset.id),next=index+(sbMove.dataset.sbCardMove==="up"?-1:1),moveDir=sbMove.dataset.sbCardMove,moveId=sbMove.dataset.id;if(index>=0&&next>=0&&next<cards.length){[cards[index],cards[next]]=[cards[next],cards[index]];writeJSON("luneura-v4-custom-flashcards",cards);}main.innerHTML=profile();(document.querySelector(`[data-sb-card-move="${moveDir}"][data-id="${moveId}"]`)||document.querySelector(`[data-sb-card-flip="${moveId}"]`))?.focus({preventScroll:true});return;}
  const copyCard=event.target.closest("[data-copy-card]");
  if(copyCard){const card=communicationCards().find(c=>c.id===copyCard.dataset.copyCard);if(card)navigator.clipboard?.writeText(card.text);live.textContent="Flashcard copied";return;}
  if(event.target.closest("[data-action='print-scrapbook']")){window.print();return;}
  const profileEntry=event.target.closest("[data-profile-entry]");
  if(profileEntry){activeEntryId=profileEntry.dataset.profileEntry;render("journal");return;}
  const profilePlanDay=event.target.closest("[data-profile-plan-day]");
  if(profilePlanDay){selectedPlanDay=profilePlanDay.dataset.profilePlanDay;plannerCursor=new Date(`${selectedPlanDay}T12:00:00`);plannerView="day";render("plan");return;}
  if (event.target.closest("[data-action='journal-new']")) {
    const entries = journalEntries();
    const id = "e" + Date.now();
    entries.push({ id, date: new Date().toISOString(), text: "" });
    writeJournalEntries(entries);
    activeEntryId = id;
    main.innerHTML = journalScene();
    document.querySelector("#journal-text")?.focus();
    live.textContent = "New journal entry started";
    return;
  }
  const entryButton = event.target.closest("[data-entry]");
  if (entryButton && !entryButton.closest("[data-action]")) {
    activeEntryId = entryButton.dataset.entry;
    main.innerHTML = journalScene();
    return;
  }
  const saveButton = event.target.closest("[data-action='journal-save']");
  if (saveButton) {
    const id = saveButton.dataset.entry;
    const entries = journalEntries();
    const entry = entries.find(e => e.id === id);
    const textarea = document.querySelector("#journal-text");
    if (entry && textarea) entry.text = textarea.value;
    writeJournalEntries(entries);
    saveButton.textContent = "Saved ✓";
    setTimeout(() => { if (document.body.contains(saveButton)) saveButton.textContent = "Save"; }, 1400);
    live.textContent = "Entry saved on this device";
    return;
  }
  const keepJournalNote=event.target.closest("[data-keep-journal-note]");
  if(keepJournalNote){const draft=document.querySelector("[data-journal-keepsake-draft]")?.value.trim();if(!draft){live.textContent="Write the separate note you want to keep first";return;}keepKnowledge({type:"journal",sourceId:`${keepJournalNote.dataset.keepJournalNote}-${Date.now()}`,title:"Journal keepsake",body:draft,sourceRoute:"journal",label:"Something I chose to remember"});document.querySelector("[data-journal-keepsake-draft]").value="";live.textContent="Separate note kept in My Luneura. Your full entry stays in the journal.";return;}
  if (event.target.closest("[data-action='journal-delete']")) {
    const id = event.target.closest("[data-action='journal-delete']").dataset.entry;
    let entries = journalEntries().filter(e => e.id !== id);
    writeJournalEntries(entries);
    activeEntryId = entries.length ? entries[0].id : null;
    main.innerHTML = journalScene();
    live.textContent = "Entry deleted";
    return;
  }
  const journalSet = event.target.closest("[data-journal-set]");
  if (journalSet) {
    const settings = journalSettings();
    settings[journalSet.dataset.journalSet] = journalSet.dataset.value;
    writeJSON("luneura-v4-journal-settings", settings);
    document.documentElement.style.setProperty("--journal-cover", journalSettings().cover);
    main.innerHTML = journalScene();
    live.textContent = "Journal personalized";
    return;
  }
  const entryDesign=event.target.closest("[data-journal-entry-design]");
  if(entryDesign&&activeEntryId){const entries=journalEntries();const entry=entries.find(e=>e.id===activeEntryId);if(entry){entry.design=entryDesign.dataset.journalEntryDesign;writeJournalEntries(entries);main.innerHTML=journalScene();live.textContent="Entry design changed";}return;}
  const addSticker=event.target.closest("[data-add-journal-sticker]");
  if(addSticker&&activeEntryId){const entries=journalEntries();const entry=entries.find(e=>e.id===activeEntryId);if(entry){entry.stickers=entry.stickers||[];const offset=(entry.stickers.length%5)*7;entry.stickers.push({id:`s${Date.now()}`,kind:addSticker.dataset.addJournalSticker,x:68-offset,y:22+offset,rotation:(entry.stickers.length%2?5:-5)});writeJournalEntries(entries);main.innerHTML=journalScene();live.textContent="Sticker added. Drag it anywhere on the page.";}return;}

  // ---- coping kit ----
  const inspect = event.target.closest("[data-inspect]");
  if (inspect) {
    inspectedItem = inspect.dataset.inspect;
    main.innerHTML = kitScene();
    document.querySelector(`[data-inspect="${inspectedItem}"]`)?.focus({ preventScroll: true });
    return;
  }
  const packItem = event.target.closest("[data-pack-item]");
  if (packItem) {
    const id = packItem.dataset.packItem;
    let kit = kitState();
    kit = kit.includes(id) ? kit.filter(x => x !== id) : [...kit, id];
    writeJSON("luneura-v4-kit-items", kit);
    live.textContent = kit.includes(id) ? "Added to your kit" : "Removed from your kit";
    main.innerHTML = kitScene();
    return;
  }
  const kitContext=event.target.closest("[data-kit-context]");
  if(kitContext){const records=kitRecords(),id=kitContext.dataset.kitId,record=Object.assign({contexts:[],outcome:"",note:""},records[id]||{}),context=kitContext.dataset.kitContext;record.contexts=record.contexts.includes(context)?record.contexts.filter(x=>x!==context):[...record.contexts,context];records[id]=record;writeJSON("luneura-v4-kit-records",records);main.innerHTML=kitScene();document.querySelector(`[data-kit-context="${context}"]`)?.focus();live.textContent="Support context updated";return;}
  const kitOutcome=event.target.closest("[data-kit-outcome]");
  if(kitOutcome){const records=kitRecords(),id=kitOutcome.dataset.kitId,record=Object.assign({contexts:[],outcome:"",note:""},records[id]||{});record.outcome=record.outcome===kitOutcome.dataset.kitOutcome?"":kitOutcome.dataset.kitOutcome;records[id]=record;writeJSON("luneura-v4-kit-records",records);main.innerHTML=kitScene();live.textContent="Your trial note was updated";return;}
  const keepKitLearning=event.target.closest("[data-keep-kit-learning]");
  if(keepKitLearning){const id=keepKitLearning.dataset.keepKitLearning,item=KIT_ITEMS.find(entry=>entry.id===id),record=Object.assign({contexts:[],outcome:"",note:""},kitRecords()[id]||{}),outcome=({yes:"Worked well",little:"Helped a little",unsure:"Not sure yet",no:"Did not help"})[record.outcome]||"Still trying";keepKnowledge({type:"support",sourceId:id,title:item?.name||id,body:`${outcome}${record.contexts.length?` · ${record.contexts.join(", ")}`:""}`,detail:record.note||"",sourceRoute:"coping",label:"What helps me"});main.innerHTML=kitScene();live.textContent="What you learned was kept in My Luneura";return;}

  // ---- research ----
  const suggest = event.target.closest("[data-research-suggest]");
  if (suggest) {
    researchQuery = suggest.dataset.researchSuggest;
    researchDetailId = null;
    main.innerHTML = researchScene();
    document.querySelector("#research-input")?.focus();
    return;
  }
  if (event.target.closest("[data-research-more]")) { researchMoreOpen = !researchMoreOpen; main.innerHTML = researchScene(); return; }
  const openResult = event.target.closest("[data-research-open]");
  if (openResult) {
    researchDetailId = openResult.dataset.researchOpen;
    main.innerHTML = researchScene();
    main.querySelector(".research-detail")?.scrollIntoView({ block: "start" });
    return;
  }
  if (event.target.closest("[data-action='research-back']")) {
    researchDetailId = null;
    main.innerHTML = researchScene();
    return;
  }
  const researchSave = event.target.closest("[data-research-save]");
  if (researchSave) {
    const id = researchSave.dataset.researchSave;
    let saved = readJSON("luneura-v4-research-saved", []);
    saved = saved.includes(id) ? saved.filter(x => x !== id) : [...saved, id];
    writeJSON("luneura-v4-research-saved", saved);
    main.innerHTML = researchScene();
    live.textContent = "Research summary saved";
    return;
  }

  // ---- resources ----
  const resourceCat = event.target.closest("[data-resource-cat]");
  if (resourceCat) {
    resourceCategory = resourceCategory === resourceCat.dataset.resourceCat ? null : resourceCat.dataset.resourceCat;
    main.innerHTML = resources();
    return;
  }
  const resourceSave = event.target.closest("[data-resource-save]");
  if (resourceSave) {
    const id = resourceSave.dataset.resourceSave;
    let saved = readJSON("luneura-v4-resources-saved", []);
    saved = saved.includes(id) ? saved.filter(x => x !== id) : [...saved, id];
    writeJSON("luneura-v4-resources-saved", saved);
    main.innerHTML = resources();
    return;
  }

  // ---- Notice Your Patterns (words only; no scores or inferred meaning) ----
  const patternMode=event.target.closest("[data-pattern-mode]");
  if(patternMode){patternState={step:patternMode.dataset.patternMode==="together"?"together":"areas",mode:patternMode.dataset.patternMode,area:null,index:0,choices:{}};main.innerHTML=assessment();return;}
  const patternAreaButton=event.target.closest("[data-pattern-area]");
  if(patternAreaButton){patternState={step:"reflect",mode:"self",area:patternAreaButton.dataset.patternArea,index:0,choices:{}};main.innerHTML=assessment();return;}
  const patternResponse=event.target.closest("[data-pattern-response]");
  if(patternResponse){patternState.choices[patternState.index]=patternResponse.dataset.patternResponse;const area=patternArea();if(patternState.index>=area.experiences.length-1)patternState.step="summary";else patternState.index+=1;main.innerHTML=assessment();live.textContent="Reflection noted";return;}
  if(event.target.closest("[data-pattern-skip]")){const area=patternArea();if(patternState.index>=area.experiences.length-1)patternState.step="summary";else patternState.index+=1;main.innerHTML=assessment();live.textContent="Skipped";return;}
  if(event.target.closest("[data-pattern-finish]")){patternState.step="summary";main.innerHTML=assessment();return;}
  const keepPattern=event.target.closest("[data-keep-pattern]");
  if(keepPattern){const area=PATTERN_AREAS.find(item=>item.id===keepPattern.dataset.patternAreaId),index=Number(keepPattern.dataset.patternIndex),sourceId=keepPattern.dataset.keepPattern;if(isKnowledgeKept("noticed",sourceId)){const item=personalKnowledge().find(memory=>memory.type==="noticed"&&memory.sourceId===sourceId);if(item)removeKnowledge(item.id);live.textContent="Removed from My Luneura";}else{keepKnowledge({type:"noticed",sourceId,title:area.name,body:area.experiences[index],sourceRoute:"assessment",label:"Thing I noticed"});live.textContent="Kept in My Luneura";}main.innerHTML=assessment();return;}
  if(event.target.closest("[data-pattern-another]")){patternState={step:"areas",mode:"self",area:null,index:0,choices:{}};main.innerHTML=assessment();return;}
  if(event.target.closest("[data-pattern-restart]")){patternState={step:"intro",mode:"self",area:null,index:0,choices:{}};main.innerHTML=assessment();return;}
  const patternBack=event.target.closest("[data-pattern-back]");
  if(patternBack){patternState={step:patternBack.dataset.patternBack,mode:"self",area:null,index:0,choices:{}};main.innerHTML=assessment();return;}

  // ---- profile ----
  const memoryRemove=event.target.closest("[data-memory-remove]");
  if(memoryRemove){removeKnowledge(memoryRemove.dataset.memoryRemove);main.innerHTML=profile();live.textContent="Removed from My Luneura";return;}
  const memoryMove=event.target.closest("[data-memory-move]");
  if(memoryMove){const items=personalKnowledge(),index=items.findIndex(x=>x.id===memoryMove.dataset.id),next=index+(memoryMove.dataset.memoryMove==="up"?-1:1);if(index>=0&&next>=0&&next<items.length){[items[index],items[next]]=[items[next],items[index]];savePersonalKnowledge(items);}main.innerHTML=profile();live.textContent="Scrapbook item reordered";return;}
  const scrapRemove=event.target.closest("[data-scrap-remove]");
  if(scrapRemove){const [type,...rest]=scrapRemove.dataset.scrapRemove.split("-");const id=rest.join("-");if(type==="research")writeJSON("luneura-v4-research-saved",readJSON("luneura-v4-research-saved",[]).filter(x=>x!==id));if(type==="resource")writeJSON("luneura-v4-resources-saved",readJSON("luneura-v4-resources-saved",[]).filter(x=>x!==id));if(type==="story")writeJSON("luneura-v4-saved-stories",readJSON("luneura-v4-saved-stories",[]).filter(x=>String(x)!==id));if(type==="card")writeJSON("luneura-v4-custom-flashcards",readJSON("luneura-v4-custom-flashcards",[]).filter(x=>String(x.id)!==id));main.innerHTML=profile();live.textContent="Removed from scrapbook";document.querySelector(`[data-profile-page="${profileBookPage}"]`)?.focus({preventScroll:true});return;}
  const shareItem=event.target.closest("[data-share-item]");
  if(shareItem){let ids=shareSelection();ids=shareItem.checked?[...new Set([...ids,shareItem.dataset.shareItem])]:ids.filter(x=>x!==shareItem.dataset.shareItem);writeJSON("luneura-v4-share-selection",ids);const itemId=shareItem.dataset.shareItem;main.innerHTML=profile();live.textContent="Share selection updated";document.querySelector(`[data-share-item="${itemId}"]`)?.focus({preventScroll:true});return;}
  if(event.target.closest("[data-action='copy-share']")){const ids=shareSelection(),items=scrapbookCandidates().filter(x=>ids.includes(x.id));const text=["What I want someone to know","",...items.flatMap(x=>[x.title,x.text,x.note||"",""]),"Selected and shared intentionally from My Luneura."].filter((x,i,a)=>x!==""||a[i-1]!=="").join("\n");navigator.clipboard?.writeText(text);live.textContent="Selected view copied";return;}
  if(event.target.closest("[data-action='download-share']")){const ids=shareSelection(),items=scrapbookCandidates().filter(x=>ids.includes(x.id));const text=["What I want someone to know","",...items.flatMap(x=>[x.title,x.text,x.note||"",""]),`Shared intentionally · ${new Date().toLocaleDateString()}`].join("\n");const blob=new Blob([text],{type:"text/plain"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=`my-luneura-selected-${new Date().toISOString().slice(0,10)}.txt`;a.click();URL.revokeObjectURL(url);live.textContent="Selected view downloaded";return;}
  if (event.target.closest("[data-action='export-summary']")) {
    const blob = new Blob([buildLuneuraSummaryText()], {type:"text/plain"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `luneura-summary-${new Date().toISOString().slice(0,10)}.txt`;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
    live.textContent = "Your readable summary was downloaded as a file";
    return;
  }
  if (event.target.closest("[data-action='export-data']")) {
    const payload = { exportedAt: new Date().toISOString(), source: "Luneura V4", data: {} };
    Object.keys(localStorage).filter(k=>k.startsWith("luneura-v4-")).forEach(k=>{ try{ payload.data[k]=JSON.parse(localStorage.getItem(k)); }catch{ payload.data[k]=localStorage.getItem(k); } });
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type:"application/json"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `luneura-data-${new Date().toISOString().slice(0,10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
    live.textContent = "Your data was downloaded as a file";
    return;
  }
  if (event.target.closest("[data-action='clear-all-data']")) {
    if (confirm("Clear all local Luneura data? This removes your journal, kit, saved research, and preferences from this device.")) {
      Object.keys(localStorage).filter(k=>k.startsWith("luneura-v4-")).forEach(k=>localStorage.removeItem(k));
      sessionStorage.removeItem("luneura-v4-journal-session"); sessionJournalEntries=[];
      render("home");
      live.textContent = "All local data cleared";
    }
    return;
  }
  const localDelete=event.target.closest("[data-local-delete]");
  if(localDelete){const id=localDelete.dataset.id;const type=localDelete.dataset.localDelete;if(type==="flashcard")writeJSON("luneura-v4-custom-flashcards",readJSON("luneura-v4-custom-flashcards",[]).filter(x=>x.id!==id));if(type==="resource")writeJSON("luneura-v4-resources-saved",readJSON("luneura-v4-resources-saved",[]).filter(x=>x!==id));if(type==="story")writeJSON("luneura-v4-saved-stories",readJSON("luneura-v4-saved-stories",[]).filter(x=>String(x)!==id));if(type==="kit-record"){const records=kitRecords();delete records[id];writeJSON("luneura-v4-kit-records",records)}if(type==="plan-day"){const days=readJSON("luneura-v4-plan-days",{});delete days[id];writeJSON("luneura-v4-plan-days",days)}main.innerHTML=profile();live.textContent="Saved item deleted";return;}

  // ---- reset ----
  if (event.target.closest("[data-action='next-reset']")) {
    resetStep = Math.min(resetStep + 1, resetSteps.length - 1);
    document.querySelector("#reset-result").innerHTML = `<p class="exp-kicker">Step ${resetStep + 1} of 4</p><h2>${resetSteps[resetStep][0]}</h2><p>${resetSteps[resetStep][1]}</p><div class="reset-options">${RESET_ACTIONS[resetStep].map(a => `<button data-reset-choice="${a}">${a}</button>`).join("")}</div><p class="reset-response" aria-live="polite">Choose one, or skip this step.</p>`;
    document.querySelectorAll("[data-step-dot]").forEach((dot, i) => dot.classList.toggle("done", i <= resetStep));
    event.target.textContent = resetStep === resetSteps.length - 1 ? "Stay here" : "Next step";
    live.textContent = `Reset step ${resetStep + 1}: ${resetSteps[resetStep][0]}`;
  }
  if (event.target.closest("[data-action='leave-reset']")) render("home");
  const resetChoice = event.target.closest("[data-reset-choice]");
  if (resetChoice) {
    document.querySelectorAll("[data-reset-choice]").forEach(b => b.setAttribute("aria-pressed", String(b === resetChoice)));
    document.querySelector(".reset-response").textContent = `Okay. Just ${resetChoice.dataset.resetChoice.toLowerCase()}. Nothing else yet.`;
  }

  // ---- communicate ----
  if (event.target.closest("[data-flip-card]")) { commCardFlipped=!commCardFlipped; document.querySelector(".message-flashcard")?.classList.toggle("is-flipped",commCardFlipped); return; }
  if (event.target.closest("[data-card-prev]") || event.target.closest("[data-card-next]")) {
    const isNext=!!event.target.closest("[data-card-next]");
    const draft=document.querySelector("#phone-message")?.value||""; if(draft) localStorage.setItem("luneura-v4-communicate-draft",draft);
    const cardsList=communicationCards(); const count=cardsList.length; selectedCommCard=(selectedCommCard+(isNext?1:-1)+count)%count; commCardFlipped=false; main.innerHTML=communicate();
    document.querySelector(isNext?"[data-card-next]":"[data-card-prev]")?.focus({preventScroll:true});
    live.textContent=`Card ${selectedCommCard+1} of ${count}: ${cardsList[selectedCommCard].title}`;
    return;
  }
  const context = event.target.closest("[data-context]");
  if (context) {document.querySelectorAll("[data-context]").forEach(b => b.setAttribute("aria-pressed", String(b === context)));const field=document.querySelector("#phone-message"),label=context.textContent.trim();if(field&&!field.value.trim()&&CONTEXT_STARTERS[label])field.value=CONTEXT_STARTERS[label];}
  const useMemoryMessage=event.target.closest("[data-use-memory-in-message]");
  if(useMemoryMessage){const memory=personalKnowledge().find(x=>x.id===useMemoryMessage.dataset.useMemoryInMessage),field=document.querySelector("#phone-message");if(memory&&field){field.value=`Something I want you to know is: ${memory.text}${memory.note?` ${memory.note}`:""}`;field.focus();live.textContent="Your saved knowledge was added to the private draft";}return;}
  const message = event.target.closest("[data-message]");
  if (message) {
    const cards=communicationCards(),used=readJSON("luneura-v4-used-flashcards",[]),card=cards[Number(message.dataset.message)];if(card&&!used.includes(card.id))writeJSON("luneura-v4-used-flashcards",[...used,card.id]);
    document.querySelector("#phone-message").value = message.dataset.copy;
    document.querySelectorAll("[data-message]").forEach(b => b.setAttribute("aria-pressed", String(b === message)));
    document.querySelector("#phone-message")?.focus();
  }
  if (event.target.closest("[data-action='copy-message']")) {
    const text = document.querySelector("#phone-message").value;
    if (text) { navigator.clipboard?.writeText(text).catch(() => {}); live.textContent = "Copied to clipboard"; }
  }
  if (event.target.closest("[data-action='save-message']")) {
    const text = document.querySelector("#phone-message").value;
    if (text.trim()) { localStorage.setItem("luneura-v4-communicate-draft", text); live.textContent = "Saved as template on this device"; }
  }
  if (event.target.closest("[data-action='make-flashcard']")) {
    const text=document.querySelector("#phone-message")?.value.trim(); if(!text) return;
    const cards=readJSON("luneura-v4-custom-flashcards",[]); const title=document.querySelector("#flashcard-title")?.value.trim()||text.split(/[.!?]/)[0].slice(0,42)||"My phrase"; const card={id:`card-${Date.now()}`,title,text};
    writeJSON("luneura-v4-custom-flashcards",[...cards,card]); selectedCommCard=communicationCards().length-1; commCardFlipped=false; main.innerHTML=communicate(); live.textContent="Saved as a flashcard"; return;
  }
  const duplicateFlashcard=event.target.closest("[data-duplicate-flashcard]");
  if(duplicateFlashcard){const source=communicationCards().find(c=>c.id===duplicateFlashcard.dataset.duplicateFlashcard);if(source){const cards=readJSON("luneura-v4-custom-flashcards",[]),copy={id:`card-${Date.now()}`,title:`${source.title} — copy`,text:source.text};writeJSON("luneura-v4-custom-flashcards",[...cards,copy]);selectedCommCard=communicationCards().length-1;commCardFlipped=false;profileFlashcardOpen=copy.id;main.innerHTML=currentRoute==="profile"?profile():communicate();live.textContent="Card duplicated";(document.querySelector(`[data-sb-card-flip="${copy.id}"]`)||document.querySelector("[data-flip-card]"))?.focus({preventScroll:true});}return;}
  const deleteFlashcard=event.target.closest("[data-delete-flashcard]");
  if(deleteFlashcard){writeJSON("luneura-v4-custom-flashcards",readJSON("luneura-v4-custom-flashcards",[]).filter(c=>c.id!==deleteFlashcard.dataset.deleteFlashcard));selectedCommCard=0;commCardFlipped=false;profileFlashcardOpen=null;main.innerHTML=currentRoute==="profile"?profile():communicate();live.textContent="Flashcard deleted";(currentRoute==="profile"?document.querySelector(`[data-profile-page="${profileBookPage}"]`):document.querySelector("[data-flip-card]"))?.focus({preventScroll:true});return;}
  const tone = event.target.closest("[data-message-tone]");
  if (tone) {
    const field = document.querySelector("#phone-message");
    if (!field.value.trim()) field.value = MESSAGE_TEMPLATES[0][1];
    if (tone.dataset.messageTone === "warm") field.value = `Hi — ${field.value} Thank you for understanding.`;
    if (tone.dataset.messageTone === "direct") field.value = field.value.replace(/I would be able to participate more fully if we could adjust this\. What I need is…/i, "I need this adjustment: ");
    if (tone.dataset.messageTone === "short") field.value = field.value.split(/[.!?]/).filter(Boolean).slice(0, 1).join("").trim() + ".";
    if (tone.dataset.messageTone === "formal") field.value = `Hello,\n\n${field.value}\n\nThank you for considering this request.`;
    field.focus();
  }

  // ---- plan ----
  const planNow = event.target.closest("[data-plan-now]");
  if (planNow) {
    localStorage.setItem("luneura-v4-plan", allPlanTasks()[planNow.dataset.planNow]);
    main.innerHTML = plan();
    live.textContent = `${allPlanTasks()[planNow.dataset.planNow]} moved to Now`;
    return;
  }
  const planDay = event.target.closest("[data-plan-day]");
  if (planDay) { selectedPlanDay = planDay.dataset.planDay; plannerCursor=new Date(`${selectedPlanDay}T12:00:00`); main.innerHTML=plan(); document.querySelector("#plan-new-task")?.focus(); return; }
  const plannerViewButton=event.target.closest("[data-planner-view]");
  if(plannerViewButton){plannerView=plannerViewButton.dataset.plannerView;main.innerHTML=plan();return;}
  const plannerMove=event.target.closest("[data-planner-move]");
  if(plannerMove){const amount=plannerMove.dataset.plannerMove==="next"?1:-1;if(plannerView==="month")plannerCursor.setMonth(plannerCursor.getMonth()+amount);else plannerCursor.setDate(plannerCursor.getDate()+amount*(plannerView==="week"?7:1));main.innerHTML=plan();return;}
  if(event.target.closest("[data-planner-today]")){plannerCursor=new Date();main.innerHTML=plan();return;}
  const plannerTheme=event.target.closest("[data-planner-theme]");
  if(plannerTheme){const settings=plannerSettings();settings.theme=plannerTheme.dataset.plannerTheme;writeJSON("luneura-v4-planner-settings",settings);main.innerHTML=plan();return;}
  const stickyColor=event.target.closest("[data-sticky-color]");
  if(stickyColor){const settings=plannerSettings();settings.sticky=stickyColor.dataset.stickyColor;writeJSON("luneura-v4-planner-settings",settings);main.innerHTML=plan();document.querySelector("#plan-new-task")?.focus();return;}
  if(event.target.closest("[data-planner-reset-month]")){const month=plannerCursor.getMonth(),year=plannerCursor.getFullYear(),label=plannerCursor.toLocaleDateString(undefined,{month:"long",year:"numeric"});if(confirm(`Clear every sticky note in ${label}? Notes in other months will stay saved.`)){const notes=plannerNotes();Object.keys(notes).forEach(key=>{const d=new Date(`${key}T12:00:00`);if(d.getMonth()===month&&d.getFullYear()===year)delete notes[key];});writeJSON("luneura-v4-plan-days",notes);selectedPlanDay=null;main.innerHTML=plan();live.textContent=`${label} reset`;};return;}
  const deletePlanNote=event.target.closest("[data-delete-plan-note]");
  if(deletePlanNote){event.preventDefault();event.stopPropagation();const notes=plannerNotes(),key=deletePlanNote.dataset.deletePlanNote;notes[key]?.splice(Number(deletePlanNote.dataset.noteIndex),1);if(!notes[key]?.length)delete notes[key];writeJSON("luneura-v4-plan-days",notes);main.innerHTML=plan();live.textContent="Sticky note deleted";return;}
  const planNotToday = event.target.closest("[data-plan-notoday]");
  if (planNotToday) {
    const state = planState();
    state[planNotToday.dataset.planNotoday] = "not-today";
    writeJSON("luneura-v4-plan-state", state);
    main.innerHTML = plan();
    return;
  }
  const planLater = event.target.closest("[data-plan-later]");
  if (planLater) {
    const state = planState();
    state[planLater.dataset.planLater] = "later";
    writeJSON("luneura-v4-plan-state", state);
    main.innerHTML = plan();
    return;
  }
  if (event.target.closest("[data-action='clear-task']")) {
    localStorage.removeItem("luneura-v4-plan");
    main.innerHTML = plan();
    return;
  }
  const useMemoryPlan=event.target.closest("[data-use-memory-in-plan]");
  if(useMemoryPlan){const memory=personalKnowledge().find(x=>x.id===useMemoryPlan.dataset.useMemoryInPlan);if(memory){localStorage.setItem("luneura-v4-plan",`Make room for: ${memory.title}`);main.innerHTML=plan();live.textContent="Added as your current focus";}return;}
  if(event.target.closest("[data-dismiss-memory]")){event.target.closest(".planner-memory")?.remove();live.textContent="Saved note hidden for now";return;}
  if(event.target.closest("[data-keep-now-today]")){const value=localStorage.getItem("luneura-v4-plan");if(value){const key=plannerDateKey(new Date()),days=plannerNotes();days[key]=[...(days[key]||[]),{text:value,color:"mint"}];writeJSON("luneura-v4-plan-days",days);live.textContent="Current NOW item kept in today’s planner";}return;}
  if(event.target.closest("[data-open-book-planner]")){profileBookPage=1;profileCalendarCursor=new Date();profileCalendarDay=plannerDateKey(new Date());render("profile");return;}

  // ---- understand ----
  const topic = event.target.closest("[data-understand]");
  if (topic) {
    understandOpen = Number(topic.dataset.understand);
    main.innerHTML = understand();
    document.querySelector(`[data-understand="${understandOpen}"]`)?.focus({ preventScroll: true });
    return;
  }

  // ---- stories ----
  const story = event.target.closest("[data-story]");
  if (story) {
    storyOpen = Number(story.dataset.story);
    main.innerHTML = stories();
    main.querySelector(".story-reading")?.scrollIntoView({ block: "start" });
    return;
  }
  const storySave = event.target.closest("[data-story-save]");
  if (storySave) {
    const id = Number(storySave.dataset.storySave); let saved = readJSON("luneura-v4-saved-stories", []);
    saved = saved.includes(id) ? saved.filter(x => x !== id) : [...saved, id]; writeJSON("luneura-v4-saved-stories", saved); main.innerHTML = stories();
    return;
  }
  const storyFilterButton=event.target.closest("[data-story-filter]");
  if(storyFilterButton){storyFilter=storyFilterButton.dataset.storyFilter;main.innerHTML=stories();return;}
  if(event.target.closest("[data-story-close]")){storyOpen=null;main.innerHTML=stories();return;}
  if (event.target.closest("[data-story-next]")) { storyOpen = ((storyOpen || 0) + 1) % STORIES.length; main.innerHTML = stories(); return; }
  if (event.target.closest("[data-story-shuffle]")) { storyOpen = Math.floor(Math.random()*STORIES.length); main.innerHTML=stories(); return; }
  const storyFeeling=event.target.closest("[data-story-feeling]");
  if(storyFeeling){document.querySelectorAll("[data-story-feeling]").forEach(b=>b.setAttribute("aria-pressed",String(b===storyFeeling)));localStorage.setItem(`luneura-v4-story-feeling-${storyOpen}`,storyFeeling.dataset.storyFeeling);live.textContent="Reflection saved";}

  // ---- parents ----
  const parentTopic = event.target.closest("[data-parent]");
  if (parentTopic) {
    document.querySelectorAll("[data-parent]").forEach(button => button.setAttribute("aria-pressed", String(button === parentTopic)));
    const steps = parentTopic.dataset.parentSteps.split("|");
    document.querySelector("#parent-result").innerHTML = `<strong>${parentTopic.querySelector("strong").textContent}</strong><div class="support-lens"><section><h3>Observe</h3><p>${parentTopic.querySelector("small").textContent}</p></section><section><h3>Possible explanations</h3><p>Look for load, uncertainty, sensory distress, communication access, recovery needs, or hidden steps before assuming intent.</p></section><section><h3>Ask</h3><p>“What would make this easier?” Spoken answers are not required in the moment.</p></section><section><h3>Try</h3><div class="parent-checklist">${steps.map((step, i) => `<label><input type="checkbox" data-parent-check="${i}"> <span>${step}</span></label>`).join("")}</div></section><section><h3>Review together</h3><p>Keep what helped, change what did not, and ask what should remain private.</p></section></div><p class="parent-progress">0 of ${steps.length} ideas marked useful</p>`;
  }
});

document.addEventListener("submit", event => {
  if(event.target.matches("[data-sb-calendar-add]")){event.preventDefault();const field=document.querySelector("#sb-calendar-note"),value=field?.value.trim();if(value){const days=plannerNotes();days[profileCalendarDay]=[...(days[profileCalendarDay]||[]),{text:value,color:scrapbookSettings().accent==="seaglass"?"mint":"sunshine"}];writeJSON("luneura-v4-plan-days",days);main.innerHTML=profile();live.textContent="Calendar note added locally";}return;}
  if(event.target.matches("[data-sb-card-create]")){event.preventDefault();const title=document.querySelector("#sb-card-title")?.value.trim(),text=document.querySelector("#sb-card-text")?.value.trim();if(!text){live.textContent="Write the words for the card first";return;}const cards=readJSON("luneura-v4-custom-flashcards",[]),card={id:`card-${Date.now()}`,title:title||text.split(/[.!?]/)[0].slice(0,42)||"My card",text};writeJSON("luneura-v4-custom-flashcards",[...cards,card]);profileFlashcardOpen=card.id;main.innerHTML=profile();live.textContent="Flashcard created and kept in My Luneura";return;}
  if (!event.target.matches("[data-action='add-plan']")) return;
  event.preventDefault();
  const input = event.target.querySelector("#plan-new-task"); const value = input.value.trim(); if (!value) return;
  if(selectedPlanDay){const days=plannerNotes();days[selectedPlanDay]=[...(days[selectedPlanDay]||[]),{text:value,color:plannerSettings().sticky}];writeJSON("luneura-v4-plan-days",days);selectedPlanDay=null;main.innerHTML=plan();live.textContent="Sticky note pinned";return;}
  const custom = readJSON("luneura-v4-custom-plan-tasks", []); writeJSON("luneura-v4-custom-plan-tasks", [...custom, value]);
  main.innerHTML = plan(); live.textContent = "Added to Later";
});

// Journal stickers are positioned as percentages so they stay in place when
// the journal reflows between desktop and mobile sizes.
let draggedJournalSticker = null;
document.addEventListener("pointerdown", event => {
  const sticker=event.target.closest("[data-journal-sticker-id]");
  if(!sticker)return;
  event.preventDefault();
  sticker.setPointerCapture?.(event.pointerId);
  draggedJournalSticker={el:sticker,id:sticker.dataset.journalStickerId,pointerId:event.pointerId,moved:false};
  sticker.classList.add("is-dragging");
});
document.addEventListener("pointermove", event => {
  if(!draggedJournalSticker||event.pointerId!==draggedJournalSticker.pointerId)return;
  const page=document.querySelector("#journal-page");if(!page)return;
  const rect=page.getBoundingClientRect();
  const x=Math.max(4,Math.min(94,((event.clientX-rect.left)/rect.width)*100));
  const y=Math.max(5,Math.min(91,((event.clientY-rect.top)/rect.height)*100));
  draggedJournalSticker.el.style.setProperty("--sticker-x",`${x}%`);draggedJournalSticker.el.style.setProperty("--sticker-y",`${y}%`);
  draggedJournalSticker.x=x;draggedJournalSticker.y=y;draggedJournalSticker.moved=true;
});
document.addEventListener("pointerup", event => {
  if(!draggedJournalSticker||event.pointerId!==draggedJournalSticker.pointerId)return;
  const drag=draggedJournalSticker;drag.el.classList.remove("is-dragging");draggedJournalSticker=null;
  if(drag.moved&&activeEntryId){const entries=journalEntries();const entry=entries.find(e=>e.id===activeEntryId);const sticker=entry?.stickers?.find(s=>s.id===drag.id);if(sticker){sticker.x=Number(drag.x.toFixed(2));sticker.y=Number(drag.y.toFixed(2));writeJournalEntries(entries);live.textContent="Sticker moved";}}
});
document.addEventListener("dblclick",event=>{const sticker=event.target.closest("[data-journal-sticker-id]");if(!sticker||!activeEntryId)return;const entries=journalEntries();const entry=entries.find(e=>e.id===activeEntryId);if(entry){entry.stickers=(entry.stickers||[]).filter(s=>s.id!==sticker.dataset.journalStickerId);writeJournalEntries(entries);sticker.remove();live.textContent="Sticker removed";}});

document.addEventListener("focusin", event => {
  if (event.target.id === "journal-text") document.querySelector("#journal-layout")?.classList.add("is-writing");
});
document.addEventListener("focusout", event => {
  if (event.target.id === "journal-text") document.querySelector("#journal-layout")?.classList.remove("is-writing");
});

document.addEventListener("toggle",event=>{
  if(!event.target.matches?.(".sb-customizer"))return;
  const settings=scrapbookSettings();settings.customizerOpen=event.target.open;writeJSON("luneura-v4-scrapbook-settings",settings);
},true);

document.addEventListener("change",event=>{
  if(!event.target.matches?.("select[data-scrapbook-set]"))return;
  const field=event.target.dataset.scrapbookSet,settings=scrapbookSettings();
  settings[field]=event.target.value;settings.preset="custom";settings.customizerOpen=true;writeJSON("luneura-v4-scrapbook-settings",settings);
  main.innerHTML=profile();enhanceScrapbook();live.textContent="Scrapbook updated";
  document.querySelector(`[data-scrapbook-set="${field}"]`)?.focus({preventScroll:true});
});

// Drag-and-drop is an enhancement; every item also works with inspect/add buttons.
document.addEventListener("dragstart", event => {
  const item = event.target.closest("[data-drag-item]");
  if (!item || item.classList.contains("is-packed")) return;
  event.dataTransfer.effectAllowed = "copy";
  event.dataTransfer.setData("text/plain", item.dataset.dragItem);
  item.classList.add("is-dragging");
  document.querySelector("[data-kit-drop-zone]")?.classList.add("is-ready");
});
document.addEventListener("dragend", event => {
  event.target.closest("[data-drag-item]")?.classList.remove("is-dragging");
  document.querySelectorAll("[data-kit-drop-zone]").forEach(zone => zone.classList.remove("is-ready", "is-drag-over"));
});
document.addEventListener("dragover", event => {
  const zone = event.target.closest("[data-kit-drop-zone]");
  if (!zone) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "copy";
  document.querySelector(".soft-kit")?.classList.add("is-drag-over");
});
document.addEventListener("dragleave", event => {
  if (!event.relatedTarget || !event.currentTarget.contains(event.relatedTarget)) document.querySelector(".soft-kit")?.classList.remove("is-drag-over");
});
document.addEventListener("drop", event => {
  const zone = event.target.closest("[data-kit-drop-zone]");
  if (!zone) return;
  event.preventDefault();
  const id = event.dataTransfer.getData("text/plain");
  if (!KIT_ITEMS.some(item => item.id === id)) return;
  const kit = kitState();
  if (!kit.includes(id)) writeJSON("luneura-v4-kit-items", [...kit, id]);
  inspectedItem = id;
  live.textContent = "Added to your kit";
  main.innerHTML = kitScene();
});

document.addEventListener("input", event => {
  if(event.target.matches("[data-scrapbook-text]")){const settings=scrapbookSettings();settings[event.target.dataset.scrapbookText]=event.target.value;writeJSON("luneura-v4-scrapbook-settings",settings);const cover=document.querySelector(".sb-cover");if(cover){if(event.target.dataset.scrapbookText==="title")cover.querySelector("h2").textContent=event.target.value||"My Luneura";if(event.target.dataset.scrapbookText==="subtitle")cover.querySelector("h2+p").textContent=event.target.value;}live.textContent="Book title saved";}
  if(event.target.matches("[data-memory-note]")){const items=personalKnowledge(),item=items.find(x=>x.id===event.target.dataset.memoryNote);if(item){item.note=event.target.value;savePersonalKnowledge(items);}}
  if(event.target.matches("[data-kit-note]")){const records=kitRecords(),id=event.target.dataset.kitNote,record=Object.assign({contexts:[],outcome:"",note:""},records[id]||{});record.note=event.target.value;records[id]=record;writeJSON("luneura-v4-kit-records",records);}
  if (event.target.id === "journal-text") {
    const entries = journalEntries();
    const entry = entries.find(e => e.id === activeEntryId);
    if (entry) { entry.text = event.target.value; writeJournalEntries(entries); }
    const snippet = document.querySelector(`[data-entry="${activeEntryId}"] .jli-snippet`);
    if (snippet) snippet.textContent = (event.target.value || "Empty entry").slice(0, 42) + (event.target.value.length > 42 ? "…" : "");
  }
  if (event.target.id === "journal-search") {
    const q = event.target.value.trim().toLowerCase();
    document.querySelectorAll(".journal-list-item").forEach(item => {
      const match = !q || item.textContent.toLowerCase().includes(q);
      item.closest("li").hidden = !match;
    });
  }
  if (event.target.id === "home-research-quick") {
    const q = event.target.value;
    const box = document.querySelector("#home-research-live-results");
    if (!box) return;
    if (!q.trim()) { box.innerHTML = ""; return; }
    const results = researchResultsFor(q).slice(0, 3);
    box.innerHTML = results.length
      ? results.map(r => `<button class="hm-live-result" data-home-research-open="${r.id}"><span>${r.topic}</span>${r.title}</button>`).join("")
      : `<p class="hm-quiet">No matches yet — try “burnout” or “masking.”</p>`;
  }
  if (event.target.id === "resource-search") {
    resourceQuery = event.target.value; resourceCategory = null;
    const value = event.target.value; main.innerHTML = resources();
    const next = document.querySelector("#resource-search"); next?.focus(); next?.setSelectionRange(value.length, value.length);
  }
  if (event.target.id === "story-note" && storyOpen !== null) {
    const notes = readJSON("luneura-v4-story-notes", {}); notes[storyOpen] = event.target.value; writeJSON("luneura-v4-story-notes", notes);
  }
  if (event.target.id === "parent-notes") localStorage.setItem("luneura-v4-parent-notes", event.target.value);
  if (event.target.matches("[data-parent-check]")) {
    const box = document.querySelector(".parent-checklist"); const total = box?.querySelectorAll("input").length || 0; const checked = box?.querySelectorAll("input:checked").length || 0;
    const progress = document.querySelector(".parent-progress"); if (progress) progress.textContent = `${checked} of ${total} ideas marked useful`;
  }
});

const preferencesButton = document.querySelector("#preferences-button");
const preferencesPanel = document.querySelector("#preferences-panel");
preferencesButton.addEventListener("click", () => {
  preferencesPanel.hidden = !preferencesPanel.hidden;
  preferencesButton.setAttribute("aria-expanded", String(!preferencesPanel.hidden));
});
document.querySelector("#close-preferences").addEventListener("click", () => {
  preferencesPanel.hidden = true;
  preferencesButton.setAttribute("aria-expanded", "false");
  preferencesButton.focus();
});
document.querySelector("#replay-tour").addEventListener("click", () => {
  preferencesPanel.hidden = true;
  preferencesButton.setAttribute("aria-expanded", "false");
  homeTourOpen = true;
  homeTourStep = 0;
  render("home");
});
const placesButton = document.querySelector("#places-button");
const placesPanel = document.querySelector("#places-panel");

const appearance = JSON.parse(localStorage.getItem("luneura-v4-canonical-appearance") || "{}") || {};
const legacyAccentMap = { "#9b4d3a": "#a6452f", "#526d55": "#3f6966", "#496d78": "#3f6966", "#765a78": "#984039", "#80465f": "#a6452f", "#446b6a": "#3f6966", "#5b668d": "#9a5a20", "#6b557d": "#984039" };
if (legacyAccentMap[appearance.accent]) {
  appearance.accent = legacyAccentMap[appearance.accent];
  localStorage.setItem("luneura-v4-canonical-appearance", JSON.stringify(appearance));
}
function applyAppearance() {
  const accent = appearance.accent || "#a6452f";
  document.documentElement.style.setProperty("--accent", accent);
  document.documentElement.style.setProperty("--journal-cover", journalSettings().cover);
  document.querySelectorAll("[data-customize]").forEach(button => {
    button.setAttribute("aria-pressed", String(appearance[button.dataset.customize] === button.dataset.value || (!appearance[button.dataset.customize] && button.dataset.value === ({ accent: "#a6452f" })[button.dataset.customize])));
  });
}
document.querySelectorAll("[data-customize]").forEach(button => button.addEventListener("click", () => {
  appearance[button.dataset.customize] = button.dataset.value;
  localStorage.setItem("luneura-v4-canonical-appearance", JSON.stringify(appearance));
  applyAppearance();
  live.textContent = "Accent color updated";
}));
[["calmer-colors", "calmer-colors"], ["larger-text", "larger-text"], ["higher-contrast", "higher-contrast"], ["reduce-motion", "reduce-motion"]].forEach(([id, className]) => {
  const input = document.querySelector(`#${id}`);
  const saved = localStorage.getItem(`luneura-v4-${id}`) === "true";
  input.checked = saved;
  document.documentElement.classList.toggle(className, saved);
  input.addEventListener("change", () => {
    document.documentElement.classList.toggle(className, input.checked);
    localStorage.setItem(`luneura-v4-${id}`, String(input.checked));
  });
});

applyAppearance();
const requestedBookPage=new URLSearchParams(location.search).get("book");
if(requestedBookPage&&location.hash.slice(1)==="profile"){const pages={cover:0,planner:1,journal:2,supports:3,flashcards:4,saved:5,noticed:6,share:7};if(requestedBookPage in pages)profileBookPage=pages[requestedBookPage];}
render(location.hash.slice(1) || "home", false);
