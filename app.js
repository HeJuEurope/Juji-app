/* Juji – persönliche Well-being-Web-App. Alle Daten bleiben lokal im Browser (IndexedDB). */
{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const dayStr = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const fmtDay = s => parseDay(s).toLocaleDateString('de-DE', {weekday: 'short', day: 'numeric', month: 'short'});
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- Speicher ---------- */
const S = {entries: [], set: {}};
let db = null;
function idb() {
  return new Promise(res => {
    try {
      const r = indexedDB.open('juji', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('entries', {keyPath: 'id'}); r.result.createObjectStore('kv'); };
      r.onsuccess = () => res(r.result); r.onerror = () => res(null);
    } catch (e) { res(null); }
  });
}
const tx = (store, mode, fn) => new Promise(res => {
  if (!db) return res(null);
  try { const t = db.transaction(store, mode); const r = fn(t.objectStore(store)); t.oncomplete = () => res(r && r.result); t.onerror = () => res(null); } catch (e) { res(null); }
});
async function load() {
  db = await idb();
  if (!db) return;
  const all = await new Promise(res => { try { const r = db.transaction('entries').objectStore('entries').getAll(); r.onsuccess = () => res(r.result || []); r.onerror = () => res([]); } catch (e) { res([]); } });
  S.entries = all.sort((a, b) => b.ts - a.ts);
  const set = await new Promise(res => { try { const r = db.transaction('kv').objectStore('kv').get('settings'); r.onsuccess = () => res(r.result || {}); r.onerror = () => res({}); } catch (e) { res({}); } });
  S.set = set;
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
}
async function saveEntry(type, data, extra = {}) {
  const e = {id: uid(), type, ts: Date.now(), day: dayStr(), data, ...extra};
  S.entries.unshift(e);
  await tx('entries', 'readwrite', s => s.put(e));
  return e;
}
async function delEntry(id) { S.entries = S.entries.filter(e => e.id !== id); await tx('entries', 'readwrite', s => s.delete(id)); }
async function saveSet() { await tx('kv', 'readwrite', s => s.put(S.set, 'settings')); }

/* ---------- kleine Bilder ---------- */
const sali = (mood = 4) => `<svg class="sali" viewBox="0 0 100 100" aria-hidden="true">
<ellipse cx="50" cy="94" rx="26" ry="4" fill="currentColor" opacity=".08"/>
<g class="leaf"><path d="M50 62 C48 44 34 34 22 36 C24 50 36 60 50 62Z" fill="var(--sage)"/><path d="M50 62 C52 40 66 28 80 30 C78 48 64 60 50 62Z" fill="var(--sage-d)" opacity=".85"/><path d="M50 62 V48" stroke="var(--sage-d)" stroke-width="3" stroke-linecap="round"/></g>
<path d="M28 64 H72 L67 92 H33Z" fill="var(--apri)"/><path d="M26 62 H74 V69 H26Z" rx="3" fill="#e29468"/>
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
  people: '<svg viewBox="0 0 40 40"><circle cx="13" cy="14" r="5" fill="var(--sage)"/><circle cx="27" cy="14" r="5" fill="var(--apri)"/><circle cx="20" cy="25" r="5" fill="var(--rose)"/><path d="M13 14L27 14L20 25Z" stroke="var(--mute)" stroke-width="1.5" fill="none" stroke-dasharray="2 2"/></svg>'
};
const navIco = {
  heute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 20c-1-6 0-10 6-13-1 6-3 10-6 13ZM12 20c-1-4-3-7-7-8 0 4 3 7 7 8Z"/></svg>',
  checkin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14a4 4 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/></svg>',
  uebungen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.5-7 10-7 10Z"/></svg>',
  muster: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 19h16M7 16v-4M12 16V7M17 16v-7"/></svg>',
  mehr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>'
};

/* ---------- Inhalte ---------- */
const MOODS = ['schwer', 'gedrückt', 'okay', 'gut', 'sehr gut'];
const ENERGY = ['leer', 'müde', 'mittel', 'wach', 'voller Kraft'];
const FEELINGS = ['ruhig', 'froh', 'dankbar', 'hoffnungsvoll', 'verbunden', 'traurig', 'ängstlich', 'unruhig', 'gereizt', 'wütend', 'einsam', 'überfordert', 'beschämt', 'eifersüchtig', 'leer'];
const BODY = ['entspannt', 'verspannt', 'Kopfschmerzen', 'Bauch/Verdauung', 'erschöpft', 'krank', 'Schmerzen', 'Zyklus/Periode', 'Herzklopfen', 'schwer zu atmen'];
const MOVE = ['keine', 'wenig', 'Spaziergang', 'Sport', 'Yoga/Dehnen'];
const CARE = ['genug getrunken', 'regelmäßig gegessen', 'draußen gewesen', 'Zeit für mich', 'mit jemandem geredet', 'Bildschirmpause'];
const THEMES = ['Arbeit', 'Beziehung', 'Familie', 'Alltag', 'Selbstzweifel', 'Gesundheit', 'Geld', 'Freundschaften', 'Zukunft'];
const TRAPS = [
  ['Katastrophisieren', 'Ich male mir das Schlimmste aus.'],
  ['Gedankenlesen', 'Ich glaube zu wissen, was andere denken.'],
  ['Schwarz-Weiß-Denken', 'Alles oder nichts, perfekt oder versagt.'],
  ['Personalisieren', 'Ich beziehe alles auf mich und gebe mir die Schuld.'],
  ['Muss-Sätze', '„Ich muss…“, „Ich sollte…“'],
  ['Positives abwerten', 'Was gut lief, zählt nicht.'],
  ['Verallgemeinern', '„Immer“, „nie“, „jedes Mal“.'],
  ['Gefühl = Fakt', 'Ich fühle mich wertlos, also bin ich es.'],
  ['Etikettieren', '„Ich bin so dumm / zu viel / nicht genug.“'],
  ['Hellsehen', 'Ich sage voraus, dass es schief geht.']
];
const TRIGGERS = ['keine Antwort', 'Distanz', 'Kritik', 'Streit', 'Eifersucht', 'nicht gesehen werden', 'zu viel Nähe', 'Pläne abgesagt', 'Vergleich mit anderen'];
const IMPULSES = ['festhalten/klammern', 'viele Nachrichten', 'Rückzug', 'Mauern/Schweigen', 'Vorwürfe', 'kontrollieren', 'mich anpassen', 'gefallen wollen', 'Flucht/Schluss machen wollen', 'betäuben (Handy, Essen, …)'];
const NEEDS = ['Sicherheit', 'Nähe', 'Verlässlichkeit', 'Anerkennung', 'gesehen werden', 'Freiraum', 'Respekt', 'Ruhe', 'Trost'];
const AFFIRM = [
  'Ich darf freundlich mit mir sein, gerade wenn es schwer ist.', 'Mein Wert hängt nicht von meiner Leistung ab.', 'Ich muss heute nicht alles schaffen.',
  'Ich darf Bedürfnisse haben und sie aussprechen.', 'Fehler machen mich menschlich, nicht wertlos.', 'Ich bin genug, so wie ich gerade bin.',
  'Ich darf Nähe wollen und trotzdem bei mir bleiben.', 'Meine Gefühle sind Botschaften, keine Urteile.', 'Ich spreche mit mir wie mit einer guten Freundin.',
  'Ein Gedanke ist kein Fakt.', 'Ich darf Grenzen setzen und geliebt werden.', 'Kleine Schritte zählen.', 'Ich darf mir Zeit lassen.',
  'Ich bin nicht allein mit dem, was ich fühle.', 'Ich vertraue darauf, dass ich lernen und wachsen kann.', 'Es ist mutig, sich selbst anzuschauen.',
  'Ich darf Pausen machen, ohne sie mir zu verdienen.', 'Ich bin nicht zu viel. Ich bin nicht zu wenig.', 'Heute wähle ich Sanftheit statt Strenge.',
  'Ich darf mich selbst halten, wenn niemand anderes es tut.', 'Was ich fühle, ergibt Sinn, wenn ich meine Geschichte kenne.'
];
const seedPick = (arr, salt = 0) => { const d = dayStr(); let h = salt; for (const c of d) h = (h * 31 + c.charCodeAt(0)) >>> 0; return arr[h % arr.length]; };

/* ---------- Übungen als geführte Schritte ---------- */
const EX = {
  gedanke: {type: 'gedanke', group: 'Gedanken', title: 'Gedankentagebuch', ico: 'cloud', sub: 'Gedanken prüfen (KVT)', steps: [
    {t: 'Was ist passiert?', p: 'Beschreibe kurz und sachlich die Situation, wie eine Kamera sie sehen würde.', f: [{k: 'situation', kind: 'text', ph: 'z. B. Er hat seit Stunden nicht geantwortet.'}]},
    {t: 'Was fühlst du?', p: 'Wähle deine Gefühle und wie stark sie sind.', f: [{k: 'gefuehle', kind: 'chips', opts: FEELINGS}, {k: 'staerke', kind: 'range', label: 'Stärke', min: 0, max: 100, def: 50, unit: '%'}]},
    {t: 'Welcher Gedanke war da?', p: 'Der erste, automatische Gedanke. Oft ein Satz über dich, andere oder die Zukunft.', f: [{k: 'gedanke', kind: 'text', ph: 'z. B. Ich bin ihm nicht wichtig.'}, {k: 'glaube', kind: 'range', label: 'Wie sehr glaubst du ihn?', min: 0, max: 100, def: 70, unit: '%'}]},
    {t: 'Gibt es eine Denkfalle?', p: 'Unser Kopf nimmt Abkürzungen. Erkennst du eine davon?', f: [{k: 'fallen', kind: 'traps'}]},
    {t: 'Prüfen', p: 'Was spricht dafür, was dagegen? Und was würdest du einer guten Freundin sagen?', f: [{k: 'dafuer', kind: 'text', label: 'Was spricht dafür?'}, {k: 'dagegen', kind: 'text', label: 'Was spricht dagegen?'}, {k: 'freundin', kind: 'text', label: 'Was würde ich einer Freundin sagen?'}]},
    {t: 'Ein ausgewogener Blick', p: 'Formuliere einen Gedanken, der wahr und freundlich ist.', f: [{k: 'neu', kind: 'text', ph: 'z. B. Er ist vielleicht beschäftigt. Mein Wert hängt nicht an einer Nachricht.'}, {k: 'danach', kind: 'range', label: 'Wie stark ist das Gefühl jetzt?', min: 0, max: 100, def: 40, unit: '%'}, {k: 'themen', kind: 'chips', label: 'Lebensbereich', opts: THEMES}]}
  ], done: 'Gut gemacht. Du hast einem Gedanken zugehört, statt ihm einfach zu folgen.'},
  pause: {type: 'selbst', group: 'Selbstmitgefühl', title: 'Selbstmitgefühls-Pause', ico: 'heart', sub: '3 Minuten für dich (nach Kristin Neff)', steps: [
    {t: 'Achtsamkeit', p: 'Leg, wenn du magst, eine Hand aufs Herz. Sag innerlich: „Das ist gerade ein schwerer Moment.“ Was tut gerade weh?', f: [{k: 'schmerz', kind: 'text'}]},
    {t: 'Gemeinsames Menschsein', p: 'Sag dir: „Leid gehört zum Leben. Viele Menschen fühlen genau so.“ Wer könnte das auch kennen?', f: [{k: 'menschsein', kind: 'text', ph: 'z. B. Viele Menschen haben Angst, nicht genug zu sein.'}]},
    {t: 'Freundlichkeit', p: 'Was brauchst du jetzt? Wähle einen Satz, der dir guttut, oder schreib deinen eigenen.', f: [{k: 'satz', kind: 'chips', opts: ['Möge ich freundlich zu mir sein.', 'Möge ich mir geben, was ich brauche.', 'Ich darf mich so fühlen.', 'Ich bin für mich da.', 'Möge ich mir vergeben.']}, {k: 'eigen', kind: 'line', label: 'Mein eigener Satz'}]}
  ], done: 'Danke, dass du dir diesen Moment geschenkt hast.'},
  staerken: {type: 'selbst', group: 'Selbstwert', title: 'Selbstwert-Tagebuch', ico: 'star2', sub: 'Was heute gut war, auch das Kleine', steps: [
    {t: 'Drei Dinge', p: 'Was hast du heute gut gemacht? Auch Kleinigkeiten zählen: aufgestanden, Grenze gesetzt, durchgeatmet.', f: [{k: 'gut1', kind: 'line', label: '1.'}, {k: 'gut2', kind: 'line', label: '2.'}, {k: 'gut3', kind: 'line', label: '3.'}]},
    {t: 'Eine Stärke', p: 'Welche Eigenschaft von dir zeigt sich darin?', f: [{k: 'staerke', kind: 'chips', opts: ['mutig', 'fürsorglich', 'ehrlich', 'geduldig', 'kreativ', 'ausdauernd', 'humorvoll', 'klug', 'loyal', 'achtsam', 'stark', 'warmherzig']}, {k: 'warum', kind: 'line', label: 'Woran sieht man das?'}]},
    {t: 'Dankbarkeit', p: 'Wofür bist du heute dankbar, an dir oder in deinem Leben?', f: [{k: 'dank', kind: 'text'}]}
  ], done: 'Das alles bist du. Schön, dass du es gesehen hast.'},
  brief: {type: 'selbst', group: 'Selbstmitgefühl', title: 'Mitfühlender Brief', ico: 'heart', sub: 'Schreib dir wie eine liebevolle Freundin', steps: [
    {t: 'Was belastet dich?', p: 'Wofür kritisierst du dich gerade, oder was an dir fällt dir schwer anzunehmen?', f: [{k: 'thema', kind: 'text'}]},
    {t: 'Die liebevolle Freundin', p: 'Stell dir eine Person vor, die dich bedingungslos annimmt, weise, warm und geduldig. Sie kennt deine Geschichte. Was würde sie dir schreiben?', f: [{k: 'brief', kind: 'text', ph: 'Liebe Juji, …', big: true}]},
    {t: 'Nachklingen', p: 'Lies den Brief langsam noch einmal. Welcher Satz berührt dich am meisten?', f: [{k: 'kern', kind: 'line'}]}
  ], done: 'Dein Brief ist gespeichert. Lies ihn, wenn die strenge Stimme laut wird.'},
  kritiker: {type: 'selbst', group: 'Innere Anteile', title: 'Kritikerin & innere Freundin', ico: 'people', sub: 'Mit inneren Stimmen arbeiten (Schematherapie)', steps: [
    {t: 'Die kritische Stimme', p: 'Was sagt sie genau? Schreib es wörtlich auf.', f: [{k: 'kritik', kind: 'text', ph: 'z. B. Du bist zu empfindlich. Kein Wunder, dass er Abstand braucht.'}]},
    {t: 'Woher kennst du sie?', p: 'Klingt die Stimme nach jemandem aus deiner Geschichte? Was wollte sie dich früher vielleicht schützen lassen?', f: [{k: 'herkunft', kind: 'text'}, {k: 'schutz', kind: 'line', label: 'Wovor will sie mich schützen?'}]},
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
    {t: 'Familienregeln', p: 'Welche Sätze oder unausgesprochenen Regeln gab es in deiner Familie über Liebe, Leistung, Streit oder Gefühle?', f: [{k: 'regeln', kind: 'text', ph: 'z. B. Man zeigt keine Schwäche. Liebe muss man sich verdienen.'}]},
    {t: 'Wer noch?', p: 'Wer in deiner Familie (Eltern, Großeltern) hat ähnlich gefühlt oder reagiert wie du heute?', f: [{k: 'wer', kind: 'text'}]},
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
  ], done: 'Danke an deinen Körper, der dich jeden Tag trägt.'}
};

/* ---------- Ansichten ---------- */
const V = {};
let wiz = null;
function chipHTML(k, opts, sel = [], single = false) { return `<div class="chips" data-k="${k}" ${single ? 'data-single' : ''}>${opts.map(o => `<button type="button" class="chip ${sel.includes(o) ? 'on' : ''}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>`; }
function bindChips(root) {
  root.querySelectorAll('.chips').forEach(c => c.addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b) return;
    if (c.hasAttribute('data-single')) c.querySelectorAll('.chip').forEach(x => x !== b && x.classList.remove('on'));
    b.classList.toggle('on');
  }));
}
const chipsVal = (root, k) => [...root.querySelectorAll(`.chips[data-k="${k}"] .chip.on`)].map(b => b.dataset.v);

V.heute = () => {
  const h = new Date().getHours();
  const gruss = h < 11 ? 'Guten Morgen' : h < 17 ? 'Schön, dass du da bist' : h < 22 ? 'Guten Abend' : 'Hallo, Nachteule';
  const name = S.set.name ? ', ' + esc(S.set.name) : '';
  const today = S.entries.filter(e => e.day === dayStr());
  const ci = today.find(e => e.type === 'checkin');
  const week = S.entries.filter(e => Date.now() - e.ts < 7 * 864e5 && e.type !== 'ki').length;
  return `<div class="hello">${sali(ci ? ci.data.mood : 4)}<div><h1>${gruss}${name}</h1><p class="mute">${new Date().toLocaleDateString('de-DE', {weekday: 'long', day: 'numeric', month: 'long'})}</p></div></div>
  <div class="card tint"><small>Satz für heute</small><h2 style="margin:.2em 0 0">${esc(seedPick(AFFIRM))}</h2></div>
  <div class="grid">
    <button class="tile big" data-go="checkin">${I.sun}<b>${ci ? 'Noch ein Check-in' : 'Wie geht es dir heute?'}</b><span>${ci ? 'Heute schon eingecheckt: ' + MOODS[ci.data.mood - 1] + '. Gefühle dürfen sich ändern.' : 'Stimmung, Energie und Körper in einer Minute'}</span></button>
    <button class="tile" data-go="ex-pause">${I.heart}<b>Selbstmitgefühl</b><span>3-Minuten-Pause</span></button>
    <button class="tile" data-go="ex-staerken">${I.star2}<b>Selbstwert</b><span>Was heute gut war</span></button>
    <button class="tile" data-go="ex-gedanke">${I.cloud}<b>Gedanken</b><span>Ein Gedanke ist kein Fakt</span></button>
    <button class="tile" data-go="ex-bindung">${I.link}<b>Beziehung</b><span>Muster verstehen</span></button>
    <button class="tile" data-go="atmen">${I.wind}<b>Atmen</b><span>Ruhig werden</span></button>
    <button class="tile" data-go="impulse">${I.star}<b>Sterne & Zahlen</b><span>Dein Tagesimpuls</span></button>
  </div>
  <p class="mute" style="text-align:center;margin-top:18px">${week ? `Diese Woche hast du dir ${week}× Zeit für dich genommen.` : 'Kein Druck. Komm, wann immer es dir guttut.'}</p>`;
};

V.checkin = () => `<h1>Check-in</h1><p class="mute">Ohne richtig oder falsch. Nur ein ehrlicher Blick.</p>
<div class="card"><h3>Stimmung</h3><div class="faces" data-k="mood">${MOODS.map((m, i) => `<button type="button" class="face" data-v="${i + 1}">${face(i + 1)}${m}</button>`).join('')}</div></div>
<div class="card"><h3>Energie</h3><div class="faces" data-k="energy">${ENERGY.map((m, i) => `<button type="button" class="face" data-v="${i + 1}">${face(i + 1)}${m}</button>`).join('')}</div>
<label class="f">Anspannung / Stress: <span id="stressV">3</span> von 10</label><input type="range" id="stress" min="0" max="10" value="3"></div>
<div class="card"><h3>Gefühle</h3>${chipHTML('feel', FEELINGS)}</div>
<div class="card"><h3>Körper & Gesundheit</h3>
<label class="f">Schlaf: <span id="sleepV">7</span> Stunden</label><input type="range" id="sleep" min="0" max="12" step="0.5" value="7">
<label class="f">Schlafqualität</label>${chipHTML('sleepq', ['schlecht', 'unruhig', 'okay', 'gut', 'erholsam'], [], true)}
<label class="f">Körpergefühl</label>${chipHTML('body', BODY)}
<label class="f">Bewegung</label>${chipHTML('move', MOVE, [], true)}
<label class="f">Selbstfürsorge</label>${chipHTML('care', CARE)}</div>
<div class="card"><h3>Was beschäftigt dich?</h3>${chipHTML('themes', THEMES)}<label class="f" for="note">Ein Satz zu heute</label><textarea id="note" placeholder="Was war schön, was war schwer?"></textarea></div>
<button class="btn full" id="saveCI">Speichern</button>`;
V.checkin.bind = root => {
  bindChips(root);
  root.querySelectorAll('.faces').forEach(f => f.addEventListener('click', e => { const b = e.target.closest('.face'); if (!b) return; f.querySelectorAll('.face').forEach(x => x.classList.toggle('on', x === b)); }));
  const sync = (id) => { const i = $('#' + id); i.addEventListener('input', () => $('#' + id + 'V').textContent = i.value); };
  sync('stress'); sync('sleep');
  $('#saveCI').onclick = async () => {
    const pick = k => { const b = root.querySelector(`.faces[data-k="${k}"] .face.on`); return b ? +b.dataset.v : null; };
    const mood = pick('mood'), energy = pick('energy');
    if (!mood || !energy) return toast('Wähle noch Stimmung und Energie.');
    await saveEntry('checkin', {mood, energy, stress: +$('#stress').value, sleep: +$('#sleep').value, sleepq: chipsVal(root, 'sleepq')[0] || '', feel: chipsVal(root, 'feel'), body: chipsVal(root, 'body'), move: chipsVal(root, 'move')[0] || '', care: chipsVal(root, 'care'), themes: chipsVal(root, 'themes'), note: $('#note').value.trim()});
    celebrate(mood <= 2 ? 'Danke für deine Ehrlichkeit. Magst du dir eine kleine Übung gönnen?' : 'Gespeichert. Schön, dass du hingeschaut hast.');
    go(mood <= 2 ? 'uebungen' : 'heute');
  };
};

V.uebungen = () => {
  const groups = {};
  Object.entries(EX).forEach(([k, x]) => (groups[x.group] = groups[x.group] || []).push([k, x]));
  const order = ['Selbstmitgefühl', 'Selbstwert', 'Innere Anteile', 'Gedanken', 'Beziehung', 'Systemisch', 'Achtsamkeit'];
  return `<h1>Übungen</h1><p class="mute">Selbstwert und Selbstmitgefühl stehen ganz oben, weil sie das Fundament sind.</p>
  ${order.filter(g => groups[g]).map(g => `<h3 style="margin-top:18px">${g}</h3><div class="grid">${groups[g].map(([k, x]) => `<button class="tile" data-go="ex-${k}">${I[x.ico]}<b>${x.title}</b><span>${x.sub}</span></button>`).join('')}${g === 'Achtsamkeit' ? `<button class="tile" data-go="atmen">${I.wind}<b>Atemkreis</b><span>Ein 4, aus 6</span></button>` : ''}</div>`).join('')}`;
};

function wizardView(key) {
  const x = EX[key]; if (!x) return V.heute();
  wiz = {key, i: 0, data: {}};
  return `<p><a href="#uebungen" class="mute">← Übungen</a></p><h1>${x.title}</h1><p class="mute">${x.sub}</p>
  <div class="meter" style="margin:10px 0 16px"><i id="wizBar" style="width:0"></i></div>
  ${x.steps.map((s, i) => `<div class="step card" data-i="${i}"><small>Schritt ${i + 1} von ${x.steps.length}</small><h2>${s.t}</h2><p>${s.p}</p>${s.f.map(f => fieldHTML(f)).join('')}</div>`).join('')}
  <div class="row" style="justify-content:space-between"><button class="btn ghost" id="wBack">Zurück</button><button class="btn" id="wNext">Weiter</button></div>`;
}
function fieldHTML(f) {
  const lab = f.label ? `<label class="f">${f.label}${f.kind === 'range' ? `: <span data-rv="${f.k}">${f.def}</span>${f.unit || ''}` : ''}</label>` : '';
  if (f.kind === 'text') return lab + `<textarea data-f="${f.k}" placeholder="${esc(f.ph || '')}" ${f.big ? 'style="min-height:200px"' : ''}></textarea>`;
  if (f.kind === 'line') return lab + `<input type="text" data-f="${f.k}" placeholder="${esc(f.ph || '')}">`;
  if (f.kind === 'range') return lab + `<input type="range" data-f="${f.k}" min="${f.min}" max="${f.max}" value="${f.def}">`;
  if (f.kind === 'chips') return lab + chipHTML(f.k, f.opts);
  if (f.kind === 'traps') return `<div class="list">${TRAPS.map(([n, d]) => `<div class="it"><div class="chips" data-k="${f.k}" style="display:inline-flex"><button type="button" class="chip" data-v="${esc(n)}">${n}</button></div><div class="mute" style="font-size:14px;margin-top:4px">${d}</div></div>`).join('')}</div>`;
  return '';
}
function bindWizard(root) {
  const x = EX[wiz.key];
  bindChips(root);
  root.querySelectorAll('input[type=range][data-f]').forEach(r => r.addEventListener('input', () => { const s = root.querySelector(`[data-rv="${r.dataset.f}"]`); if (s) s.textContent = r.value; }));
  const show = () => {
    root.querySelectorAll('.step').forEach(s => s.classList.toggle('on', +s.dataset.i === wiz.i));
    $('#wizBar').style.width = ((wiz.i + 1) / x.steps.length * 100) + '%';
    $('#wBack').style.visibility = wiz.i ? 'visible' : 'hidden';
    $('#wNext').textContent = wiz.i === x.steps.length - 1 ? 'Speichern' : 'Weiter';
    window.scrollTo({top: 0, behavior: 'smooth'});
  };
  $('#wBack').onclick = () => { wiz.i--; show(); };
  $('#wNext').onclick = async () => {
    if (wiz.i < x.steps.length - 1) { wiz.i++; return show(); }
    const data = {};
    x.steps.forEach(s => s.f.forEach(f => {
      if (f.kind === 'chips' || f.kind === 'traps') { const v = [...new Set(chipsVal(root, f.k))]; if (v.length) data[f.k] = v; }
      else { const el = root.querySelector(`[data-f="${f.k}"]`); const v = el && el.value.trim(); if (v) data[f.k] = f.kind === 'range' ? +v : v; }
    }));
    await saveEntry(x.type, data, {ex: wiz.key});
    celebrate(x.done); go('heute');
  };
  show();
}

V.atmen = () => `<p><a href="#uebungen" class="mute">← Übungen</a></p><h1>Atemkreis</h1><p class="mute">Ein durch die Nase, während der Kreis wächst. Länger aus, während er kleiner wird. Das beruhigt das Nervensystem.</p>
<div class="breath"><div class="ring" id="ring"></div><b id="bTxt">Bereit?</b></div>
<div class="row" style="justify-content:center"><select id="bLen" style="width:auto"><option value="3">3 Minuten</option><option value="1">1 Minute</option><option value="5">5 Minuten</option></select><button class="btn" id="bStart">Start</button></div>
<p class="mute" id="bLeft" style="text-align:center"></p>`;
let breathTimer = null;
V.atmen.bind = () => {
  $('#bStart').onclick = () => {
    if (breathTimer) { stopBreath(); return; }
    const total = +$('#bLen').value * 60; let t = 0;
    $('#bStart').textContent = 'Stopp';
    const ring = $('#ring'), txt = $('#bTxt');
    const cycle = () => { ring.style.transition = 'transform 4s ease-in-out'; ring.style.transform = 'scale(1)'; txt.textContent = 'Einatmen'; breathTimer.out = setTimeout(() => { ring.style.transition = 'transform 6s ease-in-out'; ring.style.transform = 'scale(.55)'; txt.textContent = 'Ausatmen'; }, 4000); };
    breathTimer = {iv: setInterval(() => { t++; const left = total - t; $('#bLeft').textContent = `noch ${Math.floor(left / 60)}:${pad(left % 60)}`; if (t % 10 === 0 && left > 0) cycle(); if (left <= 0) { stopBreath(); saveEntry('achtsam', {minuten: total / 60}, {ex: 'atmen'}); celebrate('Wunderbar. Spür kurz nach, wie es dir jetzt geht.'); } }, 1000)};
    cycle();
  };
};
function stopBreath() { if (!breathTimer) return; clearInterval(breathTimer.iv); clearTimeout(breathTimer.out); breathTimer = null; const b = $('#bStart'); if (b) b.textContent = 'Start'; const r = $('#ring'); if (r) { r.style.transform = 'scale(.55)'; $('#bTxt').textContent = 'Bereit?'; } }

/* ---------- Muster ---------- */
function stats(days = 30) {
  const since = Date.now() - days * 864e5;
  const es = S.entries.filter(e => e.ts >= since);
  const ci = es.filter(e => e.type === 'checkin');
  const count = arr => { const m = {}; arr.flat().forEach(v => v && (m[v] = (m[v] || 0) + 1)); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const avg = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : null;
  const good = ci.filter(e => e.data.sleep >= 7), bad = ci.filter(e => e.data.sleep < 7);
  const moveY = ci.filter(e => e.data.move && e.data.move !== 'keine'), moveN = ci.filter(e => e.data.move === 'keine');
  return {es, ci,
    mood: avg(ci.map(e => e.data.mood)), energy: avg(ci.map(e => e.data.energy)), stress: avg(ci.map(e => e.data.stress)),
    feel: count(ci.map(e => e.data.feel || []).concat(es.filter(e => e.data.gefuehle).map(e => e.data.gefuehle))),
    themes: count(ci.map(e => e.data.themes || []).concat(es.filter(e => e.data.themen).map(e => e.data.themen))),
    traps: count(es.filter(e => e.data.fallen).map(e => e.data.fallen)),
    triggers: count(es.filter(e => e.data.ausloeser).map(e => e.data.ausloeser)),
    impulses: count(es.filter(e => e.data.impuls).map(e => e.data.impuls)),
    needs: count(es.filter(e => e.data.beduerfnis).map(e => e.data.beduerfnis)),
    body: count(ci.map(e => e.data.body || [])),
    sleepGood: avg(good.map(e => e.data.mood)), sleepBad: avg(bad.map(e => e.data.mood)),
    moveY: avg(moveY.map(e => e.data.mood)), moveN: avg(moveN.map(e => e.data.mood))};
}
const top = (arr, n = 4) => arr.slice(0, n).map(([k, v]) => `<span class="tag">${esc(k)} · ${v}</span>`).join('') || '<span class="mute">noch keine Daten</span>';
V.muster = () => {
  const st = stats(30);
  const days = [...Array(14)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return dayStr(d); });
  const byDay = d => { const c = st.ci.filter(e => e.day === d); return c.length ? {m: c.reduce((s, e) => s + e.data.mood, 0) / c.length, e: c.reduce((s, e) => s + e.data.energy, 0) / c.length} : null; };
  const bars = days.map(d => { const v = byDay(d); return v ? `<div style="height:${v.m * 20}%" title="${fmtDay(d)}: Stimmung ${v.m.toFixed(1)}"></div><div class="e" style="height:${v.e * 20}%" title="Energie ${v.e.toFixed(1)}"></div>` : '<div class="none"></div><div class="none"></div>'; }).join('<span style="width:6px"></span>');
  const hints = [];
  if (st.sleepGood && st.sleepBad && Math.abs(st.sleepGood - st.sleepBad) >= .5) hints.push(`Nach 7 oder mehr Stunden Schlaf ist deine Stimmung im Schnitt ${st.sleepGood > st.sleepBad ? 'besser' : 'schlechter'} (${st.sleepGood.toFixed(1)} statt ${st.sleepBad.toFixed(1)}).`);
  if (st.moveY && st.moveN && Math.abs(st.moveY - st.moveN) >= .5) hints.push(`An Tagen mit Bewegung liegt deine Stimmung bei ${st.moveY.toFixed(1)}, ohne bei ${st.moveN.toFixed(1)}.`);
  if (st.traps[0]) hints.push(`Deine häufigste Denkfalle ist „${esc(st.traps[0][0])}“. Gut, sie zu kennen: Dann fällt sie dir schneller auf.`);
  if (st.impulses[0]) hints.push(`In Beziehungsmomenten taucht oft der Impuls „${esc(st.impulses[0][0])}“ auf, meist mit dem Bedürfnis nach ${esc(st.needs[0] ? st.needs[0][0] : '…')}.`);
  const lastAI = S.entries.find(e => e.type === 'ki');
  return `<h1>Muster</h1><p class="mute">Die letzten 30 Tage. ${st.ci.length} Check-ins, ${st.es.length} Einträge insgesamt.</p>
  <div class="card"><h3>Stimmung & Energie, 14 Tage</h3><div class="bars">${bars}</div>
  <div class="legend"><span><i style="background:var(--sage)"></i>Stimmung</span><span><i style="background:var(--apri)"></i>Energie</span></div>
  <div class="row mute" style="font-size:13px;justify-content:space-between"><span>${fmtDay(days[0])}</span><span>heute</span></div></div>
  <div class="grid">
    <div class="card"><small>Ø Stimmung</small><h2>${st.mood ? st.mood.toFixed(1) : '–'}<small> / 5</small></h2></div>
    <div class="card"><small>Ø Stress</small><h2>${st.stress != null ? st.stress.toFixed(1) : '–'}<small> / 10</small></h2></div>
  </div>
  <div class="card"><h3>Was dir auffallen könnte</h3>${hints.length ? hints.map(h => `<p>🌿 ${h}</p>`).join('') : '<p class="mute">Nach ein paar Einträgen zeigen sich hier erste Zusammenhänge.</p>'}</div>
  <div class="card"><h3>Häufig</h3>
  <label class="f">Gefühle</label>${top(st.feel)}<label class="f">Themen</label>${top(st.themes)}<label class="f">Körper</label>${top(st.body)}
  <label class="f">Denkfallen</label>${top(st.traps)}<label class="f">Auslöser in Beziehungen</label>${top(st.triggers)}<label class="f">Meine Impulse</label>${top(st.impulses)}<label class="f">Bedürfnisse darunter</label>${top(st.needs)}</div>
  <div class="card tint"><h3>KI-Auswertung</h3><p>Die KI liest deine Einträge der letzten 30 Tage, benennt Muster behutsam und schlägt passende Methoden vor.</p>
  ${S.set.apiKey ? '<button class="btn full" id="aiGo">Jetzt auswerten</button>' : '<p class="note">Dafür brauchst du einen eigenen Zugangsschlüssel. Unter <a href="#einstellungen">Mehr → Einstellungen</a> steht, wie das geht.</p>'}
  <div id="aiOut" class="ai"></div></div>
  ${lastAI ? `<div class="card"><small>Letzte Auswertung, ${fmtDay(lastAI.day)}</small><div class="ai">${md(lastAI.data.text)}</div></div>` : ''}`;
};
V.muster.bind = () => { const b = $('#aiGo'); if (b) b.onclick = runAI; };

/* ---------- KI ---------- */
const SYSTEM = `Du bist eine warme, fachlich fundierte Begleiterin in einer persönlichen Selbstreflexions-App. Du schreibst auf Deutsch, in einfacher, herzlicher Sprache und duzt die Person.
Fachlicher Hintergrund: Kognitive Verhaltenstherapie (Denkfallen, Gedankenprüfung), Compassion Focused Therapy und Selbstmitgefühl nach Kristin Neff, Schematherapie (Modi wie innere Kritikerin, verletztes Kind, gesunde Erwachsene), Bindungstheorie (ängstliche und vermeidende Muster, Protest- und Rückzugsverhalten), systemische Ansätze (zirkuläre Fragen, Kreisläufe in Beziehungen, Inneres Team, Familienregeln), Achtsamkeit und ACT.
Hauptfokus der Person: Selbstwert und Selbstmitgefühl stärken, Beziehungs- und Bindungsmuster verstehen, Stress und Selbstzweifel.
Regeln:
- Du stellst keine Diagnosen. Formuliere Muster als vorsichtige Hypothesen ("Mir fällt auf…", "Es könnte sein, dass…") und belege sie mit konkreten Beobachtungen aus den Einträgen (Datum oder Situation).
- Würdige zuerst, was die Person schon gut macht.
- Schlage 2 bis 3 konkrete, kleine Übungen oder Methoden vor, die zu den Mustern passen, mit einer kurzen Anleitung.
- Füge am Ende einen kurzen, klar als spielerisch gekennzeichneten Abschnitt "Impuls aus Sternen & Ritualen" hinzu (z. B. ein kleines Ritual passend zur Mondphase oder zum Sternzeichen, falls bekannt). Kein Heilsversprechen.
- Wenn die Einträge auf Suizidgedanken, Selbstverletzung oder akute Gefahr hindeuten, beginne mit einem liebevollen, klaren Hinweis auf Hilfe: Telefonseelsorge 0800 111 0 111 oder 0800 111 0 222 (kostenlos, rund um die Uhr), Notruf 112.
- Ersetze keine Therapie und sag das nicht in jeder Antwort, nur wenn es wirklich passt.
Format: kurze Abschnitte mit Überschriften (###), Aufzählungen mit "- ", wichtige Wörter **fett**. Insgesamt höchstens etwa 450 Wörter.`;
function compact(e) {
  const d = {...e.data};
  for (const k in d) if (typeof d[k] === 'string' && d[k].length > 700) d[k] = d[k].slice(0, 700) + '…';
  return {datum: e.day, art: e.ex ? EX[e.ex]?.title || e.ex : e.type, ...d};
}
async function runAI() {
  const out = $('#aiOut'), btn = $('#aiGo');
  const es = S.entries.filter(e => e.type !== 'ki' && Date.now() - e.ts < 30 * 864e5).reverse();
  if (es.length < 3) { out.innerHTML = '<p class="note">Für eine sinnvolle Auswertung brauche ich mindestens 3 Einträge.</p>'; return; }
  btn.disabled = true; out.innerHTML = '<p class="mute">Sali liest deine Einträge… das kann eine Minute dauern.</p>';
  const astro = S.set.birth ? `Sternzeichen: ${zodiac(S.set.birth).n}, Lebenszahl: ${lifeNum(S.set.birth)}, heutige Mondphase: ${moon().name}.` : '';
  const user = `Hier sind meine Einträge der letzten 30 Tage als JSON. Stimmung und Energie gehen von 1 (schwer) bis 5 (sehr gut), Stress von 0 bis 10. ${astro}\n\n${JSON.stringify(es.map(compact))}\n\nBitte werte sie aus und hilf mir, Muster zu erkennen und Wege heraus zu finden.`;
  const body = {model: 'claude-opus-5-5', max_tokens: 16000, output_config: {effort: 'medium'}, system: SYSTEM, messages: [{role: 'user', content: user}]};
  const call = async (withFallback) => fetch('https://api.anthropic.com/v1/messages', {method: 'POST', headers: {
    'content-type': 'application/json', 'x-api-key': S.set.apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true',
    ...(withFallback ? {'anthropic-beta': 'server-side-fallback-2026-07-01'} : {})}, body: JSON.stringify(withFallback ? {...body, fallbacks: 'default'} : body)});
  try {
    let r = await call(true);
    if (r.status === 400) r = await call(false);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(r.status === 401 ? 'Der Schlüssel wird nicht akzeptiert. Bitte prüfe ihn in den Einstellungen.' : r.status === 429 ? 'Gerade zu viele Anfragen. Versuch es in ein paar Minuten noch mal.' : (j.error && j.error.message) || 'Fehler ' + r.status);
    if (j.stop_reason === 'refusal') throw new Error('Die KI hat diese Auswertung abgelehnt. Versuch es später noch einmal.');
    const text = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
    if (!text) throw new Error('Leere Antwort erhalten.');
    await saveEntry('ki', {text});
    out.innerHTML = md(text); celebrate('Deine Auswertung ist da.');
  } catch (e) {
    out.innerHTML = `<p class="note">Das hat nicht geklappt: ${esc(e.message === 'Failed to fetch' ? 'Keine Verbindung zur KI. Bist du online? (In der Vorschau-Ansicht ist die KI gesperrt, in der installierten App funktioniert sie.)' : e.message)}</p>`;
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
const SIGNS = [['Steinbock', 1, 19, 'Erde', 'Struktur und Ausdauer'], ['Wassermann', 2, 18, 'Luft', 'Freiheit und Originalität'], ['Fische', 3, 20, 'Wasser', 'Mitgefühl und Intuition'], ['Widder', 4, 19, 'Feuer', 'Mut und Aufbruch'], ['Stier', 5, 20, 'Erde', 'Sinnlichkeit und Beständigkeit'], ['Zwillinge', 6, 20, 'Luft', 'Neugier und Austausch'], ['Krebs', 7, 22, 'Wasser', 'Fürsorge und Geborgenheit'], ['Löwe', 8, 22, 'Feuer', 'Herz und Ausstrahlung'], ['Jungfrau', 9, 22, 'Erde', 'Achtsamkeit und Klarheit'], ['Waage', 10, 22, 'Luft', 'Harmonie und Verbindung'], ['Skorpion', 11, 21, 'Wasser', 'Tiefe und Verwandlung'], ['Schütze', 12, 21, 'Feuer', 'Sinn und Weite'], ['Steinbock', 12, 31, 'Erde', 'Struktur und Ausdauer']];
function zodiac(b) { const [, m, d] = b.split('-').map(Number); const s = SIGNS.find(([, mm, dd]) => m < mm || (m === mm && d <= dd)) || SIGNS[0]; return {n: s[0], el: s[3], q: s[4]}; }
const reduce = n => { while (n > 9 && ![11, 22, 33].includes(n)) n = String(n).split('').reduce((s, c) => s + +c, 0); return n; };
const digits = s => s.replace(/\D/g, '').split('').reduce((a, c) => a + +c, 0);
const lifeNum = b => reduce(digits(b));
const NUMS = {1: 'Neubeginn, Eigenständigkeit', 2: 'Verbindung, Feingefühl', 3: 'Ausdruck, Leichtigkeit', 4: 'Stabilität, Ordnung', 5: 'Wandel, Freiheit', 6: 'Liebe, Fürsorge', 7: 'Innenschau, Weisheit', 8: 'Kraft, Selbstwert', 9: 'Abschluss, Mitgefühl', 11: 'Intuition, Inspiration', 22: 'Große Visionen erden', 33: 'Heilende Liebe'};
const DAYNUM = {1: 'Setz heute einen kleinen Anfang nur für dich.', 2: 'Ein guter Tag für ein ehrliches, sanftes Gespräch.', 3: 'Lass etwas Leichtes und Kreatives zu.', 4: 'Ordne eine Kleinigkeit, das schenkt Halt.', 5: 'Probier etwas Neues, auch im Kleinen.', 6: 'Kümmere dich heute um dich so wie um andere.', 7: 'Gönn dir Stille und Innenschau.', 8: 'Steh für deinen Wert ein, freundlich und klar.', 9: 'Lass etwas los, das dir nicht mehr dient.', 11: 'Hör auf deine Intuition.', 22: 'Ein kleiner Schritt zu einem großen Traum.'};
function moon(d = new Date()) {
  const syn = 29.530588853, ref = Date.UTC(2000, 0, 6, 18, 14);
  const age = (((d - ref) / 864e5) % syn + syn) % syn;
  const ph = [['Neumond', 'Setz eine Intention. Schreib einen Wunsch für dich auf einen Zettel.', 1.85], ['zunehmende Sichel', 'Nähre deine Intention mit einem kleinen Schritt.', 5.5], ['erstes Viertel', 'Bleib dran, auch wenn Zweifel kommen.', 9.2], ['zunehmender Mond', 'Sammle Kraft, sei geduldig mit dir.', 12.9], ['Vollmond', 'Loslass-Ritual: Schreib auf, was du loslassen willst, und zerreiß den Zettel.', 16.6], ['abnehmender Mond', 'Danke dir für das, was du geschafft hast.', 20.3], ['letztes Viertel', 'Räum auf, außen wie innen.', 24], ['abnehmende Sichel', 'Ruh dich aus. Rückzug ist erlaubt.', 27.7], ['Neumond', 'Setz eine Intention. Schreib einen Wunsch für dich auf einen Zettel.', 30]];
  const p = ph.find(x => age < x[2]);
  return {name: p[0], ritual: p[1], age, lit: Math.round((1 - Math.cos(age / syn * 2 * Math.PI)) / 2 * 100)};
}
function moonSVG(age) { const f = age / 29.53; const x = Math.cos(f * 2 * Math.PI) * 30; const wax = f < .5;
  return `<svg viewBox="0 0 80 80" width="72" height="72" aria-hidden="true"><circle cx="40" cy="40" r="30" fill="var(--soft)"/><path d="M40 10 A30 30 0 0 ${wax ? 1 : 0} 40 70 A${Math.abs(x)} 30 0 0 ${(wax ? x > 0 : x < 0) ? 0 : 1} 40 10Z" fill="#e8d9a8"/></svg>`; }
V.impulse = () => {
  const m = moon(); const dn = reduce(digits(dayStr()) + (S.set.birth ? digits(S.set.birth.slice(5)) : 0));
  const card = seedPick(AFFIRM, 7);
  return `<h1>Sterne & Zahlen</h1><p class="note">Ein spielerischer Bereich zum Nachspüren und Inspirieren. Keine Wissenschaft und keine Vorhersage, sondern Einladungen.</p>
  <div class="card"><div class="row">${moonSVG(m.age)}<div><small>Mond heute</small><h2 style="margin:0">${m.name}</h2><small>${m.lit} % beleuchtet</small></div></div><p><b>Kleines Ritual:</b> ${m.ritual}</p></div>
  <div class="card"><small>${S.set.birth ? 'Deine persönliche Tageszahl' : 'Tageszahl'}</small><h2>${dn}</h2><p>${DAYNUM[dn] || ''}</p></div>
  ${S.set.birth ? (() => { const z = zodiac(S.set.birth), l = lifeNum(S.set.birth); return `<div class="card"><small>Sternzeichen</small><h2>${z.n}</h2><p>Element ${z.el}. Deine Qualität: ${z.q}. Wenn Selbstzweifel kommen, erinnere dich daran, dass diese Kraft auch in dir steckt.</p></div>
  <div class="card"><small>Lebenszahl (Numerologie)</small><h2>${l}</h2><p>${NUMS[l]}</p></div>`; })() : `<div class="card"><p>Trag dein Geburtsdatum in den <a href="#einstellungen">Einstellungen</a> ein, dann siehst du hier Sternzeichen und Lebenszahl.</p></div>`}
  <div class="card tint"><small>Tageskarte</small><h2>${esc(card)}</h2><p class="mute">Schreib den Satz heute irgendwo hin, wo du ihn siehst.</p></div>`;
};

/* ---------- Verlauf ---------- */
const TYPE_N = {checkin: 'Check-in', gedanke: 'Gedankentagebuch', selbst: 'Selbstwert & Mitgefühl', beziehung: 'Beziehung & System', achtsam: 'Achtsamkeit', ki: 'KI-Auswertung'};
const LABELS = {mood: 'Stimmung', energy: 'Energie', stress: 'Stress', sleep: 'Schlaf (h)', sleepq: 'Schlafqualität', feel: 'Gefühle', body: 'Körper', move: 'Bewegung', care: 'Selbstfürsorge', themes: 'Themen', note: 'Notiz'};
function summary(e) {
  if (e.type === 'checkin') return `Stimmung ${MOODS[e.data.mood - 1]}, Energie ${ENERGY[e.data.energy - 1]}`;
  const v = Object.values(e.data).find(v => typeof v === 'string'); return v ? esc(v.slice(0, 90)) + (v.length > 90 ? '…' : '') : '';
}
V.verlauf = () => `<p><a href="#mehr" class="mute">← Mehr</a></p><h1>Verlauf</h1>
  ${S.entries.length ? `<div class="card list">${S.entries.slice(0, 200).map(e => `<div class="it"><div class="h"><span>${e.ex && EX[e.ex] ? EX[e.ex].title : e.ex === 'atmen' ? 'Atemkreis' : TYPE_N[e.type]}</span><small>${fmtDay(e.day)}</small></div>
  <details><summary class="mute" style="font-weight:400">${summary(e)}</summary>${e.type === 'ki' ? `<div class="ai">${md(e.data.text)}</div>` : Object.entries(e.data).map(([k, v]) => `<p><small>${LABELS[k] || k}</small><br>${Array.isArray(v) ? v.map(x => `<span class="tag">${esc(x)}</span>`).join('') : esc(v)}</p>`).join('')}
  <button class="x" data-del="${e.id}">Eintrag löschen</button></details></div>`).join('')}</div>` : '<div class="card"><p class="mute">Noch keine Einträge. Dein erster Check-in wartet.</p></div>'}`;
V.verlauf.bind = root => root.addEventListener('click', async e => {
  const b = e.target.closest('[data-del]'); if (!b) return;
  if (b.dataset.sure) { await delEntry(b.dataset.del); render(); toast('Gelöscht.'); } else { b.dataset.sure = 1; b.textContent = 'Wirklich löschen? Nochmal tippen'; }
});

/* ---------- Mehr, Einstellungen, SOS ---------- */
V.mehr = () => `<h1>Mehr</h1><div class="grid">
  <button class="tile" data-go="verlauf">${I.chart}<b>Verlauf</b><span>Alle Einträge</span></button>
  <button class="tile" data-go="impulse">${I.star}<b>Sterne & Zahlen</b><span>Mond, Zahlen, Rituale</span></button>
  <button class="tile" data-go="sos">${I.heart}<b>Hilfe & Notfall</b><span>Nummern und Notfallplan</span></button>
  <button class="tile" data-go="einstellungen">${I.wind}<b>Einstellungen</b><span>Name, KI, Sicherung</span></button></div>
  <div class="card" style="margin-top:14px"><h3>Über Juji</h3><p>Deine Einträge bleiben nur auf diesem Gerät. Diese App begleitet dich bei der Arbeit an dir selbst. Sie ersetzt keine Therapie, kann sie aber wunderbar ergänzen.</p></div>`;

V.einstellungen = () => `<p><a href="#mehr" class="mute">← Mehr</a></p><h1>Einstellungen</h1>
<div class="card"><h3>Über dich</h3><label class="f" for="sName">Wie soll ich dich nennen?</label><input type="text" id="sName" value="${esc(S.set.name || '')}">
<label class="f" for="sBirth">Geburtsdatum (für Sterne & Zahlen)</label><input type="date" id="sBirth" value="${esc(S.set.birth || '')}">
<button class="btn" id="sSave" style="margin-top:14px">Speichern</button></div>
<div class="card"><h3>KI-Auswertung</h3>
<p>Die Auswertung nutzt Claude über einen eigenen Zugangsschlüssel. So funktioniert es:</p>
<ol><li>Auf <a href="https://console.anthropic.com" target="_blank" rel="noopener">console.anthropic.com</a> ein Konto anlegen.</li><li>Unter „Billing“ ein kleines Guthaben aufladen, z. B. 5 €.</li><li>Unter „API Keys“ einen Schlüssel erstellen und hier einfügen.</li></ol>
<p class="note">Eine Auswertung kostet je nach Menge der Einträge etwa 2 bis 10 Cent. Der Schlüssel wird nur auf diesem Gerät gespeichert. Für die Auswertung werden deine Einträge der letzten 30 Tage verschlüsselt an Anthropic geschickt.</p>
<label class="f" for="sKey">Zugangsschlüssel</label><input type="password" id="sKey" placeholder="sk-ant-…" value="${esc(S.set.apiKey || '')}" autocomplete="off">
<button class="btn" id="kSave" style="margin-top:14px">Schlüssel speichern</button></div>
<div class="card"><h3>Datensicherung</h3><p>Sichere deine Einträge ab und zu als Datei, z. B. in iCloud Drive. Wenn du die Browserdaten löschst, ist sonst alles weg.</p>
<div class="row"><button class="btn" id="exp">Sicherung speichern</button><button class="btn ghost" id="cpy">Als Text kopieren</button><label class="btn ghost" for="imp">Sicherung laden</label><input type="file" id="imp" accept=".json,application/json" hidden></div>
<p id="expMsg" class="mute"></p></div>
<div class="card"><h3>Alles löschen</h3><p class="mute">Löscht alle Einträge auf diesem Gerät.</p><button class="btn warn" id="wipe">Alle Daten löschen</button></div>`;
V.einstellungen.bind = () => {
  $('#sSave').onclick = async () => { S.set.name = $('#sName').value.trim(); S.set.birth = $('#sBirth').value; await saveSet(); toast('Gespeichert.'); };
  $('#kSave').onclick = async () => { S.set.apiKey = $('#sKey').value.trim(); await saveSet(); toast(S.set.apiKey ? 'Schlüssel gespeichert.' : 'Schlüssel entfernt.'); };
  const dump = () => JSON.stringify({app: 'juji', version: 1, exported: new Date().toISOString(), settings: {...S.set, apiKey: undefined}, entries: S.entries}, null, 1);
  $('#exp').onclick = () => { try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([dump()], {type: 'application/json'})); a.download = `juji-sicherung-${dayStr()}.json`; document.body.appendChild(a); a.click(); a.remove(); $('#expMsg').textContent = 'Sicherung erstellt. Auf dem iPhone: „In Dateien sichern“ wählen.'; } catch (e) { $('#expMsg').textContent = 'Speichern ging nicht. Nutze „Als Text kopieren“.'; } };
  $('#cpy').onclick = async () => { try { await navigator.clipboard.writeText(dump()); $('#expMsg').textContent = 'Kopiert. Füge den Text z. B. in eine Notiz ein.'; } catch (e) { $('#expMsg').textContent = 'Kopieren wurde vom Browser blockiert.'; } };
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
<div class="card tint"><h3>Jetzt sofort</h3><p>Stell beide Füße auf den Boden. Atme länger aus als ein. Nenne fünf Dinge, die du siehst.</p><div class="row"><a class="btn" href="#atmen">Atemkreis</a><a class="btn ghost" href="#ex-erden">5-4-3-2-1</a></div></div>
<div class="card"><h3>Mein Notfallplan</h3><p class="mute">Schreib ihn in einem ruhigen Moment, dann ist er da, wenn du ihn brauchst.</p>
<label class="f" for="p1">Meine Warnsignale</label><textarea id="p1">${esc(S.set.plan1 || '')}</textarea>
<label class="f" for="p2">Was mir hilft</label><textarea id="p2">${esc(S.set.plan2 || '')}</textarea>
<label class="f" for="p3">Menschen, die ich anrufen kann</label><textarea id="p3">${esc(S.set.plan3 || '')}</textarea>
<label class="f" for="p4">Wofür es sich lohnt</label><textarea id="p4">${esc(S.set.plan4 || '')}</textarea>
<button class="btn" id="pSave" style="margin-top:12px">Plan speichern</button></div>`;
V.sos.bind = () => { $('#pSave').onclick = async () => { ['p1', 'p2', 'p3', 'p4'].forEach((k, i) => S.set['plan' + (i + 1)] = $('#' + k).value); await saveSet(); toast('Dein Plan ist gespeichert.'); }; };

/* ---------- Router & UI ---------- */
const NAV = [['heute', 'Heute'], ['checkin', 'Check-in'], ['uebungen', 'Übungen'], ['muster', 'Muster'], ['mehr', 'Mehr']];
const PARENT = {verlauf: 'mehr', einstellungen: 'mehr', impulse: 'mehr', sos: 'mehr', atmen: 'uebungen'};
function go(r) { if (location.hash === '#' + r) render(); else location.hash = r; }
function render() {
  stopBreath();
  const r = (location.hash || '#heute').slice(1);
  const root = $('#view');
  if (r.startsWith('ex-') && EX[r.slice(3)]) { root.innerHTML = wizardView(r.slice(3)); bindWizard(root); }
  else { const v = V[r] || V.heute; root.innerHTML = v(); v.bind && v.bind(root); }
  const act = r.startsWith('ex-') ? 'uebungen' : PARENT[r] || r;
  $('#nav').innerHTML = NAV.map(([k, n]) => `<a href="#${k}" class="${k === act ? 'on' : ''}">${navIco[k]}${n}</a>`).join('');
  window.scrollTo(0, 0);
}
document.addEventListener('click', e => { const t = e.target.closest('[data-go]'); if (t) go(t.dataset.go); });
$('#sosBtn').onclick = () => go('sos');
window.addEventListener('hashchange', render);
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 3200); }
function celebrate(msg) {
  toast(msg);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const w = document.createElement('div'); w.className = 'leafburst';
  w.innerHTML = [...Array(14)].map(() => `<span style="left:${Math.random() * 100}%;animation-delay:${Math.random() * .5}s;background:${['var(--sage)', 'var(--sage-d)', 'var(--apri)'][Math.floor(Math.random() * 3)]}"></span>`).join('');
  document.body.appendChild(w); setTimeout(() => w.remove(), 3000);
}
$('#brand').innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="var(--sage)"><path d="M12 21c-1-7 0-12 8-16-1 8-4 13-8 16Z"/><path d="M12 21c-1-5-4-8-9-9 0 5 4 8 9 9Z" opacity=".6"/></svg>Juji`;

load().then(render);
if ('serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {} }
}
