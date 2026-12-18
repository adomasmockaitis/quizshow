'use strict';
/* ============================================================
   QUIZSHOW – Handy-Steuerung
   Zeigt immer nur, was das eigene Team gerade tun kann.
   ============================================================ */
const $ = s => document.querySelector(s);
const num = v => Number(v) || 0;
const col = v => /^#[0-9a-f]{3,8}$/i.test(v || '') ? v : '#fff';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cid = localStorage.getItem('qs-cid') || (() => { const v = Math.random().toString(36).slice(2, 10); localStorage.setItem('qs-cid', v); return v; })();
let link = null, code = '', team = null, st = null, viewKey = '', pending = {};

/* ---------- Sprache ---------- */
function renderLangs() {
  $('#langs').innerHTML = LANGS.map(l => `<button class="${l.id === LANG ? 'on' : ''}" data-l="${l.id}" title="${l.name}">${l.id.toUpperCase()}</button>`).join('');
}
$('#langs').onclick = e => {
  const b = e.target.closest('[data-l]'); if (!b) return;
  setLang(b.dataset.l); renderLangs(); document.title = t('app.title') + ' 📱'; viewKey = ''; render();
  if (link && team != null) link.setInfo({ team, lang: LANG });
};

/* ---------- Ansichten ---------- */
const view = id => ['v-join', 'v-team', 'v-main'].forEach(v => $('#' + v).hidden = v !== id);
const vibrate = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };
function status(txt) { $('#status').hidden = !txt; $('#status').textContent = txt || ''; }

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
  const saved = localStorage.getItem('qs-phone-team-' + code);
  team = saved != null ? +saved : null;
  link.onConn(ok => status(ok ? '' : t('h.offline')));
  if (link.onGone) link.onGone(gone => status(gone ? t('h.hostGone') : ''));
  link.onState(s => { st = s; render(); });
  link.onMedia('puzzle', p => { puzzle.set(p); });
  if (team != null) link.setInfo({ team, lang: LANG });
}
$('#join').onclick = () => join($('#code').value);
$('#code').addEventListener('keydown', e => { if (e.key === 'Enter') join($('#code').value); });
$('#me').onclick = e => { if (!e.target.closest('#switch')) return; team = null; localStorage.removeItem('qs-phone-team-' + code); link.setInfo({ team: null, lang: LANG }); viewKey = ''; render(); };
$('#teams').onclick = e => {
  const b = e.target.closest('[data-team]'); if (!b) return;
  team = +b.dataset.team; localStorage.setItem('qs-phone-team-' + code, team);
  link.setInfo({ team, lang: LANG }); vibrate(30); viewKey = ''; render();
};

/* ---------- Hauptanzeige ---------- */
function render() {
  if (!st) return;
  if (st.theme) document.documentElement.dataset.theme = st.theme;
  if (team == null || !st.teams[team]) {
    view('v-team');
    $('#teams').innerHTML = st.teams.map((tm, i) => `<button class="ph-team" data-team="${i}" style="--tc:${col(tm.color)}"><span>${esc(tm.emoji)}</span>${esc(tm.name)}</button>`).join('');
    return;
  }
  view('v-main');
  const me = st.teams[team];
  $('#me').style.setProperty('--tc', col(me.color));
  $('#me').innerHTML = `<span class="e">${esc(me.emoji)}</span><b>${esc(me.name)}</b><span class="s">${num(me.score)}</span><button class="ph-switch" id="switch" title="${esc(t('h.changeTeam'))}" aria-label="${esc(t('h.changeTeam'))}">⇄</button>`;

  // Welche Ansicht? Nur neu aufbauen, wenn sie sich ändert (sonst springen die Regler zurück)
  let k, html;
  const q = st.q, F = st.final;
  if (st.screen === 'menu') { k = 'menu'; html = msg('⏳', t('h.menu')); }
  else if (st.screen === 'winner') {
    k = 'win' + st.winners;
    html = msg('🏆', t('h.gameOver'), (st.winners || []).map(i => t('h.winner', { team: esc(st.teams[i].emoji) + ' ' + esc(st.teams[i].name) })).join('<br>'));
  }
  else if (F) {
    if (F.phase === 'wager') {
      const done = F.wagered.includes(team) || pending.wager;
      k = 'fw' + done;
      html = done ? msg('✔', t('h.wagerSent')) : `
        <div class="ph-big-title">${t('h.final')}</div>
        <div class="ph-sub">${esc(F.cat || '')}</div>
        <label class="ph-label">${t('h.wager')}</label>
        <div class="ph-wager"><b id="wv">0</b><small>/ ${num(F.max[team])}</small></div>
        <input type="range" id="wr" min="0" max="${num(F.max[team])}" step="5" value="0">
        <button class="btn gold big" id="ws">${t('h.wagerSend')}</button>`;
    } else if (F.phase === 'question') {
      const done = F.answered.includes(team) || pending.answer;
      k = 'fq' + done;
      html = `<div class="ph-q">${esc(F.text)}</div>` + (done ? msg('✔', t('h.answerSent')) : `
        <input class="ph-text" id="at" maxlength="80" placeholder="${esc(t('h.answerPh'))}">
        <button class="btn gold big" id="as">${t('h.answerSend')}</button>`);
    } else { k = 'fj'; html = msg('📺', t('h.lookTv')); }
  }
  else if (q && q.type === 'color') {
    if (q.phase === 'color') {
      const done = q.guessed.includes(team) || pending.color;
      k = 'c' + done + q.cat + q.pts;
      html = done ? msg('🎨', t('h.colorSent')) : `
        <div class="ph-q">${esc(q.text)}</div>
        <div class="ph-stage"><canvas id="pc"></canvas></div>
        <div class="cg-swatch ph-swatch" id="psw"></div>
        <label class="cg-slider">${t('cg.hue')}<input type="range" id="ph-h" min="0" max="360"></label>
        <label class="cg-slider">${t('cg.sat')}<input type="range" id="ph-s" min="0" max="100"></label>
        <label class="cg-slider">${t('cg.light')}<input type="range" id="ph-l" min="0" max="100"></label>
        <button class="btn gold big" id="cs">${t('h.colorSend')}</button>`;
    } else { k = 'cd'; html = msg('📺', t('h.lookTv')); }
  }
  else if (q) {
    if (q.phase === 'answer') {
      k = 'qa' + q.answering;
      html = q.answering === team ? msg('🎤', t('h.youAnswer'), esc(q.text)) : msg('⏳', t('h.answering', { team: esc(st.teams[q.answering].emoji) + ' ' + esc(st.teams[q.answering].name) }), esc(q.text));
      if (q.answering !== team && pending.buzz) html = msg('😅', t('h.tooLate', { team: esc(st.teams[q.answering].emoji) + ' ' + esc(st.teams[q.answering].name) }));
    } else if (q.phase === 'steal') {
      const out = q.attempted.includes(team);
      k = 'qs' + out + q.attempted.length;
      html = out ? msg('🙊', t('h.done')) : `<div class="ph-q">${esc(q.text)}</div><button class="ph-buzz" id="bz" style="--tc:${col(me.color)}"><span>${t('h.buzz')}</span></button>`;
    } else { k = 'qd'; html = msg('📺', t('h.lookTv')); }
  }
  else if (st.screen === 'board') {
    const mine = st.turn === team && !st.rolling;
    k = 'b' + mine + JSON.stringify(st.board.map(c => c.tiles.map(x => x[1] ? 1 : 0)));
    html = mine ? `<div class="ph-big-title">${t('h.yourPick')}</div>
      <div class="ph-board" style="--nc:${st.board.length};--nq:${st.board[0].tiles.length}">
        ${st.board.map((c, ci) => `<div class="ph-cat" lang="${LANG}" style="--r:${ci + 1}">${esc(c.name)}</div>`).join('')}
        ${st.board.map((c, ci) => c.tiles.map((x, qi) => `<button class="ph-tile" data-c="${ci}" data-q="${qi}" style="--r:${ci + 1};--q:${qi + 2}" ${x[1] ? 'disabled' : ''}>${x[1] ? '' : num(x[0])}</button>`).join('')).join('')}
      </div>`
      : msg('👀', t('h.otherPick', { team: esc(st.teams[st.turn].emoji) + ' ' + esc(st.teams[st.turn].name) }));
  }
  else { k = 'wait'; html = msg('⏳', t('h.wait')); }

  if (k !== viewKey) {
    // Zwischenstände der Eingaben zurücksetzen, sobald die Frage wechselt
    if (!k.startsWith('fw')) delete pending.wager;
    if (!k.startsWith('fq')) delete pending.answer;
    if (!k.startsWith('c')) delete pending.color;
    if (!k.startsWith('qa')) delete pending.buzz;
    viewKey = k;
    $('#body').innerHTML = html;
    if ($('#pc')) colorUI();
  }
}
const msg = (icon, text, sub) => `<div class="ph-msg"><div class="i">${icon}</div><div class="t">${text}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div>`;

/* ---------- Eingaben ---------- */
$('#body').addEventListener('click', e => {
  if (!link) return;
  const tile = e.target.closest('.ph-tile');
  if (tile && !tile.disabled) { $('#body').querySelectorAll('.ph-tile').forEach(b => b.disabled = true); vibrate(25); link.send({ t: 'pick', team, c: +tile.dataset.c, q: +tile.dataset.q }); return; }
  const id = e.target.closest('button')?.id;
  if (id === 'bz') { vibrate(80); pending.buzz = true; link.send({ t: 'buzz', team }); $('#body').innerHTML = msg('🔔', t('h.buzzed')); viewKey = 'buzzed'; return; }
  if (id === 'ws') { vibrate(30); pending.wager = true; link.send({ t: 'wager', team, n: +$('#wr').value }); viewKey = ''; render(); return; }
  if (id === 'as') { const v = $('#at').value.trim(); if (!v) return; vibrate(30); pending.answer = true; link.send({ t: 'answer', team, text: v }); viewKey = ''; render(); return; }
  if (id === 'cs') { vibrate(30); pending.color = true; link.send({ t: 'color', team, rgb: cur.color.map(Math.round) }); viewKey = ''; render(); return; }
});
$('#body').addEventListener('input', e => {
  if (e.target.id === 'wr') $('#wv').textContent = e.target.value;
  const k = { 'ph-h': 'h', 'ph-s': 's', 'ph-l': 'l' }[e.target.id];
  if (k) { cur.hsl[k] = +e.target.value; paintPhone(); }
});

/* ---------- Farbe einstellen (Rätselbild kommt vom Fernseher, ohne Zielfarbe) ---------- */
const cur = { hsl: { h: 0, s: 0, l: 55 }, color: [140, 140, 140] };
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
  cur.hsl = { h: Math.floor(Math.random() * 360), s: 0, l: 55 };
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
