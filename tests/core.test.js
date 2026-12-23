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
  assert.deepEqual(P.sums([p], T('2026-12-22', '21:00')), { risk: 30, owed: 10, pending: 0, done: 0, missed: 1 });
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
