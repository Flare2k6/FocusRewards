const assert = require('node:assert/strict');
const test = require('node:test');
const F = require('../demo-state.js');
const start = new Date(2026, 11, 2, 12).getTime();
test('a completed session awards credit once, including after a reload', () => {
  let s = F.initial(start); F.start(s, 5, start, 'focus-1');
  s = F.restore(JSON.stringify(s), start + 300000);
  assert.equal(F.complete(s, start + 300000), 10);
  assert.equal(F.complete(s, start + 400000), null); assert.equal(s.balance, 52);
});
test('pause excludes break time and a resumed session finishes correctly', () => {
  const s = F.initial(start); F.start(s, 5, start); F.pause(s, start + 60000);
  assert.equal(F.remaining(s, start + 900000), 240000);
  F.resume(s, start + 900000); assert.equal(F.complete(s, start + 1139999), null);
  assert.equal(F.complete(s, start + 1140000), 10);
});
test('daily limit clips an award, and a new day permits earning again', () => {
  const s = F.initial(start); s.earnedToday = 118; F.start(s, 5, start);
  assert.equal(F.complete(s, start + 300000), 2);
  F.start(s, 'demo', start + 400000); assert.equal(F.complete(s, start + 410000), 0);
  const nextDay = new Date(2026, 11, 3, 12).getTime(); F.start(s, 'demo', nextDay);
  assert.equal(F.complete(s, nextDay + 10000), 2); assert.equal(s.earnedToday, 2);
});
test('a star rate change leaves an existing session award unchanged', () => {
  const s = F.initial(start); F.start(s, 5, start); s.rate = 5;
  assert.equal(F.complete(s, start + 300000), 10); F.start(s, 5, start + 400000);
  assert.equal(F.complete(s, start + 700000), 25);
});
test('pending requests reserve stars and repeated approval never spends twice', () => {
  const s = F.initial(start); assert.equal(F.request(s, 'dinner', 'req-1'), true);
  assert.equal(s.balance, 42); assert.equal(F.available(s), 22);
  assert.equal(F.request(s, 'dinner', 'req-2'), false); assert.equal(F.request(s, 'movie', 'req-3'), false);
  assert.equal(F.review(s, 'req-1', true), true); assert.equal(s.balance, 22);
  assert.equal(F.review(s, 'req-1', true), false); assert.equal(F.review(s, 'req-1', false), false);
  assert.equal(F.redeem(s, 'req-1'), true); assert.equal(F.redeem(s, 'req-1'), false); assert.equal(s.balance, 22);
});
test('declining releases a reservation without changing the balance', () => {
  const s = F.initial(start); F.request(s, 'dinner', 'req-1'); F.review(s, 'req-1', false);
  assert.equal(s.balance, 42); assert.equal(F.available(s), 42); assert.equal(F.request(s, 'dinner', 'req-2'), true);
});
test('corrupt and overspent saved state recovers safely', () => {
  assert.deepEqual(F.restore('{broken', start), F.initial(start));
  const s = F.initial(start); F.request(s, 'dinner', 'req-1'); s.balance = 2;
  assert.deepEqual(F.restore(JSON.stringify(s), start), F.initial(start));
  s.balance = 42; s.session = { duration: -1 };
  assert.deepEqual(F.restore(JSON.stringify(s), start), F.initial(start));
});
test('a background callback after midnight respects the day the timer actually finished', () => {
  const before = new Date(2026, 11, 2, 23, 59, 40).getTime();
  const after = new Date(2026, 11, 3, 0, 1).getTime();
  let s = F.initial(before); s.earnedToday = 120; F.start(s, 'demo', before);
  s = F.restore(JSON.stringify(s), after);
  assert.equal(F.complete(s, after), 0); assert.equal(s.balance, 42); assert.equal(s.earnedToday, 0);
  assert.equal(F.complete(s, after), null);
});
test('delayed credit for yesterday is separate from today’s daily earnings', () => {
  const before = new Date(2026, 11, 2, 23, 59, 40).getTime();
  const after = new Date(2026, 11, 3, 0, 1).getTime();
  let s = F.initial(before); F.start(s, 'demo', before);
  s = F.restore(JSON.stringify(s), after);
  assert.equal(F.complete(s, after), 2); assert.equal(s.balance, 44); assert.equal(s.earnedToday, 0);
  assert.equal(s.dayHistory['2026-12-2'].earned, 2);
});
