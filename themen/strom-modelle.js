// Wissen · Strom & Energie: Bauhelfer und Modelle Teil 1 (Volta-Säule, Akku, Generator, Trafo). x rechts, y oben, z zum Betrachter.
(function () {
'use strict';
const F = window.SchauForm, {M, PI, G, eins, kreuz, mix, mixv, klemm, glatt, rest, zufall, bau, kasten, stab, balken, kugel, ring, kurve, aufWeg, gleichlang, punkt, kreis, bogen, rund, versetzt, zug, dreh, walze, rohr, setze, samt, STOFF} = F, sin = Math.sin, cos = Math.cos, MO = window.SchauModelle, PI2 = 2 * PI;
const komma = (v, n = 1) => v.toFixed(n).replace('.', ','), WEG = M.ort(0, -9000, 0);
// Farben für die Teilchen: Elektronen blau, Plus und Energie gelb, Wärme rot, Wasser hell
const EL = [.32, .78, 1], PLUS = [1, .72, .22], HEISS = [1, .30, .12], NASS = [.55, .85, 1], GRUEN = [.45, 1, .55], WEISS = [1, 1, 1], VIOLETT = [.75, .52, 1];
const vorn = (B, p, d) => { const a = B.S.auge, q = eins([a[0] - p[0], a[1] - p[1], a[2] - p[2]]); return [p[0] + q[0] * d, p[1] + q[1] * d, p[2] + q[2] * d]; };
// Fläche aus einer Rechenvorschrift fn(u, v) → Ort
function haut(fn, nu, nv, um = 1) {
  const o = [], e = 1e-3, P = [], N = []; for (let i = 0; i <= nu; i++) { P.push([]); N.push([]); for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, u0 = Math.max(0, u - e), u1 = Math.min(1, u + e), v0 = Math.max(0, v - e), v1 = Math.min(1, v + e), a = fn(u0, v), b = fn(u1, v), c = fn(u, v0), d = fn(u, v1), n = eins(kreuz([0, 1, 2].map(k => b[k] - a[k]), [0, 1, 2].map(k => d[k] - c[k]))); P[i].push(fn(u, v)); N[i].push(n.map(x => x * um)); } }
  const w = (i, j) => o.push(...P[i][j], ...N[i][j], i / nu * 60, j / nv * 60); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { w(i, j); w(i + 1, j); w(i + 1, j + 1); w(i, j); w(i + 1, j + 1); w(i, j + 1); } return o;
}
// Elektronen im Draht: laufen sie im Kreis (Gleichstrom) oder zittern sie (Wechselstrom)? v ist die Stelle, um die sich alles verschoben hat
const draht = (L, B, W, n, v, f = EL, g = 8, k = 1, d = 5) => { for (let i = 0; i < n; i++) punkt(L, vorn(B, aufWeg(W, rest(i / n + v, 1)), d), g, f, k); };
// Halbe Drehkörper: hinten immer da, vorne nur, wenn nicht aufgeschnitten
const halb = (teil, name, P, stoff, x = {}, opt = {}) => [teil(name, dreh(P, {n: 40, a0: PI, a1: PI2, ...opt}), stoff, x), teil(name, dreh(P, {n: 40, a0: 0, a1: PI, ...opt}), stoff, {...x, haut: true})];
// Glühlampe oder Leuchtdiode als Zeuge: hell 0–1
function lampe(teil, name, p, r = 13, farbe = [1, .30, .16]) {
  teil(name, samt(setze(dreh([[0, 0], [r * 1.35, 0], [r * 1.35, 5], [r * 1.1, 7], [0, 7]], {n: 36}), M.ort(p[0], p[1], p[2])), stab([p[0] - r * .5, p[1] - 16, p[2]], [p[0] - r * .5, p[1] + 2, p[2]], 1.4, .2, 8), stab([p[0] + r * .5, p[1] - 16, p[2]], [p[0] + r * .5, p[1] + 2, p[2]], 1.4, .2, 8)), 'grau');
  const k = teil(name, setze(dreh([[0, 7], [r, 7], [r, 12 + r * .6], ...bogen(0, 12 + r * .6, r, 0, 90, 12).map(q => [Math.max(0, q[0]), q[1]])], {n: 36}), M.ort(...p)), {f: farbe.map(v => v * .30), me: 0, ra: .12}, {});
  return (L, h) => { k.glut = farbe.map(v => v * v * 1.5 * h); if (h > .02) { punkt(L, [p[0], p[1] + 14, p[2]], r * 9 * (.5 + .5 * h), farbe, .50 * h); punkt(L, [p[0], p[1] + 14, p[2]], r * 4, farbe.map(v => Math.min(1, v + .4)), .55 * h); } };
}
// Greift jemand zum Regler, bleibt das Modell in Ruhe, bis wieder ein Schritt angetippt wird
const schritt = (api, Z, s, ruhe) => { const h = api.V && api.V.halt; if (Z.hand && h && h !== Z.h0) Z.hand = false; return Z.hand ? ruhe : Math.floor(s) % 4; }, greif = (api, Z) => { Z.hand = true; Z.h0 = api.V ? api.V.halt : null; };
window.StromForm = {schritt, greif, komma, WEG, EL, PLUS, HEISS, NASS, GRUEN, WEISS, VIOLETT, vorn, haut, draht, halb, lampe, PI2};

// =====================================================================  Volta-Säule
MO.volta = B => {
  const {T, nach, teil} = bau(B), S = {funken: []}, Z = {n: 8}, NP = 12, X = -78, U = -122, H = 15.4, ZINK = {f: [.42, .47, .54], me: .9, ra: .42, mus: 2}, KUPFER = {f: [.90, .42, .20], me: 1, ra: .24}, FILZ = {f: [.60, .50, .30], me: 0, ra: .95, mus: 2};
  teil('gestell', setze(dreh([[0, -150], [84, -150], [88, -146], [88, -136], [82, -128], [62, -126], [0, -126]], {n: 72}), M.ort(X, 0, 0)), 'mahagoni'); const deck = teil('gestell', setze(dreh([[0, 0], [58, 0], [62, 3], [60, 10], [40, 15], [12, 18], [0, 18]], {n: 60}), M.ein()), 'mahagoni');
  for (let i = 0; i < 3; i++) { const a = i / 3 * PI2 + .52; teil('stab', stab([X + cos(a) * 53, -128, sin(a) * 53], [X + cos(a) * 53, 118, sin(a) * 53], 3.6, .8, 18), {f: [.42, .62, .70], me: 0, ra: .06}); }
  const PA = Array.from({length: NP}, (_, i) => { const y = U + i * H, e = (i - 4) * 9; return {y, t: [teil('zink', dreh([[0, 0], [43, 0], [44, 1], [44, 3.6], [43, 4.600], [0, 4.600]], {n: 56}), ZINK, {ex: [0, e - 3, 0]}), teil('filz', dreh([[0, 4.7], [41, 4.7], [42, 6], [42, 9], [41, 10.200], [0, 10.200]], {n: 56}), FILZ, {ex: [0, e, 0]}), teil('kupfer', dreh([[0, 10.300], [43, 10.300], [44, 11.300], [44, 13.900], [43, 14.900], [0, 14.900]], {n: 56}), KUPFER, {ex: [0, e + 3, 0]})]}; });
  const LP = [112, -116, 40], licht = lampe(teil, 'lampe', LP, 15), D1 = gleichlang(kurve([[X + 40, U + 2, 14], [X + 70, U - 2, 30], [0, -138, 50], [60, -146, 52], [LP[0] - 7.5, -134, 42], [LP[0] - 7.5, -128, 40]], 10), 90); teil('draht', rohr(D1, 1.7, {n: 10}), 'kupfer');
  // Oberer Draht wandert mit der Höhe der Säule mit
  const oben = h => gleichlang(kurve([[LP[0] + 7.5, -130, 40], [LP[0] + 10, -142, 34], [LP[0] - 34, -138, 14], [44, mix(h, -110, .62), 10], [22, h + 4, 6], [X + 58, h + 36, 2], [X + 16, h + 36, 0], [X, h + 17, 0]], 10), 90), dM = B.netz(rohr(oben(0), 1.7, {n: 10}), true), dT = teil('draht', dM, 'kupfer'); let hAlt = null, W2 = oben(0);
  // Lupe: eine einzige Lage, stark vergrössert
  const LX = 64, LY = 16, BR = 150, ti = 34; teil('lupe', kasten(LX, LX + BR, LY, LY + 26, -ti, ti, 2), ZINK); teil('lupe', kasten(LX, LX + BR, LY + 84, LY + 110, -ti, ti, 2), {f: [.52, .17, .06], me: .55, ra: .36}); teil('lupe', kasten(LX + 1, LX + BR - 1, LY + 26.5, LY + 83.5, -ti + 1, ti - 1, 2), {f: [.30, .52, .56], me: 0, ra: .3, glas: true, al: .30}); const IO = Array.from({length: 9}, () => teil('ion', kugel(6.2, 20), {f: [.50, .56, .66], me: .6, ra: .3})), RW = gleichlang(kurve([[LX + 4, LY + 13, ti - 4], [LX - 16, LY + 14, ti], [LX - 24, LY + 54, ti], [LX - 16, LY + 96, ti], [LX + 4, LY + 97, ti - 4]], 10), 50); teil('lupe', rohr(RW, 2.2, {n: 10}), 'kupfer');
  const R = zufall(5), IR = IO.map(() => [R(), R(), R()]), BL = Array.from({length: 16}, () => [R(), R(), R()]); let la = 0;
  function stell(s, t, o) {
    const k = schritt(api, Z, s, 2), u = s - Math.floor(s), L = S.funken; L.length = 0; const n = k === 3 ? Math.round(mix(2, NP, glatt(.05, .9, u))) : Z.n, p = k === 0 ? u * 1.12 * (n + 1) : 99; let voll = 0;
    PA.forEach((q, i) => { q.t.forEach((x, j) => { const f = o.probe ? 1 : glatt(0, 1, klemm(p - i - j * .28, 0, 1)); if (j === 2 && f >= 1 && i < n) voll = i + 1; x.L = i < n && f > 0 ? M.ort(X, q.y + (1 - f) * 120, 0) : WEG; }); });
    const h = U + n * H; deck.L = M.ort(X, h + (k === 0 && !o.probe && voll < n ? 60 : 0), 0); if (hAlt == null || Math.abs(hAlt - h) > .5) { W2 = oben(h); B.erneuern(dM, new Float32Array(rohr(W2, 1.7, {n: 10}))); hAlt = h; } const zu2 = o.probe || k > 0 || voll >= n; dT.L = zu2 ? M.ein() : WEG;
    const volt = n * .8, an = zu2 ? glatt(1.5, 7.5, volt) : 0; la += (an - la) * Math.min(1, (o.dt || .02) * 8); licht(L, la);
    if (!o.probe && la > .02) { const v = t * (.05 + .10 * la); draht(L, B, D1, 16, v, EL, 8, .5 + .5 * la); draht(L, B, W2, 24, v, EL, 8, .5 + .5 * la); }
    const lk = k === 1 ? 1 : .6; IO.forEach((x, i) => { const v = rest(i / IO.length + t * .11, 1), [a, b, c] = IR[i]; x.L = M.kette(M.ort(LX + 14 + a * (BR - 28) + 5 * sin(t + i), LY + 24 + v * 46, (b - .5) * 50), M.mass(...[1, 1, 1].map(() => .35 + .65 * glatt(0, .15, v) * (1 - glatt(.82, 1, v))))); });
    if (!o.probe) { draht(L, B, RW, 9, t * .28, EL, 9, lk); for (let i = 0; i < 12; i++) punkt(L, [LX + 10 + rest(i * .618, 1) * (BR - 20) - 8 * rest(t * .5 + i * .37, 1), LY + 14 + 7 * sin(i * 3.1), ti + 3], 8, EL, lk * .9); for (const [a, b, c] of BL) { const v = rest(a + t * .22, 1); punkt(L, [LX + 10 + b * (BR - 20), LY + 82 - 7 * sin(v * PI), (c - .5) * 50 + 8], 5 + 6 * v, [.8, .95, 1], lk * .55 * (1 - v)); } }
    return S;
  }
  const api = {V: null, ton: null};
  return {T, nach, stell, api, N: 4, dauer: [5, 6, 5, 6], z: Z, orte: {zink: () => [X - 38, PA[2].y + 2.4, 22], filz: () => [X - 38, PA[4].y + 7.5, 22], kupfer: () => [X - 38, PA[6].y + 12.6, 22], stab: () => [X + cos(.52) * 53, 104, sin(.52) * 53], draht: () => aufWeg(D1, .45), lampe: () => [LP[0], LP[1] + 24, LP[2]], ion: () => [LX + BR * .55, LY + 52, ti], lupz: () => [LX + BR - 16, LY + 13, ti], lupk: () => [LX + BR - 16, LY + 97, ti]},
    weg() { Z.hand = false; }, tu(k, v) { greif(api, Z); if (k === 'n') { Z.n = +v; if (api.ton) api.ton.klack(.08); } }, satz: () => { const v = Z.n * .8; return `<b>${Z.n} Lagen</b> geben rund ${komma(v)} Volt. ${v < 1.8 ? 'Das reicht für die Leuchtdiode noch nicht.' : v < 5 ? 'Die Leuchtdiode glimmt.' : 'Die Leuchtdiode leuchtet hell.'}`; },
    mitte: [24, -14, 0], groesse: [390, 280, 190], radius: 260, boden: -150, blick: [.24, .16], zerlegt: {g: [390, 380, 190], m: [20, 0, 0]}, ton: [.05, .06, .10], werte: () => [['Lagen', String(Z.n)], ['Spannung', 'rund ' + komma(Z.n * .8) + ' Volt']]};
};

// =====================================================================  Akku: links die ganze Zelle, rechts das Innere stark vergrössert
MO.akku = B => {
  const {T, nach, teil} = bau(B), S = {funken: []}, Z = {q: .5, art: 'aus'}, GRA = {f: [.045, .050, .060], me: .3, ra: .42}, OXI = {f: [.30, .07, .22], me: 0, ra: .5, mus: 2}, x0 = 50, NG = 6, DY = 27, Y0 = -80, zt = 46;
  // Ganze Zelle, innen aufgewickelt
  const CX = -218, C0 = M.ort(CX, -20, 0), hu = [[0, -84], [38, -84], [40, -82], [40, 78], [38, 80], [38, 72], [38, -80], [0, -80]]; halb(teil, 'becher', hu.slice(1, 7).concat([[37.900, -83.900]]), {f: [.05, .30, .42], me: .2, ra: .35}, {L: C0}); teil('becher', setze(dreh([[0, -84], [38, -84], [38, -81], [0, -81]], {n: 48}), C0), 'stahl');
  teil('kopf', setze(dreh([[0, 74], [35, 74], [36, 78], [30, 82], [15, 83], [14, 90], [12, 92], [0, 92]], {n: 48}), C0), 'stahl', {ex: [0, 70, 0]}); for (let i = 0; i < 9; i++) { const r = 36 - i * 3.6; halb(teil, 'wickel', [[r - 3.4, -78], [r, -78], [r, 68 - i % 2 * 3], [r - 3.4, 68 - i % 2 * 3]], i % 2 ? KU() : [GRA, OXI][i / 2 % 2 | 0], {L: C0}); } function KU() { return {f: [.80, .80, .76], me: 0, ra: .7}; } teil('wickel', setze(walze(3.6, -78, 70, .6, 20), M.mal(C0, M.dx(-PI / 2))), 'stahl');
  // Vergrösserung
  teil('kupfer', kasten(x0 - 172, x0 - 164, Y0 - 16, Y0 + DY * NG + 10, -zt, zt, 1.2), 'kupfer', {ex: [-46, 0, 0]}); teil('alu', kasten(x0 + 164, x0 + 172, Y0 - 16, Y0 + DY * NG + 10, -zt, zt, 1.2), 'alu', {ex: [46, 0, 0]});
  for (let i = 0; i <= NG; i++) { const y = Y0 - 6 + i * DY; teil('graphit', zug(rund([[x0 - 164, y - 2], [x0 - 26, y - 2], [x0 - 26, y + 2], [x0 - 164, y + 2]], 1.2, 2), -zt, zt, {fase: .6}), GRA, {ex: [-30, 0, 0]}); teil('oxid', samt(...Array.from({length: 7}, (_, j) => kasten(x0 + 27 + j * 19.6, x0 + 45.6 + j * 19.6, y - 4, y + 4, -zt, zt, 2.2))), OXI, {ex: [30, 0, 0]}); }
  const LO = []; for (let i = 0; i < 13; i++) for (let j = 0; j < 6; j++) LO.push(kreis(2.6, 12, -38 + j * 15.2 + (i % 2) * 5, Y0 - 6 + i * 13.4)); teil('trenner', setze(zug([[-zt - 4, Y0 - 18], [zt + 4, Y0 - 18], [zt + 4, Y0 + DY * NG + 12], [-zt - 4, Y0 + DY * NG + 12]], -2, 2, {loch: LO, fase: .4}), M.kette(M.ort(x0, 0, 0), M.dy(PI / 2))), {f: [.78, .80, .78], me: 0, ra: .6});
  teil('saft', kasten(x0 - 163, x0 + 163, Y0 - 14, Y0 + DY * NG + 8, -zt + 1, zt - 1, 1), {f: [.16, .42, .50], me: 0, ra: .1, glas: true, al: .10});
  const OB = Y0 + DY * NG + 10, LP = [x0, OB + 52, 0], licht = lampe(teil, 'lampe', LP, 14, [1, .86, .46]), W = gleichlang(kurve([[x0 - 168, OB, 0], [x0 - 168, OB + 24, 0], [x0 - 140, OB + 38, 0], [x0 - 60, OB + 34, 0], [x0 - 7, OB + 37, 0], [x0 - 7, OB + 46, 0], [x0 + 7, OB + 46, 0], [x0 + 7, OB + 37, 0], [x0 + 60, OB + 34, 0], [x0 + 140, OB + 38, 0], [x0 + 168, OB + 24, 0], [x0 + 168, OB, 0]], 8), 140); teil('draht', rohr(W, 2.2, {n: 10}), 'kupfer');
  const IO = []; for (let j = 0; j < 5; j++) for (let i = 0; i < NG; i++) IO.push({t: teil('ion', kugel(6.6, 18), {f: [.55, .30, .02], me: 0, ra: .25}, {glut: [.34, .16, .01]}), i, j, z: [-26, 18, -8, 28, 4][(i + j * 2) % 5]});
  let q = .5, ph = 0, li = 0, alt = null, tempo = 0;
  function stell(s, t, o) {
    const k = Math.floor(s) % 4, u = s - Math.floor(s), L = S.funken, dt = o.dt || 0; L.length = 0; let soll = k === 0 ? glatt(.04, .92, u) : k === 1 ? 1 : k === 2 ? 1 - glatt(.04, .92, u) : u < .5 ? glatt(.02, .40, u) : 1 - glatt(.54, .96, u);
    if (Z.art === 'regler') soll = Z.q; if (o.probe) q = soll; const vor = q; q += (soll - q) * Math.min(1, dt * 6 + (o.probe ? 1 : 0)); const v = dt ? (q - vor) / dt : 0; tempo += (v - tempo) * Math.min(1, dt * 8); ph += (q - vor) * 1.6;
    const N = IO.length; IO.forEach((e, i) => { const r = i / N, p = klemm((q * 1.12 - .06 - r) * 9 + .5), f = glatt(0, 1, p), y = Y0 - 6 + (e.i + .5) * DY, xa = x0 + 150 - e.j * 24, xb = x0 - 48 - e.j * 24; e.t.L = M.ort(mix(xa, xb, f), y + 5 * sin(f * PI) + .8 * sin(t * 2 + i), e.z + 6 * sin(f * PI)); });
    const laden = tempo > .012, leer = tempo < -.012, kraft = klemm(Math.abs(tempo) * 5); li += ((leer ? kraft : 0) - li) * Math.min(1, dt * 7); licht(L, li);
    if (!o.probe) { const v2 = -ph * 1.4; draht(L, B, W, 40, v2, EL, 8, .28 + .72 * kraft); if (laden) for (let i = 0; i < 10; i++) punkt(L, [LP[0] + (rest(i * .618, 1) - .5) * 40, LP[1] + 8 + 34 * rest(i * .37 + t * .8, 1), (rest(i * .43, 1) - .5) * 26], 8, GRUEN, kraft * .8 * (1 - rest(i * .37 + t * .8, 1))); }
    S.la = laden ? 1 : leer ? -1 : 0; return S;
  }
  const api = {V: null, ton: null};
  return {T, nach, stell, api, N: 4, dauer: [6, 3.6, 6, 7], z: Z, orte: {becher: () => [CX - 34, 20, 20], kopf: () => [CX, 72, 6], wickel: () => [CX + 8, -40, 30], graphit: () => [x0 - 130, Y0 - 6 + 2 * DY, zt], oxid: () => [x0 + 140, Y0 - 6 + 2 * DY, zt], trenner: () => [x0, Y0 + 20, zt], ion: () => [x0 - 48, Y0 - 6 + 4.5 * DY, 20], kupfer: () => [x0 - 168, Y0 + 40, zt], alu: () => [x0 + 168, Y0 + 40, zt], lampe: () => [LP[0], LP[1] + 22, 0], draht: () => aufWeg(W, .2)},
    weg() { Z.art = 'aus'; }, tu(k, v) { if (k === 'q') { Z.art = 'regler'; Z.q = +v; } else if (k === 'frei') Z.art = 'aus'; }, satz: () => `<b>${Math.round(klemm(q) * 100)} % geladen.</b> ${S.la > 0 ? 'Die Lithium-Ionen wandern nach links ins Graphit.' : S.la < 0 ? 'Die Ionen wandern zurück, und die Lampe leuchtet.' : q > .97 ? 'Alle Ionen stecken im Graphit.' : q < .03 ? 'Alle Ionen sind wieder rechts.' : 'Ohne Draht aussen herum bleiben die Ionen, wo sie sind.'}`,
    mitte: [-4, 10, 0], groesse: [500, 270, 130], radius: 300, boden: -106, blick: [.20, .15], schnitt: 'offen', innen: {g: [500, 270, 130], m: [-4, 10, 0]}, zerlegt: {g: [590, 330, 130], m: [4, 30, 0]}, ton: [.05, .07, .09], werte: () => [['Ladung', Math.round(klemm(q) * 100) + ' %'], ['Gerade', S.la > 0 ? 'wird geladen' : S.la < 0 ? 'gibt Strom ab' : 'ruht']]};
};

// =====================================================================  Generator: ein Magnet dreht sich zwischen drei Spulen
const PHF = [[1, .62, .18], [.30, .85, 1], [1, .42, .72]];
MO.generator = B => {
  const {T, nach, teil} = bau(B), S = {funken: []}, Z = {u: 3000}, CX = -96, C = M.ort(CX, 0, 0), EISEN = {f: [.26, .27, .30], me: .8, ra: .45, mus: 1};
  // Ständer: Eisenring mit sechs Zähnen, darum drei Paar Spulen
  const ZA = []; for (let i = 0; i < 6; i++) { const a = i / 6 * PI2 + PI / 6; for (const [r, w] of [[126, -.155], [92, -.20], [86, -.34], [80, -.34], [80, .34], [86, .34], [92, .20], [126, .155]]) ZA.push([r, a + w]); } const IN = ZA.map(([r, a]) => [r * cos(a), r * sin(a)]);
  for (let i = 0; i < 5; i++) teil('eisen', setze(zug(kreis(146, 96), -34 + i * 14, -22 + i * 14, {loch: [IN], fase: .5}), C), EISEN, {ex: [0, 0, 0]});
  const SP = []; for (let i = 0; i < 6; i++) { const a = i / 6 * PI2 + PI / 6, f = PHF[i % 3], P = []; for (let w = 0; w < 5; w++) for (let j = 0; j < 28; j++) { const b = j / 28 * PI2, q = w * 6.2 + j / 28 * 6.2, rr = Math.max(Math.abs(cos(b)), Math.abs(sin(b))) ** .55, y = cos(b) / rr * 21, z = sin(b) / rr * 45; P.push([95 + q, y, z]); } SP.push(teil('spule', setze(rohr(P, 2.9, {n: 9, enden: true}), M.mal(C, M.dz(a))), {f: [f[0] * .62, f[1] * .42, f[2] * .40], me: .7, ra: .30}, {a, i})); }
  // Läufer: Stabmagnet mit Polschuhen auf der Welle
  const pol = q => { const W = []; for (let i = 0; i <= 14; i++) { const a = mix(-.62, .62, i / 14); W.push([76 * cos(a), 76 * sin(a)]); } W.push([44, 24], [0, 24], [0, -24], [44, -24]); return setze(zug(q > 0 ? W : W.map(([x, y]) => [-x, -y]), -30, 30, {fase: 2}), M.ein()); }, MR = {f: [.52, .045, .04], me: .1, ra: .34}, MB = {f: [.04, .15, .48], me: .1, ra: .34}, LA = [teil('nord', pol(1), MR), teil('sued', pol(-1), MB), teil('welle', walze(11, -96, 96, 2, 36), 'stahl'), teil('welle', samt(walze(24, 74, 88, 2, 40), setze(kasten(-4, 4, 0, 62, 78, 86, 1.5), M.dz(.3)), setze(walze(6, 84, 122, 1.5, 20), M.mal(M.dz(.3), M.ort(0, 58, 0)))), 'messing')];
  teil('gehaeuse', setze(zug([[-104, -164], [104, -164], [104, -150], [70, -134], [-70, -134], [-104, -150]], -52, 52, {fase: 3}), C), 'guss'); for (const [a0, h] of [[PI, false], [0, true]]) teil('gehaeuse', setze(dreh([[147, -40], [154, -40], [154, 40], [147, 40]], {achse: 'z', n: 40, a0, a1: a0 + PI}), C), {f: [.03, .22, .30], me: .3, ra: .4}, {haut: h});
  // Drei Leuchtdioden und darunter die drei Wellen
  const LX = [112, 152, 192], LI = LX.map((x, i) => lampe(teil, 'lampe', [x, 66, 10], 12, PHF[i])); teil('brett', kasten(88, 216, 40, 52, -14, 34, 3), 'dunkelholz'); teil('brett', kasten(78, 226, -98, 28, -8, -2, 3), {f: [.012, .020, .030], me: 0, ra: .25});
  const KA = LX.map((x, i) => { const p = SP[i].a, e = [CX + 128 * cos(p), 128 * sin(p), 44]; const W = gleichlang(kurve([[CX + 126 * cos(p), 126 * sin(p), 40], [CX + 156 * cos(p + .12) * (i === 1 ? .7 : 1), Math.min(150, 160 * sin(p + .12)), 60 - i * 6], [i === 2 ? -40 : 40, 134 - i * 12, 46 - i * 6], [x - 26, 124 - i * 14, 26], [x - 6, 60, 12], [x - 6, 52, 10]], 8), 90); teil('draht', rohr(W, 1.8, {n: 8}), {f: PHF[i].map(v => v * .35), me: 0, ra: .4}); return W; });
  let ph = 0; const spur = new Float32Array(360); let sp = 0, sz = 0;
  function stell(s, t, o) {
    const k = schritt(api, Z, s, 3), u = s - Math.floor(s), L = S.funken, dt = o.dt || 0; L.length = 0; const dre = k === 0 ? mix(.25, 1, glatt(.05, .8, u)) : 1, w = Z.u / 3000 * 3.4 * dre; ph += dt * w; const R = M.mal(C, M.dz(ph)); for (const x of LA) x.L = R;
    const kraft = Math.min(1.25, Z.u / 3000 * dre), U3 = SP.slice(0, 3).map(x => sin(ph - x.a) * kraft); SP.forEach((x, i) => { const v = Math.abs(U3[i % 3]); x.glut = PHF[i % 3].map(c => c * c * .55 * v * v); }); LI.forEach((f, i) => f(L, o.probe ? 0 : klemm(Math.abs(U3[i])) ** 1.4));
    sz += dt; while (sz > 1 / 60) { sz -= 1 / 60; sp = (sp + 1) % 360; spur[sp] = ph; } if (!o.probe) {
      const nur = k === 0 || k === 1 ? 1 : 3; for (let i = 0; i < 3; i++) { const h = i < nur ? 1 : .22; for (let j = 0; j < 90; j++) { const a = spur[(sp - j * 2 + 720) % 360], v = sin(a - SP[i].a) * kraft; punkt(L, [220 - j * 1.55, -35 + v * 40, 2], j ? 5 : 13, PHF[i], h * (j ? .85 : 1)); } draht(L, B, KA[i], 16, .035 * sin(ph - SP[i].a - PI / 2) * 1.5, EL, 7, h * (.25 + .75 * Math.abs(U3[i]))); }
      // Magnetfeld: vom roten Pol durch das Eisen zum blauen
      if (k < 2) for (const q of [-1, 1]) for (let j = 0; j < 34; j++) { const v = rest(j / 34 + t * .16, 1), a = q * PI * v, r = v < .1 ? mix(70, 134, v / .1) : v > .9 ? mix(134, 70, (v - .9) / .1) : 134; punkt(L, [CX + r * cos(ph + a), r * sin(ph + a), 40], 7, VIOLETT, .75); } }
    return S;
  }
  const api = {V: null, ton: null};
  return {T, nach, stell, api, N: 4, dauer: [6, 5, 6, 5], z: Z, orte: {nord: () => [CX + 50 * cos(ph), 50 * sin(ph), 30], sued: () => [CX - 50 * cos(ph), -50 * sin(ph), 30], welle: () => [CX, 0, 92], eisen: () => [CX - 134, 26, 36], spule: () => [CX + 108 * cos(SP[2].a), 108 * sin(SP[2].a), 46], spule2: () => [CX - 94, -54, 46], lampe: () => [LX[2], 90, 10], kurve: () => [214, -78, 0], draht: () => aufWeg(KA[1], .62), gehaeuse: () => [CX + 80, -156, 52]},
    weg() { Z.hand = false; }, tu(k, v) { greif(api, Z); if (k === 'u') Z.u = +v; }, satz: () => `<b>${String(Z.u).replace(/(\d)(\d{3})$/, '$1 $2')} Umdrehungen</b> pro Minute sind ${komma(Z.u / 60, Z.u % 60 ? 1 : 0)} Schwingungen pro Sekunde. ${Z.u === 3000 ? 'Genau so läuft das Stromnetz.' : Z.u < 3000 ? 'Für das Stromnetz ist das zu langsam.' : 'Für das Stromnetz ist das zu schnell.'}`,
    mitte: [-12, -8, 0], groesse: [490, 326, 190], radius: 300, boden: -164, blick: [.30, .14], schnitt: null, ton: [.05, .05, .11], werte: () => [['Drehzahl', String(Z.u).replace(/(\d)(\d{3})$/, '$1 $2')], ['Frequenz', komma(Z.u / 60, Z.u % 60 ? 1 : 0) + ' Hz']]};
};

// =====================================================================  Transformator
MO.trafo = B => {
  const {T, nach, teil} = bau(B), S = {funken: []}, Z = {n: 4}, NP = 16, EISEN = {f: [.24, .25, .28], me: .8, ra: .42, mus: 1}, A = 106, Hh = 104, w = 21;
  for (let i = 0; i < 9; i++) teil('kern', zug([[-A - w, -Hh - w], [A + w, -Hh - w], [A + w, Hh + w], [-A - w, Hh + w]], -27 + i * 6.1, -21.6 + i * 6.1, {loch: [[[-A + w, -Hh + w], [A - w, -Hh + w], [A - w, Hh - w], [-A + w, Hh - w]]], fase: .4}), EISEN, {ex: [0, 0, (i - 4) * 11]});
  for (const x of [-A, A]) teil('koerper', setze(samt(dreh([[42, -76], [60, -76], [60, -71], [42, -71]], {n: 48}), dreh([[42, 71], [60, 71], [60, 76], [42, 76]], {n: 48}), dreh([[39, -76], [42, -76], [42, 76], [39, 76]], {n: 48})), M.ort(x, 0, 0)), {f: [.55, .50, .40], me: 0, ra: .7}, {ex: [x * .9, 0, 0]});
  const spule = (x, n, d, seite) => { const W = [], q = n * 40, h = Math.min(130, n * d * 2.25); W.push([x + seite * 96, h / 2, 34], [x + seite * 62, h / 2, 40]); for (let i = 0; i <= 640; i++) { const v = i / 640, a = PI / 2 - seite * 0 + v * n * PI2; W.push([x + 46.5 * cos(a), mix(h / 2, -h / 2, v), 46.5 * sin(a)]); } W.push([x + seite * 62, -h / 2, 40], [x + seite * 96, -h / 2, 34]); return W; }, KP = {f: [.90, .42, .18], me: 1, ra: .26}, KS = {f: [.86, .60, .20], me: 1, ra: .24};
  const W1 = spule(-A, NP, 3.2, -1); teil('eins', rohr(W1, 3.2, {n: 9, enden: true}), KP, {ex: [-96, 0, 0]}); const dick = n => klemm(18 / n, 2, 4.6), roh2 = n => new Float32Array(rohr(spule(A, n, dick(n), 1), dick(n), {n: 9, enden: true})); let W2 = spule(A, Z.n, dick(Z.n), 1); const m2 = B.netz(roh2(Z.n), true); teil('zwei', m2, KS, {ex: [96, 0, 0]});
  teil('klemme', samt(...[-1, 1].flatMap(x => [kasten(x * (A + 96) - 11, x * (A + 96) + 11, -96, 96, 24, 32, 2)])), {f: [.05, .06, .07], me: 0, ra: .4}, {ex: [0, 0, 0]}); teil('fuss', samt(kasten(-150, -70, -140, -126, -46, 46, 3), kasten(70, 150, -140, -126, -46, 46, 3)), 'guss');
  const LP = [A + 96, 104, 28], licht = lampe(teil, 'lampe', LP, 17, [1, .86, .46]), KE = gleichlang(rund([[-A, -Hh], [A, -Hh], [A, Hh], [-A, Hh]], 26, 8).concat([[-A, -Hh + 26]]).map(p => [p[0], p[1], 34]), 200);
  let ph = 0, nAlt = Z.n, hell = 0; const vis = n => n / NP * 230;
  function stell(s, t, o) {
    const k = schritt(api, Z, s, 2), u = s - Math.floor(s), L = S.funken, dt = o.dt || 0; L.length = 0; const n = k === 3 ? Math.round(mix(2, 32, glatt(.08, .9, u))) : Z.n; S.n = n; if (n !== nAlt) { nAlt = n; W2 = spule(A, n, dick(n), 1); B.erneuern(m2, roh2(n)); }
    ph += dt * 3.2; const i1 = sin(ph), fl = -cos(ph), z1 = k === 0 ? 1 : .8, z2 = k === 0 ? glatt(.4, .9, u) : 1; hell += (klemm(vis(n) / 230, .12, 1.3) * z2 - hell) * Math.min(1, dt * 5); licht(L, o.probe ? 0 : klemm(hell * (.72 + .28 * Math.abs(i1))));
    if (!o.probe) { const st2 = klemm(NP / n, .3, 3); const ga = klemm(1 - 4 * (o.ex || 0)); draht(L, B, W1, 130, .010 * fl, EL, 8, ga * z1 * (.35 + .65 * Math.abs(i1)), 6); draht(L, B, W2, Math.round(24 + n * 7), .010 * st2 * -fl * .8, EL, 7 + Math.min(4, st2), ga * z2 * (.35 + .65 * Math.abs(i1)), 7); const kk = k === 1 ? 1 : .5, r = Math.sign(fl); for (let i = 0; i < 84; i++) { const p = aufWeg(KE, rest(i / 84 + ph * 0 + .045 * -i1 * 3, 1)); punkt(L, p, 6 + 5 * Math.abs(fl), r > 0 ? VIOLETT : [.45, 1, .8], kk * (.12 + .88 * Math.abs(fl))); } }
    return S;
  }
  const api = {V: null, ton: null}, volt = n => Math.round(vis(n));
  return {T, nach, stell, api, N: 4, dauer: [5, 5.5, 5, 7], z: Z, orte: {kern: () => [0, Hh + 6, 24], eins: () => [-A - 34, 20, 32], zwei: () => [A - 34, -10, 30], koerper: () => [-A + 42, -73, 44], klemme: () => [-A - 96, 70, 32], feld: () => [10, -Hh, 30], lampe: () => [LP[0], LP[1] + 26, LP[2]], fuss: () => [110, -132, 46]},
    weg() { Z.hand = false; }, tu(k, v) { greif(api, Z); if (k === 'n') { Z.n = +v; if (api.ton) api.ton.klack(.06); } }, satz: () => `Links 16 Windungen und 230 Volt, rechts <b>${Z.n} Windungen</b>: Das gibt <b>${volt(Z.n)} Volt</b>. ${Z.n < NP ? 'Weniger Volt, dafür darf mehr Strom fliessen.' : Z.n > NP ? 'Mehr Volt, dafür fliesst weniger Strom.' : 'Gleich viele Windungen, gleich viel Volt.'}`,
    mitte: [0, -2, 0], groesse: [450, 300, 130], radius: 270, boden: -140, blick: [-.26, .16], zerlegt: {g: [620, 320, 190], m: [0, -2, 0]}, ton: [.06, .055, .10], werte: () => [['Hinein', '230 Volt'], ['Hinaus', volt(S.n || Z.n) + ' Volt']]};
};
})();
