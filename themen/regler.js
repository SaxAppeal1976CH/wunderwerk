// Regler am Finger: nur waagrechtes Ziehen verstellt sie. Antippen und Scrollen ändern nie etwas.
(function () {
'use strict';
if (!matchMedia('(any-pointer: coarse)').matches) return;
const st = document.createElement('style'); st.textContent = '.regler,.tempo{touch-action:pan-y}@media (pointer:coarse){.regler input[type=range],.tempo input[type=range]{pointer-events:none}}'; document.head.append(st);
let z = null;
addEventListener('pointerdown', e => {
  if (z || !e.target.closest) return; const h = e.target.closest('.regler,.tempo'); if (!h) return;
  const i = [...h.querySelectorAll('input[type=range]')].find(q => { const r = q.getBoundingClientRect(); return e.clientX >= r.left - 12 && e.clientX <= r.right + 12 && e.clientY >= r.top - 6 && e.clientY <= r.bottom + 6; }); if (!i || getComputedStyle(i).pointerEvents !== 'none') return;
  z = {i, id: e.pointerId, x: e.clientX, y: e.clientY, v: +i.value, an: false};
}, true);
addEventListener('pointermove', e => {
  if (!z || e.pointerId !== z.id) return; const dx = e.clientX - z.x, dy = e.clientY - z.y;
  if (!z.an) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { z = null; return; } if (Math.abs(dx) < 7) return; z.an = true; z.x = e.clientX; try { z.i.parentElement.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } return; }
  const a = +z.i.min || 0, b = z.i.max === '' ? 100 : +z.i.max, w = Math.max(60, z.i.clientWidth - 30), v = Math.max(a, Math.min(b, z.v + dx / w * (b - a))); if (String(v) === z.i.value) return; z.i.value = v; z.i.dispatchEvent(new Event('input', {bubbles: true})); e.stopPropagation();
}, true);
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (z && e.pointerId === z.id) { if (z.an) z.i.dispatchEvent(new Event('change', {bubbles: true})); z = null; } }, true);
})();
