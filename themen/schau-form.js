// Wissen · Schau: Stoffe und Bauteile für alle 3D-Modelle (baut auf motoren-bild.js auf). x nach rechts, y nach oben, z zum Betrachter.
(function () {
'use strict';
const F = window.MotorForm, {M, PI, eins, kreuz, len, kreis, bogen, zug, dreh, walze, rohr, setze, samt, zahnrad} = F, sin = Math.sin, cos = Math.cos, G = PI / 180;
const mix = (a, b, t) => a + (b - a) * t, mixv = (a, b, t) => a.map((x, i) => mix(x, b[i], t)), klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), glatt = (a, b, x) => { const t = klemm((x - a) / (b - a)); return t * t * (3 - 2 * t); }, rest = (a, n) => ((a % n) + n) % n, zufall = s => () => (s = s * 16807 % 2147483647) / 2147483647;
// f Farbe, me Metall, ra Rauheit, mus Muster (6 Holz, 7 Stein, 8 Wasser, 10 Schrift, 11 Glas), al Deckkraft
const STOFF = {
  holz: {f: [.40, .22, .095], me: 0, ra: .55, mus: 6}, eiche: {f: [.52, .33, .16], me: 0, ra: .5, mus: 6}, dunkelholz: {f: [.20, .095, .045], me: 0, ra: .42, mus: 6}, mahagoni: {f: [.30, .085, .035], me: 0, ra: .22, mus: 6},
  stein: {f: [.40, .37, .33], me: 0, ra: .85, mus: 7}, ziegel: {f: [.42, .15, .085], me: 0, ra: .85, mus: 7}, erde: {f: [.12, .075, .04], me: 0, ra: .95, mus: 2}, gras: {f: [.09, .19, .05], me: 0, ra: .95, mus: 2}, sand: {f: [.55, .43, .27], me: 0, ra: .95, mus: 2},
  guss: {f: [.20, .21, .23], me: .85, ra: .52, mus: 2}, eisen: {f: [.32, .33, .35], me: .95, ra: .40}, stahl: {f: [.55, .56, .58], me: 1, ra: .26}, blank: {f: [.78, .79, .81], me: 1, ra: .13}, chrom: {f: [.88, .89, .91], me: 1, ra: .06}, alu: {f: [.72, .74, .77], me: 1, ra: .32}, blech: {f: [.52, .54, .57], me: .95, ra: .42, mus: 1}, zink: {f: [.50, .54, .60], me: .9, ra: .46, mus: 2},
  messing: {f: [.88, .62, .24], me: 1, ra: .24}, gold: {f: [1, .74, .30], me: 1, ra: .16}, kupfer: {f: [.90, .42, .20], me: 1, ra: .26}, bronze: {f: [.62, .38, .18], me: 1, ra: .34}, spule: {f: [.88, .40, .17], me: 1, ra: .30, mus: 5}, blei: {f: [.34, .36, .40], me: .9, ra: .50},
  schwarz: {f: [.018, .019, .023], me: .1, ra: .30}, matt: {f: [.030, .032, .038], me: 0, ra: .62}, gummi: {f: [.022, .022, .025], me: 0, ra: .66}, weiss: {f: [.80, .80, .78], me: 0, ra: .34}, keramik: {f: [.90, .90, .87], me: 0, ra: .10}, grau: {f: [.28, .30, .33], me: 0, ra: .45}, papier: {f: [.82, .78, .68], me: 0, ra: .9}, schrift: {f: [.82, .78, .68], me: 0, ra: .9, mus: 10}, leder: {f: [.16, .070, .035], me: 0, ra: .55, mus: 2}, filz: {f: [.10, .22, .16], me: 0, ra: .98, mus: 2}, tuch: {f: [.55, .50, .40], me: 0, ra: .95, mus: 2}, seil: {f: [.50, .38, .22], me: 0, ra: .9, mus: 3},
  rot: {f: [.62, .045, .03], me: 0, ra: .32}, blau: {f: [.03, .15, .50], me: 0, ra: .32}, gruen: {f: [.03, .32, .14], me: 0, ra: .36}, gelb: {f: [.85, .52, .03], me: 0, ra: .34}, orange: {f: [.80, .22, .02], me: 0, ra: .36}, tuerkis: {f: [.03, .42, .50], me: 0, ra: .32}, haut: {f: [.70, .42, .30], me: 0, ra: .55}, tinte: {f: [.012, .013, .020], me: 0, ra: .12},
  glas: {f: [.50, .62, .70], me: 0, ra: .04, mus: 11, glas: true, al: .05}, wasser: {f: [.045, .30, .44], me: 0, ra: .08, mus: 8, glas: true, al: .72}, klar: {f: [.10, .42, .58], me: 0, ra: .08, mus: 8, glas: true, al: .42}, licht: {f: [0, 0, 0], me: 0, ra: 1, glas: true}, glut: {f: [.02, .02, .02], me: 0, ra: 1}
};
function bau(B) {
  const T = [], nach = {};
  function teil(name, o, stoff, x = {}) { const s = typeof stoff === 'string' ? STOFF[stoff] : stoff, t = Object.assign({name, m: Array.isArray(o) ? B.netz(o) : o, stoff: s, L: M.ein(), M: M.ein(), ex: [0, 0, 0], ax: 0, hell: 1}, x); if (s.glas) { t.glas = true; if (t.al == null) t.al = s.al == null ? 1 : s.al; } if (s.mus === 6 && t.lauf == null) t.lauf = t.ax; T.push(t); (nach[name] = nach[name] || []).push(t); return t; }
  return {T, nach, teil, netz: o => B.netz(o)};
}
// Quader, Stange und Balken zwischen zwei Punkten
const kasten = (x0, x1, y0, y1, z0, z1, f = 1) => zug([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0, z1, {fase: f});
const zu = (a, b) => { const d = eins([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = Math.abs(d[1]) < .95 ? [0, 1, 0] : [0, 0, 1], x = eins(kreuz(u, d)), y = kreuz(d, x); return [...x, 0, ...y, 0, ...d, 0, ...a, 1]; };
const ab = (a, b) => len([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
const stab = (a, b, r, f = .6, n = 20) => setze(walze(r, 0, ab(a, b), Math.min(f, r * .5), n), zu(a, b));
const balken = (a, b, w, h, f = 1) => setze(zug([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], 0, ab(a, b), {fase: f}), zu(a, b));
const kugel = (r, n = 32, y0 = -90, y1 = 90) => dreh(bogen(0, 0, r, y0, y1, 20).map(p => [Math.max(0, p[0]), p[1]]), {n, zu: false});
const feder = (r, h, w, d, n = 8) => rohr(Array.from({length: Math.round(w * 22) + 1}, (_, i, L) => { const t = i / Math.round(w * 22), a = t * w * 2 * PI; return [r * cos(a), h * t, r * sin(a)]; }), d, {n, enden: true});
const ring = (r, d, n = 48, m = 12) => rohr(kreis(r, n).map(p => [p[0], p[1], 0]), d, {zu: true, n: m}); // Ring in der xy-Ebene
const kurve = (P, n = 10) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; o.push([0, 1, 2].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); } } o.push(P[P.length - 1].slice()); return o; }; // weiche Linie durch Punkte
const aufWeg = (W, t) => { const x = klemm(t) * (W.length - 1), i = Math.min(W.length - 2, Math.floor(x)); return W[i].map((v, k) => mix(v, W[i + 1][k], x - i)); };
// gleich lange Schritte auf einem Weg (für gleichmässige Teilchen)
const gleichlang = (W, n = 120) => { const L = [0]; for (let i = 1; i < W.length; i++) L.push(L[i - 1] + ab(W[i - 1].concat(0).slice(0, 3), W[i].concat(0).slice(0, 3))); const g = L[L.length - 1]; let j = 0; return Array.from({length: n + 1}, (_, i) => { const s = g * i / n; while (j < L.length - 2 && L[j + 1] < s) j++; const f = (s - L[j]) / ((L[j + 1] - L[j]) || 1); return W[j].map((v, k) => mix(v, W[j + 1][k], klemm(f))); }); };
// Speichenrad in der xy-Ebene: Kranz, Speichen, Nabe
const speichenrad = (r, {b = 10, k = 12, n = 6, s = 6, nabe = 14, loch = 0, nb = b * 1.5} = {}) => samt(zug(kreis(r, 72), -b / 2, b / 2, {loch: [kreis(r - k, 60)], fase: 1.2}), zug(kreis(nabe, 32), -nb / 2, nb / 2, {loch: loch ? [kreis(loch, 24)] : [], fase: 1}), ...Array.from({length: n}, (_, i) => { const a = i / n * 2 * PI; return stab([cos(a) * (nabe - 2), sin(a) * (nabe - 2), 0], [cos(a) * (r - k + 2), sin(a) * (r - k + 2), 0], s / 2, .3, 12); }));
const zahn = (z, r, b, {kopf = 2.4, fuss = 2.8, loch = [], fase = .5} = {}) => zug(zahnrad(z, r, {kopf, fuss}), -b / 2, b / 2, {loch, fase});
const loecher = (r, R, n) => Array.from({length: n}, (_, i) => kreis(r, 20, R * cos(i / n * 2 * PI), R * sin(i / n * 2 * PI)));
// Teilchen für Funken, Strom, Dampf: [x, y, z, Grösse, r, g, b, Kraft]
const punkt = (L, p, g, f, k = 1) => { if (k > .01) L.push(p[0], p[1], p[2], g, f[0], f[1], f[2], k); };
// Strompunkte, die einem Weg folgen
const strom = (L, W, n, t, f, g = 9, k = 1) => { for (let i = 0; i < n; i++) punkt(L, aufWeg(W, rest(i / n + t, 1)), g, f, k); };
window.SchauForm = Object.assign({}, F, {G, mix, mixv, klemm, glatt, rest, zufall, STOFF, bau, kasten, zu, ab, stab, balken, kugel, feder, ring, kurve, aufWeg, gleichlang, speichenrad, zahn, loecher, punkt, strom});
window.SchauModelle = window.SchauModelle || {};
})();
