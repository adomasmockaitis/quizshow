'use strict';
/* ============================================================
   QUIZSHOW – Fernseher / Host
   Reihenfolge der Skripte: i18n, examples, lang-*, firebase-config, net, color, fx, app
   ============================================================ */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TEAM_COLORS = ['#f5c542','#c084fc','#38e1ff','#ff6fb5','#7dff7a','#ff9f43','#ff5c5c','#e5e5e5'];
const EMOJIS = ['🦊','🐼','🦁','🐸','🐙','🦄','🐧','🐯','🐨','🐵','🦖','🐝','🦉','🐢','🐬','🦩','🍕','🌮','🚀','⚡','🔥','🌈','🎸','👑'];
const MIN_TEAMS = 2, MAX_TEAMS = 8, MAX_CATS = 10, MAX_QS = 10;

/* ---------- Beispiel-Flaggen als SVG (Bild-Kategorie ohne Internet) ---------- */
const svgURL = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
const flagH = cs => svgURL(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 180">${cs.map((c,i)=>`<rect y="${i*180/cs.length}" width="300" height="${180/cs.length+1}" fill="${c}"/>`).join('')}</svg>`);
const flagV = cs => svgURL(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200">${cs.map((c,i)=>`<rect x="${i*300/cs.length}" width="${300/cs.length+1}" height="200" fill="${c}"/>`).join('')}</svg>`);
const flagNordic = (bg, cross) => svgURL(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"><rect width="320" height="200" fill="${bg}"/><rect x="100" width="40" height="200" fill="${cross}"/><rect y="80" width="320" height="40" fill="${cross}"/></svg>`);
const FLAG_IMGS = [flagH(['#000','#dd0000','#ffce00']), flagV(['#009246','#fff','#ce2b37']), flagNordic('#006aa7','#fecc00'),
  flagV(['#000','#fdda24','#ef3340']), flagH(['#fdb913','#006a44','#c1272d'])];

const ex = () => EXAMPLES[LANG] || EXAMPLES.de;
const blankQ = i => ({ points: (i + 1) * 100, q: '', a: '', img: '', aimg: '' });
const blankColorQ = () => ({ q: t('color.defaultQ'), a: '', img: '', target: [255, 0, 0], tol: 45 });
function colorCategory(n) {
  const cx = colorExamples();
  return { name: t('color.catName'), type: 'color', questions: Array.from({ length: n }, (_, i) => ({ ...(cx[i] || blankColorQ()), points: (i + 1) * 100 })) };
}
function defaultConfig() {
  const E = ex(), mk = (name, list) => ({ name, questions: list.map(([q, a, img], i) => ({ points: (i + 1) * 100, q, a, img: img || '' })) });
  const cats = E.cats.map(([n, l]) => mk(n, l));
  cats.splice(2, 0, mk(E.flags[0], E.flags[1].map((a, i) => ['', a, FLAG_IMGS[i]])));
  cats.push(colorCategory(5));
  return { categories: cats, final: { ...E.final, img: '' } };
}

/* ---------- Eigener Dialog statt confirm/alert ---------- */
/* labels = [Text für Ja, Text für Nein]: dann gibt es zusätzlich „Abbrechen“ (Ergebnis null) */
function ask(text, okOnly = false, labels = null) {
  return new Promise(res => {
    const d = $('#dialog');
    $('#dialog-text').textContent = text;
    $('#dialog-no').hidden = okOnly;
    $('#dialog-yes').textContent = labels ? labels[0] : t('d.ok');
    $('#dialog-no').textContent = labels ? labels[1] : t('d.cancel');
    $('#dialog-x').hidden = !labels;
    d.hidden = false;
    const done = v => { d.hidden = true; $('#dialog-yes').onclick = $('#dialog-no').onclick = $('#dialog-x').onclick = null; ask.close = null; res(v); };
    ask.close = () => done(labels ? null : false);
    $('#dialog-yes').onclick = () => done(true);
    $('#dialog-no').onclick = () => done(false);
    $('#dialog-x').onclick = () => done(null);
  });
}
const notify = text => ask(text, true);

/* ---------- Speicher (IndexedDB für Fragen inkl. Bilder, localStorage für Spielstand) ---------- */
const Store = {
  db: null, onLate: null,
  open() {
    return new Promise(res => {
      let waited = false;
      setTimeout(() => { waited = !this.db; res(); }, 4000); // falls IndexedDB nicht antwortet: localStorage nutzen
      try {
        const r = indexedDB.open('quizduell', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => { this.db = r.result; res(); if (waited) this.onLate?.(); };
        r.onerror = () => res();
      } catch { res(); }
    });
  },
  get(k) {
    return new Promise(res => {
      if (!this.db) { try { res(JSON.parse(localStorage.getItem('qd-' + k))); } catch { res(null); } return; }
      const r = this.db.transaction('kv').objectStore('kv').get(k);
      r.onsuccess = () => res(r.result ?? null); r.onerror = () => res(null);
    });
  },
  set(k, v) {
    return new Promise(res => {
      if (!this.db) { try { localStorage.setItem('qd-' + k, JSON.stringify(v)); res(true); } catch { notify(t('store.full')); res(false); } return; }
      const tx = this.db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(v, k);
      tx.oncomplete = () => res(true);
      tx.onerror = () => { notify(t('store.fail')); res(false); };
    });
  },
};
const saveGame = () => { localStorage.setItem('qd-game', JSON.stringify(game)); sync(); };
const loadGame = () => { try { return JSON.parse(localStorage.getItem('qd-game')); } catch { return null; } };

/* ---------- Einstellungen ---------- */
const S = Object.assign({ sfxVol: 80, timer: 0, jokers: 0, final: false },
  JSON.parse(localStorage.getItem('qs-settings') || '{}'));
const saveS = () => localStorage.setItem('qs-settings', JSON.stringify(S));

/* ---------- Sounds (WebAudio-Synth + ElevenLabs-Samples) ---------- */
const SFX = {
  ctx: null, muted: localStorage.getItem('qd-muted') === '1',
  get gain() { return Math.pow(S.sfxVol / 100, 1.5); },
  ac() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },
  tone(f, dur, type = 'sine', vol = .2, when = 0, slide) {
    if (this.muted || !this.gain) return;
    vol *= this.gain;
    const a = this.ac(), t0 = a.currentTime + when, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + .012); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + .05);
  },
  noise(dur, vol, freq = 800, when = 0) {
    if (this.muted || !this.gain) return;
    const a = this.ac(), t0 = a.currentTime + when, len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
    s.buffer = buf; fl.type = 'lowpass'; fl.frequency.value = freq; g.gain.value = vol * this.gain;
    s.connect(fl).connect(g).connect(a.destination); s.start(t0);
  },
  click()   { this.tone(200, .09, 'triangle', .3, 0, 80); this.noise(.05, .15, 2000); },
  open()    { this.tone(260, .4, 'sine', .15, 0, 1000); this.tone(520, .4, 'triangle', .06, .05, 1600); },
  correct() { if (playSample('correct', .8)) return; [523, 659, 784, 1047].forEach((f, i) => this.tone(f, .3, 'triangle', .22, i * .09)); this.tone(1568, .5, 'sine', .08, .36); },
  wrong()   { if (playSample('wrong', .7)) return; this.tone(240, .3, 'sawtooth', .12, 0, 190); this.tone(170, .55, 'sawtooth', .12, .28, 100); },
  buzzer()  { if (playSample('buzzer', .8)) return; this.tone(130, .55, 'square', .12); this.tone(137, .55, 'square', .1); },
  applause() { playSample('applause', .8); },
  drumroll() { playSample('drumroll', .7); },
  tick()    { this.tone(1000, .04, 'square', .05); },
  pop()     { this.tone(600, .12, 'sine', .15, 0, 1200); },
  boom()    { this.noise(.7, .35, 500); this.tone(90, .4, 'sine', .15, 0, 40); },
  crackle() { for (let i = 0; i < 6; i++) this.noise(.04, .08, 4000, .15 + Math.random() * .4); },
  fanfare() {
    const n = [[392, 0], [523, .15], [659, .3], [784, .45], [659, .65], [784, .8], [1047, 1.0]];
    n.forEach(([f, w], i) => { this.tone(f, i === n.length - 1 ? 1.2 : .22, 'sawtooth', .07, w); this.tone(f, i === n.length - 1 ? 1.2 : .22, 'triangle', .14, w); });
  },
  joker()   { [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, .25, 'triangle', .16, i * .07)); this.tone(2093, .6, 'sine', .08, .3); },
  start()   { this.tone(150, .6, 'sawtooth', .08, 0, 600); [523, 784, 1047].forEach((f, i) => this.tone(f, .25, 'triangle', .15, .3 + i * .08)); },
};
const SAMPLES = {};
['correct', 'wrong', 'buzzer', 'applause', 'drumroll'].forEach(n => {
  const a = new Audio(`sounds/${n}.mp3`); a.preload = 'auto'; SAMPLES[n] = a;
});
function playSample(n, vol = 1) {
  if (SFX.muted) return true;
  const a = SAMPLES[n];
  if (!a || a.error) return false;
  const c = a.cloneNode(); c.volume = Math.min(1, vol * SFX.gain); c.play().catch(() => {});
  return true;
}

/* ---------- Hintergrundmusik ---------- */
const MUSIC = ['off', 'jazz', 'elevator', 'rock', 'show'];
const Music = {
  el: Object.assign(new Audio(), { loop: true, preload: 'none' }),
  id: localStorage.getItem('qd-music') || 'off',
  vol: +(localStorage.getItem('qd-music-vol') ?? 35),
  setVol(v) { this.vol = v; localStorage.setItem('qd-music-vol', v); this.el.volume = Math.pow(v / 100, 2); syncMusicUI(); },
  set(id) {
    this.id = id; localStorage.setItem('qd-music', id); syncMusicUI();
    if (id === 'off') { this.el.pause(); return; }
    const src = `music/${id}.mp3`;
    if (!this.el.src.endsWith(src)) this.el.src = src;
    this.el.play().catch(() => {});   // klappt erst nach dem ersten Klick (Browser-Regel)
  },
};
Music.el.volume = Math.pow(Music.vol / 100, 2);
function syncMusicUI() {
  const opts = MUSIC.map(m => `<option value="${m}">${t('m.' + m)}</option>`).join('');
  for (const id of ['#music-sel', '#set-music']) { const s = $(id); if (!s) continue; if (s.dataset.lang !== LANG) { s.innerHTML = opts; s.dataset.lang = LANG; } s.value = Music.id; }
  for (const id of ['#music-vol', '#set-music-vol']) { const r = $(id); if (r) r.value = Music.vol; }
}
$('#music-sel').onchange = e => Music.set(e.target.value);
$('#music-vol').oninput = e => Music.setVol(+e.target.value);
addEventListener('pointerdown', () => { if (Music.id !== 'off' && Music.el.paused) Music.set(Music.id); }, { once: true });

/* ---------- Zustand ---------- */
let config = defaultConfig();
let game = null;            // {teams:[{name,emoji,score}], used:{}, turn, cur, finished, jokers:[], final, finalDone}
let teamNames = JSON.parse(localStorage.getItem('qd-names') || 'null') || [t('setup.teamPh', { n: 1 }), t('setup.teamPh', { n: 2 })];
let teamEmojis = JSON.parse(localStorage.getItem('qd-emojis') || 'null') || [];
const emojiOf = i => teamEmojis[i] || EMOJIS[i % EMOJIS.length];
let screen = 'screen-home';
const Room = { link: null, code: null, clients: {} };   // Handy-Verbindung (siehe unten)
/* Spielmodus: 'lead' = Leiter-Handy steuert, Fernseher zeigt nur an; 'local' = Notfall, alles am Laptop */
let mode = 'lead';
const Lobby = { teams: JSON.parse(localStorage.getItem('qs-lobby') || '[]'), lead: localStorage.getItem('qs-lead') || null };
const saveLobby = () => { localStorage.setItem('qs-lobby', JSON.stringify(Lobby.teams)); if (Lobby.lead) localStorage.setItem('qs-lead', Lobby.lead); else localStorage.removeItem('qs-lead'); };
const ledGame = () => game?.mode === 'lead';
const leadOnline = () => !!(Lobby.lead && Room.clients[Lobby.lead]);
/* Fernseher gesperrt, solange das Leiter-Handy verbunden ist. Fällt es aus, geht die Steuerung am Laptop wieder (Notfall). */
const ledLock = () => ledGame() && leadOnline();
let lockWas = null;
function checkLock() {
  const now = ledLock();
  document.body.classList.toggle('led', screen === 'screen-board' && now);
  if (lockWas !== null && now !== lockWas && game && !$('#qmodal').hidden) { if (game.final) renderFinal(); else if (game.cur) renderQ(); }
  lockWas = now;
}
/* Rückgängig: Schnappschüsse des Spielstands vor jeder Wertung */
const Undo = {
  stack: [],
  push() { if (!game) return; this.stack.push(JSON.stringify(game)); if (this.stack.length > 30) this.stack.shift(); },
  clear() { this.stack = []; },
  pop() {
    const s = this.stack.pop(); if (!s) return;
    game = JSON.parse(s); rolling = false; opening = null;
    clearTimeout(announce.t); $('#overlay').hidden = true;
    if (!$('#winner').hidden) { Fireworks.stop(); $('#winner').hidden = true; }
    saveGame(); renderAll(); SFX.pop();
  },
};

/* ---------- Screens ---------- */
function show(id) {
  screen = id;
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  document.body.classList.toggle('in-game', id === 'screen-board');
  checkLock();
  if (id === 'screen-home') renderHome();
  if (id === 'screen-lobby') renderLobby();
  sync();
}
/* Fernseher-Anzeige komplett aus dem Spielstand neu aufbauen (nach Rückgängig/Fortsetzen) */
function renderAll() {
  show('screen-board'); renderBoard(false); renderScores();
  if (game.finished) { showWinner(true); return; }
  if (game.final) { openModal(); renderFinal(); }
  else if (game.cur) { openModal(); renderQ(); }
  else closeModal();
}

/* ============================================================
   SETUP
   ============================================================ */
function renderSetup() {
  $('#team-count').textContent = teamNames.length;
  $('#team-names').innerHTML = teamNames.map((n, i) =>
    `<label class="team-input" style="--tc:${TEAM_COLORS[i]}"><button type="button" class="emoji-btn" data-emoji="${i}" title="${t('setup.emoji')}">${emojiOf(i)}</button><input data-i="${i}" value="${esc(n)}" maxlength="24" placeholder="${esc(t('setup.teamPh', { n: i + 1 }))}"></label>`).join('');
  sync();
}
/* ---------- Hauptmenü ---------- */
function renderHome() {
  const nq = config.categories.reduce((s, c) => s + c.questions.length, 0);
  const empty = config.categories.reduce((s, c) => s + c.questions.filter(q => c.type === 'color' ? !q.img : !q.q && !q.img).length, 0);
  $('#home-hint').textContent = t('setup.hint', { cats: config.categories.length, qs: nq }) + (empty ? ' · ⚠️ ' + t('setup.empty', { n: empty }) : '');
  const saved = loadGame();
  $('#home-resume').hidden = !(saved && !saved.finished);
}
const goHome = () => { mode = 'lead'; $('#scoreboard').classList.remove('adjusting'); closeModal(); $('#overlay').hidden = true; show('screen-home'); };
$('#home-new').onclick = () => openLobby();
$('#home-resume').onclick = () => resumeGame();
$('#home-settings').onclick = () => $('#btn-settings').click();
$('#home-local').onclick = () => { mode = 'local'; renderSetup(); show('screen-setup'); };
$('#btn-setup-back').onclick = () => { mode = 'lead'; show('screen-home'); };
$('#team-names').addEventListener('input', e => {
  if (e.target.dataset.i == null) return;
  teamNames[+e.target.dataset.i] = e.target.value;
  localStorage.setItem('qd-names', JSON.stringify(teamNames));
  sync();
});
$('#team-names').addEventListener('click', e => {
  const b = e.target.closest('[data-emoji]'); if (!b) return;
  e.preventDefault();
  const pop = $('#emoji-pop'), i = +b.dataset.emoji, r = b.getBoundingClientRect();
  pop.innerHTML = EMOJIS.map(em => `<button data-pick="${em}" class="${em === emojiOf(i) ? 'on' : ''}">${em}</button>`).join('');
  pop.dataset.team = i;
  pop.style.left = Math.min(innerWidth - 290, r.left) + 'px';
  pop.style.top = (r.bottom + 6) + 'px';
  pop.hidden = false; SFX.pop();
});
$('#emoji-pop').addEventListener('click', e => {
  const b = e.target.closest('[data-pick]'); if (!b) return;
  const i = +$('#emoji-pop').dataset.team;
  teamEmojis[i] = b.dataset.pick;
  for (let k = 0; k < teamNames.length; k++) teamEmojis[k] = emojiOf(k);
  localStorage.setItem('qd-emojis', JSON.stringify(teamEmojis));
  if (game && game.teams[i] && !game.finished) { game.teams[i].emoji = b.dataset.pick; saveGame(); }
  $('#emoji-pop').hidden = true; SFX.pop(); renderSetup();
});
addEventListener('pointerdown', e => { if (!e.target.closest('#emoji-pop,[data-emoji]')) $('#emoji-pop').hidden = true; });
$('#teams-plus').onclick = () => { if (teamNames.length < MAX_TEAMS) { teamNames.push(t('setup.teamPh', { n: teamNames.length + 1 })); localStorage.setItem('qd-names', JSON.stringify(teamNames)); SFX.pop(); renderSetup(); } };
$('#teams-minus').onclick = () => { if (teamNames.length > MIN_TEAMS) { teamNames.pop(); localStorage.setItem('qd-names', JSON.stringify(teamNames)); SFX.pop(); renderSetup(); } };
$('#home-edit').onclick = () => {
  renderEditor(); show('screen-editor');
  navigator.storage?.persist?.().catch(() => {});   // Browser bitten, die eigenen Fragen nie automatisch aufzuräumen
};
$('#btn-menu').onclick = goHome;

function startGame(teams, gmode) {
  if (!config.categories.length || !config.categories[0].questions.length) { notify(t('b.noQs')); return; }
  const all = []; config.categories.forEach((c, ci) => c.questions.forEach((_, qi) => all.push(key(ci, qi))));
  const jokers = all.sort(() => Math.random() - .5).slice(0, Math.min(S.jokers, all.length));
  game = { mode: gmode, teams, used: {}, turn: Math.floor(Math.random() * teams.length), cur: null, finished: false, jokers, final: null, finalDone: false };
  Undo.clear(); opening = null;
  rolling = true;            // sofort sperren: bis die Auslosung fertig ist, kann niemand ein Feld wählen
  saveGame();
  SFX.start();
  show('screen-board');
  renderBoard(true);
  renderScores();
  const g = game;
  setTimeout(() => { if (onBoardWith(g)) pickStarter(); else if (game === g) rolling = false; }, 1300);
}
$('#btn-start').onclick = async () => {
  const saved = loadGame();
  if (saved && !saved.finished && !await ask(t('b.running'))) return;
  localStorage.setItem('qd-names', JSON.stringify(teamNames));
  startGame(teamNames.map((n, i) => ({ name: n.trim() || t('setup.teamPh', { n: i + 1 }), emoji: emojiOf(i), score: 0 })), 'local');
};
function startLeadGame() {
  if (!Lobby.teams.length) return;
  startGame(Lobby.teams.map(x => ({ id: x.id, name: x.name, emoji: x.emoji, score: 0 })), 'lead');
}
function resumeGame() {
  const g = loadGame(); if (!g || g.finished) return;
  game = g;
  game.mode = game.mode || 'local'; mode = game.mode;
  game.jokers = game.jokers || [];
  game.teams.forEach((tm, i) => tm.emoji = tm.emoji || emojiOf(i));
  Undo.clear(); rolling = false; opening = null;
  show('screen-board');
  renderBoard(true);
  renderScores();
  setTimeout(() => {
    if (!onBoardWith(g)) return;
    if (g.final) { openModal(); renderFinal(); }
    else if (g.cur) { openModal(); renderQ(); }
    else if (allPlayed()) endGame();
  }, 600);
}

/* ============================================================
   EDITOR
   ============================================================ */
let saveTimer = null;
const saveConfigSoon = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => Store.set('config', config), 400); };
const qCount = () => config.categories[0]?.questions.length || 0;
/* Tab zu, bevor die 400 ms um sind: letzte Eingabe trotzdem sichern */
addEventListener('pagehide', () => { if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; Store.set('config', config); } });
/* Werden Felder verschoben oder gelöscht, während ein Spiel pausiert, zieht dessen Spielstand mit um.
   map(c, q) liefert die neue Position oder null (Feld gibt es nicht mehr). */
function remapGame(map) {
  const g = loadGame(); if (!g || g.finished) return;
  const mv = k => { const p = map(...k.split('-').map(Number)); return p && key(p[0], p[1]); };
  g.used = Object.fromEntries(Object.keys(g.used).map(mv).filter(Boolean).map(k => [k, true]));
  g.jokers = (g.jokers || []).map(mv).filter(Boolean);
  if (g.cur) { const p = map(g.cur.c, g.cur.q); if (p) [g.cur.c, g.cur.q] = p; else g.cur = null; }
  if (game && !game.finished) game = g;
  localStorage.setItem('qd-game', JSON.stringify(g));
}
const inRange = (c, q) => c < config.categories.length && q < qCount() ? [c, q] : null;
const swapped = (x, a, b) => x === a ? b : x === b ? a : x;
/* Bild-Zeile im Editor: at = "c,q" oder "final", key = img (Frage) oder aimg (Lösung) */
const imgRow = (at, k, url) => `
          <div class="ed-img">
            ${url ? `<img src="${esc(url)}" alt="">` : ''}
            <button class="btn ghost sm" data-img-up="${at}" data-k="${k}">${t('ed.upload')}</button>
            <button class="btn ghost sm" data-img-url="${at}" data-k="${k}">${t('ed.link')}</button>
            ${url ? `<button class="btn danger sm" data-img-del="${at}" data-k="${k}" aria-label="${esc(t('ed.clear'))}">✕</button>` : ''}
          </div>`;
const imgHolder = at => { if (at === 'final') return config.final; const [ci, qi] = at.split(',').map(Number); return config.categories[ci].questions[qi]; };

function renderEditor() {
  $('#cat-count').textContent = config.categories.length;
  $('#q-count').textContent = qCount();
  const F = config.final || (config.final = { cat: '', q: '', a: '', img: '' });
  $('#editor').innerHTML = config.categories.map((c, ci) => `
    <div class="panel ed-cat${c.type === 'color' ? ' is-color' : ''}">
      <div class="ed-cat-head">
        <input data-c="${ci}" data-f="name" value="${esc(c.name)}" placeholder="${esc(t('ed.catPh', { n: ci + 1 }))}">
        <div class="ed-tools">
          <button class="ed-tool" data-cmove="${ci},-1" ${ci ? '' : 'disabled'} title="${esc(t('ed.left'))}" aria-label="${esc(t('ed.left'))}">◀</button>
          <button class="ed-tool" data-cmove="${ci},1" ${ci < config.categories.length - 1 ? '' : 'disabled'} title="${esc(t('ed.right'))}" aria-label="${esc(t('ed.right'))}">▶</button>
          <button class="ed-tool del" data-cdel="${ci}" ${config.categories.length > 1 ? '' : 'disabled'} title="${esc(t('ed.delCatBtn'))}" aria-label="${esc(t('ed.delCatBtn'))}">✕</button>
        </div>
      </div>
      <label class="ed-type"><input type="checkbox" data-c="${ci}" data-f="type" ${c.type === 'color' ? 'checked' : ''}> ${t('ed.colorCat')}</label>
      ${c.questions.map((q, qi) => c.type === 'color' ? `
        <div class="ed-q">
          <label>${t('ed.points')}</label><div class="ed-ptsrow"><input class="pts" type="number" min="0" step="50" data-c="${ci}" data-q="${qi}" data-f="points" value="${q.points}"><div class="ed-qtools"><button class="ed-tool" data-qmove="${ci},${qi},-1" ${qi ? '' : 'disabled'} title="${esc(t('ed.up'))}" aria-label="${esc(t('ed.up'))}">↑</button><button class="ed-tool" data-qmove="${ci},${qi},1" ${qi < c.questions.length - 1 ? '' : 'disabled'} title="${esc(t('ed.down'))}" aria-label="${esc(t('ed.down'))}">↓</button><button class="ed-tool" data-qclear="${ci},${qi}" title="${esc(t('ed.clear'))}">${t('ed.clear')}</button></div></div>
          <label>${t('ed.question')}</label><input data-c="${ci}" data-q="${qi}" data-f="q" value="${esc(q.q)}" placeholder="${esc(t('ed.colorQPh'))}">
          <label>${t('ed.image')}</label>
          <div class="ed-img"><button class="btn ghost sm" data-img-up="${ci},${qi}">${q.img ? t('ed.otherImg') : t('ed.uploadImg')}</button></div>
          ${colorEditorHTML(ci, qi, q)}
        </div>` : `
        <div class="ed-q">
          <label>${t('ed.points')}</label><div class="ed-ptsrow"><input class="pts" type="number" min="0" step="50" data-c="${ci}" data-q="${qi}" data-f="points" value="${q.points}"><div class="ed-qtools"><button class="ed-tool" data-qmove="${ci},${qi},-1" ${qi ? '' : 'disabled'} title="${esc(t('ed.up'))}" aria-label="${esc(t('ed.up'))}">↑</button><button class="ed-tool" data-qmove="${ci},${qi},1" ${qi < c.questions.length - 1 ? '' : 'disabled'} title="${esc(t('ed.down'))}" aria-label="${esc(t('ed.down'))}">↓</button><button class="ed-tool" data-qclear="${ci},${qi}" title="${esc(t('ed.clear'))}">${t('ed.clear')}</button></div></div>
          <label>${t('ed.question')}</label><textarea rows="2" data-c="${ci}" data-q="${qi}" data-f="q" placeholder="${esc(t('ed.qPh'))}">${esc(q.q)}</textarea>
          <label>${t('ed.image')}</label>${imgRow(ci + ',' + qi, 'img', q.img)}
          <label>${t('ed.answer')}</label><input data-c="${ci}" data-q="${qi}" data-f="a" value="${esc(q.a)}" placeholder="${esc(t('ed.aPh'))}">
          <label>${t('ed.aImage')}</label>${imgRow(ci + ',' + qi, 'aimg', q.aimg)}
        </div>`).join('')}
    </div>`).join('') + `
    <div class="panel ed-cat ed-final">
      <b class="ed-final-title">${t('ed.final')}</b>
      <p class="hint">${t('ed.finalHint')}</p>
      <div class="ed-q">
        <label>${t('ed.finalCat')}</label><input data-final="cat" value="${esc(F.cat)}" placeholder="${esc(t('ed.finalCatPh'))}">
        <label>${t('ed.question')}</label><textarea rows="2" data-final="q" placeholder="${esc(t('ed.qPh'))}">${esc(F.q)}</textarea>
        <label>${t('ed.image')}</label>${imgRow('final', 'img', F.img)}
        <label>${t('ed.answer')}</label><input data-final="a" value="${esc(F.a)}" placeholder="${esc(t('ed.aPh'))}">
        <label>${t('ed.aImage')}</label>${imgRow('final', 'aimg', F.aimg)}
      </div>
    </div>`;
  drawColorEditors();
}
$('#editor').addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.final) { config.final[el.dataset.final] = el.value; saveConfigSoon(); return; }
  const f = el.dataset.f;
  if (!f) return;
  const c = config.categories[+el.dataset.c];
  if (f === 'name') c.name = el.value;
  else if (f === 'type') {
    c.type = el.checked ? 'color' : undefined;
    if (el.checked) c.questions.forEach(q => { if (!q.target) { q.target = [255, 0, 0]; q.tol = 45; } });
    saveConfigSoon(); renderEditor(); return;
  }
  else if (f === 'tol') { c.questions[+el.dataset.q].tol = +el.value; drawColorEditor(+el.dataset.c, +el.dataset.q); }
  else c.questions[+el.dataset.q][f] = f === 'points' ? Math.max(0, parseInt(el.value, 10) || 0) : el.value;
  saveConfigSoon();
});
let imgTarget = null;
$('#editor').addEventListener('click', e => {
  if (e.target.dataset.cpick) { pickColorAt(e); return; }
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.cmove) {
    const [ci, d] = b.dataset.cmove.split(',').map(Number), C = config.categories, j = ci + d;
    if (j < 0 || j >= C.length) return;
    [C[ci], C[j]] = [C[j], C[ci]]; remapGame((c, q) => [swapped(c, ci, j), q]); saveConfigSoon(); renderEditor(); return;
  }
  if (b.dataset.cdel) {
    const ci = +b.dataset.cdel, C = config.categories;
    if (C.length <= 1) return;
    ask(t('ed.delCat', { name: C[ci].name || t('ed.catPh', { n: ci + 1 }) })).then(ok => { if (!ok) return; C.splice(ci, 1); remapGame((c, q) => c === ci ? null : [c > ci ? c - 1 : c, q]); saveConfigSoon(); renderEditor(); });
    return;
  }
  if (b.dataset.qmove) {
    // Inhalt tauschen, die Punkte bleiben an ihrem Platz
    const [ci, qi, d] = b.dataset.qmove.split(',').map(Number), Qs = config.categories[ci].questions, j = qi + d;
    if (j < 0 || j >= Qs.length) return;
    const pa = Qs[qi].points, pb = Qs[j].points;
    [Qs[qi], Qs[j]] = [Qs[j], Qs[qi]]; Qs[qi].points = pa; Qs[j].points = pb;
    remapGame((c, q) => [c, c === ci ? swapped(q, qi, j) : q]);
    saveConfigSoon(); renderEditor(); return;
  }
  if (b.dataset.qclear) {
    const [ci, qi] = b.dataset.qclear.split(',').map(Number), c = config.categories[ci], Q = c.questions[qi];
    const empty = () => { const n = c.type === 'color' ? { ...blankColorQ() } : blankQ(qi); n.points = Q.points; c.questions[qi] = n; saveConfigSoon(); renderEditor(); };
    if (hasContent([Q])) ask(t('ed.clearAsk')).then(ok => ok && empty()); else empty();
    return;
  }
  const k = b.dataset.k || 'img';
  if (b.dataset.imgUp) {
    const at = b.dataset.imgUp;
    imgTarget = { obj: imgHolder(at), k, color: at !== 'final' && config.categories[+at.split(',')[0]].type === 'color' };
    $('#img-file').value = ''; $('#img-file').click();
  }
  if (b.dataset.imgUrl) {
    const Q = imgHolder(b.dataset.imgUrl), now = Q[k] || '';
    const url = prompt(t('ed.linkPrompt'), now.startsWith('http') ? now : '');
    if (url && /^https?:\/\//i.test(url.trim())) { Q[k] = url.trim(); saveConfigSoon(); renderEditor(); }
    else if (url) notify(t('ed.badLink'));
  }
  if (b.dataset.imgDel) {
    imgHolder(b.dataset.imgDel)[k] = '';
    saveConfigSoon(); renderEditor();
  }
});
$('#img-file').addEventListener('change', async e => {
  const file = e.target.files[0]; if (!file || !imgTarget) return;
  const { obj: Q, k, color } = imgTarget;
  try {
    if (color) {
      const src = await colorImageFromFile(file);
      Q.target = await guessMainColor(src); Q.tol = Q.tol || 45; Q.img = src;
    } else Q[k] = await shrinkImage(file);
    await Store.set('config', config);
    renderEditor();
  } catch { notify(t('ed.imgFail')); }
});
function shrinkImage(file) {
  return new Promise((res, rej) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => {
      const max = 1600, s = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
      const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
      cx.drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(u);
      res(cv.toDataURL('image/jpeg', .85));
    };
    img.onerror = () => { URL.revokeObjectURL(u); rej(); };
    img.src = u;
  });
}
const hasContent = qs => qs.some(q => q.q || q.a || q.img || q.aimg);
$('#cat-plus').onclick = () => {
  if (config.categories.length >= MAX_CATS) return;
  const n = qCount() || 5;
  config.categories.push({ name: t('ed.newCat'), questions: Array.from({ length: n }, (_, i) => blankQ(i)) });
  saveConfigSoon(); renderEditor();
};
$('#cat-minus').onclick = async () => {
  if (config.categories.length <= 1) return;
  const last = config.categories[config.categories.length - 1];
  if (hasContent(last.questions) && !await ask(t('ed.delCat', { name: last.name }))) return;
  config.categories.pop(); remapGame(inRange); saveConfigSoon(); renderEditor();
};
$('#q-plus').onclick = () => {
  if (qCount() >= MAX_QS) return;
  config.categories.forEach(c => c.questions.push(c.type === 'color' ? { ...blankColorQ(), points: (c.questions.length + 1) * 100 } : blankQ(c.questions.length)));
  saveConfigSoon(); renderEditor();
};
$('#q-minus').onclick = async () => {
  if (qCount() <= 1) return;
  if (hasContent(config.categories.map(c => c.questions[c.questions.length - 1])) && !await ask(t('ed.delQs'))) return;
  config.categories.forEach(c => c.questions.pop());
  remapGame(inRange);
  saveConfigSoon(); renderEditor();
};
$('#btn-autopoints').onclick = async () => {
  const differs = config.categories.some(c => c.questions.some((q, i) => q.points !== (i + 1) * 100));
  if (differs && !await ask(t('ed.autoAsk'))) return;
  config.categories.forEach(c => c.questions.forEach((q, i) => q.points = (i + 1) * 100)); saveConfigSoon(); renderEditor(); };
$('#btn-reset').onclick = async () => {
  if (!await ask(t('ed.resetAsk'))) return;
  config = defaultConfig(); remapGame(inRange); Store.set('config', config); renderEditor();
};
$('#btn-export').onclick = () => {
  const blob = new Blob([JSON.stringify(config, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = t('ed.exportFile'); a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
$('#btn-import').onclick = () => { $('#import-file').value = ''; $('#import-file').click(); };
$('#import-file').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  if (!await ask(t('ed.importAsk'))) return;
  try {
    const data = JSON.parse(await f.text());
    if (!Array.isArray(data.categories) || !data.categories.length) throw 0;
    const n = Math.max(...data.categories.map(c => (c.questions || []).length), 1);
    const F = data.final || {};
    config = { categories: data.categories.map(c => ({
      name: String(c.name || ''), type: c.type === 'color' ? 'color' : undefined,
      questions: Array.from({ length: n }, (_, i) => {
        const q = (c.questions || [])[i] || blankQ(i);
        const o = { points: parseInt(q.points, 10) || (i + 1) * 100, q: String(q.q || ''), a: String(q.a || ''), img: String(q.img || ''), aimg: String(q.aimg || '') };
        if (c.type === 'color') { o.target = Array.isArray(q.target) ? q.target.slice(0, 3).map(Number) : [255, 0, 0]; o.tol = +q.tol || 45; }
        return o;
      }),
    })), final: { cat: String(F.cat || ''), q: String(F.q || ''), a: String(F.a || ''), img: String(F.img || ''), aimg: String(F.aimg || '') } };
    remapGame(inRange);
    await Store.set('config', config); renderEditor();
  } catch { notify(t('ed.badFile')); }
});
$('#btn-editor-done').onclick = async () => { clearTimeout(saveTimer); await Store.set('config', config); show('screen-home'); };

/* ============================================================
   BOARD
   ============================================================ */
const key = (c, q) => c + '-' + q;
const isJoker = (c, q) => !!game?.jokers?.includes(key(c, q));
const ptsOf = (c, q) => config.categories[c].questions[q].points * (isJoker(c, q) ? 2 : 1);
function renderBoard(pop) {
  const cats = config.categories, nq = qCount(), b = $('#board');
  b.style.setProperty('--nc', cats.length); b.style.setProperty('--nq', nq);
  let html = cats.map((c, ci) => `<div class="cat-head" lang="${LANG}" style="--pd:${ci * .05}s;--r:${ci + 1}">${esc(c.name)}</div>`).join('');
  for (let qi = 0; qi < nq; qi++) {
    cats.forEach((c, ci) => {
      const used = game.used[key(ci, qi)], jk = used && isJoker(ci, qi);
      html += `<button class="tile${used ? ' used' : ''}${jk ? ' joker-used' : ''}" data-c="${ci}" data-q="${qi}" style="--pd:${.25 + (ci + qi) * .05}s;--d:${(ci * 0.7 + qi * 1.3) % 7}s;--r:${ci + 1};--q:${qi + 2}" ${used ? 'disabled' : ''}>${c.questions[qi].points}</button>`;
    });
  }
  b.innerHTML = html;
  b.classList.toggle('pop', !!pop);
  if (pop) setTimeout(() => b.classList.remove('pop'), 2000);
}
$('#board').addEventListener('click', e => {
  if (ledLock()) return;
  const tile = e.target.closest('.tile');
  if (tile) openTile(+tile.dataset.c, +tile.dataset.q);
});
/* Verzögerte Schritte nur ausführen, wenn noch dasselbe Spiel auf dem Brett liegt (nicht Menü, Rückgängig, neues Spiel) */
const onBoardWith = g => game === g && screen === 'screen-board';
let opening = null;   // Feld wird gerade geöffnet: ein zweiter Klick zählt nicht
function openTile(c, q) {
  const tile = document.querySelector(`.tile[data-c="${c}"][data-q="${q}"]`);
  if (!game || !tile || tile.classList.contains('used') || tile.classList.contains('pressing') || game.cur || game.final || game.finished || rolling || opening === game) return;
  Undo.push();
  tile.classList.add('pressing');
  SFX.click();
  const g = opening = game;
  setTimeout(() => {
    tile.classList.remove('pressing');
    if (opening === g) opening = null;
    if (!onBoardWith(g)) return;
    const aimg = config.categories[c].questions[q].aimg; if (aimg) new Image().src = aimg;   // Lösungsbild schon laden
    const cur = game.cur = { c, q, picker: game.turn, answering: game.turn, attempted: [], phase: 'answer', msg: '' };
    saveGame();
    if (isJoker(c, q)) {
      SFX.joker();
      announce(t('q.jokerSub'), t('q.joker'), 1600);
      setTimeout(() => { if (onBoardWith(g) && g.cur === cur) { openModal(); renderQ(); SFX.open(); } }, 1500);
    } else { openModal(); renderQ(); SFX.open(); }
  }, 280);
}

/* ---------- Punktestand ---------- */
function renderScores() {
  if (!game) return;
  $('#scoreboard').innerHTML = game.teams.map((tm, i) => `
    <div class="team-card${i === game.turn && !rolling ? ' active' : ''}" style="--tc:${TEAM_COLORS[i]}" data-i="${i}">
      <div class="tname"><span class="temoji">${tm.emoji || emojiOf(i)}</span> ${esc(tm.name)}${teamHasPhone(i) ? ' <span class="tphone">📱</span>' : ''}</div>
      <div class="tscore">${tm.score}</div>
      <div class="adjust">
        <button data-adj="${i}" data-v="-100">−100</button><button data-adj="${i}" data-v="-50">−50</button>
        <button data-adj="${i}" data-v="50">+50</button><button data-adj="${i}" data-v="100">+100</button>
      </div>
    </div>`).join('');
  sync();
}
function changeScore(i, delta) {
  game.teams[i].score += delta;
  saveGame();
  renderScores();
  const card = document.querySelector(`.team-card[data-i="${i}"]`);
  if (!card) return;
  card.classList.remove('bump'); void card.offsetWidth; card.classList.add('bump');
  const f = document.createElement('div');
  f.className = 'float-pts ' + (delta >= 0 ? 'plus' : 'minus');
  f.textContent = (delta >= 0 ? '+' : '−') + Math.abs(delta);
  card.appendChild(f);
  setTimeout(() => f.remove(), 1500);
}
$('#scoreboard').addEventListener('click', e => {
  const b = e.target.closest('[data-adj]'); if (!b) return;
  Undo.push(); changeScore(+b.dataset.adj, +b.dataset.v); SFX.pop();
});
$('#btn-adjust').onclick = () => $('#scoreboard').classList.toggle('adjusting');
function skipTeam() {
  if (rolling || !game || game.cur || game.final) return;
  Undo.push();
  game.turn = (game.turn + 1) % game.teams.length;
  saveGame(); renderScores(); SFX.pop();
  announce(t('b.turnNow'), game.teams[game.turn].emoji + ' ' + game.teams[game.turn].name, 1300);
}
$('#btn-skip').onclick = skipTeam;
$('#btn-undo').onclick = () => Undo.pop();
/* Spiel beenden: mit Finalrunde fragen, ob Finale oder direkt zum Sieger */
async function askEnd() {
  if (finalReady() && !game.finalDone && !game.final) {
    const v = await ask(t('b.endFinalAsk'), false, [t('b.toFinal'), t('b.toWinner')]);
    if (v === null) return;
    if (game) { Undo.push(); endGame(!v); }
  } else if (await ask(t('b.endAsk')) && game) { Undo.push(); endGame(true); }
}
$('#btn-end').onclick = askEnd;

/* ---------- Wer fängt an? (Zufall mit Roulette-Animation) ---------- */
let rolling = false;
function pickStarter() {
  rolling = true;
  SFX.drumroll();
  const g = game, n = g.teams.length, target = g.turn;
  const steps = n * 3 + target + Math.floor(Math.random() * 2) * n; // endet auf target
  const ov = $('#overlay'), big = $('#overlay-big');
  $('#overlay-small').textContent = t('b.whoStarts');
  big.classList.remove('final');
  ov.hidden = false;
  let i = 0;
  renderScores();
  const step = () => {
    if (!onBoardWith(g)) { if (game === g) rolling = false; return; }
    const idx = i % n;
    document.querySelectorAll('.team-card').forEach((c, k) => c.classList.toggle('roll', k === idx));
    big.textContent = game.teams[idx].emoji + ' ' + game.teams[idx].name;
    big.style.color = TEAM_COLORS[idx];
    SFX.tick();
    if (i >= steps) {
      rolling = false; saveGame();
      setTimeout(() => {
        if (!onBoardWith(g)) return;
        document.querySelectorAll('.team-card').forEach(c => c.classList.remove('roll'));
        $('#overlay-small').textContent = t('b.starts');
        big.classList.add('final');
        SFX.fanfare();
        renderScores();
        clearTimeout(announce.t);
        announce.t = setTimeout(() => { ov.hidden = true; big.style.color = ''; }, 2200);
      }, 250);
      return;
    }
    i++;
    setTimeout(step, 60 + Math.pow(i / steps, 3) * 420);
  };
  step();
}
function announce(small, bigText, ms = 1500) {
  const ov = $('#overlay'), big = $('#overlay-big');
  $('#overlay-small').textContent = small;
  big.textContent = bigText; big.style.color = '';
  big.classList.remove('final'); void big.offsetWidth; big.classList.add('final');
  ov.hidden = false;
  clearTimeout(announce.t);
  announce.t = setTimeout(() => { ov.hidden = true; }, ms);
}
$('#overlay').onclick = () => { if (!rolling) $('#overlay').hidden = true; };

/* ============================================================
   TIMER
   ============================================================ */
const Timer = {
  id: 0, key: null, sec: 0, end: 0, left: 0, paused: false, up: false,
  start(sec, k) {
    if (!sec || this.key === k) return;
    this.stop(); this.key = k; this.sec = sec;
    this.run(sec * 1000);
  },
  run(ms) {
    const el = $('#q-timer'), sec = this.sec;
    this.end = Date.now() + ms; this.paused = false; this.up = false;
    el.hidden = false; el.classList.remove('up', 'paused');
    let lastSec = Math.ceil(ms / 1000);
    const tick = () => {
      const left = Math.max(0, this.end - Date.now()), s = Math.ceil(left / 1000);
      this.left = left;
      el.querySelector('i').style.width = (left / (sec * 1000) * 100) + '%';
      el.querySelector('b').textContent = left ? s : t('q.timeUp');
      el.classList.toggle('hurry', s <= 5);
      if (s !== lastSec) { lastSec = s; if (s <= 5 && s > 0) SFX.tick(); }
      if (!left) { clearInterval(this.id); this.id = 0; this.up = true; el.classList.add('up'); SFX.buzzer(); sync(); }
    };
    clearInterval(this.id); tick(); this.id = setInterval(tick, 100);
  },
  pause() {
    if (!this.id) return;
    clearInterval(this.id); this.id = 0; this.left = Math.max(0, this.end - Date.now()); this.paused = true;
    const el = $('#q-timer'); el.classList.add('paused'); el.querySelector('b').textContent = '⏸ ' + Math.ceil(this.left / 1000);
    sync();
  },
  resume() { if (this.paused) { this.run(this.left); sync(); } },
  restart() { if (this.key) { this.run(this.sec * 1000); sync(); } },
  toggle() { if (this.paused) this.resume(); else this.pause(); },
  stop() { clearInterval(this.id); this.id = 0; this.key = null; this.paused = false; this.up = false; const el = $('#q-timer'); if (el) el.hidden = true; },
};
$('#q-timer').onclick = () => { if (!ledLock()) Timer.toggle(); };

/* ============================================================
   FRAGE
   ============================================================ */
function openModal() { $('#qmodal').hidden = false; $('.topbar').inert = true; const c = $('#qcard'); c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; }
function closeModal() { $('#qmodal').hidden = true; $('.topbar').inert = false; $('#q-color').innerHTML = ''; Timer.stop(); sync(); }
/* Bild in der Karte zeigen; geht ein Link nicht (mehr), steht dort ein Hinweis statt einer leeren Karte */
function setImg(src) {
  const img = $('#q-img');
  $('#qcard').classList.toggle('has-img', !!src);
  img.onerror = () => { img.hidden = true; $('#qcard').classList.remove('has-img'); if ($('#q-text').hidden) { $('#q-text').textContent = '🖼 ' + t('ed.imgFail'); $('#q-text').hidden = false; } };
  if (src) { if (img.getAttribute('src') !== src) img.src = src; img.hidden = false; } else { img.hidden = true; img.removeAttribute('src'); }
}
const solutionHTML = Q => `<small>${t('q.solution')}</small>${esc(Q.a || (Q.aimg ? '' : '–'))}`;
const teamSpan = i => `<span class="tn" style="--tc:${TEAM_COLORS[i]}">${game.teams[i].emoji || ''} ${esc(game.teams[i].name)}</span>`;

function resetCard() {
  $('#q-final').hidden = true; $('#q-final').innerHTML = '';
  $('#q-color').hidden = true;
  $('#q-buzzers').innerHTML = ''; $('#q-actions').innerHTML = '';
  $('#qcard').classList.remove('color-q', 'final-q', 'has-img');
}
function renderQ() {
  const cur = game.cur, cat = config.categories[cur?.c], Q = cat?.questions[cur.q];
  if (!Q) { game.cur = null; saveGame(); closeModal(); return; }
  resetCard();
  const jk = isJoker(cur.c, cur.q), pts = ptsOf(cur.c, cur.q);
  $('#q-cat').textContent = cat.name;
  $('#q-pts').textContent = (jk ? '🃏 ' : '') + t('q.points', { n: pts });
  $('#q-pts').classList.toggle('joker', jk);
  const isColor = cat.type === 'color';
  $('#qcard').classList.toggle('color-q', isColor);
  $('#q-color').hidden = !isColor;
  const blank = !isColor && !Q.q && !Q.img;
  $('#q-text').textContent = blank ? t('q.empty') : Q.q; $('#q-text').hidden = !Q.q && !blank;
  if (isColor) {
    Timer.stop();
    setImg(''); $('#q-answer').hidden = true;
    if (!Q.img) { $('#q-color').innerHTML = `<p class="hint">${t('q.noImg')}</p>`; $('#q-who').innerHTML = ''; $('#q-actions').innerHTML = `<button class="btn link" data-a="cancel">${t('q.close')}</button>`; return; }
    renderColorQ(cur, cat, Q); sync(); return;
  }
  $('#q-color').innerHTML = '';
  setImg(cur.phase === 'done' && Q.aimg || Q.img);   // bei der Lösung ersetzt das Lösungsbild das Fragebild
  const ans = $('#q-answer'), act = $('#q-actions'), buz = $('#q-buzzers'), who = $('#q-who');
  ans.hidden = cur.phase !== 'done';
  if (cur.phase === 'done') ans.innerHTML = solutionHTML(Q);

  if (cur.phase === 'answer') {
    who.innerHTML = cur.attempted.length ? t('q.steals', { team: teamSpan(cur.answering) }) : t('q.isTurn', { team: teamSpan(cur.answering) });
    act.innerHTML = `<button class="btn green" data-a="right">${t('q.right')}</button><button class="btn red" data-a="wrong">${t('q.wrong')}</button>`
      + (cur.attempted.length ? '' : `<button class="btn link" data-a="cancel">${t('q.cancel')}</button>`);
    Timer.start(S.timer, `${cur.c}-${cur.q}-${cur.answering}-${cur.attempted.length}`);
  } else if (cur.phase === 'steal') {
    Timer.stop();
    who.innerHTML = `${cur.msg}<br>${t('q.whoSteal')}`;
    const left = game.teams.map((_, i) => i).filter(i => !cur.attempted.includes(i));
    buz.innerHTML = left.map(i => `<button class="buzzer" data-buzz="${i}" style="--tc:${TEAM_COLORS[i]}"><div class="knob"></div><span>${game.teams[i].emoji} ${esc(game.teams[i].name)}${teamHasPhone(i) ? ' 📱' : ''}</span></button>`).join('');
    act.innerHTML = `<button class="btn ghost" data-a="nobody">${t('q.nobody')}</button>`;
  } else {
    Timer.stop();
    who.innerHTML = cur.msg;
    act.innerHTML = `<button class="btn gold" data-a="next">${t('q.next')}</button>`;
  }
  if (Undo.stack.length && (cur.phase !== 'answer' || cur.attempted.length)) act.innerHTML += `<button class="btn link" data-a="undo">${t('b.undo')}</button>`;
  sync();
}
function buzz(i) {
  const cur = game?.cur;
  if (!cur || cur.phase !== 'steal' || cur.attempted.includes(i) || !game.teams[i]) return;
  Undo.push();
  cur.answering = i; cur.phase = 'answer';
  SFX.buzzer(); saveGame(); renderQ();
}

$('#qcard').addEventListener('click', e => {
  if (ledLock()) return;
  if (game?.final) { finalClick(e); return; }
  const cur = game?.cur; if (!cur) return;
  const bz = e.target.closest('[data-buzz]');
  if (bz) { buzz(+bz.dataset.buzz); return; }
  if (colorClick(e)) return;
  const b = e.target.closest('[data-a]'); if (b) qAction(b.dataset.a);
});
function qAction(a) {
  const cur = game?.cur; if (!cur || game.final) return;
  const pts = ptsOf(cur.c, cur.q);
  const card = $('#qcard');
  if (a === 'undo') { Undo.pop(); return; }
  if (['right', 'wrong', 'nobody', 'next'].includes(a)) Undo.push();
  switch (a) {
    case 'right':
      if (cur.phase !== 'answer') { Undo.stack.pop(); return; }
      changeScore(cur.answering, pts);
      cur.msg = t('q.rightMsg', { pts, team: teamSpan(cur.answering) });
      cur.phase = 'done';
      SFX.correct();
      card.classList.remove('correct'); void card.offsetWidth; card.classList.add('correct');
      break;
    case 'wrong': {
      if (cur.phase !== 'answer') { Undo.stack.pop(); return; }
      const pen = Math.round(pts / 2);
      changeScore(cur.answering, -pen);
      cur.attempted.push(cur.answering);
      const left = game.teams.filter((_, i) => !cur.attempted.includes(i)).length;
      cur.msg = t('q.wrongMsg', { pts: pen, team: teamSpan(cur.answering) });
      cur.phase = left ? 'steal' : 'done';
      if (!left) cur.msg += '<br>' + t('q.noneKnew');
      SFX.wrong();
      card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
      break;
    }
    case 'nobody':
      if (cur.phase !== 'steal') { Undo.stack.pop(); return; }
      cur.msg = t('q.noSteal');
      cur.phase = 'done'; SFX.pop();
      break;
    case 'cancel':
      if (cur.attempted.length || Object.keys(cur.guesses || {}).length) return;
      Undo.stack.pop();   // Schnappschuss vom Öffnen: das Feld ist ja wieder zu
      game.cur = null; saveGame(); closeModal();
      clearPuzzle(); cgFor = null; return;
    case 'reveal': colorReveal(); return;
    case 'next':
      if (cur.phase !== 'done') { Undo.stack.pop(); return; }
      finishQuestion(); return;
    default: return;
  }
  saveGame(); renderQ();
}

const allPlayed = () => Object.keys(game.used).length >= config.categories.length * qCount();
function finishQuestion() {
  const cur = game.cur;
  game.used[key(cur.c, cur.q)] = true;
  game.turn = (cur.picker + 1) % game.teams.length;   // Reihenfolge geht nach dem Team weiter, das gewählt hat
  game.cur = null;
  saveGame();
  closeModal();
  renderBoard(false);
  renderScores();
  clearPuzzle();
  const g = game;
  if (allPlayed()) { setTimeout(() => { if (onBoardWith(g) && !g.cur && !g.final && !g.finished) endGame(); }, 600); return; }
  announce(t('b.turnNow'), game.teams[game.turn].emoji + ' ' + game.teams[game.turn].name, 1300);
}

/* ============================================================
   FINALRUNDE MIT EINSATZ
   game.final = {phase:'wager'|'question'|'judge', wagers:{}, answers:{}, results:{}, open:null}
   ============================================================ */
const finalReady = () => S.final && !!config.final && !!(config.final.q || config.final.img);
/* Höchsteinsatz: eigener Punktestand, mindestens aber der höchste Feldwert – so haben auch Teams mit 0 oder Minus noch eine Chance */
const maxTile = () => Math.max(100, ...config.categories.flatMap(c => c.questions.map(q => +q.points || 0)));
const maxWager = i => Math.max(game.teams[i].score, maxTile());
function endGame(direct) {
  closeModal(); $('#overlay').hidden = true;
  if (!direct && finalReady() && !game.finalDone && !game.final) {
    game.cur = null;
    game.final = { phase: 'wager', wagers: {}, answers: {}, results: {}, open: null };
    saveGame();
    SFX.drumroll();
    announce(t('f.category', { cat: config.final.cat || '?' }), t('f.title'), 2600);
    const g = game;
    setTimeout(() => { if (onBoardWith(g) && g.final) { openModal(); renderFinal(); } }, 2500);
    return;
  }
  showWinner();
}
function renderFinal() {
  const F = game.final, C = config.final, box = $('#q-final');
  resetCard();
  $('#qcard').classList.add('final-q');
  box.hidden = false;
  $('#q-cat').textContent = t('f.title');
  $('#q-pts').textContent = C.cat || '';
  $('#q-pts').classList.remove('joker');
  $('#q-color').innerHTML = '';
  const teams = game.teams.map((_, i) => i);
  const showQ = F.phase !== 'wager';
  $('#q-text').textContent = showQ ? C.q : ''; $('#q-text').hidden = !showQ || !C.q;
  setImg(F.phase === 'judge' && C.aimg || (showQ ? C.img : ''));
  $('#q-answer').hidden = F.phase !== 'judge';
  if (F.phase === 'judge') $('#q-answer').innerHTML = solutionHTML(C);
  const who = $('#q-who'), act = $('#q-actions');

  if (F.phase === 'wager') {
    Timer.stop();
    who.innerHTML = `${t('f.category', { cat: esc(C.cat || '?') })}<br><small>${t('f.wagerPhase')}</small>`;
    const led = ledLock();
    box.innerHTML = `<div class="fw-list">${teams.map(i => {
      const done = i in F.wagers, open = F.open === i && !led;
      return `<div class="fw-team${done ? ' done' : ''}" style="--tc:${TEAM_COLORS[i]}">
        <div class="fw-name">${game.teams[i].emoji} ${esc(game.teams[i].name)}${teamHasPhone(i) ? ' 📱' : ''}</div>
        ${done ? '<div class="fw-state">✔ ••••</div>'
          : open ? `<div class="fw-input"><input type="range" min="0" max="${maxWager(i)}" step="1" value="0" id="fw-range"><b id="fw-val">0</b><small>${t('f.max', { n: maxWager(i) })}</small>
              <button class="btn gold sm" data-fa="set" data-t="${i}">${t('f.set')}</button></div>`
          : led ? `<div class="fw-state">${teamHasPhone(i) ? '📱 …' : '⏳'}</div>`
          : `<button class="btn ghost sm" data-fa="open" data-t="${i}">${t('f.enter')}</button>`}
      </div>`; }).join('')}</div>`;
    const allSet = teams.every(i => i in F.wagers);
    act.innerHTML = `<button class="btn gold" data-fa="showq" ${allSet ? '' : 'disabled'}>${t('f.showQ')}</button>`;
    if (!allSet && Object.keys(F.wagers).length) act.innerHTML += `<button class="btn link" data-fa="showq">${t('f.showQAnyway')}</button>`;
  } else if (F.phase === 'question') {
    who.innerHTML = t('f.writeDown');
    box.innerHTML = `<div class="fw-list">${teams.map(i => `<div class="fw-team${i in F.answers ? ' done' : ''}" style="--tc:${TEAM_COLORS[i]}">
        <div class="fw-name">${game.teams[i].emoji} ${esc(game.teams[i].name)}</div><div class="fw-state">${i in F.answers ? '✔ 📱' : (teamHasPhone(i) ? '📱 …' : '📝')}</div></div>`).join('')}</div>`;
    act.innerHTML = `<button class="btn gold" data-fa="reveal">${t('f.reveal')}</button>`;
    Timer.start(S.timer ? Math.max(S.timer, 30) : 0, 'final');
  } else {
    Timer.stop();
    who.innerHTML = t('f.judge');
    box.innerHTML = `<div class="fw-list">${teams.map(i => {
      const r = F.results[i], w = F.wagers[i] || 0;
      return `<div class="fw-team judge${r === true ? ' right' : r === false ? ' wrong' : ''}" style="--tc:${TEAM_COLORS[i]}">
        <div class="fw-name">${game.teams[i].emoji} ${esc(game.teams[i].name)}</div>
        ${i in F.answers ? `<div class="fw-ans">${t('f.answer', { a: esc(F.answers[i]) })}</div>` : ''}
        <div class="fw-wager">${t('f.wager', { n: w })}</div>
        ${r === undefined ? `<div class="row"><button class="btn green sm" data-fa="right" data-t="${i}">${t('q.right')}</button><button class="btn red sm" data-fa="wrong" data-t="${i}">${t('q.wrong')}</button></div>`
          : `<div class="fw-res">${r ? '+' : '−'}${w}</div>`}
      </div>`; }).join('')}</div>`;
    const allDone = teams.every(i => i in F.results);
    act.innerHTML = `<button class="btn gold" data-fa="winner" ${allDone ? '' : 'disabled'}>${t('f.toWinner')}</button>`;
  }
  if (Undo.stack.length) act.innerHTML += `<button class="btn link" data-fa="undo">${t('b.undo')}</button>`;
  sync();
}
document.addEventListener('input', e => {
  if (e.target.id === 'fw-range') $('#fw-val').textContent = e.target.value;
});
function finalClick(e) {
  const b = e.target.closest('[data-fa]'); if (!b || b.disabled) return;
  finalAction(b.dataset.fa, +b.dataset.t, b.dataset.fa === 'set' ? +$('#fw-range').value || 0 : 0);
}
function finalAction(fa, i, val) {
  const F = game?.final; if (!F) return;
  const valid = Number.isInteger(i) && !!game.teams[i];
  if (fa === 'undo') { Undo.pop(); return; }
  const judge = valid && F.phase === 'judge' && !(i in F.results);
  const ok = { open: valid && F.phase === 'wager', set: valid && F.phase === 'wager', showq: F.phase === 'wager', reveal: F.phase === 'question',
    right: judge, wrong: judge, winner: F.phase === 'judge' && game.teams.every((_, k) => k in F.results) }[fa];
  if (!ok) return;
  if (fa !== 'open') Undo.push();
  switch (fa) {
    case 'open': F.open = i; SFX.pop(); break;
    case 'set': F.wagers[i] = Math.max(0, Math.min(maxWager(i), Math.round(val))); F.open = null; SFX.pop(); break;
    case 'showq': game.teams.forEach((_, k) => { if (!(k in F.wagers)) F.wagers[k] = 0; }); F.phase = 'question'; SFX.open(); break;
    case 'reveal': F.phase = 'judge'; SFX.drumroll(); break;
    case 'right': F.results[i] = true; changeScore(i, F.wagers[i] || 0); SFX.correct(); break;
    case 'wrong': F.results[i] = false; changeScore(i, -(F.wagers[i] || 0)); SFX.wrong(); break;
    case 'winner': game.final = null; game.finalDone = true; saveGame(); showWinner(); return;
    default: return;
  }
  saveGame(); renderFinal();
}

/* ============================================================
   SIEGER
   ============================================================ */
function showWinner(quiet) {
  closeModal();
  $('#overlay').hidden = true;
  game.finished = true; game.cur = null; game.final = null; saveGame();
  const allDone = allPlayed();
  const sorted = game.teams.map((tm, i) => ({ ...tm, i })).sort((a, b) => b.score - a.score);
  const top = sorted[0].score, winners = sorted.filter(tm => tm.score === top);
  $('#winner-label').textContent = winners.length > 1 ? t('w.tie') : t('w.winner');
  $('#winner-name').textContent = winners.map(w => (w.emoji || '') + ' ' + w.name).join(' & ');
  $('#winner-score').textContent = top === 1 ? t('w.withOne') : t('w.with', { n: top });
  let rank = 0, last = null;
  $('#ranking').innerHTML = sorted.map((tm, k) => {
    if (tm.score !== last) { rank = k + 1; last = tm.score; }
    const medal = ['🥇', '🥈', '🥉'][rank - 1] || rank + '.';
    return `<li style="--rd:${.8 + k * .12}s"><span>${medal} ${tm.emoji || ''} ${esc(tm.name)}</span><b>${tm.score}</b></li>`;
  }).join('');
  $('#btn-back-board').hidden = allDone || game.finalDone;
  $('#winner').hidden = false;
  if (!quiet) { SFX.fanfare(); SFX.applause(); }
  Fireworks.start();
  sync();
}
function newGame() {
  const wasLead = ledGame();
  Fireworks.stop(); $('#winner').hidden = true;
  localStorage.removeItem('qd-game'); game = null; Undo.clear();
  if (wasLead) openLobby(); else { renderSetup(); show('screen-setup'); }
}
function backToBoard() {
  if (!game?.finished || $('#btn-back-board').hidden) return;
  Fireworks.stop(); $('#winner').hidden = true;
  game.finished = false; saveGame(); sync();
}
$('#btn-new').onclick = newGame;
$('#btn-back-board').onclick = backToBoard;

/* ============================================================
   ECKEN-BUTTONS, DESIGN, EINSTELLUNGEN
   ============================================================ */
const muteBtn = $('#btn-mute');
const setMuteIcon = () => muteBtn.textContent = SFX.muted ? '🔇' : '🔊';
Music.el.muted = SFX.muted;
muteBtn.onclick = () => { SFX.muted = !SFX.muted; Music.el.muted = SFX.muted; localStorage.setItem('qd-muted', SFX.muted ? '1' : '0'); setMuteIcon(); SFX.pop(); };
// Vollbild gibt es z. B. auf dem iPhone nicht: Knopf dann ausblenden
if (!document.fullscreenEnabled) $('#btn-fullscreen').hidden = true;
// ⋯-Menü (nur auf schmalen Bildschirmen sichtbar): öffnen/schließen
const moreBtn = $('#btn-more'), tools = $('#board-tools');
const setMore = open => { tools.classList.toggle('open', open); moreBtn.setAttribute('aria-expanded', open); };
moreBtn.onclick = e => { e.stopPropagation(); setMore(!tools.classList.contains('open')); };
tools.addEventListener('click', () => setMore(false));
document.addEventListener('click', e => { if (!e.target.closest('.top-right')) setMore(false); });
$('#btn-fullscreen').onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
};
setMuteIcon();

const THEMES = ['lila', 'ozean', 'feuer', 'smaragd', 'neon'];
function applyTheme(id) {
  if (!THEMES.includes(id)) id = THEMES[0];
  document.documentElement.dataset.theme = id;
  localStorage.setItem('qd-theme', id);
  const cs = getComputedStyle(document.documentElement);
  SPARK.gold = cs.getPropertyValue('--gold-rgb').trim();
  SPARK.alt = cs.getPropertyValue('--p-bright-rgb').trim();
  Fireworks.colors = [cs.getPropertyValue('--gold').trim(), cs.getPropertyValue('--gold2').trim(), '#ffffff',
    cs.getPropertyValue('--p-bright').trim(), cs.getPropertyValue('--p-light').trim(), '#ff6fb5', '#38e1ff'];
  document.querySelectorAll('.theme-card').forEach(c => c.classList.toggle('on', c.dataset.themeId === id));
  sync();
}
applyTheme(localStorage.getItem('qd-theme') || 'lila');

const seg = (sel, opts, val, onPick) => {
  const el = $(sel);
  el.innerHTML = opts.map(([v, label]) => `<button class="${String(v) === String(val) ? 'on' : ''}" data-v="${v}">${label}</button>`).join('');
  el.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; onPick(b.dataset.v); SFX.pop(); renderSettings(); };
};
function renderSettings() {
  seg('#set-lang', LANGS.map(l => [l.id, `${l.flag} ${l.name}`]), LANG, v => { setLang(v); relabel(); });
  syncMusicUI();
  $('#set-sfx-vol').value = S.sfxVol;
  $('#theme-cards').innerHTML = THEMES.map(id => `
    <button class="theme-card${document.documentElement.dataset.theme === id ? ' on' : ''}" data-theme="${id}" data-theme-id="${id}">
      <div class="tc-prev">
        <div class="tc-logo">QUIZ<span>⚡</span>SHOW</div>
        <div class="tc-grid">${'<i></i>'.repeat(8)}</div>
        <div class="tc-score"><b></b><b class="a"></b><b></b></div>
      </div>
      <span class="tc-name">${t('th.' + id)}</span>
    </button>`).join('');
  seg('#set-timer', [[0, t('s.off')], [15, '15 s'], [30, '30 s'], [45, '45 s'], [60, '60 s']], S.timer, v => { S.timer = +v; saveS(); if (!S.timer) Timer.stop(); });
  seg('#set-jokers', [[0, t('s.off')], [1, '1'], [2, '2'], [3, '3']], S.jokers, v => { S.jokers = +v; saveS(); });
  seg('#set-final', [[0, t('s.off')], [1, t('s.on')]], S.final ? 1 : 0, v => { S.final = v === '1'; saveS(); });
}
$('#theme-cards').addEventListener('click', e => {
  const b = e.target.closest('[data-theme-id]'); if (!b) return;
  applyTheme(b.dataset.themeId); SFX.pop();
});
$('#set-music').onchange = e => Music.set(e.target.value);
$('#set-music-vol').oninput = e => Music.setVol(+e.target.value);
$('#set-sfx-vol').oninput = e => { S.sfxVol = +e.target.value; saveS(); };
$('#set-sfx-vol').onchange = () => SFX.correct();
$('#btn-settings').onclick = () => { renderSettings(); $('#settings').hidden = false; SFX.pop(); };
function renderGuide() {
  const G = GUIDE[LANG] || GUIDE.de;
  $('#guide-nav').innerHTML = G.map((s, i) => `<button data-g="${i}">${s[0]} ${esc(s[1])}</button>`).join('');
  $('#guide-body').innerHTML = G.map((s, i) => `<section class="guide-sec" id="g-${i}"><h3>${s[0]} ${esc(s[1])}</h3>${s[2]}</section>`).join('');
}
function showGuide() { renderGuide(); $('#guide').hidden = false; $('#guide-body').scrollTop = 0; SFX.pop(); }
$('#btn-guide').onclick = showGuide;
$('#home-guide').onclick = showGuide;
$('#guide-close').onclick = () => { $('#guide').hidden = true; SFX.pop(); };
$('#guide').addEventListener('click', e => {
  if (e.target.id === 'guide') { $('#guide').hidden = true; return; }
  const b = e.target.closest('[data-g]'); if (b) $('#g-' + b.dataset.g).scrollIntoView({ behavior: 'smooth', block: 'start' });
});
$('#set-close').onclick = () => { $('#settings').hidden = true; SFX.pop(); };
$('#settings').addEventListener('click', e => { if (e.target.id === 'settings') $('#settings').hidden = true; });

/* Nach Sprachwechsel alles neu beschriften */
function relabel() {
  applyI18n(); syncMusicUI();
  renderSetup(); renderHome();
  if (screen === 'screen-lobby') renderLobby();
  if (screen === 'screen-editor') renderEditor();
  if (game && screen === 'screen-board') { renderBoard(false); renderScores(); }
  if (!$('#qmodal').hidden && game) { if (game.final) renderFinal(); else if (game.cur) renderQ(); }
  if (!$('#phones').hidden) renderPhones();
  document.title = t('app.title');
}

/* ============================================================
   HANDYS (Raum, QR-Code, Ereignisse)
   ============================================================ */
const teamList = () => game ? game.teams : (mode === 'lead' ? Lobby.teams : teamNames.map((n, i) => ({ name: n, emoji: emojiOf(i) })));
const teamIdx = tid => tid == null ? -1 : (game ? game.teams : Lobby.teams).findIndex(x => x.id === tid);
const membersOf = tid => Object.values(Room.clients).filter(c => c.tid === tid && c.role !== 'lead').length;
function teamHasPhone(i) { const tm = teamList()[i]; return !!tm?.id && membersOf(tm.id) > 0; }
async function openRoom(code) {
  if (Room.link) { try { await Room.link.close(); } catch {} }
  Room.code = code || Net.newCode();
  localStorage.setItem('qs-room', Room.code);
  try {
    Room.link = await Net.host(Room.code);
  } catch { Room.link = null; return; }
  leadSent = ''; puzzleSent = null;   // neuer Raum: alles noch einmal schicken
  Room.link.onEvent(onPhoneEvent);
  Room.link.onClients(raw => {
    const cl = {};
    for (const id in raw) cl[id] = { tid: typeof raw[id].tid === 'string' ? raw[id].tid : null, role: raw[id].role === 'lead' ? 'lead' : 'team', lang: raw[id].lang };
    const before = JSON.stringify(Room.clients); Room.clients = cl;
    if (JSON.stringify(cl) === before) return;
    checkLock(); refreshPhones();
    $('#btn-phones-corner').classList.toggle('live', Object.keys(cl).length > 0);
  });
  sync(true);
  if (screen === 'screen-lobby') renderLobby();
}
/* Raum öffnen, falls noch keiner offen ist. Nie zwei gleichzeitig (sonst käme jeder Handy-Tipp doppelt an) und ohne Internet nicht ewig warten. */
function ensureRoom() {
  if (Room.link) return Promise.resolve();
  Room.opening = Room.opening || openRoom(localStorage.getItem('qs-room')).finally(() => { Room.opening = null; });
  return Promise.race([Room.opening, new Promise(r => setTimeout(r, 5000))]);
}
function refreshPhones() {
  if (!$('#phones').hidden) renderPhones();
  if (screen === 'screen-lobby') renderLobby();
  if (game && screen === 'screen-board') renderScores();
  sync();
}
const phoneURL = () => new URL('play/?r=' + Room.code, location.href.split('?')[0]).toString();
async function ensureQR() {
  if (window.qrcode) return;
  await new Promise(r => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@2.0.4/dist/qrcode.js'; s.onload = s.onerror = r; document.head.appendChild(s); });
}
function qrSVG(url) {
  if (!url || !window.qrcode) return '';
  const q = qrcode(0, 'M'); q.addData(url); q.make();
  return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
}
function renderPhones() {
  $('#ph-code').textContent = Room.code || '…';
  const url = Room.code ? phoneURL() : '';
  $('#ph-link').textContent = url.replace(/^https?:\/\//, ''); $('#ph-link').href = url;
  $('#ph-local').hidden = Net.online;
  $('#ph-qr').innerHTML = qrSVG(url);
  const list = Object.entries(Room.clients), teams = teamList();
  $('#ph-list').innerHTML = list.length
    ? list.map(([id, c]) => {
      if (c.role === 'lead' && id === Lobby.lead) return `<span class="ph-chip" style="--tc:var(--gold)">👑 ${t('lobby.leader')}</span>`;
      const i = teamIdx(c.tid);
      return `<span class="ph-chip" style="--tc:${TEAM_COLORS[i] || '#fff'}">📱 ${i >= 0 ? esc(teams[i].emoji + ' ' + teams[i].name) : '…'}</span>`;
    }).join('')
    : `<span class="hint">${t('p.none')}</span>`;
}
async function showPhones() {
  await ensureRoom();
  await ensureQR();
  renderPhones(); $('#phones').hidden = false; SFX.pop();
}
$('#btn-phones-corner').onclick = showPhones;
$('#ph-close').onclick = () => { $('#phones').hidden = true; };
async function newCode() {
  if (Object.keys(Room.clients).length && !await ask(t('p.newCodeAsk'))) return;
  Lobby.lead = null; saveLobby();
  await openRoom(null); renderPhones(); if (screen === 'screen-lobby') renderLobby(); SFX.pop();
}
$('#ph-new').onclick = newCode;
$('#phones').addEventListener('click', e => { if (e.target.id === 'phones') $('#phones').hidden = true; });

/* ---------- Lobby (Fernseher): QR-Code, Leiter, Teams ---------- */
async function openLobby(force) {
  mode = 'lead';
  const saved = loadGame();
  if (saved && !saved.finished && !force && !await ask(t('b.running'))) return;
  if (saved && !saved.finished) localStorage.removeItem('qd-game');
  game = null; Undo.clear(); closeModal(); $('#winner').hidden = true;
  await ensureRoom();
  await ensureQR();
  show('screen-lobby');
}
const seenTeams = new Set();
function renderLobby() {
  const url = Room.code ? phoneURL() : '';
  $('#lobby-qr').innerHTML = qrSVG(url);
  $('#lobby-code').textContent = Room.code || '…';
  $('#lobby-link').textContent = url.replace(/^https?:\/\//, ''); $('#lobby-link').href = url;
  $('#lobby-local').hidden = Net.online;
  $('#lobby-lead').classList.toggle('on', leadOnline());
  $('#lobby-lead').innerHTML = leadOnline() ? `👑 <b>${t('lobby.leadOn')}</b>` : `👑 ${t('lobby.leadOff')}`;
  $('#lobby-teams').innerHTML = Lobby.teams.length
    ? Lobby.teams.map((tm, i) => `<div class="lobby-team${seenTeams.has(tm.id) ? '' : ' new'}" style="--tc:${TEAM_COLORS[i]}"><span class="e">${esc(tm.emoji)}</span><b>${esc(tm.name)}</b><small>📱 ${membersOf(tm.id)}</small></div>`).join('')
    : `<p class="hint">${t('lobby.noTeams')}</p>`;
  Lobby.teams.forEach(tm => seenTeams.add(tm.id));
  $('#lobby-hint').textContent = !Room.link ? t('lobby.noNet') : !leadOnline() ? t('lobby.hintLead') : !Lobby.teams.length ? t('lobby.hintTeams') : t('lobby.hintStart');
}
$('#lobby-back').onclick = () => show('screen-home');
$('#lobby-newcode').onclick = newCode;

/* Zustand an die Handys schicken (gesammelt, max. ~8x pro Sekunde) */
let syncQueued = false, leadSent = '';
function sync(now) {
  if (!Room.link) return;
  if (now) { syncQueued = false; pushState(); return; }
  if (syncQueued) return;
  syncQueued = true;
  setTimeout(() => { syncQueued = false; if (Room.link) pushState(); }, 60);
}
function pushState() {
  Room.link.publish(phoneState());
  const L = JSON.stringify(leadState());
  if (L !== leadSent) { leadSent = L; Room.link.setMedia('lead', JSON.parse(L)); }
}
const plain = html => { const d = document.createElement('div'); d.innerHTML = html || ''; return d.textContent.trim(); };
function phoneState() {
  const theme = document.documentElement.dataset.theme;
  const list = teamList();
  const teams = list.map((tm, i) => ({ id: tm.id || null, name: tm.name, emoji: tm.emoji || emojiOf(i), score: tm.score || 0, color: TEAM_COLORS[i], members: tm.id ? membersOf(tm.id) : 0 }));
  const localNow = screen === 'screen-board' ? game?.mode === 'local' : mode === 'local' && screen === 'screen-setup';
  const scr = localNow ? 'local' : game && screen === 'screen-board' ? (game.finished ? 'winner' : 'board')
    : screen === 'screen-lobby' ? 'lobby' : 'home';
  const st = { theme, teams, screen: scr, lead: Lobby.lead, leadOn: leadOnline(), local: game ? game.mode === 'local' : mode === 'local' };
  if (scr !== 'board' && scr !== 'winner') return st;   // Menü, Lobby, Notfall-Modus: keine Spieldaten
  st.turn = game.turn; st.rolling = rolling;
  st.board = config.categories.map((c, ci) => ({ name: c.name, tiles: c.questions.map((q, qi) => [q.points, !!game.used[key(ci, qi)]]) }));
  const cur = game.cur;
  if (cur && !$('#qmodal').hidden) {
    const cat = config.categories[cur.c];
    st.q = { cat: cat.name, pts: ptsOf(cur.c, cur.q), joker: isJoker(cur.c, cur.q), type: cat.type === 'color' ? 'color' : 'normal',
      phase: cur.phase, answering: cur.answering, attempted: cur.attempted, picker: cur.picker,
      text: cat.questions[cur.q].q || '', img: !!cat.questions[cur.q].img, guessed: Object.keys(cur.guesses || {}).map(Number), skipped: cur.skipped || [] };
  }
  const F = game.final;
  if (F && !$('#qmodal').hidden) {
    st.final = { phase: F.phase, cat: config.final.cat, max: game.teams.map((_, i) => maxWager(i)),
      wagered: Object.keys(F.wagers).map(Number), answered: Object.keys(F.answers).map(Number),
      text: F.phase !== 'wager' ? config.final.q : '' };
  }
  if (game.finished) {
    const top = Math.max(...game.teams.map(x => x.score));
    st.winners = game.teams.map((x, i) => i).filter(i => game.teams[i].score === top);
  }
  return st;
}
/* Nur für das Leiter-Handy: Lösungen, Einsätze, Steuer-Infos */
function leadState() {
  const L = { canUndo: Undo.stack.length > 0, rules: { timer: S.timer, jokers: S.jokers, final: S.final }, finalReady: !!finalReady(), resume: false, running: false };
  if (screen !== 'screen-board') { const g = loadGame(); L.running = !!g && !g.finished; L.resume = L.running && g.mode === 'lead'; }
  if (!game || screen !== 'screen-board') return L;
  L.total = config.categories.length * qCount(); L.open = L.total - Object.keys(game.used).length;
  L.jokers = game.jokers || [];
  L.backToBoard = !!game.finished && !$('#btn-back-board').hidden;
  const cur = game.cur;
  if (cur && !$('#qmodal').hidden) {
    const Q = config.categories[cur.c].questions[cur.q];
    L.q = { a: Q.a || '', aimg: !!Q.aimg, msg: plain(cur.msg), canCancel: !cur.attempted.length && !Object.keys(cur.guesses || {}).length,
      timer: S.timer && Timer.key ? { paused: Timer.paused, up: Timer.up } : null,
      noImg: config.categories[cur.c].type === 'color' && !Q.img };
  }
  const F = game.final;
  if (F && !$('#qmodal').hidden) L.final = { a: config.final.a || '', aimg: !!config.final.aimg, q: config.final.q || '', wagers: F.wagers, answers: F.answers, results: F.results };
  return L;
}

/* ---------- Ereignisse von den Handys ---------- */
const cleanName = v => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 24);
function onPhoneEvent(e) {
  if (!e || typeof e !== 'object') return;
  const c = Room.clients[e.cid];
  switch (e.t) {
    case 'claim':     // „Ich bin der Leiter“
      if (game?.mode === 'local' || mode === 'local') return;
      if (!Lobby.lead || Lobby.lead === e.cid || !leadOnline()) { Lobby.lead = e.cid; saveLobby(); SFX.pop(); refreshPhones(); }
      return;
    case 'unclaim':
      if (Lobby.lead === e.cid) { Lobby.lead = null; saveLobby(); refreshPhones(); }
      return;
    case 'newTeam': {
      if (screen !== 'screen-lobby' || Lobby.teams.length >= MAX_TEAMS) return;
      const id = String(e.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 12);
      if (!id || Lobby.teams.some(x => x.id === id)) return;
      const n = Lobby.teams.length;
      Lobby.teams.push({ id, name: cleanName(e.name) || t('setup.teamPh', { n: n + 1 }), emoji: EMOJIS.includes(e.emoji) ? e.emoji : EMOJIS[n % EMOJIS.length] });
      saveLobby(); SFX.pop(); refreshPhones();
      return;
    }
    case 'cmd':
      if (e.cid !== Lobby.lead || (screen === 'screen-board' && game?.mode === 'local')) return;
      leadCmd(e); sync();
      return;
  }
  if (!game || game.mode !== 'lead' || !c) return;
  const ti = teamIdx(c.tid);
  if (ti < 0) return;
  switch (e.t) {
    case 'pick':
      if (screen === 'screen-board' && !game.cur && !game.final && !game.finished && !rolling && ti === game.turn) openTile(+e.c, +e.q);
      break;
    case 'buzz': buzz(ti); break;
    case 'color': colorPhoneGuess(ti, e.rgb); break;
    case 'wager': {
      const F = game.final;
      if (!F || F.phase !== 'wager' || ti in F.wagers) return;
      F.wagers[ti] = Math.max(0, Math.min(maxWager(ti), Math.round(+e.n || 0)));
      SFX.pop(); saveGame(); renderFinal(); break;
    }
    case 'answer': {
      const F = game.final;
      if (!F || F.phase !== 'question' || ti in F.answers) return;
      F.answers[ti] = String(e.text || '').slice(0, 80);
      SFX.pop(); saveGame(); renderFinal(); break;
    }
  }
}
/* ---------- Befehle vom Leiter-Handy ---------- */
function leadCmd(e) {
  const onBoard = game && screen === 'screen-board';
  switch (e.cmd) {
    case 'lobby': if (!onBoard || game.finished) openLobby(true); break;
    case 'resume': if (!onBoard && loadGame()?.mode === 'lead') resumeGame(); break;
    case 'home': if (onBoard) goHome(); else if (screen === 'screen-lobby') show('screen-home'); break;
    case 'start': if (screen === 'screen-lobby' && Lobby.teams.length) startLeadGame(); break;
    case 'rules':
      if (screen !== 'screen-lobby') break;
      if ([0, 15, 30, 45, 60].includes(+e.timer)) S.timer = +e.timer;
      if ([0, 1, 2, 3].includes(+e.jokers)) S.jokers = +e.jokers;
      if (typeof e.final === 'boolean') S.final = e.final;
      saveS(); SFX.pop(); break;
    case 'kick':
      if (screen !== 'screen-lobby') break;
      Lobby.teams = Lobby.teams.filter(x => x.id !== e.tid); saveLobby(); SFX.pop(); renderLobby(); break;
    case 'pick': if (onBoard && !game.cur && !game.final && !game.finished && !rolling) openTile(+e.c, +e.q); break;
    case 'q': if (onBoard) qAction(String(e.a)); break;
    case 'buzz': if (onBoard) buzz(+e.team); break;
    case 'colorDone': if (onBoard) colorResolve(); break;
    case 'skip': if (onBoard) skipTeam(); break;
    case 'adj':
      if (onBoard && game.teams[+e.team] && [-100, -50, 50, 100].includes(+e.v)) { Undo.push(); changeScore(+e.team, +e.v); SFX.pop(); }
      break;
    case 'undo': if (onBoard) Undo.pop(); break;
    case 'end': if (onBoard && !game.finished && !game.final) { Undo.push(); endGame(!e.final); } break;
    case 'timer': if (onBoard && Timer.key) ({ pause: () => Timer.pause(), resume: () => Timer.resume(), restart: () => Timer.restart() })[e.a]?.(); break;
    case 'f': if (onBoard) finalAction(String(e.a), +e.team, +e.n || 0); break;
    case 'back': if (onBoard) backToBoard(); break;
    case 'newGame': if (onBoard && game.finished) newGame(); break;
  }
}
/* Escape schließt das oberste Fenster */
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!$('#dialog').hidden) { ask.close?.(); return; }
  if (!$('#emoji-pop').hidden) { $('#emoji-pop').hidden = true; return; }
  for (const id of ['#guide', '#settings', '#phones']) if (!$(id).hidden) { $(id).hidden = true; return; }
  if (typeof setMore === 'function') setMore(false);
});

/* ---------- Selbst-Update: GitHub Pages hält Dateien 10 Min. im Cache ----------
   version.json wird immer frisch geholt. Ist eine neuere Version online,
   wird die Seite mit ?v=<neu> geladen; die neue Adresse umgeht den Cache. */
async function checkForUpdate() {
  if (location.protocol === 'file:') return;
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    const { v } = await r.json();
    if (!v || v === window.APP_VERSION) return;
    if (new URLSearchParams(location.search).get('v') === v) return; // schon versucht, keine Schleife
    if (screen !== 'screen-home') return; // nie mitten im Spiel oder beim Bearbeiten der Fragen
    const u = new URL(location.href); u.searchParams.set('v', v);
    location.replace(u.toString());
  } catch { /* offline o. ä.: einfach weiter */ }
}
checkForUpdate();
addEventListener('visibilitychange', () => { if (!document.hidden && $('#screen-home').classList.contains('active')) checkForUpdate(); });

addEventListener('DOMContentLoaded', async function init() {
  applyI18n(); document.title = t('app.title'); syncMusicUI();
  renderSetup();
  await Store.open();
  await loadConfig();
  Store.onLate = async () => { await loadConfig(); if (screen === 'screen-editor') renderEditor(); };
  ensureRoom();
});
async function loadConfig() {
  const saved = await Store.get('config');
  if (saved && Array.isArray(saved.categories) && saved.categories.length) config = saved;
  let dirty = false;
  if (!localStorage.getItem('qd-color-cat') && !config.categories.some(c => c.type === 'color') && config.categories.length < MAX_CATS) {
    config.categories.push(colorCategory(qCount() || 5)); dirty = true;
  }
  localStorage.setItem('qd-color-cat', '1');
  if (!config.final) { config.final = { ...ex().final, img: '' }; dirty = true; }
  if (dirty) Store.set('config', config);
  renderSetup(); renderHome();
}
