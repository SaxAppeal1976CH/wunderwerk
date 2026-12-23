// Stimme: spielt die Aufnahmen aus app/stimme/ (tools/stimme_aufnehmen.py). Fehlt eine Aufnahme, bleibt der Text still stehen, solange man ihn lesen kann.
// Nur solange es noch gar keine Aufnahmen gibt, liest das Gerät selbst vor.
// Stimme.sag(text) → Promise, die nach dem Vorlesen erfüllt wird (ohne Stimme: nach der Lesezeit).
(function () {
'use strict';
const SY = window.speechSynthesis || null;
const KEY = 'tafelrunde.stimme';
let an = true;
try { const v = localStorage.getItem(KEY); if (v != null) an = v === '1'; } catch (e) { /* egal */ }
let stimme = null, lauf = 0, warm = false;
// Aufnahmen: Liste nachladen, ein einziges Tonelement für alles (iPhone und iPad geben nur ein angetipptes frei)
const ORT = new URL('../stimme/', document.currentScript.src).href, STILL = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
{ const l = document.createElement('script'); l.src = ORT + 'liste.js'; document.head.append(l); }
const da = k => !!(window.AUFNAHMEN && window.AUFNAHMEN.has(k)), welche = () => !!(window.AUFNAHMEN && window.AUFNAHMEN.size);
let ton = null, blob = '';
const element = () => { if (!ton) { ton = new Audio(); ton.preload = 'auto'; } return ton; };
function spiele(k, id, t) {
  return new Promise(res => {
    let fertig = false, not = setTimeout(() => ende(true), 15000 + lesezeit(t));
    const a = element(), ende = ok => { if (fertig) return; fertig = true; clearTimeout(not); a.onended = a.onerror = a.onloadedmetadata = a.onpause = null; res(ok && id === lauf); };
    fetch(`${ORT}${k}.m4a`).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => {
      if (id !== lauf) return ende(false);
      if (blob) URL.revokeObjectURL(blob);
      blob = URL.createObjectURL(b.type ? b : new Blob([b], {type: 'audio/mp4'}));
      a.onended = () => ende(true); a.onerror = () => ende(true); a.onpause = () => { if (id !== lauf) ende(false); };
      a.onloadedmetadata = () => { if (isFinite(a.duration)) { clearTimeout(not); not = setTimeout(() => ende(true), a.duration * 1000 + 4000); } };
      a.src = blob; return a.play();
    }).catch(() => { if (!fertig) setTimeout(() => ende(true), id === lauf ? lesezeit(t) : 0); });
  });
}

// beste deutsche Stimme: Schweiz vor Deutschland vor Österreich, «natürliche» und «Premium» bevorzugt
function wahl() {
  if (!SY) return null;
  const alle = SY.getVoices().filter(v => /^de([-_]|$)/i.test(v.lang));
  if (!alle.length) return null;
  const punkte = v => {
    let p = 0;
    const n = v.name.toLowerCase(), l = v.lang.toLowerCase().replace('_', '-');
    if (l === 'de-ch') p += 30; else if (l === 'de-de') p += 20; else if (l === 'de-at') p += 12;
    if (/natural|neural|online/.test(n)) p += 40;
    if (/premium|enhanced|erweitert|verbessert/.test(n)) p += 35;
    if (/google/.test(n)) p += 18;
    if (/anna|helena|petra|katja|seraphina|vicki|leni|amala/.test(n)) p += 6;
    if (/compact|eloquence|grandma|grandpa|rocko|shelley|sandy|flo|reed|eddy/.test(n)) p -= 25;
    if (v.localService) p += 2;
    return p;
  };
  return alle.sort((a, b) => punkte(b) - punkte(a))[0];
}
if (SY) {
  stimme = wahl();
  if (SY.addEventListener) SY.addEventListener('voiceschanged', () => { stimme = wahl(); });
  else SY.onvoiceschanged = () => { stimme = wahl(); };
}

// Lesezeit, falls keine Stimme spricht
const lesezeit = t => Math.min(14000, 1100 + t.length * 62);

// Text in Sätze teilen (lange Äusserungen brechen in manchen Browsern ab)
function saetze(t) {
  const out = [];
  let cur = '';
  for (const w of t.replace(/\s+/g, ' ').trim().split(' ')) {
    cur += (cur ? ' ' : '') + w;
    if (/[.!?]$/.test(w) && cur.length > 24) { out.push(cur); cur = ''; }
  }
  if (cur) out.push(cur);
  return out;
}

// Aussprache: Schachfelder und Zeichen so schreiben, wie man sie sagt
function aussprache(t) {
  return t
    .replace(/\bO-O-O\b/g, 'lange Rochade').replace(/\bO-O\b/g, 'kurze Rochade')
    .replace(/\b([a-h])([1-8])\b/g, (m, f, r) => `${f.toUpperCase()} ${r}`)
    .replace(/«|»/g, '').replace(/–/g, ',').replace(/→/g, 'nach');
}

function stopp() { lauf++; if (ton && !ton.paused) try { ton.pause(); } catch (e) { /* egal */ } if (SY) try { SY.cancel(); } catch (e) { /* egal */ } }

// Muss einmal direkt nach einem Antippen laufen (iPhone und iPad geben die Stimme sonst nicht frei)
function wecken() {
  if (warm || !an) return;
  warm = true;
  if (welche()) { const a = element(); a.src = STILL; const p = a.play(); if (p) p.catch(() => { warm = false; }); return; }
  if (!SY) return;
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; if (stimme) { u.voice = stimme; u.lang = stimme.lang; } SY.speak(u); } catch (e) { /* egal */ }
}

function sag(text, opt = {}) {
  stopp();
  const id = lauf, t = String(text || '');
  if (!t) return Promise.resolve(true);
  const k = schluessel(t);
  if (an && da(k)) { warm = true; return spiele(k, id, t); }
  if (!an || welche() || !SY || !stimme) return new Promise(r => setTimeout(() => r(id === lauf), opt.still ? 0 : lesezeit(t)));
  return new Promise(res => {
    const teile = saetze(aussprache(t));
    let i = 0, fertig = false;
    const ende = ok => { if (fertig) return; fertig = true; clearTimeout(not); res(ok && id === lauf); };
    // Sicherheitsnetz, falls das Ende-Ereignis ausbleibt
    const not = setTimeout(() => ende(true), lesezeit(t) * 1.8 + 2500);
    const weiter = () => {
      if (id !== lauf) return ende(false);
      if (i >= teile.length) return ende(true);
      const u = new SpeechSynthesisUtterance(teile[i++]);
      u.voice = stimme; u.lang = stimme.lang; u.rate = opt.tempo || .96; u.pitch = 1;
      u.onend = () => setTimeout(weiter, 120);
      u.onerror = () => setTimeout(weiter, 50);
      try { SY.speak(u); } catch (e) { ende(true); }
    };
    weiter();
  });
}

// Schlüssel eines Textes: So heisst seine Aufnahme (53-Bit-Streuwert, gleich in jedem Browser)
function schluessel(t) {
  t = String(t || '').replace(/\s+/g, ' ').trim();
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

window.Stimme = {
  schluessel, sag, stopp, wecken, lesezeit,
  get spricht() { return !!((ton && !ton.paused) || (SY && SY.speaking)); },
  get da() { return welche() || !!(SY && stimme); },
  get name() { return stimme ? stimme.name : ''; },
  an(v) { if (v != null) { an = !!v; try { localStorage.setItem(KEY, an ? '1' : '0'); } catch (e) { /* egal */ } if (!an) stopp(); } return an; }
};
})();
