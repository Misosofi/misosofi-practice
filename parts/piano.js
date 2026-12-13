/* ===== MISOSOFI 部品箱：本物のピアノ音 =====
   30個の録音（短3度ごと）を少しずらして88鍵すべてを鳴らす。
   使い方：MisoPiano.base = "../misosofi-parts/"; MisoPiano.play(60) // まん中のド
   どのアプリでも同じファイルを読み込む（1か所直せば全部のアプリが新しくなる）。 */
(function () {
  const P = {
    base: (document.currentScript && document.currentScript.src.replace(/piano\.js(\?.*)?$/, "")) || "",
    ctx: null, buf: {}, loading: null, names: []
  };
  const L = ["C", "Ds", "Fs", "A"];
  P.names.push(["A0", 21]);
  for (let o = 1; o <= 7; o++) L.forEach((n, i) => P.names.push([n + o, 12 * (o + 1) + i * 3]));
  P.names.push(["C8", 108]);

  P.ac = function () {
    if (!P.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; P.ctx = new AC(); }
    /* iPhone：マイクの あとなどに「interrupted（とまった まま）」に なることが ある → いつでも うごかしなおす */
    if (P.ctx.state !== "running") P.ctx.resume().catch(() => { });
    return P.ctx;
  };
  /* それでも うごかないときは、タップの たびに あたらしく つくりなおす（よみこんだ おとは そのまま つかえる） */
  /* 2026-12-13：つくりなおしは「マイクを つかっていない とき」「5びょうに 1かい まで」。
     まえは タップの たびに つくりなおして、よみこみ とちゅうの ピアノの おとや マイクが こわれて「おとが でない」ことが あった */
  let lastNew = 0;
  P.revive = function () {
    const c = P.ctx; if (!c || c.state === "running") return;
    c.resume().catch(() => { });
    setTimeout(() => {
      if (P.ctx !== c || c.state === "running") return;
      if (window.MisoListen && MisoListen.running) return;
      if (Date.now() - lastNew < 5000) return;
      lastNew = Date.now(); const AC = window.AudioContext || window.webkitAudioContext;
      try { c.close(); } catch (e) { } P.ctx = new AC(); P.ctx.resume().catch(() => { });
    }, 400);
  };
  ["pointerdown", "touchend", "click"].forEach(ev => document.addEventListener(ev, () => P.revive(), true));
  /* 先に読み込んでおく（最初のタップで呼ぶと遅れない） */
  P.load = function () {
    const c = P.ac(); if (!c) return Promise.resolve();
    if (P.loading) return P.loading;
    /* よめなかった おとが あったら、すこし あとで もういちど よむ（まえは いちど しっぱい すると ずっと ならなかった） */
    P.loading = Promise.all(P.names.filter(([n, m]) => !P.buf[m]).map(([n, m]) =>
      fetch(P.base + "piano/" + n + ".mp3").then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })
        .then(a => new Promise((ok, no) => (P.ac() || c).decodeAudioData(a, ok, no))).then(b => { P.buf[m] = b; }).catch(() => { })))
      .then(() => { if (Object.keys(P.buf).length < P.names.length) setTimeout(() => { P.loading = null; }, 3000); });
    return P.loading;
  };
  P.ready = () => Object.keys(P.buf).length > 0;
  /* midi: 60 = まん中のド。when: 何秒後。dur: 長さ。vol: 0〜1 */
  P.play = function (midi, when = 0, dur = 1.1, vol = 0.35) {
    const c = P.ac(); if (!c) return; if (!P.loading) P.load();
    const keys = Object.keys(P.buf).map(Number);
    /* ピアノの おとが まだ よめていない ときも、だまらない（やわらかい でんしおんで かわりに ならす） */
    if (!keys.length) return P.soft(midi, when, dur, vol);
    let best = keys[0]; keys.forEach(k => { if (Math.abs(k - midi) < Math.abs(best - midi)) best = k; });
    const t0 = c.currentTime + when, src = c.createBufferSource(), g = c.createGain();
    src.buffer = P.buf[best]; src.playbackRate.value = Math.pow(2, (midi - best) / 12);
    const v = Math.min(1, vol * 2.6 * P.boost()), hold = Math.max(0.25, dur);
    g.gain.setValueAtTime(v, t0); g.gain.setValueAtTime(v, t0 + hold); g.gain.exponentialRampToValueAtTime(0.0001, t0 + hold + 0.35);
    src.connect(g); g.connect(c.destination); src.start(t0); src.stop(t0 + hold + 0.4);
  };
  /* マイクで きいている あいだは iPhone の スピーカーの おとが ちいさく なるので、すこし おおきく */
  P.boost = () => (window.MisoListen && MisoListen.running) ? 1.6 : 1;
  P.soft = function (midi, when = 0, dur = 1, vol = .3) {
    const c = P.ac(); if (!c) return; const t0 = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = "triangle"; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    const v = Math.min(.8, vol * 1.4 * P.boost()); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + .01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(.3, dur) + .3);
    o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + Math.max(.3, dur) + .35);
  };
  /* いくつかの音を同時に（和音・グーで2つの黒鍵など） */
  P.chord = (list, when = 0, dur = 1.1, vol = 0.3) => list.forEach(m => P.play(m, when, dur, vol));
  /* 正解「ピンポン」と、ちがう「ブー」（ピンポンもピアノの音） */
  P.pinpon = function () { P.play(88, 0, 0.25, 0.3); P.play(84, 0.18, 0.6, 0.3); };
  P.buzz = function () {
    const c = P.ac(); if (!c) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = "square"; o.frequency.value = 110; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
    g.gain.setValueAtTime(0.12, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.5);
  };
  window.MisoPiano = P;
})();
