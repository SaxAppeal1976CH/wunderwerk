// Wissen · Schau: Erklärungen zum Ausprobieren (Bilder mit Reglern), gemeinsam für alle Themen. Inhalt kommt mit SchauLehre.setze(TH, F, I).
// TH: [[Kennung, Titel, Untertitel, () => HTML]], F: {Bild: {h, r: [Name, von, bis, Start, Text(v)], schritt, mal(x, w, h, v, t, S)}}, I: {Kennung: Zeichen}
(function () {
'use strict';
const PI = Math.PI, sin = Math.sin, cos = Math.cos, $ = (s, e) => e.querySelector(s), klemm = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, st = (a, b, v) => { const t = klemm((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const zufall = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const komma = (v, n = 1) => v.toFixed(n).replace(/\.0+$/, '').replace('.', ','), zahl = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
const rgb = (c, a = 1) => `rgba(${c.map(v => Math.round(v)).join(',')},${a})`, m3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), rund = (x, X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
const tab = (T, v) => { if (v <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (v <= T[i][0]) return mix(T[i - 1][1], T[i][1], (v - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T[T.length - 1][1]; };
const txt = (x, s, X, Y, {g = 15, f = '#dfe9ec', a = 'center', w = 500, b = 0} = {}) => { x.font = `${w} ${g}px Barlow,sans-serif`; x.textAlign = a; x.fillStyle = f; if (!b) { x.fillText(s, X, Y); return Y; } let z = '', y = Y; for (const q of s.split(' ')) { if (x.measureText(z + q).width > b && z) { x.fillText(z.trim(), X, y); y += g * 1.25; z = ''; } z += q + ' '; } x.fillText(z.trim(), X, y); return y; };
// Text, der sicher in die Breite passt: wird kleiner, bis er Platz hat
const passt = (x, s, X, Y, b, o = {}) => { let g = o.g || 16; do { x.font = `${o.w || 500} ${g}px Barlow,sans-serif`; if (x.measureText(s).width <= b) break; g -= .5; } while (g > 10); return txt(x, s, X, Y, {...o, g}); };
const verlauf = (x, w, h, ...F) => { const g = x.createLinearGradient(0, 0, 0, h); F.forEach((f, i) => g.addColorStop(i / (F.length - 1), f)); x.fillStyle = g; x.fillRect(0, 0, w, h); };
const pfeil = (x, a, b, c, d, f, l = 3) => { const w = Math.atan2(d - b, c - a), k = l * 3.2; x.strokeStyle = x.fillStyle = f; x.lineWidth = l; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, b); x.lineTo(c - cos(w) * k * .7, d - sin(w) * k * .7); x.stroke(); x.beginPath(); x.moveTo(c, d); x.lineTo(c - cos(w - .5) * k, d - sin(w - .5) * k); x.lineTo(c - cos(w + .5) * k, d - sin(w + .5) * k); x.fill(); };
const linie = (x, P, f, l = 2) => { x.strokeStyle = f; x.lineWidth = l; x.lineCap = x.lineJoin = 'round'; x.beginPath(); P.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.stroke(); };
const punkt = (x, X, Y, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); };
// zwei Textzeilen unten: gross und klein
const fuss = (x, w, h, a, b) => { x.fillStyle = 'rgba(4,16,26,.82)'; x.fillRect(0, h - 58, w, 58); passt(x, a, w / 2, h - 33, w - 24, {g: 18, w: 600, f: '#ffe9bd'}); passt(x, b, w / 2, h - 12, w - 24, {g: 14.5, f: '#c3d2d8'}); };

let TH = [], F = {}, I = {};
const LAUT = '<svg viewBox="0 0 24 24"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>';
const P = l => `<ul class="punkte">${l.map(q => `<li>${q}</li>`).join('')}</ul>`, fig = n => `<div class="fig" data-fig="${n}"></div>`, leute = l => `<ul class="leute">${l.map(([a, b, c]) => `<li><b><em>${a}</em>${b}</b><span>${c}</span></li>`).join('')}</ul>`;
const knopf = id => { const t = TH.find(q => q[0] === id); return `<li><button data-th="${id}"><svg viewBox="0 0 24 24"><path d="${I[id]}"/></svg><span><b>${t[1]}</b><small>${t[2]}</small></span></button></li>`; };
function starte(root) { // alle Bilder in der Tafel zum Leben erwecken
  for (const host of root.querySelectorAll('.fig')) {
    if (host.dataset.da) continue; host.dataset.da = 1; const f = F[host.dataset.fig], S = {}, r = f.r; host.innerHTML = '<canvas class="bild"></canvas>' + (r ? `<div class="regler"><label><span>${r[0]}</span><b></b></label><input type="range" min="${r[1]}" max="${r[2]}" step="${f.schritt || 'any'}" value="${r[3]}" aria-label="${r[0]}"></div>` : '');
    const c = $('canvas', host), x = c.getContext('2d'), inp = $('input', host), b = $('.regler b', host); let v = r ? r[3] : 0; if (r) { const lies = () => { v = +inp.value; b.textContent = r[4](v); }; inp.addEventListener('input', lies); lies(); }
    const t0 = performance.now(); let vor = t0; const mal = jetzt => { if (!host.isConnected) return; requestAnimationFrame(mal); const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = Math.round(f.h * (w > 700 ? 1.25 : w > 470 ? 1.1 : 1)); if (!w) return; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); c.style.height = h + 'px'; } S.dt = klemm((jetzt - vor) / 1000, 0, .05); vor = jetzt; x.setTransform(d, 0, 0, d, 0, 0); x.globalAlpha = 1; x.setLineDash([]); f.mal(x, w, h, v, Math.max(0, jetzt - t0) / 1000, S); }; requestAnimationFrame(mal);
  }
}
window.SchauLehre = {PI, sin, cos, klemm, mix, st, zufall, komma, zahl, rgb, m3, rund, tab, txt, passt, verlauf, pfeil, linie, punkt, fuss, P, fig, leute, knopf, starte,
  setze(a, b, c) { TH = a; F = b; I = c; }, get TH() { return TH; }, get F() { return F; }, get I() { return I; },
  uebersicht: () => `<div class="art">Zum Ausprobieren</div><h2>Erklärung</h2><ul class="themen">${TH.map(t => knopf(t[0])).join('')}</ul>`,
  seite: id => { const i = TH.findIndex(t => t[0] === id), t = TH[i], a = TH[(i + TH.length - 1) % TH.length], b = TH[(i + 1) % TH.length]; return `<div class="art">Erklärung</div><h2>${t[1]}</h2><button class="vorlesen" data-lies>${LAUT}<span>Vorlesen</span></button>${t[3]()}<button class="pille voll" data-th="">Alle Themen</button><div class="pfeile"><button class="pille" data-th="${a[0]}">‹ ${a[1]}</button><button class="pille" data-th="${b[0]}">${b[1]} ›</button></div>`; }};
})();
