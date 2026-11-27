/* Highway Heat - 100% procedural Web Audio. All nodes route through one master GainNode
   that is driven only by the YouTube Playables audio state (ytgame-wrapper.js).
   Three music tracks (one per zone), ambient layers (wind, ocean, neon drone, gulls) and cartoon SFX. */
(function (g) {
  'use strict';
  var ctx = null, master, sfx, mus, amb, padBus, leadBus, dly, noise;
  var ytOn = true, musicOn = true, paused = false, stars = 1, zone = 0, pend = 0;
  var eo1, eo2, ef, eg, so, sg, sf, wf, wg, og, dg;
  var step = 0, nextT = 0;

  var TEMPO = [116, 98, 126];
  var ROOT = [[48, 53, 45, 55], [41, 40, 38, 36], [45, 41, 48, 43]];
  var IV = [
    [[0, 4, 7], [0, 4, 7], [0, 3, 7], [0, 4, 7]],
    [[0, 4, 7, 11], [0, 3, 7, 10], [0, 3, 7, 10], [0, 4, 7, 11]],
    [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]]
  ];
  var KICK = [[1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1], [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0], [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]];
  var BASS = [[1, 0, 0, 1, 0, 0, 2, 0, 1, 0, 1, 0, 0, 3, 0, 2], [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 3, 0, 0, 0, 0, 0], [1, 0, 1, 0, 2, 0, 1, 0, 1, 0, 1, 0, 2, 0, 3, 0]];
  var PENT = [[0, 2, 4, 7, 9], [0, 2, 4, 7, 9], [0, 3, 5, 7, 10]];
  var MBASE = [72, 72, 69];
  var MEL = [
    [4, -1, 2, -1, 3, 2, -1, 0, 4, -1, 5, -1, 3, -1, 2, -1],
    [2, -1, -1, -1, 4, -1, -1, 3, -1, -1, 2, -1, 0, -1, -1, -1],
    [0, -1, 2, -1, 3, -1, 2, -1, 0, -1, 2, 3, 4, -1, 3, -1]
  ];
  var ARP = [0, 2, 1, 3, 2, 4, 3, 1];

  function mtof(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function sd() { return 60 / TEMPO[zone] / 4; }
  function clamp(v, a, b) { v = +v; if (v !== v) return a; return v < a ? a : v > b ? b : v; }
  function pent(z, i) { var p = PENT[z]; return MBASE[z] + p[i % 5] + 12 * Math.floor(i / 5); }

  function ensure() {
    if (ctx) return true;
    var AC = g.AudioContext || g.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch (e) { ctx = null; return false; }
    master = ctx.createGain(); master.gain.value = ytOn ? 0.9 : 0; master.connect(ctx.destination);
    sfx = ctx.createGain(); sfx.gain.value = 0.85; sfx.connect(master);
    mus = ctx.createGain(); mus.gain.value = musicOn ? 0.34 : 0; mus.connect(master);
    amb = ctx.createGain(); amb.gain.value = musicOn ? 1 : 0; amb.connect(sfx); // background ambience, follows the music toggle
    padBus = ctx.createGain(); padBus.connect(mus);
    leadBus = ctx.createGain(); leadBus.connect(mus);
    dly = ctx.createDelay(1); dly.delayTime.value = 0.3;
    var fb = ctx.createGain(); fb.gain.value = 0.34; var wet = ctx.createGain(); wet.gain.value = 0.38;
    leadBus.connect(dly); dly.connect(fb); fb.connect(dly); dly.connect(wet); wet.connect(mus);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var d = noise.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // engine
    eo1 = ctx.createOscillator(); eo1.type = 'sawtooth';
    eo2 = ctx.createOscillator(); eo2.type = 'square';
    ef = ctx.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 400;
    eg = ctx.createGain(); eg.gain.value = 0;
    eo1.connect(ef); eo2.connect(ef); ef.connect(eg); eg.connect(sfx);
    eo1.start(); eo2.start();
    // siren
    so = ctx.createOscillator(); so.type = 'triangle'; so.frequency.value = 700;
    sf = ctx.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 2400;
    sg = ctx.createGain(); sg.gain.value = 0;
    so.connect(sf); sf.connect(sg); sg.connect(sfx);
    so.start();
    // ambience: wind, ocean (LFO-swelled), neon drone
    var n1 = ctx.createBufferSource(); n1.buffer = noise; n1.loop = true;
    wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 900; wf.Q.value = 0.4;
    wg = ctx.createGain(); wg.gain.value = 0;
    n1.connect(wf); wf.connect(wg); wg.connect(amb); n1.start();
    var n2 = ctx.createBufferSource(); n2.buffer = noise; n2.loop = true;
    var of = ctx.createBiquadFilter(); of.type = 'lowpass'; of.frequency.value = 450;
    var wm = ctx.createGain(); wm.gain.value = 0.5;
    og = ctx.createGain(); og.gain.value = 0;
    var lfo = ctx.createOscillator(); lfo.frequency.value = 0.14;
    var ld = ctx.createGain(); ld.gain.value = 0.5;
    lfo.connect(ld); ld.connect(wm.gain);
    n2.connect(of); of.connect(wm); wm.connect(og); og.connect(amb); n2.start(); lfo.start();
    dg = ctx.createGain(); dg.gain.value = 0; dg.connect(amb);
    var d1 = ctx.createOscillator(); d1.frequency.value = 55;
    var d2 = ctx.createOscillator(); d2.frequency.value = 55.7;
    var d3 = ctx.createOscillator(); d3.type = 'triangle'; d3.frequency.value = 110;
    d1.connect(dg); d2.connect(dg); d3.connect(dg); d1.start(); d2.start(); d3.start();
    nextT = ctx.currentTime + 0.1;
    return true;
  }
  function unlock() {
    if (!ensure()) return;
    if (ctx.state === 'suspended' && !paused) { try { ctx.resume(); } catch (e) {} }
  }
  function setYouTubeAudio(on) {
    ytOn = !!on;
    if (!ctx) return;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(ytOn ? 0.9 : 0, ctx.currentTime);
  }
  function setMusic(on) {
    musicOn = !!on;
    if (ctx) {
      mus.gain.setTargetAtTime(musicOn ? 0.34 : 0, ctx.currentTime, 0.05);
      amb.gain.setTargetAtTime(musicOn ? 1 : 0, ctx.currentTime, 0.05);
    }
  }
  function suspend() { paused = true; if (ctx) { try { ctx.suspend(); } catch (e) {} } }
  function resume() { paused = false; if (ctx) { try { ctx.resume(); } catch (e) {} } }

  function noiseHit(delay, dur, type, f0, f1, q, vol, bus) {
    if (!ctx) return;
    var t = ctx.currentTime + (delay || 0);
    var s = ctx.createBufferSource(); s.buffer = noise;
    var f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    var gn = ctx.createGain();
    gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(gn); gn.connect(bus || sfx);
    s.start(t, Math.random() * 0.5, dur + 0.05);
  }
  function tone(delay, f0, f1, dur, type, vol, bus, cut) {
    if (!ctx) return;
    var t = ctx.currentTime + (delay || 0);
    var o = ctx.createOscillator(); o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    var gn = ctx.createGain();
    gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(vol, t + 0.008);
    gn.gain.exponentialRampToValueAtTime(0.001, t + dur);
    var out = gn;
    o.connect(gn);
    if (cut) { var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; gn.connect(f); out = f; }
    out.connect(bus || sfx);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function padVoice(d, f, dur) {
    var t = ctx.currentTime + d, vol = zone === 1 ? 0.05 : 0.035;
    var fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = zone === 1 ? 1100 : 900;
    var gn = ctx.createGain();
    gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(vol, t + 0.35);
    gn.gain.setValueAtTime(vol, t + dur - 0.3); gn.gain.linearRampToValueAtTime(0.0001, t + dur);
    fl.connect(gn); gn.connect(padBus);
    for (var k = -1; k <= 1; k += 2) {
      var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = k * 7;
      o.connect(fl); o.start(t); o.stop(t + dur + 0.05);
    }
  }
  function duck(t) { padBus.gain.setValueAtTime(0.35, t); padBus.gain.linearRampToValueAtTime(1, t + 0.2); }

  /* --- music: scheduled from the game loop so it halts with pause --- */
  function schedule(s, t) {
    var d = t - ctx.currentTime, st = s & 15, bar = (s >> 4) & 3, z = zone, i;
    var cr = ROOT[z][bar], iv = IV[z][bar], u = sd();
    if (KICK[z][st]) { tone(d, 150, 42, 0.14, 'sine', 0.55, mus); if (z !== 1) duck(t); }
    if (st === 4 || st === 12) {
      noiseHit(d, 0.13, 'bandpass', 1900, 1500, 0.8, z === 1 ? 0.09 : 0.16, mus);
      if (z !== 1) tone(d, 220, 160, 0.08, 'triangle', 0.08, mus);
    }
    if (z === 0 ? st % 2 === 0 : st % 4 === 2) noiseHit(d, z === 2 ? 0.09 : 0.04, 'highpass', 7500, 7500, 0.7, z === 2 ? 0.07 : 0.05, mus);
    if (stars >= 4 && st % 2 === 1) noiseHit(d, 0.03, 'highpass', 9000, 9000, 0.7, 0.035, mus);
    var b = BASS[z][st];
    if (b) {
      var f = mtof(cr + (b === 2 ? 12 : b === 3 ? 7 : 0));
      tone(d, f, f * 0.99, u * (z === 1 ? 3.2 : 1.7), z === 1 ? 'triangle' : 'sawtooth', z === 1 ? 0.28 : 0.2, mus, z === 2 ? 800 : 600);
    }
    if (st === 0) for (i = 0; i < iv.length; i++) padVoice(d, mtof(cr + 24 + iv[i]), u * 16);
    var arpOn = z !== 0 || stars >= 2;
    if (arpOn && (st % 2 === 0 || (z === 2 && stars >= 3))) {
      var ix = ARP[(s >> 1) % 8], af = mtof(cr + iv[ix % iv.length] + 12 + 12 * Math.floor(ix / iv.length));
      tone(d, af, af, u * 1.4, z === 0 ? 'square' : z === 1 ? 'triangle' : 'sawtooth', z === 0 ? 0.04 : z === 1 ? 0.09 : 0.045, leadBus, z === 2 ? 2000 : 2800);
    }
    var m = MEL[z][st];
    if (m >= 0 && (z === 1 || stars >= 2) && (z === 1 || (bar & 1) === 1 || stars >= 3)) {
      var mf = mtof(pent(z, m));
      tone(d, mf, mf, u * 2.2, z === 2 ? 'sawtooth' : 'triangle', 0.08, leadBus, 3200);
    }
  }
  function tick() {
    if (!ctx || paused) return;
    var now = ctx.currentTime;
    if (!musicOn) { nextT = now + 0.05; return; }
    if (nextT < now - 0.4) nextT = now + 0.05;
    while (nextT < now + 0.25) {
      if ((step & 15) === 0 && pend !== zone) { zone = pend; dly.delayTime.setValueAtTime(sd() * 3, nextT); }
      schedule(step, nextT); nextT += sd(); step++;
    }
  }
  function setZone(z) { pend = clamp(z, 0, 2) | 0; }
  function setIntensity(s) { stars = s | 0; }

  /* --- continuous voices --- */
  function engine(speedNorm, nitro, on) {
    if (!ctx) return;
    var t = ctx.currentTime, f = 42 + clamp(speedNorm, 0, 1.3) * 95 + (nitro ? 30 : 0);
    eo1.frequency.setTargetAtTime(f, t, 0.05);
    eo2.frequency.setTargetAtTime(f * 0.5, t, 0.05);
    ef.frequency.setTargetAtTime(260 + speedNorm * 900 + (nitro ? 700 : 0), t, 0.08);
    eg.gain.setTargetAtTime(on ? 0.13 + speedNorm * 0.05 : 0, t, 0.08);
  }
  function siren(level, rate) {
    if (!ctx) return;
    var t = ctx.currentTime;
    var dop = 343 / (343 - clamp(rate, -400, 400) * 0.12);
    so.frequency.setTargetAtTime((760 + 260 * Math.sin(t * 6.4)) * dop, t, 0.02);
    sg.gain.setTargetAtTime(clamp(level, 0, 1) * 0.085, t, 0.1);
  }
  function ambient(speedNorm, wCoast, wNight) {
    if (!ctx || paused) return;
    var t = ctx.currentTime, sn = clamp(speedNorm, 0, 1.3);
    wg.gain.setTargetAtTime(0.02 + sn * 0.1, t, 0.2);
    wf.frequency.setTargetAtTime(500 + sn * 1400, t, 0.2);
    og.gain.setTargetAtTime(clamp(wCoast, 0, 1) * 0.11, t, 0.4);
    dg.gain.setTargetAtTime(clamp(wNight, 0, 1) * 0.05, t, 0.4);
    if (musicOn) {
      if (zone === 1 && Math.random() < 0.0014) gull();
      if (zone === 0 && Math.random() < 0.0009) honk(true, 0.035, amb);
    }
  }

  /* --- one-shots --- */
  function screech() { noiseHit(0, 0.26, 'bandpass', 2300, 1700, 9, 0.13); }
  function crash() {
    noiseHit(0, 0.55, 'lowpass', 1400, 120, 0.7, 0.55);
    tone(0, 110, 32, 0.45, 'sine', 0.6);
    tone(0.02, 420, 180, 0.2, 'square', 0.12, sfx, 1800);
    tone(0.09, 310, 140, 0.25, 'sawtooth', 0.1, sfx, 1500);
  }
  function sting() { tone(0.2, 1500, 180, 0.6, 'triangle', 0.13); tone(0.05, 300, 90, 0.14, 'square', 0.14, sfx, 1500); }
  function smash() { noiseHit(0, 0.22, 'highpass', 900, 400, 0.8, 0.3); tone(0, 220, 70, 0.16, 'square', 0.22, sfx, 1600); }
  function coin() { tone(0, 988, 988, 0.08, 'triangle', 0.2); tone(0.06, 1319, 1319, 0.1, 'triangle', 0.2); tone(0.12, 1976, 1976, 0.16, 'triangle', 0.18); }
  function whoosh() { noiseHit(0, 0.32, 'bandpass', 350, 2600, 1.4, 0.2); }
  function fever() {
    tone(0, 180, 1100, 0.7, 'sawtooth', 0.14, sfx, 2600); noiseHit(0, 0.6, 'bandpass', 300, 3000, 1, 0.15);
    for (var i = 0; i < 5; i++) tone(0.35 + i * 0.07, 784 * Math.pow(1.26, i), 784 * Math.pow(1.26, i), 0.12, 'square', 0.07, sfx, 3000);
  }
  function click() { tone(0, 700, 520, 0.06, 'square', 0.1, sfx, 2000); }
  function alert() { tone(0, 520, 520, 0.1, 'square', 0.12, sfx, 1800); tone(0.14, 660, 660, 0.14, 'square', 0.12, sfx, 1800); }
  function honk(low, vol, bus) {
    vol = vol || 0.11; var f = low ? 170 : 380;
    tone(0, f, f * 0.97, 0.2, 'square', vol, bus || sfx, 1400); tone(0, f * 1.26, f * 1.22, 0.2, 'square', vol * 0.8, bus || sfx, 1400);
  }
  function gull() { tone(0, 1900, 2700, 0.1, 'sine', 0.05); tone(0.12, 2600, 1700, 0.16, 'sine', 0.05); }
  function levelup() { var n = [523, 659, 784, 1047]; for (var i = 0; i < n.length; i++) tone(i * 0.07, n[i], n[i], 0.12, 'square', 0.1, sfx, 2600); }
  function fanfare() {
    var n = [523, 659, 784, 1047, 1319];
    for (var i = 0; i < n.length; i++) tone(i * 0.08, n[i], n[i], 0.2, 'triangle', 0.15, sfx, 3200);
    tone(0.4, 1047, 1047, 0.5, 'square', 0.06, sfx, 2400);
  }

  g.HHAudio = {
    unlock: unlock, setYouTubeAudio: setYouTubeAudio, setMusic: setMusic, isMusicOn: function () { return musicOn; },
    setIntensity: setIntensity, setZone: setZone, suspend: suspend, resume: resume, tick: tick,
    engine: engine, siren: siren, ambient: ambient,
    screech: screech, crash: crash, sting: sting, smash: smash, coin: coin, whoosh: whoosh, fever: fever,
    click: click, alert: alert, honk: honk, levelup: levelup, fanfare: fanfare
  };

  if (g.HHYT) {
    setYouTubeAudio(g.HHYT.isAudioEnabled());
    g.HHYT.onAudioChange(setYouTubeAudio);
  }
})(window);
