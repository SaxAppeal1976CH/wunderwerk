// Startseite: Themen als Hologramme auf einem drehbaren Ring, das vorderste steht gross in der Mitte.
(function () {
'use strict';
const $ = (s, r = document) => r.querySelector(s), T = window.THEMEN, N = T.length, body = document.body, TS = window.TafelSeite;
const klemm = (x, a, b) => Math.max(a, Math.min(b, x)), stufe = (a, b, x) => { const t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const lager = {get(k, d) { try { const v = JSON.parse(localStorage.getItem('wissen.' + k)); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('wissen.' + k, JSON.stringify(v)); } catch (e) { /* ohne Speicher */ } }};
const ton = (() => { let ac = null; return (f, dauer = .35, laut = .05) => { try { if (localStorage.getItem('tafelrunde.ton2') === 'false') return; ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') { ac.resume().catch(() => {}); if (ac.state !== 'running') return; } const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dauer); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dauer + .02); } catch (e) { /* ohne Ton */ } }; })();
const mod = x => ((x + N / 2) % N + N) % N - N / 2;

// ---------- Masse ----------
const M = {};
// Winkel der Nachbarn auf dem Ring: normal, flach (Titel steht vorn zwischen den Themen), Hochformat
const WINKEL_N = [0, 18.5, 32.5, 48, 68, 105, 121, 133, 142.5, 150, 157], WINKEL_F = [0, 33, 50, 67, 88, 110, 122, 133, 142.5, 150, 157], WINKEL_H = [0, 20, 35, 52, 76, 105, 121, 133, 142.5, 150, 157]; let WINKEL = WINKEL_N;
const winkel = d => { const a = Math.abs(d), i = Math.min(9, Math.floor(a)), f = a - i, p = k => (k < 0 ? -WINKEL[-k] : WINKEL[Math.min(10, k)]), [q, r, s, t] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; return Math.sign(d) * (r + .5 * f * (s - q + f * (2 * q - 5 * r + 4 * s - t + f * (3 * (r - s) + t - q)))) * Math.PI / 180; };
function messen() {
  const W = M.W = innerWidth, H = M.H = innerHeight, hoch = M.hoch = H > W * 1.05; M.klein = Math.min(W, H) < 560 || W < 900; WINKEL = hoch ? WINKEL_H : H < 560 ? WINKEL_F : WINKEL_N;
  if (hoch) { // Hochformat: Kreis oben, Ring darunter, Titel und Zahlen ganz unten
    const v = M.v = Math.min(W / 780, H / 1500); M.CX = W / 2; M.item = klemm(W * .25, 84, 210); M.schrift = klemm(W * .036, 14, 27); const oben = Math.max(66, 130 * v), unten = M.item * 1.1 + M.schrift * 2.1 + klemm(W * .095, 32, 66) + klemm(W * .043, 16, 27) * 2.6 + klemm(W * .13, 50, 78) + klemm(W * .03, 10, 24) + klemm(W * .048, 17, 36) * 1.15 + klemm(W * .032, 13, 21) * 3.75 + 34; M.R = Math.min(W * .46, (H - oben - unten) / 2); M.mx = M.CX; M.my = oben + M.R; M.RX = W * .73; M.RY = Math.min(270, Math.max(H * .145, M.schrift * 9.6)); M.platte = M.my + M.R; M.CY = M.platte + M.item * .60 - M.RY * .94; M.titelY = M.CY + M.RY + M.item * .5 + M.schrift * 2.1;
  } else {
    const v = M.v = Math.min(H / 1080, W / 1500); M.CX = W / 2; const flach = M.flach = H < 560, frei = flach ? 58 : 188 * v; M.R = Math.min((H - frei - (flach ? 12 : 58 * v)) / 2, W * .235); M.mx = M.CX; M.my = (flach ? 10 : 32 * v) + M.R + Math.max(0, (H - frei - 2 * M.R - 90 * v) * .25); M.platte = M.my + M.R; M.item = flach ? klemm(H * .22, 70, 130) : 226 * v; M.schrift = Math.max(flach ? 14 : 16, (W < 1250 ? 23.5 : 27) * v); M.RX = Math.min(W * .5 - M.item * .36, H * (flach ? 1.1 : .97)); M.RY = Math.min(H * .218, W * .1225); M.CY = Math.min(M.platte - M.RY * (flach ? .72 : .85), H - 8 - M.schrift * 1.15 - M.item * .47 - M.RY * (flach ? .86 : .95)); M.titelY = flach ? H - 54 : M.platte + Math.max(18, 38 * v);
  }
  const s = document.documentElement.style; s.setProperty('--v', M.v + 'px'); body.classList.toggle('klein', M.klein); body.classList.toggle('hoch', hoch); body.classList.toggle('eng', W < 1250); body.classList.toggle('flach', !hoch && M.flach); body.classList.toggle('tisch', matchMedia('(pointer:coarse)').matches && Math.min(W, H) >= 760);
  const w = $('#wahl'), h2 = $('h2', w), los = $('#los'), satz = $('.satz', w); w.style.top = M.titelY + 'px'; w.style.display = !hoch && M.flach ? 'flex' : 'block'; w.style.cssText += ';justify-content:center;align-items:center;gap:14px'; h2.style.fontSize = (hoch ? klemm(W * .095, 32, 66) : M.flach ? klemm(W * .031, 21, 27) : Math.max(34, 62 * M.v)) + 'px';
  satz.style.cssText = hoch ? `font-size:${klemm(W * .043, 16, 27)}px;margin:${W * .014}px auto 0;max-width:88%;line-height:1.3` : ''; los.style.cssText = `height:${hoch ? klemm(W * .13, 50, 78) : M.flach ? 44 : Math.max(48, 62 * M.v)}px;padding:0 ${M.flach ? klemm(W * .022, 13, 20) : Math.max(26, 34 * M.v)}px;font-size:${hoch ? klemm(W * .046, 18, 30) : M.flach ? klemm(W * .021, 15, 18) : Math.max(18, 25 * M.v)}px;margin-top:${!hoch && M.flach ? 0 : hoch ? klemm(W * .03, 10, 24) : 16 * M.v}px`;
  const R = M.R, k = $('#kreis'), g = R * 2.2; k.style.cssText = `width:${g}px;height:${g}px;left:${M.mx - g / 2}px;top:${M.my - g / 2}px`; $('#mitte').style.transformOrigin = `${M.mx}px ${M.my}px`;
  const st = $('#staub'); st.width = st.height = Math.round(R * 2); st.style.cssText = `left:${M.mx - R}px;top:${M.my - R}px;width:${R * 2}px;height:${R * 2}px`;
  grundMalen(); bildLegen(); zahlenLegen(); lage();
}

// ---------- Tisch ----------
const bo = $('#boden'), bx = bo.getContext('2d'); let grund = null;
function grundMalen() {
  const {W, H, CX, RX, RY, R, my, platte} = M, d = M.d = Math.min(2, devicePixelRatio || 1), v = M.R / 420, PY = M.py = platte - 22 * v; bo.width = W * d; bo.height = H * d;
  grund = document.createElement('canvas'); grund.width = W * d; grund.height = H * d; const c = grund.getContext('2d'); c.scale(d, d); const F = M.F = RX / 880 * 1, ring = (r, a, w) => { c.beginPath(); c.ellipse(CX, PY, 880 * r * v * (M.hoch ? .9 : 1), 236 * r * v * (M.hoch ? .8 : 1), 0, 0, 7); c.strokeStyle = `rgba(60,200,255,${a})`; c.lineWidth = w; c.stroke(); };
  let g = c.createRadialGradient(CX, my + R * .3, 20, CX, my + R * .3, Math.max(W, H) * .62); g.addColorStop(0, '#08304c'); g.addColorStop(.42, '#051727'); g.addColorStop(1, '#02060d'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) ring(.10 + i * .048, .05 + .10 * (i % 5 === 0), 1); for (const [r, a] of [[.30, .9], [.335, .45], [1.12, .35]]) { c.shadowColor = '#35c8ff'; c.shadowBlur = 30 * v; ring(r, a, Math.max(1.4, 2.5 * v)); c.shadowBlur = 0; }
  g = c.createLinearGradient(0, my - R, 0, PY); g.addColorStop(0, 'rgba(40,160,255,0)'); g.addColorStop(.6, 'rgba(40,160,255,.06)'); g.addColorStop(1, 'rgba(90,220,255,.19)'); c.fillStyle = g; c.beginPath(); c.moveTo(CX - R, my - R); c.lineTo(CX + R, my - R); c.lineTo(CX + 250 * v, PY); c.ellipse(CX, PY, 250 * v, 72 * v, 0, 0, Math.PI); c.closePath(); c.fill();
  c.save(); c.translate(CX, PY); c.scale(1, .3); g = c.createRadialGradient(0, 0, 4, 0, 0, 300 * v); g.addColorStop(0, 'rgba(170,240,255,.75)'); g.addColorStop(.35, 'rgba(60,190,255,.28)'); g.addColorStop(1, 'rgba(40,160,255,0)'); c.fillStyle = g; c.fillRect(-300 * v, -300 * v, 600 * v, 600 * v); c.restore();
  M.v2 = v;
}
function bodenZeigen() { // Teilstriche drehen mit dem Ring
  const d = M.d, v = M.v2, a = 880 * v * (M.hoch ? .9 : 1), b = 236 * v * (M.hoch ? .8 : 1), dreh = -pos / N * Math.PI * 2; bx.setTransform(1, 0, 0, 1, 0, 0); bx.drawImage(grund, 0, 0); bx.setTransform(d, 0, 0, d, 0, 0); bx.lineWidth = 1.2; bx.strokeStyle = 'rgba(90,210,255,.34)'; bx.beginPath();
  for (let i = 0; i < 180; i++) { const w = i / 180 * Math.PI * 2 + dreh, p = i % 10 ? 1.14 : 1.12, q = 1.165, c = Math.cos(w), s = Math.sin(w); bx.moveTo(M.CX + c * a * p, M.py + s * b * p); bx.lineTo(M.CX + c * a * q, M.py + s * b * q); } bx.stroke();
}
{ let s = '<g class="teilung">'; for (let i = 0; i < 120; i++) { const w = i / 120 * Math.PI * 2, a = 1.014, b = i % 5 ? 1.026 : 1.043; s += `<path d="M${(Math.cos(w) * a).toFixed(4)} ${(Math.sin(w) * a).toFixed(4)}L${(Math.cos(w) * b).toFixed(4)} ${(Math.sin(w) * b).toFixed(4)}"/>`; } $('#kreis').innerHTML = s + '</g><circle r="1"/><rect x="-.825" y="-.650" width="1.650" height="1.650"/><g class="ecken">' + [[-.825, -.65], [.825, -.65], [-.825, 1], [.825, 1]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r=".009" style="stroke:none"/>`).join('') + '</g>'; }

// ---------- Ring ----------
const besucht = new Set(lager.get('besucht', [])); let pos = 0, ziel = 0, tempo = 0, zug = null, aktiv = -1, wach = true;
{ const z = lager.get('zuletzt', ''), i = T.findIndex(t => t.id === z); if (i > 0) pos = ziel = i; }
const IT = T.map((t, i) => { const e = document.createElement('div'); e.className = 'it' + (t.hin ? '' : ' bald'); e.innerHTML = `<img src="bilder/${t.b}-klein.webp" alt="" draggable="false"><span>${esc(t.k || t.n)}</span>`; e.dataset.i = i; $('#vorn').appendChild(e); return {e, img: e.firstChild, sp: e.lastChild, vorn: true, x: 0, y: 0, g: 0, o: 0}; });
let breitWahl = 0; // Breite von Titel und Knopf: Nachbarn weichen aus
function lage() {
  const {CX, CY, RX, RY, item, schrift, R, hoch, flach} = M;
  IT.forEach((q, i) => {
    const d = mod(i - pos), a = winkel(d), x = CX + Math.sin(a) * RX, z = Math.cos(a), y = CY + z * RY, k = (z + 1) / 2, g = item * (flach ? .28 + .72 * k : .40 + .60 * k), ad = Math.abs(d); let o = (.42 + .58 * k) * (T[i].hin ? 1 : .74) * stufe(.30, .92, ad) * (1 - stufe(8.3, 8.9, ad));
    if (hoch) o *= 1 - stufe(2.15, 2.7, ad); else { const nah = Math.hypot(x - M.mx, y - M.my) - R; if (z < .15) o *= stufe(-g * .1, g * .32, nah); }
    const f = Math.max(schrift * (.66 + .34 * k), 0), label = flach ? ad < 3.4 : f >= 12 || k > .5, vorn = z > -.05; if (vorn !== q.vorn) { q.vorn = vorn; $(vorn ? '#vorn' : '#hinten').appendChild(q.e); }
    q.x = x; q.y = y; q.g = g; q.o = o; q.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; q.e.style.opacity = o.toFixed(3); q.e.style.visibility = o < .02 ? 'hidden' : 'visible'; q.e.style.zIndex = Math.round(k * 100); q.img.style.transform = `scale(${(g / 200).toFixed(4)})`; let rueck = 0; if (hoch) { q.b = q.b || q.e.lastChild.textContent.length * .51; rueck = -Math.sign(d) * schrift * Math.max(0, 1 - Math.abs(ad - 1)); const halb = q.b * f * .5 + 3; rueck += Math.min(0, M.W - halb - x - rueck) + Math.max(0, halb - x - rueck); } else if (flach && breitWahl && ad < 1.9) { q.b = q.b || q.e.lastChild.textContent.length * .51; rueck = Math.sign(d) * Math.max(0, breitWahl / 2 + 12 + q.b * f * .5 - Math.abs(x - CX)) * Math.max(0, 1 - Math.abs(ad - 1) * 1.1); }
    q.sp.style.cssText = `top:${(g * .5 - g * .03).toFixed(1)}px;margin-left:${rueck.toFixed(1)}px;font-size:${f.toFixed(1)}px;${label ? '' : 'visibility:hidden'}`;
  });
  bodenZeigen();
}
const wahlMessen = () => { const a = $('#wahl h2').getBoundingClientRect(), b = $('#los').getBoundingClientRect(); breitWahl = Math.max(0, b.right - a.left); wach = true; };
const zu = i => { ziel = pos + mod(i - pos); tempo = 0; wach = true; };

// ---------- Mitte ----------
let bild = null, wartet = 0;
function bildLegen() { if (!bild) return; const {R, mx, my} = M, s = bild.classList.contains('leo') ? [1739, 1855, -869.7, -767].map(x => x * R / 1043) : [R * 1.5, R * 1.5, -R * .75, -R * .77]; bild.style.width = s[0] + 'px'; bild.style.height = s[1] + 'px'; bild.style.left = mx + s[2] + 'px'; bild.style.top = my + s[3] + 'px'; }
function zeigen(i, sofort) {
  if (i === aktiv) return; aktiv = i; const t = T[i], leo = t.id === 'koerper'; lager.set('zuletzt', t.id);
  if (bild) { const alt = bild; alt.classList.add('alt'); setTimeout(() => alt.remove(), 600); }
  const e = bild = document.createElement('div'); e.className = 'bild ' + (leo ? 'leo' : 'ding') + (sofort ? '' : ' neu'); e.innerHTML = leo ? '<img class="p2" src="bilder/vitruv-b.webp" alt=""><img class="p1" src="bilder/vitruv-a.webp" alt="">' : `<img src="bilder/${t.b}.webp" alt="">`; bildLegen(); $('#holo').appendChild(e); e.offsetWidth; const auf = () => e.classList.remove('neu'), im = e.lastChild; if (im.decode) im.decode().then(auf, auf); else auf(); setTimeout(auf, 900);
  body.classList.toggle('leonardo', leo); const w = $('#wahl'), z = $('#zahlen'), l = $('#linien'); w.classList.add('wechsel'); z.classList.add('weg'); l.classList.add('weg'); clearTimeout(wartet);
  wartet = setTimeout(() => { $('h2', w).textContent = innerWidth < 1000 && t.k || t.n; $('.satz', w).textContent = t.s; const b = $('#los'); b.classList.toggle('bald', !t.hin); $('span', b).textContent = t.hin ? 'Eintauchen' : 'Kommt bald'; wahlMessen(); w.classList.remove('wechsel'); z.innerHTML = t.z.map((q, k) => `<div class="zahl${k === 2 ? ' links' : ''}"><b>${esc(q[0])}</b><span>${esc(q[1])}</span></div>`).join(''); zahlenLegen(); z.classList.remove('weg'); l.classList.remove('weg'); }, sofort ? 0 : 260);
}
function zahlenLegen() {
  const Z = [...document.querySelectorAll('.zahl')], l = $('#linien'); if (Z.length < 3) return; const {W, H, R, mx, my, hoch, flach} = M; l.innerHTML = '';
  const stil = (e, s, b, k) => { e.style.cssText = s; e.firstChild.style.fontSize = b + 'px'; e.lastChild.style.fontSize = k + 'px'; e.lastChild.style.marginTop = b * .14 + 'px'; };
  if (hoch) { const y = $('#wahl').getBoundingClientRect(), o = M.titelY + $('#wahl').offsetHeight + klemm(H * .018, 8, 34), b = klemm(W * .048, 17, 36), w = W * .30; Z.forEach((e, i) => { stil(e, `left:${W * .5 + (i - 1) * W * .325 - w / 2}px;top:${o}px;width:${w}px;text-align:center`, b, klemm(W * .032, 13, 21)); }); const u = Math.max(...Z.map(e => e.offsetHeight)); $('#zahlen').style.display = y && o + u > H - 4 ? 'none' : ''; return; }
  $('#zahlen').style.display = ''; const re = mx + R * 1.14, platz = W - re - Math.max(14, W * .012), k = Math.min(1, platz / (R * .62)), b = klemm(46 * M.v * k, flach ? 19 : 20, 60), t = klemm(21 * M.v * k, 13.5, 26), y1 = flach ? Math.max(68, my - R * .62) : my - R * .67, Y1 = `left:${re}px;top:${y1}px;width:${platz}px`; stil(Z[0], Y1, b, t); const y2 = Math.max(y1 + Z[0].offsetHeight + (flach ? 6 : 14), my - R * .30);
  stil(Z[1], `left:${re}px;top:${y2}px;width:${platz}px`, b, t); stil(Z[2], `right:${W - (mx - R * 1.14)}px;top:${y2}px;width:${platz}px`, b, t);
  const leo = body.classList.contains('leonardo'), m1 = y1 + b * .5, m2 = y2 + b * .5, g = R * .035, rand = (y, s) => [mx + s * Math.sqrt(Math.max(0, R * R - (y - my) * (y - my))), y], [a, c, e] = leo ? [[.029, -.60], [.029, -.272], [-.114, -.238]].map(q => [mx + q[0] * R, my + q[1] * R]) : [rand(m1, 1), rand(m2, 1), rand(m2, -1)]; const oben = Math.max(my - R * .77, $('header nav').getBoundingClientRect().bottom + 6) - (flach ? R * .03 : 0);
  // Leonardo: Linien zu Gehirn, Herz und Rippen; sonst vom Kreis aus
  const d = leo ? [`M${a} L${mx + R * .22} ${oben} H${mx + R * .89} L${re - g * 2.2} ${m1} H${re - g}`, `M${c} L${c[0] + R * .16} ${m2} H${re - g}`, `M${e} L${e[0] - R * .08} ${m2} H${mx - R * 1.14 + g}`] : [`M${a} H${re - g}`, `M${c} H${re - g}`, `M${e} H${mx - R * 1.14 + g}`]; l.innerHTML = d.map(x => `<path pathLength="1" d="${x}"/>`).join('') + [a, c, e].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${Math.max(3, R * .0105)}"/>`).join('');
}

// ---------- Schwebeteilchen ----------
const sx = $('#staub').getContext('2d'), STAUB = Array.from({length: 64}, () => ({x: Math.random() * 1.5 - .75, y: Math.random(), v: .012 + Math.random() * .03, r: .5 + Math.random() * 1.3, a: .15 + Math.random() * .5})); let staubT = 0;
function staub(t) { if (t - staubT < 32) return; const dt = Math.min(.1, (t - staubT) / 1000); staubT = t; const g = sx.canvas.width; sx.clearRect(0, 0, g, g); sx.fillStyle = '#9fe8ff'; for (const p of STAUB) { p.y -= p.v * dt; if (p.y < 0) { p.y = 1; p.x = Math.random() * 1.5 - .75; } const e = Math.sin(p.y * Math.PI) * p.a; sx.globalAlpha = Math.max(0, e); sx.beginPath(); sx.arc(g / 2 + p.x * g / 2 * (1 - p.y * .35), p.y * g, p.r, 0, 7); sx.fill(); } sx.globalAlpha = 1; }

// ---------- Ablauf ----------
let letzte = 0, raste = 0;
function lauf(t) {
  const dt = Math.min(.05, (t - letzte) / 1000 || 0); letzte = t;
  if (!zug && wach) { if (Math.abs(tempo) > .6) { pos += tempo * dt; tempo *= Math.exp(-dt * 3.2); ziel = Math.round(pos + tempo * .12); } else { tempo = 0; const d = ziel - pos; pos += d * (1 - Math.exp(-dt * 7.5)); if (Math.abs(d) < .0015) { pos = ziel = ((Math.round(ziel) % N) + N) % N; wach = false; } } lage(); }
  const r = Math.round(pos); if (r !== raste) { raste = r; ton(660, .09, .018); }
  if (!zug && Math.abs(tempo) < 2.5 && Math.abs(pos - ziel) < .42 || aktiv < 0) zeigen(((Math.round(ziel) % N) + N) % N, aktiv < 0);
  if (!offen) staub(t); requestAnimationFrame(lauf);
}
const flaeche = [$('#boden'), $('#mitte'), $('#hinten'), $('#vorn')];
addEventListener('pointerdown', e => { if (offen || e.target.closest('button') || body.classList.contains('weg')) return; zug = {id: e.pointerId, x: e.clientX, y: e.clientY, p: pos, t: performance.now(), lx: e.clientX, lt: performance.now(), v: 0, weit: false}; tempo = 0; });
addEventListener('pointermove', e => { if (!zug || e.pointerId !== zug.id) return; const dx = e.clientX - zug.x; if (!zug.weit && Math.abs(dx) < 7) return; zug.weit = true; const t = performance.now(), s = M.RX * .30; pos = zug.p - dx / s; const dt = Math.max(4, t - zug.lt); zug.v = zug.v * .6 + (-(e.clientX - zug.lx) / s / dt * 1000) * .4; zug.lx = e.clientX; zug.lt = t; wach = true; lage(); });
const los = e => {
  if (!zug || e.pointerId !== zug.id) return; const z = zug; zug = null; if (z.weit) { tempo = performance.now() - z.lt < 90 ? klemm(z.v, -14, 14) : 0; ziel = Math.round(pos + tempo * .25); wach = true; return; }
  let b = -1, bd = 1e9; IT.forEach((q, i) => { if (q.o < .1) return; const dx = Math.abs(e.clientX - q.x), dy = e.clientY - q.y; if (dx < Math.max(30, q.g * .5) && dy > -q.g * .55 && dy < q.g * .5 + 34) { const d = Math.hypot(dx, dy) - (q.vorn ? 40 : 0); if (d < bd) { bd = d; b = i; } } });
  if (b >= 0) { ton(523); zu(b); } else if (Math.hypot(e.clientX - M.mx, e.clientY - M.my) < M.R * .9) eintauchen();
};
addEventListener('pointerup', los); addEventListener('pointercancel', e => { if (zug && e.pointerId === zug.id) { zug = null; ziel = Math.round(pos); wach = true; } });
let rad = 0; addEventListener('wheel', e => { if (offen) return; e.preventDefault(); const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; rad += d; if (Math.abs(rad) > 40) { zu(((Math.round(ziel) + Math.sign(rad)) % N + N) % N); rad = 0; } }, {passive: false});
addEventListener('keydown', e => { if (e.key === 'Escape') { blattZu(); return; } if (offen) return; if (e.key === 'ArrowRight') zu(((Math.round(ziel) + 1) % N + N) % N); else if (e.key === 'ArrowLeft') zu(((Math.round(ziel) - 1) % N + N) % N); else if (e.key === 'Enter') eintauchen(); });
function oeffnen(url, id) { besucht.add(id); lager.set('besucht', [...besucht]); lager.set('zuletzt', id); ton(784, .8); body.classList.add('weg'); setTimeout(() => { location.href = url; }, 480); }
function eintauchen() { const t = T[aktiv]; if (!t || body.classList.contains('weg')) return; if (t.hin) oeffnen(t.hin, t.id); else { ton(262); $('#los').animate([0, -6, 6, -4, 4, 0].map(x => ({transform: `translateX(${x}px)`})), {duration: 380}); } }
$('#los').addEventListener('click', eintauchen);
// zurück aus einem Thema (Browser holt die Seite aus dem Speicher): Überblendung wieder aufheben
addEventListener('pageshow', e => { if (e.persisted) body.classList.remove('weg'); });

// ---------- Blätter ----------
let offen = null; const blatt = $('#blatt'), KREUZ = '<button class="zu" aria-label="Schliessen"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
const auf = (name, html, voll) => { offen = name; blatt.innerHTML = `<div class="kasten${voll ? ' voll' : ''}">${html}</div>`; blatt.classList.add('da'); }, blattZu = () => { offen = null; blatt.classList.remove('da'); };
blatt.addEventListener('click', e => { if (e.target === blatt || e.target.closest('.zu')) { ton(392); blattZu(); return; } const b = e.target.closest('[data-hin]'); if (b) { oeffnen(b.dataset.hin, b.dataset.id); return; } const r = e.target.closest('[data-ring]'); if (r) { blattZu(); zu(+r.dataset.ring); } });
$('header nav').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ton(523); ({suche, quiz, entdeckt, wenden: () => { TS.wenden(); body.classList.add('laden'); setTimeout(() => location.reload(), 350); }})[b.dataset.a](); });

const glatt = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
function suche() {
  auf('suche', `<div class="kopf"><h3>Suchen</h3>${KREUZ}</div><div class="feld"><svg viewBox="0 0 24 24"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/></svg><input type="search" placeholder="Zum Beispiel Herz, Saturn oder Blauwal" autocomplete="off" autocorrect="off" spellcheck="false"></div><div class="innen liste"></div>`, true);
  const inp = $('input', blatt), li = $('.liste', blatt), D = window.SUCHE || [], zeile = (t, n, unter, hin) => `<button class="tr" ${hin ? `data-hin="${esc(hin)}" data-id="${t.id}"` : `data-ring="${T.indexOf(t)}"`}><img src="bilder/${t.b}-klein.webp" alt=""><span><b>${esc(n)}</b><small>${esc(unter)}</small></span>${hin ? '' : '<em>kommt bald</em>'}</button>`;
  const los = () => { const q = glatt(inp.value.trim()); let h = ''; if (!q) h = T.filter(t => t.hin).map(t => zeile(t, t.n, t.s, t.hin)).join('') + T.filter(t => !t.hin).map(t => zeile(t, t.n, t.s)).join('');
    else { const L = []; for (const t of T) { const n = glatt(t.n); if (n.includes(q) || glatt(t.s).includes(q)) L.push([n.startsWith(q) ? 0 : 3, zeile(t, t.n, t.s, t.hin)]); } for (const [id, n, z, u] of D) { const g = glatt(n), i = g.indexOf(q); if (i < 0) continue; const t = T.find(x => x.id === id); L.push([i === 0 ? 1 : /[^a-z]/.test(g[i - 1]) ? 2 : 4, zeile(t, n, u ? t.n + ' · ' + u : t.n, t.hin + '?zeige=' + encodeURIComponent(z))]); } L.sort((a, b) => a[0] - b[0]); h = L.slice(0, 40).map(x => x[1]).join('') || '<p class="leer">Dazu gibt es noch nichts.</p>'; } li.innerHTML = h; li.scrollTop = 0; };
  inp.addEventListener('input', los); los(); if (!matchMedia('(pointer:coarse)').matches) inp.focus();
}
function quiz() {
  const A = window.QUIZ || [], zuletzt = lager.get('quizAlt', []), L = A.map((q, i) => i).filter(i => !zuletzt.includes(i)).sort(() => Math.random() - .5).slice(0, 5); lager.set('quizAlt', [...zuletzt, ...L].slice(-Math.floor(A.length * .6))); let nr = 0; const erg = [];
  const punkte = () => `<div class="punkte">${L.map((_, i) => `<i class="${erg[i] == null ? '' : erg[i] ? 'j' : 'n'}"></i>`).join('')}</div>`;
  const frage = () => { const [id, f, r, g, falsch] = A[L[nr]], t = T.find(x => x.id === id), W = [r, ...falsch].sort(() => Math.random() - .5); auf('quiz', `<div class="kopf"><h3>${esc(t.n)}</h3>${punkte()}${KREUZ}</div><div class="innen"><p class="frage">${esc(f)}</p>${W.map(w => `<button class="ant">${esc(w)}</button>`).join('')}<div class="grund"></div></div>`);
    blatt.querySelectorAll('.ant').forEach(b => b.addEventListener('click', () => { if (erg[nr] != null) return; const ok = b.textContent === r; erg[nr] = ok; ton(ok ? 880 : 220, .5); blatt.querySelectorAll('.ant').forEach(x => { if (x.textContent === r) x.classList.add('gut'); }); if (!ok) b.classList.add('schlecht'); $('.punkte', blatt).outerHTML = punkte(); $('.grund', blatt).innerHTML = `<p>${esc(g)}</p><div class="knoepfe"><button class="haupt">${nr < L.length - 1 ? 'Nächste Frage' : 'Ergebnis'}</button></div>`; const h = $('.haupt', blatt); h.addEventListener('click', () => { nr++; if (nr < L.length) frage(); else ende(); }); h.scrollIntoView({block: 'nearest'}); })); };
  const ende = () => { const n = erg.filter(Boolean).length, best = Math.max(n, lager.get('quizBest', 0)); lager.set('quizBest', best); lager.set('quizRunden', lager.get('quizRunden', 0) + 1); auf('quiz', `<div class="kopf"><h3>Quiz</h3>${punkte()}${KREUZ}</div><div class="innen"><p class="wert">${n} von ${L.length}</p><p class="grund">${n === 5 ? 'Alles richtig.' : n >= 3 ? 'Gut gemacht.' : 'Beim nächsten Mal klappt es besser.'}</p><div class="knoepfe"><button class="haupt">Neue Fragen</button><button class="neben zu2">Fertig</button></div></div>`); $('.haupt', blatt).addEventListener('click', quiz); $('.zu2', blatt).addEventListener('click', blattZu); };
  frage();
}
function entdeckt() {
  const F = T.filter(t => t.hin), n = F.filter(t => besucht.has(t.id)).length, r = lager.get('quizRunden', 0);
  auf('entdeckt', `<div class="kopf"><h3>Entdeckt</h3><small>${n} von ${F.length} Themen</small>${KREUZ}</div><div class="innen">${r ? `<p class="leer" style="padding:0">Bestes Quiz: ${lager.get('quizBest', 0)} von 5</p>` : ''}<div class="gitter">${F.map(t => `<button class="fach ${besucht.has(t.id) ? 'da' : 'nein'}" data-hin="${t.hin}" data-id="${t.id}"><img src="bilder/${t.b}-klein.webp" alt="">${esc(t.n)}<small>${besucht.has(t.id) ? 'besucht' : 'noch neu'}</small></button>`).join('')}</div></div>`);
}

// ---------- Start ----------
let uhr = 0; addEventListener('resize', () => { clearTimeout(uhr); uhr = setTimeout(messen, 80); });
messen(); requestAnimationFrame(lauf); raste = Math.round(pos);
const da = () => { zahlenLegen(); requestAnimationFrame(() => body.classList.remove('laden')); window.__ready = true; };
Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1200))]).then(() => setTimeout(da, 60));
window.__start = {M, IT, zu, get pos() { return pos; }, get aktiv() { return T[aktiv].id; }, get wach() { return wach; }, suche, quiz, entdeckt, blattZu};
})();
