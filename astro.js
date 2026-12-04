/* Juji Astrologie: Positionen nach vereinfachten Bahnelementen (Genauigkeit etwa 1 Grad), tropischer Tierkreis. */
window.Astro = (() => {
  const rad = Math.PI / 180, deg = 180 / Math.PI;
  const norm = x => ((x % 360) + 360) % 360;
  const sind = x => Math.sin(x * rad), cosd = x => Math.cos(x * rad);
  function tzOffsetMin(utcMs, tz) {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'}).formatToParts(new Date(utcMs)).map(x => [x.type, x.value]));
    const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
    return (asUtc - utcMs) / 60000;
  }
  function localToUtc(dateStr, timeStr, tz) {
    const [y, m, d] = dateStr.split('-').map(Number), [h, mi] = (timeStr || '12:00').split(':').map(Number);
    const guess = Date.UTC(y, m - 1, d, h, mi);
    let off = 0; try { off = tzOffsetMin(guess, tz); off = tzOffsetMin(guess - off * 60000, tz); } catch (e) {}
    return guess - off * 60000;
  }
  const kepler = (M, e) => { let E = M + e * deg * sind(M) * (1 + e * cosd(M)); for (let i = 0; i < 8; i++) E = E - (E - e * deg * sind(E) - M) / (1 - e * cosd(E)); return E; };
  const EL = {
    Merkur: d => [48.3313 + 3.24587e-5 * d, 7.0047 + 5e-8 * d, 29.1241 + 1.01444e-5 * d, 0.387098, 0.205635 + 5.59e-10 * d, 168.6562 + 4.0923344368 * d],
    Venus: d => [76.6799 + 2.4659e-5 * d, 3.3946 + 2.75e-8 * d, 54.891 + 1.38374e-5 * d, 0.72333, 0.006773 - 1.302e-9 * d, 48.0052 + 1.6021302244 * d],
    Mars: d => [49.5574 + 2.11081e-5 * d, 1.8497 - 1.78e-8 * d, 286.5016 + 2.92961e-5 * d, 1.523688, 0.093405 + 2.516e-9 * d, 18.6021 + 0.5240207766 * d],
    Jupiter: d => [100.4542 + 2.76854e-5 * d, 1.303 - 1.557e-7 * d, 273.8777 + 1.64505e-5 * d, 5.20256, 0.048498 + 4.469e-9 * d, 19.895 + 0.0830853001 * d],
    Saturn: d => [113.6634 + 2.3898e-5 * d, 2.4886 - 1.081e-7 * d, 339.3939 + 2.97661e-5 * d, 9.55475, 0.055546 - 9.499e-9 * d, 316.967 + 0.0334442282 * d]
  };
  function positions(utcMs) {
    const d = utcMs / 864e5 + 2440587.5 - 2451543.5;
    const ws = 282.9404 + 4.70935e-5 * d, es = 0.016709 - 1.151e-9 * d, Ms = norm(356.047 + 0.9856002585 * d);
    const Es = kepler(Ms, es), xv = cosd(Es) - es, yv = Math.sqrt(1 - es * es) * sind(Es);
    const vs = Math.atan2(yv, xv) * deg, rs = Math.hypot(xv, yv), Ls = norm(vs + ws);
    const xs = rs * cosd(Ls), ys = rs * sind(Ls);
    const out = {Sonne: Ls};
    const Nm = 125.1228 - 0.0529538083 * d, wm = 318.0634 + 0.1643573223 * d, Mm = norm(115.3654 + 13.0649929509 * d), em = 0.0549, im = 5.1454;
    const Em = kepler(Mm, em), mx = cosd(Em) - em, my = Math.sqrt(1 - em * em) * sind(Em), vm = Math.atan2(my, mx) * deg;
    const xh = cosd(Nm) * cosd(vm + wm) - sind(Nm) * sind(vm + wm) * cosd(im), yh = sind(Nm) * cosd(vm + wm) + cosd(Nm) * sind(vm + wm) * cosd(im);
    let Lm = Math.atan2(yh, xh) * deg;
    const Lmean = Mm + wm + Nm, D = Lmean - (Ms + ws), F = Lmean - Nm;
    Lm += -1.274 * sind(Mm - 2 * D) + 0.658 * sind(2 * D) - 0.186 * sind(Ms) - 0.059 * sind(2 * Mm - 2 * D) - 0.057 * sind(Mm - 2 * D + Ms) + 0.053 * sind(Mm + 2 * D) + 0.046 * sind(2 * D - Ms) + 0.041 * sind(Mm - Ms) - 0.035 * sind(D) - 0.031 * sind(Mm + Ms) - 0.015 * sind(2 * F - 2 * D) + 0.011 * sind(Mm - 4 * D);
    out.Mond = norm(Lm);
    for (const [n, f] of Object.entries(EL)) {
      const [N, i, w, a, e, M] = f(d), E = kepler(norm(M), e);
      const px = a * (cosd(E) - e), py = a * Math.sqrt(1 - e * e) * sind(E), v = Math.atan2(py, px) * deg, r = Math.hypot(px, py);
      const hx = r * (cosd(N) * cosd(v + w) - sind(N) * sind(v + w) * cosd(i)), hy = r * (sind(N) * cosd(v + w) + cosd(N) * sind(v + w) * cosd(i));
      out[n] = norm(Math.atan2(hy + ys, hx + xs) * deg);
    }
    return {pos: out, d};
  }
  function angles(utcMs, lat, lon) {
    const jd = utcMs / 864e5 + 2440587.5, T = (jd - 2451545) / 36525;
    const gmst = norm(280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T);
    const ramc = norm(gmst + lon), eps = 23.4393 - 3.563e-7 * (jd - 2451543.5);
    const asc = norm(Math.atan2(cosd(ramc), -(sind(ramc) * cosd(eps) + Math.tan(lat * rad) * sind(eps))) * deg);
    const mc = norm(Math.atan2(sind(ramc), cosd(ramc) * cosd(eps)) * deg);
    return {asc, mc};
  }
  const SIGNS = ['Widder', 'Stier', 'Zwillinge', 'Krebs', 'Löwe', 'Jungfrau', 'Waage', 'Skorpion', 'Schütze', 'Steinbock', 'Wassermann', 'Fische'];
  const ELEM = ['Feuer', 'Erde', 'Luft', 'Wasser'], MOD = ['kardinal', 'fix', 'veränderlich'];
  const signOf = l => SIGNS[Math.floor(norm(l) / 30)];
  const T = {
    Widder: {kern: 'mutig, direkt, voller Anfangsenergie', staerke: 'Du kannst Dinge in Gang bringen und für dich losgehen.', schatten: 'Ungeduld und schnelle Wut, besonders wenn du dich ausgebremst fühlst.', beduerfnis: 'Du brauchst Raum, um Gefühle sofort und ehrlich zu zeigen. Stau macht dich unruhig.', auftritt: 'Du wirkst lebendig, spontan und unkompliziert.', liebe: 'Du liebst leidenschaftlich und direkt und brauchst ein Gegenüber, das klar ist und dich nicht hinhält.', kraft: 'Du setzt dich schnell und kraftvoll durch.', denken: 'Du denkst schnell, sagst geradeheraus, was du meinst.', mitgefuehl: 'Erlaube dir Pausen, ohne sie als Schwäche zu sehen. Bewegung hilft dir, Gefühle zu sortieren.'},
    Stier: {kern: 'beständig, sinnlich, naturverbunden', staerke: 'Du schaffst Sicherheit und Schönheit und bleibst dran.', schatten: 'Festhalten an Gewohntem, auch wenn es dir nicht mehr guttut.', beduerfnis: 'Du brauchst Verlässlichkeit, Ruhe, Körperkontakt und Genuss, um dich geborgen zu fühlen.', auftritt: 'Du wirkst ruhig, warm und bodenständig.', liebe: 'Du liebst treu und körperlich und brauchst Beständigkeit statt Achterbahn.', kraft: 'Deine Kraft ist ausdauernd, du lässt dich nicht leicht umwerfen.', denken: 'Du denkst gründlich und praktisch und brauchst Zeit für Entscheidungen.', mitgefuehl: 'Nähre deinen Körper: Bad, gutes Essen, Natur. Darüber kommst du zu dir.'},
    Zwillinge: {kern: 'neugierig, wortgewandt, vielseitig', staerke: 'Du verbindest Menschen und Ideen und lernst schnell.', schatten: 'Viel Kopf, wenig Bauch, Grübeln und Zerstreuung.', beduerfnis: 'Du brauchst Austausch und Abwechslung. Über Gefühle zu reden, hilft dir, sie zu verstehen.', auftritt: 'Du wirkst offen, gesprächig und leicht.', liebe: 'Du brauchst geistige Verbindung, gute Gespräche und Leichtigkeit in der Liebe.', kraft: 'Du kämpfst mit Worten und Argumenten.', denken: 'Dein Geist ist schnell, verspielt und sprunghaft.', mitgefuehl: 'Schreib dir Gedanken von der Seele. Das Journal ist wie gemacht für dich.'},
    Krebs: {kern: 'fürsorglich, gefühlvoll, beschützend', staerke: 'Du spürst, was andere brauchen, und schaffst Geborgenheit.', schatten: 'Überempfindlichkeit, Rückzug in den Panzer, Angst vor Zurückweisung.', beduerfnis: 'Du brauchst emotionale Sicherheit, Zugehörigkeit und ein Zuhause, im Außen und in dir.', auftritt: 'Du wirkst sanft, zugewandt und etwas vorsichtig.', liebe: 'Du liebst tief und fürsorglich und brauchst die Gewissheit, gewollt zu sein.', kraft: 'Du setzt dich am stärksten für die Menschen ein, die du liebst.', denken: 'Du denkst mit dem Gefühl und erinnerst dich an alles Emotionale.', mitgefuehl: 'Sorge für dich wie für ein geliebtes Kind. Du darfst dich selbst halten.'},
    Löwe: {kern: 'herzlich, kreativ, großzügig', staerke: 'Du bringst Wärme und Licht in Räume und machst anderen Mut.', schatten: 'Abhängigkeit von Anerkennung, Kränkbarkeit, wenn du übersehen wirst.', beduerfnis: 'Du brauchst es, gesehen, bewundert und von Herzen gemeint zu werden.', auftritt: 'Du wirkst strahlend, selbstbewusst und warm.', liebe: 'Du liebst großzügig und loyal und brauchst Wertschätzung und Romantik.', kraft: 'Du setzt dich mit Stolz und Herz durch.', denken: 'Du denkst kreativ und mit Überzeugung.', mitgefuehl: 'Feiere dich selbst, auch für Kleines. Dein Wert braucht kein Publikum.'},
    Jungfrau: {kern: 'achtsam, hilfsbereit, genau', staerke: 'Du siehst Details, verbesserst und hilfst ganz konkret.', schatten: 'Selbstkritik und Perfektionismus, nie gut genug sein.', beduerfnis: 'Du brauchst Ordnung, Nützlichkeit und das Gefühl, etwas richtig zu machen.', auftritt: 'Du wirkst bescheiden, aufmerksam und klar.', liebe: 'Du zeigst Liebe durch Taten und Fürsorge und brauchst Verlässlichkeit.', kraft: 'Du setzt dich präzise und ausdauernd ein.', denken: 'Du denkst analytisch und genau.', mitgefuehl: 'Sei bei dir so gnädig wie bei anderen. „Gut genug“ ist wirklich genug.'},
    Waage: {kern: 'harmonisch, charmant, gerecht', staerke: 'Du vermittelst, verbindest und schaffst Schönheit.', schatten: 'Konflikte vermeiden, eigene Wünsche zurückstellen, sich anpassen.', beduerfnis: 'Du brauchst Harmonie, Fairness und Verbundenheit.', auftritt: 'Du wirkst freundlich, elegant und diplomatisch.', liebe: 'Beziehung ist dir sehr wichtig. Du brauchst Partnerschaft auf Augenhöhe.', kraft: 'Du setzt dich durch Diplomatie und Verhandlung durch.', denken: 'Du wägst ab und siehst beide Seiten.', mitgefuehl: 'Frag dich öfter: Was will eigentlich ich? Deine Wünsche zählen genauso.'},
    Skorpion: {kern: 'tief, intensiv, wandlungsfähig', staerke: 'Du gehst den Dingen auf den Grund und kannst dich immer wieder erneuern.', schatten: 'Misstrauen, Eifersucht, Kontrolle aus Angst vor Verletzung.', beduerfnis: 'Du brauchst emotionale Tiefe, Ehrlichkeit und absolutes Vertrauen.', auftritt: 'Du wirkst geheimnisvoll, intensiv und aufmerksam.', liebe: 'Du liebst ganz oder gar nicht und brauchst Verschmelzung und Treue.', kraft: 'Deine Kraft ist zäh und tief, du gibst nicht auf.', denken: 'Du denkst forschend und durchschaust vieles.', mitgefuehl: 'Du darfst verletzlich sein, ohne alles zu kontrollieren. Loslassen ist deine Superkraft.'},
    Schütze: {kern: 'optimistisch, freiheitsliebend, sinnsuchend', staerke: 'Du schenkst Hoffnung, Weite und Humor.', schatten: 'Flucht nach vorn, Unverbindlichkeit, zu viel versprechen.', beduerfnis: 'Du brauchst Freiheit, Sinn und Abenteuer.', auftritt: 'Du wirkst offen, fröhlich und begeisterungsfähig.', liebe: 'Du brauchst eine Liebe, die dich wachsen lässt und dir Freiraum gibt.', kraft: 'Du setzt dich mit Begeisterung und Überzeugung ein.', denken: 'Du denkst in großen Zusammenhängen.', mitgefuehl: 'Neue Erfahrungen nähren dich. Plane dir etwas, auf das du dich freust.'},
    Steinbock: {kern: 'verantwortungsvoll, ehrgeizig, beständig', staerke: 'Du baust etwas auf, das hält, und bist verlässlich.', schatten: 'Strenge zu dir selbst, Leistungsdruck, Gefühle wegdrücken.', beduerfnis: 'Du brauchst Struktur, Respekt und das Gefühl, etwas zu schaffen.', auftritt: 'Du wirkst ernsthaft, kompetent und etwas zurückhaltend.', liebe: 'Du liebst verbindlich und langfristig und zeigst es durch Verlässlichkeit.', kraft: 'Du setzt dich mit Geduld und Disziplin durch.', denken: 'Du denkst strategisch und realistisch.', mitgefuehl: 'Du musst dir Ruhe nicht verdienen. Auch Weichheit ist Stärke.'},
    Wassermann: {kern: 'eigenständig, originell, menschenfreundlich', staerke: 'Du denkst frei, bist ehrlich und setzt dich für andere ein.', schatten: 'Distanz zu eigenen Gefühlen, Rückzug in den Kopf.', beduerfnis: 'Du brauchst Freiraum, Freundschaft und das Gefühl, du selbst sein zu dürfen.', auftritt: 'Du wirkst besonders, freundlich und etwas unnahbar.', liebe: 'Du brauchst Freundschaft in der Liebe und Raum für Eigenständigkeit.', kraft: 'Du setzt dich für Ideen und Gerechtigkeit ein.', denken: 'Du denkst innovativ und unkonventionell.', mitgefuehl: 'Gefühle dürfen da sein, auch die unlogischen. Du bist richtig, wie du bist.'},
    Fische: {kern: 'einfühlsam, intuitiv, verträumt', staerke: 'Du spürst feinste Stimmungen und hast großes Mitgefühl.', schatten: 'Grenzen verschwimmen, du nimmst zu viel von anderen auf.', beduerfnis: 'Du brauchst Rückzug, Stille, Musik und spirituelle Verbindung.', auftritt: 'Du wirkst sanft, verträumt und weich.', liebe: 'Du liebst hingebungsvoll und romantisch und brauchst seelische Verbindung.', kraft: 'Deine Kraft liegt in Hingabe und Intuition.', denken: 'Du denkst in Bildern und Gefühlen.', mitgefuehl: 'Grenzen schützen dein weiches Herz. Wasser, Musik und Stille tanken dich auf.'}
  };
  const ROLE = {
    Sonne: ['Dein Wesenskern', s => `Du bist im Kern ${T[s].kern}. ${T[s].staerke} Schattenseite: ${T[s].schatten}`],
    Mond: ['Deine Gefühlswelt', s => `${T[s].beduerfnis} Wenn du dich unsicher fühlst, sucht dieser Teil von dir genau das.`],
    Aszendent: ['Wie du auf andere wirkst', s => T[s].auftritt],
    Venus: ['Wie du liebst', s => T[s].liebe],
    Mars: ['Wie du für dich einstehst', s => T[s].kraft],
    Merkur: ['Wie du denkst', s => T[s].denken]
  };
  function chart(birth) {
    if (!birth || !birth.date) return null;
    const tz = birth.tz || 'Europe/Berlin';
    const utc = localToUtc(birth.date, birth.time || '12:00', tz);
    const {pos} = positions(utc);
    const c = {pos, signs: {}, hasTime: !!birth.time, hasPlace: birth.lat != null};
    for (const [k, v] of Object.entries(pos)) c.signs[k] = signOf(v);
    if (c.hasTime && c.hasPlace) { const a = angles(utc, birth.lat, birth.lon); c.asc = a.asc; c.mc = a.mc; c.signs.Aszendent = signOf(a.asc); c.signs.MC = signOf(a.mc); }
    const el = [0, 0, 0, 0], mo = [0, 0, 0];
    ['Sonne', 'Mond', 'Merkur', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Aszendent'].forEach(k => { if (!c.signs[k]) return; const i = SIGNS.indexOf(c.signs[k]); const w = (k === 'Sonne' || k === 'Mond' || k === 'Aszendent') ? 2 : 1; el[i % 4] += w; mo[i % 3] += w; });
    c.elements = ELEM.map((n, i) => [n, el[i]]); c.modes = MOD.map((n, i) => [n, mo[i]]);
    return c;
  }
  const ELTXT = {Feuer: 'Viel Feuer: Begeisterung, Mut und Antrieb sind deine Quellen. Achte auf Pausen, bevor du ausbrennst.', Erde: 'Viel Erde: Du brauchst Greifbares, Körper und Natur. Routinen geben dir Halt.', Luft: 'Viel Luft: Du verarbeitest über Denken und Reden. Achte darauf, auch im Körper anzukommen.', Wasser: 'Viel Wasser: Du fühlst sehr tief und nimmst viel auf. Gute Grenzen und Selbstmitgefühl sind für dich besonders wichtig.'};
  const moonToday = () => signOf(positions(Date.now()).pos.Mond);
  const MOONDAY = {Widder: 'Energie für Neues. Beweg dich!', Stier: 'Zeit für Genuss und Körper.', Zwillinge: 'Gut für Gespräche und Schreiben.', Krebs: 'Gefühle sind nah. Sorge gut für dich.', Löwe: 'Zeig dich, feiere etwas.', Jungfrau: 'Ordnen und Aufräumen tun gut.', Waage: 'Schönheit und Harmonie suchen.', Skorpion: 'Tiefe Gespräche, ehrlicher Blick nach innen.', Schütze: 'Weite suchen, etwas Neues entdecken.', Steinbock: 'Struktur geben, Ziele anschauen.', Wassermann: 'Freiraum und Freundschaften pflegen.', Fische: 'Ruhe, Musik, Träumen erlaubt.'};
  return {chart, ROLE, T, ELTXT, SIGNS, signOf, moonToday, MOONDAY, positions, angles, localToUtc};
})();
