'use strict';
/* Feuerwerk (Siegerehrung) und Glitzer im Hintergrund */
const Fireworks = {
  cv: document.querySelector('#fireworks'), parts: [], rockets: [], on: false, last: 0, nextLaunch: 0,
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
  const cv = document.querySelector('#sparkles'), cx = cv.getContext('2d');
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
