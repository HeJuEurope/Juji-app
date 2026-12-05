/* Juji Karten & Transite: Legungen mit den 22 großen Arkana (eigene, schlichte Gestaltung) und persönliche Tages-/Wochenenergie. */
window.Cards = (() => {
  const C = [
    ['0', 'Der Narr', 'Neubeginn, Vertrauen, Leichtigkeit', 'Du darfst losgehen, ohne alles zu wissen. Neugier ist stärker als Angst.', 'Wo halte ich mich zurück, weil ich nicht perfekt vorbereitet bin?', 'spiral'],
    ['I', 'Der Magier', 'Wirkkraft, Fähigkeiten, Selbstvertrauen', 'Du hast mehr in der Hand, als du denkst. Deine Fähigkeiten reichen für den nächsten Schritt.', 'Welche meiner Stärken unterschätze ich gerade?', 'infinity'],
    ['II', 'Die Hohepriesterin', 'Intuition, Stille, inneres Wissen', 'Die Antwort liegt schon in dir. Gönn dir Stille, um sie zu hören.', 'Was weiß ich tief drinnen längst?', 'moon'],
    ['III', 'Die Herrscherin', 'Fülle, Fürsorge, Sinnlichkeit', 'Umsorge dich selbst so liebevoll wie andere. Dein Körper verdient Wärme.', 'Wie kann ich mich heute nähren, körperlich und seelisch?', 'flower'],
    ['IV', 'Der Herrscher', 'Struktur, Grenzen, Halt', 'Klare Grenzen sind eine Form von Selbstachtung.', 'Wo brauche ich eine klare Grenze?', 'square'],
    ['V', 'Der Hierophant', 'Werte, Lehrer, Tradition', 'Prüfe, welche Regeln wirklich deine sind und welche du übernommen hast.', 'Welche Familienregel darf ich hinter mir lassen?', 'key'],
    ['VI', 'Die Liebenden', 'Verbindung, Wahl, Herzensentscheidung', 'Echte Nähe beginnt damit, dass du dich selbst wählst.', 'Entscheide ich gerade aus Liebe oder aus Angst?', 'hearts'],
    ['VII', 'Der Wagen', 'Willenskraft, Richtung, Fortschritt', 'Du kannst die Richtung bestimmen, auch wenn Gefühle in verschiedene Richtungen ziehen.', 'Wohin will ich wirklich, und was ist mein nächster Schritt?', 'arrow'],
    ['VIII', 'Die Kraft', 'Sanfte Stärke, Mut, Selbstmitgefühl', 'Wahre Stärke ist sanft. Du zähmst die Angst nicht mit Härte, sondern mit Freundlichkeit.', 'Wie kann ich meiner Angst heute liebevoll begegnen?', 'lion'],
    ['IX', 'Der Eremit', 'Rückzug, Innenschau, Weisheit', 'Allein sein darf nähren. Im Rückzug findest du dein eigenes Licht.', 'Was zeigt sich, wenn ich still werde?', 'lantern'],
    ['X', 'Rad des Schicksals', 'Wandel, Zyklen, Vertrauen', 'Alles bewegt sich. Auch dieser Zustand geht vorbei.', 'Welcher Kreislauf wiederholt sich in meinem Leben, und wo kann ich aussteigen?', 'wheel'],
    ['XI', 'Gerechtigkeit', 'Klarheit, Wahrheit, Verantwortung', 'Sieh ehrlich hin, ohne dich zu verurteilen. Klarheit befreit.', 'Wo bin ich zu streng mit mir und zu nachsichtig mit anderen, oder umgekehrt?', 'scale'],
    ['XII', 'Der Gehängte', 'Perspektivwechsel, Innehalten, Hingabe', 'Manchmal hilft es, nicht zu kämpfen, sondern die Lage aus einem neuen Blickwinkel zu sehen.', 'Wie sähe meine Situation von außen aus?', 'drop'],
    ['XIII', 'Wandlung', 'Abschied, Ende, Neubeginn', 'Etwas darf enden, damit Neues wachsen kann. Abschied ist auch Raum.', 'Was darf ich loslassen?', 'leaf'],
    ['XIV', 'Mäßigkeit', 'Balance, Heilung, Geduld', 'Kleine, ausgewogene Schritte heilen mehr als große Sprünge.', 'Wo brauche ich mehr Balance?', 'cups'],
    ['XV', 'Der Teufel', 'Abhängigkeit, Muster, Schatten', 'Schau liebevoll auf das, was dich festhält: alte Muster, Gewohnheiten, Belohnungen, die eigentlich Trost suchen.', 'Welches Muster hält mich fest, und was brauche ich darunter wirklich?', 'chain'],
    ['XVI', 'Der Turm', 'Erschütterung, Erkenntnis, Befreiung', 'Wenn etwas zusammenbricht, wird oft sichtbar, was nie getragen hat.', 'Welche Fassade darf fallen?', 'bolt'],
    ['XVII', 'Der Stern', 'Hoffnung, Heilung, Zuversicht', 'Nach dem Sturm kommt Ruhe. Du darfst wieder hoffen.', 'Was gibt mir Hoffnung?', 'star'],
    ['XVIII', 'Der Mond', 'Ängste, Träume, Unbewusstes', 'Nicht alles, was im Dunkeln bedrohlich wirkt, ist gefährlich. Angst verzerrt die Sicht.', 'Welche Angst ist gerade größer als die Wirklichkeit?', 'moon2'],
    ['XIX', 'Die Sonne', 'Freude, Lebenskraft, Selbstwert', 'Du darfst strahlen. Freude ist kein Luxus, sondern Nahrung.', 'Was macht mich heute froh?', 'sun'],
    ['XX', 'Das Gericht', 'Erwachen, Ruf, Vergebung', 'Du darfst dir vergeben und neu entscheiden, wer du sein willst.', 'Was darf ich mir verzeihen?', 'bell'],
    ['XXI', 'Die Welt', 'Ganzheit, Abschluss, Ankommen', 'Du bist ganz, mit allen Teilen. Ein Kreis schließt sich.', 'Was habe ich schon geschafft, das ich würdigen will?', 'circle']
  ];
  const sym = {
    spiral: '<path d="M50 60a6 6 0 1 1 6-6 12 12 0 1 1-12-12 18 18 0 1 1 18 18" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
    infinity: '<path d="M30 55c0-10 15-10 20 0s20 10 20 0-15-10-20 0-20 10-20 0Z" fill="none" stroke="#fff" stroke-width="3"/>',
    moon: '<path d="M58 35a20 20 0 1 0 0 40 16 16 0 0 1 0-40Z" fill="#fff"/>',
    flower: '<g fill="#fff">' + [0, 72, 144, 216, 288].map(a => `<ellipse cx="50" cy="42" rx="6" ry="11" transform="rotate(${a} 50 55)"/>`).join('') + '</g><circle cx="50" cy="55" r="5" fill="var(--apri)"/>',
    square: '<rect x="34" y="39" width="32" height="32" rx="4" fill="none" stroke="#fff" stroke-width="3"/><rect x="44" y="49" width="12" height="12" fill="#fff"/>',
    key: '<circle cx="42" cy="55" r="8" fill="none" stroke="#fff" stroke-width="3"/><path d="M50 55h18M62 55v6M67 55v5" stroke="#fff" stroke-width="3"/>',
    hearts: '<path d="M44 66s-12-7-12-15a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 8-12 15-12 15Z" fill="#fff"/><path d="M58 60s-8-5-8-10a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 5-8 10-8 10Z" fill="var(--apri)"/>',
    arrow: '<path d="M32 70L66 40M52 40h14v14" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>',
    lion: '<circle cx="50" cy="55" r="16" fill="var(--apri)"/><circle cx="50" cy="55" r="9" fill="#fff"/>',
    lantern: '<path d="M42 45h16l-2 22H44Z" fill="#fff"/><path d="M50 36v9" stroke="#fff" stroke-width="3"/><circle cx="50" cy="56" r="4" fill="var(--apri)"/>',
    wheel: '<circle cx="50" cy="55" r="18" fill="none" stroke="#fff" stroke-width="3"/><path d="M50 37v36M32 55h36M37 42l26 26M63 42L37 68" stroke="#fff" stroke-width="2"/>',
    scale: '<path d="M50 38v32M34 46h32M34 46l-6 12h12ZM66 46l-6 12h12Z" fill="none" stroke="#fff" stroke-width="2.5"/>',
    drop: '<path d="M50 38c8 12 12 18 12 23a12 12 0 0 1-24 0c0-5 4-11 12-23Z" fill="#fff"/>',
    leaf: '<path d="M50 72c-2-18 2-30 16-36-2 18-8 30-16 36Z" fill="#fff"/><path d="M50 72c-2-10-8-16-18-18 0 10 8 16 18 18Z" fill="var(--apri)"/>',
    cups: '<path d="M34 44h12l-2 12h-8ZM54 56h12l-2 12h-8Z" fill="#fff"/><path d="M44 52q8 0 12 8" fill="none" stroke="var(--apri)" stroke-width="2.5"/>',
    chain: '<g fill="none" stroke="#fff" stroke-width="3"><ellipse cx="40" cy="55" rx="9" ry="6"/><ellipse cx="54" cy="55" rx="9" ry="6"/><ellipse cx="66" cy="55" rx="6" ry="4"/></g>',
    bolt: '<path d="M54 36L40 58h10l-4 16 14-22H50Z" fill="#fff"/>',
    star: '<path d="M50 36l5 12 13 1-10 8 3 13-11-7-11 7 3-13-10-8 13-1Z" fill="#fff"/>',
    moon2: '<path d="M54 37a18 18 0 1 0 12 26 15 15 0 0 1-12-26Z" fill="#fff"/><path d="M40 76q4 4 8 0M52 76q4 4 8 0" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/>',
    sun: '<circle cx="50" cy="55" r="10" fill="var(--apri)"/><g stroke="#fff" stroke-width="3" stroke-linecap="round">' + [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M50 40v-4" transform="rotate(${a} 50 55)"/>`).join('') + '</g>',
    bell: '<path d="M40 64c0-14 4-22 10-22s10 8 10 22Z" fill="#fff"/><circle cx="50" cy="67" r="3" fill="var(--apri)"/>',
    circle: '<ellipse cx="50" cy="55" rx="18" ry="22" fill="none" stroke="#fff" stroke-width="3"/><circle cx="50" cy="55" r="4" fill="var(--apri)"/>'
  };
  const PAL = [['#3f6b5b', '#1f3b36'], ['#5a4f7a', '#2b2545'], ['#7a5a3f', '#3d2b1f'], ['#3f5f7a', '#1f2f45']];
  const svg = i => { const [c1, c2] = PAL[i % 4], kw = C[i][2].split(',')[0];
    return `<svg viewBox="0 0 100 140" class="tcard" aria-hidden="true"><defs><linearGradient id="ag${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient><radialGradient id="ah${i}" cx=".5" cy=".42" r=".45"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <rect x="3" y="3" width="94" height="134" rx="10" fill="url(#ag${i})"/><rect x="3" y="3" width="94" height="134" rx="10" fill="url(#ah${i})"/>
    <rect x="8" y="8" width="84" height="124" rx="7" fill="none" stroke="#e8c98f" stroke-opacity=".75"/><path d="M22 92V52a28 28 0 0 1 56 0v40" fill="none" stroke="#e8c98f" stroke-opacity=".45"/>
    ${[[16, 40], [84, 36], [18, 96], [82, 100], [30, 22], [72, 24]].map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="${k % 2 ? 1 : 1.4}" fill="#fff" opacity=".7"/>`).join('')}
    <text x="50" y="23" text-anchor="middle" fill="#e8c98f" font-size="11" font-family="Georgia,serif" font-weight="700" letter-spacing="1">${C[i][0]}</text>
    <g transform="translate(50 57) scale(1.3) translate(-50 -55)">${sym[C[i][5]]}</g>
    <text x="50" y="108" text-anchor="middle" fill="#fff" font-size="${C[i][1].length > 15 ? 7.6 : 9}" font-family="Nunito,sans-serif" font-weight="800">${C[i][1]}</text>
    <text x="50" y="121" text-anchor="middle" fill="#e8c98f" font-size="6.6" font-family="Nunito,sans-serif" font-style="italic">${kw}</text></svg>`; };
  const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
  function draw(n, seed) {
    const idx = [...C.keys()];
    let r = seed ? hash(seed) : (crypto.getRandomValues(new Uint32Array(1))[0]);
    const out = [];
    for (let k = 0; k < n; k++) { r = seed ? hash(seed + ':' + k + ':' + r) : crypto.getRandomValues(new Uint32Array(1))[0]; out.push(idx.splice(r % idx.length, 1)[0]); }
    return out;
  }
  const SPREADS = {
    tag: ['Deine Karte für heute'],
    woche: ['Thema der Woche', 'Was dich stärkt', 'Worauf du achten darfst'],
    monat: ['Energie des Monats', 'Deine Herausforderung', 'Deine Ressource', 'Wohin es gehen darf'],
    frage: ['Die Situation', 'Was dir hilft', 'Dein Rat']
  };

  /* Persönliche Energie: Transite zu deinem Horoskop */
  const ASP = [[0, 'Konjunktion', 'trifft auf|a', 'verstärkt', 'k'], [60, 'Sextil', 'unterstützt|a', 'öffnet eine leichte Chance für', 'g'], [90, 'Quadrat', 'reibt sich an|d', 'bringt Spannung, die Wachstum anstoßen will, in', 's'], [120, 'Trigon', 'fließt harmonisch mit|d', 'schenkt Rückenwind für', 'g'], [180, 'Opposition', 'steht|d', 'spiegelt dir etwas über', 's']];
  const TP = {Mond: 'die Stimmung des Tages', Sonne: 'deine Lebensenergie', Merkur: 'Gespräche und Gedanken', Venus: 'Liebe, Genuss und Selbstwert', Mars: 'Antrieb und Ärger', Jupiter: 'Wachstum und Vertrauen', Saturn: 'Verantwortung und Grenzen'};
  const NP = {Sonne: 'dein Selbstbild', Mond: 'dein Gefühlsleben und deine Bedürfnisse', Venus: 'deine Beziehungen und deinen Selbstwert', Mars: 'deine Durchsetzungskraft', Merkur: 'dein Denken und Sprechen', Aszendent: 'dein Auftreten'};
  const TIP = {
    k: {Mond: 'Nimm Gefühle heute besonders ernst, sie zeigen dir etwas.', Sonne: 'Ein guter Moment, dich selbst sichtbar zu machen.', Merkur: 'Schreib deine Gedanken auf, sie sind heute klar.', Venus: 'Gönn dir etwas Schönes, ganz bewusst.', Mars: 'Nutze die Energie für Bewegung statt für Streit.', Jupiter: 'Trau dich, größer zu denken.', Saturn: 'Kleine, verlässliche Schritte zählen jetzt doppelt.'},
    g: {Mond: 'Ein guter Tag für Nähe und ehrliche Gespräche.', Sonne: 'Was du jetzt anfängst, hat Rückenwind.', Merkur: 'Sprich an, was dir wichtig ist.', Venus: 'Verbindung fällt leichter, auch die zu dir selbst.', Mars: 'Setz eine Grenze, freundlich und klar.', Jupiter: 'Sag Ja zu einer Chance.', Saturn: 'Struktur gibt dir jetzt Halt.'},
    s: {Mond: 'Wenn alte Gefühle hochkommen: Hand aufs Herz, atmen, nicht sofort reagieren.', Sonne: 'Druck von außen ist kein Urteil über deinen Wert.', Merkur: 'Missverständnisse sind möglich. Frag nach, bevor du deutest.', Venus: 'Achte darauf, dich nicht für Liebe zu verbiegen.', Mars: 'Ärger ist ein Hinweis auf eine verletzte Grenze. Erst atmen, dann sprechen.', Jupiter: 'Nicht zu viel auf einmal vornehmen.', Saturn: 'Sei geduldig mit dir. Hier wird etwas Tragfähiges gebaut.'}
  };
  const ART = {Sonne: ['deine Sonne', 'deiner Sonne'], Mond: ['deinen Mond', 'deinem Mond'], Venus: ['deine Venus', 'deiner Venus'], Mars: ['deinen Mars', 'deinem Mars'], Merkur: ['deinen Merkur', 'deinem Merkur'], Aszendent: ['deinen Aszendenten', 'deinem Aszendenten']};
  const NOM = {Sonne: 'deine Sonne', Mond: 'dein Mond', Venus: 'deine Venus', Mars: 'dein Mars', Merkur: 'dein Merkur', Aszendent: 'dein Aszendent'};
  const angDiff = (a, b) => { const d = Math.abs(((a - b) % 360 + 360) % 360); return d > 180 ? 360 - d : d; };
  function aspects(natal, utcMs, movers, orbs) {
    const now = Astro.positions(utcMs).pos, out = [];
    const points = {...natal.pos}; if (natal.asc != null) points.Aszendent = natal.asc;
    for (const t of movers) for (const n of Object.keys(NP)) {
      if (points[n] == null) continue;
      const d = angDiff(now[t], points[n]);
      for (const [a, name, verb, tone, cls] of ASP) {
        const orb = Math.abs(d - a);
        if (orb <= (orbs[t] || 3)) out.push({t, n, name, verb, tone, cls, orb, nom: NOM[n], text: (() => { const [v, c] = verb.split('|'); const obj = ART[n][c === 'a' ? 0 : 1]; return `${t} ${v} ${obj}${name === 'Opposition' ? ' gegenüber' : ''}: Das ${tone} ${NP[n]}, bezogen auf ${TP[t]}.`; })(), tip: TIP[cls][t]});
      }
    }
    return out.sort((a, b) => a.orb - b.orb);
  }
  function energy(natal, range) {
    const now = Date.now();
    if (range === 'tag') return aspects(natal, now, ['Mond', 'Sonne', 'Merkur', 'Venus', 'Mars'], {Mond: 4, Sonne: 2, Merkur: 2, Venus: 2, Mars: 2}).slice(0, 4);
    const days = range === 'woche' ? 7 : 30, movers = range === 'woche' ? ['Sonne', 'Merkur', 'Venus', 'Mars'] : ['Mars', 'Jupiter', 'Saturn', 'Venus'];
    const seen = new Map();
    for (let i = 0; i < days; i += range === 'woche' ? 1 : 2) for (const a of aspects(natal, now + i * 864e5, movers, {Sonne: 1.5, Merkur: 1.5, Venus: 1.5, Mars: 1.5, Jupiter: 2, Saturn: 2})) {
      const k = a.t + a.n + a.name; if (!seen.has(k) || seen.get(k).orb > a.orb) seen.set(k, {...a, when: i});
    }
    return [...seen.values()].sort((a, b) => a.when - b.when).slice(0, 6);
  }
  return {C, svg, draw, SPREADS, energy};
})();
