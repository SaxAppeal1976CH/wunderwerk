// Offline-Speicher, Vollbild beim ersten Antippen und Drehen zur anderen Tischseite (gilt für alle Seiten der App).
(function () {
  'use strict';
  const skript = document.currentScript && document.currentScript.src, WURZEL = new URL('.', skript || location.href);
  if (skript && location.protocol === 'https:' && 'serviceWorker' in navigator) navigator.serviceWorker.register(new URL('sw.js', skript)).catch(() => {});
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* älterer Browser */ }
  const hol = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
  const TS = window.TafelSeite = {
    solo: true, seite: hol('wissen.seite', '0') === '180' ? 180 : 0, rahmen: null, fenster: window,
    tisch: () => matchMedia('(pointer:coarse)').matches && Math.min(innerWidth, innerHeight) >= 760, geteilt: () => false, platz: () => null, platzSetzen() {},
    hin(url) { location.replace(new URL(url, WURZEL).href); },
    // Tischseite merken (0 oder 180 Grad); danach die Seite neu laden
    setzen(solo, seite) { TS.seite = seite === 180 ? 180 : 0; try { localStorage.setItem('wissen.seite', String(TS.seite)); } catch (e) { /* ohne Speicher */ } },
    wenden() { TS.setzen(true, TS.seite ? 0 : 180); }
  };
  if (TS.seite === 180) drehen();
  // Ganze Seite um 180° drehen; Fingerposition und Element-Lage werden in die gedrehte Sicht umgerechnet
  function drehen() {
    const h = document.documentElement;
    h.style.cssText += ';width:100vw;height:100vh;overflow:hidden;transform:rotate(180deg);transform-origin:50% 50%'; h.classList.add('gedreht180');
    const um = (proto, k, f) => { const d = proto && Object.getOwnPropertyDescriptor(proto, k); if (d && d.get) Object.defineProperty(proto, k, {configurable: true, enumerable: d.enumerable, get() { return f(d.get.call(this)); }}); };
    const fx = v => innerWidth - v, fy = v => innerHeight - v;
    ['clientX', 'pageX', 'x'].forEach(k => um(MouseEvent.prototype, k, fx)); ['clientY', 'pageY', 'y'].forEach(k => um(MouseEvent.prototype, k, fy));
    if (window.Touch) { um(Touch.prototype, 'clientX', fx); um(Touch.prototype, 'pageX', fx); um(Touch.prototype, 'clientY', fy); um(Touch.prototype, 'pageY', fy); }
    const gb = Element.prototype.getBoundingClientRect; Element.prototype.getBoundingClientRect = function () { const r = gb.call(this); return new DOMRect(innerWidth - r.right, innerHeight - r.bottom, r.width, r.height); };
    const ef = Document.prototype.elementFromPoint; Document.prototype.elementFromPoint = function (x, y) { return ef.call(this, innerWidth - x, innerHeight - y); };
    const efs = Document.prototype.elementsFromPoint; if (efs) Document.prototype.elementsFromPoint = function (x, y) { return efs.call(this, innerWidth - x, innerHeight - y); };
  }
  // ---------- Vollbild ----------
  const el = document.documentElement, geht = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!geht || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || /Windows/.test(navigator.userAgent)) return;
  addEventListener('pointerup', () => { if (document.fullscreenElement || document.webkitFullscreenElement) return; try { const p = geht.call(el, {navigationUI: 'hide'}); if (p && p.catch) p.catch(() => {}); } catch (e) { /* egal */ } }, {capture: true});
})();
