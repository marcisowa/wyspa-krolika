'use strict';
// ====== Wyspa Królika – gra edukacyjna ======
const $ = s => document.querySelector(s);
const cv = $('#c'), ctx = cv.getContext('2d');
const W = 2000, H = 1500, TAU = Math.PI * 2;
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };

// ====== zapis ======
const KEY = 'wyspa-krolika-v1';
let S = null; try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

// ====== rysowanie – pomocnicze ======
function ell(c, x, y, rx, ry, f, rot = 0, st) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); if (f) { c.fillStyle = f; c.fill(); } if (st) { c.strokeStyle = st; c.lineWidth = 1.5; c.stroke(); } }
const circ = (c, x, y, r, f, st) => ell(c, x, y, r, r, f, 0, st);
function tri(c, p, f) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fillStyle = f; c.fill(); }
function rr(c, x, y, w, h, r, f, st) { c.beginPath(); c.roundRect(x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } if (st) { c.strokeStyle = st; c.lineWidth = 2; c.stroke(); } }
function shade(h, a) { const n = parseInt(h.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; const t = a < 0 ? 0 : 255, p = Math.abs(a); r = Math.round(r + (t - r) * p); g = Math.round(g + (t - g) * p); b = Math.round(b + (t - b) * p); return `rgb(${r},${g},${b})`; }
function eyes(c, x1, x2, y, r, blink) {
  for (const x of [x1, x2]) {
    if (x == null) continue;
    if (blink) { c.strokeStyle = '#3a2a20'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - r, y); c.quadraticCurveTo(x, y + r * .8, x + r, y); c.stroke(); }
    else { ell(c, x, y, r * .8, r, '#3a2a20'); circ(c, x - r * .25, y - r * .4, r * .35, '#fff'); }
  }
}
function emo(c, e, x, y, s) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = s + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.fillText(e, x, y); }
function segD(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy; let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - t * dx, py - ay - t * dy); }
function polyD(x, y, p) { let m = 1e9; for (let i = 0; i < p.length - 1; i++) m = Math.min(m, segD(x, y, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1])); return m; }

// ====== ilustracje (sprite'y) ======
const IMG = {};
for (const n of ['bunny_f', 'bunny_s', 'bunny_b', 'fox', 'owl', 'frog', 'sq', 'gull', 'house', 'stall', 'boat', 'board', 'tree', 'apple', 'cedar', 'rock', 'bush', 'flowers', 'bridge', 'waterfall', 'pier']) {
  const i = new Image(); i.onload = () => { IMG[n] = i; tintCache = {}; if (G && ['bridge', 'waterfall'].includes(n)) buildGround(GS); }; i.src = 'assets/' + n + '.webp';
}
let tintCache = {};
function tinted(n, fur) {
  const k = n + fur; if (tintCache[k]) return tintCache[k];
  const i = IMG[n], t = document.createElement('canvas'); t.width = i.width; t.height = i.height; const g = t.getContext('2d'); g.drawImage(i, 0, 0);
  if (fur !== FURS[0]) { g.globalCompositeOperation = 'multiply'; g.fillStyle = fur; g.fillRect(0, 0, t.width, t.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(i, 0, 0); }
  return tintCache[k] = t;
}
function spr(c, n, h, im) { im = im || IMG[n]; if (!im) return false; const w = im.width * h / im.height; c.drawImage(im, -w / 2, -h, w, h); return true; }
function shadow(c, rx, ry, a = .24) { const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(40,70,30,${a})`); g.addColorStop(.6, `rgba(40,70,30,${a * .6})`); g.addColorStop(1, 'rgba(40,70,30,0)'); c.save(); c.scale(1, ry / rx); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore(); }

// ====== wyspa ======
const CX = 1000, CY = 780, RX = 880, RY = 640;
const rf = a => 1 + .06 * Math.sin(3 * a + 1) + .04 * Math.sin(5 * a + 2) + .025 * Math.sin(8 * a + .5);
function idist(x, y) { const dx = (x - CX) / RX, dy = (y - CY) / RY; return Math.hypot(dx, dy) / rf(Math.atan2(dy, dx)); }
function islandPath(c, k, oy = 0, wob = 0) { c.beginPath(); for (let a = 0; a < TAU; a += .03) { const r = rf(a) * k + (wob ? Math.sin(a * 24 + wob) * .004 : 0); const x = CX + RX * r * Math.cos(a), y = CY + RY * r * Math.sin(a) + oy; a ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); }
const RIV = [[1430, 395], [1510, 470], [1560, 560], [1548, 700], [1610, 860], [1740, 1010], [1900, 1120], [2060, 1200]];
const PATHS = [
  [[620, 565], [800, 690], [1000, 760]], [[1000, 760], [1150, 660], [1300, 650]], [[1000, 760], [880, 900], [800, 1080]],
  [[1000, 760], [1180, 900], [1340, 1100]], [[1300, 650], [1450, 630], [1620, 625], [1765, 530]], [[800, 690], [660, 840], [575, 985]]];
const VIL = {
  fox: { name: 'Lisica Ruda', col: '#f08a3c', x: 1340, y: 1070 },
  owl: { name: 'Sowa Mądrala', col: '#a7774e', x: 790, y: 1050 },
  frog: { name: 'Żabka Kumka', col: '#5cb85c', x: 575, y: 960 },
  sq: { name: 'Wiewiórka Pestka', col: '#c8693a', x: 1300, y: 645 },
};
for (const k in VIL) VIL[k].blink = 0;

// przeszkody (koła lub prostokąty)
const OBS = [{ x: 535, y: 470, w: 170, h: 78 }, { x: 1222, y: 560, w: 156, h: 44 }, { x: 842, y: 1012, w: 40, h: 22 }, { x: 1712, y: 540, r: 14 }];
for (const k in VIL) OBS.push({ x: VIL[k].x, y: VIL[k].y, r: 18 });

// drzewa, kamienie, kwiaty
const R = rng(11), TREES = [], ROCKS = [], FLOW = [];
const POI = [[620, 520], [1300, 600], [790, 1040], [1340, 1060], [575, 960], [450, 900], [1000, 760], [1555, 625], [1780, 525], [1430, 420], [860, 1030]];
for (const [x, y] of [[1235, 990], [1445, 985], [1225, 1150], [1455, 1150]]) TREES.push({ x, y, k: 'fruit', s: 1 });
function freeSpot(x, y, poi, path, riv) {
  return idist(x, y) < .84 && !POI.some(p => Math.hypot(p[0] - x, p[1] - y) < poi) && !PATHS.some(p => polyD(x, y, p) < path) && polyD(x, y, RIV) > riv;
}
for (let i = 0; i < 900 && TREES.length < 42; i++) {
  const x = 150 + R() * 1700, y = 150 + R() * 1250;
  if (freeSpot(x, y, 160, 75, 90) && !TREES.some(t => Math.hypot(t.x - x, t.y - y) < 90)) TREES.push({ x, y, k: R() < .35 ? 'cedar' : 'round', s: .88 + R() * .24 });
}
for (let i = 0; i < 300 && ROCKS.length < 4; i++) { const x = 150 + R() * 1700, y = 150 + R() * 1250; if (freeSpot(x, y, 120, 45, 70) && !TREES.some(t => Math.hypot(t.x - x, t.y - y) < 70)) ROCKS.push({ x, y, s: .7 + R() * .5 }); }
const FCOL = ['#ff8fb1', '#fff', '#ffd84d', '#ff6b6b', '#c79bff', '#ffa54d'];
for (let i = 0; i < 400 && FLOW.length < 120; i++) {
  const x = 150 + R() * 1700, y = 150 + R() * 1250;
  if (!freeSpot(x, y, 90, 30, 50) || TREES.some(t => Math.hypot(t.x - x, t.y - y) < 45)) continue;
  const col = FCOL[Math.floor(R() * FCOL.length)];
  for (let j = 0; j < 3; j++) FLOW.push({ x: x + (R() - .5) * 40, y: y + (R() - .5) * 26, c: col, p: R() * 6 });
}
const BUSH = [], CLUMP = [];
for (let i = 0; i < 600 && BUSH.length < 20; i++) { const x = 150 + R() * 1700, y = 150 + R() * 1250; if (freeSpot(x, y, 130, 50, 70) && ![...TREES, ...ROCKS, ...BUSH].some(t => Math.hypot(t.x - x, t.y - y) < 70)) BUSH.push({ x, y, s: .8 + R() * .4 }); }
for (let i = 0; i < 600 && CLUMP.length < 30; i++) { const x = 150 + R() * 1700, y = 150 + R() * 1250; if (freeSpot(x, y, 100, 35, 60) && ![...TREES, ...BUSH].some(t => Math.hypot(t.x - x, t.y - y) < 55)) CLUMP.push({ x, y, s: .8 + R() * .4, f: R() < .5 }); }
for (const t of TREES) OBS.push({ x: t.x, y: t.y, r: 16 });
for (const b of BUSH) OBS.push({ x: b.x, y: b.y, r: 20 * b.s });
for (const r of ROCKS) OBS.push({ x: r.x, y: r.y, r: 20 * r.s });

function walkable(x, y) {
  if (x > 1740 && x < 1895 && y > 505 && y < 548) return true; // pomost
  if (idist(x, y) > .975) return false;
  if (x > 1500 && x < 1612 && y > 600 && y < 652) return true; // most
  if (polyD(x, y, RIV) < 44) return false;
  if (((x - 450) / 98) ** 2 + ((y - 900) / 64) ** 2 < 1) return false; // staw
  for (const o of OBS) {
    if (o.w) { if (x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.h) return false; }
    else if ((x - o.x) ** 2 + ((y - o.y) * 1.6) ** 2 < o.r * o.r) return false;
  }
  return true;
}

// ====== podłoże (rysowane raz do bufora) ======
let G = null, GS = 1;
const TEX = {};
for (const n of ['t_grass', 't_sand', 't_path', 't_water']) { const i = new Image(); i.onload = () => { TEX[n] = i; if (Object.keys(TEX).length === 4 && G) buildGround(GS); }; i.src = 'assets/' + n + '.jpg'; }
function pat(c, n, sc, fb) { const i = TEX[n]; if (!i) return fb; const p = c.createPattern(i, 'repeat'); if (p.setTransform) p.setTransform(new DOMMatrix().scale(sc)); return p; }
function buildGround(gs) {
  GS = gs; G = document.createElement('canvas'); G.width = Math.ceil(W * gs); G.height = Math.ceil(H * gs);
  const c = G.getContext('2d'); c.scale(gs, gs); const r = rng(3);
  const PW = pat(c, 't_water', .6, '#5ec6d8'), PS = pat(c, 't_sand', .45, '#f4e3b5'), PG = pat(c, 't_grass', .42, '#8fd17b'), PP = pat(c, 't_path', .38, '#ecd9a8'), tex = !!TEX.t_grass;
  const sea = c.createLinearGradient(0, 0, 0, H); sea.addColorStop(0, '#56bfd6'); sea.addColorStop(1, '#3fa9c9');
  if (tex) { c.fillStyle = PW; c.fillRect(0, 0, W, H); c.globalAlpha = .55; } c.fillStyle = sea; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
  islandPath(c, 1.08); c.fillStyle = tex ? 'rgba(90,200,215,.45)' : '#7fd7df'; c.fill();
  islandPath(c, 1.035); c.fillStyle = tex ? 'rgba(200,245,235,.35)' : '#a6e6e2'; c.fill();
  islandPath(c, 1.0); c.fillStyle = PS; c.fill();
  c.save(); islandPath(c, 1.0); c.clip(); c.lineWidth = 26; c.strokeStyle = 'rgba(214,180,120,.45)'; islandPath(c, 1.0); c.stroke(); c.lineWidth = 10; c.strokeStyle = 'rgba(190,150,95,.35)'; islandPath(c, 1.0); c.stroke(); c.restore();
  c.save(); c.globalAlpha = .35; c.strokeStyle = '#fff'; c.lineWidth = 3; for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * H; if (idist(x, y) < 1.12) continue; c.beginPath(); c.arc(x, y, 14 + r() * 26, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); } c.restore();
  for (let i = 0; i < (tex ? 0 : 260); i++) { const a = r() * TAU, k = .94 + r() * .05; circ(c, CX + RX * rf(a) * k * Math.cos(a), CY + RY * rf(a) * k * Math.sin(a), 1.5 + r() * 2, r() < .5 ? '#e9d39c' : '#fff4d6'); }
  // klif + trawa
  { const cg = c.createLinearGradient(0, 0, 0, H); cg.addColorStop(0, '#c9a574'); cg.addColorStop(1, '#a98455'); islandPath(c, .93, 18); c.fillStyle = cg; c.fill(); islandPath(c, .93, 18); c.strokeStyle = 'rgba(120,90,50,.35)'; c.lineWidth = 3; c.stroke(); }
  islandPath(c, .93, 8); c.fillStyle = '#a0804f'; c.fill();
  islandPath(c, .93); c.fillStyle = PG; c.fill(); if (tex) { islandPath(c, .93); c.fillStyle = 'rgba(120,200,90,.18)'; c.fill(); }
  c.save(); islandPath(c, .93); c.clip();
  for (let i = 0; i < 110; i++) ell(c, r() * W, r() * H, 40 + r() * 90, 25 + r() * 50, tex ? 'rgba(200,240,150,.16)' : 'rgba(160,222,130,.45)');
  for (let i = 0; i < 70; i++) ell(c, r() * W, r() * H, 30 + r() * 60, 20 + r() * 40, tex ? 'rgba(60,130,50,.12)' : 'rgba(110,180,95,.25)');
  c.lineWidth = 34; c.strokeStyle = 'rgba(70,130,55,.16)'; islandPath(c, .93); c.stroke(); c.lineWidth = 14; c.strokeStyle = 'rgba(200,240,170,.35)'; islandPath(c, .925); c.stroke();
  for (let i = 0; i < (tex ? 0 : 160); i++) { const x = r() * W, y = r() * H; for (let k = 0; k < 3; k++) circ(c, x + (k - 1) * 3.2, y + (k === 1 ? -3 : 0), 2.6, 'rgba(120,190,95,.55)'); }
  c.strokeStyle = '#74bf65'; c.lineWidth = 2; c.lineCap = 'round';
  for (let i = 0; i < (tex ? 0 : 900); i++) { const x = r() * W, y = r() * H; c.beginPath(); c.moveTo(x - 3, y - 4); c.lineTo(x, y); c.lineTo(x + 3, y - 5); c.stroke(); }
  c.restore();
  // ścieżki i plac
  c.lineCap = 'round'; c.lineJoin = 'round';
  const pathStroke = (w, col) => { c.strokeStyle = col; c.lineWidth = w; for (const p of PATHS) { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length - 1; i++) { const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2; c.quadraticCurveTo(p[i][0], p[i][1], i === p.length - 2 ? p[i + 1][0] : mx, i === p.length - 2 ? p[i + 1][1] : my); } c.stroke(); } };
  pathStroke(54, 'rgba(120,150,70,.35)'); ell(c, 1000, 763, 108, 78, 'rgba(120,150,70,.35)'); pathStroke(48, '#cfb37c'); ell(c, 1000, 762, 103, 73, '#cfb37c');
  pathStroke(42, PP); ell(c, 1000, 760, 96, 66, PP);
  pathStroke(20, 'rgba(255,250,230,.35)'); ell(c, 1000, 756, 70, 44, 'rgba(255,250,230,.3)');
  for (let i = 0; i < (tex ? 0 : 120); i++) { const p = pick(PATHS), j = Math.floor(r() * (p.length - 1)), t = r(); circ(c, p[j][0] + (p[j + 1][0] - p[j][0]) * t + (r() - .5) * 26, p[j][1] + (p[j + 1][1] - p[j][1]) * t + (r() - .5) * 20, 2 + r() * 2, '#dcc48f'); }
  // klomby na placu
  for (const [x, y] of [[930, 735], [1070, 735], [1000, 800]]) { ell(c, x, y, 22, 13, '#a0804f'); for (let i = 0; i < 5; i++) { const fx = x - 12 + i * 6, fy = y - 3 + (i % 2) * 5; for (let k = 0; k < 5; k++) circ(c, fx + Math.cos(k * 1.26) * 3, fy + Math.sin(k * 1.26) * 3, 2.4, ['#ff8fb1', '#ffd84d', '#fff'][i % 3]); circ(c, fx, fy, 1.6, '#f0a830'); } }
  // staw
  ell(c, 450, 906, 108, 74, 'rgba(70,130,55,.25)'); ell(c, 450, 904, 104, 70, PS); ell(c, 450, 900, 96, 62, PW); ell(c, 450, 900, 96, 62, tex ? 'rgba(40,150,190,.25)' : null); ell(c, 440, 892, 70, 40, tex ? 'rgba(255,255,255,.12)' : '#7fd6e3');
  for (const [x, y] of [[410, 885], [490, 915], [455, 870]]) { ell(c, x, y, 14, 9, '#5fae4f'); tri(c, [x, y, x + 14, y - 3, x + 12, y + 4], '#7fd6e3'); }
  emo(c, '🌸', 490, 912, 14);
  // rzeka
  const rivStroke = (w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(RIV[0][0], RIV[0][1]); for (let i = 1; i < RIV.length - 1; i++) { const mx = (RIV[i][0] + RIV[i + 1][0]) / 2, my = (RIV[i][1] + RIV[i + 1][1]) / 2; c.quadraticCurveTo(RIV[i][0], RIV[i][1], mx, my); } c.lineTo(RIV[RIV.length - 1][0], RIV[RIV.length - 1][1]); c.stroke(); };
  rivStroke(122, 'rgba(70,130,55,.2)'); rivStroke(96, PS); rivStroke(84, PW); if (tex) rivStroke(84, 'rgba(40,150,190,.28)'); rivStroke(44, tex ? 'rgba(255,255,255,.12)' : '#7fd6e3');
  // źródło – skały i wodospad
  if (!IMG.waterfall) for (const [x, y, s] of [[1440, 285, 30], [1520, 280, 34], [1480, 262, 38]]) { ell(c, x, y, s, s * .7, '#a9a39a'); ell(c, x - 6, y - 8, s * .6, s * .35, '#c9c3b8'); }
  if (!IMG.waterfall) rr(c, 1462, 262, 36, 50, 10, '#bdeef2'); if (!IMG.waterfall) for (let i = 0; i < 4; i++) rr(c, 1466 + i * 8, 266, 3, 42, 2, '#fff');
  // most
  if (IMG.bridge) { c.save(); c.translate(1556, 690); ell(c, 0, -8, 70, 14, 'rgba(30,60,70,.25)'); spr(c, 'bridge', 116); c.restore(); } else {
  rr(c, 1500, 598, 112, 56, 8, '#b98552');
  for (let x = 1506; x < 1608; x += 12) rr(c, x, 600, 9, 52, 3, '#d4a06a');
  rr(c, 1496, 592, 120, 9, 4, '#8f5f36'); rr(c, 1496, 650, 120, 9, 4, '#8f5f36'); }
  // pomost
  if (!IMG.pier) {
  for (let x = 1740; x < 1892; x += 14) { rr(c, x, 668, 12, 46, 3, '#c99560'); }
  for (const x of [1750, 1810, 1870]) { circ(c, x, 668, 6, '#8f5f36'); circ(c, x, 714, 6, '#8f5f36'); } }
}

// ====== postacie ======
const FURS = ['#fbf7f2', '#f6dcbc', '#cdc8d8', '#c99a6e', '#f9c3d5'];
const ITEMS = [
  { id: 'bow', n: 'Kokardka', e: '🎀', s: 'ear', p: 0 }, { id: 'flower', n: 'Kwiatek', e: '🌼', s: 'ear', p: 10 },
  { id: 'glasses', n: 'Okulary', e: '👓', s: 'face', p: 15 }, { id: 'straw', n: 'Kapelusz', e: '👒', s: 'head', p: 20 },
  { id: 'scarf', n: 'Szalik', e: '🧣', s: 'neck', p: 25 }, { id: 'cap', n: 'Czapka', e: '🧢', s: 'head', p: 30 },
  { id: 'tophat', n: 'Cylinder', e: '🎩', s: 'head', p: 40 }, { id: 'crown', n: 'Korona', e: '👑', s: 'head', p: 60 }];
const IT = Object.fromEntries(ITEMS.map(i => [i.id, i]));

const WEAR_POS = { d: { head: [0, -81, 30], ear: [14, -86, 18], face: [0, -53, 25], neck: [0, -34, 22] }, s: { head: [-2, -81, 28], ear: [-10, -86, 18], face: [12, -55, 18], neck: [2, -34, 20] }, u: { head: [0, -81, 30], ear: [14, -86, 18], neck: [0, -34, 22] } };
function drawBunny(c, x, y, o) {
  const v = o.dir === 'u' ? 'u' : (o.dir === 'l' || o.dir === 'r') ? 's' : 'd', n = { u: 'bunny_b', s: 'bunny_s', d: 'bunny_f' }[v];
  if (!IMG[n]) return drawBunnyVec(c, x, y, o);
  const ph = o.ph || 0, hop = o.mv ? Math.abs(Math.sin(ph * .8)) : 0, lift = hop * 10;
  const sq = o.mv ? 1 + .07 * (hop - .5) : 1 + Math.sin(ph * .5) * .018;
  c.save(); c.translate(x, y); shadow(c, 24 - lift * .7, 8, .28);
  if (o.dir === 'l') c.scale(-1, 1);
  c.translate(0, -lift); c.rotate(o.mv ? Math.sin(ph * .8) * .045 : 0); c.scale(1 / Math.sqrt(sq), sq);
  spr(c, n, 98, tinted(n, o.fur));
  const w = o.wear || {}, P = WEAR_POS[v];
  for (const sl of ['neck', 'face', 'ear', 'head']) if (w[sl] && P[sl]) emo(c, IT[w[sl]].e, P[sl][0], P[sl][1], P[sl][2]);
  c.restore();
}
function drawBunnyVec(c, x, y, o) {
  const f = o.fur, dk = shade(f, -.24), lt = shade(f, .55), ph = o.ph || 0, mv = o.mv;
  const back = o.dir === 'u', side = o.dir === 'l' || o.dir === 'r';
  const bob = mv ? Math.abs(Math.sin(ph)) * 4 : Math.sin(ph * .4) * 1;
  c.save(); c.translate(x, y);
  ell(c, 0, 1, 17, 6, 'rgba(60,40,20,.18)');
  if (o.dir === 'l') c.scale(-1, 1);
  const st = mv ? Math.sin(ph) * 5 : 0;
  ell(c, -7 + (side ? st : 0), -3 - (!side && st > 0 ? st * .5 : 0), 7, 4.5, dk);
  ell(c, 7 - (side ? st : 0), -3 - (!side && st < 0 ? -st * .5 : 0), 7, 4.5, dk);
  c.translate(0, -bob);
  const sw = Math.sin(ph * .5) * .06 + (mv ? Math.sin(ph) * .08 : 0);
  for (const s of [-1, 1]) { c.save(); c.translate(side ? s * 4 - 4 : s * 8, -60); c.rotate(s * .2 + sw * s); ell(c, 0, -20, 8, 22, f, 0, dk); if (!back) ell(c, 0, -18, 4, 15, '#f6a9bd'); c.restore(); }
  ell(c, 0, -21, 15, 17, f, 0, dk);
  if (back) circ(c, 0, -13, 7, lt, dk); else ell(c, side ? 3 : 0, -18, 9, 11, lt);
  const as = mv ? Math.sin(ph) * 3 : 0;
  if (!side) { ell(c, -13, -22 + as, 4, 7, f, .3, dk); ell(c, 13, -22 - as, 4, 7, f, -.3, dk); } else ell(c, 2 + as, -22, 4, 7, f, 0, dk);
  circ(c, 0, -46, 20, f, dk);
  if (!back) {
    if (side) { eyes(c, 9, null, -48, 3.6, o.blink); ell(c, 7, -39, 4, 2.5, '#f8b6c6'); tri(c, [20, -45, 16, -43, 20, -41], '#e88aa2'); }
    else {
      eyes(c, -7, 7, -48, 3.6, o.blink); ell(c, -12, -40, 4.5, 2.8, '#f8b6c6'); ell(c, 12, -40, 4.5, 2.8, '#f8b6c6');
      tri(c, [-2.5, -43, 2.5, -43, 0, -40.5], '#e88aa2');
      c.strokeStyle = '#8a5a4a'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(0, -40.5); c.lineTo(0, -38.5); c.arc(-2.3, -38.5, 2.3, 0, Math.PI * .9); c.moveTo(0, -38.5); c.arc(2.3, -38.5, 2.3, Math.PI, Math.PI * .1, true); c.stroke();
    }
  }
  const w = o.wear || {};
  if (w.neck) emo(c, IT[w.neck].e, 0, -30, 20);
  if (w.face && !back) emo(c, IT[w.face].e, side ? 8 : 0, -47, side ? 18 : 25);
  if (w.ear) emo(c, IT[w.ear].e, side ? -8 : 12, -66, 18);
  if (w.head) emo(c, IT[w.head].e, 0, -71, 34);
  c.restore();
}

const DRAW = {
  fox(c, b) {
    const o = '#f08a3c', w = '#fff4e6', d = '#5a3a2a', od = shade(o, -.2);
    c.save(); c.translate(14, -14); c.rotate(.9 + Math.sin(T * 2) * .15); ell(c, 0, -13, 9, 18, o, 0, od); ell(c, 0, -27, 5, 6, w); c.restore();
    ell(c, -7, -3, 6, 4, d); ell(c, 7, -3, 6, 4, d);
    ell(c, 0, -20, 13, 16, o, 0, od); ell(c, 0, -17, 8, 10, w);
    tri(c, [-18, -54, -5, -60, -16, -76], o); tri(c, [18, -54, 5, -60, 16, -76], o);
    tri(c, [-15.5, -68, -12, -66, -16, -76], d); tri(c, [15.5, -68, 12, -66, 16, -76], d);
    circ(c, 0, -46, 19, o, od); ell(c, 0, -38, 11, 8, w); eyes(c, -7, 7, -49, 3.4, b); circ(c, 0, -41, 3, d);
    ell(c, -12, -42, 4, 2.5, '#ffb0a0'); ell(c, 12, -42, 4, 2.5, '#ffb0a0');
  },
  owl(c, b) {
    const o = '#a7774e', l = '#f1dcbf', dd = shade(o, -.25);
    ell(c, -6, -2, 5, 3, '#f0a830'); ell(c, 6, -2, 5, 3, '#f0a830');
    tri(c, [-19, -48, -8, -55, -21, -68], o); tri(c, [19, -48, 8, -55, 21, -68], o);
    ell(c, 0, -28, 21, 28, o, 0, dd); ell(c, 0, -21, 13, 16, l);
    for (const [x, y] of [[-5, -24], [5, -24], [0, -16], [-6, -12], [6, -12]]) { c.strokeStyle = shade(l, -.25); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 3, y - 2); c.lineTo(x, y); c.lineTo(x + 3, y - 2); c.stroke(); }
    const fl = Math.sin(T * 3) * .1; ell(c, -19, -26, 7, 15, dd, .2 + fl); ell(c, 19, -26, 7, 15, dd, -.2 - fl);
    circ(c, -9, -42, 8, '#fff'); circ(c, 9, -42, 8, '#fff'); eyes(c, -9, 9, -42, 3.8, b);
    c.strokeStyle = '#5a3a2a'; c.lineWidth = 2; c.beginPath(); c.arc(-9, -42, 8.5, 0, TAU); c.moveTo(17.5, -42); c.arc(9, -42, 8.5, 0, TAU); c.moveTo(-.5, -43); c.lineTo(.5, -43); c.stroke();
    tri(c, [-4, -33, 4, -33, 0, -26], '#f0a830');
  },
  frog(c, b) {
    const g = '#7ccf6b', dg = shade(g, -.25), l = '#e9f7c8';
    ell(c, -10, -3, 8, 4, dg); ell(c, 10, -3, 8, 4, dg);
    ell(c, 0, -18, 17, 15, g, 0, dg); ell(c, 0, -15, 11, 9, l);
    ell(c, 0, -38, 22, 15, g, 0, dg);
    circ(c, -11, -50, 8, g, dg); circ(c, 11, -50, 8, g, dg); circ(c, -11, -50, 5.5, '#fff'); circ(c, 11, -50, 5.5, '#fff'); eyes(c, -11, 11, -50, 3, b);
    c.strokeStyle = '#3a5a2a'; c.lineWidth = 2; c.beginPath(); c.arc(0, -40, 9, .3, Math.PI - .3); c.stroke();
    ell(c, -15, -36, 4, 2.5, '#ffb0c0'); ell(c, 15, -36, 4, 2.5, '#ffb0c0');
    emo(c, '🌼', 12, -54, 12);
  },
  sq(c, b) {
    const o = '#c8693a', l = '#fbe3c8', d = shade(o, -.25);
    c.save(); c.translate(-13, -20); c.rotate(-.25 + Math.sin(T * 2.5) * .08); ell(c, 0, -18, 12, 24, o, 0, d); ell(c, 3, -33, 8, 9, shade(o, .18)); c.restore();
    ell(c, -6, -3, 5, 3.5, d); ell(c, 6, -3, 5, 3.5, d);
    ell(c, 0, -19, 12, 14, o, 0, d); ell(c, 0, -16, 7, 9, l);
    tri(c, [-14, -52, -5, -58, -13, -72], o); tri(c, [14, -52, 5, -58, 13, -72], o);
    circ(c, 0, -44, 17, o, d); ell(c, 0, -38, 9, 7, l); eyes(c, -6, 6, -46, 3.3, b); circ(c, 0, -41, 2.5, '#5a3a2a');
    ell(c, -11, -40, 3.5, 2.2, '#ffb0a0'); ell(c, 11, -40, 3.5, 2.2, '#ffb0a0');
    ell(c, 0, -25, 4, 5, '#a0703a'); ell(c, 0, -29, 5, 2.5, '#6b4a2a');
  },
};
function mark(c, y) { const by = y + Math.sin(T * 4) * 3; circ(c, 0, by, 13, '#fff', '#f0c060'); c.fillStyle = '#f08a3c'; c.font = 'bold 20px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', 0, by + 1); }

function dTree(c, t) {
  const n = { round: 'tree', fruit: 'apple', cedar: 'cedar' }[t.k];
  if (IMG[n]) { const h = (t.k === 'cedar' ? 160 : 148) * t.s; shadow(c, 52 * t.s, 17 * t.s, .3); c.transform(1, 0, Math.sin(T * 1.1 + t.x * .013) * .018, 1, 0, 0); spr(c, n, h); return; }
  const s = Math.sin(T * 1.2 + t.x * .01) * 1.5;
  ell(c, 5, 2, 32, 11, 'rgba(40,70,20,.18)');
  rr(c, -7, -38, 14, 40, 5, '#a0714a');
  if (t.k === 'cedar') { for (let i = 0; i < 3; i++) { const yy = -30 - i * 24, ww = 38 - i * 9; tri(c, [-ww + s, yy, ww + s, yy, s, yy - 44], ['#3f9a5c', '#46a865', '#55b872'][i]); } }
  else {
    const g = t.k === 'fruit' ? '#5cae4f' : '#62b85a';
    circ(c, -22 + s, -60, 26, shade(g, -.12)); circ(c, 22 + s, -60, 26, shade(g, -.12)); circ(c, s, -80, 36, g); circ(c, -11 + s, -92, 15, shade(g, .2));
    if (t.k === 'fruit') for (const [a, b] of [[-18, -62], [14, -70], [2, -94], [24, -54], [-6, -60], [-26, -80]]) { circ(c, a + s, b, 5.5, '#e84a4a'); circ(c, a + s - 1.5, b - 2, 1.5, '#ffb0b0'); }
  }
}
function dRock(c, r) { if (IMG.rock) { shadow(c, 30 * r.s, 9 * r.s, .3); spr(c, 'rock', 34 * r.s); return; } c.scale(r.s, r.s); ell(c, 3, 2, 26, 9, 'rgba(40,60,20,.18)'); ell(c, 0, -10, 24, 16, '#a9a39a'); ell(c, -6, -16, 12, 7, '#c9c3b8'); }
function dHouse(c) {
  if (IMG.house) { shadow(c, 115, 26, .3); spr(c, 'house', 178); return; }
  ell(c, 0, 4, 92, 16, 'rgba(40,60,20,.2)');
  rr(c, -70, -92, 140, 94, 10, '#fff1d6', '#d9bf94');
  rr(c, 40, -150, 16, 40, 3, '#b5856a');
  c.beginPath(); c.moveTo(-90, -84); c.quadraticCurveTo(0, -170, 90, -84); c.closePath(); c.fillStyle = '#e8737f'; c.fill();
  rr(c, -94, -92, 188, 14, 7, '#d45b69');
  rr(c, -16, -54, 32, 56, [12, 12, 0, 0], '#a0714a'); circ(c, 9, -26, 2.5, '#f0c060');
  for (const x of [-58, 30]) { rr(c, x, -70, 28, 26, 6, '#bfe6ff', '#d9bf94'); c.strokeStyle = '#d9bf94'; c.beginPath(); c.moveTo(x + 14, -70); c.lineTo(x + 14, -44); c.stroke(); rr(c, x - 2, -42, 32, 8, 3, '#a0714a'); for (let i = 0; i < 4; i++) circ(c, x + 3 + i * 8, -44, 3.5, ['#ff8fb1', '#ffd84d', '#fff', '#ff6b6b'][i]); }
  rr(c, 92, -36, 6, 38, 2, '#8f5f36'); rr(c, 84, -50, 22, 16, 5, '#5aa0d8');
  emo(c, '🐰', 0, -112, 20);
}
function signText(c, t, x, y, col, sz) { c.fillStyle = col; c.font = `800 ${sz}px ui-rounded,"SF Pro Rounded",system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y); }
function dStall(c) {
  if (IMG.stall) { shadow(c, 88, 20, .3); spr(c, 'stall', 172); signText(c, 'SKLEP', 0, -140, '#8a4f2a', 15); return; }
  ell(c, 0, 4, 90, 14, 'rgba(40,60,20,.2)');
  rr(c, -76, -110, 8, 112, 3, '#a0714a'); rr(c, 68, -110, 8, 112, 3, '#a0714a');
  rr(c, -80, -44, 160, 46, 8, '#d4a06a', '#a0714a');
  for (let x = -72; x < 74; x += 18) rr(c, x, -40, 3, 40, 1, '#c08a55');
  emo(c, '🍎', -50, -54, 20); emo(c, '🍐', -22, -54, 20); emo(c, '🧃', 26, -54, 20); emo(c, '🍪', 52, -54, 20);
  for (let i = 0; i < 9; i++) { rr(c, -90 + i * 20, -132, 20, 26, 0, i % 2 ? '#fffaf0' : '#7ccf6b'); circ(c, -80 + i * 20, -106, 10, i % 2 ? '#fffaf0' : '#7ccf6b'); }
  rr(c, -92, -138, 184, 10, 5, '#5fae4f');
  rr(c, -44, -170, 88, 30, 12, '#fffaf0', '#c99a62');
  c.fillStyle = '#c8693a'; c.font = 'bold 18px ui-rounded,system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SKLEP', 0, -154);
}
function dBoard(c) {
  if (IMG.board) { shadow(c, 36, 9, .28); spr(c, 'board', 80); c.fillStyle = '#fff'; signText(c, 'ó  u', -1, -62, '#fff', 13); signText(c, 'ż  rz', -1, -46, '#f3f3e0', 13); return; }
  ell(c, 0, 3, 30, 7, 'rgba(40,60,20,.2)');
  rr(c, -20, -40, 5, 42, 2, '#8f5f36'); rr(c, 15, -40, 5, 42, 2, '#8f5f36');
  rr(c, -30, -78, 60, 44, 6, '#4f8a5b', '#a0714a');
  c.fillStyle = '#fff'; c.font = 'bold 14px ui-rounded,system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('ó  u', 0, -62); c.fillText('ż  rz', 0, -44);
}
function dFall(c) {
  if (!IMG.waterfall) return; spr(c, 'waterfall', 132);
  for (let i = 0; i < 6; i++) { const t = (T * .9 + i / 6) % 1; circ(c, -14 + i * 5 + Math.sin(i * 3) * 6, 2 - t * 10, 4 + t * 6, `rgba(255,255,255,${.75 * (1 - t)})`); }
  c.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 4; i++) { const y = -70 + ((T * 70 + i * 20) % 64); rr(c, -16 + i * 7, y, 3, 9, 1.5, 'rgba(255,255,255,.55)'); }
}
function dBoat(c) {
  if (IMG.boat) { const b = Math.sin(T * 1.8) * 3; ell(c, 0, -4, 56, 10, 'rgba(255,255,255,.35)'); c.translate(0, b); c.rotate(Math.sin(T * 1.3) * .025); spr(c, 'boat', 128); return; }
  const b = Math.sin(T * 1.8) * 3; c.translate(0, b);
  c.beginPath(); c.moveTo(-50, -20); c.quadraticCurveTo(0, 18, 50, -20); c.closePath(); c.fillStyle = '#c98a52'; c.fill();
  rr(c, -52, -24, 104, 8, 4, '#a0683a'); rr(c, -2, -92, 4, 70, 2, '#8f5f36');
  tri(c, [3, -90, 3, -32, 40, -36], '#fffaf0'); tri(c, [-3, -84, -3, -36, -30, -38], '#ffe08a'); emo(c, '⭐', 16, -52, 14);
}
function dGull(c, b) {
  if (IMG.gull) { shadow(c, 20, 6, .28); c.scale(1, 1 + Math.sin(T * 2.2) * .015); spr(c, 'gull', 78); return; }
  ell(c, 0, 1, 12, 4, 'rgba(40,60,20,.2)'); ell(c, -4, -2, 3, 2, '#f0a830'); ell(c, 4, -2, 3, 2, '#f0a830');
  ell(c, 0, -16, 13, 14, '#fff', 0, '#c9d6e0'); ell(c, -10, -17, 5, 11, '#c9d6e0', .3);
  circ(c, 0, -36, 11, '#fff', '#c9d6e0'); eyes(c, -4, 4, -38, 2.4, b); tri(c, [-3, -33, 3, -33, 0, -27], '#f0a830');
  rr(c, -10, -52, 20, 8, 3, '#2f4f7a'); rr(c, -13, -46, 26, 4, 2, '#2f4f7a'); emo(c, '⚓', 0, -49, 7);
}

// ====== stan gry ======
const B = { x: 1000, y: 830, tx: 1000, ty: 830, dir: 'd', ph: 0, mv: false, cb: null, blink: 0, stuck: 0 };
let VIG = null, camX = 1000, camY = 830, T = 0, ui = true, rip = null, dpr = 1, vw = 0, vh = 0, zoom = 1, tint = null;
const PARTS = [], BUTTER = [];
for (let i = 0; i < 7; i++) BUTTER.push({ x: 400 + Math.random() * 1200, y: 400 + Math.random() * 700, a: Math.random() * TAU, c: pick(['#ffd84d', '#ff8fb1', '#9fd8ff', '#fff']) });
const SPARK = Array.from({ length: 16 }, () => ({ i: Math.floor(Math.random() * (RIV.length - 2)), t: Math.random(), o: (Math.random() - .5) * 40 }));
const STATIC = [
  ...TREES.map(t => ({ x: t.x, y: t.y, d: c => dTree(c, t) })), ...ROCKS.map(r => ({ x: r.x, y: r.y, d: c => dRock(c, r) })),
  ...BUSH.map(b => ({ x: b.x, y: b.y, d: c => { if (IMG.bush) { shadow(c, 28 * b.s, 8 * b.s, .28); c.transform(1, 0, Math.sin(T * 1.5 + b.x) * .02, 1, 0, 0); spr(c, 'bush', 46 * b.s); } } })),
  ...CLUMP.map(f => ({ x: f.x, y: f.y - 30, d: c => { if (IMG.flowers) { c.translate(0, 30); c.transform(1, 0, Math.sin(T * 2 + f.x) * .04, 1, 0, 0); if (f.f) c.scale(-1, 1); spr(c, 'flowers', 30 * f.s); } } })),
  { x: 1432, y: 418, d: dFall }, { x: 620, y: 548, d: dHouse }, { x: 1300, y: 604, d: dStall }, { x: 862, y: 1032, d: dBoard }, { x: 1935, y: 585, d: dBoat }];
const GULL = { x: 1712, y: 540, blink: 0 };

// ====== dźwięk i mowa ======
let AC = null;
function tone(f, d = .12, type = 'sine', v = .15, delay = 0) {
  if (!S || !S.sound) return;
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); } catch (e) {}
}
const sfx = {
  tap: () => tone(660, .07, 'triangle', .06),
  ok: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .2, 'triangle', .12, i * .08)),
  bad: () => tone(200, .25, 'sine', .12),
  coin: () => { tone(988, .08, 'square', .04); tone(1319, .22, 'square', .04, .08); },
};
let plVoice = null;
function loadVoices() { const v = speechSynthesis.getVoices(); plVoice = v.find(x => /^pl/i.test(x.lang) && /zosia|ewa|female|kobieta/i.test(x.name)) || v.find(x => /^pl/i.test(x.lang)) || null; }
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function say(t) {
  if (!S || !S.sound || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t.replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu, '').replace('➜', ''));
  u.lang = 'pl-PL'; if (plVoice) u.voice = plVoice; u.rate = .95; u.pitch = 1.15; speechSynthesis.speak(u);
}

// ====== zadania edukacyjne ======
const monet = n => n === 1 ? 'monetę' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? 'monety' : 'monet';
const PRAISE = ['Brawo!', 'Super!', 'Świetnie!', 'Doskonale!', 'Ekstra!', 'Wspaniale!'];
function numOpts(a, mx = 100) { const s = new Set([a]); const d = [1, -1, 10, -10, 2, -2, 3, -3]; let k = 0; while (s.size < 3 && k++ < 60) { const v = a + pick(d); if (v >= 0 && v <= mx + 10) s.add(v); } return shuffle([...s]); }
const num = (v, gap) => `<div class="num${gap ? ' gap' : ''}">${gap ? '?' : v}</div>`;
const fillGap = a => () => { const g = $('#tvis .gap'); if (g) { g.textContent = a; g.classList.add('filled'); } };
const WORDS = {
  'ó': [['⛰️', 'g{ó}ra'], ['👑', 'kr{ó}l'], ['🥒', 'og{ó}rek'], ['🐰', 'kr{ó}lik'], ['🧂', 's{ó}l'], ['🌹', 'r{ó}ża'], ['🐢', 'ż{ó}łw'], ['✏️', 'oł{ó}wek'], ['🍯', 'mi{ó}d'], ['🐿️', 'wiewi{ó}rka'], ['🐝', 'pszcz{ó}łka']],
  'u': [['👂', '{u}cho'], ['👢', 'b{u}t'], ['👗', 's{u}kienka'], ['🦘', 'kang{u}r'], ['🌷', 't{u}lipan'], ['🦆', 'kacz{u}szka'], ['🐛', 'g{u}sienica'], ['🍲', 'z{u}pa'], ['🎶', 'm{u}zyka']],
  'ż': [['🐸', '{ż}aba'], ['🦒', '{ż}yrafa'], ['⛵', '{ż}aglówka'], ['🛏️', 'łó{ż}ko'], ['🥄', 'ły{ż}ka'], ['🗼', 'wie{ż}a'], ['🧑‍🚒', 'stra{ż}ak']],
  'rz': [['🏞️', '{rz}eka'], ['🌊', 'mo{rz}e'], ['🌳', 'd{rz}ewo'], ['🍄', 'g{rz}yb'], ['🌰', 'o{rz}ech'], ['⛈️', 'bu{rz}a'], ['🚪', 'd{rz}wi'], ['🧑‍🍳', 'kucha{rz}']],
  'h': [['🍵', '{h}erbata'], ['🛴', '{h}ulajnoga'], ['🚁', '{h}elikopter'], ['🍔', '{h}amburger'], ['🦛', '{h}ipopotam'], ['🏨', '{h}otel']],
  'ch': [['🍞', '{ch}leb'], ['☁️', '{ch}mura'], ['🐹', '{ch}omik'], ['🥕', 'mar{ch}ewka'], ['🪰', 'mu{ch}a'], ['👦', '{ch}łopiec']],
};
const PAIR = { 'ó': 'u', 'u': 'ó', 'ż': 'rz', 'rz': 'ż', 'h': 'ch', 'ch': 'h' };
const CATS = { ou: ['ó', 'u'], zrz: ['ż', 'rz'], hch: ['h', 'ch'] };
const FRUIT = [['🍎', 'jabłek'], ['🍓', 'truskawek'], ['🐚', 'muszelek'], ['🌰', 'żołędzi'], ['🍄', 'grzybków'], ['🌸', 'kwiatków']];
const GOODS = [['🍐', 'gruszka'], ['🧃', 'sok'], ['🍪', 'ciastko'], ['🎈', 'balonik'], ['🍭', 'lizak'], ['🧁', 'babeczka']];
const MAX = [20, 50, 100];
let usedWords = [];
const GEN = {
  fox(lv) {
    const [e, nm] = pick(FRUIT), n = ri([3, 10, 20][lv], MAX[lv]);
    let h = ''; for (let i = 0; i < n; i += 10) h += '<div class="basket">' + `<span>${e}</span>`.repeat(Math.min(10, n - i)) + '</div>';
    return { q: `Ile jest ${nm}?`, html: h, hint: 'W pełnym koszyczku jest 10. Dotknij, żeby zaznaczyć policzone.', opts: numOpts(n), ans: n, tap: true };
  },
  frog(lv) {
    const mx = MAX[lv], k = ri(0, 3);
    if (k === 0) { const a = ri(0, mx - 1); return { q: `Jaka liczba jest po ${a}?`, html: num(a) + '<span class="arrow">➜</span>' + num(0, 1), opts: numOpts(a + 1), ans: a + 1, done: fillGap(a + 1) }; }
    if (k === 1) { const a = ri(1, mx); return { q: `Jaka liczba jest przed ${a}?`, html: num(0, 1) + '<span class="arrow">➜</span>' + num(a), opts: numOpts(a - 1), ans: a - 1, done: fillGap(a - 1) }; }
    if (k === 2) { const a = ri(0, mx); let b = ri(0, mx); while (b === a) b = ri(0, mx); return { q: 'Która liczba jest większa?', html: '<div class="big-emoji">🐸⚖️</div>', opts: [a, b], ans: Math.max(a, b) }; }
    const s = pick([1, 2, 5, 10].slice(0, lv + 2)), a = ri(0, Math.max(0, mx - 3 * s));
    return { q: 'Jakiej liczby brakuje?', html: num(a) + num(a + s) + num(0, 1) + num(a + 3 * s), opts: numOpts(a + 2 * s), ans: a + 2 * s, done: fillGap(a + 2 * s) };
  },
  sq(lv) {
    const mx = MAX[lv], g = shuffle([...GOODS]);
    if (Math.random() < .5) {
      const a = ri(1, mx - 1), b = ri(1, Math.max(1, mx - a));
      return { q: `${g[0][1][0].toUpperCase() + g[0][1].slice(1)} kosztuje ${a}, a ${g[1][1]} ${b}. Ile razem?`, html: `<div class="price">${g[0][0]}<b>${a} 🪙</b></div><span class="arrow">+</span><div class="price">${g[1][0]}<b>${b} 🪙</b></div>`, opts: numOpts(a + b), ans: a + b };
    }
    const a = ri(3, mx), b = ri(1, a - 1);
    return { q: `Masz ${a} ${monet(a)}. ${g[0][1][0].toUpperCase() + g[0][1].slice(1)} kosztuje ${b}. Ile zostanie?`, html: `<div class="price">👛<b>${a} 🪙</b></div><span class="arrow">−</span><div class="price">${g[0][0]}<b>${b} 🪙</b></div>`, opts: numOpts(a - b), ans: a - b };
  },
  owl(lv, cat) {
    const letters = cat === 'all' ? Object.keys(PAIR) : CATS[cat];
    let e, w, tries = 0; do { [e, w] = pick(WORDS[pick(letters)]); } while (usedWords.includes(w) && tries++ < 20);
    usedWords.push(w); if (usedWords.length > 12) usedWords.shift();
    const [, pre, g, post] = w.match(/^(.*)\{(.+)\}(.*)$/), full = pre + g + post;
    return { q: `Jak napiszesz: ${full}?`, html: `<div class="big-emoji">${e}</div><div class="word">${pre}<span class="gap">?</span>${post}</div>`, opts: shuffle([g, PAIR[g]]), ans: g, done: fillGap(g), okSay: full };
  },
};

// ====== UI: dialogi ======
let DQ = null, typing = null;
function talk(who, lines, choices) {
  ui = true; DQ = { who, lines: lines.map(l => l.replace(/\{n\}/g, S.name)), choices };
  $('#dname').textContent = who.name;
  $('#dialog').classList.remove('hidden'); nextLine();
}
function nextLine() {
  const l = DQ.lines.shift(), el = $('#dtext'); let i = 0; el.textContent = ''; $('#dchoices').innerHTML = ''; $('#dnext').style.visibility = 'hidden';
  say(l); clearInterval(typing);
  typing = setInterval(() => { i += 2; el.textContent = l.slice(0, i); if (i >= l.length) endType(); }, 30);
  DQ.cur = l;
}
function endType() {
  clearInterval(typing); typing = null; $('#dtext').textContent = DQ.cur;
  if (!DQ.lines.length && DQ.choices) {
    for (const [lab, cls, fn] of DQ.choices) { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = lab; b.onclick = e => { e.stopPropagation(); sfx.tap(); fn(); }; $('#dchoices').appendChild(b); }
  } else $('#dnext').style.visibility = 'visible';
}
function closeDialog() { clearInterval(typing); $('#dialog').classList.add('hidden'); DQ = null; ui = false; }
$('#dialog').onclick = () => { if (!DQ) return; if (typing) return endType(); if (DQ.lines.length) return nextLine(); if (!DQ.choices) closeDialog(); };
const later = ['Może później', 'w', closeDialog];
function openVil(id) {
  const v = VIL[id];
  if (id === 'fox') talk(v, ['Cześć, {n}! Zebrałam mnóstwo owoców, ale ciągle mylę się w liczeniu.', 'Pomożesz mi policzyć?'], [['Pomogę! ✨', 'g', () => startTask('fox')], later]);
  if (id === 'frog') talk(v, ['Kum kum! Uwielbiam zagadki z liczbami.', 'Zagramy?'], [['Zagrajmy! 🐸', 'g', () => startTask('frog')], later]);
  if (id === 'owl') talk(v, ['Hu hu! Witaj w mojej szkółce, {n}.', 'Ćwiczymy trudne litery. Co wybierasz?'],
    [['ó / u', 'b', () => startTask('owl', 'ou')], ['ż / rz', 'p', () => startTask('owl', 'zrz')], ['h / ch', 'g', () => startTask('owl', 'hch')], ['Wszystko', '', () => startTask('owl', 'all')], later]);
  if (id === 'sq') talk(v, ['Dzień dobry, {n}! Witaj w moim sklepiku.', 'Możesz coś kupić albo pomóc mi liczyć monety.'],
    [['Zadanie 🧮', 'g', () => startTask('sq')], ['Sklep 🛍️', 'p', () => { closeDialog(); openShop(true); }], ['Pa pa!', 'w', closeDialog]]);
}

// ====== UI: zadania ======
let TK = null;
function startTask(id, cat) {
  closeDialog(); ui = true; const v = VIL[id];
  TK = { id, v, lv: S.lv[id] || 0, cat, i: 0, ok: 0, coins: 0, lock: false };
  $('#tname').textContent = v.name; $('#task').classList.remove('hidden'); nextQ();
}
function dots() { $('#tdots').innerHTML = Array.from({ length: 5 }, (_, i) => `<span class="${i < TK.i ? 'ok' : ''}"></span>`).join(''); }
function nextQ() {
  const t = TK.t = GEN[TK.id](TK.lv, TK.cat); TK.tries = 0; dots();
  $('#tq').innerHTML = ''; $('#tq').append(t.q + ' '); const rp = document.createElement('button'); rp.className = 'rep'; rp.textContent = '🔈'; rp.onclick = () => say(t.q); $('#tq').append(rp);
  $('#tvis').innerHTML = t.html; $('#thint').textContent = t.hint || ''; $('#tfb').textContent = '';
  const o = $('#topts'); o.innerHTML = '';
  t.opts.forEach((a, i) => { const b = document.createElement('button'); b.className = 'btn ' + ['b', 'p', 'g'][i % 3]; b.textContent = a; b.onclick = () => answer(b, a); o.appendChild(b); });
  if (t.tap) $('#tvis').querySelectorAll('span').forEach(s => s.onclick = () => { s.classList.toggle('done'); sfx.tap(); });
  say(t.q);
}
function answer(b, a) {
  if (TK.lock) return;
  if (String(a) === String(TK.t.ans)) {
    TK.lock = true; sfx.ok(); b.classList.add('right'); if (!TK.tries) TK.ok++;
    const g = TK.tries ? 1 : 2; TK.coins += g; addCoins(g); if (TK.t.done) TK.t.done();
    const p = pick(PRAISE); $('#tfb').textContent = p + ' 🎉'; say(TK.t.okSay ? TK.t.okSay + '. ' + p : p);
    TK.i++; dots(); setTimeout(() => { TK.lock = false; TK.i < 5 ? nextQ() : finish(); }, 1500);
  } else {
    TK.tries++; sfx.bad(); b.disabled = true; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
    $('#tfb').textContent = 'Spróbuj jeszcze raz 💪'; say('Spróbuj jeszcze raz');
  }
}
function finish() {
  const good = TK.ok >= 4, bonus = good ? 5 : 2; addCoins(bonus); TK.coins += bonus;
  S.rounds[TK.id] = (S.rounds[TK.id] || 0) + (good ? 1 : 0);
  const nl = Math.min(2, Math.floor(S.rounds[TK.id] / 2)), up = nl > TK.lv; S.lv[TK.id] = nl; if (good) S.stars++; save(); hud();
  $('#tq').textContent = good ? 'Wspaniale!' : 'Dobra robota!'; $('#thint').textContent = ''; $('#tfb').textContent = '';
  $('#tvis').innerHTML = `<div class="big-emoji">${good ? '⭐' : '🌱'}</div><div class="won">+${TK.coins} 🪙</div>${up ? '<div class="won">Poziom w górę! 🚀</div>' : ''}`;
  const v = TK.v, o = $('#topts'); o.innerHTML = ''; const b = document.createElement('button'); b.className = 'btn g'; b.textContent = 'Dziękuję! 💖';
  b.onclick = () => { closeTask(); burst('💖'); talk(v, ['Dziękuję, {n}! Wróć do mnie jeszcze!']); }; o.appendChild(b);
  say((good ? 'Wspaniale! Zdobyłaś gwiazdkę i ' : 'Dobra robota! Zdobyłaś ') + `${TK.coins} ${monet(TK.coins)}.` + (up ? ' Poziom w górę!' : ''));
}
function closeTask() { $('#task').classList.add('hidden'); ui = false; TK = null; }
$('#tx').onclick = () => { sfx.tap(); closeTask(); };

// ====== UI: sklep / szafa ======
let shopMode = false;
function openShop(isShop) {
  ui = true; shopMode = isShop; $('#shname').textContent = isShop ? 'Sklep Pestki' : 'Twoja szafa'; $('#shop').classList.remove('hidden'); renderShop();
  if (isShop) say('Co chcesz kupić?');
}
function renderShop() {
  const g = $('#shgrid'); g.innerHTML = '';
  for (const it of ITEMS) {
    const own = S.owned.includes(it.id), on = S.wear[it.s] === it.id;
    if (!shopMode && !own) continue;
    const b = document.createElement('button');
    b.className = 'item' + (on ? ' on' : '') + (own ? ' own' : '') + (!own && S.coins < it.p ? ' no' : '');
    b.innerHTML = `<span class="ie">${it.e}</span>${it.n}<b>${own ? (on ? 'Zdejmij' : 'Załóż') : it.p + ' 🪙'}</b>`;
    b.onclick = () => {
      if (!own) { if (S.coins < it.p) { sfx.bad(); say(`Brakuje ci ${it.p - S.coins} ${monet(it.p - S.coins)}.`); return; } S.coins -= it.p; S.owned.push(it.id); S.wear[it.s] = it.id; sfx.coin(); burst('✨'); say(`Kupiłaś: ${it.n}!`); }
      else { S.wear[it.s] = on ? null : it.id; sfx.tap(); }
      save(); hud(); renderShop();
    };
    g.appendChild(b);
  }
}
$('#shx').onclick = () => { sfx.tap(); $('#shop').classList.add('hidden'); ui = false; };
$('#bWear').onclick = () => { if (ui) return; sfx.tap(); openShop(false); };
$('#bSnd').onclick = () => { S.sound = !S.sound; if (!S.sound) speechSynthesis.cancel(); save(); hud(); sfx.tap(); };
function hud() { $('#coins').textContent = '🪙 ' + S.coins; $('#stars').textContent = '⭐ ' + S.stars; $('#bSnd').textContent = S.sound ? '🔊' : '🔇'; }
function addCoins(n) { S.coins += n; save(); hud(); sfx.coin(); const p = $('#coins'); p.classList.add('pop'); setTimeout(() => p.classList.remove('pop'), 180); }
function burst(e) { for (let i = 0; i < 12; i++) PARTS.push({ x: B.x, y: B.y - 50, vx: (Math.random() - .5) * 160, vy: -80 - Math.random() * 120, l: 1.2, e }); }

// ====== ekran startowy ======
let pickFur = (S && S.fur) || FURS[0];
FURS.forEach(f => { const b = document.createElement('button'); b.style.background = f; b.onclick = () => { pickFur = f; sfx.tap(); document.querySelectorAll('#furs button').forEach(x => x.classList.toggle('on', x === b)); }; if (f === pickFur) b.classList.add('on'); $('#furs').appendChild(b); });
if (S) { $('#nm').value = S.name; $('#sub').textContent = `Witaj ponownie, ${S.name}!`; $('#go').textContent = 'Graj dalej! 🌸'; }
$('#go').onclick = () => {
  const name = ($('#nm').value.trim() || 'Puszek').slice(0, 12);
  if (!S) S = { name, fur: pickFur, wear: { ear: 'bow' }, owned: ['bow'], coins: 10, stars: 0, lv: {}, rounds: {}, sound: true, intro: false };
  S.name = name; S.fur = pickFur; save(); hud();
  $('#start').classList.add('hidden'); ui = false; sfx.ok();
  if (!S.intro) { S.intro = true; save(); talk(VIL.owl, ['Witaj na Wyspie Królika, {n}!', 'Dotknij ekranu, a twój króliczek tam pójdzie.', 'Zwierzątka z wykrzyknikiem potrzebują twojej pomocy. Za każde zadanie dostaniesz monety!', 'W sklepie Wiewiórki Pestki kupisz za nie ubranka. Powodzenia!']); }
};
$('#nm').addEventListener('keydown', e => { if (e.key === 'Enter') $('#nm').blur(); });

// ====== sterowanie ======
const SPOTS = [
  ...Object.keys(VIL).map(id => ({ x: VIL[id].x, y: VIL[id].y - 30, r: 50, vil: id })),
  { x: 1300, y: 560, r: 80, vil: 'sq' },
  { x: 620, y: 490, r: 90, go: [620, 585], fn: () => talk({ name: S.name, col: '#e8737f' }, ['To twój domek! Już niedługo będzie można go urządzić.']) },
  { x: 1935, y: 550, r: 70, go: [1860, 528], fn: openBoat }, { x: 1712, y: 512, r: 45, go: [1760, 528], fn: openBoat },
];
function openBoat() { talk({ name: 'Kapitan Mewa', col: '#5aa0d8' }, ['Ahoj, {n}! Ta łódka zabierze cię kiedyś na nowe wyspy.', 'Zbieraj gwiazdki – już wkrótce wypłyniemy!']); }
function toWorld(e) { return [(e.clientX - vw / 2) / zoom + camX, (e.clientY - vh / 2) / zoom + camY]; }
cv.addEventListener('pointerdown', e => {
  if (ui) return; const [x, y] = toWorld(e); sfx.tap();
  for (const s of SPOTS) {
    if (Math.hypot(x - s.x, y - s.y) > s.r) continue;
    if (s.vil) {
      const v = VIL[s.vil], cands = B.x < v.x ? [[v.x - 52, v.y + 4], [v.x + 52, v.y + 4], [v.x, v.y + 46]] : [[v.x + 52, v.y + 4], [v.x - 52, v.y + 4], [v.x, v.y + 46]];
      const tgt = cands.find(p => walkable(p[0], p[1])) || cands[2];
      return moveTo(tgt[0], tgt[1], () => { B.dir = Math.abs(B.y - v.y) > 30 ? 'u' : (B.x < v.x ? 'r' : 'l'); openVil(s.vil); });
    }
    return moveTo(s.go[0], s.go[1], s.fn);
  }
  moveTo(x, y, null); rip = { x, y, t: 0 };
});
function moveTo(x, y, cb) {
  B.path = findPath(B.x, B.y, x, y); B.cb = cb; B.stuck = 0;
  if (!B.path) { B.mv = false; if (cb && Math.hypot(B.x - x, B.y - y) < 110) arrive(); return; }
  B.mv = true; [B.tx, B.ty] = B.path.shift();
}
// ====== szukanie drogi (A* na siatce) ======
const GC = 20, GW = W / GC, GH = H / GC; let GRID = null;
function buildGrid() { GRID = new Uint8Array(GW * GH); for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) GRID[j * GW + i] = walkable(i * GC + 10, j * GC + 10) ? 1 : 0; }
function los(ax, ay, bx, by) { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 8); for (let k = 1; k <= n; k++) if (!walkable(ax + (bx - ax) * k / n, ay + (by - ay) * k / n)) return false; return true; }
function findPath(sx, sy, tx, ty) {
  if (los(sx, sy, tx, ty)) return [[tx, ty]];
  if (!GRID) buildGrid();
  const ci = (x, y) => Math.max(0, Math.min(GH - 1, Math.floor(y / GC))) * GW + Math.max(0, Math.min(GW - 1, Math.floor(x / GC)));
  let goal = ci(tx, ty);
  if (!GRID[goal]) {
    let best = -1, bd = 1e9; const gx = goal % GW, gy = goal / GW | 0;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = gx + dx, y = gy + dy; if (x < 0 || y < 0 || x >= GW || y >= GH) continue; const k = y * GW + x; if (GRID[k] && dx * dx + dy * dy < bd) { bd = dx * dx + dy * dy; best = k; } }
    if (best < 0) return null; goal = best; tx = goal % GW * GC + 10; ty = (goal / GW | 0) * GC + 10;
  }
  const start = ci(sx, sy), N = GW * GH, g = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const gx = goal % GW, gy = goal / GW | 0, h = k => Math.hypot(k % GW - gx, (k / GW | 0) - gy), heap = [];
  const push = (k, f) => { heap.push([f, k]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top[1]; };
  g[start] = 0; push(start, h(start));
  while (heap.length) {
    const k = pop(); if (k === goal) break; if (closed[k]) continue; closed[k] = 1; const x = k % GW, y = k / GW | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const n = ny * GW + nx; if (!GRID[n] || closed[n] || (dx && dy && (!GRID[y * GW + nx] || !GRID[ny * GW + x]))) continue;
      const ng = g[k] + (dx && dy ? 1.414 : 1); if (ng < g[n]) { g[n] = ng; from[n] = k; push(n, ng + h(n)); }
    }
  }
  if (from[goal] < 0 && goal !== start) return null;
  const pts = [[tx, ty]]; for (let k = from[goal]; k >= 0 && k !== start; k = from[k]) pts.unshift([k % GW * GC + 10, (k / GW | 0) * GC + 10]);
  const out = []; let cx = sx, cy = sy, i = 0;
  while (i < pts.length) { let j = pts.length - 1; while (j > i && !los(cx, cy, pts[j][0], pts[j][1])) j--; out.push(pts[j]); [cx, cy] = pts[j]; i = j + 1; }
  return out;
}

// ====== pętla gry ======
function update(dt) {
  if (B.mv) {
    const dx = B.tx - B.x, dy = B.ty - B.y, d = Math.hypot(dx, dy), sp = 175 * dt;
    if (d < sp + 1) { if (walkable(B.tx, B.ty)) { B.x = B.tx; B.y = B.ty; } if (B.path && B.path.length) [B.tx, B.ty] = B.path.shift(); else arrive(); }
    else {
      const nx = B.x + dx / d * sp, ny = B.y + dy / d * sp, ox = B.x, oy = B.y;
      if (walkable(nx, ny)) { B.x = nx; B.y = ny; }
      else if (walkable(nx, B.y)) B.x += Math.sign(dx) * sp;
      else if (walkable(B.x, ny)) B.y += Math.sign(dy) * sp;
      B.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u');
      if (Math.hypot(B.x - ox, B.y - oy) < sp * .3) { B.stuck += dt; if (B.stuck > .25) { const rest = B.path && B.path.length ? B.path[B.path.length - 1] : [B.tx, B.ty]; if (B.cb && Math.hypot(B.x - rest[0], B.y - rest[1]) < 110) arrive(); else { B.mv = false; B.cb = null; } } } else B.stuck = 0;
    }
    B.ph += dt * 12;
  } else B.ph += dt * 4;
  for (const o of [B, GULL, ...Object.values(VIL)]) { o.blink -= dt; if (o.blink < -3 - Math.random() * 3) o.blink = .14; }
  for (const b of BUTTER) { b.a += (Math.random() - .5) * dt * 4; b.x += Math.cos(b.a) * 32 * dt; b.y += Math.sin(b.a) * 32 * dt; if (idist(b.x, b.y) > .85) b.a += Math.PI * dt * 3; }
  for (let i = PARTS.length - 1; i >= 0; i--) { const p = PARTS[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 200 * dt; p.l -= dt; if (p.l <= 0) PARTS.splice(i, 1); }
  const k = Math.min(1, dt * 5); camX += (B.x - camX) * k; camY += (B.y - 30 - camY) * k;
  const hw = vw / zoom / 2, hh = vh / zoom / 2;
  camX = hw * 2 > W ? W / 2 : Math.max(hw, Math.min(W - hw, camX)); camY = hh * 2 > H ? H / 2 : Math.max(hh, Math.min(H - hh, camY));
  if (rip) { rip.t += dt; if (rip.t > .6) rip = null; }
}
function arrive() { B.mv = false; const cb = B.cb; B.cb = null; if (cb) cb(); }

function render() {
  const c = ctx, vwW = vw / zoom, vhW = vh / zoom, x0 = camX - vwW / 2, y0 = camY - vhW / 2;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#4bb3cf'; c.fillRect(0, 0, vw, vh);
  c.setTransform(dpr * zoom, 0, 0, dpr * zoom, -x0 * dpr * zoom, -y0 * dpr * zoom);
  const sx = Math.max(0, x0), sy = Math.max(0, y0), ex = Math.min(W, x0 + vwW), ey = Math.min(H, y0 + vhW);
  if (G && ex > sx && ey > sy) c.drawImage(G, sx * GS, sy * GS, (ex - sx) * GS, (ey - sy) * GS, sx, sy, ex - sx, ey - sy);
  // fale
  c.save(); c.setLineDash([26, 18]); c.lineDashOffset = -T * 12; c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.55)'; islandPath(c, 1.012 + Math.sin(T * 1.5) * .004, 0, T); c.stroke(); c.restore();
  // iskierki na rzece
  for (const s of SPARK) { s.t += .004; if (s.t > 1) { s.t = 0; s.i = Math.floor(Math.random() * (RIV.length - 2)); } const a = RIV[s.i], b = RIV[s.i + 1]; ell(c, a[0] + (b[0] - a[0]) * s.t + s.o * .5, a[1] + (b[1] - a[1]) * s.t, 6, 2, `rgba(255,255,255,${.4 + .4 * Math.sin(T * 4 + s.o)})`); }
  if (IMG.pier) { c.save(); c.translate(1818, 590); ell(c, 0, -14, 80, 14, 'rgba(30,60,70,.22)'); spr(c, 'pier', 124); c.restore(); }
  const inView = (x, y, m = 140) => x > x0 - m && x < x0 + vwW + m && y > y0 - m && y < y0 + vhW + m * 1.5;
  // kwiaty
  for (const f of FLOW) { if (!inView(f.x, f.y, 20)) continue; const s = Math.sin(T * 2 + f.p) * 1.5; c.strokeStyle = '#5fae4f'; c.lineWidth = 2; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x + s, f.y - 8); c.stroke(); for (let k = 0; k < 5; k++) circ(c, f.x + s + Math.cos(k * 1.26) * 3.6, f.y - 8 + Math.sin(k * 1.26) * 3.6, 3, f.c); circ(c, f.x + s, f.y - 8, 2.2, '#f0a830'); }
  // obiekty posortowane po y
  const L = STATIC.filter(o => inView(o.x, o.y));
  for (const id in VIL) { const v = VIL[id]; L.push({ x: v.x, y: v.y, d: cc => { if (IMG[id]) { shadow(cc, 26, 8, .28); cc.save(); cc.scale(1, 1 + Math.sin(T * 2 + v.x) * .018); spr(cc, id, 86); cc.restore(); mark(cc, -104); } else { DRAW[id](cc, v.blink > 0); mark(cc, -96); } } }); }
  L.push({ x: GULL.x, y: GULL.y, d: cc => dGull(cc, GULL.blink > 0) });
  if (S) L.push({ x: B.x, y: B.y, d: cc => drawBunny(cc, 0, 0, { fur: S.fur, dir: B.dir, ph: B.ph, mv: B.mv, wear: S.wear, blink: B.blink > 0 }) });
  L.sort((a, b) => a.y - b.y);
  for (const o of L) { c.save(); c.translate(o.x, o.y); o.d(c); c.restore(); }
  if (rip) { c.strokeStyle = `rgba(255,255,255,${1 - rip.t / .6})`; c.lineWidth = 3; ell(c, rip.x, rip.y, 8 + rip.t * 30, (8 + rip.t * 30) * .5, null); c.stroke(); }
  for (const b of BUTTER) { const fl = Math.abs(Math.sin(T * 14 + b.x)) * .8 + .2; c.save(); c.translate(b.x, b.y - 40 + Math.sin(T * 3 + b.y) * 6); ell(c, -4, 0, 5 * fl, 4, b.c); ell(c, 4, 0, 5 * fl, 4, b.c); ell(c, 0, 0, 1.2, 3.5, '#5a3a2a'); c.restore(); }
  for (const p of PARTS) { c.globalAlpha = Math.max(0, Math.min(1, p.l)); emo(c, p.e, p.x, p.y, 20); } c.globalAlpha = 1;
  // pora dnia
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (tint) { c.fillStyle = tint; c.fillRect(0, 0, vw, vh); }
  if (VIG) { c.fillStyle = VIG; c.fillRect(0, 0, vw, vh); }
  // podglądy
  if (!$('#start').classList.contains('hidden')) preview($('#pv'), pickFur, S ? S.wear : { ear: 'bow' });
  if (!$('#shop').classList.contains('hidden')) preview($('#shpv'), S.fur, S.wear);
}
function preview(el, fur, wear) { const p = el.getContext('2d'); p.setTransform(1, 0, 0, 1, 0, 0); p.clearRect(0, 0, el.width, el.height); p.setTransform(2, 0, 0, 2, 0, 0); drawBunny(p, 60, 112, { fur, dir: 'd', ph: T * 4, mv: false, wear, blink: B.blink > 0 }); }
function updTint() { const h = new Date().getHours(); tint = h >= 20 || h < 6 ? 'rgba(30,40,110,.28)' : h >= 17 ? 'rgba(255,140,60,.10)' : h < 8 ? 'rgba(255,200,150,.10)' : null; }
updTint(); setInterval(updTint, 60000);

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2); vw = innerWidth; vh = innerHeight;
  cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
  zoom = Math.max(.55, Math.min(1.5, Math.min(vw, vh) / 680));
  VIG = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * .35, vw / 2, vh / 2, Math.hypot(vw, vh) * .6); VIG.addColorStop(0, 'rgba(30,60,80,0)'); VIG.addColorStop(1, 'rgba(30,60,80,.22)');
  const gs = Math.min(1.7, dpr * zoom); if (!G || Math.abs(gs - GS) > .15) buildGround(gs);
}
let rzT; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(resize, 150); });
resize();
let last = 0;
function frame(ts) { const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; T += dt; update(dt); render(); requestAnimationFrame(frame); }
requestAnimationFrame(frame);
if (S) hud();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
