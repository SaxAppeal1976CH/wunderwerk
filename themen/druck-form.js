// Wissen · 3D-Druck: Bauhelfer. Druckbahnen als echte Körper, die in Druckreihenfolge wachsen. x rechts, y oben, z zum Betrachter.
(function () {
'use strict';
const F = window.SchauForm, {M, PI, mix, klemm, kasten, stab, kreis, bogen, zug, dreh, walze, setze, samt, versetzt, richtung, flaeche} = F, sin = Math.sin, cos = Math.cos, PI2 = 2 * PI;
const WEG = M.ort(0, -9000, 0);
// Greift jemand zum Regler, bleibt das Modell in Ruhe, bis wieder ein Schritt angetippt wird
const schritt = (api, Z, s, ruhe) => { const h = api.V && api.V.halt; if (Z.hand && h && h !== Z.h0) Z.hand = false; return Z.hand ? ruhe : Math.floor(s) % 4; }, greif = (api, Z) => { Z.hand = true; Z.h0 = api.V ? api.V.halt : null; };
const komma = (v, n = 1) => v.toFixed(n).replace('.', ','), tsd = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ' ');
const vorn = (B, p, d) => { const a = B.S.auge, q = F.eins([a[0] - p[0], a[1] - p[1], a[2] - p[2]]); return [p[0] + q[0] * d, p[1] + q[1] * d, p[2] + q[2] * d]; };
const ST = {
  tuerkis: {f: [.02, .36, .42], me: 0, ra: .36}, orange: {f: [.62, .17, .02], me: 0, ra: .36}, gelb: {f: [.62, .40, .03], me: 0, ra: .36}, rot: {f: [.52, .045, .035], me: 0, ra: .36}, blau: {f: [.035, .14, .46], me: 0, ra: .36}, weiss: {f: [.60, .60, .58], me: 0, ra: .40}, gruen: {f: [.05, .34, .12], me: 0, ra: .36}, violett: {f: [.22, .10, .46], me: 0, ra: .36},
  grau: {f: [.20, .22, .25], me: 0, ra: .5}, dunkel: {f: [.045, .050, .060], me: .2, ra: .45}, bett: {f: [.060, .064, .074], me: .1, ra: .55, mus: 2}, rahmen: {f: [.075, .085, .105], me: .5, ra: .38}, schiene: {f: [.62, .64, .67], me: 1, ra: .22}, stuetze: {f: [.40, .42, .46], me: 0, ra: .6}, riemen: {f: [.02, .02, .023], me: 0, ra: .7},
  pulver: {f: [.40, .39, .365], me: 0, ra: .95, mus: 2}, beton: {f: [.255, .245, .228], me: 0, ra: .92, mus: 2}, harz: {f: [.52, .20, .03], me: 0, ra: .08, mus: 8, glas: true, al: .55}
};

// ---------- Druckbahnen ----------
// Querschnitt einer Bahn: [Seite, Höhe, Normale quer, Normale hoch]
const QS = [[-.5, .5, -1, 0], [-.34, 1, -.45, .9], [.34, 1, .45, .9], [.5, .5, 1, 0], [.34, 0, .45, -.9], [-.34, 0, -.45, -.9]], ECK = 36;
// Lange Strecken teilen, damit das Wachsen fein aussieht
const fein = (P, l) => { const o = [P[0]]; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / l)); for (let j = 1; j <= n; j++) o.push([0, 1, 2].map(k => mix(a[k], b[k], j / n))); } return o; };
// Ein Weg {P: [[x, y, z] …] (y = Unterkante), zu, w, h, typ} → Ringe → Dreiecke in O ab Stelle q
function bahn(weg, O, q) {
  const P = weg.P, n = P.length, zu = weg.zu, w = weg.w, h = weg.h, S = [];
  const nor = (a, b) => { const x = b[0] - a[0], z = b[2] - a[2], l = Math.hypot(x, z) || 1e-9; return [-z / l, x / l]; };
  for (let i = 0; i < n; i++) { const a = zu ? P[(i - 1 + n - 1) % (n - 1)] : P[Math.max(0, i - 1)], b = P[i], c = zu ? P[i + 1 >= n ? 1 : i + 1] : P[Math.min(n - 1, i + 1)], u = i || zu ? nor(a, b) : nor(b, c), v = i < n - 1 || zu ? nor(b, c) : u; let x = u[0] + v[0], z = u[1] + v[1], l = Math.hypot(x, z); if (l < .3) { x = v[0]; z = v[1]; l = 1; } const k = Math.min(1.5, 2 / Math.max(l, .3)); x = x / l; z = z / l; const e = !zu && (i === 0 || i === n - 1) ? .55 : 1; S.push([b, x, z, w * (l < 1.99 ? k : 1) * e, h * (e < 1 ? .8 : 1)]); }
  const pu = (s, j, u) => { const c = QS[j % 6], d = c[0] * s[3]; O[q++] = s[0][0] + s[1] * d; O[q++] = s[0][1] + c[1] * s[4]; O[q++] = s[0][2] + s[2] * d; O[q++] = s[1] * c[2]; O[q++] = c[3]; O[q++] = s[2] * c[2]; O[q++] = u; O[q++] = j; };
  for (let i = 0; i < n - 1; i++) { const a = S[i], b = S[i + 1]; for (let j = 0; j < 6; j++) { pu(a, j, i); pu(b, j, i + 1); pu(b, j + 1, i + 1); pu(a, j, i); pu(b, j + 1, i + 1); pu(a, j + 1, i); } } return q;
}
// Alle Wege in einem Netz (ohne Reihenfolge)
const bahnen = W => { const O = new Float32Array(W.reduce((s, w) => s + (w.P.length - 1) * ECK * 8, 0)); let q = 0; for (const w of W) q = bahn(w, O, q); return O; };
// Druckwerk: W in Druckreihenfolge; art = {typ: [Teilname, Stoff, Zusatz]}. stell(0 … 1) zeigt so viel, wie schon gedruckt ist, und nennt den Ort der Düse
function druckwerk(B, teil, W, art, dyn) {
  const G = {}, O = {teile: [], G}; let E, X, s, A; const such = (L, v) => { let a = 0, b = L.length; while (a < b) { const m = a + b >> 1; if (L[m] < v) a = m + 1; else b = m; } return a; };
  for (const k in art) { const [n, st, x] = art[k]; G[k] = {t: null, n, st, x, voll: 0, I: []}; }
  O.neu = W => { E = []; X = []; A = []; s = 0; for (const k in G) { G[k].W = []; G[k].I = []; } for (const w of W) { const g = G[w.typ]; A.push(s); g.W.push(w); for (let i = 1; i < w.P.length; i++) { const a = w.P[i - 1], b = w.P[i]; s += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / (w.v || 1); g.I.push(E.length); E.push(s); X.push([w, i]); } } for (let i = 0; i < A.length; i++) A[i] /= s; O.W = W; O.A = A; O.laenge = s;
    for (const k in G) { const g = G[k], o = bahnen(g.W); if (!g.t) { g.t = teil(g.n, B.netz(o, dyn), g.st, g.x); O.teile.push(g.t); } else B.erneuern(g.t.m, o); g.voll = g.t.m.n; } };
  O.neu(W);
  O.stell = k => { const v = klemm(k) * s, i = Math.min(E.length - 1, such(E, v)), alle = k >= 1; for (const n in G) { const g = G[n]; g.t.m.n = alle ? g.voll : k <= 0 ? 0 : such(g.I, i) * ECK; } const [w, j] = X[i], a = w.P[j - 1], b = w.P[j], l0 = i ? E[i - 1] : 0, f = klemm((v - l0) / ((E[i] - l0) || 1)); return {p: [mix(a[0], b[0], f), mix(a[1], b[1], f) + w.h, mix(a[2], b[2], f)], w, typ: w.typ, lage: w.lage || 0, fertig: alle}; };
  // Zeitraffer: Schicht l (Zahl mit Bruchteil f der laufenden Runde)
  O.lagen = () => { const L = []; O.W.forEach((w, i) => { if (L[w.lage] == null) L[w.lage] = A[i]; }); L.push(1); return L; };
  O.weg = () => { for (const t of O.teile) t.L = WEG; }; O.setz = m => { for (const t of O.teile) t.L = m; };
  // Volumen aller Bahnen in Einheiten hoch 3
  O.volumen = () => O.W.reduce((v, w) => { let l = 0; for (let i = 1; i < w.P.length; i++) l += Math.hypot(w.P[i][0] - w.P[i - 1][0], w.P[i][2] - w.P[i - 1][2]); return v + l * w.w * w.h; }, 0);
  return O;
}

// ---------- Schichten: Umriss [[x, z] …] ----------
const drin = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const enger = (P, d) => versetzt(richtung(P, 1), -d), ringweg = (P, y, o) => ({P: [...P, P[0]].map(p => [p[0], y, p[1]]), zu: true, ...o});
// Geraden im Winkel a, Abstand d, auf die Umrisse zugeschnitten (gerade Zahl von Schnittpunkten = Löcher bleiben frei)
function schraffur(L, d, a, versatz = 0) {
  const c = cos(a), s = sin(a), R = L.map(P => P.map(([x, y]) => [x * c + y * s, y * c - x * s])); let lo = 1e9, hi = -1e9; for (const p of R[0]) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); } const o = []; let um = false;
  for (let i = Math.ceil((lo - versatz) / d); i * d + versatz < hi; i++) { const y = i * d + versatz + 1e-5, X = []; for (const P of R) for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + 1) % P.length]; if ((p[1] > y) !== (q[1] > y)) X.push(p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); } X.sort((p, q) => p - q); const Z = []; for (let k = 0; k + 1 < X.length; k += 2) if (X[k + 1] - X[k] > .6) Z.push([[X[k], y], [X[k + 1], y]]); if (um) { Z.reverse(); Z.forEach(z => z.reverse()); } um = !um; o.push(...Z); }
  return o.map(z => z.map(([x, y]) => [x * c - y * s, y * c + x * s]));
}
// Beliebige Linien an den Umrissen abschneiden (fein abgetastet)
function stutzen(Q, L) { const o = []; for (const l of Q) { let z = []; for (const p of l) { if (drin(L[0], p[0], p[1]) && !L.slice(1).some(h => drin(h, p[0], p[1]))) z.push(p); else { if (z.length > 1) o.push(z); z = []; } } if (z.length > 1) o.push(z); } return o; }
// Füllmuster einer Schicht: art, Dichte 0 … 1, Bahnbreite w, Schicht i, Höhe y
function muster(art, L, dichte, w, i, y) {
  if (dichte <= .005) return []; if (dichte >= .99) return schraffur(L, w, i % 2 ? PI / 4 : -PI / 4); const d = w / dichte, Q = L[0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of Q) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  if (art === 'linien') return schraffur(L, d, i % 2 ? PI / 4 : -PI / 4);
  if (art === 'gitter') return [...schraffur(L, d * 2, PI / 4), ...schraffur(L, d * 2, -PI / 4)];
  if (art === 'dreieck') return [0, 1, 2].flatMap(k => schraffur(L, d * 3, k * PI / 3));
  const o = [];
  if (art === 'waben') { const a = d * .95, bx = a * Math.sqrt(3), n = Math.ceil((z1 - z0) / (1.5 * a)) + 2; for (let k = 0; k < n; k++) { const z = z0 + (k - .5) * 1.5 * a, l = []; for (let x = x0 - bx, j = 0; x < x1 + bx; x += bx / 2, j++) { const up = (j + k) % 2; l.push([x, z + (up ? a / 4 : -a / 4)]); } o.push(fein2(l, 1.6)); for (let j = 0; j * bx < x1 - x0 + 2 * bx; j++) { const x = x0 - bx + j * bx + (k % 2 ? 0 : bx / 2); o.push(fein2([[x, z + a / 4], [x, z + 1.25 * a]], 1.6)); } } return stutzen(o, L); }
  // Gyroid: sin x cos y + sin y cos z + sin z cos x = 0, Schicht für Schicht aufgelöst
  const p = d * 2.4, k = PI2 / p, cz = cos(k * y), sz = sin(k * y), quer = Math.abs(sz) > Math.abs(cz), A = quer ? [z0, z1, x0, x1] : [x0, x1, z0, z1];
  for (let u = A[2] - p; u < A[3] + p; u += p / 2) { const l = [], e = Math.round((u - A[2]) / (p / 2)) % 2 ? 1 : 0; for (let v = A[0] - 1; v <= A[1] + 1; v += 1.6) { const q = k * v; let t; if (quer) { const a = cos(q + 0), b = sz, r = Math.hypot(a, b) || 1, ph = Math.atan2(b, a); t = (Math.asin(klemm(-sin(q) * cz / r, -1, 1)) * (e ? -1 : 1) + (e ? PI : 0) - ph) / k; l.push([A[2] + Math.floor((u - A[2]) / p) * p + t, v]); } else { const a = cz, b = sin(q), r = Math.hypot(a, b) || 1, ph = Math.atan2(b, a); t = (Math.asin(klemm(-sz * cos(q) / r, -1, 1)) * (e ? -1 : 1) + (e ? PI : 0) - ph) / k; l.push([v, A[2] + Math.floor((u - A[2]) / p) * p + t]); } } o.push(l); }
  return stutzen(o.flatMap(l => { const r = [[l[0]]]; for (let i = 1; i < l.length; i++) { if (Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) > p * .4) r.push([]); r[r.length - 1].push(l[i]); } return r.filter(x => x.length > 1); }), L);
}
const fein2 = (P, l) => { const o = [P[0]]; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / l)); for (let j = 1; j <= n; j++) o.push([mix(a[0], b[0], j / n), mix(a[1], b[1], j / n)]); } return o; };
const flachweg = (l, y, o, d = 6) => ({P: fein(l.map(p => [p[0], y, p[1]]), d), ...o});

// ---------- Bauteile, die öfter vorkommen ----------
// Druckkopf: Düsenspitze bei 0, 0, 0; g = Massstab. Teile einzeln, damit Namen und Farben stimmen
function druckkopf(teil, g = 1, {haube = ST.dunkel, faden = ST.tuerkis} = {}) {
  const m = o => setze(o, M.mass(g, g, g)), L = [
    teil('duese', m(dreh([[0, 0], [1, 0], [2.6, 3.2], [2.6, 5], [4.2, 5], [4.2, 9], [0, 9]], {n: 28})), 'messing'),
    teil('block', m(kasten(-9, 7, 9, 18, -6, 6, .8)), 'alu'),
    teil('kuehler', m(samt(...Array.from({length: 7}, (_, i) => dreh([[0, 21 + i * 3], [8, 21 + i * 3], [8, 22.4 + i * 3], [0, 22.4 + i * 3]], {n: 28})), dreh([[0, 18], [2.4, 18], [2.4, 42], [0, 42]], {n: 16}))), 'alu'),
    teil('luefter', m(samt(kasten(-11, 11, 20, 42, -13, -9, 1.2), kasten(-13, -10, 20, 50, -13, 11, 1.2), kasten(10, 13, 20, 50, -13, 11, 1.2), kasten(-13, 13, 42, 58, -13, 11, 2.5))), haube),
    teil('faden', m(stab([0, 58, 0], [0, 78, 0], .9, .1, 10)), faden)];
  return {teile: L, setz(p) { const q = M.ort(p[0], p[1], p[2]); for (const t of L) t.L = q; }, weg() { for (const t of L) t.L = WEG; }};
}
// Spule mit aufgewickeltem Faden, Achse z, Mitte 0
const spule = (r, b) => samt(...[-1, 1].map(s => zug(kreis(r, 56), s > 0 ? b / 2 : -b / 2 - r * .05, s > 0 ? b / 2 + r * .05 : -b / 2, {loch: [kreis(r * .26, 30), ...Array.from({length: 6}, (_, i) => kreis(r * .15, 16, r * .60 * cos(i * PI / 3), r * .60 * sin(i * PI / 3)))], fase: .4}))), wickel = (r, b, voll = .9) => { const P = [[r * .3, -b / 2]], n = Math.max(4, Math.round(b / (r * .07))), R = r * voll; for (let i = 0; i < n; i++) { const z = -b / 2 + b * i / n, d = b / n; P.push([R - d * .32, z], [R, z + d * .25], [R, z + d * .75], [R - d * .32, z + d]); } P.push([r * .3, b / 2]); return dreh(P, {n: 60, achse: 'z', zu: false}); };
// Stapel: Netze in Reihenfolge zu einem Teil verschmolzen; stell(n) zeigt die ersten n
function stapel(B, teil, name, L, stoff, x) { const N = [0]; for (const o of L) N.push(N[N.length - 1] + o.length / 8); const O = new Float32Array(N[L.length] * 8); let q = 0; for (const o of L) { O.set(o, q); q += o.length; } const t = teil(name, B.netz(O), stoff, x); return {t, N, stell(n) { t.m.n = N[Math.max(0, Math.min(L.length, Math.round(n)))]; }}; }
window.DruckForm = {stapel, PI2, WEG, schritt, greif, komma, tsd, vorn, ST, ECK, fein, fein2, bahn, bahnen, druckwerk, drin, enger, ringweg, schraffur, stutzen, muster, flachweg, druckkopf, spule, wickel};
})();
