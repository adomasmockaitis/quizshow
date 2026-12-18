'use strict';
/* ============================================================
   QUIZDUELL – Familienabend
   ============================================================ */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TEAM_COLORS = ['#f5c542','#c084fc','#38e1ff','#ff6fb5','#7dff7a','#ff9f43','#ff5c5c','#e5e5e5'];
const MIN_TEAMS = 2, MAX_TEAMS = 8, MAX_CATS = 10, MAX_QS = 10;

/* ---------- Beispiel-Flaggen als SVG (Bild-Kategorie ohne Internet) ---------- */
const svgURL = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
const flagH = cs => svgURL(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 180">${cs.map((c,i)=>`<rect y="${i*180/cs.length}" width="300" height="${180/cs.length+1}" fill="${c}"/>`).join('')}</svg>`);
const flagV = cs => svgURL(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200">${cs.map((c,i)=>`<rect x="${i*300/cs.length}" width="${300/cs.length+1}" height="200" fill="${c}"/>`).join('')}</svg>`);
const flagNordic = (bg, cross) => svgURL(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"><rect width="320" height="200" fill="${bg}"/><rect x="100" width="40" height="200" fill="${cross}"/><rect y="80" width="320" height="40" fill="${cross}"/></svg>`);

function colorCategory(n) {
  const ex = colorExamples();
  return { name: 'Welche Farbe? 🎨', type: 'color', questions: Array.from({ length: n }, (_, i) => ({ ...(ex[i] || blankColorQ()), points: (i + 1) * 100 })) };
}
const blankColorQ = () => ({ q: 'Welche Farbe fehlt?', a: '', img: '', target: [255, 0, 0], tol: 45 });
function defaultConfig() {
  const mk = (name, list) => ({ name, questions: list.map(([q, a, img], i) => ({ points: (i + 1) * 100, q, a, img: img || '' })) });
  return { categories: [
    mk('Allgemeinwissen', [
      ['Wie viele Tage hat ein Schaltjahr?', '366'],
      ['Welches ist das größte Säugetier der Welt?', 'Der Blauwal'],
      ['Wie viele Knochen hat ein erwachsener Mensch ungefähr?', '206'],
      ['Welches chemische Element hat das Symbol „Au“?', 'Gold'],
      ['In welchem Jahr fiel die Berliner Mauer?', '1989'],
    ]),
    mk('Geografie', [
      ['Wie heißt die Hauptstadt von Spanien?', 'Madrid'],
      ['Welcher Fluss fließt durch Köln?', 'Der Rhein'],
      ['Auf welchem Kontinent liegt Ägypten?', 'Afrika'],
      ['Welches ist das flächenmäßig größte Land der Welt?', 'Russland'],
      ['Wie heißt der höchste Berg Afrikas?', 'Kilimandscharo'],
    ]),
    mk('Welches Land? 🏳️', [
      ['', 'Deutschland', flagH(['#000','#dd0000','#ffce00'])],
      ['', 'Italien', flagV(['#009246','#fff','#ce2b37'])],
      ['', 'Schweden', flagNordic('#006aa7','#fecc00')],
      ['', 'Belgien', flagV(['#000','#fdda24','#ef3340'])],
      ['', 'Litauen', flagH(['#fdb913','#006a44','#c1272d'])],
    ]),
    mk('Film & Musik', [
      ['Wie heißt der Schneemann in „Die Eiskönigin“?', 'Olaf'],
      ['Welche Band sang „Yellow Submarine“?', 'The Beatles'],
      ['Wie heißt der Zauberschüler mit der Blitznarbe?', 'Harry Potter'],
      ['Wer spielte Jack in „Titanic“?', 'Leonardo DiCaprio'],
      ['Wie viele Saiten hat eine normale Gitarre?', '6'],
    ]),
    mk('Sport', [
      ['Wie viele Spieler einer Fußballmannschaft stehen auf dem Feld?', '11'],
      ['In welcher Sportart gibt es einen „Slam Dunk“?', 'Basketball'],
      ['Wie lang ist ein Marathon?', '42,195 km'],
      ['Alle wie viele Jahre finden Olympische Sommerspiele statt?', 'Alle 4 Jahre'],
      ['Aus welchem Land stammt Judo?', 'Japan'],
    ]),
    mk('Essen & Trinken', [
      ['Aus welcher Frucht macht man Guacamole?', 'Avocado'],
      ['Aus welchem Land kommt die Pizza ursprünglich?', 'Italien'],
      ['Aus welchem Gemüse wird Sauerkraut gemacht?', 'Weißkohl'],
      ['Was ist die Hauptzutat von Hummus?', 'Kichererbsen'],
      ['Welches ist das teuerste Gewürz der Welt?', 'Safran'],
    ]),
    colorCategory(5),
  ]};
}

/* ---------- Eigener Dialog statt confirm/alert ---------- */
function ask(text, okOnly = false) {
  return new Promise(res => {
    const d = $('#dialog');
    $('#dialog-text').textContent = text;
    $('#dialog-no').hidden = okOnly;
    d.hidden = false;
    const done = v => { d.hidden = true; $('#dialog-yes').onclick = $('#dialog-no').onclick = null; res(v); };
    $('#dialog-yes').onclick = () => done(true);
    $('#dialog-no').onclick = () => done(false);
  });
}
const notify = text => ask(text, true);

/* ---------- Speicher (IndexedDB für Fragen inkl. Bilder, localStorage für Spielstand) ---------- */
const Store = {
  db: null,
  open() {
    return new Promise(res => {
      setTimeout(res, 1500); // falls IndexedDB nicht antwortet: localStorage nutzen
      try {
        const r = indexedDB.open('quizduell', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => { this.db = r.result; res(); };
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
      if (!this.db) { try { localStorage.setItem('qd-' + k, JSON.stringify(v)); res(true); } catch { notify('Speicher voll – bitte kleinere oder weniger Bilder verwenden.'); res(false); } return; }
      const tx = this.db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(v, k);
      tx.oncomplete = () => res(true);
      tx.onerror = () => { notify('Speichern fehlgeschlagen (Speicher voll?).'); res(false); };
    });
  },
};
const saveGame = () => localStorage.setItem('qd-game', JSON.stringify(game));
const loadGame = () => { try { return JSON.parse(localStorage.getItem('qd-game')); } catch { return null; } };

/* ---------- Sounds (alles per WebAudio erzeugt, keine Dateien) ---------- */
const SFX = {
  ctx: null, muted: localStorage.getItem('qd-muted') === '1',
  ac() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },
  tone(f, dur, type = 'sine', vol = .2, when = 0, slide) {
    if (this.muted) return;
    const a = this.ac(), t = a.currentTime + when, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .05);
  },
  noise(dur, vol, freq = 800, when = 0) {
    if (this.muted) return;
    const a = this.ac(), t = a.currentTime + when, len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
    s.buffer = buf; fl.type = 'lowpass'; fl.frequency.value = freq; g.gain.value = vol;
    s.connect(fl).connect(g).connect(a.destination); s.start(t);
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
  start()   { this.tone(150, .6, 'sawtooth', .08, 0, 600); [523, 784, 1047].forEach((f, i) => this.tone(f, .25, 'triangle', .15, .3 + i * .08)); },
};

/* ---------- Echte Sounds (ElevenLabs), Synth-Sounds bleiben als Rückfall ---------- */
const SAMPLES = {};
['correct', 'wrong', 'buzzer', 'applause', 'drumroll'].forEach(n => {
  const a = new Audio(`sounds/${n}.mp3`); a.preload = 'auto'; SAMPLES[n] = a;
});
function playSample(n, vol = 1) {
  if (SFX.muted) return true;
  const a = SAMPLES[n];
  if (!a || a.error) return false;
  const c = a.cloneNode(); c.volume = vol; c.play().catch(() => {});
  return true;
}

/* ---------- Hintergrundmusik ---------- */
const MUSIC = [
  { id: 'off', name: 'Keine Musik' },
  { id: 'jazz', name: '🎷 Jazz' },
  { id: 'elevator', name: '🛗 Fahrstuhl' },
  { id: 'rock', name: '🎸 Rock' },
  { id: 'show', name: '📺 Quizshow' },
];
const Music = {
  el: Object.assign(new Audio(), { loop: true, preload: 'none' }),
  id: localStorage.getItem('qd-music') || 'off',
  vol: +(localStorage.getItem('qd-music-vol') ?? 35),
  setVol(v) { this.vol = v; localStorage.setItem('qd-music-vol', v); this.el.volume = Math.pow(v / 100, 2); },
  set(id) {
    this.id = id; localStorage.setItem('qd-music', id);
    if (id === 'off') { this.el.pause(); return; }
    const src = `music/${id}.mp3`;
    if (!this.el.src.endsWith(src)) this.el.src = src;
    this.el.play().catch(() => {});   // klappt erst nach dem ersten Klick (Browser-Regel)
  },
};
Music.setVol(Music.vol);
$('#music-sel').innerHTML = MUSIC.map(m => `<option value="${m.id}">${m.name}</option>`).join('');
$('#music-sel').value = Music.id;
$('#music-vol').value = Music.vol;
$('#music-sel').onchange = e => Music.set(e.target.value);
$('#music-vol').oninput = e => Music.setVol(+e.target.value);
addEventListener('pointerdown', () => { if (Music.id !== 'off' && Music.el.paused) Music.set(Music.id); }, { once: true });

/* ---------- Zustand ---------- */
let config = defaultConfig();
let game = null;            // {teams:[{name,score}], used:{}, turn, cur, finished}
let teamNames = JSON.parse(localStorage.getItem('qd-names') || 'null') || ['Team 1', 'Team 2'];

/* ---------- Screens ---------- */
function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  document.body.classList.toggle('in-game', id === 'screen-board');
}

/* ============================================================
   SETUP
   ============================================================ */
function renderSetup() {
  $('#team-count').textContent = teamNames.length;
  $('#team-names').innerHTML = teamNames.map((n, i) =>
    `<label class="team-input"><span class="dot" style="background:${TEAM_COLORS[i]};color:${TEAM_COLORS[i]}"></span><input data-i="${i}" value="${esc(n)}" maxlength="24" placeholder="Team ${i + 1}"></label>`).join('');
  const nq = config.categories.reduce((s, c) => s + c.questions.length, 0);
  $('#setup-hint').textContent = `${config.categories.length} Kategorien · ${nq} Fragen`;
  const saved = loadGame();
  $('#btn-resume').hidden = !(saved && !saved.finished);
}
$('#team-names').addEventListener('input', e => {
  if (e.target.dataset.i == null) return;
  teamNames[+e.target.dataset.i] = e.target.value;
  localStorage.setItem('qd-names', JSON.stringify(teamNames));
});
$('#teams-plus').onclick = () => { if (teamNames.length < MAX_TEAMS) { teamNames.push('Team ' + (teamNames.length + 1)); SFX.pop(); renderSetup(); } };
$('#teams-minus').onclick = () => { if (teamNames.length > MIN_TEAMS) { teamNames.pop(); SFX.pop(); renderSetup(); } };
$('#btn-edit').onclick = () => { renderEditor(); show('screen-editor'); };
$('#btn-menu').onclick = () => { $('#scoreboard').classList.remove('adjusting'); renderSetup(); show('screen-setup'); };

$('#btn-start').onclick = async () => {
  const saved = loadGame();
  if (saved && !saved.finished && !await ask('Es gibt noch ein laufendes Spiel. Neues Spiel starten und das alte verwerfen?')) return;
  if (!config.categories.length || !config.categories[0].questions.length) { notify('Es gibt keine Fragen. Bitte erst Fragen anlegen.'); return; }
  const names = teamNames.map((n, i) => n.trim() || 'Team ' + (i + 1));
  localStorage.setItem('qd-names', JSON.stringify(teamNames));
  game = { teams: names.map(name => ({ name, score: 0 })), used: {}, turn: 0, cur: null, finished: false };
  saveGame();
  SFX.start();
  show('screen-board');
  renderBoard(true);
  renderScores();
  setTimeout(pickStarter, 1300);
};
$('#btn-resume').onclick = () => {
  game = loadGame();
  show('screen-board');
  renderBoard(true);
  renderScores();
  if (game.cur) setTimeout(() => { openModal(); renderQ(); }, 600);
};

/* ============================================================
   EDITOR
   ============================================================ */
let saveTimer = null;
const saveConfigSoon = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => Store.set('config', config), 400); };
const qCount = () => config.categories[0]?.questions.length || 0;
const blankQ = i => ({ points: (i + 1) * 100, q: '', a: '', img: '' });

function renderEditor() {
  $('#cat-count').textContent = config.categories.length;
  $('#q-count').textContent = qCount();
  $('#editor').innerHTML = config.categories.map((c, ci) => `
    <div class="panel ed-cat${c.type === 'color' ? ' is-color' : ''}">
      <input data-c="${ci}" data-f="name" value="${esc(c.name)}" placeholder="Kategorie ${ci + 1}">
      <label class="ed-type"><input type="checkbox" data-c="${ci}" data-f="type" ${c.type === 'color' ? 'checked' : ''}> 🎨 Farb-Kategorie</label>
      ${c.questions.map((q, qi) => c.type === 'color' ? `
        <div class="ed-q">
          <label>Punkte</label><input class="pts" type="number" step="50" data-c="${ci}" data-q="${qi}" data-f="points" value="${q.points}">
          <label>Frage</label><input data-c="${ci}" data-q="${qi}" data-f="q" value="${esc(q.q)}" placeholder="z. B. Welche Farbe hat die Mütze?">
          <label>Bild</label>
          <div class="ed-img">
            <button class="btn ghost sm" data-img-up="${ci},${qi}">📁 ${q.img ? 'Anderes Bild' : 'Bild hochladen'}</button>
          </div>
          ${colorEditorHTML(ci, qi, q)}
        </div>` : `
        <div class="ed-q">
          <label>Punkte</label><input class="pts" type="number" step="50" data-c="${ci}" data-q="${qi}" data-f="points" value="${q.points}">
          <label>Frage</label><textarea rows="2" data-c="${ci}" data-q="${qi}" data-f="q" placeholder="Fragetext (optional bei Bildfragen)">${esc(q.q)}</textarea>
          <label>Antwort</label><input data-c="${ci}" data-q="${qi}" data-f="a" value="${esc(q.a)}" placeholder="Lösung">
          <label>Bild</label>
          <div class="ed-img">
            ${q.img ? `<img src="${esc(q.img)}" alt="">` : ''}
            <button class="btn ghost sm" data-img-up="${ci},${qi}">📁 Hochladen</button>
            <button class="btn ghost sm" data-img-url="${ci},${qi}">🔗 Link</button>
            ${q.img ? `<button class="btn danger sm" data-img-del="${ci},${qi}">✕</button>` : ''}
          </div>
        </div>`).join('')}
    </div>`).join('');
  drawColorEditors();
}
$('#editor').addEventListener('input', e => {
  const t = e.target, f = t.dataset.f;
  if (!f) return;
  const c = config.categories[+t.dataset.c];
  if (f === 'name') c.name = t.value;
  else if (f === 'type') {
    c.type = t.checked ? 'color' : undefined;
    if (t.checked) c.questions.forEach(q => { if (!q.target) { q.target = [255, 0, 0]; q.tol = 45; } });
    saveConfigSoon(); renderEditor(); return;
  }
  else if (f === 'tol') { const Q = c.questions[+t.dataset.q]; Q.tol = +t.value; drawColorEditor(+t.dataset.c, +t.dataset.q); }
  else c.questions[+t.dataset.q][f] = f === 'points' ? (parseInt(t.value, 10) || 0) : t.value;
  saveConfigSoon();
});
let imgTarget = null;
$('#editor').addEventListener('click', e => {
  if (e.target.dataset.cpick) { pickColorAt(e); return; }
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.imgUp) { imgTarget = b.dataset.imgUp.split(',').map(Number); $('#img-file').value = ''; $('#img-file').click(); }
  if (b.dataset.imgUrl) {
    const [ci, qi] = b.dataset.imgUrl.split(',').map(Number);
    const url = prompt('Link zum Bild einfügen (muss mit http/https beginnen):', config.categories[ci].questions[qi].img.startsWith('http') ? config.categories[ci].questions[qi].img : '');
    if (url && /^https?:\/\//i.test(url.trim())) { config.categories[ci].questions[qi].img = url.trim(); saveConfigSoon(); renderEditor(); }
    else if (url) notify('Das sieht nicht wie ein Bild-Link aus.');
  }
  if (b.dataset.imgDel) { const [ci, qi] = b.dataset.imgDel.split(',').map(Number); config.categories[ci].questions[qi].img = ''; saveConfigSoon(); renderEditor(); }
});
$('#img-file').addEventListener('change', async e => {
  const file = e.target.files[0]; if (!file || !imgTarget) return;
  try {
    const [ci, qi] = imgTarget, cat = config.categories[ci], Q = cat.questions[qi];
    if (cat.type === 'color') {
      Q.img = await colorImageFromFile(file);
      Q.target = await guessMainColor(Q.img); Q.tol = Q.tol || 45;
    } else Q.img = await shrinkImage(file);
    await Store.set('config', config);
    renderEditor();
  } catch { notify('Das Bild konnte nicht geladen werden.'); }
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
const hasContent = qs => qs.some(q => q.q || q.a || q.img);
$('#cat-plus').onclick = () => {
  if (config.categories.length >= MAX_CATS) return;
  const n = qCount() || 5;
  config.categories.push({ name: 'Neue Kategorie', questions: Array.from({ length: n }, (_, i) => blankQ(i)) });
  saveConfigSoon(); renderEditor();
};
$('#cat-minus').onclick = async () => {
  if (config.categories.length <= 1) return;
  const last = config.categories[config.categories.length - 1];
  if (hasContent(last.questions) && !await ask(`Kategorie „${last.name}“ mit allen Fragen löschen?`)) return;
  config.categories.pop(); saveConfigSoon(); renderEditor();
};
$('#q-plus').onclick = () => {
  if (qCount() >= MAX_QS) return;
  config.categories.forEach(c => c.questions.push(c.type === 'color' ? { ...blankColorQ(), points: (c.questions.length + 1) * 100 } : blankQ(c.questions.length)));
  saveConfigSoon(); renderEditor();
};
$('#q-minus').onclick = async () => {
  if (qCount() <= 1) return;
  if (hasContent(config.categories.map(c => c.questions[c.questions.length - 1])) && !await ask('Die jeweils letzte Frage jeder Kategorie löschen?')) return;
  config.categories.forEach(c => c.questions.pop());
  saveConfigSoon(); renderEditor();
};
$('#btn-autopoints').onclick = () => { config.categories.forEach(c => c.questions.forEach((q, i) => q.points = (i + 1) * 100)); saveConfigSoon(); renderEditor(); };
$('#btn-reset').onclick = async () => {
  if (!await ask('Alle Fragen durch die Beispielfragen ersetzen? Deine eigenen Fragen gehen verloren (vorher am besten exportieren).')) return;
  config = defaultConfig(); Store.set('config', config); renderEditor();
};
$('#btn-export').onclick = () => {
  const blob = new Blob([JSON.stringify(config, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'quizduell-fragen.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('#btn-import').onclick = () => { $('#import-file').value = ''; $('#import-file').click(); };
$('#import-file').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!Array.isArray(data.categories) || !data.categories.length) throw 0;
    const n = Math.max(...data.categories.map(c => (c.questions || []).length), 1);
    config = { categories: data.categories.map(c => ({
      name: String(c.name || ''), type: c.type === 'color' ? 'color' : undefined,
      questions: Array.from({ length: n }, (_, i) => {
        const q = (c.questions || [])[i] || blankQ(i);
        const o = { points: parseInt(q.points, 10) || (i + 1) * 100, q: String(q.q || ''), a: String(q.a || ''), img: String(q.img || '') };
        if (c.type === 'color') { o.target = Array.isArray(q.target) ? q.target.slice(0, 3).map(Number) : [255, 0, 0]; o.tol = +q.tol || 45; }
        return o;
      }),
    })) };
    await Store.set('config', config); renderEditor();
  } catch { notify('Diese Datei ist keine gültige Quizduell-Datei.'); }
});
$('#btn-editor-done').onclick = async () => { clearTimeout(saveTimer); await Store.set('config', config); renderSetup(); show('screen-setup'); };

/* ============================================================
   BOARD
   ============================================================ */
const key = (c, q) => c + '-' + q;
function renderBoard(pop) {
  const cats = config.categories, nq = qCount(), b = $('#board');
  b.style.gridTemplateColumns = `repeat(${cats.length}, 1fr)`;
  b.style.gridTemplateRows = `minmax(0,.75fr) repeat(${nq}, minmax(0,1fr))`;
  let html = cats.map((c, ci) => `<div class="cat-head" style="--pd:${ci * .05}s">${esc(c.name)}</div>`).join('');
  for (let qi = 0; qi < nq; qi++) {
    cats.forEach((c, ci) => {
      const used = game.used[key(ci, qi)];
      html += `<button class="tile${used ? ' used' : ''}" data-c="${ci}" data-q="${qi}" style="--pd:${.25 + (ci + qi) * .05}s;--d:${(ci * 0.7 + qi * 1.3) % 7}s" ${used ? 'disabled' : ''}>${c.questions[qi].points}</button>`;
    });
  }
  b.innerHTML = html;
  b.classList.toggle('pop', !!pop);
  if (pop) setTimeout(() => b.classList.remove('pop'), 2000);
}
$('#board').addEventListener('click', e => {
  const t = e.target.closest('.tile');
  if (!t || t.classList.contains('used') || game.cur || rolling) return;
  t.classList.add('pressing');
  SFX.click();
  setTimeout(() => {
    t.classList.remove('pressing');
    game.cur = { c: +t.dataset.c, q: +t.dataset.q, picker: game.turn, answering: game.turn, attempted: [], phase: 'answer', msg: '' };
    saveGame();
    openModal(); renderQ(); SFX.open();
  }, 280);
});

function renderScores() {
  $('#scoreboard').innerHTML = game.teams.map((t, i) => `
    <div class="team-card${i === game.turn && !rolling ? ' active' : ''}" data-i="${i}" style="--tc:${TEAM_COLORS[i]}">
      <div class="tname">${esc(t.name)}</div>
      <div class="tscore">${t.score}</div>
      <div class="adjust">
        <button data-adj="${i}" data-v="-100">−100</button><button data-adj="${i}" data-v="-50">−50</button>
        <button data-adj="${i}" data-v="50">+50</button><button data-adj="${i}" data-v="100">+100</button>
      </div>
    </div>`).join('');
}
function changeScore(i, delta) {
  game.teams[i].score += delta;
  saveGame();
  renderScores();
  const card = document.querySelector(`.team-card[data-i="${i}"]`);
  if (!card) return;
  card.classList.add('bump');
  const f = document.createElement('div');
  f.className = 'float-pts ' + (delta >= 0 ? 'plus' : 'minus');
  f.textContent = (delta >= 0 ? '+' : '−') + Math.abs(delta);
  card.appendChild(f);
  setTimeout(() => f.remove(), 1500);
}
$('#scoreboard').addEventListener('click', e => {
  const b = e.target.closest('[data-adj]'); if (!b) return;
  changeScore(+b.dataset.adj, +b.dataset.v); SFX.pop();
});
$('#btn-adjust').onclick = () => $('#scoreboard').classList.toggle('adjusting');
$('#btn-skip').onclick = () => {
  if (rolling) return;
  game.turn = (game.turn + 1) % game.teams.length;
  saveGame(); renderScores(); SFX.pop();
  announce('Jetzt dran', game.teams[game.turn].name, 1300);
};
$('#btn-end').onclick = async () => { if (await ask('Spiel wirklich beenden und den Sieger auswerten?')) showWinner(); };

/* ---------- Wer fängt an? (Zufall mit Roulette-Animation) ---------- */
let rolling = false;
function pickStarter() {
  rolling = true;
  SFX.drumroll();
  const n = game.teams.length, target = Math.floor(Math.random() * n);
  const steps = n * 3 + target + Math.floor(Math.random() * 2) * n; // endet auf target
  const ov = $('#overlay'), big = $('#overlay-big');
  $('#overlay-small').textContent = 'Wer fängt an?';
  big.classList.remove('final');
  ov.hidden = false;
  let i = 0;
  renderScores();
  const step = () => {
    const idx = i % n;
    document.querySelectorAll('.team-card').forEach((c, k) => c.classList.toggle('roll', k === idx));
    big.textContent = game.teams[idx].name;
    big.style.color = TEAM_COLORS[idx];
    SFX.tick();
    if (i >= steps) {
      game.turn = target; rolling = false; saveGame();
      setTimeout(() => {
        document.querySelectorAll('.team-card').forEach(c => c.classList.remove('roll'));
        $('#overlay-small').textContent = '🎉 Es beginnt 🎉';
        big.classList.add('final');
        SFX.fanfare();
        renderScores();
        setTimeout(() => { ov.hidden = true; big.style.color = ''; }, 2200);
      }, 250);
      return;
    }
    i++;
    const progress = i / steps;
    setTimeout(step, 60 + Math.pow(progress, 3) * 420);
  };
  step();
}
function announce(small, bigText, ms = 1500) {
  const ov = $('#overlay'), big = $('#overlay-big');
  $('#overlay-small').textContent = small;
  big.textContent = bigText;
  big.classList.remove('final'); void big.offsetWidth; big.classList.add('final');
  ov.hidden = false;
  clearTimeout(announce.t);
  announce.t = setTimeout(() => { ov.hidden = true; }, ms);
}
$('#overlay').onclick = () => { if (!rolling) $('#overlay').hidden = true; };

/* ============================================================
   FRAGE
   ============================================================ */
function openModal() { $('#qmodal').hidden = false; const c = $('#qcard'); c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; }
function closeModal() { $('#qmodal').hidden = true; }
const teamSpan = i => `<span class="tn" style="--tc:${TEAM_COLORS[i]}">${esc(game.teams[i].name)}</span>`;

function renderQ() {
  const cur = game.cur, cat = config.categories[cur.c], Q = cat?.questions[cur.q];
  if (!Q) { game.cur = null; saveGame(); closeModal(); return; }
  $('#q-cat').textContent = cat.name;
  $('#q-pts').textContent = Q.points + ' Punkte';
  const isColor = cat.type === 'color';
  $('#qcard').classList.toggle('color-q', isColor);
  $('#q-color').hidden = !isColor;
  if (isColor) {
    $('#q-img').hidden = true; $('#q-answer').hidden = true; $('#q-buzzers').innerHTML = '';
    $('#q-text').textContent = Q.q; $('#q-text').hidden = !Q.q;
    if (!Q.img) { $('#q-color').innerHTML = '<p class="hint">Für diese Frage ist noch kein Bild hinterlegt.</p>'; $('#q-who').innerHTML = ''; $('#q-actions').innerHTML = '<button class="btn link" data-a="cancel">Schließen</button>'; return; }
    renderColorQ(cur, cat, Q); return;
  }
  $('#q-color').innerHTML = '';
  const img = $('#q-img');
  if (Q.img) { img.src = Q.img; img.hidden = false; } else { img.hidden = true; img.removeAttribute('src'); }
  $('#q-text').textContent = Q.q;
  $('#q-text').hidden = !Q.q;
  const ans = $('#q-answer'), act = $('#q-actions'), buz = $('#q-buzzers'), who = $('#q-who');
  buz.innerHTML = ''; act.innerHTML = '';
  ans.hidden = cur.phase !== 'done';
  if (cur.phase === 'done') ans.innerHTML = `<small>LÖSUNG</small>${esc(Q.a || '–')}`;

  if (cur.phase === 'answer') {
    who.innerHTML = cur.attempted.length
      ? `⚡ ${teamSpan(cur.answering)} klaut die Frage!`
      : `${teamSpan(cur.answering)} ist dran`;
    act.innerHTML = `<button class="btn green" data-a="right">✔ Richtig</button><button class="btn red" data-a="wrong">✘ Falsch</button>`
      + (cur.attempted.length ? '' : `<button class="btn link" data-a="cancel">Abbrechen (versehentlich geöffnet)</button>`);
  } else if (cur.phase === 'steal') {
    who.innerHTML = `${cur.msg}<br>Wer will klauen? Buzzer drücken!`;
    const left = game.teams.map((_, i) => i).filter(i => !cur.attempted.includes(i));
    buz.innerHTML = left.map(i => `<button class="buzzer" data-buzz="${i}" style="--tc:${TEAM_COLORS[i]}"><div class="knob"></div><span>${esc(game.teams[i].name)}</span></button>`).join('');
    act.innerHTML = `<button class="btn ghost" data-a="nobody">Niemand – Lösung zeigen</button>`;
  } else {
    who.innerHTML = cur.msg;
    act.innerHTML = `<button class="btn gold" data-a="next">Weiter ➜</button>`;
  }
}

$('#qcard').addEventListener('click', e => {
  const cur = game?.cur; if (!cur) return;
  const bz = e.target.closest('[data-buzz]');
  if (bz && cur.phase === 'steal') {
    cur.answering = +bz.dataset.buzz; cur.phase = 'answer';
    SFX.buzzer(); saveGame(); renderQ(); return;
  }
  if (colorClick(e)) return;
  const b = e.target.closest('[data-a]'); if (!b) return;
  const pts = config.categories[cur.c].questions[cur.q].points;
  const card = $('#qcard');
  switch (b.dataset.a) {
    case 'right':
      if (cur.phase !== 'answer') return;
      changeScore(cur.answering, pts);
      cur.msg = `✅ Richtig! +${pts} für ${teamSpan(cur.answering)}`;
      cur.phase = 'done';
      SFX.correct();
      card.classList.remove('correct'); void card.offsetWidth; card.classList.add('correct');
      break;
    case 'wrong': {
      if (cur.phase !== 'answer') return;
      const pen = Math.round(pts / 2);
      changeScore(cur.answering, -pen);
      cur.attempted.push(cur.answering);
      const left = game.teams.filter((_, i) => !cur.attempted.includes(i)).length;
      cur.msg = `❌ Falsch! −${pen} für ${teamSpan(cur.answering)}`;
      cur.phase = left ? 'steal' : 'done';
      if (!left) cur.msg += '<br>Keiner wusste es.';
      SFX.wrong();
      card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
      break;
    }
    case 'nobody':
      cur.msg = 'Keiner wollte klauen.';
      cur.phase = 'done'; SFX.pop();
      break;
    case 'cancel':
      game.cur = null; saveGame(); closeModal(); return;
    case 'next':
      finishQuestion(); return;
  }
  saveGame(); renderQ();
});

function finishQuestion() {
  const cur = game.cur;
  game.used[key(cur.c, cur.q)] = true;
  game.turn = (cur.picker + 1) % game.teams.length;   // Reihenfolge geht nach dem Team weiter, das gewählt hat
  game.cur = null;
  saveGame();
  closeModal();
  renderBoard(false);
  renderScores();
  const total = config.categories.length * qCount();
  if (Object.keys(game.used).length >= total) { setTimeout(showWinner, 600); return; }
  announce('Jetzt dran', game.teams[game.turn].name, 1300);
}

/* ============================================================
   SIEGER + FEUERWERK
   ============================================================ */
function showWinner() {
  closeModal();
  $('#overlay').hidden = true;
  game.finished = true; game.cur = null; saveGame();
  const allDone = Object.keys(game.used).length >= config.categories.length * qCount();
  showWinnerScreen(game.teams, !allDone, 'Punkten');
}
function showWinnerScreen(teams, canGoBack, unit) {
  const sorted = teams.map((t, i) => ({ ...t, i })).sort((a, b) => b.score - a.score);
  const top = sorted[0].score, winners = sorted.filter(t => t.score === top);
  $('#winner-label').textContent = winners.length > 1 ? 'UNENTSCHIEDEN' : 'SIEGER';
  $('#winner-name').textContent = winners.map(w => w.name).join(' & ');
  $('#winner-score').textContent = `mit ${top} ${top === 1 && unit === 'Punkten' ? 'Punkt' : unit}`;
  let rank = 0, last = null;
  $('#ranking').innerHTML = sorted.map((t, k) => {
    if (t.score !== last) { rank = k + 1; last = t.score; }
    const medal = ['🥇', '🥈', '🥉'][rank - 1] || rank + '.';
    return `<li style="--rd:${.8 + k * .12}s"><span>${medal} ${esc(t.name)}</span><b>${t.score}</b></li>`;
  }).join('');
  $('#btn-back-board').hidden = !canGoBack;
  $('#winner').hidden = false;
  SFX.fanfare();
  SFX.applause();
  Fireworks.start();
}
$('#btn-new').onclick = () => {
  Fireworks.stop(); $('#winner').hidden = true;
  localStorage.removeItem('qd-game'); game = null;
  renderSetup(); show('screen-setup');
};
$('#btn-back-board').onclick = () => {
  Fireworks.stop(); $('#winner').hidden = true;
  game.finished = false; saveGame();
};

const Fireworks = {
  cv: $('#fireworks'), parts: [], rockets: [], on: false, last: 0, nextLaunch: 0,
  colors: ['#f5c542', '#ffe08a', '#ffffff', '#a855f7', '#c084fc', '#ff6fb5', '#38e1ff'],
  start() { this.on = true; this.resize(); this.parts = []; this.rockets = []; this.nextLaunch = 0; requestAnimationFrame(t => this.loop(t)); },
  stop() { this.on = false; },
  resize() { this.cv.width = innerWidth * devicePixelRatio; this.cv.height = innerHeight * devicePixelRatio; },
  launch() {
    const W = this.cv.width, H = this.cv.height;
    this.rockets.push({ x: W * (.15 + Math.random() * .7), y: H, vx: (Math.random() - .5) * 2 * devicePixelRatio,
      vy: -(H / 75) * (0.85 + Math.random() * .35), color: this.colors[Math.random() * this.colors.length | 0], ty: H * (.12 + Math.random() * .35) });
  },
  explode(r) {
    const n = 70 + Math.random() * 50 | 0, ring = Math.random() < .3, s = devicePixelRatio;
    const c2 = this.colors[Math.random() * this.colors.length | 0];
    for (let i = 0; i < n; i++) {
      const a = Math.PI * 2 * i / n + Math.random() * .1, sp = (ring ? 5 : 1 + Math.random() * 5.5) * s;
      this.parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, decay: .008 + Math.random() * .012, color: Math.random() < .5 ? r.color : c2, size: (1.5 + Math.random() * 1.8) * s });
    }
    SFX.boom(); if (Math.random() < .6) SFX.crackle();
  },
  loop(t) {
    if (!this.on) { this.cv.getContext('2d').clearRect(0, 0, this.cv.width, this.cv.height); return; }
    const cx = this.cv.getContext('2d');
    if (t > this.nextLaunch) { this.launch(); if (Math.random() < .35) this.launch(); this.nextLaunch = t + 450 + Math.random() * 700; }
    cx.globalCompositeOperation = 'destination-out';
    cx.fillStyle = 'rgba(0,0,0,.22)'; cx.fillRect(0, 0, this.cv.width, this.cv.height);
    cx.globalCompositeOperation = 'lighter';
    this.rockets = this.rockets.filter(r => {
      r.x += r.vx; r.y += r.vy; r.vy += .12 * devicePixelRatio;
      cx.fillStyle = r.color; cx.beginPath(); cx.arc(r.x, r.y, 2.5 * devicePixelRatio, 0, 7); cx.fill();
      if (r.y <= r.ty || r.vy >= 0) { this.explode(r); return false; }
      return true;
    });
    this.parts = this.parts.filter(p => {
      p.x += p.vx; p.y += p.vy; p.vx *= .975; p.vy = p.vy * .975 + .06 * devicePixelRatio; p.life -= p.decay;
      if (p.life <= 0) return false;
      cx.globalAlpha = Math.min(1, p.life * 1.5);
      cx.fillStyle = p.color; cx.beginPath(); cx.arc(p.x, p.y, p.size, 0, 7); cx.fill();
      cx.globalAlpha = 1;
      return true;
    });
    requestAnimationFrame(tt => this.loop(tt));
  },
};
addEventListener('resize', () => { if (Fireworks.on) Fireworks.resize(); });

/* ============================================================
   HINTERGRUND-GLITZER
   ============================================================ */
const SPARK = { gold: '245,197,66', alt: '168,85,247' };
(function sparkles() {
  const cv = $('#sparkles'), cx = cv.getContext('2d');
  let W, H, dots = [];
  const resize = () => {
    W = cv.width = innerWidth; H = cv.height = innerHeight;
    dots = Array.from({ length: Math.round(W * H / 22000) }, () => ({
      x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.6 + .3,
      vy: -(Math.random() * .25 + .05), vx: (Math.random() - .5) * .1, ph: Math.random() * 6.28, sp: .01 + Math.random() * .03,
      gold: Math.random() < .6,
    }));
  };
  resize(); addEventListener('resize', resize);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  (function loop() {
    cx.clearRect(0, 0, W, H);
    for (const d of dots) {
      if (!reduce) { d.x += d.vx; d.y += d.vy; d.ph += d.sp; }
      if (d.y < -5) { d.y = H + 5; d.x = Math.random() * W; }
      const a = .25 + .75 * Math.abs(Math.sin(d.ph));
      cx.fillStyle = d.gold ? `rgba(${SPARK.gold},${a * .8})` : `rgba(${SPARK.alt},${a * .6})`;
      cx.beginPath(); cx.arc(d.x, d.y, d.r * (d.r > 1.4 ? a + .3 : 1), 0, 7); cx.fill();
      if (d.r > 1.6 && a > .9) { // kleiner Glitzer-Stern
        cx.strokeStyle = `rgba(255,240,180,${(a - .9) * 6})`; cx.lineWidth = .7;
        cx.beginPath(); cx.moveTo(d.x - 5, d.y); cx.lineTo(d.x + 5, d.y); cx.moveTo(d.x, d.y - 5); cx.lineTo(d.x, d.y + 5); cx.stroke();
      }
    }
    requestAnimationFrame(loop);
  })();
})();

/* ============================================================
   Ecken-Buttons + Start
   ============================================================ */
const muteBtn = $('#btn-mute');
const setMuteIcon = () => muteBtn.textContent = SFX.muted ? '🔇' : '🔊';
muteBtn.onclick = () => { SFX.muted = !SFX.muted; localStorage.setItem('qd-muted', SFX.muted ? '1' : '0'); setMuteIcon(); SFX.pop(); };
$('#btn-fullscreen').onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
};
setMuteIcon();

/* ---------- Farbpaletten ---------- */
const THEMES = [
  { id: 'lila',    name: 'Lila & Gold',   a: '#6d28d9', b: '#f5c542' },
  { id: 'ozean',   name: 'Ozean',         a: '#1d4ed8', b: '#67e8f9' },
  { id: 'feuer',   name: 'Feuer',         a: '#dc2626', b: '#fbbf24' },
  { id: 'smaragd', name: 'Smaragd',       a: '#15803d', b: '#f5c542' },
  { id: 'neon',    name: 'Neon',          a: '#db2777', b: '#22d3ee' },
];
function applyTheme(id) {
  const t = THEMES.find(x => x.id === id) || THEMES[0];
  document.documentElement.dataset.theme = t.id;
  localStorage.setItem('qd-theme', t.id);
  $('#tp-name').textContent = t.name;
  $('#tp-swatches').innerHTML = THEMES.map(x =>
    `<button class="swatch${x.id === t.id ? ' on' : ''}" data-theme-id="${x.id}" title="${x.name}" style="--a:${x.a};--b:${x.b}"></button>`).join('');
  const cs = getComputedStyle(document.documentElement);
  SPARK.gold = cs.getPropertyValue('--gold-rgb').trim();
  SPARK.alt = cs.getPropertyValue('--p-bright-rgb').trim();
  Fireworks.colors = [cs.getPropertyValue('--gold').trim(), cs.getPropertyValue('--gold2').trim(), '#ffffff',
    cs.getPropertyValue('--p-bright').trim(), cs.getPropertyValue('--p-light').trim(), '#ff6fb5', '#38e1ff'];
}
$('#tp-swatches').addEventListener('click', e => {
  const b = e.target.closest('[data-theme-id]'); if (!b) return;
  applyTheme(b.dataset.themeId); SFX.pop();
});
$('#tp-name').onclick = () => { // Durchklicken
  const i = THEMES.findIndex(x => x.id === document.documentElement.dataset.theme);
  applyTheme(THEMES[(i + 1) % THEMES.length].id); SFX.pop();
};
$('#tp-name').style.cursor = 'pointer';
applyTheme(localStorage.getItem('qd-theme') || 'lila');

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
    if (game?.cur || $('#qmodal').hidden === false) return;          // nie mitten in einer Frage
    const u = new URL(location.href); u.searchParams.set('v', v);
    location.replace(u.toString());
  } catch { /* offline o. ä.: einfach weiter */ }
}
checkForUpdate();
addEventListener('visibilitychange', () => { if (!document.hidden && $('#screen-setup').classList.contains('active')) checkForUpdate(); });

addEventListener('DOMContentLoaded', async function init() {
  renderSetup();
  await Store.open();
  const saved = await Store.get('config');
  if (saved && Array.isArray(saved.categories) && saved.categories.length) config = saved;
  if (!localStorage.getItem('qd-color-cat') && !config.categories.some(c => c.type === 'color') && config.categories.length < MAX_CATS) {
    config.categories.push(colorCategory(qCount() || 5));
    Store.set('config', config);
  }
  localStorage.setItem('qd-color-cat', '1');
  renderSetup();
});
