const assert = require('node:assert/strict');
const test = require('node:test');
const F = require('../demo-state.js');
const Store = require('../demo-store.js');
function environment() {
  const data = new Map(); let tail = Promise.resolve(); let now = new Date(2026, 11, 2, 23, 59, 55).getTime();
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const locks = { request: (_, callback) => { const operation = tail.then(callback); tail = operation.catch(() => {}); return operation; } };
  return { storage, locks, clock: () => now, advance: ms => { now += ms; } };
}
test('two tabs preserve unrelated settings and requests from stale displays', async () => {
  const env = environment(), a = await Store.create(env), b = await Store.create(env);
  await Promise.all([a.mutate(s => { s.rate = 4; }), b.mutate(s => F.request(s, 'dinner', 'request'))]);
  assert.equal(a.read().rate, 4); assert.equal(b.read().requests.length, 1); assert.equal(F.available(a.read()), 22);
});
test('two tabs finishing the same session at midnight award credit once', async () => {
  const env = environment(), a = await Store.create(env), b = await Store.create(env);
  await a.mutate((s, now) => { s.earnedToday = 120; F.start(s, 'demo', now, 'midnight-session'); });
  env.advance(10000);
  const results = await Promise.all([a.mutate((s, now) => F.complete(s, now)), b.mutate((s, now) => F.complete(s, now))]);
  assert.deepEqual(results.map(r => r.result).sort(), [2, null].sort());
  assert.equal(a.read().balance, 44); assert.equal(a.read().earnedToday, 2);
  assert.equal(a.read().session, null);
});
test('concurrent approve and decline resolve exactly once', async () => {
  const env = environment(), a = await Store.create(env), b = await Store.create(env);
  await a.mutate(s => F.request(s, 'dinner', 'request'));
  const results = await Promise.all([a.mutate(s => F.review(s, 'request', true)), b.mutate(s => F.review(s, 'request', false))]);
  assert.equal(results.filter(r => r.result).length, 1); assert.equal(a.read().balance, 22);
  assert.equal(F.available(a.read()), 22); assert.equal(a.read().requests[0].status, 'approved');
});
test('cap reductions apply immediately without clawing back earned stars', async () => {
  const env = environment(), a = await Store.create(env), b = await Store.create(env);
  await a.mutate((s, now) => { s.earnedToday = 50; F.start(s, 'demo', now); });
  await b.mutate(s => { s.cap = 20; }); env.advance(4000);
  assert.equal(a.read().balance, 42); assert.equal(a.read().earnedToday, 50);
  env.advance(6000); // Session ends on the next local date, which gets a new earning limit.
  const complete = await a.mutate((s, now) => F.complete(s, now));
  assert.equal(complete.result, 2); assert.equal(a.read().earnedToday, 2);
});
test('same-day cap changes and subsequent increases do not replay an award', async () => {
  const env = environment(); env.advance(-60000); const a = await Store.create(env);
  await a.mutate((s, now) => { s.earnedToday = 50; F.start(s, 'demo', now); s.cap = 20; }); env.advance(10000);
  assert.equal((await a.mutate((s, now) => F.complete(s, now))).result, 0);
  await a.mutate(s => { s.cap = 120; }); assert.equal((await a.mutate((s, now) => F.complete(s, now))).result, null);
  assert.equal(a.read().balance, 42); assert.equal(a.read().earnedToday, 50);
});
test('reset undo refuses to overwrite newer work', async () => {
  const env = environment(), a = await Store.create(env), b = await Store.create(env);
  const reset = await a.mutate((s, now) => { Object.assign(s, F.initial(now), { revision: s.revision }); });
  await b.mutate(s => { s.rate = 5; });
  const undo = await a.mutate(s => { if (s.revision !== reset.state.revision) return false; Object.assign(s, reset.previous); return true; });
  assert.equal(undo.result, false); assert.equal(a.read().rate, 5);
});
test('without cross-tab locks, separate tabs use isolated temporary progress', async () => {
  const env = environment(); delete env.locks; const a = await Store.create(env), b = await Store.create(env);
  assert.equal(a.shared, false); await a.mutate(s => { s.rate = 5; });
  assert.equal(a.read().rate, 5); assert.equal(b.read().rate, 2);
  assert.equal(env.storage.getItem(Store.key), null);
});
