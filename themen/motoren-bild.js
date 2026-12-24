// Wissen · Motoren: Formen bauen (drehen, ziehen, biegen) und als Metall zeichnen (WebGL 2). Masse in Millimetern.
(function () {
'use strict';
const PI = Math.PI, sin = Math.sin, cos = Math.cos;
const len = a => Math.hypot(...a), eins = a => { const l = len(a) || 1; return a.map(x => x / l); }, kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// ---------- Matrizen (spaltenweise) ----------
const M = {
  ein: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mal(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  ort: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], mass: (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
  dz(a) { const c = cos(a), s = sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }, dy(a) { const c = cos(a), s = sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }, dx(a) { const c = cos(a), s = sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
  kette: (...l) => l.reduce((a, b) => M.mal(a, b)), punkt: (m, p) => [0, 1, 2].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i])
};

// ---------- Konturen ----------
const flaeche = P => { let s = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; }); return s / 2; };
const richtung = (P, d) => (flaeche(P) > 0) === (d > 0) ? P : P.slice().reverse();
// Kanten mit Aussennormalen; Knicke über rund 32° bleiben scharf
function kanten(P, zu = true, grenze = .85) {
  const n = P.length, m = zu ? n : n - 1, E = []; let u = 0;
  for (let i = 0; i < m; i++) { const a = P[i], b = P[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-9; E.push({a, b, n: [dy / l, -dx / l], u, v: u + l}); u += l; }
  E.forEach((e, i) => { const g = f => f && f.n[0] * e.n[0] + f.n[1] * e.n[1] > grenze ? eins([f.n[0] + e.n[0], f.n[1] + e.n[1]]) : e.n; e.na = g(zu || i ? E[(i - 1 + m) % m] : null); e.nb = g(zu || i < m - 1 ? E[(i + 1) % m] : null); }); return E;
}
function versetzt(P, d) { const n = P.length, N = P.map((a, i) => { const b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }); return P.map((p, i) => { const a = N[(i - 1 + n) % n], b = N[i], k = Math.max(.3, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + (a[0] + b[0]) / k * d, p[1] + (a[1] + b[1]) / k * d]; }); }
const kreis = (r, n = 48, x = 0, y = 0, a0 = 0) => Array.from({length: n}, (_, i) => [x + r * cos(a0 + i / n * 2 * PI), y + r * sin(a0 + i / n * 2 * PI)]);
const bogen = (x, y, r, a0, a1, n = 16) => Array.from({length: n + 1}, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * PI / 180; return [x + r * cos(a), y + r * sin(a)]; });
// Ecken runden
function rund(P, r, n = 5) { const o = [], m = P.length; P.forEach((p, i) => { const a = P[(i - 1 + m) % m], b = P[(i + 1) % m], u = eins([a[0] - p[0], a[1] - p[1]]), v = eins([b[0] - p[0], b[1] - p[1]]), R = p[2] == null ? r : p[2], k = Math.min(R, Math.hypot(a[0] - p[0], a[1] - p[1]) * .48, Math.hypot(b[0] - p[0], b[1] - p[1]) * .48); if (k < .05) { o.push([p[0], p[1]]); return; } for (let j = 0; j <= n; j++) { const t = j / n, s = 1 - t; o.push([s * s * (p[0] + u[0] * k) + 2 * s * t * p[0] + t * t * (p[0] + v[0] * k), s * s * (p[1] + u[1] * k) + 2 * s * t * p[1] + t * t * (p[1] + v[1] * k)]); } }); return o; }
// Vieleck mit Löchern in Dreiecke zerlegen (Ohren abschneiden)
const seite = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const schneidet = (a, b, c, d) => { const w = seite(a, b, c), x = seite(a, b, d), y = seite(c, d, a), z = seite(c, d, b); return w * x < 0 && y * z < 0; };
function dreiecke(P, L = []) {
  let R = P.slice(); const rest = L.map(h => ({h, i: h.reduce((m, p, i) => p[0] > h[m][0] ? i : m, 0)})).sort((a, b) => b.h[b.i][0] - a.h[a.i][0]);
  rest.forEach(({h, i}, k) => { const p = h[i], W = R.map((q, j) => [Math.hypot(q[0] - p[0], q[1] - p[1]), j]).sort((a, b) => a[0] - b[0]), alle = [R, ...rest.slice(k).map(x => x.h)]; const f = W.find(([, j]) => alle.every(l => l.every((q, m) => !schneidet(p, R[j], q, l[(m + 1) % l.length])))) || W[0], j = f[1]; R = [...R.slice(0, j + 1), ...h.slice(i), ...h.slice(0, i + 1), ...R.slice(j)]; });
  const o = [], I = R.map((_, i) => i); let wache = R.length * 3, i = 0; const gl = (a, b) => Math.abs(a[0] - b[0]) < 1e-7 && Math.abs(a[1] - b[1]) < 1e-7;
  while (I.length > 3 && wache-- > 0) { let da = false; for (let v = 0; v < I.length; v++) { const n = I.length, k = (i + v) % n, a = R[I[(k - 1 + n) % n]], b = R[I[k]], c = R[I[(k + 1) % n]], s = seite(a, b, c); if (s <= 1e-9) { if (Math.abs(s) <= 1e-9 && v > n - 2) { I.splice(k, 1); da = true; break; } continue; }
    if (I.some(q => { const p = R[q]; return !gl(p, a) && !gl(p, b) && !gl(p, c) && seite(a, b, p) >= 0 && seite(b, c, p) >= 0 && seite(c, a, p) >= 0; })) continue; o.push(a, b, c); I.splice(k, 1); i = k; da = true; break; } if (!da) { const k = I.findIndex((_, q) => Math.abs(seite(R[I[(q - 1 + I.length) % I.length]], R[I[q]], R[I[(q + 1) % I.length]])) < 1e-6); if (k < 0) break; I.splice(k, 1); } }
  if (I.length === 3) o.push(...I.map(q => R[q])); return o;
}

// ---------- Körper: Liste aus je 8 Zahlen (Ort, Normale, Bildlage) ----------
const ecke = (o, p, n, u = 0, v = 0) => o.push(p[0], p[1], p[2], n[0], n[1], n[2], u, v);
const vier = (o, a, b, c, d) => { for (const q of [a, b, c, a, c, d]) ecke(o, ...q); };
function zug(P, z0, z1, {loch = [], fase = 0, vorn = true, hinten = true, grenze = .85} = {}) {
  const o = [], L = [richtung(P, 1), ...loch.map(h => richtung(h, -1))], I = fase ? L.map(l => versetzt(l, -fase)) : L, fv = vorn ? fase : 0, fh = hinten ? fase : 0, W = Math.SQRT1_2;
  L.forEach((l, j) => { const K = kanten(l, true, grenze), Q = I[j], n = l.length; K.forEach((e, i) => { const {a, b, na, nb} = e;
    vier(o, [[...a, z0 + fh], [...na, 0], e.u, z0], [[...b, z0 + fh], [...nb, 0], e.v, z0], [[...b, z1 - fv], [...nb, 0], e.v, z1], [[...a, z1 - fv], [...na, 0], e.u, z1]);
    const c = Q[i], d = Q[(i + 1) % n], f = (m, s) => [m[0] * W, m[1] * W, s * W];
    if (fv) vier(o, [[...a, z1 - fv], f(na, 1), e.u, z1], [[...b, z1 - fv], f(nb, 1), e.v, z1], [[...d, z1], f(nb, 1), e.v, z1], [[...c, z1], f(na, 1), e.u, z1]);
    if (fh) vier(o, [[...a, z0 + fh], f(na, -1), e.u, z0], [[...b, z0 + fh], f(nb, -1), e.v, z0], [[...d, z0], f(nb, -1), e.v, z0], [[...c, z0], f(na, -1), e.u, z0]); }); });
  if (vorn || hinten) { const D = dreiecke(I[0], I.slice(1)); for (const p of D) { if (vorn) ecke(o, [p[0], p[1], z1], [0, 0, 1], p[0], p[1]); } if (hinten) for (const p of D) ecke(o, [p[0], p[1], z0], [0, 0, -1], p[0], p[1]); }
  return o;
}
const deckel = (P, z, loch = [], n = 1) => { const o = []; for (const p of dreiecke(richtung(P, 1), loch.map(h => richtung(h, -1)))) ecke(o, [p[0], p[1], z], [0, 0, n], p[0], p[1]); return o; };
// Drehkörper: Umriss [Radius, Höhe]; Achse y oder z
function dreh(P, {n = 64, a0 = 0, a1 = 2 * PI, achse = 'y', zu = true, grenze = .85, kappen = true} = {}) {
  const o = [], Q = zu ? richtung(P, 1) : P, y = achse === 'y', w = (r, h, a) => y ? [r * cos(a), h, r * sin(a)] : [r * cos(a), r * sin(a), h], K = kanten(Q, zu, grenze).filter(e => e.a[0] > 1e-6 || e.b[0] > 1e-6);
  for (const e of K) for (let i = 0; i < n; i++) { const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n, s = Math.max(e.a[0], e.b[0]); vier(o, [w(...e.a, p), w(...e.na, p), p * s, e.u], [w(...e.a, q), w(...e.na, q), q * s, e.u], [w(...e.b, q), w(...e.nb, q), q * s, e.v], [w(...e.b, p), w(...e.nb, p), p * s, e.v]); }
  if (zu && kappen && Math.abs(a1 - a0) < 6.28) for (const [a, s] of [[a0, -1], [a1, 1]]) { const t = y ? [-sin(a) * s, 0, cos(a) * s] : [-sin(a) * s, cos(a) * s, 0]; for (const p of dreiecke(Q)) ecke(o, w(...p, a), t, p[0], p[1]); }
  return o;
}
const walze = (r, z0, z1, f = .8, n = 48) => dreh([[0, z0], [r - f, z0], [r, z0 + f], [r, z1 - f], [r - f, z1], [0, z1]], {achse: 'z', n});
// Rohr entlang eines Weges; eben = Weg liegt in der xy-Ebene (für halbe, aufgeschnittene Kanäle)
function rohr(W, r, {n = 14, zu = false, von = 0, bis = 2 * PI, innen = false, eben = false, enden = false} = {}) {
  const o = [], m = W.length, R = typeof r === 'function' ? r : () => r, T = W.map((p, i) => { const a = W[zu ? (i - 1 + m) % m : Math.max(0, i - 1)], b = W[zu ? (i + 1) % m : Math.min(m - 1, i + 1)]; return eins([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); }); let N = eins(kreuz(T[0], Math.abs(T[0][2]) < .8 ? [0, 0, 1] : [0, 1, 0]));
  let u = 0; const F = W.map((p, i) => { if (i) u += len([p[0] - W[i - 1][0], p[1] - W[i - 1][1], p[2] - W[i - 1][2]]); if (eben) return [p, eins([T[i][1], -T[i][0], 0]), [0, 0, 1], u, R(i / (m - 1))]; const d = N[0] * T[i][0] + N[1] * T[i][1] + N[2] * T[i][2]; N = eins([N[0] - d * T[i][0], N[1] - d * T[i][1], N[2] - d * T[i][2]]); return [p, N, kreuz(T[i], N), u, R(i / (m - 1))]; });
  const g = (f, a) => { const c = cos(a), s = sin(a), v = [0, 1, 2].map(k => f[1][k] * c + f[2][k] * s); return [[0, 1, 2].map(k => f[0][k] + v[k] * f[4]), innen ? v.map(x => -x) : v, f[3], a * f[4]]; };
  for (let i = 0; i < (zu ? m : m - 1); i++) for (let j = 0; j < n; j++) { const a = von + (bis - von) * j / n, b = von + (bis - von) * (j + 1) / n, p = F[i], q = F[(i + 1) % m]; vier(o, g(p, a), g(q, a), g(q, b), g(p, b)); }
  if (enden) for (const [f, s, t] of [[F[0], -1, T[0]], [F[m - 1], 1, T[m - 1]]]) for (let j = 0; j < n; j++) { const a = von + (bis - von) * j / n, b = von + (bis - von) * (j + 1) / n; for (const p of [f[0], g(f, a)[0], g(f, b)[0]]) ecke(o, p, t.map(x => x * s)); }
  return o;
}
function setze(o, m) { const r = new Array(o.length), k = [0, 1, 2].map(i => Math.hypot(m[i * 4], m[i * 4 + 1], m[i * 4 + 2])); for (let i = 0; i < o.length; i += 8) { const p = M.punkt(m, [o[i], o[i + 1], o[i + 2]]), a = [o[i + 3] / k[0], o[i + 4] / k[1], o[i + 5] / k[2]], n = eins([0, 1, 2].map(j => m[j] / k[0] * a[0] + m[4 + j] / k[1] * a[1] + m[8 + j] / k[2] * a[2])); r[i] = p[0]; r[i + 1] = p[1]; r[i + 2] = p[2]; r[i + 3] = n[0]; r[i + 4] = n[1]; r[i + 5] = n[2]; r[i + 6] = o[i + 6]; r[i + 7] = o[i + 7]; } return r; }
const samt = (...l) => { const o = []; for (const x of l) for (let i = 0; i < x.length; i++) o.push(x[i]); return o; };
// Sechskant-Schraube, Kopf nach vorn (+z)
const schraube = (x, y, z, r = 5, h = 5) => setze(samt(zug(kreis(r, 6), 0, h, {fase: .7}), walze(r * 1.25, -1.4, 0, .3, 24)), M.ort(x, y, z));
// Zahnrad
function zahnrad(z, r, {kopf = 2, fuss = 2.4, innen = false} = {}) { const P = [], s = innen ? -1 : 1; for (let i = 0; i < z; i++) for (const [t, h] of [[-.27, -fuss], [-.13, kopf], [.13, kopf], [.27, -fuss]]) { const a = (i + t) / z * 2 * PI; P.push([(r + s * h) * cos(a), (r + s * h) * sin(a)]); } return P; }

// ---------- Zeichnen ----------
const V3 = '#version 300 es\nprecision highp float;precision highp int;\n';
const TEIL_V = V3 + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aT; layout(location=3) in vec4 aR; uniform mat4 uVP,uM,uSM; out vec3 vW,vN,vL,vNL; out vec2 vT; out vec4 vS,vR;
void main(){ vec4 w=uM*vec4(aP,1.); vW=w.xyz; mat3 m=mat3(uM); vec3 k=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])); vN=m*(aN/k); vL=aP; vNL=aN; vT=aT; vR=aR; vS=uSM*vec4(w.xyz+normalize(vN)*1.4,1.); gl_Position=uVP*w; }`;
const TEIL_F = V3 + `precision highp sampler2DShadow; in vec3 vW,vN,vL,vNL; in vec2 vT; in vec4 vS,vR; out vec4 o;
uniform vec3 uAuge,uF,uGlut,uLicht,uLP,uLF,uTag; uniform vec2 uDr; uniform vec3 uMi; uniform float uBl,uMe,uRa,uAl,uFade,uSch,uWahl,uZeit,uLauf,uTief,uSeite; uniform int uMus; uniform mat4 uM3; uniform sampler2DShadow uS; uniform sampler2D uK;
float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float rau(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
// Fotostudio: dunkler Raum, grosses Licht oben, zwei Leuchtstreifen an den Seiten
vec3 studio(vec3 d,float r){ d=vec3(d.x*uDr.x-d.z*uDr.y,d.y,d.z*uDr.x+d.x*uDr.y); float k=.05+.75*r; vec3 c=mix(vec3(.030,.032,.045),vec3(.13,.14,.18),smoothstep(-.6,1.,d.y));
 c+=vec3(1.9,1.82,1.7)*smoothstep(.80-k,.80+k*.6,dot(d,normalize(vec3(-.25,.86,.45))))*(1.-.45*r);
 float a=atan(d.x,d.z); c+=vec3(.75,1.05,1.7)*smoothstep(.16+k*.8,.16-k*.1,abs(a+1.35))*smoothstep(.85+k*.3,.35,abs(d.y-.1))*(1.-.6*r);
 c+=vec3(.98,.84,.68)*smoothstep(.13+k*.8,.13-k*.1,abs(a-1.45))*smoothstep(.85+k*.3,.35,abs(d.y-.05))*(1.-.6*r);
 c+=vec3(.27,.28,.31)*smoothstep(1.4,.0,abs(a-.05))*smoothstep(1.,.2,abs(d.y)); c+=vec3(.55,.52,.5)*smoothstep(.10+k*.6,.0,abs(a-.35))*smoothstep(.7+k*.3,.2,abs(d.y-.25))*(1.-.7*r); return c; }
// Schuppen: Abstand zur nächsten Zellgrenze (0 = Fuge)
float zellen(vec3 q){ vec3 i=floor(q-.5); float a=9.,b=9.; for(int k=0;k<8;k++){ vec3 g=i+vec3(float(k&1),float((k>>1)&1),float(k>>2)); vec3 c=g+.5+.86*(vec3(h31(g),h31(g+17.),h31(g+41.))-.5); float d=dot(q-c,q-c); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return sqrt(b)-sqrt(a); }
float schatten(){ vec3 p=vS.xyz*.5+.5; if(any(greaterThan(abs(p-.5),vec3(.499)))) return 1.; float s=0.; for(int i=0;i<9;i++) s+=texture(uS,vec3(p.xy+vec2(float(i%3)-1.,float(i/3)-1.)*.00085,p.z-.0016)); return s/9.; }
void main(){
 if(uFade<1.){ vec2 q=floor(mod(gl_FragCoord.xy,4.)); float b=mod(q.x*2.+q.y*3.+floor(q.x*.5+q.y)*5.,16.)/16.+.03; if(b>uFade) discard; }
 if(uSeite!=0.&&dot(vN,uAuge-vW)*uSeite<0.) discard;
 vec3 n=normalize(vN),v=normalize(uAuge-vW); if(uMus==9){ float r=length(vW.xz)/900.; float s=schatten(); vec3 c=mix(vec3(.020,.022,.036),vec3(.0048,.0056,.0135),smoothstep(0.,.62,r))*(.38+.62*s); c+=uGlut*exp(-r*r*(uLauf>1.?9.:34.))*s; if(uLauf>1.){ vec2 q=abs(fract(vW.xz/uLauf)-.5)*uLauf,w=fwidth(vW.xz)*.8; float g=max(smoothstep(.55+w.x,.55,uLauf*.5-q.x),smoothstep(.55+w.y,.55,uLauf*.5-q.y)); c+=uGlut*2.6*g*exp(-r*r*5.)*(.35+.65*s); } o=vec4(pow(c,vec3(1./2.2)),smoothstep(.95,.35,r)); return; }
 vec3 F=uF,gz=uGlut; float me=uMe,ra=uRa; bool schnitt=uSch>.5&&vL.z>-.06&&vNL.z>.97;
 if(schnitt){ float w=rau(vL*vec3(.10,1.7,1.)); F=uSch>1.5?mix(vec3(.225,.215,.200),vec3(.180,.172,.160),w):mix(vec3(.335,.026,.022),vec3(.285,.020,.018),w); me=0.; ra=.34; }
 else if(uMus==1){ float w=rau(vec3(vT.y*3.2,vT.x*.05,1.))-.5; ra+=w*.12; n=normalize(n+w*.035); }
 else if(uMus==2){ vec3 q=vL*.42; float a=rau(q),e=.35; vec3 g=vec3(rau(q+vec3(e,0,0))-a,rau(q+vec3(0,e,0))-a,rau(q+vec3(0,0,e))-a); n=normalize(n-g*.105); F*=.95+.10*rau(vL*.06); }
 else if(uMus==3){ float w=fract(vT.x/3.1)-.5; vec3 t=normalize(cross(n,dFdx(vW)*1e-4+vec3(.001,.002,1.))); n=normalize(n+t*w*1.15); F*=1.-.62*smoothstep(.33,.5,abs(w)); }
 else if(uMus==4){ float w=fract((vT.x+uLauf)/8.); F*=.55+.6*smoothstep(.12,.2,abs(w-.5)); }
 else if(uMus==5){ vec2 q=abs(vL.xy); float k=abs(vNL.z)>.7?max(q.x-8.,q.y-uLauf):vT.y, w=fract(k/2.05)-.5; F*=(1.-.66*smoothstep(.30,.5,abs(w)))*(.9+.2*h31(vec3(floor(k/2.05),2.,3.))); if(abs(vNL.z)<.7){ vec3 t=normalize(mat3(uM3)*vec3(0,0,1)); n=normalize(n+t*w*1.1); } }
 else if(uMus==6){ vec3 q=uLauf<.5?vL:(uLauf<1.5?vL.yxz:vL.zyx); float g=rau(vec3(q.x*.005,q.y*.040,q.z*.040)),j=fract((q.y*.8+q.z*.6)*.040+g*2.4),w=smoothstep(.0,.8,j)*smoothstep(1.,.84,j),f=rau(vec3(q.x*.030,q.y*1.1,q.z*1.1)); F*=mix(vec3(1.14,1.10,1.05),vec3(.60,.52,.45),w*.8)*(.78+.40*f); ra+=.14*(f-.5); n=normalize(n+(f-.5)*.09); }
 else if(uMus==7){ vec3 a=abs(vNL); vec2 q=a.y>.6?vL.xz:a.x>a.z?vL.zy:vL.xy; float r=floor(q.y/20.); vec2 b=vec2(q.x/42.+.5*mod(r,2.),q.y/20.),c=abs(fract(b)-.5); float fu=max(smoothstep(.455,.49,c.x),smoothstep(.41,.48,c.y)); F*=mix(.70+.55*h31(vec3(floor(b),3.)),.42,fu)*(.78+.44*rau(vL*.22)); n=normalize(n+(rau(vL*.45)-.5)*.40); }
 else if(uMus==8){ vec3 q=vW*.045; float t=uZeit*(.6+uLauf),e=.5,a=rau(q+vec3(-t,t*.6,t*.3)),b=rau(q*2.3+vec3(t,t,-t)); n=normalize(n+vec3(rau(q+vec3(e-t,t*.6,t*.3))-a,0.,rau(q+vec3(-t,t*.6,e+t*.3))-a)*.55+(b-.5)*.10); F*=.86+.30*b; }
 else if(uMus==10){ vec2 q=vT/uTief; float z=floor(q.y/4.6),y=fract(q.y/4.6),w=floor(q.x/1.25),b=h31(vec3(w,z,1.)),wo=step(.17,h31(vec3(floor(q.x/1.25/5.3+z*.37),w-floor(w/6.)*6.,z+9.)))*step(.13,b); float m=smoothstep(.20,.28,y)*smoothstep(.80,.70,y)*wo*(.35+.65*step(.32,fract(q.x/1.25)))*step(.24+.5*step(.72,b)*step(.5,y),.9); F=mix(F,vec3(.028,.026,.030),m*uLauf); }
 // Erdinneres: 12 Weltkarte, 13 Gesteinsschichten, 14 glühend und fliessend, 15 Granit
 else if(uMus==12){ vec3 q=normalize(vL); F=pow(textureLod(uK,vec2(.7778-atan(q.z,q.x)/6.28318531,.5-asin(clamp(q.y,-1.,1.))/3.14159265),0.).rgb,vec3(2.2))*1.25+.004; ra=mix(.30,.75,smoothstep(.02,.08,F.r)); }
 else if(uMus==13){ float y=vL.y*.105+rau(vL*vec3(.011,.016,.011))*2.1,b=floor(y),q=y-b; F*=(.66+.62*h31(vec3(b,1.,2.)))*(1.-.42*smoothstep(.10,.0,q))*(.86+.28*rau(vL*vec3(.22,.95,.22))); n=normalize(n+(rau(vL*vec3(.3,.8,.3))-.5)*.22); }
 else if(uMus==14){ vec3 q=vL*uTief; float t=uZeit*uLauf,w=rau(q*.9+vec3(t*.21,-t*.55,3.)),a=rau(q*1.9+vec3(w*2.3,-t+w*1.4,t*.17)),r=1.-abs(2.*rau(q*3.1+vec3(a*1.7,-t*1.3,w*2.))-1.); gz*=.42+1.15*a*a+.30*w*r; F*=.6+.6*a; }
 else if(uMus==15){ float a=rau(vL*.50),b=rau(vL*1.15+7.),d=rau(vL*.82+31.); F*=.74+.50*a; F=mix(F,F*.30,smoothstep(.66,.76,b)); F=mix(F,vec3(.60,.47,.42),.42*smoothstep(.64,.76,d)); n=normalize(n+(rau(vL*.9)-.5)*.24); }
 // 16 Landschaft: uTief 2 Himmel, 1 fertig beleuchtete Karte, 0 Farbe aus der Karte; uLauf = Dunst, uGlut = Dunstfarbe
 else if(uMus==16){ if(uTief>1.5){ o=vec4(textureLod(uK,vT,0.).rgb+(h31(vec3(gl_FragCoord.xy,1.))-.5)/170.,uAl); return; } if(uTief>.5){ float w=length(uAuge-vW); vec3 k=pow(texture(uK,vT).rgb,vec3(2.2)); float d1=rau(vW*.055)-.5,d2=rau(vW*.31+9.)-.5,d3=rau(vW*1.7)-.5; k*=1.+.34*d1*smoothstep(4200.,700.,w)+.36*d2*smoothstep(1300.,160.,w)+.34*d3*smoothstep(260.,20.,w); k*=.40+.60*schatten(); k=mix(uGlut,k,exp(-pow(w*uLauf,1.4))); o=vec4(pow(k,vec3(1./2.2)),1.); return; } F=pow(textureLod(uK,vT,0.).rgb,vec3(2.2))*(1.+(.20*(rau(vW*.33)-.5)+.16*(rau(vW*2.3)-.5))*smoothstep(500.,60.,length(uAuge-vW))); gz=vec3(0.); }
 else if(uMus==17){ vec2 wu=vT; if(uTief>.85&&uTief<.95) wu+=(vec2(rau(vL*uLauf*14.),rau(vL*uLauf*14.+9.))+.5*vec2(rau(vL*uLauf*45.),rau(vL*uLauf*45.+5.))-.75)*6e-4; vec3 k=pow(texture(uK,wu).rgb,vec3(2.2)); float l=dot(n,uLicht),nvv=max(dot(n,v),0.); if(uTief<.5){ float w=uTief<.1?rau(vL*uLauf)-.5:0.; k*=uF*(1.+.35*w)*(.012+1.9*pow(max(l,0.),.75)); } else { float t=smoothstep(-.10,.30,l)*uF.x,rim=pow(1.-nvv,2.6); if(uLauf>0.){ float fw=length(fwidth(vL))*uLauf; k*=1.+.34*(rau(vL*uLauf)-.5)*smoothstep(1.2,.3,fw)+.34*(rau(vL*uLauf*6.)-.5)*smoothstep(1.2,.3,fw*6.)+.30*(rau(vL*uLauf*36.)-.5)*smoothstep(1.2,.3,fw*36.); } k=k*(.004+1.62*t); if(uTief>.95) k+=pow(textureLod(uK,vec2(fract(vT.x)*.5,.5+vT.y*.5),0.).rgb,vec3(1.6))*vec3(1.5,1.2,.8)*(1.-smoothstep(.0,.35,t)); rim*=1.-uMe; k+=(vec3(.10,.30,.85)*rim*1.25+vec3(.020,.045,.11)*(.4+.6*rim)*(1.-uMe))*(.03+t)*1.; k+=vec3(.9,.35,.10)*rim*.35*smoothstep(-.25,.0,l)*smoothstep(.28,.02,l)*uF.x; } k+=uGlut; if(uWahl<0.) k*=1.+uWahl*.5; k=(k*(2.51*k+.03))/(k*(2.43*k+.59)+.14); o=vec4(pow(clamp(k,0.,1.),vec3(1./2.2))+(h31(vec3(gl_FragCoord.xy,1.))-.5)/200.,uAl); return; }
 // 20 Lufthülle der Erde: Licht wird entlang des Blicks gestreut. uF = oben beim Auge, uGlut = Höhe in km und Dunst, uTief = Dicke, uLauf = Helligkeit
 else if(uMus==20){ vec3 d=-v; float m=uTief,R=6371.,h=uGlut.x,H=100.*m,r0=R+h,b=r0*dot(uF,d),cg=h*(2.*R+h),D=b*b-(h-H)*(2.*R+H+h); if(D<=0.) discard; float q=sqrt(D),t0=max(-b-q,0.),t1=-b+q,G=b*b-cg; if(t1<=0.) discard; if(b<0.&&G>0.) t1=min(t1,max(0.,-b-sqrt(G))); vec3 bR=vec3(5.8,13.5,33.1)*1e-3/m,L=vec3(0.); float bM=uGlut.y/m,mu=dot(d,uLicht),pR=.0597*(1.+mu*mu)+.012,pM=.0336/pow(1.5776-1.52*mu,1.5)+.01,dr=0.,dm=0.,su=dot(uF,uLicht); bool drin=h<H;
  for(int i=0;i<16;i++){ float a=float(i)/16.,e=float(i+1)/16.; if(drin){ a*=a; e*=e; } float ta=mix(t0,t1,a),tb=mix(t0,t1,e),t=.5*(ta+tb),dt=tb-ta,r=sqrt(max(r0*r0+2.*b*t+t*t,R*R)),z=max(cg+2.*b*t+t*t,0.)/(r+R)/m,er=exp(-z/8.)*dt,em=exp(-z/1.3)*dt,cs=(r0*su+t*mu)/r+sqrt(2.*z*m/R)*.95,am=1./(max(cs,0.)+.035); vec3 T=exp(-bR*(dr+er*.5)-bM*1.1*(dm+em*.5)-am*m*(bR*8.*exp(-z/8.)+bM*1.3*exp(-z/1.3))); L+=T*smoothstep(-.05,.05,cs)*(bR*er*pR+bM*em*pM); dr+=er; dm+=em; }
  vec3 c=L*uLauf,T=exp(-bR*dr-bM*1.1*dm); c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); float a=clamp(max(1.-dot(T,vec3(.3,.4,.3)),max(c.r,max(c.g,c.b))),.0001,1.); o=vec4(c/a+(h31(vec3(gl_FragCoord.xy,1.))-.5)/200.,a*uAl); return; }
 // 18 Flamme und glühende Luft: uF = Höhe voll, Höhe aus, Körnung; uTief 1 = Strahl, 0 = Hülle. 19 Knitterfolie
 else if(uMus==18){ float q=abs(dot(n,v)),k=clamp((vL.y-uF.y)/(uF.x-uF.y),0.,1.),w=rau(vec3(vL.x*uF.z,vL.y*uF.z*.45+uZeit*uLauf,vL.z*uF.z)),s=(uTief>.5?pow(q,1.5):mix(.16,1.,pow(1.-q,1.7)))*smoothstep(0.,.6,k)*(.60+.70*w); vec3 c=uGlut*(uTief>.5?.35+1.1*q*(.35+.65*k):.55+.8*k); c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),clamp(uAl*s,0.,1.)); return; }
 else if(uMus==19){ vec3 g=vec3(0.); for(int i=0;i<2;i++){ vec3 p=vL*(i==0?.15:.40)+float(i)*7.3; float e=.5,a=abs(2.*rau(p)-1.); g+=vec3(abs(2.*rau(p+vec3(e,0,0))-1.)-a,abs(2.*rau(p+vec3(0,e,0))-1.)-a,abs(2.*rau(p+vec3(0,0,e))-1.)-a)*(i==0?.60:.30); } n=normalize(n-g); F*=.82+.26*rau(vL*.07); }
 // 21 Tierhaut: uF Grundfarbe, uGlut Zeichnung, vR Ruhelage und Malwert, uLauf 0 glatt, 1 Schuppen, 2 Fell oder Federn, 3 kurzes Fell, 4 Falten, uTief Grösse
 else if(uMus==21){ gz=vec3(0.); vec3 q=vR.xyz; float m=smoothstep(.34,.66,vR.w+(rau(q*.17)-.5)*.42+(rau(q*.55+9.)-.5)*.16),b=smoothstep(.40,.02,vT.y); F=mix(uF,uGlut,m); F=mix(F,F*.72+vec3(.20,.165,.115),b*.72); F*=.80+.40*rau(q*.075+3.); float he=0.,kr=0.;
  if(uLauf>3.5){ vec3 k=q+3.*vec3(rau(q*.09),rau(q*.09+4.),rau(q*.09+8.)),w=vec3(k.x*.30,k.y,k.z*.30)/uTief; float fw=smoothstep(.9,.25,length(fwidth(w))),l=smoothstep(0.,.34,abs(2.*rau(w)-1.)),j=smoothstep(0.,.30,abs(2.*rau(vec3(k.x*.9,k.y*.34,k.z*.9)/uTief+7.)-1.)),z=l*(.45+.55*j); he=z*.085*uTief; kr=fw; F*=mix(1.,.80+.24*z,fw); }
  else if(uLauf>2.5){ vec3 w=vec3(q.x*.45,q.y*1.3,q.z*1.3)/uTief; float fw=smoothstep(1.2,.35,length(fwidth(w))),a=rau(w+rau(q*.2)*1.5),d=rau(w*2.2+5.),z=a*.6+d*.4; he=z*.20*uTief; kr=fw; F*=mix(1.,.80+.40*z,fw); }
  else if(uLauf>1.5){ vec3 w=vec3(q.x*.10,q.y*.62,q.z*.62)/uTief; float fw=smoothstep(1.1,.35,length(fwidth(w))); float a=rau(w+rau(q*.09)*2.),d=rau(w*2.3+5.); he=(a*.7+d*.3)*.55*uTief; kr=fw; F*=mix(1.,.62+.76*(a*.65+d*.35),fw); }
  else if(uLauf>.5){ vec3 w=q/uTief; float fw=smoothstep(.75,.22,length(fwidth(w))),z=zellen(w); z=smoothstep(.02,.50,z); he=z*.25*uTief; kr=fw; F*=mix(1.,.74+.32*z,fw); ra=mix(ra,ra+.10*(1.-z),fw); }
  else { he=rau(q*.35)*.10; kr=.6; }
  vec3 p1=dFdx(vW),p2=dFdy(vW),r1=cross(p2,n),r2=cross(n,p1); float de=dot(p1,r1); vec3 gr=sign(de)*(dFdx(he)*r1+dFdy(he)*r2); n=normalize(abs(de)*n-kr*gr+n*1e-7); }
 float gl=0.; if(uMus==11) gl=1.;
 if(uMus==8){ float k=dot(n,v); if(k<.25) n=normalize(n+v*(.25-k)); } if(dot(vN,v)<0.) n=-n; { float q=dot(n,v); if(q<.01) n=normalize(n+v*(.01-q)); } float nv=max(dot(n,v),.02); vec3 f0=mix(vec3(.045),F,me),r=normalize(reflect(-v,n)+(vW-uMi)*.0040/(1.+length(vW-uMi)/110.)); float an=1.; if(me>.5&&!schnitt&&abs(vNL.z)>.97&&uMus!=3){ vec3 q=mat3(uM3)*vec3(vL.xy,0.); float l=length(q); q/=l+.001; float w=abs(dot(q,normalize(vec3(uLicht.x,uLicht.y,uLicht.z)))); an=mix(.8,.34+1.25*w*w*w,smoothstep(3.,14.,l)); an*=.94+.12*rau(vec3(l*2.6,1.,2.)); }
 float s=schatten(),nl=max(dot(n,uLicht),0.),tief=uMus==10||uMus==21?1.:mix(1.,.62,uTief*smoothstep(-4.,-85.,vL.z)); vec3 h=normalize(uLicht+v); float nh=max(dot(n,h),0.),a2=max(ra*ra,.02); a2*=a2; float dd=nh*nh*(a2-1.)+1.,D=a2/(3.1416*dd*dd);
 vec3 fr=f0+(max(vec3(1.-ra),f0)-f0)*pow(1.-nv,5.); float hof=mix(.55,1.,clamp(.5+.5*n.y+.25*n.z,0.,1.));
 vec3 c=F*(1.-me)*(mix(vec3(.085,.088,.115),vec3(.27,.28,.33),.5+.5*n.y)*hof*(.55+.45*s)*tief+vec3(1.55,1.48,1.36)*nl*s*tief);
 c+=studio(r,ra)*fr*tief*(.42+.58*s)*an; c+=fr*min(D,12.)*.16*nl*s*vec3(1.5,1.42,1.3)*tief;
 vec3 zl=uLP-vW; float ld=dot(zl,zl); c+=uBl*uLF*(F*.9+.04)*(.22+max(dot(n,normalize(zl)),0.))/(1.+ld*.0017);
 c*=uTag; c+=gz; if(uWahl>.5){ c=c*1.30+vec3(1.,.70,.26)*(.035+.80*pow(1.-nv,2.4)); } else if(uWahl<0.) c=mix(c,mix(vec3(dot(c,vec3(.3,.59,.11))),c,.45)*.26,-uWahl);
 c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); if(uMus==16) c=mix(uGlut,c,exp(-pow(length(uAuge-vW)*uLauf,1.4))); float al=uAl; if(gl>.5) al=clamp(uAl+.72*pow(1.-nv,2.4)+.55*smoothstep(.55,1.2,max(c.r,max(c.g,c.b))),0.,.96); if(uMus==8) al=clamp(uAl+.32*pow(1.-nv,2.6),0.,1.); o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),al); }`;
const SCHATTEN_V = V3 + `layout(location=0) in vec3 aP; uniform mat4 uSM,uM; void main(){ gl_Position=uSM*uM*vec4(aP,1.); }`, LEER_F = V3 + 'uniform vec4 uId; out vec4 o; void main(){ float z=gl_FragCoord.z*255.; o=vec4(uId.r,floor(z)/255.,fract(z),1.); }';
const NUMMER_V = V3 + `layout(location=0) in vec3 aP; uniform mat4 uVP,uM; void main(){ gl_Position=uVP*uM*vec4(aP,1.); }`;
const GRUND_V = V3 + `out vec2 vU; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vU=p; gl_Position=vec4(p,1.,1.); }`;
const GRUND_F = V3 + `in vec2 vU; out vec4 o; uniform vec2 uZ; uniform float uAsp; uniform vec3 uTon; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 p=(vU-uZ)*vec2(uAsp,1.); float r=length(p); vec3 c=mix(vec3(.0070,.0330,.0580)+uTon*.05,vec3(.0014,.0046,.0100),smoothstep(0.,1.35,r)); c+=(h(gl_FragCoord.xy)-.5)/255.; o=vec4(pow(c,vec3(1./2.2)),1.); }`;
const FUNKE_V = V3 + `layout(location=0) in vec4 aP; layout(location=1) in vec4 aF; uniform mat4 uVP,uM; uniform float uPx,uGr; out vec4 vF; void main(){ gl_Position=uVP*uM*vec4(aP.xyz,1.); gl_PointSize=clamp(aP.w*uPx/gl_Position.w,1.5,uGr); vF=aF; }`;
const FUNKE_F = V3 + `in vec4 vF; out vec4 o; uniform vec2 uLi; float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float r2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
void main(){ if(vF.a>=4.){ vec2 q=(gl_PointCoord-.5)*2.,p=q*2.3+floor(vF.a)*vec2(3.7,5.3); float r=length(q); if(r>=1.) discard; float n=.52*r2(p)+.28*r2(p*2.3)+.20*r2(p*5.1),a=smoothstep(.10,.62,1.-r+(n-.5)*1.15)*smoothstep(1.,.78,r)*fract(vF.a),h=mix(.70,1.08,clamp(.5+.5*dot(vec2(q.x,-q.y),uLi)+(n-.5)*1.1,0.,1.)); o=vec4(vF.rgb*h*a,a); return; }
 float r=length(gl_PointCoord-.5)*2.,a=smoothstep(1.,.0,r); a*=a; o=vec4(vF.rgb*a*max(vF.a,0.),a*max(vF.a,0.)); }`;

window.MotorBild = function (cv) {
  const gl = cv.getContext('webgl2', {antialias: true, alpha: false, powerPreference: 'high-performance'}); if (!gl) return null;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, q] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(t); gl.shaderSource(s, q); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const U = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i), l = gl.getUniformLocation(p, a.name); U[a.name] = v => { switch (a.type) { case gl.FLOAT: gl.uniform1f(l, v); break; case gl.INT: case gl.SAMPLER_2D: case gl.SAMPLER_2D_SHADOW: gl.uniform1i(l, v); break; case gl.FLOAT_VEC2: gl.uniform2fv(l, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(l, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(l, v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(l, false, v); } }; }
    return {p, set(o) { gl.useProgram(p); for (const k in o) if (U[k]) U[k](o[k]); }}; };
  const P = {teil: prog(TEIL_V, TEIL_F), schatten: prog(SCHATTEN_V, LEER_F), nummer: prog(NUMMER_V, LEER_F), grund: prog(GRUND_V, GRUND_F), funke: prog(FUNKE_V, FUNKE_F)}, leer = gl.createVertexArray();
  const EINS3 = [1, 1, 1];
  function netz(o, dyn) { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(o), dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); [3, 3, 2].reduce((s, n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, s); return s + n * 4; }, 0); gl.bindVertexArray(null); let z0 = 0, z1 = 0; if (!dyn) for (let i = 2; i < o.length; i += 8) { if (o[i] < z0) z0 = o[i]; if (o[i] > z1) z1 = o[i]; } return {v, b, n: o.length / 8, z0, z1}; }
  function erneuern(m, o) { gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.bufferData(gl.ARRAY_BUFFER, o instanceof Float32Array ? o : new Float32Array(o), gl.DYNAMIC_DRAW); m.n = o.length / 8; }
  // Bewegte Haut: o = Ort, Normale, Bildlage (je Bild neu), R = Ruhelage und Malwert (bleibt), I = Dreiecke
  function haut(o, R, I) { const v = gl.createVertexArray(), b = gl.createBuffer(), c = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, o, gl.DYNAMIC_DRAW); [3, 3, 2].reduce((s, n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, s); return s + n * 4; }, 0); gl.bindBuffer(gl.ARRAY_BUFFER, c); gl.bufferData(gl.ARRAY_BUFFER, R, gl.STATIC_DRAW); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 0, 0); if (I) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); } gl.bindVertexArray(null); return {v, b, n: o.length / 8, i: I ? I.length : 0, z0: 0, z1: 0}; }
  const los = m => { if (m.i) gl.drawElements(gl.TRIANGLES, m.i, gl.UNSIGNED_INT, 0); else gl.drawArrays(gl.TRIANGLES, 0, m.n); };
  // Funken und Gasteilchen: [x, y, z, Grösse, r, g, b, Kraft]
  const fu = {v: gl.createVertexArray(), b: gl.createBuffer()}; gl.bindVertexArray(fu.v); gl.bindBuffer(gl.ARRAY_BUFFER, fu.b); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); } gl.bindVertexArray(null);
  // Schattenbild
  const SG = Math.min(innerWidth, innerHeight) < 600 ? 1024 : 2048, st = gl.createTexture(), sf = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, st); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SG, SG); for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
  gl.bindFramebuffer(gl.FRAMEBUFFER, sf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, st, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  // Antippen: kleines Nummernbild
  const nf = gl.createFramebuffer(), nt = gl.createTexture(), nd = gl.createRenderbuffer(); let ng = [0, 0];
  const boden = netz([[-1500, -1500], [1500, -1500], [1500, 1500], [-1500, -1500], [1500, 1500], [-1500, 1500]].flatMap(([x, z]) => [x, 0, z, 0, 1, 0, 0, 0]));

  // Weltkarte für die Erdkugel (Muster 12), wird erst auf Wunsch geladen
  const kt = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, kt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([24, 62, 110, 255])); for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w); gl.activeTexture(gl.TEXTURE0);
  function karte(url, stufen) { return new Promise(r => { const b = new Image(); b.onload = () => { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, kt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); if (stufen) { const x = gl.getExtension('EXT_texture_filter_anisotropic'); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 8); } gl.activeTexture(gl.TEXTURE0); r(true); }; b.onerror = () => r(false); b.src = url; }); }
  const S = {W: 1, H: 1, dpr: 1, vp: M.ein(), auge: [0, 0, 1000], tan: .2};
  function groesse() { S.dpr = Math.min(2, window.devicePixelRatio || 1); S.W = innerWidth; S.H = innerHeight; const w = Math.round(S.W * S.dpr), h = Math.round(S.H * S.dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
  // Kamera schaut auf «ziel»; ox/oy verschieben die Bildmitte (-1 … 1)
  function kamera(ziel, gier, nick, dist, fov, ox = 0, oy = 0, asp = S.W / S.H, nah = 0, fern = 0) {
    const f = [-sin(gier) * cos(nick), -sin(nick), -cos(gier) * cos(nick)], a = ziel.map((x, i) => x - f[i] * dist), r0 = eins(kreuz(f, [0, 1, 0])), u0 = kreuz(r0, f), rc = cos(S.roll || 0), rs = sin(S.roll || 0), r = S.roll ? r0.map((x, i) => x * rc - u0[i] * rs) : r0, u = S.roll ? u0.map((x, i) => x * rc + r0[i] * rs) : u0, t = Math.tan(fov / 2), n = nah || Math.max(20, dist - 760), w = fern || dist + 2800;
    const pr = [1 / (t * asp), 0, 0, 0, 0, 1 / t, 0, 0, -ox, -oy, -(w + n) / (w - n), -1, 0, 0, -2 * w * n / (w - n), 0], d = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    S.vp = M.mal(pr, [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -d(r, a), -d(u, a), d(f, a), 1]); S.auge = a; S.nf = [n, w]; S.tan = t; S.r = r; S.u = u; S.f = f; const g = gier + .3, c = cos(g), s = sin(g); LICHT = S.sonne || [L0[0] * c + L0[2] * s, L0[1], L0[2] * c - L0[0] * s]; DR = [c, s];
  }
  const aufBild = p => { const m = S.vp, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return {x: ((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * .5 + .5) * S.W, y: (.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * .5) * S.H, w}; };
  const L0 = eins([-.42, .78, .62]); let LICHT = L0, DR = [1, 0];
  function lichtM(mitte, r) { const f = LICHT.map(x => -x), rr = eins(kreuz(f, [0, 1, 0])), u = kreuz(rr, f), d = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], q = 1 / r, z = 1 / (r * 2.2); return [rr[0] * q, u[0] * q, f[0] * z, 0, rr[1] * q, u[1] * q, f[1] * z, 0, rr[2] * q, u[2] * q, f[2] * z, 0, -d(rr, mitte) * q, -d(u, mitte) * q, -d(f, mitte) * z, 1]; }
  // sz: {teile, funken, mitte, radius, boden, ton, blitz: {p, f}}
  function zeichne(sz, o = {}) {
    const T = sz.teile.filter(t => t.da !== false && (t.fade == null || t.fade > .02)), sm = lichtM(sz.mitte, sz.radius);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sf); gl.viewport(0, 0, SG, SG); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); P.schatten.set({uSM: sm, uId: [0, 0, 0, 0]});
    for (const t of T) if (!t.glas && !t.ohneSchatten && !(t.fade < .5)) { gl.bindVertexArray(t.m.v); P.schatten.set({uM: t.M}); los(t.m); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, o.w || cv.width, o.h || cv.height); gl.clearColor(...(sz.fern ? [.012, .018, .034] : [.03, .035, .06]), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(leer); if (!sz.fern) P.grund.set({uZ: [o.ox || 0, (o.oy || 0)], uAsp: (o.w || cv.width) / (o.h || cv.height), uTon: sz.ton || [0, 0, 0]}); if (!sz.fern) gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, st); const bl = sz.blitz || {p: [0, 0, 0], f: [0, 0, 0]};
    P.teil.set({uVP: S.vp, uSM: sm, uS: 0, uK: 1, uAuge: S.auge, uLicht: LICHT, uDr: DR, uMi: sz.mitte, uZeit: sz.zeit || 0, uLP: bl.p, uLF: bl.f, uTag: sz.tag || EINS3});
    const male = t => { const s = t.stoff; gl.bindVertexArray(t.m.v); P.teil.set({uM: t.M, uM3: t.M, uF: t.farbe || s.f, uMe: s.me, uRa: s.ra, uMus: s.mus || 0, uGlut: t.glut || [0, 0, 0], uAl: t.al == null ? 1 : t.al, uFade: t.fade == null ? 1 : t.fade, uSch: +t.schnitt || 0, uWahl: t.wahl || 0, uLauf: t.lauf || 0, uBl: t.hell || 0, uTief: t.tief || 0, uSeite: t.nurVorn ? 1 : 0}); if (t.glas && (s.mus === 11 || s.mus === 8)) { for (const q of [-1, 1]) { P.teil.set({uSeite: q}); los(t.m); } P.teil.set({uSeite: 0}); return; } los(t.m); };
    const streu = (L, m) => { gl.bindVertexArray(fu.v); gl.bindBuffer(gl.ARRAY_BUFFER, fu.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(L), gl.DYNAMIC_DRAW); P.funke.set({uVP: S.vp, uM: sz.funkenM || M.ein(), uPx: (o.h || cv.height) / S.tan / 2, uGr: m || 220, uLi: [0, 1].map(i => { const q = i ? S.u : S.r; return q ? q[0] * LICHT[0] + q[1] * LICHT[1] + q[2] * LICHT[2] : 0; })}); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (sz.hell) gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, 0, L.length / 8); };
    if (sz.fern) { gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); if (sz.sterne && sz.sterne.length) streu(sz.sterne, 1400); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); for (const t of sz.fern) if (t.da !== false) male(t); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); }
    for (const t of T) if (!t.glas) male(t);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); gl.depthMask(false);
    if (!o.ohneBoden) { gl.bindVertexArray(boden.v); P.teil.set({uM: M.ort(0, sz.boden, 0), uMus: 9, uFade: 1, uAl: 1, uGlut: sz.bodenGlut || [.05, .035, .018], uLauf: sz.raster || 0}); gl.drawArrays(gl.TRIANGLES, 0, boden.n); }
    for (const t of T) if (t.glas) male(t);
    if (sz.funken && sz.funken.length) streu(sz.funken, sz.funkenMax);
    gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
  function nummern(sz) {
    const w = Math.max(1, Math.round(S.W / 2)), h = Math.max(1, Math.round(S.H / 2)); if (ng[0] !== w || ng[1] !== h) { ng = [w, h]; gl.bindTexture(gl.TEXTURE_2D, nt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.bindRenderbuffer(gl.RENDERBUFFER, nd); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, nf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, nt, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, nd); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, nf); gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); P.nummer.set({uVP: S.vp}); const L = sz.teile.filter(t => t.da !== false && !t.glas && !(t.fade < .5) && t.name);
    L.forEach((t, i) => { gl.bindVertexArray(t.m.v); P.nummer.set({uM: t.M, uId: [(i + 1) / 255, 0, 0, 1]}); los(t.m); }); return L;
  }
  // Welche Punkte sieht man wirklich? L: [{p: [x, y, z], namen: [...]}]
  function sicht(sz, PL) {
    const L = nummern(sz), [w, h] = ng, [n, f] = S.nf, q = new Uint8Array(100), r = PL.map(({p, namen}) => { const a = aufBild(p), px = Math.round(a.x / 2), py = h - 1 - Math.round(a.y / 2); if (px < 3 || py < 3 || px > w - 4 || py > h - 4) return true; gl.readPixels(px - 2, py - 2, 5, 5, gl.RGBA, gl.UNSIGNED_BYTE, q); let g = 0; for (let i = 0; i < 100; i += 4) { if (!q[i] || namen.includes(L[q[i] - 1].name)) { g++; continue; } const nd = 2 * (q[i + 1] + q[i + 2] / 255) / 255 - 1; if (2 * f * n / (f + n - nd * (f - n)) > a.w - 14) g++; } return g >= 8; });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null); return r;
  }
  function treffer(sz, x, y) {
    const L = nummern(sz), h = ng[1], q = new Uint8Array(4 * 81), px = Math.round(x / 2), py = h - 1 - Math.round(y / 2); gl.readPixels(px - 4, py - 4, 9, 9, gl.RGBA, gl.UNSIGNED_BYTE, q); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null);
    const mitte = q[4 * 40]; if (mitte) return L[mitte - 1].name; const z = {}; for (let i = 0; i < 81; i++) if (q[i * 4]) z[q[i * 4]] = (z[q[i * 4]] || 0) + 1; const b = Object.entries(z).sort((a, c) => c[1] - a[1])[0]; return b ? L[b[0] - 1].name : null;
  }
  // kleines Bild für die Leiste
  function bildchen(sz, px, ziel, gier, nick, dist) { const w = Math.min(px, cv.width, cv.height), c = document.createElement('canvas'); c.width = c.height = w; kamera(ziel, gier, nick, dist, .5, 0, 0, 1); zeichne(sz, {w, h: w, ohneBoden: true}); c.getContext('2d').drawImage(cv, 0, cv.height - w, w, w, 0, 0, w, w); return c; }
  return {gl, S, karte, netz, haut, erneuern, groesse, kamera, aufBild, zeichne, treffer, sicht, bildchen};
};
window.MotorForm = {M, PI, len, eins, kreuz, kanten, versetzt, kreis, bogen, rund, dreiecke, richtung, flaeche, zug, deckel, dreh, walze, rohr, setze, samt, schraube, zahnrad};
})();
