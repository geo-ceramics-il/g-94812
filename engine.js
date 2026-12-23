'use strict';
// Geometry, tile layout, quantities and 2D drawing. All lengths are centimetres.
const E = (() => {
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const LET = 'אבגדהוזחטיכלמנסעפצקרשת';
const RED = '#d8432b', INK = '#231f20';
const ltr = s => '\u2066' + s + '\u2069';
const m2 = v => v.toFixed(2) + ' מ״ר';
const mt = v => (v / 100).toFixed(2);
const KINDS = {
  toilet: { n: 'אסלה', w: 37, d: 54 }, sink: { n: 'ארון עם כיור', w: 80, d: 47 }, bath: { n: 'אמבטיה', w: 170, d: 75 },
  shower: { n: 'מקלחת', w: 100, d: 90 }, tap: { n: 'ברז', w: 0, d: 0 }, other: { n: 'פריט', w: 0, d: 0 } };
const PATS = { grid: 'ישר', half: 'חצי אריח', third: 'שליש אריח', diag: 'אלכסון', herring: 'פישבון' };

// ---------- products and tile faces ----------
let prods = new Map(); const imgs = new Map(), faceCache = new Map();
const prod = id => prods.get(id);
let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
const hash = (a, b) => { let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function clouds(g, w, h, col, al, n) {
  for (const s of n) { const c = cv(Math.max(2, w / s), Math.max(2, h / s)), x = c.getContext('2d'), d = x.createImageData(c.width, c.height);
    for (let i = 0; i < d.data.length; i += 4) { const v = rnd(); d.data[i] = col[0]; d.data[i + 1] = col[1]; d.data[i + 2] = col[2]; d.data[i + 3] = v * v * 255 * al; }
    x.putImageData(d, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); } }
const PROC = {
  stone(g, w, h) { g.fillStyle = '#cfc4b4'; g.fillRect(0, 0, w, h); clouds(g, w, h, [120, 104, 86], .17, [90, 42, 18]); clouds(g, w, h, [255, 250, 240], .35, [70, 24]); clouds(g, w, h, [90, 78, 64], .12, [2]); },
  wood(g, w, h) { const v = h > w; g.save(); if (v) { g.translate(w, 0); g.rotate(Math.PI / 2); [w, h] = [h, w]; } g.fillStyle = `hsl(${rr(27, 31)} 34% ${55 + rr(-9, 9)}%)`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const y = rnd() * h, a = rr(-5, 5); g.strokeStyle = `rgba(${rnd() < .6 ? '74,45,22' : '240,214,176'},${rr(.04, .2)})`; g.lineWidth = rr(.5, 3); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + a, w * .6, y - a, w, y + rr(-4, 4)); g.stroke(); } g.restore(); },
  marble(g, w, h) { g.fillStyle = '#f3f1ed'; g.fillRect(0, 0, w, h); clouds(g, w, h, [150, 150, 152], .2, [90, 40]);
    for (let i = 0; i < 4; i++) { const k = rr(.5, 1.1); let a = rr(-.2, 1) * w, b = rnd() * h * .5 - 20; const q = [[a, b]]; for (let j = 0; j < 18; j++) q.push([a += k * 22 + rr(-12, 16), b += 32 + rr(-14, 14)]);
      for (const [lw, al] of [[16, .06], [9, .07], [2.4, .3]]) { g.strokeStyle = `rgba(116,110,106,${al})`; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); q.forEach(p => g.lineTo(...p)); g.stroke(); } } },
  green(g, w, h) { g.fillStyle = `hsl(${rr(158, 168)} ${rr(28, 38)}% ${rr(23, 36)}%)`; g.fillRect(0, 0, w, h); const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, 'rgba(255,255,255,.2)'); q.addColorStop(.5, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(0,0,0,.16)'); g.fillStyle = q; g.fillRect(0, 0, w, h); },
  terrazzo(g, w, h) { g.fillStyle = '#8f8e8b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = ['#d9d6d0', '#5d5c5b', '#b5a695', '#74726f', '#eceae5'][rnd() * 5 | 0]; const x = rnd() * w, y = rnd() * h, r = rr(2, 8); g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * 1.05 + rr(-.3, .3), z = r * rr(.5, 1.1); g.lineTo(x + z * Math.cos(a), y + z * Math.sin(a)); } g.fill(); } } };
function faces(pr, w, h, s) {
  const long = Math.max(w, h) * s, b = [32, 64, 128, 256, 512].find(v => v >= long) || 512, key = [pr.id, pr.img || '', w, h, b].join('|');
  if (faceCache.has(key)) return faceCache.get(key);
  const mk = (z, fn) => { const m = Math.max(w, h), c = cv(w / m * z, h / m * z), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; fn(g, c.width, c.height); return c; };
  let out; const im = pr.img && imgs.get(pr.img);
  if (b < 512) out = faces(pr, w, h, 512 / Math.max(w, h)).map(f => { let c = f, z = 512; while (z / 2 > b) { z /= 2; const p = c; c = mk(z, (g, W, H) => g.drawImage(p, 0, 0, W, H)); } return mk(b, (g, W, H) => g.drawImage(c, 0, 0, W, H)); });
  else if (im) { const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, turn = (iw / ih > 1.15 && w < h) || (iw / ih < .87 && w > h);
    const dr = (g, W, H) => { const a = turn ? ih : iw, z = turn ? iw : ih, k = Math.max(W / a, H / z); g.translate(W / 2, H / 2); if (turn) g.rotate(Math.PI / 2); g.drawImage(im, -iw * k / 2, -ih * k / 2, iw * k, ih * k); };
    out = [mk(b, dr), mk(b, (g, W, H) => { g.translate(W, H); g.rotate(Math.PI); dr(g, W, H); })]; }
  else if (PROC[pr.proc]) { sd = 7 + pr.no * 91; out = Array.from({ length: pr.proc === 'green' ? 16 : 7 }, () => mk(b, PROC[pr.proc])); }
  else out = [mk(b, (g, W, H) => { g.fillStyle = pr.color || '#cfcac5'; g.fillRect(0, 0, W, H); })];
  if (!pr.img || im) faceCache.set(key, out);
  return out; }

// Default joint colour: a darker shade of the tile itself.
function groutOf(pr) { const m = (avg(pr).match(/\d+/g) || [170, 165, 160]).map(v => Math.round(v * .72).toString(16).padStart(2, '0')); return '#' + m.slice(0, 3).join(''); }
// The floor strip inside a doorway, so the tiling runs through it.
function gap(p, r, e, o, T, s) { const q = [[o.x, 0], [o.x + o.w, 0], [o.x + o.w, -T], [o.x, -T]].map(([a, b]) => [e.a[0] + e.ux * a + e.nx * b, e.a[1] + e.uy * a + e.ny * b]), x = Math.min(...q.map(a => a[0])), y = Math.min(...q.map(a => a[1])), w = Math.max(...q.map(a => a[0])) - x, h = Math.max(...q.map(a => a[1])) - y, c = cv(w * s, h * s), g = c.getContext('2d'); g.scale(c.width / w, c.height / h); g.fillStyle = '#e4dfda'; g.fillRect(0, 0, w, h); if (r.floor && prod(r.floor.tile)) { const st = floorStart(p, r); paint(g, w, h, r.floor, s, st.x - x, st.y - y); } return { c, x, y, w, h, q }; }
// Fill 0..W x 0..H (cm) of g with the tile pattern. (ox,oy) is a tile corner.
function paint(g, W, H, fin, s, ox, oy) {
  const pr = prod(fin.tile); if (!pr) return;
  const w = fin.w, h = fin.h, tw = fin.rot ? h : w, th = fin.rot ? w : h, F = faces(pr, w, h, s), j = Math.max(.25, Math.min(1.1 / s, Math.min(tw, th) * .12)), jj = j / 2;
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.fillStyle = fin.grout || groutOf(pr); g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high';
  const put = (x, y, a, b, turned, i, k) => { const f = F[hash(i, k) * F.length | 0];
    if (turned) { g.save(); g.translate(x + a / 2, y + b / 2); g.rotate(Math.PI / 2); g.drawImage(f, -b / 2 + jj, -a / 2 + jj, b - j, a - j); g.restore(); }
    else g.drawImage(f, x + jj, y + jj, a - j, b - j); };
  if (fin.pat === 'herring') {
    const L = Math.max(w, h), S = Math.min(w, h), N = Math.ceil((W + H) / S) + 4, M = Math.ceil((W + H) / L) + 3, flip = h > w;
    for (let b = -M; b <= M; b++) for (let a = -N; a <= N; a++) {
      const x = ox + a * S + b * L, y = oy + a * S - b * L;
      if (x > -L && x < W && y > -S && y < H) put(x, y, L, S, flip, a, b);
      const vx = x + L, vy = y + S - L; if (vx > -S && vx < W && vy > -L && vy < H) put(vx, vy, S, L, !flip, a + 7, b); } }
  else { let x0 = -ox, x1 = W - ox, y0 = -oy, y1 = H - oy; g.translate(ox, oy);
    if (fin.pat === 'diag') { const D = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)); g.rotate(Math.PI / 4); x0 = y0 = -D; x1 = y1 = D; }
    const sh = fin.pat === 'half' ? 2 : fin.pat === 'third' ? 3 : 0, vert = sh && th > tw * 1.5;
    for (let r = Math.floor(y0 / th) - 1; r * th < y1 + th; r++) for (let c = Math.floor(x0 / tw) - 1; c * tw < x1 + tw; c++) {
      let x = c * tw, y = r * th; if (sh) { if (vert) y += ((c % sh + sh) % sh) * th / sh; else x += ((r % sh + sh) % sh) * tw / sh; }
      if (x + tw > x0 && x < x1 && y + th > y0 && y < y1) put(x, y, tw, th, fin.rot, c, r); } }
  g.restore(); }

// ---------- rooms ----------
function shape(p, r) {
  const k = p.k || 1; let pts = r.pts.map(([x, y]) => [x * k, y * k]), A = 0; const n = pts.length;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; }
  if (A < 0) pts = [pts[0], ...pts.slice(1).reverse()];
  const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
  const ed = pts.map((a, i) => { const b = pts[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || .01, ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len; return { i, a, b, len, ux, uy, nx: -uy, ny: ux, let: LET[i] || String(i + 1) }; });
  ed.forEach((e, i) => { const q = ed[(i + n - 1) % n]; e.cvx = q.ux * e.uy - q.uy * e.ux > .01; });
  ed.forEach((e, i) => e.cvxEnd = ed[(i + 1) % n].cvx);
  // the number sits at the point farthest from all walls, worked out only when it is needed
  const centre = () => { let best = [x + w / 2, y + h / 2, -1]; const D = (X, Y) => { let d = 1e9, inn = false; for (const e of ed) { const t = clamp((X - e.a[0]) * e.ux + (Y - e.a[1]) * e.uy, 0, e.len); d = Math.min(d, Math.hypot(X - e.a[0] - e.ux * t, Y - e.a[1] - e.uy * t)); if ((e.a[1] > Y) !== (e.b[1] > Y) && X < (e.b[0] - e.a[0]) * (Y - e.a[1]) / (e.b[1] - e.a[1]) + e.a[0]) inn = !inn; } return inn ? d : -1; }; const mid = D(best[0], best[1]); for (let i = 1; i < 24; i++) for (let j = 1; j < 24; j++) { const X = x + w * i / 24, Y = y + h * j / 24, d = D(X, Y) - Math.hypot(X - x - w / 2, Y - y - h / 2) * .12; if (d > best[2]) best = [X, Y, d]; } return mid > 0 && mid >= Math.min(w, h) * .42 ? [x + w / 2, y + h / 2] : [best[0], best[1]]; }; let cc = null;
  return { pts, area: Math.abs(A) / 2e4, x, y, w, h, ed, rect: n === 4 && Math.abs(Math.abs(A) / 2 - w * h) < w * h * .02, get c() { return cc = cc || centre(); } }; }
const roomH = (p, r) => +r.h || +p.wallH || 260;
// All openings on a wall, including ones that were marked from the room on the other side.
function opsFor(p, r, e) {
  const out = [];
  for (const o of p.openings || []) {
    const q = p.rooms.find(z => z.id === o.room); if (!q) continue; const f = shape(p, q).ed[o.e]; if (!f) continue;
    const y0 = +o.sill || 0, y1 = y0 + +o.h;
    if (q.id === r.id) { if (o.e === e.i) out.push({ o, x: clamp(o.off, 0, e.len), w: Math.min(o.w, e.len), y0, y1, own: true, other: null }); continue; }
    if (f.ux * e.ux + f.uy * e.uy > -.97) continue;
    const P = [f.a[0] + f.ux * o.off, f.a[1] + f.uy * o.off], dx = P[0] - e.a[0], dy = P[1] - e.a[1], dist = Math.abs(dx * e.nx + dy * e.ny); if (dist > 45) continue;
    const t1 = dx * e.ux + dy * e.uy, t0 = t1 - o.w, a = Math.max(0, t0), b = Math.min(e.len, t1); if (b - a > 10) out.push({ o, x: a, w: b - a, y0, y1, own: false, other: q }); }
  return out; }
function neighbours(p, r) { const s = shape(p, r), out = []; for (const e of s.ed) for (const x of opsFor(p, r, e)) { if (x.o.type === 'win') continue; if (x.other) out.push(x.other); else for (const q of p.rooms) if (q.id !== r.id) for (const f of shape(p, q).ed) if (opsFor(p, q, f).some(z => z.o.id === x.o.id)) out.push(q); } return [...new Set(out)]; }

// ---------- where the first tile goes ----------
function axis(L, t, far) {
  const rem = L % t; if (t >= L) return { o: 0, cut: L, c: false }; if (rem < .5 || t - rem < .5) return { o: far ? L : 0, cut: 0, c: false };
  if (rem >= t / 3) return { o: far ? L : 0, cut: rem, c: false };
  const a = (L / 2) % t, b = ((L - t) / 2) % t; return a > b ? { o: L / 2, cut: a, c: true } : { o: (L - t) / 2, cut: b, c: true }; }
const same = (a, b) => a && b && a.tile === b.tile && a.w === b.w && a.h === b.h && !!a.rot === !!b.rot && (a.pat || 'grid') === (b.pat || 'grid');
function floorStart(p, r, seen = []) {
  const f = r.floor, s = shape(p, r), tw = f.rot ? f.h : f.w, th = f.rot ? f.w : f.h, st = f.start || 'auto';
  if (typeof st === 'object') { const k = p.k || 1; return { x: st.x * k, y: st.y * k, mark: [st.x * k, st.y * k], why: 'מנקודה שסומנה על התוכנית' }; }
  if (st[0] === 'c' && st !== 'center') { const v = s.pts[+st.slice(1)] || s.pts[0]; return { x: v[0], y: v[1], mark: v, why: 'מפינה שנבחרה' }; }
  if (st.startsWith('r:') || st === 'auto') {
    const q = st === 'auto' ? neighbours(p, r).filter(z => z.n < r.n && same(z.floor, f)).sort((a, b) => a.n - b.n)[0] : p.rooms.find(z => z.id === st.slice(2) && z.floor);
    if (q && !seen.includes(q.id)) { const b = floorStart(p, q, [...seen, r.id]); return { x: b.x, y: b.y, mark: null, why: 'המשך רצוף מחדר ' + q.n }; } }
  if (st === 'center' || f.pat === 'diag' || f.pat === 'herring') return { x: s.x + s.w / 2, y: s.y + s.h / 2, mark: [s.x + s.w / 2, s.y + s.h / 2], why: 'ממרכז החדר' };
  let fx = false, fy = false; for (const e of s.ed) for (const o of opsFor(p, r, e)) if (o.o.type !== 'win') { const mx = e.a[0] + e.ux * (o.x + o.w / 2), my = e.a[1] + e.uy * (o.x + o.w / 2); fx = mx > s.x + s.w / 2; fy = my > s.y + s.h / 2; }
  const X = axis(s.w, tw, fx), Y = axis(s.h, th, fy), cut = [X.cut, Y.cut].filter(v => v > .5).map(Math.round);
  const x = s.x + X.o, y = s.y + Y.o, why = X.c || Y.c ? 'מיושר למרכז, כדי שלא יישארו פסים דקים ליד הקיר' : fx || fy || neighbours(p, r).length ? 'אריח שלם מהצד של הכניסה' : 'אריח שלם מהפינה';
  return { x, y, mark: [x, y], why: why + (cut.length ? `. החיתוך הקטן ביותר: ${Math.min(...cut)} ס״מ` : '. בלי חיתוכים') }; }
function wallFin(p, r, i) { const o = r.wo && r.wo[i]; const f = o === undefined || o === null ? r.walls : o; return f && f.tile && prod(f.tile) ? f : null; }
function wallStart(L, hc, f) {
  const tw = f.rot ? f.h : f.w, st = f.start || 'auto', a = axis(L, tw);
  const ox = st === 'left' ? 0 : st === 'right' ? L : st === 'center' ? L / 2 : f.pat === 'diag' || f.pat === 'herring' ? L / 2 : a.o;
  return { ox, oy: f.vs === 'top' ? 0 : hc }; }
function wallCanvas(p, r, e, s) { const f = wallFin(p, r, e.i); if (!f) return null; const hc = Math.min(+f.hc || 1e4, roomH(p, r)), c = cv(e.len * s, hc * s), g = c.getContext('2d'), o = wallStart(e.len, hc, f); g.scale(c.width / e.len, c.height / hc); paint(g, e.len, hc, f, s, o.ox, o.oy); return { c, hc, o, f }; }
function floorCanvas(p, r, s) { const q = shape(p, r), c = cv(q.w * s, q.h * s), g = c.getContext('2d'); g.scale(c.width / q.w, c.height / q.h); g.fillStyle = '#e4dfda'; g.fillRect(0, 0, q.w, q.h); if (r.floor && prod(r.floor.tile)) { const o = floorStart(p, r); paint(g, q.w, q.h, r.floor, s, o.x - q.x, o.y - q.y); } return c; }

// ---------- cartons ----------
// Tiles are sold in whole cartons. Square metres per carton follow from the tile size and the number of
// tiles in it, unless the supplier states another figure.
function carton(pr, w, h) { const z = (pr.sizes || []).find(s => (s.w === w && s.h === h) || (s.w === h && s.h === w)) || {}, one = w * h / 1e4, given = +z.m2 || 0; let pcs = Math.round(+z.pcs || 0), m2 = given; if (!pcs) { m2 = m2 || +pr.box || 0; const n = m2 / one; if (m2 && n > .9 && Math.abs(n - Math.round(n)) < .06 * Math.max(1, n / 8)) pcs = Math.round(n); } if (pcs && !m2) m2 = Math.round(pcs * one * 1e4) / 1e4; return pcs || m2 ? { pcs, m2 } : null; }

// ---------- quantities ----------
const sizeTxt = f => ltr(`${+f.w}×${+f.h}`);
function netWall(p, r, e, f) { const hc = Math.min(+f.hc || 1e4, roomH(p, r)); let a = e.len * hc; for (const o of opsFor(p, r, e)) a -= o.w * Math.max(0, Math.min(hc, o.y1) - o.y0); return Math.max(0, a) / 1e4; }
function quantities(p) {
  const T = new Map(), P = new Map(), I = new Map();
  const add = (f, area, place, wall) => { const pr = prod(f.tile); if (!pr) return; const key = f.tile + '|' + f.w + 'x' + f.h; let t = T.get(key); if (!t) T.set(key, t = { key, pr, w: f.w, h: f.h, net: 0, sug: 10, why: 'הנחה ישרה', pl: [] }); t.net += area; const q = t.pl.find(z => z.place === place); if (q) q.walls.push(wall); else t.pl.push({ place, walls: wall ? [wall] : null });
    if (f.pat === 'diag' || f.pat === 'herring') { t.sug = 15; t.why = f.pat === 'diag' ? 'הנחה באלכסון' : 'הנחת פישבון'; } else if (Math.min(f.w, f.h) >= 100 && t.sug < 15) { t.sug = 15; t.why = 'פלטות גדולות'; } };
  for (const r of [...p.rooms].sort((a, b) => a.n - b.n)) {
    const s = shape(p, r); if (r.floor) add(r.floor, s.area, `חדר ${r.n} רצפה`);
    for (const e of s.ed) { const f = wallFin(p, r, e.i); if (f) add(f, netWall(p, r, e, f), `חדר ${r.n} קירות`, e.let); }
    if (r.panel && r.panel.on) { let L = 0; for (const e of s.ed) if (!wallFin(p, r, e.i)) { L += e.len; for (const o of opsFor(p, r, e)) if (o.o.type !== 'win') L -= o.w; }
      const own = r.panel.prod && prod(r.panel.prod), f = r.floor, pr = own || (f && prod(f.tile)); if (pr && L > 0) { const h = +r.panel.h || 7, key = 'p|' + (own ? own.id : f.tile + '|' + f.w + 'x' + f.h) + '|' + h; let q = P.get(key); if (!q) P.set(key, q = { key, pr, own: !!own, h, len: 0, w: own ? (own.sizes[0] || {}).w || 60 : Math.max(f.w, f.h), short: own ? 0 : Math.min(f.w, f.h), rooms: [], sug: 10 }); q.len += L; q.rooms.push(r.n); } }
    for (const it of r.items || []) { const pr = it.prod && prod(it.prod), name = pr ? pr.name : (it.name || (it.cat && typeof ONE !== 'undefined' && ONE[it.cat]) || KINDS[it.kind].n), priced = !pr && ((it.buy !== '' && it.buy !== undefined) || (it.list !== '' && it.list !== undefined)), key = it.prod || [it.kind, name, priced ? it.buy + '/' + it.list : ''].join('|'); const q = I.get(key); if (q) { q.n += +it.q || 1; if (!q.rooms.includes(r.n)) q.rooms.push(r.n); } else I.set(key, { name, pr, id: priced ? it.id || '' : '', buy: it.buy, list: it.list, kind: KINDS[it.kind].n, n: +it.q || 1, rooms: [r.n] }); } }
  const W = p.waste || {};
  const tiles = [...T.values()].map(t => { const w = W[t.key], waste = w === undefined || w === null || w === '' ? t.sug : +w, gross = t.net * (1 + waste / 100); return { ...t, waste, asked: w !== undefined && w !== null && w !== '', gross, n: Math.ceil(gross / (t.w * t.h / 1e4) - 1e-6), where: t.pl.map(q => q.walls && q.walls.length === 1 ? q.place.replace('קירות', 'קיר') + ' ' + q.walls[0] : q.place + (q.walls ? ' ' + q.walls.join(', ') : '')).join(' · ') }; });
  const panels = [...P.values()].map(q => { const w = W[q.key], waste = w === undefined || w === null || w === '' ? q.sug : +w, gross = q.len * (1 + waste / 100), strips = q.own ? 1 : Math.max(1, Math.floor(q.short / q.h)); return { ...q, waste, gross, n: Math.ceil(Math.ceil(gross / q.w - 1e-6) / strips - 1e-6) }; });
  // tiles that are cut for skirting come out of the same cartons
  for (const t of tiles) { const q = panels.filter(q => !q.own && q.key.startsWith('p|' + t.key + '|')); t.forPanels = q.reduce((a, x) => a + x.n, 0); q.forEach(x => { x.of = t; }); t.all = t.n + t.forPanels; t.box = carton(t.pr, t.w, t.h); t.boxes = t.box ? Math.ceil((t.box.pcs ? t.all / t.box.pcs : (t.gross + t.forPanels * t.w * t.h / 1e4) / t.box.m2) - 1e-6) : 0; t.pcs = t.box && t.box.pcs ? t.boxes * t.box.pcs : 0; t.bill = t.box ? Math.round(t.boxes * t.box.m2 * 100) / 100 : 0; }
  return { tiles, panels, items: [...I.values()] }; }

// ---------- drawing helpers ----------
const FONT = 'Assistant, "Noto Sans Hebrew", Arial, sans-serif';
function txt(g, s, x, y, o = {}) { g.save(); g.direction = 'rtl'; g.font = `${o.b || 400} ${o.z || 14}px ${FONT}`; g.fillStyle = o.c || INK; g.textAlign = o.a || 'right'; g.textBaseline = o.bl || 'alphabetic'; s = String(s); if (o.max) { let c = s; while (c.length > 1 && g.measureText(c).width > o.max) c = c.slice(0, -1); if (c !== s) s = c.slice(0, -1) + '…'; } if (o.rot) { g.translate(x, y); g.rotate(-Math.PI / 2); g.fillText(s, 0, 0); } else g.fillText(s, x, y); const w = g.measureText(s).width; g.restore(); return w; }
function wrap(g, s, o, max) { g.save(); g.font = `${o.b || 400} ${o.z}px ${FONT}`; const out = []; let l = ''; for (const w of String(s).split(' ')) { const t = l ? l + ' ' + w : w; if (g.measureText(t).width > max && l) { out.push(l); l = w; } else l = t; } out.push(l); g.restore(); return out; }
function dimLine(g, x1, y1, x2, y2, s, z = 13) { g.save(); g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); for (const [x, y] of [[x1, y1], [x2, y2]]) { g.moveTo(x - 4, y + 4); g.lineTo(x + 4, y - 4); } g.stroke(); const v = Math.abs(x1 - x2) < 1; txt(g, ltr(s), v ? x1 - 6 : (x1 + x2) / 2, v ? (y1 + y2) / 2 : y1 - 6, { z, a: 'center', rot: v }); g.restore(); }
function tri(g, x, y, z, fx = 1, fy = 1) { g.fillStyle = RED; g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + z * fx, y); g.lineTo(x, y + z * fy); g.closePath(); g.fill(); g.stroke(); }
const path = (g, q) => { g.beginPath(); q.forEach((a, i) => i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1])); g.closePath(); };
const rrect = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };

// Top view of a sanitary item in wall coordinates: x along the wall, y into the room.
function itemTop(g, it) { const K = KINDS[it.kind], w = +it.w || K.w, d = +it.d || K.d; if (!w) return; g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 1.4; const x = +it.off || 0;
  if (it.kind === 'toilet') { rrect(g, x, 0, w, 16, 2); g.fill(); g.stroke(); g.beginPath(); g.ellipse(x + w / 2, 16 + (d - 16) / 2, w / 2 - 1, (d - 16) / 2 + 2, 0, 0, 7); g.fill(); g.stroke(); }
  else if (it.kind === 'sink') { rrect(g, x, 0, w, d, 1); g.fill(); g.stroke(); g.beginPath(); g.ellipse(x + w / 2, d / 2 + 2, Math.min(24, w / 3), d / 3.2, 0, 0, 7); g.stroke(); }
  else if (it.kind === 'bath') { rrect(g, x, 0, w, d, 3); g.fill(); g.stroke(); rrect(g, x + 7, 7, w - 14, d - 14, 22); g.stroke(); }
  else if (it.kind === 'shower') { g.setLineDash([6, 4]); g.strokeRect(x, 0, w, d); g.setLineDash([]); g.beginPath(); g.arc(x + w / 2, 26, 11, 0, 7); g.fill(); g.stroke(); } }
// Front view of an item on its wall; y grows upward from the floor.
function itemFront(g, it, H) { const K = KINDS[it.kind], w = +it.w || K.w; if (!w) return; const x = +it.off || 0, B = (a, y, c, h, f, r = 0) => { rrect(g, a, H - y - h, c, h, r); g.fillStyle = f; g.fill(); g.stroke(); }; g.strokeStyle = INK; g.lineWidth = 1.2;
  if (it.kind === 'toilet') { B(x, 12, w, 32, '#fff', 10); B(x + w / 2 - 12, 90, 24, 15, '#fff', 1); }
  else if (it.kind === 'sink') { B(x, 35, w, 48, '#b88d62'); B(x - 1, 83, w + 2, 5, '#fff'); B(x + w / 2 - 20, 88, 40, 12, '#fff', 4); const m = Math.min(76, w); B(x + (w - m) / 2, 116, m, Math.min(76, Math.max(20, H - 124)), '#e4ecee', m / 2); }
  else if (it.kind === 'bath') B(x, 0, w, 56, '#fff', 2);
  else if (it.kind === 'shower') { B(x + w / 2 - 2, 100, 4, Math.min(103, H - 105), '#e4e0dc'); B(x + w / 2 - 22, Math.min(200, H - 8), 44, 5, '#e4e0dc'); B(x + w / 2 - 12, 98, 24, 5, '#e4e0dc'); } }

function extent(p) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const r of p.rooms) { const s = shape(p, r); a = Math.min(a, s.x); b = Math.min(b, s.y); c = Math.max(c, s.x + s.w); d = Math.max(d, s.y + s.h); } return p.rooms.length ? { x: a, y: b, w: c - a, h: d - b } : { x: 0, y: 0, w: 100, h: 100 }; }
// Floor plan from above, fitted into the box x,y,W,H of the page.
function drawPlan(g, p, X, Y, W, H, px = 2, only) {
  const rooms = only ? [only] : p.rooms, ex = only ? shape(p, only) : extent(p), m = only ? 34 : 6, T = 12, k = Math.min((W - m * 1.6) / (ex.w + T * 2), (H - m * 1.6) / (ex.h + T * 2)), ox = X + m * .8 + (W - m * .8 - ex.w * k) / 2 - ex.x * k, oy = Y + m * .8 + (H - m * .8 - ex.h * k) / 2 - ex.y * k;
  g.save(); g.translate(ox, oy); g.scale(k, k); g.lineJoin = 'miter'; g.strokeStyle = INK; g.lineWidth = T * 2; const S = rooms.map(r => shape(p, r));
  S.forEach(s => { path(g, s.pts); g.stroke(); });
  rooms.forEach((r, i) => { const s = S[i]; g.save(); path(g, s.pts); g.clip(); g.drawImage(floorCanvas(p, r, Math.min(k * px, 4000 / Math.max(s.w, s.h))), s.x, s.y, s.w, s.h); g.restore(); });
  rooms.forEach((r, i) => { const s = S[i]; for (const e of s.ed) { g.save(); g.transform(e.ux, e.uy, e.nx, e.ny, e.a[0], e.a[1]);
    for (const o of opsFor(p, r, e)) { const lw = 1.4 / k; g.lineWidth = lw; g.strokeStyle = INK;
      if (o.o.type === 'win') { g.fillStyle = '#fff'; g.fillRect(o.x, -T, o.w, T); g.strokeRect(o.x, -T, o.w, T); g.beginPath(); g.moveTo(o.x, -T / 2); g.lineTo(o.x + o.w, -T / 2); g.stroke(); }
      else { if (o.own) { const z = gap(p, r, e, o, T, Math.min(k * px, 8)); g.restore(); g.save(); path(g, z.q); g.clip(); g.drawImage(z.c, z.x, z.y, z.w, z.h); g.restore(); g.save(); g.transform(e.ux, e.uy, e.nx, e.ny, e.a[0], e.a[1]); g.lineWidth = lw; g.strokeStyle = INK; } if (o.o.type === 'door' && o.own) { g.beginPath(); g.moveTo(o.x, 0); g.lineTo(o.x, o.w); g.arc(o.x, 0, o.w, Math.PI / 2, 0, true); g.stroke(); } } }
    for (const it of r.items || []) if (it.wall === e.i) itemTop(g, it); g.restore(); } });
  g.restore();
  rooms.forEach((r, i) => { const s = S[i], q = v => [ox + v[0] * k, oy + v[1] * k];
    if (r.floor && prod(r.floor.tile)) { const st = floorStart(p, r); if (st.mark) { const [a, b] = q(st.mark), fx = st.mark[0] > s.x + s.w - 1 ? -1 : 1, fy = st.mark[1] > s.y + s.h - 1 ? -1 : 1; tri(g, a + 2 * fx, b + 2 * fy, clamp(Math.min(s.w, s.h) * k * .12, 10, 24), fx, fy); } }
    const [cx, cy] = q(s.c), small = s.w * k < 74 || s.h * k < 70, R = small ? 11 : 15; g.fillStyle = INK; g.beginPath(); g.arc(cx, cy - (small ? 0 : 18), R, 0, 7); g.fill(); txt(g, r.n, cx, cy - (small ? 0 : 18) + R * .37, { z: R * 1.15, b: 700, c: '#fff', a: 'center' });
    if (!small) { const l1 = r.name || 'חדר', l2 = s.rect ? ltr(mt(s.w) + '×' + mt(s.h)) : m2(s.area); g.font = `700 13px ${FONT}`; const w = Math.min(s.w * k - 8, Math.max(g.measureText(l1).width, 66) + 14); g.fillStyle = '#fff'; g.fillRect(cx - w / 2, cy + 1, w, 33); txt(g, l1, cx, cy + 14, { z: 13, b: 700, a: 'center', max: w - 6 }); txt(g, l2, cx, cy + 29, { z: 12, a: 'center' }); } });
  if (only) { const x0 = ox + ex.x * k, y0 = oy + ex.y * k; dimLine(g, x0, y0 - T * k - 10, x0 + ex.w * k, y0 - T * k - 10, mt(ex.w)); dimLine(g, x0 - T * k - 10, y0, x0 - T * k - 10, y0 + ex.h * k, mt(ex.h)); }
  g.restore(); }
// The app's own drawing of the flat: solid walls, doors, windows and one number in the middle of every room.
// Scale and offset are in canvas pixels per centimetre.
function clean(g, p, z, ox, oy, color, sel, top = 30) { const S = p.rooms.map(r => shape(p, r)), T = 15; g.save(); g.translate(ox, oy); g.scale(z, z); g.lineJoin = 'miter'; g.miterLimit = 3; g.strokeStyle = INK; g.lineWidth = T * 2; S.forEach(s => { path(g, s.pts); g.stroke(); }); p.rooms.forEach((r, i) => { path(g, S[i].pts); g.fillStyle = color(r); g.fill(); });
  p.rooms.forEach((r, i) => { for (const e of S[i].ed) { const O = opsFor(p, r, e); if (!O.length) continue; g.save(); g.transform(e.ux, e.uy, e.nx, e.ny, e.a[0], e.a[1]); g.lineWidth = Math.max(1.6 / z, 1.5); for (const o of O) { if (o.o.type === 'win') { g.fillStyle = '#fff'; g.fillRect(o.x, -T, o.w, T); g.strokeRect(o.x, -T, o.w, T); g.beginPath(); g.moveTo(o.x, -T / 2); g.lineTo(o.x + o.w, -T / 2); g.stroke(); } else { g.fillStyle = '#fff'; g.fillRect(o.x, -T - .5, o.w, T + 1); if (o.o.type === 'door' && o.own) { g.beginPath(); g.moveTo(o.x, 0); g.lineTo(o.x, o.w); g.arc(o.x, 0, o.w, Math.PI / 2, 0, true); g.stroke(); } } } g.restore(); } });
  if (sel) { const i = p.rooms.indexOf(sel); if (i >= 0) { path(g, S[i].pts); g.strokeStyle = RED; g.lineWidth = Math.max(4 / z, 4); g.stroke(); } } g.restore();
  p.rooms.forEach((r, i) => { const s = S[i], R = clamp(Math.min(s.w, s.h) * z * .3, top * .3, top), x = ox + s.c[0] * z, y = oy + s.c[1] * z; g.fillStyle = r === sel ? RED : INK; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); txt(g, r.n, x, y + R * .38, { z: R * 1.18, b: 700, c: '#fff', a: 'center' }); }); }
const avgC = new Map(); function avg(pr) { const key = pr.id + pr.img + !!imgs.get(pr.img); if (avgC.has(key)) return avgC.get(key); const c = cv(1, 1), z = (pr.sizes && pr.sizes[0]) || { w: 60, h: 60 }; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(faces(pr, z.w, z.h, 32 / Math.max(z.w, z.h))[0], 0, 0, 1, 1); let v = '#ccc'; try { v = 'rgb(' + [...g.getImageData(0, 0, 1, 1).data].slice(0, 3) + ')'; } catch (e) { } avgC.set(key, v); return v; }
// One wall, seen from inside the room, fitted into the box.
function drawWall(g, p, r, e, X, Y, W, H, px = 2) {
  const RH = roomH(p, r), k = Math.min((W - 26) / e.len, (H - 24) / RH), x = X + 26 + (W - 26 - e.len * k) / 2, y = Y; g.save(); g.translate(x, y); g.fillStyle = '#f1eeea'; g.fillRect(0, 0, e.len * k, RH * k);
  const c = wallCanvas(p, r, e, Math.min(k * px, 4000 / Math.max(e.len, RH))); if (c) g.drawImage(c.c, 0, (RH - c.hc) * k, e.len * k, c.hc * k);
  g.scale(k, k); g.lineWidth = 1.2 / k; g.strokeStyle = INK; for (const o of opsFor(p, r, e)) { const h = Math.min(RH, o.y1) - o.y0, t = RH - o.y0 - h; g.fillStyle = o.o.type === 'win' ? '#dfeaf0' : o.o.type === 'door' ? '#efe9e3' : '#c9c3bd'; g.fillRect(o.x, t, o.w, h); g.strokeRect(o.x, t, o.w, h); if (o.o.type === 'win') { g.beginPath(); g.moveTo(o.x + o.w / 2, t); g.lineTo(o.x + o.w / 2, t + h); g.stroke(); } if (o.o.type === 'door') { g.beginPath(); g.arc(o.x + 9, RH - 100, 2.6, 0, 7); g.fillStyle = INK; g.fill(); } }
  for (const it of r.items || []) if (it.wall === e.i) itemFront(g, it, RH);
  g.lineWidth = 1.6 / k; g.strokeRect(0, 0, e.len, RH); g.scale(1 / k, 1 / k);
  if (c) { const top = c.f.vs === 'top', sx = clamp(c.o.ox, 0, e.len) * k, fx = c.o.ox > e.len - 1 ? -1 : 1, sy = top ? (RH - c.hc) * k : RH * k; tri(g, sx + fx, sy + (top ? 1 : -1), 13, fx, top ? 1 : -1); }
  g.strokeStyle = INK; dimLine(g, -10, 0, -10, RH * k, mt(RH), 12); const yy = RH * k + 9; g.lineWidth = 1; g.beginPath(); g.moveTo(0, yy); g.lineTo(e.len * k, yy); for (const a of [0, e.len * k]) { g.moveTo(a - 4, yy + 4); g.lineTo(a + 4, yy - 4); } g.stroke(); txt(g, ltr(mt(e.len)), e.len * k / 2, yy + 14, { z: 12, a: 'center' }); g.restore(); return RH * k + 24; }
return { cv, clamp, LET, RED, INK, ltr, m2, mt, KINDS, PATS, FONT, prod, imgs, faces, setProds(l) { prods = new Map(l.map(x => [x.id, x])); faceCache.clear(); avgC.clear(); }, gotImage() { avgC.clear(); }, prods: () => [...prods.values()], shape, roomH, opsFor, neighbours, floorStart, wallFin, wallStart, wallCanvas, floorCanvas, quantities, netWall, sizeTxt, txt, wrap, drawPlan, drawWall, extent, tri, path, avg, carton, clean, paint, gap, groutOf };
})();
