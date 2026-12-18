'use strict';
/* ============================================================
   VERBINDUNG Fernseher <-> Handys
   - Mit window.FIREBASE_CONFIG: Firebase Realtime Database (übers Internet)
   - Ohne: Testmodus über BroadcastChannel (nur Tabs im selben Browser)
   Alles wird als JSON-Text gespeichert (Firebase mag keine leeren Arrays).
   Pfade: rooms/<CODE>/state, /media/<name>, /events/<push>, /clients/<id>, /meta
   ============================================================ */
const FB_VER = '13.5.1';
const Net = {
  get online() { return !!window.FIREBASE_CONFIG; },
  _db: null,
  async db() {
    if (this._db) return this._db;
    const load = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    await load(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-app-compat.js`);
    await load(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-database-compat.js`);
    firebase.initializeApp(window.FIREBASE_CONFIG);
    return this._db = firebase.database();
  },
  newCode() {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';   // ohne I und O (Verwechslung mit 1/0)
    return Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join('');
  },

  /* ---------- Fernseher ---------- */
  async host(code) {
    const L = { code, evCb: () => {}, clCb: () => {}, last: null, media: {}, timer: 0 };
    if (this.online) {
      const db = await this.db(), room = db.ref('rooms/' + code);
      await room.child('meta').set({ ts: firebase.database.ServerValue.TIMESTAMP });
      room.onDisconnect().remove();   // Tab zu → Raum wird gelöscht, nichts bleibt liegen
      const evRef = room.child('events');
      evRef.on('child_added', s => { try { L.evCb(JSON.parse(s.val())); } catch {} s.ref.remove(); });
      room.child('clients').on('value', s => {
        const v = s.val() || {}, out = {};
        for (const id in v) { try { out[id] = JSON.parse(v[id]); } catch {} }
        L.clCb(out);
      });
      L.publish = st => {
        L.last = JSON.stringify(st);
        if (L.timer) return;
        L.timer = setTimeout(() => { L.timer = 0; if (L.last !== L.sent) { L.sent = L.last; room.child('state').set(L.last); } }, 120);
      };
      L.setMedia = (name, v) => { if (L.media[name] === v) return; L.media[name] = v; room.child('media/' + name).set(v == null ? null : JSON.stringify(v)); };
      L.close = async () => { clearTimeout(L.timer); L.timer = 0; L.last = null; evRef.off(); room.child('clients').off(); room.onDisconnect().cancel(); await room.remove(); };
    } else {
      const ch = new BroadcastChannel('qs-room-' + code), seen = {};
      ch.onmessage = ({ data: m }) => {
        if (m.k === 'evt') L.evCb(m.e);
        else if (m.k === 'hello') { if (L.last) ch.postMessage({ k: 'state', v: L.last }); for (const n in L.media) ch.postMessage({ k: 'media', n, v: L.media[n] }); }
        else if (m.k === 'ping') { seen[m.id] = { ...m.info, ts: Date.now() }; }
        else if (m.k === 'bye') { delete seen[m.id]; }
      };
      const alive = setInterval(() => {
        const out = {}; for (const id in seen) if (Date.now() - seen[id].ts < 7000) out[id] = seen[id];
        L.clCb(out);
      }, 1500);
      L.publish = st => { L.last = JSON.stringify(st); ch.postMessage({ k: 'state', v: L.last }); };
      L.setMedia = (name, v) => { if (L.media[name] === v) return; L.media[name] = v; ch.postMessage({ k: 'media', n: name, v }); };
      L.close = async () => { clearInterval(alive); ch.close(); };
    }
    L.onEvent = cb => L.evCb = cb;
    L.onClients = cb => L.clCb = cb;
    return L;
  },

  /* ---------- Handy ---------- */
  async join(code, cid) {
    const L = { code, stCb: () => {}, mCb: {}, connCb: () => {}, goneCb: () => {}, info: {}, st: null, mv: {} };
    const gotState = v => { L.st = v; L.stCb(v); }, gotMedia = (n, v) => { L.mv[n] = v; (L.mCb[n] || (() => {}))(v); };
    if (this.online) {
      const db = await this.db(), room = db.ref('rooms/' + code);
      const meta = await room.child('meta').once('value');
      if (!meta.exists()) return null;
      const pj = v => { try { return JSON.parse(v); } catch { return null; } };
      const subs = [];
      const on = (ref, ev, cb) => { ref.on(ev, cb); subs.push([ref, ev, cb]); };
      on(room.child('state'), 'value', s => { const v = pj(s.val()); if (v) gotState(v); });
      on(room.child('media'), 'child_added', s => gotMedia(s.key, pj(s.val())));
      on(room.child('media'), 'child_changed', s => gotMedia(s.key, pj(s.val())));
      on(room.child('media'), 'child_removed', s => gotMedia(s.key, null));
      const me = room.child('clients/' + cid);
      let alive = true;
      // Fernseher neu geladen: Raum ist kurz weg und kommt mit demselben Code zurück
      on(room.child('meta'), 'value', s => { L.goneCb(!s.exists()); if (s.exists() && alive) me.set(JSON.stringify(L.info)); });
      on(db.ref('.info/connected'), 'value', s => {
        L.connCb(!!s.val());
        if (s.val() && alive) { me.onDisconnect().remove(); me.set(JSON.stringify(L.info)); }
      });
      L.send = e => room.child('events').push(JSON.stringify({ ...e, cid }));
      L.setInfo = info => { L.info = info; me.set(JSON.stringify(info)); };
      L.close = () => { alive = false; subs.forEach(([r, ev, cb]) => r.off(ev, cb)); me.onDisconnect().cancel(); me.remove(); };
    } else {
      const ch = new BroadcastChannel('qs-room-' + code);
      let got = false;
      ch.onmessage = ({ data: m }) => {
        if (m.k === 'state') { got = true; gotState(JSON.parse(m.v)); }
        else if (m.k === 'media') gotMedia(m.n, m.v);
      };
      ch.postMessage({ k: 'hello' });
      await new Promise(r => setTimeout(r, 1200));
      if (!got) { ch.close(); return null; }
      const ping = () => ch.postMessage({ k: 'ping', id: cid, info: L.info });
      const pi = setInterval(ping, 2500); ping();
      setTimeout(() => L.connCb(true));
      L.send = e => ch.postMessage({ k: 'evt', e: { ...e, cid } });
      L.setInfo = info => { L.info = info; ping(); };
      L.close = () => { clearInterval(pi); ch.postMessage({ k: 'bye', id: cid }); ch.close(); };
    }
    L.onGone = cb => L.goneCb = cb;
    L.onState = cb => { L.stCb = cb; if (L.st) cb(L.st); };
    L.onMedia = (name, cb) => { L.mCb[name] = cb; if (name in L.mv) cb(L.mv[name]); };
    L.onConn = cb => L.connCb = cb;
    return L;
  },
};
