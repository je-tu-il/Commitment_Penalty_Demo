const test = require('node:test'), assert = require('node:assert'), P = require('../core.js');
const T = (d, h) => new Date(`${d}T${h}:00`).getTime();
const pact = o => ({ id: 1, title: 'x', stake: 10, proof: 'photo', days: [1, 3], start: '2026-12-21', end: '2027-01-03', time: '20:00', created: T('2026-12-21', '09:00'), checks: {}, joker: null, ...o });
test('jours attendus, rien avant la signature', () => {
  assert.deepEqual(P.dates(pact()), ['2026-12-21', '2026-12-23', '2026-12-28', '2026-12-30']);
  assert.equal(P.dates(pact({ created: T('2026-12-21', '21:00') }))[0], '2026-12-23');
});
test('sans preuve : raté, puis dû après 24 h ; joker et preuve annulent', () => {
  const d = '2026-12-21', p = pact();
  assert.equal(P.status(p, d, T(d, '10:00')), 'open'); assert.equal(P.status(p, '2026-12-23', T(d, '10:00')), 'later');
  assert.equal(P.status(p, d, T(d, '20:01')), 'missed'); assert.equal(P.status(p, d, T('2026-12-22', '20:01')), 'owed');
  assert.deepEqual(P.sums([p], T('2026-12-22', '21:00')), { risk: 30, owed: 10, pending: 0, done: 0, missed: 1, saved: 0 });
  assert.equal(P.status({ ...p, joker: d }, d, T('2026-12-25', '10:00')), 'joker');
  assert.equal(P.status({ ...p, checks: { [d]: {} } }, d, T('2026-12-25', '10:00')), 'done');
});
test('lever : validation seulement dans l\'heure qui précède', () => {
  const p = pact({ proof: 'time', time: '07:00' });
  assert.equal(P.status(p, '2026-12-23', T('2026-12-23', '05:59')), 'later'); assert.equal(P.status(p, '2026-12-23', T('2026-12-23', '06:01')), 'open');
});
test('lieu', () => {
  const a = { lat: 48.6921, lng: 6.1844 };
  assert.ok(P.placeOk(a, { lat: 48.6925, lng: 6.1844, accuracy: 20 }).ok);
  assert.ok(!P.placeOk(a, { lat: 48.70, lng: 6.1844, accuracy: 20 }).ok); assert.ok(!P.placeOk(a, { ...a, accuracy: 900 }).ok);
});
test('changement d\'heure : aucun jour sauté ni doublé', () => assert.equal(new Set(P.dates(pact({ days: [0, 1, 2, 3, 4, 5, 6], start: '2026-03-25', end: '2026-04-02', created: 0 }))).size, 9));
test('rappels : avant l\'heure, sans les jours prouvés, 60 au plus', () => {
  const now = T('2026-12-21', '09:30'), p = pact({ title: 'salle', checks: { '2026-12-23': {} } }), r = P.reminders([p], now);
  assert.deepEqual(r.filter(x => x.date === '2026-12-21').map(x => new Date(x.at).toTimeString().slice(0, 5)), ['18:00', '19:30', '20:05']);
  assert.ok(!r.some(x => x.date === '2026-12-23')); assert.ok(r.every(x => x.at > now)); assert.match(r[0].body, /photo/);
  const w = P.reminders([pact({ proof: 'time', time: '07:00', created: 0 })], T('2026-12-22', '12:00'));
  assert.deepEqual(w.slice(0, 4).map(x => new Date(x.at).toTimeString().slice(0, 5)), ['21:30', '06:40', '06:55', '07:05']);
  assert.equal(P.reminders([pact({ days: [0, 1, 2, 3, 4, 5, 6], end: '2027-03-20' })], now).length, 60);
});
test('plusieurs engagements : tout ce qui est dû, dans l\'ordre', () => {
  const now = T('2026-12-21', '10:00'), a = pact({ id: 1 }), b = pact({ id: 2, time: '12:00' }), c = pact({ id: 3, days: [2], proof: 'time', time: '07:00' });
  assert.deepEqual(P.due([a, b, c], now).map(x => x.p.id), [2, 1, 3]);
  const kept = pact({ checks: { '2026-12-21': {}, '2026-12-23': {} } });
  assert.equal(P.streak([kept], T('2026-12-24', '10:00')), 2); assert.equal(P.sums([kept], T('2026-12-24', '10:00')).saved, 20);
});
