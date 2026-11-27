/* Highway Heat - YouTube Playables SDK wrapper.
   Every ytgame call is guarded; outside YouTube the game runs on localStorage + no-op ads. */
(function (g) {
  'use strict';
  var yt = (typeof ytgame !== 'undefined') ? ytgame : null;
  var inPlayables = !!(yt && yt.IN_PLAYABLES_ENV);
  var KEY = 'highway-heat-save-v1';
  var MAX_SAVE = 400000; // far below the 3 MiB platform limit
  var cbs = { pause: [], resume: [], audio: [] };
  var audioOn = true, ffSent = false, readySent = false;

  function emit(name, arg) {
    for (var i = 0; i < cbs[name].length; i++) { try { cbs[name][i](arg); } catch (e) {} }
  }
  function parse(s) {
    if (typeof s !== 'string' || !s.trim()) return null;
    try { var o = JSON.parse(s); return (o && typeof o === 'object') ? o : null; } catch (e) { return null; }
  }
  function localRead() { try { return parse(g.localStorage.getItem(KEY)); } catch (e) { return null; } }
  function localWrite(s) { try { g.localStorage.setItem(KEY, s); return true; } catch (e) { return false; } }

  if (inPlayables) {
    try { audioOn = yt.system.isAudioEnabled() !== false; } catch (e) {}
    try { yt.system.onAudioEnabledChange(function (v) { audioOn = !!v; emit('audio', audioOn); }); } catch (e) {}
    try { yt.system.onPause(function () { emit('pause'); }); } catch (e) {}
    try { yt.system.onResume(function () { emit('resume'); }); } catch (e) {}
  } else {
    document.addEventListener('visibilitychange', function () { emit(document.hidden ? 'pause' : 'resume'); });
  }

  g.HHYT = {
    inPlayables: inPlayables,
    onPause: function (f) { cbs.pause.push(f); },
    onResume: function (f) { cbs.resume.push(f); },
    onAudioChange: function (f) { cbs.audio.push(f); },
    isAudioEnabled: function () { return audioOn; },
    firstFrameReady: function () {
      if (ffSent) return; ffSent = true;
      if (inPlayables) { try { yt.game.firstFrameReady(); } catch (e) {} }
    },
    gameReady: function () {
      if (readySent) return; readySent = true;
      if (inPlayables) { try { yt.game.gameReady(); } catch (e) {} }
    },
    load: function () {
      if (!inPlayables) return Promise.resolve(localRead());
      return Promise.resolve().then(function () { return yt.game.loadData(); })
        .then(parse, function () { return null; });
    },
    save: function (obj) {
      var s;
      try { s = JSON.stringify(obj); } catch (e) { return Promise.resolve(false); }
      if (s.length > MAX_SAVE) return Promise.resolve(false);
      if (!inPlayables) return Promise.resolve(localWrite(s));
      return Promise.resolve().then(function () { return yt.game.saveData(s); })
        .then(function () { return true; }, function () { return false; });
    },
    sendScore: function (v) {
      if (!inPlayables) return;
      try {
        Promise.resolve(yt.engagement.sendScore({ value: Math.floor(v) })).catch(function () {});
      } catch (e) {}
    },
    getLanguage: function () {
      var fb = (g.navigator && g.navigator.language) || 'en';
      if (!inPlayables) return Promise.resolve(fb);
      return Promise.resolve().then(function () { return yt.system.getLanguage(); })
        .then(function (l) { return l || fb; }, function () { return fb; });
    },
    /* Resolves true only if the player earned the reward. Never rejects. */
    rewarded: function (rewardId) {
      if (inPlayables) {
        return Promise.resolve().then(function () { return yt.ads.requestRewardedAd(rewardId); })
          .then(function (r) { return r === true; }, function () { return false; });
      }
      /* Local dev only: simulate a short ad so the flow can be tested in a browser. */
      return new Promise(function (res) { setTimeout(function () { res(true); }, 700); });
    },
    /* Never rejects; gameplay continues if the ad fails to fill. */
    interstitial: function () {
      if (!inPlayables) return Promise.resolve();
      return Promise.resolve().then(function () { return yt.ads.requestInterstitialAd(); })
        .then(function () {}, function () {});
    }
  };
})(window);
