// Wissen · Licht & Farben: Strahlenrechner für den Labortisch (Brechung, Spiegelung, Farben). Reine Rechnung, ohne Bild. x nach rechts, y nach unten.
(function () {
'use strict';
const PI = Math.PI, sin = Math.sin, cos = Math.cos, G = PI / 180, klemm = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), glatt = (a, b, x) => { const t = klemm((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- Farben ----------
const NW = 26, roh = l => { let r = 0, g = 0, b = 0; if (l < 440) { r = (440 - l) / 62; b = 1; } else if (l < 490) { g = (l - 440) / 50; b = 1; } else if (l < 510) { g = 1; b = (510 - l) / 20; } else if (l < 580) { r = (l - 510) / 70; g = 1; } else if (l < 645) { r = 1; g = (645 - l) / 65; } else r = 1; const f = l < 425 ? mix(.45, 1, (l - 400) / 25) : l > 660 ? mix(1, .5, (l - 660) / 35) : 1; return [r * f, g * f, b * f]; };
function mix(a, b, t) { return a + (b - a) * t; }
const WELLEN = Array.from({length: NW}, (_, i) => 402 + i * 11.5), SUMME = WELLEN.reduce((s, l) => roh(l).map((v, k) => s[k] + v), [0, 0, 0]);
const WEISS = WELLEN.map(l => ({l, c: roh(l).map((v, k) => v / SUMME[k])}));
const LASER = {rot: {l: 650, c: [1, .06, .04], n: 'Rot'}, gruen: {l: 532, c: [.10, 1, .16], n: 'Grün'}, blau: {l: 450, c: [.12, .22, 1], n: 'Blau'}};
// reine Lampen zum Mischen
const REIN = {rot: {l: 640, c: [1, 0, 0]}, gruen: {l: 535, c: [0, 1, 0]}, blau: {l: 455, c: [0, 0, 1]}};
const FILTER = {rot: [[615, 720]], gruen: [[495, 575]], blau: [[380, 487]], gelb: [[497, 720]], cyan: [[380, 572]], magenta: [[380, 487], [615, 720]]};
const FARBE = {rot: '#ff4a3d', gruen: '#3dff6e', blau: '#4d7dff', gelb: '#ffe14a', cyan: '#4af0ff', magenta: '#ff5af0', weiss: '#ffffff'};
const NAME = {rot: 'Rot', gruen: 'Grün', blau: 'Blau', gelb: 'Gelb', cyan: 'Cyan', magenta: 'Magenta', weiss: 'Weiss'};
const SOLL = {rot: [1, 0, 0], gruen: [0, 1, 0], blau: [0, 0, 1], gelb: [1, 1, 0], cyan: [0, 1, 1], magenta: [1, 0, 1], weiss: [1, 1, 1]};
const durch = (f, l) => { let d = 0; for (const [a, b] of FILTER[f]) d = Math.max(d, glatt(a - 7, a + 1, l) * (1 - glatt(b - 1, b + 7, l))); return d; };
// Brechzahl: kurze Wellen werden stärker gebrochen
const BRECH = {glas: l => 1.47 + .0165 / (l * l * 1e-6), wasser: l => 1.318 + .0062 / (l * l * 1e-6), klar: () => 1.5, diamant: l => 2.38 + .0125 / (l * l * 1e-6)};

// ---------- Teile: jede Fläche ist Strecke oder Bogen in eigenen Koordinaten ----------
// Fläche: {t:'s',a,b} | {t:'b',m,r,von,bis} | {t:'p',f,h}; was: glas (nach aussen zeigt n), spiegel, linse, filter, teiler, gitter, schwarz, schirm, ziel
const vieleck = (P, was, x = {}) => P.map((a, i) => ({t: 's', a, b: P[(i + 1) % P.length], was, ...x})); // Punkte im Uhrzeigersinn am Bild (y nach unten): n zeigt nach aussen
const rechteck = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
const FORM = {
  prisma: o => { const s = o.gr || 170, h = s * Math.sqrt(3) / 2; return vieleck([[0, -h * 2 / 3], [s / 2, h / 3], [-s / 2, h / 3]], 'glas', {stoff: o.stoff || 'glas'}); },
  block: o => vieleck(rechteck(o.w || 250, o.h || 110), 'glas', {stoff: o.stoff || 'glas'}),
  halb: o => { const r = o.r || 110; return [{t: 's', a: [0, r], b: [0, -r], was: 'glas', stoff: o.stoff || 'klar'}, {t: 'b', m: [0, 0], r, von: -PI / 2, bis: PI / 2, n: 1, was: 'glas', stoff: o.stoff || 'klar'}]; },
  linse: o => [{t: 's', a: [0, -(o.h || 90)], b: [0, o.h || 90], was: 'linse', f: o.f || 240, farb: o.farb == null ? .012 : o.farb}],
  spiegel: o => [{t: 's', a: [0, -(o.h || 75)], b: [0, o.h || 75], was: 'spiegel'}],
  hohl: o => [{t: 'p', f: o.f || 180, h: o.h || 130, was: 'spiegel'}],
  winkel: o => { const s = o.gr || 95; return [{t: 's', a: [-s * .72, -s], b: [s * .28, 0], was: 'spiegel'}, {t: 's', a: [s * .28, 0], b: [-s * .72, s], was: 'spiegel'}]; },
  filter: o => [{t: 's', a: [0, -(o.h || 65)], b: [0, o.h || 65], was: 'filter', farbe: o.farbe || 'rot'}],
  teiler: o => [{t: 's', a: [0, -(o.h || 75)], b: [0, o.h || 75], was: 'teiler'}],
  gitter: o => [{t: 's', a: [0, -(o.h || 65)], b: [0, o.h || 65], was: 'gitter', d: o.d || 1600}],
  tropfen: o => [{t: 'b', m: [0, 0], r: o.r || 130, von: 0, bis: 2 * PI, n: 1, was: 'glas', stoff: 'wasser', innen: true}],
  diamant: o => { const s = (o.gr || 260) / 2; return vieleck([[-s * .56, -s * .34], [s * .56, -s * .34], [s, 0], [0, s * .86], [-s, 0]], 'glas', {stoff: 'diamant'}); },
  wand: o => vieleck(rechteck(o.w || 26, o.h || 160), 'schwarz'),
  schirm: o => [{t: 's', a: [0, -(o.h || 160)], b: [0, o.h || 160], was: 'schirm'}],
  blende: o => { const h = o.h || 160, s = (o.spalt || 14) / 2; return [{t: 's', a: [0, -h], b: [0, -s], was: 'schwarz'}, {t: 's', a: [0, s], b: [0, h], was: 'schwarz'}]; },
  ziel: o => [{t: 'b', m: [0, 0], r: o.r || 26, von: 0, bis: 2 * PI, n: 1, was: 'ziel'}],
  auge: o => { const r = 105; return [{t: 's', a: [-96, -44], b: [-96, 44], was: 'linse', f: o.f || 200, farb: 0}, {t: 'b', m: [0, 0], r, von: -PI * .62, bis: PI * .62, n: -1, was: 'schirm'}, {t: 'b', m: [0, 0], r, von: PI * .62, bis: PI * .855, n: -1, was: 'schwarz'}, {t: 'b', m: [0, 0], r, von: -PI * .855, bis: -PI * .62, n: -1, was: 'schwarz'}]; },
  // Glasfaser: gerade, Bogen, gerade, Gegenbogen, gerade
  faser: o => { const b = (o.b || 44) / 2, L = [], st = o.stoff || 'klar'; let p = [0, 0], w = 0; const kante = (q, s) => [q[0] - sin(w) * b * s, q[1] + cos(w) * b * s]; const anf = [kante(p, 1), kante(p, -1)]; L.push({t: 's', a: anf[0], b: anf[1], was: 'glas', stoff: st}); for (const [art, l, r] of o.weg || [['g', 170], ['b', 1.15, 190], ['g', 60], ['b', -1.15, 190], ['g', 170]]) { if (art === 'g') { const q = [p[0] + cos(w) * l, p[1] + sin(w) * l]; L.push({t: 's', a: kante(p, -1), b: kante(q, -1), was: 'glas', stoff: st}, {t: 's', a: kante(q, 1), b: kante(p, 1), was: 'glas', stoff: st}); p = q; } else { const s = Math.sign(l), m = [p[0] - sin(w) * r * s, p[1] + cos(w) * r * s], a0 = w - s * PI / 2, a1 = a0 + l; for (const [R, n] of [[r - b, -1], [r + b, 1]]) L.push({t: 'b', m, r: R, von: Math.min(a0, a1), bis: Math.max(a0, a1), n, was: 'glas', stoff: st}); w += l; const e = w - s * PI / 2; p = [m[0] + cos(e) * r, m[1] + sin(e) * r]; } } L.push({t: 's', a: kante(p, -1), b: kante(p, 1), was: 'glas', stoff: st}); L.ende = p; L.dreh = w; return L; }
};
const LAMPE = {lampe: 1, laser: 1, punkt: 1};

// ---------- Schnitt eines Strahls mit einer Fläche (in eigenen Koordinaten): [t, nx, ny, u] ----------
function schnitt(q, ox, oy, dx, dy) {
  if (q.t === 's') { const ex = q.b[0] - q.a[0], ey = q.b[1] - q.a[1], det = dx * ey - dy * ex; if (Math.abs(det) < 1e-9) return null; const wx = q.a[0] - ox, wy = q.a[1] - oy, t = (wx * ey - wy * ex) / det, u = (wx * dy - wy * dx) / det; if (t < 1e-4 || u < 0 || u > 1) return null; const l = Math.hypot(ex, ey); return [t, ey / l, -ex / l, (u - .5) * l]; }
  if (q.t === 'b') { const wx = ox - q.m[0], wy = oy - q.m[1], b = wx * dx + wy * dy, c = wx * wx + wy * wy - q.r * q.r, D = b * b - c; if (D < 0) return null; const w = Math.sqrt(D); for (const t of [-b - w, -b + w]) { if (t < 1e-4) continue; const px = wx + dx * t, py = wy + dy * t; let a = Math.atan2(py, px); while (a < q.von) a += 2 * PI; while (a > q.von + 2 * PI) a -= 2 * PI; if (a <= q.bis + 1e-9) return [t, px / q.r * q.n, py / q.r * q.n, (a - (q.von + q.bis) / 2) * q.r]; } return null; }
  // Parabel x = -y²/(4f) + f0, offen nach links, Brennpunkt links vom Scheitel
  const f = q.f, A = dy * dy, B = 2 * oy * dy + 4 * f * dx, C = oy * oy + 4 * f * ox; let T; if (Math.abs(A) < 1e-9) T = Math.abs(B) < 1e-9 ? [] : [-C / B]; else { const D = B * B - 4 * A * C; if (D < 0) return null; const w = Math.sqrt(D); T = [(-B - w) / (2 * A), (-B + w) / (2 * A)].sort((a, b) => a - b); } for (const t of T) { if (t < 1e-4) continue; const y = oy + dy * t; if (Math.abs(y) > q.h) continue; const nx = 2 * f, ny = y, l = Math.hypot(nx, ny); return [t, -nx / l, -ny / l, y]; } return null;
}

// ---------- Strahlen einer Lampe ----------
function quelle(o) { // {x, y, a (Grad), art, breite, n, farbe, streu}
  const n = o.n || (o.art === 'laser' ? 1 : 9), W = o.breite == null ? (o.art === 'laser' ? 0 : 40) : o.breite, w = (o.a || 0) * G, S = o.art === 'laser' ? [LASER[o.farbe || 'rot']] : o.farbe && o.farbe !== 'weiss' ? [REIN[o.farbe]] : WEISS, L = [], st = (o.streu || 0) * G;
  for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) - .5 : 0, v = w + u * st, y = u * W; for (const s of S) L.push({x: o.x + cos(w) * 46 - sin(w) * y, y: o.y + sin(w) * 46 + cos(w) * y, dx: cos(v), dy: sin(v), l: s.l, c: s.c, k: 1 / n, n, b: n > 1 ? W / (n - 1) : 0, z: 0, tr: 0}); }
  return L;
}

// ---------- Rechnen: alle Wege als Linienzüge ----------
// Teile: [{art, x, y, a, …}]. Ergebnis: {wege: [{P: [x,y,…], c, k, l}], treffer: Map(Teil → {farbe:[r,g,b], L:[{u,c,k}]})}
function rechne(TEILE, {rand = [-900, 900, -500, 500], hoechstens = 5000} = {}) {
  const FL = [], treffer = new Map(), wege = []; for (const o of TEILE) { if (LAMPE[o.art]) continue; if (!FORM[o.art]) continue; const S = o.fl && o.flk === schluessel(o) ? o.fl : (o.flk = schluessel(o), o.fl = FORM[o.art](o)), w = (o.a || 0) * G, c = cos(w), s = sin(w); let r = 0; for (const q of S) r = Math.max(r, q.t === 's' ? Math.max(Math.hypot(...q.a), Math.hypot(...q.b)) : q.t === 'b' ? Math.hypot(...q.m) + q.r : Math.hypot(q.h, q.h * q.h / (4 * q.f))); FL.push({o, S, c, s, r: r + 1}); }
  const Q = []; for (const o of TEILE) if (LAMPE[o.art] && !o.aus) Q.push(...quelle(o)); let zahl = 0; const [x0, x1, y0, y1] = rand;
  while (Q.length && zahl < hoechstens) {
    const s = Q.pop(), P = [s.x, s.y]; let {x, y, dx, dy, k, z, tr} = s; const k0 = k, Kn = []; zahl++;
    for (;;) {
      let b = null, bt = 1e9; for (const f of FL) { const wx = f.o.x - x, wy = f.o.y - y, q = wx * dx + wy * dy, a2 = wx * wx + wy * wy; if (a2 > f.r * f.r && (q < 0 || a2 - q * q > f.r * f.r)) continue; const ox = -(wx * f.c + wy * f.s), oy = -(-wx * f.s + wy * f.c), ex = dx * f.c + dy * f.s, ey = -dx * f.s + dy * f.c; for (const g of f.S) { const h = schnitt(g, ox, oy, ex, ey); if (h && h[0] < bt) { bt = h[0]; b = {f, g, h}; } } }
      if (!b) { let t = 1e9; if (dx > 1e-9) t = Math.min(t, (x1 - x) / dx); if (dx < -1e-9) t = Math.min(t, (x0 - x) / dx); if (dy > 1e-9) t = Math.min(t, (y1 - y) / dy); if (dy < -1e-9) t = Math.min(t, (y0 - y) / dy); P.push(x + dx * Math.max(0, t), y + dy * Math.max(0, t)); break; }
      x += dx * bt; y += dy * bt; P.push(x, y); Kn.push(k); const {f, g, h} = b; let nx = h[1] * f.c - h[2] * f.s, ny = h[1] * f.s + h[2] * f.c, dn = dx * nx + dy * ny; if (++z > 60 || k < .004) break;
      if (g.was === 'schwarz') break;
      if (g.was === 'schirm' || g.was === 'ziel') { let e = treffer.get(f.o); if (!e) treffer.set(f.o, e = {farbe: [0, 0, 0], L: []}); for (let i = 0; i < 3; i++) e.farbe[i] += s.c[i] * k; e.L.push({u: h[3], c: s.c, k, l: s.l}); break; }
      if (g.was === 'spiegel') { dx -= 2 * dn * nx; dy -= 2 * dn * ny; k *= .985; continue; }
      if (g.was === 'filter') { const d = durch(g.farbe, s.l); k *= d; if (k < .004) break; continue; }
      if (g.was === 'teiler') { Q.push({...s, x, y, dx: dx - 2 * dn * nx, dy: dy - 2 * dn * ny, k: k / 2, z, tr}); k /= 2; continue; }
      if (g.was === 'gitter') { const tx = -ny, ty = nx, si = dx * tx + dy * ty, vz = Math.sign(dn) || 1; for (const m of [-1, 1]) { const s2 = si + m * s.l / g.d; if (Math.abs(s2) < .999) { const co = Math.sqrt(1 - s2 * s2) * vz; Q.push({...s, x, y, dx: tx * s2 + nx * co, dy: ty * s2 + ny * co, k: k * .33, z, tr}); } } k *= .34; continue; }
      if (g.was === 'linse') { const F = g.f * (1 + g.farb * (s.l - 550) / 100), vz = Math.sign(dn) || 1, tx = -ny, ty = nx, ta = (dx * tx + dy * ty) / Math.abs(dn), hy = (x - f.o.x - lok(f, g)[0]) * tx + (y - f.o.y - lok(f, g)[1]) * ty, t2 = ta - hy / F, l = Math.hypot(1, t2); dx = (nx * vz + tx * t2) / l; dy = (ny * vz + ty * t2) / l; continue; }
      // Glas: hinein oder hinaus
      const nn = BRECH[g.stoff](s.l), rein = dn < 0, e = rein ? 1 / nn : nn; if (!rein) { nx = -nx; ny = -ny; dn = -dn; } const ci = -dn, s2 = e * e * (1 - ci * ci);
      if (s2 >= 1) { dx += 2 * ci * nx; dy += 2 * ci * ny; continue; } // alles bleibt drin
      if (g.innen && !rein && tr === 0) { tr = 1; dx += 2 * ci * nx; dy += 2 * ci * ny; continue; } // Tropfen: der Teil, der zum Regenbogen wird
      const ct = Math.sqrt(1 - s2), rs = (e * ci - ct) / (e * ci + ct), rp = (ci - e * ct) / (ci + e * ct), R = (rs * rs + rp * rp) / 2; if (f.o.glanz && R * k > .012 && z < 14) { Q.push({...s, x, y, dx: dx + 2 * ci * nx, dy: dy + 2 * ci * ny, k: k * R, z, tr}); k *= 1 - R; }
      dx = e * dx + (e * ci - ct) * nx; dy = e * dy + (e * ci - ct) * ny; const l = Math.hypot(dx, dy); dx /= l; dy /= l; if (rein) tr = 0;
    }
    if (P.length > 2) { while (Kn.length < P.length / 2 - 1) Kn.push(k); wege.push({P, Kn, c: s.c, k: k0, n: s.n, b: s.b, l: s.l}); }
  }
  return {wege, treffer};
}
const lok = (f, g) => { const mx = (g.a[0] + g.b[0]) / 2, my = (g.a[1] + g.b[1]) / 2; return [mx * f.c - my * f.s, mx * f.s + my * f.c]; };
const schluessel = o => [o.gr, o.w, o.h, o.r, o.f, o.farbe, o.d, o.b, o.spalt, o.stoff].join();
// Ziel erreicht? Jede verlangte Grundfarbe hell genug, jede fremde dunkel genug
function erfuellt(o, treffer) { const e = treffer.get(o), s = SOLL[o.farbe || 'weiss'], q = e ? e.farbe : [0, 0, 0], ist = s.map((v, i) => v ? klemm(q[i] / (o.min || .20)) : 1), f = Math.max(...q.map((v, i) => s[i] ? 0 : v)), h = Math.max(...q); return {licht: Math.min(...ist), fremd: h > .02 ? f / h : 0, ok: Math.min(...ist) >= 1 && (h ? f / h < .45 : false)}; }
window.LichtOptik = {WELLEN, WEISS, LASER, REIN, FILTER, FARBE, NAME, SOLL, BRECH, FORM, durch, roh, schnitt, quelle, rechne, erfuellt, LAMPE, G};
})();
