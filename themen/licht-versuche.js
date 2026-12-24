// Wissen · Licht & Farben: 17 Versuche, das freie Labor und 20 Rätsel für den Labortisch (Zahlen aus tools/quellen-licht.md)
(function () {
'use strict';
const D = window.SchauDaten, AB = window.AutoBuehne, O = window.LichtOptik, TI = window.LichtTisch, {G, NAME} = O, PI = Math.PI, sin = Math.sin, cos = Math.cos, $ = (s, e = document) => e.querySelector(s);
const klemm = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), grad = v => Math.round(v) + '°', komma = (v, n = 1) => v.toFixed(n).replace('.', ',');
let api = null;

// ---------- Winkel an einem Teil: Lot, einfallender und weiterlaufender Strahl ----------
function winkelAn(o, RES) { let b = null, bd = 1e9; for (const w of RES.wege) for (let i = 1; i < w.P.length / 2 - 1; i++) { const d = Math.hypot(w.P[2 * i] - o.x, w.P[2 * i + 1] - o.y); if (d < bd - 1) { bd = d; b = [w.P, i]; } } if (!b || bd > 80) return null; const [P, i] = b, m = [P[2 * i], P[2 * i + 1]], ein = Math.atan2(P[2 * i - 1] - m[1], P[2 * i - 2] - m[0]), aus = Math.atan2(P[2 * i + 3] - m[1], P[2 * i + 2] - m[0]), L = [(o.a || 0) * G, (o.a || 0) * G + PI], ab = (a, c) => { let d = a - c; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; return d; }, nah = a => Math.abs(ab(a, L[0])) < Math.abs(ab(a, L[1])) ? L[0] : L[1]; const n1 = nah(ein), n2 = nah(aus); return {m, ein, aus, n1, n2, w1: Math.abs(ab(ein, n1)) / G, w2: Math.abs(ab(aus, n2)) / G, d1: ab(ein, n1), d2: ab(aus, n2)}; }
const winkelBild = i => q => { const o = q.T[i], w = winkelAn(o, q.RES); if (!w) return; const {x, px} = q; x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 1.5 * px; x.setLineDash([7 * px, 7 * px]); x.beginPath(); x.moveTo(w.m[0] - cos(w.n1) * 210, w.m[1] - sin(w.n1) * 210); x.lineTo(w.m[0] + cos(w.n1) * 210, w.m[1] + sin(w.n1) * 210); x.stroke(); x.setLineDash([]); for (const [n, d, f, r] of [[w.n1, w.d1, '#ffc24a', 74], [w.n2, w.d2, '#7fe3ff', 92]]) { if (Math.abs(d) < .02) continue; x.strokeStyle = f; x.lineWidth = 3 * px; x.beginPath(); x.arc(w.m[0], w.m[1], r, Math.min(n, n + d), Math.max(n, n + d)); x.stroke(); const a = n + d / 2; q.schrift(grad(Math.abs(d) / G), w.m[0] + cos(a) * (r + 30), w.m[1] + sin(a) * (r + 30), Math.max(13, 24 / px / 1.4), f); } };
const breiteAn = (RES, o) => { const e = RES.treffer.get(o); if (!e || !e.L.length) return null; const U = e.L.map(q => q.u); return Math.max(...U) - Math.min(...U); };
const farbName = q => { if (!q) return 'dunkel'; const m = Math.max(...q); if (m < .02) return 'dunkel'; const s = q.map(v => v / m > .45 ? 1 : 0).join(''); return {'100': 'Rot', '010': 'Grün', '001': 'Blau', '110': 'Gelb', '011': 'Cyan', '101': 'Magenta', '111': 'Weiss'}[s]; };

// ---------- Die Versuche ----------
const V = [
{id: 'zerlegen', n: 'Weisses Licht zerlegen', sub: 'Im Weiss stecken alle Farben', mo: 'auge', mt: 'So sieht dein Auge Farben', th: 'spektrum',
  x: 'Weisses Licht ist ein Gemisch aus allen Farben. Das Prisma knickt Blau stärker als Rot, darum fächern sie auf.',
  lead: 'Links kommt weisses Licht herein, rechts ein Regenbogen heraus. Das Glas malt die Farben nicht dazu. Sie waren die ganze Zeit im Weiss versteckt.',
  p: ['Glas knickt jeden Strahl beim Hinein- und beim Hinausgehen. Blaues Licht wird stärker geknickt als rotes.', 'Dreh das Prisma langsam. Bei einer Stellung wird der Knick am kleinsten.', 'Unser Glas fächert so stark auf wie schweres Bleiglas. Fensterglas schafft nur etwa ein Viertel davon.'],
  T: [{art: 'lampe', x: -610, y: 117, a: -19.5, breite: 16, n: 5, name: 'Weisse Lampe'}, {art: 'prisma', x: -170, y: 0, a: 0, name: 'Prisma'}, {art: 'schirm', x: 600, y: 255, a: 0, h: 118, name: 'Schirm', nurOrt: true}], tipp: [1, 'Dreh mich'],
  w: (T, R) => [['Knick', knick(R)], ['Farben', 'von Rot bis Violett']]},
{id: 'zusammen', n: 'Aus bunt wird weiss', sub: 'Eine Linse sammelt den Regenbogen ein', mo: 'scheinwerfer', mt: 'Farbige Scheinwerfer', th: 'mischen',
  x: 'Eine Linse führt alle Farben wieder zusammen. Auf dem Schirm entsteht weisses Licht. Halte den Stab hinein, und der Fleck wird bunt.',
  lead: 'Das Prisma zerlegt, die Linse sammelt wieder ein. Treffen sich alle Farben an einem Punkt, siehst du Weiss.',
  p: ['Schieb den dunklen Stab in den Regenbogen. Fehlt eine Farbe, ist der Fleck nicht mehr weiss.', 'Nimmst du Rot weg, bleibt ein blaugrüner Fleck. Nimmst du Blau weg, wird er gelblich.', 'Mit genau so einem Versuch überzeugte Isaac Newton vor über 300 Jahren die Zweifler.'],
  T: [{art: 'lampe', x: -640, y: -85, a: -19.5, breite: 14, n: 5, name: 'Weisse Lampe', fest: true}, {art: 'prisma', x: -330, y: -160, a: 0, gr: 150, name: 'Prisma', fest: true}, {art: 'linse', x: 110, y: -28, a: 21, f: 221, h: 105, farb: 0, name: 'Linse', fest: true}, {art: 'schirm', x: 540, y: 137, a: 21, h: 90, name: 'Schirm', fest: true}, {art: 'wand', x: -20, y: 110, a: 21, w: 60, h: 20, name: 'Stab', ny: 48, nh: 48}], tipp: [4, 'Schieb mich ins Licht'],
  w: (T, R) => [['Fleck', farbName((R.treffer.get(T[3]) || {}).farbe)], ['Licht am Ziel', Math.round(100 * hell(R, T[3])) + ' %']]},
{id: 'einzeln', n: 'Newtons Beweis', sub: 'Eine reine Farbe bleibt, was sie ist', mo: 'laser', mt: 'Der Laser: nur eine Farbe', th: 'spektrum',
  x: 'Der Spalt lässt nur eine Farbe durch. Das zweite Prisma knickt sie, aber es macht keine neuen Farben daraus.',
  lead: 'Färbt Glas das Licht? Newton liess eine einzige Farbe durch ein zweites Prisma. Sie blieb, wie sie war. Also steckten die Farben schon im weissen Licht.',
  p: ['Schieb den Spalt auf und ab. So wählst du die Farbe aus.', 'Reine Farben lassen sich nicht weiter zerlegen. Gemischte schon.', 'Newton nannte es sein entscheidendes Experiment.'],
  T: [{art: 'lampe', x: -640, y: -100, a: -19.5, breite: 5, n: 3, name: 'Weisse Lampe', fest: true}, {art: 'prisma', x: -360, y: -165, a: 0, gr: 150, name: 'Prisma 1', fest: true}, {art: 'blende', x: 60, y: -47, a: 0, h: 150, spalt: 8, name: 'Spalt', schiene: 'y', nurOrt: true}, {art: 'prisma', x: 260, y: -10, a: 180, gr: 190, name: 'Prisma 2', nurDreh: true, ny: 130}, {art: 'schirm', x: 610, y: -90, a: 0, h: 150, name: 'Schirm', nurOrt: true}], tipp: [2, 'Schieb mich'],
  w: (T, R) => [['Durch den Spalt', farbName((R.treffer.get(T[4]) || {}).farbe)]]},
{id: 'spiegel', n: 'Der Spiegel', sub: 'Rein wie raus', mo: 'periskop', mt: 'Das Periskop', th: 'spiegel',
  x: 'Der Strahl prallt vom Spiegel ab wie ein Ball von der Wand. Hinein und hinaus geht es immer im gleichen Winkel.',
  lead: 'Die gestrichelte Linie steht senkrecht auf dem Spiegel. Miss von dort: Beide Winkel sind immer genau gleich gross.',
  p: ['Dreh den Spiegel um 10 Grad. Der Strahl dreht sich um 20 Grad, also doppelt so weit.', 'Ein guter Badezimmerspiegel wirft rund 90 von 100 Lichtteilchen zurück.', 'Auch weisses Papier wirft Licht zurück. Es ist aber rau, darum fliegt das Licht in alle Richtungen.'],
  T: [{art: 'laser', x: -560, y: -200, a: 20, farbe: 'rot', name: 'Laser'}, {art: 'spiegel', x: 40, y: 18, a: 235, h: 120, name: 'Spiegel', ny: 140, nh: 140}], tipp: [1, 'Dreh mich'], zusatz: winkelBild(1),
  w: (T, R) => { const w = winkelAn(T[1], R); return w ? [['Hinein', grad(w.w1)], ['Hinaus', grad(w.w2)]] : [['Spiegel', 'nicht getroffen']]; }},
{id: 'knick', n: 'Der geknickte Strahl', sub: 'Im Glas ist Licht langsamer', mo: 'fata', mt: 'Fata Morgana', th: 'brechung',
  x: 'Im Glas ist Licht nur noch zwei Drittel so schnell. Darum knickt der Strahl an der Grenze ab.',
  lead: 'Stell dir ein Auto vor, das schräg in den Sand fährt. Ein Rad bremst zuerst, und der Wagen dreht sich. Genau so knickt Licht im Glas.',
  p: ['Trifft der Strahl gerade auf, gibt es keinen Knick. Je schräger, desto stärker.', 'Dreh das Glas ganz herum. Kommt der Strahl von innen zu schräg, geht gar nichts mehr hinaus. Das heisst Totalreflexion.', 'Darum sieht ein Trinkhalm im Wasserglas gebrochen aus, und das Schwimmbad flacher, als es ist.'],
  T: [{art: 'laser', x: -480, y: -270, a: 0, farbe: 'gruen', name: 'Laser', zielt: 1}, {art: 'halb', x: 0, y: 0, a: 0, r: 190, name: 'Glas', nurDreh: true, glanz: true}], tipp: [1, 'Dreh mich'], zusatz: winkelBild(1), vor(T) { const l = T[0], g = T[1]; l.a = Math.atan2(g.y - l.y, g.x - l.x) / G; },
  w: (T, R) => { const w = winkelAn(T[1], R); if (!w) return []; const innen = Math.abs(((T[1].a % 360) + 540) % 360 - 180) > 90; return innen ? [['Im Glas', grad(w.w1)], ['In der Luft', w.w1 > 41.8 ? 'kommt nicht hinaus' : grad(w.w2)]] : [['In der Luft', grad(w.w1)], ['Im Glas', grad(w.w2)], ['Tempo im Glas', '200 000 km/s']]; }},
{id: 'faser', n: 'Gefangen im Glas', sub: 'So reist das Internet', mo: 'laser', mt: 'Der Laser', th: 'brechung',
  x: 'Der Strahl prallt innen immer wieder ab und folgt jeder Kurve. So laufen Nachrichten durch haarfeine Glasfasern.',
  lead: 'Trifft Licht im Glas sehr schräg auf den Rand, kommt es nicht hinaus. Es zickzackt durch die ganze Faser, auch um Kurven.',
  p: ['Dreh den Laser. Leuchtest du zu schräg hinein, geht unterwegs Licht verloren.', 'Echte Glasfasern sind dünn wie ein Haar. Das Licht darin schafft über 50 Kilometer ohne Verstärker.', 'Auch Ärztinnen und Ärzte schauen damit in den Körper hinein.'],
  T: [{art: 'laser', x: -640, y: -140, a: 14, farbe: 'rot', name: 'Laser', nurDreh: true, von: -60, bis: 60}, {art: 'faser', x: -560, y: -125, a: 0, b: 40, weg: [['g', 170], ['b', 1.15, 210], ['g', 130], ['b', -1.15, 210], ['g', 230]], name: 'Glasfaser', fest: true, ny: 150}, {art: 'schirm', x: 330, y: 190, a: 0, h: 140, name: 'Schirm', fest: true}], tipp: [0, 'Dreh mich'],
  w: (T, R) => { const w = R.wege[0]; let z = 0; if (w) z = Math.max(0, w.P.length / 2 - 4); return [['Abgeprallt', z + '-mal'], ['Am Ende', hell(R, T[2]) > .5 ? 'Licht kommt an' : 'nichts kommt an']]; }},
{id: 'sammeln', n: 'Die Sammellinse', sub: 'Alle Strahlen in einen Punkt', mo: 'lochkamera', mt: 'Die Lochkamera', th: 'linse',
  x: 'Eine Linse ist in der Mitte dick. Sie knickt alle Strahlen so, dass sie sich in einem Punkt treffen: dem Brennpunkt.',
  lead: 'Eine Lupe ist nichts anderes. Im Brennpunkt kommt alles Licht zusammen, und es wird dort sehr heiss.',
  p: ['Zieh die Linse hin und her. Der Abstand zum Brennpunkt bleibt immer gleich.', 'Dreh die Lampe ein wenig. Der Brennpunkt wandert zur Seite. So entsteht in der Kamera ein Bild, Punkt für Punkt.', 'Darum nie mit Linse oder Fernglas in die Sonne schauen. Das Auge verbrennt sofort.'],
  T: [{art: 'lampe', x: -600, y: 0, a: 0, breite: 170, n: 13, name: 'Breite Lampe'}, {art: 'linse', x: -170, y: 0, a: 0, f: 300, h: 130, name: 'Sammellinse'}, {art: 'schirm', x: 600, y: 0, a: 0, h: 170, name: 'Schirm', nurOrt: true}], tipp: [1, 'Schieb mich'],
  w: (T, R) => [['Brennweite', '30 cm'], ['Fleck auf dem Schirm', fleck(breiteAn(R, T[2]))]]},
{id: 'streuen', n: 'Die Zerstreuungslinse', sub: 'In der Mitte dünn', mo: 'brille', mt: 'Die Brille', th: 'linse',
  x: 'Diese Linse ist in der Mitte dünn. Sie biegt die Strahlen auseinander, als kämen sie alle aus einem Punkt davor.',
  lead: 'Das Gegenteil einer Lupe. Schaust du hindurch, wirkt alles kleiner. Solche Gläser trägt, wer in die Ferne schlecht sieht.',
  p: ['Die gestrichelten Linien zeigen, woher das Licht zu kommen scheint.', 'Schieb die zweite Linse in den Strahl. Zusammen heben sie sich fast auf.', 'Der Türspion hat vorne so eine Linse. Darum passt der ganze Gang ins kleine Loch.'],
  T: [{art: 'lampe', x: -600, y: 0, a: 0, breite: 130, n: 9, name: 'Breite Lampe', fest: true}, {art: 'linse', x: -160, y: 0, a: 0, f: -300, h: 120, name: 'Zerstreuungslinse', nurOrt: true}, {art: 'linse', x: 260, y: -265, a: 0, f: 460, h: 105, name: 'Sammellinse', nurOrt: true}], tipp: [2, 'Zieh mich in den Strahl', 'u'],
  zusatz(q) { const o = q.T[1], {x, px} = q; if (Math.abs(o.y) > 60) return; x.strokeStyle = 'rgba(255,194,74,.5)'; x.lineWidth = 1.5 * px; x.setLineDash([7 * px, 8 * px]); for (const u of [-65, -32, 32, 65]) { x.beginPath(); x.moveTo(o.x - 300, o.y); x.lineTo(o.x, u); x.stroke(); } x.setLineDash([]); },
  w: () => [['Brennweite', 'minus 30 cm'], ['Wirkung', 'macht alles kleiner']]},
{id: 'brille', n: 'Eine Brille fürs Auge', sub: 'Das Auge ist ein wenig zu lang', mo: 'brille', mt: 'Die Brille', th: 'linse',
  x: 'Bei Kurzsichtigen treffen sich die Strahlen vor der Netzhaut. Alles Ferne ist verschwommen. Das richtige Glas schiebt den Punkt nach hinten.',
  lead: 'Zieh ein Brillenglas vor das Auge. Eines macht es schlimmer, eines macht das Bild scharf.',
  p: ['Kurzsichtig heisst: Nahes ist scharf, Fernes verschwommen. Meist ist der Augapfel etwas zu lang gewachsen.', 'Dagegen hilft ein Glas, das in der Mitte dünn ist.', 'Kinder, die viel draussen im Tageslicht sind, werden seltener kurzsichtig.'],
  T: [{art: 'lampe', x: -600, y: 0, a: 0, breite: 62, n: 9, name: 'Licht von weit weg', fest: true}, {art: 'auge', x: 330, y: 0, a: 0, f: 142, name: 'Auge', fest: true, ny: 140}, {art: 'linse', x: -190, y: -240, a: 0, f: -330, h: 70, farb: 0, name: 'Glas A', nurOrt: true}, {art: 'linse', x: -190, y: 240, a: 0, f: 330, h: 70, farb: 0, name: 'Glas B', nurOrt: true}], tipp: [2, 'Zieh mich vors Auge', 'u'],
  w: (T, R) => { const b = breiteAn(R, T[1]); return [['Bild im Auge', b == null ? 'dunkel' : b < 9 ? 'scharf' : b < 20 ? 'fast scharf' : 'verschwommen']]; }},
{id: 'fernrohr', n: 'Das Fernrohr', sub: 'Zwei Linsen holen Sterne heran', mo: 'fernrohr', mt: 'Das Fernrohr von innen', th: 'linse',
  x: 'Die grosse Linse sammelt das Licht eines Sterns. Die kleine macht daraus wieder gerade Strahlen, aber dreimal so schräg. Darum wirkt alles dreimal so gross.',
  lead: 'Vorne eine schwache, grosse Linse, hinten eine starke, kleine. Mehr brauchte Johannes Kepler 1611 nicht für seinen Plan.',
  p: ['Teile die beiden Brennweiten durcheinander: 45 durch 15 ergibt dreifache Vergrösserung.', 'Schieb die hintere Linse. Nur bei einem Abstand kommen die Strahlen wieder gerade heraus. Das ist das Scharfstellen.', 'Das Bild steht auf dem Kopf. Bei Sternen stört das niemanden.'],
  T: [{art: 'lampe', x: -640, y: -38, a: 3.5, breite: 150, n: 11, name: 'Licht eines Sterns', nurDreh: true, von: -6, bis: 6}, {art: 'linse', x: -300, y: 0, a: 0, f: 450, h: 120, farb: 0, name: 'Grosse Linse', fest: true}, {art: 'linse', x: 300, y: 0, a: 0, f: 150, h: 75, farb: 0, name: 'Kleine Linse', schiene: 'x', nurOrt: true}], tipp: [2, 'Schieb mich'],
  w: (T, R) => { const w = R.wege.filter(q => q.P.length > 6), r = q => { const n = q.P.length; return Math.atan2(q.P[n - 1] - q.P[n - 3], q.P[n - 2] - q.P[n - 4]) / G; }, W = w.map(r), s = W.length ? Math.max(...W) - Math.min(...W) : 9; return [['Vergrösserung', '3-fach'], ['Bild', s < 1.2 ? 'scharf' : s < 5 ? 'fast scharf' : 'unscharf']]; }},
{id: 'hohl', n: 'Der Hohlspiegel', sub: 'Sammeln ohne Glas', mo: 'spiegelteleskop', mt: 'Das Spiegelteleskop', th: 'spiegel',
  x: 'Ein gewölbter Spiegel sammelt Licht wie eine Linse. Alle Strahlen treffen sich im Brennpunkt vor dem Spiegel.',
  lead: 'Satellitenschüssel, Sonnenofen und Riesenteleskop nutzen den gleichen Trick. Die Form heisst Parabel.',
  p: ['Umgekehrt geht es auch: Eine kleine Lampe im Brennpunkt ergibt einen geraden Strahl. So funktioniert der Autoscheinwerfer.', 'Dreh den Spiegel ein wenig. Schon bei wenigen Grad geht das Licht am Topf vorbei.', 'Der grösste Spiegel eines Teleskops im Bau misst 39 Meter. Er steht in Chile.'],
  T: [{art: 'lampe', x: -600, y: 0, a: 0, breite: 290, n: 14, name: 'Breite Lampe', fest: true}, {art: 'hohl', x: 470, y: 0, a: 0, f: 260, h: 185, name: 'Hohlspiegel', ny: 210}, {art: 'ziel', x: 210, y: 0, r: 15, min: .8, name: 'Topf', ny: 52, nh: 52}], tipp: [1, 'Dreh mich'],
  w: (T, R) => [['Brennpunkt', '26 cm vor dem Spiegel'], ['Licht im Topf', Math.round(100 * hell(R, T[2])) + ' %']]},
{id: 'tropfen', n: 'Regenbogen im Tropfen', sub: 'Knick, Spiegel, Knick', mo: 'seifenblase', mt: 'Farben der Seifenblase', th: 'spektrum',
  x: 'Sonnenlicht geht in den Regentropfen, prallt hinten ab und kommt vorne wieder heraus. Dabei fächert es in alle Farben auf.',
  lead: 'Millionen Tropfen machen das gleichzeitig. Jeder schickt dir nur eine Farbe. Zusammen ergibt das den Bogen am Himmel.',
  p: ['Schieb die Sonne auf und ab. Triffst du den Tropfen weit oben, wird der Knick am grössten.', 'Rot kommt unter 42 Grad heraus, Blau unter 40 Grad. Darum ist Rot im Regenbogen aussen.', 'Die Sonne muss hinter dir stehen. Und niemand sieht genau den gleichen Regenbogen wie du.', 'Im Bild siehst du nur den Teil des Lichts, der zum Regenbogen wird.'],
  T: [{art: 'lampe', x: -560, y: -290, a: 0, breite: 7, n: 4, name: 'Sonnenstrahl', schiene: 'y', nurOrt: true}, {art: 'tropfen', x: 330, y: -145, r: 170, name: 'Regentropfen', fest: true, ny: 0, nh: 0}, {art: 'schirm', x: 20, y: 290, a: 139, h: 75, name: 'Schirm', fest: true}], tipp: [0, 'Schieb mich'],
  w: (T, R) => { const w = R.wege.find(q => Math.abs(q.l - 551) < 8); if (!w) return []; const n = w.P.length, a = Math.abs(Math.atan2(w.P[n - 1] - w.P[n - 3], -(w.P[n - 2] - w.P[n - 4])) / G); return [['Winkel zur Sonne', n > 7 ? grad(a) : 'daneben'], ['Regenbogen', '40 bis 42 Grad']]; }},
{id: 'diamant', n: 'Warum Diamanten funkeln', sub: 'Das Licht findet kaum hinaus', mo: 'morpho', mt: 'Der blaue Schmetterling', th: 'brechung',
  x: 'Diamant bremst Licht so stark, dass es innen fast überall abprallt. Erst oben kommt es wieder heraus, in viele Farben zerlegt.',
  lead: 'Ein guter Schliff schickt fast alles Licht zurück zu dir. Dreh den Stein nur ein wenig, und schon blitzt eine andere Farbe.',
  p: ['Im Diamant ist Licht nur noch rund 124 000 Kilometer pro Sekunde schnell.', 'Schon ab 24 Grad prallt ein Strahl innen ab. Bei Glas braucht es 42 Grad.', 'Ist der Stein zu flach geschliffen, fällt das Licht unten hinaus, und er wirkt matt.'],
  T: [{art: 'lampe', x: -90, y: -315, a: 90, breite: 60, n: 5, schiene: 'x', nurOrt: true}, {art: 'diamant', x: 0, y: 80, a: 0, gr: 440, name: 'Diamant', nurDreh: true, ny: 215}], tipp: [1, 'Dreh mich'],
  w: () => [['Licht im Diamant', '124 000 km/s'], ['Eingesperrt', 'ab 24 Grad']]},
{id: 'filter', n: 'Farben wegnehmen', sub: 'Ein Filter lässt nur seine Farbe durch', mo: 'farbdruck', mt: 'Der Farbdrucker', th: 'drucken',
  x: 'Ein roter Filter färbt das Licht nicht. Er verschluckt einfach alles ausser Rot. Stell einen grünen dahinter, und es wird dunkel.',
  lead: 'Filter zaubern keine Farbe hinein, sie nehmen Farben weg. Genau so machen es Farbstoffe, Malfarben und Druckertinte.',
  p: ['Rot und Grün hintereinander: Nichts bleibt übrig.', 'Schieb Gelb und Cyan in den Strahl. Übrig bleibt Grün. So mischt der Drucker.', 'Eine Tomate ist rot, weil sie die anderen Farben schluckt. Im blauen Licht sieht sie fast schwarz aus.'],
  T: [{art: 'lampe', x: -600, y: 0, a: 0, breite: 64, n: 9, name: 'Weisse Lampe', fest: true}, {art: 'filter', x: -330, y: 0, a: 0, farbe: 'rot', name: 'Rot'}, {art: 'filter', x: -160, y: -235, a: 0, farbe: 'gruen', name: 'Grün'}, {art: 'filter', x: 0, y: -235, a: 0, farbe: 'blau', name: 'Blau'}, {art: 'filter', x: -160, y: 215, a: 0, farbe: 'gelb', name: 'Gelb'}, {art: 'filter', x: 0, y: 215, a: 0, farbe: 'cyan', name: 'Cyan'}, {art: 'filter', x: 160, y: 215, a: 0, farbe: 'magenta', name: 'Magenta'}, {art: 'schirm', x: 590, y: 0, a: 0, h: 110, name: 'Schirm', fest: true}], tipp: [2, 'Zieh mich in den Strahl', 'u'],
  w: (T, R) => [['Auf dem Schirm', farbName((R.treffer.get(T[7]) || {}).farbe)]]},
{id: 'mischen', n: 'Farben zusammenzählen', sub: 'Rot, Grün und Blau ergeben alles', mo: 'scheinwerfer', mt: 'Farbige Scheinwerfer', th: 'mischen',
  x: 'Rotes, grünes und blaues Licht zusammen ergeben Weiss. Rot und Grün allein ergeben Gelb. So mischt auch dein Bildschirm.',
  lead: 'Bei Licht wird es mit jeder Farbe heller. Wo sich alle drei treffen, ist es weiss.',
  p: ['Zieh eine Lampe weg. Aus Weiss wird Gelb, Cyan oder Magenta.', 'Dein Auge hat drei Sorten Farbfühler. Darum genügen drei Lampen.', 'Tropf Wasser auf den Bildschirm. Durch den Tropfen siehst du die roten, grünen und blauen Punkte.'],
  T: [{art: 'lampe', x: -560, y: -270, a: 0, farbe: 'rot', breite: 66, n: 9, name: 'Rot', auf: [540, 0]}, {art: 'lampe', x: -600, y: 0, a: 0, farbe: 'gruen', breite: 66, n: 9, name: 'Grün', auf: [540, 0]}, {art: 'lampe', x: -560, y: 270, a: 0, farbe: 'blau', breite: 66, n: 9, name: 'Blau', auf: [540, 0]}, {art: 'schirm', x: 540, y: 0, a: 0, h: 180, name: 'Schirm', fest: true}], tipp: [0, 'Dreh mich weg'],
  vor(T, neu) { if (neu) for (const o of T) if (o.auf) o.a = Math.atan2(o.auf[1] - o.y, o.auf[0] - o.x) / G; },
  w: (T, R) => [['In der Mitte', mitteFarbe(R, T[3])]]},
{id: 'gitter', n: 'Regenbogen ohne Glas', sub: 'Feine Rillen sortieren die Farben', mo: 'cd', mt: 'Die CD', th: 'interferenz',
  x: 'Dieses Gitter hat über 600 feine Linien pro Millimeter. Die Lichtwellen überlagern sich dahinter, und jede Farbe bekommt ihre eigene Richtung.',
  lead: 'Eine CD schillert aus dem gleichen Grund. Ihre Spuren liegen nur 1,6 Tausendstel Millimeter auseinander.',
  p: ['Hier wird Rot am stärksten abgelenkt, beim Prisma ist es Blau. Es ist ein ganz anderer Trick.', 'In der Mitte geht das Licht gerade durch und bleibt weiss.', 'Mit solchen Gittern lesen Astronominnen und Astronomen aus dem Licht, woraus ein Stern besteht.'],
  T: [{art: 'lampe', x: -600, y: 0, a: 0, breite: 14, n: 5, name: 'Weisse Lampe', fest: true}, {art: 'gitter', x: -120, y: 0, a: 0, h: 70, name: 'Gitter'}, {art: 'schirm', x: 420, y: 0, a: 0, h: 310, name: 'Schirm', nurOrt: true}], tipp: [1, 'Schieb mich'],
  w: () => [['Linien', '625 pro mm'], ['Links und rechts', 'je ein Regenbogen']]},
{id: 'katzenauge', n: 'Das Katzenauge', sub: 'Immer zurück zum Absender', mo: 'leuchtturm', mt: 'Der Leuchtturm', th: 'spiegel',
  x: 'Zwei Spiegel im rechten Winkel werfen jeden Strahl genau dorthin zurück, woher er kam. Egal, wie du sie drehst.',
  lead: 'Darum leuchten Velorückstrahler und Leuchtwesten so hell. Das Licht des Autos kommt genau zum Auto zurück.',
  p: ['Dreh den Eckspiegel. Der Strahl kommt trotzdem parallel zurück.', 'Auf dem Mond stehen solche Spiegel seit 1969. Ein Laserblitz von der Erde ist nach rund zweieinhalb Sekunden wieder da.', 'So weiss man: Der Mond entfernt sich jedes Jahr um knapp vier Zentimeter.'],
  T: [{art: 'laser', x: -560, y: -60, a: 0, farbe: 'gruen', name: 'Laser', nurOrt: true, schiene: 'y'}, {art: 'winkel', x: 330, y: 0, a: 0, gr: 190, name: 'Eckspiegel', ny: 220, von: -40, bis: 40}], tipp: [1, 'Dreh mich'],
  w: (T, R) => { const w = R.wege[0]; if (!w) return []; const n = w.P.length, a = Math.atan2(w.P[n - 1] - w.P[n - 3], w.P[n - 2] - w.P[n - 4]) / G; return [['Eckspiegel', 'gedreht um ' + Math.abs(Math.round(T[1].a)) + '°'], ['Zurück', Math.abs(Math.abs(a) - 180) < 1 ? 'genau parallel' : 'nur einmal abgeprallt']]; }},
{id: 'frei', n: 'Freies Labor', sub: 'Bau, was du willst', th: 'linse', frei: true,
  x: 'Hier baust du deinen eigenen Versuch. Hol dir Lampen, Spiegel, Linsen und Prismen auf den Tisch.',
  lead: 'Nichts ist falsch, alles darf leuchten. Tippe auf «Teile» und stell auf den Tisch, was du brauchst.',
  p: ['Antippen wählt ein Teil aus. Am gelben Knauf drehst du es.', 'Bei Lampen und Filtern wechselst du unten die Farbe.', 'Dein Aufbau bleibt gespeichert, bis du ihn abräumst.'],
  T: [{art: 'lampe', x: -560, y: 120, a: -14, breite: 16, n: 5}, {art: 'prisma', x: -200, y: 0, a: 0}, {art: 'spiegel', x: 330, y: 150, a: 215}], tipp: [2, 'Alles ist beweglich'],
  w: T => [['Teile auf dem Tisch', String(T.length)]]}
];
const IDX = {}; V.forEach((v, i) => { IDX[v.id] = i; v.i = i; });
function hell(R, o) { const e = R.treffer.get(o); return e ? klemm(e.L.reduce((s, q) => s + q.k * (q.l === 640 || q.l === 535 || q.l === 455 || q.l === 650 || q.l === 532 || q.l === 450 ? 1 : 1 / O.WELLEN.length), 0)) : 0; }
function fleck(b) { return b == null ? 'daneben' : b < 12 ? 'winzig' : komma(b / 10, b < 100 ? 1 : 0) + ' cm breit'; }
function knick(R) { const w = R.wege.find(q => Math.abs(q.l - 551) < 8); if (!w) return '–'; const P = w.P, n = P.length; let d = (Math.atan2(P[n - 1] - P[n - 3], P[n - 2] - P[n - 4]) - Math.atan2(P[3] - P[1], P[2] - P[0])) / G; d = Math.abs((d + 540) % 360 - 180); return grad(d); }
function mitteFarbe(R, o) { const e = R.treffer.get(o); if (!e) return 'dunkel'; const f = [0, 0, 0]; for (const q of e.L) if (Math.abs(q.u) < 22) for (let k = 0; k < 3; k++) f[k] += q.c[k] * q.k; return farbName(f); }

// ---------- Teile für das freie Labor ----------
const KISTE = [{art: 'lampe', breite: 16, n: 5, t: 'Schmale Lampe'}, {art: 'lampe', breite: 130, n: 11, t: 'Breite Lampe'}, {art: 'laser', farbe: 'rot', t: 'Laser'}, {art: 'prisma', t: 'Prisma'}, {art: 'linse', f: 240, h: 100, t: 'Sammellinse'}, {art: 'linse', f: -240, h: 100, t: 'Zerstreuungslinse'}, {art: 'spiegel', h: 90, t: 'Spiegel'}, {art: 'teiler', t: 'Halber Spiegel'}, {art: 'hohl', f: 180, h: 130, t: 'Hohlspiegel'}, {art: 'winkel', t: 'Eckspiegel'}, {art: 'filter', farbe: 'rot', t: 'Farbfilter'}, {art: 'gitter', t: 'Feines Gitter'}, {art: 'block', t: 'Glasblock'}, {art: 'halb', r: 100, t: 'Halbes Glas'}, {art: 'tropfen', r: 100, t: 'Wassertropfen'}, {art: 'diamant', gr: 240, t: 'Diamant'}, {art: 'schirm', h: 130, t: 'Schirm'}, {art: 'blende', h: 130, spalt: 14, t: 'Spalt'}, {art: 'wand', t: 'Klotz'}, {art: 'faser', b: 40, t: 'Glasfaser'}], FF = ['rot', 'gruen', 'blau', 'gelb', 'cyan', 'magenta'], LF = ['rot', 'gruen', 'blau'];
const merk = {get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* egal */ } }}, sauber = o => { const q = {...o}; for (const k of ['fl', 'flk', 'gegen', 'voll']) delete q[k]; return q; };

// ---------- Der Modus «Labor» ----------
let i0 = 0, offenI = null, uhr = 0;
const setz = (i, sanft) => { i0 = (i + V.length) % V.length; const v = V[i0]; let T = v.T; if (v.frei) { const m = merk.get('wissen.licht.tisch', null); if (m && m.length) T = m; } T = T.map(o => ({...o})); if (v.vor) v.vor(T, true); TI.stelle({T, tipp: v.tipp, zusatz: v.zusatz}); void sanft; knoepfe(); };
function knoepfe() { if (!api || api.V.modus !== 'labor') return; const v = V[i0], E = TI.E, o = E && E.an; if (v.frei) { const L = []; if (o) { L.push(['weg', 'Entfernen']); if (['laser', 'filter'].includes(o.art) || o.art === 'lampe') L.push(['farbe', 'Farbe: ' + NAME[o.farbe || 'weiss']]); } else L.push(['leer', 'Abräumen']); L.push(['teile', 'Teile', 'stell']); AB.leiste(L); } else AB.leiste([['neu', 'Von vorne'], ['raetsel', 'Rätsel'], ['stell', 'Mehr dazu', 'stell']]); }
function tafel(i) { offenI = i; const v = V[i], a = V[(i + V.length - 1) % V.length], b = V[(i + 1) % V.length]; api.tafelZeigen(`<div class="art">Versuch ${i + 1} von ${V.length}</div><h2>${v.n}</h2><p class="latein">${v.sub}</p><p class="lead">${v.lead}</p>${api.VOR}<ul class="punkte">${v.p.map(t => `<li>${t}</li>`).join('')}</ul>${v.mo && window.SchauModelle[v.mo] ? `<button class="pille voll an" data-mo="${v.mo}">${v.mt}</button>` : ''}<button class="pille voll" data-th="${v.th}">Mehr zum Ausprobieren</button><div class="pfeile"><button class="pille" data-lv="${a.i}">‹ ${a.n}</button><button class="pille" data-lv="${b.i}">${b.n} ›</button></div>`, {art: 'labor', id: v.id, schl: 'labor-' + v.id}); }
function kiste() { offenI = null; api.tafelZeigen(`<div class="art">Freies Labor</div><h2>Teile</h2><p class="lead">Antippen stellt ein Teil auf den Tisch.</p><ul class="kacheln teile">${KISTE.map((k, i) => `<li><button data-lt="${i}"><img src="${TI.kachel(k, 150, 94)}" alt=""><b>${k.t}</b></button></li>`).join('')}</ul>`, {art: 'kiste', schl: 'kiste'}); }
const merken = () => { if (V[i0].frei) merk.set('wissen.licht.tisch', TI.E.T.map(sauber)); };
AB.klick(d => {
  if (d.labor) { window.__schau.modus('labor', () => labor.waehle(d.labor)); return true; }
  if (d.lv) { AB.tourHalt(); setz(+d.lv); tafel(+d.lv); $('#tafel .inhalt').scrollTop = 0; return true; }
  if (d.lt) { const k = KISTE[+d.lt], E = TI.E; if (E.T.length >= 24) return true; const o = {...k}; delete o.t; const n = E.T.length; o.x = -200 + (n * 137) % 420; o.y = -160 + (n * 89) % 330; o.a = 0; E.T.push(o); E.an = o; E.bewegt = true; TI.neu(); merken(); knoepfe(); if (api.eng()) api.tafelZu(); return true; }
  return false;
});
const labor = D.modi.labor = {
  an(q) { api = q; TI.an(labor, q); AB.an(labor, q); AB.pins([]); offenI = null; setz(i0); $('#zeit').style.setProperty('--zf', '#6fe3ff'); },
  aus() { AB.aus(); TI.aus(); },
  bild(dt, t, F) { uhr = t; const v = V[i0], E = TI.E; if (v.vor && E) v.vor(E.T, false); TI.bild(dt, t, F); AB.texte(v.n, v.sub, v.w(E.T, TI.RES)); }, knoepfe, bewegt: merken,
  zu() { offenI = null; }, halt: () => AB.tourHalt(), schritt(d) { AB.tourHalt(); setz(i0 + d); if (api.offen && api.offen.art === 'labor') tafel(i0); else if (api.offen) api.tafelZu(); },
  waehle(id) { if (IDX[id] == null) return; setz(IDX[id]); tafel(IDX[id]); },
  tour() { if (AB.tour) { AB.tourHalt(); return; } AB.tourAn(V.slice(0, -1).map((v, i) => ({n: v.n, x: v.x, d: 7500, hin() { setz(i); TI.E.vorfuehr = true; }}))); },
  leiste(k) { AB.tourHalt(); const E = TI.E; if (k === 'stell') { if (api.offen) api.tafelZu(); else tafel(i0); } else if (k === 'neu') setz(i0); else if (k === 'raetsel') api.modus('raetsel'); else if (k === 'teile') { if (api.offen) api.tafelZu(); else kiste(); } else if (k === 'leer') { E.T.length = 0; E.an = null; TI.neu(); merken(); } else if (k === 'weg') { E.T.splice(E.T.indexOf(E.an), 1); E.an = null; TI.neu(); merken(); knoepfe(); } else if (k === 'farbe') { const L = E.an.art === 'filter' ? FF : E.an.art === 'laser' ? LF : ['weiss', ...LF]; E.an.farbe = L[(L.indexOf(E.an.farbe || 'weiss') + 1) % L.length]; TI.neu(); merken(); knoepfe(); } },
  suche: () => V.map(v => [v.n, 'labor.' + v.id, v.sub])
};

// ---------- Die Rätsel ----------
// L: Lösung [x, y, a] für jedes bewegliche Teil, in der Reihenfolge der Teile
const sp = (M, A, B) => { const a = Math.hypot(A[0] - M[0], A[1] - M[1]), b = Math.hypot(B[0] - M[0], B[1] - M[1]); return [M[0], M[1], Math.round(Math.atan2((A[1] - M[1]) / a + (B[1] - M[1]) / b, (A[0] - M[0]) / a + (B[0] - M[0]) / b) / G * 2) / 2]; };
const las = (x, y, a, farbe) => ({art: 'laser', x, y, a, farbe, fest: true}), lam = (x, y, a, breite = 40, n = 9) => ({art: 'lampe', x, y, a, breite, n, fest: true}), zi = (x, y, farbe, m = {}) => ({art: 'ziel', x, y, farbe, fest: true, ...m}), wa = (x, y, w, h, a = 0) => ({art: 'wand', x, y, w, h, a, fest: true}), spi = (x, y, a = 90, m = {}) => ({art: 'spiegel', x, y, a, ...m}), fi = (x, y, farbe) => ({art: 'filter', x, y, a: 0, farbe}), tei = (x, y, a = 90) => ({art: 'teiler', x, y, a});
const R = [
  {n: 'Um die Ecke', s: 'Dreh den Spiegel, bis das Ziel leuchtet', t: 'Der Strahl geht so hinaus, wie er hereinkommt.', T: [las(-600, -200, 0, 'rot'), zi(100, 250, 'rot'), spi(100, -200, 165, {nurDreh: true})], L: [[100, -200, 135]]},
  {n: 'Hin und zurück', s: 'Zwei Spiegel, ein Weg', t: 'Der erste Spiegel schickt den Strahl nach unten.', T: [las(-600, -250, 0, 'gruen'), zi(-400, 200, 'gruen'), spi(250, -250, 170, {nurDreh: true}), spi(250, 200, 80, {nurDreh: true})], L: [[250, -250, 135], [250, 200, 225]]},
  {n: 'Über die Mauer', s: 'Schieb und dreh beide Spiegel', t: 'Einmal schräg hinauf, dann schräg hinunter.', T: [las(-600, 60, 0, 'blau'), wa(80, 90, 34, 440), zi(560, 60, 'blau'), spi(-330, 270), spi(-130, 270)], L: [sp([-250, 60], [-600, 60], [80, -290]), sp([80, -290], [-250, 60], [560, 60])]},
  {n: 'Nur Rot', s: 'Welcher Filter gehört in den Strahl?', t: 'Ein Filter lässt nur seine eigene Farbe durch.', T: [lam(-600, 0, 0), zi(500, 0, 'rot'), fi(-150, 240, 'blau'), fi(0, 240, 'rot'), fi(150, 240, 'gruen')], L: [[-150, 240, 0], [0, 0, 0], [150, 240, 0]]},
  {n: 'Zwei auf einen Streich', s: 'Ein Laser, zwei Ziele', t: 'Der halbe Spiegel lässt eine Hälfte durch und wirft die andere zurück.', T: [las(-600, 0, 0, 'gruen'), zi(500, 0, 'gruen'), zi(-50, 290, 'gruen'), tei(-350, 250, 90)], L: [[-50, 0, 135]]},
  {n: 'Gelb gesucht', s: 'Mach Gelb aus Rot und Grün', t: 'Beide Strahlen müssen das gleiche Ziel treffen.', T: [las(-600, -240, 0, 'rot'), las(-600, 240, 0, 'gruen'), zi(480, 0, 'gelb'), spi(-60, -60), spi(-60, 60)], L: [sp([150, -240], [-600, -240], [480, 0]), sp([150, 240], [-600, 240], [480, 0])]},
  {n: 'Zurück zum Absender', s: 'Das Ziel liegt neben dem Laser', t: 'Zwei Spiegel im rechten Winkel schicken alles parallel zurück.', T: [las(-600, -70, 0, 'rot'), zi(-560, 70, 'rot'), {art: 'winkel', x: 250, y: 250, a: 35}], L: [[300, 0, 0]]},
  {n: 'Mehr Licht!', s: 'Das Ziel braucht fast den ganzen Strahl', t: 'Der Brennpunkt der Linse muss genau im Ziel liegen.', T: [lam(-600, 0, 0, 190, 15), zi(430, 0, 'weiss', {min: .85}), {art: 'linse', f: 300, h: 120, x: -100, y: 260, a: 90}], L: [[130, 0, 0]]},
  {n: 'Grün aus zwei Filtern', s: 'Es gibt keinen grünen Filter', t: 'Gelb lässt Rot und Grün durch. Cyan lässt Grün und Blau durch.', T: [lam(-600, 0, 0), zi(520, 0, 'gruen'), fi(-200, 240, 'gelb'), fi(0, 240, 'magenta'), fi(200, 240, 'cyan')], L: [[-200, 0, 0], [0, 240, 0], [100, 0, 0]]},
  {n: 'Blau herausfischen', s: 'Hol dir Blau aus dem weissen Licht', t: 'Dreh das Prisma. Blau wird am stärksten geknickt.', T: [lam(-600, 117, -19.5, 12, 5), zi(560, 262, 'blau', {r: 15, min: .12}), {art: 'prisma', x: -170, y: 210, a: 60}], L: [[-170, 0, 0]]},
  {n: 'Drei werden Weiss', s: 'Rot, Grün und Blau auf einen Punkt', t: 'Grün trifft schon. Hol die anderen zwei dazu.', T: [las(-600, -260, 0, 'rot'), las(-600, 0, 0, 'gruen'), las(-600, 260, 0, 'blau'), zi(500, 0, 'weiss'), spi(-150, -130), spi(-150, 130)], L: [sp([100, -260], [-600, -260], [500, 0]), sp([100, 260], [-600, 260], [500, 0])]},
  {n: 'Um die Kurve', s: 'Kein Spiegel weit und breit', t: 'Licht bleibt in der Glasfaser, solange es flach auf den Rand trifft.', T: [las(-640, -250, 0, 'gruen'), wa(-90, -190, 34, 330), zi(430, 140, 'gruen', {r: 38}), {art: 'faser', b: 60, weg: [['g', 120], ['b', 1.2, 190], ['g', 130], ['b', -1.2, 190], ['g', 200]], x: -330, y: 90, a: -20}], L: [[-540, -250, 2]]},
  {n: 'Der Sonnenofen', s: 'Sammle das Licht ohne Linse', t: 'Der Brennpunkt liegt vor dem Hohlspiegel. Du siehst ihn als gelbes Kreuz.', T: [lam(-600, 0, 0, 250, 17), zi(180, 0, 'weiss', {min: .75, r: 22}), {art: 'hohl', f: 240, h: 165, x: 420, y: 130, a: 25}], L: [[420, 0, 0]]},
  {n: 'Teilen und färben', s: 'Ein Ziel will Rot, eines will Blau', t: 'Erst teilen, dann färben.', T: [lam(-600, -100, 0), zi(520, -100, 'rot'), zi(0, 310, 'blau'), tei(-300, 250, 90), fi(250, 230, 'rot'), fi(400, 230, 'blau')], L: [[0, -100, 135], [250, -100, 0], [0, 120, 90]]},
  {n: 'Magenta', s: 'Diese Farbe fehlt im Regenbogen', t: 'Rot und Blau zusammen. Einer kommt durch, einer prallt ab.', T: [las(-600, -200, 0, 'rot'), las(0, 330, -90, 'blau'), zi(540, -200, 'magenta'), tei(-250, 200, 90)], L: [[0, -200, 45]]},
  {n: 'Das Schlüsselloch', s: 'Nur ein schmaler Spalt führt durch', t: 'Der Strahl muss gerade durch den Spalt.', T: [las(-600, 270, 0, 'gruen'), {art: 'blende', x: 60, y: -120, a: 0, h: 250, spalt: 34, fest: true}, wa(60, 260, 24, 250), zi(560, 250, 'gruen'), spi(-300, 100), spi(-450, 0), spi(300, 60)], L: [sp([-250, 270], [-600, 270], [-250, -120]), sp([-250, -120], [-250, 270], [400, -120]), sp([400, -120], [-250, -120], [560, 250])]},
  {n: 'Drei Ziele', s: 'Ein Laser für alle', t: 'Zuerst halb und halb, dann nochmals halb.', T: [las(-600, -150, 0, 'rot'), zi(560, -150, 'rot'), zi(-200, 300, 'rot'), zi(200, 300, 'rot'), tei(-350, 150, 90), tei(0, 150, 90)], L: [[-200, -150, 135], [200, -150, 135]]},
  {n: 'Regenbogen sortieren', s: 'Rot hierhin, Blau dorthin', t: 'Das Prisma fächert auf. Beide Ziele müssen gleichzeitig passen.', T: [lam(-620, 60, -19.5, 10, 5), zi(620, 252, 'rot', {r: 14, min: .10}), zi(560, 301, 'blau', {r: 14, min: .10}), {art: 'prisma', x: -250, y: 220, a: 100}], L: [[-300, -30, 0]]},
  {n: 'Gelb und Cyan', s: 'Drei Laser, zwei Mischungen', t: 'Grün wird für beide Ziele gebraucht. Teile es zuerst.', T: [las(-600, -250, 0, 'rot'), las(-600, 0, 0, 'gruen'), las(-600, 250, 0, 'blau'), zi(560, -250, 'gelb', {min: .3}), zi(560, 250, 'cyan', {min: .3}), tei(-250, -120, 90), spi(-250, 120), spi(100, 110)], L: [[-250, 0, 135], sp([-250, 120], [-250, 0], [560, 250]), sp([100, 0], [-250, 0], [560, -250])]},
  {n: 'Meisterstück', s: 'Rot, Grün und Blau aus einer Lampe', t: 'Zwei halbe Spiegel, ein ganzer, drei Filter. Oder findest du einen besseren Weg?', T: [lam(-620, -230, 0, 34, 7), zi(-300, 320, 'rot', {min: .12}), zi(50, 320, 'gruen', {min: .12}), zi(400, 320, 'blau', {min: .12}), tei(-500, 60, 90), tei(-420, 60, 90), spi(-340, 60, 90), fi(550, 0, 'rot'), fi(610, 0, 'gruen'), fi(670, 0, 'blau')], L: [[-300, -230, 135], [50, -230, 135], [400, -230, 135], [-300, 60, 90], [50, 60, 90], [400, 60, 90]]}
];
const beweglich = T => T.filter(o => !o.fest); let r0 = 0, geloest = {}, feier = 0, hilfe = 0;
const rsetz = i => { r0 = (i + R.length) % R.length; TI.stelle({T: R[r0].T, namen: false, zusatz: rzusatz}); feier = 0; hilfe = 0; merk.set('wissen.licht.raetsel.i', r0); rknoepfe(); };
function rknoepfe() { if (!api || api.V.modus !== 'raetsel') return; AB.leiste([['neu', 'Von vorne'], ['tipp', 'Tipp'], ['weiter', geloest[r0] ? 'Weiter' : 'Überspringen', 'stell']], hilfe ? 'tipp' : ''); }
// Tipp: der Platz des ersten Teils, das noch falsch steht, blinkt
function rzusatz(q) {
  if (hilfe) { const L = R[r0].L, B = beweglich(q.T); if (L) { const j = B.findIndex((o, i) => L[i] && (Math.hypot(o.x - L[i][0], o.y - L[i][1]) > 26 || Math.abs(((o.a - L[i][2]) % 180 + 270) % 180 - 90) > 4)); if (j >= 0) { const o = B[j], {x} = q; x.save(); x.globalAlpha = .28 + .22 * sin(q.t * 4); x.translate(L[j][0], L[j][1]); x.rotate(L[j][2] * G); TI.MAL[o.art]({...o, fl: null}, q.t); x.restore(); } } }
  if (feier > 0) { const {x} = q, a = klemm(feier * 3) * klemm((2.6 - feier) * 2 + 1); void a; }
}
function rtafel() { const n = Object.keys(geloest).length; api.tafelZeigen(`<div class="art">Rätsel ${r0 + 1} von ${R.length}</div><h2>${R[r0].n}</h2><p class="latein">${R[r0].s}</p><p class="lead">${R[r0].t}</p><p>${n ? `Du hast schon ${n} von ${R.length} Rätseln gelöst.` : 'Bring jedes Ziel in seiner Farbe zum Leuchten.'}</p>`, {art: 'raetsel', schl: 'raetsel-' + r0}); }
const raetsel = D.modi.raetsel = {
  an(q) { api = q; geloest = merk.get('wissen.licht.raetsel', {}); TI.an(raetsel, q); AB.an(raetsel, q); AB.pins([]); rsetz(merk.get('wissen.licht.raetsel.i', 0)); $('#zeit').style.setProperty('--zf', '#ffc24a'); },
  aus() { AB.aus(); TI.aus(); }, knoepfe: rknoepfe,
  bild(dt, t, F) { TI.bild(dt, t, F); const T = TI.E.T, Z = T.filter(o => o.art === 'ziel'), ok = Z.filter(o => O.erfuellt(o, TI.RES.treffer).ok).length; if (ok === Z.length && TI.E.bewegt && !feier) { feier = .001; hilfe = 0; const erst = !geloest[r0]; geloest[r0] = 1; merk.set('wissen.licht.raetsel', geloest); if (erst || true) [523, 659, 784].forEach((f, i) => setTimeout(() => api.ton.piep(f, .22, .07), i * 110)); rknoepfe(); } if (ok < Z.length) feier = 0; else if (feier) feier += dt; AB.texte(R[r0].n, feier ? 'Gelöst! Weiter zum nächsten' : R[r0].s, [['Rätsel', (r0 + 1) + ' von ' + R.length], ['Ziele', ok + ' von ' + Z.length], ['Gelöst', String(Object.keys(geloest).length)]]); },
  halt() { /* kein Rundgang */ }, schritt(d) { rsetz(r0 + d); if (api.offen) api.tafelZu(); }, waehle(id) { const i = +id; if (R[i]) rsetz(i); },
  leiste(k) { if (k === 'neu') rsetz(r0); else if (k === 'tipp') { if (R[r0].L) { hilfe = hilfe ? 0 : 1; rknoepfe(); } if (api.offen) api.tafelZu(); else if (hilfe || !R[r0].L) rtafel(); } else if (k === 'weiter') { rsetz(r0 + 1); if (api.offen) api.tafelZu(); } },
  suche: () => [['Licht-Rätsel', 'raetsel.0', 'Lenk den Strahl ins Ziel']]
};
window.__labor = {V, R, IDX, setz, tafel, kiste, KISTE, rsetz, beweglich, get i() { return i0; }, get r() { return r0; }, get geloest() { return geloest; },
  loese() { const L = R[r0].L, B = beweglich(TI.E.T); if (!L) return null; B.forEach((o, i) => { if (L[i]) { o.x = L[i][0]; o.y = L[i][1]; o.a = L[i][2]; } }); TI.E.bewegt = true; TI.rechneNeu(); return TI.E.T.filter(o => o.art === 'ziel').map(o => O.erfuellt(o, TI.RES.treffer)); }};
void uhr; void offenI;
})();
