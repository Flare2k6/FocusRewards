/* Shared-device product preview. Production authorization and accounting belong on a server. */
(async () => {
  'use strict';
  const F = window.FocusRewards;
  const $ = id => document.getElementById(id);
  let storage;
  try { storage = window.localStorage; } catch { /* Private browsing can deny access. */ }
  const store = await window.FocusRewardsStore.create({ storage, locks: window.navigator.locks });
  let state = store.read(), previousState = null, resetRevision = null, noticeTimer;
  const id = () => window.crypto?.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2);
  const selection = () => { const value = document.querySelector('input[name="duration"]:checked').value; return value === 'demo' ? 'demo' : Number(value); };
  async function change(update) {
    try { const result = await store.mutate(update); const earned = result.state.earnedToday > state.earnedToday; state = result.state; render(); if (earned) document.querySelector('focus-journey')?.playStory?.({ celebration: true }); return result; }
    catch { notify('Your change could not be saved. Please try again; saved progress has not been replaced.'); return null; }
  }
  function notify(message, undo = false) {
    clearTimeout(noticeTimer); $('notice-text').textContent = message; $('undo-reset').hidden = !undo; $('notice').hidden = false;
    noticeTimer = setTimeout(() => { $('notice').hidden = true; previousState = null; }, undo ? 12000 : 8000);
  }
  function element(tag, className, text) { const el = document.createElement(tag); if (className) el.className = className; if (text !== undefined) el.textContent = text; return el; }
  function action(text, fn, style = 'button small') { const b = element('button', style, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function switchRole(role, focus = false) {
    for (const name of ['child', 'parent']) { const selected = name === role; $(name + '-tab').setAttribute('aria-selected', String(selected)); $(name + '-tab').tabIndex = selected ? 0 : -1; $(name + '-view').hidden = !selected; }
    if (focus) $(role + '-tab').focus();
  }
  for (const role of ['child', 'parent']) $(role + '-tab').addEventListener('click', () => switchRole(role));
  document.querySelector('.role-switch').addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault(); const target = event.key === 'Home' ? 'child' : event.key === 'End' ? 'parent' : $('child-tab').getAttribute('aria-selected') === 'true' ? 'parent' : 'child'; switchRole(target, true);
  });
  $('review-as-parent').addEventListener('click', () => { switchRole('parent', true); $('parent-tab').scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); });
  function renderTimer() {
    const t = state.session, chosen = selection(), ms = t ? F.remaining(state) : chosen === 'demo' ? 10000 : chosen * 60000;
    const seconds = Math.ceil(ms / 1000);
    $('timer').textContent = Math.floor(seconds / 60).toString().padStart(2, '0') + ':' + (seconds % 60).toString().padStart(2, '0');
    $('duration-options').disabled = !!t;
    $('session-state').textContent = !t ? 'Ready when you are' : t.startedAt === null ? 'Taking a breather' : 'A little room to grow';
    $('start-focus').textContent = !t ? 'Start my focus time' : t.startedAt === null ? 'Continue focusing' : 'Pause for a moment';
    $('end-focus').hidden = !t;
    const potential = t ? t.stars : chosen === 'demo' ? 2 : chosen * state.rate;
    const credit = Math.max(0, Math.min(potential, state.cap - state.earnedToday));
    $('earning-preview').textContent = chosen === 'demo' && !t || t?.duration === 10000 ? '✦ ' + credit + ' demo stars · 10 seconds, just to try it' : '✦ Earn up to ' + credit + ' stars';
    $('timer-caption').textContent = t ? t.startedAt === null ? 'Rest, then return when you’re ready.' : 'Read, play, create. This time is yours.' : 'Choose a little time for yourself.';
    document.querySelector('.garden-scene').classList.toggle('is-focusing', !!t && t.startedAt !== null);
  }
  function renderRewards() {
    const grid = $('reward-grid'); grid.replaceChildren();
    for (const reward of F.rewards) {
      const pending = state.requests.some(r => r.rewardId === reward.id && r.status === 'pending');
      const enough = F.available(state) >= reward.cost;
      const card = element('article', 'reward-card'); card.append(element('div', 'reward-art ' + reward.color, reward.icon), element('h3', '', reward.name), element('p', 'muted', reward.description));
      const row = element('div', 'reward-bottom'); row.append(element('span', 'star-price', '✦ ' + reward.cost));
      const b = action(pending ? 'Requested' : enough ? 'Request reward' : (reward.cost - F.available(state)) + ' more stars', async () => {
        const result = await change(s => F.request(s, reward.id, id()));
        if (!result) return;
        if (!result.result) { notify('This reward is already waiting for review, or your available balance changed.'); return; }
        $('review-as-parent').focus({ preventScroll: true });
        notify(reward.name + ' requested. ' + reward.cost + ' stars reserved for parent review.');
      });
      b.disabled = pending || !enough; b.setAttribute('aria-label', b.textContent + ': ' + reward.name); row.append(b); card.append(row); grid.append(card);
    }
  }
  function renderRequests(parent) {
    const container = $(parent ? 'parent-requests' : 'child-requests'); container.replaceChildren();
    if (!state.requests.length) { const empty = element('div', 'empty-state'); empty.append(element('span', 'empty-icon', '✧'), element('h3', '', parent ? 'All caught up.' : 'Good moments are on the way.'), element('p', 'muted', parent ? 'Reward requests will appear here when your child chooses one.' : 'Request a reward above. You can follow it from review to your family’s moment here.')); container.append(empty); return; }
    for (const r of [...state.requests].reverse()) {
      const reward = F.rewards.find(x => x.id === r.rewardId);
      const row = element('article', 'request-row'); const copy = element('div', 'request-copy'); copy.append(element('h3', '', reward.name), element('p', 'muted', r.cost + ' stars' + (r.status === 'pending' ? ' reserved' : r.status === 'approved' ? ' spent · ready to enjoy' : r.status === 'declined' ? ' · stars released' : ' · enjoyed together'))); row.append(copy);
      row.append(element('span', 'status ' + r.status, { pending: 'Awaiting review', approved: 'Approved', declined: 'Declined', redeemed: 'Enjoyed' }[r.status]));
      if (parent && r.status === 'pending') {
        const actions = element('div', 'request-actions');
        for (const [label, approve] of [['Approve', true], ['Decline', false]]) { const b = action(label, async () => { const result = await change(s => F.review(s, r.id, approve)); if (!result) return; $('parent-tab').focus(); notify(!result.result ? 'This request was already reviewed in another tab.' : approve ? reward.name + ' approved. Stars spent once; the reward is ready to enjoy.' : 'Request declined. Reserved stars are available again.'); }, 'button small ' + (approve ? 'primary' : 'secondary')); b.setAttribute('aria-label', label + ' ' + reward.name); actions.append(b); } row.append(actions);
      }
      if (r.status === 'approved') { const b = action('Mark enjoyed', async () => { const result = await change(s => F.redeem(s, r.id)); if (!result) return; $(parent ? 'parent-tab' : 'child-tab').focus(); notify('A moment well earned. No extra stars were spent.'); }); b.setAttribute('aria-label', 'Mark ' + reward.name + ' enjoyed'); row.append(b); }
      container.append(row);
    }
  }
  function render() {
    F.rollDay(state); const available = F.available(state), pending = state.requests.filter(r => r.status === 'pending').length;
    $('balance').textContent = available; $('reserved-message').textContent = F.reserved(state) ? F.reserved(state) + ' stars reserved for parent review.' : 'A little effort, something to look forward to.';
    $('daily-count').textContent = state.earnedToday + ' / ' + state.cap; $('daily-progress').max = state.cap; $('daily-progress').value = Math.min(state.earnedToday, state.cap);
    $('daily-tip').textContent = state.earnedToday >= state.cap ? 'Daily limit reached. You can still focus just for you.' : (state.cap - state.earnedToday) + ' more stars available to earn today.';
    $('pending-badge').textContent = pending; $('pending-badge').hidden = !pending;
    $('parent-earned').textContent = state.earnedToday; $('parent-available').textContent = available; $('parent-pending').textContent = pending;
    $('star-rate').value = state.rate; $('rate-output').value = state.rate; $('daily-cap').value = state.cap; $('cap-output').value = state.cap;
    $('next-reward-description').textContent = pending ? 'Your request is with your parent. Check its progress below.' : 'Choose a reward below and send a request to your parent.';
    renderTimer(); renderRewards(); renderRequests(false); renderRequests(true);
  }
  $('start-focus').addEventListener('click', async () => {
    const result = await change((s, now) => {
      if (!s.session) { F.start(s, selection(), now, id()); return 'Your session has started. This demo does not monitor other apps.'; }
      if (s.session.startedAt === null) { F.resume(s, now); return 'Your focus time continues.'; }
      const stars = F.complete(s, now);
      if (stars !== null) return 'Session complete! ' + stars + ' stars added.';
      F.pause(s, now); return 'Paused. Take a moment for yourself.';
    });
    if (result) notify(result.result);
  });
  $('end-focus').addEventListener('click', async () => { const result = await change((s, now) => { const stars = F.complete(s, now); s.session = null; return stars; }); if (!result) return; $('start-focus').focus(); notify(result.result !== null ? 'Session complete! ' + result.result + ' stars added.' : 'Session ended. No stars earned or lost. Try again whenever you’re ready.'); });
  document.querySelectorAll('input[name="duration"]').forEach(input => input.addEventListener('change', renderTimer));
  for (const [input, prop] of [['star-rate', 'rate'], ['daily-cap', 'cap']]) $(input).addEventListener('input', () => { const value = Number($(input).value); change((s, now) => { F.complete(s, now); s[prop] = value; }); });
  $('reset-demo').addEventListener('click', async () => { const result = await change((s, now) => { const revision = s.revision; Object.assign(s, F.initial(now), { revision }); }); if (!result) return; previousState = JSON.stringify(result.previous); resetRevision = result.state.revision; notify('Demo reset to its starting stars and settings.', true); });
  $('undo-reset').addEventListener('click', async () => { if (!previousState) return; const saved = previousState, revision = resetRevision; const result = await change((s, now) => { if (s.revision !== revision) return false; Object.assign(s, F.restore(saved, now), { revision: s.revision }); return true; }); previousState = null; if (result) notify(result.result ? 'Your previous demo progress is back.' : 'Progress changed after the reset. Undo would replace newer progress, so it was left intact.'); });
  $('dismiss-notice').addEventListener('click', () => { $('notice').hidden = true; });
  window.addEventListener('storage', event => { if (!store.shared || event.key !== store.key) return; try { state = store.read(); render(); } catch { notify('Could not refresh progress from the other tab.'); } });
  let ticking = false;
  async function tick() {
    if (ticking) return; ticking = true;
    try {
      const result = await store.mutate((s, now) => F.complete(s, now));
      const changed = result.state.revision !== state.revision, earned = result.state.earnedToday > state.earnedToday; state = result.state;
      if (changed) render(); else renderTimer();
      if (earned) document.querySelector('focus-journey')?.playStory?.({ celebration: true });
      if (result.result !== null) notify('A moment well spent. ' + result.result + ' stars added to your jar.');
    } catch { /* Explicit user actions report storage failures without repeated timer alerts. */ }
    finally { ticking = false; }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  $('settings-status').textContent = store.shared ? 'Saved in this browser. Open tabs stay in sync.' : 'Temporary demo: progress stays in this tab until it closes.';
  if (!store.shared) document.querySelector('.preview-note p').textContent = 'A temporary shared-device demo. This tab has its own progress. No real purchases, authentication, or device tracking.';
  render(); if (window.location.hash === '#parent') switchRole('parent'); tick(); setInterval(tick, 500);
})();
