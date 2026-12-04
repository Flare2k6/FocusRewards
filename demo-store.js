(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./demo-state.js'));
  else root.FocusRewardsStore = factory(root.FocusRewards);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (F) {
  'use strict';
  const key = 'focusrewards-preview-v1';
  const lock = 'focusrewards-preview-state-v1';
  const copy = value => JSON.parse(JSON.stringify(value));
  async function create({ storage, locks, clock = Date.now } = {}) {
    let shared = !!storage && typeof locks?.request === 'function';
    let memory = F.initial(clock());
    try { if (storage) memory = F.restore(storage.getItem(key), clock()); } catch { shared = false; }
    // Probe writes inside the same lock used by every later mutation.
    if (shared) {
      try { await locks.request(lock, () => { const raw = storage.getItem(key); storage.setItem(key, raw ?? JSON.stringify(F.initial(clock()))); }); }
      catch { shared = false; }
    }
    function read() { return shared ? F.restore(storage.getItem(key), clock()) : copy(memory); }
    function commit(update) {
      const now = clock();
      const raw = shared ? storage.getItem(key) : JSON.stringify(memory);
      const current = F.restore(raw, now);
      const previous = copy(current);
      const result = update(current, now);
      if (JSON.stringify(current) !== raw) {
        current.revision = (previous.revision || 0) + 1;
        if (shared) storage.setItem(key, JSON.stringify(current)); else memory = copy(current);
      }
      return { state: current, previous, result };
    }
    let queue = Promise.resolve();
    function mutate(update) {
      if (shared) return locks.request(lock, () => commit(update));
      const operation = queue.then(() => commit(update));
      queue = operation.catch(() => {}); return operation;
    }
    return { key, shared, read, mutate };
  }
  return { create, key };
});
