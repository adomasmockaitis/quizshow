'use strict';
/* ============================================================
   FARB-DUELL
   Ein Bild (Logo, Cartoon-Figur …) wird gezeigt, eine Farbe darin ist grau.
   Jedes Team stellt nacheinander mit Reglern die Farbe ein.
   Am Ende: alle Versuche + Original, wer am nächsten dran ist, gewinnt die Runde.
   Nutzt Helfer aus app.js ($, esc, Store, SFX, ask, notify, show, announce …).
   ============================================================ */
let colorItems = [];
let colorGame = null;   // {teams, start, round, turn, guesses, over}
const PUZZLE_GREY = [140, 140, 140];
const prepCache = new Map();

/* ---------- Beispielbilder (SVG, damit sie ohne Internet gehen) ---------- */
const exDuck = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#7cc7f2"/><rect y="220" width="400" height="80" fill="#2f7fc1"/>
<ellipse cx="200" cy="205" rx="120" ry="62" fill="#ffd21f"/><circle cx="265" cy="125" r="55" fill="#ffd21f"/>
<path d="M310 120 Q365 125 360 140 Q330 152 305 142 Z" fill="#ff5a1f"/><circle cx="278" cy="110" r="9" fill="#1a1a1a"/><circle cx="281" cy="107" r="3" fill="#fff"/>
<path d="M110 200 Q150 160 190 205" stroke="#e6b800" stroke-width="8" fill="none" stroke-linecap="round"/></svg>`;
const exSmiley = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#3b1a6b"/>
<circle cx="200" cy="150" r="115" fill="#ffcc00"/><ellipse cx="160" cy="120" rx="14" ry="22" fill="#3a2a00"/><ellipse cx="240" cy="120" rx="14" ry="22" fill="#3a2a00"/>
<path d="M130 175 Q200 245 270 175" stroke="#3a2a00" stroke-width="14" fill="none" stroke-linecap="round"/></svg>`;
const exHeart = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#ffffff"/>
<path d="M200 260 C 60 170 70 60 145 60 C 180 60 200 90 200 105 C 200 90 220 60 255 60 C 330 60 340 170 200 260 Z" fill="#e11d48"/>
<text x="200" y="292" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="22" fill="#222">LOVE BRAND</text></svg>`;
function defaultColorItems() {
  return [
    { name: 'Gummiente', hint: 'Welche Farbe hat der Schnabel?', img: svgURL(exDuck), target: [255, 90, 31], tol: 45 },
    { name: 'Smiley', hint: 'Welche Farbe hat das Gesicht?', img: svgURL(exSmiley), target: [255, 204, 0], tol: 45 },
    { name: 'Herz-Logo', hint: 'Welche Farbe hat das Herz?', img: svgURL(exHeart), target: [225, 29, 72], tol: 45 },
  ];
}

/* ---------- Farb-Mathe ---------- */
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const rgbCss = c => `rgb(${c.map(Math.round).join(',')})`;
const lum = (r, g, b) => .299 * r + .587 * g + .114 * b;
function hsl2rgb(h, s, l) {
  s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}
function rgb2lab([r, g, b]) {
  const lin = v => { v /= 255; return v > .04045 ? Math.pow((v + .055) / 1.055, 2.4) : v / 12.92; };
  const R = lin(r), G = lin(g), B = lin(b);
  let x = (R * .4124 + G * .3576 + B * .1805) / .95047, y = R * .2126 + G * .7152 + B * .0722, z = (R * .0193 + G * .1192 + B * .9505) / 1.08883;
  const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  x = f(x); y = f(y); z = f(z);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const deltaE = (a, b) => { const A = rgb2lab(a), B = rgb2lab(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); };
const accuracy = (g, t) => Math.max(0, Math.round(100 - deltaE(g, t)));

/* ---------- Bild vorbereiten: Original-Pixel + Maske der Zielfarbe ---------- */
function loadImg(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}
async function prep(item) {
  let p = prepCache.get(item.img);
  if (!p) {
    const img = await loadImg(item.img);
    let w = img.naturalWidth || 400, h = img.naturalHeight || 300;
    const s = 1000 / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s);  // auf ~1000 px bringen (auch hochskalieren)
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0, w, h);
    p = { w, h, orig: cx.getImageData(0, 0, w, h) };
    prepCache.set(item.img, p);
  }
  const key = item.target.join(',') + '|' + item.tol;
  if (p.maskKey !== key) { p.mask = makeMask(p.orig, item.target, item.tol); p.maskKey = key; }
  return p;
}
function makeMask(id, t, tol) {
  const d = id.data, m = new Float32Array(d.length / 4), band = 22;
  for (let i = 0, j = 0; i < d.length; i += 4, j++) {
    if (d[i + 3] < 10) continue;
    const dist = Math.hypot(d[i] - t[0], d[i + 1] - t[1], d[i + 2] - t[2]);
    m[j] = dist <= tol ? 1 : dist >= tol + band ? 0 : 1 - (dist - tol) / band;
  }
  return m;
}
/* Zeichnet das Bild, wobei die Ziel-Fläche in `color` erscheint (Schatten/Lichter bleiben erhalten). */
function paint(p, item, color, canvas) {
  canvas.width = p.w; canvas.height = p.h;
  if (!color) { canvas.getContext('2d').putImageData(p.orig, 0, 0); return; }
  const src = p.orig.data, out = new ImageData(p.w, p.h), d = out.data, m = p.mask;
  const lt = lum(...item.target);
  for (let i = 0, j = 0; i < src.length; i += 4, j++) {
    const w = m[j];
    if (!w) { d[i] = src[i]; d[i + 1] = src[i + 1]; d[i + 2] = src[i + 2]; d[i + 3] = src[i + 3]; continue; }
    const off = lum(src[i], src[i + 1], src[i + 2]) - lt;
    d[i] = src[i] * (1 - w) + (color[0] + off) * w;
    d[i + 1] = src[i + 1] * (1 - w) + (color[1] + off) * w;
    d[i + 2] = src[i + 2] * (1 - w) + (color[2] + off) * w;
    d[i + 3] = src[i + 3];
  }
  canvas.getContext('2d').putImageData(out, 0, 0);
}

/* ---------- Speichern / Laden ---------- */
let ceSaveT = null;
const saveColors = () => { clearTimeout(ceSaveT); ceSaveT = setTimeout(() => Store.set('colors', colorItems), 300); };
async function initColor() {
  const saved = await Store.get('colors');
  colorItems = Array.isArray(saved) ? saved : defaultColorItems();
}

/* ============================================================
   EDITOR
   ============================================================ */
function openColorEditor() { renderColorEditor(); show('screen-color-editor'); }
function renderColorEditor() {
  $('#ce-list').innerHTML = colorItems.length ? colorItems.map((it, i) => `
    <div class="panel ce-item" data-i="${i}">
      <div class="ce-row">
        <span class="ce-num">${i + 1}</span>
        <input class="ce-name" data-f="name" value="${esc(it.name)}" placeholder="Name, z. B. Simpsons – Homer">
        <button class="btn danger sm" data-act="del" title="Bild löschen">✕</button>
      </div>
      <input class="ce-hint" data-f="hint" value="${esc(it.hint)}" placeholder="Frage, z. B. Welche Farbe hat die Mütze?">
      <div class="ce-imgs">
        <figure><figcaption>Original – tippe auf die Farbe</figcaption><canvas class="ce-orig" data-act="pick"></canvas></figure>
        <figure><figcaption>So sehen es die Spieler</figcaption><canvas class="ce-prev"></canvas></figure>
      </div>
      <div class="ce-row">
        <span class="ce-swatch" style="background:${rgbCss(it.target)}"></span><span class="ce-hex">Zielfarbe ${hex(it.target)}</span>
        <label class="ce-tol">Toleranz <input type="range" min="5" max="120" value="${it.tol}" data-f="tol"></label>
        <button class="btn ghost sm" data-act="img">📁 Bild ändern</button>
      </div>
    </div>`).join('') : '<p class="hint center">Noch keine Bilder. Oben auf „＋ Bild hinzufügen“ tippen.</p>';
  colorItems.forEach((_, i) => drawEditorItem(i));
}
async function drawEditorItem(i) {
  const it = colorItems[i], card = document.querySelector(`.ce-item[data-i="${i}"]`);
  if (!card) return;
  try {
    const p = await prep(it);
    paint(p, it, null, card.querySelector('.ce-orig'));
    paint(p, it, PUZZLE_GREY, card.querySelector('.ce-prev'));
    card.querySelector('.ce-swatch').style.background = rgbCss(it.target);
    card.querySelector('.ce-hex').textContent = 'Zielfarbe ' + hex(it.target);
  } catch { card.querySelector('.ce-imgs').innerHTML = '<p class="hint">Bild konnte nicht geladen werden.</p>'; }
}
$('#ce-list').addEventListener('input', e => {
  const card = e.target.closest('.ce-item'), f = e.target.dataset.f; if (!card || !f) return;
  const i = +card.dataset.i;
  if (f === 'tol') { colorItems[i].tol = +e.target.value; drawEditorItem(i); }
  else colorItems[i][f] = e.target.value;
  saveColors();
});
let ceTarget = null;
$('#ce-list').addEventListener('click', async e => {
  const card = e.target.closest('.ce-item'); if (!card) return;
  const i = +card.dataset.i, act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'del') {
    if (!await ask(`„${colorItems[i].name || 'Bild ' + (i + 1)}“ löschen?`)) return;
    colorItems.splice(i, 1); saveColors(); renderColorEditor();
  } else if (act === 'img') {
    ceTarget = i; $('#ce-file').value = ''; $('#ce-file').click();
  } else if (act === 'pick') {
    const cv = e.target, r = cv.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / r.width * cv.width), y = Math.floor((e.clientY - r.top) / r.height * cv.height);
    const p = await prep(colorItems[i]), k = (y * p.w + x) * 4, d = p.orig.data;
    colorItems[i].target = [d[k], d[k + 1], d[k + 2]];
    SFX.pop(); saveColors(); drawEditorItem(i);
  }
});
$('#ce-add').onclick = () => { ceTarget = -1; $('#ce-file').value = ''; $('#ce-file').click(); };
$('#ce-file').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const img = await colorImageFromFile(f);
    if (ceTarget === -1) colorItems.push({ name: f.name.replace(/\.[^.]+$/, ''), hint: 'Welche Farbe hat …?', img, target: [128, 128, 128], tol: 45 });
    else colorItems[ceTarget].img = img;
    await Store.set('colors', colorItems);
    renderColorEditor();
    if (ceTarget === -1) {
      notify('Jetzt im linken Bild auf die Farbe tippen, die erraten werden soll.');
      document.querySelector('.ce-item:last-child')?.scrollIntoView({ behavior: 'smooth' });
    }
  } catch { notify('Das Bild konnte nicht geladen werden.'); }
});
/* PNG behalten (saubere Farbflächen, Transparenz), nur zu große Bilder verkleinern */
function colorImageFromFile(file) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const s = Math.min(1, 1000 / Math.max(img.width, img.height));
      const cv = document.createElement('canvas'); cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(u);
      let url = cv.toDataURL('image/png');
      if (url.length > 1.5e6) url = cv.toDataURL('image/jpeg', .95);
      res(url);
    };
    img.onerror = () => { URL.revokeObjectURL(u); rej(); };
    img.src = u;
  });
}
$('#ce-reset').onclick = async () => {
  if (!await ask('Alle Bilder durch die Beispiele ersetzen? Deine eigenen Bilder gehen verloren.')) return;
  colorItems = defaultColorItems(); await Store.set('colors', colorItems); renderColorEditor();
};
$('#ce-done').onclick = async () => { clearTimeout(ceSaveT); await Store.set('colors', colorItems); renderSetup(); show('screen-setup'); };

/* ============================================================
   SPIEL
   ============================================================ */
function startColorGame(names) {
  if (!colorItems.length) { notify('Es gibt noch keine Bilder. Bitte erst unter „Bilder bearbeiten“ welche anlegen.'); return; }
  localStorage.setItem('qd-names', JSON.stringify(teamNames));
  colorGame = { teams: names.map(name => ({ name, score: 0 })), start: Math.floor(Math.random() * names.length), round: 0, turn: 0, guesses: {}, over: false };
  SFX.start();
  show('screen-color');
  renderColorRound();
  setTimeout(() => { SFX.drumroll(); announce('Es beginnt', colorGame.teams[colorGame.start].name, 2200); }, 400);
}
$('#btn-resume-color').onclick = () => { show('screen-color'); renderColorRound(); };
const cgOrder = () => { const n = colorGame.teams.length; return Array.from({ length: n }, (_, k) => (colorGame.start + colorGame.round + k) % n); };
const cgCurrent = () => cgOrder()[colorGame.turn];
let cgColor = [140, 140, 140], cgHSL = { h: 0, s: 0, l: 55 };

async function renderColorRound() {
  const g = colorGame, it = colorItems[g.round];
  if (!it) { finishColorGame(); return; }
  $('#cg-reveal').hidden = true;
  $('#cg-main').hidden = false;
  $('#cg-round').textContent = `Bild ${g.round + 1} / ${colorItems.length}`;
  $('#cg-q').textContent = it.hint || 'Welche Farbe ist das?';
  renderColorScores();
  if (g.turn >= g.teams.length) { revealColorRound(); return; }
  const ti = cgCurrent();
  cgHSL = { h: Math.floor(Math.random() * 360), s: 0, l: 55 };
  $('#cg-panel').innerHTML = `
    <div class="cg-team" style="--tc:${TEAM_COLORS[ti]}"><span>${esc(g.teams[ti].name)}</span> ist dran</div>
    <div class="cg-swatch" id="cg-swatch"></div>
    <label class="cg-slider">Farbton<input type="range" id="cg-h" min="0" max="360" value="${cgHSL.h}"></label>
    <label class="cg-slider">Sättigung<input type="range" id="cg-s" min="0" max="100" value="${cgHSL.s}"></label>
    <label class="cg-slider">Helligkeit<input type="range" id="cg-l" min="0" max="100" value="${cgHSL.l}"></label>
    <button class="btn gold big" id="cg-lock">✔ Farbe festlegen</button>
    <div class="cg-progress">${cgOrder().map((t, k) => `<span class="${k < g.turn ? 'done' : k === g.turn ? 'now' : ''}" style="--tc:${TEAM_COLORS[t]}">${k < g.turn ? '✓' : k === g.turn ? '🎨' : '⏳'} ${esc(g.teams[t].name)}</span>`).join('')}</div>`;
  ['h', 's', 'l'].forEach(k => $('#cg-' + k).addEventListener('input', e => { cgHSL[k] = +e.target.value; updateGuess(); }));
  $('#cg-lock').onclick = lockGuess;
  updateGuess();
}
let cgRaf = 0;
async function updateGuess() {
  cgColor = hsl2rgb(cgHSL.h, cgHSL.s, cgHSL.l);
  $('#cg-swatch').style.background = rgbCss(cgColor);
  const full = `hsl(${cgHSL.h} 100% 50%)`, mid = `hsl(${cgHSL.h} ${cgHSL.s}% 50%)`;
  $('#cg-h').style.background = 'linear-gradient(90deg,red,yellow,lime,cyan,blue,magenta,red)';
  $('#cg-s').style.background = `linear-gradient(90deg,hsl(${cgHSL.h} 0% ${cgHSL.l}%),hsl(${cgHSL.h} 100% ${cgHSL.l}%))`;
  $('#cg-l').style.background = `linear-gradient(90deg,#000,${mid},#fff)`;
  void full;
  cancelAnimationFrame(cgRaf);
  const it = colorItems[colorGame.round], p = await prep(it);
  cgRaf = requestAnimationFrame(() => paint(p, it, cgColor, $('#cg-canvas')));
}
function lockGuess() {
  const g = colorGame;
  g.guesses[cgCurrent()] = cgColor.map(Math.round);
  g.turn++;
  SFX.pop();
  if (g.turn < g.teams.length) announce('Jetzt dran', g.teams[cgCurrent()].name, 1200);
  renderColorRound();
}
$('#cg-skip').onclick = () => {
  const g = colorGame; if (!g || g.turn >= g.teams.length || !$('#cg-reveal').hidden) return;
  g.turn++; SFX.pop(); renderColorRound();
};
$('#cg-menu').onclick = () => { renderSetup(); show('screen-setup'); };
$('#cg-end').onclick = async () => { if (await ask('Farb-Duell beenden und den Sieger auswerten?')) finishColorGame(); };

async function revealColorRound() {
  const g = colorGame, it = colorItems[g.round], p = await prep(it);
  $('#cg-main').hidden = true;
  const res = Object.entries(g.guesses).map(([ti, c]) => ({ ti: +ti, c, acc: accuracy(c, it.target), dE: deltaE(c, it.target) }))
    .sort((a, b) => a.dE - b.dE);
  const best = res.length ? res[0].dE : null;
  const winners = res.filter(r => r.dE - best < .5);
  if (!g.scored) { winners.forEach(r => g.teams[r.ti].score++); g.scored = true; }
  renderColorScores();
  const box = $('#cg-reveal');
  box.innerHTML = `
    <div class="cg-cards">
      <figure class="cg-card original"><canvas></canvas><figcaption><b>ORIGINAL</b><span class="cg-chip" style="background:${rgbCss(it.target)}"></span>${hex(it.target)}</figcaption></figure>
      ${res.map((r, k) => `<figure class="cg-card${winners.includes(r) ? ' win' : ''}" style="--tc:${TEAM_COLORS[r.ti]};--rd:${.4 + k * .25}s">
        ${winners.includes(r) ? '<div class="cg-crown">👑</div>' : ''}
        <canvas data-ti="${r.ti}"></canvas>
        <figcaption><b style="color:var(--tc)">${esc(g.teams[r.ti].name)}</b><span class="cg-chip" style="background:${rgbCss(r.c)}"></span><span class="cg-acc">${r.acc} %</span></figcaption></figure>`).join('')}
    </div>
    <div class="cg-verdict">${winners.length ? `🏆 ${winners.map(w => esc(g.teams[w.ti].name)).join(' & ')} ${winners.length > 1 ? 'gewinnen' : 'gewinnt'} die Runde!` : 'Kein Team hat getippt.'}</div>
    <div class="row"><button class="btn gold big" id="cg-next" style="width:auto">${g.round + 1 < colorItems.length ? 'Nächstes Bild ➜' : '🏆 Zur Siegerehrung'}</button></div>`;
  box.hidden = false;
  paint(p, it, null, box.querySelector('.original canvas'));
  box.querySelectorAll('canvas[data-ti]').forEach(cv => paint(p, it, g.guesses[cv.dataset.ti], cv));
  SFX.drumroll();
  setTimeout(() => { SFX.correct(); SFX.applause(); }, 1600);
  $('#cg-next').onclick = () => {
    g.round++; g.turn = 0; g.guesses = {}; g.scored = false;
    if (g.round >= colorItems.length) { finishColorGame(); return; }
    renderColorRound();
    announce('Jetzt dran', g.teams[cgCurrent()].name, 1300);
  };
}
function renderColorScores() {
  const g = colorGame;
  const now = g.turn < g.teams.length && $('#cg-reveal').hidden ? cgCurrent() : -1;
  $('#cg-scores').innerHTML = g.teams.map((t, i) => `
    <div class="team-card${i === now ? ' active' : ''}" style="--tc:${TEAM_COLORS[i]}">
      <div class="tname">${esc(t.name)}</div><div class="tscore">${t.score}</div>
    </div>`).join('');
}
function finishColorGame() {
  const g = colorGame; if (!g) return;
  g.over = true;
  $('#cg-reveal').hidden = true;
  winnerFrom = 'color';
  showWinnerScreen(g.teams, false, 'Punkten');
}
