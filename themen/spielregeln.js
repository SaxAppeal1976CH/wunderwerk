// Spielregeln zum Lernen: ein kleines Buch mit Kapiteln zu jedem Spiel.
// Erscheint als Knopf «Spielregeln» auf der Startkarte und als Eintrag im Menü ⋯ während der Partie.
// Wer oben am Tisch sitzt, bekommt das Buch zu sich gedreht.
(function () {
'use strict';

// ---------- kleine Bausteine für Text und Bilder ----------
const ul = (...li) => '<ul>' + li.map(x => `<li>${x}</li>`).join('') + '</ul>';
const tab = (kopf, zeilen) => '<table class="rg-tab">' + (kopf ? '<tr>' + kopf.map(k => `<th>${k}</th>`).join('') + '</tr>' : '') +
  zeilen.map(z => '<tr>' + z.map((c, i) => `<td${i === 0 ? ' class="rg-n"' : ''}>${c}</td>`).join('') + '</tr>').join('') + '</table>';
const bild = (svg, txt) => `<figure class="rg-bild">${svg}${txt ? `<figcaption>${txt}</figcaption>` : ''}</figure>`;

// Brettausschnitt: n×n Felder, Figuren/Steine, Zielpunkte und Pfeile
function gitter(n, teile, pfeile = [], nurDunkel = false) {
  const S = 40, W = n * S;
  let s = `<svg viewBox="-6 -6 ${W + 12} ${W + 12}" aria-hidden="true"><rect x="-6" y="-6" width="${W + 12}" height="${W + 12}" rx="6" fill="#3a2010"/>`;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dunkel = (x + y) % 2 === 1;
    s += `<rect x="${x * S}" y="${y * S}" width="${S}" height="${S}" fill="${dunkel ? '#8a5a32' : '#ead2a4'}"/>`;
  }
  s += `<rect x="0" y="0" width="${W}" height="${W}" fill="none" stroke="#e0b44c" stroke-width="1.5"/>`;
  const mx = x => x * S + S / 2;
  pfeile.forEach(([a, b, c, d]) => {
    s += `<path d="M${mx(a)} ${mx(b)}L${mx(c)} ${mx(d)}" stroke="#c0392b" stroke-width="4" stroke-linecap="round" marker-end="url(#rgPf)" opacity=".9"/>`;
  });
  teile.forEach(t => {
    const x = mx(t.x), y = mx(t.y);
    if (t.t === 'ziel') s += `<circle cx="${x}" cy="${y}" r="7" fill="#2e8b57" stroke="#fff" stroke-width="1.5"/>`;
    else if (t.t === 'land') s += `<circle cx="${x}" cy="${y}" r="14" fill="none" stroke="#e0b44c" stroke-width="3" stroke-dasharray="5 4"/>`;
    else if (t.t === 'w' || t.t === 'b') s += `<circle cx="${x}" cy="${y}" r="15" fill="${t.t === 'w' ? '#f4e6c4' : '#3a2416'}" stroke="${t.t === 'w' ? '#a88654' : '#120904'}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="8" fill="none" stroke="${t.t === 'w' ? '#c9ab78' : '#6b4a33'}" stroke-width="1.2"/>` + (t.x2 ? `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="16" fill="#c0392b">×</text>` : '');
    else if (t.img) s += `<image href="${t.img}" x="${x - 30}" y="${y - 36}" width="60" height="60"/>`;
    else s += `<text x="${x}" y="${y + 12}" text-anchor="middle" font-size="34" fill="#1d120a">${t.s}</text>`;
  });
  return s + '<defs><marker id="rgPf" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker></defs></svg>';
}
// Mühle-Brett mit einer geschlossenen Mühle
function muehleBild() {
  const P = [[0, 0], [3, 0], [6, 0], [1, 1], [3, 1], [5, 1], [2, 2], [3, 2], [4, 2], [0, 3], [1, 3], [2, 3], [4, 3], [5, 3], [6, 3], [2, 4], [3, 4], [4, 4], [1, 5], [3, 5], [5, 5], [0, 6], [3, 6], [6, 6]];
  const k = v => 14 + v * 32;
  let s = '<svg viewBox="0 0 220 220" aria-hidden="true"><rect width="220" height="220" rx="8" fill="#ead2a4"/>';
  for (const r of [0, 1, 2]) s += `<rect x="${k(r)}" y="${k(r)}" width="${(6 - 2 * r) * 32}" height="${(6 - 2 * r) * 32}" fill="none" stroke="#5a3a18" stroke-width="2.5"/>`;
  s += `<path d="M${k(3)} ${k(0)}V${k(2)}M${k(3)} ${k(4)}V${k(6)}M${k(0)} ${k(3)}H${k(2)}M${k(4)} ${k(3)}H${k(6)}" stroke="#5a3a18" stroke-width="2.5"/>`;
  P.forEach(([x, y]) => { s += `<circle cx="${k(x)}" cy="${k(y)}" r="4" fill="#5a3a18"/>`; });
  s += `<rect x="${k(0) - 14}" y="${k(0) - 14}" width="${6 * 32 + 28}" height="28" rx="14" fill="none" stroke="#e0a020" stroke-width="3"/>`;
  [[0, 0], [3, 0], [6, 0]].forEach(([x, y]) => { s += `<circle cx="${k(x)}" cy="${k(y)}" r="11" fill="#f4e6c4" stroke="#a88654" stroke-width="2"/>`; });
  [[1, 3], [5, 5], [3, 4]].forEach(([x, y]) => { s += `<circle cx="${k(x)}" cy="${k(y)}" r="11" fill="#3a2416" stroke="#120904" stroke-width="2"/>`; });
  return s + '</svg>';
}
// Halma: Sprungkette über eine Reihe Löcher
function halmaBild() {
  let s = '<svg viewBox="0 0 300 120" aria-hidden="true"><rect width="300" height="120" rx="10" fill="#ead2a4"/>';
  const x = i => 30 + i * 40;
  for (let i = 0; i < 7; i++) s += `<circle cx="${x(i)}" cy="80" r="11" fill="#c9a46a"/>`;
  [[1, '#2f7fd0'], [3, '#d8473d']].forEach(([i, f]) => { s += `<circle cx="${x(i)}" cy="80" r="11" fill="${f}" stroke="#0005"/>`; });
  s += `<circle cx="${x(0)}" cy="80" r="11" fill="#3d9a5b" stroke="#0005"/><circle cx="${x(4)}" cy="80" r="13" fill="none" stroke="#e0a020" stroke-width="3" stroke-dasharray="5 4"/>`;
  s += `<path d="M${x(0)} 66Q${x(1)} 22 ${x(2)} 64M${x(2)} 66Q${x(3)} 22 ${x(4)} 64" fill="none" stroke="#c0392b" stroke-width="3.5" marker-end="url(#rgPf2)"/>`;
  return s + '<defs><marker id="rgPf2" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker></defs></svg>';
}
// Carrom: Brett von oben mit Grundlinie, Schussstein und Weg in die Tasche
function carromBild() {
  let s = '<svg viewBox="0 0 220 220" aria-hidden="true"><rect width="220" height="220" rx="12" fill="#3a1d0c"/><rect x="16" y="16" width="188" height="188" fill="#ead2a4"/>';
  [[24, 24], [196, 24], [24, 196], [196, 196]].forEach(([x, y]) => { s += `<circle cx="${x}" cy="${y}" r="9" fill="#120904"/>`; });
  s += '<rect x="50" y="168" width="120" height="10" rx="5" fill="#d8473d" opacity=".35"/><path d="M50 173H170" stroke="#2b1a10" stroke-width="1.5"/>';
  s += '<circle cx="110" cy="110" r="34" fill="none" stroke="#2b1a10" stroke-width="1.5"/>';
  s += '<path d="M92 173L140 92" stroke="#2b1a10" stroke-width="2" stroke-dasharray="4 4"/><path d="M146 84L188 36" stroke="#c0392b" stroke-width="2.5" stroke-dasharray="4 4" marker-end="url(#rgPf3)"/>';
  s += '<circle cx="146" cy="84" r="7" fill="#f4e6c4" stroke="#a88654" stroke-width="1.5"/><circle cx="110" cy="110" r="7" fill="#c0392b"/><circle cx="96" cy="104" r="7" fill="#3a2416"/><circle cx="102" cy="122" r="7" fill="#f4e6c4" stroke="#a88654"/>';
  s += '<circle cx="92" cy="173" r="10" fill="#fffdf6" stroke="#4060a0" stroke-width="2"/><path d="M92 173L81 191" stroke="#2b1a10" stroke-width="1.5" opacity=".5"/><circle cx="81" cy="192" r="5" fill="#e0b44c"/>';
  return s + '<defs><marker id="rgPf3" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker></defs></svg>';
}
// Vier in einer Reihe: 7×6-Rahmen mit einer schrägen Viererlinie
function vierBild() {
  const S = 30, X = c => 22 + c * S, Y = r => 22 + (5 - r) * S;
  const B = {'1,0': 1, '2,1': 1, '3,2': 1, '4,3': 1, '2,0': 2, '3,0': 2, '3,1': 2, '4,0': 2, '4,1': 1, '4,2': 2, '5,0': 1};
  let s = `<svg viewBox="0 0 ${14 + 7 * S + 14} ${14 + 6 * S + 14}" aria-hidden="true"><rect width="${28 + 7 * S}" height="${28 + 6 * S}" rx="10" fill="#8a5a32"/>`;
  for (let c = 0; c < 7; c++) for (let r = 0; r < 6; r++) {
    const p = B[c + ',' + r];
    s += `<circle cx="${X(c)}" cy="${Y(r)}" r="11.5" fill="${p === 1 ? '#f4e6c4' : p === 2 ? '#a8352a' : '#2a160b'}" stroke="${p === 1 ? '#a88654' : p === 2 ? '#5e1009' : '#1a0c05'}" stroke-width="1.5"/>`;
  }
  return s + `<path d="M${X(1) - 8} ${Y(0) + 8}L${X(4) + 8} ${Y(3) - 8}" stroke="#e0a020" stroke-width="4" stroke-linecap="round" opacity=".9"/></svg>`;
}
// Go-Ausschnitt: n×n Kreuzungen; b = schwarz, w = weiss, f = Freiheit/Auge (grün)
function goBild(n, teile) {
  const S = 34, W = (n - 1) * S, M = 22;
  let s = `<svg viewBox="${-M} ${-M} ${W + 2 * M} ${W + 2 * M}" aria-hidden="true"><rect x="${-M}" y="${-M}" width="${W + 2 * M}" height="${W + 2 * M}" rx="6" fill="#dcae63"/>`;
  for (let i = 0; i < n; i++) s += `<path d="M${i * S} 0V${W}M0 ${i * S}H${W}" stroke="#3a2410" stroke-width="1.4"/>`;
  teile.forEach(t => {
    const x = t.x * S, y = t.y * S;
    if (t.t === 'b') s += `<circle cx="${x}" cy="${y}" r="15" fill="#1d1d20"/>`;
    else if (t.t === 'w') s += `<circle cx="${x}" cy="${y}" r="15" fill="#f6f3ea" stroke="#9b917c" stroke-width="1"/>`;
    else if (t.t === 'f') s += `<circle cx="${x}" cy="${y}" r="6" fill="#2e8b57" stroke="#fff" stroke-width="1.5"/>`;
  });
  return s + '</svg>';
}
// Kalaha-Skizze: unten = eigene Reihe (links → rechts), oben = Gegner; Schatz rechts eigener, links Gegner
function kalahaBild(unten, oben, su, so, mark, pfeil) {
  const px = j => 70 + j * 36;
  let s = '<svg viewBox="0 0 320 124" aria-hidden="true"><rect x="2" y="6" width="316" height="112" rx="50" fill="#7a4a22"/>';
  s += '<ellipse cx="27" cy="62" rx="16" ry="42" fill="#3c200c"/><ellipse cx="293" cy="62" rx="16" ry="42" fill="#3c200c"/>';
  s += `<text x="27" y="67" text-anchor="middle" font-size="15" font-weight="700" fill="#f6e2a8">${so}</text><text x="293" y="67" text-anchor="middle" font-size="15" font-weight="700" fill="#f6e2a8">${su}</text>`;
  for (let j = 0; j < 6; j++) {
    s += `<circle cx="${px(j)}" cy="40" r="14" fill="#3c200c"/><text x="${px(j)}" y="45" text-anchor="middle" font-size="13" font-weight="700" fill="#f6e2a8">${oben[5 - j]}</text>`;
    s += `<circle cx="${px(j)}" cy="84" r="14" fill="#3c200c"${mark === j ? ' stroke="#e0b44c" stroke-width="3"' : ''}/><text x="${px(j)}" y="89" text-anchor="middle" font-size="13" font-weight="700" fill="#f6e2a8">${unten[j]}</text>`;
  }
  if (pfeil) s += `<path d="${pfeil}" fill="none" stroke="#c0392b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  return s + '</svg>';
}
// Wikinger-Schach-Skizze: Ausschnitt w×h Felder; t: a = Angreifer, v = Verteidiger, k = König, x = geschlagen, z = Zielpunkt, e = Burg/Thron
function taflBild(w, h, teile, pfeil) {
  const S = 34, M = 8;
  let s = `<svg viewBox="${-M} ${-M} ${w * S + 2 * M} ${h * S + 2 * M}" aria-hidden="true"><rect x="${-M}" y="${-M}" width="${w * S + 2 * M}" height="${h * S + 2 * M}" rx="6" fill="#3b2414"/><rect x="0" y="0" width="${w * S}" height="${h * S}" fill="#cba572"/>`;
  for (let i = 0; i <= w; i++) s += `<path d="M${i * S} 0V${h * S}" stroke="#5a2e10" stroke-width="1.2"/>`;
  for (let i = 0; i <= h; i++) s += `<path d="M0 ${i * S}H${w * S}" stroke="#5a2e10" stroke-width="1.2"/>`;
  teile.forEach(t => {
    const x = t.x * S + S / 2, y = t.y * S + S / 2;
    if (t.t === 'e') s += `<rect x="${x - 13}" y="${y - 13}" width="26" height="26" fill="rgba(70,30,8,.4)" stroke="#c99a40" stroke-width="1.6"/><path d="M${x} ${y - 8}L${x + 8} ${y}L${x} ${y + 8}L${x - 8} ${y}Z" fill="none" stroke="#c99a40" stroke-width="1.4"/>`;
    else if (t.t === 'a') s += `<circle cx="${x}" cy="${y}" r="12" fill="#2a2826" stroke="#b8824a" stroke-width="1.6"/>`;
    else if (t.t === 'v') s += `<circle cx="${x}" cy="${y}" r="12" fill="#f4ead2" stroke="#8f7347" stroke-width="1.6"/>`;
    else if (t.t === 'k') s += `<circle cx="${x}" cy="${y}" r="14" fill="#fbf3dd" stroke="#a77a28" stroke-width="2"/><path d="M${x - 7} ${y + 5}L${x - 8} ${y - 4}L${x - 3.5} ${y}L${x} ${y - 7}L${x + 3.5} ${y}L${x + 8} ${y - 4}L${x + 7} ${y + 5}Z" fill="#d6a648" stroke="#6b4512" stroke-width="1"/>`;
    else if (t.t === 'x') s += `<path d="M${x - 9} ${y - 9}L${x + 9} ${y + 9}M${x + 9} ${y - 9}L${x - 9} ${y + 9}" stroke="#c0392b" stroke-width="4" stroke-linecap="round"/>`;
    else if (t.t === 'z') s += `<circle cx="${x}" cy="${y}" r="5" fill="#e0b44c" stroke="#5a3a0c" stroke-width="1"/>`;
  });
  if (pfeil) s += `<path d="${pfeil}" fill="none" stroke="#c0392b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  return s + '</svg>';
}
// Domino-Skizze: Steine in einer Reihe; [a, b] waagrecht, Pasch [a, a] quer; x = Ziehen-Symbol
function dominoBild(steine, notiz) {
  const AU = {0: [], 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]]};
  const hW = 30;
  let x = 10, inner = '';
  const augen = (v, cx, cy, quer) => AU[v].map(([i, j]) => `<circle cx="${cx + (quer ? j : i) * 8 - 8}" cy="${cy + (quer ? i : j) * 8 - 8}" r="3" fill="#1a1410"/>`).join('');
  steine.forEach(([a, b]) => {
    if (a === b) {
      inner += `<rect x="${x}" y="8" width="${hW}" height="${2 * hW}" rx="5" fill="#f4ead2" stroke="#8d7a55" stroke-width="1.5"/><path d="M${x + 4} ${8 + hW}H${x + hW - 4}" stroke="#7a6440" stroke-width="1.5"/>`;
      inner += augen(a, x + hW / 2, 8 + hW / 2) + augen(b, x + hW / 2, 8 + hW * 1.5);
      x += hW + 2;
    } else {
      inner += `<rect x="${x}" y="${8 + hW / 2}" width="${2 * hW}" height="${hW}" rx="5" fill="#f4ead2" stroke="#8d7a55" stroke-width="1.5"/><path d="M${x + hW} ${8 + hW / 2 + 4}V${8 + hW * 1.5 - 4}" stroke="#7a6440" stroke-width="1.5"/>`;
      inner += augen(a, x + hW / 2, 8 + hW, true) + augen(b, x + hW * 1.5, 8 + hW, true);
      x += 2 * hW + 2;
    }
  });
  const W = x + 8 + (notiz ? 70 : 0);
  if (notiz) inner += `<text x="${x + 6}" y="${8 + hW + 5}" font-size="15" font-weight="700" fill="#c0392b">${notiz}</text>`;
  return `<svg viewBox="0 0 ${W} ${2 * hW + 16}" aria-hidden="true"><rect x="0" y="0" width="${W}" height="${2 * hW + 16}" rx="8" fill="#1f4d36"/>${inner}</svg>`;
}
// Leiterspiel-Skizze: zwei Reihen à 5 Felder, Leiter 2 → 9, Rutsche 7 → 4
function leiterBild() {
  const W = 52, H = 52, x0 = 10, y0 = 10, mitte = (c, r) => [x0 + c * W + W / 2, y0 + r * H + H / 2];
  let s = `<svg viewBox="0 0 ${x0 * 2 + 5 * W + 90} ${y0 * 2 + 2 * H}" aria-hidden="true"><rect x="0" y="0" width="${x0 * 2 + 5 * W}" height="${y0 * 2 + 2 * H}" rx="10" fill="#4a2c16"/>`;
  for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) {
    const nr = r === 1 ? c + 1 : 10 - c;
    s += `<rect x="${x0 + c * W}" y="${y0 + r * H}" width="${W}" height="${H}" fill="${(r + c) % 2 ? '#d2ab72' : '#e2c08a'}" stroke="#7a5228" stroke-width="1"/>`;
    s += `<text x="${x0 + c * W + 5}" y="${y0 + r * H + 14}" font-size="12" font-weight="600" fill="#6b4520">${nr}</text>`;
  }
  const [ax, ay] = mitte(1, 1), [bx, by] = mitte(1, 0);
  s += `<path d="M${ax - 9} ${ay + 8}L${bx - 9} ${by - 8}M${ax + 9} ${ay + 8}L${bx + 9} ${by - 8}" stroke="#7a4a1e" stroke-width="4" stroke-linecap="round"/>`;
  for (let y = by - 2; y < ay + 6; y += 10) s += `<path d="M${ax - 9} ${y}H${ax + 9}" stroke="#a8713a" stroke-width="3" stroke-linecap="round"/>`;
  const [cx, cy] = mitte(3, 0), [dx, dy] = mitte(3, 1);
  s += `<path d="M${cx} ${cy}C${cx + 18} ${cy + 18} ${dx - 18} ${dy - 18} ${dx} ${dy}" fill="none" stroke="#8f2219" stroke-width="13" stroke-linecap="round"/>`;
  s += `<path d="M${cx} ${cy}C${cx + 18} ${cy + 18} ${dx - 18} ${dy - 18} ${dx} ${dy}" fill="none" stroke="#e0675a" stroke-width="8" stroke-linecap="round"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="9" fill="none" stroke="#8f2219" stroke-width="2.5"/>`;
  const lx = x0 * 2 + 5 * W + 8;
  s += `<text x="${lx}" y="${y0 + 34}" font-size="14" font-weight="700" fill="#3d8a3d">Leiter:</text><text x="${lx}" y="${y0 + 50}" font-size="13" fill="#3d8a3d">2 → 9 hinauf</text>`;
  s += `<text x="${lx}" y="${y0 + 78}" font-size="14" font-weight="700" fill="#c0392b">Rutsche:</text><text x="${lx}" y="${y0 + 94}" font-size="13" fill="#c0392b">7 → 4 hinunter</text>`;
  return s + '</svg>';
}
// Solitär-Skizze: drei Löcher in einer Reihe – Kugel, Kugel, frei – und der Sprung
function solitaerBild(teile) {
  const W = 300, H = 112, xs = [60, 150, 240];
  let s = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><rect x="8" y="28" width="${W - 16}" height="${H - 36}" rx="38" fill="#9a6436" stroke="#3a1f0c" stroke-width="2"/>`;
  teile.forEach((t, i) => {
    const x = xs[i], y = 70;
    s += `<circle cx="${x}" cy="${y}" r="17" fill="#2a1408"/>`;
    if (t === 'k' || t === 'x') s += `<circle cx="${x}" cy="${y}" r="15" fill="${t === 'x' ? '#c2364a' : '#2f62c9'}"/><circle cx="${x - 5}" cy="${y - 6}" r="4.5" fill="#fff" fill-opacity=".8"/>`;
    if (t === 'x') s += `<path d="M${x - 9} ${y - 9}L${x + 9} ${y + 9}M${x + 9} ${y - 9}L${x - 9} ${y + 9}" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>`;
    if (t === 'z') s += `<circle cx="${x}" cy="${y}" r="20" fill="none" stroke="#ffd76a" stroke-width="3" stroke-dasharray="5 4"/>`;
  });
  s += `<path d="M${xs[0]} 46Q150 0 ${xs[2] - 6} 44" fill="none" stroke="#3d8a3d" stroke-width="4" stroke-linecap="round"/><path d="M${xs[2] - 20} 34L${xs[2] - 5} 45L${xs[2] - 23} 49" fill="none" stroke="#3d8a3d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  return s + '</svg>';
}
// Patience-Skizze: eine Reihe absteigend rot/schwarz und eine Ablage mit Ass und Zwei
function patienceBild() {
  const karte = (x, y, rang, sym, rot, w = 46, h = 64) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="6" fill="#fffaf0" stroke="#bfa57a" stroke-width="1.5"/>` +
    `<text x="6" y="17" font-size="15" font-weight="700" font-family="Barlow, Georgia, serif" fill="${rot ? '#bf1f2f' : '#1b1714'}">${rang}</text><text x="${w - 7}" y="17" font-size="14" text-anchor="end" fill="${rot ? '#bf1f2f' : '#1b1714'}">${sym}</text></g>`;
  let s = '<svg viewBox="0 0 300 170" aria-hidden="true"><rect width="300" height="170" rx="12" fill="#1f4d31"/>';
  s += karte(20, 14, 'K', '♠', false) + karte(20, 38, 'D', '♥', true) + karte(20, 62, 'B', '♣', false) + karte(20, 86, '10', '♦', true);
  s += `<rect x="200" y="14" width="46" height="64" rx="6" fill="none" stroke="rgba(235,215,160,.5)" stroke-dasharray="4 3"/>` + karte(200, 14, 'A', '♥', true) + karte(206, 22, '2', '♥', true);
  s += '<text x="74" y="150" font-size="13" fill="#e9d3a0">Reihe: absteigend, rot auf schwarz</text><text x="186" y="104" font-size="13" fill="#e9d3a0">Ablage: Ass, 2, 3 …</text>';
  return s + '</svg>';
}
// Planeten-Duell: Skizze mit zwei Stationen, einem Planeten und der gebogenen Flugbahn
function planetenBild() {
  return '<svg viewBox="0 0 300 150" aria-hidden="true"><rect width="300" height="150" rx="12" fill="#0a1030"/>' +
    [[20, 20], [60, 120], [120, 18], [200, 130], [255, 30], [280, 95], [95, 60]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2" fill="#9fc4ff"/>`).join('') +
    '<circle cx="150" cy="84" r="24" fill="#d98a4a"/><path d="M128 76h44M126 88h48M131 98h38" stroke="#7a3a1c" stroke-width="4" opacity=".6"/>' +
    '<path d="M34 112C70 40 150 18 196 44 232 64 250 88 264 108" fill="none" stroke="#3ee6ff" stroke-width="3" stroke-dasharray="1 8" stroke-linecap="round"/>' +
    '<path d="M34 112L56 74" stroke="#3ee6ff" stroke-width="4"/><path d="M61 65l1 14-12-7z" fill="#3ee6ff"/>' +
    '<circle cx="32" cy="116" r="9" fill="none" stroke="#3ee6ff" stroke-width="4"/><circle cx="268" cy="114" r="9" fill="none" stroke="#ff5fd2" stroke-width="4"/></svg>';
}
const knopf = t => `<span class="rg-kn">${t}</span>`;
const FIG = n => `figuren/w_${n}.webp?v=staunton2`;
const fig = (n, t) => `<span class="rg-fz"><img class="rg-fig" src="${FIG(n)}" alt="">${t}</span>`;

// ---------- Inhalte ----------
const R = {
roboter: {titel: 'Roboter-Labor', kapitel: [
  {t: 'So geht es', h: ul(
    'Der Roboter soll ins <b>grüne Tor</b>. Er macht genau das, was in deinem <b>Programm</b> steht, Baustein für Baustein.',
    'Ein Tipp auf einen Baustein legt ihn an die blinkende Stelle. Du kannst ihn auch <b>ziehen</b>, verschieben und zum Löschen hinausziehen.',
    'Tippe auf <b>Start</b> und schau zu. Der Baustein, der gerade läuft, leuchtet. Geht etwas schief, blinkt er rot.',
    'Liegen <b>Kristalle</b> auf dem Weg, öffnet das Tor erst, wenn alle eingesammelt sind.')},
  {t: 'Bausteine', h: ul(
    '<b>Geradeaus</b>: ein Feld weiter. <b>Links</b> und <b>Rechts</b>: am Ort drehen, aus Sicht des Roboters.',
    '<b>Hüpfen</b>: eine Stufe hinauf oder hinab, oder über ein Loch.',
    '<b>Wiederholen</b>: macht alles, was darin liegt, so oft wie die Zahl sagt. Zahl antippen zum Ändern.',
    '<b>Paket</b>: dein eigener Befehl. Lege Bausteine ins Feld «Paket» und rufe sie mit einem einzigen Baustein auf.',
    '<b>Bis zum Ziel</b>: wiederholt, bis der Roboter im Tor steht.',
    '<b>Wenn blau</b> und <b>Wenn rosa</b>: der Inhalt läuft nur, wenn der Roboter auf einem Feld mit dieser Farbe steht.')},
  {t: 'Sterne', h: ul(
    'Am Ziel gibt es <b>1 bis 3 Sterne</b>. Je weniger Bausteine, desto mehr Sterne.',
    'Der <b>Tipp</b> legt den nächsten richtigen Baustein. Damit gibt es höchstens 2 Sterne.',
    'Nach 40 Stufen kommen <b>freie Stufen</b>, immer neue. Rekord = höchste gelöste Stufe.')},
  {t: 'Zu zweit', h: ul(
    'Beide bekommen die <b>gleiche Aufgabe</b> und bauen gleichzeitig, jeder in seiner Werkstatt.',
    'Wer zuerst im Tor steht, holt den Punkt. <b>3 Punkte</b> gewinnen.',
    'Fehlversuche kosten nur Zeit: Der Roboter steht danach wieder am Anfang.')},
  {t: 'Kniffe', h: ul(
    'Stell dir vor, du <b>stehst selbst</b> auf dem Feld und schaust in Richtung des Pfeils.',
    'Suche im Weg ein <b>Muster</b>. Was sich wiederholt, gehört in «Wiederholen» oder ins Paket.',
    'Mit dem Finger neben dem Feld kannst du die Bühne <b>drehen</b>. Doppelt tippen stellt sie gerade.')}
]}
};

// ---------- Aussehen ----------
const CSS = `
.rg{position:fixed;inset:0;z-index:500;display:grid;place-items:center;background:rgba(8,4,2,.64);opacity:0;transition:opacity .25s ease;-webkit-user-select:none;user-select:none}
.rg.an{opacity:1}
.rg-buch{width:min(94vw,1020px);height:min(90vh,740px);display:grid;grid-template-rows:auto 1fr auto;border-radius:22px;overflow:hidden;
 background:linear-gradient(180deg,#2b170b,#160a04);border:1px solid rgba(230,190,110,.55);box-shadow:0 30px 90px rgba(0,0,0,.75),inset 0 1px 0 rgba(255,230,170,.16);
 color:#f2e3c0;font-family:Barlow,"Segoe UI",system-ui,sans-serif;transform:var(--rgr) scale(.96);transition:transform .3s cubic-bezier(.2,.8,.2,1)}
.rg.an .rg-buch{transform:var(--rgr) scale(1)}
.rg-kopf{display:flex;align-items:center;gap:14px;padding:14px 18px 14px 22px;border-bottom:1px solid rgba(230,190,110,.25)}
.rg-kopf .emb{width:54px;height:54px;flex:none}
.rg-kopf small{display:block;font:600 12px/1 Barlow,Georgia,serif;letter-spacing:.32em;text-transform:uppercase;color:#bf9a55;margin-bottom:7px}
.rg-kopf h2{margin:0;font:700 clamp(22px,3vw,34px)/1 Barlow,Georgia,serif;color:#e8c670;letter-spacing:.04em}
.rg-zu{margin-left:auto;width:52px;height:52px;border-radius:50%;border:1px solid rgba(230,190,110,.6);background:rgba(60,34,14,.7);color:#f2dfae;font-size:26px;line-height:1;flex:none}
.rg-mitte{display:grid;grid-template-columns:clamp(180px,24%,250px) 1fr;min-height:0}
.rg-tabs{overflow:auto;padding:14px 10px 14px 14px;border-right:1px solid rgba(230,190,110,.18);display:flex;flex-direction:column;gap:6px}
.rg-tabs button{text-align:left;padding:12px 14px;border-radius:12px;border:1px solid transparent;background:none;color:#d4bf95;font:500 17px/1.25 Barlow,"Segoe UI",sans-serif}
.rg-tabs button i{font-style:normal;display:inline-block;width:1.6em;color:#a8874c}
.rg-tabs button.an{background:rgba(230,190,110,.14);border-color:rgba(230,190,110,.5);color:#ffe7a8}
.rg-text{overflow:auto;padding:24px 32px 28px;font-size:clamp(17px,1.65vw,21px);line-height:1.5;-webkit-user-select:text;user-select:text}
.rg-text h3{margin:0 0 14px;font:700 clamp(21px,2.5vw,30px)/1.15 Barlow,Georgia,serif;color:#e8c670}
.rg-text ul{margin:0;padding-left:1.15em}
.rg-text li{margin:.5em 0}
.rg-text li::marker{color:#e0b44c}
.rg-text b{color:#ffe2a0;font-weight:600}
.rg-p{margin:.9em 0 0}
.rg-kn{display:inline-block;padding:.05em .6em;border:1px solid rgba(230,190,110,.7);border-radius:99px;background:rgba(80,48,20,.5);color:#f6e2b0;font-size:.88em;white-space:nowrap}
.rg-bild{float:right;margin:0 0 14px 24px;width:clamp(170px,32%,290px);text-align:center}
.rg-bild svg{width:100%;height:auto;display:block;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.45)}
.rg-bild figcaption{margin-top:8px;font-size:.78em;color:#cdb68a}
.rg-tab{border-collapse:collapse;width:auto;font-size:.95em}
.rg-fz{display:inline-flex;align-items:center;gap:8px}
.rg-fig{width:56px;height:56px;object-fit:contain;margin:-14px -4px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}
.rg-tab th{text-align:left;color:#bf9a55;font:600 .78em/1 Barlow,Georgia,serif;letter-spacing:.12em;text-transform:uppercase;padding:0 10px 8px}
.rg-tab td{padding:9px 10px;border-top:1px solid rgba(230,190,110,.18);vertical-align:top}
.rg-tab td.rg-n{color:#ffe2a0;font-weight:600;white-space:nowrap}
.rg-fuss{display:flex;align-items:center;gap:12px;padding:14px 18px;border-top:1px solid rgba(230,190,110,.25)}
.rg-pkt{flex:1;display:flex;justify-content:center;gap:9px}
.rg-pkt i{width:10px;height:10px;border-radius:50%;background:rgba(230,190,110,.3)}
.rg-pkt i.an{background:#e8c670;box-shadow:0 0 8px rgba(232,198,112,.7)}
.rg-k{height:52px;padding:0 26px;border-radius:99px;border:1px solid rgba(230,190,110,.75);background:linear-gradient(180deg,rgba(80,48,20,.55),rgba(20,10,4,.6));color:#f2dfae;font:500 18px/1 Barlow,"Segoe UI",sans-serif;min-width:130px}
.rg-k.gold{background:linear-gradient(180deg,#f3d48a,#c99a40 55%,#a87a2c);color:#2a1606;border-color:#f6dc92;font-weight:600}
.rg-k:disabled{opacity:.35}
.rg-k:active,.rg-zu:active{transform:scale(.96)}
.rg-start{position:absolute;top:clamp(10px,calc(var(--u,8px)*1.6),18px);left:clamp(10px,calc(var(--u,8px)*1.6),18px);z-index:3;display:flex;align-items:center;gap:8px;
 height:44px;padding:0 16px 0 12px;border-radius:99px;border:1px solid rgba(230,190,110,.7);background:linear-gradient(180deg,rgba(80,48,20,.7),rgba(20,10,4,.75));color:#f2dfae;font:500 16px/1 Barlow,"Segoe UI",sans-serif}
.rg-start svg{width:22px;height:22px;fill:none;stroke:#e8c670;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.rg-start:active{transform:scale(.96)}
@media (max-width:720px),(max-height:520px){
 .rg-buch{width:100vw;height:100vh;border-radius:0}
 .rg-mitte{grid-template-columns:1fr;grid-template-rows:auto 1fr}
 .rg-tabs{flex-direction:row;overflow-x:auto;border-right:0;border-bottom:1px solid rgba(230,190,110,.18);padding:10px}
 .rg-tabs button{flex:none;white-space:nowrap;padding:10px 12px}
 .rg-text{padding:18px 18px 22px}
 .rg-bild{float:none;display:block;margin:0 auto 16px;width:min(72%,260px)}
 .rg-k{min-width:0;padding:0 18px}
 .rg-start span{display:none}.rg-start{padding:0 11px}
}`;
const stil = document.createElement('style'); stil.textContent = CSS; document.head.appendChild(stil);

// ---------- Buch öffnen ----------
let offen = null;
function zeigen(id, rot = 0) {
  const d = R[id]; if (!d || offen) return;
  const T = window.Tafel; if (T && T.ton && T.ton.knopf) T.ton.knopf();
  const ov = document.createElement('div'); ov.className = 'rg'; offen = ov;
  ov.style.setProperty('--rgr', rot ? 'rotate(180deg)' : 'rotate(0deg)');
  const emb = window.ART && window.ART[id] ? `<svg class="emb" viewBox="0 0 100 100" aria-hidden="true">${window.ART[id]}</svg>` :
    window.NEONART && window.NEONART[id] ? `<svg class="emb nicon" viewBox="0 0 100 100" aria-hidden="true">${window.NEONART[id]}</svg>` : '';
  ov.innerHTML = `<div class="rg-buch" role="dialog" aria-label="Spielregeln ${d.titel}">
    <div class="rg-kopf">${emb}<div><small>Spielregeln</small><h2>${d.titel}</h2></div><button class="rg-zu" aria-label="Schliessen">✕</button></div>
    <div class="rg-mitte"><nav class="rg-tabs">${d.kapitel.map((k, i) => `<button data-i="${i}"><i>${i + 1}</i>${k.t}</button>`).join('')}</nav><div class="rg-text"></div></div>
    <div class="rg-fuss"><button class="rg-k" data-z="-1">Zurück</button><div class="rg-pkt">${d.kapitel.map(() => '<i></i>').join('')}</div><button class="rg-k gold" data-z="1">Weiter</button></div></div>`;
  document.body.appendChild(ov);
  const text = ov.querySelector('.rg-text'), tabs = [...ov.querySelectorAll('.rg-tabs button')], pkt = [...ov.querySelectorAll('.rg-pkt i')];
  const vor = ov.querySelector('[data-z="1"]'), zur = ov.querySelector('[data-z="-1"]');
  let i = 0;
  const seite = n => {
    i = Math.max(0, Math.min(d.kapitel.length - 1, n));
    text.innerHTML = `<h3>${d.kapitel[i].t}</h3>${d.kapitel[i].h}`; text.scrollTop = 0;
    tabs.forEach((b, k) => b.classList.toggle('an', k === i)); pkt.forEach((p, k) => p.classList.toggle('an', k === i));
    tabs[i].scrollIntoView({block: 'nearest', inline: 'nearest'});
    zur.disabled = i === 0; vor.textContent = i === d.kapitel.length - 1 ? 'Los geht’s' : 'Weiter';
  };
  const zu = () => { ov.classList.remove('an'); offen = null; setTimeout(() => ov.remove(), 260); };
  ov.addEventListener('click', e => {
    if (e.target === ov) { zu(); return; }
    const b = e.target.closest('button'); if (!b) return;
    if (T && T.ton && T.ton.knopf) T.ton.knopf();
    if (b.classList.contains('rg-zu')) zu();
    else if (b.dataset.i != null) seite(+b.dataset.i);
    else if (b.dataset.z === '1') { if (i === d.kapitel.length - 1) zu(); else seite(i + 1); }
    else if (b.dataset.z === '-1') seite(i - 1);
  });
  // Wischen blättert
  let wx = null;
  text.addEventListener('pointerdown', e => { wx = e.clientX; });
  text.addEventListener('pointerup', e => {
    if (wx == null) return; let dx = e.clientX - wx; wx = null;
    if (rot) dx = -dx;
    if (Math.abs(dx) > 70) seite(i + (dx < 0 ? 1 : -1));
  });
  ov.addEventListener('keydown', e => { if (e.key === 'Escape') zu(); });
  ov.tabIndex = -1;
  seite(0);
  requestAnimationFrame(() => { ov.classList.add('an'); ov.focus(); });
}

// Ist ein Element (z. B. das Menü des Spielers oben) um 180° gedreht? Die ganze Seite zählt nicht mit.
function gedreht(elm) {
  let n = 0;
  for (let e = elm; e && e !== document.documentElement && e.nodeType === 1; e = e.parentElement) {
    const t = getComputedStyle(e).transform;
    if (t && t !== 'none') { const m = t.match(/matrix\(([^,]+)/); if (m && parseFloat(m[1]) < -.5) n++; }
  }
  return n % 2 === 1 ? 180 : 0;
}

// ---------- Einbau: Startkarte + Menüs ----------
const ID = (location.pathname.match(/\/themen\/([a-z]+)\.html/) || [])[1];
const BUCH = '<svg viewBox="0 0 24 24"><path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5v13c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z"/><path d="M12 6v13.5"/></svg>';
function einbauen() {
  if (!R[ID]) return;
  document.querySelectorAll('#start .karte:not([data-rg])').forEach(k => {
    k.dataset.rg = '1';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'rg-start'; b.innerHTML = BUCH + '<span>Spielregeln</span>';
    b.setAttribute('aria-label', 'Spielregeln'); k.appendChild(b);
  });
  document.querySelectorAll('.pmenue:not([data-rg]), .menue:not([data-rg])').forEach(m => {
    m.dataset.rg = '1';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'rg-menue'; b.textContent = 'Spielregeln';
    if (m.classList.contains('menue')) b.dataset.a = 'regeln';
    const h0 = m.offsetHeight;
    m.insertBefore(b, m.firstChild);
    // Aufklapp-Menü über dem Knopf: um die neue Zeile nach oben rücken, damit es den Knopf nicht verdeckt
    const dh = m.offsetHeight - h0;
    if (m.classList.contains('pmenue') && dh > 0 && m.style.top && !/rotate/.test(m.style.transform)) m.style.top = (parseFloat(m.style.top) - dh) + 'px';
  });
}
document.addEventListener('click', e => {
  const b = e.target.closest('.rg-start, .rg-menue'); if (!b) return;
  zeigen(ID, gedreht(b));
}, true);
new MutationObserver(einbauen).observe(document.documentElement, {childList: true, subtree: true});
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', einbauen); else einbauen();

window.Regeln = {zeigen, DATEN: R};
})();
