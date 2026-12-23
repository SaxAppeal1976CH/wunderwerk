// Wissen · Schau: gemeinsame Bühne für Themen mit 3D-Modellen (Ablauf, Kamera, Namen, Tafel). Inhalt kommt aus window.SchauDaten, Modelle aus window.SchauModelle.
(function () {
'use strict';
const D = window.SchauDaten, MO = window.SchauModelle, {M, klemm, mix, mixv, rest} = window.SchauForm, L = window.SchauLehre, {T, FOLGE} = D, PI = Math.PI, sin = Math.sin, cos = Math.cos, FOV = .34;
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], body = document.body, tafel = $('#tafel'), innen = $('.inhalt', tafel), marken = $('#marken'), linien = $('#linien'), leiste = $('#leiste'), kopf = $('#kopf'), zeitEl = $('#zeit'), satzEl = $('#satz'), GR = $('#gross'), KL = $('#klein'), WT = $('#werte'), all = $('#all');
const B = window.MotorBild(all); if (!B) { $('#vorhang b').textContent = 'Dieses Gerät kann kein 3D'; return; }
const hoch = () => innerHeight > innerWidth, eng = () => innerWidth < 700 || innerHeight < 560, gross = () => Math.min(innerWidth, innerHeight) >= 1000, breit = F => F.w > F.h * 1.02, ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const zahlen = h => h.replace(/>[^<]+/g, q => q.replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0'));

// ---------- Ton ----------
const ton = (() => { let a = null; const ctx = () => { a = a || new (window.AudioContext || window.webkitAudioContext)(); if (a.state === 'suspended') a.resume(); return a; }; const p = (f0, f1, d, k, art = 'sine') => { try { ctx(); const o = a.createOscillator(), g = a.createGain(), t = a.currentTime; o.type = art; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d * .5); g.gain.setValueAtTime(k, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + .02); } catch (e) { /* egal */ } };
  let h = null; return {knopf: () => p(520, 880, .14, .05), piep: (f = 660, d = .1, k = .08) => { if (Stimme.an()) p(f, f, d, k); }, klick: (k = .09) => { if (Stimme.an()) p(1800, 500, .035, k, 'square'); }, klack: (k = .12) => { if (Stimme.an()) p(240, 90, .09, k, 'triangle'); },
    dauer(f) { try { if (f && !h && Stimme.an()) { ctx(); const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, a.currentTime); g.gain.linearRampToValueAtTime(.09, a.currentTime + .006); o.connect(g).connect(a.destination); o.start(); h = {o, g}; } else if (!f && h) { h.g.gain.setTargetAtTime(0, a.currentTime, .006); h.o.stop(a.currentTime + .06); h = null; } } catch (e) { h = null; } }}; })();

const V = {modus: null, id: null, s: 0, lauf: true, flug: null, halt: null, ex: 0, exZ: 0, cut: 0, cutZ: 0, g: 0, n: .2, zg: 0, zn: .2, zoom: 1, zzoom: 1, k: 1, ziel: null, d: 0, ox: 0, oy: 0, t: 0, fokus: -1, tour: null, neu: 0};
const MOD = {}; let m = null, offen = null, fps = 60;

// ---------- Modelle ----------
const ort = (p, q) => typeof p.o === 'string' ? q.orte[p.o]() : p.o, dauer = k => Array.isArray(m.dauer) ? m.dauer[k] : m.dauer || 4;
function hole(id) { // Modell bauen und den mittleren Ort jedes Namens über einen ganzen Durchlauf bestimmen: dort steht der Name ruhig
  if (MOD[id]) return MOD[id]; const q = MO[id](B); if (q.api) Object.assign(q.api, {ton, V}); const P = T[id].p.map(() => [0, 0, 0]), n = 16; for (const t of q.T) { t.fade = t.nurSchnitt ? 0 : 1; t.wahl = 0; }
  for (let i = 0; i < n; i++) { const s = q.N * i / n; q.stell(s, 0, {ex: 0, cut: 0, dt: 0, S: s, probe: true}); T[id].p.forEach((p, j) => { const o = ort(p, q); P[j] = P[j].map((v, k) => v + o[k] / n); }); } q.mittel = P; return MOD[id] = q;
}
const versatz = p => { const t = V.ex && p.t && m.nach[p.t[0]] && m.nach[p.t[0]][0]; return t ? t.ex.map(v => v * V.ex) : [0, 0, 0]; }, punktOrt = i => { const p = T[V.id].p[i], o = ort(p, m), v = versatz(p); return [o[0] + v[0], o[1] + v[1], o[2] + v[2]]; };

// ---------- Freier Platz und Kamera ----------
function frei() { const w = innerWidth, h = innerHeight, auf = body.classList.contains('tafel'), o = kopf.offsetHeight; let l = 0, r = w, u = h; if (auf) { if (hoch() || tafel.offsetWidth > w * .8) u = tafel.offsetTop; else { r = tafel.offsetLeft; u = h - (h < 560 ? 8 : 40); } } else if (hoch()) u = zeitEl.offsetTop + 10; else if (h < 560) { l = Math.min(w * .24, 230); u = leiste.offsetTop - 4; } else u = h - (w > 1000 ? 96 : 110); const F = {l, r, o, u, w: r - l, h: Math.max(60, u - o)}; F.ox = (l + r) / w - 1; F.oy = 1 - (o + u) / h; return F; }
const reihenH = () => eng() ? 34 : gross() ? 58 : 46;
// Grösse und Mitte: ganz, aufgeschnitten (m.innen) oder zerlegt
function umfang() { let g = m.groesse, c = m.mitte; if (m.innen) { g = mixv(g, m.innen.g, V.cut); c = mixv(c, m.innen.m, V.cut); } if (m.zerlegt) { g = mixv(g, m.zerlegt.g, V.ex); c = mixv(c, m.zerlegt.m || m.mitte, V.ex); } return [g, c]; }
function kamera(dt, F) {
  const e = t => 1 - Math.exp(-dt * t), [gr, mi] = umfang(); V.g += (V.zg - V.g) * e(7); V.n += (V.zn - V.n) * e(7); V.zoom += (V.zzoom - V.zoom) * e(7);
  const fp = V.fokus >= 0 ? T[V.id].p[V.fokus] : null, hp = !fp && V.halt && !V.exZ ? T[V.id].ph[V.halt.k][3] : null, zi = fp ? mixv(mi, punktOrt(V.fokus), .8) : hp != null ? mixv(mi, punktOrt(hp), .6) : mi, nah = fp ? fp.nah || 1.55 : hp != null ? 1.3 : 1; if (!V.ziel) V.ziel = zi.slice(); V.ziel = V.ziel.map((v, i) => v + (zi[i] - v) * e(4)); V.k += (nah - V.k) * e(3.5);
  const cg = Math.abs(cos(V.g)), sg = Math.abs(sin(V.g)), tief = gr[2] * cg + gr[0] * sg, X = gr[0] * cg + gr[2] * sg, Y = gr[1] * Math.abs(cos(V.n)) + tief * Math.abs(sin(V.n)), H = innerHeight, t = Math.tan(FOV / 2), klein = body.classList.contains('tafel') && F.h < 330;
  const sp = Math.min(F.w * .27, HS.reduce((a, h) => Math.max(a, h.w || 0), 90) + 44), rw = breit(F) ? F.w - 2 * sp : F.w * .95, rh = breit(F) || klein ? F.h * .93 : Math.max(F.h * .56, F.h - (HS.length > 4 ? 4 : 2) * reihenH() - 14), d = (Math.max(Y * H / (2 * t * rh), X * H / (2 * t * rw)) + tief * .42) / (V.k * V.zoom);
  V.ox += (F.ox - V.ox) * e(5); V.oy += (F.oy - V.oy) * e(5); V.d = V.d ? V.d + (d - V.d) * e(5) : d; B.kamera(V.ziel, V.g, V.n, V.d, FOV, V.ox, V.oy);
}

// ---------- Ablauf ----------
const phase = () => V.halt ? V.halt.k : Math.min(m.N - 1, Math.floor(rest(V.s + 1e-4, m.N)));
function spiele(k, d) { // zum Anfang des Schritts springen, ihn zeigen und am Ende stehen bleiben
  const r = rest(k - rest(V.s, m.N), m.N), an = V.s + (r > m.N - 1 ? r - m.N : r), w = Math.abs(an - V.s); V.flug = w < .02 ? null : {von: V.s, an, t: 0, d: .35 + .25 * w}; V.lauf = false; V.halt = {k, an, bis: an + (m.halt ? m.halt[k] : .97), d: d || dauer(k)}; }
function weiter() { V.halt = null; V.flug = null; V.lauf = true; }
function laufen(dt) { if (V.flug) { const f = V.flug; f.t += dt; V.s = mix(f.von, f.an, ease(klemm(f.t / f.d))); if (f.t >= f.d) V.flug = null; } else if (V.halt) { if (V.s < V.halt.bis) V.s = Math.min(V.halt.bis, V.s + dt / V.halt.d); } else if (V.lauf) V.s += dt / dauer(phase()); if (V.s > 1e6) V.s = rest(V.s, m.N * 60); }
const eigen = () => V.modus !== 'modell' && D.modi && D.modi[V.modus] || {}; // eigener Startmodus eines Themas
function tourAus() { if (eigen().halt) eigen().halt(); if (!V.tour) return; V.tour = null; body.classList.remove('tourt', 'spricht'); satzEl.classList.remove('an'); if (window.Stimme) Stimme.stopp(); weiter(); }
function tourAn() { if (V.modus !== 'modell') return; if (offen) tafelZu(); V.fokus = -1; Stimme.wecken(); V.tour = {i: -1, frei: true}; body.classList.add('tourt'); }
function tour() { const o = V.tour; if (!o || !o.frei) return; o.i++; const P = T[V.id].ph; if (o.i >= P.length) { tourAus(); return; } const p = P[o.i], text = p[2]; o.frei = false; spiele(o.i, Math.max(dauer(o.i), 4.5)); satzEl.textContent = text; satzEl.classList.add('an'); body.classList.add('spricht'); Promise.all([Stimme.sag(`${p[1]}. ${text}`), new Promise(r => setTimeout(r, 5200))]).then(() => { if (V.tour === o) o.frei = true; }); }

// ---------- Bild ----------
let vor = 0;
function bild(jetzt) {
  requestAnimationFrame(bild); const dt = Math.min(.05, (jetzt - vor) / 1000 || .016); vor = jetzt; if (document.hidden) return; V.t += dt; fps += (1 / dt - fps) * .03; const F = frei(); if (V.modus !== 'modell') { const q = D.modi && D.modi[V.modus]; if (q && q.bild) q.bild(dt, V.t, F); return; } if (!m) return;
  tour(); laufen(dt); V.ex += (V.exZ - V.ex) * (1 - Math.exp(-dt * 3.6)); if (Math.abs(V.exZ - V.ex) < .002) V.ex = V.exZ; V.cut += (V.cutZ - V.cut) * (1 - Math.exp(-dt * 5)); kamera(dt, F);
  const S = m.stell(rest(V.s, m.N), V.t, {ex: V.ex, cut: V.cut, dt, S: V.s}) || {}, fp = V.fokus >= 0 ? T[V.id].p[V.fokus] : null, k = 1 - Math.exp(-dt * 7);
  for (const t of m.T) { const ist = fp && fp.t && fp.t.includes(t.name), zf = (t.haut && V.cutZ && !ist) || (t.nurSchnitt && !V.cutZ) || (t.exWeg && V.exZ) ? 0 : 1, zw = !fp || !fp.t || !t.name ? 0 : ist ? 1 : -1; t.fade += (zf - t.fade) * k; if (Math.abs(zf - t.fade) < .01) t.fade = zf; t.wahl += (zw - t.wahl) * k; if (Math.abs(t.wahl) < .01) t.wahl = 0; t.M = V.ex && (t.ex[0] || t.ex[1] || t.ex[2]) ? M.mal(M.ort(t.ex[0] * V.ex, t.ex[1] * V.ex, t.ex[2] * V.ex), t.L) : t.L; }
  B.zeichne({teile: m.T, funken: S.funken || [], hell: S.hell, mitte: m.mitte, radius: m.radius * (1 + V.ex * .8), boden: m.boden, ton: m.ton, blitz: S.blitz, zeit: V.t, bodenGlut: m.bodenGlut}, {ox: V.ox, oy: V.oy}); namenSetzen(dt, F); anzeige();
}

// ---------- Anzeige ----------
let altW = '', altP = -1;
function anzeige() {
  const w = m.werte ? m.werte(rest(V.s, m.N), V.t).map(([a, b]) => `<span><em>${a}</em>${b}</span>`).join('') : ''; if (w !== altW) { altW = w; WT.innerHTML = w; } const p = phase(), f = V.halt ? klemm((V.s - V.halt.an) / (V.halt.bis - V.halt.an)) : rest(V.s, m.N) - p; if (p !== altP) { altP = p; KL.textContent = T[V.id].ph[p][1]; $$('button', leiste).forEach((b, i) => { b.classList.toggle('an', i === p); if (i !== p) b.style.setProperty('--p', 0); }); if (offen && offen.r === 'ablauf') $$('.ablauf button', innen).forEach((b, i) => b.classList.toggle('an', i === p)); } const b = leiste.children[p]; if (b) b.style.setProperty('--p', klemm(f).toFixed(3));
  // Regler, die das Modell selber bewegt, laufen sichtbar mit
  if (m.z && offen && offen.art === 'modell' && offen.id === V.id && T[V.id].tu) for (const r of $$('input[data-tur]', innen)) { const z = m.z[r.dataset.tur], q = T[V.id].tu.find(q => q.k === r.dataset.tur); if (q && typeof z === 'number' && Math.abs(z - r.value) > (q.bis - q.von) / 200 + (q.schritt || 0)) { r.value = z; r.previousElementSibling.lastElementChild.textContent = q.text(z); } }
  const s = $('[data-tusatz]', innen); if (s && m.satz) { const q = m.satz(); if (s.dataset.alt !== q) { s.dataset.alt = q; s.innerHTML = q; } }
}
function leisteBauen() { leiste.innerHTML = V.modus === 'modell' ? T[V.id].ph.map((p, i) => `<button data-ph="${i}" style="--tf:${T[V.id].f0}"><i>${i + 1}</i><b>${p[0]}</b></button>`).join('') : ''; altP = -1; altW = ''; if (V.modus === 'modell') { GR.textContent = T[V.id].n; zeitEl.style.setProperty('--zf', T[V.id].f0); } }

// ---------- Namen am Bild: breit = links und rechts, hoch = Reihen oben und unten ----------
let HS = []; const NS = 'http://www.w3.org/2000/svg';
function namenBauen() { marken.innerHTML = ''; linien.innerHTML = ''; HS = V.modus !== 'modell' ? [] : T[V.id].p.map((p, i) => { const e = document.createElement('button'), l = document.createElementNS(NS, 'path'), c = document.createElementNS(NS, 'circle'); e.className = 'hs aus'; e.textContent = p.n; e.dataset.hs = i; c.setAttribute('r', eng() ? 3 : 4); l.style.opacity = c.style.opacity = 0; marken.append(e); linien.append(l, c); return {i, p, e, l, c, da: false, w: 0}; }); }
function reihe(Z, dir, kante, grenze, F) { if (!Z.length) return; const rh = reihenH(), lu = eng() ? 6 : 14, B0 = F.l + 7, B1 = F.r - 7; Z.sort((a, b) => a.q.x - b.q.x); const R = Z.reduce((s, x) => s + x.w + lu, 0) > B1 - B0 ? [Z.filter((_, i) => i % 2 === 0), Z.filter((_, i) => i % 2)] : [Z], y0 = dir < 0 ? Math.max(kante, grenze + rh / 2 + (R.length - 1) * rh) : Math.min(kante, grenze - rh / 2 - (R.length - 1) * rh);
  R.forEach((z, r) => { z.forEach((x, i) => { x.X = klemm(x.q.x - x.w / 2, B0, B1 - x.w); if (i) x.X = Math.max(x.X, z[i - 1].X + z[i - 1].w + lu); }); for (let i = z.length - 1; i >= 0; i--) { const g = i === z.length - 1 ? B1 - z[i].w : z[i + 1].X - lu - z[i].w; if (z[i].X > g) z[i].X = g; } for (const x of z) { x.Y = y0 + dir * r * rh; x.zu = [x.w / 2, -dir * x.h / 2]; x.platz = dir < 0 ? 'o' : 'u'; } }); }
function namenSetzen(dt, F) {
  const klein = body.classList.contains('tafel') && F.h < 330, an = !body.classList.contains('wechsel') && !(body.classList.contains('spricht') && eng()) && !(V.exZ !== V.ex && Math.abs(V.exZ - V.ex) > .06), s = rest(V.s, m.N), Z = []; let lx = 1e9, rx = -1e9, ty = 1e9, by = -1e9; const [gr, mi] = umfang();
  for (const a of [-.5, .5]) for (const b of [-.5, .5]) for (const c of [-.5, .5]) { const q = B.aufBild([mi[0] + a * gr[0], mi[1] + b * gr[1], mi[2] + c * gr[2]]); lx = Math.min(lx, q.x); rx = Math.max(rx, q.x); ty = Math.min(ty, q.y); by = Math.max(by, q.y); }
  for (const h of HS) { const p = h.p, ok = an && (!p.nur || (p.nur === 'schnitt') === !!V.cutZ) && !(p.exNur && !V.exZ) && (!p.s || (s >= p.s[0] && s <= p.s[1])) && (V.fokus < 0 ? !klein : V.fokus === h.i); if (!ok) { if (h.da !== null) { h.da = null; h.e.classList.add('aus'); h.l.style.opacity = h.c.style.opacity = 0; } continue; } if (!h.w) { h.w = h.e.offsetWidth; h.h = h.e.offsetHeight; } const v = versatz(p), o = m.mittel[h.i]; h.p0 = B.aufBild(punktOrt(h.i)); h.q = B.aufBild([o[0] + v[0], o[1] + v[1], o[2] + v[2]]); Z.push(h); }
  if (breit(F) || V.fokus >= 0 && !klein) {
    const mx = klemm((lx + rx) / 2, F.l + F.w * .3, F.l + F.w * .7), S = {[-1]: [], 1: []}, ab = reihenH() - 2, zl = zeitEl.getBoundingClientRect(), ll = leiste.getBoundingClientRect(), zu = body.classList.contains('tafel'); for (const h of Z) { if (!h.seite || Math.abs(h.q.x - mx) > 18) h.seite = h.q.x < mx ? -1 : 1; S[h.seite].push(h); }
    for (const a of [-1, 1]) while (S[a].length - S[-a].length > 2) { S[a].sort((x, y) => (x.q.x - y.q.x) * a); const h = S[a].shift(); h.seite = -a; S[-a].push(h); }
    for (const a of [-1, 1]) { const Q = S[a].sort((x, y) => x.q.y - y.q.y); for (const h of Q) { h.X = a < 0 ? Math.max(F.l + 8, lx - h.w - 26) : Math.min(F.r - 10 - h.w, rx + 26); h.zu = [a < 0 ? h.w : 0, 0]; h.platz = a; h.u = a < 0 && h.X < zl.right + 8 && zl.width ? Math.min(F.u, zl.top + (innerHeight < 560 ? 0 : 6)) : a > 0 && !zu && h.X + h.w > ll.left - 6 ? Math.min(F.u, ll.top - 6) : F.u; }
      Q.forEach((h, i) => { h.Y = klemm(h.q.y, F.o + 22, h.u - 20); if (i) h.Y = Math.max(h.Y, Q[i - 1].Y + ab); }); for (let i = Q.length - 1; i >= 0; i--) { const g = Math.min(Q[i].u - 18, i === Q.length - 1 ? 1e9 : Q[i + 1].Y - ab); if (Q[i].Y > g) Q[i].Y = g; } }
  } else { Z.sort((a, b) => a.q.y - b.q.y); const n = Math.ceil(Z.length / 2), rh = reihenH(); reihe(Z.slice(0, n), -1, Math.min(ty, F.o + F.h * .3) - rh / 2, F.o + 2, F); reihe(Z.slice(n), 1, Math.max(by, F.o + F.h * .7) + rh / 2, F.u, F); }
  const f = 1 - Math.exp(-dt * 11); for (const h of Z) { if (!h.da || h.alt !== h.platz) { h.sx = h.X; h.sy = h.Y; } else { h.sx += (h.X - h.sx) * f; h.sy += (h.Y - h.sy) * f; } if (!h.da) { h.e.classList.remove('aus'); h.l.style.opacity = h.c.style.opacity = 1; } h.da = true; h.alt = h.platz; h.e.classList.toggle('an', V.fokus === h.i); const ax = h.sx + h.zu[0], ay = h.sy + h.zu[1], kn = h.zu[1] ? [ax, ay + Math.sign(h.zu[1]) * 6] : [ax - h.platz * 16, ay]; h.e.style.transform = `translate(${h.sx.toFixed(1)}px,${(h.sy - h.h / 2).toFixed(1)}px)`; h.l.setAttribute('d', `M${ax.toFixed(1)} ${ay.toFixed(1)}L${kn[0].toFixed(1)} ${kn[1].toFixed(1)}L${h.p0.x.toFixed(1)} ${h.p0.y.toFixed(1)}`); h.c.setAttribute('cx', h.p0.x.toFixed(1)); h.c.setAttribute('cy', h.p0.y.toFixed(1)); }
}

// ---------- Modell und Punkt wählen ----------
const knopf = (a, an, da = true) => { const b = $(`[data-a=${a}]`); if (b) { b.classList.toggle('an', !!an); b.classList.toggle('aus', !da); } };
const knoepfeZeigen = () => { knopf('schnitt', V.cutZ, !!(m && m.schnitt)); knopf('zerlegen', V.exZ, !!(m && m.zerlegt)); };
function modell(id, {tafelAuf = true, r = 'blick', danach} = {}) {
  if (V.modus !== 'modell') { modus('modell', () => modell(id, {tafelAuf, r, danach}), true); return; } if (V.id === id && m) { if (tafelAuf) modellTafel(id, r); if (danach) danach(); return; } tourAus(); V.fokus = -1; body.classList.add('wechsel');
  setTimeout(() => { if (m && m.weg) m.weg(); m = hole(id); V.id = id; V.s = m.von || 0; V.exZ = V.ex = 0; V.cutZ = V.cut = m.schnitt === 'offen' ? 1 : 0; for (const t of m.T) { t.wahl = 0; t.fade = (t.haut && V.cutZ) || (t.nurSchnitt && !V.cutZ) ? 0 : 1; } weiter(); V.zg = m.blick[0]; V.g = V.zg - .5; V.zn = V.n = m.blick[1]; V.zzoom = 1; V.zoom = .86; V.ziel = null; V.d = 0; V.k = 1; try { localStorage.setItem('wissen.' + D.id, id); } catch (e) { /* egal */ }
    leisteBauen(); namenBauen(); knoepfeZeigen(); if (tafelAuf) modellTafel(id, r); requestAnimationFrame(() => requestAnimationFrame(() => body.classList.remove('wechsel'))); if (danach) danach(); }, m ? 260 : 0);
}
function fokus(i) { V.fokus = V.fokus === i ? -1 : i; const p = V.fokus >= 0 ? T[V.id].p[i] : null; if (p) { if (p.nur === 'schnitt' && !V.cutZ) schneide(true); if (p.s && V.lauf) { const s = rest(V.s, m.N); if (s < p.s[0] || s > p.s[1]) spiele(Math.floor(p.s[0])); } if (p.g) { V.zg = p.g[0]; V.zn = p.g[1]; } V.zzoom = 1; } modellTafel(V.id, 'punkte'); }
function schneide(an) { V.cutZ = an ? 1 : 0; knoepfeZeigen(); }
function zerlege(an) { V.exZ = an ? 1 : 0; if (m.zerlegt && m.zerlegt.blick) { const b = an ? m.zerlegt.blick : m.blick; V.zg = b[0]; V.zn = b[1]; } V.fokus = -1; V.zzoom = 1; knoepfeZeigen(); }
const nachbar = s => { const i = FOLGE.indexOf(V.id); return FOLGE[(i + s + FOLGE.length) % FOLGE.length]; };

// ---------- Tafel ----------
const LAUT = '<svg viewBox="0 0 24 24"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>', VOR = `<button class="vorlesen" data-lies>${LAUT}<span>Vorlesen</span></button>`;
function tafelZeigen(html, o) { const gleich = offen && offen.schl === o.schl && o.schl, y = gleich ? innen.scrollTop : 0; innen.innerHTML = zahlen(html); innen.scrollTop = y; tafel.classList.add('offen'); tafel.classList.toggle('pf', !!$('.pfeile', innen)); body.classList.add('tafel'); offen = o; $$('#kopf [data-a]').forEach(b => b.classList.toggle('offen', b.dataset.a === o.art)); if (L) L.starte(innen); }
function tafelZu() { if (window.Stimme && !V.tour) Stimme.stopp(); tafel.classList.remove('offen'); body.classList.remove('tafel'); offen = null; V.fokus = -1; $$('#kopf [data-a]').forEach(b => b.classList.remove('offen')); const q = V.modus !== 'modell' && D.modi && D.modi[V.modus]; if (q && q.zu) q.zu(); }
function tuHtml(t) { if (!t.tu) return ''; const z = m.z || {}; return `<div class="tun">${t.tu.map(q => q.art === 'regler' ? `<div class="regler"><label><span>${q.n}</span><b>${q.text(z[q.k])}</b></label><input type="range" min="${q.von}" max="${q.bis}" step="${q.schritt || 'any'}" value="${z[q.k]}" data-tur="${q.k}" aria-label="${q.n}"></div>` : q.art === 'wahl' ? `<div class="wahlreihe">${q.n ? `<span>${q.n}</span>` : ''}${q.w.map(([a, b]) => `<button class="pille${String(z[q.k]) === String(a) ? ' an' : ''}" data-tu="${q.k}" data-w="${a}">${b}</button>`).join('')}</div>` : `<button class="pille voll" ${q.art === 'halten' ? 'data-halten' : 'data-tu'}="${q.k}">${q.n}</button>`).join('')}${t.tusatz ? '<p class="tusatz" data-tusatz></p>' : ''}</div>`; }
function modellTafel(id, r = 'blick') {
  const t = T[id], R = [['blick', 'Überblick'], ['ablauf', t.abl || 'So geht’s'], ['punkte', 'Teile'], ['mehr', 'Wissen']]; let h = `<div class="art">${t.art}</div><h2>${t.n}</h2><p class="latein">${t.kurz}</p><div class="reiter">${R.map(([a, n]) => `<button data-r="${a}" class="${a === r ? 'an' : ''}">${n}</button>`).join('')}</div>`;
  if (r === 'blick') h += `<p class="lead">${t.lead}</p>${tuHtml(t)}${VOR}<dl class="fakten">${t.f.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
  if (r === 'ablauf') h += `<ul class="ablauf">${t.ph.map((p, i) => `<li><button data-ph="${i}" class="${i === phase() ? 'an' : ''}"><i>${i + 1}</i><span><b>${p[1]}</b><span>${p[2]}</span></span></button></li>`).join('')}</ul>`;
  if (r === 'punkte') h += `<ul class="koerper">${t.p.map((p, i) => `<li><button data-k="${i}" class="${V.fokus === i ? 'an' : ''}"><i>${i + 1}</i><span><b>${p.n}</b><span>${p.x}</span></span></button></li>`).join('')}</ul>`;
  if (r === 'mehr') { h += `<ul class="punkte">${t.w.map(x => `<li>${x}</li>`).join('')}</ul>`; if (t.lehre && L) h += `<h3>Zum Ausprobieren</h3><ul class="themen">${t.lehre.map(x => L.knopf(x)).join('')}</ul>`; if (t.zeit && D.modi && D.modi.zeit) h += `<button class="pille voll" data-zeit="${t.zeit}">Im Zeitstrahl zeigen</button>`; }
  const i = FOLGE.indexOf(id), a = FOLGE[(i + FOLGE.length - 1) % FOLGE.length], b = FOLGE[(i + 1) % FOLGE.length]; h += `<div class="pfeile"><button class="pille" data-mo="${a}">‹ ${T[a].n}</button><button class="pille" data-mo="${b}">${T[b].n} ›</button></div>`; const neu = !offen || offen.id !== id || offen.r !== r; tafelZeigen(h, {art: 'modell', id, r, schl: id + r}); if (neu) innen.scrollTop = 0; const an = $('.koerper .an,.ablauf .an', innen); if (an) an.scrollIntoView({block: 'nearest'});
}
const kacheln = () => `<ul class="kacheln">${FOLGE.map(id => `<li><button data-mo="${id}"><img src="${D.id}/${id}.webp" alt="" loading="lazy"><b>${T[id].n}</b><small>${T[id].kurz}</small></button></li>`).join('')}</ul>`;
function listeTafel() { tafelZeigen(`<div class="art">Alle auf einen Blick</div><h2>${D.liste || 'Modelle'}</h2>${kacheln()}`, {art: 'liste'}); innen.scrollTop = 0; }
function lehreTafel(id) { if (id == null || id === '') tafelZeigen(L.uebersicht(), {art: 'lehre'}); else tafelZeigen(L.seite(id), {art: 'lehre', id}); innen.scrollTop = 0; }
const text = () => { if (!offen) return ''; if (offen.art === 'modell') { const t = T[offen.id], d = document.createElement('div'); d.innerHTML = `${t.n}. ${t.lead} ${t.f.map(([a, b]) => `${a}: ${b}.`).join(' ')}`; return d.textContent; } return $$('.lead,p:not(.quelle):not(.tusatz),.punkte li', innen).map(e => e.textContent).join(' '); };
innen.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.g != null || d.halten || b.closest('.fig')) return; ton.knopf();
  if (d.r && offen && offen.art === 'modell') { if (d.r !== 'punkte') V.fokus = -1; modellTafel(offen.id, d.r); } else if (d.ph) { tourAus(); V.fokus = -1; if (V.halt && V.halt.k === +d.ph && V.s >= V.halt.bis - .001) weiter(); else spiele(+d.ph); } else if (d.k) { tourAus(); fokus(+d.k); } else if (d.mo) { tourAus(); modell(d.mo); } else if (d.tu) { m.tu(d.tu, d.w); if (d.w != null) $$(`[data-tu="${d.tu}"]`, innen).forEach(x => x.classList.toggle('an', x.dataset.w === String(m.z[d.tu]))); } else if (d.zeit) modus('zeit', () => D.modi.zeit.waehle(d.zeit));
  else if ('lies' in d) { Stimme.an(true); stummZeigen(); if (b.classList.contains('an')) { Stimme.stopp(); b.classList.remove('an'); } else { b.classList.add('an'); Stimme.sag(text()).then(() => b.classList.remove('an')); } } else if (d.th != null) lehreTafel(d.th); else if (D.klick) D.klick(d, window.__schau); });
innen.addEventListener('input', e => { const k = e.target.dataset.tur; if (!k) return; m.tu(k, +e.target.value); const q = T[V.id].tu.find(x => x.k === k); $('b', e.target.closest('.regler')).textContent = q.text(m.z[k]); });
let haelt = null; innen.addEventListener('pointerdown', e => { const b = e.target.closest('[data-halten]'); if (!b) return; e.preventDefault(); haelt = b.dataset.halten; b.classList.add('an'); m.tu(haelt, true); }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (!haelt) return; $$('[data-halten]', innen).forEach(b => b.classList.remove('an')); m.tu(haelt, false); haelt = null; }); innen.addEventListener('contextmenu', e => { if (e.target.closest('[data-halten]')) e.preventDefault(); });

// ---------- Eingabe ----------
const ZG = new Map(); let gezogen = -1e9, start = null, pinch = 0; const zeiger = window.TafelSeite && window.TafelSeite.punkt ? e => window.TafelSeite.punkt(e) : e => [e.clientX, e.clientY];
for (const fl of [all, marken]) {
  fl.addEventListener('pointerdown', e => { if (V.modus !== 'modell') return; try { e.target.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } ZG.set(e.pointerId, zeiger(e)); if (ZG.size === 1) { const q = zeiger(e); start = {x: q[0], y: q[1], t: performance.now(), zug: false}; } else pinch = 0; });
  fl.addEventListener('pointermove', e => { const p = ZG.get(e.pointerId); if (!p) return; const q = zeiger(e), dx = q[0] - p[0], dy = q[1] - p[1]; if (start && !start.zug && Math.hypot(q[0] - start.x, q[1] - start.y) < 8 && ZG.size === 1) return; if (start) start.zug = true; gezogen = performance.now(); ZG.set(e.pointerId, q); if (ZG.size === 2) { const [a, b] = [...ZG.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) V.zzoom = klemm(V.zzoom * d / pinch, .55, 4); pinch = d; return; } V.zg -= dx * .0075; V.zn = klemm(V.zn + dy * .006, -.25, 1.45); });
  fl.addEventListener('pointerup', e => { if (!ZG.delete(e.pointerId) || ZG.size) return; if (start && !start.zug && performance.now() - start.t < 600 && e.target === all) tippen(...zeiger(e)); start = null; }); fl.addEventListener('pointercancel', e => { ZG.delete(e.pointerId); start = null; });
  fl.addEventListener('wheel', e => { if (V.modus !== 'modell') return; e.preventDefault(); V.zzoom = klemm(V.zzoom * Math.exp(-e.deltaY * .0014), .55, 4); }, {passive: false});
}
function tippen(x, y) { if (!m) return; const n = B.treffer({teile: m.T.filter(t => t.fade > .5)}, x, y); if (n && m.tippe && m.tippe(n)) return; ton.knopf(); const i = n ? T[V.id].p.findIndex(p => p.t && p.t.includes(n)) : -1; if (i >= 0) { tourAus(); if (V.fokus !== i) fokus(i); } else if (V.fokus >= 0) { V.fokus = -1; if (offen && offen.art === 'modell') modellTafel(V.id, offen.r); } else if (!offen && !V.tour) modellTafel(V.id); }
marken.addEventListener('click', e => { const b = e.target.closest('[data-hs]'); if (!b || performance.now() - gezogen < 80) return; ton.knopf(); tourAus(); fokus(+b.dataset.hs); });
leiste.addEventListener('click', e => { const b = e.target.closest('[data-ph]'); if (!b) return; ton.knopf(); const k = +b.dataset.ph; tourAus(); V.fokus = -1; if (V.halt && V.halt.k === k && V.s >= V.halt.bis - .001) weiter(); else spiele(k); if (offen) modellTafel(V.id, 'ablauf'); });
const stummZeigen = () => body.classList.toggle('stumm', !Stimme.an());
function modus(n, danach, ruhig) { if (n === V.modus) { if (danach) danach(); return; } tourAus(); tafelZu(); body.classList.add('wechsel'); setTimeout(() => { if (D.modi && D.modi[V.modus] && D.modi[V.modus].aus) D.modi[V.modus].aus(); V.modus = n; body.dataset.modus = n; $$('.wahl [data-m]').forEach(b => b.classList.toggle('an', b.dataset.m === n)); if (n === 'modell') { if (m) { leisteBauen(); namenBauen(); knoepfeZeigen(); } if (!m && !ruhig) modell(letztes(), {tafelAuf: false}); } else { if (m && m.weg) m.weg(); leiste.innerHTML = ''; namenBauen(); D.modi[n].an(window.__schau); } setTimeout(() => body.classList.remove('wechsel'), 60); if (danach) danach(); }, V.modus ? 280 : 0); }
const letztes = () => { let id = null; try { id = localStorage.getItem('wissen.' + D.id); } catch (e) { /* egal */ } return T[id] ? id : FOLGE[0]; };
document.addEventListener('click', e => {
  const mo = e.target.closest('.wahl [data-m]'); if (mo) { ton.knopf(); modus(mo.dataset.m); return; } const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; ton.knopf();
  if (a === 'zurueck') { if (V.tour || body.classList.contains('tourt')) { tourAus(); return; } if (offen && eng()) { tafelZu(); return; } if (D.start && V.modus !== D.start) { modus(D.start); return; } Stimme.stopp(); body.classList.add('laden'); setTimeout(() => location.replace('../index.html'), 420); }
  else if (a === 'zu') tafelZu(); else if (a === 'tour') { if (eigen().tour) eigen().tour(); else if (V.tour) tourAus(); else tourAn(); } else if (a === 'stimme') { Stimme.an(!Stimme.an()); stummZeigen(); } else if (a === 'schnitt') schneide(!V.cutZ); else if (a === 'zerlegen') zerlege(!V.exZ);
  else if (a === 'vor' || a === 'rueck') { const s = a === 'vor' ? 1 : -1; tourAus(); if (V.modus !== 'modell') D.modi[V.modus].schritt(s); else modell(nachbar(s), {tafelAuf: !!offen || !eng()}); }
  else if (offen && offen.art === a) tafelZu(); else if (a === 'lehre') { tourAus(); lehreTafel(); } else if (a === 'liste') { tourAus(); listeTafel(); } });
addEventListener('resize', () => { B.groesse(); for (const h of HS) { h.w = 0; h.da = false; } });

// ---------- Start ----------
window.__schau = {V, B, D, T, FOLGE, ton, modell, spiele, weiter, fokus, modus, tafelZu, tafelZeigen, modellTafel, listeTafel, lehreTafel, tourAn, tourAus, schneide, zerlege, frei, eng, hoch, VOR, get m() { return m; }, get offen() { return offen; }, get fps() { return fps; }};
stummZeigen(); setTimeout(() => { B.groesse(); modus(D.modi && D.modi[D.start] ? D.start : 'modell'); requestAnimationFrame(bild); setTimeout(() => { body.classList.remove('laden'); window.__ready = true; }, 450); }, 30);
})();
