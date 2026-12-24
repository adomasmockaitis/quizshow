'use strict';
/* ============================================================
   QUIZSHOW – Handy
   Rollen: 👑 Leiter (steuert alles, sieht die Lösungen) oder Team-Handy.
   Teams werden am Handy gegründet; vor dem Spielstart kann man wechseln, danach nicht mehr.
   ============================================================ */
const $ = s => document.querySelector(s);
const num = v => Number(v) || 0;
const col = v => /^#[0-9a-f]{3,8}$/i.test(v || '') ? v : '#fff';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const EMOJIS = ['🦊','🐼','🦁','🐸','🐙','🦄','🐧','🐯','🐨','🐵','🦖','🐝','🦉','🐢','🐬','🦩','🍕','🌮','🚀','⚡','🔥','🌈','🎸','👑'];
const cid = localStorage.getItem('qs-cid') || (() => { const v = Math.random().toString(36).slice(2, 10); localStorage.setItem('qs-cid', v); return v; })();
let link = null, code = '', tid = null, wantLead = false, st = null, L = {}, viewKey = '', pending = {};
const ui = { create: false, emoji: null, panel: null };   // lokale Anzeige: Team gründen, Leiter-Unterfenster
const timers = {};

/* ---------- Sprache ---------- */
function renderLangs() {
  $('#langs').innerHTML = LANGS.map(l => `<button class="${l.id === LANG ? 'on' : ''}" data-l="${l.id}" title="${l.name}">${l.id.toUpperCase()}</button>`).join('');
}
$('#langs').onclick = e => {
  const b = e.target.closest('[data-l]'); if (!b) return;
  setLang(b.dataset.l); renderLangs(); document.title = t('app.title') + ' 📱'; viewKey = ''; render(); setInfo();
};

/* ---------- Grundlagen ---------- */
const view = id => ['v-join', 'v-main'].forEach(v => $('#' + v).hidden = v !== id);
const vibrate = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };
function status(txt) { $('#status').hidden = !txt; $('#status').textContent = txt || ''; }
const send = e => link && link.send(e);
const cmd = (c, extra = {}) => { vibrate(20); send({ t: 'cmd', cmd: c, ...extra }); };
function setInfo() { if (link) link.setInfo({ tid: wantLead ? null : tid, role: wantLead ? 'lead' : 'team', lang: LANG }); }
const store = () => { localStorage.setItem('qs-phone-tid-' + code, tid || ''); localStorage.setItem('qs-phone-lead-' + code, wantLead ? '1' : ''); };

async function join(c) {
  code = (c || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  if (code.length !== 4) return;
  $('#join-err').hidden = true; status(t('h.connecting'));
  if (link) { try { link.close(); } catch {} link = null; }
  try { link = await Net.join(code, cid); } catch { link = null; }
  status('');
  if (!link) { view('v-join'); $('#join-err').textContent = t('h.wrongCode'); $('#join-err').hidden = false; return; }
  localStorage.setItem('qs-phone-room', code);
  history.replaceState(null, '', '?r=' + code);
  tid = localStorage.getItem('qs-phone-tid-' + code) || null;
  wantLead = localStorage.getItem('qs-phone-lead-' + code) === '1';
  link.onConn(ok => status(ok ? '' : t('h.offline')));
  if (link.onGone) link.onGone(gone => status(gone ? t('h.hostGone') : ''));
  link.onState(s => { st = s; render(); });
  link.onMedia('lead', v => { L = v || {}; render(); });
  link.onMedia('puzzle', p => { puzzle.set(p); });
  setInfo();
  if (wantLead) send({ t: 'claim' });
}
$('#join').onclick = () => join($('#code').value);
$('#code').addEventListener('keydown', e => { if (e.key === 'Enter') join($('#code').value); });

/* ---------- Hauptanzeige ---------- */
const inLobby = () => ['lobby', 'home', 'local'].includes(st?.screen);
const isLead = () => !!st && st.lead === cid;
const teamName = i => st.teams[i] ? esc(st.teams[i].emoji) + ' ' + esc(st.teams[i].name) : '?';
const msg = (icon, text, sub) => `<div class="ph-msg"><div class="i">${icon}</div><div class="t">${text}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div>`;

function render() {
  if (!st) return;
  if (st.theme) document.documentElement.dataset.theme = st.theme;
  view('v-main');
  // Leiter-Wunsch, aber jemand anderes ist Leiter → zurück zur Auswahl
  if (wantLead && st.lead && st.lead !== cid && st.leadOn) { wantLead = false; store(); setInfo(); }
  const lead = isLead();
  const myIdx = lead ? -1 : st.teams.findIndex(x => x.id && x.id === tid);
  // Team wurde entfernt → zurück zur Auswahl (ein gerade gegründetes Team braucht kurz, bis es ankommt)
  const fresh = pending.made === tid && Date.now() - pending.madeAt < 6000;
  if (myIdx >= 0 && pending.made === tid) delete pending.made;
  if (!lead && tid && myIdx < 0 && !fresh && st.screen !== 'local') { tid = null; store(); setInfo(); }

  // Kopfzeile: eigene Rolle (Wechseln nur vor dem Spiel)
  const me = $('#me'), canSwitch = inLobby();
  if (lead) {
    me.style.setProperty('--tc', 'var(--gold)');
    me.innerHTML = `<span class="e">👑</span><b>${t('l.title')}</b>${canSwitch ? `<button class="ph-switch" id="switch" title="${esc(t('l.release'))}" aria-label="${esc(t('l.release'))}">⇄</button>` : ''}`;
  } else if (myIdx >= 0) {
    const m = st.teams[myIdx];
    me.style.setProperty('--tc', col(m.color));
    me.innerHTML = `<span class="e">${esc(m.emoji)}</span><b>${esc(m.name)}</b><span class="s">${num(m.score)}</span>${canSwitch ? `<button class="ph-switch" id="switch" title="${esc(t('h.changeTeam'))}" aria-label="${esc(t('h.changeTeam'))}">⇄</button>` : ''}`;
  }
  me.hidden = !lead && myIdx < 0;

  let k, html;
  if (st.screen === 'local') { k = 'local'; html = msg('💻', t('h.localMode')); }
  else if (lead) [k, html] = renderLead();
  else if (myIdx < 0 && tid && pending.made === tid) [k, html] = ['making', msg('⏳', t('h.connecting'))];
  else if (myIdx < 0) [k, html] = renderChoose();
  else [k, html] = renderTeam(myIdx);

  if (k !== viewKey) {
    if (!k.startsWith('fw')) delete pending.wager;
    if (!k.startsWith('fq')) delete pending.answer;
    if (!k.startsWith('c')) delete pending.color;
    if (!k.startsWith('qa')) delete pending.buzz;
    viewKey = k;
    $('#body').innerHTML = html;
    if ($('#pc')) colorUI();
  }
}

/* ---------- Rolle wählen / Team gründen ---------- */
function renderChoose() {
  const taken = st.lead && st.leadOn && st.lead !== cid;
  if (ui.create && st.screen === 'lobby') {
    const em = ui.emoji || EMOJIS.find(e => !st.teams.some(x => x.emoji === e)) || EMOJIS[0];
    ui.emoji = em;
    return ['create', `
      <div class="ph-big-title">${t('h.newTeam')}</div>
      <input class="ph-text" id="tn" maxlength="24" placeholder="${esc(t('h.teamNamePh'))}" autocomplete="off" enterkeyhint="done">
      <div class="ph-label">${t('h.pickEmoji')}</div>
      <div class="ph-emojis">${EMOJIS.map(e => `<button data-em="${e}" class="${e === em ? 'on' : ''}">${e}</button>`).join('')}</div>
      <button class="btn gold big" id="tc">${t('h.createTeam')}</button>
      <button class="btn link ph-back" id="tb">${t('h.back')}</button>`];
  }
  ui.create = false;
  const canJoin = ['lobby', 'board', 'winner'].includes(st.screen);
  const teams = canJoin ? st.teams.filter(x => x.id) : [];
  return ['choose' + JSON.stringify([taken, teams.map(x => [x.id, x.name, x.emoji, x.members]), st.screen]), `
    <button class="ph-role" id="claim" ${taken ? 'disabled' : ''}>
      <span class="i">👑</span><span><b>${t('h.iAmLead')}</b><small>${taken ? t('h.leadTaken') : t('h.leadInfo')}</small></span>
    </button>
    <div class="ph-label">${teams.length ? t('h.orJoin') : st.screen === 'lobby' ? t('h.firstTeam') : t('h.waitLobby')}</div>
    <div class="ph-teams">${teams.map(x => `<button class="ph-team" data-tid="${esc(x.id)}" style="--tc:${col(x.color)}"><span>${esc(x.emoji)}</span><b>${esc(x.name)}</b><small>📱 ${num(x.members)}</small></button>`).join('')}</div>
    ${st.screen === 'lobby' ? `<button class="btn gold big" id="create">${t('h.newTeam')}</button>` : ''}`];
}

/* ---------- Team-Handy ---------- */
function renderTeam(team) {
  const me = st.teams[team], q = st.q, F = st.final;
  if (st.screen === 'lobby') return ['lobby' + me.members, msg(esc(me.emoji), t('h.inTeam', { team: esc(me.name) }), t('h.waitStart'))];
  if (st.screen === 'home') return ['home', msg('⏳', t('h.menu'))];
  if (st.screen === 'winner') return ['win' + st.winners, msg('🏆', t('h.gameOver'), (st.winners || []).map(i => t('h.winner', { team: teamName(i) })).join('<br>'))];
  if (F) {
    if (F.phase === 'wager') {
      if (F.wagered.includes(team)) delete pending.wager;
      const done = F.wagered.includes(team) || pending.wager;
      return ['fw' + done, done ? msg('✔', t('h.wagerSent')) : `
        <div class="ph-big-title">${t('h.final')}</div>
        <div class="ph-sub">${esc(F.cat || '')}</div>
        <label class="ph-label">${t('h.wager')}</label>
        <div class="ph-wager"><b id="wv">0</b><small>/ ${num(F.max[team])}</small></div>
        <input type="range" id="wr" min="0" max="${num(F.max[team])}" step="1" value="0">
        <div class="ph-row"><button class="btn ghost" data-w="0">0</button><button class="btn ghost" data-w="half">½</button><button class="btn ghost" data-w="all">${t('h.all')}</button></div>
        <button class="btn gold big" id="ws">${t('h.wagerSend')}</button>`];
    }
    if (F.phase === 'question') {
      if (F.answered.includes(team)) delete pending.answer;
      const done = F.answered.includes(team) || pending.answer;
      return ['fq' + done, `<div class="ph-q">${esc(F.text)}</div>` + (done ? msg('✔', t('h.answerSent')) : `
        <input class="ph-text" id="at" maxlength="80" placeholder="${esc(t('h.answerPh'))}" enterkeyhint="send">
        <button class="btn gold big" id="as">${t('h.answerSend')}</button>`)];
    }
    return ['fj', msg('📺', t('h.lookTv'))];
  }
  if (q && q.type === 'color') {
    if (q.phase === 'color') {
      if (q.guessed.includes(team)) delete pending.color;   // angekommen (nach „Rückgängig“ darf neu getippt werden)
      const done = q.guessed.includes(team) || q.skipped.includes(team) || pending.color;
      return ['c' + done + q.cat + q.pts, done ? msg('🎨', t('h.colorSent')) : `
        <div class="ph-q">${esc(q.text)}</div>
        <div class="ph-stage"><canvas id="pc"></canvas></div>
        <div class="cg-swatch ph-swatch" id="psw"></div>
        <label class="cg-slider">${t('cg.hue')}<input type="range" id="ph-h" min="0" max="360"></label>
        <label class="cg-slider">${t('cg.sat')}<input type="range" id="ph-s" min="0" max="100"></label>
        <label class="cg-slider">${t('cg.light')}<input type="range" id="ph-l" min="0" max="100"></label>
        <button class="btn gold big" id="cs">${t('h.colorSend')}</button>`];
    }
    return ['xd' + q.phase, msg('📺', t('h.lookTv'), q.phase === 'shown' ? t('h.colorShown') : '')];
  }
  const qText = q => q.text ? esc(q.text) : q.img ? t('h.lookImg') : '';
  if (q) {
    if (q.phase === 'answer') {
      if (q.answering !== team && pending.buzz) return ['qa' + q.answering + 'late', msg('😅', t('h.tooLate', { team: teamName(q.answering) }))];
      return ['qa' + q.answering, q.answering === team ? msg('🎤', t('h.youAnswer'), qText(q)) : msg('⏳', t('h.answering', { team: teamName(q.answering) }), qText(q))];
    }
    if (q.phase === 'steal') {
      const out = q.attempted.includes(team);
      return ['qs' + out + q.attempted.length, out ? msg('🙊', t('h.done')) : `<div class="ph-q">${qText(q)}</div><button class="ph-buzz" id="bz" style="--tc:${col(me.color)}"><span>${t('h.buzz')}</span></button>`];
    }
    return ['qd', msg('📺', t('h.lookTv'))];
  }
  if (st.screen === 'board') {
    if (st.rolling) return ['roll', msg('🎲', t('h.rolling'))];
    const mine = st.turn === team;
    return ['b' + mine + st.turn + JSON.stringify(st.board.map(c => c.tiles.map(x => x[1] ? 1 : 0))),
      mine ? `<div class="ph-big-title">${t('h.yourPick')}</div>${boardHTML()}` : msg('👀', t('h.otherPick', { team: teamName(st.turn) }))];
  }
  return ['wait', msg('⏳', t('h.wait'))];
}
const boardHTML = () => `<div class="ph-board" style="--nc:${st.board.length};--nq:${st.board[0].tiles.length}">
  ${st.board.map((c, ci) => `<div class="ph-cat" lang="${LANG}" style="--r:${ci + 1}">${esc(c.name)}</div>`).join('')}
  ${st.board.map((c, ci) => c.tiles.map((x, qi) => `<button class="ph-tile" data-c="${ci}" data-q="${qi}" style="--r:${ci + 1};--q:${qi + 2}" ${x[1] ? 'disabled' : ''}>${x[1] ? '' : num(x[0])}</button>`).join('')).join('')}
</div>`;

/* ---------- Leiter-Handy ---------- */
const undoBtn = () => L.canUndo ? `<button class="btn link ph-back" data-cmd="undo">${t('b.undo')}</button>` : '';
function renderLead() {
  const key = html => ['L' + JSON.stringify([st, L, ui.panel]), html];
  if (st.screen === 'home') return key(`
    <div class="ph-big-title">${t('l.home')}</div>
    <div class="ld-stack">
      ${L.resume ? `<button class="btn gold big" data-cmd="resume">${t('setup.resume')}</button>` : ''}
      <button class="btn ${L.resume ? 'ghost' : 'gold'} big" data-cmd="lobby" ${L.running ? 'data-ask="l.newAsk"' : ''}>${t('l.newRound')}</button>
    </div>`);
  if (st.screen === 'lobby') {
    const R = L.rules || {};
    const seg = (name, opts, val) => `<div class="ld-seg" data-rule="${name}">${opts.map(([v, l]) => `<button class="${String(v) === String(val) ? 'on' : ''}" data-v="${v}">${l}</button>`).join('')}</div>`;
    return key(`
      <div class="ld-lobby">
        <div class="ph-label">${t('l.teams', { n: st.teams.length })}</div>
        <div class="ld-teams">${st.teams.length ? st.teams.map(x => `<div class="ld-team" style="--tc:${col(x.color)}"><span>${esc(x.emoji)}</span><b>${esc(x.name)}</b><small>📱 ${num(x.members)}</small><button data-kick="${esc(x.id)}" data-ask="l.kickAsk" aria-label="${esc(t('l.kick'))}">✕</button></div>`).join('') : `<p class="ph-sub">${t('l.noTeams')}</p>`}</div>
        <div class="ld-rules">
          <div class="ld-rule"><span>${t('l.rTimer')}</span>${seg('timer', [[0, t('s.off')], [15, '15'], [30, '30'], [45, '45'], [60, '60']], R.timer)}</div>
          <div class="ld-rule"><span>${t('l.rJokers')}</span>${seg('jokers', [[0, t('s.off')], [1, '1'], [2, '2'], [3, '3']], R.jokers)}</div>
          <div class="ld-rule"><span>${t('l.rFinal')}</span>${seg('final', [[0, t('s.off')], [1, t('s.on')]], R.final ? 1 : 0)}</div>
        </div>
      </div>
      <button class="btn gold big" data-cmd="start" ${st.teams.length ? '' : 'disabled'}>${t('l.start')}</button>
      <button class="btn link ph-back" data-cmd="home">${t('lobby.back')}</button>`);
  }
  if (st.screen === 'winner') {
    const order = st.teams.map((x, i) => i).sort((a, b) => st.teams[b].score - st.teams[a].score);
    return key(`
      <div class="ph-big-title">🏆 ${t('h.gameOver')}</div>
      <ol class="ld-rank">${order.map(i => `<li style="--tc:${col(st.teams[i].color)}"><span>${teamName(i)}</span><b>${num(st.teams[i].score)}</b></li>`).join('')}</ol>
      <div class="ld-stack">
        ${L.backToBoard ? `<button class="btn ghost" data-cmd="back">${t('w.back')}</button>` : ''}
        <button class="btn gold big" data-cmd="newGame">${t('w.new')}</button>
        <button class="btn ghost" data-cmd="home">${t('b.menu')}</button>
      </div>
      ${undoBtn()}`);
  }
  if (st.final) return key(leadFinal());
  if (st.q) return key(leadQ());
  if (st.rolling) return key(msg('🎲', t('h.rolling')));
  return key(leadBoard());
}
function leadBoard() {
  if (ui.panel === 'adj') return `
    <div class="ph-big-title">${t('b.adjust')}</div>
    <div class="ld-adj">${st.teams.map((x, i) => `<div class="ld-adj-row" style="--tc:${col(x.color)}"><b>${teamName(i)}</b><span>${num(x.score)}</span>
      <div>${[-100, -50, 50, 100].map(v => `<button data-adj="${i}" data-v="${v}">${v > 0 ? '+' : '−'}${Math.abs(v)}</button>`).join('')}</div></div>`).join('')}</div>
    <button class="btn gold big" data-panel="">${t('p.close')}</button>`;
  if (ui.panel === 'end') return `
    <div class="ph-msg"><div class="i">🏁</div><div class="t">${L.finalReady ? t('b.endFinalAsk') : t('b.endAsk')}</div></div>
    <div class="ld-stack">
      ${L.finalReady ? `<button class="btn gold big" data-cmd="end" data-final="1">${t('b.toFinal')}</button><button class="btn ghost big" data-cmd="end">${t('b.toWinner')}</button>`
        : `<button class="btn gold big" data-cmd="end">${t('b.end')}</button>`}
      <button class="btn link ph-back" data-panel="">${t('d.cancel')}</button>
    </div>`;
  return `
    <div class="ld-turn">${t('l.turn', { team: teamName(st.turn) })}<small>${t('l.open', { n: num(L.open), total: num(L.total) })}</small></div>
    ${boardHTML()}
    <div class="ld-actions">
      <button class="btn ghost" data-cmd="skip">${t('b.skip')}</button>
      <button class="btn ghost" data-panel="adj">${t('b.adjust')}</button>
      <button class="btn ghost" data-cmd="undo" ${L.canUndo ? '' : 'disabled'}>${t('b.undo')}</button>
      <button class="btn danger" data-panel="end">${t('b.end')}</button>
    </div>
    <button class="btn link ph-back" data-cmd="home">${t('l.pause')}</button>`;
}
const ansBox = Q => `<div class="ld-ans"><small>${t('q.solution')}</small>${esc(Q.a || (Q.aimg ? '' : '–'))}${Q.aimg ? `<i>${t('l.ansImg')}</i>` : ''}</div>`;
function leadQ() {
  const q = st.q, Q = L.q || {};
  const head = `<div class="ld-head"><span>${esc(q.cat)}</span><b class="${q.joker ? 'joker' : ''}">${q.joker ? '🃏 ' : ''}${num(q.pts)}</b></div>`;
  const text = q.text ? `<div class="ph-q">${esc(q.text)}</div>` : q.img ? `<div class="ph-sub">${t('l.imgQ')}</div>` : '';
  if (q.type === 'color') {
    if (Q.noImg) return head + msg('🖼', t('q.noImg')) + `<button class="btn gold big" data-qa="cancel">${t('q.close')}</button>`;
    if (q.phase === 'color') {
      const all = st.teams.map((x, i) => i);
      const left = all.filter(i => !q.guessed.includes(i) && !q.skipped.includes(i)).length;
      return head + text + `
        <div class="ld-list">${all.map(i => `<div style="--tc:${col(st.teams[i].color)}">${q.guessed.includes(i) ? '✔' : q.skipped.includes(i) ? '–' : '📱 …'} ${teamName(i)}</div>`).join('')}</div>
        <button class="btn gold big" data-cmd="colorDone" ${left ? 'data-ask="l.resolveAsk"' : ''}>${t('l.resolve')}</button>
        ${Q.canCancel ? `<button class="btn link ph-back" data-qa="cancel">${t('q.cancel')}</button>` : ''}`;
    }
    if (q.phase === 'shown') return head + `<div class="ld-msg">${t('l.colorShown')}</div><button class="btn gold big" data-qa="reveal">${t('cg.reveal')}</button>` + undoBtn();
    return head + `<div class="ld-msg">${esc(Q.msg || '')}</div><button class="btn gold big" data-qa="next">${t('q.next')}</button>` + undoBtn();
  }
  const ans = ansBox(Q);
  const tm = Q.timer ? `<div class="ld-timer">${Q.timer.up ? `<span>${t('q.timeUp')}</span>` : `<button class="btn ghost sm" data-timer="${Q.timer.paused ? 'resume' : 'pause'}">${Q.timer.paused ? t('l.tResume') : t('l.tPause')}</button>`}<button class="btn ghost sm" data-timer="restart">${t('l.tRestart')}</button></div>` : '';
  if (q.phase === 'answer') return head + text + ans + `
    <div class="ld-who">${q.attempted.length ? t('l.steals', { team: teamName(q.answering) }) : t('l.answers', { team: teamName(q.answering) })}</div>
    ${tm}
    <div class="ld-rw"><button class="btn green big" data-qa="right">${t('q.right')}</button><button class="btn red big" data-qa="wrong">${t('q.wrong')}</button></div>
    ${Q.canCancel ? `<button class="btn link ph-back" data-qa="cancel">${t('q.cancel')}</button>` : undoBtn()}`;
  if (q.phase === 'steal') {
    const left = st.teams.map((x, i) => i).filter(i => !q.attempted.includes(i));
    return head + text + ans + `
      <div class="ld-who">${esc(Q.msg || '')}<small>${t('l.stealHint')}</small></div>
      <div class="ld-buzz">${left.map(i => `<button class="btn ghost" data-buzz="${i}" style="--tc:${col(st.teams[i].color)}">🔔 ${teamName(i)}</button>`).join('')}</div>
      <button class="btn gold big" data-qa="nobody">${t('q.nobody')}</button>${undoBtn()}`;
  }
  return head + text + ans + `<div class="ld-msg">${esc(Q.msg || '')}</div><button class="btn gold big" data-qa="next">${t('q.next')}</button>` + undoBtn();
}
function leadFinal() {
  const F = st.final, X = L.final || {}, all = st.teams.map((x, i) => i);
  const head = `<div class="ld-head"><span>${t('f.title')}</span><b>${esc(F.cat || '')}</b></div>`;
  const has = (o, i) => !!o && Object.prototype.hasOwnProperty.call(o, i);
  if (F.phase === 'wager') {
    const missing = all.filter(i => !has(X.wagers, i)).length;
    return head + `<div class="ld-who">${t('l.wagers')}</div>
      <div class="ld-list">${all.map(i => `<div style="--tc:${col(st.teams[i].color)}">${has(X.wagers, i) ? '✔ ' + num(X.wagers[i]) : '📱 …'} · ${teamName(i)}</div>`).join('')}</div>
      <button class="btn gold big" data-f="showq" ${missing ? 'data-ask="l.showQAsk"' : ''}>${t('f.showQ')}</button>${undoBtn()}`;
  }
  if (F.phase === 'question') return head + `<div class="ph-q">${esc(X.q)}</div>${ansBox(X)}
      <div class="ld-list">${all.map(i => `<div style="--tc:${col(st.teams[i].color)}">${has(X.answers, i) ? '✔ „' + esc(X.answers[i]) + '“' : '✍ …'} · ${teamName(i)}</div>`).join('')}</div>
      <button class="btn gold big" data-f="reveal">${t('f.reveal')}</button>${undoBtn()}`;
  const done = all.every(i => has(X.results, i));
  return head + `${ansBox(X)}
    <div class="ld-judge">${all.map(i => `<div class="ld-j" style="--tc:${col(st.teams[i].color)}">
      <b>${teamName(i)}</b><span>${has(X.answers, i) ? '„' + esc(X.answers[i]) + '“' : '—'} · ${t('f.wager', { n: num(X.wagers?.[i]) })}</span>
      ${has(X.results, i) ? `<em>${X.results[i] ? '✔ +' : '✘ −'}${num(X.wagers?.[i])}</em>` : `<div><button class="btn green sm" data-f="right" data-team="${i}">✔</button><button class="btn red sm" data-f="wrong" data-team="${i}">✘</button></div>`}
    </div>`).join('')}</div>
    <button class="btn gold big" data-f="winner" ${done ? '' : 'disabled'}>${t('f.toWinner')}</button>${undoBtn()}`;
}

/* ---------- Eingaben ---------- */
let askBtn = null;
$('#me').onclick = e => {
  if (!e.target.closest('#switch') || !inLobby()) return;
  if (isLead()) send({ t: 'unclaim' });
  wantLead = false; tid = null; store(); setInfo(); viewKey = ''; render();
};
$('#body').addEventListener('click', e => {
  if (!link) return;
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  // Sicherheitsabfrage direkt am Knopf: erster Tipp fragt, zweiter bestätigt
  if (b.dataset.ask && askBtn !== b) {
    if (askBtn) { askBtn.innerHTML = askBtn.dataset.label; askBtn.classList.remove('asking'); }
    askBtn = b; b.dataset.label = b.innerHTML; b.innerHTML = t(b.dataset.ask); b.classList.add('asking'); vibrate(15);
    clearTimeout(timers.ask); timers.ask = setTimeout(() => { if (askBtn === b) { b.innerHTML = b.dataset.label; b.classList.remove('asking'); askBtn = null; } }, 4000);
    return;
  }
  askBtn = null;
  // Rolle wählen / Team
  if (b.id === 'claim') { wantLead = true; tid = null; store(); setInfo(); send({ t: 'claim' }); vibrate(30); return; }
  if (b.dataset.tid) { tid = b.dataset.tid; wantLead = false; store(); setInfo(); vibrate(30); viewKey = ''; render(); return; }
  if (b.id === 'create') { ui.create = true; ui.emoji = null; viewKey = ''; render(); $('#tn')?.focus(); return; }
  if (b.id === 'tb') { ui.create = false; viewKey = ''; render(); return; }
  if (b.dataset.em) { ui.emoji = b.dataset.em; $('#body').querySelectorAll('[data-em]').forEach(x => x.classList.toggle('on', x === b)); return; }
  if (b.id === 'tc') {
    const id = Math.random().toString(36).slice(2, 10);
    send({ t: 'newTeam', id, name: $('#tn').value.trim(), emoji: ui.emoji });
    tid = id; pending.made = id; pending.madeAt = Date.now(); wantLead = false; ui.create = false; store(); setInfo(); vibrate(30); viewKey = ''; render(); return;
  }
  // Leiter
  if (b.dataset.cmd) { const x = {}; if (b.dataset.final) x.final = true; ui.panel = null; cmd(b.dataset.cmd, x); return; }
  if (b.dataset.panel != null) { ui.panel = b.dataset.panel || null; viewKey = ''; render(); return; }
  if (b.dataset.qa) { cmd("q", { a: b.dataset.qa }); return; }
  if (b.dataset.buzz) { cmd('buzz', { team: +b.dataset.buzz }); return; }
  if (b.dataset.adj) { cmd('adj', { team: +b.dataset.adj, v: +b.dataset.v }); return; }
  if (b.dataset.timer) { cmd('timer', { a: b.dataset.timer }); return; }
  if (b.dataset.f) { cmd('f', b.dataset.team != null ? { a: b.dataset.f, team: +b.dataset.team } : { a: b.dataset.f }); return; }
  if (b.dataset.kick) { cmd('kick', { tid: b.dataset.kick }); return; }
  if (b.dataset.v != null && b.closest('[data-rule]')) {
    const R = { ...(L.rules || {}) }, r = b.closest('[data-rule]').dataset.rule;
    R[r] = r === 'final' ? b.dataset.v === '1' : +b.dataset.v;
    cmd('rules', R); return;
  }
  // Brett: Leiter wählt für das Team, sonst das Team selbst
  if (b.classList.contains('ph-tile')) {
    if (isLead()) { cmd('pick', { c: +b.dataset.c, q: +b.dataset.q }); return; }
    $('#body').querySelectorAll('.ph-tile').forEach(x => x.disabled = true); vibrate(25);
    send({ t: 'pick', c: +b.dataset.c, q: +b.dataset.q });
    const k = viewKey; clearTimeout(timers.pick); timers.pick = setTimeout(() => { if (viewKey === k) { viewKey = ''; render(); } }, 4000);
    return;
  }
  if (b.dataset.w) {
    const r = $('#wr'), max = +r.max; r.value = b.dataset.w === 'all' ? max : b.dataset.w === 'half' ? Math.floor(max / 2) : 0; $('#wv').textContent = r.value; return;
  }
  if (b.id === 'bz') {
    vibrate(80); pending.buzz = true; send({ t: 'buzz' }); $('#body').innerHTML = msg('🔔', t('h.buzzed')); viewKey = 'buzzed';
    clearTimeout(timers.buzz); timers.buzz = setTimeout(() => { if (viewKey === 'buzzed') { delete pending.buzz; viewKey = ''; render(); } }, 4000);
    return;
  }
  if (b.id === 'ws') { vibrate(30); pending.wager = true; send({ t: 'wager', n: +$('#wr').value }); viewKey = ''; render(); return; }
  if (b.id === 'as') { sendAnswer(); return; }
  if (b.id === 'cs') { vibrate(30); pending.color = true; send({ t: 'color', rgb: cur.color.map(Math.round) }); viewKey = ''; render(); return; }
});
function sendAnswer() { const v = $('#at').value.trim(); if (!v) return; vibrate(30); pending.answer = true; send({ t: 'answer', text: v }); viewKey = ''; render(); }
$('#body').addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'at') sendAnswer();
  if (e.target.id === 'tn') { e.target.blur(); $('#tc').click(); }
});
$('#body').addEventListener('input', e => {
  if (e.target.id === 'wr') $('#wv').textContent = e.target.value;
  const k = { 'ph-h': 'h', 'ph-s': 's', 'ph-l': 'l' }[e.target.id];
  if (k) { cur.hsl[k] = +e.target.value; paintPhone(); }
});

/* ---------- Farbe einstellen (Rätselbild kommt vom Fernseher, ohne Zielfarbe) ---------- */
const cur = { hsl: { h: 0, s: 65, l: 55 }, color: [140, 140, 140] };
const puzzle = {
  data: null, w: 0, h: 0, img: null, mask: null, grey: [140, 140, 140], raf: 0,
  async set(p) {
    this.data = null;
    if (!p) return;
    const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
    const [a, b] = await Promise.all([load(p.img), load(p.mask)]);
    const w = a.naturalWidth, h = a.naturalHeight, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(a, 0, 0); this.img = cx.getImageData(0, 0, w, h);
    cx.clearRect(0, 0, w, h); cx.drawImage(b, 0, 0, w, h); this.mask = cx.getImageData(0, 0, w, h);
    this.w = w; this.h = h; this.grey = p.grey || [140, 140, 140]; this.data = true;
    if ($('#pc')) paintPhone();
  },
};
function colorUI() {
  cur.hsl = { h: Math.floor(Math.random() * 360), s: 65, l: 55 };
  $('#ph-h').value = cur.hsl.h; $('#ph-s').value = cur.hsl.s; $('#ph-l').value = cur.hsl.l;
  paintPhone();
}
function paintPhone() {
  cur.color = hsl2rgb(cur.hsl.h, cur.hsl.s, cur.hsl.l);
  const sw = $('#psw'); if (!sw) return;
  sw.style.background = rgbCss(cur.color);
  $('#ph-h').style.background = 'linear-gradient(90deg,red,yellow,lime,cyan,blue,magenta,red)';
  $('#ph-s').style.background = `linear-gradient(90deg,hsl(${cur.hsl.h} 0% ${cur.hsl.l}%),hsl(${cur.hsl.h} 100% ${cur.hsl.l}%))`;
  $('#ph-l').style.background = `linear-gradient(90deg,#000,hsl(${cur.hsl.h} ${cur.hsl.s}% 50%),#fff)`;
  if (!puzzle.data) return;
  cancelAnimationFrame(puzzle.raf);
  puzzle.raf = requestAnimationFrame(() => {
    const cv = $('#pc'); if (!cv) return;
    cv.width = puzzle.w; cv.height = puzzle.h;
    const src = puzzle.img.data, m = puzzle.mask.data, out = new ImageData(puzzle.w, puzzle.h), d = out.data, lg = lum(...puzzle.grey), c = cur.color;
    for (let i = 0; i < src.length; i += 4) {
      const w = m[i + 3] / 255;
      if (!w) { d[i] = src[i]; d[i + 1] = src[i + 1]; d[i + 2] = src[i + 2]; d[i + 3] = 255; continue; }
      const off = lum(src[i], src[i + 1], src[i + 2]) - lg;
      d[i] = src[i] * (1 - w) + (c[0] + off) * w;
      d[i + 1] = src[i + 1] * (1 - w) + (c[1] + off) * w;
      d[i + 2] = src[i + 2] * (1 - w) + (c[2] + off) * w;
      d[i + 3] = 255;
    }
    cv.getContext('2d').putImageData(out, 0, 0);
  });
}

/* ---------- Start ---------- */
applyI18n(); renderLangs(); document.title = t('app.title') + ' 📱';
const urlCode = new URLSearchParams(location.search).get('r') || localStorage.getItem('qs-phone-room') || '';
$('#code').value = urlCode;
if (urlCode) join(urlCode); else view('v-join');
