// Wissen · Länder im Vergleich: Bauhelfer für die Wahrzeichen. x rechts, y oben, z zum Betrachter.
(function () {
'use strict';
const F = window.SchauForm, {M, PI, eins, kanten, richtung, dreiecke, bogen, dreh, setze, samt} = F, sin = Math.sin, cos = Math.cos, PI2 = 2 * PI;
const WEG = M.ort(0, -9000, 0);
// Greift jemand zum Regler, bleibt das Modell in Ruhe, bis wieder ein Schritt angetippt wird
const schritt = (api, Z, s, ruhe) => { const h = api.V && api.V.halt; if (Z.hand && h && h !== Z.h0) Z.hand = false; return Z.hand ? ruhe : Math.floor(s) % 4; }, greif = (api, Z) => { Z.hand = true; Z.h0 = api.V ? api.V.halt : null; };
const vorn = (B, p, d) => { const a = B.S.auge, q = eins([a[0] - p[0], a[1] - p[1], a[2] - p[2]]); return [p[0] + q[0] * d, p[1] + q[1] * d, p[2] + q[2] * d]; };
const komma = (v, n = 1) => v.toFixed(n).replace('.', ','), tsd = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ' ');
const ST = {
  kalk: {f: [.46, .37, .25], me: 0, ra: .9, mus: 7}, weiss: {f: [.64, .60, .51], me: 0, ra: .5, mus: 2}, marmor: {f: [.60, .58, .54], me: 0, ra: .32, mus: 2}, travertin: {f: [.60, .52, .40], me: 0, ra: .8, mus: 2}, granit: {f: [.40, .22, .18], me: 0, ra: .5, mus: 15},
  sand: {f: [.52, .39, .23], me: 0, ra: .95, mus: 2}, fels: {f: [.30, .24, .17], me: 0, ra: .92, mus: 13}, dunkel: {f: [.040, .030, .022], me: 0, ra: .95}, lehm: {f: [.40, .27, .16], me: 0, ra: .95, mus: 2}, gras: {f: [.055, .125, .035], me: 0, ra: .95, mus: 2},
  haut: {f: [.42, .24, .15], me: 0, ra: .7}, toga: {f: [.76, .72, .64], me: 0, ra: .9}, braun: {f: [.26, .15, .09], me: 0, ra: .9}, rot: {f: [.48, .07, .05], me: 0, ra: .8}, holz: {f: [.40, .25, .13], me: 0, ra: .7, mus: 6}
};
// Kleine Figur: Körper und Kopf getrennt, damit sie verschiedene Farben haben können
const kopf = r => dreh(bogen(0, 0, r, -90, 90, 6).map(p => [Math.max(0, p[0]), p[1]]), {n: 9, zu: false});
const rumpf = h => dreh([[0, 0], [h * .11, 0], [h * .13, h * .30], [h * .17, h * .62], [h * .10, h * .80], [0, h * .82]], {n: 9}), schaedel = h => setze(kopf(h * .105), M.ort(0, h * .90, 0));
const leute = L => ({rumpf: samt(...L.map(([x, y, z, h]) => setze(rumpf(h), M.ort(x, y, z)))), kopf: samt(...L.map(([x, y, z, h]) => setze(schaedel(h), M.ort(x, y, z))))});
// Umriss [Abstand nach aussen, Höhe] auf einer Ellipse (A, C) entlangziehen; Winkel in Grad, loch = Gänge im Querschnitt
const ell = (A, C, a, d) => { const n = eins([cos(a) * C, sin(a) * A, 0]); return [A * cos(a) + d * n[0], C * sin(a) + d * n[1], n[0], n[1]]; };
function schweif(P, A, C, a0, a1, n, {loch = [], kappen = true, grenze = .85} = {}) {
  const o = [], L = [richtung(P, 1), ...loch.map(h => richtung(h, -1))], g = PI / 180, w = (e, q, a, u, v) => { const [x, z, nx, nz] = ell(A, C, a, e[0]); o.push(x, e[1], z, nx * q[0], q[1], nz * q[0], u, v); }; let u = 0;
  for (const l of L) for (const e of kanten(l, true, grenze)) { u = 0; for (let i = 0; i < n; i++) { const p = (a0 + (a1 - a0) * i / n) * g, q = (a0 + (a1 - a0) * (i + 1) / n) * g, r = Math.max(e.a[0], e.b[0]), x = ell(A, C, p, r), y = ell(A, C, q, r), u1 = u + Math.hypot(y[0] - x[0], y[1] - x[1]); w(e.a, e.na, p, u, e.u); w(e.a, e.na, q, u1, e.u); w(e.b, e.nb, q, u1, e.v); w(e.a, e.na, p, u, e.u); w(e.b, e.nb, q, u1, e.v); w(e.b, e.nb, p, u, e.v); u = u1; } }
  if (kappen) { const D = dreiecke(L[0], L.slice(1)); for (const [a, s] of [[a0, -1], [a1, 1]]) { const c = ell(A, C, a * g, 0); for (const p of D) { const q = ell(A, C, a * g, p[0]); o.push(q[0], p[1], q[1], -c[3] * s, 0, c[2] * s, p[0], p[1]); } } } return o;
}
// Winkel, die eine Ellipse in n gleich lange Stücke teilen
function teilung(A, C, n) { const W = [0], N = 2880; for (let i = 1; i <= N; i++) { const a = i / N * PI2, b = (i - 1) / N * PI2; W.push(W[i - 1] + Math.hypot(A * (cos(a) - cos(b)), C * (sin(a) - sin(b)))); } const o = []; let j = 0; for (let i = 0; i <= n; i++) { const z = W[N] * i / n; while (j < N && W[j] < z) j++; o.push(j / N * PI2); } return o; }
// Tor mit rundem Bogen als Loch: Mitte x, Boden y0, halbe Breite b, Höhe bis zum Bogenansatz h
const tor = (x, y0, b, h, n = 8) => [[x - b, y0], [x + b, y0], ...bogen(x, y0 + h, b, 0, 180, n)];
const viereck = (o, a, b, c, d) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = eins(F.kreuz(u, v)), l = Math.hypot(...u), h = Math.hypot(...v); for (const [p, s, t] of [[a, 0, 0], [b, l, 0], [c, l, h], [a, 0, 0], [c, l, h], [d, 0, h]]) o.push(...p, ...n, s, t); return o; };
// Band der Dicke d zwischen zwei Punkten in der Bildebene (Gänge, Schächte)
const band = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l * d / 2, (b[0] - a[0]) / l * d / 2]; return [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]]; };
// Fläche aus einer Rechenvorschrift fn(u, v) → Ort; um = -1 dreht die Aussenseite um
function haut(fn, nu, nv, um = 1) {
  const o = [], e = 1e-3, P = [], N = []; for (let i = 0; i <= nu; i++) { P.push([]); N.push([]); for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, u0 = Math.max(0, u - e), u1 = Math.min(1, u + e), v0 = Math.max(0, v - e), v1 = Math.min(1, v + e), a = fn(u0, v), b = fn(u1, v), c = fn(u, v0), d = fn(u, v1), n = eins(F.kreuz([0, 1, 2].map(k => b[k] - a[k]), [0, 1, 2].map(k => d[k] - c[k]))); P[i].push(fn(u, v)); N[i].push(n.map(x => x * um)); } }
  const w = (i, j) => o.push(...P[i][j], ...N[i][j], i / nu * 60, j / nv * 60); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { w(i, j); w(i + 1, j); w(i + 1, j + 1); w(i, j); w(i + 1, j + 1); w(i, j + 1); } return o;
}
// Netz an der Ebene z = 0 sauber in hinten und vorne schneiden; Dreiecke auf der Grenze werden geteilt
const halbe = o => { const h = [], v = [], P = [0, 0, 0]; for (let i = 0; i < o.length; i += 24) { for (let k = 0; k < 3; k++) P[k] = o.slice(i + k * 8, i + k * 8 + 8); const a = Math.min(P[0][2], P[1][2], P[2][2]), b = Math.max(P[0][2], P[1][2], P[2][2]); if (b < 1e-4 || a > -1e-4) { (a + b < 0 ? h : v).push(...P[0], ...P[1], ...P[2]); continue; }
  for (const [ziel, s] of [[h, -1], [v, 1]]) { const Q = []; for (let k = 0; k < 3; k++) { const p = P[k], q = P[(k + 1) % 3], x = p[2] * s >= 0, y = q[2] * s >= 0; if (x) Q.push(p); if (x !== y) { const t = p[2] / (p[2] - q[2]); Q.push(p.map((w, j) => w + (q[j] - w) * t)); } } for (let k = 1; k < Q.length - 1; k++) ziel.push(...Q[0], ...Q[k], ...Q[k + 1]); } } return [h, v]; };
// Dünner Faden aus drei Flächen: schnell genug, um ihn in jedem Bild neu zu rechnen
const faden = (o, a, b, r) => { for (let k = 0; k < 3; k++) { const p = k / 3 * PI2, q = (k + 1) / 3 * PI2, m = (p + q) / 2, n = [cos(m), 0, sin(m)], A = [a[0] + r * cos(p), a[1], a[2] + r * sin(p)], C = [a[0] + r * cos(q), a[1], a[2] + r * sin(q)], D = [b[0] + r * cos(p), b[1], b[2] + r * sin(p)], E = [b[0] + r * cos(q), b[1], b[2] + r * sin(q)]; for (const x of [A, C, E, A, E, D]) o.push(x[0], x[1], x[2], n[0], n[1], n[2], 0, 0); } };
// Werte aus einer Tabelle [[x, y], …] dazwischen gerade verbinden
const tab = (P, x) => { if (x <= P[0][0]) return P[0][1]; for (let i = 0; i < P.length - 1; i++) if (x <= P[i + 1][0]) return P[i][1] + (P[i + 1][1] - P[i][1]) * (x - P[i][0]) / (P[i + 1][0] - P[i][0]); return P[P.length - 1][1]; };
// Umriss liegend ausziehen: Punkte [x, -z], von Höhe y0 bis y1
const flach = (P, y0, y1, loch = [], fase = .1) => setze(F.zug(P, y0, y1, {loch, fase}), M.dx(-PI / 2));
window.LandForm = {PI2, WEG, schritt, greif, vorn, komma, tsd, ST, kopf, rumpf, schaedel, leute, ell, schweif, teilung, tor, viereck, band, haut, halbe, faden, tab, flach};
})();
