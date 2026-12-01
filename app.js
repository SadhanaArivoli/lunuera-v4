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
const LUNEURA_TRANSLATIONS = {
  en: {},
  es: {"nav-explore":"Explorar","nav-reflect":"Reflexionar","nav-kit":"Kit de apoyo","nav-evidence":"Evidencia","nav-patterns":"Lo que me resulta familiar","nav-all":"Todos los espacios","preferences-button":"Haz esta página más fácil","preferences-title":"Haz esta página más fácil","preferences-colors":"Colores más suaves","preferences-text":"Texto más grande","preferences-contrast":"Mayor contraste","preferences-motion":"Reducir movimiento","language-title":"Idioma","preferences-tour":"Repetir el recorrido de bienvenida","preferences-done":"Listo","space-guide":"Guía Luneura · Háblalo","space-evidence":"Evidencia · Biblioteca de investigación","space-reset":"Pausa de calma","space-communicate":"Espacio de comunicación","space-plan":"Hacer un plan","space-stories":"Historias","space-resources":"Encontrar recursos","space-parents":"Para madres, padres y personas de apoyo","space-profile":"Mi Luneura","space-soundscapes":"Paisajes sonoros","space-trust":"Confianza, privacidad y cómo funciona","sound-kicker":"Paisajes sonoros","sound-title":"Encuentra un sonido que deje espacio para ti","sound-lede":"Una pequeña colección de listas de Spotify para estudiar, descansar o cambiar cómo se siente un espacio. Tú eres la experta en lo que te ayuda, te resulta neutral o es demasiado.","sound-note-title":"No existe una banda sonora correcta.","sound-note":"Prueba unos segundos, ajusta el volumen, sáltala o elige silencio. Una lista es solo una opción, no un tratamiento ni una prueba.","sound-volume":"Consejo de volumen","sound-volume-copy":"¿Usas auriculares? Empieza con el volumen de tu dispositivo al 10 % y ajústalo poco a poco.","sound-player":"Espacio visual de escucha","sound-none":"Todavía no hay nada seleccionado","sound-player-empty":"Elige una lista y colócala aquí si un poco de ritmo visual te resulta agradable.","sound-search":"Buscar listas","sound-sort":"Ordenar","sound-all":"Todas las listas","sound-study":"Estudiar","sound-transitions":"Transiciones","sound-rest":"Descansar","sound-custom-kicker":"Tu propio sonido seguro","sound-custom-title":"Fija una lista de Spotify que ya te encanta","sound-custom-copy":"Se queda en esta página, en este navegador. Ponle el nombre que quieras.","sound-name":"Nombre","sound-url":"URL de la lista de Spotify","sound-add":"Añadir mi lista","sound-private":"Las selecciones guardadas se quedan solo en este navegador. Spotify se abre por separado y usa su propia configuración de servicio y privacidad."},
  fr: {"nav-explore":"Explorer","nav-reflect":"Réfléchir","nav-kit":"Kit de soutien","nav-evidence":"Données","nav-patterns":"Ce qui me semble familier","nav-all":"Tous les espaces","preferences-button":"Faciliter cette page","preferences-title":"Faciliter cette page","preferences-colors":"Couleurs plus douces","preferences-text":"Texte plus grand","preferences-contrast":"Contraste renforcé","preferences-motion":"Réduire les animations","language-title":"Langue","preferences-tour":"Revoir la visite de bienvenue","preferences-done":"Terminé","space-guide":"Guide Luneura · En parler","space-evidence":"Données · Bibliothèque de recherche","space-reset":"Pause calme","space-communicate":"Espace de communication","space-plan":"Faire un plan","space-stories":"Récits","space-resources":"Trouver des ressources","space-parents":"Pour les parents et les proches","space-profile":"Mon Luneura","space-soundscapes":"Paysages sonores","space-trust":"Confiance, confidentialité et fonctionnement","sound-kicker":"Paysages sonores","sound-title":"Trouve un son qui te laisse de la place","sound-lede":"Une petite collection de playlists Spotify pour étudier, se reposer ou changer l'ambiance d'un espace. Tu es la mieux placée pour savoir ce qui t'aide, te laisse neutre ou devient trop intense.","sound-note-title":"Il n'existe pas de bonne bande-son.","sound-note":"Essaie quelques secondes, ajuste le volume, passe-la ou choisis le silence. Une playlist est seulement une option, pas un traitement ni un test.","sound-volume":"Conseil de volume","sound-volume-copy":"Avec un casque ? Commence avec le volume de ton appareil à 10 % et augmente doucement.","sound-player":"Espace d'écoute visuel","sound-none":"Rien n'est encore sélectionné","sound-player-empty":"Choisis une playlist, puis place-la ici si un peu de rythme visuel te fait du bien.","sound-search":"Rechercher des playlists","sound-sort":"Trier","sound-all":"Toutes les playlists","sound-study":"Étudier","sound-transitions":"Transitions","sound-rest":"Se reposer","sound-custom-kicker":"Ton propre son sûr","sound-custom-title":"Épingle une playlist Spotify que tu aimes déjà","sound-custom-copy":"Elle reste sur cette page, dans ce navigateur. Donne-lui le nom que tu veux.","sound-name":"Nom","sound-url":"URL de la playlist Spotify","sound-add":"Ajouter ma playlist","sound-private":"Les choix enregistrés restent uniquement dans ce navigateur. Spotify s'ouvre séparément et utilise ses propres paramètres de service et de confidentialité."}
};
let currentLanguage = localStorage.getItem("luneura-v4-language") || "en";
if (!LUNEURA_TRANSLATIONS[currentLanguage]) currentLanguage = "en";
const ENGLISH_LABELS = {};
function t(key, fallback = key){ return LUNEURA_TRANSLATIONS[currentLanguage]?.[key] || fallback; }
function applyLanguage(){
  document.documentElement.lang = currentLanguage;
  document.querySelectorAll("[data-i18n]").forEach(node => {
    const key = node.dataset.i18n;
    if (!ENGLISH_LABELS[key]) ENGLISH_LABELS[key] = node.textContent;
    node.textContent = t(key, ENGLISH_LABELS[key]);
  });
  document.querySelectorAll("[data-language]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.language === currentLanguage)));
}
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
  if (!words.length) return `<div class="journal-patterns"><span class="journal-patterns-tape" aria-hidden="true"></span><h2>Words that come up often</h2><p class="journal-patterns-note">Nothing has repeated across entries yet, that's normal this early on.</p></div>`;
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
    <p class="journal-patterns-note">From your ${entries.length} saved entries, sized by how often each word repeats. Not an interpretation, just what recurs.</p>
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

  if(!journalPrivacyMode()) return `<section class="scene journal-experience" aria-labelledby="journal-h"><header class="exp-head"><p class="exp-kicker">The journal</p><h1 id="journal-h">Your journal, actually yours</h1><p class="exp-lede">Write freely, nothing is scored or interpreted. First, choose whether this browser should keep your writing.</p></header>${journalPrivacyChoice()}<button class="return-home" data-route="home">Return home</button></section>`;

  return `<section class="scene journal-experience" aria-labelledby="journal-h" style="--journal-tint:${settings.tint}">
    <header class="exp-head">
      <p class="exp-kicker">The journal</p>
      <h1 id="journal-h">Your journal, actually yours</h1>
      <p class="exp-lede">Write freely, nothing is scored, interpreted, or sent anywhere; ${journalPrivacyMode()==="session"?"this session is not saved":"entries stay in this browser profile"}.</p>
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

// ---- Soundscapes ------------------------------------------------------------
// These are optional Spotify listening starting points, not prescribed sensory
// supports. The only preference stored here is a user's own saved playlist IDs.
const SOUNDSCAPES = [
  { id: "piano", title: "Peaceful Piano", intent: "Soft focus", description: "Unhurried piano with space between the notes.", color: "peach", situations: ["study", "rest"], url: "https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO" },
  { id: "focus", title: "Deep Focus", intent: "Settle into a task", description: "Low-distraction instrumental music for reading or working.", color: "sage", situations: ["study"], url: "https://open.spotify.com/playlist/37i9dQZF1DWZeKCadgRdKQ" },
  { id: "lofi", title: "lofi beats", intent: "An easy study rhythm", description: "A steady beat for when silence feels too empty.", color: "gold", situations: ["study", "transition"], url: "https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn" },
  { id: "ambient", title: "Ambient Relaxation", intent: "Lower the volume of the day", description: "Slow, spacious sounds with no demand to follow along.", color: "blue", situations: ["rest", "transition"], url: "https://open.spotify.com/playlist/37i9dQZF1DX3Ogo9pFvBkY" },
  { id: "instrumental", title: "Instrumental Study", intent: "Read without lyrics", description: "Contemplative piano for a quieter study session.", color: "lilac", situations: ["study", "rest"], url: "https://open.spotify.com/playlist/37i9dQZF1DX9sIqqvKsjG8" },
  { id: "jazz", title: "Jazz Vibes", intent: "Ease into a routine", description: "Warm, familiar background sound for a slower start.", color: "coral", situations: ["transition", "study"], url: "https://open.spotify.com/playlist/37i9dQZF1DXbITWG1ZJKYt" },
  { id: "nature", title: "Nature Noise", intent: "A backdrop that stays out of the way", description: "Nature sounds for when music is not what you want.", color: "sage", situations: ["rest", "transition"], url: "https://open.spotify.com/playlist/37i9dQZF1DX4PP3DA4J0N8" },
  { id: "white-noise", title: "White Noise", intent: "Cover small interruptions", description: "A steady sound option for a busy environment.", color: "blue", situations: ["study", "rest"], url: "https://open.spotify.com/playlist/37i9dQZF1DX4hpot8sYudB" }
];
function savedSoundscapes(){ return readJSON("luneura-v4-soundscapes", []); }
function customSoundscapes(){ const items=readJSON("luneura-v4-custom-soundscapes",[]); return Array.isArray(items)?items.filter(item=>item?.id&&item?.title&&item?.url):[]; }
function soundscapeNow(){ return readJSON("luneura-v4-soundscapes-now", null); }
function soundscapeSettings(){ return Object.assign({ recordTheme:"gold" }, readJSON("luneura-v4-soundscapes-settings", {})); }
let soundscapeFilter = "all", soundscapeQuery = "", soundscapeSort = "recommended";
let soundscapeTimer = { total: 25 * 60, left: 25 * 60, running: false }, soundscapeTimerInterval = null;
function clearSoundscapeTimer(){ if(soundscapeTimerInterval){ clearInterval(soundscapeTimerInterval); soundscapeTimerInterval = null; } }
function soundscapeTimerText(){ const minutes=Math.floor(soundscapeTimer.left/60),seconds=soundscapeTimer.left%60; return `${String(minutes).padStart(2,"0")}:${String(seconds).padStart(2,"0")}`; }
function updateSoundscapeTimer(){ const clock=document.querySelector("[data-focus-clock]"); if(clock)clock.textContent=soundscapeTimerText(); const toggle=document.querySelector("[data-focus-timer-toggle]"); if(toggle)toggle.textContent=soundscapeTimer.running?"Pause timer":"Start timer"; }
function startSoundscapeTimer(){ clearSoundscapeTimer(); soundscapeTimer.running=true; soundscapeTimerInterval=setInterval(()=>{ if(soundscapeTimer.left>0){soundscapeTimer.left--;updateSoundscapeTimer();}else{clearSoundscapeTimer();soundscapeTimer.running=false;updateSoundscapeTimer();live.textContent="Focus timer finished. You can stop here or begin another block.";} },1000); }
function soundscapesScene(){
  const saved = savedSoundscapes();
  const settings = soundscapeSettings();
  const all = [...SOUNDSCAPES, ...customSoundscapes()];
  const now = soundscapeNow();
  const current = now ? all.find(item=>item.id===now.id) : null;
  const visible = all.filter(item => (soundscapeFilter === "all" || item.situations.includes(soundscapeFilter)) && (!soundscapeQuery || `${item.title} ${item.intent} ${item.description}`.toLowerCase().includes(soundscapeQuery.toLowerCase()))).sort((a,b)=>soundscapeSort==="a-z"?a.title.localeCompare(b.title):soundscapeSort==="saved"?(Number(saved.includes(b.id))-Number(saved.includes(a.id))):0);
  return `<section class="scene soundscapes-experience" aria-labelledby="soundscapes-h">
    <header class="exp-head soundscapes-head">
      <p class="exp-kicker">${t("sound-kicker", "Soundscapes")}</p>
      <h1 id="soundscapes-h">${t("sound-title", "Find a sound that leaves room for you")}</h1>
      <p class="exp-lede">${t("sound-lede", "A small collection of Spotify playlists for studying, resting, or changing a room's mood. Pick whatever feels supportive, skip whatever feels like too much.")}</p>
    </header>
    <div class="soundscapes-layout">
      <aside class="soundscapes-note" aria-label="A note about choosing sound"><span aria-hidden="true">⌇⌇⌇</span><h2>${t("sound-note-title", "There is no right soundtrack.")}</h2><p>${t("sound-note", "Try a few seconds, adjust the volume, skip it, or choose quiet. A playlist is just an option, not a treatment or a test.")}</p><div class="volume-tip"><b>${t("sound-volume", "Volume tip")}</b><p>${t("sound-volume-copy", "Using headphones? Start with your device volume at 10% and adjust slowly.")}</p></div></aside>
      <div class="soundscapes-main">
        <div class="sound-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
        <section class="soundscape-player ${now?.playing?"is-spinning":""} record-${settings.recordTheme}" aria-label="${t("sound-player", "Visual listening space")}"><div class="record"><span></span><i></i></div><div><p>${t("sound-player", "Visual listening space")}</p><h2>${current?escapeHTML(current.title):t("sound-none", "Nothing selected yet")}</h2><small>${current?"This record moves while you want it to. Open the playlist in Spotify for the actual audio.":t("sound-player-empty", "Choose a playlist, then set it here if a little visual rhythm feels nice.")}</small>${current?`<button data-soundscape-now="${current.id}">${now.playing?"Pause the visual" : "Spin the record"}</button>`:""}</div></section>
        <section class="soundscape-focus" aria-labelledby="soundscape-focus-h"><div><p class="exp-kicker">A short focus block</p><h2 id="soundscape-focus-h">Pick one thing</h2><strong data-focus-clock>${soundscapeTimerText()}</strong><span>Visual only · no pressure to finish</span></div><div class="focus-timer-actions"><div role="group" aria-label="Focus timer length">${[10,25,45].map(minutes=>`<button data-focus-minutes="${minutes}" aria-pressed="${soundscapeTimer.total===minutes*60}">${minutes} min</button>`).join("")}</div><button class="primary-action" data-focus-timer-toggle>${soundscapeTimer.running?"Pause timer":"Start timer"}</button><button class="text-action" data-focus-timer-reset>Reset</button></div></section>
        <section class="record-themes" aria-labelledby="record-theme-h"><div><p class="exp-kicker">Make it yours</p><h2 id="record-theme-h">Record color</h2></div><div role="group" aria-label="Choose record color">${[["gold","Warm gold"],["coral","Coral"],["sage","Sage"],["plum","Plum"]].map(([value,label])=>`<button class="record-theme-${value}" data-soundscape-theme="${value}" aria-label="${label} record" aria-pressed="${settings.recordTheme===value}"></button>`).join("")}</div></section>
        <div class="soundscapes-toolbar"><label>${t("sound-search", "Search playlists")}<input type="search" id="soundscape-search" value="${escapeHTML(soundscapeQuery)}" placeholder="Piano, study, nature…"></label><label>${t("sound-sort", "Sort")}<select id="soundscape-sort"><option value="recommended" ${soundscapeSort==="recommended"?"selected":""}>Recommended</option><option value="a-z" ${soundscapeSort==="a-z"?"selected":""}>A–Z</option><option value="saved" ${soundscapeSort==="saved"?"selected":""}>Saved first</option></select></label></div>
        <div class="soundscapes-intents" aria-label="Filter playlists by situation">${[["all","sound-all","All playlists"],["study","sound-study","Studying"],["transition","sound-transitions","Transitions"],["rest","sound-rest","Resting"]].map(([id,key,label])=>`<button data-soundscape-filter="${id}" aria-pressed="${soundscapeFilter===id}">${t(key,label)}</button>`).join("")}</div>
        <div class="soundscape-grid">
          ${visible.length ? visible.map((playlist, index) => `<article class="soundscape-card sound-${escapeHTML(playlist.color)}">
            <div class="soundscape-art" aria-hidden="true"><span>${String(index + 1).padStart(2, "0")}</span><i></i><i></i><i></i><i></i><i></i></div>
            <p>${escapeHTML(playlist.intent)}</p><h2>${escapeHTML(playlist.title)}</h2><small>${escapeHTML(playlist.description)}</small>
            <div><a class="soundscape-listen" href="${escapeHTML(playlist.url)}" target="_blank" rel="noopener noreferrer">Open in Spotify <span aria-hidden="true">↗</span></a><button data-soundscape-now="${escapeHTML(playlist.id)}">${now?.id===playlist.id?"In visual player":"Set here"}</button><button data-soundscape-save="${escapeHTML(playlist.id)}" aria-pressed="${saved.includes(playlist.id)}">${saved.includes(playlist.id) ? "Saved ✓" : "Save"}</button>${playlist.custom?`<button class="soundscape-remove" data-soundscape-remove="${escapeHTML(playlist.id)}" aria-label="Remove ${escapeHTML(playlist.title)}">×</button>`:""}</div>
          </article>`).join(""):`<p class="soundscape-empty">Nothing matched that search. Try a different word or show all playlists.</p>`}
        </div>
        <section class="soundscape-custom" aria-labelledby="soundscape-custom-h"><div><p class="exp-kicker">${t("sound-custom-kicker", "Your own safe track")}</p><h2 id="soundscape-custom-h">${t("sound-custom-title", "Pin a Spotify playlist you already love")}</h2><p>${t("sound-custom-copy", "It stays on this page in this browser. Give it any name you like.")}</p></div><div><label>${t("sound-name", "Name")} <input id="soundscape-custom-title" maxlength="48" placeholder="e.g. My rainy-day playlist"></label><label>${t("sound-url", "Spotify playlist URL")} <input id="soundscape-custom-url" type="url" placeholder="https://open.spotify.com/playlist/…"></label><button class="primary-action" data-action="soundscape-custom-add">${t("sound-add", "Add my playlist")}</button></div></section>
        <p class="soundscapes-private">${t("sound-private", "Saved picks stay in this browser only. Spotify opens separately and uses Spotify’s own service and privacy settings.")}</p>
      </div>
    </div>
    <button class="return-home" data-route="home">Return home</button>
  </section>`;
}

// ---- Coping / support kit ---------------------------------------------------
const KIT_ITEMS = [
  { id: "headphones", name: "Noise-canceling headphones", what: "Over-ear headphones that reduce background sound.", when: "Loud, unpredictable, or crowded environments.", why: "Lowering incoming sound can reduce the effort spent filtering it out, without needing to explain why.", evidence: "Widely used sensory accommodation; strong anecdotal and clinical-practice support, though rigorous controlled studies are limited.", caution: "Can make it harder to hear speech or hazards. Consider transparency-mode options where safety matters." },
  { id: "earplugs", name: "Earplugs", what: "Small, discreet sound dampeners.", when: "Situations where headphones would stand out or aren't practical.", why: "A lower-profile way to reduce sound intensity while staying aware of your surroundings.", evidence: "Common low-cost accommodation; effectiveness varies by plug type and fit.", caution: "Over-use in very quiet settings can heighten sensitivity to normal sound over time." },
  { id: "sunglasses", name: "Sunglasses", what: "Tinted lenses that reduce visual brightness and glare.", when: "Bright, fluorescent-lit, or visually busy spaces.", why: "Cuts glare and visual intensity that can otherwise be tiring to filter.", evidence: "Well established for light sensitivity broadly; autism-specific research is smaller but consistent.", caution: "Can reduce visibility indoors or at night, situational, not constant, use for most people." },
  { id: "stim", name: "A stim or fidget item", what: "Something small to hold, click, spin, or squeeze.", when: "Moments of stress, boredom, focus, or excess energy.", why: "Repetitive movement can help regulate attention and nervous-system state.", evidence: "Growing evidence that stimming serves a real regulatory function rather than being purely disruptive.", caution: "Some environments restrict visible stimming, a quieter option may help there, not because stimming is wrong." },
  { id: "water", name: "Water or a snack", what: "Something to eat or drink that's easy to have on hand.", when: "Long stretches away from home, or after something demanding.", why: "Hunger and dehydration amplify overwhelm and are easy to miss when focused on getting through something.", evidence: "Basic physiological regulation, well supported generally, not autism-specific.", caution: "None beyond ordinary dietary considerations." },
  { id: "hoodie", name: "Comfort clothing", what: "A hoodie, soft layer, or familiar texture.", when: "Cold, overstimulating, or emotionally difficult moments.", why: "Deep pressure and familiar texture can be calming, and covering up can reduce a feeling of exposure.", evidence: "Related to broader evidence on deep-pressure and proprioceptive input; direct clothing studies are limited.", caution: "None significant, mainly a matter of setting appropriateness." },
  { id: "weighted", name: "A weighted lap pad", what: "A small weighted item for your lap or shoulders.", when: "Anxious, restless, or hard-to-settle moments.", why: "Deep pressure input is calming for many people.", evidence: "Mixed but generally positive research on weighted items for anxiety and sleep; effect sizes are modest.", caution: "Not a substitute for addressing the source of distress when that's possible." },
  { id: "card", name: "A prepared communication card", what: "A card that states a need without requiring speech in the moment.", when: "When speaking becomes difficult under stress.", why: "Removes the added load of producing speech while still communicating something true.", evidence: "Widely used in AAC (augmentative and alternative communication) practice with strong practical support.", caution: "Works best when people around you already know it exists." },
  { id: "breathing", name: "A breathing or grounding prompt", what: "A short written script for slowing down, count, name, breathe.", when: "Rising anxiety or a spiraling thought loop.", why: "Externalizing a simple structure can be easier to follow than trying to self-direct from inside overwhelm.", evidence: "Grounding techniques have reasonable general anxiety-reduction evidence; not autism-specific.", caution: "Not effective for shutdown or sensory overload. It targets anxious spiraling specifically." },
  { id: "body-doubling", name: "Body doubling", what: "Working alongside someone else, in person or on a call, while you each do your own task.", when: "Starting something feels harder than actually doing it, once you're in it.", why: "Another person's presence can act as an external cue for starting, taking some of the load off self-generated motivation.", evidence: "A 2024 peer-reviewed study (ACM) found neurodivergent users overwhelmingly used it to initiate, stay motivated during, and complete tasks, an emerging but real evidence base.", caution: "Patches task initiation for a session; it isn't a substitute for addressing why starting is hard in the first place." },
  { id: "task-chunking", name: "Breaking a task into visible steps", what: "Writing out a task as a list of small, concrete next actions instead of one big vague goal.", when: "A task feels too big or unclear to start.", why: "Naming the very next small step lowers the activation barrier. You're only committing to something small and achievable.", evidence: "A commonly cited executive-function strategy in both autism and ADHD literature for reducing task-initiation demands.", caution: "Breaking a task down takes some planning itself, sometimes worth doing with someone else, at least the first time." },
  { id: "visual-timer", name: "A visual timer", what: "A timer that shows time passing as a shrinking shape or color, not just numbers.", when: "Transitions, or tasks with an unclear or hard-to-feel endpoint.", why: "It turns an abstract sense of time into something you can see, which several studies link to better on-task behavior and less transition resistance.", evidence: "Studied in both autism and ADHD contexts, including improved self-regulation in young children using visual timers.", caution: "Some people find a visible countdown adds pressure rather than easing it, worth trying before relying on it." },
  { id: "if-then-plan", name: "An if-then plan", what: "Deciding in advance: 'If X happens, then I will do Y', for a specific, likely moment.", when: "Before a transition or situation you know is usually hard to navigate in the moment.", why: "Pre-deciding removes the need to improvise a response while already under load.", evidence: "Gollwitzer and Gawrilow's research found if-then planning improved follow-through and response inhibition in children with ADHD; autism research separately shows planning itself is often the harder step.", caution: "Works best for one specific, anticipated moment, not as a general all-purpose rule." },
  { id: "lab-garden", lab: "garden", name: "Grounding Garden", what: "A small garden you arrange on screen, in 3D or a simple 2D view: stones, plants, paths and little extras.", when: "When you want something low-demand to look at or do, or to rest your attention on after something draining.", why: "Having one self-paced thing to focus on can give attention somewhere to settle. Where things go is entirely up to you, and there is no goal.", evidence: "Noticing-your-surroundings (grounding) techniques have some general evidence for anxiety. There are no studies of this specific tool, and arranging objects on a screen has not been shown to treat distress.", caution: "Some people find screens tiring rather than calming, and it won't suit every kind of overwhelm. If it starts to feel like a task, stop. A non-screen support or the Calm reset may fit better." },
  { id: "lab-breathing-orb", lab: "orb", name: "Breathing Orb", what: "An orb that grows and shrinks at a pace you choose. It can be animated, still, or text only.", when: "Rising tension, when slow, paced breathing already feels okay for you.", why: "A visible rhythm can be easier to follow than counting in your head. It never asks you to hold your breath.", evidence: "Slow paced breathing has mixed evidence for general anxiety and arousal. Research specific to autistic people is limited, and nothing has tested this orb.", caution: "Paced breathing makes some people, including some autistic people, feel worse. It is optional, so stop whenever you like. It is not meant for shutdown or sensory overload." },
  { id: "lab-sensory-table", lab: "table", name: "Sensory Table (on screen)", what: "A few digital objects you can turn, tip, recolour and tuck into a tray.", when: "When you want something to turn over and arrange, or a visual alternative when a real fidget isn't available.", why: "Small, repeatable, self-directed actions can feel settling for some people, and you control all of it.", evidence: "Stimming and fidgeting can serve a regulating function for many people (see \"A stim or fidget item\"). These objects are pictures, so they give no real touch or pressure, and this digital version hasn't been studied.", caution: "Because there is no physical feedback, it won't replace a real fidget or deep-pressure item for everyone." },
  { id: "lab-feelings-box", lab: "box", name: "Feelings card box", what: "Choose or write a word for a feeling on a card, place it in a virtual box, and keep it or let it go.", when: "When putting a word on something helps, or when you'd like to set a feeling down somewhere for a moment.", why: "A card makes the naming optional and low-pressure, and you decide whether anything is kept.", evidence: "Putting feelings into words (affect labelling) has some general research support. Many autistic people find naming feelings hard, and a word list may not fit. This tool hasn't been studied.", caution: "Naming feelings can be hard or unwelcome at times. \"Not sure\" and skipping are always fine." },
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
    "body-doubling": `<circle cx="9" cy="8" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="16" cy="9" r="2.4" fill="currentColor" opacity=".55"/><path d="M4 20v-2a5 5 0 0 1 10 0v2M14 20v-1.5a4 4 0 0 1 7-2.6" fill="none" stroke="currentColor" stroke-width="1.6"/>`,
    "task-chunking": `<rect x="4" y="4.5" width="4" height="4" rx="1" fill="currentColor" opacity=".85"/><rect x="4" y="10" width="4" height="4" rx="1" fill="currentColor" opacity=".6"/><rect x="4" y="15.5" width="4" height="4" rx="1" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M11 6.5h9M11 12h9M11 17.5h9" stroke="currentColor" stroke-width="1.4"/>`,
    "visual-timer": `<circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 13V6a7 7 0 0 1 0 14" fill="currentColor" opacity=".55"/><path d="M9.5 2.5h5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
    "if-then-plan": `<path d="M5 6h6" stroke="currentColor" stroke-width="1.6"/><circle cx="5" cy="6" r="2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M13 6h2a3 3 0 0 1 3 3v3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M15 18h4M19 18l-2.4-2.4M19 18l-2.4 2.4" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    "lab-garden": `<ellipse cx="9" cy="16" rx="5.5" ry="3.6" fill="currentColor" opacity=".7"/><path d="M16 20v-7M16 13c-3-1-4-3-4-5 3 0 5 2 4 5Zm0 0c3-1 4-3 4-5-3 0-5 2-4 5Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    "lab-breathing-orb": `<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.3" opacity=".55"/><circle cx="12" cy="12" r="5" fill="currentColor" opacity=".75"/>`,
    "lab-sensory-table": `<path d="M12 3.5l2.6 5.3 5.9.8-4.3 4.1 1 5.8L12 16.7 6.8 19.5l1-5.8L3.5 9.6l5.9-.8Z" fill="currentColor" opacity=".78"/>`,
    "lab-feelings-box": `<rect x="3.5" y="10" width="17" height="9" rx="2" fill="currentColor" opacity=".75"/><path d="M5 10 7 6h10l2 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><rect x="9" y="3.5" width="6" height="5" rx="1" fill="none" stroke="currentColor" stroke-width="1.3"/>`,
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
      <p class="exp-lede">Explore what each support actually does, then choose only what fits; nothing here is automatically right for everyone.</p>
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
          ${item.lab?`<p class="kit-lab-link"><button class="text-action" data-lab-open="${item.lab}">Try this in the Coping Skills Lab</button></p>`:""}
          <button class="primary-action" data-pack-item="${item.id}">${kit.includes(item.id) ? "Remove from my kit" : "Add to my kit"}</button>
          ${kit.includes(item.id)?`<section class="kit-learning" aria-labelledby="kit-learning-h"><p class="exp-kicker">Personal field note</p><h3 id="kit-learning-h">Where might this help?</h3><div class="kit-contexts" role="group" aria-label="Contexts for ${item.name}">${KIT_CONTEXTS.map(context=>`<button data-kit-context="${context}" data-kit-id="${item.id}" aria-pressed="${record.contexts.includes(context)}">${context}</button>`).join("")}</div><h3>After trying it</h3><div class="kit-outcomes" role="group" aria-label="Did this support help?">${[["yes","Yes"],["little","A little"],["unsure","Not sure"],["no","No"]].map(([value,label])=>`<button data-kit-outcome="${value}" data-kit-id="${item.id}" aria-pressed="${record.outcome===value}">${label}</button>`).join("")}</div><label>Optional note<textarea data-kit-note="${item.id}" placeholder="Where did it help, or not help?">${record.note||""}</textarea></label><button class="primary-action" data-keep-kit-learning="${item.id}">${isKnowledgeKept("support",item.id)?"Update what I kept ✓":"Keep what I learned"}</button><p>This only enters My Luneura when you choose to keep it. No score, streak, or judgment.</p></section>`:""}
        ` : `<p class="kit-detail-empty">Choose something on the shelf to learn what it is, when it might help, and what evidence actually says, before deciding whether it belongs in your kit.</p>`}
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
  { id: "masking", title: "What we know about camouflaging and masking", topic: "Masking", evidence: "Mixed methods", depth: "8 min read", blurb: "Why many autistic people, especially women, learn to hide autistic traits, and what it costs.",
    studied: "Researchers interviewed and surveyed autistic adults about consciously or unconsciously adapting behavior to appear less autistic in social settings.",
    found: "Masking is common, often begins in childhood, and is more frequently reported by women and late-diagnosed adults. It correlates with exhaustion, anxiety, and delayed diagnosis.",
    limitations: "Most samples are self-selected and skew toward people already engaged with autism research or communities, so prevalence estimates may not generalize.",
    everyday: "If you find yourself rehearsing conversations or feeling drained after socializing that looked fine from outside, that's a documented and named experience, not a personal failing.",
    citation: "Hull et al. (2017, 2021), 'Camouflaging in autism spectrum disorder', synthesis of qualitative and survey studies.",
    who: "92 autistic adults took part in in-depth qualitative interviews about camouflaging strategies, motivations, and consequences.",
    fullCitation: "Hull, L., Petrides, K. V., Allison, C., Smith, P., Baron-Cohen, S., Lai, M. C., & Mandy, W. (2017). 'Putting on My Best Normal': Social Camouflaging in Adults with Autism Spectrum Conditions. Journal of Autism and Developmental Disorders, 47(8), 2519–2534.",
    link: "https://doi.org/10.1007/s10803-017-3166-5" },
  { id: "sensory", title: "Sensory processing differences across the lifespan", topic: "Sensory processing", evidence: "Neuroscience, survey", depth: "6 min read", blurb: "How sensory input can be experienced as more intense, less filtered, or differently prioritized.",
    studied: "Sensory sensitivity questionnaires and some neuroimaging comparing autistic and non-autistic responses to sound, light, texture, and touch.",
    found: "Autistic people report both hyper- and hypo-sensitivity, sometimes to the same input in different contexts. Sensory differences are now a formal diagnostic criterion.",
    limitations: "Self-report measures dominate; objective physiological correlates are less consistent across studies than the self-report pattern suggests.",
    everyday: "Sensory overwhelm in a specific environment isn't 'overreacting'. It reflects a documented, measurable difference in how input is processed.",
    citation: "Robertson & Baron-Cohen (2017), 'Sensory perception in autism', review, Nature Reviews Neuroscience.",
    who: "A review synthesizing human and animal studies of sensory processing differences in autism, spanning behavioral, neuroimaging, and computational research.",
    fullCitation: "Robertson, C. E., & Baron-Cohen, S. (2017). Sensory perception in autism. Nature Reviews Neuroscience, 18, 671–684.",
    link: "https://doi.org/10.1038/nrn.2017.112" },
  { id: "burnout", title: "Autistic burnout as a distinct experience", topic: "Autistic burnout", evidence: "Qualitative", depth: "7 min read", blurb: "A state of exhaustion, skill loss, and reduced tolerance that researchers now treat as its own phenomenon.",
    studied: "In-depth interviews with autistic adults describing periods of severe, prolonged exhaustion.",
    found: "Burnout is described as distinct from clinical depression, often triggered by prolonged masking or unaccommodated demands, and can include temporary loss of previously reliable skills.",
    limitations: "Still an emerging research area. No formal diagnostic criteria yet, and most evidence is qualitative rather than measured longitudinally.",
    everyday: "If skills that used to feel automatic suddenly take real effort, that's a recognized pattern, worth reducing demands for rather than pushing through.",
    citation: "Raymaker et al. (2020), 'Having All of Your Internal Resources Exhausted', Autism in Adulthood.",
    who: "A community-based participatory study combining 19 interviews with autistic adults and 19 public internet sources describing burnout.",
    fullCitation: "Raymaker, D. M., Teo, A. R., Steckler, N. A., Lentz, B., Scharer, M., Delos Santos, A., Kapp, S. K., Hunter, M., Joyce, A., & Nicolaidis, C. (2020). 'Having All of Your Internal Resources Exhausted Beyond Measure and Being Left with No Clean-Up Crew': Defining Autistic Burnout. Autism in Adulthood, 2(2), 132–143.",
    link: "https://doi.org/10.1089/aut.2019.0079" },
  { id: "executive", title: "Executive function differences", topic: "Executive function", evidence: "Cognitive science", depth: "6 min read", blurb: "Planning, task-switching, and starting tasks can work differently, independent of intelligence or motivation.",
    studied: "Cognitive tasks measuring planning, working memory, and cognitive flexibility in autistic vs. non-autistic participants.",
    found: "Group-level differences appear in some but not all executive function domains; individual variation within autistic samples is large.",
    limitations: "Findings are inconsistent across studies, partly due to different tasks measuring 'executive function' in different ways.",
    everyday: "Difficulty starting a task you're motivated to do isn't laziness. It can reflect a real difference in how initiation is wired, not how much you care.",
    citation: "Demetriou et al. (2018), meta-analysis, Molecular Psychiatry.",
    who: "A meta-analysis pooling 235 studies and 14,081 participants (6,816 autistic, 7,265 non-autistic) across executive function tasks.",
    fullCitation: "Demetriou, E. A., Lampit, A., Quintana, D. S., et al. (2018). Autism spectrum disorders: a meta-analysis of executive function. Molecular Psychiatry, 23, 1198–1204.",
    link: "https://doi.org/10.1038/mp.2017.75" },
  { id: "communication", title: "Communication style differences, not deficits", topic: "Communication", evidence: "Mixed methods", depth: "5 min read", blurb: "The 'double empathy problem': miscommunication often runs both directions, not just from autistic people.",
    studied: "Comparisons of how well autistic-to-autistic, non-autistic-to-non-autistic, and mixed pairs understand each other.",
    found: "Autistic people communicate effectively with other autistic people at rates comparable to non-autistic pairs; cross-neurotype misunderstanding runs both ways.",
    limitations: "Newer framework with a smaller evidence base than older deficit-focused models; more replication is ongoing.",
    everyday: "Struggling to connect with a specific person doesn't mean you communicate poorly in general, mismatch can be mutual.",
    citation: "Milton (2012), 'double empathy problem'; Crompton et al. (2020) empirical replication.",
    who: "Milton's 2012 paper is a theoretical framework, not a study; Crompton et al. (2020) tested it directly with 72 participants passed through 8-person 'diffusion chain' storytelling games, comparing autistic-only, non-autistic-only, and mixed chains.",
    fullCitation: "Milton, D. E. M. (2012). On the ontological status of autism: the 'double empathy problem'. Disability & Society, 27(6), 883–887. Crompton, C. J., Ropar, D., Evans-Williams, C. V. M., Flynn, E. G., & Fletcher-Watson, S. (2020). Autistic peer-to-peer information transfer is highly effective. Autism, 24(7), 1704–1712.",
    link: "https://doi.org/10.1177/1362361320919286" },
  { id: "friendships", title: "Friendship and social connection", topic: "Friendships", evidence: "Qualitative, survey", depth: "5 min read", blurb: "What autistic adults say actually makes relationships work, and what commonly gets in the way.",
    studied: "Interviews and surveys asking autistic adults to describe successful and unsuccessful relationships.",
    found: "Shared interests, direct communication, and predictability are consistently described as supportive; ambiguity and unstated social rules are consistently described as draining.",
    limitations: "Largely self-report from those willing to be interviewed, may underrepresent more isolated experiences.",
    everyday: "Preferring fewer, deeper, more direct friendships over broad social circles is a pattern, not a shortcoming.",
    citation: "Sedgewick et al. (2019), 'Friends and Lovers', Autism in Adulthood.",
    who: "A mixed-methods study comparing autistic and non-autistic women's own descriptions of friendships and romantic relationships.",
    fullCitation: "Sedgewick, F., Crane, L., Hill, V., & Pellicano, E. (2019). Friends and Lovers: The Relationships of Autistic and Neurotypical Women. Autism in Adulthood, 1(2), 112–123.",
    link: "https://doi.org/10.1089/aut.2018.0028" },
  { id: "school", title: "School experiences and accommodation gaps", topic: "School", evidence: "Survey, education research", depth: "6 min read", blurb: "Why classroom accommodations often miss autistic girls and women specifically.",
    studied: "Surveys of educators and autistic students about recognition, accommodation, and outcomes in school settings.",
    found: "Autistic girls are diagnosed later on average and are more likely to be missed by teachers who expect more visibly 'typical' presentations of autism.",
    limitations: "Much of the data is from Western, English-speaking school systems and may not generalize globally.",
    everyday: "Not being identified early isn't evidence you weren't really struggling. Recognition gaps are a documented, systemic pattern.",
    citation: "Hebron & Bond (2019); Tomlinson et al. (2022), school-based surveys.",
    who: "Tomlinson et al. surveyed and interviewed adolescent autistic girls about mainstream secondary school experiences; Hebron & Bond's edited volume gathers contributions from autistic women, girls, and education and medical professionals.",
    fullCitation: "Tomlinson, C., Bond, C., & Hebron, J. (2022). The mainstream school experiences of adolescent autistic girls. European Journal of Special Needs Education, 37(2). Hebron, J., & Bond, C. (Eds.) (2019). Education and Girls on the Autism Spectrum: Developing an Integrated Approach. Jessica Kingsley Publishers (book, ISBN 978-1-78592-460-6. No DOI).",
    link: "https://doi.org/10.1080/08856257.2021.1878657" },
  { id: "workplace", title: "Workplace disclosure and accommodation", topic: "Workplace", evidence: "Survey", depth: "5 min read", blurb: "What autistic adults report about disclosing at work, and what accommodations actually help.",
    studied: "Employment surveys asking about disclosure decisions, workplace accommodations requested, and outcomes.",
    found: "Disclosure outcomes are highly context-dependent; flexible communication norms and predictable structure are the most consistently requested and helpful accommodations.",
    limitations: "Employment research skews toward people already employed, likely underrepresenting those excluded from the workforce entirely.",
    everyday: "There's no single 'right' disclosure choice. The evidence supports deciding based on your specific workplace, not a general rule.",
    citation: "Romualdez et al. (2021), 'People Might Understand Me Better', Autism in Adulthood.",
    who: "An interview-based study of autistic adults' decisions and experiences around disclosing an autism diagnosis at work.",
    fullCitation: "Romualdez, A. M., Heasman, B., Walker, Z., Davies, J., & Remington, A. (2021). 'People Might Understand Me Better': Diagnostic Disclosure Experiences of Autistic Individuals in the Workplace. Autism in Adulthood, 3(2), 157–167.",
    link: "https://doi.org/10.1089/aut.2020.0063" },
  { id: "diagnosis", title: "Late and adult diagnosis experiences", topic: "Diagnosis experiences", evidence: "Qualitative", depth: "6 min read", blurb: "What adults commonly describe after receiving an autism diagnosis later in life.",
    studied: "Interviews with adults diagnosed after age 18, often after decades of unexplained difficulty.",
    found: "Common reactions include relief, grief for time lost to misunderstanding, and a shift in self-narrative from 'broken' to 'different.' Reactions vary widely and both relief and grief often coexist.",
    limitations: "Retrospective interviews are subject to memory and narrative reconstruction over time.",
    everyday: "A complicated emotional reaction to diagnosis, relief and grief together, is a documented, common pattern, not a sign you're diagnosing yourself wrong.",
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
  { id: "anxiety", title: "Anxiety and intolerance of uncertainty", topic: "Anxiety", evidence: "Meta-analysis, review", depth: "7 min read", blurb: "Why uncertainty and unpredictable demands can carry an extra cognitive and emotional load.", studied: "Studies comparing anxiety, intolerance of uncertainty, sensory sensitivity, and repetitive thinking in autistic and non-autistic groups.", found: "Anxiety is common in autistic people, and difficulty tolerating uncertainty appears to explain part, but not all, of that increased risk.", limitations: "Common anxiety measures may not fully capture autistic experiences, and correlation does not establish a single cause.", everyday: "Previewing what will happen, naming unknowns, and making backup plans can reduce load without pretending uncertainty can disappear.", citation: "Jenkinson et al. (2020), meta-analysis of intolerance of uncertainty and anxiety in autism.", who: "A systematic review and meta-analysis of 12 studies (10 pooled quantitatively) on intolerance of uncertainty and anxiety in autistic people.", fullCitation: "Jenkinson, R., Milne, E., & Thompson, A. (2020). The relationship between intolerance of uncertainty and anxiety in autism: A systematic literature review and meta-analysis. Autism, 24(8), 1933–1944.", link: "https://doi.org/10.1177/1362361320932437" },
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
  return {who:detail.who||"Participant details are not yet included in this seed summary.",notProve:detail.notProve||"This does not prove that every autistic person has this experience, that autism is its only possible explanation, or that one strategy will help everyone.",publication:detail.publication||detail.citation,fullCitation:detail.fullCitation||"Complete author, journal, volume, pages, and identifier still need editorial verification.",link:detail.link||null,sourceChecked,sourceStatus:sourceChecked?"Citation checked, author, journal, year, and link confirmed against the published source.":"Citation not yet checked. Treat bibliographic details as unverified.",summaryReview:detail.summaryReview||"Independent review pending. This summary has not been checked by a clinician, academic, or autistic advisory reviewer.",lastContentUpdate:detail.lastContentUpdate||"August 2026"};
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
      <p class="exp-lede">Dense studies, turned into plain language, including what's uncertain, not just what's reassuring.</p>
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
            <div><dt>Link or DOI</dt><dd class="${researchCompleteness(detail).link?"":"research-incomplete"}">${researchCompleteness(detail).link?`<a href="${researchCompleteness(detail).link}" target="_blank" rel="noopener noreferrer">Open publication ↗</a>`:"Not yet added, editorial verification required."}</dd></div>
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
    <p class="checkin-patterns-note">Based on your last ${history.length} check-ins on this device, a plain reflection of what you've picked, not a diagnosis or a score.</p>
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
      ${EMOTIONS.map(e => `<button type="button" class="mood-tile ${selectedEmotion === e.id ? "selected" : ""} ${selectedEmotion && selectedEmotion !== e.id ? "dimmed" : ""}" role="radio" aria-checked="${selectedEmotion === e.id}" data-emotion="${e.id}" aria-label="${e.label}, ${e.description}">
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
      <p class="exp-lede">Reduce input, find a safer-feeling place, decide if you need words, or just recover; stop at any point.</p>
    </header>
    <div class="reset-card">
      <div class="reset-stepper">${resetSteps.map((_, i) => `<span data-step-dot="${i}" class="${i === 0 ? "done" : ""}"></span>`).join("")}</div>
      <div class="result-card" id="reset-result"><p class="exp-kicker">Step 1 of 4</p><h2>${resetSteps[0][0]}</h2><p>${resetSteps[0][1]}</p><div class="reset-options">${RESET_ACTIONS[0].map(a => `<button data-reset-choice="${a}">${a}</button>`).join("")}</div><p class="reset-response" aria-live="polite">Choose one, or skip this step.</p></div>
      <button class="primary-action" data-action="next-reset">Next step</button>
      <button class="primary-action quiet-button" data-action="leave-reset">Stop here</button>
    </div>
    <div class="reset-tools">
      <details class="reset-tool">
        <summary>Try a breathing visual <small>(optional)</small></summary>
        <div class="breathing-widget">
          <div class="breathing-circle" data-breathing-circle><span data-breathing-label>Ready</span></div>
          <div class="breathing-controls">
            <button class="primary-action" data-action="breathing-start">Start</button>
            <button class="primary-action quiet-button" data-action="breathing-stop" hidden>Stop</button>
          </div>
          <p class="reset-tool-note">In, hold, out, hold, about 4 seconds each. Stop anytime; nothing is timed against you.</p>
        </div>
      </details>
      <details class="reset-tool">
        <summary>Try a grounding checklist <small>(optional)</small></summary>
        <ul class="grounding-list">
          <li><b>5</b> things you can see</li>
          <li><b>4</b> things you can feel</li>
          <li><b>3</b> things you can hear</li>
          <li><b>2</b> things you can smell</li>
          <li><b>1</b> thing you can taste</li>
        </ul>
        <p class="reset-tool-note">Go at whatever pace feels right. Skipping a sense is completely fine.</p>
      </details>
    </div>
    <button class="return-home" data-route="home">Return home</button>
  </section>`;
}
let breathingTimer = null;
function stopBreathing(){
  clearTimeout(breathingTimer);
  breathingTimer = null;
  const circle = main.querySelector("[data-breathing-circle]");
  const label = main.querySelector("[data-breathing-label]");
  if (circle) circle.className = "breathing-circle";
  if (label) label.textContent = "Ready";
  main.querySelector("[data-action='breathing-start']")?.removeAttribute("hidden");
  main.querySelector("[data-action='breathing-stop']")?.setAttribute("hidden", "");
}
function startBreathing(){
  const circle = main.querySelector("[data-breathing-circle]");
  const label = main.querySelector("[data-breathing-label]");
  if (!circle) return;
  const phases = [["Breathe in", "phase-in"], ["Hold", "phase-hold1"], ["Breathe out", "phase-out"], ["Hold", "phase-hold2"]];
  let i = 0;
  const step = () => {
    circle.className = "breathing-circle " + phases[i][1];
    if (label) label.textContent = phases[i][0];
    i = (i + 1) % phases.length;
    breathingTimer = setTimeout(step, 4000);
  };
  step();
  main.querySelector("[data-action='breathing-start']")?.setAttribute("hidden", "");
  main.querySelector("[data-action='breathing-stop']")?.removeAttribute("hidden");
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
  return experienceShell("communicate", "communicate-h", "The communication space", "Prepare what you want to say", "Choose a context and a starting sentence, edit it until it's right, then copy it when ready; nothing sends automatically.", `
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
      <p class="exp-lede">Not a productivity system, just sort what's in your head, then do the one thing in NOW.</p>
    </header>
    ${remembered?`<aside class="planner-memory"><span>Something you chose to keep</span><p>${escapeHTML(remembered.text)}</p><button data-use-memory-in-plan="${remembered.id}">Add this to my plan</button><button data-dismiss-memory>Not today</button></aside>`:""}
    <div class="scrap-calendar planner-${plannerView} theme-${settings.theme}"><div class="calendar-tape" aria-hidden="true"></div><header><div><span>${plannerCursor.toLocaleDateString(undefined,{month:"long"})}</span><strong>${plannerCursor.getFullYear()}</strong></div><div class="planner-view-switch" role="group" aria-label="Planner view">${["month","week","day"].map(view=>`<button data-planner-view="${view}" aria-pressed="${plannerView===view}">${view}</button>`).join("")}</div></header><div class="planner-customize"><span>Planner cover</span>${[["sage","Sage"],["peach","Peach"],["sky","Sky"]].map(([v,l])=>`<button data-planner-theme="${v}" aria-pressed="${settings.theme===v}"><i class="swatch swatch-${v}"></i>${l}</button>`).join("")}<button class="planner-reset" data-planner-reset-month>Reset ${plannerCursor.toLocaleDateString(undefined,{month:"long"})}</button></div><div class="planner-nav"><button data-planner-move="prev" aria-label="Previous">←</button><button data-planner-today>Today</button><p>${plannerView==="month"?"See the whole month":plannerView==="week"?"A week view, not a streak.":plannerCursor.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"})}</p><button data-planner-move="next" aria-label="Next">→</button></div>${plannerGrid(notes)}<p class="calendar-hint">Choose a date, then pin as many sticky notes as you need; reset only clears the month you're viewing.</p></div>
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
  { name: "Masking", note: "Some autistic people adapt their behavior to expectations. It can be skilled, tiring, protective, or all three.", x: 20, y: 16 },
  { name: "Sensory patterns", note: "Sensory needs can shift with context, fatigue, health, and stress.", x: 70, y: 12 },
  { name: "Burnout", note: "A state of exhaustion, skill loss, and reduced tolerance, distinct from ordinary tiredness.", x: 45, y: 42 },
  { name: "Executive function", note: "Planning, starting, and switching between tasks can work differently, independent of intelligence or motivation.", x: 16, y: 62 },
  { name: "Communication", note: "Misunderstanding often runs in both directions, not just from the autistic person.", x: 78, y: 50 },
  { name: "Identity", note: "Late recognition is common; many women reach adulthood before their experiences are understood as autistic.", x: 46, y: 80 },
  { name: "Friendships", note: "Shared interests, direct communication, and predictability are consistently described as what makes connection work.", x: 82, y: 80 },
];
const UNDERSTAND_LINKS = [[0, 2], [1, 2], [2, 3], [2, 5], [4, 6], [5, 4]];
let understandOpen = null;
const UNDERSTAND_QUESTIONS = [
  ["Why can a perfectly normal day leave me wiped out?", 0],
  ["Why do some sounds and lights feel like too much?", 1],
  ["Why do I need so much time to recover?", 2],
  ["Why is starting simple things so hard?", 3],
  ["Why does talking sometimes feel like guessing?", 4],
  ["Why did no one notice until I was older?", 5],
  ["Why do some friendships click and others take so much work?", 6],
];

function understand() {
  const t = understandOpen !== null ? UNDERSTAND_TOPICS[understandOpen] : null;
  return `<section class="scene understand-experience explore-field-guide" aria-labelledby="understand-h">
    <header class="exp-head"><p class="exp-kicker">Explore</p><h1 id="understand-h">A field guide to your patterns</h1><p class="exp-lede">Open a field note. Keep what helps you understand yourself; leave what does not.</p></header>
    <section class="understand-questions" aria-labelledby="understand-q-h"><h2 id="understand-q-h">Questions people ask</h2><div>${UNDERSTAND_QUESTIONS.map(([question,i])=>`<button class="understand-q ${understandOpen===i?"is-open":""}" data-understand="${i}"><span>${UNDERSTAND_TOPICS[i].name}</span><strong>${question}</strong><i aria-hidden="true">${understandOpen===i?"Open below ↓":"Open the field note →"}</i></button>`).join("")}</div></section>
    <div class="explore-desk">
      <nav class="explore-tabs" aria-label="Explore a topic">${UNDERSTAND_TOPICS.map((topic,i)=>`<button class="explore-tab ${understandOpen===i?"is-open":""}" data-understand="${i}" style="--tab:${i}"><span>${String(i+1).padStart(2,"0")}</span><strong>${topic.name}</strong><small>${["social energy","body + environment","capacity","getting started","shared meaning","self-understanding","connection"][i]}</small></button>`).join("")}</nav>
      <article class="explore-note ${t?"is-open":""}" id="understand-result" aria-live="polite">
        <div class="explore-tape" aria-hidden="true"></div>
        ${t?`<span class="explore-note-number">FIELD NOTE ${String(understandOpen+1).padStart(2,"0")}</span><h2>${t.name}</h2><div class="understand-layers"><section><h3>What it can feel like</h3><p>${t.note}</p></section><section><h3>Why it might happen</h3><p>Context, sensory load, uncertainty, health, stress, and available energy can all matter. One explanation will not fit everyone.</p></section><section><h3>How it can vary</h3><p>It may be obvious, quiet, delayed, occasional, or different across home, school, work, and relationships.</p></section><section><h3>Something to notice</h3><p>What happens before, during, and after, and what changes when demands or sensory input are reduced?</p></section><section><h3>Words you could use</h3><p>“This can take more energy than it looks like. What helps me is…”</p></section></div><div class="explore-prompts"><span>What might help next?</span><button data-route="research" data-seed-research="${t.name}">See what research says</button>${understandOpen===1?`<button data-route="coping">Explore sensory supports</button>`:""}${understandOpen===2?`<button data-route="plan">Reduce today’s plan</button>`:""}<button data-route="journal">Reflect privately</button><button data-route="communicate" data-seed-message="I want to explain what ${t.name.toLowerCase()} can be like for me: ">Prepare words</button></div>`:`<span class="explore-note-number">START ANYWHERE</span><h2>No label required.</h2><p>Choose one of the tabs. Each is a lens, not a checklist or verdict.</p><div class="explore-doodle" aria-hidden="true">✦</div>`}
      </article>
    </div>
    <button class="return-home" data-route="home">Return home</button>
  </section>`;
}

// ---- Stories ------------------------------------------------------------------
const STORIES = [
  { roman: "I", title: "I stopped rehearsing every expression", by: "Mara, 31 · 4 min read", accent: "#af4f2c", tag: "being seen", stamp: "UNMASKING",
    quote: "I used to plan my face for a whole conversation before I walked into the room.",
    body: "I rehearsed reactions the way some people rehearse speeches, which eyebrow, how long to hold a smile, when to laugh half a second after everyone else. It worked, mostly. Nobody noticed. I noticed. By the time I got home most days I had nothing left for anyone who actually mattered. Learning the word for what I was doing didn't make it stop overnight, but it gave me permission to occasionally just not. To let my face be whatever it already was." },
  { roman: "II", title: "The diagnosis did not change me", by: "Nadia, 46 · 6 min read", accent: "#33564f", tag: "permission", stamp: "LATE DISCOVERY",
    quote: "I was forty-four. Nothing about me was different the next morning.",
    body: "People expect a diagnosis to be a before-and-after photo. Mine wasn't. I was exactly the same person I'd been the day before, same sensitivities, same way of loving people too specifically, same exhaustion after gatherings I'd smiled through for decades. What changed was the sentence I told myself afterward. Not what is wrong with me but oh, that's just how I'm built. The relief wasn't in becoming someone new. It was in finally being allowed to be who I already was." },
  { roman: "III", title: "Friendship became clearer when I asked directly", by: "Leah, 19 · 3 min read", accent: "#8c6a24", tag: "connection", stamp: "FRIENDSHIP",
    quote: "I used to guess what people meant. Now I just ask, and it turns out most people don't mind.",
    body: "In school I spent so much energy decoding what a look meant, or whether a joke was about me, that there was nothing left to actually be a friend with. At nineteen I started just asking. Are you upset with me? Did you mean that as a joke? It felt rude the first dozen times. Nobody has ever actually been offended. If anything, people relaxed. They didn't have to manage my guessing anymore either." },
  { roman: "IV", title: "Burnout looked like laziness from the outside", by: "Priya, 27 · 5 min read", accent: "#6a3a52", tag: "being seen", stamp: "BURNOUT",
    quote: "I stopped being able to do things I'd done easily for years, and everyone thought I'd just stopped trying.",
    body: "The hardest year of my life looked, from the outside, like I'd gotten lazy. I couldn't answer emails I used to answer without thinking. Showers took planning. I hadn't stopped caring. I'd run out of the thing underneath caring that lets you act on it. Nobody had a name for that except burnout, and even that undersold it. What helped wasn't pushing through. It was people believing me before I could prove it." },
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
      ${s ? `<p class="exp-lede"><strong>Editorial composite story, written by the Luneura team.</strong> It combines recurring experiences and is not one real person's testimony. Take what resonates; leave the rest.</p>` : `<p class="exp-lede">Open an editorial composite story inspired by recurring autistic experiences. These are perspectives, not instructions or universal accounts.</p>`}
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
    ["Learn about masking", "Why appearing fine does not always mean feeling fine.", ["Check in after, not only during, social events.", "Treat recovery time as a need, not a reward.", "Avoid praising someone only for seeming less autistic."]],
    ["Plan together", "How to offer structure without removing autonomy.", ["Offer two workable choices.", "Write the sequence down.", "Agree which details stay private."]],
    ["When speech gets difficult", "Support communication without demanding spoken explanations.", ["Offer writing, pointing, or silence.", "Ask one question at a time.", "Return to the conversation later by agreement."]],
    ["After school exhaustion", "A capable-looking day can still use every available resource.", ["Reduce questions on arrival.", "Protect decompression time.", "Review demands only after recovery."]],
    ["Shutdown or overwhelm", "Treat reduced response as a sign to lower pressure, not increase it.", ["Reduce noise, people, and language.", "Ask what feels safer.", "Review what helped afterward, without blame."]],
    ["Change and uncertainty", "Unexpected change can require real processing time.", ["Say what changed and what stayed the same.", "Write the new sequence.", "Allow disappointment without arguing it away."]],
    ["Solitude and recovery", "Time alone can be regulation, not rejection.", ["Agree how to signal safety.", "Avoid making rest conditional.", "Ask when reconnection would feel manageable."]],
    ["Task initiation", "Difficulty starting is not proof of laziness or defiance.", ["Reveal hidden steps.", "Offer a starting bridge.", "Check whether the task, timing, or environment is the barrier."]],
  ];
  return experienceShell("parents", "parents-h", "For parents & supporters", "Understand the person, not manage the behavior", "Centered on understanding, consent, and practical support.", `
    <button class="parent-school-guide" data-route="schoolguide">
      <span>School support guide</span>
      <strong>IEPs and 504 Plans for an Autistic Child</strong>
      <small>Open the guide →</small>
    </button>
    <div class="parent-clipboard">
      <div class="clipboard-clip" aria-hidden="true"><span></span></div>
      <div class="clipboard-paper">
        <div class="clipboard-heading"><span>Shared support sheet</span><em>Use together · skip anything</em></div>
        <div class="choice-list">${topics.map(([name, note, steps], i) => `<button class="choice" data-parent="${i}" data-parent-steps="${steps.join("|")}" aria-label="${name}, ${note}"><span class="clipboard-box" aria-hidden="true"></span><strong>${name}</strong><small>${note}</small></button>`).join("")}</div>
        <div class="result-card" id="parent-result"><strong>Choose a topic to work through together.</strong><p>Each sheet turns advice into a few specific, optional actions.</p></div>
        <label class="clipboard-notes">Notes we both agree can be kept<textarea id="parent-notes" placeholder="What helped? What should we try differently?">${localStorage.getItem("luneura-v4-parent-notes") || ""}</textarea></label>
      </div>
    </div>
  `, "parents");
}

// ---- What Feels Familiar ------------------------------------------------------
// A light, age-aware check-in adapted from Luneura's original guided assessment
// (see OG_ASSESSMENT_BANKS in assessment-bank.js). Each of five categories gets a
// plain-language percentage and a non-clinical interpretation, never a severity
// level, a label applied to the person, or a stand-in for professional evaluation.
const ASSESSMENT_CATEGORIES = [
  {id:"sensory",label:"Sensory Experiences",shortLabel:"Sensory",scoringType:"challenge"},
  {id:"socialCommunication",label:"Social Communication",shortLabel:"Social",scoringType:"challenge"},
  {id:"executiveFunction",label:"Executive Function",shortLabel:"Executive",scoringType:"challenge"},
  {id:"emotionalRegulation",label:"Emotional Regulation",shortLabel:"Emotions",scoringType:"challenge"},
  {id:"strengths",label:"Strengths & Interests",shortLabel:"Strengths",scoringType:"strength"},
];
const RESPONSE_SCALE = [["Never",0],["Rarely",1],["Sometimes",2],["Often",3],["Almost always",4]];
const AGE_GROUPS = {
  teen_13_17:{id:"teen_13_17",mode:"self",label:"Ages 13–17",title:"Teen check-in",who:"For a teenager answering about their own experiences."},
  adult_18_plus:{id:"adult_18_plus",mode:"self",label:"Ages 18+",title:"Adult check-in",who:"For an adult answering about their own experiences."},
  child_3_7:{id:"child_3_7",mode:"together",label:"Ages 3–7",title:"Young child (3–7)",who:"For a parent or caregiver answering on behalf of a young child."},
  child_8_12:{id:"child_8_12",mode:"together",label:"Ages 8–12",title:"Child (8–12)",who:"For a parent or caregiver answering on behalf of a child."},
};
const CHALLENGE_TIERS = [{max:33,label:"Few concerns reported"},{max:66,label:"Some support may be useful"},{max:100,label:"Support may be especially useful"}];
const STRENGTH_TIERS = [{max:33,label:"Emerging strength"},{max:66,label:"Reported strength"},{max:100,label:"Strongly reported strength"}];
const OVERALL_PATTERN_THRESHOLD = 34;
const OVERALL_PATTERN_TIERS = [
  {maxMatched:0,label:"No area stands out",description:"Your answers do not point to one area where support would help most. That is a fine result, and your own experience counts for more than any score."},
  {maxMatched:1,label:"A focused pattern",description:"Support may help in one specific area. The categories below show which."},
  {maxMatched:3,label:"A broader pattern",description:"Support may help across a few different areas. The categories below can help you decide where to start."},
  {maxMatched:4,label:"A wide-ranging pattern",description:"Support may help across most areas measured here. That's useful information, not a cause for alarm. It simply points to where extra strategies could help most."},
];
const ASSESSMENT_DISCLAIMER = "Luneura does not diagnose autism or any medical condition. This is not a validated clinical screening tool, it is a plain-language reflection based on the answers given, and should not replace evaluation or advice from a qualified professional.";
const CATEGORY_ROUTES = {
  sensory:["coping","understand"],
  socialCommunication:["communicate","guide"],
  executiveFunction:["plan","coping"],
  emotionalRegulation:["reset","journal"],
  strengths:["understand","research"],
};
const ASSESSMENT_STORAGE_KEY = "luneura-v4-assessment-result";
function saveAssessmentResult(){ writeJSON(ASSESSMENT_STORAGE_KEY, {mode:patternState.mode, ageGroup:patternState.ageGroup, answers:patternState.answers}); }
function loadAssessmentResult(){ return readJSON(ASSESSMENT_STORAGE_KEY, null); }
const savedAssessmentResult = loadAssessmentResult();
let patternState = savedAssessmentResult
  ? {step:"results", mode:savedAssessmentResult.mode, ageGroup:savedAssessmentResult.ageGroup, index:0, answers:savedAssessmentResult.answers, consented:true}
  : {step:"intro",mode:"self",ageGroup:null,index:0,answers:{},consented:false};
function currentAgeGroup(){return AGE_GROUPS[patternState.ageGroup];}
function assessmentQuestions(ageGroupId){return (window.OG_ASSESSMENT_BANKS&&window.OG_ASSESSMENT_BANKS[ageGroupId])||[];}
function interpretCategory(categoryId,percentage){const cat=ASSESSMENT_CATEGORIES.find(c=>c.id===categoryId);const table=cat&&cat.scoringType==="strength"?STRENGTH_TIERS:CHALLENGE_TIERS;return (table.find(t=>percentage<=t.max)||table[table.length-1]).label;}
function scoreAssessment(ageGroupId,answers){
  const questions=assessmentQuestions(ageGroupId);
  const totals={}; ASSESSMENT_CATEGORIES.forEach(c=>{totals[c.id]={earned:0,possible:0,answered:0};});
  questions.forEach((q,i)=>{const bucket=totals[q.category];if(!bucket)return;const value=answers[i];if(typeof value!=="number")return;bucket.earned+=value;bucket.possible+=4;bucket.answered+=1;});
  return ASSESSMENT_CATEGORIES.map(c=>{const bucket=totals[c.id];const percentage=bucket.possible>0?Math.round((bucket.earned/bucket.possible)*100):0;return {id:c.id,label:c.label,shortLabel:c.shortLabel,scoringType:c.scoringType,percentage,answered:bucket.answered,interpretation:bucket.answered===0?"No answers":interpretCategory(c.id,percentage)};});
}
function overallPattern(categories){
  const challenge=categories.filter(c=>c.scoringType==="challenge");
  if(categories.every(c=>!c.answered))return {label:"No answers yet",description:"You skipped every question, so there is nothing to summarize. You can retake the check-in whenever you like.",matched:0,total:challenge.length};
  const matched=challenge.filter(c=>c.percentage>=OVERALL_PATTERN_THRESHOLD).length;
  const tier=OVERALL_PATTERN_TIERS.find(t=>matched<=t.maxMatched)||OVERALL_PATTERN_TIERS[OVERALL_PATTERN_TIERS.length-1];
  return {...tier,matched,total:challenge.length};
}
function routesForCategory(categoryId){const base=CATEGORY_ROUTES[categoryId]||[];return patternState.mode==="together"?["parents",...base]:base;}
function patternActionLabel(route){return ({understand:"Understand this",research:"See what research says",coping:"Explore supports",journal:"Write about it",communicate:"Prepare words",plan:"Add to my plan",reset:"Open a calm reset",guide:"Talk it through",parents:"Open Parents & Supporters"})[route]||"Explore";}
function assessmentRadarSVG(categories){
  const size=260,center=size/2,maxR=92,n=categories.length;
  const pt=(i,r)=>{const angle=(Math.PI*2*i)/n-Math.PI/2;return [center+r*Math.cos(angle),center+r*Math.sin(angle)];};
  const rings=[0.25,0.5,0.75,1].map(f=>`<polygon points="${categories.map((_,i)=>pt(i,maxR*f).join(",")).join(" ")}" fill="none" stroke="rgba(48,75,82,.18)" />`).join("");
  const spokes=categories.map((_,i)=>{const [x,y]=pt(i,maxR);return `<line x1="${center}" y1="${center}" x2="${x}" y2="${y}" stroke="rgba(48,75,82,.18)" />`;}).join("");
  const poly=categories.map((c,i)=>pt(i,maxR*(c.percentage/100)).join(",")).join(" ");
  const labels=categories.map((c,i)=>{const [x,y]=pt(i,maxR+24);return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-size="10" font-weight="700" fill="var(--ink)">${c.shortLabel}</text>`;}).join("");
  const vpad=38;
  return `<svg viewBox="${-vpad} 0 ${size+vpad*2} ${size+24}" role="img" aria-label="Category scores shown as a shape"><g transform="translate(0,12)">${rings}${spokes}<polygon points="${poly}" fill="rgba(122,166,158,.4)" stroke="#7aa69e" stroke-width="2" />${labels}</g></svg>`;
}
function assessment(){
  if(patternState.step==="intro") return `<section class="scene assessment-experience pattern-experience" aria-labelledby="patterns-h"><div class="assessment-desk"><div class="assessment-folder pattern-folder"><p class="exp-kicker">What feels familiar</p><h1 id="patterns-h">A short check-in</h1><p>This is a light, age-aware check-in about everyday experiences. It gives plain-language results, not a diagnosis, a label, or a comparison to anyone else.</p><p class="pattern-welcome">You are welcome if you are diagnosed, self-identify, are questioning, or are simply curious about your experiences. Stress, anxiety, ADHD, trauma, sensory differences, personality, and life circumstances can overlap with many of these experiences.</p><div class="pattern-paths"><button data-pattern-mode="self"><strong>Check in for myself</strong><span>For teens and adults, about your own experiences</span></button><button data-pattern-mode="together"><strong>Check in together</strong><span>For a parent or supporter, about a younger child</span></button></div><p class="assessment-privacy">Plain-language results · skip anything · never a diagnosis</p></div></div><button class="return-home" data-route="home">Return home</button></section>`;
  if(patternState.step==="together") return `<section class="scene assessment-experience pattern-experience"><header class="exp-head"><p class="exp-kicker">Notice together</p><h1>Be curious before making a conclusion</h1><p class="exp-lede">A supporter can notice what happens outside. Only she can tell you what it feels like inside, and sometimes she may not have words yet.</p></header><div class="notice-together-board">${[["What have you noticed?","Describe the situation without assigning a motive."],["What has she told you?","Use her words when possible. Do not replace them with your interpretation."],["What could you ask?","Try: ‘What part was hardest?’ or ‘Would you like ideas or just company?’"],["What could you try together?","Choose one small, optional change. Make sure no is allowed."],["Did it actually help?","Ask later. Keep, change, or stop the idea based on her experience."]].map(([h,p],i)=>`<article><span>0${i+1}</span><h2>${h}</h2><p>${p}</p></article>`).join("")}</div><div class="pattern-footer-actions"><button class="primary-action" data-pattern-back="intro">Back</button><button class="text-action" data-route="parents">Open Parents & Supporters →</button></div><button class="return-home" data-route="home">Return home</button></section>`;
  if(patternState.step==="ageSelect"){
    const groups=Object.values(AGE_GROUPS).filter(g=>g.mode===patternState.mode);
    return `<section class="scene assessment-experience pattern-experience"><div class="assessment-desk"><div class="assessment-folder"><p class="exp-kicker">${patternState.mode==="together"?"Check in together":"Check in for myself"}</p><h1>Choose an age group</h1><p>Questions are written for this age group specifically, not a generic list with the names swapped.</p><h2>Age</h2><div class="assessment-ages">${groups.map(g=>`<button data-pattern-age="${g.id}"><strong>${g.title}</strong><span>${g.who}</span></button>`).join("")}</div>${patternState.mode==="together"?`<p style="margin-top:22px"><button class="text-action" data-pattern-back="together">Prefer an open conversation instead? →</button></p>`:""}</div></div><button class="text-action pattern-start-over" data-pattern-back="intro">← Back</button><button class="return-home" data-route="home">Return home</button></section>`;
  }
  if(patternState.step==="consent"){
    const group=currentAgeGroup();
    return `<section class="scene assessment-experience pattern-experience"><div class="assessment-desk"><div class="assessment-folder"><p class="exp-kicker">${group.title}</p><h1>Before you begin</h1><div class="result-card"><p><strong>Not a diagnosis:</strong> ${ASSESSMENT_DISCLAIMER}</p></div><button class="choice consent-toggle" data-pattern-consent-toggle aria-pressed="${patternState.consented}"><span class="clipboard-box" aria-hidden="true"></span><span>I understand this is an educational check-in, not a medical diagnosis, and that I can skip or stop at any time.</span></button><div class="pattern-footer-actions" style="padding-left:0"><button class="primary-action" data-pattern-consent-begin ${patternState.consented?"":'aria-disabled="true"'}>Begin</button><button class="text-action" data-pattern-back="ageSelect">← Choose a different age group</button></div></div></div><button class="return-home" data-route="home">Return home</button></section>`;
  }
  if(patternState.step==="questions"){
    const list=assessmentQuestions(patternState.ageGroup),q=list[patternState.index],category=ASSESSMENT_CATEGORIES.find(c=>c.id===q.category),percent=Math.round((patternState.index/list.length)*100);
    return `<section class="scene assessment-experience pattern-experience"><div class="assessment-question-wrap"><div class="assessment-progress"><span style="width:${percent}%"></span></div><p class="assessment-count">Question ${patternState.index+1} of ${list.length} · ${category.label}</p><div class="assessment-card"><h1>${q.text}</h1><div class="assessment-scale scale-5">${RESPONSE_SCALE.map(([label,value])=>`<button data-pattern-scale="${value}">${label}</button>`).join("")}</div><button class="text-action" data-pattern-q-skip>Skip this question</button></div><div class="pattern-footer-actions" style="padding-left:0">${patternState.index>0?`<button class="text-action" data-pattern-q-back>← Previous</button>`:`<button class="text-action" data-pattern-back="consent">← Back</button>`}</div></div><button class="return-home" data-route="home">Return home</button></section>`;
  }
  const categories=scoreAssessment(patternState.ageGroup,patternState.answers),overall=overallPattern(categories),group=currentAgeGroup();
  const overallSourceId=`overall-${patternState.ageGroup}`,keptOverall=isKnowledgeKept("noticed",overallSourceId);
  const isRowNotable=c=>c.scoringType==="strength"?c.percentage>=50:c.percentage>=OVERALL_PATTERN_THRESHOLD;
  return `<section class="scene assessment-experience pattern-experience"><header class="exp-head"><p class="exp-kicker">${group.title} results</p><h1>${overall.label}</h1><p class="exp-lede">${overall.description}</p></header><div class="assessment-results">
    <figure class="assessment-radar">${assessmentRadarSVG(categories)}<figcaption>A higher score means support may help more for the four categories above; for Strengths, it means that strength was reported more often.</figcaption></figure>
    <div class="assessment-result-list">${categories.map(c=>{const notable=isRowNotable(c),route=notable?routesForCategory(c.id)[0]:null;return `<div class="assessment-result-row"><div class="arr-label"><b>${c.shortLabel}</b><small>${c.interpretation}</small></div><i style="--level:${c.percentage}%"></i>${route?`<button class="arr-action" data-route="${route}">${patternActionLabel(route)} →</button>`:""}</div>`;}).join("")}</div>
    <div class="result-card"><p><strong>Not a diagnosis:</strong> ${ASSESSMENT_DISCLAIMER}</p></div>
    <div class="pattern-footer-actions" style="padding-left:0"><button class="text-action" data-keep-overall="${overallSourceId}">${keptOverall?"Kept in My Luneura ✓":"Keep this summary in My Luneura"}</button><button class="primary-action" data-pattern-retake>Retake</button><button class="text-action" data-pattern-back="ageSelect">Change age group</button></div>
  </div><button class="return-home" data-route="home">Return home</button></section>`;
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
      <p class="exp-lede">A small, hand-picked set of external autism and women-focused organizations, not ranked or endorsed. Check fit, location, cost, and privacy for yourself.</p>
    </header>
    <button class="resource-feature-guide" data-route="books">
      <span>Reading guide</span>
      <strong>Books on Autism</strong>
      <small>Open the reading guide →</small>
    </button>
    <div class="urgent-help-banner" role="region" aria-labelledby="urgent-help-h">
      <p class="urgent-help-kicker">If you need help right now</p>
      <h2 id="urgent-help-h">Luneura is not built for emergencies. Here is where to go instead.</h2>
      <p>If you or someone else may be in immediate danger, contact your local emergency number, or one of the crisis lines below.</p>
      <div class="urgent-help-list">
        <a class="urgent-help-item" href="tel:988"><strong>988 Suicide &amp; Crisis Lifeline</strong><span>Call or text 988 · US · 24/7</span></a>
        <a class="urgent-help-item" href="https://www.crisistextline.org" target="_blank" rel="noopener noreferrer"><strong>Crisis Text Line</strong><span>Text HOME to 741741 (US/Canada) · Text SHOUT to 85258 (UK) · 24/7</span></a>
        <a class="urgent-help-item" href="tel:116123"><strong>Samaritans</strong><span>Call 116 123 · UK and Ireland · free, 24/7</span></a>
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

// ---- Luneura Guide: a small, rule-based helper -----------------------------------
// Deterministic keyword matching only. No AI model, no API calls, no external service ,
// matches Luna's approach in the original Luneura: on-device, no key required, nothing sent out.
const GUIDE_COPY={
  eyebrow:"Luneura Guide",title:"Talk it through.",
  intro:"A simple, rule-based helper that points you toward the right Luneura space. It is not AI, does not call any outside service, and nothing you type here is saved once you leave this page.",
};
const GUIDE_STARTERS=[
  {label:"I'm not sure what I need",prompt:"I'm not sure what I need right now."},
  {label:"Help me understand something",prompt:"Can you help me understand something?"},
  {label:"Help me say it",prompt:"I need help finding the words to say something."},
];
const GUIDE_CRISIS_WORDS=["suicide","kill myself","end my life","ending my life","self harm","self-harm","hurt myself","hurting myself","want to die","don't want to be here","not safe right now","harm someone else"];
const GUIDE_CRISIS_RESPONSE={text:"That sounds urgent, and I want to take it seriously: Luneura is not built for emergencies or crisis support. Please use the crisis resources on the Resources page, or your local emergency number, right away.",routes:[["resources","Get urgent help now"]]};
const GUIDE_RULES=[
  {keywords:["overwhelm","too much","a lot right now","can't cope","cant cope","shutdown","meltdown"],text:"That sounds like a lot to carry right now. Calm Reset can help you lower input a step at a time, and Support Kit has things you can try immediately.",routes:[["reset","Calm Reset"],["coping","Support Kit"]]},
  {keywords:["anxious","anxiety","nervous","worried","scared"],text:"Anxiety can be exhausting to sit with. Calm Reset walks through noticing, reducing, and anchoring one step at a time, and Understand has plain-language pages on why this happens.",routes:[["reset","Calm Reset"],["understand","Understand"]]},
  {keywords:["say","tell someone","explain","words","communicate","talk to","how do i tell"],text:"Communicate has ready-made phrases you can edit and use, so you don't have to find the words from nothing.",routes:[["communicate","Communicate"]]},
  {keywords:["write","journal","vent","get this out"],text:"Journal is a private space. Nothing you write there is shared anywhere automatically.",routes:[["journal","Journal"]]},
  {keywords:["plan","organize","to-do","todo","schedule"],text:"Plan sorts things into Now, Later, and Not Today, instead of one long overwhelming list.",routes:[["plan","Plan"]]},
  {keywords:["mask","masking","hide","pretend","pass as"],text:"Masking is a well-documented autistic experience. Understand has a plain-language page on it, and Evidence has the actual research behind it.",routes:[["understand","Understand"],["research","Evidence"]]},
  {keywords:["burnout","burned out","burnt out","burning out","exhausted","no energy","tired all the time"],text:"Autistic burnout is real and distinct from ordinary tiredness. Evidence has the research, and Support Kit has things people use to recover.",routes:[["research","Evidence"],["coping","Support Kit"]]},
  {keywords:["sensory","loud","bright","texture","too noisy"],text:"Support Kit has sensory tools people actually keep and use, and Understand explains why sensory input can feel more intense.",routes:[["coping","Support Kit"],["understand","Understand"]]},
  {keywords:["am i autistic","do i have autism","diagnos","is this autism","could i be autistic"],text:"I can't tell you that, and I wouldn't want to guess. What Feels Familiar is a short, plain-language check-in, not a diagnosis, that some people find useful before or alongside talking to a professional.",routes:[["assessment","What Feels Familiar"],["trust","How Luneura works"]]},
  {keywords:["pattern","notice something","reflect on myself"],text:"What Feels Familiar walks through a short, age-aware check-in with plain-language results. It's never a diagnosis or a label.",routes:[["assessment","What Feels Familiar"]]},
  {keywords:["lonely","alone","no one understands","isolated"],text:"Stories has first-person perspectives from other autistic people. It's not a substitute for connection, but sometimes it helps to read something that resonates.",routes:[["stories","Stories"]]},
  {keywords:["therapist","support group","find help","organization","resource"],text:"Resources has a hand-picked list of outside organizations and support, including where to go if you need help urgently.",routes:[["resources","Resources"]]},
  {keywords:["parent","my mom","my dad","my mother","my father","teacher","supporter"],text:"Parents & Supporters has guidance for the people around you, without assuming what you're thinking or feeling.",routes:[["parents","Parents & Supporters"]]},
  {keywords:["private","is this safe","my data","delete my","who sees this"],text:"Everything on Luneura stays in your own browser unless you explicitly choose to export or share it. Trust has the full explanation.",routes:[["trust","Trust"]]},
  {keywords:["kit","fidget","headphones","tool i can use"],text:"Support Kit is a place to try different supports and keep track of what actually helped.",routes:[["coping","Support Kit"]]},
  {keywords:["not sure what i need","don't know what i need","dont know what i need"],text:"That's a completely fine place to start. A few doors in: Calm Reset if things feel like a lot, Journal if you want to write, or What Feels Familiar if you want to reflect.",routes:[["reset","Calm Reset"],["journal","Journal"],["assessment","What Feels Familiar"]]},
];
const GUIDE_FALLBACK={text:"I don't have a specific answer for that; I only match a small set of topics. Here are a few places that might help, or try describing it a different way.",routes:[["understand","Understand"],["resources","Resources"],["journal","Journal"]]};
function matchGuideReply(input){
  const q=input.toLowerCase();
  if(GUIDE_CRISIS_WORDS.some(w=>q.includes(w))) return GUIDE_CRISIS_RESPONSE;
  return GUIDE_RULES.find(r=>r.keywords.some(k=>q.includes(k)))||GUIDE_FALLBACK;
}
let guideThread=[];
let guideDraft="";
function sendGuideMessage(text){
  const value=text.trim();
  if(!value) return;
  const reply=matchGuideReply(value);
  guideThread=[...guideThread,{role:"user",text:value},{role:"guide",text:reply.text,routes:reply.routes}];
  guideDraft="";
  main.innerHTML=guide();
  const thread=main.querySelector(".guide-thread");
  if(thread) thread.scrollTop=thread.scrollHeight;
  main.querySelector("#guide-message")?.focus({preventScroll:true});
  live.textContent="Luneura Guide replied";
}
function guide(){
  const copy=GUIDE_COPY;
  return `<section class="scene guide-experience" aria-labelledby="guide-h">
    <header class="guide-chat-topbar">
      <div><p class="exp-kicker">${copy.eyebrow}</p><h1 id="guide-h">${copy.title}</h1></div>
      <button class="text-action" data-route="trust">Not AI · privacy & boundaries →</button>
    </header>
    <div class="guide-chat-shell">
      <div class="guide-chat-thread" role="log" aria-live="polite" aria-label="Conversation with Luneura Guide">
        ${guideThread.length?guideThread.map(m=>m.role==="user"
          ?`<div class="guide-bubble guide-bubble-user"><p>${escapeHTML(m.text)}</p></div>`
          :`<div class="guide-bubble guide-bubble-guide"><span class="guide-avatar" aria-hidden="true">◐</span><div><p>${escapeHTML(m.text)}</p>${m.routes?`<div class="guide-bubble-routes">${m.routes.map(([route,label])=>`<button data-route="${route}">${label} →</button>`).join("")}</div>`:""}</div></div>`
        ).join(""):`<div class="guide-chat-empty"><span class="guide-avatar" aria-hidden="true">◐</span><p>Hi. I'm the Luneura Guide. Ask me something, or try one of these:</p><div class="guide-chat-starters">${GUIDE_STARTERS.map(item=>`<button data-guide-starter="${escapeHTML(item.prompt)}">${item.label}</button>`).join("")}</div></div>`}
      </div>
      <form class="guide-chat-composer" aria-label="Message the Guide" data-guide-form>
        <textarea id="guide-message" rows="1" placeholder="Type a message…" aria-label="Type a message">${escapeHTML(guideDraft)}</textarea>
        <button type="submit">Send</button>
      </form>
    </div>
    <p class="guide-chat-footnote"><strong>Not therapy, not crisis care.</strong> Nothing typed here is saved once you leave this page. If you need help urgently, <button class="inline-link" data-route="resources">open Resources</button> for crisis lines.</p>
  </section>`;
}

// ---- Trust, privacy & how Luneura works ---------------------------------------
function trust(){
  return `<section class="scene trust-experience" aria-labelledby="trust-h">
    <header class="exp-head"><p class="exp-kicker">Trust, privacy & how Luneura works</p><h1 id="trust-h">Clear boundaries, in plain language</h1><p class="exp-lede">Luneura should earn trust through transparency, not by implying credentials or certainty it does not have.</p></header>
    <div class="trust-ledger">
      <article><span>01</span><h2>What Luneura is</h2><p>A private, interactive space for self-understanding and preparation: journal, prepare words, plan, explore supports, read plain-language research, and keep what's useful.</p></article>
      <article><span>02</span><h2>What it is not</h2><p>Not a diagnosis, screener, therapy, medical treatment, crisis care, clinical record, or a replacement for professional support.</p></article>
      <article><span>03</span><h2>Who can use it</h2><p>Diagnosed, self-identifying, questioning, or just curious, everyone's welcome. Recognizing an experience here doesn't mean autism; most experiences have more than one possible explanation.</p></article>
      <article><span>04</span><h2>How content is created right now</h2><p>This preview combines plain-language writing, cited research, practical tools, and illustrative stories. It <strong>hasn't yet had independent clinical, academic, accessibility, or autistic-advisory review</strong>, and no partnership or endorsement is implied.</p></article>
      <article><span>05</span><h2>How research summaries work</h2><p>Summaries separate what was studied, what was found, and what wasn't proved. No single study applies to everyone, and incomplete references are labeled as such rather than filled in.</p><button class="text-action" data-route="research">Open the research library →</button></article>
      <article><span>06</span><h2>How saving works</h2><p>Luneura saves to this browser's local storage only; nothing is sent to a server automatically. The one optional exception is Luna, which sends your conversation to an outside service only after you agree (see item 10). Anyone sharing this browser profile could open it, clearing your browser erases it, and it won't follow you to another device.</p><button class="text-action" data-route="profile">Manage local data →</button></article>
      <article><span>07</span><h2>Shared or managed devices</h2><p>A shared family, school, work, or library computer may not be private. Journal offers a session-only option before your first save, writing that disappears when the tab closes.</p></article>
      <article><span>08</span><h2>Urgent or clinical help</h2><p>Luneura can't monitor safety or respond in an emergency; contact local emergency or crisis support if someone may be in danger. Diagnosis, medication, and medical symptoms are questions for a qualified professional.</p></article>
      <article><span>09</span><h2>Review and corrections</h2><p>This version is honest about its limits, but a formal editorial owner, review schedule, correction process, and compensated autistic advisory review still need to be set up before it can be broadly recommended.</p><p class="trust-reviewed">Site content last updated November 2026. Not independently reviewed.</p></article>
      <article><span>10</span><h2>Luna, the optional voice and text guide</h2><p>Luna is an AI guide you can talk or type with. She runs on an outside service, ElevenLabs, and only starts after you say yes: nothing is sent until then, and what you say or type while you talk with her is processed by that service and the AI providers it uses. She is not a person, a doctor, or a therapist, cannot diagnose, and is not crisis care. Please don't share last names, addresses, school names, or medical details with her. The rest of Luneura works fully without Luna.</p><button class="text-action" data-route="guide">Open the simple, rule-based Guide instead →</button></article>
      <article><span>11</span><h2>Images and stories</h2><p>The illustrations and Luna's avatar were made with AI image tools. They are not photographs or portraits of real people. The stories were written by the Luneura team as composites of common experiences, and are not real people's accounts.</p></article>
            <article><span>12</span><h2>Who makes Luneura</h2><p>Luneura is made by a team led by Principal Investigator Sahar Jahanikia. For feedback or corrections, email anyone below.</p><ul class="team-list"><li><strong>Sahar Jahanikia</strong><span>Principal Investigator</span><span><a href="mailto:sahar.jahanikia@asdrp.org">sahar.jahanikia@asdrp.org</a></span></li><li><strong>Sadhana Arivoli</strong><span>Site design and development</span><span><a href="mailto:sadhana.arivoli@gmail.com">sadhana.arivoli@gmail.com</a></span></li><li><strong>Pratiksha Saravanan</strong><span>[role]</span><span>[email]</span></li><li><strong>Tarini Kovelamudi</strong><span>[role]</span><span>[email]</span></li><li><strong>Allison Mathias</strong><span>[role]</span><span>[email]</span></li><li><strong>Anya Jain</strong><span>[role]</span><span>[email]</span></li><li><strong>Isha Singh</strong><span>[role]</span><span>[email]</span></li><li><strong>Khushi Chhajer</strong><span>[role]</span><span>[email]</span></li></ul></article>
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
    kept.forEach(item => lines.push(`- ${item.title}: ${item.text}${item.note ? `, ${item.note}` : ""}`));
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
    `<div class="book-spread book-calendar-spread"><aside><div class="planner-washi" aria-hidden="true"></div><span>${monthName.toUpperCase()}</span><h2>Notes & little plans</h2><div class="book-note-list">${monthDays.length?monthDays.slice(0,5).map(([key,notes],index)=>`<button data-profile-plan-day="${key}" class="sticky-${notes[0]?.color||["sunshine","mint","blush"][index%3]}"><b>${new Date(`${key}T12:00:00`).getDate()}</b><span>${notes.map(noteText).join(", ")}</span></button>`).join(""):`<p>Add sticky notes, plans, or reminders to your month.</p>`}</div><button data-route="plan">Open full planner →</button></aside><div class="book-month"><header><div><small>MONTHLY VIEW</small><strong>${monthName}</strong></div><span>${year}</span></header><div class="book-weekdays">${["SUN","MON","TUE","WED","THU","FRI","SAT"].map(d=>`<b>${d}</b>`).join("")}</div><div class="book-month-grid">${Array.from({length:firstOfMonth.getDay()},()=>`<i></i>`).join("")}${Array.from({length:daysInMonth},(_,i)=>{const d=new Date(year,month,i+1),key=plannerDateKey(d),notes=planDays[key]||[];return `<button data-profile-plan-day="${key}" class="${notes.length?"has-note":""} ${d.toDateString()===today.toDateString()?"is-today":""}"><span>${i+1}</span>${notes.length?`<small class="book-day-note sticky-${notes[0].color||"sunshine"}">${noteText(notes[0]).slice(0,18)}</small>`:""}</button>`;}).join("")}</div><footer><span>choose any day to open it</span><button data-route="plan">＋ add a sticky</button></footer></div></div>`,
    `<div class="book-spread book-flashcard-spread"><section><span>COMMUNICATION DECK</span><h2>Words I can reach for</h2><p>Cards you made or used are gathered here, so useful words do not disappear when you need them.</p><button data-route="communicate">Open flashcards →</button></section><div class="book-flashcard-deck">${[...customCards,...usedCards.filter(card=>!customCards.some(custom=>custom.id===card.id))].slice(0,6).map((card,index)=>`<button data-route="communicate" class="${card.custom===false?"was-used":"was-added"}" style="--card-r:${index%2?1.4:-1.4}deg"><span>${card.custom===false?"USED":"MY CARD"}</span><strong>${card.title}</strong><p>${card.text}</p><i>${String(index+1).padStart(2,"0")}</i></button>`).join("")||`<button class="book-empty-flashcard" data-route="communicate"><strong>Make your first card</strong><p>Save words for asking, explaining, pausing, or setting a boundary.</p></button>`}</div></div>`,
    `<div class="book-spread book-kit-spread"><section><span>PACKED WITH CARE</span><h2>My support kit</h2><div>${kit.length?kit.map(id=>{const item=KIT_ITEMS.find(i=>i.id===id);return `<article>${itemIcon(id)}<b>${item?.name||id}</b></article>`;}).join(""):`<button data-route="coping">＋ Pack a support</button>`}</div><button data-route="coping">Change my kit →</button></section><aside><h2>Things I kept</h2>${savedStories.slice(0,2).map(id=>`<p><span>LETTER</span>${STORIES[id]?.title||"Saved story"}</p>`).join("")}${saved.slice(0,2).map(id=>`<p><span>EVIDENCE</span>${RESEARCH_LIBRARY.find(r=>r.id===id)?.title||id}</p>`).join("")}${customCards.slice(0,2).map(card=>`<p><span>FLASHCARD</span>${card.title}</p>`).join("")}${!savedStories.length&&!saved.length&&!customCards.length?`<p class="book-empty-keepsake">Nothing tucked in yet.</p>`:""}</aside></div>`
  ];
  profileBookPage=Math.max(0,Math.min(profileBookPage,bookPages.length-1));
  return `<section class="scene profile-experience" aria-labelledby="profile-h">
    <header class="exp-head">
      <p class="exp-kicker">My Luneura</p>
      <h1 id="profile-h">Your scrapbook, all together</h1>
      <p class="exp-lede">A personal collection of what you've written, planned, packed, and saved, mostly living in this browser profile${journalPrivacyMode()==="session"?"; this journal session is temporary":""}.</p>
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
      <p>Saved Luneura items use this browser's local storage. Nothing is automatically uploaded to a Luneura account or server. Other people using this browser profile may be able to open them. Browsers can erase them when site data is cleared.${journalPrivacyMode()==="session"?" Your current journal session is held only in this open page and disappears on refresh or close.":""}</p>
      <p>A readable summary is also available if you want something to bring to a therapist, doctor, or school. It's a plain reformatting of what you've already saved, never sent anywhere automatically.</p>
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
    `<section class="field-section"><header><span>01</span><div><p>THINGS I NOTICED</p><h2>Patterns worth remembering</h2></div></header><div class="field-pieces">${noticed.length?noticed.map(fieldPiece).join(""):fieldEmpty("assessment","Notice something","Explore experiences without scores or diagnosis.")}</div></section>`,
    `<section class="field-section"><header><span>02</span><div><p>WHAT HELPS</p><h2>Support that has earned a place</h2></div></header><div class="field-pieces">${helps.length?helps.map(fieldPiece).join(""):fieldEmpty("coping","Try a support","Keep what you learn after trying something.")}</div></section>`,
    `<section class="field-section"><header><span>03</span><div><p>WORDS I SAVED</p><h2>Language I can reach for</h2></div></header><div class="field-pieces">${words.length?words.map(fieldPiece).join(""):fieldEmpty("communicate","Make a flashcard","Save language for asking, explaining, pausing, or setting a boundary.")}</div></section>`,
    `<section class="field-section"><header><span>04</span><div><p>THINGS I LEARNED</p><h2>Research, resources & perspectives</h2></div></header><div class="field-pieces">${learned.length?learned.map(fieldPiece).join(""):fieldEmpty("research","Keep something useful","Saved evidence, outside resources, and editorial stories gather here.")}</div></section>`,
    `<section class="field-section"><header><span>05</span><div><p>WHAT I’M TRYING</p><h2>One next step, with room to change</h2></div></header>${nextStep?`<article class="next-step-slip"><span>MY CURRENT FOCUS</span><p>${escapeHTML(nextStep)}</p><button data-route="plan">Open planner →</button></article>`:fieldEmpty("plan","Choose one next step","A plan can be changed, moved, or removed.")}<div class="journal-keeps"><h3>Journal keepsakes</h3><p>These are separate notes you explicitly chose to keep, not your Journal entries.</p><div class="field-pieces">${journalKeeps.length?journalKeeps.map(fieldPiece).join(""):fieldEmpty("journal","Write a separate keepsake","Your full private Journal is never added automatically.")}</div></div></section>`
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
    `<section class="sb-page sb-noticed-page"><header><span>THINGS I’VE NOTICED</span><h2>About me, in my own words</h2><button data-route="assessment">See what else feels familiar →</button></header><p class="sb-page-intro">Only observations you explicitly keep appear here. They are not scores, diagnoses, or Luneura’s interpretation.</p><div class="field-pieces">${noticed.length?noticed.slice(0,20).map(fieldPiece).join(""):fieldEmpty("assessment","Nothing to prove or complete","Keep an observation only when it feels useful to you.")}</div></section>`,
    `<section class="sb-page sb-share-page"><header><span>SHARE / PREPARE</span><h2>What I want someone to know</h2></header><p class="sb-page-intro">Create this from your book. Nothing is selected by default, and this is your description, not a clinical document.</p><div class="share-builder"><div>${all.length?all.map(x=>`<label><input type="checkbox" data-share-item="${x.id}" ${selected.includes(x.id)?"checked":""}><span><b>${escapeHTML(x.title)}</b><small>${escapeHTML(x.source||x.type)}</small></span></label>`).join(""):`<p>Keep something first, then return here.</p>`}</div><article class="share-preview"><span>SELECTED BY ME</span>${selectedItems.length?selectedItems.map(x=>`<section><h3>${escapeHTML(x.title)}</h3><p>${escapeHTML(x.text)}</p>${x.note?`<small>${escapeHTML(x.note)}</small>`:""}</section>`).join(""):`<p>Your chosen items will appear here.</p>`}<footer>Shared intentionally · ${new Date().toLocaleDateString()}</footer></article></div><div class="share-actions"><button data-action="copy-share" ${selectedItems.length?"":"disabled"}>Copy selected view</button><button data-action="download-share" ${selectedItems.length?"":"disabled"}>Download selected view</button></div></section>`
  ];
  if(profileBookPage===null||profileBookPage===undefined)profileBookPage=Number(settings.lastPage)||0;
  profileBookPage=Math.max(0,Math.min(profileBookPage,pages.length-1));
  const labels=["Cover","Planner","Journal","Supports","Flashcards","Saved","Noticed","Share"];
  const filledPages=[["Planner",Boolean(now)||Object.values(notes).some(list=>list.length)],["Journal",entries.length>0],["Supports",kit.length>0||helps.length>0],["Flashcards",deck.length>0],["Saved",saved.length>0],["Noticed",noticed.length>0]];
  const filledCount=filledPages.filter(([,filled])=>filled).length;
  pages[0]=pages[0].replace("<button class=\"sb-open-book\"",`<div class="sb-cover-progress"><span aria-hidden="true">${filledPages.map(([label,filled])=>`<i class="${filled?"is-filled":""}" title="${label}"></i>`).join("")}</span><small>${filledCount?`${filledCount} of ${filledPages.length} pages have something in them`:"Every page starts empty. Nothing here is required."}</small></div><button class=\"sb-open-book\"`);
  const printPages=pages.map((p,i)=>`<section><header>${escapeHTML(settings.title)} · ${labels[i]}</header>${p}<footer>Private personal book · full Journal text excluded · ${new Date().toLocaleDateString()}</footer></section>`).join("");
  return `<section class="scene scrapbook-experience" aria-labelledby="profile-h"><header class="exp-head"><p class="exp-kicker">My Luneura</p><h1 id="profile-h">Your book inside Luneura</h1><p class="exp-lede">A private planner, Journal doorway, support collection, flashcard deck, and scrapbook of things you chose to keep.</p></header><details class="sb-customizer"><summary>Customize my book</summary><div class="sb-custom-grid"><label>Title<input data-scrapbook-text="title" maxlength="54" value="${escapeHTML(settings.title)}"></label><label>Subtitle<input data-scrapbook-text="subtitle" maxlength="90" value="${escapeHTML(settings.subtitle)}"></label><label>Cover<select data-scrapbook-set="cover">${[["linen","Linen"],["cloth","Cloth"],["paper","Paper"],["minimal","Minimal"],["dark","Dark notebook"],["warm","Warm journal"]].map(([v,l])=>bookOption(settings,"cover",v,l)).join("")}</select></label><label>Accent<select data-scrapbook-set="accent">${[["terracotta","Terracotta"],["seaglass","Sea glass"],["coral","Muted coral"],["green","Quiet green"],["ochre","Warm ochre"],["blue","Dusty blue"],["plum","Plum"],["ink","Ink"]].map(([v,l])=>bookOption(settings,"accent",v,l)).join("")}</select></label><label>Paper<select data-scrapbook-set="paper">${[["warm","Warm plain"],["plain","Plain"],["lined","Lined"],["dots","Dot grid"],["grid","Subtle grid"],["cool","Cool paper"]].map(([v,l])=>bookOption(settings,"paper",v,l)).join("")}</select></label><label>Typography<select data-scrapbook-set="type">${[["editorial","Editorial"],["classic","Classic"],["soft","Soft"],["hand-accent","Handwritten accent"]].map(([v,l])=>bookOption(settings,"type",v,l)).join("")}</select></label><label>Tabs<select data-scrapbook-set="tabs">${[["paper","Paper tabs"],["minimal","Minimal tabs"],["index","Index tabs"]].map(([v,l])=>bookOption(settings,"tabs",v,l)).join("")}</select></label><label>Tape<select data-scrapbook-set="tape">${[["linen","Linen"],["paper","Paper"],["none","None"]].map(([v,l])=>bookOption(settings,"tape",v,l)).join("")}</select></label><label>Bookmark<select data-scrapbook-set="bookmark">${[["coral","Coral"],["sage","Sage"],["ochre","Ochre"],["ink","Ink"],["none","None"]].map(([v,l])=>bookOption(settings,"bookmark",v,l)).join("")}</select></label><label>Open first<select data-scrapbook-set="startPage">${labels.slice(1).map((l,i)=>bookOption(settings,"startPage",i+1,l)).join("")}</select></label></div><button data-reset-scrapbook-appearance>Reset appearance only</button><p>Accessibility preferences stay separate and always take priority for readability.</p></details><div class="personal-scrapbook cover-${settings.cover} accent-${settings.accent} paper-${settings.paper} type-${settings.type} tabs-${settings.tabs} tape-${settings.tape} bookmark-${settings.bookmark}"><nav class="sb-tabs" aria-label="My Luneura sections">${labels.map((l,i)=>`<button class="${filledPages.some(([label,filled])=>filled&&label===l)?"has-content":""}" data-profile-page="${i}" aria-current="${i===profileBookPage?"page":"false"}">${l}</button>`).join("")}</nav><span class="sb-bookmark" aria-hidden="true"></span><div class="sb-binding" aria-hidden="true">${Array.from({length:9},()=>"<i></i>").join("")}</div><main class="sb-paper">${pages[profileBookPage]}</main><div class="fieldbook-print" aria-hidden="true">${printPages}</div><nav class="sb-page-nav"><button data-profile-book="prev" ${profileBookPage===0?"disabled":""}>← Previous</button><span>${labels[profileBookPage]} · ${profileBookPage+1} of ${pages.length}</span><button data-profile-book="next" ${profileBookPage===pages.length-1?"disabled":""}>Next →</button></nav></div><div class="sb-export-row"><button data-route="scrapbook3d">View my book in 3D</button><button data-action="print-scrapbook">Print / save my book as PDF</button><details class="local-data-manager"><summary>Privacy & local data</summary><div class="local-data-body"><p>Content and appearance stay in this browser profile. Other people using it may be able to open them. Full Journal text is excluded from scrapbook pages and selected-share export.</p><button data-action="export-data">Download raw local data</button><button class="danger" data-action="clear-all-data">Clear all local data</button></div></details></div><button class="return-home" data-route="home">Return home</button></section>`;
}

// ---- shared shell for lighter-touch routes ----------------------------------------
const SITE_CONTENT_UPDATED = "November 2026";
const CREDIT_PLACES = new Set(["parents","teachers","clinicians","understand","coping","stories","research","resources","schoolguide","books"]);
function pageCredit(place) {
  if (!CREDIT_PLACES.has(place)) return "";
  const sources = place === "research" ? "Every summary names the study it comes from." : place === "resources" ? "These are independent organizations, and we do not run them." : "Sources: see the research library.";
  return `<p class="page-credit">Written by the Luneura team. Not yet independently reviewed. Site content last updated ${SITE_CONTENT_UPDATED}. ${sources} <button class="text-action" data-route="trust">How this is made</button></p>`;
}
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
  { title: "Journal", route: "journal", body: "Write privately, whenever you want. Entries stay on this device. Nothing is shared automatically." },
  { title: "Support kit", route: "coping", body: "Try different supports, record what actually helped, and build a kit that's genuinely yours." },
  { title: "Communicate", route: "communicate", body: "Prepare words in advance for moments that are hard to explain in the moment." },
  { title: "Calm reset", route: "reset", body: "A guided way to step back when things feel like a lot. Nothing is forced, and you can stop anytime." },
  { title: "Soundscapes", route: "soundscapes", body: "Optional Spotify playlists for studying, resting, or changing the feel of a room. Keep only what works for you." },
  { title: "Plan", route: "plan", body: "Sort what's actually happening into Now, Later, and Not Today, not an overwhelming to-do list." },
  { title: "Understand", route: "understand", body: "Plain-language explanations of common autistic experiences, without labels or checklists." },
  { title: "Evidence", route: "research", body: "Real, cited research on autism, what's known, what isn't, and where it came from." },
  { title: "What feels familiar", route: "assessment", body: "A short, age-aware check-in with plain-language results, never a diagnosis." },
  { title: "Stories", route: "stories", body: "First-person perspectives from other autistic people, clearly labeled as editorial, not case studies." },
  { title: "Resources", route: "resources", body: "A hand-picked list of outside organizations and support, including where to go for urgent help." },
  { title: "Parents & supporters", route: "parents", body: "Guidance for the people around you, observing and asking, rather than assuming." },
  { title: "My Luneura", route: "profile", body: "Everything you choose to keep, journal pages, kit items, plans, lives together in your own private scrapbook." },
  { title: "Trust", route: "trust", body: "How Luneura works: what's local, what's cited, what's not medical advice, and what to do in a crisis." },
  { title: "That's everything", body: "Explore in any order. Nothing here needs to be finished, and nothing is required." },
];
let homeTourOpen = false;
let homeTourStep = 0;
let homeNeedOpen = null;
let homeTryItem = null;
let homeQuiz = null;
const HOME_TRY_ITEMS = [["headphones","Headphones"],["earplugs","Earplugs"],["stim","Fidget item"],["sunglasses","Sunglasses"]];
const HOME_PLAN_DAYS = [["Monday","M","Library after school, then a quiet dinner."],["Tuesday","T","Quiet morning, appointment at 2, recovery time afterward."],["Wednesday","W","Group project: ask for the plan in writing."],["Thursday","T","Nothing scheduled. This is a rest day."],["Friday","F","One errand, then home."]];
const HOME_JOURNAL_SAMPLES = [
  { id: "a", text: "Loud hallway before first period. Put my headphones on and it actually helped." },
  { id: "b", text: "Everything is noisy and my head feels full. Headphones again." },
  { id: "c", text: "Quiet lunch. Tired but better after the noisy morning." },
];
const HOME_BOOK_LOOKS = [["linen","terracotta","Linen cover, terracotta","#b4543d"],["cloth","seaglass","Cloth cover, sea glass","#4f7f78"],["paper","plum","Paper cover, plum","#76566c"],["warm","ochre","Warm cover, ochre","#a8792c"],["minimal","ink","Minimal cover, ink","#304f55"],["dark","blue","Dark notebook, dusty blue","#5e768b"]];
const HOME_BREATH_STEPS = [["Breathe in","in"],["Hold","hold-full"],["Breathe out","out"],["Hold","hold-empty"]];
let homePlanDay = 1;
let homeJournalDraft = "";
let homeLookDraft = null;
let homeBreathTimer = null;
function homeJournalWordsInner(draft) {
  const words = journalWordCounts([...HOME_JOURNAL_SAMPLES, { id: "you", text: draft || "" }]);
  if (!words.length) return `<span class="hm-words-empty">Nothing has repeated yet. That’s normal.</span>`;
  const max = words[0].count, min = words[words.length - 1].count;
  return words.map((w, i) => { const t = max === min ? 1 : (w.count - min) / (max - min); return `<span class="journal-word" style="--jw-size:${Math.round(13 + t * 9)}px;--jw-opacity:${(0.6 + t * 0.4).toFixed(2)};--jw-rot:${(i % 2 ? 1 : -1) * (i % 3)}deg">${w.word}</span>`; }).join("");
}
function stopHomeBreath(){
  clearTimeout(homeBreathTimer);homeBreathTimer=null;
  const orb=document.querySelector(".hm-breath-orb");
  if(orb){orb.dataset.phase="idle";orb.setAttribute("aria-pressed","false");orb.setAttribute("aria-label","Start a breathing visual");const label=orb.querySelector("[data-breath-label]");if(label)label.textContent="Tap to begin";}
}
function runHomeBreath(step=0,cycles=0){
  const orb=document.querySelector(".hm-breath-orb");
  if(!orb){homeBreathTimer=null;return;}
  const label=orb.querySelector("[data-breath-label]");
  if(step===0&&cycles>=2){stopHomeBreath();if(label)label.textContent="Done. Tap to go again";live.textContent="Breathing visual finished";return;}
  const [text,phase]=HOME_BREATH_STEPS[step];
  orb.dataset.phase=phase;if(label)label.textContent=text;
  homeBreathTimer=setTimeout(()=>runHomeBreath((step+1)%4,step===3?cycles+1:cycles),4000);
}
function linkHomeHub(index){
  const groups=[main.querySelectorAll(".home-book-tab"),main.querySelectorAll(".home-book-previews>.hm-peek-card"),main.querySelectorAll(".home-book-connectors path")];
  groups.forEach(list=>list.forEach((el,i)=>el.classList.toggle("is-linked",i===index)));
}
function refreshHome(focusSelector){
  stopHomeBreath();
  main.innerHTML=home();
  requestAnimationFrame(enhanceHomeConnectors);
  if(focusSelector)main.querySelector(focusSelector)?.focus({preventScroll:true});
}
function homeQuizMarkup(){
  const flows=globalThis.LuneuraHomeFlows;
  if(!flows||!homeQuiz)return "";
  const back=`<button class="home-need-back" data-home-quiz="exit">← All starting points</button>`;
  if(homeQuiz.step>=flows.quiz.length){
    const result=flows.recommend(homeQuiz.answers);
    const action=(item,index,primary)=>`<button class="${primary?"is-primary":""}" data-route="${item.route}"><span>${String(index).padStart(2,"0")}</span><strong>${item.label}</strong><small>${item.detail}</small><b aria-hidden="true">→</b></button>`;
    return `<div class="home-need-panel home-quiz" aria-live="polite">${back}<p class="home-quiz-step">A place to begin</p><h3 tabindex="-1" id="home-quiz-title">${result.primary.label}</h3><p>${result.why}</p><div class="home-need-actions">${action(result.primary,1,true)}${result.secondary?action(result.secondary,2,false):""}</div><p class="home-quiz-note">This is a suggestion, not an assessment. Nothing you picked was saved.</p><button class="text-action" data-home-quiz="restart">Start over</button></div>`;
  }
  const question=flows.quiz[homeQuiz.step];
  return `<div class="home-need-panel home-quiz" aria-live="polite">${back}<p class="home-quiz-step">Question ${homeQuiz.step+1} of ${flows.quiz.length} · optional</p><h3 tabindex="-1" id="home-quiz-title">${question.question}</h3><div class="home-quiz-options">${question.options.map(option=>`<button data-home-quiz-answer="${option.id}">${option.label}</button>`).join("")}</div><div class="home-quiz-nav"><button class="text-action" data-home-quiz="skip">Skip this question</button>${homeQuiz.step>0?`<button class="text-action" data-home-quiz="back">← Back</button>`:""}</div></div>`;
}
function homeStoryMarkup(){
  const story=STORIES[new Date().getDate()%STORIES.length],index=STORIES.indexOf(story),readTime=(story.by.split("·")[1]||"").trim();
  return `<aside class="home-story" aria-labelledby="home-story-quote"><div class="home-story-meta"><p class="exp-kicker">Someone else’s words</p><span>Editorial composite story${readTime?` · ${escapeHTML(readTime)}`:""} · about ${escapeHTML(story.tag)}</span></div><blockquote id="home-story-quote">“${escapeHTML(story.quote)}”</blockquote><div class="home-story-actions"><button class="home-story-open" data-home-story="${index}">Read this letter →</button><button class="text-action" data-route="stories">More letters</button></div></aside>`;
}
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
    : { example: true, text: "Loud hallway before first period. Put my headphones on and it actually helped.", meta: "Example entry, yours will look like this" };
  const kitNames = kit.map(id => KIT_ITEMS.find(i => i.id === id)?.name).filter(Boolean);
  const kitPeek = kitNames.length
    ? { example: false, items: kitNames.slice(0, 3), meta: `${kitNames.length} kept in your kit` }
    : { example: true, items: ["Noise-reducing headphones", "A scripted exit line", "Something to fidget with"], meta: "Example kit, build your own" };
  const plannerPeek = planText
    ? { example: false, text: planText, meta: "Your current plan · saved in this browser" }
    : { example: true, text: "Tuesday: quiet morning, appointment at 2, recovery time afterward.", meta: "Example planner, yours will appear here" };
  const activeNeed = homeFlows?.panel(homeNeedOpen);
  const triedItem = KIT_ITEMS.find(item => item.id === homeTryItem);
  const tryKitCard = `<div class="hm-peek-card hm-peek-kit hm-try-card">
            <div class="hm-peek-head"><h3>Support kit</h3><span class="hm-peek-tag">Try it · nothing saved</span></div>
            <p class="hm-try-hint">Tap a support to tuck it in.</p>
            <div class="hm-try-chips">${HOME_TRY_ITEMS.map(([id, label]) => `<button class="hm-try-chip ${homeTryItem === id ? "is-in" : ""}" data-home-try="${id}" aria-pressed="${homeTryItem === id}">${homeTryItem === id ? "✓ " : ""}${label}</button>`).join("")}</div>
            <div class="hm-try-result" aria-live="polite">${triedItem ? `<p><b>${escapeHTML(triedItem.name)}</b> might help when: ${escapeHTML(triedItem.when)}</p><button class="hm-try-link" data-route="coping">See the evidence and build my kit →</button>` : `<p class="hm-try-empty">Each one comes with what it is, when it helps, and when it might not.</p>`}</div>
          </div>`;
  const lookNow = homeLookDraft || { cover: bookSettings.cover, accent: bookSettings.accent };
  const lookChanged = Boolean(homeLookDraft) && (homeLookDraft.cover !== bookSettings.cover || homeLookDraft.accent !== bookSettings.accent);
  const stackCount = Math.min(8, entries.length + kit.length + (planText ? 1 : 0) + readJSON("luneura-v4-custom-flashcards", []).length + personalKnowledge().length);
  const planDay = HOME_PLAN_DAYS[homePlanDay] || HOME_PLAN_DAYS[1];
  const planTryCard = `<div class="hm-peek-card hm-peek-plan hm-try-card">
            <div class="hm-peek-head"><h3>Planner</h3><span class="hm-peek-tag">Try it · nothing saved</span></div>
            <div class="hm-day-row" role="group" aria-label="Pick a day to see its note">${HOME_PLAN_DAYS.map(([name, letter], i) => `<button class="hm-day ${i === homePlanDay ? "is-on" : ""}" data-home-plan-day="${i}" aria-pressed="${i === homePlanDay}" aria-label="${name}"><b>${letter}</b><i></i></button>`).join("")}</div>
            <p class="hm-sticky" aria-live="polite"><b>${planDay[0]}:</b> ${escapeHTML(planDay[2])}</p>
            <button class="hm-try-link" data-route="plan">Open the planner →</button>
          </div>`;
  const journalTryCard = `<div class="hm-peek-card hm-peek-journal hm-try-card">
            <div class="hm-peek-head"><h3>Journal</h3><span class="hm-peek-tag">Try it · nothing saved</span></div>
            <label class="hm-journal-try"><span>Add a line to three example entries and watch the words update.</span><textarea data-home-journal-demo maxlength="140" rows="2" placeholder="Start anywhere. Fragments count.">${escapeHTML(homeJournalDraft)}</textarea></label>
            <div class="hm-words" role="group" aria-label="Words that come up often in the examples">${homeJournalWordsInner(homeJournalDraft)}</div>
            <small>Words that repeat · not an interpretation</small>
            <button class="hm-try-link" data-route="journal">Open a private Journal →</button>
          </div>`;
  let lastRoute = "";
  try { lastRoute = localStorage.getItem("luneura-v4-last-space") || ""; } catch {}
  const routeLabels = { journal:"Journal", coping:"Support kit", communicate:"Communication", plan:"Plan", assessment:"What feels familiar", understand:"Explore", research:"Evidence", reset:"Calm reset", soundscapes:"Soundscapes", stories:"Stories", resources:"Resources", parents:"Parents & supporters" };
  const hasPersonalData = entries.length > 0 || kit.length > 0 || Boolean(planText);

  return `<section class="scene home-experience" aria-labelledby="home-h">
    <div class="home-canvas">
      <div class="home-intro">
        <p class="exp-kicker">Private support for autistic girls and women</p>
        <h1 id="home-h" tabindex="-1"><span>Understand yourself.</span><br>Find what helps.</h1>
        <p class="home-lede"><strong>Luneura is a private self-support website.</strong> Use its interactive tools to notice your patterns, cope with overwhelm, prepare what to say, and organize everyday life.</p>
        <div class="home-hero-actions">
          <button class="home-watch-intro" id="watch-intro-video" aria-haspopup="dialog"><span class="home-watch-intro-icon" aria-hidden="true">▶</span> Watch a 90-second intro</button>
          <button class="home-manage-cta" data-route="assessment">Start a check-in <span aria-hidden="true">→</span></button>
        </div>
        <div class="home-purpose"><span>No account needed</span><span>Saved on this device</span><span>Delete anytime</span></div>
      </div>

      <section class="home-scrapbook-hub" aria-labelledby="home-book-title">
        <div class="home-book-wrap">
          <button class="home-book cover-${lookNow.cover} accent-${lookNow.accent} paper-${bookSettings.paper} type-${bookSettings.type} tape-${bookSettings.tape} bookmark-${bookSettings.bookmark}" data-route="profile" style="--stack:${stackCount}" aria-label="Open My Luneura scrapbook">
            <span class="home-book-rings" aria-hidden="true"></span>
            <span class="home-book-tape" aria-hidden="true"></span><span class="home-book-bookmark" aria-hidden="true"></span>
            <span class="home-book-title" id="home-book-title">${escapeHTML(bookSettings.title)}</span>
            <strong>${escapeHTML(bookSettings.subtitle)}</strong>
            <small>${entries.length} journal ${entries.length===1?"entry":"entries"} · ${kit.length} kit ${kit.length===1?"item":"items"}${planText?" · plan started":""}</small>
            ${[["Planner",Boolean(planText)||Object.values(plannerNotes()).some(list=>list.length),1],["Supports",kit.length>0,3],["Journal",entries.length>0,2],["More",false,0]].map(([label,filled,page],i)=>`<i class="home-book-tab ${filled?"is-filled":""}" data-book-page="${page}" style="--tab-i:${i}">${label}</i>`).join("")}
          </button>
          <button class="home-open-book" data-route="profile">Open My Luneura →</button>
        </div>
        <svg class="home-book-connectors" aria-hidden="true"></svg>
        <div class="home-book-previews" aria-label="A preview of what your scrapbook can contain">
          ${plannerPeek.example ? planTryCard : `<button class="hm-peek-card hm-peek-plan" data-route="plan">
            <div class="hm-peek-head"><h3>Planner</h3>${plannerPeek.example ? `<span class="hm-peek-tag">Example preview</span>` : `<span class="hm-peek-tag is-yours">Your saved data</span>`}</div>
            <div class="hm-mini-calendar" aria-hidden="true"><b>M</b><b>T</b><b>W</b><b>T</b><b>F</b><i></i><i></i><i class="has-note"></i><i></i><i></i></div>
            <p>${escapeHTML(plannerPeek.text.slice(0, 92))}${plannerPeek.text.length>92?"…":""}</p>
            <small>${plannerPeek.meta}</small>
          </button>`}
          ${kitPeek.example ? tryKitCard : `<button class="hm-peek-card hm-peek-kit" data-route="coping">
            <div class="hm-peek-head"><h3>Support kit</h3><span class="hm-peek-tag is-yours">Your saved data</span></div>
            <ul>${kitPeek.items.map(name => `<li>${escapeHTML(name)}</li>`).join("")}</ul>
            <small>${kitPeek.meta}</small>
          </button>`}
          ${journalPeek.example ? journalTryCard : `<button class="hm-peek-card hm-peek-journal" data-route="journal">
            <div class="hm-peek-head"><h3>Journal</h3>${journalPeek.example ? `<span class="hm-peek-tag">Example preview</span>` : `<span class="hm-peek-tag is-yours">Your saved data</span>`}</div>
            <p>${escapeHTML(journalPeek.text.slice(0, 100))}${journalPeek.text.length > 100 ? "…" : ""}</p>
            <small>${journalPeek.meta}</small>
          </button>`}
        </div>
      </section>

      <section class="home-need-first" aria-labelledby="home-need-title">
        <header>
          <div><p class="exp-kicker">Start with what you need</p><h2 id="home-need-title">What would help right now?</h2></div>
          <span>Pick one. You do not need to use everything.</span>
        </header>
        ${homeQuiz ? homeQuizMarkup() : activeNeed ? `<div class="home-need-panel" aria-live="polite">
          <button class="home-need-back" data-home-need-back>← All starting points</button>
          <h3 tabindex="-1" id="home-need-panel-title">${activeNeed.title}</h3>
          <p>${activeNeed.note}</p>
          <div class="home-need-actions">${activeNeed.actions.map((action, index) => `<button class="${action.primary ? "is-primary" : ""}" ${action.route ? `data-route="${action.route}"` : "data-home-explore"}${action.seedMessage ? ` data-seed-message="${escapeHTML(action.seedMessage)}"` : ""}>
            <span>${String(index + 1).padStart(2,"0")}</span><strong>${action.label}</strong>${action.detail ? `<small>${action.detail}</small>` : ""}${action.development ? `<em>In development</em>` : ""}<b aria-hidden="true">→</b>
          </button>`).join("")}</div>
        </div>` : `<div class="home-need-choices">${(homeFlows?.choices || []).map((choice, index) => `<button data-home-need="${choice.id}"><span>${String(index + 1).padStart(2,"0")}</span><strong>${choice.label}</strong><small>${choice.note}</small><b aria-hidden="true">→</b></button>`).join("")}</div><button class="home-quiz-link" data-home-quiz="start"><strong>Not sure where to start?</strong><span>Answer 3 short questions · optional · nothing is saved</span><b aria-hidden="true">→</b></button>`}
      </section>

      <section class="home-audiences" aria-labelledby="home-aud-h">
        <h2 id="home-aud-h">Supporting someone else?</h2>
        <p>Luneura is built for autistic girls and women. These pages are for the people around them.</p>
        <div>
          <button data-route="parents"><strong>Parents &amp; supporters</strong><small>Listening, planning together, and school supports.</small></button>
          <button data-route="teachers"><strong>Teachers &amp; schools</strong><small>Practical classroom starting points.</small></button>
          <button data-route="clinicians"><strong>Clinicians &amp; professionals</strong><small>What it is, what it is not, and how it is reviewed.</small></button>
        </div>
      </section>

      ${homeStoryMarkup()}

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

// ---- School support guide (IEPs & 504 Plans) --------------------------------
function teachers() {
  const sections = [
    ["She may be coping better than she looks", "Many autistic girls hide how hard the day is (masking), then fall apart at home.", ["Do not read a quiet, compliant student as fine.", "Check in privately, not in front of the class.", "Expect tiredness at the end of the day, and go easy on late work and homework."]],
    ["Make the day predictable", "Uncertainty uses up energy.", ["Post the schedule and say when it changes, ideally the day before.", "Give instructions in writing as well as out loud.", "Say what finishing looks like: how much, and how long."]],
    ["Cut down the sensory load", "Noise, light, smells and crowds can make it hard to think.", ["Let her choose where to sit, away from the buzzing light or the door.", "Allow headphones or a cap.", "Offer a quiet place to reset that she can use without explaining why."]],
    ["Make it easier to answer", "Speaking can get hard when she is stressed.", ["Allow typing or writing instead of speaking.", "Ask one question at a time and wait.", "Do not require eye contact."]],
    ["Group work and social time", "Unstructured time is often the hardest part of school.", ["Give group work clear roles.", "Let her opt out of unstructured time, such as having lunch somewhere quiet.", "Never take away breaks as a punishment."]],
    ["Work with her and her family", "What helps differs from one student to the next.", ["Ask her what helps, and let her decide what is shared.", "Ask the family what works at home.", "Written supports (IEP or 504 plan) are covered in the school support guide."]]
  ];
  return experienceShell("teachers", "teachers-h", "For teachers & schools", "Supporting an autistic girl in your classroom", "Practical starting points. Ask the student first.", `
    <p class="audience-draft"><strong>Draft.</strong> This page has not yet been reviewed by autistic educators or clinicians. Treat it as a starting point and check it with the student.</p>
    <div class="audience-sections">${sections.map(([h, note, items]) => `<section><h2>${h}</h2><p>${note}</p><ul>${items.map(i => `<li>${i}</li>`).join("")}</ul></section>`).join("")}</div>
    <div class="audience-actions"><button data-route="schoolguide">School support guide (IEPs and 504 plans)</button><button data-route="parents">For parents &amp; supporters</button><button data-route="trust">How Luneura works</button></div>
  `, "teachers");
}

function clinicians() {
  const sections = [
    ["What Luneura is", "A private self-support website for autistic girls and women.", ["Tools for noticing patterns, planning, journaling and preparing what to say.", "No account. Everything is saved in the person's own browser.", "Nothing is sent anywhere unless she chooses to talk to the optional voice and text guide, Luna, which runs on an outside service."]],
    ["What it is not", "It does not assess, diagnose or treat.", ["The check-in is a reflection tool with plain-language results. It has no scores for clinical use and has not been validated.", "It cannot monitor safety or respond to a crisis.", "It does not replace an assessment or ongoing care."]],
    ["How a client might use it with you", "She decides what to bring.", ["My Luneura lets her pick exactly what to share. Nothing is selected by default.", "Her private journal is never included automatically.", "You will not see anything unless she shows you."]],
    ["Evidence", "The research library summarises published studies.", ["Each summary says what was studied, what was found, and what was not shown.", "References that could not be confirmed are labeled as incomplete.", "It is a plain-language summary, not a systematic review."]],
    ["Review status", "Be aware of what has not been done yet.", ["Content has not had independent clinical, academic or accessibility review, and has not had review by compensated autistic advisors.", 'Send feedback to <a href="mailto:sahar.jahanikia@asdrp.org">sahar.jahanikia@asdrp.org</a> or <a href="mailto:sadhana.arivoli@gmail.com">sadhana.arivoli@gmail.com</a>.']]
  ];
  return experienceShell("clinicians", "clinicians-h", "For clinicians & professionals", "What Luneura is and is not", "A short summary for anyone deciding whether to mention it to a client.", `
    <div class="audience-sections">${sections.map(([h, note, items]) => `<section><h2>${h}</h2><p>${note}</p><ul>${items.map(i => `<li>${i}</li>`).join("")}</ul></section>`).join("")}</div>
    <div class="audience-actions"><button data-route="research">Research library</button><button data-route="trust">Trust &amp; privacy</button><button data-route="assessment">Try the check-in</button></div>
  `, "clinicians");
}

const LEGAL_UPDATED = "November 30, 2026";
const LEGAL_CONTACT = `<a href="mailto:sahar.jahanikia@asdrp.org">sahar.jahanikia@asdrp.org</a> or <a href="mailto:sadhana.arivoli@gmail.com">sadhana.arivoli@gmail.com</a>`;
function legalPage(route, id, kicker, title, lede, sections) {
  return experienceShell(route, id, kicker, title, lede, `
    <p class="audience-draft"><strong>Last updated ${LEGAL_UPDATED}.</strong> This page is written in plain language and has not yet been reviewed by a lawyer.</p>
    <div class="audience-sections">${sections.map(([h, paras]) => `<section><h2>${h}</h2>${paras.map(p => `<p>${p}</p>`).join("")}</section>`).join("")}</div>
    <div class="audience-actions"><button data-route="trust">Trust &amp; privacy</button><button data-route="home">Return home</button></div>
  `, route);
}

function privacy() {
  return legalPage("privacy", "privacy-h", "Privacy policy", "What happens to your information", "Short version: Luneura keeps what you write on your own device. It has no accounts, no ads, no cookies and no analytics.", [
    ["Who runs Luneura", ["Luneura is made by a team led by Principal Investigator Sahar Jahanikia (see the Trust page for the team). Questions about privacy: " + LEGAL_CONTACT + "."]],
    ["What we collect", ["We do not collect your name, email, journal entries, check-in answers or anything else you type. There are no accounts. Luneura does not use cookies, advertising, or analytics or tracking tools.", "Like any website, whoever hosts these pages may keep basic server logs, such as your IP address and which pages were requested. We do not use them to identify visitors."]],
    ["What stays on your device", ["Anything you save, such as journal entries, your plan, your support kit, saved items, check-in answers and results, drafts, language and display settings, and how Luna looks, is stored in your browser's local storage on this device. Choosing the session-only Journal option means it is erased when you close the tab.", "It does not follow you to another device. Anyone who can use this browser profile could open it, so use the session-only option on shared computers.", "You control it. In My Luneura you can download your data or clear everything saved on this device. Clearing your browser data also erases it."]],
    ["Luna, the optional voice and text guide", ["Luna is an AI guide that runs on an outside service, ElevenLabs. Nothing is sent to ElevenLabs until you agree and press start. After that, what you say or type is processed, and may be recorded and stored, by ElevenLabs and the AI providers it uses, and your browser contacts ElevenLabs and the services it uses to load Luna. Their handling of that information is covered by their own policies, which we do not control. ElevenLabs' policy: <a href=\"https://elevenlabs.io/privacy-policy\" target=\"_blank\" rel=\"noopener noreferrer\">ElevenLabs privacy policy</a>.", "Please do not share last names, addresses, school names or medical details with Luna. Luna is meant for people 13 and older. If you are under 18, ask a parent or guardian before using her. Everything else on Luneura works without Luna."]],
    ["Children", ["Luneura does not collect information from anyone, including children, because it does not collect information at all. A parent or supporter can use \"Check in together\" to answer about a younger child. The answers stay on that device like everything else.", "Luna is the one exception, and is not meant for children under 13."]],
    ["Links to other sites", ["Luneura links to other websites, such as research papers, Spotify, bookstores and support organizations. Those sites have their own privacy practices. We do not add tracking to these links."]],
    ["Your choices", ["Because we do not hold your information, there is nothing on our side to look up or delete. To remove what is on your device, clear it in My Luneura or clear your browser data. If you used Luna and want to ask ElevenLabs about your conversation, contact them directly."]],
    ["Changes", ["If this changes, we will update the date at the top of this page."]]
  ]);
}

function terms() {
  return legalPage("terms", "terms-h", "Terms of use", "Using Luneura", "Plain-language terms for using this website.", [
    ["What Luneura is", ["Luneura is a self-support and education tool for autistic girls and women, and for the people around them. It is not medical care, therapy, a diagnosis, or crisis support. The check-in is a reflection tool, not a validated screening tool."]],
    ["In an emergency", ["Luneura cannot monitor safety or respond to a crisis. If you or someone else may be in danger, contact your local emergency number or a crisis line. See Get help now."]],
    ["Your responsibility", ["Talk to a qualified professional about diagnosis, medication, and medical or mental health symptoms. Use what you find here as information to think with, not as professional advice. You decide what to try, and what to share with anyone."]],
    ["About the content", ["The writing, research summaries, tools and stories are meant to be accurate and helpful, but they have not yet had independent clinical or academic review, and may contain mistakes. Stories are composites written by the Luneura team. Illustrations and Luna's avatar were made with AI image tools. Research summaries are not a substitute for reading the original studies."]],
    ["Using the site fairly", ["Please do not misuse Luneura, try to break it, or present it as medical advice or as endorsed by anyone it is not endorsed by."]],
    ["Ownership and other people's work", ["Unless a license says otherwise, the Luneura writing, design and illustrations belong to the Luneura team, and you should ask before copying them. Third-party software, including three.js and the ElevenLabs widget, is used under its own open-source license. Other websites and the works they host belong to their owners."]],
    ["No guarantees", ["Luneura is provided as is, without promises that it will always be available, error-free, or right for you. To the extent the law allows, the Luneura team is not responsible for losses that come from using it."]],
    ["Changes and contact", ["We may update these terms and will change the date at the top when we do. Questions: " + LEGAL_CONTACT + "."]]
  ]);
}

function accessibilityStatement() {
  return legalPage("accessibility", "accessibility-h", "Accessibility", "Accessibility on Luneura", "We want Luneura to work for people with different sensory, cognitive, motor and vision needs.", [
    ["Our goal", ["We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.2, level AA. We have not had an independent accessibility audit, so we cannot say we fully meet it."]],
    ["What is built in", ["There is a skip link, every page has a title and main heading, and the site can be used with a keyboard. \"Make this easier\" at the top lets you choose calmer colors, larger text, higher contrast, and reduced motion. The 3D scrapbook and Coping Skills Lab have simpler 2D versions. Nothing plays sound or video on its own. Text can be read aloud, and Luna can be used by typing instead of speaking."]],
    ["Known gaps", ["Page links are buttons, not links, so they cannot be opened in a new tab. Some headings skip a level on the home page. A few tap targets are smaller than 44 pixels. Spanish and French translations are partial. The intro video has a written text version but no caption file yet. We have not yet tested with screen readers or with disabled users, and plan to."]],
    ["Tell us what is hard", ["If something on Luneura is hard to use, or you need information in another form, tell us: " + LEGAL_CONTACT + ". Please say which page and what device or assistive technology you use."]]
  ]);
}

function schoolGuide(){
  const g = window.IEP_GUIDE_DATA;
  if(!g) return `<section class="scene guide-page"><p>This guide isn't available right now.</p><button class="return-home" data-route="parents">Return to Parents & supporters</button></section>`;
  return `<section class="scene guide-page" aria-labelledby="guide-h">
    <button class="text-action guide-back-link" data-route="parents">← Return to Parents & supporters</button>
    <header class="exp-head guide-banner" data-tab="School support guide">
      <p class="exp-kicker">IEPs &amp; 504 Plans</p>
      <h1 id="guide-h">${g.title}</h1>
      <p class="exp-lede">${g.lede}</p>
      <div class="result-card"><p>${g.disclaimer}</p></div>
    </header>

    <section class="guide-section">
      <h2>IEP vs. 504 Plan, at a glance</h2>
      <div class="guide-compare">
        <div class="guide-compare-row guide-compare-head"><span></span><span>IEP</span><span>504 Plan</span></div>
        ${g.comparison.rows.map(([label,iep,plan504])=>`<div class="guide-compare-row"><span>${label}</span><span>${iep}</span><span>${plan504}</span></div>`).join("")}
      </div>
      <p class="guide-note">${g.comparison.note}</p>
    </section>

    <section class="guide-section">
      <h2>How to request one, step by step</h2>
      <div class="guide-steps">
        ${g.steps.map((step,i)=>`<article><span>${String(i+1).padStart(2,"0")}</span><div><b>${step.meta}</b><h3>${step.title}</h3><p>${step.text}</p></div></article>`).join("")}
      </div>
    </section>

    <section class="guide-section">
      <h2>Sample evaluation request letter</h2>
      <p class="guide-note">Edit the bracketed parts, then send it by email (so you have a timestamp) or certified mail.</p>
      <pre class="guide-letter" id="iep-letter-text">${g.letter}</pre>
      <div class="guide-letter-actions"><button class="primary-action" data-action="copy-iep-letter">Copy letter</button></div>
    </section>

    <section class="guide-section">
      <h2>Your rights along the way</h2>
      <ul class="guide-check-list">${g.rights.map(r=>`<li>${r}</li>`).join("")}</ul>
    </section>

    <section class="guide-section">
      <h2>Accommodations and supports often used for autism</h2>
      <p class="guide-note">${g.accommodationsNote}</p>
      <div class="guide-accom-grid">${g.accommodations.map(a=>`<div class="guide-accom-card"><span>${a.cat}</span>${a.items}</div>`).join("")}</div>
    </section>

    <section class="guide-section">
      <h2>Common questions</h2>
      <div class="guide-faq">${g.faq.map(item=>`<div class="guide-faq-item"><h3>${item.q}</h3><p>${item.a}</p></div>`).join("")}</div>
    </section>

    <section class="guide-section">
      <h2>Where to go for more help</h2>
      <div class="guide-resource-list">${g.resources.map(r=>`<div class="guide-resource-item"><strong>${r.title}</strong><span>${r.note}</span></div>`).join("")}</div>
    </section>

    <footer class="guide-footer">${g.footer}</footer>
    <button class="return-home" data-route="parents">Return to Parents & supporters</button>
  </section>`;
}

// ---- Books on autism guide ---------------------------------------------------
let bookFilter = "all";
function booksGuide(){
  const g = window.BOOKS_GUIDE_DATA;
  if(!g) return `<section class="scene guide-page"><p>This guide isn't available right now.</p><button class="return-home" data-route="resources">Return to Resources</button></section>`;
  const visible = g.books.filter(b => bookFilter === "all" || b.cat === bookFilter);
  return `<section class="scene guide-page" aria-labelledby="books-h">
    <button class="text-action guide-back-link" data-route="resources">← Return to Resources</button>
    <header class="exp-head guide-banner" data-tab="Book resources">
      <p class="exp-kicker">Reading guide</p>
      <h1 id="books-h">${g.title}</h1>
      <p class="exp-lede">${g.lede}</p>
      <div class="result-card"><p>${g.disclaimer}</p></div>
    </header>

    <section class="guide-section">
      <h2>Find your starting point</h2>
      <div class="guide-compare guide-compare-2col">
        <div class="guide-compare-row guide-compare-head"><span>If you are</span><span>Start with</span></div>
        ${g.startingPoints.map(([situation,rec])=>`<div class="guide-compare-row"><span>${situation}</span><span>${rec}</span></div>`).join("")}
      </div>
      <p class="guide-note">${g.startingNote}</p>
    </section>

    <section class="guide-section">
      <h2>The shelf</h2>
      <p class="guide-note">Browse by category, or scroll; every title links out to Amazon to buy, borrow via Kindle, or check reviews.</p>
      <div class="guide-chip-row" role="group" aria-label="Filter by category">${g.categories.map(c=>`<button class="guide-chip ${bookFilter===c.id?"is-active":""}" data-book-filter="${c.id}" aria-pressed="${bookFilter===c.id}">${c.label}</button>`).join("")}</div>
      <div class="guide-book-grid">${visible.map(b=>`<a class="guide-book-card" href="${b.url}" target="_blank" rel="noopener noreferrer"><span class="guide-book-cover cover-${b.cat}"><small>${b.tag}</small><strong>${b.title}</strong><em>${b.author}</em></span><span class="guide-book-info"><p>${b.blurb}</p><small>Find on Amazon ↗</small></span></a>`).join("")}</div>
    </section>

    <footer class="guide-footer">${g.footer}</footer>
    <button class="return-home" data-route="home">Return home</button>
  </section>`;
}

// ---- Nav hub pages: a few clear options per category, not a floating menu -----
// One real illustration per hub (unDraw, recolored to the hub's accent), with the
// figure itself drawn using small props (headphones, a kit box, a chat bubble...)
// tied to that hub's sub-pages, baked directly into the saved SVG file.
// Clickable spots on each hub illustration: [route, x, y, w, h] in the SVG's own viewBox units.
const HUB_SPOTS = {
  support:{vb:[853.56,645.78],spots:[["soundscapes",640,395,100,100],["coping",728,580,54,54,"bottom"],["communicate",248,120,74,54],["reset",140,150,225,160,"bottom"]]},
  reflect:{vb:[960,618.36],spots:[["guide",876,108,74,68],["journal",20,0,430,580],["assessment",776,124,190,478,"bottom"]]},
  understand:{vb:[844.16,800],spots:[["understand",118,198,80,80],["research",362,120,60,60],["stories",780,38,60,50]]},
  organize:{vb:[960,531.94],spots:[["resources",832,82,102,106],["parents",844,386,106,78],["plan",160,128,345,290]]},
};
function hubScene(key,options){
  const cfg=HUB_SPOTS[key]; if(!cfg)return "";
  const [vw,vh]=cfg.vb;
  const spots=[...cfg.spots].sort((a,b)=>b[3]*b[4]-a[3]*a[4]).map(([route,x,y,w,h,tag])=>{
    const opt=options.find(o=>o[0]===route); if(!opt)return "";
    const cx=(x+w/2)/vw*100, cy=(y+h/2)/vh*100;
    const side=cx>62?"pop-right":cx<38?"pop-left":"";
    const vert=cy<28?"pop-below":"";
    return `<button type="button" class="hub-spot ${side} ${vert}${tag==="bottom"?" tag-bottom":""}" data-route="${route}" style="left:${x/vw*100}%;top:${y/vh*100}%;width:${w/vw*100}%;height:${h/vh*100}%" aria-label="${opt[1]}: ${opt[2]}"><span class="hub-spot-tag" aria-hidden="true">${opt[1]}</span><span class="hub-spot-pop" role="presentation"><b>${opt[1]}</b><small>${opt[2]}</small><em>Open &rarr;</em></span></button>`;
  }).join("");
  return `<figure class="nav-hub-scene"><div class="nav-hub-scene-frame"><img src="illustrations/${key}.svg?v=11" alt="" />${spots}</div><figcaption>Tap the highlighted items to jump in.</figcaption></figure>`;
}
function navHub(kicker, title, lede, options, sceneKey){
  return `<section class="scene nav-hub-experience" aria-labelledby="nav-hub-h">
    <header class="exp-head">
      <p class="exp-kicker">${kicker}</p>
      <h1 id="nav-hub-h">${title}</h1>
      <p class="exp-lede">${lede}</p>
    </header>
    <div class="nav-hub-grid">
      ${options.map(([route,name,note],i)=>`<button data-route="${route}"><span>${String(i+1).padStart(2,"0")}</span><strong>${name}</strong><small>${note}</small><b>→</b></button>`).join("")}
    </div>
    <button class="return-home" data-route="home">Return home</button>
    ${sceneKey?hubScene(sceneKey,options):""}
  </section>`;
}
function reflectHub(){ return navHub("Check In","Notice what's going on, in your own words","Three ways to slow down and pay attention to yourself. Pick whichever fits right now.",[["journal","Journal","Write privately"],["assessment","What feels familiar","A light check-in, not a diagnosis"],["guide","Talk it through","A simple chat helper"]],"reflect"); }
function supportHub(){ return navHub("Get support","Something to help right now","Different kinds of support for different moments.",[["coping","Support kit","Things that actually help"],["reset","Calm reset","Step back, one small step"],["communicate","Communicate","Words ready when you need them"],["lab","Coping Skills Lab","Optional 3D activities, with a simple 2D view"],["soundscapes","Soundscapes","Optional sound for studying or resting"]],"support"); }
function understandHub(){ return navHub("Learn","Learn how this actually works","Plain explanations, real research, and other people's words.",[["understand","Explore","Plain-language topics"],["research","Evidence","Cited research, not guesses"],["stories","Stories","First-person perspectives"]],"understand"); }
function organizeHub(){ return navHub("Plan","Get your bearings","Sort what's on your plate, or find outside support.",[["plan","Plan","Now, Later, Not Today"],["resources","Resources","Outside organizations & support"],["parents","Parents & supporters","For the people around you"]],"organize"); }

const routes = { home, checkin, coping: kitScene, reset, journal: journalScene, soundscapes: soundscapesScene, communicate, plan, understand, stories, profile, parents, teachers, clinicians, privacy, terms, accessibility: accessibilityStatement, assessment, research: researchScene, resources, schoolguide: schoolGuide, books: booksGuide, guide, trust, reflecthub: reflectHub, supporthub: supportHub, understandhub: understandHub, organizehub: organizeHub, scrapbook3d: scrapbook3dScene, lab: labScene };
let currentRoute = "home";

// ---- My Luneura 3D scrapbook (prototype) -----------------------------------------
// Local-only view over the same intentional keeps; journal text is never included.
let scrapbook3dDispose = null;
// Sections for the 3D book, built from the same intentional keeps as the 2D scrapbook
// (scrapbookCandidates + the current plan). Journal entries are never included, only
// separate journal keepsakes. Items carry the route of the activity they came from.
function scrapbook3dData(){
  const all = scrapbookCandidates();
  const learnedRoute = x => x.source === "Research" ? ["research","Research"] : x.source === "Resource" ? ["resources","Resources"] : x.source === "Editorial story" ? ["stories","Stories"] : ["research","Research"];
  const defs = [
    ["noticed","Things I noticed","assessment","Notice patterns","Nothing kept here yet. Explore experiences and keep what feels true."],
    ["support","What helps","coping","Support kit","Nothing kept here yet. Try a support, then keep what you learn."],
    ["words","Words I saved","communicate","Communicate","Nothing kept here yet. Make a card for asking, pausing or explaining."],
    ["learned","Things I learned","research","Research","Nothing kept here yet. Saved research, resources and stories gather here."],
    ["journal","Journal keepsakes","journal","Journal","Nothing kept here yet. Only a separate note you choose to keep appears, never a full entry."]
  ];
  const sections = defs.map(([type,title,route,space,empty]) => ({
    id:type,title,route,space,empty,
    items: all.filter(x=>x.type===type).map(x=>{
      const [r,sp] = type==="learned" ? learnedRoute(x) : [route,space];
      return {id:x.id,title:x.title||"",text:x.text||"",note:x.note||"",source:x.source||"",route:r,space:sp};
    })
  }));
  const plan = localStorage.getItem("luneura-v4-plan") || "";
  sections.push({id:"trying",title:"What I'm trying",route:"plan",space:"Plan",empty:"Nothing kept here yet. Choose one next step in Plan.",
    items: plan ? [{id:"plan",title:"My current focus",text:plan,note:"",source:"Plan",route:"plan",space:"Plan"}] : []});
  return sections;
}
function scrapbook3dScene(){
  const sections = scrapbook3dData();
  const list = sections.some(sec=>sec.items.length)
    ? sections.filter(sec=>sec.items.length).map(sec=>`<h3>${escapeHTML(sec.title)}</h3><ul class="sb3d-list">${sec.items.map(x=>`<li><b>${escapeHTML(x.title||"Something I kept")}</b> <small>${escapeHTML(x.source)}</small><p>${escapeHTML(x.text)}</p>${x.note?`<p><i>My note: ${escapeHTML(x.note)}</i></p>`:""}<button class="text-action" data-route="${x.route}">Open in ${escapeHTML(x.space)}</button></li>`).join("")}</ul>`).join("")
    : `<p class="sb3d-empty">Nothing kept yet. Keep something in any space and it will appear here.</p>`;
  return `<section class="scene sb3d-scene" aria-labelledby="sb3d-h"><header class="exp-head"><p class="exp-kicker">My Luneura · 3D</p><h1 id="sb3d-h">Your book, in 3D</h1><p class="exp-lede">The same things you chose to keep, on the pages of a notebook. Your private Journal is never shown here, and everything stays on this device.</p></header>
  <div class="sb3d" id="sb3d" aria-busy="true"><p class="sb3d-loading">Preparing your book…</p></div>
  <details class="sb3d-text"><summary>Everything you kept, as a plain list</summary>${list}</details>
  <button class="text-action" data-route="profile">← Back to the regular My Luneura</button></section>`;
}
function startScrapbook3d(){
  const el = main.querySelector("#sb3d");
  if (!el) return;
  const fail = () => { el.removeAttribute("aria-busy"); el.innerHTML = `<p class="sb3d-fallback">The 3D book couldn't start here, so it isn't shown. Everything you kept is in the list below, and the regular My Luneura book works as always.</p>`; main.querySelector(".sb3d-text")?.setAttribute("open",""); };
  import("./scrapbook3d.js?v=6").then(mod=>{
    if (currentRoute !== "scrapbook3d" || !main.contains(el)) return;
    const s = scrapbookSettings();
    el.removeAttribute("aria-busy");
    scrapbook3dDispose = mod.mount(el, {sections: scrapbook3dData(), settings: s}, {
      modelUrl: "assets/3d/scrapbook-book.glb",
      onNavigate: route => render(route),
      onSetting: (key, value) => { const cur = scrapbookSettings(); cur[key] = value; writeJSON("luneura-v4-scrapbook-settings", cur); },
      onFallback: () => main.querySelector(".sb3d-text")?.setAttribute("open", "")
    });
  }).catch(fail);
}
// ---- Coping Skills Lab (3D + simple view; see lab/ and docs-coping-lab.md) --------------------------------
// The lab only touches existing data through LAB_STRATEGY, and only after an explicit click: it adds the
// activity to the Support Kit, records an optional outcome note, or keeps a reference in My Luneura. Garden
// arrangements and written cards live in the lab's own keys and are never copied into those stores.
let labDispose = null, labInitial = "room";
const LAB_OUTCOMES = { yes: "Worked well", little: "Helped a little", unsure: "Not sure yet", no: "Did not help" };
const LAB_STRATEGY = {
  getStatus(id) { const rec = kitRecords()[id] || {}; return { inKit: kitState().includes(id), outcome: rec.outcome || "", kept: isKnowledgeKept("support", id) }; },
  addToKit(id) { const kit = kitState(); if (!kit.includes(id)) writeJSON("luneura-v4-kit-items", [...kit, id]); },
  removeFromKit(id) { writeJSON("luneura-v4-kit-items", kitState().filter(x => x !== id)); },
  setOutcome(id, outcome) { const records = kitRecords(), rec = Object.assign({ contexts: [], outcome: "", note: "" }, records[id] || {}); rec.outcome = outcome; records[id] = rec; writeJSON("luneura-v4-kit-records", records); },
  keep(id) {
    const item = KIT_ITEMS.find(entry => entry.id === id), record = Object.assign({ contexts: [], outcome: "", note: "" }, kitRecords()[id] || {});
    keepKnowledge({ type: "support", sourceId: id, title: item?.name || id, body: `${LAB_OUTCOMES[record.outcome] || "Still trying"}${record.contexts.length ? ` · ${record.contexts.join(", ")}` : ""}`, detail: record.note || "", sourceRoute: "coping", label: "What helps me" });
  },
};
function labScene() {
  return `<section class="scene lab-scene" aria-labelledby="lab-h"><header class="exp-head"><p class="exp-kicker">Get support · Try an activity</p><h1 id="lab-h">Coping Skills Lab</h1><p class="exp-lede">A small studio of optional activities. Pick one, skip any, and stop whenever you like. Nothing is scored or timed, and nothing is saved unless you choose it. These are things some people find calming, not treatment.</p></header>
  <div id="lab-root" aria-busy="true"><p class="lab-loading">Setting up the lab…</p></div>
  <p class="lab-foot">Private by design: everything stays in this browser. Nothing is sent anywhere.</p>
  <div class="lab-links"><button class="text-action" data-route="coping">Open my Support Kit</button> <button class="text-action" data-route="supporthub">← Back to Get support</button></div></section>`;
}
function startLab() {
  const el = main.querySelector("#lab-root");
  if (!el) return;
  const start = labInitial; labInitial = "room";
  const fail = () => { el.removeAttribute("aria-busy"); el.innerHTML = `<p class="lab-notice">The lab couldn't start here. Your Support Kit and the Calm reset work as always.</p><p><button class="text-action" data-route="reset">Go to Calm reset</button></p>`; };
  import("./lab/lab.js?v=1").then(mod => {
    if (currentRoute !== "lab" || !main.contains(el)) return;
    el.removeAttribute("aria-busy");
    labDispose = mod.mount(el, { modelUrl: "assets/3d/coping-lab.glb", strategyApi: LAB_STRATEGY, initial: start });
  }).catch(err => { console.warn("Coping Skills Lab failed to load", err); fail(); });
}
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
function homeHubIndex(target){
  const tab=target.closest?.(".home-book-tab"),card=target.closest?.(".home-book-previews>.hm-peek-card");
  if(tab)return [...main.querySelectorAll(".home-book-tab")].indexOf(tab);
  if(card)return [...main.querySelectorAll(".home-book-previews>.hm-peek-card")].indexOf(card);
  return -1;
}
document.addEventListener("pointerover",event=>{if(currentRoute==="home")linkHomeHub(homeHubIndex(event.target));});
document.addEventListener("pointerout",event=>{if(currentRoute==="home"&&!event.relatedTarget)linkHomeHub(-1);});
document.addEventListener("focusin",event=>{if(currentRoute==="home")linkHomeHub(homeHubIndex(event.target));});
document.addEventListener("focusout",()=>{if(currentRoute==="home")linkHomeHub(-1);});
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
  if(event.key==="Escape"){
    const introModal=document.querySelector("#intro-video-modal");
    if(introModal&&!introModal.hidden){
      introModal.hidden=true;
      document.querySelector("#intro-video-el")?.pause();
      document.querySelector("#watch-intro-video")?.focus({preventScroll:true});
    }
  }
});

const PAGE_TITLES = { home:"Private support for autistic girls and women", reflecthub:"Check in", supporthub:"Get support", understandhub:"Learn", organizehub:"Plan", profile:"My Luneura", resources:"Get help now", trust:"Trust, privacy and how it works", guide:"Talk it through", research:"Research library", assessment:"Check-in", checkin:"Check in", reset:"Calm reset", communicate:"Prepare what to say", plan:"Plan", stories:"Stories", parents:"For parents and supporters", teachers:"For teachers and schools", clinicians:"For clinicians and professionals", soundscapes:"Soundscapes", lab:"Coping Skills Lab", coping:"Support kit", schoolguide:"IEP and 504 plan guide", books:"Books", scrapbook3d:"My Luneura in 3D", journal:"Journal", understand:"Explore", privacy:"Privacy policy", terms:"Terms of use", accessibility:"Accessibility" };
function pageTitle(route){ const t = PAGE_TITLES[route]; return t ? (route === "home" ? `Luneura: ${t}` : `${t} · Luneura`) : "Luneura"; }
function render(route, announce = true) {
  stopHomeBreath();
  if (scrapbook3dDispose) { scrapbook3dDispose(); scrapbook3dDispose = null; }
  if (labDispose) { labDispose(); labDispose = null; }
  if (currentRoute === "reset" && route !== "reset" && breathingTimer) clearTimeout(breathingTimer);
  currentRoute = routes[route] ? route : "home";
  document.body.dataset.currentRoute = currentRoute;
  document.title = pageTitle(currentRoute);
  if (currentRoute !== "journal") activeEntryId = null;
  if (currentRoute !== "coping") inspectedItem = null;
  if (currentRoute !== "research") researchDetailId = null;
  if (currentRoute !== "understand") understandOpen = null;
  if (currentRoute !== "stories") storyOpen = null;
  if (currentRoute === "home") {
    homeNeedOpen = null;
    homeQuiz = null;
    homeTryItem = null;
    homePlanDay = 1;
    homeJournalDraft = "";
    homeLookDraft = null;
  } else {
    try { localStorage.setItem("luneura-v4-last-space", currentRoute); } catch {}
  }
  if (window.speechSynthesis) window.speechSynthesis.cancel();
  setReadAloudState("idle");
  main.innerHTML = routes[currentRoute]();
  if (CREDIT_PLACES.has(currentRoute)) { const credit = pageCredit(currentRoute), anchor = main.querySelector(".return-home"); if (anchor) anchor.insertAdjacentHTML("beforebegin", credit); else main.insertAdjacentHTML("beforeend", credit); }
  applyLanguage();
  if(currentRoute==="schoolguide"||currentRoute==="books") window.scrollTo({top:0,behavior:"auto"});
  if(currentRoute==="profile")enhanceScrapbook();
  if(currentRoute==="scrapbook3d")startScrapbook3d();
  if(currentRoute==="lab")startLab();
  if(currentRoute==="home"){requestAnimationFrame(enhanceHomeConnectors);setTimeout(enhanceHomeConnectors,300);}
  if (!document.documentElement.classList.contains("reduce-motion")) {
    main.animate([{ opacity: .3, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.75,.2,1)" });
  }
  if (typeof placesPanel !== "undefined" && placesPanel) {
    placesPanel.hidden = true;
    placesButton?.setAttribute("aria-expanded", "false");
  }
  document.querySelectorAll("[data-route]").forEach(button => {
    if (button.closest("nav")) button.toggleAttribute("aria-current", button.dataset.route === currentRoute);
  });
  if (announce) {
    live.textContent = `${PAGE_TITLES[currentRoute] || currentRoute} opened`;
    main.focus({ preventScroll: true });
  }
  history.replaceState(null, "", `#${currentRoute}`);
}

document.addEventListener("click", event => {
  if (event.target.closest("#watch-intro-video")) {
    const modal = document.querySelector("#intro-video-modal");
    const videoEl = document.querySelector("#intro-video-el");
    modal.hidden = false;
    if (videoEl) { videoEl.currentTime = 0; videoEl.play().catch(() => {}); }
    document.querySelector("#intro-video-close")?.focus();
    return;
  }
  if (event.target.closest("#intro-video-close") || event.target.closest("#intro-video-backdrop")) {
    const modal = document.querySelector("#intro-video-modal");
    const videoEl = document.querySelector("#intro-video-el");
    modal.hidden = true;
    videoEl?.pause();
    document.querySelector("#watch-intro-video")?.focus({ preventScroll: true });
    return;
  }
  const languageButton = event.target.closest("[data-language]");
  if (languageButton) {
    currentLanguage = languageButton.dataset.language;
    localStorage.setItem("luneura-v4-language", currentLanguage);
    main.innerHTML = routes[currentRoute]();
    applyLanguage();
    languageButton.focus({ preventScroll: true });
    live.textContent = currentLanguage === "es" ? "Idioma cambiado a español" : currentLanguage === "fr" ? "Langue changée en français" : "Language changed to English";
    return;
  }
  const guideStarter=event.target.closest("[data-guide-starter]");
  if(guideStarter){sendGuideMessage(guideStarter.dataset.guideStarter);return;}
  if(event.target.closest("[data-home-all-spaces]")){placesPanel.hidden=false;placesButton?.setAttribute("aria-expanded","true");placesPanel.querySelector("button")?.focus();return;}
  const bookTab = event.target.closest(".home-book-tab[data-book-page]");
  if(bookTab){profileBookPage=Number(bookTab.dataset.bookPage);render("profile");return;}
  const homePlanDayButton = event.target.closest("[data-home-plan-day]");
  if(homePlanDayButton){homePlanDay=Number(homePlanDayButton.dataset.homePlanDay);refreshHome(`[data-home-plan-day="${homePlanDay}"]`);return;}
  if(event.target.closest("[data-home-breath]")){
    if(homeBreathTimer){stopHomeBreath();live.textContent="Breathing visual stopped";return;}
    const orb=document.querySelector(".hm-breath-orb");
    orb?.setAttribute("aria-pressed","true");orb?.setAttribute("aria-label","Stop the breathing visual");
    live.textContent="Breathing visual started. Tap again to stop.";
    runHomeBreath();return;
  }
  const homeFlip = event.target.closest("[data-home-flip]");
  if(homeFlip){const flipped=homeFlip.classList.toggle("is-flipped");homeFlip.setAttribute("aria-pressed",String(flipped));homeFlip.setAttribute("aria-label",flipped?"Communication card, showing the full sentence. Tap to turn it back.":"Communication card. Tap to turn it over.");return;}
  const homeCopy = event.target.closest("[data-home-copy]");
  if(homeCopy){
    const original=homeCopy.textContent;
    navigator.clipboard?.writeText(MESSAGE_TEMPLATES[1][1]).then(()=>{homeCopy.textContent="Copied ✓";live.textContent="Sentence copied";setTimeout(()=>{homeCopy.textContent=original;},1600);}).catch(()=>{live.textContent="Copying isn’t available in this browser";});
    return;
  }
  const homeLook = event.target.closest("[data-home-look]");
  if(homeLook){const [cover,accent]=homeLook.dataset.homeLook.split(":");homeLookDraft={cover,accent};refreshHome(`[data-home-look="${homeLook.dataset.homeLook}"]`);live.textContent=`Previewing ${homeLook.getAttribute("aria-label")}`;return;}
  if(event.target.closest("[data-home-look-keep]")&&homeLookDraft){const settings=scrapbookSettings();settings.cover=homeLookDraft.cover;settings.accent=homeLookDraft.accent;writeJSON("luneura-v4-scrapbook-settings",settings);homeLookDraft=null;refreshHome("[data-home-look].is-on");live.textContent="Look saved to My Luneura";return;}
  const homeTry = event.target.closest("[data-home-try]");
  if(homeTry){homeTryItem=homeTryItem===homeTry.dataset.homeTry?null:homeTry.dataset.homeTry;refreshHome(`[data-home-try="${homeTry.dataset.homeTry}"]`);return;}
  const homeStory = event.target.closest("[data-home-story]");
  if(homeStory){storyOpen=Number(homeStory.dataset.homeStory);render("stories");main.querySelector(".story-reading")?.scrollIntoView({block:"start"});return;}
  const homeQuizButton = event.target.closest("[data-home-quiz]");
  if(homeQuizButton){
    const action=homeQuizButton.dataset.homeQuiz;
    if(action==="start"){homeNeedOpen=null;homeQuiz={step:0,answers:[]};}
    else if(action==="exit"){homeQuiz=null;}
    else if(action==="restart"){homeQuiz={step:0,answers:[]};}
    else if(action==="skip"&&homeQuiz){homeQuiz={step:homeQuiz.step+1,answers:[...homeQuiz.answers,null]};}
    else if(action==="back"&&homeQuiz&&homeQuiz.step>0){homeQuiz={step:homeQuiz.step-1,answers:homeQuiz.answers.slice(0,-1)};}
    refreshHome(homeQuiz?"#home-quiz-title":"#home-need-title");
    live.textContent=homeQuiz?(homeQuiz.step>=3?"A suggestion is ready":`Question ${homeQuiz.step+1} of 3`):"All starting points are shown";
    return;
  }
  const homeQuizAnswer = event.target.closest("[data-home-quiz-answer]");
  if(homeQuizAnswer&&homeQuiz){
    const flows=globalThis.LuneuraHomeFlows,id=homeQuizAnswer.dataset.homeQuizAnswer;
    if(!flows?.validQuizAnswer(homeQuiz.step,id))return;
    homeQuiz={step:homeQuiz.step+1,answers:[...homeQuiz.answers,id]};
    refreshHome("#home-quiz-title");
    live.textContent=homeQuiz.step>=3?"A suggestion is ready":`Question ${homeQuiz.step+1} of 3`;
    return;
  }
  const homeNeed = event.target.closest("[data-home-need]");
  if(homeNeed){homeNeedOpen=homeNeed.dataset.homeNeed;homeQuiz=null;main.innerHTML=home();main.querySelector("#home-need-panel-title")?.focus({preventScroll:true});live.textContent="A smaller set of choices is open";return;}
  if(event.target.closest("[data-home-need-back]")){homeNeedOpen=null;main.innerHTML=home();main.querySelector("#home-need-title")?.focus({preventScroll:true});live.textContent="All starting points are shown";return;}
  if(event.target.closest("[data-home-explore]")){placesPanel.hidden=false;placesButton?.setAttribute("aria-expanded","true");placesPanel.querySelector("button")?.focus();live.textContent="All Luneura spaces are open";return;}
  if (event.target.closest("#places-button")) {
    placesPanel.hidden = !placesPanel.hidden;
    placesButton?.setAttribute("aria-expanded", String(!placesPanel.hidden));
    return;
  }
  const routeButton = event.target.closest("[data-route]");
  if (routeButton) {
    if(routeButton.dataset.seedResearch) pendingResearchQuery=routeButton.dataset.seedResearch;
    if(routeButton.dataset.seedMessage) localStorage.setItem("luneura-v4-communicate-draft",routeButton.dataset.seedMessage);
    return render(routeButton.dataset.route);
  }

  const soundscapeSave = event.target.closest("[data-soundscape-save]");
  if (soundscapeSave) {
    const id = soundscapeSave.dataset.soundscapeSave;
    const saved = savedSoundscapes();
    writeJSON("luneura-v4-soundscapes", saved.includes(id) ? saved.filter(item => item !== id) : [...saved, id]);
    main.innerHTML = soundscapesScene();
    document.querySelector(`[data-soundscape-save="${id}"]`)?.focus({ preventScroll: true });
    live.textContent = saved.includes(id) ? "Playlist removed from saved picks" : "Playlist saved on this device";
    return;
  }
  const soundscapeFilterButton = event.target.closest("[data-soundscape-filter]");
  if (soundscapeFilterButton) {
    soundscapeFilter = soundscapeFilterButton.dataset.soundscapeFilter;
    main.innerHTML = soundscapesScene();
    document.querySelector(`[data-soundscape-filter="${soundscapeFilter}"]`)?.focus({ preventScroll: true });
    return;
  }
  const soundscapeTheme = event.target.closest("[data-soundscape-theme]");
  if (soundscapeTheme) {
    const settings=soundscapeSettings(); settings.recordTheme=soundscapeTheme.dataset.soundscapeTheme; writeJSON("luneura-v4-soundscapes-settings",settings);
    main.innerHTML=soundscapesScene(); document.querySelector(`[data-soundscape-theme="${settings.recordTheme}"]`)?.focus({preventScroll:true}); live.textContent="Record color saved on this device"; return;
  }
  const focusMinutes=event.target.closest("[data-focus-minutes]");
  if(focusMinutes){ clearSoundscapeTimer(); const total=Number(focusMinutes.dataset.focusMinutes)*60; soundscapeTimer={total,left:total,running:false}; main.innerHTML=soundscapesScene(); document.querySelector(`[data-focus-minutes="${total/60}"]`)?.focus({preventScroll:true}); return; }
  if(event.target.closest("[data-focus-timer-toggle]")){ if(soundscapeTimer.running){clearSoundscapeTimer();soundscapeTimer.running=false;}else startSoundscapeTimer();updateSoundscapeTimer();return; }
  if(event.target.closest("[data-focus-timer-reset]")){clearSoundscapeTimer();soundscapeTimer.left=soundscapeTimer.total;soundscapeTimer.running=false;updateSoundscapeTimer();live.textContent="Focus timer reset";return;}
  const soundscapeNowButton = event.target.closest("[data-soundscape-now]");
  if (soundscapeNowButton) {
    const id = soundscapeNowButton.dataset.soundscapeNow, current = soundscapeNow();
    writeJSON("luneura-v4-soundscapes-now", { id, playing: current?.id === id ? !current.playing : true });
    main.innerHTML = soundscapesScene();
    document.querySelector(`[data-soundscape-now="${id}"]`)?.focus({ preventScroll: true });
    live.textContent = current?.id === id && current.playing ? "Visual record paused. Audio in Spotify is unchanged." : "Visual record spinning. Audio plays separately in Spotify.";
    return;
  }
  const removeSoundscape = event.target.closest("[data-soundscape-remove]");
  if (removeSoundscape) {
    const id = removeSoundscape.dataset.soundscapeRemove;
    writeJSON("luneura-v4-custom-soundscapes", customSoundscapes().filter(item => item.id !== id));
    if (soundscapeNow()?.id === id) writeJSON("luneura-v4-soundscapes-now", null);
    main.innerHTML = soundscapesScene(); live.textContent = "Your custom playlist was removed from this browser";
    return;
  }
  if (event.target.closest("[data-action='soundscape-custom-add']")) {
    const title = document.querySelector("#soundscape-custom-title")?.value.trim();
    const url = document.querySelector("#soundscape-custom-url")?.value.trim();
    let parsed;
    try { parsed = new URL(url); } catch {}
    if (!title || !parsed || parsed.protocol !== "https:" || !/(^|\.)spotify\.com$/i.test(parsed.hostname) || !parsed.pathname.includes("/playlist/")) {
      live.textContent = "Add a name and a Spotify playlist link, like open.spotify.com/playlist/…";
      document.querySelector(!title ? "#soundscape-custom-title" : "#soundscape-custom-url")?.focus();
      return;
    }
    const items = customSoundscapes();
    items.push({ id: `custom-${Date.now()}`, title, intent: "Your saved pick", description: "A playlist you chose for yourself.", color: "coral", situations: ["study", "transition", "rest"], url: parsed.href, custom: true });
    writeJSON("luneura-v4-custom-soundscapes", items); soundscapeFilter = "all"; soundscapeQuery = "";
    main.innerHTML = soundscapesScene(); live.textContent = `${title} added to Soundscapes on this device`;
    return;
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
    live.textContent = "Journal updated";
    return;
  }
  const entryDesign=event.target.closest("[data-journal-entry-design]");
  if(entryDesign&&activeEntryId){const entries=journalEntries();const entry=entries.find(e=>e.id===activeEntryId);if(entry){entry.design=entryDesign.dataset.journalEntryDesign;writeJournalEntries(entries);main.innerHTML=journalScene();live.textContent="Entry design changed";}return;}
  const addSticker=event.target.closest("[data-add-journal-sticker]");
  if(addSticker&&activeEntryId){const entries=journalEntries();const entry=entries.find(e=>e.id===activeEntryId);if(entry){entry.stickers=entry.stickers||[];const offset=(entry.stickers.length%5)*7;entry.stickers.push({id:`s${Date.now()}`,kind:addSticker.dataset.addJournalSticker,x:68-offset,y:22+offset,rotation:(entry.stickers.length%2?5:-5)});writeJournalEntries(entries);main.innerHTML=journalScene();live.textContent="Sticker added. Drag it anywhere on the page.";}return;}

  // ---- coping kit ----
  const labOpen = event.target.closest("[data-lab-open]");
  if (labOpen) { labInitial = labOpen.dataset.labOpen; render("lab"); return; }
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

  // ---- guide pages (school support / books) ----
  if (event.target.closest("[data-action='copy-iep-letter']")) {
    const text = document.getElementById("iep-letter-text")?.innerText || "";
    navigator.clipboard?.writeText(text).catch(() => {});
    live.textContent = "Letter copied";
    return;
  }
  const bookFilterButton = event.target.closest("[data-book-filter]");
  if (bookFilterButton) {
    bookFilter = bookFilterButton.dataset.bookFilter;
    main.innerHTML = booksGuide();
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

  // ---- What Feels Familiar (light, age-aware check-in; never a diagnosis) ----
  const patternMode=event.target.closest("[data-pattern-mode]");
  if(patternMode){patternState={step:"ageSelect",mode:patternMode.dataset.patternMode,ageGroup:null,index:0,answers:{},consented:false};main.innerHTML=assessment();return;}
  const patternAge=event.target.closest("[data-pattern-age]");
  if(patternAge){patternState.ageGroup=patternAge.dataset.patternAge;patternState.step="consent";patternState.consented=false;main.innerHTML=assessment();return;}
  if(event.target.closest("[data-pattern-consent-toggle]")){patternState.consented=!patternState.consented;main.innerHTML=assessment();return;}
  if(event.target.closest("[data-pattern-consent-begin]")){if(!patternState.consented){live.textContent="Please confirm you understand first.";return;}patternState.step="questions";patternState.index=0;patternState.answers={};main.innerHTML=assessment();return;}
  const patternScale=event.target.closest("[data-pattern-scale]");
  if(patternScale){const list=assessmentQuestions(patternState.ageGroup);patternState.answers[patternState.index]=Number(patternScale.dataset.patternScale);if(patternState.index>=list.length-1){patternState.step="results";saveAssessmentResult();}else patternState.index+=1;main.innerHTML=assessment();live.textContent="Answer recorded";return;}
  if(event.target.closest("[data-pattern-q-skip]")){const list=assessmentQuestions(patternState.ageGroup);if(patternState.index>=list.length-1){patternState.step="results";saveAssessmentResult();}else patternState.index+=1;main.innerHTML=assessment();live.textContent="Skipped";return;}
  if(event.target.closest("[data-pattern-q-back]")){if(patternState.index>0)patternState.index-=1;main.innerHTML=assessment();return;}
  if(event.target.closest("[data-pattern-retake]")){patternState.step="questions";patternState.index=0;patternState.answers={};main.innerHTML=assessment();return;}
  const keepOverall=event.target.closest("[data-keep-overall]");
  if(keepOverall){const sourceId=keepOverall.dataset.keepOverall,group=currentAgeGroup(),overall=overallPattern(scoreAssessment(patternState.ageGroup,patternState.answers));if(isKnowledgeKept("noticed",sourceId)){const item=personalKnowledge().find(memory=>memory.type==="noticed"&&memory.sourceId===sourceId);if(item)removeKnowledge(item.id);live.textContent="Removed from My Luneura";}else{keepKnowledge({type:"noticed",sourceId,title:`${group.title}, ${overall.label}`,body:overall.description,sourceRoute:"assessment",label:"Check-in summary"});live.textContent="Kept in My Luneura";}main.innerHTML=assessment();return;}
  const patternBack=event.target.closest("[data-pattern-back]");
  if(patternBack){const dest=patternBack.dataset.patternBack;if(dest==="intro")patternState={step:"intro",mode:"self",ageGroup:null,index:0,answers:{},consented:false};else if(dest==="ageSelect")patternState={...patternState,step:"ageSelect",ageGroup:null,index:0,answers:{},consented:false};else patternState.step=dest;main.innerHTML=assessment();return;}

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
  if (event.target.closest("[data-action='breathing-start']")) { startBreathing(); return; }
  if (event.target.closest("[data-action='breathing-stop']")) { stopBreathing(); return; }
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
  if(duplicateFlashcard){const source=communicationCards().find(c=>c.id===duplicateFlashcard.dataset.duplicateFlashcard);if(source){const cards=readJSON("luneura-v4-custom-flashcards",[]),copy={id:`card-${Date.now()}`,title:`${source.title}, copy`,text:source.text};writeJSON("luneura-v4-custom-flashcards",[...cards,copy]);selectedCommCard=communicationCards().length-1;commCardFlipped=false;profileFlashcardOpen=copy.id;main.innerHTML=currentRoute==="profile"?profile():communicate();live.textContent="Card duplicated";(document.querySelector(`[data-sb-card-flip="${copy.id}"]`)||document.querySelector("[data-flip-card]"))?.focus({preventScroll:true});}return;}
  const deleteFlashcard=event.target.closest("[data-delete-flashcard]");
  if(deleteFlashcard){writeJSON("luneura-v4-custom-flashcards",readJSON("luneura-v4-custom-flashcards",[]).filter(c=>c.id!==deleteFlashcard.dataset.deleteFlashcard));selectedCommCard=0;commCardFlipped=false;profileFlashcardOpen=null;main.innerHTML=currentRoute==="profile"?profile():communicate();live.textContent="Flashcard deleted";(currentRoute==="profile"?document.querySelector(`[data-profile-page="${profileBookPage}"]`):document.querySelector("[data-flip-card]"))?.focus({preventScroll:true});return;}
  const tone = event.target.closest("[data-message-tone]");
  if (tone) {
    const field = document.querySelector("#phone-message");
    if (!field.value.trim()) field.value = MESSAGE_TEMPLATES[0][1];
    if (tone.dataset.messageTone === "warm") field.value = `Hi, ${field.value} Thank you for understanding.`;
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
  if(useMemoryPlan){const memory=personalKnowledge().find(x=>x.id===useMemoryPlan.dataset.useMemoryInPlan);if(memory){localStorage.setItem("luneura-v4-plan",`Next step: ${memory.title}`);main.innerHTML=plan();live.textContent="Added as your current focus";}return;}
  if(event.target.closest("[data-dismiss-memory]")){event.target.closest(".planner-memory")?.remove();live.textContent="Saved note hidden for now";return;}
  if(event.target.closest("[data-keep-now-today]")){const value=localStorage.getItem("luneura-v4-plan");if(value){const key=plannerDateKey(new Date()),days=plannerNotes();days[key]=[...(days[key]||[]),{text:value,color:"mint"}];writeJSON("luneura-v4-plan-days",days);live.textContent="Current NOW item kept in today’s planner";}return;}
  if(event.target.closest("[data-open-book-planner]")){profileBookPage=1;profileCalendarCursor=new Date();profileCalendarDay=plannerDateKey(new Date());render("profile");return;}

  // ---- understand ----
  const topic = event.target.closest("[data-understand]");
  if (topic) {
    understandOpen = Number(topic.dataset.understand);
    main.innerHTML = understand();
    document.querySelector(`.explore-tab[data-understand="${understandOpen}"]`)?.focus({ preventScroll: true });
    document.querySelector("#understand-result")?.scrollIntoView({ block: "nearest" });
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
  if(event.target.matches("[data-guide-form]")){event.preventDefault();const field=document.querySelector("#guide-message");sendGuideMessage(field?.value||"");return;}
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
  if (event.target.matches?.("[data-home-journal-demo]")) {
    homeJournalDraft = event.target.value;
    const words = document.querySelector(".hm-words");
    if (words) words.innerHTML = homeJournalWordsInner(homeJournalDraft);
    return;
  }
  if (event.target.id === "soundscape-search") {
    soundscapeQuery = event.target.value;
    main.innerHTML = soundscapesScene();
    const next = document.querySelector("#soundscape-search"); next?.focus(); next?.setSelectionRange(soundscapeQuery.length, soundscapeQuery.length);
  }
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
      : `<p class="hm-quiet">No matches yet. Try “burnout” or “masking.”</p>`;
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

document.addEventListener("change", event => {
  if (event.target.id !== "soundscape-sort") return;
  soundscapeSort = event.target.value;
  main.innerHTML = soundscapesScene();
  document.querySelector("#soundscape-sort")?.focus({ preventScroll: true });
});

const preferencesButton = document.querySelector("#preferences-button");
const preferencesPanel = document.querySelector("#preferences-panel");
preferencesButton.addEventListener("click", () => {
  preferencesPanel.hidden = !preferencesPanel.hidden;
  preferencesButton.setAttribute("aria-expanded", String(!preferencesPanel.hidden));
  if (!preferencesPanel.hidden) preferencesPanel.querySelector("input, button")?.focus();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !preferencesPanel.hidden) {
    preferencesPanel.hidden = true;
    preferencesButton.setAttribute("aria-expanded", "false");
    preferencesButton.focus();
  }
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

// ---- Read this page aloud (native browser speech synthesis, nothing sent anywhere) ----
const readAloudButton = document.querySelector("#read-aloud-button");
const readAloudStop = document.querySelector("#read-aloud-stop");
let readAloudRate = Number(localStorage.getItem("luneura-v4-read-aloud-rate")) || 1;
document.querySelectorAll("[data-read-rate]").forEach(button => {
  button.setAttribute("aria-pressed", String(Number(button.dataset.readRate) === readAloudRate));
  button.addEventListener("click", () => {
    readAloudRate = Number(button.dataset.readRate);
    localStorage.setItem("luneura-v4-read-aloud-rate", String(readAloudRate));
    document.querySelectorAll("[data-read-rate]").forEach(b => b.setAttribute("aria-pressed", String(b === button)));
  });
});
function extractReadableText(root) {
  const clone = root.cloneNode(true);
  clone.querySelectorAll('[aria-hidden="true"], script, style, textarea').forEach(el => el.remove());
  return clone.innerText.replace(/[→←↗✓✕✦♡]/g, " ").replace(/[ \t]+/g, " ").trim();
}
let readAloudState = "idle"; // idle | reading | paused ; source of truth, not speechSynthesis's own flags
function setReadAloudState(state) {
  readAloudState = state;
  readAloudButton.setAttribute("aria-pressed", String(state !== "idle"));
  readAloudButton.textContent = state === "reading" ? "Pause reading" : state === "paused" ? "Resume reading" : "Read this page aloud";
  readAloudStop.hidden = state === "idle";
}
readAloudButton.addEventListener("click", () => {
  if (!window.speechSynthesis) { live.textContent = "Reading aloud isn't supported in this browser."; return; }
  if (readAloudState === "reading") { window.speechSynthesis.pause(); setReadAloudState("paused"); return; }
  if (readAloudState === "paused") { window.speechSynthesis.resume(); setReadAloudState("reading"); return; }
  const text = extractReadableText(main);
  if (!text) { live.textContent = "There's nothing on this page to read."; return; }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = readAloudRate;
  utterance.lang = currentLanguage;
  utterance.onend = () => setReadAloudState("idle");
  utterance.onerror = () => setReadAloudState("idle");
  window.speechSynthesis.speak(utterance);
  setReadAloudState("reading");
});
readAloudStop.addEventListener("click", () => {
  window.speechSynthesis.cancel();
  setReadAloudState("idle");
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
  const savedRaw = localStorage.getItem(`luneura-v4-${id}`);
  const osReduced = id === "reduce-motion" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saved = savedRaw === null ? osReduced : savedRaw === "true";
  input.checked = saved;
  document.documentElement.classList.toggle(className, saved);
  input.addEventListener("change", () => {
    document.documentElement.classList.toggle(className, input.checked);
    localStorage.setItem(`luneura-v4-${id}`, String(input.checked));
  });
});

applyAppearance();
applyLanguage();
const requestedBookPage=new URLSearchParams(location.search).get("book");
if(requestedBookPage&&location.hash.slice(1)==="profile"){const pages={cover:0,planner:1,journal:2,supports:3,flashcards:4,saved:5,noticed:6,share:7};if(requestedBookPage in pages)profileBookPage=pages[requestedBookPage];}
render(location.hash.slice(1) || "home", false);
