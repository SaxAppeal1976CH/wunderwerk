// Wissen · Automobil: gemeinsames Werkzeug für Zeitreise, Duell und Verkehr (Zeichenfläche über dem Bild, Gesten, Kamera, Schilder, Rundgang)
(function () {
'use strict';
const D = window.SchauDaten, {M, PI, mix, klemm, eins, samt, setze, STOFF} = window.SchauForm, sin = Math.sin, cos = Math.cos, $ = (s, e = document) => e.querySelector(s), body = document.body;
let AK = null, cv = null, cx = null, pi = null, api = null; const KL = [];
// ---------- Zeichenfläche ----------
function flaeche() { if (!cv) { cv = document.createElement('canvas'); cv.id = 'ahud'; body.append(cv); cx = cv.getContext('2d'); pi = document.createElement('div'); pi.id = 'apins'; body.append(pi); pi.addEventListener('click', e => { const b = e.target.closest('[data-pin]'); if (b && AK && AK.pin) { api.ton.knopf(); AK.pin(b.dataset.pin); } }); } }
function leer() { const d = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, w = Math.round(W * d), h = Math.round(H * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, W, H); return cx; }
const mass = () => Math.min(innerWidth, innerHeight) >= 1000 ? 1.45 : api && api.eng() ? .8 : 1;
const schild = (x, t, X, Y, {g = 15, f = '#eaf6fa', a = 'center', hg = 'rgba(4,18,30,.80)', rand = 'rgba(111,227,255,.45)', dick = 600} = {}) => { x.font = `${dick} ${g}px Barlow,sans-serif`; const w = x.measureText(t).width + g * 1.1, h = g * 1.65, x0 = a === 'center' ? X - w / 2 : a === 'right' ? X - w : X; if (hg) { x.fillStyle = hg; x.beginPath(); x.roundRect(x0, Y - h / 2, w, h, h / 2); x.fill(); if (rand) { x.strokeStyle = rand; x.lineWidth = 1; x.stroke(); } } x.fillStyle = f; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, x0 + w / 2, Y + g * .05); x.textBaseline = 'alphabetic'; return [x0, Y - h / 2, w, h]; };
// ---------- Gesten: gehen immer an den aktiven Modus ----------
let da = false; const Z = new Map(); let pinch = 0, start = null; const pt = e => window.TafelSeite && window.TafelSeite.punkt ? window.TafelSeite.punkt(e) : [e.clientX, e.clientY];
function gesten() {
  if (da) return; da = true; const all = $('#all'); all.addEventListener('pointerdown', e => { if (!AK) return; try { all.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } const q = pt(e); Z.set(e.pointerId, q); pinch = 0; start = Z.size === 1 ? {x: q[0], y: q[1], t: performance.now(), zug: false} : null; });
  all.addEventListener('pointermove', e => { const p = Z.get(e.pointerId); if (!AK || !p) return; const q = pt(e); if (start && !start.zug && Math.hypot(q[0] - start.x, q[1] - start.y) < 8) return; if (start) start.zug = true; Z.set(e.pointerId, q); if (Z.size === 2) { const [a, b] = [...Z.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch && AK.zoom) AK.zoom(d / pinch); pinch = d; return; } if (AK.zieh) AK.zieh(q[0] - p[0], q[1] - p[1]); });
  for (const n of ['pointerup', 'pointercancel']) all.addEventListener(n, e => { if (!Z.delete(e.pointerId) || !AK) return; pinch = 0; if (Z.size) return; if (start && !start.zug && n === 'pointerup' && performance.now() - start.t < 600 && AK.tipp) AK.tipp(...pt(e)); else if (AK.los) AK.los(); start = null; });
  all.addEventListener('wheel', e => { if (!AK) return; e.preventDefault(); if (AK.zoom) AK.zoom(Math.exp(-e.deltaY * .0014)); }, {passive: false});
  document.addEventListener('click', e => { const b = e.target.closest('#leiste [data-al]'); if (!b || !AK) return; api.ton.knopf(); if (AK.leiste) AK.leiste(b.dataset.al); });
}
const alt = D.klick; D.klick = (d, a) => { for (const f of KL) if (f(d, a)) return; if (alt) alt(d, a); };
// ---------- Kamera ----------
const wink = (x, y) => { let q = y - x; while (q > PI) q -= 2 * PI; while (q < -PI) q += 2 * PI; return q; };
function kamera(B) { const K = {z: null}; return {K, neu() { K.z = null; }, fahr(dt, {z, g, n, d, fov = .5, ox, oy, nah, fern}, tempo = 4) { const f = 1 - Math.exp(-dt * tempo); if (!K.z) Object.assign(K, {z: z.slice(), g, n, d, fov, ox, oy}); K.z = K.z.map((v, i) => v + (z[i] - v) * f); K.g += wink(K.g, g) * f; K.n += (n - K.n) * f; K.d *= Math.pow(d / K.d, f); K.fov += (fov - K.fov) * f; K.ox += (ox - K.ox) * f; K.oy += (oy - K.oy) * f; B.kamera(K.z, K.g, K.n, K.d, K.fov, K.ox, K.oy, undefined, nah || Math.max(8, K.d * .02), fern || K.d + 9000); }}; }
// Abstand und Verschiebung, damit alle Punkte P ins freie Feld F passen
function passe(P, g, n, F, fov, {rb = .92, ro = 20, ru = 20} = {}) {
  const f = [-sin(g) * cos(n), -sin(n), -cos(g) * cos(n)], r = eins([-f[2], 0, f[0]]), u = [-r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1]], W = innerWidth, H = innerHeight, tb = Math.tan(fov / 2), m = [0, 1, 2].map(k => P.reduce((s, p) => s + p[k], 0) / P.length), Q = P.map(p => [r, u, f].map(q => (p[0] - m[0]) * q[0] + (p[1] - m[1]) * q[1] + (p[2] - m[2]) * q[2])); let lo = 20, hi = 60000, e = [0, 0];
  for (let k = 0; k < 24; k++) { const d = (lo + hi) / 2; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of Q) { const w = (d + p[2]) * tb; if (w <= 1) { x0 = -99; x1 = 99; break; } const x = p[0] / w * H / W, y = p[1] / w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if ((x1 - x0) / 2 <= F.w / W * rb && (y1 - y0) / 2 <= Math.max(50, F.h - ro - ru) / H) { hi = d; e = [(x0 + x1) / 2, (y0 + y1) / 2]; } else lo = d; }
  return {z: m, d: hi, ox: F.ox - e[0], oy: F.oy - e[1] - (ro - ru) / H};
}
// ---------- Schilder am Bild ----------
let PL = [], altP = ''; function pins(L) { const h = L.map(p => `<button data-pin="${p.id}">${p.h}</button>`).join(''); if (h !== altP) { altP = h; pi.innerHTML = h; PL = [...pi.children].map(e => ({e, w: 0, h: 0})); } }
// S: je Schild null oder [x, y, Vorrang, an]; überlappende werden ausgeblendet
function pinSetzen(S, F) { const da2 = []; S.map((s, i) => ({s, i})).sort((a, b) => (b.s ? b.s[2] : -1) - (a.s ? a.s[2] : -1)).forEach(({s, i}) => { const p = PL[i]; if (!p) return; if (!p.w) { p.w = p.e.offsetWidth; p.h = p.e.offsetHeight; } let ok = !!s; if (ok) { const x = klemm(s[0], F.l + p.w / 2 + 4, F.r - p.w / 2 - 4), y = s[1]; ok = Math.abs(x - s[0]) < p.w && y > F.o && y + p.h < F.u + 30 && !da2.some(q => Math.abs(q.x - x) < (q.w + p.w) / 2 + 4 && Math.abs(q.y - y) < (q.h + p.h) / 2 + 2); if (ok) { da2.push({x, y, w: p.w, h: p.h}); p.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translateX(-50%)`; } p.e.classList.toggle('an', !!s[3]); } p.e.style.opacity = ok ? 1 : 0; p.e.style.pointerEvents = ok ? 'auto' : 'none'; }); }
addEventListener('resize', () => PL.forEach(p => { p.w = 0; }));
// ---------- Rundgang mit Stimme: L = [{n, x, hin}] ----------
let T = null; function tourAn(L, ende) { if (T) { tourHalt(); return; } if (api.offen) api.tafelZu(); Stimme.wecken(); T = {i: -1, frei: true, L, ende}; body.classList.add('tourt'); }
function tourHalt() { if (!T) return; const e = T.ende; T = null; body.classList.remove('tourt', 'spricht'); $('#satz').classList.remove('an'); Stimme.stopp(); if (e) e(); }
function tourSchritt() { const o = T; if (!o || !o.frei) return; o.i++; if (o.i >= o.L.length) { tourHalt(); return; } o.frei = false; const s = o.L[o.i], q = $('#satz'); s.hin(); const text = s.x.split('. ').slice(0, 2).join('. ').replace(/\.?$/, '.'); q.textContent = text; q.classList.add('an'); body.classList.add('spricht'); Promise.all([Stimme.sag(`${s.n}. ${text}`), new Promise(r => setTimeout(r, s.d || 6000))]).then(() => { if (T === o) o.frei = true; }); }
// ---------- An und aus ----------
function an(modus, a) { api = a; flaeche(); gesten(); AK = modus; cv.style.display = pi.style.display = ''; altP = null; leer(); }
function aus() { tourHalt(); AK = null; Z.clear(); cv.style.display = pi.style.display = 'none'; pi.innerHTML = ''; }
const leiste = (L, an2) => { $('#leiste').innerHTML = L.map(([k, n, c]) => `<button data-al="${k}" class="${c || ''}${k === an2 ? ' an' : ''}" style="--tf:${c === 'stell' ? '#ffc24a' : '#6fe3ff'}"><b>${n}</b></button>`).join(''); };
let altT = ['', '', '']; const texte = (g, k, w) => { const h = w.map(([a, b]) => `<span><em>${a}</em>${b}</span>`).join(''), z = [g, k, h]; if (altT[0] !== g || $('#gross').textContent !== g) $('#gross').textContent = g; if ($('#klein').textContent !== k) $('#klein').textContent = k; if (altT[2] !== h || !$('#werte').innerHTML !== !h) $('#werte').innerHTML = h; altT = z; };
// ---------- Bausteine ----------
const quad = (L, x0, x1, z0, z1, y) => { for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z0], [x1, z1], [x0, z1]]) L.push(x, y, z, 0, 1, 0, 0, 0); return L; }, LICHT = {glas: false, al: 1, ohneSchatten: true};
// ein Auto zu wenigen festen Netzen verschmelzen, damit viele davon ins Bild passen
function guss(B, id, o = {}) { const L = [], teil = (n, m, s, x = {}) => { const t = {m, s: typeof s === 'string' ? STOFF[s] : s, L: M.ein(), ...x}; if (!x.nurSchnitt) L.push(t); return t; }; window.AutoForm.baue(teil, id, {grob: true, farbe: LACK0, ...o}); const G = new Map(); for (const t of L) { const k = JSON.stringify([t.s === LACK0 ? 'lack' : t.s, t.lampe, t.rueck]); if (!G.has(k)) G.set(k, {s: t.s, lack: t.s === LACK0, lampe: t.lampe, rueck: t.rueck, m: []}); G.get(k).m.push(setze(t.m, t.L)); } return [...G.values()].map(g => ({...g, m: B.netz(samt(...g.m))})); }
const LACK0 = window.AutoForm ? window.AutoForm.lack(.4, .4, .42) : null;
const wagen = (b, G, farbe) => { const T2 = G.map(g => { const t = b.teil('auto', g.m, g.lack ? {...LACK0, ...farbe} : g.s, {lampe: g.lampe, rueck: g.rueck}); t.fade = 1; t.wahl = 0; if (g.lampe) t.glut = [.55, .60, .66]; return t; }); return {T: T2, stelle(W, brems) { for (const t of T2) { t.M = W; if (t.rueck) t.glut = brems ? [2.4, .08, .04] : [.40, .02, .012]; } }, zeig(q) { for (const t of T2) t.da = q; }}; };
window.AutoBuehne = {an, aus, leer, mass, schild, kamera, passe, pins, pinSetzen, tourAn, tourHalt, tourSchritt, leiste, texte, quad, LICHT, guss, wagen, wink, klick: f => KL.push(f), get tour() { return T; }, get aktiv() { return AK; }};
void mix;
})();
