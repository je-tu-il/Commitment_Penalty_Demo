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
    const s = { risk: 0, owed: 0, pending: 0, done: 0, missed: 0 };
    for (const p of pacts) for (const d of dates(p)) {
      const st = status(p, d, now);
      if (st === 'done') s.done++;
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
  const api = { dates, status, next, sums, metres, placeOk, dare, migrate, iso, at };
  if (typeof module !== 'undefined') module.exports = api; else root.Pact = api;
})(this);
