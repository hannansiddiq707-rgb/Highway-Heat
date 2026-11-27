/* Highway Heat: Endless Police Escape - game engine. Procedural Canvas 2D, zero external assets. */
(function () {
'use strict';
var YT = window.HHYT, AU = window.HHAudio;
var $ = function (id) { return document.getElementById(id); };
var cv = $('c'), cx = cv.getContext('2d');
var gcv = $('gc'), gx = gcv.getContext('2d');
var W = 1, H = 1, S = 1, VH = 760, DPR = 1, PY = 560;
var RH = 160, TXM = 134, LANES = [-120, -40, 40, 120], TAU = Math.PI * 2;

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function rnd(a, b) { return a + Math.random() * (b - a); }
function pick(a) { return a[(Math.random() * a.length) | 0]; }
function lerp(a, b, t) { return a + (b - a) * t; }
function hash(n) { n = n | 0; n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967295; }
function starStr(n) { var s = '', i; for (i = 0; i < 5; i++) s += i < n ? '★' : '☆'; return s; }

var shadeCache = {};
function shade(hex, amt) {
  var k = hex + amt; if (shadeCache[k]) return shadeCache[k];
  var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  var f = function (c) { return Math.round(clamp(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt, 0, 255)); };
  return (shadeCache[k] = 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')');
}
function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

/* ---------- data ---------- */
var CARS = [
  { n: 'Street Coupe', p: 0, hand: 8, top: 1.0, mag: 55, kind: 'car', w: 38, l: 74, body: '#e63946', roof: '#ff8a93' },
  { n: 'Muscle V8', p: 700, hand: 7, top: 1.04, mag: 62, kind: 'car', w: 40, l: 80, body: '#ff8a1f', roof: '#ffc27a', stripe: '#111', scoop: 1 },
  { n: 'Drift Tuner', p: 1800, hand: 11, top: 1.02, mag: 68, kind: 'car', w: 37, l: 72, body: '#7c3aed', roof: '#b794ff', stripe: '#00e5ff', spoiler: 1, glow: '#00e5ff' },
  { n: 'Armored Van', p: 3200, hand: 6, top: 0.96, mag: 92, kind: 'van', w: 44, l: 88, body: '#5b6b57', roof: '#7d8f78' },
  { n: 'Midnight Supercar', p: 6000, hand: 10, top: 1.1, mag: 72, kind: 'car', w: 40, l: 78, body: '#101a3a', roof: '#25377a', stripe: '#00e5ff', spoiler: 1, glow: '#3b82f6' },
  { n: 'Golden Interceptor', p: 10000, hand: 12, top: 1.14, mag: 105, kind: 'car', w: 40, l: 80, body: '#f5c518', roof: '#ffe680', stripe: '#ffffff', spoiler: 1, scoop: 1, glow: '#ffd23f' }
];
var CIV = [['#2f80ff', '#a5ccff'], ['#1fd66b', '#a5f0c4'], ['#b04dff', '#e0bbff'], ['#ffffff', '#f4f6ff'], ['#ff4d6d', '#ffb3c1'], ['#ff9f1c', '#ffd89a'], ['#12d6c0', '#9bf5ea'], ['#ffd60a', '#fff0a0']];
var MPOOL = [
  { id: 'nm5', txt: 'Get 5 Near Misses in 1 Run', m: 'nm', n: 5, r: 150 },
  { id: 'smash3', txt: 'Smash 3 Roadblocks', m: 'smash', n: 3, r: 200 },
  { id: 'heat3', txt: 'Reach 3-Star Heat', m: 'stars', n: 3, r: 150 },
  { id: 'cash8', txt: 'Grab 8 Cash Stacks in 1 Run', m: 'cashc', n: 8, r: 120 },
  { id: 'nm15', txt: 'Get 15 Near Misses in 1 Run', m: 'nm', n: 15, r: 300 },
  { id: 'fever', txt: 'Trigger Fever Mode', m: 'fever', n: 1, r: 200 },
  { id: 't60', txt: 'Survive 60 Seconds', m: 'time', n: 60, r: 150 }
];
function P3(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255, 0]; }
var PAL = [
  { side: P3('#c3ccd8'), road: P3('#454b57'), edge: P3('#ffd23f'), line: P3('#ffffff'), curbA: P3('#ff4d5e'), curbB: P3('#ffffff'), walk: P3('#e9eef5'), tint: [255, 220, 150, 0.06] },
  { side: P3('#17b4e8'), road: P3('#59606e'), edge: P3('#ffffff'), line: P3('#fff3c4'), curbA: P3('#ffffff'), curbB: P3('#ffb347'), walk: P3('#f6e2b0'), tint: [255, 110, 40, 0.16] },
  { side: P3('#150a35'), road: P3('#1c1838'), edge: P3('#00e5ff'), line: P3('#ff3ea5'), curbA: P3('#00e5ff'), curbB: P3('#ff3ea5'), walk: P3('#2b1a5c'), tint: [30, 0, 90, 0.22] }
];
var ZL = 16000, ZB = 3000;
function zoneAt(d, o) {
  var z = Math.floor(d / ZL), f = d - z * ZL; o.i = z % 3;
  if (f > ZL - ZB) { o.t = (f - (ZL - ZB)) / ZB; o.j = (o.i + 1) % 3; } else { o.t = 0; o.j = o.i; }
  return o;
}
function pc(o, key) {
  var a = PAL[o.i][key], b = PAL[o.j][key], t = o.t;
  return 'rgb(' + ((a[0] + (b[0] - a[0]) * t) | 0) + ',' + ((a[1] + (b[1] - a[1]) * t) | 0) + ',' + ((a[2] + (b[2] - a[2]) * t) | 0) + ')';
}

/* ---------- state ---------- */
var save = { cash: 0, highScore: 0, unlockedCars: [0], selectedCar: 0, missions: { day: 0, done: {}, best: {} }, music: true };
var state = 'title', R, Pl, gIdx = 0, T = 0, paused = false, raf = 0, last = 0, busy = false;
var overCount = 0, lastAdAt = 0, runsPlayed = 0;
var traffic = [], cops = [], pickups = [], fx = [], pops = [], skids = [];
var keys = { l: 0, r: 0, b: 0 }, drag = false, lx = 0, dragId = -1, padBrake = false;
var zo = { i: 0, j: 0, t: 0 }, zq = { i: 0, j: 0, t: 0 };

function newRun() {
  return { t: 0, dist: 0, score: 0, bonus: 0, cash: 0, banked: 0, speed: 300, spdMul: 1, heat: 0, stars: 1, maxStars: 1,
    combo: 0, comboT: 0, nm: 0, smash: 0, cashc: 0, feverCount: 0, fever: 0, nitro: 0, shake: 0, hit: 0, slow: 0,
    dead: false, crashT: 0, reviveUsed: false, doubled: false, nextRow: 250, nextRB: 1e12, rbHold: 0, copCd: 3,
    lit: 0, scrCd: 0, flash: 0, annZ: 0, braking: false, driver: null, sirenGap: 999, sirenRate: 0, heli: null, final: 0 };
}
function newPlayer() { var c = CARS[save.selectedCar]; return { x: 0, tx: 0, tilt: 0, ang: 0, spin: 0, cvx: 0, w: c.w, l: c.l, wp: 0, y: PY }; }
R = newRun(); Pl = newPlayer();

/* ---------- save / missions ---------- */
function ensureMissions() {
  var day = Math.floor(Date.now() / 864e5);
  if (!save.missions || save.missions.day !== day) save.missions = { day: day, done: {}, best: {} };
}
function todays() { var d = save.missions.day; return [MPOOL[d % 7], MPOOL[(d + 2) % 7], MPOOL[(d + 4) % 7]]; }
function persist() { YT.save(save); }
function applySave(d) {
  if (d && typeof d === 'object') {
    save.cash = Math.max(0, Math.floor(+d.cash || 0));
    save.highScore = Math.max(0, Math.floor(+d.highScore || 0));
    var u = Array.isArray(d.unlockedCars) ? d.unlockedCars.filter(function (i) { return i === (i | 0) && i >= 0 && i < CARS.length; }) : [];
    if (u.indexOf(0) < 0) u.unshift(0);
    save.unlockedCars = u;
    save.selectedCar = u.indexOf(d.selectedCar) >= 0 ? d.selectedCar : 0;
    if (d.missions && typeof d.missions === 'object') save.missions = { day: +d.missions.day || 0, done: d.missions.done || {}, best: d.missions.best || {} };
    save.music = d.music !== false;
  }
  ensureMissions();
  AU.setMusic(save.music);
}
function metric(m) {
  return m === 'nm' ? R.nm : m === 'smash' ? R.smash : m === 'stars' ? R.maxStars : m === 'cashc' ? R.cashc : m === 'fever' ? R.feverCount : Math.floor(R.t);
}
function checkMissions() {
  var list = todays(), i;
  for (i = 0; i < list.length; i++) {
    var m = list[i], v = metric(m.m);
    if (v > (save.missions.best[m.id] || 0)) save.missions.best[m.id] = Math.min(v, m.n);
    if (v >= m.n && !save.missions.done[m.id]) {
      save.missions.done[m.id] = true; R.cash += m.r; AU.fanfare();
      pop('MISSION COMPLETE +$' + m.r, Pl.x, Pl.y - 100, '#6dff9a', 20, 2);
      toast('Mission complete: ' + m.txt);
    }
  }
}

/* ---------- UI ---------- */
var screens = { title: $('title'), garage: $('garage'), over: $('over') };
function show(n) {
  for (var k in screens) screens[k].classList.toggle('hidden', k !== n);
  $('hud').classList.toggle('hidden', n !== null);
  $('btnBrake').classList.toggle('hidden', n !== null);
}
function toast(msg) { var t = $('toast'); t.textContent = msg; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); }
function refreshTitle() {
  ensureMissions();
  var h = '<b>DAILY MISSIONS</b>';
  todays().forEach(function (m) {
    var d = save.missions.done[m.id], b = Math.min(m.n, save.missions.best[m.id] || 0);
    h += '<div class="m' + (d ? ' done' : '') + '"><span>' + m.txt + '</span><span>' + (d ? '✔' : b + '/' + m.n) + ' · $' + m.r + '</span></div>';
  });
  $('missions').innerHTML = h;
  $('bestline').textContent = 'Best: ' + save.highScore + '   Cash: $' + save.cash;
  $('btnMusic').textContent = 'MUSIC: ' + (save.music ? 'ON' : 'OFF');
}
function openTitle() { state = 'title'; R = newRun(); Pl = newPlayer(); clearEnts(); refreshTitle(); show('title'); }
function openGarage() { gIdx = save.selectedCar; state = 'garage'; show('garage'); renderGarage(); }
function renderGarage() {
  var c = CARS[gIdx], un = save.unlockedCars.indexOf(gIdx) >= 0, b = $('gAction');
  $('gName').textContent = c.n; $('gCash').textContent = '$' + save.cash;
  $('sH').style.width = Math.round(c.hand / 12 * 100) + '%';
  $('sS').style.width = Math.round((c.top - 0.85) / 0.35 * 100) + '%';
  $('sM').style.width = Math.round(c.mag / 110 * 100) + '%';
  if (un) { b.textContent = save.selectedCar === gIdx ? 'SELECTED' : 'SELECT'; b.disabled = save.selectedCar === gIdx; }
  else { b.textContent = 'BUY $' + c.p; b.disabled = save.cash < c.p; }
}
function setBusy(v) {
  busy = v;
  ['btnRevive', 'btnDouble', 'btnAgain', 'btnMenu'].forEach(function (id) { $(id).disabled = v; });
}
function showOver() {
  var best = R.final >= save.highScore && R.final > 0 && R.newBest;
  $('overTitle').textContent = best ? 'NEW BEST!' : 'BUSTED!';
  $('overStats').innerHTML = '<div class="big">' + R.final + '</div>Best ' + save.highScore +
    '<br>Heat ' + starStr(R.maxStars) + ' &nbsp; Near misses ' + R.nm +
    '<br><span class="cash">Cash earned $' + R.cash + (R.doubled ? ' (x2 banked!)' : '') + '</span>';
  $('btnRevive').classList.toggle('hidden', R.reviveUsed);
  $('btnDouble').classList.toggle('hidden', R.doubled || R.cash <= 0);
  setBusy(false); show('over');
}

/* ---------- run control ---------- */
function clearEnts() { traffic.length = 0; cops.length = 0; pickups.length = 0; fx.length = 0; pops.length = 0; skids.length = 0; }
function startRun() {
  R = newRun(); Pl = newPlayer(); clearEnts(); R.speed = 300; state = 'play'; show(null);
  hc.s = ''; AU.click(); AU.setIntensity(1); runsPlayed++;
  if (runsPlayed <= 2) toast('Hold BRAKE to slow down!');
}
function bank() { var d = R.cash - R.banked; if (d > 0) { save.cash += d; R.banked = R.cash; } }
function gameOver() {
  state = 'over'; R.dead = true;
  R.final = Math.floor(R.score + R.bonus);
  R.newBest = false;
  if (R.final > save.highScore) { save.highScore = R.final; R.newBest = true; YT.sendScore(R.final); }
  bank(); overCount++; persist(); showOver();
}
function revive() {
  var i;
  for (i = traffic.length - 1; i >= 0; i--) if (Math.abs(traffic[i].y - Pl.y) < 300) traffic.splice(i, 1);
  for (i = cops.length - 1; i >= 0; i--) if (Math.abs(cops[i].y - Pl.y) < 320) cops.splice(i, 1);
  R.reviveUsed = true; R.dead = false; R.driver = null; R.fever = 5; R.nitro = 100; R.speed = 330; R.hit = 0; R.slow = 0;
  Pl.ang = 0; Pl.spin = 0; Pl.cvx = 0; Pl.x = clamp(Pl.x, -TXM, TXM); Pl.tx = Pl.x;
  overCount = Math.max(0, overCount - 1); state = 'play'; show(null); AU.fever();
  pop('NITRO SHIELD!', Pl.x, Pl.y - 90, '#ffd23f', 24, 1.6);
}
function crash() {
  state = 'crashed'; R.dead = true; R.crashT = 0; R.combo = 0; R.hit = 0.14; R.shake = 16; R.fever = 0;
  AU.crash(); AU.sting(); AU.engine(0, 0, false);
  sparks(Pl.x, Pl.y, 34, '#ffd23f'); smoke(Pl.x, Pl.y - 20, 10);
  Pl.spin = (Math.random() < 0.5 ? -1 : 1) * rnd(5, 9); Pl.cvx = rnd(-60, 60);
  R.driver = { x: Pl.x, y: Pl.y, t: 0, dir: Pl.x > 0 ? -1 : 1 };
  pop('OUCH!', Pl.x, Pl.y - 60, '#ff5a5a', 28, 1.4);
}

/* ---------- effects ---------- */
function pop(text, x, y, col, sz, life) { pops.push({ text: text, x: x, y: y, col: col || '#fff', sz: sz || 18, life: life || 1.2, max: life || 1.2 }); }
function sparks(x, y, n, col) { if (fx.length > 260) return; for (var i = 0; i < n; i++) fx.push({ t: 0, x: x, y: y, vx: rnd(-260, 260), vy: rnd(-260, 120), life: rnd(.25, .6), max: .6, sz: rnd(1.5, 3.5), col: col || '#ffd23f' }); }
function smoke(x, y, n) { if (fx.length > 260) return; for (var i = 0; i < n; i++) fx.push({ t: 1, x: x + rnd(-8, 8), y: y, vx: rnd(-30, 30), vy: rnd(-40, 20), life: rnd(.6, 1.1), max: 1.1, sz: rnd(6, 13), col: '#9aa0aa' }); }
function debris(x, y, n, cols) { for (var i = 0; i < n; i++) fx.push({ t: 2, x: x + rnd(-24, 24), y: y, vx: rnd(-220, 220), vy: rnd(-300, 60), life: rnd(.5, 1), max: 1, sz: rnd(4, 9), col: pick(cols), rot: rnd(0, TAU), vr: rnd(-12, 12) }); }
function heatAdd(v) { R.heat = Math.min(4.999, R.heat + v); }
function addNitro(n) { if (R.fever <= 0) R.nitro = Math.min(100, R.nitro + n); }

/* ---------- spawning ---------- */
function laneFree(li, ymax) {
  for (var i = 0; i < traffic.length; i++) { var e = traffic[i]; if (e.lane === li && !e.wreck && e.y < ymax) return false; }
  return true;
}
function makeCar(li) {
  var r = Math.random(), k, w, l, vy, p = pick(CIV);
  if (r < 0.5) { k = 'car'; w = 38; l = 74; vy = rnd(190, 300); }
  else if (r < 0.66) { k = 'taxi'; w = 38; l = 74; vy = rnd(210, 290); }
  else if (r < 0.84) { k = 'truck'; w = 44; l = 132; vy = rnd(150, 210); }
  else { k = 'bus'; w = 46; l = 150; vy = rnd(140, 200); }
  return { kind: k, lane: li, x: LANES[li], y: -160, w: w, l: l, vy: vy, ang: 0, wp: 0, st: false, nm: false, brake: false,
    body: k === 'taxi' ? '#ffcc1a' : p[0], roof: k === 'taxi' ? '#fff1a8' : p[1], stripe: k === 'bus' ? '#ffffff' : null,
    trailer: pick(['#ffffff', '#ff8fa3', '#7dc8ff', '#ffe066']), shirt: pick(['#2b6cb0', '#c05621', '#2f855a', '#b83280']) };
}
function spawnRow() {
  var n = 1 + (Math.random() < 0.3 + 0.07 * R.stars ? 1 : 0) + (R.stars >= 4 && Math.random() < 0.25 ? 1 : 0), li, k, used = [];
  var order = [0, 1, 2, 3].sort(function () { return Math.random() - 0.5; });
  for (k = 0; k < 4 && used.length < n; k++) { li = order[k]; if (!laneFree(li, 60)) continue; used.push(li); traffic.push(makeCar(li)); }
  if (Math.random() < 0.42) {
    var fr = [];
    for (li = 0; li < 4; li++) if (used.indexOf(li) < 0 && laneFree(li, 700)) fr.push(li);
    if (fr.length) { var l2 = pick(fr); for (k = 0; k < 3; k++) pickups.push({ x: LANES[l2], y: -150 - k * 58, v: 10, ph: k }); }
  }
}
function spawnRB() {
  var gap = (Math.random() * 4) | 0, rest = [0, 1, 2, 3].filter(function (l) { return l !== gap; }), copAt = pick(rest), li;
  for (li = 0; li < 4; li++) {
    if (li === gap) continue;
    if (li === copAt) traffic.push({ kind: 'cop', st: true, lane: li, x: LANES[li], y: -170, w: 40, l: 78, vy: 0, ang: rnd(-.2, .2), body: '#14181f', roof: '#f5f7fa', ph: rnd(0, 6), wp: 0, nm: false });
    else traffic.push({ kind: 'barrier', st: true, lane: li, x: LANES[li], y: -150, w: 62, l: 20, vy: 0, ang: 0, bt: Math.random() < 0.5 ? 0 : 1, nm: false });
  }
  R.rbHold = R.dist + 380; AU.alert(); pop('ROADBLOCK AHEAD!', 0, PY - 230, '#ff5a5a', 22, 1.6);
}
function spawnCop() {
  cops.push({ kind: 'cop', x: pick(LANES), y: VH + 160, w: 40, l: 78, mode: 0, tm: rnd(1.5, 3), gapF: rnd(150, 200), ph: rnd(0, 6), wp: 0, ang: 0, body: '#14181f', roof: '#f5f7fa', st: false, nm: false });
}

/* ---------- interactions ---------- */
function overlap(a, b) { return Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 4 && Math.abs(a.y - b.y) < (a.l + b.l) / 2 - 6; }
function wreck(e, dirX) { e.wreck = { vx: dirX * rnd(200, 420), vy: -rnd(60, 240), vr: rnd(-9, 9), life: 1.4 }; }
function smashEnt(e) {
  wreck(e, e.x >= Pl.x ? 1 : -1); R.cash += 15; R.bonus += 100;
  sparks(e.x, e.y, 18, '#ffb347'); debris(e.x, e.y, 6, ['#888', '#aaa', '#ffd23f']);
  AU.smash(); R.hit = 0.07; R.slow = 0.4; R.shake = Math.max(R.shake, 9);
  pop('SMASH! +$15', e.x, e.y - 40, '#ffd23f', 20, 1);
}
function smashBarrier(e) {
  e.dead = true; R.cash += 10; R.smash++; heatAdd(0.25); R.bonus += 60;
  debris(e.x, e.y, 14, e.bt ? ['#b07a3a', '#d9a05b', '#e63946'] : ['#ff7a1a', '#ffffff']);
  AU.smash(); R.hit = 0.08; R.shake = Math.max(R.shake, 8);
  if (R.fever <= 0) R.spdMul = 0.72;
  pop('ROADBLOCK SMASHED +$10', e.x, e.y - 40, '#ffd23f', 18, 1.1); checkMissions();
}
function nearMiss(e) {
  e.nm = true; R.nm++; R.combo++; R.comboT = 2.6; R.cash += 25; R.bonus += 50 * R.combo; heatAdd(0.15); addNitro(14);
  R.shake = Math.max(R.shake, 3.5); AU.whoosh();
  if (e.kind !== 'cop' && Math.random() < 0.55) AU.honk(e.kind === 'truck' || e.kind === 'bus');
  if (R.combo >= 3) debris(Pl.x, Pl.y - 20, 10, ['#ff3ea5', '#00e5ff', '#ffd23f', '#6dff9a']);
  sparks((Pl.x + e.x) / 2, Pl.y, 8, '#ffffff');
  pop('NEAR MISS +$25' + (R.combo > 1 ? ' x' + R.combo : ''), Pl.x, Pl.y - 70, R.combo > 2 ? '#ff9ad5' : '#8fd3ff', 18 + Math.min(R.combo, 6), 1.1);
  checkMissions();
}
function interact(e) {
  if (e.wreck || e.dead) return false;
  var dx = Math.abs(e.x - Pl.x), dy = Math.abs(e.y - Pl.y), hx = (e.w + Pl.w) / 2;
  if (dx < hx - 4 && dy < (e.l + Pl.l) / 2 - 6) {
    if (e.kind === 'barrier') { smashBarrier(e); return false; }
    if (R.fever > 0) { smashEnt(e); return false; }
    crash(); return true;
  }
  if (!e.nm && e.kind !== 'barrier' && dy < (e.l + Pl.l) * 0.28 && dx - hx < 22) nearMiss(e);
  return false;
}
function startFever() {
  R.fever = 6; R.feverCount++; AU.fever(); R.slow = 0.5; R.shake = 8;
  pop('FEVER MODE!', Pl.x, Pl.y - 100, '#ffd23f', 28, 1.6); checkMissions();
}

/* ---------- update ---------- */
function updEntities(g) {
  var i, e, j;
  for (i = traffic.length - 1; i >= 0; i--) {
    e = traffic[i];
    if (e.dead) { traffic.splice(i, 1); continue; }
    if (e.wreck) {
      e.x += e.wreck.vx * g; e.y += (R.speed - e.vy + e.wreck.vy) * g; e.ang += e.wreck.vr * g; e.wreck.life -= g;
      if (e.wreck.life <= 0 || e.y > VH + 250 || Math.abs(e.x) > 700 || e.y < -500) traffic.splice(i, 1);
      continue;
    }
    e.y += (R.speed - e.vy) * g; e.wp += e.vy * g * 0.5; e.brake = false;
    if (e.y > VH + 250 || e.y < -420) { traffic.splice(i, 1); continue; }
    if (!e.st) {
      for (j = 0; j < traffic.length; j++) {
        var b = traffic[j];
        if (b !== e && !b.st && !b.wreck && b.lane === e.lane && b.y > e.y && b.y - e.y < (e.l + b.l) / 2 + 16) { e.vy = Math.min(e.vy, b.vy); e.brake = true; }
      }
    }
  }
  for (i = cops.length - 1; i >= 0; i--) {
    e = cops[i];
    if (e.wreck) {
      e.x += e.wreck.vx * g; e.y += (R.speed - R.speed + e.wreck.vy + 40) * g; e.ang += e.wreck.vr * g; e.wreck.life -= g;
      if (e.wreck.life <= 0 || Math.abs(e.x) > 700 || e.y < -400 || e.y > VH + 400) cops.splice(i, 1);
      continue;
    }
    if (state !== 'play' && e.mode >= 1) { e.mode = 0; e.tm = 9; }
    e.tm -= g;
    var gap = e.gapF - (R.braking && state === 'play' ? 45 : 0), track = true, rate = 2.4;
    if (e.mode === 0) { if (e.tm <= 0 && state === 'play') { e.mode = 1; e.tm = 0.85; } }
    else if (e.mode === 1) { gap = 125; if (e.tm <= 0) { e.mode = 2; e.tm = 0.55; } }
    else if (e.mode === 2) { gap = 24; track = false; rate = 9; if (e.tm <= 0) { e.mode = 3; e.tm = 0.6; } }
    else { gap = 180; track = false; if (e.tm <= 0) { e.mode = 0; e.tm = rnd(2.2, 4) / (1 + 0.12 * R.stars); } }
    e.y += (Pl.y + gap - e.y) * Math.min(1, g * rate);
    if (track) { var sp = (55 + R.stars * 18) * (e.mode === 1 ? 0.6 : 1), dx = Pl.x - e.x; e.x += clamp(dx, -sp * g, sp * g); }
    e.x = clamp(e.x, -135, 135); e.wp += R.speed * g * 0.5;
  }
  for (i = pickups.length - 1; i >= 0; i--) { pickups[i].y += R.speed * g; if (pickups[i].y > VH + 80) pickups.splice(i, 1); }
  for (i = skids.length - 1; i >= 0; i--) { skids[i].y += R.speed * g; skids[i].a -= g * 0.25; if (skids[i].y > VH + 20 || skids[i].a <= 0) skids.splice(i, 1); }
}
function fxUpdate(g) {
  var i, f;
  for (i = fx.length - 1; i >= 0; i--) {
    f = fx[i]; f.life -= g; f.x += f.vx * g; f.y += (f.vy + R.speed * 0.4) * g; if (f.rot !== undefined) f.rot += f.vr * g;
    if (f.life <= 0) fx.splice(i, 1);
  }
  for (i = pops.length - 1; i >= 0; i--) { pops[i].y -= 38 * g; pops[i].life -= g; if (pops[i].life <= 0) pops.splice(i, 1); }
}
function playUpdate(g) {
  var car = CARS[save.selectedCar], i, e;
  R.t += g;
  R.braking = !!(keys.b || padBrake);
  var tgt = (290 + Math.min(R.t, 100) * 3.0) * car.top * R.spdMul + (R.fever > 0 ? 210 : 0);
  if (R.braking) tgt = Math.max(235, tgt * 0.5);
  R.speed += (tgt - R.speed) * Math.min(1, g * (R.braking ? 4.2 : 1.5)); R.spdMul += (1 - R.spdMul) * Math.min(1, g * 0.8);
  R.dist += R.speed * g; R.score += R.speed * g / 12;
  heatAdd(g * 0.022);
  var st = 1 + Math.floor(R.heat);
  if (st > R.stars) {
    R.stars = st; if (st > R.maxStars) R.maxStars = st;
    pop('HEAT ' + starStr(st), 0, PY - 150, '#ff5a5a', 24, 1.5); AU.levelup(); R.flash = 0.5; R.shake = Math.max(R.shake, 5);
    if (st >= 3 && R.nextRB > 1e11) R.nextRB = R.dist + 1400;
    checkMissions();
  }
  zoneAt(R.dist, zq);
  if (zq.t > 0 && R.annZ !== zq.j) { R.annZ = zq.j; pop(ZN[zq.j], 0, PY - 260, '#ffffff', 24, 2.2); AU.whoosh(); }
  // steering
  var dir = keys.r - keys.l;
  if (dir) Pl.tx = clamp(Pl.tx + dir * 540 * g, -TXM, TXM);
  var lat = Pl.tx - Pl.x;
  Pl.x += lat * Math.min(1, g * car.hand * 1.7);
  Pl.tilt += (clamp(lat * 0.016, -0.38, 0.38) - Pl.tilt) * Math.min(1, g * 14);
  Pl.wp += R.speed * g * 0.5;
  R.scrCd -= g;
  if ((Math.abs(lat) > 38 || (R.braking && R.speed > 300)) && R.scrCd <= 0) { AU.screech(); R.scrCd = 0.5; }
  if (R.braking && R.speed > 260) {
    if (skids.length < 90) { skids.push({ x: Pl.x - 11, y: Pl.y + 28, a: 1 }); skids.push({ x: Pl.x + 11, y: Pl.y + 28, a: 1 }); }
    if (Math.random() < 0.5) sparks(Pl.x + rnd(-14, 14), Pl.y + 38, 1, '#ffb347');
  }
  if (Math.abs(Pl.tilt) > 0.17 && skids.length < 70) { skids.push({ x: Pl.x - 11, y: Pl.y + 28, a: 1 }); skids.push({ x: Pl.x + 11, y: Pl.y + 28, a: 1 }); }
  R.comboT -= g; if (R.comboT <= 0) R.combo = 0;
  // fever
  if (R.fever > 0) {
    R.fever -= g; R.nitro = Math.max(0, R.fever / 6 * 100);
    if (R.fever <= 0) { R.nitro = 0; pop('Shield down', Pl.x, Pl.y - 70, '#fff', 16, 1); }
    if (Math.random() < 0.6) sparks(Pl.x + rnd(-10, 10), Pl.y + 40, 1, '#ffd23f');
  } else if (R.nitro >= 100) startFever();
  // spawns
  while (R.dist >= R.nextRow) {
    if (R.dist >= R.rbHold) spawnRow();
    R.nextRow += rnd(250, 370) * clamp(R.speed / 480, 0.9, 1.35) * (1 - 0.05 * (R.stars - 1));
  }
  if (R.stars >= 3 && R.dist >= R.nextRB) { spawnRB(); R.nextRB = R.dist + (R.stars >= 4 ? rnd(2400, 3600) : rnd(3600, 5000)); }
  R.copCd -= g;
  var want = R.stars >= 2 ? R.stars - 1 : 0;
  if (cops.length < want && R.copCd <= 0) { spawnCop(); R.copCd = rnd(2.5, 5); }
  // helicopter
  if (R.stars >= 4) {
    if (!R.heli) R.heli = { sx: 0, sy: PY - 200 };
    var tx = clamp(Pl.x * 0.6 + Math.sin(R.t * 1.3) * 110, -140, 140), ty = Pl.y - 150 + Math.sin(R.t * 0.8) * 130;
    R.heli.sx += (tx - R.heli.sx) * g * 1.2; R.heli.sy += (ty - R.heli.sy) * g * 1.2;
    var ddx = (Pl.x - R.heli.sx) / 62, ddy = (Pl.y - R.heli.sy) / 88;
    if (ddx * ddx + ddy * ddy < 1) {
      R.lit += g;
      if (R.lit > 1.7) { R.lit = 0; if (cops.length < 6) { spawnCop(); pop('SPOTTED! BACKUP INCOMING', 0, PY - 200, '#8fd3ff', 20, 1.5); AU.alert(); } }
    } else R.lit = Math.max(0, R.lit - g * 0.6);
  } else R.heli = null;
  updEntities(g);
  // pickups
  for (i = pickups.length - 1; i >= 0; i--) {
    var p = pickups[i], dx = Pl.x - p.x, dy = Pl.y - p.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < car.mag) { var s = 520 * g / Math.max(d, 1); p.x += dx * s; p.y += dy * s; }
    if (d < 28) {
      R.cash += p.v; R.cashc++; heatAdd(0.06); addNitro(2.5); AU.coin();
      pop('+$' + p.v, p.x, p.y - 24, '#6dff9a', 17, 0.8); sparks(p.x, p.y, 5, '#6dff9a');
      pickups.splice(i, 1); checkMissions();
    }
  }
  // static obstacles wreck slower traffic; cops wreck on civilians
  for (i = 0; i < traffic.length; i++) {
    var a = traffic[i]; if (a.st || a.wreck) continue;
    for (var j = 0; j < traffic.length; j++) {
      var b = traffic[j];
      if (b.st && !b.wreck && !b.dead && overlap(a, b)) { wreck(a, a.x >= b.x ? 1 : -1); AU.smash(); sparks(a.x, a.y, 10, '#ffb347'); if (b.kind === 'barrier') b.dead = true; }
    }
  }
  for (i = 0; i < cops.length; i++) {
    var c = cops[i]; if (c.wreck) continue;
    for (j = 0; j < traffic.length; j++) {
      var o = traffic[j];
      if (!o.wreck && !o.dead && overlap(c, o)) {
        wreck(c, c.x >= o.x ? 1 : -1); if (!o.st) wreck(o, o.x >= c.x ? 1 : -1); else if (o.kind === 'barrier') o.dead = true;
        AU.crash(); sparks(c.x, c.y, 16, '#ffb347'); smoke(c.x, c.y, 4); break;
      }
    }
  }
  // player contact
  for (i = 0; i < traffic.length; i++) { if (interact(traffic[i])) return; }
  for (i = 0; i < cops.length; i++) { if (interact(cops[i])) return; }
  checkMissions();
}
function crashUpdate(g) {
  R.crashT += g; R.speed *= Math.pow(0.25, g); R.dist += R.speed * g;
  Pl.ang += Pl.spin * g; Pl.spin *= Math.pow(0.35, g); Pl.x += Pl.cvx * g; Pl.cvx *= Math.pow(0.3, g);
  if (Math.random() < 0.3) smoke(Pl.x, Pl.y, 1);
  updEntities(g);
  var d = R.driver;
  if (d) {
    d.t += g;
    if (d.t < 0.4) { d.x += d.dir * 50 * g; d.y -= (d.t < 0.2 ? 180 : -180) * g; }
    else { d.x += d.dir * 85 * g; d.y += R.speed * g * 0.6; }
  }
  if (R.crashT > 1.6 && state === 'crashed') gameOver();
}
function idleUpdate(g) { R.dist += 280 * g; skids.length = 0; }

var hc = { s: '', sc: -1, ca: -1, n: -1, f: null };
function updateHud() {
  var s = starStr(R.stars), el;
  if (s !== hc.s) { el = $('stars'); el.textContent = s; if (hc.s) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); } hc.s = s; }
  var sc = Math.floor(R.score + R.bonus); if (sc !== hc.sc) { $('score').textContent = sc; hc.sc = sc; }
  if (R.cash !== hc.ca) { $('cashhud').textContent = '$' + R.cash; hc.ca = R.cash; }
  var n = Math.round(R.nitro); if (n !== hc.n) { $('nitrofill').style.width = n + '%'; hc.n = n; }
  var f = R.fever > 0; if (f !== hc.f) { $('nitro').classList.toggle('fever', f); hc.f = f; }
}
function tick(dt) {
  T += dt;
  R.shake = Math.max(0, R.shake - 40 * dt);
  if (R.flash > 0) R.flash -= dt * 1.5;
  if (R.hit > 0) { R.hit -= dt; AU.tick(); return; }
  var ts = R.slow > 0 ? 0.45 : 1; if (R.slow > 0) R.slow -= dt;
  var g = dt * ts;
  if (state === 'play') playUpdate(g);
  else if (state === 'crashed') crashUpdate(g);
  else if (state === 'title' || state === 'garage') idleUpdate(g);
  fxUpdate(g);
  if (state === 'play' || state === 'crashed') {
    updateHud();
    var mg = 999, i, c, d;
    for (i = 0; i < cops.length; i++) { c = cops[i]; if (!c.wreck) { d = Math.abs(c.y - Pl.y) + Math.abs(c.x - Pl.x) * 0.5; if (d < mg) mg = d; } }
    R.sirenRate = lerp(R.sirenRate, clamp((R.sirenGap - mg) / Math.max(dt, 0.001), -400, 400), 0.1); R.sirenGap = mg;
    AU.siren(clamp(1 - mg / 650, 0, 1), R.sirenRate);
    AU.engine(clamp(R.speed / 800, 0, 1.2), R.fever > 0, state === 'play');
    AU.setIntensity(R.stars);
  } else { AU.siren(0, 0); AU.engine(0, 0, false); }
  zoneAt(R.dist, zq); AU.setZone(zq.t < 0.5 ? zq.i : zq.j);
  AU.ambient(state === 'play' || state === 'crashed' ? clamp(R.speed / 800, 0, 1.2) : 0.25, curCoast, curNight);
  AU.tick();
}

/* ---------- drawing: vehicles ---------- */
function drawPerson(c, x, y, t, sc) {
  c.save(); c.translate(x, y); c.scale(sc, sc);
  var sw = Math.sin(t * 18);
  c.strokeStyle = '#2d3748'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-2, 6); c.lineTo(-3 + sw * 3, 15); c.moveTo(2, 6); c.lineTo(3 - sw * 3, 15); c.stroke();
  c.fillStyle = '#d53f8c'; rr(c, -5, -4, 10, 11, 3); c.fill();
  c.strokeStyle = '#f2c29b'; c.lineWidth = 2.6;
  c.beginPath(); c.moveTo(-5, -2); c.lineTo(-9 - sw * 1.5, -12); c.moveTo(5, -2); c.lineTo(9 + sw * 1.5, -12); c.stroke();
  c.fillStyle = '#f2c29b'; c.beginPath(); c.arc(0, -9, 5, 0, TAU); c.fill();
  c.fillStyle = '#3b2a1e'; c.beginPath(); c.arc(0, -10.5, 5, Math.PI, TAU); c.fill();
  c.restore();
}
function ol(c) { c.lineWidth = 1.4; c.strokeStyle = 'rgba(8,10,24,.6)'; c.stroke(); }
function drawVeh(c, v, o) {
  var w = v.w, l = v.l, hw = w / 2, hl = l / 2, k = v.kind, i, y, wp = o.wp || 0;
  c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, -hw + 5, -hl + 7, w, l, 10); c.fill();
  if (v.glow) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.3; c.fillStyle = v.glow; rr(c, -hw - 7, -hl + 2, w + 14, l, 16); c.fill(); c.restore(); }
  var wy = (k === 'truck' || k === 'bus') ? [-hl * 0.74, hl * 0.3, hl * 0.68] : [-hl * 0.6, hl * 0.58];
  for (i = 0; i < wy.length; i++) {
    y = wy[i]; c.fillStyle = '#0c0c10'; rr(c, -hw - 3, y - 8, 6, 16, 2); c.fill(); rr(c, hw - 3, y - 8, 6, 16, 2); c.fill();
    c.fillStyle = '#454552'; var yy = y - 8 + (wp % 16); c.fillRect(-hw - 3, yy, 6, 1.5); c.fillRect(hw - 3, yy, 6, 1.5);
  }
  var g = c.createLinearGradient(-hw, 0, hw, 0);
  g.addColorStop(0, shade(v.body, -0.3)); g.addColorStop(0.35, shade(v.body, 0.18)); g.addColorStop(0.65, v.body); g.addColorStop(1, shade(v.body, -0.35));
  var tail = o.brake ? '#ff6b6b' : '#b01822';
  if (k === 'truck') {
    c.fillStyle = shade(v.trailer, -0.3); rr(c, -hw, -hl + l * 0.26, w, l * 0.74, 3); c.fill();
    c.fillStyle = v.trailer; rr(c, -hw + 2, -hl + l * 0.26 - 3, w - 4, l * 0.74 - 2, 3); c.fill(); ol(c);
    c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 1;
    for (y = -hl + l * 0.34; y < hl - 6; y += 14) { c.beginPath(); c.moveTo(-hw + 4, y); c.lineTo(hw - 4, y); c.stroke(); }
    c.fillStyle = g; rr(c, -hw + 1, -hl, w - 2, l * 0.25, 7); c.fill(); ol(c);
    c.fillStyle = '#1b2a3c'; rr(c, -hw + 5, -hl + 5, w - 10, 9, 3); c.fill();
    c.fillStyle = '#fff6c9'; c.fillRect(-hw + 3, -hl, 7, 3); c.fillRect(hw - 10, -hl, 7, 3);
    c.fillStyle = tail; c.fillRect(-hw + 3, hl - 3, 8, 3); c.fillRect(hw - 11, hl - 3, 8, 3);
    return;
  }
  if (k === 'bus') {
    c.fillStyle = g; rr(c, -hw, -hl, w, l, 9); c.fill(); ol(c);
    c.fillStyle = shade(v.body, 0.14); rr(c, -hw + 3, -hl + 15, w - 6, l - 25, 5); c.fill();
    c.fillStyle = '#cfd8dc'; rr(c, -8, -hl + 34, 16, 14, 3); c.fill(); rr(c, -8, hl - 50, 16, 14, 3); c.fill();
    c.fillStyle = '#16222f'; rr(c, -hw + 1, -hl + 17, 3, l - 30, 1); c.fill(); rr(c, hw - 4, -hl + 17, 3, l - 30, 1); c.fill();
    c.fillStyle = v.stripe || '#fff'; c.fillRect(-hw + 4, -hl + l * 0.5, w - 8, 3);
    c.fillStyle = '#1b2a3c'; rr(c, -hw + 4, -hl + 4, w - 8, 9, 3); c.fill();
    c.fillStyle = '#fff6c9'; c.fillRect(-hw + 3, -hl, 7, 3); c.fillRect(hw - 10, -hl, 7, 3);
    c.fillStyle = tail; c.fillRect(-hw + 3, hl - 3, 8, 3); c.fillRect(hw - 11, hl - 3, 8, 3);
    return;
  }
  var van = k === 'van', cabW = w * 0.78, cabL = l * (van ? 0.6 : 0.4), cabY = -hl + l * (van ? 0.12 : 0.3);
  c.fillStyle = g; rr(c, -hw, -hl, w, l, van ? 7 : 12); c.fill(); ol(c);
  if (v.stripe) { c.fillStyle = v.stripe; c.fillRect(-3.4, -hl + 2, 2.2, l - 4); c.fillRect(1.2, -hl + 2, 2.2, l - 4); }
  if (k === 'cop') { c.fillStyle = '#f5f7fa'; rr(c, -hw * 0.6, -hl + 5, w * 0.6, l * 0.17, 4); c.fill(); rr(c, -hw * 0.6, hl - 5 - l * 0.15, w * 0.6, l * 0.15, 4); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,.14)'; rr(c, -hw * 0.7, -hl + 4, w * 0.7, l * 0.2, 6); c.fill();
  if (v.scoop) { c.fillStyle = '#111'; rr(c, -5, -hl + 12, 10, 12, 3); c.fill(); }
  c.fillStyle = shade(v.roof, -0.45); rr(c, -cabW / 2 + 1, cabY + 3, cabW, cabL, 7); c.fill();
  c.fillStyle = v.roof; rr(c, -cabW / 2, cabY, cabW, cabL, 7); c.fill(); ol(c);
  c.fillStyle = '#16222f'; rr(c, -cabW / 2 + 2, cabY + 1.5, cabW - 4, cabL * 0.3, 4); c.fill();
  rr(c, -cabW / 2 + 2, cabY + cabL * 0.74, cabW - 4, cabL * 0.22, 4); c.fill();
  c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.moveTo(-cabW / 2 + 4, cabY + 2); c.lineTo(-cabW / 2 + 11, cabY + 2); c.lineTo(-cabW / 2 + 6, cabY + cabL * 0.3); c.lineTo(-cabW / 2 + 3, cabY + cabL * 0.3); c.fill();
  if (van) { c.fillStyle = shade(v.roof, -0.2); c.fillRect(-cabW / 2 + 3, cabY + cabL * 0.42, cabW - 6, 2); c.fillRect(-cabW / 2 + 3, cabY + cabL * 0.58, cabW - 6, 2); }
  if (o.driver) {
    c.fillStyle = v.shirt || '#2b6cb0'; rr(c, -6, cabY + cabL * 0.14, 12, 7, 3); c.fill();
    c.fillStyle = '#f2c29b'; c.beginPath(); c.arc(0, cabY + cabL * 0.16, 4, 0, TAU); c.fill();
    c.fillStyle = v.hair || '#3b2a1e'; c.beginPath(); c.arc(0, cabY + cabL * 0.145, 4, Math.PI, TAU); c.fill();
  }
  if (k === 'taxi') { c.fillStyle = '#fff'; rr(c, -6, cabY + cabL * 0.42, 12, 5, 2); c.fill(); }
  if (k === 'cop') {
    var a = o.ph > 0;
    c.fillStyle = a ? '#ff3b4a' : '#5a1118'; rr(c, -hw * 0.6, cabY + cabL * 0.4, hw * 0.6, 5, 2); c.fill();
    c.fillStyle = a ? '#10265a' : '#3b82ff'; rr(c, 0, cabY + cabL * 0.4, hw * 0.6, 5, 2); c.fill();
  }
  if (v.spoiler) { c.fillStyle = shade(v.body, -0.5); rr(c, -hw * 0.95, hl - 9, w * 0.95, 6, 2); c.fill(); c.fillStyle = v.body; rr(c, -hw * 0.95, hl - 11, w * 0.95, 5, 2); c.fill(); }
  c.fillStyle = '#fff6c9'; c.fillRect(-hw + 3, -hl, 7, 3); c.fillRect(hw - 10, -hl, 7, 3);
  c.fillStyle = tail; c.fillRect(-hw + 3, hl - 3, 8, 3); c.fillRect(hw - 11, hl - 3, 8, 3);
  if (o.flame > 0) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (i = -1; i <= 1; i += 2) {
      var fl = 16 + o.flame * 34 * (0.7 + Math.random() * 0.3), fg = c.createLinearGradient(0, hl, 0, hl + fl);
      fg.addColorStop(0, o.fever ? 'rgba(255,230,120,.95)' : 'rgba(120,200,255,.9)'); fg.addColorStop(0.5, o.fever ? 'rgba(255,90,160,.6)' : 'rgba(60,110,255,.5)'); fg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = fg; c.beginPath(); c.moveTo(i * hw * 0.5 - 4, hl - 2); c.lineTo(i * hw * 0.5 + 4, hl - 2); c.lineTo(i * hw * 0.5, hl + fl); c.fill();
    }
    c.restore();
  }
}
function drawBarrier(e) {
  var hw = e.w / 2;
  cx.fillStyle = 'rgba(0,0,0,.3)'; rr(cx, -hw + 4, -6, e.w, 18, 4); cx.fill();
  cx.fillStyle = '#222'; cx.fillRect(-hw + 6, 6, 6, 8); cx.fillRect(hw - 12, 6, 6, 8);
  if (e.bt === 0) {
    cx.fillStyle = '#ff7a1a'; rr(cx, -hw, -9, e.w, 17, 4); cx.fill();
    cx.fillStyle = '#fff'; for (var x = -hw + 4; x < hw - 8; x += 18) { cx.beginPath(); cx.moveTo(x, 8); cx.lineTo(x + 8, 8); cx.lineTo(x + 14, -9); cx.lineTo(x + 6, -9); cx.fill(); }
  } else {
    cx.fillStyle = '#b07a3a'; rr(cx, -hw, -9, e.w, 7, 2); cx.fill(); rr(cx, -hw, 0, e.w, 7, 2); cx.fill();
    cx.fillStyle = '#e63946'; cx.fillRect(-hw + 4, -9, 8, 16); cx.fillRect(hw - 12, -9, 8, 16);
    cx.fillStyle = 'rgba(255,255,255,.2)'; cx.fillRect(-hw, -9, e.w, 2);
  }
}
function drawHalo(e) {
  var ph = Math.sin(T * (e.mode === 1 ? 24 : 13) + e.ph), side = ph > 0 ? -9 : 9, gr = cx.createRadialGradient(side, -e.l * 0.1, 2, side, -e.l * 0.1, 72);
  gr.addColorStop(0, ph > 0 ? 'rgba(255,40,60,.65)' : 'rgba(60,110,255,.65)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  cx.globalCompositeOperation = 'lighter'; cx.fillStyle = gr; cx.fillRect(-90, -90, 180, 180); cx.globalCompositeOperation = 'source-over';
  return ph;
}
function drawEnt(e) {
  if (e.y < -120 || e.y > VH + 120) return;
  cx.save(); cx.translate(e.x, e.y); cx.rotate(e.ang || 0);
  if (e.kind === 'barrier') drawBarrier(e);
  else {
    var ph = 0;
    if (e.kind === 'cop') ph = Math.sin(T * (e.mode === 1 ? 24 : 13) + e.ph);
    if (curNight > 0.3 && !e.wreck) {
      cx.globalCompositeOperation = 'lighter';
      cx.fillStyle = 'rgba(255,50,60,' + 0.32 * curNight + ')'; cx.beginPath(); cx.arc(0, e.l / 2, 26, 0, TAU); cx.fill();
      cx.fillStyle = 'rgba(255,246,201,' + 0.22 * curNight + ')'; cx.beginPath(); cx.arc(0, -e.l / 2, 24, 0, TAU); cx.fill();
      cx.globalCompositeOperation = 'source-over';
    }
    drawVeh(cx, e, { wp: e.wp, ph: ph, brake: e.brake, driver: true });
    if (e.kind === 'cop') drawHalo(e);
  }
  cx.restore();
  if (e.kind === 'cop' && e.mode === 1 && !e.wreck && Math.sin(T * 30) > -0.3) {
    cx.fillStyle = '#ff3b4a'; cx.font = '900 30px "Arial Black",Impact,sans-serif'; cx.textAlign = 'center'; cx.fillText('!', e.x, e.y - 48);
  }
}

/* ---------- drawing: world ---------- */
var curNight = 0, curCoast = 0;
var ZN = ['SUNNY DOWNTOWN', 'SUNSET COAST BRIDGE', 'NEON NIGHT EXPRESSWAY'];
var ROOFS = ['#ff6b6b', '#2ec4b6', '#ffbf47', '#a78bfa', '#4ea8ff', '#ff9248', '#f472b6', '#7ed957'];
var NEON = ['#00e5ff', '#ff3ea5', '#ffd23f', '#7cff6b', '#b388ff'];
function hexA(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
function tree(x, y, sc) {
  cx.fillStyle = 'rgba(0,0,0,.22)'; cx.beginPath(); cx.arc(x + 5 * sc, y + 6 * sc, 15 * sc, 0, TAU); cx.fill();
  cx.fillStyle = '#1f8f4a'; cx.beginPath(); cx.arc(x, y, 15 * sc, 0, TAU); cx.fill();
  cx.fillStyle = '#3fc46b'; cx.beginPath(); cx.arc(x - 3 * sc, y - 3 * sc, 10 * sc, 0, TAU); cx.fill();
  cx.fillStyle = '#9af5ad'; cx.beginPath(); cx.arc(x - 6 * sc, y - 6 * sc, 4 * sc, 0, TAU); cx.fill();
}
function palm(x, y, sc) {
  var a, an;
  cx.fillStyle = 'rgba(0,0,0,.2)'; cx.beginPath(); cx.arc(x + 4, y + 5, 10 * sc, 0, TAU); cx.fill();
  cx.lineCap = 'round'; cx.strokeStyle = '#1f9d4a'; cx.lineWidth = 4.5 * sc;
  for (a = 0; a < 7; a++) { an = a * TAU / 7 + 0.3; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + Math.cos(an) * 18 * sc, y + Math.sin(an) * 18 * sc); cx.stroke(); }
  cx.strokeStyle = '#7ce08a'; cx.lineWidth = 2 * sc;
  for (a = 0; a < 7; a++) { an = a * TAU / 7 + 0.3; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + Math.cos(an) * 14 * sc, y + Math.sin(an) * 14 * sc); cx.stroke(); }
  cx.fillStyle = '#7b4a1d'; cx.beginPath(); cx.arc(x, y, 3.5 * sc, 0, TAU); cx.fill();
}
function cityItem(x, y, bw, bh, h, h2) {
  var mx = x + bw / 2, my = y + bh / 2;
  if (h < 0.2) {
    cx.fillStyle = '#4cc36a'; rr(cx, x, y, bw, bh, 10); cx.fill();
    cx.fillStyle = '#6fdc88'; rr(cx, x + 4, y + 4, bw - 8, bh * 0.38, 8); cx.fill();
    tree(x + bw * 0.3, y + bh * 0.45, 1); tree(x + bw * 0.72, y + bh * 0.62, 0.85);
    if (h2 > 0.5) { cx.fillStyle = '#38bdf8'; cx.beginPath(); cx.arc(mx, y + bh * 0.82, 8, 0, TAU); cx.fill(); cx.fillStyle = '#bae6fd'; cx.beginPath(); cx.arc(mx - 2, y + bh * 0.82 - 2, 3.5, 0, TAU); cx.fill(); }
    return;
  }
  var rc = ROOFS[(h * 7.99) | 0];
  cx.fillStyle = 'rgba(0,0,0,.3)'; cx.fillRect(x + 9, y + 9, bw, bh);
  cx.fillStyle = shade(rc, -0.45); cx.fillRect(x + 4, y + 4, bw, bh);
  cx.fillStyle = rc; cx.fillRect(x, y, bw, bh);
  cx.strokeStyle = shade(rc, 0.4); cx.lineWidth = 2; cx.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
  cx.fillStyle = shade(rc, 0.16); cx.fillRect(x + 6, y + 6, bw - 12, bh - 12);
  if (h2 < 0.3) {
    var rad = Math.min(bw, bh) * 0.27;
    cx.strokeStyle = '#fff'; cx.lineWidth = 3; cx.beginPath(); cx.arc(mx, my, rad, 0, TAU); cx.stroke();
    cx.fillStyle = '#fff'; cx.font = '900 ' + Math.round(rad) + 'px "Arial Black",Impact,sans-serif'; cx.textAlign = 'center'; cx.fillText('H', mx, my + rad * 0.36);
  } else if (h2 < 0.62) {
    cx.fillStyle = '#e5e7eb'; cx.fillRect(x + 10, y + 10, 16, 14); cx.fillRect(x + bw - 26, y + bh - 24, 16, 14);
    cx.fillStyle = '#6b7280'; cx.beginPath(); cx.arc(x + 18, y + 17, 4.5, 0, TAU); cx.fill(); cx.beginPath(); cx.arc(x + bw - 18, y + bh - 17, 4.5, 0, TAU); cx.fill();
  } else {
    cx.fillStyle = '#38bdf8'; rr(cx, x + 10, y + 12, bw - 20, bh * 0.36, 4); cx.fill();
    cx.fillStyle = '#bae6fd'; cx.fillRect(x + 14, y + 16, (bw - 28) * 0.4, 3);
    cx.fillStyle = '#ffffff'; cx.fillRect(x + 12, y + bh - 20, 12, 5); cx.fillRect(x + bw - 24, y + bh - 20, 12, 5);
  }
}
function seaItem(x, y, bw, bh, h, h2, r, k) {
  var mx = x + bw / 2, my = y + bh / 2, g;
  cx.strokeStyle = 'rgba(255,255,255,.38)'; cx.lineWidth = 2.5; cx.lineCap = 'round';
  cx.beginPath(); cx.moveTo(x, y + 30 + h * 20); cx.quadraticCurveTo(x + 14, y + 20 + h * 20, x + 28, y + 30 + h * 20); cx.quadraticCurveTo(x + 42, y + 40 + h * 20, x + 56, y + 30 + h * 20); cx.stroke();
  cx.fillStyle = '#ffffff';
  for (g = 0; g < 3; g++) {
    var tw = Math.sin(T * 5 + (r * 3 + g) * 1.7 + k);
    if (tw > 0.3) { cx.globalAlpha = tw; var gx2 = x + hash(r * 9 + g + k) * bw, gy2 = y + hash(r * 5 + g * 3) * bh; cx.fillRect(gx2 - 1, gy2 - 4, 2, 8); cx.fillRect(gx2 - 4, gy2 - 1, 8, 2); }
  }
  cx.globalAlpha = 1;
  if (h < 0.16) {
    cx.fillStyle = '#ffe29a'; cx.beginPath(); cx.ellipse(mx, my, bw * 0.55, bh * 0.45, 0, 0, TAU); cx.fill();
    cx.fillStyle = '#fff3c9'; cx.beginPath(); cx.ellipse(mx - 3, my - 3, bw * 0.4, bh * 0.3, 0, 0, TAU); cx.fill();
    palm(mx - 10, my - 5, 1); palm(mx + 14, my + 9, 0.8);
  } else if (h < 0.32) {
    var hc2 = ['#ff4d6d', '#ffd23f', '#ffffff', '#7c3aed'][(h2 * 3.99) | 0];
    cx.strokeStyle = 'rgba(255,255,255,.55)'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(mx - 3, my + 26); cx.lineTo(mx - 6, my + 46); cx.moveTo(mx + 3, my + 26); cx.lineTo(mx + 6, my + 46); cx.stroke();
    cx.fillStyle = '#7b3f1d'; rr(cx, mx - 11, my - 6, 22, 34, 9); cx.fill();
    cx.fillStyle = hc2; rr(cx, mx - 8, my - 3, 16, 24, 7); cx.fill();
    cx.fillStyle = '#fff'; cx.beginPath(); cx.moveTo(mx, my - 4); cx.lineTo(mx, my + 14); cx.lineTo(mx + 13, my + 14); cx.fill();
    cx.fillStyle = hc2; cx.beginPath(); cx.moveTo(mx, my - 2); cx.lineTo(mx - 12, my + 14); cx.lineTo(mx, my + 14); cx.fill();
  } else if (h < 0.42) {
    cx.fillStyle = '#ffffff'; cx.beginPath(); cx.arc(mx, my, 7, 0, TAU); cx.fill();
    cx.fillStyle = '#ff3b4a'; cx.beginPath(); cx.arc(mx, my, 7, 0, Math.PI); cx.fill();
  } else if (h > 0.9) {
    var gxp = mx + Math.sin(T * 1.5 + r) * 16, gyp = my + Math.cos(T * 1.1 + r) * 8;
    cx.fillStyle = 'rgba(0,0,0,.18)'; cx.beginPath(); cx.ellipse(gxp + 8, gyp + 14, 9, 3, 0, 0, TAU); cx.fill();
    cx.strokeStyle = '#ffffff'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(gxp - 11, gyp - 3); cx.quadraticCurveTo(gxp - 5, gyp - 8 + Math.sin(T * 9) * 3, gxp, gyp); cx.quadraticCurveTo(gxp + 5, gyp - 8 + Math.sin(T * 9) * 3, gxp + 11, gyp - 3); cx.stroke();
  }
}
function neonItem(x, y, bw, bh, h, h2, r, k) {
  var nc = NEON[(h * 4.99) | 0], nc2 = NEON[(h2 * 4.99) | 0], wx, wy;
  cx.fillStyle = '#1d0f4d'; cx.fillRect(x + 5, y + 5, bw, bh);
  cx.fillStyle = '#140a30'; cx.fillRect(x, y, bw, bh);
  cx.strokeStyle = nc; cx.lineWidth = 2.5; cx.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
  cx.globalAlpha = 0.22; cx.lineWidth = 9; cx.strokeRect(x + 1, y + 1, bw - 2, bh - 2); cx.globalAlpha = 1;
  cx.globalCompositeOperation = 'lighter'; cx.fillStyle = hexA(nc, 0.08); cx.fillRect(x - 14, y - 14, bw + 28, bh + 28); cx.globalCompositeOperation = 'source-over';
  cx.fillStyle = nc2; cx.fillRect(x + bw * 0.2, y + bh * 0.4, bw * 0.6, 5);
  cx.globalAlpha = 0.3; cx.fillRect(x + bw * 0.2 - 3, y + bh * 0.4 - 3, bw * 0.6 + 6, 11); cx.globalAlpha = 1;
  for (wx = x + 7; wx < x + bw - 7; wx += 12) for (wy = y + 7; wy < y + bh - 7; wy += 12) {
    var hv = hash(wx * 7 + wy * 13 + r);
    if (hv > 0.5) { cx.fillStyle = hv > 0.8 ? nc : '#ffd23f'; cx.fillRect(wx, wy, 5, 5); }
  }
}
function decor(r, yT, o, hw) {
  var kd = o.t < 0.5 ? o.i : o.j, s, k, x, y, vx;
  var wn = (o.i === 2 ? 1 - o.t : 0) + (o.j === 2 && o.i !== 2 ? o.t : 0);
  if (kd === 2) {
    cx.strokeStyle = 'rgba(255,62,165,.2)'; cx.lineWidth = 1.5; cx.beginPath();
    cx.moveTo(-hw, yT); cx.lineTo(-RH - 26, yT); cx.moveTo(RH + 26, yT); cx.lineTo(hw, yT);
    cx.moveTo(-hw, yT + 50); cx.lineTo(-RH - 26, yT + 50); cx.moveTo(RH + 26, yT + 50); cx.lineTo(hw, yT + 50);
    for (vx = RH + 26; vx < hw; vx += 50) { cx.moveTo(vx, yT); cx.lineTo(vx, yT + 100); cx.moveTo(-vx, yT); cx.lineTo(-vx, yT + 100); }
    cx.stroke();
  }
  for (s = -1; s <= 1; s += 2) {
    if (kd !== 1) {
      cx.fillStyle = pc(o, 'walk'); cx.fillRect(s > 0 ? RH + 12 : -RH - 26, yT - 0.6, 14, 101.2);
      var lxp = s * (RH + 19), lyp = yT + 50;
      cx.fillStyle = '#4b5563'; cx.beginPath(); cx.arc(lxp, lyp, 3, 0, TAU); cx.fill();
      cx.globalCompositeOperation = 'lighter';
      cx.fillStyle = kd === 2 ? 'rgba(0,229,255,.3)' : 'rgba(255,225,140,' + (0.16 + 0.3 * wn) + ')';
      cx.beginPath(); cx.arc(lxp, lyp, kd === 2 ? 20 : 15, 0, TAU); cx.fill();
      cx.globalCompositeOperation = 'source-over';
    }
  }
  var avail = hw - (RH + 30);
  if (avail < 16) return;
  var cols = Math.min(4, 1 + Math.floor(avail / 120));
  for (s = -1; s <= 1; s += 2) for (k = 0; k < cols; k++) {
    var h = hash(r * 53 + k * 17 + (s > 0 ? 7 : 0) + kd * 1013), h2 = hash(((h * 65535) | 0) + r);
    var bw = 44 + h * 50, bh = 52 + h2 * 38, off = RH + 32 + k * 124 + h2 * 10;
    if (off > hw) continue;
    x = s > 0 ? off : -off - bw; y = yT + (100 - bh) / 2;
    if (kd === 0) cityItem(x, y, bw, bh, h, h2);
    else if (kd === 1) seaItem(x, y, bw, bh, h, h2, r, k);
    else neonItem(x, y, bw, bh, h, h2, r, k);
  }
}
function drawWorld() {
  var hw = W / (2 * S) + 6, r0 = Math.floor((R.dist - (VH - PY)) / 100) - 1, r1 = Math.ceil((R.dist + PY) / 100) + 1, r, o = { i: 0, j: 0, t: 0 }, i, y, n;
  for (r = r0; r <= r1; r++) {
    var d = r * 100, yT = PY - (d + 100 - R.dist);
    zoneAt(Math.max(0, d), o);
    cx.fillStyle = pc(o, 'side'); cx.fillRect(-hw, yT - 0.6, hw * 2, 101.2);
    decor(r, yT, o, hw);
  }
  zoneAt(R.dist, zo);
  var wC = (zo.i === 1 ? 1 - zo.t : 0) + (zo.j === 1 && zo.i !== 1 ? zo.t : 0);
  var wN = (zo.i === 2 ? 1 - zo.t : 0) + (zo.j === 2 && zo.i !== 2 ? zo.t : 0);
  curNight = wN; curCoast = wC;
  cx.fillStyle = pc(zo, 'road'); cx.fillRect(-RH - 12, 0, RH * 2 + 24, VH);
  var rg = cx.createLinearGradient(-RH, 0, RH, 0);
  rg.addColorStop(0, 'rgba(0,0,0,.24)'); rg.addColorStop(0.18, 'rgba(255,255,255,.02)'); rg.addColorStop(0.5, 'rgba(255,255,255,.08)');
  rg.addColorStop(0.82, 'rgba(255,255,255,.02)'); rg.addColorStop(1, 'rgba(0,0,0,.24)');
  cx.fillStyle = rg; cx.fillRect(-RH, 0, RH * 2, VH);
  cx.fillStyle = 'rgba(255,255,255,.035)'; cx.fillRect(-RH, 0, 80, VH); cx.fillRect(0, 0, 80, VH);
  cx.fillStyle = 'rgba(0,0,0,.07)';
  for (r = r0; r <= r1; r++) {
    var py = PY - (r * 100 + 100 - R.dist) + hash(r * 3 + 1) * 100;
    cx.fillRect(-150 + hash(r * 7 + 2) * 290, py, 26 + hash(r + 9) * 20, 30 + hash(r + 4) * 30);
  }
  cx.fillStyle = 'rgba(255,255,255,.07)'; cx.fillRect(-RH - 12, 0, 12, VH); cx.fillRect(RH, 0, 12, VH);
  var cA = pc(zo, 'curbA'), cB = pc(zo, 'curbB'), base = R.dist % 40;
  for (y = base - 40, n = 0; y < VH + 20; y += 20, n++) { cx.fillStyle = n % 2 ? cA : cB; cx.fillRect(RH - 1, y, 9, 20.5); cx.fillRect(-RH - 8, y, 9, 20.5); }
  cx.strokeStyle = pc(zo, 'edge'); cx.lineWidth = 4;
  for (i = -1; i <= 1; i += 2) { cx.beginPath(); cx.moveTo(i * (RH - 7), 0); cx.lineTo(i * (RH - 7), VH); cx.stroke(); }
  if (wN > 0.2) {
    cx.globalAlpha = 0.35 * wN; cx.lineWidth = 20;
    for (i = -1; i <= 1; i += 2) { cx.beginPath(); cx.moveTo(i * (RH - 7), 0); cx.lineTo(i * (RH - 7), VH); cx.stroke(); }
    cx.globalAlpha = 1;
  }
  cx.strokeStyle = pc(zo, 'line'); cx.lineWidth = 4; cx.setLineDash([34, 46]); cx.lineDashOffset = -(R.dist % 80);
  for (i = -80; i <= 80; i += 80) { cx.beginPath(); cx.moveTo(i, -80); cx.lineTo(i, VH + 80); cx.stroke(); }
  cx.setLineDash([]);
  var k0 = Math.floor((R.dist - (VH - PY)) / 700), k1 = Math.ceil((R.dist + PY) / 700), k;
  cx.strokeStyle = 'rgba(255,255,255,.3)'; cx.lineWidth = 5; cx.lineCap = 'round';
  for (k = k0; k <= k1; k++) {
    if (hash(k * 31) < 0.5) continue;
    var ay = PY - (k * 700 - R.dist), ax = LANES[(hash(k * 7) * 3.99) | 0];
    if (ay < -40 || ay > VH + 40) continue;
    cx.beginPath(); cx.moveTo(ax - 14, ay + 12); cx.lineTo(ax, ay - 6); cx.lineTo(ax + 14, ay + 12); cx.stroke();
  }
  if (wC > 0.3) {
    cx.globalAlpha = wC; cx.strokeStyle = '#f4f8ff'; cx.lineWidth = 3; cx.fillStyle = '#f4f8ff';
    for (i = -1; i <= 1; i += 2) {
      cx.beginPath(); cx.moveTo(i * (RH + 11), 0); cx.lineTo(i * (RH + 11), VH); cx.stroke();
      for (y = -(R.dist % 50); y < VH; y += 50) cx.fillRect(i * (RH + 11) - 2, y, 4, 8);
    }
    cx.globalAlpha = 1;
  }
  cx.fillStyle = 'rgba(8,8,10,.38)';
  for (i = 0; i < skids.length; i++) { cx.globalAlpha = clamp(skids[i].a, 0, 1); cx.fillRect(skids[i].x - 2, skids[i].y, 4, 14); }
  cx.globalAlpha = 1;
  return wN;
}
function drawClouds() {
  if (curNight > 0.7) return;
  var hw = W / (2 * S), span = hw * 2 + 360, i;
  cx.fillStyle = 'rgba(20,30,70,' + (0.1 * (1 - curNight)) + ')';
  for (i = 0; i < 5; i++) {
    var cxp = ((i * 211 + T * 18) % span) - hw - 180, cyp = ((i * 337 + R.dist * 0.12) % (VH + 400)) - 200;
    cx.beginPath(); cx.ellipse(cxp, cyp, 90 + i * 14, 48 + i * 8, 0, 0, TAU); cx.fill();
    cx.beginPath(); cx.ellipse(cxp + 60, cyp + 14, 60 + i * 8, 34, 0, 0, TAU); cx.fill();
  }
}
function drawPickup(p) {
  if (p.y < -40 || p.y > VH + 40) return;
  var wob = Math.sin(T * 6 + p.ph) * 0.15, tw = 0.5 + 0.5 * Math.sin(T * 8 + p.ph * 2);
  cx.save(); cx.translate(p.x, p.y); cx.rotate(wob); cx.scale(1.2, 1.2);
  cx.globalCompositeOperation = 'lighter'; cx.fillStyle = 'rgba(109,255,154,.3)'; cx.beginPath(); cx.arc(0, 0, 24, 0, TAU); cx.fill();
  cx.fillStyle = 'rgba(255,230,120,.18)'; cx.beginPath(); cx.arc(0, 0, 32, 0, TAU); cx.fill(); cx.globalCompositeOperation = 'source-over';
  cx.fillStyle = '#0f6b3a'; rr(cx, -13, -5, 26, 15, 3); cx.fill();
  cx.fillStyle = '#1fb75f'; rr(cx, -13, -9, 26, 15, 3); cx.fill();
  cx.fillStyle = '#7dffa8'; rr(cx, -10, -6, 20, 9, 2); cx.fill();
  cx.fillStyle = '#0f6b3a'; cx.font = '900 11px "Arial Black",Impact,sans-serif'; cx.textAlign = 'center'; cx.fillText('$', 0, 3);
  cx.fillStyle = 'rgba(255,255,255,' + tw + ')'; var ss = 3 + tw * 4;
  cx.fillRect(9 - 1, -10 - ss, 2, ss * 2); cx.fillRect(9 - ss, -10 - 1, ss * 2, 2);
  cx.restore();
}
function drawPlayer(c, x, y, ang, car, o) {
  c.save(); c.translate(x, y); c.rotate(ang);
  var i;
  if (!o.noRing) {
    var rcol = car.glow || car.body, pul = 0.3 + 0.08 * Math.sin(T * 6);
    c.globalCompositeOperation = 'lighter';
    var rg = c.createRadialGradient(0, 6, 8, 0, 6, 62); rg.addColorStop(0, hexA(rcol, pul)); rg.addColorStop(1, hexA(rcol, 0));
    c.fillStyle = rg; c.fillRect(-70, -64, 140, 140);
    c.globalCompositeOperation = 'source-over';
  }
  if (o.fever) {
    c.globalCompositeOperation = 'lighter';
    for (i = -3; i <= 3; i++) {
      var tl = 90 + Math.random() * 50 - Math.abs(i) * 8, tg = c.createLinearGradient(0, car.l / 2, 0, car.l / 2 + tl), hue = ((i + 3) * 50 + T * 120) % 360;
      tg.addColorStop(0, 'hsla(' + hue + ',100%,60%,.55)'); tg.addColorStop(1, 'hsla(' + hue + ',100%,60%,0)');
      c.fillStyle = tg; c.fillRect(i * 5.5 - 2.5 + Math.sin(T * 14 + i) * 2, car.l / 2 - 4, 5, tl);
    }
    var ag = c.createRadialGradient(0, 0, 10, 0, 0, 80); ag.addColorStop(0, 'rgba(255,210,63,.45)'); ag.addColorStop(1, 'rgba(255,210,63,0)');
    c.fillStyle = ag; c.fillRect(-90, -90, 180, 180);
    c.globalCompositeOperation = 'source-over';
  }
  drawVeh(c, car, o);
  if (o.brake) {
    c.globalCompositeOperation = 'lighter';
    for (i = -1; i <= 1; i += 2) {
      var bg2 = c.createRadialGradient(i * car.w * 0.3, car.l / 2, 2, i * car.w * 0.3, car.l / 2, 30);
      bg2.addColorStop(0, 'rgba(255,50,50,.85)'); bg2.addColorStop(1, 'rgba(255,50,50,0)');
      c.fillStyle = bg2; c.fillRect(i * car.w * 0.3 - 32, car.l / 2 - 32, 64, 64);
    }
    var bg3 = c.createLinearGradient(0, car.l / 2, 0, car.l / 2 + 70); bg3.addColorStop(0, 'rgba(255,40,40,.4)'); bg3.addColorStop(1, 'rgba(255,40,40,0)');
    c.fillStyle = bg3; c.fillRect(-car.w / 2, car.l / 2, car.w, 70);
    c.globalCompositeOperation = 'source-over';
  }
  if (o.fever) {
    c.strokeStyle = 'rgba(255,210,63,' + (0.55 + 0.3 * Math.sin(T * 12)) + ')'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(0, 0, car.w * 0.85, car.l * 0.68, 0, 0, TAU); c.stroke();
  }
  c.restore();
}
function drawHeli() {
  var h = R.heli; if (!h) return;
  var hx = h.sx * 0.5, hy = 46;
  cx.globalCompositeOperation = 'lighter';
  var bg = cx.createLinearGradient(hx, hy, h.sx, h.sy); bg.addColorStop(0, 'rgba(255,255,255,.28)'); bg.addColorStop(1, 'rgba(255,255,255,.08)');
  cx.fillStyle = bg; cx.beginPath(); cx.moveTo(hx - 4, hy); cx.lineTo(hx + 4, hy); cx.lineTo(h.sx + 62, h.sy); cx.lineTo(h.sx - 62, h.sy); cx.fill();
  cx.save(); cx.translate(h.sx, h.sy); cx.scale(1, 88 / 62);
  var sg = cx.createRadialGradient(0, 0, 4, 0, 0, 62); sg.addColorStop(0, 'rgba(255,255,255,' + (R.lit > 0.2 ? 0.55 : 0.4) + ')'); sg.addColorStop(1, 'rgba(255,255,255,0)');
  cx.fillStyle = sg; cx.beginPath(); cx.arc(0, 0, 62, 0, TAU); cx.fill(); cx.restore();
  cx.globalCompositeOperation = 'source-over';
  cx.save(); cx.translate(hx, hy);
  cx.fillStyle = 'rgba(0,0,0,.3)'; cx.beginPath(); cx.ellipse(6, 10, 15, 8, 0, 0, TAU); cx.fill();
  cx.fillStyle = '#2d3748'; cx.beginPath(); cx.ellipse(0, 0, 14, 8, 0, 0, TAU); cx.fill();
  cx.fillRect(-2, 6, 4, 22); cx.fillStyle = '#63b3ed'; cx.beginPath(); cx.ellipse(0, -3, 7, 4, 0, 0, TAU); cx.fill();
  cx.strokeStyle = 'rgba(220,220,230,.75)'; cx.lineWidth = 3; cx.rotate(T * 30);
  cx.beginPath(); cx.moveTo(-30, 0); cx.lineTo(30, 0); cx.moveTo(0, -30); cx.lineTo(0, 30); cx.stroke();
  cx.restore();
}
function render() {
  var k = DPR * S, i;
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#000'; cx.fillRect(0, 0, cv.width, cv.height);
  var sx = R.shake > 0 ? (Math.random() - 0.5) * R.shake : 0, sy = R.shake > 0 ? (Math.random() - 0.5) * R.shake : 0;
  cx.setTransform(k, 0, 0, k, DPR * W / 2 + sx * k, sy * k);
  var wNight = drawWorld(), car = CARS[save.selectedCar];
  drawClouds();
  for (i = 0; i < pickups.length; i++) drawPickup(pickups[i]);
  var all = traffic.slice().sort(function (a, b) { return a.y - b.y; });
  for (i = 0; i < all.length; i++) drawEnt(all[i]);
  for (i = 0; i < cops.length; i++) drawEnt(cops[i]);
  var fev = R.fever > 0, bob = state === 'title' ? Math.sin(T * 3) * 1.2 : 0;
  var spec = { kind: car.kind, w: car.w, l: car.l, body: car.body, roof: car.roof, stripe: car.stripe, spoiler: car.spoiler, scoop: car.scoop, glow: car.glow };
  if (wNight > 0.3) {
    cx.globalCompositeOperation = 'lighter';
    var hg = cx.createLinearGradient(0, Pl.y - 30, 0, Pl.y - 260); hg.addColorStop(0, 'rgba(255,246,201,' + 0.22 * wNight + ')'); hg.addColorStop(1, 'rgba(255,246,201,0)');
    cx.fillStyle = hg; cx.beginPath(); cx.moveTo(Pl.x - 12, Pl.y - 30); cx.lineTo(Pl.x + 12, Pl.y - 30); cx.lineTo(Pl.x + 70, Pl.y - 260); cx.lineTo(Pl.x - 70, Pl.y - 260); cx.fill();
    cx.globalCompositeOperation = 'source-over';
  }
  if (state === 'crashed' || state === 'over') {
    drawPlayer(cx, Pl.x, Pl.y, Pl.ang, spec, { wp: Pl.wp, driver: false, noRing: true });
    var d = R.driver;
    if (d && state === 'crashed') drawPerson(cx, d.x, d.y, d.t, 1.25);
    if (state === 'crashed') {
      cx.fillStyle = '#ffd23f'; cx.font = '900 18px "Arial Black",Impact,sans-serif'; cx.textAlign = 'center';
      for (i = 0; i < 4; i++) { var an = T * 6 + i * TAU / 4; cx.fillText('★', Pl.x + Math.cos(an) * 30, Pl.y - 36 + Math.sin(an) * 9); }
    }
  } else {
    drawPlayer(cx, Pl.x, Pl.y + bob, Pl.tilt, spec, { wp: Pl.wp, driver: true, flame: state === 'play' ? (fev ? 1 : clamp(R.speed / 900, 0.15, 0.5)) : 0.1, fever: fev, brake: R.braking && state === 'play' });
  }
  drawHeli();
  for (i = 0; i < fx.length; i++) {
    var f = fx[i], a = clamp(f.life / f.max, 0, 1);
    if (f.t === 0) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a; cx.fillStyle = f.col; cx.fillRect(f.x, f.y, f.sz, f.sz); cx.globalCompositeOperation = 'source-over'; }
    else if (f.t === 1) { cx.globalAlpha = a * 0.5; cx.fillStyle = f.col; cx.beginPath(); cx.arc(f.x, f.y, f.sz * (1.6 - a * 0.6), 0, TAU); cx.fill(); }
    else { cx.save(); cx.globalAlpha = a; cx.translate(f.x, f.y); cx.rotate(f.rot); cx.fillStyle = f.col; cx.fillRect(-f.sz, -f.sz * 0.35, f.sz * 2, f.sz * 0.7); cx.restore(); }
  }
  cx.globalAlpha = 1;
  cx.textAlign = 'center'; cx.lineJoin = 'round';
  var lim = W / (2 * S) - 80;
  for (i = 0; i < pops.length; i++) {
    var p = pops[i]; cx.globalAlpha = clamp(p.life / p.max * 1.6, 0, 1);
    cx.font = '900 ' + p.sz + 'px "Arial Black",Impact,sans-serif'; cx.lineWidth = 4; cx.strokeStyle = 'rgba(0,0,0,.75)';
    var px = clamp(p.x, -lim, lim); cx.strokeText(p.text, px, p.y); cx.fillStyle = p.col; cx.fillText(p.text, px, p.y);
  }
  cx.globalAlpha = 1;
  // screen-space overlays
  cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  zoneAt(R.dist, zo);
  var ta = lerp(PAL[zo.i].tint[3], PAL[zo.j].tint[3], zo.t);
  if (ta > 0) {
    var tc = [0, 1, 2].map(function (n) { return Math.round(lerp(PAL[zo.i].tint[n], PAL[zo.j].tint[n], zo.t)); });
    cx.fillStyle = 'rgba(' + tc.join(',') + ',' + ta + ')'; cx.fillRect(0, 0, W, H);
  }
  if (R.flash > 0) { cx.fillStyle = 'rgba(255,255,255,' + clamp(R.flash * 0.35, 0, 0.35) + ')'; cx.fillRect(0, 0, W, H); }
  if (curCoast > 0.1) {
    cx.globalCompositeOperation = 'lighter';
    var sunG = cx.createRadialGradient(W * 0.85, H * 0.06, 5, W * 0.85, H * 0.06, H * 0.55);
    sunG.addColorStop(0, 'rgba(255,190,90,' + 0.5 * curCoast + ')'); sunG.addColorStop(1, 'rgba(255,120,40,0)');
    cx.fillStyle = sunG; cx.fillRect(0, 0, W, H); cx.globalCompositeOperation = 'source-over';
  }
  if (curNight > 0.1) {
    cx.globalCompositeOperation = 'lighter';
    var nG1 = cx.createRadialGradient(0, H * 0.55, 5, 0, H * 0.55, H * 0.5), nG2 = cx.createRadialGradient(W, H * 0.25, 5, W, H * 0.25, H * 0.5);
    nG1.addColorStop(0, 'rgba(255,62,165,' + 0.2 * curNight + ')'); nG1.addColorStop(1, 'rgba(255,62,165,0)');
    nG2.addColorStop(0, 'rgba(0,229,255,' + 0.18 * curNight + ')'); nG2.addColorStop(1, 'rgba(0,229,255,0)');
    cx.fillStyle = nG1; cx.fillRect(0, 0, W, H); cx.fillStyle = nG2; cx.fillRect(0, 0, W, H); cx.globalCompositeOperation = 'source-over';
  }
  if (state === 'play' && R.stars >= 4) {
    cx.strokeStyle = 'rgba(255,255,255,.2)'; cx.lineWidth = 2; cx.beginPath();
    var n = R.stars === 5 ? 24 : 12;
    for (i = 0; i < n; i++) { var lx2 = Math.random() * W, ly = Math.random() * H, ll = rnd(60, 170); cx.moveTo(lx2, ly); cx.lineTo(lx2, ly + ll); }
    cx.stroke();
  }
  if (state === 'play' && R.stars >= 3) {
    var va = 0.07 * R.stars * (0.6 + 0.4 * Math.sin(T * 9)), g1 = cx.createLinearGradient(0, 0, W * 0.2, 0), g2 = cx.createLinearGradient(W, 0, W * 0.8, 0);
    g1.addColorStop(0, 'rgba(255,30,60,' + va + ')'); g1.addColorStop(1, 'rgba(255,30,60,0)');
    g2.addColorStop(0, 'rgba(50,100,255,' + va + ')'); g2.addColorStop(1, 'rgba(50,100,255,0)');
    cx.fillStyle = g1; cx.fillRect(0, 0, W * 0.2, H); cx.fillStyle = g2; cx.fillRect(W * 0.8, 0, W * 0.2, H);
  }
  if (state === 'garage') renderGaragePreview();
}
function renderGaragePreview() {
  var c = CARS[gIdx], un = save.unlockedCars.indexOf(gIdx) >= 0;
  gx.setTransform(1, 0, 0, 1, 0, 0); gx.clearRect(0, 0, 240, 280);
  var bg = gx.createRadialGradient(120, 140, 10, 120, 140, 160); bg.addColorStop(0, '#3a4256'); bg.addColorStop(1, '#10131c');
  gx.fillStyle = bg; gx.fillRect(0, 0, 240, 280);
  gx.fillStyle = 'rgba(255,255,255,.12)'; for (var i = 0; i < 5; i++) gx.fillRect(116, ((T * 60) % 56) + i * 56 - 56, 8, 28);
  gx.save(); gx.translate(120, 140); gx.rotate(Math.sin(T * 0.8) * 0.45 - 0.2); gx.scale(1.9, 1.9);
  drawVeh(gx, c, { wp: T * 30, driver: true });
  gx.restore();
  if (!un) { gx.fillStyle = 'rgba(0,0,0,.55)'; gx.fillRect(0, 0, 240, 280); gx.fillStyle = '#fff'; gx.font = '900 18px "Arial Black",Impact,sans-serif'; gx.textAlign = 'center'; gx.fillText('LOCKED  $' + c.p, 120, 148); }
}

/* ---------- loop / pause ---------- */
function frame(ts) {
  raf = requestAnimationFrame(frame);
  var dt;
  if (!last) { last = ts; dt = 0.016; } else dt = Math.min(0.05, (ts - last) / 1000);
  last = ts;
  if (!(dt > 0)) dt = 0.016;
  tick(dt); render();
}
function pauseGame() {
  if (paused) return; paused = true;
  if (raf) { cancelAnimationFrame(raf); raf = 0; }
  keys.l = keys.r = keys.b = 0; drag = false; padBrake = false; $('btnBrake').classList.remove('on'); AU.suspend();
}
function resumeGame() {
  if (!paused) return; paused = false; last = 0; AU.resume();
  if (!raf) raf = requestAnimationFrame(frame);
}
YT.onPause(pauseGame); YT.onResume(resumeGame);

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2); W = Math.max(1, window.innerWidth); H = Math.max(1, window.innerHeight);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  S = Math.min(H / 760, W / 350); VH = H / S; PY = VH * 0.74;
  if (state === 'title' || state === 'garage') Pl.y = PY;
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);

/* ---------- input & buttons ---------- */
var app = $('app');
document.addEventListener('pointerdown', function () { AU.unlock(); }, true);
app.addEventListener('pointerdown', function (e) {
  if (state !== 'play' || drag || (e.target.closest && e.target.closest('button'))) return;
  drag = true; dragId = e.pointerId; lx = e.clientX; try { app.setPointerCapture(e.pointerId); } catch (_) {}
});
app.addEventListener('pointermove', function (e) {
  if (!drag || state !== 'play' || e.pointerId !== dragId) return;
  Pl.tx = clamp(Pl.tx + (e.clientX - lx) / S * 1.25, -TXM, TXM); lx = e.clientX;
});
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { app.addEventListener(ev, function (e) { if (e.pointerId === dragId) drag = false; }); });
app.addEventListener('contextmenu', function (e) { e.preventDefault(); });
var bb = $('btnBrake');
bb.addEventListener('pointerdown', function (e) { padBrake = true; bb.classList.add('on'); AU.unlock(); e.preventDefault(); });
['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture'].forEach(function (ev) { bb.addEventListener(ev, function () { padBrake = false; bb.classList.remove('on'); }); });
window.addEventListener('keydown', function (e) {
  AU.unlock();
  var k = e.key;
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') { keys.l = 1; e.preventDefault(); }
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') { keys.r = 1; e.preventDefault(); }
  else if (k === 'ArrowDown' || k === 's' || k === 'S' || (k === ' ' && state === 'play')) { keys.b = 1; e.preventDefault(); }
  else if ((k === 'Enter' || k === ' ') && !e.repeat && !(document.activeElement && document.activeElement.tagName === 'BUTTON')) {
    if (state === 'title') { startRun(); e.preventDefault(); }
    else if (state === 'over' && !busy) { playAgain(); e.preventDefault(); }
  }
});
window.addEventListener('keyup', function (e) {
  var k = e.key;
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.l = 0;
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.r = 0;
  else if (k === 'ArrowDown' || k === 's' || k === 'S' || k === ' ') keys.b = 0;
});

function playAgain() {
  if (busy) return;
  if (overCount > 0 && overCount % 3 === 0 && lastAdAt !== overCount) {
    lastAdAt = overCount; setBusy(true);
    YT.interstitial().then(function () { setBusy(false); startRun(); });
  } else startRun();
}
$('btnPlay').onclick = function () { startRun(); };
$('btnGarage').onclick = function () { AU.click(); openGarage(); };
$('btnMusic').onclick = function () { save.music = !save.music; AU.setMusic(save.music); AU.click(); refreshTitle(); persist(); };
$('gPrev').onclick = function () { gIdx = (gIdx + CARS.length - 1) % CARS.length; AU.click(); renderGarage(); };
$('gNext').onclick = function () { gIdx = (gIdx + 1) % CARS.length; AU.click(); renderGarage(); };
$('gBack').onclick = function () { AU.click(); openTitle(); };
$('gAction').onclick = function () {
  var c = CARS[gIdx];
  if (save.unlockedCars.indexOf(gIdx) < 0) {
    if (save.cash < c.p) return;
    save.cash -= c.p; save.unlockedCars.push(gIdx); AU.coin(); toast(c.n + ' unlocked!');
  }
  save.selectedCar = gIdx; Pl = newPlayer(); AU.click(); persist(); renderGarage();
};
$('btnMenu').onclick = function () { if (!busy) { AU.click(); openTitle(); } };
$('btnAgain').onclick = playAgain;
$('btnRevive').onclick = function () {
  if (busy || R.reviveUsed) return; setBusy(true);
  YT.rewarded('revive-nitro-shield-v1').then(function (ok) {
    setBusy(false);
    if (ok) revive(); else toast('No ad available right now');
  });
};
$('btnDouble').onclick = function () {
  if (busy || R.doubled) return; setBusy(true);
  YT.rewarded('double-run-cash-v1').then(function (ok) {
    setBusy(false);
    if (ok) { R.doubled = true; save.cash += R.cash; persist(); AU.coin(); showOver(); } else toast('No ad available right now');
  });
};

/* ---------- boot ---------- */
(function boot() {
  resize(); Pl = newPlayer(); R = newRun(); render();
  YT.firstFrameReady();
  YT.getLanguage().then(function (l) { try { document.documentElement.lang = l; } catch (e) {} });
  raf = requestAnimationFrame(frame);
  var loaded = YT.load().then(function (d) {
    if (state === 'title' && runsPlayed === 0) { applySave(d); Pl = newPlayer(); refreshTitle(); }
  }, function () {});
  var timeout = new Promise(function (res) { setTimeout(res, 2500); });
  Promise.race([loaded, timeout]).then(function () {
    ensureMissions(); AU.setMusic(save.music); refreshTitle(); show('title');
    YT.gameReady();
  });
})();
})();
