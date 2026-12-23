// Direktsprung aus der Suche: ?zeige=<Ziel> öffnet gleich den passenden Planeten, Körperteil, Motor oder das Tier.
(function () {
'use strict';
const ziel = new URLSearchParams(location.search).get('zeige'); if (!ziel) return;
const Z = ziel.split('.'), seite = location.pathname.replace(/^.*\/|\.html$/g, ''), warte = (f, g, n = 80) => { const u = setInterval(() => { if (f()) { clearInterval(u); g(); } else if (--n < 0) clearInterval(u); }, 100); };
const zeig = (wurzel, sel) => setTimeout(() => { const e = document.querySelector(wurzel + ' ' + sel); if (e) { e.scrollIntoView({block: 'center'}); e.classList.add('gefunden'); } }, 420);
const SPRUNG = {
  sonnensystem() {
    const S = window.__sonne; if (Z[0] === 'heute') S.heuteTafel(); else if (Z[0] === 'kalender') S.kalenderTafel(); else if (Z[0] === 'geburtstag') S.geburtstagTafel();
    else if (S.D.K[Z[0]]) { S.zuPlanet(Z[0]); if (Z[1]) { S.offen.zeig(Z[1]); if (Z[2]) zeig('#tafel', `[data-m="${CSS.escape(Z[2])}"]`); } }
  },
  motoren() { const M = window.__motor; if (M.D[Z[0]]) M.wechsle(Z[0], () => { if (Z[1]) M.teilTippen(Z[1]); else M.infoTafel('ablauf'); }); },
  koerper() {
    const K = window.__koerper; if (Z[0] === 'thema' && K.TH[Z[1]]) { K.thema(Z[1], () => K.infoTafel('ablauf')); return; }
    if (Z[0] !== 'teil') return; K.infoTafel('teile'); const b = document.querySelector(`#tafel [data-teil="${CSS.escape(Z[1])}"]`); if (b) b.click();
  },
  meer() {
    const M = window.__meer; if (Z[0] === 'tier') M.waehle(Z[1]); else if (Z[0] === 'lehre') M.lehreTafel(Z[1]); else if (Z[0] === 'karte') M.modus(Z[1], () => window.MeerGlobus.kapitel(Z[2]));
  },
  wetter() {
    const M = window.__wetter; if (Z[0] === 'szene') { M.szene(Z[1]); if (Z[2]) setTimeout(() => M.fokus(+Z[2]), 1700); } else if (Z[0] === 'lehre') M.lehreTafel(Z[1]); else if (Z[0] === 'karte') M.modus(Z[1], () => window.WetterGlobus.kapitel(Z[2]));
  }
};
// alle Themen mit der Schau-Bühne: modell.<id>[.<teil>], lehre.<id>, <modus>.<id>
const schau = () => { const M = window.__schau; if (Z[0] === 'modell') { M.modell(Z[1]); if (Z[2]) setTimeout(() => M.fokus(+Z[2]), 1700); } else if (Z[0] === 'lehre') M.lehreTafel(Z[1]); else if (M.D.modi && M.D.modi[Z[0]]) M.modus(Z[0], () => M.D.modi[Z[0]].waehle(Z[1])); };
warte(() => window.__ready, () => setTimeout(() => { const f = SPRUNG[seite] || (window.__schau && schau); if (!f) return; try { f(); window.__gezeigt = true; } catch (e) { console.error(e); } }, 250));
// Adresse aufräumen: beim Neuladen beginnt das Thema wieder normal
history.replaceState(null, '', location.pathname);
})();
