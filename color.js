'use strict';
/* ============================================================
   FARB-KATEGORIE
   Eine Kategorie im Board kann eine Farb-Kategorie sein. Jede Frage dort
   ist ein Bild (Logo, Cartoon-Figur …), in dem eine Farbe grau ist.
   Alle Teams stellen die Farbe mit Reglern ein; wer am
   nächsten dran ist, bekommt die Punkte. Niemand verliert Punkte.
   Wird VOR app.js geladen; app.js-Helfer (config, game, SFX …) werden erst beim Aufruf benutzt.
   ============================================================ */
const PUZZLE_GREY = [140, 140, 140];
const prepCache = new Map();
const byId = id => document.getElementById(id);

/* ---------- Beispielbilder (SVG, gehen ohne Internet) ---------- */
const EX_SVG = {
  duck: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#7cc7f2"/><rect y="220" width="400" height="80" fill="#2f7fc1"/>
<ellipse cx="200" cy="205" rx="120" ry="62" fill="#ffd21f"/><circle cx="265" cy="125" r="55" fill="#ffd21f"/>
<path d="M310 120 Q365 125 360 140 Q330 152 305 142 Z" fill="#ff5a1f"/><circle cx="278" cy="110" r="9" fill="#1a1a1a"/><circle cx="281" cy="107" r="3" fill="#fff"/>
<path d="M110 200 Q150 160 190 205" stroke="#e6b800" stroke-width="8" fill="none" stroke-linecap="round"/></svg>`,
  smiley: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#3b1a6b"/>
<circle cx="200" cy="150" r="115" fill="#ffcc00"/><ellipse cx="160" cy="120" rx="14" ry="22" fill="#3a2a00"/><ellipse cx="240" cy="120" rx="14" ry="22" fill="#3a2a00"/>
<path d="M130 175 Q200 245 270 175" stroke="#3a2a00" stroke-width="14" fill="none" stroke-linecap="round"/></svg>`,
  frog: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#f4e9c8"/><ellipse cx="200" cy="270" rx="170" ry="30" fill="#5b8fd6"/>
<ellipse cx="200" cy="190" rx="130" ry="85" fill="#3fae49"/><circle cx="140" cy="110" r="38" fill="#3fae49"/><circle cx="260" cy="110" r="38" fill="#3fae49"/>
<circle cx="140" cy="106" r="22" fill="#fff"/><circle cx="260" cy="106" r="22" fill="#fff"/><circle cx="145" cy="108" r="11" fill="#111"/><circle cx="255" cy="108" r="11" fill="#111"/>
<path d="M140 200 Q200 240 260 200" stroke="#14381a" stroke-width="9" fill="none" stroke-linecap="round"/><ellipse cx="200" cy="230" rx="60" ry="22" fill="#f2f5c0"/></svg>`,
  heart: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#ffffff"/>
<path d="M200 260 C 60 170 70 60 145 60 C 180 60 200 90 200 105 C 200 90 220 60 255 60 C 330 60 340 170 200 260 Z" fill="#e11d48"/>
<text x="200" y="292" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="22" fill="#222">LOVE BRAND</text></svg>`,
  balloon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#fff4d6"/>
<ellipse cx="200" cy="120" rx="80" ry="95" fill="#7b3fe4"/><path d="M190 212 L210 212 L200 226 Z" fill="#7b3fe4"/>
<ellipse cx="170" cy="85" rx="16" ry="28" fill="#a57cf0"/><path d="M200 226 Q185 255 205 300" stroke="#555" stroke-width="3" fill="none"/></svg>`,
};
function colorExamples() {
  const Q = (EXAMPLES[LANG] || EXAMPLES.de).color;
  const mk = (key, i, target) => ({ q: Q[i], a: '', img: svgURL(EX_SVG[key]), target, tol: 45 });
  return [
    mk('smiley', 0, [255, 204, 0]),
    mk('frog', 1, [63, 174, 73]),
    mk('duck', 2, [255, 90, 31]),
    mk('heart', 3, [225, 29, 72]),
    mk('balloon', 4, [123, 63, 228]),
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

/* ---------- Bild vorbereiten: Pixel + Maske der Zielfarbe ---------- */
function loadImg(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}
async function prep(Q) {
  let p = prepCache.get(Q.img);
  if (!p) {
    const img = await loadImg(Q.img);
    let w = img.naturalWidth || 400, h = img.naturalHeight || 300;
    const s = 1000 / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s);   // auf ~1000 px (auch hochskalieren)
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0, w, h);
    p = { w, h, orig: cx.getImageData(0, 0, w, h) };
    prepCache.set(Q.img, p);
  }
  const key = Q.target.join(',') + '|' + Q.tol;
  if (p.maskKey !== key) { p.mask = makeMask(p.orig, Q.target, Q.tol); p.maskKey = key; }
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
/* Zeichnet das Bild; die Ziel-Fläche erscheint in `color` (Schatten/Lichter bleiben). color=null: Original */
function paint(p, Q, color, canvas) {
  canvas.width = p.w; canvas.height = p.h;
  if (!color) { canvas.getContext('2d').putImageData(p.orig, 0, 0); return; }
  const src = p.orig.data, out = new ImageData(p.w, p.h), d = out.data, m = p.mask, lt = lum(...Q.target);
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
/* Hochladen: PNG behalten (saubere Farbflächen), nur große Bilder verkleinern */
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

/* Nach dem Hochladen: häufigste kräftige Farbe als Vorschlag (Hintergrund am Rand zählt nicht) */
async function guessMainColor(src) {
  const img = await loadImg(src), w = 120, h = Math.max(1, Math.round(120 * img.height / img.width));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, w, h);
  const d = cx.getImageData(0, 0, w, h).data, bins = new Map(), edge = new Set();
  const binOf = i => ((d[i] >> 5) << 6) | ((d[i + 1] >> 5) << 3) | (d[i + 2] >> 5);
  for (let x = 0; x < w; x++) { edge.add(binOf(x * 4)); edge.add(binOf(((h - 1) * w + x) * 4)); }
  for (let y = 0; y < h; y++) { edge.add(binOf(y * w * 4)); edge.add(binOf((y * w + w - 1) * 4)); }
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue;
    const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
    if (mx - mn < 60) continue;                      // Grau/Weiß/Schwarz überspringen
    const b = binOf(i), e = bins.get(b) || { n: 0, r: 0, g: 0, bl: 0 };
    e.n++; e.r += d[i]; e.g += d[i + 1]; e.bl += d[i + 2]; bins.set(b, e);
  }
  let best = null;
  for (const [b, e] of bins) { const score = e.n * (edge.has(b) ? .3 : 1); if (!best || score > best.score) best = { score, e }; }
  return best ? [best.e.r / best.e.n, best.e.g / best.e.n, best.e.bl / best.e.n].map(Math.round) : [255, 0, 0];
}

/* ============================================================
   EDITOR-TEIL (wird aus renderEditor in app.js benutzt)
   ============================================================ */
function colorEditorHTML(ci, qi, Q) {
  if (!Q.img) return `<div class="ed-color-hint">${t('ce.hintUpload')}</div>`;
  return `<div class="ed-color">
      <figure><figcaption>${t('ce.pick')}</figcaption><canvas data-cpick="${ci},${qi}"></canvas></figure>
      <figure><figcaption>${t('ce.preview')}</figcaption><canvas data-cprev="${ci},${qi}"></canvas></figure>
      <div class="ed-color-row">
        <span class="ce-swatch" data-cswatch="${ci},${qi}" style="background:${rgbCss(Q.target)}"></span>
        <span class="ce-hex" data-chex="${ci},${qi}">${hex(Q.target)}</span>
        <label class="ce-tol">${t('ce.tol')} <input type="range" min="5" max="120" value="${Q.tol}" data-c="${ci}" data-q="${qi}" data-f="tol"></label>
      </div>
    </div>`;
}
async function drawColorEditor(ci, qi) {
  const Q = config.categories[ci].questions[qi], k = `${ci},${qi}`;
  const o = document.querySelector(`[data-cpick="${k}"]`), pv = document.querySelector(`[data-cprev="${k}"]`);
  if (!o || !Q.img) return;
  try {
    const p = await prep(Q);
    paint(p, Q, null, o); paint(p, Q, PUZZLE_GREY, pv);
    document.querySelector(`[data-cswatch="${k}"]`).style.background = rgbCss(Q.target);
    document.querySelector(`[data-chex="${k}"]`).textContent = hex(Q.target);
  } catch { o.closest('.ed-color').innerHTML = `<p class="hint">${t('ce.loadFail')}</p>`; }
}
function drawColorEditors() {
  document.querySelectorAll('[data-cpick]').forEach(cv => { const [ci, qi] = cv.dataset.cpick.split(',').map(Number); drawColorEditor(ci, qi); });
}
async function pickColorAt(e) {
  const cv = e.target, [ci, qi] = cv.dataset.cpick.split(',').map(Number), Q = config.categories[ci].questions[qi];
  const r = cv.getBoundingClientRect();
  const x = Math.min(cv.width - 1, Math.floor((e.clientX - r.left) / r.width * cv.width));
  const y = Math.min(cv.height - 1, Math.floor((e.clientY - r.top) / r.height * cv.height));
  const p = await prep(Q), k = (y * p.w + x) * 4, d = p.orig.data;
  Q.target = [d[k], d[k + 1], d[k + 2]];
  SFX.pop(); saveConfigSoon(); drawColorEditor(ci, qi);
}

/* ============================================================
   FARB-FRAGE IM SPIEL (wird aus renderQ in app.js benutzt)
   cur.phase: 'color' (Teams stellen ein) → 'shown' (nur die Farben der Teams, ohne Lösung) → 'done' (Lösung, Sieger, Punkte)
   Teams mit Handy stellen gleichzeitig und geheim auf dem Handy ein.
   Am Fernseher kommt der Reihe nach das nächste Team dran, das noch nichts abgegeben hat.
   ============================================================ */
let cgHSL = { h: 0, s: 65, l: 55 }, cgColor = PUZZLE_GREY, cgRaf = 0, cgFor = null;
const cgPending = cur => cur.order.filter(ti => !(ti in cur.guesses) && !cur.skipped.includes(ti));
function renderColorQ(cur, cat, Q) {
  const box = byId('q-color'), act = byId('q-actions'), who = byId('q-who');
  if (!cur.order) {
    const n = game.teams.length;
    cur.order = Array.from({ length: n }, (_, k) => (cur.picker + k) % n);
    cur.guesses = {}; cur.skipped = []; cur.phase = 'color';
  }
  if (cur.phase === 'color') {
    sendPuzzle(Q);
    const pend = cgPending(cur);
    if (!pend.length) { colorAllIn(cur, Q); saveGame(); renderQ(); return; }
    if (ledLock()) { renderColorLed(cur, Q); return; }
    const ti = pend[0];
    if (cgFor !== ti) { cgHSL = { h: Math.floor(Math.random() * 360), s: 65, l: 55 }; cgFor = ti; }
    who.innerHTML = teamHasPhone(ti)
      ? `${t('cg.onPhone', { team: teamSpan(ti) })} <small class="cg-count">${t('cg.orHere')}</small>`
      : t('cg.turn', { team: teamSpan(ti) });
    box.innerHTML = `
      <div class="qc-main">
        <div class="qc-stage"><canvas id="cg-canvas"></canvas></div>
        <div class="qc-panel">
          <div class="cg-swatch" id="cg-swatch"></div>
          <label class="cg-slider">${t('cg.hue')}<input type="range" id="cg-h" min="0" max="360" value="${cgHSL.h}"></label>
          <label class="cg-slider">${t('cg.sat')}<input type="range" id="cg-s" min="0" max="100" value="${cgHSL.s}"></label>
          <label class="cg-slider">${t('cg.light')}<input type="range" id="cg-l" min="0" max="100" value="${cgHSL.l}"></label>
          <button class="btn gold big" data-ca="lock">${t('cg.lock')}</button>
          <div class="cg-progress" id="cg-progress"></div>
          <button class="btn link" data-ca="skip">${t('cg.skip')}</button>
        </div>
      </div>`;
    renderColorProgress(cur);
    act.innerHTML = !Object.keys(cur.guesses).length && !cur.skipped.length ? `<button class="btn link" data-a="cancel">${t('q.cancel')}</button>` : undoLink();
    updateGuess(Q);
  } else {
    cgFor = null;
    const shown = cur.phase === 'shown';
    who.innerHTML = shown ? t('cg.shown') : cur.msg || '';
    renderColorCards(cur, Q);
    act.innerHTML = (shown ? `<button class="btn gold" data-a="reveal">${t('cg.reveal')}</button>` : `<button class="btn gold" data-a="next">${t('q.next')}</button>`) + undoLink();
  }
}
const undoLink = () => Undo.stack.length ? `<button class="btn link" data-a="undo">${t('b.undo')}</button>` : '';
/* Leiter-Modus: Fernseher zeigt nur das graue Rätselbild und wer schon getippt hat – alle tippen gleichzeitig am Handy */
function renderColorLed(cur, Q) {
  const box = byId('q-color');
  byId('q-who').innerHTML = t('cg.allPhones');
  byId('q-actions').innerHTML = '';
  if (!box.querySelector('.qc-led')) {
    box.innerHTML = `<div class="qc-led"><div class="qc-stage"><canvas id="cg-canvas"></canvas></div><div class="cg-progress" id="cg-progress"></div></div>`;
    prep(Q).then(p => { const cv = box.querySelector('.qc-led #cg-canvas'); if (cv && game?.cur === cur) paint(p, Q, PUZZLE_GREY, cv); }).catch(() => {});
  }
  renderColorProgress(cur);
}
/* Leiter: Farben zeigen, auch wenn noch nicht alle getippt haben */
function colorResolve() {
  const cur = game?.cur; if (!cur || cur.phase !== 'color' || !cur.order) return;
  Undo.push();
  cgPending(cur).forEach(ti => cur.skipped.push(ti));
  colorAllIn(cur, config.categories[cur.c].questions[cur.q]);
  saveGame(); renderQ();
}
/* Alle Tipps sind da: erst nur die Farben der Teams zeigen, die Lösung kommt per Knopf. Ohne Tipps direkt zur Lösung. */
function colorAllIn(cur, Q) {
  clearPuzzle();
  if (!Object.keys(cur.guesses).length) { finishColorQ(cur, Q); return; }
  cur.phase = 'shown'; SFX.open();
}
function colorReveal() {
  const cur = game?.cur; if (!cur || cur.phase !== 'shown') return;
  Undo.push();
  finishColorQ(cur, config.categories[cur.c].questions[cur.q]);
  saveGame(); renderQ();
}
function renderColorProgress(cur) {
  const el = byId('cg-progress'); if (!el) return;
  const now = cgPending(cur)[0];
  el.innerHTML = cur.order.map(ti => {
    const st = ti in cur.guesses ? '✓' : cur.skipped.includes(ti) ? '–' : ti === now ? '🎨' : teamHasPhone(ti) ? '📱' : '⏳';
    const cls = ti in cur.guesses || cur.skipped.includes(ti) ? 'done' : ti === now ? 'now' : '';
    return `<span class="${cls}" style="--tc:${TEAM_COLORS[ti]}">${st} ${game.teams[ti].emoji || ''} ${esc(game.teams[ti].name)}</span>`;
  }).join('');
}
async function updateGuess(Q) {
  cgColor = hsl2rgb(cgHSL.h, cgHSL.s, cgHSL.l);
  const sw = byId('cg-swatch'); if (!sw) return;
  sw.style.background = rgbCss(cgColor);
  byId('cg-h').style.background = 'linear-gradient(90deg,red,yellow,lime,cyan,blue,magenta,red)';
  byId('cg-s').style.background = `linear-gradient(90deg,hsl(${cgHSL.h} 0% ${cgHSL.l}%),hsl(${cgHSL.h} 100% ${cgHSL.l}%))`;
  byId('cg-l').style.background = `linear-gradient(90deg,#000,hsl(${cgHSL.h} ${cgHSL.s}% 50%),#fff)`;
  let p; try { p = await prep(Q); } catch { return; }
  cancelAnimationFrame(cgRaf);
  cgRaf = requestAnimationFrame(() => { const cv = byId('cg-canvas'); if (cv) paint(p, Q, cgColor, cv); });
}
document.addEventListener('input', e => {
  const k = { 'cg-h': 'h', 'cg-s': 's', 'cg-l': 'l' }[e.target.id];
  if (!k || !game?.cur) return;
  cgHSL[k] = +e.target.value;
  updateGuess(config.categories[game.cur.c].questions[game.cur.q]);
});
/* Klicks in der Farb-Frage. Gibt true zurück, wenn der Klick hierher gehörte. */
function colorClick(e) {
  const b = e.target.closest('[data-ca]'); if (!b) return false;
  const cur = game.cur, Q = config.categories[cur.c].questions[cur.q];
  if (cur.phase !== 'color') return true;
  const ti = cgPending(cur)[0];
  if (ti == null) return true;
  Undo.push();
  if (b.dataset.ca === 'lock') cur.guesses[ti] = cgColor.map(Math.round);
  else cur.skipped.push(ti);
  SFX.pop();
  const next = cgPending(cur)[0];
  if (next == null) colorAllIn(cur, Q);
  else announce(t('b.turnNow'), (game.teams[next].emoji || '') + ' ' + game.teams[next].name, 1100);
  saveGame(); renderQ();
  return true;
}
/* Ein Handy hat seine Farbe geschickt */
function colorPhoneGuess(ti, rgb) {
  const cur = game?.cur;
  if (!cur || cur.phase !== 'color' || !cur.order || ti in cur.guesses || cur.skipped.includes(ti)) return;
  if (!Array.isArray(rgb) || rgb.length !== 3) return;
  const Q = config.categories[cur.c].questions[cur.q];
  const pend = cgPending(cur), wasNow = pend[0];
  if (pend.length === 1) Undo.push();   // letzter Tipp: Rückgängig führt zurück zum Einstellen
  cur.guesses[ti] = rgb.map(v => Math.max(0, Math.min(255, Math.round(+v || 0))));
  SFX.pop();
  if (!cgPending(cur).length) { colorAllIn(cur, Q); saveGame(); renderQ(); return; }
  saveGame();
  if (wasNow === ti && !ledLock()) renderQ(); else { renderColorProgress(cur); sync(); }
}
function finishColorQ(cur, Q) {
  const pts = ptsOf(cur.c, cur.q);
  const res = Object.entries(cur.guesses).map(([ti, c]) => ({ ti: +ti, c, acc: accuracy(c, Q.target), dE: deltaE(c, Q.target) })).sort((a, b) => a.dE - b.dE);
  const winners = res.length ? res.filter(r => r.dE - res[0].dE < .5).map(r => r.ti) : [];
  cur.res = res; cur.winners = winners; cur.phase = 'done';
  winners.forEach(ti => changeScore(ti, pts));
  cur.msg = winners.length
    ? t(winners.length > 1 ? 'cg.closestN' : 'cg.closest1', { teams: winners.map(teamSpan).join(' & '), pts })
    : t('cg.nobody');
  if (winners.length) { SFX.correct(); SFX.applause(); } else SFX.pop();
}
/* Karten: in 'shown' nur die Farben der Teams (Spielreihenfolge, keine Wertung), in 'done' dazu Original, Krone und Prozent */
async function renderColorCards(cur, Q) {
  const box = byId('q-color'), phase = cur.phase, done = phase === 'done';
  const list = done ? cur.res : cur.order.filter(ti => ti in cur.guesses).map(ti => ({ ti, c: cur.guesses[ti] }));
  const wins = done ? cur.winners : [];
  box.innerHTML = `<div class="cg-cards${done ? '' : ' shown'}">
      ${done ? `<figure class="cg-card original"><canvas></canvas><figcaption><b>${t('cg.original')}</b><span class="cg-chip" style="background:${rgbCss(Q.target)}"></span>${hex(Q.target)}</figcaption></figure>` : ''}
      ${list.map((r, k) => `<figure class="cg-card${wins.includes(r.ti) ? ' win' : ''}" style="--tc:${TEAM_COLORS[r.ti]};--rd:${(done ? .3 : 0) + k * .15}s">
        ${wins.includes(r.ti) ? '<div class="cg-crown">👑</div>' : ''}
        <canvas data-ti="${r.ti}"></canvas>
        <figcaption><b style="color:var(--tc)">${game.teams[r.ti].emoji || ''} ${esc(game.teams[r.ti].name)}</b><span class="cg-chip" style="background:${rgbCss(r.c)}"></span>${done ? `<span class="cg-acc">${r.acc} %</span>` : ''}</figcaption></figure>`).join('')}
    </div>`;
  let p; try { p = await prep(Q); } catch { return; }
  if (game?.cur !== cur || cur.phase !== phase) return;   // inzwischen weitergeklickt
  const o = box.querySelector('.original canvas'); if (o) paint(p, Q, null, o);
  box.querySelectorAll('canvas[data-ti]').forEach(cv => paint(p, Q, cur.guesses[cv.dataset.ti], cv));
  // Karten verkleinern, bis alles ohne Scrollen passt (viele Teams, kleiner Laptop)
  const card = byId('qcard'), cards = box.querySelector('.cg-cards');
  for (let f = 1; card.scrollHeight > card.clientHeight + 1 && f > .4; f -= .05) cards.style.setProperty('--fit', f.toFixed(2));
}

/* Rätselbild für die Handys: graues Bild + Maske (Zielfarbe wird nie verschickt) */
async function puzzleForPhones(Q) {
  const p = await prep(Q), s = Math.min(1, 560 / Math.max(p.w, p.h));
  const w = Math.round(p.w * s), h = Math.round(p.h * s);
  const big = document.createElement('canvas'); paint(p, Q, PUZZLE_GREY, big);
  const pc = document.createElement('canvas'); pc.width = w; pc.height = h;
  pc.getContext('2d').drawImage(big, 0, 0, w, h);
  const mb = document.createElement('canvas'); mb.width = p.w; mb.height = p.h;
  const md = new ImageData(p.w, p.h);
  for (let j = 0; j < p.mask.length; j++) { const k = j * 4; md.data[k] = md.data[k + 1] = md.data[k + 2] = 255; md.data[k + 3] = Math.round(p.mask[j] * 255); }
  mb.getContext('2d').putImageData(md, 0, 0);
  const mc = document.createElement('canvas'); mc.width = w; mc.height = h;
  mc.getContext('2d').drawImage(mb, 0, 0, w, h);
  return { img: pc.toDataURL('image/jpeg', .88), mask: mc.toDataURL('image/png'), grey: PUZZLE_GREY };
}
let puzzleSent = null;
async function sendPuzzle(Q) {
  if (!Room.link) return;
  const k = Q.img.length + '|' + Q.target + '|' + Q.tol + '|' + Q.img.slice(-40);
  if (puzzleSent === k) return;
  puzzleSent = k;
  try {
    const data = await puzzleForPhones(Q);
    if (puzzleSent === k && Room.link) Room.link.setMedia('puzzle', data);
  } catch { puzzleSent = null; }
}
/* Rätselbild von den Handys nehmen; beim nächsten Mal wird es sicher neu geschickt */
function clearPuzzle() {
  puzzleSent = null;
  if (Room.link) Room.link.setMedia('puzzle', null);
}
