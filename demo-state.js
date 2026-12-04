(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FocusRewards = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const rewards = Object.freeze([
    { id: 'dinner', name: 'Pick family dinner', cost: 20, icon: '◒', color: 'peach', description: 'Your choice. Everyone around the table.' },
    { id: 'movie', name: 'Family movie night', cost: 60, icon: '▸', color: 'lavender', description: 'A good movie and your favorite people.' },
    { id: 'smoothie', name: 'Smoothies together', cost: 80, icon: '❋', color: 'pink', description: 'A little treat and a little time together.' },
    { id: 'picnic', name: 'Bike ride & picnic', cost: 120, icon: '✿', color: 'mint', description: 'Fresh air, a favorite route, and snacks.' }
  ]);
  function dayKey(now) { const d = new Date(now); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); }
  function initial(now = Date.now()) { return { version: 1, revision: 0, balance: 42, earnedToday: 0, day: dayKey(now), dayHistory: {}, rate: 2, cap: 120, session: null, requests: [] }; }
  const integer = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  function restore(raw, now = Date.now()) {
    try {
      const s = JSON.parse(raw);
      if (!s || s.version !== 1 || !integer(s.balance, 0, 1000000) || !integer(s.earnedToday, 0, 1000000) || !integer(s.rate, 1, 5) || !integer(s.cap, 20, 200) || typeof s.day !== 'string' || !/^\d{4}-\d{1,2}-\d{1,2}$/.test(s.day) || !Array.isArray(s.requests) || s.requests.length > 1000) return initial(now);
      if (s.revision === undefined) s.revision = 0;
      if (!integer(s.revision, 0, Number.MAX_SAFE_INTEGER)) return initial(now);
      if (s.dayHistory === undefined) s.dayHistory = {};
      if (!s.dayHistory || Array.isArray(s.dayHistory) || typeof s.dayHistory !== 'object' || Object.keys(s.dayHistory).length > 31 || Object.entries(s.dayHistory).some(([day, record]) => !/^\d{4}-\d{1,2}-\d{1,2}$/.test(day) || !record || !integer(record.earned, 0, 1000000) || !integer(record.cap, 20, 200))) return initial(now);
      const ids = new Set();
      for (const r of s.requests) {
        const reward = rewards.find(x => x.id === r.rewardId);
        if (!reward || typeof r.id !== 'string' || ids.has(r.id) || r.cost !== reward.cost || !['pending', 'approved', 'declined', 'redeemed'].includes(r.status)) return initial(now);
        ids.add(r.id);
      }
      if (s.session) {
        const t = s.session;
        if (typeof t.id !== 'string' || ![10000, 300000, 900000, 1500000].includes(t.duration) || !Number.isFinite(t.remaining) || t.remaining < 0 || t.remaining > t.duration || !(t.startedAt === null || Number.isFinite(t.startedAt)) || !integer(t.stars, 0, 125)) return initial(now);
        if (t.capAtStart !== undefined && !integer(t.capAtStart, 20, 200) || t.finishedAt !== undefined && !Number.isFinite(t.finishedAt)) return initial(now);
      }
      if (reserved(s) > s.balance) return initial(now);
      rollDay(s, now); return s;
    } catch { return initial(now); }
  }
  function rollDay(s, now = Date.now()) {
    if (s.day !== dayKey(now)) {
      s.dayHistory[s.day] = { earned: s.earnedToday, cap: s.cap };
      while (Object.keys(s.dayHistory).length > 31) delete s.dayHistory[Object.keys(s.dayHistory)[0]];
      s.day = dayKey(now); s.earnedToday = 0;
    }
  }
  function reserved(s) { return s.requests.filter(r => r.status === 'pending').reduce((sum, r) => sum + r.cost, 0); }
  function available(s) { return s.balance - reserved(s); }
  function remaining(s, now = Date.now()) { return s.session ? Math.max(0, s.session.remaining - (s.session.startedAt === null ? 0 : Math.max(0, now - s.session.startedAt))) : 0; }
  function start(s, minutes, now = Date.now(), id = String(now)) {
    rollDay(s, now);
    if (s.session || ![5, 15, 25, 'demo'].includes(minutes)) return false;
    const duration = minutes === 'demo' ? 10000 : minutes * 60000;
    s.session = { id, duration, remaining: duration, startedAt: now, stars: minutes === 'demo' ? 2 : minutes * s.rate, capAtStart: s.cap };
    return true;
  }
  function pause(s, now = Date.now()) { if (!s.session || s.session.startedAt === null) return false; const due = s.session.startedAt + s.session.remaining; s.session.remaining = remaining(s, now); if (!s.session.remaining) s.session.finishedAt = due; s.session.startedAt = null; return true; }
  function resume(s, now = Date.now()) { if (!s.session || s.session.startedAt !== null) return false; s.session.startedAt = now; return true; }
  function complete(s, now = Date.now()) {
    rollDay(s, now);
    if (!s.session || remaining(s, now) > 0) return null;
    const finishedAt = s.session.startedAt === null ? s.session.finishedAt ?? now : s.session.startedAt + s.session.remaining;
    const finishedDay = dayKey(finishedAt);
    const record = finishedDay === s.day ? { earned: s.earnedToday, cap: s.cap } : s.dayHistory[finishedDay] || { earned: 0, cap: s.session.capAtStart || s.cap };
    const stars = Math.max(0, Math.min(s.session.stars, record.cap - record.earned));
    s.balance += stars;
    if (finishedDay === s.day) s.earnedToday += stars;
    else { s.dayHistory[finishedDay] = { earned: record.earned + stars, cap: record.cap }; while (Object.keys(s.dayHistory).length > 31) delete s.dayHistory[Object.keys(s.dayHistory)[0]]; }
    s.session = null; return stars;
  }
  function request(s, rewardId, id) {
    const reward = rewards.find(r => r.id === rewardId);
    if (!reward || s.requests.length >= 1000 || s.requests.some(r => r.id === id || r.rewardId === rewardId && r.status === 'pending') || available(s) < reward.cost) return false;
    s.requests.push({ id, rewardId, cost: reward.cost, status: 'pending' }); return true;
  }
  function review(s, id, approve) {
    const r = s.requests.find(x => x.id === id);
    if (!r || r.status !== 'pending' || approve && s.balance < r.cost) return false;
    if (approve) s.balance -= r.cost;
    r.status = approve ? 'approved' : 'declined'; return true;
  }
  function redeem(s, id) { const r = s.requests.find(x => x.id === id); if (!r || r.status !== 'approved') return false; r.status = 'redeemed'; return true; }
  return { rewards, initial, restore, rollDay, reserved, available, remaining, start, pause, resume, complete, request, review, redeem };
});
