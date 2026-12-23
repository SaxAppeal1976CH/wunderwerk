// Wissen · Musik: alle Klänge werden hier gerechnet, es gibt keine Tonaufnahmen. Gezupftes und Geschlagenes entsteht Welle für Welle, Gestrichenes und Geblasenes aus Obertönen und Filtern.
(function () {
'use strict';
const PI2 = 2 * Math.PI, sin = Math.sin, cos = Math.cos, exp = Math.exp, klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), hz = m => 440 * Math.pow(2, (m - 69) / 12), midi = f => 69 + 12 * Math.log2(f / 440), zufall = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const NAMEN = ['C', 'Cis', 'D', 'Dis', 'E', 'F', 'Fis', 'G', 'Gis', 'A', 'B', 'H'], name = m => NAMEN[((Math.round(m) % 12) + 12) % 12];

// ---------- Tonanlage: Klänge → Messgerät → Begrenzer → Lautsprecher; Hall läuft daneben mit ----------
const AN = {a: null, bus: null, hall: null, mess: null, aus: null};
function hallBau(a, d, z) { const n = Math.round(a.sampleRate * d), b = a.createBuffer(2, n, a.sampleRate); for (let c = 0; c < 2; c++) { const x = b.getChannelData(c), q = zufall(z + c * 77); let l = 0; for (let i = 0; i < n; i++) { const t = i / n, r = (q() * 2 - 1) * Math.pow(1 - t, 3.2), k = .25 + .6 * (1 - t); l += (r - l) * k; x[i] = l * (i < 400 ? i / 400 : 1); } } return b; }
function anlage(a, ziel) { // auch für den stillen Prüflauf
  const o = {a, bus: a.createGain(), hall: a.createGain(), mess: a.createAnalyser(), aus: a.createGain()}, k = a.createDynamicsCompressor(), f = a.createConvolver(), g = a.createGain(); o.mess.fftSize = 4096; o.mess.smoothingTimeConstant = .55; o.mess.minDecibels = -92; o.mess.maxDecibels = -14; k.threshold.value = -12; k.knee.value = 10; k.ratio.value = 8; k.attack.value = .003; k.release.value = .18; f.buffer = hallBau(a, 1.9, 5); g.gain.value = .55; o.bus.gain.value = .62; o.hall.connect(f).connect(g).connect(o.bus); o.bus.connect(o.mess); o.mess.connect(k); k.connect(o.aus).connect(ziel); return o;
}
function auf() { if (!AN.a) { const a = new (window.AudioContext || window.webkitAudioContext)({latencyHint: 'interactive'}); Object.assign(AN, anlage(a, a.destination)); leise(); } if (AN.a.state !== 'running' && AN.a.resume) AN.a.resume().catch(() => 0); return AN; }
const leise = () => { if (AN.a) AN.aus.gain.setTargetAtTime(!window.Stimme || Stimme.an() ? 1 : 0, AN.a.currentTime, .02); };
for (const n of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(n, () => { if (AN.a && AN.a.state !== 'running') AN.a.resume().catch(() => 0); setTimeout(leise, 0); }, true);

// ---------- Gerechnete Töne (einmal rechnen, dann merken) ----------
const LAGER = new Map(), SR = 44100;
function puffer(a, schl, d, rechne) { let x = LAGER.get(schl); if (!x) { x = new Float32Array(Math.round(SR * d)); rechne(x); const n = x.length, e = Math.min(1500, n); for (let i = 0; i < e; i++) x[n - 1 - i] *= i / e; if (LAGER.size > 160) LAGER.delete(LAGER.keys().next().value); LAGER.set(schl, x); } const b = a.createBuffer(1, x.length, SR); b.copyToChannel(x, 0); return b; }
const teilton = (x, f, k, tau, ph = 0) => { if (f > SR * .45) return; const w = PI2 * f / SR, c = cos(w), s = sin(w), q = exp(-1 / (tau * SR)); let a = sin(ph) * k, b = cos(ph) * k; const n = Math.min(x.length, Math.round(tau * SR * 7)); for (let i = 0; i < n; i++) { x[i] += a; const t = (a * c + b * s) * q; b = (b * c - a * s) * q; a = t; } }; // abklingende Schwingung
const rauschen = (x, k, tau, z, hoch = 0, tief = 1, von = 0) => { const q = zufall(z); let l = 0, h = 0, e = k; const d = exp(-1 / (tau * SR)); for (let i = von; i < x.length && e > 1e-4; i++) { const r = q() * 2 - 1; l += (r - l) * tief; h += (l - h) * hoch; x[i] += (l - h) * e; e *= d; } };
const RECHNE = {
  klavier(x, f, m) { const B = 1.6e-4 * Math.pow(2, Math.max(0, m - 48) / 9), t0 = 3.6 * Math.pow(2, -(m - 48) / 17), n = Math.min(26, Math.floor(9500 / f)); for (let i = 1; i <= n; i++) { const g = f * i * Math.sqrt(1 + B * i * i), k = .34 * Math.pow(i, -1.05) * (.25 + Math.abs(sin(i * Math.PI / 7.6))) * exp(-g / 5200), t = t0 / (1 + .22 * (i - 1)); teilton(x, g, k * .62, t * .33, i); teilton(x, g * 1.00023, k * .38, t, i); } rauschen(x, .10, .012, 9, .02, .10); rauschen(x, .03, .004, 4, .3, .9); },
  gitarre(x, f) { const n = SR / f, L = Math.floor(n - .5), fr = n - .5 - L, d = new Float32Array(L), q = zufall(Math.round(f)); let l = 0; for (let i = 0; i < L; i++) { l += ((q() * 2 - 1) - l) * .55; d[i] = l; } const p = Math.max(1, Math.round(L * .18)), e = d.slice(); for (let i = 0; i < L; i++) d[i] = e[i] - e[(i + L - p) % L]; const c = (1 - fr) / (1 + fr), b = exp(-1 / (f * .95)); let j = 0, v = 0, ap = 0, vi = 0; for (let i = 0; i < x.length; i++) { const r = d[j], t = (r * .5 + v * .5) * b; v = r; const o = c * t + vi - c * ap; vi = t; ap = o; d[j] = o; x[i] = r * .62; j = (j + 1) % L; } },
  bass(x, f) { [1, .62, .34, .16, .09, .05, .03].forEach((k, i) => teilton(x, f * (i + 1), k * .5, 1.1 / (1 + .5 * i), i * .7)); rauschen(x, .10, .010, 3, .02, .2); },
  dose(x, f) { teilton(x, f, .42, .95); teilton(x, f * 2.004, .10, .5); teilton(x, f * 6.27, .10, .12); teilton(x, f * 17.5, .03, .03); rauschen(x, .05, .003, 6, .4, 1); },
  pan(x, f) { teilton(x, f, .36, 1.5); teilton(x, f * 1.003, .10, 1.9); teilton(x, f * 2.001, .24, 1.05); teilton(x, f * 2.998, .13, .7); teilton(x, f * 4.02, .03, .35); teilton(x, 88, .10, .22); rauschen(x, .08, .006, 8, .05, .35); },
  glocke(x, f) { [[.5, .22, 3.2], [1, .34, 2.4], [1.2, .20, 1.6], [1.5, .14, 1.2], [2, .30, 1.4], [2.51, .10, .8], [3.01, .10, .6], [4.1, .07, .4], [5.4, .04, .25]].forEach(([r, k, t]) => teilton(x, f * r, k * .8, t, r)); rauschen(x, .06, .005, 7, .3, 1); }
};
const zug = (x, f0, f1, tf, k, tau) => { let p = 0; for (let i = 0; i < x.length; i++) { const t = i / SR; p += PI2 * (f1 + (f0 - f1) * exp(-t / tf)) / SR; x[i] += sin(p) * k * exp(-t / tau) * Math.min(1, i / 60); } };
const SCHLAG = {
  gross: [.6, x => { zug(x, 170, 49, .035, .95, .17); rauschen(x, .16, .006, 3, .02, .4); }], klein: [.5, x => { zug(x, 330, 186, .02, .42, .085); teilton(x, 331, .12, .05); rauschen(x, .52, .10, 5, .16, .9); }], hoch: [.6, x => zug(x, 260, 168, .05, .7, .17)], mittel: [.7, x => zug(x, 200, 122, .06, .75, .21)], tief: [.9, x => zug(x, 140, 82, .07, .85, .27)],
  hut: [.14, x => rauschen(x, .42, .026, 11, .72, 1)], hutauf: [.6, x => { rauschen(x, .34, .16, 12, .68, 1); }], crash: [2.6, x => { rauschen(x, .34, .55, 13, .45, 1); [421, 587, 843, 1193, 1711, 2381, 3407, 4801].forEach((f, i) => teilton(x, f, .035, .8 - i * .05, i)); }], ride: [1.6, x => { rauschen(x, .14, .22, 14, .6, 1); [523, 1067, 1589, 2791, 3967, 5113].forEach((f, i) => teilton(x, f, .05, .6 - i * .06, i)); rauschen(x, .20, .008, 2, .5, 1); }], stock: [.12, x => { teilton(x, 1650, .4, .014); teilton(x, 2480, .2, .010); rauschen(x, .1, .004, 5, .4, 1); }],
  knack: [.05, x => rauschen(x, .30, .0016, 21, .3, 1)], plopp: [.2, x => zug(x, 520, 260, .02, .5, .04)]
};

// ---------- Klangfarben für gehaltene Töne ----------
const saege = (n, p) => Array.from({length: n}, (_, i) => Math.pow(i + 1, -p));
const FARBE = { // T Teiltöne, form [Hz, Güte, dB], an/ab Ein- und Ausklang, vib [Hz, Cent, Verzögerung], luft [Stärke, Hz, Güte], tief: Filter beim Ansatz
  geige: {T: saege(32, 1), form: [[285, 3, 5], [470, 3, 6], [1150, 1.6, -4], [2600, 1.2, 7]], an: .09, ab: .12, vib: [5.7, 15, .22], luft: [.010, 5200, .7], k: .115, hoch: 180, tief: [2600, 7200, .10], hall: .30},
  bratsche: {T: saege(30, 1.05), form: [[220, 3, 6], [400, 3, 5], [1600, 1.4, 4]], an: .14, ab: .22, vib: [5.2, 12, .3], luft: [.008, 4200, .7], k: .10, hoch: 110, tief: [1800, 5200, .15], hall: .35},
  floete: {T: [1, .42, .20, .055, .03, .012, .006], form: [], an: .055, ab: .08, vib: [4.9, 9, .35], luft: [.050, 2400, .8], k: .30, tief: [3000, 6000, .05], hall: .28},
  trompete: {T: saege(30, .32), form: [[1250, 1.2, 7]], an: .035, ab: .07, vib: [5.2, 9, .4], luft: [.004, 3000, .8], k: .085, tief: [420, 5200, .055, 3400], hall: .30, rutsch: -40},
  saxofon: {T: [.82, 1, .86, .62, .50, .40, .30, .24, .20, .16, .13, .10, .085, .07, .06, .05, .042, .036, .03, .026, .022, .018], form: [[620, 2.2, 4], [1350, 1.8, 6], [2500, 1.6, 4]], an: .045, ab: .09, vib: [5.1, 19, .32], luft: [.030, 1900, .9], k: .095, tief: [900, 6800, .06, 4600], hall: .30, rutsch: -55},
  orgel: {T: [1, .55, .34, .30, .16, .14, .08, .16, .05, .04, .03, .05], form: [], an: .035, ab: .10, luft: [.010, 2600, .7], k: .16, tief: [9000, 9000, .1], hall: .55, fuss: [[2, .42], [4, .20]], spuck: .10},
  gedackt: {T: [1, .02, .30, .01, .10, .01, .03], form: [], an: .05, ab: .09, luft: [.014, 1800, .8], k: .26, tief: [6000, 6000, .1], hall: .5, spuck: .12},
  zunge: {T: saege(26, .45), form: [[900, 1.2, 5]], an: .02, ab: .07, luft: [.002, 3000, .7], k: .075, tief: [5200, 5200, .1], hall: .5},
  alphorn: {T: [.95, 1, .72, .46, .28, .17, .10, .06, .035, .02], form: [[420, 1.2, 3]], an: .11, ab: .22, vib: [4.4, 5, .6], luft: [.010, 900, .8], k: .17, tief: [380, 1900, .14, 1500], hall: .75, rutsch: -25},
  klarinette: {T: [1, .04, .72, .06, .50, .10, .30, .10, .18, .08, .10, .05, .05], form: [[1500, 1.4, 4]], an: .04, ab: .08, vib: [4.8, 5, .5], luft: [.010, 2200, .8], k: .13, tief: [1500, 5200, .06], hall: .28},
  sinus: {T: [1], form: [], an: .02, ab: .05, k: .32, tief: [18000, 18000, .1], hall: 0},
  rechteck: {T: Array.from({length: 24}, (_, i) => i % 2 ? 0 : 1 / (i + 1)), form: [], an: .02, ab: .05, k: .16, tief: [9000, 9000, .1], hall: 0},
  saege: {T: saege(30, 1), form: [], an: .02, ab: .05, k: .14, tief: [9000, 9000, .1], hall: 0}
};
const VOKAL = {A: [[780, 1, 9], [1180, .62, 11], [2750, .22, 16], [3600, .10, 18]], E: [[400, 1, 8], [2050, .36, 16], [2700, .24, 18], [3600, .10, 18]], I: [[270, 1, 6], [2250, .26, 18], [3000, .24, 20], [3700, .10, 20]], O: [[400, 1, 7], [760, .50, 9], [2500, .06, 16], [3500, .04, 18]], U: [[290, 1, 6], [680, .22, 8], [2300, .03, 16], [3400, .02, 18]]};
const WELLEN = new WeakMap(); function welle(a, T) { let W = WELLEN.get(a); if (!W) WELLEN.set(a, W = new Map()); const s = T.join(); if (!W.has(s)) { const r = new Float32Array(T.length + 1), i = new Float32Array(T.length + 1); T.forEach((k, j) => { i[j + 1] = k; }); W.set(s, a.createPeriodicWave(r, i, {disableNormalization: true})); } return W.get(s); }
let RP = new WeakMap(); function rauschPuffer(a) { if (!RP.has(a)) { const b = a.createBuffer(1, SR * 2, SR), x = b.getChannelData(0), q = zufall(31); for (let i = 0; i < x.length; i++) x[i] = q() * 2 - 1; RP.set(a, b); } return RP.get(a); }

// ---------- Ein gehaltener Ton: läuft, bis man ihn loslässt ----------
function halte(o, art, f, k = 1, wann = 0, opt = {}) {
  const {a} = o, t = Math.max(wann, a.currentTime), F = art === 'stimme' ? {T: saege(34, .9), form: [], an: .07, ab: .12, vib: [5.3, 20, .3], luft: [.02, 2600, .6], k: .42, tief: [16000, 16000, .1], hall: .35} : FARBE[art], mit = a.createGain(), h = a.createGain(), Q = [], vf = []; h.gain.setValueAtTime(0, t); h.gain.linearRampToValueAtTime(F.k * k, t + F.an); if (opt.weich) h.gain.setTargetAtTime(F.k * k * .82, t + F.an, .25);
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .4; lp.frequency.setValueAtTime(F.tief[0], t); lp.frequency.exponentialRampToValueAtTime(F.tief[1] * (.55 + .45 * k), t + F.tief[2]); if (F.tief[3]) lp.frequency.setTargetAtTime(F.tief[3] * (.6 + .4 * k), t + F.tief[2], .12); let s = lp; for (const [q, g, d] of F.form) { const b = a.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = q; b.Q.value = g; b.gain.value = d; s.connect(b); s = b; } if (F.hoch) { const b = a.createBiquadFilter(); b.type = 'highpass'; b.frequency.value = F.hoch; s.connect(b); s = b; }
  if (art === 'stimme') { const su = a.createGain(); for (let i = 0; i < 4; i++) { const b = a.createBiquadFilter(), g = a.createGain(); b.type = 'bandpass'; s.connect(b).connect(g).connect(su); vf.push([b, g]); } s = su; }
  s.connect(h); h.connect(mit); mit.connect(o.bus); if (F.hall) { const g = a.createGain(); g.gain.value = F.hall; mit.connect(g).connect(o.hall); }
  const osz = (r, kk) => { const q = a.createOscillator(); q.setPeriodicWave(welle(a, F.T)); q.frequency.value = f * r; if (F.rutsch) { q.detune.setValueAtTime(F.rutsch, t); q.detune.linearRampToValueAtTime(0, t + F.an * 1.6); } if (kk === 1) q.connect(lp); else { const g = a.createGain(); g.gain.value = kk; q.connect(g).connect(lp); } q.start(t); Q.push([q, r]); return q; }; osz(1, 1); if (F.fuss) for (const [r, kk] of F.fuss) osz(r, kk);
  let vib = null; if (F.vib && !opt.gerade) { vib = a.createOscillator(); const g = a.createGain(); vib.frequency.value = F.vib[0]; g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(0, t + F.vib[2]); g.gain.linearRampToValueAtTime(F.vib[1], t + F.vib[2] + .5); vib.connect(g); for (const [q] of Q) g.connect(q.detune); vib.start(t); }
  let ns = null; if (F.luft) { ns = a.createBufferSource(); ns.buffer = rauschPuffer(a); ns.loop = true; const b = a.createBiquadFilter(), g = a.createGain(); b.type = 'bandpass'; b.frequency.value = F.luft[1]; b.Q.value = F.luft[2]; const l = F.luft[0] / F.k; g.gain.setValueAtTime(l * (F.spuck ? 1 + F.spuck * 60 : 2.2), t); g.gain.setTargetAtTime(l, t + .02, .035); ns.connect(b).connect(g).connect(h); ns.start(t); }
  const H = {art, f, hz(x, dt = .03) { H.f = x; for (const [q, r] of Q) q.frequency.setTargetAtTime(x * r, a.currentTime, dt); }, k(x, dt = .04) { h.gain.cancelScheduledValues(a.currentTime); h.gain.setTargetAtTime(F.k * x, a.currentTime, dt); }, hell(x) { lp.frequency.cancelScheduledValues(a.currentTime); lp.frequency.setTargetAtTime(x, a.currentTime, .05); }, vokal(v, dt = .06) { const V = VOKAL[v]; vf.forEach(([b, g], i) => { b.frequency.setTargetAtTime(V[i][0], a.currentTime, dt); b.Q.setTargetAtTime(V[i][2], a.currentTime, dt); g.gain.setTargetAtTime(V[i][1] * 1.6, a.currentTime, dt); }); },
    aus(w = 0) { const e = Math.max(w, a.currentTime, t + F.an); if (H.weg && e > H.ende - .03) return; H.weg = true; H.ende = e; h.gain.cancelScheduledValues(e); if (w > a.currentTime + .01) h.gain.setTargetAtTime(0, e, F.ab / 2.2); else { h.gain.setTargetAtTime(0, a.currentTime, F.ab / 2.2); } const z = e + F.ab * 4 + .1; for (const [q] of Q) q.stop(z); if (vib) vib.stop(z); if (ns) ns.stop(z); setTimeout(() => { try { mit.disconnect(); } catch (x) { /* egal */ } }, (z - a.currentTime + (F.hall ? .2 : .05)) * 1000); }};
  if (art === 'stimme') { const V = VOKAL[opt.vokal || 'A']; vf.forEach(([b, g], i) => { b.frequency.value = V[i][0]; b.Q.value = V[i][2]; g.gain.value = V[i][1] * 1.6; }); } return H;
}
// ---------- Ein angeschlagener oder gezupfter Ton: klingt von selber aus ----------
const DAUER = {klavier: 3.4, gitarre: 2.8, bass: 2.2, dose: 2.2, pan: 4.2, glocke: 5}, HALL = {klavier: .16, gitarre: .16, bass: .05, dose: .30, pan: .40, glocke: .35};
function schlag(o, art, m, k = 1, wann = 0, opt = {}) {
  const {a} = o, t = Math.max(wann, a.currentTime), f = hz(m), q = a.createBufferSource(), g = a.createGain(), lp = a.createBiquadFilter(); q.buffer = puffer(a, art + m, DAUER[art], x => RECHNE[art](x, f, m)); lp.type = 'lowpass'; lp.frequency.value = art === 'klavier' ? 900 + 9000 * k * k : art === 'gitarre' ? 1500 + 5500 * k : 16000; lp.Q.value = .3; g.gain.setValueAtTime(k * (opt.k || 1), t); q.connect(lp); let s = lp; if (opt.zerr) { const v = a.createWaveShaper(), n = 1025, c = new Float32Array(n), d = 1 + opt.zerr * 46; for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(x * d) / Math.tanh(d) * (.55 + .2 * (1 - opt.zerr)); } v.curve = c; v.oversample = '4x'; const b = a.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 3800; b.Q.value = .8; s.connect(v).connect(b); s = b; } if (art === 'gitarre' && !opt.elektrisch) for (const [ff, qq, d] of [[105, 3, 5], [205, 3, 4], [2600, 1, 3]]) { const b = a.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = ff; b.Q.value = qq; b.gain.value = d; s.connect(b); s = b; }
  s.connect(g); g.connect(o.bus); const h = a.createGain(); h.gain.value = HALL[art]; g.connect(h).connect(o.hall); q.start(t);
  return {art, f, hz() { /* bleibt */ }, k() { /* bleibt */ }, aus(w = 0) { if (art === 'pan' || art === 'dose' || art === 'glocke') return; const e = Math.max(w, a.currentTime); g.gain.cancelScheduledValues(e); g.gain.setValueAtTime(k * (opt.k || 1), e); g.gain.setTargetAtTime(0, e, art === 'klavier' ? .07 : .05); q.stop(e + .6); }};
}
function trommel(o, art, k = 1, wann = 0) { const {a} = o, t = Math.max(wann, a.currentTime), [d, r] = SCHLAG[art], q = a.createBufferSource(), g = a.createGain(), h = a.createGain(); q.buffer = puffer(a, 'x' + art, d, r); g.gain.value = k * .85; h.gain.value = .14; q.connect(g); g.connect(o.bus); g.connect(h).connect(o.hall); q.start(t); return {aus(w = 0) { g.gain.setTargetAtTime(0, Math.max(w, a.currentTime), .03); }}; }

const ZUPF = new Set(Object.keys(DAUER));
// Instrumente für die Tastatur: Name, was man hört, tiefster und höchster guter Ton
const INST = [['klavier', 'Klavier', 'Hammer trifft Saite', 21, 108], ['saxofon', 'Saxofon', 'Ein Rohrblatt schwingt', 49, 81], ['geige', 'Geige', 'Der Bogen reibt an der Saite', 55, 96], ['trompete', 'Trompete', 'Die Lippen schwingen', 52, 84], ['floete', 'Blockflöte', 'Luft trifft eine Kante', 60, 91], ['orgel', 'Orgel', 'Ein Wald aus Pfeifen', 36, 96], ['gitarre', 'Gitarre', 'Gezupfte Saite', 40, 84], ['pan', 'Handpan', 'Stahlschale, mit den Fingern gespielt', 50, 84], ['stimme', 'Stimme', 'Zwei Lippen im Hals', 45, 84], ['sinus', 'Reiner Ton', 'Nur ein einziger Ton, keine Obertöne', 36, 96]];

// ---------- Lieder (alle gemeinfrei): [Ton, Schläge]; 0 = Pause ----------
const TON = {c: 0, cis: 1, des: 1, d: 2, dis: 3, es: 3, e: 4, f: 5, fis: 6, ges: 6, g: 7, gis: 8, as: 8, a: 9, ais: 10, b: 10, h: 11};
const L = s => s.trim().split(/\s+/).map(x => { const [a, b] = x.split(':'); if (a === '-') return [0, +b || 1]; const m = /^([a-z]+)(\d)$/.exec(a); return [12 * (+m[2] + 1) + TON[m[1]], +b || 1]; });
const STERN = 'c4 c4 g4 g4 a4 a4 g4:2 f4 f4 e4 e4 d4 d4 c4:2';
const LIED = {
  freude: {n: 'Ode an die Freude', von: 'Ludwig van Beethoven, 1824', tempo: 138, T: L('fis4 fis4 g4 a4 a4 g4 fis4 e4 d4 d4 e4 fis4 fis4:1.5 e4:.5 e4:2 fis4 fis4 g4 a4 a4 g4 fis4 e4 d4 d4 e4 fis4 e4:1.5 d4:.5 d4:2')},
  jakob: {n: 'Bruder Jakob', von: 'Volkslied aus Frankreich', tempo: 132, T: L('f4 g4 a4 f4 f4 g4 a4 f4 a4 b4 c5:2 a4 b4 c5:2 c5:.5 d5:.5 c5:.5 b4:.5 a4 f4 c5:.5 d5:.5 c5:.5 b4:.5 a4 f4 f4 c4 f4:2 f4 c4 f4:2')},
  stille: {n: 'Stille Nacht', von: 'Franz Xaver Gruber, 1818', tempo: 126, T: L('g4:1.5 a4:.5 g4 e4:3 g4:1.5 a4:.5 g4 e4:3 d5:2 d5 h4:3 c5:2 c5 g4:3 a4:2 a4 c5:1.5 h4:.5 a4 g4:1.5 a4:.5 g4 e4:3 a4:2 a4 c5:1.5 h4:.5 a4 g4:1.5 a4:.5 g4 e4:3 d5:2 d5 f5:1.5 d5:.5 h4 c5:3 e5:3 c5:1.5 g4:.5 e4 g4:1.5 f4:.5 d4 c4:5')},
  elise: {n: 'Für Elise', von: 'Ludwig van Beethoven, 1810', tempo: 270, T: L('e5 dis5 e5 dis5 e5 h4 d5 c5 a4:2 - c4 e4 a4 h4:2 - e4 gis4 h4 c5:2 - e4 e5 dis5 e5 dis5 e5 h4 d5 c5 a4:2 - c4 e4 a4 h4:2 - e4 c5 h4 a4:4')},
  sterne: {n: 'Morgen kommt der Weihnachtsmann', von: 'Melodie aus Frankreich, um 1760', tempo: 126, T: L(STERN + ' g4 g4 f4 f4 e4 e4 d4:2 g4 g4 f4 f4 e4 e4 d4:2 ' + STERN)}
};

// ---------- Einfach spielen ----------
const ton = (art, m, k = .8, wann = 0, opt) => ZUPF.has(art) ? schlag(auf(), art, m, k, wann, opt) : halte(auf(), art, hz(m), k, wann, opt); // Ton nach Nummer (69 = Kammerton a)
function kurz(art, m, d = .5, k = .8, wann = 0, opt) { const {a} = auf(), t = Math.max(wann, a.currentTime), h = ton(art, m, k, t, opt); h.aus(t + d); return h; }
// Lied Ton für Ton (vorausgeplant, damit nichts stockt). fn(Ton oder 0, Nummer) meldet jeden Ton im richtigen Moment
let laeuft = null;
function liedStopp() { if (!laeuft) return; const l = laeuft; laeuft = null; clearInterval(l.uhr); l.H.forEach(h => h.aus()); l.zu && l.zu(false); }
function lied(id, {art = 'klavier', tempo, hoeher = 0, k = .75, fn, zu, schleife = false} = {}) {
  liedStopp(); const o = auf(), W = LIED[id], sch = 60 / (tempo || W.tempo), T = W.T, l = {id, art, H: [], zu, i: 0, t: o.a.currentTime + .12, M: []}; laeuft = l;
  const takt = () => { if (laeuft !== l) return; const j = o.a.currentTime; while (l.t < j + .35) { if (l.i >= T.length) { if (!schleife) break; l.i = 0; } const [m, d] = T[l.i], e = d * sch; if (m) { const h = ton(art, m + hoeher, k, l.t); h.aus(l.t + e * (ZUPF.has(art) ? 1.4 : .88)); l.H.push(h); if (l.H.length > 8) l.H.shift(); } l.M.push([l.t, m ? m + hoeher : 0, l.i]); l.t += e; l.i++; } while (l.M.length && l.M[0][0] <= j) { const q = l.M.shift(); fn && fn(q[1], q[2]); } if (l.i >= T.length && !l.M.length && j > l.t) { laeuft = null; clearInterval(l.uhr); zu && zu(true); } };
  l.uhr = setInterval(takt, 25); takt(); return l;
}
const Q = {f: null, z: null}; // Messwerte für Kurven: Welle (−1 … 1) und Spektrum (0 … 255)
function werte() { if (!AN.a) return null; if (!Q.z) { Q.z = new Float32Array(AN.mess.fftSize); Q.f = new Uint8Array(AN.mess.frequencyBinCount); } AN.mess.getFloatTimeDomainData(Q.z); AN.mess.getByteFrequencyData(Q.f); return Q; }
window.Klang = {hz, midi, name, NAMEN, INST, LIED, FARBE, VOKAL, ZUPF, AN, auf, leise, anlage, ton, kurz, lied, liedStopp, werte, get lauf() { return laeuft; }, halte: (...x) => halte(auf(), ...x), schlag: (...x) => schlag(auf(), ...x), trommel: (...x) => trommel(auf(), ...x), roh: {halte, schlag, trommel}, SCHLAG: Object.keys(SCHLAG), klemm};
})();
