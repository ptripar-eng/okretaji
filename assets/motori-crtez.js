window.W={};if(!CanvasRenderingContext2D.prototype.roundRect)CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){r=[].concat(r);const[a,b=a,d=a,e=b]=r;this.moveTo(x+a,y);this.lineTo(x+w-b,y);this.arcTo(x+w,y,x+w,y+b,b);this.lineTo(x+w,y+h-d);this.arcTo(x+w,y+h,x+w-d,y+h,d);this.lineTo(x+e,y+h);this.arcTo(x,y+h,x,y+h-e,e);this.lineTo(x,y+a);this.arcTo(x,y,x+a,y,a);this.closePath();};(function(){const C={ground:'#0D2B3E',main:'#8EC9E6',second:'#F4FAFD',accent:'#F05A1A',steel:'#C6D7E1',iron:'#6E8A9B',inside:'#0A2130',water:'#2F9FD8',ember:'#FFB45C'};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),hex=a=>'#'+a.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
W.col=v=>C[v]||v;
W.ease=(n,x)=>n==='outCubic'?1-Math.pow(1-x,3):n==='inOutSine'?.5-Math.cos(Math.PI*x)/2:x;
W.key=(v,t)=>{if(!Array.isArray(v))return v;if(t<=v[0][0])return v[0][1];for(let i=0;i<v.length-1;i++){const a=v[i],b=v[i+1];if(t<b[0])return a[1]+(b[1]-a[1])*W.ease(a[2],(t-a[0])/(b[0]-a[0]));}return v[v.length-1][1];};
const mix=(a,b,k)=>{const x=rgb(a),y=rgb(b);return hex(x.map((v,i)=>v+(y[i]-v)*k));};
window.FX={TAU:Math.PI*2,mixHex:mix,shade:(h,k)=>mix(h,k<0?'#000000':'#ffffff',Math.abs(k)),rgba:(h,a)=>'rgba('+rgb(h).join(',')+','+a+')',
lin:(c,a,b,d,e,...s)=>{const g=c.createLinearGradient(a,b,d,e);s.forEach((q,i)=>g.addColorStop(i/(s.length-1),q));return g;},
glow:(c,x,y,r,h,a)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,FX.rgba(h,a));g.addColorStop(1,FX.rgba(h,0));c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);},
rng:s=>{let a=s*2654435761>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}};})();
(function(){
// JEDAN IZVOR PODATAKA: iz ove tablice izvode se klipovi, radilica, izgaranje, zvuk, vibracije, grafikon i tablica u clanku.
// c: [kut cilindra od okomice, stupanj paljenja u ciklusu od 720, mjesto uzduz vratila]. Smjer vrtnje je u smjeru kazaljke.
// Klip je u gornjoj mrtvoj tocki tocno kad njegov cilindar pali; rukavac stoji na kutu (kut cilindra - stupanj paljenja).
const D = W.D = {
  jedan:     { n: 'Jedan cilindar', c: [[0, 0, 0]] },
  twin360:   { n: 'Paralelni twin 360', c: [[0, 0, -.5], [0, 360, .5]] },
  twin180:   { n: 'Paralelni twin 180', c: [[0, 0, -.5], [0, 180, .5]] },
  paralelni: { n: 'Paralelni twin 270', c: [[0, 0, -.5], [0, 270, .5]] },
  vtwin:     { n: 'V-twin 45', c: [[22.5, 0, 0], [-22.5, 315, 0]] },
  ducati:    { n: 'V-twin 90', c: [[90, 0, 0], [0, 270, 0]] },
  poprecni:  { n: 'Poprečni V 90', c: [[45, 0, 0], [-45, 270, 0]] },
  bokser:    { n: 'Bokser 2', c: [[-90, 0, -.2], [90, 360, .2]] },
  tri:       { n: 'Redni 3', c: [[0, 0, -1], [0, 240, 0], [0, 480, 1]] },
  tplane:    { n: 'Redni 3, T-vratilo', c: [[0, 0, -1], [0, 450, 0], [0, 180, 1]] },
  cetiri:    { n: 'Redni 4', c: [[0, 0, -1.5], [0, 540, -.5], [0, 180, .5], [0, 360, 1.5]] },
  cross:     { n: 'Crossplane 4', c: [[0, 0, -1.5], [0, 450, -.5], [0, 270, .5], [0, 540, 1.5]] },
  v4:        { n: 'Ducati V4', c: [[-45, 0, -.5], [45, 90, -.5], [-45, 290, .5], [45, 380, .5]] },
  bokser6:   { n: 'Bokser 6', c: [[90, 0, -1.1], [-90, 360, -.9], [90, 480, -.1], [-90, 120, .1], [90, 240, .9], [-90, 600, 1.1]] },
  sest:      { n: 'Redni 6', c: [[0, 0, -2.5], [0, 480, -1.5], [0, 240, -.5], [0, 600, .5], [0, 120, 1.5], [0, 360, 2.5]] },
  v3:        { n: 'Honda NS500 V3', t2: 1, c: [[-14, 0, -1], [98, 120, 0], [-14, 240, 1]] },
  v5:        { n: 'Honda RC211V V5', c: [[-28, 0, -1], [47.5, 435.5, -1], [47.5, 180, 0], [-28, 360, 1], [47.5, 75.5, 1]] },
  kvadrat:   { n: 'Četiri u kvadratu', c: [[0, 0, -.5], [0, 180, .5], [0, 540, -.5], [0, 360, .5]] },
  v8:        { n: 'Moto Guzzi V8', nijem: 1, c: [0, 1, 2, 3].flatMap(i => [[-45, i * 180, i - 1.5], [45, i * 180 + 90, i - 1.5]]) },
  megola:    { n: 'Megola', bezvode: 1, rotira: 1, c: [0, 288, 576, 144, 432].map((f, i) => [i * 72, f, 0]) },
  wankel:    { n: 'Wankel', wankel: 1, c: [[0, 0, 0], [0, 360, 0]] },
  ovalni:    { n: 'Ovalni klip', nijem: 1, bezvode: 1, c: [[0, 0, 0]] },
  dvotakt:   { n: 'Dvotaktni motor', t2: 1, c: [[0, 0, 0]] },
};
W.OZ = ['paljenje', 'trzaj']; W.K = {}; const SK = { jedan: .85, paralelni: .85, vtwin: .79, poprecni: 1.16, bokser: 1.27 };
for (const k in D) { const d = D[k]; d.f = d.c.map(x => x[1]); const s = d.f.map(x => x / 720);
  W.K[k] = { fires: (d.t2 ? [...s, ...s.map(x => (x + .5) % 1)] : s).slice().sort((a, b) => a - b), s: SK[k] || 1, nijem: d.nijem }; }
W.ink = tamna => tamna ? W.col('second') : W.col('ground');
W.since = (t, u) => (((t - u) % 1) + 1) % 1;

// VIBRACIJE. Motor slobodno visi, a pomice ga samo gibanje klipova: F = m r w^2 (cos f + r/l cos 2f) za svaki cilindar, u smjeru njegove osi.
// Usporedba je pod jednakim uvjetima: ista ukupna zapremnina, isti okretaji, r/l = 0,3, polovica pokretne mase klipa uravnotezena protuutegom, bez balansnih osovina.
// Vise cilindara znaci manje klipove i kraci hod, pa polumjer koljena pada s trecim korijenom broja cilindara. Zanemareno: nosaci, okvir, gume, udar izgaranja.
const rad = Math.PI / 180, LAM = .3, GAIN = 28, PRAG = .15, S = {};
const WID = { paralelni: 380, twin360: 380, twin180: 380, tri: 400, tplane: 400, cetiri: 535, cross: 535, sest: 770 }, PITCH = k => /twin|paral/.test(k) ? 196 : 134;
function stanje(k, w) {   // pomak i ubrzanje motora (y prema gore), nagib i kutno ubrzanje zbog ljuljanja
  const d = D[k], o = { x: 0, y: 0, m: 0, ax: 0, ay: 0, am: 0 }; if (d.wankel || d.rotira || k === 'ovalni') return o;
  const n = d.c.length, e = n ** (-1 / 3) / n;
  for (const [a, f, z] of d.c) { const s = (a + f) * rad - w, p2 = 2 * (w - f * rad), bx = .5 * Math.sin(s), by = .5 * Math.cos(s), q = Math.cos(p2), sx = Math.sin(a * rad), sy = Math.cos(a * rad);
    o.x -= e * (bx + LAM / 4 * q * sx); o.y -= e * (by + LAM / 4 * q * sy); o.m -= e * z * (by + LAM / 4 * q * sy);
    o.ax += e * (bx + LAM * q * sx); o.ay += e * (by + LAM * q * sy); o.am += e * z * (by + LAM * q * sy); }
  return o;
}
const NAG = k => WID[k] ? PITCH(k) / ((WID[k] ** 2 + 450 ** 2) / 12) : 0;   // moment -> kut, ovisi o sirini bloka
for (const k in D) { const N = 240, g = []; for (let i = 0; i < N; i++) g.push(stanje(k, i / N * 2 * Math.PI));
  const vrh = f => Math.max(...g.map(q => Math.abs(f(q)))), px = vrh(q => q.ax), py = vrh(q => q.ay), pm = vrh(q => q.am) * NAG(k) * 330;
  const van = g.map(q => Math.max(0, -q.ay - PRAG)); let c = 0; const cum = [0]; for (const v of van) cum.push(c += v / N);   // voda izlijece kad casa ubrza prema dolje jace od praga
  const ev = van.map((v, i) => [v, i]).filter(([v, i]) => v > 1e-6 && v > van[(i + N - 1) % N] && v >= van[(i + 1) % N]).map(([, i]) => i / N * .5);
  S[k] = { px, py, pm, cum, Q: c, ev, os: py >= px && py >= pm ? 'ay' : px >= pm ? 'ax' : 'am' }; }
const KAP = .62 / (11.5 * S.jedan.Q);   // mjerilo: jednocilindras u 11,5 okretaja izgubi 62 % vode
W.FIZ = { S, stanje, D };
const lim = x => Math.max(0, Math.min(1, x));
const mir = (k, t) => k === 'paralelni' ? 1 - .92 * W.ease('inOutSine', lim((t - 3.4) / .7)) : 1;   // samo se ovdje u drugoj polovici ukljuci balansna osovina
W.shake = (k, t) => { const s = stanje(k, 4 * Math.PI * t), g = GAIN * mir(k, t) / .85; return { x: g * s.x, y: -g * s.y, r: -g * .85 * s.m * NAG(k) }; };
const izliveno = (k, t) => { const u = Math.max(0, k === 'paralelni' ? Math.min(t, 3.7) : t) * 2, n = Math.floor(u), i = (u - n) * 240, j = Math.floor(i), c = S[k].cum; return KAP * (n * S[k].Q + c[j] + (c[Math.min(240, j + 1)] - c[j]) * (i - j)); };
W.level = (k, t) => { const v = 1 - izliveno(k, Math.min(t, 5.6)); return v + (1 - v) * W.ease('inOutSine', lim((t - 5.6) / .35)); };   // na kraju petlje nova casa
W.bal = w => -2 * 1.414 * D.paralelni.c.reduce((q, [a, f]) => q + .5 * Math.cos((a + f) * rad - w) / 2, 0);   // visina utega: suprotno od neto gibanja klipova
W.glass = (c, k, x, y, h, t, tilt = 0) => {   // casa stoji na y, visine h
  const q = h / 118, ink = W.ink(false), s = stanje(k, 4 * Math.PI * t), m = mir(k, t), lvl = W.level(k, t); c.save(); c.translate(x, y); c.scale(q, q);
  const p = new Path2D('M-50 -118 L-39 -6 Q-38 0 -32 0 L32 0 Q38 0 39 -6 L50 -118 Z');
  c.fillStyle = FX.rgba(W.col('second'), .55); c.fill(p); c.save(); c.clip(p);
  const top = -10 - 96 * lvl, ko = .5 * m * (s.ax + s.am * NAG(k) * 330) - Math.tan(tilt), vv = 17 * m * s.ay;   // nagib povrsine od bocnog, val od okomitog ubrzanja
  c.beginPath(); c.moveTo(-60, 10); for (let i = -60; i <= 60; i += 6) c.lineTo(i, top + ko * i * .8 + vv * Math.cos(i * .125) + .3 * vv * Math.sin(i * .19));
  c.lineTo(60, 10); c.closePath(); c.fillStyle = FX.lin(c, 0, top - 10, 0, 0, FX.shade(W.col('water'), .25), FX.shade(W.col('water'), -.15)); c.fill();
  if (t > 5.6 && izliveno(k, 5.6) > .03) { c.globalAlpha *= Math.sin(Math.PI * lim((t - 5.6) / .4)); c.fillStyle = W.col('water'); c.fillRect(-7, -200, 14, 200 + top); }
  c.restore(); c.fillStyle = FX.rgba('#ffffff', .4); c.fillRect(-33, -104, 7, 84); c.strokeStyle = ink; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke(p); c.restore();
};
W.drops = (c, k, x, y, h, t, side = 0) => {   // broj kapi prati volumen koji u tom okretaju nestane iz case
  const q = h / 118, z = S[k]; if (!z.ev.length) return; c.save(); c.translate(x, y); c.scale(q, q); c.fillStyle = W.col('water');
  z.ev.forEach((u, j) => { for (const back of [0, 1, 2]) { const d = (((t - u) % .5) + .5) % .5 + back * .5, n0 = Math.round((t - u - d) * 2); if (n0 < 0 || d > 1.1 || t - d > 5.5) continue;
    const jj = z.Q / S.jedan.Q, r = FX.rng(n0 * 31 + j * 7 + 3), n = Math.floor(11 * jj * mir(k, t - d) ** 2 / z.ev.length + r());
    for (let i = 0; i < n; i++) { const v = (r() - .5) * 2, px = v * 44 + (v * 190 + side) * d, py = -112 - (150 + r() * 270) * Math.sqrt(Math.min(1, jj + .15)) * d + 780 * d * d, R = 4 + r() * 6; if (py > 330) continue; c.globalAlpha = Math.min(1, (1.1 - d) * 4); c.beginPath(); c.ellipse(px, py, R * .85, R * 1.15, 0, 0, FX.TAU); c.fill(); } } });
  c.restore();
};
// dva odvojena zapisa: gore paljenja, dolje ubrzanje motora zbog klipova. Isto mjerilo za sve motore.
W.zapis = (c, k, t, fs) => {
  const L = -285, R = 320, v = 210, ink = W.ink(false), K = W.K[k]; c.save(); c.lineJoin = 'round'; c.textBaseline = 'middle'; c.font = `600 ${fs}px system-ui,sans-serif`; c.fillStyle = ink;
  const crta = (y0, f, col, lw) => { c.beginPath(); for (let x = L; x <= R - 26; x += 3) { const s = t - (R - 26 - x) / v, y = y0 - f(s); x === L ? c.moveTo(x, y) : c.lineTo(x, y); } c.strokeStyle = col; c.lineWidth = lw; c.stroke(); };
  if (!K.nijem) { c.fillText(W.OZ[0], -480, 0); crta(16, s => K.fires.reduce((y, u) => { const d = W.since(s, u); return Math.max(y, d < .1 ? Math.sin(d / .1 * Math.PI) * 50 : 0); }, 0), ink, 7); }
  if (!D[k].bezvode) { c.fillText(W.OZ[1], -480, 96); const z = S[k], os = z.os, g = os === 'am' ? NAG(k) * 330 : 1; crta(96, s => 52 * g * mir(k, ((s % 6) + 6) % 6) * stanje(k, 4 * Math.PI * s)[os], W.col('accent'), 6); }
  c.restore();
};
W.rr = (c, x, y, w, h, r, col, ink, lw = 4) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = col; c.fill(); if (ink) { c.strokeStyle = ink; c.lineWidth = lw; c.stroke(); } };
W.dim = (c, x0, x1, y, p, col) => {   // mjera sirine
  if (p <= 0) return; const m = (x0 + x1) / 2, a = m + (x0 - m) * p, b = m + (x1 - m) * p; c.save(); c.strokeStyle = c.fillStyle = col; c.lineWidth = 9; c.lineCap = 'butt';
  c.beginPath(); c.moveTo(a + 18, y); c.lineTo(b - 18, y); c.stroke();
  for (const [q, s] of [[a, 1], [b, -1]]) { c.beginPath(); c.moveTo(q, y); c.lineTo(q + 30 * s, y - 20); c.lineTo(q + 30 * s, y + 20); c.fill(); c.fillRect(q - 4, y - 32, 8, 64); }
  c.restore();
};
// presjek motora s pravom kinematikom klipa: cilindar gleda prema gore, os koljenastog vratila je u 0, 0
const P = { std: { R: 46, L: 150, B: 58, F: 92, low: 100, gap: 54 }, uski: { R: 46, L: 232, B: 50, F: 74, low: 196, gap: 54 } };
const dist = (q, a) => q.R * Math.cos(a) + Math.sqrt(q.L * q.L - (q.R * Math.sin(a)) ** 2);
const topOf = q => -(q.R + q.L + q.gap);
W.TOP = q => topOf(P[q]) - 92;
function outer(c, q, ink, w = 0) {   // rebra, blok i glava; w siri blok za dva cilindra
  const T = topOf(q), F = q.F + w;
  W.rr(c, -q.B - 16 - w, T, (q.B + 16 + w) * 2, -T - 40, 6, W.col('iron'), ink);
  for (let y = T + 14; y < -q.low; y += 23) W.rr(c, -F, y, F * 2, 13, 4, W.col('steel'), ink, 3);
  W.rr(c, -F + 8, T - 66, F * 2 - 16, 72, 12, W.col('steel'), ink);
  W.rr(c, -F + 26, T - 90, F * 2 - 52, 28, 9, W.col('accent'), ink);
}
function inner(c, q, a, burn, ink, pinY) {   // provrt, izgaranje, klip, klipnjaca; pinY za pogled sprijeda
  const T = topOf(q), d = dist(q, a), crown = -d - 32;
  c.fillStyle = W.col('inside'); c.beginPath(); c.roundRect(-q.B, T, q.B * 2, -T - 30, [16, 16, 0, 0]); c.fill();
  if (burn > .01) { c.save(); c.beginPath(); c.roundRect(-q.B, T, q.B * 2, crown - T + 6, [16, 16, 0, 0]); c.clip(); c.globalAlpha *= burn;
    c.fillStyle = FX.lin(c, 0, T, 0, crown + 8, W.col('ember'), W.col('accent')); c.fillRect(-q.B, T, q.B * 2, crown - T + 8); c.restore(); }
  const px = pinY === undefined ? q.R * Math.sin(a) : 0, py = pinY === undefined ? -q.R * Math.cos(a) : pinY;
  c.lineCap = 'round'; c.strokeStyle = ink; c.lineWidth = 32; c.beginPath(); c.moveTo(px, py); c.lineTo(0, -d); c.stroke();
  c.strokeStyle = W.col('steel'); c.lineWidth = 23; c.beginPath(); c.moveTo(px, py); c.lineTo(0, -d); c.stroke();
  W.rr(c, -q.B + 3, crown, q.B * 2 - 6, 60, 8, W.col('second'), ink);
  c.strokeStyle = W.col('iron'); c.lineWidth = 4; for (const y of [12, 22]) { c.beginPath(); c.moveTo(-q.B + 5, crown + y); c.lineTo(q.B - 5, crown + y); c.stroke(); }
  c.fillStyle = W.col('iron'); c.beginPath(); c.arc(0, -d + 4, 11, 0, FX.TAU); c.fill();
}
function web(c, R, ang, ink) {   // rame s protuutegom, kut od vrha u smjeru kazaljke
  c.save(); c.rotate(ang); c.fillStyle = W.col('iron'); c.strokeStyle = ink; c.lineWidth = 4;
  c.beginPath(); c.moveTo(-20, -R - 6); c.lineTo(-30, 6); c.arc(0, 8, 70, Math.PI * .97, Math.PI * .03, true); c.lineTo(20, -R - 6); c.arc(0, -R - 6, 20, 0, Math.PI, true); c.closePath(); c.fill(); c.stroke(); c.restore();
}
function pin(c, R, ang, ink) { const x = R * Math.sin(ang), y = -R * Math.cos(ang); for (const [r, k] of [[21, ink], [17, W.col('second')], [8, W.col('iron')]]) { c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, FX.TAU); c.fill(); } }
function hub(c, ink) { for (const [r, k] of [[17, ink], [13, W.col('steel')]]) { c.fillStyle = k; c.beginPath(); c.arc(0, 0, r, 0, FX.TAU); c.fill(); } }
function round(c, r, ink) { c.fillStyle = W.col('steel'); c.strokeStyle = ink; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, r, 0, FX.TAU); c.fill(); c.stroke(); }
function hole(c, r) { c.fillStyle = W.col('inside'); c.beginPath(); c.arc(0, 0, r, 0, FX.TAU); c.fill(); }
const burnAt = (t, u) => { const d = W.since(t, u); return d < .22 ? Math.min(1, d * 22) * (1 - d / .22) ** .7 : 0; };
function plate(c, y, w, ink, legs) { c.strokeStyle = W.col('iron'); c.lineWidth = 13; for (const [x, y1] of legs) { c.beginPath(); c.moveTo(x, y + 6); c.lineTo(x, y1); c.stroke(); } W.rr(c, -w / 2, y, w, 15, 4, W.col('steel'), ink); }

W.motor = (c, o, f, k, tamna) => {
  const K = W.K[k], t = o.t, kind = k, sh = W.shake(k, t), w = 4 * Math.PI * t, line = W.ink(tamna), ink = W.col('ground'), D = 180 / Math.PI;
  const plus = W.ease('outCubic', FX.TAU && Math.max(0, Math.min(1, (t - 1.3) / .5))) * (1 - Math.max(0, Math.min(1, (t - 3.3) / .3))), minus = W.ease('outCubic', Math.max(0, Math.min(1, (t - 3.6) / .5)));
  const bump = (a, d) => { const x = (t - a) / d; return x > 0 && x < 1 ? Math.sin(Math.PI * x) ** 2 : 0; };
  const tilt = kind === 'poprecni' ? -(bump(3.7, .9) + bump(4.8, .9)) * 7 / D : 0, G = 118;
  c.save(); c.translate(0, o.h / 2 - 12); c.scale(K.s, K.s);
  // postolje miruje, motor na njemu radi
  W.rr(c, -330 / K.s, 0, 660 / K.s, 16, 4, line, null);
  c.fillStyle = W.col('iron'); for (const x of [-70, 70]) { c.beginPath(); c.moveTo(x - 24, 2); c.lineTo(x + 24, 2); c.lineTo(x + 18 + sh.x, -26 + sh.y); c.lineTo(x - 18 + sh.x, -26 + sh.y); c.fill(); }
  c.translate(sh.x, -112 + sh.y); c.translate(0, 90); c.rotate(tilt + sh.r); c.translate(0, -90);
  let gy = 0, side = 0;
  if (kind === 'jedan') {
    const q = P.std, T = topOf(q); outer(c, q, ink); round(c, 100, ink); hole(c, 84); web(c, q.R, w, ink); inner(c, q, w, burnAt(t, 0), ink); pin(c, q.R, w, ink); hub(c, ink);
    gy = T - 116; plate(c, gy, 170, ink, [[-46, T - 88], [46, T - 88]]);
    W.dim(c, -112, 112, 62, plus, W.col('accent'));
  } else if (kind === 'paralelni') {
    const q = P.std, T = topOf(q), X = 98, an = [w, w - 270 / D]; outer(c, q, ink, X); W.rr(c, -222, -78, 444, 178, 34, W.col('steel'), ink, 5); W.rr(c, -204, -62, 408, 146, 22, W.col('inside'), null);
    an.forEach((a, i) => { c.save(); c.translate(i ? X : -X, 0); inner(c, q, a, burnAt(t, W.D[k].f[i] / 720), ink, -q.R * Math.cos(a)); c.restore(); });
    W.rr(c, -204, -11, 408, 22, 6, W.col('steel'), ink);
    an.forEach((a, i) => { const x = i ? X : -X, y = -q.R * Math.cos(a); for (const s of [-1, 1]) { const u = Math.min(y - 16, -14) , v = Math.max(y + 16, 14), m = -y * .9; W.rr(c, x + s * 34 - 10, Math.min(u, m - 14), 20, Math.max(v, m + 14) - Math.min(u, m - 14), 7, W.col('iron'), ink, 3); } W.rr(c, x - 26, y - 14, 52, 28, 8, W.col('second'), ink, 3); });
    if (minus > 0) { const y = 58, h = 20 * W.bal(w); W.rr(c, -190, y - 5, 380, 10, 4, W.col('accent'), null); c.globalAlpha *= minus; for (const x of [-60, 60]) W.rr(c, x - 46, y - (h > 0 ? h : 0) - 6, 92, Math.abs(h) + 12, 6, W.col('accent'), W.col('second'), 3); c.globalAlpha = o.show; }
    if (plus > 0) { c.save(); c.globalAlpha *= plus; c.strokeStyle = W.col('second'); c.lineWidth = 16; c.beginPath(); c.roundRect(-196, T - 104, 392, 120, 18); c.stroke(); c.strokeStyle = W.col('accent'); c.lineWidth = 9; c.stroke(); c.restore(); }
    gy = T - 116; plate(c, gy, 190, ink, [[-56, T - 88], [56, T - 88]]);
  } else if (kind === 'vtwin' || kind === 'poprecni') {
    const q = kind === 'vtwin' ? P.uski : P.std, A = (kind === 'vtwin' ? 22.5 : 45) / D, th = w + A, T = topOf(q), banks = [-A, A];
    if (kind === 'vtwin' && minus > 0) { c.save(); c.rotate(-A); c.globalAlpha *= minus * .85; FX.glow(c, -60, T + 60, 210, W.col('accent'), .9); c.restore(); }
    banks.forEach(a => { c.save(); c.rotate(a); outer(c, q, ink); c.restore(); }); round(c, 104, ink);
    banks.forEach(a => { c.save(); c.rotate(a); c.fillStyle = W.col('inside'); c.fillRect(-q.B, T + 20, q.B * 2, -T - 40); c.restore(); }); hole(c, 86); web(c, q.R, th, ink);
    banks.forEach((a, i) => { c.save(); c.rotate(a); if (i) { c.beginPath(); c.rect(-400, -700, 800, 780); c.clip(); } inner(c, q, th - a, burnAt(t, W.D[k].f[1 - i] / 720), ink); c.restore(); }); pin(c, q.R, th, ink); hub(c, ink);
    if (kind === 'vtwin') {
      const y = Math.cos(A) * (T - 90) - 30; gy = y; plate(c, y, 330, ink, [[-138, y + 40], [138, y + 40]]); W.dim(c, -128, 128, 74, plus, W.col('accent'));
      if (minus > 0) { c.strokeStyle = W.col('accent'); c.lineWidth = 10; c.lineCap = 'round'; c.globalAlpha *= minus; for (let i = 0; i < 3; i++) { const u = ((t * .8 + i / 3) % 1 + 1) % 1, x0 = -262 - u * 90; c.globalAlpha = o.show * minus * Math.sin(Math.PI * u); c.beginPath(); for (let s = 0; s <= 1.001; s += .08) { const yy = -330 + s * 170, xx = x0 + 13 * Math.sin(s * 9 + i) + s * 62; s ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); } c.globalAlpha = o.show; }
    } else {
      gy = -214; W.rr(c, -26, -206, 52, 110, 6, W.col('iron'), ink); plate(c, gy, 170, ink, []);
      if (plus > 0) { c.strokeStyle = line; c.lineWidth = 10; c.lineCap = 'round'; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const u = ((t * 1.3 + i * .27) % 1 + 1) % 1, y = -330 + i * 52; c.globalAlpha = o.show * plus * Math.sin(Math.PI * u); c.beginPath(); c.moveTo(s * (322 + u * 70 - i * 6), y); c.lineTo(s * (376 + u * 70 - i * 6), y); c.stroke(); } c.globalAlpha = o.show; }
      side = tilt * -900;
    }
  } else {
    const q = P.std, hp = Math.PI / 2; for (const s of [-1, 1]) { c.save(); c.rotate(s * hp); outer(c, q, ink); c.restore(); } round(c, 112, ink);
    hole(c, 90); web(c, q.R, w - hp, ink); web(c, q.R, w + hp, ink);
    for (const [i, s] of [[0, -1], [1, 1]]) { c.save(); c.rotate(s * hp); inner(c, q, w, burnAt(t, W.D[k].f[i] / 720), ink); c.restore(); }
    pin(c, q.R, w - hp, ink); pin(c, q.R, w + hp, ink); hub(c, ink);
    gy = -140; W.rr(c, -30, -130, 60, 34, 5, W.col('iron'), ink); plate(c, gy, 190, ink, []);
    if (plus > 0) { c.fillStyle = W.col('accent'); const v = 46 + 44 * Math.cos(w); c.globalAlpha *= plus; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 150, -150); c.lineTo(s * (170 + v), -150); c.lineTo(s * (170 + v), -172); c.lineTo(s * (212 + v), -138); c.lineTo(s * (170 + v), -104); c.lineTo(s * (170 + v), -126); c.lineTo(s * 150, -126); c.fill(); } c.globalAlpha = o.show; }
    if (minus > 0) for (const s of [-1, 1]) W.dim(c, s < 0 ? -344 : 122, s < 0 ? -122 : 344, -134, minus, W.col('accent'));
  }
  W.glass(c, k, 0, gy, G, t, tilt); W.drops(c, k, 0, gy, G, t, side); c.restore();
};
// ostali rasporedi: isti dijelovi, druge faze. f = stupanj paljenja svakog cilindra u ciklusu od 720
const uski = { R: 40, L: 140, B: 46, F: 66, low: 92, gap: 50 };
// V rasporedi: gdje na slici stoji koji par i koji su mu cilindri (redni broj u tablici D)
const PAR = { ducati: [[-60, [1, 0]]], v4: [[-332, [0, 1]], [332, [2, 3]]], v3: [[-190, [0, 1]], [250, [2]]], v5: [[-500, [0, 1]], [-80, [2]], [420, [3, 4]]], v8: [-3, -1, 1, 3].map((x, i) => [x * 276, [2 * i, 2 * i + 1]]) };
const burnOf = (k, t, f) => D[k].nijem ? 0 : Math.max(burnAt(t, f / 720), D[k].t2 ? burnAt(t, f / 720 + .5) : 0);

function row(c, q, n, pitch, k, w, t, ink) {   // n cilindara u redu, pogled sprijeda
  const T = topOf(q), h = (n - 1) / 2 * pitch, W2 = h + q.F + 34; outer(c, q, ink, h);
  W.rr(c, -W2, -74, W2 * 2, 174, 32, W.col('steel'), ink, 5); W.rr(c, -W2 + 17, -58, W2 * 2 - 34, 142, 20, W.col('inside'), null);
  const a = D[k].f.map(f => w - f * rad), xs = a.map((_, i) => -h + i * pitch);
  a.forEach((p, i) => { c.save(); c.translate(xs[i], 0); inner(c, q, p, burnOf(k, t, D[k].f[i]), ink, -q.R * Math.cos(p)); c.restore(); });
  W.rr(c, -W2 + 17, -10, W2 * 2 - 34, 20, 6, W.col('steel'), ink);
  a.forEach((p, i) => { const x = xs[i], y = -q.R * Math.cos(p), m = -y * .85, g = Math.min(34, pitch / 2 - 30);
    for (const s of [-1, 1]) { const u = Math.min(y - 14, m - 12, -12), v = Math.max(y + 14, m + 12, 12); W.rr(c, x + s * g - 8, u, 16, v - u, 6, W.col('iron'), ink, 3); }
    W.rr(c, x - g + 6, y - 13, 2 * g - 12, 26, 8, W.col('second'), ink, 3); });
  return T;
}
function units(c, q, k, w, t, ink) {   // V rasporedi: parovi razmaknuti da se vidi svaki klip
  const U = PAR[k].map(([x, b]) => [x, b.map(i => D[k].c[i])]), T = topOf(q); if (U.length > 1) W.rr(c, U[0][0], -15, U[U.length - 1][0] - U[0][0], 30, 6, W.col('iron'), ink);
  for (const [x, banks] of U) { c.save(); c.translate(x, 0);
    banks.forEach(([a]) => { c.save(); c.rotate(a * rad); outer(c, q, ink); c.restore(); }); round(c, q.R + 58, ink);
    banks.forEach(([a]) => { c.save(); c.rotate(a * rad); c.fillStyle = W.col('inside'); c.fillRect(-q.B, T + 20, q.B * 2, -T - 40); c.restore(); }); hole(c, q.R + 40);
    banks.forEach(([a, f]) => web(c, q.R, a * rad + w - f * rad, ink));
    banks.forEach(([a, f]) => { c.save(); c.rotate(a * rad); inner(c, q, w - f * rad, burnOf(k, t, f), ink); c.restore(); });
    banks.forEach(([a, f]) => pin(c, q.R, a * rad + w - f * rad, ink)); hub(c, ink); c.restore(); }
  return T;
}
function plan(c, x, y, k, t, pts, ink, r = 15) {   // tlocrt: gdje stoje cilindri i koji pali
  c.save(); c.translate(x, y); const f = D[k].f;
  pts.forEach(([a, b], i) => { c.beginPath(); c.arc(a, b, r, 0, FX.TAU); c.fillStyle = W.col('second'); c.fill(); const u = burnOf(k, t, f[i]); if (u) { c.globalAlpha = u; c.fillStyle = W.col('accent'); c.fill(); c.globalAlpha = 1; } c.strokeStyle = ink; c.lineWidth = 4; c.stroke(); });
  c.restore();
}
function gear(c, x, r, a, n, col, ink) { c.save(); c.translate(x, 0); c.rotate(a); c.beginPath(); for (let i = 0; i < n * 4; i++) { const p = i / (n * 4) * FX.TAU, R = i % 4 < 2 ? r + 6 : r - 7; c.lineTo(R * Math.cos(p), R * Math.sin(p)); } c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = ink; c.lineWidth = 4; c.stroke(); c.restore(); }

const D2 = {
  twin360: (c, k, w, t, ink) => [row(c, P.std, 2, 196, k, w, t, ink) - 116, .85, 190],
  twin180: (c, k, w, t, ink) => [row(c, P.std, 2, 196, k, w, t, ink) - 116, .85, 190],
  tri: (c, k, w, t, ink) => [row(c, uski, 3, 134, k, w, t, ink) - 116, .9, 180],
  tplane: (c, k, w, t, ink) => [row(c, uski, 3, 134, k, w, t, ink) - 116, .9, 180],
  cetiri: (c, k, w, t, ink) => [row(c, uski, 4, 134, k, w, t, ink) - 116, .9, 180],
  cross: (c, k, w, t, ink) => [row(c, uski, 4, 134, k, w, t, ink) - 116, .9, 180],
  sest: (c, k, w, t, ink) => [row(c, uski, 6, 128, k, w, t, ink) - 116, .9, 180],
  ducati: (c, k, w, t, ink) => [units(c, P.std, k, w, t, ink) - 116, .85, 170, -60],
  v4: (c, k, w, t, ink) => { units(c, P.std, k, w, t, ink); return [-350, 0, 230, 0, 1]; },
  v3: (c, k, w, t, ink) => [units(c, uski, k, w, t, ink) - 104, 0, 160, 162],
  v5: (c, k, w, t, ink) => { units(c, uski, k, w, t, ink); return [-330, 0, 230, -178, 1]; },
  v8: (c, k, w, t, ink) => { units(c, uski, k, w, t, ink); return [-340, 0, 230, 0, 1]; },
  kvadrat: (c, k, w, t, ink) => { const q = P.std, T = topOf(q), X = 100, f = D[k].f;   // bokocrt: dva vratila, vrte se suprotno
    outer(c, q, ink, X); W.rr(c, -218, -112, 436, 212, 60, W.col('steel'), ink, 5); W.rr(c, -202, -96, 404, 180, 48, W.col('inside'), null);
    for (const s of [-1, 1]) gear(c, s * X, 97, s * w + (s > 0 ? FX.TAU / 56 : 0), 28, W.col('iron'), ink);
    [[-1, f[0]], [1, f[2]]].forEach(([s, a]) => { c.save(); c.translate(s * X, 0); c.scale(-s, 1); inner(c, q, w - a * rad, burnOf(k, t, a), ink); pin(c, q.R, w - a * rad, ink); hub(c, ink); c.restore(); });
    return [T - 116, .85, 190]; },
  dvotakt: (c, k, w, t, ink) => { const q = P.std, T = topOf(q), a = w % (2 * Math.PI), d = dist(q, a), kr = -d - 32, isp = lim((kr + 174) / 30), pre = lim((kr + 150) / 14);
    outer(c, q, ink); W.rr(c, 60, -182, 150, 46, 10, W.col('iron'), ink); W.rr(c, 200, -176, 190, 34, 12, W.col('iron'), ink); W.rr(c, -130, -150, 74, 34, 8, W.col('water'), ink);
    round(c, 100, ink); hole(c, 84); web(c, q.R, w, ink); inner(c, q, w, Math.max(burnAt(t, 0), burnAt(t, .5)), ink); pin(c, q.R, w, ink); hub(c, ink);
    c.fillStyle = W.col('accent'); if (isp) c.fillRect(54, -174, 16, 30 * isp); c.fillStyle = W.col('water'); if (pre) { c.fillRect(-70, -150, 16, 24 * pre); c.globalAlpha = .45 * pre; c.beginPath(); c.moveTo(-54, -150); c.lineTo(18, -206); c.lineTo(44, -206); c.lineTo(-54, -126); c.fill(); c.globalAlpha = 1; }
    for (let i = 0; i < 6; i++) { const u = ((t - .131 - i * .018) % .5 + .5) % .5 / .32; if (u >= 1) continue; c.globalAlpha = .7 * (1 - u); c.fillStyle = W.col('second'); c.beginPath(); c.arc(400 + u * 110, -160 - 18 * Math.sin(u * 5 + i), 12 + u * 20, 0, FX.TAU); c.fill(); } c.globalAlpha = 1;   // oblacic krece kad se otvori ispusni kanal
    return [T - 116, .85, 170]; },
  ovalni: (c, k, w, t, ink) => { const q = P.std, T = topOf(q), e = 70, d = dist(q, w), crown = -d - 32, py = -q.R * Math.cos(w); outer(c, q, ink, e);
    W.rr(c, -196, -78, 392, 178, 34, W.col('steel'), ink, 5); W.rr(c, -178, -62, 356, 146, 22, W.col('inside'), null); W.rr(c, -q.B - e, T, (q.B + e) * 2, -T - 40, 16, W.col('inside'), null);
    const b = burnAt(t, 0); if (b) { c.globalAlpha = b; W.rr(c, -q.B - e, T, (q.B + e) * 2, crown - T + 6, 14, W.col('accent'), null); c.globalAlpha = 1; }
    for (const x of [-e, e]) for (const [lw, col] of [[32, ink], [23, W.col('steel')]]) { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, py); c.lineTo(x, -d); c.stroke(); }
    W.rr(c, -q.B - e + 3, crown, (q.B + e) * 2 - 6, 60, 8, W.col('second'), ink); c.fillStyle = W.col('iron'); for (const y of [12, 22]) c.fillRect(-q.B - e + 6, crown + y, (q.B + e) * 2 - 12, 4);
    W.rr(c, -178, -11, 356, 22, 6, W.col('steel'), ink); for (const x of [-e, e]) { for (const s of [-1, 1]) { const m = -py * .9, u = Math.min(py - 16, m - 14), v = Math.max(py + 16, m + 14); W.rr(c, x + s * 34 - 10, u, 20, v - u, 7, W.col('iron'), ink, 3); } W.rr(c, x - 26, py - 14, 52, 28, 8, W.col('second'), ink, 3); }
    c.save(); c.translate(-352, -300); W.rr(c, -84, -46, 168, 92, 46, W.col('second'), ink, 5); const cy4 = ((t % 1) + 1) % 1, inl = cy4 > .5 && cy4 < .75, exh = cy4 > .25 && cy4 <= .5;
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { c.beginPath(); c.arc(-51 + i * 34, s * 20, 13, 0, FX.TAU); c.fillStyle = s < 0 ? (inl ? W.col('water') : W.col('steel')) : (exh ? W.col('accent') : W.col('steel')); c.fill(); c.strokeStyle = ink; c.lineWidth = 3; c.stroke(); } c.restore();
    return [T - 116, .85, 190]; },
  wankel: (c, k, w, t, ink) => { const R = 128, e = 19, N = 90, cy = -78; c.save(); c.translate(0, cy);   // epitrohoida i rotor; vratilo se vrti triput brze od rotora
    const H = (a, r) => { const b = a - Math.PI / 2; const x = e * Math.cos(3 * b) + r * Math.cos(b), y = e * Math.sin(3 * b) + r * Math.sin(b); return [-y, x]; };
    c.beginPath(); for (let i = 0; i <= N; i++) { const p = H(i / N * FX.TAU, R + 34); c.lineTo(...p); } c.closePath(); c.fillStyle = W.col('steel'); c.fill(); c.strokeStyle = ink; c.lineWidth = 5; c.stroke();
    W.rr(c, 136, -14, 74, 28, 6, W.col('accent'), ink); W.rr(c, -214, -62, 70, 34, 6, W.col('water'), ink); W.rr(c, -214, 28, 70, 34, 6, W.col('iron'), ink);
    const base = w / 3 - Math.PI / 3, C = [e * Math.cos(3 * (base - Math.PI / 2)), e * Math.sin(3 * (base - Math.PI / 2))], cc = [-C[1], C[0]];
    const ap = i => H(base + i * FX.TAU / 3, R), ctl = i => { const m = base + (i + .5) * FX.TAU / 3 , u = H(m, R), dx = Math.cos(m), dy = Math.sin(m); return [cc[0] + dx * 113, cc[1] + dy * 113]; };
    c.beginPath(); for (let i = 0; i <= N; i++) c.lineTo(...H(i / N * FX.TAU, R)); c.closePath(); c.fillStyle = W.col('inside'); c.fill(); c.lineWidth = 4; c.stroke();
    for (let i = 0; i < 3; i++) { const m = ((base + (i + .5) * FX.TAU / 3) / FX.TAU % 1 + 1) % 1, u = (m + .5) % 1;   // 0 = usis lijevo gore, .5 = svjecica desno
      c.beginPath(); for (let j = 0; j <= 30; j++) c.lineTo(...H(base + (i + j / 30) * FX.TAU / 3, R)); const a = ap(i), b = ctl(i); c.quadraticCurveTo(...b, ...a); c.closePath();
      c.fillStyle = u < .5 ? FX.mixHex(W.col('main'), W.col('water'), u * 2) : u < .8 ? FX.mixHex(W.col('ember'), W.col('accent'), (u - .5) / .3) : W.col('iron'); c.fill(); }
    c.beginPath(); c.moveTo(...ap(0)); for (let i = 0; i < 3; i++) c.quadraticCurveTo(...ctl(i), ...ap(i + 1)); c.closePath(); c.fillStyle = W.col('second'); c.fill(); c.strokeStyle = ink; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke();
    c.save(); c.translate(...cc); c.fillStyle = W.col('inside'); c.beginPath(); c.arc(0, 0, 3 * e + 3, 0, FX.TAU); c.fill(); c.restore(); gear(c, 0, 2 * e - 3, 0, 14, W.col('steel'), ink); c.fillStyle = W.col('accent'); c.beginPath(); c.arc(cc[0] * .55, cc[1] * .55, 8, 0, FX.TAU); c.fill(); c.restore();
    return [-268, 1.22, 180]; },
  megola: (c, k, w, t, ink) => { const y0 = -262, a0 = w;   // cilindri i kotac vrte se zajedno, radilica pet puta brze u suprotnom smjeru: medusobno sest okretaja po okretaju kotaca, dakle tri ciklusa po cilindru
    c.save(); c.translate(0, y0); c.beginPath(); c.arc(0, 0, 292, 0, FX.TAU); c.arc(0, 0, 252, 0, FX.TAU, true); c.fillStyle = W.col('inside'); c.fill(); c.strokeStyle = W.col('steel'); c.lineWidth = 12; c.beginPath(); c.arc(0, 0, 246, 0, FX.TAU); c.stroke();
    c.save(); c.rotate(a0 / 6); c.strokeStyle = W.col('steel'); c.lineWidth = 7; for (let i = 0; i < 10; i++) { c.rotate(FX.TAU / 10); c.beginPath(); c.moveTo(i % 2 ? 20 : -20, -90); c.lineTo(0, -244); c.stroke(); } c.restore();
    c.rotate(-a0 * 5 / 6); c.scale(.66, .66); const q = { ...uski, gap: 34, low: 104 }; const cyl = f => [0, 1, 2, 3, 4].forEach(i => { c.save(); c.rotate(a0 + i * FX.TAU / 5); f(i, -(a0 + i * FX.TAU / 5)); c.restore(); });
    cyl(() => outer(c, q, ink)); round(c, 108, ink); cyl(() => { c.fillStyle = W.col('inside'); c.fillRect(-q.B, topOf(q) + 16, q.B * 2, -topOf(q) - 40); }); hole(c, 90);
    cyl((i, p) => { const u = ((a0 / FX.TAU / 2 - D.megola.f[i] / 720) % 1 + 1) % 1; inner(c, q, p, u < .22 ? Math.min(1, u * 22) * (1 - u / .22) ** .7 : 0, ink); });
    web(c, q.R, 0, ink); pin(c, q.R, 0, ink); hub(c, ink); c.restore(); W.rr(c, -330 / .85, 34, 660 / .85, 16, 4, ink, null); },
  bokser6: (c, k, w, t, ink) => { const q = uski, y0 = -262, f = D[k].f, hp = Math.PI / 2;   // tlocrt: vratilo uzduz, tri para klipova
    W.rr(c, -92, y0 - 210, 184, 420, 30, W.col('steel'), ink, 5);
    [0, 1, 2].forEach(i => { for (const s of [-1, 1]) { c.save(); c.translate(0, y0 + (i - 1) * 138); c.rotate(s * hp); outer(c, q, ink); c.restore(); } }); W.rr(c, -74, y0 - 192, 148, 384, 22, W.col('inside'), null);
    [0, 1, 2].forEach(i => [1, -1].forEach((s, j) => { const p = w - f[i * 2 + j] * rad; c.save(); c.translate(0, y0 + (i - 1) * 138 + s * 20); c.rotate(s * hp); c.scale(1, 1); inner(c, { ...q, B: 40 }, p, burnOf(k, t, f[i * 2 + j]), ink, -q.R * Math.cos(p)); c.restore(); const X = s * q.R * Math.cos(p); W.rr(c, X - 12, y0 + (i - 1) * 138 + s * 20 - 16, 24, 32, 7, W.col('second'), ink, 3); }));
    W.rr(c, -9, y0 - 192, 18, 384, 5, W.col('steel'), ink); return null; },
};
const PLAN = { twin360: [[-20, 0], [20, 0]], twin180: [[-20, 0], [20, 0]], tri: [[-40, 0], [0, 0], [40, 0]], tplane: [[-40, 0], [0, 0], [40, 0]], cetiri: [[-60, 0], [-20, 0], [20, 0], [60, 0]], cross: [[-60, 0], [-20, 0], [20, 0], [60, 0]], sest: [-5, -3, -1, 1, 3, 5].map(x => [x * 13, 0]),
  ducati: [[0, -22], [0, 22]], v4: [[-22, -22], [-22, 22], [22, -22], [22, 22]], v3: [[-24, 22], [0, -22], [24, 22]], v5: [[-22, 22], [-40, -22], [0, -22], [22, 22], [40, -22]], v8: [0, 1, 2, 3].flatMap(i => [[i * 40 - 60, 22], [i * 40 - 60, -22]]), kvadrat: [[-22, 22], [22, 22], [-22, -22], [22, -22]] };
const first = W.motor;
W.motor = (c, o, f, k, tamna) => {
  if (SK[k]) return first(c, o, f, k, tamna);
  const t = o.t, w = 4 * Math.PI * t, ink = W.col('ground'), sh = W.shake(k, t), s = { v4: .62, v5: .6, v8: .43, v3: .92, wankel: 1.22, bokser6: 1.05, tri: .9, tplane: .9, cetiri: .9, cross: .9, sest: .9 }[k] || .85;
  c.save(); c.translate(0, o.h / 2 - 12); c.scale(s, s);
  if (k === 'megola') { D2[k](c, k, w, t, ink); c.restore(); return; }
  if (k === 'bokser6') { c.translate(sh.x, sh.y); D2[k](c, k, w, t, ink); c.restore(); return; }
  { const b = ['sest', 'v4', 'v5', 'v8'].includes(k) ? 430 : 330; W.rr(c, -b / s, 0, 2 * b / s, 16, 4, W.ink(tamna), null); } const feet = k === 'v4' ? [-332, 332] : k === 'v5' ? [-500, -80, 420] : k === 'v8' ? [-828, -276, 276, 828] : k === 'v3' ? [-190, 250] : k === 'ducati' ? [-100, -20] : [-70, 70];
  c.fillStyle = W.col('iron'); for (const x of feet) { c.beginPath(); c.moveTo(x - 24, 2); c.lineTo(x + 24, 2); c.lineTo(x + 18 + sh.x, -30 + sh.y); c.lineTo(x - 18 + sh.x, -30 + sh.y); c.fill(); }
  c.translate(sh.x, -112 + sh.y); c.rotate(sh.r); const [gy, , pw, gx = 0, post] = D2[k](c, k, w, t, ink); if (post) W.rr(c, gx - 12, gy, 24, -gy, 4, W.col('iron'), ink);
    c.restore(); c.save(); c.translate(0, o.h / 2 - 12); c.scale(s, s); c.translate(sh.x, -112 + sh.y); c.rotate(sh.r); c.translate(gx, 0);
  const G = 118 * .85 / s; if (!D[k].bezvode) { plate(c, gy, pw * .85 / s, ink, [[-46, gy + 32], [46, gy + 32]]); W.glass(c, k, 0, gy, G, t); W.drops(c, k, 0, gy, G, t); } c.restore();
  if (PLAN[k]) plan(c, -400, -200, k, t, PLAN[k], ink, k === 'sest' ? 11 : 15);
};

W.OP={stanje,dist,P};})();
