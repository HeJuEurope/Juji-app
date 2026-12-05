/* Juji – persönliche Well-being-Web-App. Alle Daten bleiben lokal im Browser (IndexedDB). */
{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const dayStr = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseDay(s); d.setDate(d.getDate() + n); return dayStr(d); };
const diffDays = (a, b) => Math.round((parseDay(a) - parseDay(b)) / 864e5);
const fmtDay = s => parseDay(s).toLocaleDateString('de-DE', {weekday: 'short', day: 'numeric', month: 'short'});
const fmtLong = s => parseDay(s).toLocaleDateString('de-DE', {weekday: 'long', day: 'numeric', month: 'long'});
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const today = () => dayStr();

/* ---------- Speicher ---------- */
const S = {entries: [], set: {}, forDay: null};
let db = null;
const idb = () => new Promise(res => {
  try {
    const r = indexedDB.open('juji', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('entries', {keyPath: 'id'}); r.result.createObjectStore('kv'); };
    r.onsuccess = () => res(r.result); r.onerror = () => res(null);
  } catch (e) { res(null); }
});
const tx = (store, mode, fn) => new Promise(res => {
  if (!db) return res(null);
  try { const t = db.transaction(store, mode); fn(t.objectStore(store)); t.oncomplete = () => res(true); t.onerror = () => res(null); } catch (e) { res(null); }
});
const getAll = (store, key) => new Promise(res => { try { const s = db.transaction(store).objectStore(store); const r = key ? s.get(key) : s.getAll(); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch (e) { res(null); } });
async function load() {
  db = await idb(); if (!db) return;
  S.entries = ((await getAll('entries')) || []).sort((a, b) => b.ts - a.ts);
  S.set = (await getAll('kv', 'settings')) || {};
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
}
async function saveEntry(type, data, extra = {}) {
  const day = extra.day || S.forDay || today();
  const ts = day === today() ? Date.now() : parseDay(day).getTime() + 12 * 36e5 + (Date.now() % 36e5);
  const e = {id: uid(), type, ts, day, data, ...extra, ...(S.forDay && !extra.day ? {nachgetragen: true} : {})};
  S.entries.unshift(e); S.entries.sort((a, b) => b.ts - a.ts);
  await tx('entries', 'readwrite', s => s.put(e));
  return e;
}
async function updateEntry(e) { await tx('entries', 'readwrite', s => s.put(e)); }
async function delEntry(id) { S.entries = S.entries.filter(e => e.id !== id); await tx('entries', 'readwrite', s => s.delete(id)); }
async function saveSet() { await tx('kv', 'readwrite', s => s.put(S.set, 'settings')); }
const ofType = (t, day) => S.entries.filter(e => e.type === t && (!day || e.day === day));
const LOG_TYPES = ['checkin', 'gedanke', 'selbst', 'beziehung', 'achtsam', 'journal', 'essen', 'zyklus', 'angst', 'ankommen', 'schreiben'];

/* ---------- Bilder ---------- */
const sali = (mood = 4) => `<svg class="sali" viewBox="0 0 100 100" aria-hidden="true">
<ellipse cx="50" cy="94" rx="26" ry="4" fill="currentColor" opacity=".08"/>
<g class="leaf"><path d="M50 62 C48 44 34 34 22 36 C24 50 36 60 50 62Z" fill="var(--sage)"/><path d="M50 62 C52 40 66 28 80 30 C78 48 64 60 50 62Z" fill="var(--sage-d)" opacity=".85"/><path d="M50 62 V48" stroke="var(--sage-d)" stroke-width="3" stroke-linecap="round"/></g>
<path d="M28 64 H72 L67 92 H33Z" fill="var(--apri)"/><path d="M26 62 H74 V69 H26Z" fill="#e29468"/>
<g class="eyes"><circle cx="42" cy="77" r="2.6" fill="#3a2c25"/><circle cx="58" cy="77" r="2.6" fill="#3a2c25"/></g>
<path d="M44 ${mood > 2 ? 83 : 86} Q50 ${mood > 2 ? 88 : 82} 56 ${mood > 2 ? 83 : 86}" stroke="#3a2c25" stroke-width="2.2" fill="none" stroke-linecap="round"/>
<circle cx="37" cy="82" r="3" fill="#f3b9a0" opacity=".8"/><circle cx="63" cy="82" r="3" fill="#f3b9a0" opacity=".8"/></svg>`;
const faceCols = ['#d98b8b', '#e9a27a', '#d9c27a', '#a9c08f', '#7fa87e'];
const face = l => { const y = 62 + (l - 3) * 7; return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="${faceCols[l - 1]}"/><circle cx="37" cy="43" r="4.5" fill="#33302a"/><circle cx="63" cy="43" r="4.5" fill="#33302a"/>${l === 5 ? '<path d="M30 37 q7 -7 14 0 M56 37 q7 -7 14 0" stroke="#33302a" stroke-width="3" fill="none"/>' : ''}<path d="M34 64 Q50 ${y + (l - 3) * 4} 66 64" stroke="#33302a" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`; };
const I = {
  sun: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="8" fill="var(--apri)"/><g stroke="var(--apri)" stroke-width="3" stroke-linecap="round"><path d="M20 4v4M20 32v4M4 20h4M32 20h4M8.7 8.7l2.8 2.8M28.5 28.5l2.8 2.8M8.7 31.3l2.8-2.8M28.5 11.5l2.8-2.8"/></g></svg>',
  cloud: '<svg viewBox="0 0 40 40"><path d="M11 28a7 7 0 0 1 1-14 9 9 0 0 1 17 2 6 6 0 0 1 0 12Z" fill="var(--sage-l)" stroke="var(--sage-d)" stroke-width="2.5"/><circle cx="10" cy="34" r="2" fill="var(--sage-d)"/><circle cx="16" cy="36" r="1.4" fill="var(--sage-d)"/></svg>',
  heart: '<svg viewBox="0 0 40 40"><path d="M20 33S6 25 6 15a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 10-14 18-14 18Z" fill="var(--rose)"/><path d="M13 14a3 3 0 0 1 4-2" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  link: '<svg viewBox="0 0 40 40"><circle cx="15" cy="20" r="9" fill="none" stroke="var(--sage-d)" stroke-width="3"/><circle cx="25" cy="20" r="9" fill="none" stroke="var(--apri)" stroke-width="3"/></svg>',
  wind: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="13" fill="var(--sage-l)"/><circle cx="20" cy="20" r="7" fill="var(--sage)"/></svg>',
  star: '<svg viewBox="0 0 40 40"><path d="M27 7a13 13 0 1 0 6 20A11 11 0 0 1 27 7Z" fill="#c9b57a"/><path d="M12 9l1.2 3 3 1.2-3 1.2L12 17.4l-1.2-3-3-1.2 3-1.2Z" fill="var(--apri)"/></svg>',
  chart: '<svg viewBox="0 0 40 40"><rect x="6" y="22" width="6" height="12" rx="2" fill="var(--sage-l)"/><rect x="17" y="14" width="6" height="20" rx="2" fill="var(--sage)"/><rect x="28" y="8" width="6" height="26" rx="2" fill="var(--sage-d)"/></svg>',
  star2: '<svg viewBox="0 0 40 40"><path d="M20 5l4 10 10 1-8 7 3 11-9-6-9 6 3-11-8-7 10-1Z" fill="var(--apri)"/></svg>',
  people: '<svg viewBox="0 0 40 40"><circle cx="13" cy="14" r="5" fill="var(--sage)"/><circle cx="27" cy="14" r="5" fill="var(--apri)"/><circle cx="20" cy="25" r="5" fill="var(--rose)"/><path d="M13 14L27 14L20 25Z" stroke="var(--mute)" stroke-width="1.5" fill="none" stroke-dasharray="2 2"/></svg>',
  book: '<svg viewBox="0 0 40 40"><path d="M8 8h11a3 3 0 0 1 3 3v22a3 3 0 0 0-3-3H8Z" fill="var(--sage-l)" stroke="var(--sage-d)" stroke-width="2.2"/><path d="M32 8H22v25a3 3 0 0 1 3-3h7Z" fill="#fff" stroke="var(--sage-d)" stroke-width="2.2"/><path d="M26 14h3M26 18h3" stroke="var(--apri)" stroke-width="2" stroke-linecap="round"/></svg>',
  flag: '<svg viewBox="0 0 40 40"><path d="M11 34V7" stroke="var(--sage-d)" stroke-width="3" stroke-linecap="round"/><path d="M12 8h17l-4 6 4 6H12Z" fill="var(--apri)"/></svg>',
  candle: '<svg viewBox="0 0 40 40"><rect x="14" y="17" width="12" height="17" rx="2" fill="var(--sage-l)" stroke="var(--sage-d)" stroke-width="2"/><path d="M20 6c4 4 3 8 0 9-3-1-4-5 0-9Z" fill="var(--apri)"/></svg>',
  cal: '<svg viewBox="0 0 40 40"><rect x="6" y="9" width="28" height="25" rx="5" fill="#fff" stroke="var(--sage-d)" stroke-width="2.2"/><path d="M6 16h28" stroke="var(--sage-d)" stroke-width="2.2"/><circle cx="14" cy="23" r="2.2" fill="var(--apri)"/><circle cx="21" cy="23" r="2.2" fill="var(--sage)"/><circle cx="28" cy="28" r="2.2" fill="var(--rose)"/></svg>',
  food: '<svg viewBox="0 0 40 40"><circle cx="20" cy="22" r="12" fill="#fff" stroke="var(--sage-d)" stroke-width="2.2"/><circle cx="20" cy="22" r="6" fill="var(--sage-l)"/><path d="M17 6c2 2 4 2 6 0" stroke="var(--apri)" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>',
  drop: '<svg viewBox="0 0 40 40"><path d="M20 6c6 9 10 14 10 19a10 10 0 0 1-20 0c0-5 4-10 10-19Z" fill="var(--rose)"/><path d="M15 25a5 5 0 0 0 4 5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  mic: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  speak: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9Z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg>'
};
const navIco = {
  heute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 20c-1-6 0-10 6-13-1 6-3 10-6 13ZM12 20c-1-4-3-7-7-8 0 4 3 7 7 8Z"/></svg>',
  journal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3Z"/><path d="M9 9h6M9 13h4"/></svg>',
  kalender: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
  uebungen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.5-7 10-7 10Z"/></svg>',
  ich: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>'
};

/* ---------- Inhalte ---------- */
const MOODS = ['schwer', 'gedrückt', 'okay', 'gut', 'sehr gut'];
const ENERGY = ['leer', 'müde', 'mittel', 'wach', 'voller Kraft'];
const FEELINGS = ['ruhig', 'froh', 'dankbar', 'hoffnungsvoll', 'verbunden', 'traurig', 'ängstlich', 'unruhig', 'gereizt', 'wütend', 'einsam', 'überfordert', 'beschämt', 'eifersüchtig', 'leer'];
const BODY = ['entspannt', 'verspannt', 'Kopfschmerzen', 'Bauch/Verdauung', 'erschöpft', 'krank', 'Schmerzen', 'Herzklopfen', 'schwer zu atmen', 'Heißhunger'];
const SLEEPQ = ['erholsam', 'gut', 'okay', 'unruhig', 'schlecht', 'oft aufgewacht', 'schwer eingeschlafen', 'zu früh wach', 'Albträume'];
const MOVE = ['keine', 'wenig', 'Spaziergang', 'Sport', 'Yoga/Dehnen', 'viel auf den Beinen'];
const CARE = ['genug getrunken', 'regelmäßig gegessen', 'draußen gewesen', 'Zeit für mich', 'mit jemandem geredet', 'Bildschirmpause'];
const THEMES = ['Arbeit', 'Beziehung', 'Familie', 'Alltag', 'Selbstzweifel', 'Gesundheit', 'Geld', 'Freundschaften', 'Zukunft'];
const TRAPS = [['Katastrophisieren', 'Ich male mir das Schlimmste aus.'], ['Gedankenlesen', 'Ich glaube zu wissen, was andere denken.'], ['Schwarz-Weiß-Denken', 'Alles oder nichts, perfekt oder versagt.'], ['Personalisieren', 'Ich beziehe alles auf mich und gebe mir die Schuld.'], ['Muss-Sätze', '„Ich muss…“, „Ich sollte…“'], ['Positives abwerten', 'Was gut lief, zählt nicht.'], ['Verallgemeinern', '„Immer“, „nie“, „jedes Mal“.'], ['Gefühl = Fakt', 'Ich fühle mich wertlos, also bin ich es.'], ['Etikettieren', '„Ich bin so dumm / zu viel / nicht genug.“'], ['Hellsehen', 'Ich sage voraus, dass es schief geht.']];
const TRIGGERS = ['keine Antwort', 'Distanz', 'Kritik', 'Streit', 'Eifersucht', 'nicht gesehen werden', 'zu viel Nähe', 'Pläne abgesagt', 'Vergleich mit anderen'];
const IMPULSES = ['festhalten/klammern', 'viele Nachrichten', 'Rückzug', 'Mauern/Schweigen', 'Vorwürfe', 'kontrollieren', 'mich anpassen', 'gefallen wollen', 'Flucht/Schluss machen wollen', 'betäuben (Handy, Essen, …)'];
const NEEDS = ['Sicherheit', 'Nähe', 'Verlässlichkeit', 'Anerkennung', 'gesehen werden', 'Freiraum', 'Respekt', 'Ruhe', 'Trost'];
const EAT_WHY = ['Hunger', 'Appetit/Genuss', 'Stress', 'Belohnung', 'Trost', 'Langeweile', 'Müdigkeit', 'Gewohnheit', 'Gesellschaft', 'Zyklus/Heißhunger'];
const EAT_HOW = ['regelmäßig', 'ausgewogen', 'achtsam genossen', 'nebenbei', 'hastig', 'Mahlzeit ausgelassen', 'zu viel', 'zu wenig'];
const SWEET = ['nichts Süßes', 'ein bisschen', 'mehrmals', 'viel'];
const BLEED = ['keine', 'Schmierblutung', 'leicht', 'mittel', 'stark', 'sehr stark'];
const CYC_SYM = ['Krämpfe', 'Rückenschmerzen', 'Kopfschmerzen', 'Brustspannen', 'Blähbauch', 'Heißhunger', 'Müdigkeit', 'Stimmungsschwankungen', 'gereizt', 'traurig', 'Pickel', 'Libido hoch', 'Libido niedrig', 'Eisprungschmerz'];
const CONTRA = ['keine', 'Pille', 'Minipille', 'Hormonspirale', 'Kupferspirale/-kette', 'Vaginalring', 'Implantat', 'Spritze', 'Kondom', 'NFP/Zyklusbeobachtung'];
const AFFIRM = ['Ich darf freundlich mit mir sein, gerade wenn es schwer ist.', 'Mein Wert hängt nicht von meiner Leistung ab.', 'Ich muss heute nicht alles schaffen.', 'Ich darf Bedürfnisse haben und sie aussprechen.', 'Fehler machen mich menschlich, nicht wertlos.', 'Ich bin genug, so wie ich gerade bin.', 'Ich darf Nähe wollen und trotzdem bei mir bleiben.', 'Meine Gefühle sind Botschaften, keine Urteile.', 'Ich spreche mit mir wie mit einer guten Freundin.', 'Ein Gedanke ist kein Fakt.', 'Ich darf Grenzen setzen und geliebt werden.', 'Kleine Schritte zählen.', 'Ich darf mir Zeit lassen.', 'Ich bin nicht allein mit dem, was ich fühle.', 'Ich vertraue darauf, dass ich lernen und wachsen kann.', 'Es ist mutig, sich selbst anzuschauen.', 'Ich darf Pausen machen, ohne sie mir zu verdienen.', 'Ich bin nicht zu viel. Ich bin nicht zu wenig.', 'Heute wähle ich Sanftheit statt Strenge.', 'Ich darf mich selbst halten, wenn niemand anderes es tut.', 'Was ich fühle, ergibt Sinn, wenn ich meine Geschichte kenne.'];
const IDEAS = [['Draußen', 'Geh heute einen Weg, den du noch nie gegangen bist.'], ['Draußen', 'Mach einen Sonnenaufgangs- oder Sonnenuntergangsspaziergang.'], ['Draußen', 'Besuche einen Park oder Wald, in dem du noch nie warst.'], ['Draußen', 'Barfuß über Gras laufen, auch nur zwei Minuten.'], ['Kultur', 'Besuche ein Museum in deiner Stadt, in dem du noch nie warst.'], ['Kultur', 'Geh allein ins Kino, ganz bewusst als Date mit dir.'], ['Kultur', 'Leih dir in der Bücherei ein Buch aus einem ganz neuen Thema.'], ['Kultur', 'Schau dir eine Lesung, ein Konzert oder Theater an.'], ['Genuss', 'Probier ein Café aus, in dem du noch nie warst.'], ['Genuss', 'Koch ein Rezept aus einem Land, dessen Küche du nicht kennst.'], ['Genuss', 'Kauf dir auf dem Markt eine Frucht, die du noch nie gegessen hast.'], ['Genuss', 'Deck dir den Tisch schön, nur für dich.'], ['Kreativ', 'Mal, zeichne oder kritzle 15 Minuten ohne Ziel.'], ['Kreativ', 'Mach eine Fotoserie zum Thema „Grün in meiner Stadt“.'], ['Kreativ', 'Schreib einen Brief an dein zukünftiges Ich.'], ['Kreativ', 'Stell eine Playlist für deine Stimmung zusammen.'], ['Verbindung', 'Ruf jemanden an, an den du lange nicht gedacht hast.'], ['Verbindung', 'Schreib einem Menschen, warum du ihn schätzt.'], ['Verbindung', 'Verabrede dich zu einem Spaziergang statt zu einem Kaffee.'], ['Verbindung', 'Mach einem fremden Menschen ein ehrliches Kompliment.'], ['Körper', 'Probier eine Yoga- oder Tanzstunde aus.'], ['Körper', 'Geh schwimmen oder in die Sauna.'], ['Körper', 'Tanz zu drei Liedern allein in deiner Küche.'], ['Körper', 'Mach eine Woche lang jeden Tag 10 Minuten Dehnen.'], ['Seele', 'Verbring eine Stunde ganz ohne Handy.'], ['Seele', 'Räum eine Schublade auf und spür, was du loslässt.'], ['Seele', 'Pflanze etwas, ein Kraut oder eine Blume.'], ['Seele', 'Besuche einen stillen Ort: Kirche, Kapelle, See, Aussichtspunkt.']];
const RITUALS = [
  {id: 'abend', title: 'Abendritual', dur: 15, sound: 'feuer', why: 'Ein fester Abschluss zeigt deinem Nervensystem: Der Tag darf jetzt enden.', steps: ['Zünde eine Kerze an oder dimme das Licht.', 'Mach dir einen Tee oder ein warmes Getränk.', 'Mach Musik an oder lass auf dem Fernseher ein Kaminfeuer laufen.', 'Drei tiefe Atemzüge, länger aus als ein.', 'Schreib 5 Minuten in dein Abend-Journal.', 'Notiere drei Dinge, die du heute gut gemacht hast.'], next: 'journal-abend'},
  {id: 'morgen', title: 'Morgenritual', dur: 10, sound: 'wald', why: 'Ein sanfter Start, bevor die Welt nach dir greift.', steps: ['Trink ein großes Glas Wasser.', 'Öffne das Fenster und atme dreimal tief.', 'Noch kein Handy, keine Nachrichten.', 'Spür kurz in deinen Körper: Wie geht es mir?', 'Schreib 5 Minuten Morgenseiten.', 'Setz dir eine Intention für heute.'], next: 'journal-morgen'},
  {id: 'bad', title: 'Entspannungsbad', dur: 30, sound: 'regen', why: 'Wärme beruhigt den Körper, und ein entspannter Körper macht den Kopf weicher.', steps: ['Lass dir ein warmes Bad ein, gern mit Salz oder Öl.', 'Zünde eine Kerze oder ein Räucherstäbchen an.', 'Leg das Handy weg oder nutze es nur für Juji.', 'Spür das Wasser auf der Haut. Atme langsam.', 'Wenn du magst: Beantworte eine Journal-Frage im Kopf oder sprich sie ein.'], next: 'journal-frei'},
  {id: 'duft', title: 'Duft- & Räucherritual', dur: 10, sound: 'schale', why: 'Düfte wirken direkt auf das Gefühlszentrum im Gehirn.', steps: ['Wähle einen Duft: Lavendel zum Beruhigen, Orange für Leichtigkeit, Salbei oder Palo Santo zum Klären.', 'Schalte den Diffuser an oder entzünde ein Räucherstäbchen.', 'Setz eine Intention: Was darf gehen, was darf kommen?', 'Geh langsam durch deinen Raum und atme.', 'Schreib einen Satz dazu in dein Journal.'], next: 'journal-frei'},
  {id: 'feuer', title: 'Kaminfeuer-Abend', dur: 20, sound: 'feuer', why: 'Feuer schauen ist eines der ältesten Rituale der Menschheit.', steps: ['Mach das Licht aus und eine Decke bereit.', 'Lass Kaminfeuer laufen: hier in der App oder als Video auf dem Fernseher.', 'Schau einfach ins Feuer, ohne etwas zu müssen.', 'Wenn Gedanken kommen: Lass sie wie Funken aufsteigen.'], link: ['Kaminfeuer auf YouTube', 'https://www.youtube.com/results?search_query=kaminfeuer+knistern'], next: 'journal-frei'},
  {id: 'spaziergang', title: 'Achtsamer Spaziergang', dur: 20, sound: '', why: 'Neue Wege setzen neue Reize, Bewegung baut Stress ab.', steps: ['Nimm heute bewusst einen anderen Weg als sonst.', 'Lass Kopfhörer weg, hör die Umgebung.', 'Such fünf Dinge, die dir noch nie aufgefallen sind.', 'Spür bei jedem Schritt den Boden.'], next: 'journal-frei'},
  {id: 'mond', title: 'Mond-Ritual', dur: 15, sound: 'schale', why: 'Der Mondrhythmus gibt einen schönen Anlass, innezuhalten.', steps: ['Neumond: Schreib Wünsche und Intentionen auf.', 'Vollmond: Schreib auf, was du loslassen willst, und zerreiß oder verbrenne den Zettel sicher.', 'Zünde dazu eine Kerze an.', 'Bedanke dich bei dir für den letzten Zyklus.'], next: 'journal-frei'}
];
const JPROMPTS = {
  morgen: ['Wie fühle ich mich gerade, ehrlich?', 'Was wünsche ich mir heute für mich?', 'Worauf freue ich mich?', 'Was darf heute leicht sein?', 'Welche Haltung möchte ich mitnehmen?'],
  abend: ['Was hat mich heute berührt?', 'Worauf bin ich stolz?', 'Was hat mich gestresst, und was habe ich gebraucht?', 'Was darf ich heute loslassen?', 'Wofür bin ich dankbar?'],
  frei: ['Was beschäftigt mich gerade am meisten?', 'Wenn ich ganz ehrlich bin…', 'Was würde mein jüngeres Ich mir jetzt sagen?', 'Was brauche ich gerade wirklich?', 'Welches Muster habe ich heute an mir bemerkt?']
};
const PERIODS = [['tag', 'Heute'], ['woche', 'Diese Woche'], ['monat', 'Dieser Monat'], ['jahr', 'Dieses Jahr'], ['wunsch', 'Wünsche & Träume']];
const hashStr = (s, salt = 0) => { let h = salt; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const seedPick = (arr, salt = 0, day = today()) => arr[hashStr(day, salt) % arr.length];

/* ---------- Übungen ---------- */
const EX = {
  gedanke: {type: 'gedanke', group: 'Gedanken', title: 'Gedankentagebuch', ico: 'cloud', sub: 'Gedanken prüfen (KVT)', steps: [
    {t: 'Was ist passiert?', p: 'Beschreibe kurz und sachlich die Situation, wie eine Kamera sie sehen würde.', f: [{k: 'situation', kind: 'text', ph: 'z. B. Er hat seit Stunden nicht geantwortet.'}]},
    {t: 'Was fühlst du?', p: 'Wähle deine Gefühle und wie stark sie sind.', f: [{k: 'gefuehle', kind: 'chips', opts: FEELINGS}, {k: 'staerke', kind: 'range', label: 'Stärke', min: 0, max: 100, def: 50, unit: '%'}]},
    {t: 'Welcher Gedanke war da?', p: 'Der erste, automatische Gedanke. Oft ein Satz über dich, andere oder die Zukunft.', f: [{k: 'gedanke', kind: 'text', ph: 'z. B. Ich bin ihm nicht wichtig.'}, {k: 'glaube', kind: 'range', label: 'Wie sehr glaubst du ihn?', min: 0, max: 100, def: 70, unit: '%'}]},
    {t: 'Gibt es eine Denkfalle?', p: 'Unser Kopf nimmt Abkürzungen. Erkennst du eine oder mehrere davon?', f: [{k: 'fallen', kind: 'traps'}]},
    {t: 'Prüfen', p: 'Was spricht dafür, was dagegen? Und was würdest du einer guten Freundin sagen?', f: [{k: 'dafuer', kind: 'text', label: 'Was spricht dafür?'}, {k: 'dagegen', kind: 'text', label: 'Was spricht dagegen?'}, {k: 'freundin', kind: 'text', label: 'Was würde ich einer Freundin sagen?'}]},
    {t: 'Ein ausgewogener Blick', p: 'Formuliere einen Gedanken, der wahr und freundlich ist.', f: [{k: 'neu', kind: 'text', ph: 'z. B. Er ist vielleicht beschäftigt. Mein Wert hängt nicht an einer Nachricht.'}, {k: 'danach', kind: 'range', label: 'Wie stark ist das Gefühl jetzt?', min: 0, max: 100, def: 40, unit: '%'}, {k: 'themen', kind: 'chips', label: 'Lebensbereich', opts: THEMES}]}
  ], done: 'Gut gemacht. Du hast einem Gedanken zugehört, statt ihm einfach zu folgen.'},
  staerken: {type: 'selbst', group: 'Selbstwert', title: 'Selbstwert-Tagebuch', ico: 'star2', sub: 'Was heute gut war, auch das Kleine', steps: [
    {t: 'Drei Dinge', p: 'Was hast du heute gut gemacht? Auch Kleinigkeiten zählen: aufgestanden, Grenze gesetzt, durchgeatmet.', f: [{k: 'gut1', kind: 'line', label: '1.'}, {k: 'gut2', kind: 'line', label: '2.'}, {k: 'gut3', kind: 'line', label: '3.'}]},
    {t: 'Deine Stärken', p: 'Welche Eigenschaften von dir zeigen sich darin?', f: [{k: 'staerke', kind: 'chips', opts: ['mutig', 'fürsorglich', 'ehrlich', 'geduldig', 'kreativ', 'ausdauernd', 'humorvoll', 'klug', 'loyal', 'achtsam', 'stark', 'warmherzig']}, {k: 'warum', kind: 'line', label: 'Woran sieht man das?'}]},
    {t: 'Dankbarkeit', p: 'Wofür bist du heute dankbar, an dir oder in deinem Leben?', f: [{k: 'dank', kind: 'text'}]}
  ], done: 'Das alles bist du. Schön, dass du es gesehen hast.'},
  brief: {type: 'selbst', group: 'Selbstmitgefühl', title: 'Mitfühlender Brief', ico: 'heart', sub: 'Schreib dir wie eine liebevolle Freundin', steps: [
    {t: 'Was belastet dich?', p: 'Wofür kritisierst du dich gerade, oder was an dir fällt dir schwer anzunehmen?', f: [{k: 'thema', kind: 'text'}]},
    {t: 'Die liebevolle Freundin', p: 'Stell dir eine Person vor, die dich bedingungslos annimmt, weise, warm und geduldig. Sie kennt deine Geschichte. Was würde sie dir schreiben?', f: [{k: 'brief', kind: 'text', ph: 'Meine Liebe, …', big: true}]},
    {t: 'Nachklingen', p: 'Lies den Brief langsam noch einmal. Welcher Satz berührt dich am meisten?', f: [{k: 'kern', kind: 'line'}]}
  ], done: 'Dein Brief ist gespeichert. Lies ihn, wenn die strenge Stimme laut wird.'},
  kritiker: {type: 'selbst', group: 'Innere Anteile', title: 'Kritikerin & innere Freundin', ico: 'people', sub: 'Mit inneren Stimmen arbeiten (Schematherapie)', steps: [
    {t: 'Die kritische Stimme', p: 'Was sagt sie genau? Schreib es wörtlich auf.', f: [{k: 'kritik', kind: 'text', ph: 'z. B. Du bist zu empfindlich.'}]},
    {t: 'Woher kennst du sie?', p: 'Klingt die Stimme nach jemandem aus deiner Geschichte? Wovor wollte sie dich früher vielleicht schützen?', f: [{k: 'herkunft', kind: 'text'}, {k: 'schutz', kind: 'line', label: 'Wovor will sie mich schützen?'}]},
    {t: 'Das verletzte innere Kind', p: 'Wie fühlt sich der jüngere Teil in dir, wenn er das hört? Was hätte er gebraucht?', f: [{k: 'kind', kind: 'text'}, {k: 'beduerfnis', kind: 'chips', opts: NEEDS}]},
    {t: 'Die gesunde Erwachsene', p: 'Jetzt spricht die starke, liebevolle Erwachsene in dir. Sie antwortet der Kritikerin und tröstet das Kind.', f: [{k: 'antwort', kind: 'text', big: true}]}
  ], done: 'Du hast heute eine neue Stimme gestärkt. Das ist echte innere Arbeit.'},
  bindung: {type: 'beziehung', group: 'Beziehung', title: 'Beziehungsmoment verstehen', ico: 'link', sub: 'Bindungsmuster erkennen und unterbrechen', steps: [
    {t: 'Was ist passiert?', p: 'Beschreibe den Moment in der Beziehung (Partner, Familie, Freundschaft).', f: [{k: 'situation', kind: 'text'}, {k: 'ausloeser', kind: 'chips', label: 'Auslöser', opts: TRIGGERS}]},
    {t: 'Im Körper & im Herzen', p: 'Was hast du gefühlt und wo im Körper?', f: [{k: 'gefuehle', kind: 'chips', opts: FEELINGS}, {k: 'koerper', kind: 'line', label: 'Wo im Körper?', ph: 'z. B. Enge in der Brust'}]},
    {t: 'Mein Impuls', p: 'Was wolltest du tun oder hast du getan? Hier zeigt sich oft das Bindungsmuster.', f: [{k: 'impuls', kind: 'chips', opts: IMPULSES}]},
    {t: 'Die alte Geschichte', p: 'Kennst du dieses Gefühl von früher? Woran erinnert es dich?', f: [{k: 'frueher', kind: 'text'}]},
    {t: 'Der Kreislauf', p: 'Systemischer Blick: Wenn die andere Person diesen Moment beschreiben würde, was würde sie über dein Verhalten sagen? Und was tut sie dann meist?', f: [{k: 'andere', kind: 'text', ph: 'z. B. Wenn ich nachhake, zieht er sich zurück, dann hake ich noch mehr nach…'}]},
    {t: 'Bedürfnis & nächster Schritt', p: 'Welches Bedürfnis steckt darunter? Was kannst du dir selbst geben, und was möchtest du klar und freundlich ansprechen?', f: [{k: 'beduerfnis', kind: 'chips', opts: NEEDS}, {k: 'selbst', kind: 'line', label: 'Das gebe ich mir selbst:'}, {k: 'ich', kind: 'text', label: 'Ich-Botschaft', ph: 'Ich fühle mich …, wenn …, weil mir … wichtig ist. Ich wünsche mir …'}]}
  ], done: 'Muster zu sehen ist der erste Schritt, sie zu verändern. Du warst gerade sehr ehrlich.'},
  team: {type: 'beziehung', group: 'Systemisch', title: 'Inneres Team', ico: 'people', sub: 'Welche Stimmen sprechen in dir? (Schulz von Thun)', steps: [
    {t: 'Das Thema', p: 'Bei welcher Frage oder Entscheidung bist du hin- und hergerissen?', f: [{k: 'thema', kind: 'text'}]},
    {t: 'Die Stimmen', p: 'Gib jeder inneren Stimme einen Namen und lass sie kurz sprechen. z. B. „Die Ängstliche: Bleib lieber, sonst bist du allein.“', f: [{k: 's1', kind: 'line', label: 'Stimme 1'}, {k: 's2', kind: 'line', label: 'Stimme 2'}, {k: 's3', kind: 'line', label: 'Stimme 3'}, {k: 's4', kind: 'line', label: 'Stimme 4 (wenn da)'}]},
    {t: 'Was brauchen sie?', p: 'Jede Stimme will etwas Gutes für dich. Was ist das jeweils?', f: [{k: 'brauchen', kind: 'text'}]},
    {t: 'Du als Teamchefin', p: 'Du hörst alle an und entscheidest. Was ist dein Weg, der möglichst viele Stimmen berücksichtigt?', f: [{k: 'entscheidung', kind: 'text'}]}
  ], done: 'Alle Stimmen gehören zu dir, und du darfst die Leitung übernehmen.'},
  familie: {type: 'beziehung', group: 'Systemisch', title: 'Familienmuster', ico: 'people', sub: 'Was du mitbekommen hast und behalten willst', steps: [
    {t: 'Familienregeln', p: 'Welche Sätze oder unausgesprochenen Regeln gab es in deiner Familie über Liebe, Leistung, Streit, Essen oder Gefühle?', f: [{k: 'regeln', kind: 'text', ph: 'z. B. Man zeigt keine Schwäche. Süßes gibt es als Belohnung.'}]},
    {t: 'Wer noch?', p: 'Wer in deiner Familie hat ähnlich gefühlt oder reagiert wie du heute?', f: [{k: 'wer', kind: 'text'}]},
    {t: 'Behalten & zurückgeben', p: 'Was davon ist ein Geschenk, das du behältst? Was darfst du respektvoll zurückgeben?', f: [{k: 'behalten', kind: 'text', label: 'Das behalte ich:'}, {k: 'zurueck', kind: 'text', label: 'Das gebe ich zurück:'}]},
    {t: 'Kleines Ritual', p: 'Schreib einen Satz, mit dem du das Alte würdigst und loslässt. Du kannst ihn laut sagen oder auf Papier schreiben und verbrennen oder vergraben.', f: [{k: 'ritual', kind: 'line', ph: 'z. B. Ich ehre, was ihr getragen habt. Ich gehe meinen eigenen Weg.'}]}
  ], done: 'Du würdigst deine Herkunft und wählst deinen eigenen Weg.'},
  erden: {type: 'achtsam', group: 'Achtsamkeit', title: '5-4-3-2-1 Erdung', ico: 'wind', sub: 'Zurück ins Hier und Jetzt', steps: [
    {t: '5 Dinge, die du siehst', p: 'Schau dich langsam um. Nenne sie innerlich oder schreib sie auf.', f: [{k: 'sehen', kind: 'line'}]},
    {t: '4 Dinge, die du spürst', p: 'Füße am Boden, Stoff auf der Haut, Luft…', f: [{k: 'spueren', kind: 'line'}]},
    {t: '3 Dinge, die du hörst', p: 'Nah und fern.', f: [{k: 'hoeren', kind: 'line'}]},
    {t: '2 Dinge, die du riechst', p: 'Oder zwei Gerüche, die du magst.', f: [{k: 'riechen', kind: 'line'}]},
    {t: '1 Ding, das du schmeckst', p: 'Und dann ein tiefer, langsamer Atemzug.', f: [{k: 'schmecken', kind: 'line'}]}
  ], done: 'Du bist hier. Du bist sicher in diesem Moment.'},
  koerper: {type: 'achtsam', group: 'Achtsamkeit', title: 'Mini-Bodyscan', ico: 'wind', sub: 'Den Körper freundlich wahrnehmen', steps: [
    {t: 'Ankommen', p: 'Setz oder leg dich bequem hin. Schließe die Augen, wenn du magst, und atme dreimal tief aus.', f: []},
    {t: 'Kopf & Schultern', p: 'Spür Stirn, Kiefer, Nacken und Schultern. Darf etwas weicher werden?', f: []},
    {t: 'Brust & Bauch', p: 'Spür, wie sich der Atem bewegt. Nichts muss anders sein.', f: []},
    {t: 'Beine & Füße', p: 'Spür den Kontakt zum Boden. Er trägt dich.', f: []},
    {t: 'Was hast du bemerkt?', p: 'Optional: eine kurze Notiz.', f: [{k: 'notiz', kind: 'line'}]}
  ], done: 'Danke an deinen Körper, der dich jeden Tag trägt.'},
  essdruck: {type: 'achtsam', group: 'Essen & Körper', title: 'Wenn der Süßhunger kommt', ico: 'food', sub: 'Innehalten statt automatisch belohnen', steps: [
    {t: 'Kurz anhalten', p: 'Du musst nichts verbieten. Halte nur 60 Sekunden inne und atme. Was ist gerade los?', f: [{k: 'situation', kind: 'text'}]},
    {t: 'Welcher Hunger ist es?', p: 'Körperhunger kommt langsam und jedes Essen passt. Gefühlshunger kommt plötzlich und will etwas Bestimmtes.', f: [{k: 'anlass', kind: 'chips', opts: EAT_WHY}, {k: 'gefuehle', kind: 'chips', label: 'Gefühle', opts: FEELINGS}]},
    {t: 'Was brauchst du wirklich?', p: 'Belohnung, Trost, Pause, Nähe? Was könnte das Bedürfnis noch erfüllen?', f: [{k: 'beduerfnis', kind: 'chips', opts: ['Pause', 'Trost', 'Belohnung', 'Nähe', 'Energie', 'Ablenkung', 'Ruhe', 'Freude']}, {k: 'alternative', kind: 'chips', label: 'Was ich stattdessen probiere', opts: ['Tee', 'Spaziergang', 'Atemkreis', 'jemanden anrufen', 'Bad/Dusche', 'Musik', 'Journal', '10 Minuten hinlegen', 'trotzdem genießen, bewusst']}]},
    {t: 'Freundlich entscheiden', p: 'Was immer du jetzt tust: Tu es bewusst und ohne Schuld. Wie entscheidest du dich?', f: [{k: 'entscheidung', kind: 'line'}]}
  ], done: 'Ob mit oder ohne Süßes: Du hast hingeschaut. Das verändert mit der Zeit das Muster.'}  ,
  panik: {type: 'angst', group: 'Ängste & Sorgen', title: 'Akute Angst & Panik', ico: 'wind', sub: 'Schritt für Schritt durch die Welle', steps: [
    {t: 'Du bist sicher', p: 'Was du gerade spürst, ist Angst. Sie fühlt sich schlimm an, ist aber nicht gefährlich. Dein Körper schlägt Alarm, obwohl keine Gefahr da ist. Die Welle geht vorbei, meist innerhalb weniger Minuten.', f: []},
    {t: 'Lang ausatmen', p: 'Atme 4 Sekunden ein und 6 bis 8 Sekunden aus, als würdest du durch einen Strohhalm pusten. Wiederhole das fünfmal. Das lange Ausatmen beruhigt dein Nervensystem.', f: []},
    {t: 'Im Hier ankommen', p: 'Drück die Füße fest in den Boden. Nenne laut oder leise 5 Dinge, die du siehst, 4, die du hörst, 3, die du spürst.', f: []},
    {t: 'Dem Körper helfen', p: 'Halte die Hände unter kaltes Wasser oder lege etwas Kühles in den Nacken. Sag dir: „Das ist nur Angst. Ich lasse sie da sein, sie darf vorbeiziehen.“', f: [{k: 'hilfe', kind: 'chips', label: 'Was hat geholfen?', opts: ['Ausatmen', 'Erdung', 'kaltes Wasser', 'Bewegung', 'jemanden anrufen', 'Musik', 'Satz sagen']}]},
    {t: 'Wie ist es jetzt?', p: 'Die Angst ist vielleicht noch da, aber du hast sie durchgestanden. Das ist stark.', f: [{k: 'staerke_vorher', kind: 'range', label: 'Angst vorher', min: 0, max: 10, def: 8}, {k: 'staerke_nachher', kind: 'range', label: 'Angst jetzt', min: 0, max: 10, def: 5}, {k: 'ausloeser', kind: 'line', label: 'Gab es einen Auslöser?'}]}
  ], done: 'Du hast die Welle durchgestanden. Jedes Mal lernt dein Körper: Ich bin sicher.'},
  angsttagebuch: {type: 'angst', group: 'Ängste & Sorgen', title: 'Angst-Tagebuch', ico: 'cloud', sub: 'Befürchtung und Wirklichkeit vergleichen', steps: [
    {t: 'Die Situation', p: 'Wann und wo kam die Angst?', f: [{k: 'situation', kind: 'text'}, {k: 'staerke', kind: 'range', label: 'Wie stark?', min: 0, max: 10, def: 6}]},
    {t: 'Der Körper', p: 'Was hast du im Körper gespürt?', f: [{k: 'koerper', kind: 'chips', opts: ['Herzrasen', 'Enge in der Brust', 'Übelkeit', 'Zittern', 'Schwitzen', 'Schwindel', 'Kloß im Hals', 'Atemnot', 'Bauchschmerzen', 'Erstarren']}]},
    {t: 'Die Befürchtung', p: 'Was genau hast du befürchtet, was passiert? Schreib den schlimmsten Gedanken auf.', f: [{k: 'befuerchtung', kind: 'text', ph: 'z. B. Ich muss mich übergeben und alle sehen es.'}, {k: 'glaube', kind: 'range', label: 'Wie sicher warst du dir?', min: 0, max: 100, def: 80, unit: '%'}]},
    {t: 'Was hast du getan?', p: 'Ehrlich und ohne Urteil: Wie bist du mit der Angst umgegangen?', f: [{k: 'verhalten', kind: 'chips', opts: ['vermieden', 'geflüchtet', 'ausgehalten', 'abgelenkt', 'Sicherheitsverhalten (z. B. Tabletten, Ausgang im Blick)', 'Hilfe geholt', 'gegrübelt']}]},
    {t: 'Was ist wirklich passiert?', p: 'Ist die Befürchtung eingetreten? Wie schlimm war es tatsächlich?', f: [{k: 'wirklich', kind: 'text'}, {k: 'lernen', kind: 'line', label: 'Was lerne ich daraus?'}]}
  ], done: 'Je öfter du Befürchtung und Wirklichkeit vergleichst, desto leiser wird die Angst.'},
  mutleiter: {type: 'angst', group: 'Ängste & Sorgen', title: 'Mutleiter', ico: 'flag', sub: 'Angst in kleinen Stufen überwinden', steps: [
    {t: 'Wovor hast du Angst?', p: 'Angst wird kleiner, wenn wir uns ihr Schritt für Schritt stellen, statt sie zu vermeiden. Welche Angst möchtest du angehen?', f: [{k: 'angst', kind: 'text'}]},
    {t: 'Deine Leiter', p: 'Schreib Situationen von leicht bis schwer auf. Die erste sollte machbar sein, etwa 2 von 10.', f: [{k: 'stufe1', kind: 'line', label: 'Stufe 1 (leicht)'}, {k: 'stufe2', kind: 'line', label: 'Stufe 2'}, {k: 'stufe3', kind: 'line', label: 'Stufe 3'}, {k: 'stufe4', kind: 'line', label: 'Stufe 4'}, {k: 'stufe5', kind: 'line', label: 'Stufe 5 (schwer)'}]},
    {t: 'So übst du', p: 'Bleib in der Situation, bis die Angst spürbar sinkt, oft nach 10 bis 30 Minuten. Lass Sicherheitsverhalten möglichst weg. Wiederhole eine Stufe, bis sie leicht wird, dann geh zur nächsten. Lob dich für jeden Versuch.', f: [{k: 'start', kind: 'line', label: 'Mit welcher Stufe beginne ich, und wann?'}]}
  ], done: 'Deine Mutleiter steht. Plane die erste Stufe gern im Kalender ein.'},
  sorgenzeit: {type: 'angst', group: 'Ängste & Sorgen', title: 'Sorgenzeit', ico: 'book', sub: 'Sorgen parken statt den ganzen Tag wälzen', steps: [
    {t: 'Sorgen sammeln', p: 'Schreib alle Sorgen auf, die dich gerade beschäftigen. Hier sind sie gut aufgehoben.', f: [{k: 'sorgen', kind: 'text', big: true}]},
    {t: 'Kann ich etwas tun?', p: 'Geh die Sorgen durch. Bei welchen kannst du etwas tun? Was ist der nächste kleine Schritt?', f: [{k: 'schritte', kind: 'text', ph: 'Sorge → nächster Schritt'}]},
    {t: 'Loslassen, was ich nicht ändern kann', p: 'Für den Rest: Stell dir vor, du legst diese Sorgen in eine Kiste und stellst sie ins Regal. Du darfst sie morgen wieder anschauen.', f: [{k: 'satz', kind: 'chips', opts: ['Ich kann nicht alles kontrollieren.', 'Ich kümmere mich darum, wenn es so weit ist.', 'Ich vertraue darauf, dass ich damit umgehen kann.', 'Jetzt ist jetzt.']}, {k: 'zeit', kind: 'line', label: 'Meine feste Sorgenzeit morgen (15 Minuten)', ph: 'z. B. 18:00 Uhr'}]}
  ], done: 'Deine Sorgen sind geparkt. Wenn sie tagsüber kommen, sag ihnen: Später, in meiner Sorgenzeit.'},
  gruebeln: {type: 'angst', group: 'Ängste & Sorgen', title: 'Grübelstopp', ico: 'cloud', sub: 'Aus dem Gedankenkarussell aussteigen', steps: [
    {t: 'Worüber kreist du?', p: 'Benenne das Thema in einem Satz.', f: [{k: 'thema', kind: 'line'}]},
    {t: 'Lösen oder Kreisen?', p: 'Hast du in den letzten 10 Minuten eine Lösung gefunden oder dich besser gefühlt? Wenn nicht, ist es Grübeln, und Grübeln hilft nicht.', f: [{k: 'art', kind: 'chips', opts: ['Ich komme zu einer Lösung', 'Ich drehe mich im Kreis', 'Ich frage immer „Warum?“', 'Ich male mir Szenarien aus']}]},
    {t: 'Eine bessere Frage', p: 'Ersetze „Warum?“ durch „Was kann ich jetzt tun?“ oder „Was brauche ich gerade?“', f: [{k: 'frage', kind: 'text'}]},
    {t: 'Aufmerksamkeit umlenken', p: 'Gib deinem Kopf etwas anderes zu tun, etwas mit den Sinnen oder dem Körper.', f: [{k: 'umlenken', kind: 'chips', opts: ['Spaziergang', 'Musik', 'Duschen', 'Aufräumen', 'Kochen', 'jemanden anrufen', 'Atemkreis', 'Malen', 'Tanzen']}]}
  ], done: 'Gedanken sind wie Wolken. Du musst nicht jeder hinterherlaufen.'},
  annehmen: {type: 'angst', group: 'Ängste & Sorgen', title: 'Angst annehmen', ico: 'heart', sub: 'Raum geben statt bekämpfen (ACT)', steps: [
    {t: 'Benennen', p: 'Sag dir: „Ich bemerke, dass gerade Angst da ist.“ Allein das Benennen schafft etwas Abstand.', f: [{k: 'gefuehl', kind: 'chips', opts: FEELINGS}]},
    {t: 'Im Körper finden', p: 'Wo sitzt das Gefühl? Wenn es eine Form, Farbe oder Größe hätte, wie sähe es aus?', f: [{k: 'form', kind: 'line', ph: 'z. B. ein grauer Stein im Bauch'}]},
    {t: 'Raum geben', p: 'Atme in diese Stelle hinein, als würdest du um das Gefühl herum Platz machen. Du musst es nicht mögen. Lass es nur da sein.', f: []},
    {t: 'Gedanken entschärfen', p: 'Nimm deinen Angstgedanken und setze davor: „Ich habe den Gedanken, dass …“ Merkst du, wie er etwas leiser wird?', f: [{k: 'gedanke', kind: 'line', label: 'Ich habe den Gedanken, dass …'}]},
    {t: 'Trotzdem losgehen', p: 'Was ist dir wichtig, auch wenn die Angst da ist? Welcher kleine Schritt in diese Richtung ist heute möglich?', f: [{k: 'wert', kind: 'chips', opts: ['Verbindung', 'Freiheit', 'Liebe', 'Mut', 'Gesundheit', 'Familie', 'Freude', 'Wachstum', 'Ehrlichkeit']}, {k: 'schritt', kind: 'line', label: 'Mein kleiner Schritt'}]}
  ], done: 'Du hast der Angst Raum gegeben, ohne dich von ihr steuern zu lassen.'},
  phobie: {type: 'angst', group: 'Ängste & Sorgen', title: 'Woher kommt meine Angst?', ico: 'people', sub: 'Den Ursprung einer Phobie verstehen', steps: [
    {t: 'Bevor du beginnst', p: 'Diese Übung kann alte Erinnerungen berühren. Geh nur so weit, wie es sich gut anfühlt. Wenn es zu viel wird, hör auf und mach die Übung „Akute Angst“. Phobien lassen sich mit therapeutischer Unterstützung, vor allem Konfrontationstherapie, sehr gut behandeln.', f: []},
    {t: 'Wovor hast du Angst?', p: 'Beschreibe deine Angst und wie sie dein Leben einschränkt.', f: [{k: 'angst', kind: 'text', ph: 'z. B. Ich habe extreme Angst, mich zu übergeben oder andere dabei zu sehen.'}, {k: 'vermeiden', kind: 'line', label: 'Was vermeidest du deshalb?'}]},
    {t: 'Die erste Erinnerung', p: 'Wann hat die Angst angefangen? Gibt es eine Szene, die dir einfällt? Ein paar Stichworte reichen.', f: [{k: 'erinnerung', kind: 'text', ph: 'z. B. Ich habe als Kind gesehen, wie ein Familienmitglied betrunken im Garten erbrochen hat.'}, {k: 'alter', kind: 'line', label: 'Wie alt warst du ungefähr?'}]},
    {t: 'Das Kind von damals', p: 'Was hat das Kind damals gefühlt? Was hätte es gebraucht, und was hat ihm gefehlt?', f: [{k: 'gefuehl', kind: 'chips', opts: ['Ekel', 'Schreck', 'Hilflosigkeit', 'Scham', 'Angst um die Person', 'allein gelassen', 'Kontrollverlust']}, {k: 'brauchte', kind: 'chips', label: 'Es hätte gebraucht', opts: ['Schutz', 'Erklärung', 'jemanden, der es wegbringt', 'Trost', 'Sicherheit', 'Halt']}]},
    {t: 'Dein erwachsenes Ich kommt dazu', p: 'Stell dir vor, du gehst als die Erwachsene von heute in diese Szene. Du nimmst das Kind an die Hand, bringst es an einen sicheren Ort und erklärst ihm, was passiert ist. Was sagst du ihm?', f: [{k: 'erwachsene', kind: 'text', big: true}]},
    {t: 'Was du heute weißt', p: 'Was weißt du heute, was das Kind damals nicht wissen konnte?', f: [{k: 'wissen', kind: 'text', ph: 'z. B. Erbrechen ist unangenehm, aber nicht gefährlich. Die Person war krank vom Alkohol. Das war nicht meine Verantwortung.'}]},
    {t: 'Nächster Schritt', p: 'Verstehen ist der erste Schritt. Der zweite ist, der Angst in kleinen Stufen zu begegnen.', f: [{k: 'naechstes', kind: 'chips', opts: ['Mutleiter anlegen', 'mit einer Therapeutin sprechen', 'mit einer Vertrauensperson reden', 'erstmal nur nachspüren']}]}
  ], done: 'Du hast deinem jüngeren Ich heute etwas gegeben, das ihm damals gefehlt hat.'},
  verlust: {type: 'beziehung', group: 'Verlust & Trauer', title: 'Verlustangst', ico: 'link', sub: 'Wenn die Angst, jemanden zu verlieren, groß wird', steps: [
    {t: 'Was ist passiert?', p: 'Was hat die Verlustangst gerade ausgelöst? Partner, Familie, Freundschaft?', f: [{k: 'situation', kind: 'text'}, {k: 'person', kind: 'chips', opts: ['Partner', 'Mutter', 'Vater', 'Kind', 'Geschwister', 'Freundin', 'Haustier']}]},
    {t: 'Das Angst-Szenario', p: 'Vervollständige den Satz: „Ich habe Angst, dass …“', f: [{k: 'angst', kind: 'text'}]},
    {t: 'Alt oder neu?', p: 'Kennst du dieses Gefühl von früher? Wann hast du dich schon einmal verlassen oder unsicher gebunden gefühlt?', f: [{k: 'frueher', kind: 'text'}]},
    {t: 'Was heute anders ist', p: 'Damals warst du klein und abhängig. Heute bist du erwachsen. Was hast du heute, was du damals nicht hattest?', f: [{k: 'heute', kind: 'chips', opts: ['eigene Kraft', 'Freundinnen', 'Erfahrung', 'eigenes Einkommen', 'Wissen über mich', 'die Fähigkeit, mich zu trösten', 'Hilfe holen können']}]},
    {t: 'Sichere Basis in dir', p: 'Leg eine Hand aufs Herz. Was sagt die liebevolle Erwachsene in dir zu dem ängstlichen Teil?', f: [{k: 'satz', kind: 'text', ph: 'z. B. Ich bin da. Ich verlasse dich nicht. Egal was passiert, du hast mich.'}, {k: 'tun', kind: 'line', label: 'Was gebe ich mir jetzt?'}]}
  ], done: 'Die wichtigste Bindung, die du stärken kannst, ist die zu dir selbst.'},
  allein: {type: 'beziehung', group: 'Verlust & Trauer', title: 'Angst vor dem Alleinsein', ico: 'heart', sub: 'Alleinsein ist nicht Einsamkeit', steps: [
    {t: 'Wann kommt die Angst?', p: 'In welchen Momenten ist die Angst vor dem Alleinsein besonders stark?', f: [{k: 'wann', kind: 'chips', opts: ['abends', 'am Wochenende', 'nach Streit', 'wenn er/sie weg ist', 'an Feiertagen', 'beim Gedanken an die Zukunft', 'wenn es still wird']}, {k: 'situation', kind: 'line'}]},
    {t: 'Was bedeutet allein für dich?', p: 'Was befürchtest du, wenn du allein bist?', f: [{k: 'bedeutung', kind: 'chips', opts: ['verlassen werden', 'nicht liebenswert sein', 'hilflos sein', 'die Stille', 'meinen Gedanken ausgeliefert sein', 'im Alter allein sein', 'niemand merkt, wenn etwas passiert']}]},
    {t: 'Wer ist da?', p: 'Auch wenn es sich anders anfühlt: Wer ist in deinem Leben, an wen kannst du dich wenden?', f: [{k: 'menschen', kind: 'text'}]},
    {t: 'Allein, aber nicht verlassen', p: 'Plane dir eine kleine Zeit allein mit etwas Schönem: ein Bad, ein Café, ein Spaziergang. So lernt dein Nervensystem, dass Alleinsein auch sicher und nährend sein kann.', f: [{k: 'plan', kind: 'line', label: 'Meine schöne Zeit mit mir'}]}
  ], done: 'Du bist dir selbst die treueste Begleiterin.'},
  trauer: {type: 'beziehung', group: 'Verlust & Trauer', title: 'Trauer begleiten', ico: 'candle', sub: 'Wenn ein geliebter Mensch fehlt', steps: [
    {t: 'Um wen trauerst du?', p: 'Trauer ist Liebe, die keinen Ort mehr hat. Sie kommt in Wellen, und jede Welle ist erlaubt.', f: [{k: 'person', kind: 'line'}, {k: 'gefuehle', kind: 'chips', opts: ['traurig', 'leer', 'wütend', 'schuldig', 'dankbar', 'erleichtert', 'taub', 'sehnsüchtig']}]},
    {t: 'Was vermisst du?', p: 'Was fehlt dir am meisten?', f: [{k: 'vermissen', kind: 'text'}]},
    {t: 'Ein Brief', p: 'Schreib der Person, was du ihr noch sagen möchtest. Danke, Entschuldigung, Wut, Liebe, alles darf hinein.', f: [{k: 'brief', kind: 'text', big: true}]},
    {t: 'Was bleibt', p: 'Was von diesem Menschen lebt in dir weiter? Eine Eigenschaft, ein Satz, eine Erinnerung?', f: [{k: 'bleibt', kind: 'text'}]},
    {t: 'Ein kleines Ritual', p: 'Zünde eine Kerze an, schau ein Foto an, besuche einen Ort, der euch verbindet, oder koch ihr Lieblingsessen.', f: [{k: 'ritual', kind: 'line'}]}
  ], done: 'Deine Trauer zeigt, wie sehr du lieben kannst. Sei heute besonders sanft mit dir.'},
  tod: {type: 'angst', group: 'Verlust & Trauer', title: 'Angst vor dem Sterben', ico: 'star', sub: 'Mit der Endlichkeit Frieden finden', steps: [
    {t: 'Ein wichtiger Hinweis', p: 'Diese Übung ist für die Angst vor dem Sterben. Wenn du gerade daran denkst, dir selbst etwas anzutun, ruf bitte die Telefonseelsorge an: 0800 111 0 111, kostenlos und rund um die Uhr. Oder tippe oben auf SOS.', f: []},
    {t: 'Was genau macht Angst?', p: 'Angst vor dem Tod hat oft mehrere Teile.', f: [{k: 'teile', kind: 'chips', opts: ['Schmerzen', 'Leiden', 'die Ungewissheit', 'das Nichts danach', 'andere zurücklassen', 'Kontrollverlust', 'allein sterben', 'nicht gelebt zu haben', 'andere zu verlieren']}]},
    {t: 'Wann kommt sie?', p: 'In welchen Momenten ist die Angst da? Bei Körpersymptomen, nachts, nach Nachrichten?', f: [{k: 'wann', kind: 'text'}]},
    {t: 'Was gibt dir Halt?', p: 'Menschen finden Halt in ganz Verschiedenem.', f: [{k: 'halt', kind: 'chips', opts: ['Glaube', 'Spiritualität', 'Natur', 'Menschen, die ich liebe', 'was ich weitergebe', 'der Kreislauf des Lebens', 'der Gedanke an Frieden', 'Gelassenheit']}]},
    {t: 'Wofür lebe ich?', p: 'Die Endlichkeit kann uns zeigen, was wirklich zählt. Was ist dir wichtig? Was möchtest du nicht aufschieben?', f: [{k: 'wichtig', kind: 'text'}, {k: 'heute', kind: 'line', label: 'Ein kleiner Schritt dahin, heute'}]}
  ], done: 'Weil das Leben endlich ist, ist es kostbar. Du darfst es heute ein bisschen mehr leben.'}
};


/* ---------- Themen ---------- */
const TOPICS = [['selbstwert', 'Selbstwert & Selbstzweifel'], ['mitgefuehl', 'Selbstmitgefühl'], ['beziehung', 'Beziehung & Bindung'], ['verlust', 'Verlustangst'], ['allein', 'Angst vor dem Alleinsein'], ['angst', 'Ängste & Phobien'], ['panik', 'Panik & innere Unruhe'], ['sorgen', 'Sorgen & Grübeln'], ['trauer', 'Trauer'], ['tod', 'Angst vor dem Sterben'], ['familie', 'Familie'], ['stress', 'Stress & Arbeit'], ['schlaf', 'Schlaf'], ['essen', 'Essen'], ['koerper', 'Körper & Zyklus']];
const TOPIC_EX = {selbstwert: ['staerken', 'kritiker'], mitgefuehl: ['brief', 'annehmen'], beziehung: ['bindung', 'team'], verlust: ['verlust', 'bindung'], allein: ['allein', 'brief'], angst: ['angsttagebuch', 'mutleiter', 'phobie'], panik: ['panik', 'erden'], sorgen: ['sorgenzeit', 'gruebeln', 'annehmen'], trauer: ['trauer', 'brief'], tod: ['tod', 'annehmen'], familie: ['familie', 'team'], stress: ['erden', 'gedanke', 'koerper'], schlaf: ['koerper', 'sorgenzeit'], essen: ['essdruck'], koerper: ['koerper']};
function myTopics() { const d = S.set.dayTopics; return d && d.day === today() && d.topics.length ? d.topics : (S.set.topics || []); }
function recommended(n = 4) {
  const t = myTopics(), out = [];
  t.forEach(k => (TOPIC_EX[k] || []).forEach(x => !out.includes(x) && out.push(x)));
  ['staerken', 'brief'].forEach(x => !out.includes(x) && out.push(x));
  return out.slice(0, n);
}
const topicName = k => (TOPICS.find(t => t[0] === k) || [k, k])[1];

/* ---------- Auswahlfelder mit Mehrfachauswahl und eigenen Antworten ---------- */
function chipHTML(k, opts, sel = [], single = false) {
  const all = [...opts, ...sel.filter(s => !opts.includes(s))];
  return `<div class="chips" data-k="${k}" ${single ? 'data-single' : ''}>${all.map(o => `<button type="button" class="chip ${sel.includes(o) ? 'on' : ''}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}${single ? '' : '<button type="button" class="chip add">+ Eigenes</button>'}</div>`;
}
function bindChips(root) {
  root.querySelectorAll('.chips').forEach(c => {
    if (c.dataset.bound) return; c.dataset.bound = 1;
    c.addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b) return;
      if (b.classList.contains('add')) {
        if (c.querySelector('.addrow')) return c.querySelector('.addrow input').focus();
        const row = document.createElement('div'); row.className = 'addrow';
        row.innerHTML = '<input type="text" placeholder="Eigene Antwort"><button type="button" class="btn">OK</button>';
        c.appendChild(row); const inp = row.querySelector('input'); inp.focus();
        const ok = () => { const v = inp.value.trim(); if (v) { const n = document.createElement('button'); n.type = 'button'; n.className = 'chip on'; n.dataset.v = v; n.textContent = v; c.insertBefore(n, b); } row.remove(); };
        row.querySelector('button').onclick = ok; inp.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); ok(); } };
        return;
      }
      if (c.hasAttribute('data-single')) c.querySelectorAll('.chip').forEach(x => x !== b && x.classList.remove('on'));
      b.classList.toggle('on');
    });
  });
}
const chipsVal = (root, k) => [...new Set([...root.querySelectorAll(`.chips[data-k="${k}"] .chip.on`)].map(b => b.dataset.v))];

/* ---------- Sprache: Diktieren und Vorlesen ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
function listen(el, btn) {
  if (rec) { rec.stop(); return; }
  if (!SR) { toast('Tipp ins Feld und nutze das Mikrofon auf der iPhone-Tastatur.'); el.focus(); return; }
  try {
    rec = new SR(); rec.lang = 'de-DE'; rec.continuous = true; rec.interimResults = true;
    const base = el.value ? el.value.replace(/\s*$/, ' ') : '';
    rec.onresult = ev => { let t = ''; for (let i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript; el.value = base + t; el.dispatchEvent(new Event('input')); };
    rec.onend = () => { rec = null; document.querySelectorAll('.mic.on').forEach(b => b.classList.remove('on')); };
    rec.onerror = ev => { if (ev.error === 'not-allowed') toast('Bitte erlaube das Mikrofon, oder nutze das Mikrofon der Tastatur.'); };
    rec.start(); btn && btn.classList.add('on');
  } catch (e) { rec = null; toast('Diktieren klappt hier nicht. Nutze das Mikrofon der Tastatur.'); }
}
function stopListen() { if (rec) try { rec.stop(); } catch (e) {} }
function speak(text, then) {
  try {
    if (!('speechSynthesis' in window)) return then && then();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'de-DE'; u.rate = 0.95;
    const v = speechSynthesis.getVoices().find(v => v.lang && v.lang.startsWith('de') && /Anna|Helena|Petra|Marlene|female/i.test(v.name)) || speechSynthesis.getVoices().find(v => v.lang && v.lang.startsWith('de'));
    if (v) u.voice = v;
    u.onend = () => then && then(); speechSynthesis.speak(u);
  } catch (e) { then && then(); }
}
const micBtn = '<button type="button" class="mic" aria-label="Sprechen statt tippen">' + I.mic + '</button>';
function bindMics(root) { root.querySelectorAll('.mic').forEach(b => b.onclick = () => listen(b.parentElement.querySelector('textarea,input'), b)); }

/* ---------- Klang-Auswahl ---------- */
function soundPicker(def) {
  return `<div class="sound"><small>Klang im Hintergrund</small><div class="chips" data-snd>${Object.entries(Sound.KINDS).map(([k, n]) => `<button type="button" class="chip ${Sound.current === k ? 'on' : ''}" data-s="${k}">${n}</button>`).join('')}<button type="button" class="chip ${!Sound.current ? 'on' : ''}" data-s="">Stille</button></div>
  <label class="f" style="margin-top:8px">Lautstärke</label><input type="range" data-vol min="0" max="100" value="${Math.round(Sound.vol * 100)}"><p class="mute" style="font-size:13px">Hörst du nichts? Prüfe den Lautlos-Schalter an der Seite des iPhones.</p></div>`;
}
function bindSound(root) {
  root.querySelectorAll('[data-snd]').forEach(c => c.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; b.dataset.s ? Sound.play(b.dataset.s) : Sound.stop(); c.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); }));
  root.querySelectorAll('[data-vol]').forEach(r => r.oninput = () => Sound.setVol(r.value / 100));
}
const sndHome = () => `<div class="row" style="justify-content:space-between;align-items:center"><div><small>Klänge</small><div style="font-weight:700">${Sound.current ? '♪ ' + Sound.KINDS[Sound.current] : 'Gerade still'}</div></div><button type="button" class="btn ${Sound.current ? 'ghost' : ''}" id="sndToggle">${Sound.current ? 'Ausschalten' : 'Einschalten'}</button></div>
  ${Sound.current ? `<div class="chips" style="margin-top:10px" data-snd>${Object.entries(Sound.KINDS).map(([k, n]) => `<button type="button" class="chip ${Sound.current === k ? 'on' : ''}" data-s="${k}">${n}</button>`).join('')}</div><p class="mute" style="font-size:13px;margin:8px 0 0">Läuft weiter, während du in der App unterwegs bist.</p>` : ''}`;
function bindSndHome() {
  const box = $('#sndHome'); if (!box) return;
  box.innerHTML = sndHome();
  $('#sndToggle').onclick = () => { if (Sound.current) Sound.stop(); else Sound.play(S.set.lastSound || 'klang'); };
  bindSound(box);
}
document.addEventListener('soundchange', () => { if (Sound.current && S.set.lastSound !== Sound.current) { S.set.lastSound = Sound.current; saveSet(); } bindSndHome(); });
function renderPlayer() {
  const p = $('#player'); if (!p) return;
  if (!Sound.current) { p.hidden = true; return; }
  p.hidden = false; p.innerHTML = `<span>♪ ${Sound.KINDS[Sound.current]}</span><button type="button" id="pStop">Stopp</button>`;
  $('#pStop').onclick = () => Sound.stop();
}
document.addEventListener('soundchange', renderPlayer);

/* ---------- Zyklus ---------- */
function cycleInfo(ref = today()) {
  const bleedDays = S.entries.filter(e => e.type === 'zyklus' && e.data.blutung && !['keine', 'Schmierblutung'].includes(e.data.blutung)).map(e => e.day).sort();
  const starts = [];
  [...new Set(bleedDays)].forEach(d => { if (!starts.length || diffDays(d, starts[starts.length - 1]) > 10) starts.push(d); else if (diffDays(d, starts[starts.length - 1]) > 7 && false) starts.push(d); });
  const okStarts = starts.filter(d => d <= ref);
  if (!okStarts.length) return null;
  const lens = []; for (let i = 1; i < starts.length; i++) { const l = diffDays(starts[i], starts[i - 1]); if (l >= 20 && l <= 45) lens.push(l); }
  const len = lens.length ? Math.round(lens.slice(-6).reduce((a, b) => a + b, 0) / Math.min(lens.length, 6)) : (+S.set.cycleLen || 28);
  const last = okStarts[okStarts.length - 1], day = diffDays(ref, last) + 1;
  const ov = len - 14;
  const phase = day <= 5 ? ['Menstruation', 'Zeit für Rückzug, Wärme und Ruhe. Weniger leisten ist erlaubt.'] : day < ov - 1 ? ['Follikelphase', 'Energie und Neugier steigen oft. Gut für Neues und Pläne.'] : day <= ov + 1 ? ['Eisprung-Zeit', 'Oft offen, gesellig und kommunikativ.'] : day > len - 5 ? ['späte Lutealphase', 'Viele sind jetzt empfindlicher. Sei besonders sanft zu dir, Heißhunger ist häufig.'] : ['Lutealphase', 'Energie wird ruhiger. Gut für Abschließen und Ordnen.'];
  return {start: last, day, len, phase: phase[0], tip: phase[1], next: addDays(last, len), starts, lens};
}
const phaseOf = d => { const c = cycleInfo(d); return c && c.day <= c.len + 7 ? c.phase : null; };

/* ---------- Kalender-Datei (iPhone-Kalender) ---------- */
const icsEsc = s => String(s).replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
function icsEvent({id, title, date, time, dur = 30, desc = '', rrule, alarmMin = 0}) {
  const d = date.replace(/-/g, '');
  const lines = ['BEGIN:VEVENT', `UID:${id}@juji`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`];
  if (time) { const [h, m] = time.split(':').map(Number); const end = h * 60 + m + dur; lines.push(`DTSTART:${d}T${pad(h)}${pad(m)}00`, `DTEND:${d}T${pad(Math.floor(end / 60) % 24)}${pad(end % 60)}00`); }
  else lines.push(`DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${addDays(date, 1).replace(/-/g, '')}`);
  lines.push(`SUMMARY:${icsEsc(title)}`); if (desc) lines.push(`DESCRIPTION:${icsEsc(desc)}`); if (rrule) lines.push('RRULE:' + rrule);
  lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(title)}`, time ? `TRIGGER:-PT${alarmMin}M` : 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT');
  return lines.join('\r\n');
}
function deliverICS(events, name = 'juji') {
  const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Juji//DE', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].join('\r\n');
  try {
    const url = URL.createObjectURL(new Blob([text], {type: 'text/calendar'}));
    const a = document.createElement('a'); a.href = url; a.download = name + '.ics'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast('Tippe auf „Hinzufügen“, um es in deinen Kalender zu übernehmen.');
  } catch (e) { toast('Das hat leider nicht geklappt.'); }
}

/* ---------- Ansichten ---------- */
const V = {};
const back = (to, label) => `<p><a href="#${to}" class="mute">← ${label}</a></p>`;

V.heute = () => {
  const h = new Date().getHours(), t = today();
  const gruss = h < 11 ? 'Guten Morgen' : h < 17 ? 'Schön, dass du da bist' : h < 22 ? 'Guten Abend' : 'Hallo, Nachteule';
  const name = S.set.name ? ', ' + esc(S.set.name) : '';
  const te = S.entries.filter(e => e.day === t);
  const has = (type, cond = () => true) => te.some(e => e.type === type && cond(e));
  const ci = te.find(e => e.type === 'checkin'); const ciM = te.some(e => e.type === 'checkin' && e.data.phase !== 'abend'), ciA = te.some(e => e.type === 'checkin' && e.data.phase === 'abend');
  const cyc = S.set.cycleOff ? null : cycleInfo();
  const m = moon();
  const part = h < 12 ? 'morgen' : h < 17 ? 'tag' : 'abend';
  const steps = {
    morgen: [['Morgen-Check-in', 'ci-morgen', ciM], ['Morgenseiten, 5 Minuten', 'journal-morgen', has('journal', e => e.data.modus === 'morgen')], ['Tagesfokus setzen', 'ziele', has('ziel', e => e.data.period === 'tag')]],
    tag: [['Check-in', ciM ? 'ci-abend' : 'ci-morgen', !!ci], ['Essen eintragen', 'essen', has('essen')], ['Eine Atempause', 'atmen', has('achtsam')]],
    abend: [['Abend-Check-in', 'ci-abend', ciA], ['Abendritual', 'ritual-abend', has('achtsam', e => e.ex === 'ritual')], ['Abend-Journal', 'journal-abend', has('journal', e => e.data.modus === 'abend')], ['Selbstwert-Tagebuch', 'ex-staerken', has('selbst', e => e.ex === 'staerken')], ['Essen & Zyklus', 'essen', has('essen')]]
  }[part];
  const dayGoals = S.entries.filter(e => e.type === 'ziel' && e.data.period === 'tag' && e.day === t);
  const bigGoals = S.entries.filter(e => e.type === 'ziel' && ['woche', 'monat', 'jahr'].includes(e.data.period) && !e.data.done);
  const focus = bigGoals.length ? seedPick(bigGoals, 3) : null;
  const wdPick = ofType('wenndann')[0] || null;
  const plans = ofType('plan', t);
  const idea = seedPick(IDEAS, 11);
  const kiToday = S.entries.find(e => e.type === 'ki' && e.data.art === 'tag' && e.day === t);
  return `<div class="hello">${sali(ci ? ci.data.mood : 4)}<div><h1>${gruss}${name}</h1><p class="mute" style="margin:0">${fmtLong(t)}</p>
    <div class="row" style="gap:6px;margin-top:6px">${cyc ? `<span class="tag rose">Zyklustag ${cyc.day} · ${cyc.phase}</span>` : ''}<span class="tag">${m.name}${window.Astro ? ' · Mond in ' + Astro.moonToday() : ''}</span></div></div></div>
  <div class="card sndcard" id="sndHome">${sndHome()}</div>
  <div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">${part === 'morgen' ? 'Dein Morgen' : part === 'tag' ? 'Dein Tag' : 'Dein Abend'}</h2><small>${steps.filter(s => s[2]).length} von ${steps.length}</small></div>
    <div class="path">${steps.map(([l, go, done]) => `<button class="pstep ${done ? 'done' : ''}" data-go="${go}"><i></i><span>${l}</span></button>`).join('')}</div>
    ${ci && ci.data.mood <= 2 ? '<p class="note">Heute ist es schwer. Magst du dir einen <a href="#atmen">ruhigen Atemkreis</a> schenken? Alles andere darf warten.</p>' : ''}</div>
  ${backupDue() ? `<div class="card" style="border-color:var(--apri)"><small>Kleine Erinnerung</small><p style="margin:.3em 0">Deine letzte Sicherung ist ${S.set.lastBackup ? 'über einen Monat her' : 'noch nie gemacht worden'}. Sichere deine Einträge, damit nichts verloren geht.</p><div class="row"><button class="btn" id="bkNow">Jetzt sichern</button><button class="btn ghost" id="bkLater">Später</button></div></div>` : ''}
  ${+t.slice(8) <= 5 && ofType('checkin').some(e => e.day.slice(0, 7) === prevMonth()) && S.set.seenReview !== prevMonth() ? `<button class="card tcardrow" data-go="rueckblick" id="rvHint" style="background:var(--sage-l)">${I.star2}<div><small>Neu</small><h3 style="margin:.1em 0">Dein Rückblick auf den ${monthName(prevMonth())} ist da</h3></div></button>` : ''}
  <div class="card"><div class="row" style="justify-content:space-between"><small>Für dich heute</small><button class="x" data-go="ankommen">Themen ändern</button></div>${myTopics().length ? `<p class="mute" style="margin:.2em 0 8px;font-size:14px">${myTopics().map(topicName).join(' · ')}</p>` : ''}
    <div class="path">${recommended(3).map(k => `<button class="pstep" data-go="ex-${k}"><i style="border-color:var(--apri)"></i><span>${EX[k].title}<br><small style="font-weight:400" class="mute">${EX[k].sub}</small></span></button>`).join('')}</div></div>
  <div class="card tint"><small>Dein Fokus heute</small>
    ${dayGoals.length ? dayGoals.map(g => `<label class="check"><input type="checkbox" data-goal="${g.id}" ${g.data.done ? 'checked' : ''}> ${esc(g.data.text)}</label>`).join('') : '<p style="margin:.3em 0"><a href="#ziele">Was ist dir heute wichtig? Setz dir ein kleines Tagesziel.</a></p>'}
    ${focus ? `<p style="margin-top:10px"><b>Arbeite heute ein Stück an:</b> ${esc(focus.data.text)}${focus.data.schritt ? `<br><small>Nächster Schritt: ${esc(focus.data.schritt)}</small>` : ''}</p>` : ''}
    ${wdPick ? `<p class="wenn"><b>Wenn</b> ${esc(wdPick.data.wenn)},<br><b>dann</b> ${esc(wdPick.data.dann)}</p>` : `<p class="mute" style="font-size:14px">Tipp: Lege unter <a href="#ziele">Ziele</a> Wenn-dann-Sätze für schwierige Momente an. Sie erscheinen dann hier.</p>`}</div>
  ${plans.length ? `<div class="card"><small>Heute geplant</small>${plans.map(p => `<label class="check"><input type="checkbox" data-plan="${p.id}" ${p.data.done ? 'checked' : ''}> ${p.data.time ? esc(p.data.time) + ' · ' : ''}${esc(p.data.title)}</label>`).join('')}</div>` : ''}
  <div class="card"><small>Gönn dir</small><h3 style="margin:.2em 0">${esc(idea[1])}</h3><div class="row"><button class="btn ghost" data-plan-idea="${esc(idea[1])}">In den Kalender</button><a class="btn ghost" href="#rituale">Mehr Ideen</a></div></div>
  ${(() => { const ps = S.set.personal && S.set.personal.day === addDays(t, -1) ? S.set.personal : null; return `<div class="card tint"><small>Satz für heute${ps ? ' · aus deiner Übung „' + esc(ps.titel) + '“' : ''}</small><h2 style="margin:.2em 0 0">${esc(ps ? ps.text : seedPick(AFFIRM))}</h2></div>`; })()}
  ${S.set.merk && S.set.merk.from <= t && diffDays(t, S.set.merk.from) < 7 ? `<div class="card merk"><small>Gemerkt aus „${esc(S.set.merk.titel)}“</small><p class="ms">„${esc(S.set.merk.satz)}“</p><p style="margin:.2em 0 8px"><b>Kleiner Schritt:</b> ${esc(S.set.merk.schritt)}</p><button type="button" class="btn ghost" id="merkOk">Erledigt</button></div>` : ''}
  ${window.Cards && window.Lenormand ? (() => { const dk = S.set.deck || 'lenormand', c = cInfo(dk, legIdx(dk, 'tag', 1)[0]); return `<button class="card tcardrow" data-go="astro-legung" id="dayCard"><div style="width:64px;flex:none">${c.svg}</div><div><small>Deine Karte für heute · ${dk === 'lenormand' ? 'Lenormand' : 'Arkana'}</small><h3 style="margin:.15em 0">${c.name}</h3><span class="mute" style="font-size:14px">${c.msg}</span></div></button>`; })() : ''}
  ${cyc ? `<div class="card"><small>Dein Zyklus</small><p style="margin:.2em 0"><b>${cyc.phase}</b>: ${cyc.tip}</p></div>` : ''}
  ${S.set.apiKey ? `<div class="card"><small>Persönlicher Impuls von der KI</small><div id="kiDay" class="ai">${kiToday ? md(kiToday.data.text) : ''}</div>${kiToday ? '' : '<button class="btn full" id="kiDayGo">Impuls für heute holen</button>'}</div>` : ''}
  <div class="grid">
    <button class="tile" data-go="ex-brief">${I.heart}<b>Selbstmitgefühl</b><span>Ein liebevoller Brief</span></button>
    <button class="tile" data-go="ex-bindung">${I.link}<b>Beziehung</b><span>Muster verstehen</span></button>
    <button class="tile" data-go="ex-gedanke">${I.cloud}<b>Gedanken</b><span>Ein Gedanke ist kein Fakt</span></button>
    <button class="tile" data-go="astro">${I.star}<b>Sterne & Zahlen</b><span>Dein Tagesimpuls</span></button>
  </div>`;
};
V.heute.bind = root => {
  bindSndHome();
  const dc = $('#dayCard'); if (dc) dc.addEventListener('click', () => { LEG.anlass = 'tag'; LEG.lay = 1; LEG.deck = null; }, true);
  root.querySelectorAll('[data-goal],[data-plan]').forEach(c => c.onchange = async () => { const e = S.entries.find(x => x.id === (c.dataset.goal || c.dataset.plan)); if (!e) return; e.data.done = c.checked; await updateEntry(e); if (c.checked) celebrate('Wunderbar, abgehakt!'); });
  root.querySelectorAll('[data-plan-idea]').forEach(b => b.onclick = () => { S.planDraft = {title: b.dataset.planIdea}; go('kalender'); });
  const k = $('#kiDayGo'); if (k) k.onclick = () => runAI('tag', $('#kiDay'), k);
  const mo = $('#merkOk'); if (mo) mo.onclick = async () => { S.set.merk = null; await saveSet(); celebrate('Wunderbar.'); render(); };
  const bn = $('#bkNow'); if (bn) bn.onclick = () => { exportBackup(); render(); };
  const bl = $('#bkLater'); if (bl) bl.onclick = async () => { S.set.backupSnooze = Date.now(); await saveSet(); render(); };
};

/* Check-in: Morgen und Abend unterschiedlich */
const INTENT = ['Ruhe', 'Klarheit', 'Mut', 'Geduld mit mir', 'Leichtigkeit', 'Grenzen setzen', 'Freude', 'Verbindung', 'Fokus', 'Pausen'];
const ciMode = () => S.ciMode || (new Date().getHours() < 14 ? 'morgen' : 'abend');
const facesHTML = (k, arr) => `<div class="faces" data-k="${k}">${arr.map((m, i) => `<button type="button" class="face" data-v="${i + 1}">${face(i + 1)}${m}</button>`).join('')}</div>`;
V.checkin = () => {
  const mode = ciMode(), c = S.set.cycleOff ? null : cycleInfo(S.forDay || today());
  const seg = `<div class="seg"><a href="#" data-cim="morgen" class="${mode === 'morgen' ? 'on' : ''}">☀︎ Morgen</a><a href="#" data-cim="abend" class="${mode === 'abend' ? 'on' : ''}">☾ Abend</a></div>`;
  const sw = (q, ph) => `<div class="card tint"><h3>Selbstwert</h3><label class="f" style="margin-top:0">${q} <span id="swV">5</span> von 10</label><input type="range" id="sw" min="0" max="10" value="5">
<label class="f">${mode === 'morgen' ? 'Was möchtest du heute für dich tun?' : 'Was spricht heute für dich?'} (optional)</label><div class="tw"><input type="text" id="swWhy" placeholder="${ph}">${micBtn}</div></div>`;
  if (mode === 'morgen') return `${back('heute', 'Heute')}<h1>Morgen-Check-in</h1>${seg}<p class="mute">Wie kommst du in den Tag? Kurz hinspüren, dann eine Absicht setzen.</p>
<div class="card"><h3>Wie hast du geschlafen?</h3><label class="f" style="margin-top:0">Dauer: <span id="sleepV">7</span> Stunden</label><input type="range" id="sleep" min="0" max="12" step="0.5" value="7">
${chipHTML('sleepq', SLEEPQ)}<label class="f">Ein Traum oder ein erster Gedanke (optional)</label><div class="tw"><input type="text" id="dream" placeholder="Womit bist du aufgewacht?">${micBtn}</div></div>
<div class="card"><h3>Stimmung beim Aufwachen</h3>${facesHTML('mood', MOODS)}<h3 style="margin-top:14px">Energie</h3>${facesHTML('energy', ENERGY)}</div>
<div class="card"><h3>Dein Körper heute früh</h3>${chipHTML('body', BODY)}
<label class="f">Sorgen mit Blick auf heute: <span id="angstV">2</span> von 10</label><input type="range" id="angst" min="0" max="10" value="2">
${c ? `<p class="note" style="margin-top:12px">Zyklustag ${c.day}, ${c.phase}. ${esc(c.tip)}</p>` : ''}</div>
${sw('Wie freundlich schaust du heute auf dich?', 'z. B. Ich nehme mir mittags 10 Minuten nur für mich.')}
<div class="card"><h3>Deine Absicht für heute</h3><label class="f" style="margin-top:0">Was brauchst du heute am meisten?</label>${chipHTML('intent', INTENT)}
<label class="f">Worauf freust du dich heute?</label><div class="tw"><input type="text" id="joy" placeholder="Auch Kleines zählt: der erste Kaffee …">${micBtn}</div>
<label class="f">Was steht an, das dich fordert?</label><div class="tw"><input type="text" id="note" placeholder="Und wie willst du dabei mit dir umgehen?">${micBtn}</div></div>
<button class="btn full" id="saveCI">Gut in den Tag</button>`;
  return `${back('heute', 'Heute')}<h1>Abend-Check-in</h1>${seg}<p class="mute">Lass den Tag noch einmal vorbeiziehen. Ohne richtig oder falsch.</p>
<div class="card"><h3>Wie geht es dir jetzt?</h3>${facesHTML('mood', MOODS)}<h3 style="margin-top:14px">Energie</h3>${facesHTML('energy', ENERGY)}
<label class="f">Anspannung / Stress heute: <span id="stressV">3</span> von 10</label><input type="range" id="stress" min="0" max="10" value="3">
<label class="f">Angst / Sorgen heute: <span id="angstV">2</span> von 10</label><input type="range" id="angst" min="0" max="10" value="2"></div>
<div class="card"><h3>Was lief heute gut?</h3><div class="tw"><textarea id="good" placeholder="Drei kleine Dinge reichen.">${''}</textarea>${micBtn}</div>
<label class="f">Was war schwer?</label><div class="tw"><textarea id="note" placeholder="Darf alles hier liegen bleiben."></textarea>${micBtn}</div>
<label class="f">Wofür bist du dankbar?</label><div class="tw"><input type="text" id="thanks" placeholder="Ein Mensch, ein Moment, ein Geschmack …">${micBtn}</div></div>
${sw('Wie wertvoll hast du dich heute gefühlt?', 'z. B. Ich habe ehrlich gesagt, was ich brauche.')}
<div class="card"><h3>Gefühle des Tages</h3>${chipHTML('feel', FEELINGS)}</div>
<div class="card"><h3>Körper & Fürsorge</h3><label class="f" style="margin-top:0">Körpergefühl</label>${chipHTML('body', BODY)}
<label class="f">Bewegung</label>${chipHTML('move', MOVE)}<label class="f">Selbstfürsorge</label>${chipHTML('care', CARE)}
${c ? `<p class="note" style="margin-top:12px">Zyklustag ${c.day}, ${c.phase}. Blutung oder Beschwerden trägst du unter <a href="#zyklus">Zyklus</a> ein.</p>` : ''}</div>
<div class="card"><h3>Was hat dich beschäftigt?</h3>${chipHTML('themes', THEMES)}</div>
<button class="btn full" id="saveCI">Tag ablegen</button>`;
};
V.checkin.bind = root => {
  bindChips(root); bindMics(root);
  const mode = ciMode();
  root.querySelectorAll('[data-cim]').forEach(a => a.onclick = ev => { ev.preventDefault(); S.ciMode = a.dataset.cim; render(); });
  root.querySelectorAll('.faces').forEach(f => f.addEventListener('click', e => { const b = e.target.closest('.face'); if (!b) return; f.querySelectorAll('.face').forEach(x => x.classList.toggle('on', x === b)); }));
  ['stress', 'sleep', 'angst', 'sw'].forEach(id => { const i = $('#' + id); if (i) i.oninput = () => $('#' + id + 'V').textContent = i.value; });
  const val = id => { const i = $('#' + id); return i ? i.value.trim() : ''; };
  $('#saveCI').onclick = async () => {
    const pick = k => { const b = root.querySelector(`.faces[data-k="${k}"] .face.on`); return b ? +b.dataset.v : null; };
    const mood = pick('mood'), energy = pick('energy');
    if (!mood || !energy) return toast('Wähle noch Stimmung und Energie.');
    const base = {phase: mode, mood, energy, angst: +$('#angst').value, selbstwert: +$('#sw').value, selbstwertWarum: val('swWhy'), body: chipsVal(root, 'body'), note: val('note')};
    const data = mode === 'morgen'
      ? {...base, sleep: +$('#sleep').value, sleepq: chipsVal(root, 'sleepq'), traum: val('dream'), absicht: chipsVal(root, 'intent'), freude: val('joy')}
      : {...base, stress: +$('#stress').value, gut: val('good'), dank: val('thanks'), feel: chipsVal(root, 'feel'), move: chipsVal(root, 'move'), care: chipsVal(root, 'care'), themes: chipsVal(root, 'themes')};
    await saveEntry('checkin', data);
    const wasBack = S.forDay; S.forDay = null; S.ciMode = null;
    celebrate(mood <= 2 ? 'Danke für deine Ehrlichkeit. Magst du dir eine kleine Übung gönnen?' : mode === 'morgen' ? 'Schön. Hab einen guten Tag mit dir.' : 'Gespeichert. Lass den Tag jetzt los.');
    go(wasBack ? 'kalender' : mood <= 2 ? 'uebungen' : 'heute');
  };
};

/* Journal */
function journalView(modus = 'frei') {
  let draft = ''; try { draft = localStorage.getItem('juji-draft-' + modus) || ''; } catch (e) {}
  const titles = {morgen: 'Morgenseiten', abend: 'Abend-Journal', frei: 'Freies Schreiben'};
  const past = ofType('journal').slice(0, 5);
  return `<h1>Journal</h1><div class="seg">${Object.entries(titles).map(([k, n]) => `<a href="#journal-${k}" class="${k === modus ? 'on' : ''}">${n.split(' ')[0].replace('Morgenseiten', 'Morgen').replace('Abend-Journal', 'Abend').replace('Freies', 'Frei')}</a>`).join('')}</div>
  <div class="card"><h2>${titles[modus]}</h2><p class="mute">${modus === 'morgen' ? 'Schreib einfach los, was im Kopf ist, ohne zu bewerten. 5 Minuten oder so lange du magst.' : modus === 'abend' ? 'Lass den Tag noch einmal vorbeiziehen und leg ihn hier ab.' : 'Kein Rahmen, keine Fragen. Nur du und deine Gedanken.'}</p>
  <small>Impulse, falls du einen Anfang brauchst:</small><div class="chips" style="margin:6px 0 12px">${JPROMPTS[modus].map(p => `<button type="button" class="chip" data-prompt="${esc(p)}">${esc(p)}</button>`).join('')}</div>
  <div class="tw"><textarea id="jText" class="journal" placeholder="Liebes Journal, …">${esc(draft)}</textarea>${micBtn}</div>
  <div class="row" style="justify-content:space-between;margin-top:8px"><small id="jCount">${draft.split(/\s+/).filter(Boolean).length} Wörter</small><small id="jTimer"></small></div>
  <label class="f">Wie fühlst du dich jetzt?</label>${chipHTML('jfeel', FEELINGS)}
  <div class="row" style="margin-top:14px"><button class="btn" id="jSave">Speichern</button><select id="jTime" style="width:auto"><option value="0">ohne Timer</option><option value="5">5 Minuten</option><option value="10">10 Minuten</option><option value="20">20 Minuten</option></select></div></div>
  <details class="card"><summary>Ritual & Klang für die Schreibzeit</summary><p>Zünde eine Kerze an, mach dir einen Tee oder lass dir ein Bad ein. Wähle einen Klang:</p>${soundPicker()}</details>
  ${past.length ? `<div class="card list"><h3>Zuletzt geschrieben</h3>${past.map(e => `<div class="it"><div class="h"><span>${titles[e.data.modus] || 'Journal'}</span><small>${fmtDay(e.day)}</small></div><details><summary class="mute" style="font-weight:400">${esc(e.data.text.slice(0, 80))}…</summary><p style="white-space:pre-wrap">${esc(e.data.text)}</p></details></div>`).join('')}</div>` : ''}`;
}
let jTimer = null;
function bindJournal(root, modus) {
  bindChips(root); bindMics(root); bindSound(root);
  const ta = $('#jText');
  ta.oninput = () => { $('#jCount').textContent = ta.value.split(/\s+/).filter(Boolean).length + ' Wörter'; try { localStorage.setItem('juji-draft-' + modus, ta.value); } catch (e) {} };
  root.querySelectorAll('[data-prompt]').forEach(b => b.onclick = () => { ta.value += (ta.value && !ta.value.endsWith('\n') ? '\n\n' : '') + b.dataset.prompt + '\n'; ta.focus(); ta.oninput(); });
  $('#jTime').onchange = e => {
    clearInterval(jTimer); let left = +e.target.value * 60; if (!left) return $('#jTimer').textContent = '';
    jTimer = setInterval(() => { left--; $('#jTimer') && ($('#jTimer').textContent = `noch ${Math.floor(left / 60)}:${pad(left % 60)}`); if (left <= 0) { clearInterval(jTimer); Sound.bowl(261.63, 0, 0.2); toast('Deine Schreibzeit ist um. Schreib gern weiter.'); } }, 1000);
  };
  $('#jSave').onclick = async () => {
    const text = ta.value.trim(); if (!text) return toast('Schreib erst ein paar Worte.');
    await saveEntry('journal', {modus, text, gefuehle: chipsVal(root, 'jfeel')});
    try { localStorage.removeItem('juji-draft-' + modus); } catch (e) {}
    clearInterval(jTimer); const wasBack = S.forDay; S.forDay = null;
    celebrate('Gespeichert. Schön, dass du dir Zeit genommen hast.'); go(wasBack ? 'kalender' : 'heute');
  };
}

/* Übungen */
V.uebungen = () => {
  const groups = {};
  Object.entries(EX).forEach(([k, x]) => (groups[x.group] = groups[x.group] || []).push([k, x]));
  groups['Schreiben & Rückblick'] = groups['Schreiben & Rückblick'] || [];
  const order = ['Selbstmitgefühl', 'Selbstwert', 'Schreiben & Rückblick', 'Innere Anteile', 'Ängste & Sorgen', 'Verlust & Trauer', 'Gedanken', 'Beziehung', 'Systemisch', 'Essen & Körper', 'Achtsamkeit'];
  return `<h1>Übungen</h1><p class="mute">Selbstwert und Selbstmitgefühl stehen ganz oben, weil sie das Fundament sind.</p>
  <div class="card tint"><label class="check" style="margin:0"><input type="checkbox" id="talk" ${S.set.talk ? 'checked' : ''}> <b>Gesprächsmodus</b></label><small>Juji liest dir die Fragen vor und du antwortest per Sprache.</small></div>
  <h3 style="margin-top:18px">Für dich empfohlen</h3><p class="mute" style="margin-top:0">${myTopics().length ? 'Passend zu: ' + myTopics().map(topicName).join(', ') : 'Wähle deine Themen beim Ankommen, dann passt Juji die Vorschläge an.'}</p><div class="grid">${recommended(4).map(k => `<button class="tile" data-go="ex-${k}">${I[EX[k].ico]}<b>${EX[k].title}</b><span>${EX[k].sub}</span></button>`).join('')}</div>
  ${order.filter(g => groups[g]).map(g => `<h3 style="margin-top:18px">${g}</h3><div class="grid">${Object.keys(XV).filter(k => XV[k].group === g).map(xTile).join('')}${groups[g].map(([k, x]) => `<button class="tile" data-go="ex-${k}">${I[x.ico]}<b>${x.title}</b><span>${x.sub}</span></button>`).join('')}${g === 'Achtsamkeit' ? `<button class="tile" data-go="atmen">${I.wind}<b>Atemkreis</b><span>Mit Klängen, ein 4, aus 6</span></button><button class="tile" data-go="rituale">${I.candle}<b>Rituale</b><span>Kerze, Bad, Feuer, Mond</span></button>` : ''}</div>`).join('')}`;
};
V.uebungen.bind = () => { $('#talk').onchange = async e => { S.set.talk = e.target.checked; await saveSet(); toast(S.set.talk ? 'Gesprächsmodus an.' : 'Gesprächsmodus aus.'); }; };

let wiz = null;
function fieldHTML(f) {
  const lab = f.label ? `<label class="f">${f.label}${f.kind === 'range' ? `: <span data-rv="${f.k}">${f.def}</span>${f.unit || ''}` : ''}</label>` : '';
  if (f.kind === 'text') return lab + `<div class="tw"><textarea data-f="${f.k}" placeholder="${esc(f.ph || '')}" ${f.big ? 'style="min-height:200px"' : ''}></textarea>${micBtn}</div>`;
  if (f.kind === 'line') return lab + `<div class="tw"><input type="text" data-f="${f.k}" placeholder="${esc(f.ph || '')}">${micBtn}</div>`;
  if (f.kind === 'range') return lab + `<input type="range" data-f="${f.k}" min="${f.min}" max="${f.max}" value="${f.def}">`;
  if (f.kind === 'chips') return lab + chipHTML(f.k, f.opts);
  if (f.kind === 'traps') return `<div class="list">${TRAPS.map(([n, d]) => `<div class="it"><div class="chips" data-k="${f.k}" style="display:inline-flex"><button type="button" class="chip" data-v="${esc(n)}">${n}</button></div><div class="mute" style="font-size:14px;margin-top:4px">${d}</div></div>`).join('')}</div><label class="f">Eine andere Denkfalle?</label>${chipHTML(f.k, [])}`;
  return '';
}
function wizardView(key) {
  const x = EX[key];
  wiz = {key, i: 0};
  return `${back('uebungen', 'Übungen')}<div class="row" style="justify-content:space-between"><h1 style="margin:0">${x.title}</h1><button class="mic" id="readStep" aria-label="Vorlesen">${I.speak}</button></div><p class="mute">${x.sub}</p>
  <div class="meter" style="margin:10px 0 16px"><i id="wizBar" style="width:0"></i></div>
  ${x.steps.map((s, i) => `<div class="step card" data-i="${i}"><small>Schritt ${i + 1} von ${x.steps.length}</small><h2>${s.t}</h2><p>${s.p}</p>${s.f.map(fieldHTML).join('')}</div>`).join('')}
  <div class="row" style="justify-content:space-between"><button class="btn ghost" id="wBack">Zurück</button><button class="btn" id="wNext">Weiter</button></div>`;
}
function bindWizard(root) {
  const x = EX[wiz.key];
  bindChips(root); bindMics(root);
  root.querySelectorAll('input[type=range][data-f]').forEach(r => r.addEventListener('input', () => { const s = root.querySelector(`[data-rv="${r.dataset.f}"]`); if (s) s.textContent = r.value; }));
  const stepEl = () => root.querySelector(`.step[data-i="${wiz.i}"]`);
  const talk = () => { const s = x.steps[wiz.i]; speak(s.t + '. ' + s.p, () => { if (!S.set.talk || !SR) return; const el = stepEl().querySelector('textarea,input[type=text]'); if (el) listen(el, el.parentElement.querySelector('.mic')); }); };
  const show = () => {
    stopListen();
    root.querySelectorAll('.step').forEach(s => s.classList.toggle('on', +s.dataset.i === wiz.i));
    $('#wizBar').style.width = ((wiz.i + 1) / x.steps.length * 100) + '%';
    $('#wBack').style.visibility = wiz.i ? 'visible' : 'hidden';
    $('#wNext').textContent = wiz.i === x.steps.length - 1 ? 'Speichern' : 'Weiter';
    window.scrollTo({top: 0, behavior: 'smooth'});
    if (S.set.talk) talk();
  };
  $('#readStep').onclick = talk;
  $('#wBack').onclick = () => { wiz.i--; show(); };
  $('#wNext').onclick = async () => {
    if (wiz.i < x.steps.length - 1) { wiz.i++; return show(); }
    stopListen(); try { speechSynthesis.cancel(); } catch (e) {}
    const data = {};
    x.steps.forEach(s => s.f.forEach(f => {
      if (f.kind === 'chips' || f.kind === 'traps') { const v = chipsVal(root, f.k); if (v.length) data[f.k] = v; }
      else { const el = root.querySelector(`[data-f="${f.k}"]`); const v = el && el.value.trim(); if (v) data[f.k] = f.kind === 'range' ? +v : v; }
    }));
    await saveEntry(x.type, data, {ex: wiz.key});
    const wasBack = S.forDay; S.forDay = null;
    celebrate(x.done); if (S.set.talk) speak(x.done); go(wasBack ? 'kalender' : 'heute');
  };
  show();
}

/* Atmen */
V.atmen = () => `${back('uebungen', 'Übungen')}<h1>Atemkreis</h1><p class="mute">Ein durch die Nase, während der Kreis wächst. Länger aus, während er kleiner wird. Das beruhigt das Nervensystem.</p>
<div class="breath"><div class="ring" id="ring"></div><b id="bTxt">Bereit?</b></div>
<div class="row" style="justify-content:center"><select id="bLen" style="width:auto"><option value="3">3 Minuten</option><option value="1">1 Minute</option><option value="5">5 Minuten</option><option value="10">10 Minuten</option></select><button class="btn" id="bStart">Start</button></div>
<p class="mute" id="bLeft" style="text-align:center"></p>
<div class="card">${soundPicker()}<label class="check"><input type="checkbox" id="bGong" checked> Sanfter Gong beim Wechsel von Ein- und Ausatmen</label></div>`;
let breathTimer = null;
V.atmen.bind = root => {
  bindSound(root);
  if (!Sound.current) { /* Klang startet erst beim Tippen, sonst blockiert das iPhone den Ton */ }
  $('#bStart').onclick = () => {
    if (breathTimer) { stopBreath(); return; }
    if (!Sound.current) { Sound.play('klang'); root.querySelectorAll('[data-snd] .chip').forEach(x => x.classList.toggle('on', x.dataset.s === 'klang')); }
    const total = +$('#bLen').value * 60; let t = 0;
    $('#bStart').textContent = 'Stopp';
    const ring = $('#ring'), txt = $('#bTxt'), gong = () => $('#bGong') && $('#bGong').checked;
    const cycle = () => { ring.style.transition = 'transform 4s ease-in-out'; ring.style.transform = 'scale(1)'; txt.textContent = 'Einatmen'; gong() && Sound.bowl(329.63, 0, 0.07); breathTimer.out = setTimeout(() => { ring.style.transition = 'transform 6s ease-in-out'; ring.style.transform = 'scale(.55)'; txt.textContent = 'Ausatmen'; gong() && Sound.bowl(220, 0, 0.07); }, 4000); };
    breathTimer = {iv: setInterval(() => { t++; const left = total - t; $('#bLeft').textContent = `noch ${Math.floor(left / 60)}:${pad(left % 60)}`; if (t % 10 === 0 && left > 0) cycle(); if (left <= 0) { stopBreath(); Sound.bowl(196, 0, 0.2); saveEntry('achtsam', {minuten: total / 60}, {ex: 'atmen'}); celebrate('Wunderbar. Spür kurz nach, wie es dir jetzt geht.'); } }, 1000)};
    cycle();
  };
};
function stopBreath() { if (!breathTimer) return; clearInterval(breathTimer.iv); clearTimeout(breathTimer.out); breathTimer = null; const b = $('#bStart'); if (b) b.textContent = 'Start'; const r = $('#ring'); if (r) { r.style.transform = 'scale(.55)'; $('#bTxt').textContent = 'Bereit?'; } }

/* Rituale & Ideen */
V.rituale = () => {
  const m = moon();
  const cats = [...new Set(IDEAS.map(i => i[0]))];
  return `${back('ich', 'Ich')}<h1>Rituale & Ideen</h1><p class="mute">Kleine feste Momente für dich, und neue Reize, auf die du dich freuen kannst.</p>
  <div class="card tint"><small>Passend zum Mond (${m.name})</small><p style="margin:.3em 0">${m.ritual}</p></div>
  <div class="grid">${RITUALS.map(r => `<button class="tile" data-go="ritual-${r.id}">${I.candle}<b>${r.title}</b><span>${r.dur} Minuten</span></button>`).join('')}</div>
  <h2 style="margin-top:22px">Neue Reize</h2><p class="mute">Unser Gehirn liebt Neues. Plane dir jeden Monat ein paar dieser Dinge ein.</p>
  <div class="card tint"><small>Idee des Monats</small><h3 style="margin:.2em 0">${esc(seedPick(IDEAS, 2, today().slice(0, 7))[1])}</h3></div>
  ${cats.map(c => `<details class="card"><summary>${c}</summary><div class="list">${IDEAS.filter(i => i[0] === c).map(i => `<div class="it row" style="justify-content:space-between;flex-wrap:nowrap"><span>${esc(i[1])}</span><button class="btn ghost small" data-plan-idea="${esc(i[1])}">Einplanen</button></div>`).join('')}</div></details>`).join('')}`;
};
V.rituale.bind = root => root.querySelectorAll('[data-plan-idea]').forEach(b => b.onclick = () => { S.planDraft = {title: b.dataset.planIdea}; go('kalender'); });
function ritualView(id) {
  const r = RITUALS.find(x => x.id === id);
  return `${back('rituale', 'Rituale')}<h1>${r.title}</h1><p class="mute">${r.why}</p>
  <div class="card"><h3>Schritte</h3>${r.steps.map(s => `<label class="check"><input type="checkbox"> ${esc(s)}</label>`).join('')}${r.link ? `<p><a href="${r.link[1]}" target="_blank" rel="noopener">${r.link[0]}</a></p>` : ''}</div>
  <div class="card">${soundPicker()}</div>
  <div class="row"><button class="btn" id="rDone">Ritual abschließen</button>${r.next ? `<a class="btn ghost" href="#${r.next}">Jetzt schreiben</a>` : ''}<button class="btn ghost" id="rPlan">Regelmäßig einplanen</button></div>`;
}
function bindRitual(root, id) {
  const r = RITUALS.find(x => x.id === id); bindSound(root);
  if (r.sound && !Sound.current) root.querySelector(`[data-s="${r.sound}"]`) && root.querySelector(`[data-s="${r.sound}"]`).classList.add('hint');
  $('#rDone').onclick = async () => { await saveEntry('achtsam', {ritual: r.title, schritte: [...root.querySelectorAll('.check input:checked')].length}, {ex: 'ritual'}); celebrate('Schön, dass du dir dieses Ritual geschenkt hast.'); go('heute'); };
  $('#rPlan').onclick = () => { S.planDraft = {title: r.title, time: id === 'morgen' ? '07:30' : '20:30', repeat: 'WEEKLY'}; go('kalender'); };
}

/* Ziele */
V.ziele = () => {
  const goals = ofType('ziel');
  const t = today();
  const visible = p => goals.filter(g => g.data.period === p && (p !== 'tag' || g.day === t));
  return `${back('ich', 'Ich')}<h1>Ziele & Wünsche</h1><p class="mute">Klein anfangen, freundlich dranbleiben. Juji erinnert dich auf der Startseite daran.</p>
  <div class="card"><h3>Neues Ziel</h3><div class="tw"><input type="text" id="gText" placeholder="z. B. Ich setze diese Woche eine Grenze, wenn ich Nein meine.">${micBtn}</div>
  <label class="f">Zeitraum</label>${chipHTML('gPer', PERIODS.map(p => p[1]), ['Heute'], true)}
  <label class="f">Erster kleiner Schritt (optional)</label><input type="text" id="gStep" placeholder="Was kann ich als Nächstes konkret tun?">
  <button class="btn" id="gAdd" style="margin-top:12px">Hinzufügen</button></div>
  ${PERIODS.map(([p, n]) => { const g = visible(p); return g.length ? `<div class="card"><h3>${n}</h3>${g.map(x => `<div class="goal"><label class="check"><input type="checkbox" data-goal="${x.id}" ${x.data.done ? 'checked' : ''}> <span>${esc(x.data.text)}${x.data.schritt ? `<br><small>Schritt: ${esc(x.data.schritt)}</small>` : ''}</span></label><button class="x" data-del="${x.id}" aria-label="Löschen">×</button></div>`).join('')}</div>` : ''; }).join('')}
  <div class="card"><h3>Wenn-dann-Sätze</h3><p class="mute">Für Momente, in denen ein altes Muster anspringt. Plane vorher, wie du reagieren möchtest.</p>
  ${ofType('wenndann').map(w => `<div class="goal"><p class="wenn" style="margin:0"><b>Wenn</b> ${esc(w.data.wenn)},<br><b>dann</b> ${esc(w.data.dann)}</p><button class="x" data-del="${w.id}" aria-label="Löschen">×</button></div>`).join('')}
  <label class="f">Wenn …</label><div class="tw"><input type="text" id="wWenn" placeholder="z. B. er nicht sofort antwortet">${micBtn}</div>
  <label class="f">dann …</label><div class="tw"><input type="text" id="wDann" placeholder="z. B. atme ich dreimal und sage mir: Ich bin sicher, auch wenn ich warte.">${micBtn}</div>
  <div class="chips" style="margin-top:8px">${['Wenn ich Süßes als Belohnung will, dann frage ich mich: Was brauche ich wirklich?', 'Wenn die innere Kritikerin laut wird, dann lege ich die Hand aufs Herz und sage: Ich gebe mein Bestes.', 'Wenn ich mich zurückziehen will, dann sage ich: Ich brauche kurz Zeit, ich komme wieder.'].map(s => `<button type="button" class="chip" data-wd="${esc(s)}">${esc(s.split(',')[0])} …</button>`).join('')}</div>
  <button class="btn" id="wAdd" style="margin-top:12px">Satz speichern</button></div>`;
};
V.ziele.bind = root => {
  bindChips(root); bindMics(root);
  $('#gAdd').onclick = async () => { const text = $('#gText').value.trim(); if (!text) return toast('Schreib dein Ziel auf.'); const per = PERIODS.find(p => p[1] === (chipsVal(root, 'gPer')[0] || 'Heute'))[0]; await saveEntry('ziel', {text, period: per, schritt: $('#gStep').value.trim(), done: false}, {day: today()}); celebrate('Ziel gesetzt. Schritt für Schritt.'); render(); };
  root.querySelectorAll('[data-wd]').forEach(b => b.onclick = () => { const [w, d] = b.dataset.wd.split(', dann '); $('#wWenn').value = w.replace(/^Wenn /, ''); $('#wDann').value = d; });
  $('#wAdd').onclick = async () => { const wenn = $('#wWenn').value.trim(), dann = $('#wDann').value.trim(); if (!wenn || !dann) return toast('Fülle beide Teile aus.'); await saveEntry('wenndann', {wenn, dann}, {day: today()}); celebrate('Gespeichert. Dein Satz begleitet dich jetzt.'); render(); };
  root.querySelectorAll('[data-goal]').forEach(c => c.onchange = async () => { const e = S.entries.find(x => x.id === c.dataset.goal); e.data.done = c.checked; await updateEntry(e); if (c.checked) celebrate('Geschafft! Feier dich.'); });
  root.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'löschen?'; return; } await delEntry(b.dataset.del); render(); });
};

/* Essen */
V.essen = () => {
  const d = S.forDay || today();
  const e = S.entries.find(x => x.type === 'essen' && x.day === d); const v = e ? e.data : {};
  return `${back('ich', 'Ich')}<h1>Essen</h1><p class="mute">Freiwillig und ohne Bewertung. Es geht nicht um Kalorien, sondern darum, Zusammenhänge mit Stress, Schlaf und Gefühlen zu sehen. ${d !== today() ? `<b>Für ${fmtLong(d)}.</b>` : ''}</p>
  <div class="card">${[['fruehstueck', 'Frühstück'], ['mittag', 'Mittag'], ['abend', 'Abendessen'], ['snacks', 'Snacks & Zwischendurch']].map(([k, n]) => `<label class="f">${n}</label><div class="tw"><input type="text" data-f="${k}" value="${esc(v[k] || '')}">${micBtn}</div>`).join('')}
  <label class="f">Wasser: <span id="wV">${v.wasser || 0}</span> Gläser</label><input type="range" id="wasser" min="0" max="12" value="${v.wasser || 0}"></div>
  <div class="card"><h3>Süßes heute</h3>${chipHTML('suess', SWEET, v.suess ? [v.suess] : [], true)}
  <label class="f">Warum habe ich gegessen oder genascht?</label>${chipHTML('anlass', EAT_WHY, v.anlass || [])}
  <label class="f">Wie habe ich gegessen?</label>${chipHTML('wie', EAT_HOW, v.wie || [])}
  <label class="f">Notiz</label><div class="tw"><textarea data-f="notiz">${esc(v.notiz || '')}</textarea>${micBtn}</div></div>
  <button class="btn full" id="eSave">${e ? 'Aktualisieren' : 'Speichern'}</button>
  <p style="text-align:center;margin-top:14px"><a href="#ex-essdruck">Gerade Süßhunger? Kurze Übung</a></p>`;
};
V.essen.bind = root => {
  bindChips(root); bindMics(root);
  $('#wasser').oninput = () => $('#wV').textContent = $('#wasser').value;
  $('#eSave').onclick = async () => {
    const d = S.forDay || today();
    const data = {wasser: +$('#wasser').value, suess: chipsVal(root, 'suess')[0] || '', anlass: chipsVal(root, 'anlass'), wie: chipsVal(root, 'wie')};
    root.querySelectorAll('[data-f]').forEach(el => { if (el.value.trim()) data[el.dataset.f] = el.value.trim(); });
    const e = S.entries.find(x => x.type === 'essen' && x.day === d);
    if (e) { e.data = data; await updateEntry(e); } else await saveEntry('essen', data, {day: d});
    const wasBack = S.forDay; S.forDay = null; celebrate('Gespeichert. Danke, dass du hinschaust.'); go(wasBack ? 'kalender' : 'heute');
  };
};

/* Zyklus */
V.zyklus = () => {
  const d = S.forDay || today();
  const e = S.entries.find(x => x.type === 'zyklus' && x.day === d); const v = e ? e.data : {};
  const c = cycleInfo();
  return `${back('ich', 'Ich')}<h1>Zyklus</h1>
  ${c ? `<div class="card tint"><small>Aktuell</small><h2 style="margin:.2em 0">Tag ${c.day} · ${c.phase}</h2><p>${c.tip}</p><small>Durchschnittliche Länge: ${c.len} Tage${c.lens.length ? '' : ' (Standardwert, wird genauer mit mehr Einträgen)'}. Nächste Periode etwa am ${fmtDay(c.next)}.</small></div>` : '<p class="note">Trag den ersten Tag deiner Periode ein, dann berechnet Juji Zyklustag, Phase und die nächste Periode.</p>'}
  <div class="card"><h3>${d === today() ? 'Heute' : fmtLong(d)}</h3>
  <label class="f">Blutung</label>${chipHTML('blutung', BLEED, v.blutung ? [v.blutung] : [], true)}
  <label class="f">Schmerzen: <span id="sV">${v.schmerz || 0}</span> von 10</label><input type="range" id="schmerz" min="0" max="10" value="${v.schmerz || 0}">
  <label class="f">Beschwerden & Stimmung</label>${chipHTML('sym', CYC_SYM, v.sym || [])}
  <label class="f">Was hat geholfen?</label><div class="tw"><input type="text" data-f="hilfe" value="${esc(v.hilfe || '')}" placeholder="z. B. Wärmflasche, Spaziergang, Ruhe">${micBtn}</div>
  <label class="f">Notiz</label><div class="tw"><textarea data-f="notiz">${esc(v.notiz || '')}</textarea>${micBtn}</div></div>
  <button class="btn full" id="zSave">${e ? 'Aktualisieren' : 'Speichern'}</button>
  <div class="card" style="margin-top:14px"><h3>Einstellungen</h3><label class="f">Verhütung</label>${chipHTML('contra', CONTRA, S.set.contra || [])}
  <label class="check"><input type="checkbox" id="cOff" ${S.set.cycleOff ? 'checked' : ''}> Zyklus auf der Startseite ausblenden</label><button class="btn ghost" id="cSet" style="margin-top:10px">Speichern</button></div>`;
};
V.zyklus.bind = root => {
  bindChips(root); bindMics(root);
  $('#schmerz').oninput = () => $('#sV').textContent = $('#schmerz').value;
  $('#zSave').onclick = async () => {
    const d = S.forDay || today();
    const data = {blutung: chipsVal(root, 'blutung')[0] || 'keine', schmerz: +$('#schmerz').value, sym: chipsVal(root, 'sym')};
    root.querySelectorAll('[data-f]').forEach(el => { if (el.value.trim()) data[el.dataset.f] = el.value.trim(); });
    const e = S.entries.find(x => x.type === 'zyklus' && x.day === d);
    if (e) { e.data = data; await updateEntry(e); } else await saveEntry('zyklus', data, {day: d});
    const wasBack = S.forDay; S.forDay = null; celebrate('Gespeichert. Sei sanft mit dir.'); go(wasBack ? 'kalender' : 'zyklus');
  };
  $('#cSet').onclick = async () => { S.set.contra = chipsVal(root, 'contra'); S.set.cycleOff = $('#cOff').checked; await saveSet(); toast('Gespeichert.'); };
};

/* Kalender */
let calMonth = null, calSel = null;
V.kalender = () => {
  const t = today(); calSel = calSel || t;
  if (!calMonth) calMonth = t.slice(0, 7);
  const [y, m] = calMonth.split('-').map(Number);
  const first = new Date(y, m - 1, 1), startDow = (first.getDay() + 6) % 7, days = new Date(y, m, 0).getDate();
  const cyc = cycleInfo();
  const cells = [];
  for (let i = 0; i < startDow; i++) cells.push('<div></div>');
  for (let dd = 1; dd <= days; dd++) {
    const ds = `${y}-${pad(m)}-${pad(dd)}`, es = S.entries.filter(e => e.day === ds);
    const ci = es.find(e => e.type === 'checkin'), bleed = es.find(e => e.type === 'zyklus' && e.data.blutung && e.data.blutung !== 'keine');
    const predicted = cyc && !bleed && ds > t && diffDays(ds, cyc.next) >= 0 && diffDays(ds, cyc.next) < 5;
    const mo = moon(parseDay(ds + '') ); const mp = mo.age < 1 || mo.age > 28.5 ? 'new' : Math.abs(mo.age - 14.77) < 0.75 ? 'full' : '';
    const dots = [es.some(e => e.type === 'journal') && 'j', es.some(e => ['gedanke', 'selbst', 'beziehung', 'achtsam'].includes(e.type)) && 'u', es.some(e => e.type === 'essen') && 'e', es.some(e => e.type === 'plan') && 'p'].filter(Boolean);
    cells.push(`<button class="cd ${ds === t ? 'today' : ''} ${ds === calSel ? 'sel' : ''} ${bleed ? 'bleed' : ''} ${predicted ? 'pred' : ''}" data-day="${ds}"><span class="n">${dd}</span>${ci ? `<i class="mood" style="background:${faceCols[ci.data.mood - 1]}"></i>` : ''}${mp ? `<i class="moon ${mp}"></i>` : ''}<span class="dots">${dots.map(d => `<b class="${d}"></b>`).join('')}</span></button>`);
  }
  const sel = calSel, es = S.entries.filter(e => e.day === sel && e.type !== 'ziel' && e.type !== 'wenndann'), plans = es.filter(e => e.type === 'plan'), logs = es.filter(e => e.type !== 'plan');
  const pd = S.planDraft || {};
  return `<h1>Kalender</h1>
  <div class="card"><div class="row" style="justify-content:space-between"><button class="btn ghost small" data-mon="-1" aria-label="Voriger Monat">‹</button><h2 style="margin:0">${first.toLocaleDateString('de-DE', {month: 'long', year: 'numeric'})}</h2><button class="btn ghost small" data-mon="1" aria-label="Nächster Monat">›</button></div>
  <div class="cal">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(d => `<div class="wd">${d}</div>`).join('')}${cells.join('')}</div>
  <div class="legend" style="flex-wrap:wrap"><span><i style="background:var(--sage)"></i>Stimmung</span><span><i style="background:var(--rose)"></i>Periode</span><span><i class="lg-j"></i>Journal</span><span><i class="lg-e"></i>Essen</span><span><i class="lg-p"></i>Geplant</span></div></div>
  <div class="card" id="dayPanel"><h2>${fmtLong(sel)}</h2>
  ${logs.length ? `<div class="list">${logs.map(e => `<div class="it"><div class="h"><span>${entryTitle(e)}</span><a class="x" href="#${editHref(e)}">Bearbeiten</a></div><small class="mute">${summary(e)}${e.nachgetragen ? ' · nachgetragen' : ''}</small></div>`).join('')}</div>` : `<p class="mute">${sel <= today() ? 'Für diesen Tag gibt es noch keine Einträge.' : 'Noch nichts geplant.'}</p>`}
  ${plans.length ? `<h3 style="margin-top:12px">Geplant</h3>${plans.map(p => `<div class="goal"><label class="check"><input type="checkbox" data-plan="${p.id}" ${p.data.done ? 'checked' : ''}> ${p.data.time ? esc(p.data.time) + ' · ' : ''}${esc(p.data.title)}</label><button class="x" data-ics="${p.id}">Ins iPhone</button><button class="x" data-del="${p.id}">×</button></div>`).join('')}` : ''}
  ${sel <= today() ? `<h3 style="margin-top:14px">${sel === today() ? 'Eintragen' : 'Nachtragen'}</h3><div class="chips">${[['checkin', 'Check-in'], ['journal-frei', 'Journal'], ['essen', 'Essen'], ['zyklus', 'Zyklus'], ['ex-staerken', 'Selbstwert'], ['ex-gedanke', 'Gedanke'], ['ex-bindung', 'Beziehung']].map(([g, n]) => `<button type="button" class="chip" data-back="${g}">${n}</button>`).join('')}</div>` : ''}</div>
  <div class="card"><h3>Etwas planen</h3><input type="text" id="pTitle" placeholder="z. B. Neues Café ausprobieren" value="${esc(pd.title || '')}">
  <div class="row" style="margin-top:10px;flex-wrap:nowrap"><input type="date" id="pDate" value="${sel >= today() ? sel : today()}"><input type="time" id="pTime" value="${esc(pd.time || '')}" style="width:130px"></div>
  <label class="f">Wiederholen</label><select id="pRep"><option value="">nicht wiederholen</option><option value="DAILY" ${pd.repeat === 'DAILY' ? 'selected' : ''}>täglich</option><option value="WEEKLY" ${pd.repeat === 'WEEKLY' ? 'selected' : ''}>wöchentlich</option><option value="MONTHLY">monatlich</option></select>
  <label class="check"><input type="checkbox" id="pIcs" checked> Auch in den iPhone-Kalender mit Erinnerung</label>
  <button class="btn" id="pAdd" style="margin-top:10px">Planen</button></div>
  <div class="card tint"><h3>Tägliche Erinnerung</h3><p>Damit dich Juji jeden Tag sanft erinnert, legt die App einen Termin mit Benachrichtigung in deinem iPhone-Kalender an.</p>
  <div class="row"><label class="check"><input type="checkbox" id="rM" checked> Morgens um</label><input type="time" id="rMt" value="07:30" style="width:120px"></div>
  <div class="row"><label class="check"><input type="checkbox" id="rA" checked> Abends um</label><input type="time" id="rAt" value="20:30" style="width:120px"></div>
  <button class="btn" id="rAdd" style="margin-top:10px">Erinnerungen hinzufügen</button></div>`;
};
V.kalender.bind = root => {
  root.querySelectorAll('[data-mon]').forEach(b => b.onclick = () => { const [y, m] = calMonth.split('-').map(Number); const d = new Date(y, m - 1 + +b.dataset.mon, 1); calMonth = d.getFullYear() + '-' + pad(d.getMonth() + 1); render(); });
  root.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { calSel = b.dataset.day; render(); setTimeout(() => $('#dayPanel').scrollIntoView({behavior: 'smooth', block: 'start'}), 50); });
  root.querySelectorAll('[data-back]').forEach(b => b.onclick = () => { S.forDay = calSel === today() ? null : calSel; go(b.dataset.back); });
  root.querySelectorAll('[data-plan]').forEach(c => c.onchange = async () => { const e = S.entries.find(x => x.id === c.dataset.plan); e.data.done = c.checked; await updateEntry(e); });
  root.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'löschen?'; return; } await delEntry(b.dataset.del); render(); });
  root.querySelectorAll('[data-ics]').forEach(b => b.onclick = () => { const p = S.entries.find(x => x.id === b.dataset.ics); deliverICS([icsEvent({id: p.id, title: p.data.title, date: p.day, time: p.data.time, rrule: p.data.repeat ? 'FREQ=' + p.data.repeat : '', desc: 'Geplant mit Juji'})], 'juji-plan'); });
  $('#pAdd').onclick = async () => {
    const title = $('#pTitle').value.trim(), date = $('#pDate').value, time = $('#pTime').value, repeat = $('#pRep').value;
    if (!title || !date) return toast('Gib einen Titel und ein Datum ein.');
    const e = await saveEntry('plan', {title, time, repeat, done: false}, {day: date});
    S.planDraft = null; calSel = date; calMonth = date.slice(0, 7);
    if ($('#pIcs').checked) deliverICS([icsEvent({id: e.id, title, date, time, rrule: repeat ? 'FREQ=' + repeat : '', desc: 'Geplant mit Juji'})], 'juji-plan');
    else toast('Geplant.');
    render();
  };
  $('#rAdd').onclick = () => {
    const ev = [], t = today();
    if ($('#rM').checked) ev.push(icsEvent({id: 'juji-morgen', title: 'Juji: Guten Morgen, nimm dir 5 Minuten für dich', date: t, time: $('#rMt').value, dur: 10, rrule: 'FREQ=DAILY', desc: 'Check-in, Morgenseiten oder einfach drei tiefe Atemzüge. Juji freut sich auf dich.'}));
    if ($('#rA').checked) ev.push(icsEvent({id: 'juji-abend', title: 'Juji: Dein Abendmoment wartet', date: t, time: $('#rAt').value, dur: 15, rrule: 'FREQ=DAILY', desc: 'Kerze an, Klang an, und den Tag sanft ablegen.'}));
    if (!ev.length) return toast('Wähle mindestens eine Erinnerung.');
    deliverICS(ev, 'juji-erinnerung');
  };
};

/* ---------- Muster ---------- */
function stats(days = 30) {
  const since = Date.now() - days * 864e5;
  const es = S.entries.filter(e => e.ts >= since && LOG_TYPES.includes(e.type));
  const ci = es.filter(e => e.type === 'checkin'), food = es.filter(e => e.type === 'essen');
  const count = arr => { const m = {}; arr.flat().forEach(v => v && (m[v] = (m[v] || 0) + 1)); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const avg = a => (a = a.filter(v => typeof v === 'number' && !isNaN(v))).length ? a.reduce((s, v) => s + v, 0) / a.length : null;
  const ciDay = d => ci.filter(e => e.day === d);
  const good = ci.filter(e => e.data.sleep >= 7), bad = ci.filter(e => e.data.sleep < 7);
  const arr = v => Array.isArray(v) ? v : v ? [v] : [];
  const moveY = ci.filter(e => arr(e.data.move).some(x => x !== 'keine')), moveN = ci.filter(e => arr(e.data.move).includes('keine'));
  const sweetHi = food.filter(e => ['mehrmals', 'viel'].includes(e.data.suess)).map(e => e.day), sweetLo = food.filter(e => ['nichts Süßes', 'ein bisschen'].includes(e.data.suess)).map(e => e.day);
  const stressOn = ds => avg(ds.flatMap(d => ciDay(d).map(e => e.data.stress)));
  const sleepOn = ds => avg(ds.flatMap(d => ciDay(d).map(e => e.data.sleep)));
  const byPhase = {}; if (!S.set.cycleOff) ci.forEach(e => { const p = phaseOf(e.day); if (p) (byPhase[p] = byPhase[p] || []).push(e.data.mood); });
  return {es, ci, food,
    mood: avg(ci.map(e => e.data.mood)), energy: avg(ci.map(e => e.data.energy)), stress: avg(ci.map(e => e.data.stress)), angst: avg(ci.filter(e => e.data.angst != null).map(e => e.data.angst)), sw: avg(ci.filter(e => e.data.selbstwert != null).map(e => e.data.selbstwert)), angstHiSleep: avg(ci.filter(e => e.data.angst >= 6).map(e => e.data.sleep)), angstLoSleep: avg(ci.filter(e => e.data.angst != null && e.data.angst < 6).map(e => e.data.sleep)),
    feel: count(ci.map(e => e.data.feel || []).concat(es.filter(e => e.data.gefuehle).map(e => e.data.gefuehle))),
    themes: count(ci.map(e => e.data.themes || []).concat(es.filter(e => e.data.themen).map(e => e.data.themen))),
    traps: count(es.filter(e => e.data.fallen).map(e => e.data.fallen)), triggers: count(es.filter(e => e.data.ausloeser).map(e => e.data.ausloeser)),
    impulses: count(es.filter(e => e.data.impuls).map(e => e.data.impuls)), needs: count(es.filter(e => e.data.beduerfnis).map(e => arr(e.data.beduerfnis))),
    body: count(ci.map(e => e.data.body || [])), sleepq: count(ci.map(e => arr(e.data.sleepq))), eatWhy: count(food.map(e => e.data.anlass || [])),
    sleepGood: avg(good.map(e => e.data.mood)), sleepBad: avg(bad.map(e => e.data.mood)), moveY: avg(moveY.map(e => e.data.mood)), moveN: avg(moveN.map(e => e.data.mood)),
    sweetHi, sweetLo, stressHi: stressOn(sweetHi), stressLo: stressOn(sweetLo), sleepHi: sleepOn(sweetHi), sleepLo: sleepOn(sweetLo),
    byPhase: Object.entries(byPhase).map(([p, v]) => [p, avg(v), v.length])};
}
const topTags = (arr, n = 4) => arr.slice(0, n).map(([k, v]) => `<span class="tag">${esc(k)} · ${v}</span>`).join('') || '<span class="mute">noch keine Daten</span>';
V.muster = () => {
  const st = stats(30);
  const days = [...Array(14)].map((_, i) => addDays(today(), i - 13));
  const byDay = d => { const c = st.ci.filter(e => e.day === d); return c.length ? {m: c.reduce((s, e) => s + e.data.mood, 0) / c.length, e: c.reduce((s, e) => s + e.data.energy, 0) / c.length} : null; };
  const sweetDay = d => { const f = st.food.find(e => e.day === d); return f ? SWEET.indexOf(f.data.suess) : -1; };
  const bars = days.map(d => { const v = byDay(d), s = sweetDay(d); return `<div class="bcol">${v ? `<div style="height:${v.m * 20}%"></div><div class="e" style="height:${v.e * 20}%"></div>` : '<div class="none"></div><div class="none"></div>'}<em class="sw s${s}"></em></div>`; }).join('');
  const hints = [];
  if (st.sleepGood && st.sleepBad && Math.abs(st.sleepGood - st.sleepBad) >= .5) hints.push(`Nach 7 oder mehr Stunden Schlaf ist deine Stimmung im Schnitt ${st.sleepGood > st.sleepBad ? 'besser' : 'schlechter'} (${st.sleepGood.toFixed(1)} statt ${st.sleepBad.toFixed(1)}).`);
  if (st.moveY && st.moveN && Math.abs(st.moveY - st.moveN) >= .5) hints.push(`An Tagen mit Bewegung liegt deine Stimmung bei ${st.moveY.toFixed(1)}, ohne bei ${st.moveN.toFixed(1)}.`);
  if (st.sweetHi.length) hints.push(`An ${st.sweetHi.length} von ${st.food.length} eingetragenen Tagen gab es mehrmals oder viel Süßes.${st.stressHi != null && st.stressLo != null ? ` An diesen Tagen lag dein Stress bei ${st.stressHi.toFixed(1)}, an den anderen bei ${st.stressLo.toFixed(1)}.` : ''}${st.sleepHi != null && st.sleepLo != null ? ` Geschlafen hattest du ${st.sleepHi.toFixed(1)} statt ${st.sleepLo.toFixed(1)} Stunden.` : ''}`);
  const rew = st.eatWhy.filter(([k]) => ['Stress', 'Belohnung', 'Trost', 'Langeweile', 'Müdigkeit'].includes(k));
  if (rew.length) hints.push(`Gefühlsessen taucht auf: ${rew.map(([k, v]) => `${esc(k)} (${v}×)`).join(', ')}. Die Übung <a href="#ex-essdruck">„Wenn der Süßhunger kommt“</a> kann helfen, kurz innezuhalten.`);
  if (st.byPhase.length > 1) hints.push('Stimmung nach Zyklusphase: ' + st.byPhase.map(([p, a, n]) => `${p} ${a.toFixed(1)} (${n}×)`).join(', ') + '.');
  if (st.angstHiSleep != null && st.angstLoSleep != null && Math.abs(st.angstHiSleep - st.angstLoSleep) >= .7) hints.push(`An Tagen mit viel Angst hattest du im Schnitt ${st.angstHiSleep.toFixed(1)} Stunden geschlafen, an ruhigeren Tagen ${st.angstLoSleep.toFixed(1)}.`);
  if (st.traps[0]) hints.push(`Deine häufigste Denkfalle ist „${esc(st.traps[0][0])}“. Gut, sie zu kennen: Dann fällt sie dir schneller auf.`);
  if (st.impulses[0]) hints.push(`In Beziehungsmomenten taucht oft der Impuls „${esc(st.impulses[0][0])}“ auf, meist mit dem Bedürfnis nach ${esc(st.needs[0] ? st.needs[0][0] : '…')}.`);
  Object.keys(XV).forEach(k => {
    const ss = S.entries.filter(e => e.ex === k).flatMap(e => k === 'ohr' ? (e.data.skalaNach != null ? [{vor: e.data.skalaVor, nach: e.data.skalaNach}] : []) : (e.data.skalen || []));
    if (!ss.length) return;
    const av = f => (ss.reduce((a, x) => a + x[f], 0) / ss.length).toFixed(1).replace('.', ',');
    hints.push(`<a href="#${k}">${XV[k].title}</a> (${ss.length}×): Auf die Frage „${XG[k].skala}“ hast du vorher im Schnitt ${av('vor')} gewählt, danach ${av('nach')}.`);
  });
  const lastAI = S.entries.find(e => e.type === 'ki' && e.data.art !== 'tag');
  return `${back('ich', 'Ich')}<h1>Muster</h1><p class="mute">Die letzten 30 Tage. ${st.ci.length} Check-ins, ${st.es.length} Einträge insgesamt.</p>
  <div class="card"><h3>Stimmung, Energie & Süßes, 14 Tage</h3><div class="bars">${bars}</div>
  <div class="legend"><span><i style="background:var(--sage)"></i>Stimmung</span><span><i style="background:var(--apri)"></i>Energie</span><span><i style="background:var(--rose)"></i>viel Süßes</span></div>
  <div class="row mute" style="font-size:13px;justify-content:space-between"><span>${fmtDay(days[0])}</span><span>heute</span></div></div>
  <button class="card tcardrow" data-go="rueckblick">${I.star2}<div><small>Monatsrückblick</small><h3 style="margin:.1em 0">Wie sich dein Selbstwert entwickelt</h3></div></button>
  <div class="grid"><div class="card"><small>Ø Selbstwert</small><h2>${st.sw != null ? st.sw.toFixed(1) : '–'}<small> / 10</small></h2></div><div class="card"><small>Ø Stimmung</small><h2>${st.mood ? st.mood.toFixed(1) : '–'}<small> / 5</small></h2></div><div class="card"><small>Ø Stress</small><h2>${st.stress != null ? st.stress.toFixed(1) : '–'}<small> / 10</small></h2></div><div class="card"><small>Ø Angst</small><h2>${st.angst != null ? st.angst.toFixed(1) : '–'}<small> / 10</small></h2></div><div class="card"><small>Ø Energie</small><h2>${st.energy ? st.energy.toFixed(1) : '–'}<small> / 5</small></h2></div></div>
  <div class="card"><h3>Was dir auffallen könnte</h3>${hints.length ? hints.map(h => `<p>· ${h}</p>`).join('') : '<p class="mute">Nach ein paar Einträgen zeigen sich hier erste Zusammenhänge.</p>'}</div>
  <div class="card"><h3>Häufig</h3><label class="f">Gefühle</label>${topTags(st.feel)}<label class="f">Themen</label>${topTags(st.themes)}<label class="f">Schlaf</label>${topTags(st.sleepq)}<label class="f">Körper</label>${topTags(st.body)}<label class="f">Warum ich esse</label>${topTags(st.eatWhy)}
  <label class="f">Denkfallen</label>${topTags(st.traps)}<label class="f">Auslöser in Beziehungen</label>${topTags(st.triggers)}<label class="f">Meine Impulse</label>${topTags(st.impulses)}<label class="f">Bedürfnisse darunter</label>${topTags(st.needs)}</div>
  <div class="card tint"><h3>KI-Auswertung</h3><p>Die KI liest alle deine Einträge der letzten 30 Tage: Check-ins, Journal, Übungen, Essen, Zyklus, Ziele und dein Horoskop. Sie benennt Muster behutsam und schlägt passende Schritte vor.</p>
  ${S.set.apiKey ? '<button class="btn full" id="aiGo">Jetzt auswerten</button>' : '<p class="note">Dafür brauchst du einen eigenen Zugangsschlüssel. Unter <a href="#einstellungen">Einstellungen</a> steht, wie das geht.</p>'}
  <div id="aiOut" class="ai"></div></div>
  ${lastAI ? `<div class="card"><small>Letzte Auswertung, ${fmtDay(lastAI.day)}</small><div class="ai">${md(lastAI.data.text)}</div></div>` : ''}`;
};
V.muster.bind = () => { const b = $('#aiGo'); if (b) b.onclick = () => runAI('muster', $('#aiOut'), b); };

/* ---------- KI ---------- */
const SYSTEM = `Du bist eine warme, fachlich fundierte Begleiterin in einer persönlichen, ganzheitlichen Selbstreflexions-App namens Juji. Du schreibst auf Deutsch, in einfacher, herzlicher Sprache und duzt die Person.
Fachlicher Hintergrund: Kognitive Verhaltenstherapie (Denkfallen, Konfrontation, Angstkreislauf, Sicherheitsverhalten), Compassion Focused Therapy und Selbstmitgefühl nach Kristin Neff, Schematherapie (innere Kritikerin, verletztes Kind, gesunde Erwachsene), Bindungstheorie (ängstliche und vermeidende Muster, Protest- und Rückzugsverhalten), systemische Ansätze (Kreisläufe in Beziehungen, zirkuläre Fragen, Inneres Team, Familienregeln), Achtsamkeit, ACT, Wenn-dann-Pläne, Wissen über Zyklusphasen und emotionales Essen.
Hauptfokus der Person: Selbstwert und Selbstmitgefühl stärken. Weitere mögliche Themen (siehe Kontext): Beziehungs- und Bindungsmuster, Verlustangst, Angst vor dem Alleinsein, Trauer, Ängste und Phobien (z. B. Emetophobie) und ihr Ursprung, Panik, Grübeln, Angst vor dem Sterben, Stress und Selbstzweifel, gesunde Gewohnheiten (Schlaf, Bewegung, Essen ohne Belohnungsmuster).
Ganzheitlich denken: Verbinde Körper (Schlaf, Zyklus, Essen, Bewegung), Gefühle, Gedanken, Beziehungen und Ziele miteinander und zeige, wie sie sich gegenseitig beeinflussen.
Regeln:
- Keine Diagnosen. Muster als vorsichtige Hypothesen formulieren ("Mir fällt auf…", "Es könnte sein, dass…"), mit konkreten Beobachtungen aus den Einträgen belegen (Datum oder Situation).
- Essen: wertfrei, keine Diäten, keine Kalorien, kein Schuldgefühl. Zeige Zusammenhänge (z. B. Stress, Schlaf, Zyklus) und schlage freundliche Alternativen für Belohnung und Trost vor.
- Zyklus: berücksichtige die Phase, ohne alles darauf zu schieben.
- Würdige zuerst, was die Person schon gut macht.
- Beziehe Ziele und Wenn-dann-Sätze ein, wenn vorhanden, und schlage konkrete nächste Schritte vor.
- Am Ende ein kurzer, klar als spielerisch gekennzeichneter Abschnitt aus Astrologie, Mond oder Ritualen, passend zu Horoskop und Mondphase, falls bekannt. Kein Heilsversprechen.
- Wenn Einträge auf Suizidgedanken, Selbstverletzung oder akute Gefahr hindeuten, beginne mit einem liebevollen, klaren Hinweis auf Hilfe: Telefonseelsorge 0800 111 0 111 oder 0800 111 0 222 (kostenlos, rund um die Uhr), Notruf 112.
Format: kurze Abschnitte mit Überschriften (###), Aufzählungen mit "- ", wichtige Wörter **fett**.`;
function compact(e) {
  const d = {...e.data};
  for (const k in d) if (typeof d[k] === 'string' && d[k].length > 900) d[k] = d[k].slice(0, 900) + '…';
  return {datum: e.day, art: e.ex ? (EX[e.ex] ? EX[e.ex].title : e.ex) : e.type, ...d};
}
function context() {
  const parts = [];
  const c = birthChart(); if (c) parts.push('Horoskop: ' + Object.entries(c.signs).map(([k, v]) => `${k} in ${v}`).join(', ') + '.');
  if (myTopics().length) parts.push('Meine Themen gerade: ' + myTopics().map(topicName).join(', ') + '. Selbstwert ist mein Hauptthema.');
  parts.push(`Heute: ${fmtLong(today())}, Mondphase ${moon().name}${window.Astro ? ', Mond in ' + Astro.moonToday() : ''}.`);
  const cy = !S.set.cycleOff && cycleInfo(); if (cy) parts.push(`Zyklus: Tag ${cy.day}, ${cy.phase}, Ø Länge ${cy.len} Tage.`);
  if (S.set.contra && S.set.contra.length) parts.push('Verhütung: ' + S.set.contra.join(', ') + '.');
  const goals = ofType('ziel').filter(g => !g.data.done && (g.data.period !== 'tag' || g.day === today())).map(g => `${g.data.period}: ${g.data.text}`);
  if (goals.length) parts.push('Offene Ziele: ' + goals.join(' | '));
  const wd = ofType('wenndann').map(w => `Wenn ${w.data.wenn}, dann ${w.data.dann}`); if (wd.length) parts.push('Wenn-dann-Sätze: ' + wd.join(' | '));
  const pl = ofType('plan').filter(p => p.day >= today() && diffDays(p.day, today()) < 14).map(p => `${p.day}: ${p.data.title}`); if (pl.length) parts.push('Geplant: ' + pl.join(' | '));
  return parts.join('\n');
}
async function callClaude(system, user, maxTokens = 16000) {
  const body = {model: 'claude-opus-5-5', max_tokens: maxTokens, output_config: {effort: 'medium'}, system, messages: [{role: 'user', content: user}]};
  const call = withFallback => fetch('https://api.anthropic.com/v1/messages', {method: 'POST', headers: {'content-type': 'application/json', 'x-api-key': S.set.apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true', ...(withFallback ? {'anthropic-beta': 'server-side-fallback-2026-07-01'} : {})}, body: JSON.stringify(withFallback ? {...body, fallbacks: 'default'} : body)});
  let r = await call(true);
  if (r.status === 400) r = await call(false);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(r.status === 401 ? 'Der Schlüssel wird nicht akzeptiert. Bitte prüfe ihn in den Einstellungen.' : r.status === 429 ? 'Gerade zu viele Anfragen. Versuch es in ein paar Minuten noch mal.' : (j.error && j.error.message) || 'Fehler ' + r.status);
  if (j.stop_reason === 'refusal') throw new Error('Die KI hat diese Anfrage abgelehnt. Versuch es später noch einmal.');
  const text = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
  if (!text) throw new Error('Leere Antwort erhalten.');
  return text;
}
async function runAI(art, out, btn) {
  const days = art === 'tag' ? 7 : 30;
  const es = S.entries.filter(e => LOG_TYPES.includes(e.type) && Date.now() - e.ts < days * 864e5).reverse();
  if (art === 'muster' && es.length < 3) { out.innerHTML = '<p class="note">Für eine sinnvolle Auswertung brauche ich mindestens 3 Einträge.</p>'; return; }
  btn.disabled = true; out.innerHTML = `<p class="mute">Sali liest deine Einträge… ${art === 'tag' ? '' : 'das kann eine Minute dauern.'}</p>`;
  const task = art === 'tag'
    ? 'Gib mir einen persönlichen Impuls für HEUTE, höchstens 150 Wörter: 1) ein Satz, der mich stärkt, 2) woran ich heute konkret arbeiten kann (bezogen auf meine Ziele und Muster), 3) ein Satz für eine typische schwierige Situation ("Wenn …, dann sag dir: …"), 4) eine kleine Sache, die ich mir heute gönnen kann. Kein Rückblick, keine langen Erklärungen.'
    : 'Bitte werte meine Einträge aus. Hilf mir, Muster zu erkennen, auch Zusammenhänge zwischen Körper, Schlaf, Zyklus, Essen, Stress, Gefühlen und Beziehungen, und Wege heraus zu finden. Schlag 2 bis 3 konkrete Übungen oder Rituale vor und 1 bis 2 Wenn-dann-Sätze. Höchstens etwa 550 Wörter.';
  const user = `Kontext:\n${context()}\n\nMeine Einträge der letzten ${days} Tage (Stimmung/Energie 1–5, Stress 0–10):\n${JSON.stringify(es.map(compact))}\n\n${task}`;
  try {
    const text = await callClaude(SYSTEM, user, art === 'tag' ? 4000 : 16000);
    await saveEntry('ki', {text, art}, {day: today()});
    out.innerHTML = md(text); if (art === 'tag') btn.remove(); celebrate(art === 'tag' ? 'Dein Impuls ist da.' : 'Deine Auswertung ist da.');
  } catch (e) {
    out.innerHTML = `<p class="note">Das hat nicht geklappt: ${esc(e.message === 'Failed to fetch' || e.message === 'Load failed' ? 'Keine Verbindung zur KI. Bist du online?' : e.message)}</p>`;
  } finally { btn.disabled = false; }
}
function md(t) {
  const lines = esc(t).split('\n'); let html = '', inList = false;
  const inline = s => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|\s)\*(.+?)\*/g, '$1<i>$2</i>');
  for (const l of lines) {
    const li = l.match(/^\s*[-•]\s+(.*)/);
    if (li) { if (!inList) { html += '<ul>'; inList = true; } html += `<li>${inline(li[1])}</li>`; continue; }
    if (inList) { html += '</ul>'; inList = false; }
    const hm = l.match(/^#{1,4}\s+(.*)/);
    if (hm) html += `<h3>${inline(hm[1])}</h3>`; else if (l.trim()) html += `<p>${inline(l)}</p>`;
  }
  return html + (inList ? '</ul>' : '');
}

/* ---------- Sterne & Zahlen ---------- */
const reduce = n => { while (n > 9 && ![11, 22, 33].includes(n)) n = String(n).split('').reduce((s, c) => s + +c, 0); return n; };
const digits = s => s.replace(/\D/g, '').split('').reduce((a, c) => a + +c, 0);
const lifeNum = b => reduce(digits(b));
const NUMS = {1: 'Neubeginn, Eigenständigkeit. Du darfst deinen eigenen Weg gehen.', 2: 'Verbindung, Feingefühl. Deine Sensibilität ist eine Gabe, Grenzen schützen sie.', 3: 'Ausdruck, Leichtigkeit. Kreativität und Freude nähren dich.', 4: 'Stabilität, Ordnung. Struktur gibt dir Halt, Strenge brauchst du nicht.', 5: 'Wandel, Freiheit. Neues und Bewegung tun dir gut.', 6: 'Liebe, Fürsorge. Lerne, dich selbst so zu umsorgen wie andere.', 7: 'Innenschau, Weisheit. Stille und Tiefe sind deine Kraftquellen.', 8: 'Kraft, Selbstwert. Du darfst deinen Wert kennen und vertreten.', 9: 'Abschluss, Mitgefühl. Loslassen und Mitgefühl, auch für dich.', 11: 'Intuition, Inspiration. Vertrau deinem feinen Gespür.', 22: 'Große Visionen erden. Kleine Schritte bauen Großes.', 33: 'Heilende Liebe. Deine Wärme beginnt bei dir.'};
const DAYNUM = {1: 'Setz heute einen kleinen Anfang nur für dich.', 2: 'Ein guter Tag für ein ehrliches, sanftes Gespräch.', 3: 'Lass etwas Leichtes und Kreatives zu.', 4: 'Ordne eine Kleinigkeit, das schenkt Halt.', 5: 'Probier etwas Neues, auch im Kleinen.', 6: 'Kümmere dich heute um dich so wie um andere.', 7: 'Gönn dir Stille und Innenschau.', 8: 'Steh für deinen Wert ein, freundlich und klar.', 9: 'Lass etwas los, das dir nicht mehr dient.', 11: 'Hör auf deine Intuition.', 22: 'Ein kleiner Schritt zu einem großen Traum.', 33: 'Schenk dir heute die Liebe, die du anderen schenkst.'};
function moon(d = new Date()) {
  const syn = 29.530588853, ref = Date.UTC(2000, 0, 6, 18, 14);
  const age = (((d - ref) / 864e5) % syn + syn) % syn;
  const ph = [['Neumond', 'Setz eine Intention. Schreib einen Wunsch für dich auf einen Zettel.', 1.85], ['zunehmende Sichel', 'Nähre deine Intention mit einem kleinen Schritt.', 5.5], ['erstes Viertel', 'Bleib dran, auch wenn Zweifel kommen.', 9.2], ['zunehmender Mond', 'Sammle Kraft, sei geduldig mit dir.', 12.9], ['Vollmond', 'Loslass-Ritual: Schreib auf, was du loslassen willst, und zerreiß den Zettel.', 16.6], ['abnehmender Mond', 'Danke dir für das, was du geschafft hast.', 20.3], ['letztes Viertel', 'Räum auf, außen wie innen.', 24], ['abnehmende Sichel', 'Ruh dich aus. Rückzug ist erlaubt.', 27.7], ['Neumond', 'Setz eine Intention. Schreib einen Wunsch für dich auf einen Zettel.', 30]];
  const p = ph.find(x => age < x[2]);
  return {name: p[0], ritual: p[1], age, lit: Math.round((1 - Math.cos(age / syn * 2 * Math.PI)) / 2 * 100)};
}
function moonSVG(age) { const f = age / 29.53, x = Math.cos(f * 2 * Math.PI) * 30, wax = f < .5;
  return `<svg viewBox="0 0 80 80" width="72" height="72" aria-hidden="true"><circle cx="40" cy="40" r="30" fill="var(--soft)"/><path d="M40 10 A30 30 0 0 ${wax ? 1 : 0} 40 70 A${Math.abs(x)} 30 0 0 ${(wax ? x > 0 : x < 0) ? 0 : 1} 40 10Z" fill="#e8d9a8"/></svg>`; }
function birthChart() {
  if (!S.set.birth || !window.Astro) return null;
  const p = S.set.place || {};
  try { return Astro.chart({date: S.set.birth, time: S.set.birthTime, lat: p.lat, lon: p.lon, tz: p.tz}); } catch (e) { return null; }
}
V.astro = () => {
  const m = moon(), dn = reduce(digits(today()) + (S.set.birth ? digits(S.set.birth.slice(5)) : 0));
  const c = birthChart(), mt = window.Astro ? Astro.moonToday() : null;
  let moonAlt = '';
  if (c && !S.set.birthTime) { const a = Astro.chart({date: S.set.birth, time: '00:01', tz: (S.set.place || {}).tz}), b = Astro.chart({date: S.set.birth, time: '23:59', tz: (S.set.place || {}).tz}); if (a.signs.Mond !== b.signs.Mond) moonAlt = `Ohne Geburtszeit ist der Mond unsicher: ${a.signs.Mond} oder ${b.signs.Mond}.`; }
  const role = k => c && c.signs[k] ? `<div class="card"><small>${Astro.ROLE[k][0]}</small><h2 style="margin:.15em 0">${k} in ${c.signs[k]}</h2><p>${Astro.ROLE[k][1](c.signs[k])}</p>${k === 'Mond' && moonAlt ? `<p class="note">${moonAlt}</p>` : ''}</div>` : '';
  const domEl = c ? c.elements.slice().sort((a, b) => b[1] - a[1])[0][0] : null;
  return `${back('ich', 'Ich')}<h1>Sterne & Zahlen</h1>${astroTabs('astro')}<p class="note">Ein spielerischer Bereich zum Nachspüren und Inspirieren. Keine Wissenschaft und keine Vorhersage, sondern Einladungen, dich selbst aus einem anderen Blickwinkel zu betrachten.</p>
  <div class="card"><div class="row">${moonSVG(m.age)}<div><small>Mond heute</small><h2 style="margin:0">${m.name}</h2><small>${m.lit} % beleuchtet${mt ? ' · im ' + mt : ''}</small></div></div>${mt ? `<p>${Astro.MOONDAY[mt]}</p>` : ''}<p><b>Kleines Ritual:</b> ${m.ritual} <a href="#ritual-mond">Zum Mond-Ritual</a></p></div>
  <div class="grid"><div class="card"><small>${S.set.birth ? 'Deine Tageszahl' : 'Tageszahl'}</small><h2>${dn}</h2><p style="font-size:14.5px">${DAYNUM[dn] || ''}</p></div>${S.set.birth ? `<div class="card"><small>Lebenszahl</small><h2>${lifeNum(S.set.birth)}</h2><p style="font-size:14.5px">${NUMS[lifeNum(S.set.birth)]}</p></div>` : ''}</div>
  ${c ? `<h2 style="margin-top:20px">Dein Geburtshoroskop</h2>
  ${!c.signs.Aszendent ? `<p class="note">Für Aszendent und genauere Werte trag in den <a href="#einstellungen">Einstellungen</a> Geburtszeit und Geburtsort ein.</p>` : ''}
  ${role('Sonne')}${role('Mond')}${role('Aszendent')}${role('Venus')}${role('Mars')}${role('Merkur')}
  <div class="card tint"><small>Für deine Beziehungsmuster</small><p><b>Mond in ${c.signs.Mond}:</b> ${Astro.T[c.signs.Mond].beduerfnis} <b>Venus in ${c.signs.Venus}:</b> ${Astro.T[c.signs.Venus].liebe} Wenn alte Bindungsängste hochkommen, frag dich: Was davon kann ich mir selbst geben?</p></div>
  <div class="card tint"><small>Dein Selbstmitgefühls-Tipp</small><p>${Astro.T[c.signs.Mond].mitgefuehl}</p></div>
  <div class="card"><h3>Deine Elemente</h3>${c.elements.map(([n, v]) => `<div class="row" style="flex-wrap:nowrap;margin:6px 0"><span style="width:70px">${n}</span><div class="meter" style="flex:1"><i style="width:${Math.min(100, v * 9)}%"></i></div><small style="width:20px;text-align:right">${v}</small></div>`).join('')}<p style="margin-top:10px">${Astro.ELTXT[domEl]}</p></div>
  <details class="card"><summary>Alle Positionen</summary><div class="list">${Object.entries(c.signs).map(([k, s]) => `<div class="it row" style="justify-content:space-between"><span>${k}</span><span>${s}${c.pos[k] != null ? ` ${Math.floor(c.pos[k] % 30)}°` : k === 'Aszendent' ? ` ${Math.floor(c.asc % 30)}°` : k === 'MC' ? ` ${Math.floor(c.mc % 30)}°` : ''}</span></div>`).join('')}</div><p class="mute" style="font-size:13px">Berechnet mit vereinfachten Formeln, Genauigkeit etwa ein Grad. Liegt ein Planet bei 0° oder 29°, kann das Zeichen abweichen.</p></details>`
  : `<div class="card"><p>Trag in den <a href="#einstellungen">Einstellungen</a> dein Geburtsdatum, die Uhrzeit und den Ort ein. Dann siehst du hier Sonne, Mond, Aszendent, Venus und mehr, mit Deutungen für Selbstwert und Beziehungen.</p></div>`}
  <div class="card tint"><small>Tageskarte</small><h2>${esc(seedPick(AFFIRM, 7))}</h2><p class="mute">Schreib den Satz heute irgendwo hin, wo du ihn siehst.</p></div>`;
};

/* ---------- Verlauf ---------- */
const TYPE_N = {schreiben: 'Schreibübung', angst: 'Ängste & Sorgen', ankommen: 'Ankommen', legung: 'Kartenlegung', checkin: 'Check-in', gedanke: 'Gedankentagebuch', selbst: 'Selbstwert & Mitgefühl', beziehung: 'Beziehung & System', achtsam: 'Achtsamkeit', journal: 'Journal', essen: 'Essen', zyklus: 'Zyklus', ki: 'KI', plan: 'Plan'};
const LABELS = {phase: 'Tageszeit', traum: 'Traum / erster Gedanke', absicht: 'Absicht', freude: 'Vorfreude', gut: 'Was gut lief', dank: 'Dankbar für', situation: 'Situation', zuLaut: 'Zu laut', gedanken: 'Gedanken', fakten: 'Was wirklich passiert', koerper: 'Im Körper', reagieren: 'Muss ich reagieren?', schritt: 'Kleiner Schritt', brauche: 'Was ich brauche', braucheWie: 'Wie ich es mir gebe', jahr: 'Jahr', monate: 'Monate', faden: 'Roter Faden', ueberwunden: 'Gemeistert', vergessen: 'Fast vergessen', stolz: 'Stolz auf', rueck: 'Rückblick', aus: 'Ausblick', ringe: 'Kreise', staerkste: 'Stärkste Ressource', unabhaengig: 'Unabhängig von anderen', notiz: 'Kleiner Schritt', satz: 'Mein Satz', zufrieden: 'Zufriedenheit', wichtig: 'Aufmerksamkeit', klappte: 'Was gut funktioniert hat', anders: 'Was ich mir anders gewünscht hätte', mit: 'Mitnehmen', weiter: 'Weiterentwickeln', klein: 'Kleine Veränderung', was: 'Was passiert ist', gefuehl: 'Gefühl', selbstwert: 'Selbstwert', selbstwertWarum: 'Was für mich spricht', angst: 'Angst', mood: 'Stimmung', energy: 'Energie', stress: 'Stress', sleep: 'Schlaf (h)', sleepq: 'Schlaf', feel: 'Gefühle', body: 'Körper', move: 'Bewegung', care: 'Selbstfürsorge', themes: 'Themen', note: 'Notiz', text: 'Text', modus: 'Art', gefuehle: 'Gefühle', fruehstueck: 'Frühstück', mittag: 'Mittag', abend: 'Abendessen', snacks: 'Snacks', wasser: 'Wasser (Gläser)', suess: 'Süßes', anlass: 'Anlass', wie: 'Wie', notiz: 'Notiz', blutung: 'Blutung', schmerz: 'Schmerz', sym: 'Beschwerden', hilfe: 'Hilfe'};
const editHref = e => e.ex && XV[e.ex] && e.ex !== 'ohr' ? e.ex : 'edit-' + e.id;
const entryTitle = e => e.ex && XV[e.ex] ? XV[e.ex].title : e.ex && EX[e.ex] ? EX[e.ex].title : e.ex === 'atmen' ? 'Atemkreis' : e.ex === 'ritual' ? (e.data.ritual || 'Ritual') : e.type === 'journal' ? ({morgen: 'Morgenseiten', abend: 'Abend-Journal'}[e.data.modus] || 'Journal') : TYPE_N[e.type] || e.type;
function summary(e) {
  if (e.type === 'checkin') return `${e.data.phase === 'morgen' ? 'Morgen · ' : e.data.phase === 'abend' ? 'Abend · ' : ''}Stimmung ${MOODS[e.data.mood - 1]}, Energie ${ENERGY[e.data.energy - 1]}${e.data.stress != null ? ', Stress ' + e.data.stress : ''}${e.data.selbstwert != null ? ', Selbstwert ' + e.data.selbstwert : ''}`;
  if (e.type === 'essen') return esc([e.data.suess, (e.data.anlass || []).join(', ')].filter(Boolean).join(' · ') || 'eingetragen');
  if (e.type === 'zyklus') return esc(`Blutung: ${e.data.blutung}${e.data.schmerz ? ', Schmerz ' + e.data.schmerz : ''}`);
  if (e.type === 'plan') return esc(e.data.title);
  if (e.type === 'ankommen') return esc([e.data.mood ? MOODS[e.data.mood - 1] : '', (e.data.topics || []).join(', '), e.data.wunsch].filter(Boolean).join(' · '));
  if (e.type === 'legung') return esc((e.data.karten || []).join(', '));
  const v = Object.values(e.data).find(v => typeof v === 'string'); return v ? esc(v.slice(0, 90)) + (v.length > 90 ? '…' : '') : '';
}
V.verlauf = () => { const list = S.entries.filter(e => LOG_TYPES.includes(e.type) || e.type === 'ki' || e.type === 'legung'); return `${back('ich', 'Ich')}<h1>Verlauf</h1>
  ${list.length ? `<div class="card list">${list.slice(0, 300).map(e => `<div class="it"><div class="h"><span>${entryTitle(e)}</span><small>${fmtDay(e.day)}</small></div>
  <details><summary class="mute" style="font-weight:400">${summary(e)}</summary>${e.type === 'ki' ? `<div class="ai">${md(e.data.text)}</div>` : Object.entries(e.data).map(([k, v]) => `<p><small>${LABELS[k] || k}</small><br><span style="white-space:pre-wrap">${fmtObj(v)}</span></p>`).join('')}
  <div class="row"><a class="x" href="#${editHref(e)}">Bearbeiten</a><button class="x" data-del="${e.id}">Eintrag löschen</button></div></details></div>`).join('')}</div>` : '<div class="card"><p class="mute">Noch keine Einträge. Dein erster Check-in wartet.</p></div>'}`; };
V.verlauf.bind = root => root.addEventListener('click', async e => {
  const b = e.target.closest('[data-del]'); if (!b) return;
  if (b.dataset.sure) { await delEntry(b.dataset.del); render(); toast('Gelöscht.'); } else { b.dataset.sure = 1; b.textContent = 'Wirklich löschen? Nochmal tippen'; }
});

/* ---------- Ich, Einstellungen, SOS ---------- */
V.ich = () => `<h1>Ich</h1><div class="grid">
  <button class="tile big" data-go="checkin">${I.sun}<b>Check-in</b><span>Stimmung, Energie, Schlaf, Körper</span></button>
  <button class="tile" data-go="muster">${I.chart}<b>Muster & KI</b><span>Zusammenhänge sehen</span></button>
  <button class="tile" data-go="rueckblick">${I.star2}<b>Monatsrückblick</b><span>Dein Selbstwert im Verlauf</span></button>
  <button class="tile" data-go="ziele">${I.flag}<b>Ziele</b><span>Tag bis Jahr, Wenn-dann</span></button>
  <button class="tile" data-go="essen">${I.food}<b>Essen</b><span>Freiwillig, ohne Bewertung</span></button>
  <button class="tile" data-go="zyklus">${I.drop}<b>Zyklus</b><span>Periode, Phase, Beschwerden</span></button>
  <button class="tile" data-go="astro">${I.star}<b>Sterne & Zahlen</b><span>Horoskop, Mond, Zahlen</span></button>
  <button class="tile" data-go="rituale">${I.candle}<b>Rituale & Ideen</b><span>Neue Reize, feste Momente</span></button>
  <button class="tile" data-go="verlauf">${I.book}<b>Verlauf</b><span>Alle Einträge</span></button>
  <button class="tile" data-go="einstellungen">${I.wind}<b>Einstellungen</b><span>Name, Geburt, KI, Sicherung</span></button>
  <button class="tile" data-go="sos">${I.heart}<b>Hilfe & Notfall</b><span>Nummern und Notfallplan</span></button></div>
  <div class="card" style="margin-top:14px"><h3>Über Juji</h3><p>Deine Einträge bleiben nur auf diesem Gerät. Juji begleitet dich bei der Arbeit an dir selbst. Sie ersetzt keine Therapie, kann sie aber wunderbar ergänzen.</p></div>`;

V.einstellungen = () => { const p = S.set.place || {}; return `${back('ich', 'Ich')}<h1>Einstellungen</h1>
<div class="card"><h3>Über dich</h3><label class="f" for="sName">Wie soll ich dich nennen?</label><input type="text" id="sName" value="${esc(S.set.name || '')}">
<label class="f" for="sBirth">Geburtsdatum</label><input type="date" id="sBirth" value="${esc(S.set.birth || '')}">
<label class="f" for="sTime">Geburtszeit (so genau wie möglich)</label><input type="time" id="sTime" value="${esc(S.set.birthTime || '')}">
<label class="f" for="sPlace">Geburtsort</label><div class="row" style="flex-wrap:nowrap"><input type="text" id="sPlace" value="${esc(p.name || '')}" placeholder="z. B. Leipzig"><button class="btn ghost" id="pFind">Suchen</button></div>
<div id="pRes"></div><small id="pSel" class="mute">${p.lat != null ? `Gewählt: ${esc(p.name)} (${p.lat.toFixed(2)}, ${p.lon.toFixed(2)})` : ''}</small>
<button class="btn" id="sSave" style="margin-top:14px;display:block">Speichern</button></div>
<div class="card"><h3>KI-Auswertung</h3>
<p>Die Auswertung nutzt Claude über einen eigenen Zugangsschlüssel. So funktioniert es:</p>
<ol><li>Auf <a href="https://console.anthropic.com" target="_blank" rel="noopener">console.anthropic.com</a> ein Konto anlegen.</li><li>Unter „Billing“ ein kleines Guthaben aufladen, z. B. 5 €.</li><li>Unter „API Keys“ einen Schlüssel erstellen und hier einfügen.</li></ol>
<p class="note">Eine Auswertung kostet je nach Menge der Einträge grob ein paar Cent. Der Schlüssel wird nur auf diesem Gerät gespeichert und nie in Sicherungen übernommen. Für die Auswertung werden deine Einträge verschlüsselt an Anthropic geschickt.</p>
<label class="f" for="sKey">Zugangsschlüssel</label><input type="password" id="sKey" placeholder="sk-ant-…" value="${esc(S.set.apiKey || '')}" autocomplete="off">
<button class="btn" id="kSave" style="margin-top:14px">Schlüssel speichern</button></div>
<div class="card"><h3>Code-Sperre</h3><p>${S.set.pin ? 'Die Code-Sperre ist an. Juji fragt beim Öffnen und nach ein paar Minuten Pause nach deiner PIN.' : 'Schütze deine Einträge mit einer 4-stelligen PIN.'}</p>
<p class="note">Wichtig: Eine vergessene PIN kann niemand wiederherstellen, auch ich nicht. Dann hilft nur, die App-Daten zu löschen und eine Sicherung zu laden. Mach also vorher eine Sicherung.</p>
${S.set.pin ? '<button class="btn ghost" id="pinOff">Code-Sperre ausschalten</button>' : `<label class="f">Neue PIN</label><input type="password" inputmode="numeric" maxlength="4" id="pin1" autocomplete="off"><label class="f">PIN wiederholen</label><input type="password" inputmode="numeric" maxlength="4" id="pin2" autocomplete="off"><label class="f">Merkhilfe (optional, wird beim Sperrbildschirm angezeigt)</label><input type="text" id="pinHint"><button class="btn" id="pinOn" style="margin-top:12px">Code-Sperre einschalten</button>`}</div>
<div class="card"><h3>Datensicherung</h3><p>Sichere deine Einträge ab und zu als Datei, z. B. in iCloud Drive. Wenn das Handy kaputtgeht oder die App gelöscht wird, ist sonst alles weg. Juji erinnert dich einmal im Monat daran.</p>${S.set.lastBackup ? `<p class="mute">Letzte Sicherung: ${new Date(S.set.lastBackup).toLocaleDateString('de-DE')}</p>` : ''}
<div class="row"><button class="btn" id="exp">Sicherung speichern</button><button class="btn ghost" id="cpy">Als Text kopieren</button><label class="btn ghost" for="imp">Sicherung laden</label><input type="file" id="imp" accept=".json,application/json" hidden></div>
<p id="expMsg" class="mute"></p></div>
<div class="card"><h3>Alles löschen</h3><p class="mute">Löscht alle Einträge auf diesem Gerät.</p><button class="btn warn" id="wipe">Alle Daten löschen</button></div>`; };
V.einstellungen.bind = () => {
  let place = S.set.place || null;
  $('#pFind').onclick = async () => {
    const q = $('#sPlace').value.trim(); if (!q) return;
    $('#pRes').innerHTML = '<p class="mute">Suche…</p>';
    try {
      const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=6&language=de&name=' + encodeURIComponent(q)); const j = await r.json();
      const res = j.results || [];
      $('#pRes').innerHTML = res.length ? `<div class="chips" style="margin:8px 0">${res.map((x, i) => `<button type="button" class="chip" data-pi="${i}">${esc(x.name)}${x.admin1 ? ', ' + esc(x.admin1) : ''}${x.country_code ? ' (' + esc(x.country_code) + ')' : ''}</button>`).join('')}</div>` : '<p class="mute">Nichts gefunden. Versuch eine andere Schreibweise.</p>';
      $('#pRes').querySelectorAll('[data-pi]').forEach(b => b.onclick = () => { const x = res[+b.dataset.pi]; place = {name: x.name + (x.admin1 ? ', ' + x.admin1 : ''), lat: x.latitude, lon: x.longitude, tz: x.timezone || 'Europe/Berlin'}; $('#sPlace').value = place.name; $('#pSel').textContent = `Gewählt: ${place.name}`; $('#pRes').innerHTML = ''; });
    } catch (e) { $('#pRes').innerHTML = '<p class="mute">Die Ortssuche braucht Internet.</p>'; }
  };
  $('#sSave').onclick = async () => { S.set.name = $('#sName').value.trim(); S.set.birth = $('#sBirth').value; S.set.birthTime = $('#sTime').value; if (place) S.set.place = place; await saveSet(); toast('Gespeichert.'); };
  $('#kSave').onclick = async () => { S.set.apiKey = $('#sKey').value.trim(); await saveSet(); toast(S.set.apiKey ? 'Schlüssel gespeichert.' : 'Schlüssel entfernt.'); };
  $('#exp').onclick = () => { $('#expMsg').textContent = exportBackup() ? 'Sicherung erstellt. Auf dem iPhone: „In Dateien sichern“ wählen.' : 'Speichern ging nicht. Nutze „Als Text kopieren“.'; };
  $('#cpy').onclick = async () => { try { await navigator.clipboard.writeText(dumpData()); S.set.lastBackup = Date.now(); await saveSet(); $('#expMsg').textContent = 'Kopiert. Füge den Text z. B. in eine Notiz ein.'; } catch (e) { $('#expMsg').textContent = 'Kopieren wurde vom Browser blockiert.'; } };
  $('#imp').onchange = async ev => {
    const f = ev.target.files[0]; if (!f) return;
    try { const j = JSON.parse(await f.text()); if (j.app !== 'juji' || !Array.isArray(j.entries)) throw 0;
      const have = new Set(S.entries.map(e => e.id)); let n = 0;
      for (const e of j.entries) if (e && e.id && e.type && e.data && !have.has(e.id)) { S.entries.push(e); await tx('entries', 'readwrite', s => s.put(e)); n++; }
      S.entries.sort((a, b) => b.ts - a.ts);
      if (j.settings) { S.set = {...j.settings, ...S.set, apiKey: S.set.apiKey}; await saveSet(); }
      toast(`${n} Einträge geladen.`); render();
    } catch (e) { toast('Diese Datei ist keine Juji-Sicherung.'); }
  };
  const po = $('#pinOn'); if (po) po.onclick = async () => { const a = $('#pin1').value, b = $('#pin2').value; if (!/^\d{4}$/.test(a)) return toast('Die PIN muss aus 4 Ziffern bestehen.'); if (a !== b) return toast('Die beiden PINs stimmen nicht überein.'); S.set.pinSalt = uid(); S.set.pin = await hashPin(a, S.set.pinSalt); S.set.pinHint = $('#pinHint').value.trim(); await saveSet(); toast('Code-Sperre ist an.'); render(); };
  const pf = $('#pinOff'); if (pf) pf.onclick = async () => { delete S.set.pin; delete S.set.pinSalt; delete S.set.pinHint; await saveSet(); toast('Code-Sperre ist aus.'); render(); };
  $('#wipe').onclick = async ev => { const b = ev.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich alles löschen? Nochmal tippen'; return; }
    for (const e of S.entries) await tx('entries', 'readwrite', s => s.delete(e.id)); S.entries = []; toast('Alles gelöscht.'); go('heute'); };
};

V.sos = () => `<h1>Du bist nicht allein</h1><p>Wenn es gerade zu viel ist, hol dir bitte Hilfe. Das ist stark, nicht schwach.</p>
<div class="card"><div class="tel"><div><b>Notruf</b><br><small>bei akuter Gefahr</small></div><a href="tel:112">112</a></div>
<div class="tel"><div><b>Telefonseelsorge</b><br><small>kostenlos, anonym, rund um die Uhr</small></div><a href="tel:08001110111">0800 111 0 111</a></div>
<div class="tel"><div><b>Telefonseelsorge</b><br><small>zweite Nummer</small></div><a href="tel:08001110222">0800 111 0 222</a></div>
<div class="tel"><div><b>Telefonseelsorge</b><br><small>Kurzwahl</small></div><a href="tel:116123">116 123</a></div>
<div class="tel"><div><b>Ärztlicher Bereitschaftsdienst</b><br><small>nachts & am Wochenende</small></div><a href="tel:116117">116 117</a></div>
<div class="tel"><div><b>Hilfetelefon Gewalt gegen Frauen</b><br><small>rund um die Uhr, auch Chat</small></div><a href="tel:116016">116 016</a></div>
<p class="mute" style="margin-top:10px">Chat & Mail: <a href="https://online.telefonseelsorge.de" target="_blank" rel="noopener">online.telefonseelsorge.de</a></p></div>
<div class="card tint"><h3>Jetzt sofort</h3><p>Stell beide Füße auf den Boden. Atme länger aus als ein. Nenne fünf Dinge, die du siehst.</p><div class="row"><a class="btn" href="#ex-panik">Hilfe bei Panik</a><a class="btn ghost" href="#atmen">Atemkreis</a><a class="btn ghost" href="#ex-erden">5-4-3-2-1</a></div></div>
<div class="card"><h3>Mein Notfallplan</h3><p class="mute">Schreib ihn in einem ruhigen Moment, dann ist er da, wenn du ihn brauchst.</p>
<label class="f" for="p1">Meine Warnsignale</label><textarea id="p1">${esc(S.set.plan1 || '')}</textarea>
<label class="f" for="p2">Was mir hilft</label><textarea id="p2">${esc(S.set.plan2 || '')}</textarea>
<label class="f" for="p3">Menschen, die ich anrufen kann</label><textarea id="p3">${esc(S.set.plan3 || '')}</textarea>
<label class="f" for="p4">Wofür es sich lohnt</label><textarea id="p4">${esc(S.set.plan4 || '')}</textarea>
<button class="btn" id="pSave" style="margin-top:12px">Plan speichern</button></div>`;
V.sos.bind = () => { $('#pSave').onclick = async () => { ['p1', 'p2', 'p3', 'p4'].forEach((k, i) => S.set['plan' + (i + 1)] = $('#' + k).value); await saveSet(); toast('Dein Plan ist gespeichert.'); }; };

/* ---------- Begrüßung & Ankommen ---------- */
let wStep = 0;
V.willkommen = () => {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const steps = [
    `${sali(5)}<h1>Willkommen bei Juji</h1><p>Juji ist dein ruhiger Ort, um dich selbst besser kennenzulernen: Gefühle, Gedanken, Körper, Beziehungen, Ängste und Träume. Im Mittelpunkt steht dein <b>Selbstwert</b>.</p><p class="note">Alles, was du einträgst, bleibt nur auf diesem Handy. Juji ersetzt keine Therapie, kann dich aber im Alltag begleiten.</p>`,
    `<h1>Wie darf ich dich nennen?</h1><input type="text" id="wName" value="${esc(S.set.name || '')}" placeholder="Dein Name oder Spitzname">`,
    `<h1>Was beschäftigt dich?</h1><p class="mute">Wähle alles, was gerade passt. Juji sortiert Übungen und Vorschläge danach. Du kannst das jeden Tag anpassen.</p>${chipHTML('wTopics', TOPICS.map(t => t[1]), (S.set.topics || []).map(topicName))}`,
    `<h1>So funktioniert Juji</h1><div class="path" style="margin-bottom:12px"><div class="pstep"><i></i><span>Jeden Tag beim ersten Öffnen fragt Juji kurz, wie du ankommst.</span></div><div class="pstep"><i></i><span>Die Startseite führt dich durch Morgen, Tag und Abend.</span></div><div class="pstep"><i></i><span>Unten findest du Journal, Kalender, Übungen und unter „Ich“ alles Weitere.</span></div><div class="pstep"><i></i><span>Oben rechts ist immer der SOS-Knopf, falls es dir schlecht geht.</span></div></div>${standalone ? '' : '<p class="note"><b>Tipp:</b> Tippe in Safari auf Teilen und dann „Zum Home-Bildschirm“. Dann wird Juji zu einer App mit eigenem Symbol.</p>'}`
  ];
  return `<div class="welcome card">${steps[wStep]}<div class="row" style="justify-content:space-between;margin-top:18px"><button class="btn ghost" id="wB" style="visibility:${wStep ? 'visible' : 'hidden'}">Zurück</button><span class="mute">${wStep + 1} / ${steps.length}</span><button class="btn" id="wN">${wStep === steps.length - 1 ? 'Los geht’s' : 'Weiter'}</button></div></div>`;
};
V.willkommen.bind = root => {
  bindChips(root);
  const keep = () => { const n = $('#wName'); if (n) S.set.name = n.value.trim(); if (root.querySelector('[data-k="wTopics"]')) S.set.topics = chipsVal(root, 'wTopics').map(v => (TOPICS.find(t => t[1] === v) || [v])[0]); };
  $('#wB').onclick = () => { keep(); wStep--; render(); };
  $('#wN').onclick = async () => { keep(); if (wStep < 3) { wStep++; return render(); } S.set.onboarded = true; await saveSet(); S.set.lastArrive = null; go('ankommen'); };
};
V.ankommen = () => {
  const h = new Date().getHours(), d = S.set.dayTopics && S.set.dayTopics.day === today() ? S.set.dayTopics : null;
  const pre = (d ? d.topics : S.set.topics || []).map(topicName);
  return `<div class="welcome">${sali(4)}<h1>${h < 11 ? 'Guten Morgen' : h < 17 ? 'Hallo' : 'Guten Abend'}${S.set.name ? ', ' + esc(S.set.name) : ''}</h1>
  <div class="card"><h3>Wie kommst du heute an?</h3><div class="faces" data-k="amood">${MOODS.map((m, i) => `<button type="button" class="face ${d && d.mood === i + 1 ? 'on' : ''}" data-v="${i + 1}">${face(i + 1)}${m}</button>`).join('')}</div></div>
  <div class="card"><h3>Was ist heute Thema?</h3><p class="mute" style="margin-top:0">Juji richtet die Vorschläge für heute danach aus.</p>${chipHTML('atopics', TOPICS.map(t => t[1]), pre)}
  <label class="f">Mein Wunsch für heute (optional)</label><div class="tw"><input type="text" id="aWish" value="${esc(d ? d.wunsch || '' : '')}" placeholder="z. B. Ich möchte ruhiger bleiben.">${micBtn}</div>
  <label class="check" style="margin-top:12px"><input type="checkbox" id="aKeep"> Diese Themen auch dauerhaft als meine Hauptthemen merken</label></div>
  <div class="row" style="justify-content:space-between"><button class="btn ghost" id="aSkip">Heute überspringen</button><button class="btn" id="aGo">Los geht’s</button></div></div>`;
};
V.ankommen.bind = root => {
  bindChips(root); bindMics(root);
  root.querySelectorAll('.faces').forEach(f => f.addEventListener('click', e => { const b = e.target.closest('.face'); if (!b) return; f.querySelectorAll('.face').forEach(x => x.classList.toggle('on', x === b)); }));
  $('#aSkip').onclick = async () => { S.set.lastArrive = today(); await saveSet(); go('heute'); };
  $('#aGo').onclick = async () => {
    const mb = root.querySelector('.face.on'), mood = mb ? +mb.dataset.v : null;
    const topics = chipsVal(root, 'atopics').map(v => (TOPICS.find(t => t[1] === v) || [v])[0]), wunsch = $('#aWish').value.trim();
    S.set.dayTopics = {day: today(), topics, mood, wunsch}; S.set.lastArrive = today();
    if ($('#aKeep').checked) S.set.topics = topics;
    await saveSet();
    const old = S.entries.find(e => e.type === 'ankommen' && e.day === today());
    if (old) { old.data = {mood, topics: topics.map(topicName), wunsch}; await updateEntry(old); } else await saveEntry('ankommen', {mood, topics: topics.map(topicName), wunsch}, {day: today()});
    celebrate(mood && mood <= 2 ? 'Danke, dass du ehrlich bist. Juji ist heute besonders sanft mit dir.' : 'Schön, dass du da bist.');
    go('heute');
  };
};
function arrivalCheck() {
  const r = (location.hash || '').slice(1);
  if (['willkommen', 'ankommen', 'sos'].includes(r) || r.startsWith('ex-panik')) return false;
  if (!S.set.onboarded) { wStep = 0; go('willkommen'); return true; }
  if (S.set.lastArrive !== today()) { go('ankommen'); return true; }
  return false;
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.set.onboarded && S.set.lastArrive !== today()) arrivalCheck(); });

/* ---------- Karten & Energie ---------- */
const astroTabs = act => `<div class="seg">${[['astro', 'Horoskop'], ['astro-legung', 'Karten'], ['astro-energie', 'Energie']].map(([h, n]) => `<a href="#${h}" class="${h === act ? 'on' : ''}">${n}</a>`).join('')}</div>`;
const weekKey = () => { const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return dayStr(d); };
/* Legungen: Lenormand (36) oder Große Arkana (22) */
const LEG = S.leg = {deck: null, anlass: 'tag', lay: null, v3: 'kern', free: {}, sel: null};
const ANLASS = {tag: 'Tag', woche: 'Woche', monat: 'Monat', jahr: 'Jahr', thema: 'Thema', frage: 'Frage'};
const LAY_DEF = {tag: 1, woche: 3, monat: 3, jahr: 9, thema: 9, frage: 3};
const LAYS = {1: '1 Karte', 3: '3er-Legung', 9: '9er-Legung (3×3)', 36: 'Große Tafel'};
const THEMEN = ['Beziehung', 'Job', 'Entscheidung', 'Selbstwert', 'Familie', 'Freundschaft', 'Gesundheit', 'Geld'];
const legDeck = () => LEG.deck || S.set.deck || 'lenormand';
const legLay = () => { const l = LEG.lay || LAY_DEF[LEG.anlass]; return legDeck() === 'arkana' && l === 36 ? 9 : l; };
const cInfo = (deck, i) => deck === 'lenormand'
  ? {name: Lenormand.L[i][0], kw: Lenormand.L[i][1], area: Lenormand.L[i][2], msg: Lenormand.L[i][3], q: Lenormand.L[i][4], svg: Lenormand.svg(i), nr: i + 1}
  : {name: Cards.C[i][1], kw: Cards.C[i][2].split(', '), msg: Cards.C[i][3], q: Cards.C[i][4], svg: Cards.svg(i), nr: Cards.C[i][0]};
const hashS = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
function drawN(total, n, seed) {
  const idx = [...Array(total).keys()], out = []; let r = seed ? hashS(seed) : 0;
  for (let k = 0; k < n; k++) { r = seed ? hashS(seed + ':' + k + ':' + r) : crypto.getRandomValues(new Uint32Array(1))[0]; out.push(idx.splice(r % idx.length, 1)[0]); }
  return out;
}
const periodKey = a => ({tag: today(), woche: weekKey(), monat: today().slice(0, 7), jahr: today().slice(0, 4)})[a];
function legIdx(deck = legDeck(), anlass = LEG.anlass, lay = legLay()) {
  const total = deck === 'lenormand' ? 36 : 22;
  if (anlass === 'thema' || anlass === 'frage') return LEG.free[deck + anlass + lay] || null;
  return drawN(total, lay, [deck, anlass, lay, periodKey(anlass), S.set.birth || ''].join('|'));
}
function posNames(lay) {
  if (lay === 1) return [{tag: 'Deine Karte für heute', woche: 'Deine Karte der Woche', monat: 'Deine Karte des Monats', jahr: 'Deine Jahreskarte', thema: 'Dein Impuls', frage: 'Deine Antwort'}[LEG.anlass]];
  if (lay === 3) return LEG.v3 === 'zeit' ? ['Vergangenheit', 'Gegenwart', 'Zukunft'] : ['Kern', 'Einfluss', 'Tendenz'];
  if (lay === 9) { const rows = ['Gedanken', 'Situation', 'Fundament'], cols = ['Vergangenheit', 'Gegenwart', 'Zukunft']; return rows.flatMap((r, i) => cols.map((c, j) => i === 1 && j === 1 ? 'Kern' : `${r} · ${c}`)); }
  return [];
}
const q = s => `„${s}“`;
function read3(cs) {
  const k = cs.map(c => c.kw[0]);
  return LEG.v3 === 'zeit' ? `Hinter dir liegt das Thema ${q(k[0])}. Gerade geht es um ${q(k[1])}. Die Bewegung zeigt in Richtung ${q(k[2])}.`
    : `Im Kern geht es um ${q(k[0])}. Beeinflusst wird das von ${q(k[1])}. Die Tendenz: ${q(k[2])}.`;
}
function read9(cs) {
  const k = cs.map(c => c.kw[0]);
  return `<p><b>Im Kern:</b> ${q(k[4])} (${cs[4].name}).</p><p><b>Was dich gedanklich beschäftigt</b> (obere Reihe): ${k.slice(0, 3).map(q).join(', ')}.</p><p><b>Was gerade ist</b> (mittlere Reihe): ${k.slice(3, 6).map(q).join(', ')}.</p><p><b>Was darunter wirkt</b> (untere Reihe): ${k.slice(6).map(q).join(', ')}.</p><p><b>Woher es kommt</b> (linke Spalte): ${[0, 3, 6].map(i => q(k[i])).join(', ')}. <b>Wohin es geht</b> (rechte Spalte): ${[2, 5, 8].map(i => q(k[i])).join(', ')}.</p><p class="mute">Die vier Ecken ${[0, 2, 6, 8].map(i => cs[i].name).join(', ')} zeigen den Rahmen der Situation.</p>`;
}
function tafelRead(idx) {
  const L = Lenormand.L, me = (S.set.legPerson || 'dame') === 'dame' ? 28 : 27, other = me === 28 ? 27 : 28, p = idx.indexOf(me);
  const nm = i => `<b>${L[i][0]}</b> (${L[i][1][0]})`, house = pos => pos < 32 ? `im Haus ${L[pos][0]}, dem Bereich ${q(L[pos][2])}` : 'unter den Schicksalskarten';
  let h = `<p>Deine Karte, ${L[me][0]}, liegt ${house(p)}.</p>`;
  if (p >= 32) h += '<p>Du liegst bei den vier Schicksalskarten. Was gerade geschieht, betrifft dich sehr direkt und will bewusst angeschaut werden.</p>';
  else {
    const r = Math.floor(p / 8), c = p % 8, at = (rr, cc) => rr >= 0 && rr < 4 && cc >= 0 && cc < 8 ? idx[rr * 8 + cc] : null;
    const left = idx.slice(r * 8, p), right = idx.slice(p + 1, r * 8 + 8), above = [...Array(r).keys()].map(rr => at(rr, c)), below = [...Array(3 - r).keys()].map(k => at(r + 1 + k, c));
    const near = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]].map(([a, b]) => at(r + a, c + b)).filter(x => x != null);
    h += `<p><b>Ganz nah bei dir:</b> ${near.map(nm).join(', ')}. Das sind die Themen, die dich gerade am meisten berühren.</p>`;
    if (left.length) h += `<p><b>Hinter dir</b> (links): ${left.map(i => L[i][0]).join(', ')}. Das wirkt nach oder geht gerade.</p>`;
    if (right.length) h += `<p><b>Vor dir</b> (rechts): ${right.map(i => L[i][0]).join(', ')}. Das kommt auf dich zu.</p>`;
    if (above.length) h += `<p><b>Über dir</b>: ${above.map(i => L[i][0]).join(', ')}. Das beschäftigt deine Gedanken.</p>`;
    if (below.length) h += `<p><b>Unter dir</b>: ${below.map(i => L[i][0]).join(', ')}. Darauf stehst du, das hast du in der Hand.</p>`;
  }
  const po = idx.indexOf(other); h += `<p>${L[other][0]} liegt ${house(po)}${p < 32 && po < 32 ? `, ${Math.abs(Math.floor(po / 8) - Math.floor(p / 8)) + Math.abs(po % 8 - p % 8) <= 2 ? 'nah bei dir' : 'eher weit weg von dir'}` : ''}.</p>`;
  h += '<h3>Wichtige Karten und ihre Häuser</h3>' + [[23, 'Liebe'], [24, 'Bindung'], [34, 'Beruf und Halt'], [33, 'Geld und Fülle'], [4, 'Gesundheit'], [15, 'Hoffnung']].map(([k, t]) => { const pp = idx.indexOf(k); return `<p><b>${L[k][0]}</b> (${t}) liegt ${house(pp)}.</p>`; }).join('');
  h += `<h3>Die vier Schicksalskarten</h3><p>${idx.slice(32).map(nm).join(', ')}. Sie zeigen, was gerade bei allem mitschwingt.</p>`;
  return h;
}
function legungView() {
  const deck = legDeck(), lay = legLay(), idx = legIdx(), free = LEG.anlass === 'thema' || LEG.anlass === 'frage';
  const lays = deck === 'lenormand' ? [1, 3, 9, 36] : [1, 3, 9], names = posNames(lay), cs = idx ? idx.map(i => cInfo(deck, i)) : [];
  let body = '';
  if (idx && lay <= 3) body = `<div class="spread n${lay}">${cs.map((c, i) => `<div class="slot" style="animation-delay:${i * .25}s"><small>${names[i]}</small>${c.svg}</div>`).join('')}</div>
    ${lay === 3 ? `<div class="card tint"><small>Zusammen gelesen</small><p style="margin:.3em 0 0">${read3(cs)}</p></div>` : ''}
    ${cs.map((c, i) => `<div class="card"><small>${names[i]}</small><h2 style="margin:.15em 0">${c.nr}. ${c.name}</h2><p class="mute" style="margin:0 0 6px">${c.kw.join(', ')}</p><p>${c.msg}</p><p class="wenn"><b>Frage an dich:</b> ${c.q}</p></div>`).join('')}`;
  else if (idx && lay === 9) body = `<div class="spread n9">${cs.map((c, i) => `<button type="button" class="slot ${i === 4 ? 'kern' : ''} ${LEG.sel === i ? 'sel' : ''}" data-ls="${i}" style="animation-delay:${i * .12}s">${c.svg}<small>${names[i]}</small></button>`).join('')}</div>
    <div id="lDet"></div><div class="card tint"><small>Zusammen gelesen</small>${read9(cs)}</div>
    <details class="card"><summary>Alle neun Karten im Einzelnen</summary>${cs.map((c, i) => `<p><small>${names[i]}</small><br><b>${c.name}</b>: ${c.msg}</p>`).join('')}</details>`;
  else if (idx && lay === 36) { const me = (S.set.legPerson || 'dame') === 'dame' ? 28 : 27;
    body = `<div class="row" style="margin-bottom:8px"><small>Deine Karte:</small><div class="chips">${[['dame', 'Dame'], ['herr', 'Herr']].map(([k, n]) => `<button type="button" class="chip ${(S.set.legPerson || 'dame') === k ? 'on' : ''}" data-lp="${k}">${n}</button>`).join('')}</div></div>
    <div class="tafel">${idx.slice(0, 32).map((ci, i) => `<button type="button" class="tc ${ci === me ? 'me' : ''} ${LEG.sel === i ? 'sel' : ''}" data-ls="${i}">${Lenormand.svg(ci)}</button>`).join('')}</div>
    <small style="display:block;text-align:center;margin:8px 0 4px">Die vier Schicksalskarten</small><div class="tafel four">${idx.slice(32).map((ci, k) => `<button type="button" class="tc ${ci === me ? 'me' : ''} ${LEG.sel === 32 + k ? 'sel' : ''}" data-ls="${32 + k}">${Lenormand.svg(ci)}</button>`).join('')}</div>
    <p class="mute" style="font-size:13px;text-align:center">Tippe auf eine Karte, um sie zu lesen.</p><div id="lDet"></div>
    <div class="card tint"><small>Deine Große Tafel</small>${tafelRead(idx)}</div>`; }
  return `${back('ich', 'Ich')}<h1>Sterne & Zahlen</h1>${astroTabs('astro-legung')}
  <div class="seg"><a href="#" data-ldk="lenormand" class="${deck === 'lenormand' ? 'on' : ''}">Lenormand</a><a href="#" data-ldk="arkana" class="${deck === 'arkana' ? 'on' : ''}">Große Arkana</a></div>
  <small>Wofür?</small><div class="chips" style="margin:4px 0 10px">${Object.entries(ANLASS).map(([k, n]) => `<button type="button" class="chip ${k === LEG.anlass ? 'on' : ''}" data-la="${k}">${n}</button>`).join('')}</div>
  <small>Legung</small><div class="chips" style="margin:4px 0 10px">${lays.map(l => `<button type="button" class="chip ${l === lay ? 'on' : ''}" data-ll="${l}">${LAYS[l]}</button>`).join('')}</div>
  ${lay === 3 ? `<div class="chips" style="margin:-2px 0 10px">${[['kern', 'Kern · Einfluss · Tendenz'], ['zeit', 'Vergangenheit · Gegenwart · Zukunft']].map(([k, n]) => `<button type="button" class="chip ${LEG.v3 === k ? 'on' : ''}" data-lv="${k}">${n}</button>`).join('')}</div>` : ''}
  <p class="note">Karten sind ein Spiegel, keine Vorhersage. Lies sie als Einladung: Was davon berührt dich, und was nicht?${!free ? ` Für ${ANLASS[LEG.anlass] === 'Tag' ? 'heute' : 'diese' + (LEG.anlass === 'jahr' ? 's Jahr' : LEG.anlass === 'monat' ? 'n Monat' : ' Woche')} bleibt die Legung gleich.` : ''}</p>
  ${free ? `<div class="card">${LEG.anlass === 'thema' ? `<label class="f" style="margin-top:0">Welches Thema?</label>${chipHTML('lThema', THEMEN, LEG.thema ? [LEG.thema] : [], true)}<label class="f">Was genau möchtest du anschauen? (optional)</label>` : '<label class="f" style="margin-top:0">Was möchtest du betrachten?</label>'}
    <div class="tw"><input type="text" id="lQ" value="${esc(LEG.frage || '')}" placeholder="${LEG.anlass === 'thema' ? 'z. B. Wie stehe ich gerade in meiner Beziehung?' : 'z. B. Wie gehe ich gut mit meiner Verlustangst um?'}">${micBtn}</div><button class="btn" id="lDraw" style="margin-top:10px">${idx ? 'Neu mischen' : 'Karten ziehen'}</button></div>` : ''}
  ${body}
  ${idx ? `${S.set.apiKey ? `<div class="card"><small>Deutung von Juji (KI)</small><div id="lAi" class="ai"></div><button class="btn ghost" id="lAiGo">Legung deuten lassen</button></div>` : ''}
  <div class="card"><label class="f" style="margin-top:0">Was berührt dich an dieser Legung?</label><div class="tw"><textarea id="lNote"></textarea>${micBtn}</div><button class="btn" id="lSave" style="margin-top:10px">Im Journal speichern</button></div>` : ''}`;
}
function legSummary() {
  const deck = legDeck(), lay = legLay(), idx = legIdx(), names = posNames(lay);
  if (lay === 36) { const me = (S.set.legPerson || 'dame') === 'dame' ? 28 : 27, p = idx.indexOf(me); return [`Personenkarte ${Lenormand.L[me][0]} auf Platz ${p + 1}${p < 32 ? ' (Haus ' + Lenormand.L[p][0] + ')' : ' (Schicksalskarten)'}`, ...idx.map((ci, i) => `${i + 1}: ${Lenormand.L[ci][0]}`)]; }
  return idx.map((ci, i) => `${names[i]}: ${cInfo(deck, ci).name}`);
}
function bindLegung(root) {
  bindMics(root); bindChips(root);
  const re = () => { LEG.sel = null; render(); };
  root.querySelectorAll('[data-ldk]').forEach(a => a.onclick = async ev => { ev.preventDefault(); LEG.deck = a.dataset.ldk; S.set.deck = LEG.deck; await saveSet(); re(); });
  root.querySelectorAll('[data-la]').forEach(b => b.onclick = () => { LEG.anlass = b.dataset.la; LEG.lay = null; re(); });
  root.querySelectorAll('[data-ll]').forEach(b => b.onclick = () => { LEG.lay = +b.dataset.ll; re(); });
  root.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { LEG.v3 = b.dataset.lv; re(); });
  root.querySelectorAll('[data-lp]').forEach(b => b.onclick = async () => { S.set.legPerson = b.dataset.lp; await saveSet(); re(); });
  root.querySelectorAll('[data-ls]').forEach(b => b.onclick = () => {
    const i = +b.dataset.ls, deck = legDeck(), idx = legIdx(), c = cInfo(deck, idx[i]), lay = legLay();
    root.querySelectorAll('[data-ls]').forEach(x => x.classList.toggle('sel', x === b)); LEG.sel = i;
    $('#lDet').innerHTML = `<div class="card tcardrow" style="align-items:flex-start"><div style="width:70px;flex:none">${c.svg}</div><div><small>${lay === 36 ? (i < 32 ? `Platz ${i + 1} · Haus ${Lenormand.L[i][0]} (${Lenormand.L[i][2]})` : 'Schicksalskarte') : posNames(lay)[i]}</small><h3 style="margin:.1em 0">${c.name}</h3><p class="mute" style="margin:0 0 4px;font-size:14px">${c.kw.join(', ')}</p><p style="margin:0 0 6px">${c.msg}</p><p class="wenn" style="margin:0"><b>Frage:</b> ${c.q}</p></div></div>`;
  });
  const d = $('#lDraw'); if (d) d.onclick = () => {
    const deck = legDeck(), lay = legLay(); LEG.frage = $('#lQ').value.trim(); if (LEG.anlass === 'thema') LEG.thema = chipsVal(root, 'lThema')[0] || '';
    if (LEG.anlass === 'thema' && !LEG.thema && !LEG.frage) return toast('Wähle zuerst ein Thema.');
    LEG.free[deck + LEG.anlass + lay] = drawN(deck === 'lenormand' ? 36 : 22, lay); re();
  };
  const ai = $('#lAiGo'); if (ai) ai.onclick = async () => {
    const out = $('#lAi'); ai.disabled = true; out.innerHTML = '<p class="mute">Juji schaut sich deine Karten an …</p>';
    const deck = legDeck() === 'lenormand' ? 'Lenormand' : 'Große Arkana (Tarot)', lay = legLay();
    const user = `Kontext:\n${context()}\n\nIch habe eine Kartenlegung gemacht: ${deck}, ${LAYS[lay]}${lay === 3 ? ' (' + posNames(3).join(' · ') + ')' : ''}, Anlass: ${ANLASS[LEG.anlass]}${LEG.thema ? ', Thema: ' + LEG.thema : ''}${LEG.frage ? ', Frage: ' + LEG.frage : ''}.\n${lay === 36 ? 'Große Tafel, 4 Reihen à 8 Karten plus 4 Schicksalskarten, ich bin die Personenkarte ' + ((S.set.legPerson || 'dame') === 'dame' ? 'Dame' : 'Herr') + '. ' : ''}Karten:\n${legSummary().join('\n')}\n\nBitte deute die Legung warm, reflektierend und ohne Vorhersagen oder Angstmachen, als Spiegel für meine Selbstreflexion, mit Blick auf meinen Selbstwert. Lies bei Lenormand auch Kombinationen benachbarter Karten. Höchstens 350 Wörter, schließe mit einer Frage an mich.`;
    try { const text = await callClaude(SYSTEM, user, 6000); out.innerHTML = md(text); S.legAi = text; ai.remove(); }
    catch (e) { out.innerHTML = `<p class="note">Das hat nicht geklappt: ${esc(e.message)}</p>`; ai.disabled = false; }
  };
  const sv = $('#lSave'); if (sv) sv.onclick = async () => {
    await saveEntry('legung', {art: ANLASS[LEG.anlass], deck: legDeck() === 'lenormand' ? 'Lenormand' : 'Große Arkana', legung: LAYS[legLay()], thema: LEG.thema || '', frage: LEG.frage || '', karten: legSummary().slice(0, legLay() === 36 ? 1 : 9).concat(legLay() === 36 ? legIdx().slice(32).map(ci => 'Schicksal: ' + Lenormand.L[ci][0]) : []), deutung: S.legAi || '', notiz: $('#lNote').value.trim()});
    S.legAi = null; celebrate('Gespeichert.');
  };
}
let enKind = 'tag';
function energieView() {
  const c = birthChart();
  const lab = {tag: 'Heute', woche: 'Diese Woche', monat: 'Dieser Monat'};
  let body = '';
  if (!c) body = `<div class="card"><p>Für deine persönliche Energie braucht Juji dein Geburtsdatum, am besten mit Uhrzeit und Ort. Trag sie unter <a href="#einstellungen">Einstellungen</a> ein.</p></div>`;
  else {
    const list = Cards.energy(c, enKind), mt = Astro.moonToday();
    body = `<div class="card tint"><small>${lab[enKind]}</small>${enKind === 'tag' ? `<p style="margin:.3em 0">Der Mond steht heute im ${mt}: ${Astro.MOONDAY[mt]}</p>` : `<p style="margin:.3em 0">Die wichtigsten Strömungen für dich, berechnet aus den aktuellen Planeten und deinem Horoskop.</p>`}</div>
    ${list.length ? list.map(a => `<div class="card"><small>${a.when != null ? (a.when === 0 ? 'heute' : 'ab ' + fmtDay(addDays(today(), a.when))) + ' · ' : ''}${a.name}</small><h3 style="margin:.2em 0">${a.t} → ${a.nom}</h3><p>${a.text}</p><p class="wenn"><b>Impuls:</b> ${a.tip}</p></div>`).join('') : '<div class="card"><p>Gerade keine engen Verbindungen zu deinem Horoskop. Eine ruhige Zeit, um bei dir zu bleiben.</p></div>'}
    <p class="mute" style="font-size:13px">Transite werden mit vereinfachten Formeln berechnet. Spielerisch gemeint, nicht als Vorhersage.</p>`;
  }
  return `${back('ich', 'Ich')}<h1>Sterne & Zahlen</h1>${astroTabs('astro-energie')}<div class="chips" style="margin-bottom:14px">${Object.keys(lab).map(k => `<button type="button" class="chip ${k === enKind ? 'on' : ''}" data-en="${k}">${lab[k]}</button>`).join('')}</div>${body}`;
}
function bindEnergie(root) { root.querySelectorAll('[data-en]').forEach(b => b.onclick = () => { enKind = b.dataset.en; render(); }); }

/* ---------- Sicherung, Sperre, Rückblick, Bearbeiten ---------- */
const dumpData = () => JSON.stringify({app: 'juji', version: 4, exported: new Date().toISOString(), settings: {...S.set, apiKey: undefined, pin: undefined, pinSalt: undefined, pinHint: undefined}, entries: S.entries}, null, 1);
function exportBackup() {
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([dumpData()], {type: 'application/json'})); a.download = `juji-sicherung-${today()}.json`; document.body.appendChild(a); a.click(); a.remove(); S.set.lastBackup = Date.now(); saveSet(); toast('Sicherung erstellt. Auf dem iPhone „In Dateien sichern“ wählen.'); return true; } catch (e) { return false; }
}
const backupDue = () => S.entries.length >= 5 && (!S.set.lastBackup || Date.now() - S.set.lastBackup > 30 * 864e5) && (!S.set.backupSnooze || Date.now() - S.set.backupSnooze > 5 * 864e5);
async function hashPin(pin, salt) {
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { return 'p' + hashStr(salt + pin, 7); }
}
let unlocked = false, hiddenAt = 0;
function showLock() {
  if (!S.set.pin || document.getElementById('lock')) return;
  unlocked = false; document.body.classList.add('locked');
  const l = document.createElement('div'); l.id = 'lock';
  l.innerHTML = `${sali(4)}<h2>Juji ist gesperrt</h2><p class="mute">Gib deine PIN ein</p><div class="pindots">${'<i></i>'.repeat(4)}</div>${S.set.pinHint ? `<p class="mute" style="font-size:14px">Merkhilfe: ${esc(S.set.pinHint)}</p>` : ''}<div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => k === '' ? '<span></span>' : `<button type="button" data-k="${k}">${k}</button>`).join('')}</div>`;
  document.body.appendChild(l);
  let code = '';
  const dots = () => l.querySelectorAll('.pindots i').forEach((d, i) => d.classList.toggle('on', i < code.length));
  l.addEventListener('click', async e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    if (b.dataset.k === '⌫') code = code.slice(0, -1); else if (code.length < 4) code += b.dataset.k;
    dots();
    if (code.length === 4) {
      if (await hashPin(code, S.set.pinSalt) === S.set.pin) { unlocked = true; l.remove(); document.body.classList.remove('locked'); }
      else { l.querySelector('.pindots').classList.add('shake'); setTimeout(() => { code = ''; dots(); l.querySelector('.pindots').classList.remove('shake'); }, 500); }
    }
  });
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') hiddenAt = Date.now(); else if (S.set.pin && hiddenAt && Date.now() - hiddenAt > 2 * 60e3) showLock(); });

const prevMonth = () => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
const monthName = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('de-DE', {month: 'long'}); };
let rvMonth = null;
V.rueckblick = () => {
  const t = today(); rvMonth = rvMonth || (+t.slice(8) <= 5 && ofType('checkin').some(e => e.day.slice(0, 7) === prevMonth()) ? prevMonth() : t.slice(0, 7));
  const [y, m] = rvMonth.split('-').map(Number), pm = (() => { const d = new Date(y, m - 2, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); })();
  const inM = (e, ym) => e.day.slice(0, 7) === ym;
  const es = S.entries.filter(e => inM(e, rvMonth) && LOG_TYPES.includes(e.type)), ci = es.filter(e => e.type === 'checkin');
  const avg = a => (a = a.filter(v => typeof v === 'number' && !isNaN(v))).length ? a.reduce((x, v) => x + v, 0) / a.length : null;
  const sw = avg(ci.filter(e => e.data.selbstwert != null).map(e => e.data.selbstwert)), swPrev = avg(S.entries.filter(e => e.type === 'checkin' && inM(e, pm) && e.data.selbstwert != null).map(e => e.data.selbstwert));
  const mood = avg(ci.map(e => e.data.mood)), moodPrev = avg(S.entries.filter(e => e.type === 'checkin' && inM(e, pm)).map(e => e.data.mood));
  const days = new Date(y, m, 0).getDate();
  const bars = [...Array(days)].map((_, i) => { const d = `${rvMonth}-${pad(i + 1)}`, v = avg(ci.filter(e => e.day === d && e.data.selbstwert != null).map(e => e.data.selbstwert)); return `<div class="bcol">${v != null ? `<div style="height:${Math.max(4, v * 10)}%;background:var(--apri)"></div>` : '<div class="none"></div>'}</div>`; }).join('');
  const good = new Set(ci.filter(e => e.data.selbstwert >= 7 || e.data.mood >= 4).map(e => e.day));
  const helped = {};
  S.entries.filter(e => good.has(e.day)).forEach(e => {
    if (e.type === 'checkin') [...(e.data.care || []), ...(Array.isArray(e.data.move) ? e.data.move : [])].filter(x => x !== 'keine' && x !== 'wenig').forEach(x => helped[x] = (helped[x] || 0) + 1);
    else if (LOG_TYPES.includes(e.type) && e.type !== 'ankommen') { const n = entryTitle(e); helped[n] = (helped[n] || 0) + 1; }
  });
  const helpTop = Object.entries(helped).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const wins = S.entries.filter(e => inM(e, rvMonth) && e.ex === 'staerken').flatMap(e => [e.data.gut1, e.data.gut2, e.data.gut3]).filter(Boolean).concat(ci.map(e => e.data.selbstwertWarum).filter(Boolean));
  const strengths = {}; S.entries.filter(e => inM(e, rvMonth) && e.ex === 'staerken').forEach(e => (e.data.staerke || []).forEach(x => strengths[x] = (strengths[x] || 0) + 1));
  const goalsDone = S.entries.filter(e => e.type === 'ziel' && e.data.done && inM(e, rvMonth)).length;
  const exCount = es.filter(e => ['gedanke', 'selbst', 'beziehung', 'achtsam', 'angst'].includes(e.type)).length, jCount = es.filter(e => e.type === 'journal').length;
  const trend = (a, b, unit) => a == null ? '–' : `${a.toFixed(1)}${unit}${b != null ? ` <small class="${a >= b ? 'up' : 'down'}">${a >= b ? '▲' : '▼'} ${Math.abs(a - b).toFixed(1)}</small>` : ''}`;
  const months = [...new Set(S.entries.filter(e => LOG_TYPES.includes(e.type)).map(e => e.day.slice(0, 7)))].sort().reverse();
  if (!months.includes(rvMonth)) months.unshift(rvMonth);
  if (S.set.seenReview !== prevMonth() && rvMonth === prevMonth()) { S.set.seenReview = prevMonth(); saveSet(); }
  return `${back('ich', 'Ich')}<h1>Dein ${monthName(rvMonth)}</h1>
  <select id="rvSel" style="margin-bottom:14px">${months.map(x => `<option value="${x}" ${x === rvMonth ? 'selected' : ''}>${monthName(x)} ${x.slice(0, 4)}</option>`).join('')}</select>
  <div class="grid"><div class="card tint"><small>Ø Selbstwert</small><h2>${trend(sw, swPrev, '')}</h2><small class="mute">von 10, im Vergleich zum Vormonat</small></div><div class="card"><small>Ø Stimmung</small><h2>${trend(mood, moodPrev, '')}</h2><small class="mute">von 5</small></div></div>
  <div class="card"><h3>Selbstwert Tag für Tag</h3><div class="bars" style="gap:2px">${bars}</div><div class="row mute" style="font-size:13px;justify-content:space-between"><span>1.</span><span>${days}.</span></div></div>
  <div class="card"><h3>Was du für dich getan hast</h3><p>${ci.length} Check-ins, ${jCount} Journal-Einträge, ${exCount} Übungen${goalsDone ? `, ${goalsDone} Ziele erreicht` : ''}. Jeder davon war ein Moment, in dem du dich ernst genommen hast.</p></div>
  ${helpTop.length ? `<div class="card"><h3>Was dir gutgetan hat</h3><p class="mute" style="margin-top:0">An deinen guten Tagen war oft dabei:</p>${helpTop.map(([k, v]) => `<span class="tag">${esc(k)} · ${v}</span>`).join('')}</div>` : ''}
  ${Object.keys(strengths).length ? `<div class="card"><h3>Deine Stärken</h3>${Object.entries(strengths).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<span class="tag">${esc(k)} · ${v}</span>`).join('')}</div>` : ''}
  ${wins.length ? `<div class="card tint"><h3>Darauf darfst du stolz sein</h3><ul>${wins.slice(-8).map(w => `<li>${esc(w)}</li>`).join('')}</ul></div>` : ''}
  ${!ci.length ? '<div class="card"><p class="mute">Für diesen Monat gibt es noch keine Check-ins. Der Rückblick füllt sich, sobald du eincheckst.</p></div>' : ''}
  ${S.set.apiKey && es.length >= 3 ? `<div class="card"><h3>Ein Brief zum Monat</h3><p class="mute">Die KI schreibt dir einen warmen Brief über deinen Monat und was du gewachsen bist.</p><div id="rvOut" class="ai"></div><button class="btn" id="rvAI">Brief schreiben lassen</button></div>` : ''}`;
};
V.rueckblick.bind = () => {
  $('#rvSel').onchange = e => { rvMonth = e.target.value; render(); };
  const b = $('#rvAI'); if (b) b.onclick = async () => {
    b.disabled = true; $('#rvOut').innerHTML = '<p class="mute">Sali schreibt deinen Brief…</p>';
    const es = S.entries.filter(e => e.day.slice(0, 7) === rvMonth && LOG_TYPES.includes(e.type)).reverse();
    try { const text = await callClaude(SYSTEM, `Kontext:\n${context()}\n\nMeine Einträge im ${monthName(rvMonth)}:\n${JSON.stringify(es.map(compact))}\n\nSchreib mir einen warmen, persönlichen Brief (höchstens 300 Wörter) über diesen Monat: Was ich geschafft habe, wo ich gewachsen bin, wie sich mein Selbstwert entwickelt hat, was mir gutgetan hat, und ein liebevoller Gedanke für den nächsten Monat. Keine Überschriften, nur der Brief.`, 4000);
      await saveEntry('ki', {text, art: 'monat'}, {day: today()}); $('#rvOut').innerHTML = md(text); b.remove();
    } catch (e) { $('#rvOut').innerHTML = `<p class="note">Das hat nicht geklappt: ${esc(e.message)}</p>`; b.disabled = false; }
  };
};

const OPTS = {feel: FEELINGS, gefuehle: FEELINGS, jfeel: FEELINGS, body: BODY, sleepq: SLEEPQ, move: MOVE, care: CARE, themes: THEMES, themen: THEMES, ausloeser: TRIGGERS, impuls: IMPULSES, beduerfnis: NEEDS, anlass: EAT_WHY, wie: EAT_HOW, sym: CYC_SYM, fallen: TRAPS.map(t => t[0])};
let editId = null;
function editView(id) {
  const e = S.entries.find(x => x.id === id); if (!e) return '<p>Eintrag nicht gefunden.</p>';
  editId = id;
  const field = (k, v) => {
    const lab = `<label class="f">${LABELS[k] || k}</label>`;
    if (Array.isArray(v)) return lab + chipHTML('ed-' + k, OPTS[k] || [], v);
    if (typeof v === 'number') return lab + `<input type="number" data-ed="${k}" value="${v}" ${k === 'mood' || k === 'energy' ? 'min="1" max="5"' : ''}>`;
    if (typeof v === 'boolean') return `<label class="check"><input type="checkbox" data-ed="${k}" ${v ? 'checked' : ''}> ${LABELS[k] || k}</label>`;
    if (k === 'modus' || k === 'art' || k === 'blutung' || k === 'suess') return lab + `<input type="text" data-ed="${k}" value="${esc(v)}">`;
    return lab + `<div class="tw"><textarea data-ed="${k}" ${String(v).length > 200 ? 'style="min-height:220px"' : ''}>${esc(v)}</textarea>${micBtn}</div>`;
  };
  return `<p><a href="#" id="edBack" class="mute">← Zurück</a></p><h1>Bearbeiten</h1><p class="mute">${entryTitle(e)}</p>
  <div class="card"><label class="f" style="margin-top:0">Datum</label><input type="date" id="edDay" value="${e.day}" max="${e.type === 'plan' ? '' : today()}">
  ${Object.entries(e.data).map(([k, v]) => field(k, v)).join('')}</div>
  <div class="row" style="justify-content:space-between"><button class="btn ghost" id="edDel">Löschen</button><button class="btn" id="edSave">Speichern</button></div>`;
}
function bindEdit(root) {
  const e = S.entries.find(x => x.id === editId); if (!e) return;
  bindChips(root); bindMics(root);
  $('#edBack').onclick = ev => { ev.preventDefault(); history.back(); };
  $('#edSave').onclick = async () => {
    for (const [k, v] of Object.entries(e.data)) {
      if (Array.isArray(v)) e.data[k] = chipsVal(root, 'ed-' + k);
      else { const el = root.querySelector(`[data-ed="${k}"]`); if (!el) continue; e.data[k] = typeof v === 'number' ? +el.value : typeof v === 'boolean' ? el.checked : el.value; }
    }
    const nd = $('#edDay').value; if (nd && nd !== e.day) { e.day = nd; e.ts = parseDay(nd).getTime() + 12 * 36e5; S.entries.sort((a, b) => b.ts - a.ts); }
    await updateEntry(e); toast('Gespeichert.'); history.back();
  };
  $('#edDel').onclick = async ev => { const b = ev.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; } await delEntry(e.id); toast('Gelöscht.'); history.back(); };
}

/* Anleitung & Rückmeldung für die neuen Übungen (fest hinterlegt, ohne KI) */
const XG = {
  kreise: {wozu: 'Wenn es uns schlecht geht, sehen wir oft nur, was fehlt. Diese Übung aus der systemischen Beratung lenkt den Blick auf das, was dich schon trägt.', wirkt: 'Du siehst schwarz auf weiß, wie viel Halt du hast. Besonders die inneren Kreise zeigen dir: Ein Teil deines Werts hängt nicht davon ab, ob dich gerade jemand bestätigt.', dauer: '10 bis 15 Minuten. Du kannst jederzeit ergänzen.', skala: 'Wie getragen fühlst du dich gerade?', lo: 'gar nicht', hi: 'ganz und gar', merk: 'Ich bin getragen, auch wenn ich es gerade nicht spüre.'},
  ohr: {wozu: 'Für eine Situation, die dich nicht loslässt: ein Gespräch, das anders lief als gedacht, eine Nachricht, eine laute Umgebung. Im Kopf vermischen sich dann Gedanken, Gefühle und Tatsachen zu einem lauten Knäuel.', wirkt: 'Du sortierst das Knäuel. Studien zeigen: Wer ein Gefühl benennt, beruhigt damit messbar das Stresszentrum im Gehirn. Und wer Gedanken von Tatsachen trennt, merkt oft, dass die Situation kleiner ist als das Gedankenkarussell.', dauer: '5 bis 10 Minuten.', skala: 'Wie laut ist es gerade in dir?', lo: 'ganz still', hi: 'sehr laut', inv: true, merk: 'Ein Gedanke ist ein Gedanke, kein Fakt. Ein Gefühl ist ein Gefühl, kein Befehl.'},
  jahreskreis: {wozu: 'Am Jahresende bleiben oft nur die lauten Momente hängen, meist die schweren. Der Kreis holt das ganze Jahr zurück, Monat für Monat, und macht daraus eine zusammenhängende Geschichte.', wirkt: 'Wenn wir Erlebtes als Geschichte erzählen, verknüpft das Gehirn Erinnerungen mit Gefühlen und ordnet sie ein. Das zeigt dir Entwicklungen, die du im Alltag nicht bemerkst, und alles, was du geschafft hast.', dauer: '20 bis 40 Minuten. Du kannst auch an mehreren Abenden schreiben, Juji speichert alles.', skala: 'Wie freundlich blickst du gerade auf dein Jahr?', lo: 'gar nicht', hi: 'sehr freundlich', merk: 'Mein Jahr war mehr als seine schwersten Momente.'},
  lebensbereiche: {wozu: 'Gute Vorsätze scheitern oft, weil sie zu groß sind und Druck machen. Hier schaust du stattdessen auf zehn Lebensbereiche: erst freundlich zurück, dann neugierig nach vorn.', wirkt: 'Du erkennst, was schon gut läuft und was du behalten willst. Und du findest ein, zwei Bereiche für eine kleine Veränderung. Kleine Schritte halten nachweislich viel länger als große Vorsätze.', dauer: 'Rund 30 Minuten für beide Teile. Du musst nicht alle Bereiche füllen, drei bis fünf reichen.', skala: 'Wie klar fühlst du dich mit Blick auf das neue Jahr?', lo: 'gar nicht', hi: 'ganz klar', merk: 'Ich muss kein neuer Mensch werden. Kleine Schritte reichen.'}
};
S.xVor = S.xVor || {};
function introHTML(k) {
  const g = XG[k], v = S.xVor[k] != null ? S.xVor[k] : 5;
  return `<div class="card intro"><div class="introgrid"><div><small>Wozu</small><p>${g.wozu}</p></div><div><small>Was es bewirkt</small><p>${g.wirkt}</p></div></div><p class="mute" style="margin:.2em 0 12px">⏱ ${g.dauer}</p>
  <div class="skala"><label class="f" style="margin-top:0">Bevor du startest: ${g.skala} <b data-skv>${v}</b> von 10</label><input type="range" min="0" max="10" value="${v}" data-skala="vor"><div class="row mute" style="justify-content:space-between;font-size:12px"><span>0 · ${g.lo}</span><span>10 · ${g.hi}</span></div></div></div>`;
}
const hint = (t, bsp) => `<p class="hint">${t}</p>${bsp ? `<details class="bsp"><summary>Beispiel</summary><p>${bsp}</p></details>` : ''}`;
function bindIntro(root, k) { const r = root.querySelector('[data-skala="vor"]'); if (r) r.oninput = () => { S.xVor[k] = +r.value; root.querySelector('[data-skv]').textContent = r.value; }; }
const plain = h => String(h).replace(/<[^>]+>/g, '');
function showFinish(k, o) {
  const g = XG[k], vor = S.xVor[k] != null ? S.xVor[k] : 5, merk = o.merk || g.merk;
  const box = $('#xFin'); if (!box) return;
  box.innerHTML = `<div class="card fin"><div class="finhead">${I.star2}<div><small>Geschafft</small><h2 style="margin:0">Schön, dass du dir die Zeit genommen hast</h2></div></div>
  <h3>Deine Zusammenfassung</h3>${o.summary}
  <h3>Und jetzt?</h3><label class="f" style="margin-top:0">${g.skala} <b data-skn>${vor}</b> von 10</label><input type="range" min="0" max="10" value="${vor}" data-skala="nach"><div class="row mute" style="justify-content:space-between;font-size:12px"><span>0 · ${g.lo}</span><span>10 · ${g.hi}</span></div><p class="einord" id="skMsg">Vorher hast du ${vor} gewählt. Verschieb den Regler, wenn sich etwas verändert hat.</p>
  ${o.rules.length ? `<h3>Was das bedeutet</h3>${o.rules.map(r => `<p class="einord">${r}</p>`).join('')}` : ''}
  <div class="merk"><small>Merksatz</small><p class="ms">„${esc(merk)}“</p><small>Kleiner Schritt</small><p>${o.schritt}</p><button type="button" class="btn ghost" id="xPin">Für morgen auf die Startseite</button>${o.extra || ''}</div>
  <button type="button" class="btn full" id="xDone" style="margin-top:14px">Fertig</button></div>`;
  let nach = vor;
  const msg = () => { const imp = g.inv ? vor - nach : nach - vor;
    $('#skMsg').innerHTML = imp > 0 ? (o.skUp ? o.skUp(vor, nach) : `Von ${vor} auf ${nach}. Die Übung hat dir gutgetan, und das hast du selbst bewirkt.`)
      : imp < 0 ? (o.skDown ? o.skDown(vor, nach) : `Von ${vor} auf ${nach}. Manchmal wird es beim Hinschauen erst einmal schwerer. Das ist normal und heißt nicht, dass du etwas falsch gemacht hast. Gönn dir jetzt etwas Beruhigendes, zum Beispiel den <a href="#atmen">Atemkreis</a>.`)
      : `Gleich geblieben bei ${vor}. Auch das ist in Ordnung. Manches wirkt erst in den nächsten Tagen.`; };
  box.querySelector('[data-skala="nach"]').oninput = e => { nach = +e.target.value; box.querySelector('[data-skn]').textContent = nach; msg(); };
  $('#xPin').onclick = async () => { S.set.merk = {satz: merk, schritt: plain(o.schritt), from: addDays(today(), 1), titel: XV[k].title}; await saveSet(); $('#xPin').textContent = 'Ist gemerkt ✓'; $('#xPin').disabled = true; };
  if (o.bindExtra) o.bindExtra(box);
  $('#xDone').onclick = async () => {
    clearTimeout(xTimer);
    await o.onDone(vor, nach);
    if (o.personal) { S.set.personal = {text: o.personal, day: today(), titel: XV[k].title}; await saveSet(); }
    delete S.xVor[k]; celebrate('Gut gemacht.'); go('uebungen');
  };
  box.scrollIntoView({behavior: 'smooth', block: 'start'});
}
const addSkala = (d, vor, nach) => { d.skalen = [...(d.skalen || []), {day: today(), vor, nach}]; return d; };

/* ---------- Schreibübungen & Kreise der Unterstützung (v5) ---------- */
const XV = {
  jahreskreis: {title: 'Jahreskreis', sub: 'Dein Jahr als zusammenhängende Geschichte', group: 'Schreiben & Rückblick'},
  ohr: {title: 'Das Ohr', sub: 'Wenn eine Situation nachhallt', group: 'Schreiben & Rückblick'},
  lebensbereiche: {title: 'Lebensbereiche', sub: 'Rückblick und Ausblick statt Vorsätze', group: 'Schreiben & Rückblick'},
  kreise: {title: 'Kreise der Unterstützung', sub: 'Deine Ressourcen, von innen nach außen', group: 'Selbstwert'}
};
const xIco = {
  jahreskreis: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6M12 15v6M3 12h6M15 12h6M5.6 5.6l4.3 4.3M14.1 14.1l4.3 4.3M18.4 5.6l-4.3 4.3M9.9 14.1l-4.3 4.3"/></svg>',
  ohr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3.5 6.5S12 20 10 20s-3-1.5-3-3"/><path d="M10 9.5a2 2 0 0 1 4 0c0 1.5-2 2-2 3.5"/></svg>',
  lebensbereiche: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4"/><path d="M12 12 12 6l4.5 1.5Z" fill="currentColor" opacity=".35"/></svg>',
  kreise: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/></svg>'
};
const xTile = k => `<button class="tile" data-go="${k}">${xIco[k]}<b>${XV[k].title}</b><span>${XV[k].sub}</span></button>`;
const living = (ex, jahr) => S.entries.find(e => e.ex === ex && (!jahr || e.data.jahr === jahr));
let xTimer = null;
async function persistLiving(type, ex, data, jahr) {
  const e = living(ex, jahr);
  if (e) { e.data = data; e.updated = Date.now(); await updateEntry(e); return e; }
  return saveEntry(type, data, {ex, day: today()});
}
const autosave = (fn, ms = 900) => { clearTimeout(xTimer); xTimer = setTimeout(fn, ms); };
const nowYear = () => { const d = new Date(); return d.getMonth() >= 9 ? d.getFullYear() : d.getFullYear() - 1; };
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const pol = (cx, cy, r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
const wedge = (cx, cy, r0, r1, a0, a1) => { const [x0, y0] = pol(cx, cy, r1, a0), [x1, y1] = pol(cx, cy, r1, a1), [x2, y2] = pol(cx, cy, r0, a1), [x3, y3] = pol(cx, cy, r0, a0), big = a1 - a0 > Math.PI ? 1 : 0; return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r1} ${r1} 0 ${big} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}A${r0} ${r0} 0 ${big} 0 ${x3.toFixed(1)} ${y3.toFixed(1)}Z`; };

/* Jahreskreis */
let jk = null;
const SEASON = ['#c9d6dc', '#c9d6dc', '#cfe0c4', '#cfe0c4', '#cfe0c4', '#f1d7b8', '#f1d7b8', '#f1d7b8', '#ead0c4', '#ead0c4', '#ead0c4', '#c9d6dc'];
const SEASON_D = ['#7f9aa6', '#7f9aa6', '#7fa87e', '#7fa87e', '#7fa87e', '#d99a5b', '#d99a5b', '#d99a5b', '#c0846d', '#c0846d', '#c0846d', '#7f9aa6'];
function jkSvg() {
  const step = Math.PI * 2 / 12;
  return `<svg viewBox="0 0 300 300" class="jkreis" role="img" aria-label="Jahreskreis">${MONTHS.map((m, i) => {
    const filled = jk.data.monate[m] && (jk.data.monate[m].was || jk.data.monate[m].gefuehl), sel = jk.sel === i;
    const [tx, ty] = pol(150, 150, 104, (i + .5) * step);
    return `<g data-m="${i}" style="cursor:pointer"><path d="${wedge(150, 150, 52, 142, i * step + .012, (i + 1) * step - .012)}" fill="${filled ? SEASON_D[i] : SEASON[i]}" opacity="${sel ? 1 : filled ? .9 : .75}" ${sel ? 'stroke="var(--ink)" stroke-width="2.5"' : ''}/><text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="13" font-weight="700" fill="${filled ? '#fff' : '#4a4a40'}">${m.slice(0, 3)}</text>${filled ? `<circle cx="${pol(150, 150, 126, (i + .5) * step)[0].toFixed(1)}" cy="${pol(150, 150, 126, (i + .5) * step)[1].toFixed(1)}" r="3.5" fill="#fff"/>` : ''}</g>`;
  }).join('')}<circle cx="150" cy="150" r="48" fill="var(--card)"/><text x="150" y="146" text-anchor="middle" font-size="26" font-weight="800" fill="var(--sage-d)">${esc(jk.data.jahr)}</text><text x="150" y="168" text-anchor="middle" font-size="11" fill="var(--mute)">${Object.values(jk.data.monate).filter(x => x.was || x.gefuehl).length} von 12</text></svg>`;
}
function monthHint(jahr, i) {
  const pre = `${jahr}-${pad(i + 1)}`, es = S.entries.filter(e => e.day.startsWith(pre) && LOG_TYPES.includes(e.type));
  if (!es.length) return '';
  const ci = es.filter(e => e.type === 'checkin' && typeof e.data.mood === 'number'), mood = ci.length ? Math.round(ci.reduce((s, e) => s + e.data.mood, 0) / ci.length) : null;
  const fe = {}; es.forEach(e => [...(e.data.feel || []), ...(e.data.gefuehle || [])].forEach(f => fe[f] = (fe[f] || 0) + 1));
  const top = Object.entries(fe).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
  return `<p class="note">Juji erinnert sich: ${es.length} Einträge${mood ? `, Stimmung meist „${MOODS[mood - 1]}“` : ''}${top.length ? `, oft ${top.join(', ')}` : ''}.</p>`;
}
V.jahreskreis = () => {
  const jahr = String(S.jkYear || nowYear());
  const e = living('jahreskreis', jahr);
  jk = {sel: jk && jk.data.jahr === jahr ? jk.sel : null, data: e ? JSON.parse(JSON.stringify(e.data)) : {jahr, monate: {}, faden: '', ueberwunden: '', vergessen: '', stolz: ''}};
  return `${back('uebungen', 'Übungen')}<h1>Jahreskreis ${esc(jahr)}</h1>
  ${introHTML('jahreskreis')}
  <div class="seg">${[nowYear() - 1, nowYear(), nowYear() + 1].map(y => `<a href="#" data-jky="${y}" class="${String(y) === jahr ? 'on' : ''}">${y}</a>`).join('')}</div>
  <div class="card" style="text-align:center"><div id="jkSvg">${jkSvg()}</div><p class="hint" style="text-align:left"><b>1. Erinnern:</b> Nimm dir Fotos, Kalender oder Nachrichten zur Hand. <b>2. Monat für Monat:</b> Tippe einen Monat an. Die Reihenfolge ist egal. Juji zeigt dir dort, was du in der App eingetragen hast.</p></div>
  <div id="jkEdit"></div>
  <div class="card tint"><h2>Deine Geschichte</h2>${hint('<b>3. Auf den ganzen Kreis schauen:</b> Wenn du ein paar Monate gefüllt hast, tritt einen Schritt zurück. Was fällt dir auf, wenn du alles zusammen siehst?', 'Roter Faden: Ich habe gelernt, öfter Nein zu sagen.')}
  <label class="f">Welcher rote Faden zieht sich durch dein Jahr?</label><div class="tw"><textarea data-jk="faden" placeholder="z. B. Ich habe gelernt, öfter Nein zu sagen.">${esc(jk.data.faden)}</textarea>${micBtn}</div>
  <label class="f">Was hast du überwunden oder gemeistert?</label><div class="tw"><textarea data-jk="ueberwunden">${esc(jk.data.ueberwunden)}</textarea>${micBtn}</div>
  <label class="f">Was hattest du schon fast vergessen?</label><div class="tw"><textarea data-jk="vergessen">${esc(jk.data.vergessen)}</textarea>${micBtn}</div>
  <label class="f">Worauf bist du stolz?</label><div class="tw"><textarea data-jk="stolz">${esc(jk.data.stolz)}</textarea>${micBtn}</div>
  <p class="hint" style="margin-top:14px"><b>4. Als Geschichte lesen:</b> Juji setzt alles zusammen. Lies es einmal in Ruhe, gern laut.</p><button class="btn full" id="jkStory">Als Geschichte lesen</button></div>
  <div id="jkRead"></div><small class="mute">Wird automatisch gespeichert. Du kannst jederzeit weiterschreiben.</small>
  <button class="btn full" id="xFinGo" style="margin-top:12px">Für heute abschließen</button><div id="xFin"></div>`;
};
function jkEditor() {
  const box = $('#jkEdit'); if (!box) return;
  if (jk.sel == null) { box.innerHTML = ''; return; }
  const m = MONTHS[jk.sel], d = jk.data.monate[m] || {};
  box.innerHTML = `<div class="card" style="border-left:6px solid ${SEASON_D[jk.sel]}"><div class="row" style="justify-content:space-between"><h2 style="margin:0">${m}</h2><div class="row"><button class="x" data-jkn="-1">‹ zurück</button><button class="x" data-jkn="1">weiter ›</button></div></div>
  ${monthHint(jk.data.jahr, jk.sel)}<label class="f">Was ist passiert? Was war wichtig?</label>${hint('Schreib auf, was dir einfällt, auch Kleines. Wenn dir nichts einfällt, ist das in Ordnung: Schreib „ruhig“ oder „weiß nicht mehr“. Auch das gehört zur Geschichte.', 'März: Umzug in die neue Wohnung. Ich habe zum ersten Mal allein Regale aufgebaut.')}<div class="tw"><textarea data-jkm="was" placeholder="Begegnungen, Orte, Entscheidungen, kleine Momente …">${esc(d.was || '')}</textarea>${micBtn}</div>
  <label class="f">Welches Gefühl verbindest du mit diesem Monat?</label>${hint('Ein Wort reicht.', 'Aufbruch, Erschöpfung, Leichtigkeit')}<div class="tw"><input type="text" data-jkm="gefuehl" value="${esc(d.gefuehl || '')}" placeholder="z. B. Aufbruch, Erschöpfung, Leichtigkeit">${micBtn}</div></div>`;
  bindMics(box);
  box.querySelectorAll('[data-jkm]').forEach(i => i.oninput = () => { const mm = jk.data.monate[m] = jk.data.monate[m] || {}; mm[i.dataset.jkm] = i.value; jkSave(); });
  box.querySelectorAll('[data-jkn]').forEach(b => b.onclick = () => { jk.sel = (jk.sel + +b.dataset.jkn + 12) % 12; $('#jkSvg').innerHTML = jkSvg(); jkEditor(); });
}
const jkSave = () => autosave(() => { const d = JSON.parse(JSON.stringify(jk.data)); Object.keys(d.monate).forEach(k => { if (!d.monate[k].was && !d.monate[k].gefuehl) delete d.monate[k]; }); persistLiving('schreiben', 'jahreskreis', d, d.jahr); $('#jkSvg') && ($('#jkSvg').innerHTML = jkSvg()); });
const HEAVY = ['schwer', 'traur', 'erschöpf', 'angst', 'ängst', 'trauer', 'einsam', 'stress', 'überford', 'wut', 'wütend', 'leer', 'müde', 'krise', 'schmerz', 'verlust', 'streit', 'krank', 'sorge', 'chaos', 'druck'];
const LIGHT = ['froh', 'freude', 'leicht', 'aufbruch', 'glück', 'dankbar', 'ruhig', 'ruhe', 'liebe', 'verbunden', 'stolz', 'hoffnung', 'frei', 'neubeginn', 'neu', 'mut', 'sonne', 'urlaub', 'lebendig', 'kraft'];
function jkFinish() {
  const d = jk.data, ms = MONTHS.map((m, i) => [m, d.monate[m]]).filter(x => x[1] && (x[1].was || x[1].gefuehl));
  const feels = ms.map(x => (x[1].gefuehl || '').trim()).filter(Boolean), cnt = {}; feels.forEach(f => cnt[f] = (cnt[f] || 0) + 1);
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]);
  const isH = f => HEAVY.some(w => f.toLowerCase().includes(w)), isL = f => LIGHT.some(w => f.toLowerCase().includes(w));
  const hv = feels.filter(isH), lt = feels.filter(f => isL(f) && !isH(f)), rules = [];
  if (d.ueberwunden) rules.push(`Du hast <b>${esc(d.ueberwunden)}</b> gemeistert. Halte kurz inne: Das hast du geschafft, mit allem, was dazugehörte. Solche Erfahrungen sind Beweise für deine Stärke, gerade wenn Selbstzweifel laut werden.`);
  if (hv.length && lt.length) rules.push(`Dein Jahr hatte beides: „${esc(hv[0])}“ und „${esc(lt[0])}“. Das Schwere hat das Leichte nicht ausgelöscht. Beides gehört zu dir.`);
  else if (hv.length >= 3 && !lt.length) rules.push('Das war ein schweres Jahr. Dass du es trotzdem aufgeschrieben hast, zeigt Mut. Schau besonders auf das, was du gemeistert hast: Du bist hier, du hast es durchgestanden. Wenn dich etwas sehr belastet, sprich mit einem Menschen darüber, dem du vertraust.');
  if (d.vergessen) rules.push(`Genau deshalb lohnt sich der Kreis: Ohne ihn wäre „${esc(d.vergessen)}“ vielleicht verloren gegangen.`);
  if (ms.length < 6) rules.push('Ein halbes Jahr ist schon eine Geschichte. Die anderen Monate kannst du jederzeit nachtragen.');
  showFinish('jahreskreis', {
    summary: `<p>Du hast <b>${ms.length} von 12</b> Monaten gefüllt.${top.length ? ` Deine häufigsten Gefühle: ${top.map(f => `<span class="tag">${esc(f)}</span>`).join(' ')}` : ''}</p>${d.faden ? `<p>Dein roter Faden: <b>${esc(d.faden)}</b></p>` : ''}${d.stolz ? `<p>Darauf bist du stolz: <b>${esc(d.stolz)}</b></p>` : ''}`,
    rules, skUp: (v, n) => `Von ${v} auf ${n}: Du blickst jetzt freundlicher auf dein Jahr. Das ist die Wirkung des Erzählens: Aus einzelnen Momenten wird ein Weg.`,
    schritt: d.faden ? `Nimm „${esc(d.faden)}“ mit ins nächste Jahr. Magst du daraus bei den <a href="#lebensbereiche">Lebensbereichen</a> einen Ausblick machen?` : 'Magst du bei den <a href="#lebensbereiche">Lebensbereichen</a> einen Ausblick auf das neue Jahr machen?',
    personal: d.ueberwunden ? `Du hast ${d.ueberwunden} gemeistert. Diese Kraft ist noch da.` : 'Dein Jahr war mehr als seine schwersten Momente.',
    onDone: (v, n) => persistLiving('schreiben', 'jahreskreis', addSkala(JSON.parse(JSON.stringify(jk.data)), v, n), jk.data.jahr).then(e => { jk.data.skalen = e.data.skalen; })
  });
}
V.jahreskreis.bind = root => {
  bindMics(root); jkEditor(); bindIntro(root, 'jahreskreis'); $('#xFinGo').onclick = jkFinish;
  $('#jkSvg').addEventListener('click', ev => { const g = ev.target.closest('[data-m]'); if (!g) return; jk.sel = +g.dataset.m; $('#jkSvg').innerHTML = jkSvg(); jkEditor(); $('#jkEdit').scrollIntoView({behavior: 'smooth', block: 'start'}); });
  root.querySelectorAll('[data-jky]').forEach(a => a.onclick = async ev => { ev.preventDefault(); clearTimeout(xTimer); if (Object.keys(jk.data.monate).length || jk.data.faden || jk.data.ueberwunden || jk.data.vergessen || jk.data.stolz) await persistLiving('schreiben', 'jahreskreis', JSON.parse(JSON.stringify(jk.data)), jk.data.jahr); S.jkYear = +a.dataset.jky; jk = null; render(); });
  root.querySelectorAll('[data-jk]').forEach(i => i.oninput = () => { jk.data[i.dataset.jk] = i.value; jkSave(); });
  $('#jkStory').onclick = () => {
    const parts = MONTHS.map((m, i) => [m, i, jk.data.monate[m]]).filter(x => x[2] && (x[2].was || x[2].gefuehl));
    $('#jkRead').innerHTML = `<div class="card story"><h2>Mein ${esc(jk.data.jahr)}</h2>${parts.length ? parts.map(([m, i, d]) => `<p><b style="color:${SEASON_D[i]}">${m}${d.gefuehl ? ' · ' + esc(d.gefuehl) : ''}</b><br>${esc(d.was || '')}</p>`).join('') : '<p class="mute">Noch keine Monate gefüllt.</p>'}
    ${jk.data.faden ? `<p><b>Mein roter Faden:</b> ${esc(jk.data.faden)}</p>` : ''}${jk.data.ueberwunden ? `<p><b>Das habe ich gemeistert:</b> ${esc(jk.data.ueberwunden)}</p>` : ''}${jk.data.stolz ? `<p><b>Darauf bin ich stolz:</b> ${esc(jk.data.stolz)}</p>` : ''}</div>`;
    $('#jkRead').scrollIntoView({behavior: 'smooth'});
  };
};

/* Das Ohr */
const LOUD = ['ein Gespräch', 'eine Nachricht', 'eine Bemerkung', 'ein Streit', 'eine Neuigkeit', 'Lärm um mich herum', 'zu viele Menschen', 'meine eigenen Gedanken'];
const REACT = ['Ja, jetzt', 'Ja, aber später', 'Nein, ich darf es lassen', 'Weiß ich noch nicht'];
const OHR_NEEDS = ['Ruhe', 'Klarheit', 'ein Gespräch', 'Trost', 'Abstand', 'Bewegung', 'Schlaf', 'eine Umarmung', 'Verständnis', 'Zeit'];
const ohrSvg = `<svg viewBox="0 0 120 140" class="ohr" aria-hidden="true"><defs><linearGradient id="og" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--sage-l)"/><stop offset="1" stop-color="var(--sage)"/></linearGradient></defs>
  <path d="M60 10C32 10 16 30 18 56c1.6 20 14 26 18 42 3 13 10 26 24 26 14 0 18-12 18-22 0-10 8-14 16-26 8-12 10-24 8-36C99 22 82 10 60 10Z" fill="url(#og)"/>
  <path d="M42 58c0-16 10-26 22-26 13 0 22 10 20 24-2 12-14 14-18 24-3 8 0 18-8 18" fill="none" stroke="var(--sage-d)" stroke-width="5" stroke-linecap="round"/>
  <path d="M56 62c0-6 4-10 9-10" fill="none" stroke="var(--sage-d)" stroke-width="4" stroke-linecap="round"/>
  <g class="waves" fill="none" stroke="var(--apri)" stroke-width="3" stroke-linecap="round"><path d="M104 50c6 6 6 18 0 24"/><path d="M112 42c10 10 10 30 0 40"/></g></svg>`;
V.ohr = () => `${back('uebungen', 'Übungen')}<div class="ohrhead">${ohrSvg}<div><h1 style="margin:0">Das Ohr</h1><p class="mute" style="margin:.3em 0 0">Wenn eine Situation in dir nachhallt.</p></div></div>
  ${introHTML('ohr')}
  <div class="card"><h3>1 · Was hallt nach?</h3>${hint('Beschreib die Situation in ein, zwei Sätzen, wie in einer Nachricht an eine Freundin.', 'Mein Chef hat im Meeting gesagt, mein Bericht sei „ausbaufähig“.')}<div class="tw"><textarea id="oSit" placeholder="Was ist passiert?"></textarea>${micBtn}</div>
  <label class="f">2 · Was ist dir zu laut?</label>${hint('Tippe an, was gerade am meisten Lärm macht. Mehrere sind erlaubt.')}${chipHTML('oLoud', LOUD)}</div>
  <div class="split">
    <div class="card half"><div class="halfhead">💭 Gedanken</div>${hint('3 · Was geht dir durch den Kopf? Ungefiltert, gern mit „Ich denke, dass …“', 'Ich denke, er hält mich für unfähig. Ich hätte mich besser vorbereiten müssen.')}<div class="tw"><textarea id="oThink" placeholder="Ich denke, dass …"></textarea>${micBtn}</div>
      <label class="f">4 · Was ist wirklich passiert?</label>${hint('Nur das, was eine Kamera aufgenommen hätte, ohne Deutung.', 'Er hat ein Wort gesagt. Danach ging das Meeting normal weiter.')}<div class="tw"><textarea id="oFact" placeholder="Ohne Deutung, wie eine Kamera."></textarea>${micBtn}</div></div>
    <div class="card half warm"><div class="halfhead">❤ Gefühle</div>${hint('5 · Was hast du in diesem Moment gefühlt? Tippe an, was passt.', 'beschämt, gereizt')}${chipHTML('oFeel', FEELINGS)}
      <label class="f">Wo spürst du es im Körper?</label><div class="tw"><input type="text" id="oBody" placeholder="z. B. Enge im Hals">${micBtn}</div></div>
  </div>
  <div class="card"><h3>6 · Muss ich reagieren?</h3>${hint('Nicht alles verlangt eine Antwort. Manches darf einfach verklingen.', 'Ja, aber später. Ich frage ihn morgen, was genau er sich anders wünscht.')}${chipHTML('oReact', REACT, [], true)}<label class="f">Wenn ja: Was wäre ein erster, kleiner Schritt?</label><div class="tw"><input type="text" id="oStep">${micBtn}</div></div>
  <div class="card tint"><h3>7 · Was brauche ich?</h3>${hint('Das ist der wichtigste Schritt. Was würde dir jetzt guttun, und wie kannst du es dir heute geben?', 'Ruhe. Ich gehe nach der Arbeit eine Runde spazieren.')}${chipHTML('oNeed', OHR_NEEDS)}<div class="tw" style="margin-top:8px"><input type="text" id="oNeedT" placeholder="Und wie kannst du es dir heute geben?">${micBtn}</div></div>
  <button class="btn full" id="oSave">Ablegen</button><div id="xFin"></div>`;
V.ohr.bind = root => {
  bindChips(root); bindMics(root); bindIntro(root, 'ohr');
  $('#oSave').onclick = async () => {
    const v = id => $('#' + id).value.trim();
    if (!v('oSit') && !v('oThink')) return toast('Schreib erst kurz, was nachhallt.');
    const d = {situation: v('oSit'), zuLaut: chipsVal(root, 'oLoud'), gedanken: v('oThink'), fakten: v('oFact'), gefuehle: chipsVal(root, 'oFeel'), koerper: v('oBody'), reagieren: chipsVal(root, 'oReact').join(''), schritt: v('oStep'), brauche: chipsVal(root, 'oNeed'), braucheWie: v('oNeedT'), skalaVor: S.xVor.ohr != null ? S.xVor.ohr : 5};
    const e = await saveEntry('schreiben', d, {ex: 'ohr'});
    const wasBack = S.forDay; S.forDay = null;
    $('#oSave').hidden = true;
    const wc = t => t.split(/\s+/).filter(Boolean).length, rules = [];
    const abs = (d.gedanken.match(/\b(immer|nie|niemals|alle|alles|niemand|keiner|muss|müsste|sollte|hätte)\b/i) || [])[1];
    if (abs) rules.push(`Juji hat in deinen Gedanken das Wort „${esc(abs)}“ gefunden. Solche Wörter machen eine Situation größer, als sie ist. Frag dich: Stimmt das wirklich so absolut?`);
    if (d.fakten && d.gedanken && wc(d.fakten) * 2 <= wc(d.gedanken)) rules.push(`Schau mal: Die Tatsachen passen in ${wc(d.fakten)} Wörter, deine Gedanken brauchen ${wc(d.gedanken)}. Der größte Teil des Lärms entsteht in deinem Kopf. Das macht ihn nicht unwichtig, aber veränderbar.`);
    if (d.reagieren === 'Nein, ich darf es lassen') rules.push('Du hast entschieden, nicht zu reagieren. Das ist eine bewusste Grenze und kein Wegducken.');
    else if (d.reagieren.startsWith('Ja')) rules.push(`Du hast einen Schritt geplant${d.schritt ? `: <b>${esc(d.schritt)}</b>` : ''}. Eine Reaktion aus Ruhe ist meist klarer als eine aus dem ersten Gefühl heraus.`);
    else if (d.reagieren) rules.push('Du musst das nicht sofort wissen. Schlaf eine Nacht darüber. Morgen sieht es oft anders aus.');
    if (d.gefuehle.length) rules.push(`Du hast ${d.gefuehle.length === 1 ? 'dein Gefühl' : 'deine Gefühle'} benannt: ${d.gefuehle.map(esc).join(', ')}. Allein das Benennen nimmt einem Gefühl schon etwas von seiner Wucht.`);
    const need = [...d.brauche, d.braucheWie].filter(Boolean).join(', ');
    showFinish('ohr', {
      summary: `<div class="split"><div class="half card"><div class="halfhead">💭 Gedanken</div><p style="margin:0;white-space:pre-wrap">${esc(d.gedanken || '–')}</p></div><div class="half card warm"><div class="halfhead">❤ Gefühle</div><p style="margin:0">${esc(d.gefuehle.join(', ') || '–')}${d.koerper ? `<br><small>Im Körper: ${esc(d.koerper)}</small>` : ''}</p></div></div>${d.fakten ? `<p><b>Was wirklich passiert ist:</b> ${esc(d.fakten)}</p>` : ''}${need ? `<p><b>Was du brauchst:</b> ${esc(need)}</p>` : ''}`,
      rules,
      skUp: (a, b) => `Die Lautstärke in dir war ${a} und ist jetzt ${b}. Du hast es leiser gemacht, allein durchs Sortieren. Das ist keine Einbildung, genau so wirkt Benennen. Du kannst das jederzeit wieder tun.`,
      skDown: (a, b) => `Die Lautstärke war ${a} und ist jetzt ${b}. Manchmal wird es beim Hinschauen erst einmal lauter. Das ist normal und heißt nicht, dass du etwas falsch gemacht hast. Gönn dir jetzt etwas Beruhigendes, zum Beispiel den <a href="#atmen">Atemkreis</a>.`,
      schritt: `Gib dir heute, was du gebraucht hast: ${esc(need || 'einen ruhigen Moment für dich')}.`,
      personal: need ? `Du darfst dir heute geben, was du brauchst: ${need}.` : 'Ein Gedanke ist ein Gedanke, kein Fakt.',
      onDone: async (a, b) => { e.data.skalaNach = b; await updateEntry(e); if (wasBack) S.forDay = null; }
    });
  };
};

/* Lebensbereiche */
const AREAS = ['Ich & Selbstwert', 'Liebe & Partnerschaft', 'Familie', 'Freundschaften', 'Arbeit & Geld', 'Gesundheit & Körper', 'Zuhause', 'Freizeit & Kreativität', 'Spiritualität & Sinn', 'Ruhe & Erholung'];
const LB_Q = {rueck: [['gut', 'Was hat mir gutgetan?'], ['klappte', 'Was hat gut funktioniert?'], ['anders', 'Wo hätte ich mir etwas anderes gewünscht?']], aus: [['mit', 'Was möchte ich mitnehmen?'], ['weiter', 'Was möchte ich weiterentwickeln?'], ['klein', 'Wo habe ich Lust auf eine kleine Veränderung?']]};
let lb = null;
function lbWheel() {
  const n = AREAS.length, step = Math.PI * 2 / n, R = 120;
  return `<svg viewBox="0 0 300 300" class="jkreis" aria-label="Lebensrad">${[2, 4, 6, 8, 10].map(v => `<circle cx="150" cy="150" r="${v / 10 * R}" fill="none" stroke="var(--line)"/>`).join('')}
  ${AREAS.map((a, i) => { const r = lb.data.rueck[a] || {}, o = lb.data.aus[a] || {}, z = r.zufrieden != null ? r.zufrieden : 0, w = o.wichtig != null ? o.wichtig : null;
    const [lx, ly] = pol(150, 150, R + 16, (i + .5) * step);
    return `<path d="${wedge(150, 150, 0.1, Math.max(z / 10 * R, 1), i * step + .02, (i + 1) * step - .02)}" fill="var(--sage)" opacity="${.45 + z / 25}"/>${w != null ? `<path d="${wedge(150, 150, 0.1, Math.max(w / 10 * R, 1), i * step + .02, (i + 1) * step - .02)}" fill="none" stroke="var(--apri)" stroke-width="2" stroke-dasharray="4 3"/>` : ''}<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" font-size="16" text-anchor="middle" dominant-baseline="middle">${i + 1}</text>`; }).join('')}</svg>
  <div class="lblegend">${AREAS.map((a, i) => `<span><b>${i + 1}</b> ${a}</span>`).join('')}</div>
  <p class="mute" style="font-size:13px"><span class="dot" style="background:var(--sage)"></span> Zufriedenheit ${lb.data.jahr} &nbsp; <span class="dot" style="border:2px dashed var(--apri)"></span> Aufmerksamkeit ${+lb.data.jahr + 1}</p>`;
}
V.lebensbereiche = () => {
  const jahr = String(nowYear()), e = living('lebensbereiche', jahr), tab = S.lbTab || 'rueck';
  lb = {data: e ? JSON.parse(JSON.stringify(e.data)) : {jahr, rueck: {}, aus: {}}};
  const sec = tab === 'rueck' ? lb.data.rueck : lb.data.aus;
  return `${back('uebungen', 'Übungen')}<h1>Lebensbereiche statt Vorsätze</h1>
  ${introHTML('lebensbereiche')}
  <div class="seg"><a href="#" data-lbt="rueck" class="${tab === 'rueck' ? 'on' : ''}">Rückblick ${jahr}</a><a href="#" data-lbt="aus" class="${tab === 'aus' ? 'on' : ''}">Ausblick ${+jahr + 1}</a></div>
  <p class="hint">${tab === 'rueck' ? `<b>So geht's:</b> Öffne einen Bereich und schieb den Regler: Wie zufrieden warst du ${jahr}? Das erste Gefühl zählt. Das Lebensrad zeigt dir sofort das Bild. Dann beantworte die drei Fragen, ohne Vorwurf an dich.` : `<b>So geht's:</b> Wie viel Aufmerksamkeit soll jeder Bereich ${+jahr + 1} bekommen? Das erscheint im Rad als gestrichelte Linie. Die kleine Veränderung darf wirklich klein sein, so klein, dass es fast zu leicht wirkt.`}</p>
  <div class="card" style="text-align:center" id="lbWheel">${lbWheel()}</div>
  ${AREAS.map((a, i) => { const d = sec[a] || {}, filled = LB_Q[tab].some(([k]) => d[k]);
    return `<details class="card lbarea" ${filled ? '' : ''}><summary><span class="num">${i + 1}</span> ${a}${filled ? ' <span class="tag">✓</span>' : ''}</summary>
    ${tab === 'rueck' ? `<label class="f">Wie zufrieden warst du ${jahr}? <span data-lbv="${i}">${d.zufrieden != null ? d.zufrieden : 5}</span> von 10</label><input type="range" min="0" max="10" value="${d.zufrieden != null ? d.zufrieden : 5}" data-lb="${i}|zufrieden">`
      : `<label class="f">Wie viel Aufmerksamkeit soll der Bereich bekommen? <span data-lbv="${i}">${d.wichtig != null ? d.wichtig : 5}</span> von 10</label><input type="range" min="0" max="10" value="${d.wichtig != null ? d.wichtig : 5}" data-lb="${i}|wichtig">`}
    ${LB_Q[tab].map(([k, q]) => `<label class="f">${q}</label>${LB_BSP[k] ? hint('', LB_BSP[k]).replace('<p class="hint"></p>', '') : ''}<div class="tw"><textarea data-lb="${i}|${k}">${esc(d[k] || '')}</textarea>${micBtn}</div>`).join('')}</details>`; }).join('')}
  ${tab === 'aus' ? `<div class="card tint"><h3>Mein Satz für ${+jahr + 1}</h3><div class="tw"><input type="text" data-lbs="satz" value="${esc(lb.data.satz || '')}" placeholder="z. B. Mehr Weichheit, weniger Müssen.">${micBtn}</div><p class="mute" style="font-size:14px">Tipp: Aus einer kleinen Veränderung kannst du unter <a href="#ziele">Ziele</a> ein Jahresziel oder einen Wenn-dann-Satz machen.</p></div>` : ''}
  <small class="mute">Wird automatisch gespeichert.</small>
  <button class="btn full" id="xFinGo" style="margin-top:12px">${tab === 'rueck' ? 'Weiter zum Ausblick' : 'Abschließen'}</button><div id="xFin"></div>`;
};
const LB_BSP = {gut: 'Gesundheit & Körper: die Spaziergänge am Sonntag.', klappte: 'Arbeit & Geld: Ich habe meinen Feierabend fester eingehalten.', anders: 'Freundschaften: Ich hatte wenig Zeit für Lisa.', mit: 'Ruhe & Erholung: mein freier Sonntagvormittag.', weiter: 'Ich & Selbstwert: öfter sagen, was ich brauche.', klein: 'Freundschaften: einmal im Monat mit Lisa frühstücken.'};
function lbFinish() {
  const d = lb.data, J = +d.jahr, set = AREAS.filter(a => d.rueck[a] && d.rueck[a].zufrieden != null), rules = [];
  const z = a => d.rueck[a] && d.rueck[a].zufrieden != null ? d.rueck[a].zufrieden : null, w = a => d.aus[a] && d.aus[a].wichtig != null ? d.aus[a].wichtig : null;
  const best = set.slice().sort((a, b) => z(b) - z(a))[0], most = AREAS.filter(a => w(a) != null).sort((a, b) => w(b) - w(a))[0];
  const kleine = AREAS.filter(a => d.aus[a] && d.aus[a].klein).map(a => [a, d.aus[a].klein]);
  const gaps = AREAS.filter(a => z(a) != null && w(a) != null && w(a) - z(a) >= 3).sort((a, b) => (w(b) - z(b)) - (w(a) - z(a)));
  if (gaps.length) rules.push(`Bei <b>${gaps[0]}</b> ist die Lücke zwischen Zufriedenheit und Wunsch am größten. Hier liegt vermutlich deine stärkste Sehnsucht. Fang genau hier mit deiner kleinsten Veränderung an.`);
  if (kleine.length > 3) rules.push(`Du hast ${kleine.length} Veränderungen notiert. Das ist schön, aber viel auf einmal. Wähle eine für die ersten Wochen. Die anderen laufen nicht weg.`);
  if (z('Ich & Selbstwert') != null && z('Ich & Selbstwert') < 5) rules.push(`Dein Selbstwert hatte es ${J} nicht leicht. Das ist dein Hauptthema in Juji, und du bist schon dran. Vielleicht ist hier deine kleine Veränderung: eine Sache pro Tag im <a href="#ex-staerken">Selbstwert-Tagebuch</a>.`);
  const good = set.filter(a => z(a) >= 7);
  if (good.length >= 2) rules.push(`In ${good.join(', ')} warst du zufrieden. Das ist kein Zufall, sondern etwas, das du gestaltet hast. Das darf bleiben.`);
  if (set.length >= 3 && set.every(a => z(a) <= 4)) rules.push(`${J} war anstrengend. Ein Jahr muss nicht in allem gelingen. Für ${J + 1} reicht ein Bereich, ein kleiner Schritt.`);
  const first = kleine[0];
  showFinish('lebensbereiche', {
    summary: `<div style="text-align:center">${lbWheel()}</div>${best ? `<p>Am zufriedensten warst du ${J} mit <b>${best}</b>.</p>` : ''}${most ? `<p>Die meiste Aufmerksamkeit willst du ${J + 1} <b>${most}</b> schenken.</p>` : ''}${kleine.length ? `<p><b>Deine kleinen Veränderungen:</b></p><ul>${kleine.map(([a, k]) => `<li>${esc(k)} <small class="mute">(${a})</small></li>`).join('')}</ul>` : ''}${d.satz ? `<p>Dein Satz für ${J + 1}: <b>${esc(d.satz)}</b></p>` : ''}`,
    rules, merk: d.satz || null,
    schritt: first ? `Deine erste kleine Veränderung: <b>${esc(first[1])}</b>.` : `Such dir einen Bereich aus und überleg dir eine ganz kleine Veränderung für ${J + 1}.`,
    extra: first ? `<button type="button" class="btn ghost" id="lbGoal" style="margin-left:6px">Als Jahresziel speichern</button>` : '',
    bindExtra: box => { const b = box.querySelector('#lbGoal'); if (b) b.onclick = async () => { await saveEntry('ziel', {text: first[1], period: 'jahr', schritt: '', done: false}, {day: today()}); b.textContent = 'Als Ziel gespeichert ✓'; b.disabled = true; }; },
    personal: d.satz ? `Dein Satz für ${J + 1}: ${d.satz}` : first ? `Eine kleine Veränderung reicht: ${first[1]}.` : 'Kleine Schritte reichen.',
    onDone: (v, n) => persistLiving('schreiben', 'lebensbereiche', addSkala(JSON.parse(JSON.stringify(lb.data)), v, n), lb.data.jahr)
  });
}
V.lebensbereiche.bind = root => {
  bindMics(root); bindIntro(root, 'lebensbereiche');
  const flush = async () => { clearTimeout(xTimer); await persistLiving('schreiben', 'lebensbereiche', JSON.parse(JSON.stringify(lb.data)), lb.data.jahr); };
  $('#xFinGo').onclick = async () => { if ((S.lbTab || 'rueck') === 'rueck') { await flush(); S.lbTab = 'aus'; render(); } else { clearTimeout(xTimer); lbFinish(); } };
  const tab = S.lbTab || 'rueck';
  root.querySelectorAll('[data-lbt]').forEach(a => a.onclick = async ev => { ev.preventDefault(); await flush(); S.lbTab = a.dataset.lbt; render(); });
  const save = () => autosave(() => persistLiving('schreiben', 'lebensbereiche', JSON.parse(JSON.stringify(lb.data)), lb.data.jahr));
  root.querySelectorAll('[data-lb]').forEach(i => i.oninput = () => {
    const [ix, k] = i.dataset.lb.split('|'), a = AREAS[+ix], sec = lb.data[tab], d = sec[a] = sec[a] || {};
    d[k] = i.type === 'range' ? +i.value : i.value;
    if (i.type === 'range') { root.querySelector(`[data-lbv="${ix}"]`).textContent = i.value; $('#lbWheel').innerHTML = lbWheel(); }
    save();
  });
  root.querySelectorAll('[data-lbs]').forEach(i => i.oninput = () => { lb.data[i.dataset.lbs] = i.value; save(); });
};

/* Kreise der Unterstützung */
const RINGS = [
  ['Ich', 'Du selbst, in der Mitte von allem.', []],
  ['Persönliche Fähigkeiten & Aktivitäten', 'Was du kannst und was dir guttut, wenn du es tust.', ['Sport', 'Lesen', 'Kochen', 'kreativ sein', 'Spaziergänge', 'Musik', 'Tanzen', 'Schreiben', 'Gärtnern', 'Yoga']],
  ['Innere Stärken', 'Eigenschaften, die dich tragen, auch wenn niemand zuschaut.', ['Selbstständigkeit', 'Mut', 'Empathie', 'Durchhaltevermögen', 'Humor', 'Neugier', 'Ehrlichkeit', 'Fürsorglichkeit', 'Kreativität', 'Anpassungsfähigkeit']],
  ['Enges soziales Netzwerk', 'Menschen, denen du vertraust.', ['Freundinnen', 'Familie', 'Partner/in', 'vertraute Menschen', 'Haustier']],
  ['Erweitertes Netzwerk', 'Menschen und Gruppen, zu denen du gehörst.', ['Kolleg/innen', 'Verein', 'Nachbar/innen', 'Gemeinschaften', 'Therapeut/in', 'Ärztin/Arzt', 'Online-Gruppe']],
  ['Äußere Ressourcen, Orte & Dinge', 'Was dir von außen Halt und Sicherheit gibt.', ['mein Zuhause', 'Rückzugsorte', 'finanzielle Sicherheit', 'ein Lieblingscafé', 'Bücher', 'meine Arbeit', 'ein Auto/Fahrrad']],
  ['Natur & grundlegende Lebensressourcen', 'Das Fundament, das oft selbstverständlich wirkt.', ['Natur', 'Nahrung', 'Frieden', 'Gesundheit', 'Sonne', 'Wasser', 'Schlaf', 'das Meer', 'der Wald']]
];
const RCOL = ['#2f5d5a', '#3f7470', '#5a8c83', '#7ba69a', '#9fbfb2', '#c3d8cc', '#e3ede6'];
let kr = null;
function krSvg() {
  const R = i => 22 + i * 21;
  let s = `<svg viewBox="0 0 340 340" class="kreise" role="img" aria-label="Kreise der Unterstützung">`;
  for (let i = 6; i >= 0; i--) s += `<circle data-r="${i}" cx="170" cy="170" r="${R(i)}" fill="${RCOL[i]}" ${kr.sel === i ? 'stroke="var(--apri)" stroke-width="3"' : 'stroke="#fff" stroke-width="1.2"'} style="cursor:pointer"/>`;
  for (let i = 1; i < 7; i++) {
    const items = kr.data.ringe[i] || [], mid = R(i) - 10.5;
    items.forEach((_, j) => { const a = 0.5 + j * (Math.PI * 2 - 1) / Math.max(items.length, 1) / 1.02; const [x, y] = pol(170, 170, mid, a); s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.6" fill="${i < 4 ? '#fff' : 'var(--sage-d)'}" opacity=".9" pointer-events="none"/>`; });
    s += `<text x="170" y="${170 - mid}" text-anchor="middle" dominant-baseline="middle" font-size="12" font-weight="800" fill="${i < 4 ? '#fff' : '#2f5d5a'}" pointer-events="none">${i + 1}</text>`;
  }
  return s + `<text x="170" y="171" text-anchor="middle" dominant-baseline="middle" font-size="13" font-weight="800" fill="#fff" pointer-events="none">ICH</text></svg>`;
}
V.kreise = () => {
  const e = living('kreise');
  kr = {sel: kr ? kr.sel : 1, data: e ? JSON.parse(JSON.stringify(e.data)) : {ringe: {}, staerkste: '', unabhaengig: '', notiz: ''}};
  const total = Object.values(kr.data.ringe).flat().length;
  return `${back('uebungen', 'Übungen')}<h1>Kreise der Unterstützung</h1>
  ${introHTML('kreise')}
  <p class="hint"><b>So geht's:</b> Geh von innen nach außen, Kreis für Kreis. Tippe an, was passt, oder ergänze mit „+ Eigenes“. Mit „außen ›“ kommst du zum nächsten Kreis.</p>
  <div class="card" style="text-align:center"><div id="krSvg">${krSvg()}</div><small>Tippe auf einen Kreis, um ihn zu füllen. ${total ? `${total} Ressourcen gesammelt.` : ''}</small></div>
  <div id="krEdit"></div>
  <div class="card list">${RINGS.slice(1).map(([n], k) => { const i = k + 1, it = kr.data.ringe[i] || []; return `<button class="it krrow" data-kr="${i}" style="text-align:left;width:100%"><div class="h"><span><span class="num" style="background:${RCOL[i]};color:${i < 4 ? '#fff' : '#2f5d5a'}">${i + 1}</span> ${n}</span><small>${it.length || ''}</small></div>${it.length ? `<span class="mute" style="font-size:14px">${it.map(esc).join(' · ')}</span>` : ''}</button>`; }).join('')}</div>
  <div class="card tint"><h3>Nachspüren</h3>${hint('Schau auf den ganzen Kreis. Lass ihn einen Moment wirken, bevor du schreibst.')}
  <label class="f">Welche Ressource stärkt dich gerade am meisten?</label><div class="tw"><input type="text" data-krf="staerkste" value="${esc(kr.data.staerkste)}">${micBtn}</div>
  <label class="f">Was davon ist da, ganz egal, was andere über dich denken?</label><div class="tw"><textarea data-krf="unabhaengig" placeholder="Schau besonders auf die Kreise 2, 3, 6 und 7.">${esc(kr.data.unabhaengig)}</textarea>${micBtn}</div>
  <label class="f">Welcher Kreis ist eher leer, und was wäre ein kleiner Schritt, ihn zu nähren?</label><div class="tw"><textarea data-krf="notiz">${esc(kr.data.notiz)}</textarea>${micBtn}</div></div>
  <small class="mute">Wird automatisch gespeichert. Du kannst die Kreise jederzeit ergänzen.</small>
  <button class="btn full" id="xFinGo" style="margin-top:12px">Abschließen</button><div id="xFin"></div>`;
};
function krEditor() {
  const box = $('#krEdit'); if (!box) return;
  const i = kr.sel; if (!i) { box.innerHTML = `<div class="card" style="border-left:6px solid ${RCOL[0]}"><h2 style="margin:0">1 · Ich</h2><p>In der Mitte stehst du. Alles um dich herum sind Kreise, die dich halten können. Tippe auf einen äußeren Kreis.</p></div>`; return; }
  const [n, d, ex] = RINGS[i];
  box.innerHTML = `<div class="card" style="border-left:6px solid ${RCOL[i]}"><h2 style="margin:0">${i + 1} · ${n}</h2><p class="mute" style="margin:.3em 0 6px">${d}</p>${hint(RING_HINT[i][0], RING_HINT[i][1])}${chipHTML('kr' + i, ex, kr.data.ringe[i] || [])}
  <div class="row" style="justify-content:space-between;margin-top:10px"><button class="x" data-krn="-1">‹ innen</button><button class="x" data-krn="1">außen ›</button></div></div>`;
  bindChips(box);
  const c = box.querySelector('.chips'); const upd = () => setTimeout(() => { kr.data.ringe[i] = chipsVal(box, 'kr' + i); krSave(); }, 0);
  c.addEventListener('click', upd); c.addEventListener('keyup', upd);
  box.querySelectorAll('[data-krn]').forEach(b => b.onclick = () => { kr.sel = Math.min(6, Math.max(0, kr.sel + +b.dataset.krn)); $('#krSvg').innerHTML = krSvg(); krEditor(); });
}
const RING_HINT = [null, ['Was kannst du, was tust du gern, was tut dir gut? Denk auch an Kleines.', 'Ich koche gern für andere. Ich gehe abends spazieren. Ich kann gut zuhören.'], ['Welche Eigenschaften haben dir schon durch schwere Zeiten geholfen? Frag dich: Was würde eine gute Freundin über mich sagen?', 'Ich gebe nicht auf. Ich habe Humor, auch wenn es schwer ist.'], ['Wen könntest du nachts um drei anrufen? Bei wem darfst du schwach sein?', 'meine Schwester, Lisa'], ['Wer gehört zu deinem Alltag, auch wenn ihr euch nicht so nah seid?', 'die Kollegin, mit der ich Mittag esse, mein Yogakurs'], ['Wo fühlst du dich sicher? Was gibt dir äußeren Halt?', 'mein Sofa mit der Decke, das Café an der Ecke, mein Erspartes'], ['Was ist einfach da und trägt dich, ohne dass du etwas leisten musst?', 'der Wald, das Meer, Sonne auf der Haut, gutes Essen']];
function krFinish() {
  const d = kr.data, c = i => (d.ringe[i] || []).length, total = [1, 2, 3, 4, 5, 6].reduce((s, i) => s + c(i), 0), rules = [];
  const max = [1, 2, 3, 4, 5, 6].sort((a, b) => c(b) - c(a))[0];
  if (c(1) + c(2) >= 5) rules.push('Deine inneren Kreise sind gut gefüllt. Das ist dein Fundament: Fähigkeiten und Stärken, die dir niemand nehmen kann. Wenn du an dir zweifelst, lies genau diese Kreise noch einmal.');
  else if (c(3) + c(4) >= 4) rules.push('Du hast viele Menschen um dich. Das ist ein großer Schatz. Gleichzeitig zeigt der Kreis, dass du deinen eigenen Wert leicht über andere bestimmst. Viele Menschen mit Selbstzweifeln kennen das. Gute Nachricht: Innere Stärken kann man entdecken und üben. Starte mit einer Sache pro Tag im <a href="#ex-staerken">Selbstwert-Tagebuch</a>.');
  if (c(3) <= 1) rules.push('Vielleicht fühlst du dich gerade allein. Das ist schmerzhaft und kein Zeichen, dass mit dir etwas falsch ist. Schau, welche Kreise dich trotzdem tragen. Und wenn du magst: Wer aus Kreis 5 könnte ein Stück näher rücken?');
  if (!c(5) || !c(6)) rules.push('Äußere Halte vergessen wir oft, weil sie selbstverständlich wirken. Gerade in schweren Momenten helfen sie schnell: ein Ort, ein Geruch, ein Spaziergang.');
  if (total < 6) rules.push('Das ist ein Anfang, und er zählt. Ressourcen fallen uns oft erst nach und nach ein. Komm in ein paar Tagen zurück und ergänze.');
  const top = d.staerkste || (d.ringe[2] || d.ringe[1] || [])[0] || '';
  showFinish('kreise', {
    summary: `<div style="max-width:220px;margin:0 auto">${krSvg()}</div><p>Du hast <b>${total} Ressourcen</b> gefunden.${total ? ` Die meisten liegen in Kreis ${max + 1}, ${RINGS[max][0]}.` : ''}</p><div class="list">${[1, 2, 3, 4, 5, 6].map(i => `<div class="it" style="padding:6px 0"><span><span class="num" style="background:${RCOL[i]};color:${i < 4 ? '#fff' : '#2f5d5a'}">${i + 1}</span>${c(i) ? (d.ringe[i]).map(esc).join(' · ') : '<span class="mute">noch leer</span>'}</span></div>`).join('')}</div>`,
    rules, skUp: (v, n) => `Von ${v} auf ${n}. Du fühlst dich jetzt getragener. Der Halt war vorher schon da, du hast ihn nur sichtbar gemacht.`,
    schritt: top ? `Nutze heute bewusst eine Ressource aus deinem Kreis: <b>${esc(top)}</b>.` : 'Nutze heute bewusst eine Ressource aus deinem Kreis.',
    personal: top ? `Du bist getragen, zum Beispiel von: ${top}.` : 'Ich bin getragen, auch wenn ich es gerade nicht spüre.',
    onDone: (v, n) => persistLiving('selbst', 'kreise', addSkala(JSON.parse(JSON.stringify(kr.data)), v, n))
  });
}
const krSave = () => { $('#krSvg').innerHTML = krSvg(); autosave(() => persistLiving('selbst', 'kreise', JSON.parse(JSON.stringify(kr.data))), 600); };
V.kreise.bind = root => {
  bindMics(root); krEditor(); bindIntro(root, 'kreise'); $('#xFinGo').onclick = () => { clearTimeout(xTimer); krFinish(); };
  const pickRing = ev => { const svg = $('#krSvg svg'), r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * 340 - 170, y = (ev.clientY - r.top) / r.height * 340 - 170, d = Math.hypot(x, y); for (let i = 0; i < 7; i++) if (d <= 22 + i * 21) return i; return null; };
  $('#krSvg').addEventListener('click', ev => { const i = pickRing(ev); if (i == null) return; kr.sel = i; $('#krSvg').innerHTML = krSvg(); krEditor(); });
  root.querySelectorAll('[data-kr]').forEach(b => b.onclick = () => { kr.sel = +b.dataset.kr; $('#krSvg').innerHTML = krSvg(); krEditor(); $('#krEdit').scrollIntoView({behavior: 'smooth', block: 'center'}); });
  root.querySelectorAll('[data-krf]').forEach(i => i.oninput = () => { kr.data[i.dataset.krf] = i.value; autosave(() => persistLiving('selbst', 'kreise', JSON.parse(JSON.stringify(kr.data)))); });
};
const fmtObj = v => typeof v !== 'object' || v === null ? esc(v) : Array.isArray(v) ? v.map(x => `<span class="tag">${esc(typeof x === 'object' ? JSON.stringify(x) : x)}</span>`).join('')
  : Object.entries(v).filter(([, x]) => x !== '' && !(Array.isArray(x) && !x.length)).map(([k, x]) => `<div style="margin:.2em 0 .2em .6em"><small>${esc(RINGS[+k] ? RINGS[+k][0] : LABELS[k] || k)}</small><br>${fmtObj(x)}</div>`).join('');

/* ---------- Router & UI ---------- */
const NAV = [['heute', 'Heute'], ['journal', 'Journal'], ['kalender', 'Kalender'], ['uebungen', 'Übungen'], ['ich', 'Ich']];
const PARENT = {verlauf: 'ich', einstellungen: 'ich', astro: 'ich', sos: 'ich', muster: 'ich', ziele: 'ich', essen: 'ich', zyklus: 'ich', rituale: 'ich', checkin: 'heute', atmen: 'uebungen', jahreskreis: 'uebungen', ohr: 'uebungen', lebensbereiche: 'uebungen', kreise: 'uebungen'};
function go(r) { if (location.hash === '#' + r) render(); else location.hash = r; }
function render() {
  stopBreath(); stopListen(); clearInterval(jTimer);
  try { speechSynthesis.cancel(); } catch (e) {}
  let r = (location.hash || '#heute').slice(1);
  if (r === 'ci-morgen' || r === 'ci-abend') { S.ciMode = r.slice(3); r = 'checkin'; }
  if (r === 'impulse') r = 'astro'; if (r === 'mehr') r = 'ich';
  const root = $('#view');
  if (r.startsWith('ex-') && EX[r.slice(3)]) { root.innerHTML = wizardView(r.slice(3)); bindWizard(root); }
  else if (r.startsWith('journal')) { const mo = r.split('-')[1] || (new Date().getHours() < 12 ? 'morgen' : new Date().getHours() >= 17 ? 'abend' : 'frei'); root.innerHTML = journalView(mo); bindJournal(root, mo); }
  else if (r.startsWith('edit-')) { root.innerHTML = editView(r.slice(5)); bindEdit(root); }
  else if (r === 'astro-legung' && window.Cards) { root.innerHTML = legungView(); bindLegung(root); }
  else if (r === 'astro-energie' && window.Cards) { root.innerHTML = energieView(); bindEnergie(root); }
  else if (r.startsWith('ritual-') && RITUALS.find(x => x.id === r.slice(7))) { root.innerHTML = ritualView(r.slice(7)); bindRitual(root, r.slice(7)); }
  else { const v = V[r] || V.heute; root.innerHTML = v(); v.bind && v.bind(root); }
  if (S.forDay && !['kalender'].includes(r)) root.insertAdjacentHTML('afterbegin', `<div class="banner">Du trägst nach für <b>${fmtLong(S.forDay)}</b> <button class="x" id="fdX">abbrechen</button></div>`);
  const fx = $('#fdX'); if (fx) fx.onclick = () => { S.forDay = null; go('kalender'); };
  const act = r.startsWith('astro') ? 'ich' : ['willkommen', 'ankommen'].includes(r) ? 'heute' : r.startsWith('ex-') ? 'uebungen' : r.startsWith('journal') ? 'journal' : r.startsWith('ritual') ? 'uebungen' : PARENT[r] || r;
  $('#nav').innerHTML = NAV.map(([k, n]) => `<a href="#${k}" class="${k === act ? 'on' : ''}">${navIco[k]}${n}</a>`).join('');
  renderPlayer(); window.scrollTo(0, 0);
}
document.addEventListener('click', e => { const t = e.target.closest('[data-go]'); if (t) go(t.dataset.go); });
$('#sosBtn').onclick = () => go('sos');
window.addEventListener('hashchange', render);
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 3400); }
function celebrate(msg) {
  toast(msg);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const w = document.createElement('div'); w.className = 'leafburst';
  w.innerHTML = [...Array(14)].map(() => `<span style="left:${Math.random() * 100}%;animation-delay:${Math.random() * .5}s;background:${['var(--sage)', 'var(--sage-d)', 'var(--apri)'][Math.floor(Math.random() * 3)]}"></span>`).join('');
  document.body.appendChild(w); setTimeout(() => w.remove(), 3000);
}
$('#brand').innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="var(--sage)"><path d="M12 21c-1-7 0-12 8-16-1 8-4 13-8 16Z"/><path d="M12 21c-1-5-4-8-9-9 0 5 4 8 9 9Z" opacity=".6"/></svg>Juji`;
try { speechSynthesis.getVoices(); } catch (e) {}

load().then(() => { if (!arrivalCheck()) render(); showLock(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('sw.js').then(reg => reg.update()).catch(() => {}); } catch (e) {} }
}
