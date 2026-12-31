const test = require('node:test');
const assert = require('node:assert');
const P = require('../core.js');
const Monetization = require('../monetization.js');

// Provide lightweight in-memory localStorage for Node tests
const store = new Map();
global.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k)
};

test('free tier enforces 2 active pacts and Pro unlocks unlimited', async () => {
  Monetization.resetForTests();
  assert.equal(Monetization.isPro(), false);
  assert.equal(Monetization.canCreatePact(0).allowed, true);
  assert.equal(Monetization.canCreatePact(1).allowed, true);
  assert.equal(Monetization.canCreatePact(2).allowed, false);

  const sub = await Monetization.subscribe('yearly', Date.UTC(2026, 11, 1));
  assert.equal(sub.ok, true);
  assert.equal(Monetization.isPro(), true);
  assert.equal(Monetization.canCreatePact(10).allowed, true);

  const res = await Monetization.restorePurchases();
  assert.equal(res.ok, true);
  assert.equal(res.restored, true);
});

test('rewarded ad grants 1 extra monthly joker in free tier and core recognizes jokers array', async () => {
  Monetization.resetForTests();
  const dec = Date.UTC(2026, 11, 21);
  assert.equal(Monetization.canClaimRewardedJoker(dec), true);
  const first = await Monetization.watchRewardedAdForJoker(dec);
  assert.equal(first.ok, true);
  assert.equal(Monetization.canClaimRewardedJoker(dec), false);
  const second = await Monetization.watchRewardedAdForJoker(dec);
  assert.equal(second.ok, false);

  // Next month resets allowance
  const jan = Date.UTC(2027, 0, 5);
  assert.equal(Monetization.canClaimRewardedJoker(jan), true);

  // Core status handles extra jokers array alongside single joker
  const p = {
    id: 1, title: 'gym', stake: 10, proof: 'photo', days: [1, 3],
    start: '2026-12-21', end: '2026-12-30', time: '20:00',
    created: new Date('2026-12-21T09:00:00').getTime(),
    checks: {}, joker: '2026-12-21', jokers: ['2026-12-23']
  };
  assert.equal(P.status(p, '2026-12-21', new Date('2026-12-25T10:00:00').getTime()), 'joker');
  assert.equal(P.status(p, '2026-12-23', new Date('2026-12-25T10:00:00').getTime()), 'joker');
});
