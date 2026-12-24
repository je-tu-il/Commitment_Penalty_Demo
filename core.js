/* PactPay : règles du pacte. Aucune interface ici, tout est testable. */
(function (root) {
  const OPEN_BEFORE = 60 * 60e3, GRACE = 24 * 3600e3, RADIUS = 150;
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const at = (date, time) => new Date(`${date}T${time}:00`).getTime();

  // Dates où une preuve est attendue (jours : 0 = dimanche)
  function dates(p) {
    const out = [];
    for (let d = new Date(p.start + 'T12:00'), end = new Date(p.end + 'T12:00'); d <= end; d.setDate(d.getDate() + 1))
      if (p.days.includes(d.getDay())) out.push(iso(d));
    return out.filter(d => at(d, p.time) > p.created);   // rien n'est dû avant la signature
  }
  // done | joker | missed (dû, contestable 24 h) | owed (définitif) | open (preuve possible) | later
  function status(p, date, now) {
    if (p.checks[date]) return 'done';
    if (p.joker === date) return 'joker';
    const end = at(date, p.time);
    if (now > end + GRACE) return 'owed';
    if (now > end) return 'missed';
    // Pour une heure de lever, valider la veille n'aurait aucun sens
    const from = p.proof === 'time' ? end - OPEN_BEFORE : at(date, '00:00');
    return now >= from ? 'open' : 'later';
  }
  function next(p, now) { return dates(p).find(d => ['open', 'later'].includes(status(p, d, now))) || null; }
  function sums(pacts, now) {
    const s = { risk: 0, owed: 0, pending: 0, done: 0, missed: 0, saved: 0 };
    for (const p of pacts) for (const d of dates(p)) {
      const st = status(p, d, now);
      if (st === 'done') { s.done++; s.saved += p.stake; }
      if (st === 'owed') { s.owed += p.stake; s.missed++; }
      if (st === 'missed') { s.pending += p.stake; s.missed++; }
      if (st === 'open' || st === 'later') s.risk += p.stake;
    }
    return s;
  }
  function metres(a, b) {
    const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2;
    return Math.round(12742e3 * Math.asin(Math.sqrt(x)));
  }
  // La précision du GPS joue contre l'utilisateur seulement si elle est trop mauvaise pour conclure
  function placeOk(place, pos) {
    if (pos.accuracy > 200) return { ok: false, why: 'Position trop imprécise. Sors ou réessaie près d\'une fenêtre.' };
    const m = metres(place, pos);
    return m <= RADIUS + pos.accuracy ? { ok: true, m } : { ok: false, m, why: `Tu es à ${m > 1500 ? Math.round(m / 1000) + ' km' : m + ' m'} du lieu prévu.` };
  }
  // Consigne tirée au sort au moment de la photo : une vieille photo ne marche pas
  const DARES = ['deux doigts levés', 'ton pouce levé', 'une clé dans le cadre', 'ta main ouverte', 'une chaussure dans le cadre', 'trois doigts levés', 'un stylo dans le cadre', 'ton poing fermé'];
  const dare = (rnd = Math.random) => DARES[Math.floor(rnd() * DARES.length)];

  // Ancien format (pactpay.v1) : on garde les pactes encore en cours
  function migrate(old, now) {
    return old.filter(p => p.status === 'active' && p.due >= iso(new Date(now))).map(p => ({ id: p.id, title: p.task, stake: p.stake, proof: 'photo', days: [0, 1, 2, 3, 4, 5, 6], start: p.due, end: p.due, time: '23:59', created: now, checks: {}, joker: null }));
  }
  // Rappels : la veille au soir ou le matin, puis à l'approche, puis après un raté. iOS garde 64 notifications au plus.
  function reminders(pacts, now, max = 60) {
    const MIN = 60e3, out = [], eur = n => n + ' €';
    const ask = p => p.proof === 'place' ? 'Valide ta position une fois sur place.' : p.proof === 'time' ? 'Ouvre PactPay et montre que tu es debout.' : 'N\'oublie pas d\'envoyer ta photo.';
    for (const p of pacts) for (const d of dates(p)) {
      if (p.checks[d] || p.joker === d) continue;
      const end = at(d, p.time), hour = p.time.replace(':', ' h ').replace(' h 00', ' h'), add = (when, title, body) => { if (when > now) out.push({ pact: p.id, date: d, at: when, title, body }); };
      if (p.proof === 'time') {
        const eve = new Date(d + 'T21:30:00'); eve.setDate(eve.getDate() - 1);
        add(eve.getTime(), `Demain, debout avant ${hour}`, `${eur(p.stake)} en jeu. Mets ton réveil.`);
        add(end - 20 * MIN, 'Debout !', `Il reste 20 min pour sauver ${eur(p.stake)}. ${ask(p)}`);
        add(end - 5 * MIN, `5 min avant de perdre ${eur(p.stake)}`, ask(p));
      } else {
        if (end - at(d, '09:00') > 4 * 60 * MIN) add(at(d, '09:00'), `Aujourd'hui : ${p.title}`, `Avant ${hour}, ${eur(p.stake)} en jeu.`);
        add(end - 120 * MIN, `${p.title} : encore 2 h`, ask(p));
        add(end - 30 * MIN, `30 min avant de perdre ${eur(p.stake)}`, ask(p));
      }
      add(end + 5 * MIN, `Raté : ${p.title}`, p.joker ? `${eur(p.stake)} de perdus. La prochaine fois est la bonne.` : 'Il te reste un joker, utilisable pendant 24 h.');
    }
    return out.sort((a, b) => a.at - b.at).slice(0, max);
  }
  // Échéances qui comptent maintenant, tous engagements confondus
  function due(pacts, now) {
    return pacts.flatMap(p => dates(p).map(d => ({ p, d, st: status(p, d, now), end: at(d, p.time) }))).filter(x => x.st === 'open' || (x.st === 'later' && x.d <= iso(new Date(now + 864e5)))).sort((a, b) => a.end - b.end);
  }
  // Jours tenus d'affilée, du plus récent au premier raté
  function streak(pacts, now) {
    const all = pacts.flatMap(p => dates(p).map(d => ({ st: status(p, d, now), end: at(d, p.time) }))).filter(x => !['open', 'later', 'joker'].includes(x.st)).sort((a, b) => b.end - a.end);
    const i = all.findIndex(x => x.st !== 'done');
    return i < 0 ? all.length : i;
  }
  const api = { reminders, due, streak, dates, status, next, sums, metres, placeOk, dare, migrate, iso, at };
  if (typeof module !== 'undefined') module.exports = api; else root.Pact = api;
})(this);
