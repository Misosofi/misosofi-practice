const APPV = "20261213a";
/* iPhone は「ズームしない」設定を むしするので、2かい つづけて たたいた ときの ズームと、ピンチの ズームを ここで とめる */
(function () {
  let last = 0;
  document.addEventListener("touchend", e => { const t = Date.now(); if (t - last < 400) e.preventDefault(); last = t; }, { passive: false });
  ["gesturestart", "gesturechange", "gestureend"].forEach(n => document.addEventListener(n, e => e.preventDefault(), { passive: false }));
  document.addEventListener("dblclick", e => e.preventDefault(), { passive: false });
  document.addEventListener("touchmove", e => { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
})();
// 古い版が残っていたら最新に入れかえる
(function(){try{fetch("index.html?t="+Date.now(),{cache:"no-store"}).then(r=>r.text()).then(h=>{const m=h.match(/app\.js\?v=(\w+)/);if(m&&m[1]!==APPV&&sessionStorage.getItem("miso-rl")!==m[1]){sessionStorage.setItem("miso-rl",m[1]);location.reload();}}).catch(()=>{});}catch(e){}})();
/* ===== ピアノのえほん（みそそっフィ ピアノ導入コース）試作 =====
   文章は「Piano Picture Book（ピアノのえほん）」しまだあつこ作 のまま。絵：Juan Macias。
   コインは 正解したとき・ピアノで本当にひけたとき だけ。 */
"use strict";
const ART = "../parts/art/";
const $ = id => document.getElementById(id);
const view = $("view");
/* ことばごとに しんどを わける（英語・スペイン語は べつの きろく） */
const KEY = LANG === "ja" ? "miso-piano-v1" : "miso-piano-v1-" + LANG;
let S = { name: "", age: 0, likes: "", play: "", coins: 0, scene: "home" };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
/* ===== ばめんが かわったら、まえの ばめんの タイマー・こえ・よやく した 音を ぜんぶ とめる =====
   （まえの ばめんの 音楽や ナレーションが あたらしい ばめんに かさならないように） */
let SCENE_GEN = 0; const GEN_TIMERS = [];
const sT = (f, ms, ...a) => { const id = window.setTimeout(f, ms, ...a); GEN_TIMERS.push(id); return id; };
const sI = (f, ms, ...a) => { const id = window.setInterval(f, ms, ...a); GEN_TIMERS.push(-id); return id; };
const LIVE_SRC = [];
[window.AudioScheduledSourceNode, window.AudioBufferSourceNode, window.OscillatorNode].forEach(K => {
  if (!K || !Object.prototype.hasOwnProperty.call(K.prototype, "start")) return; const o = K.prototype.start;
  K.prototype.start = function (when, ...rest) { try { LIVE_SRC.push({ n: this, t: when || 0, v: !!this._voice }); if (LIVE_SRC.length > 400) LIVE_SRC.splice(0, 200); } catch (e) { } return o.call(this, when, ...rest); }; });
function hushScene() {
  GEN_TIMERS.splice(0).forEach(id => id < 0 ? window.clearInterval(-id) : window.clearTimeout(id));
  const c = window.MisoPiano && MisoPiano.ctx, now = c ? c.currentTime : 0;
  LIVE_SRC.splice(0).forEach(x => { if (x.t > now + .02 || x.v) { try { x.n.stop(); } catch (e) { } } });
  SCENE_GEN++;
}
const wait = ms => new Promise(r => sT(r, ms));
const P = window.MisoPiano;
/* せいかいの 音：「パラララ・ラン」と のぼって、さいごに キラッと 和音（日本語・英語・スペイン語 ぜんぶ おなじ） */
P.pinpon = () => { [79, 84, 88, 91].forEach((m, i) => P.play(m, i * 0.075, 0.14, 0.3)); P.chord([84, 88, 91, 96], 0.32, 0.9, 0.24); };

/* ---------- coins & effects ---------- */
function showCoins() { $("coinN").textContent = S.coins; }
function earn(n, el) {
  S.coins += n; save(); showCoins(); const c = $("coins"); c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop");
  burst(el);
}
function burst(el) {
  const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2, cols = ["#F2B544", "#7FB2D6", "#E98C7E", "#8DBF7A"];
  for (let i = 0; i < 14; i++) {
    const d = document.createElement("i"), a = Math.random() * 6.28, dist = 50 + Math.random() * 70;
    d.style.left = cx + "px"; d.style.top = cy + "px"; d.style.background = cols[i % 4];
    d.style.setProperty("--x", Math.cos(a) * dist + "px"); d.style.setProperty("--y", Math.sin(a) * dist + "px");
    $("burst").appendChild(d); window.setTimeout(() => d.remove(), 950);
  }
}
/* くりーとの 絵は 場面ごとに かえる（同じ絵ばかりに ならないように） */
const KURI = ["kuriito_m.webp", "kuriito_m_flip.webp"];   /* みそそっフィの くりーと（ピアノブック1の え） */
const kuriPick = () => { let h = 0; for (const c of S.scene || "") h = (h * 31 + c.charCodeAt(0)) >>> 0; return KURI[h % KURI.length]; };
const kuri = (cls = "") => `<img class="kuri ${cls}" src="${ART}${kuriPick()}" alt="くろねこのくりーと">`;
const bubble = (html, who = "くりーと") => `<div class="bubble"><span class="who">${who}</span>${html}</div>`;
const hero = (html, cls) => { if (html) sT(() => speak(html), 350); return `<div class="hero">${kuri(cls)}${bubble(html)}</div>`; };
/* なまえを よんでから 話す くりーと（レッスンの はじめ と おわり） */
const heroN = (html, cls) => { if (S.name) sT(() => { playName(); }, 200); return hero(S.name ? `${esc(nm())}${html.startsWith("こんにちは") ? "、" : "！<br>"}${html}` : html, cls); };


/* ---------- 子どもの なまえ（よびかた つき）と、おうちのひとが 録音した「なまえの こえ」 ---------- */
const nm = () => (S.name || "") + (LANG === "ja" ? (S.suffix || "") : "");   /* ちゃん・くんは 日本語だけ */
let nameBlob = null, nameBusy = null;
const nameDB = () => new Promise(ok => { try { const r = indexedDB.open("miso-piano-name", 1); r.onupgradeneeded = () => r.result.createObjectStore("k"); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } });
async function nameLoad() { const db = await nameDB(); if (!db) return; await new Promise(ok => { const q = db.transaction("k").objectStore("k").get("name"); q.onsuccess = () => { nameBlob = q.result || null; ok(); }; q.onerror = ok; }); }
async function nameSave(b) { nameBlob = b; const db = await nameDB(); if (!db) return; await new Promise(ok => { const t = db.transaction("k", "readwrite"); t.objectStore("k").put(b, "name"); t.oncomplete = ok; t.onerror = ok; }); }
/* なまえを よぶ：録音が あれば その声、なければ 何も ならさない（文字には いつも 出す） */
function playName() {
  /* なまえの こえは つかわない（ほかの こえと あわないため・2026-11-17） */
  return Promise.resolve();
  if (!nameBlob) return Promise.resolve(false);
  const a = new Audio(URL.createObjectURL(nameBlob));
  if (window.MisoListen) MisoListen.mute(2500);
  nameBusy = new Promise(ok => { a.onended = () => ok(true); a.onerror = () => ok(false); sT(() => ok(true), 2500); a.play().catch(() => ok(false)); }).then(r => { nameBusy = null; return r; });
  return nameBusy;
}
/* なまえを よんでから、その文を 言う（文字は「〇〇ちゃん、…」） */
function cheer(el, text, cls = "say ok") {
  if (el) { el.className = cls; el.textContent = (S.name ? nm() + "、" : "") + text; }
  playName().then(() => speak(text));
}
nameLoad();

/* ---------- piano keyboard ---------- */
const BLACK_PC = { 1: 0, 3: 1, 6: 3, 8: 4, 10: 5 };        // black key → white index it sits after
const WHITE_PC = [0, 2, 4, 5, 7, 9, 11];
const isBlack = m => (m % 12) in BLACK_PC;
const groupOf = m => { const pc = m % 12, o = Math.floor(m / 12); return pc === 1 || pc === 3 ? { n: 2, id: o + "-2", keys: [o * 12 + 1, o * 12 + 3] } : { n: 3, id: o + "-3", keys: [o * 12 + 6, o * 12 + 8, o * 12 + 10] }; };
/* くろい けんばんを おしたら、その グループ（ふたつ／みっつ）を まとめて ならす */
/* こどもが くろい けんばんを おした ときは、どの ばめんでも グループごと（ふたつ いっぺん／みっつ いっぺん）ならす */
/* iPhone：音を スピーカーから（マナーモードでも鳴る・受話口に いかない） */
try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { }
let KEYTAP = null;
{ const _play = P.play.bind(P); P.play = (m, ...a) => { if (KEYTAP === m && isBlack(m)) { KEYTAP = null; groupOf(m).keys.forEach(k => _play(k, ...a)); return; } return _play(m, ...a); }; }
const gp = (m, dur = .6, vol = .22) => { if (isBlack(m)) P.chord(groupOf(m).keys, 0, dur, vol * .8); else P.play(m, 0, dur, vol); };
/* ねんれいで くりかえしの かずを かえる：1さい＝ぜんぶ、2さい＝ひとつとばし、3さい〜＝ふたつとばし（さいていでも 3こ） */
/* 6さい いじょう（2026-12-12 アツコさん）：リズムは ぜんぶ やる。しろ・くろは けんばんで 1かいだけ（ねこや 画面いっぱいの 色は やらない）。
   ふたつ・みっつ、たかい・ひくいも 1〜2かいの かくにん だけ */
const OLDER = () => (S.age || 0) >= 6;
const few = (n, k) => OLDER() ? k : n;
const SKIP_OLD = new Set(["sk1", "sk2", "sk3", "introW"]);
function byAge(list, min = 3) {
  /* 2026-12-12 アツコさん：1さいは ぜんぶの かいすう（ゆるく）、2さいは はんぶん（1・3・5・7 ばんめ）、3さい いじょうは ぜんぶ */
  if ((S.age || 0) === 2) { const h = list.filter((x, i) => i % 2 === 0); return h.length >= min ? h : list.slice(0, Math.min(min, list.length)); }
  return list;
}
/* 1さい：おうちのひとが いっしょに、しゅうに 1かいでも ゆるく。たたけなくても「タタ タン タン」と いえたら OK */
const EASY = () => (S.age || 0) === 1;
/* ねんれいで 出す レッスン：1さい＝チャプター1、2さい＝＋チャプター2、3さい＝＋3-1、4さい〜＝ぜんぶ */
const LESSON_AGE = { sk: 1, w2: 1, l1: 2, l2: 2, g3: 2, r4: 2, e3: 3, kk: 3, n3: 4, d3: 4 };
/* こえを 音の 時計で ぴったりの タイミングに ならす（一部分だけ も ならせる） */
const VBUF = {}, VBUFP = {};
async function loadV(id) {
  if (VBUF[id] || !hasVoice(id)) return VBUF[id]; const c = P.ac(); if (!c) return;
  if (!VBUFP[id]) VBUFP[id] = (async () => { try { const r = await fetch(VOICE_URL(id)); if (!r.ok) throw 0; const ab = await r.arrayBuffer(); VBUF[id] = await new Promise((ok, no) => P.ac().decodeAudioData(ab, ok, no)); } catch (e) { } delete VBUFP[id]; return VBUF[id]; })();
  return VBUFP[id];
}
function playVAt(id, when, off = 0, dur) {
  const b = VBUF[id], c = P.ac(); if (!b || !c) return;
  const src = c.createBufferSource(); src._voice = true; src.buffer = b; const g = c.createGain(); g.gain.value = .95; src.connect(g); g.connect(c.destination);
  const t = Math.max(when, c.currentTime); if (dur) src.start(t, off, dur); else src.start(t, off);
  if (window.MisoListen && MisoListen.running) MisoListen.mute(((t - c.currentTime) + (dur || b.duration)) * 1000 + 300);
}
/* 「いち・に・さん・はい」「さん・はい」を 1拍ずつ きりわけて、テンポに あわせて ならす（アツコさんの 録音から） */
const COUNT_CUTS = { E2: [[0.03, .5], [.64, .42], [1.27, .45], [1.88, .4]], D13: [[0.05, .5], [.67, .38]] };
function countIn(id, t0, beat) { ((LANG !== "ja" && COUNT_CUTS_L[LANG + id]) || COUNT_CUTS[id] || []).forEach(([o, d], k) => playVAt(id, t0 + k * beat - .05, o, d)); }
/* ストリングスのような ひびき（リズムなし）：どの けんばんを ひいても きれいに きこえる */
function pad(notes, vol = .05) {
  const c = P.ac(); if (!c) return () => { };
  const out = c.createGain(), lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1100; lp.Q.value = .4;
  out.gain.setValueAtTime(0, c.currentTime); out.gain.linearRampToValueAtTime(vol, c.currentTime + 2.2);
  lp.connect(out); out.connect(c.destination); const os = [];
  notes.forEach(m => [-6, 0, 6].forEach(dt => { const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12); o.detune.value = dt;
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = .2 + Math.random() * .2; lg.gain.value = 4; lfo.connect(lg); lg.connect(o.detune); lfo.start();
    o.connect(lp); o.start(); os.push(o, lfo); }));
  return () => { const t = c.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + 1.2); os.forEach(o => { try { o.stop(t + 1.3); } catch (e) { } }); };
}
const PAD_WHITE = [36, 43, 48, 50, 55, 62];   // ド・ソ・レ（ひらいた ひびき）
const PAD_BLACK = [42, 49, 54, 56, 61, 66];   // ソ♭・レ♭・ラ♭
function keyboard(low, octaves, onKey, tail = 0) {
  /* tail：さいごに たす しろい けんばんの かず（3 なら ド・レ・ミ と ふたつの くろ → みぎはしが ふたつの グループ） */
  const box = document.createElement("div"); box.className = "kbd-wrap";
  box.innerHTML = `<div class="kbd"><div class="keys"></div></div>`;
  const keys = box.querySelector(".keys"), nW = octaves * 7 + tail, els = {};
  const BL = []; for (let o = 0; o <= octaves; o++) for (const pc in BLACK_PC) { if (o === octaves && !(tail > BLACK_PC[pc] + 1)) continue; BL.push([o, Number(pc)]); }
  for (let o = 0; o <= octaves; o++) WHITE_PC.forEach((pc, i) => { if (o === octaves && i >= tail) return;
    const m = low + o * 12 + pc, k = document.createElement("div"); k.className = "w"; k.dataset.m = m;
    k.style.left = ((o * 7 + i) / nW * 100) + "%"; k.style.width = (100 / nW) + "%"; keys.appendChild(k); els[m] = k;
  });
  for (const [o, pc] of BL) {
    const m = low + o * 12 + Number(pc), k = document.createElement("div"); k.className = "b"; k.dataset.m = m;
    const cx = (o * 7 + BLACK_PC[pc] + 1) / nW * 100; k.style.left = `calc(${cx}% - ${100 / nW * 0.3}%)`; k.style.width = (100 / nW * 0.6) + "%";
    keys.appendChild(k); els[m] = k;
  }
  const hit = e => {
    const r = keys.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, ww = r.width / nW;
    if (y < r.height * 0.62) {            // upper part: the nearest black key wins (big targets for small fingers)
      let best = null, bd = 1e9;
      for (const [o, pc] of BL) { const cx = (o * 7 + BLACK_PC[pc] + 1) * ww, d = Math.abs(cx - x); if (d < bd) { bd = d; best = low + o * 12 + pc; } }
      if (bd < ww * 0.55) return best;
    }
    const i = Math.max(0, Math.min(nW - 1, Math.floor(x / ww))); return low + Math.floor(i / 7) * 12 + WHITE_PC[i % 7];
  };
  keys.addEventListener("pointerdown", e => {
    e.preventDefault(); try { const c = P.ac(); if (c && c.state !== "running") c.resume(); } catch (er) { } const m = hit(e); const el = els[m];
    if (el && !isBlack(m)) { el.classList.add("down"); sT(() => el.classList.remove("down"), 180); }
    KEYTAP = m; try { if (onKey) onKey(m, el); else P.play(m, 0, 0.9); } finally { KEYTAP = null; }
  });
  box.els = els; box.keys = keys; box.nW = nW; box.low = low; box.onKey = onKey;
  const bx = m => (Math.floor((m - low) / 12) * 7 + BLACK_PC[m % 12] + 1) / nW * 100;
  box.tag = (list, text, cls) => { const t = document.createElement("div"); t.className = "tag " + cls; t.textContent = text;
    t.style.left = `calc(6px + (100% - 12px) * ${(bx(list[0]) + bx(list[list.length - 1])) / 200})`; box.querySelector(".kbd").appendChild(t); return t; };
  return box;
}
const groupsIn = (low, octaves) => { const g = []; for (let o = 0; o < octaves; o++) { const b = low + o * 12; g.push(groupOf(b + 1), groupOf(b + 6)); } return g; };

/* ---------- scenes ---------- */
const SCENES = {};
let cleanup = null;
/* もどる：いままで 見た ばめんを おぼえておく（アプリを とじても のこる） */
/* セリフの とちゅうで つぎの がめんに いかない：
   こどもが タップして すすむ とき → すぐ（こえは とめる）／じどうで すすむ とき → いまの セリフが おわるまで まつ */
let lastTap = 0;
document.addEventListener("pointerdown", () => { lastTap = Date.now(); }, true);
const voiceBusy = () => (vAudio && !vAudio.paused && !vAudio.ended) || (window.speechSynthesis && speechSynthesis.speaking);
function stopVoice() { try { if (vAudio) { const a = vAudio; vAudio = null; a.pause(); a.dispatchEvent(new Event("stopped")); } if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { } }
/* ボタンを おしたら、いま ながれている ナレーションを とめる（「はじめる」「つぎへ」なども）。
   リズムの「タン・タ・ター」や 音楽は とめない（それは ばめんの 中の 音楽だから） */
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("button, .btn"); if (b && !b.closest(".lang-sw")) stopVoice(); }, true);
let goWait = 0;
function go(name, back) {
  clearTimeout(goWait);
  const byTap = Date.now() - lastTap < 1000;
  if (byTap) stopVoice();
  else if (voiceBusy()) { const t0 = Date.now(), from = S.scene; const w = () => { if (S.scene !== from) return; if (voiceBusy() && Date.now() - t0 < 12000) goWait = sT(w, 150); else goTo(name, back); }; goWait = sT(w, 150); return; }
  goTo(name, back);
}
/* レッスンの はじめに くりーとが「こんにちは！きょうも いっしょに あそぼう！」 */
const LESSON_START = { sk1: 1, w2a: 1, lesson1: 1, g3: 1, r4i: 1, e3a: 1, kk0: 1, n3a: 1, d3a: 1 };
let helloTo = null;
SCENES.hello = sc => {
  sc.innerHTML = `<div class="hero hello">${kuri("dance")}${bubble("こんにちは！くりーと だよ！<br>きょうも いっしょに あそぼう！")}</div>`;   /* ボタンは すぐ 下に（下すぎない） */
  const to = helloTo || "home"; let went = false; const gone = () => { if (!went && S.scene === "hello") { went = true; goTo(to, false, true); } };
  const b = next(sc, "はじめる！", to); b.onclick = () => { P.ac(); went = true; goTo(to, false, true); };
  (async () => { await wait(300); await playVoiceThen("L0", 6000); await wait(400); gone(); })();
};
function goTo(name, back, fromHello) {
  stopVoice();
  if (LESSON_START[name] && !back && !fromHello && S.scene !== "hello") { helloTo = name; name = "hello"; }
  if (OLDER() && SKIP_OLD.has(name)) { if (name === "sk1") missReset("sk"); name = name === "introW" ? (back ? "intro3" : "intro4") : (back ? "home" : "sk4"); }
  /* ちいさい子の「しろ と くろ」：画面に 文字や キャラクターを 出さない。耳で きいて、目で 見るのは 白と黒の 色だけ */
  document.body.classList.toggle("quiet", /^sk[1-5]$/.test(name) || /^intro(W|23|GP|LR)$/.test(name));
  if (cleanup) { try { cleanup(); } catch (e) { } cleanup = null; }
  hushScene();
  S.nav = S.nav || [];
  if (!back && name !== "home" && S.scene && S.scene !== "home" && S.scene !== "hello" && S.scene !== name) { S.nav.push(S.scene); S.nav = S.nav.slice(-40); }
  /* つづきから：さいごに いた レッスンの ばめんを ほぞん */
  if (name !== "home" && name !== "hello" && !/^intro/.test(name)) S.last = name; else if (name === "hello" && helloTo) S.last = helloTo;
  S.scene = name; save();
  drawSteps(name); view.innerHTML = ""; const sc = document.createElement("section"); sc.className = "scene"; view.appendChild(sc);
  SCENES[name](sc); window.scrollTo(0, 0);
}
function goBack() { $("sheet").hidden = true; const prev = (S.nav || []).pop(); go(prev && SCENES[prev] ? prev : "home", true); }
/* レッスンの ばめんの ならび：上の 点で「いま どこ」が わかる。左右に スライドで まえ・つぎ */
const SEQ = {
  intro: ["intro1", "intro2", "intro3", "introW", "intro4", "intro23", "introGP", "introLR", "intro5"],
  sk: ["sk1", "sk2", "sk3", "sk4", "sk5", "skend"],
  w2: ["w2a", "w2b", "w2s1", "w2c", "w2s2", "w2end"],
  l1: ["lesson1", "lesson1find", "lesson1quiz", "lesson1piano", "lesson1end"],
  l2: ["l2a", "l2b", "l2c", "l2d", "l2e", "l2f", "l2g", "l2end"],
  g3: ["g3", "g3end"],
  r4: ["r4i", "r4j", "r4a", "r4b", "r4c", "r4end"],
  e3: ["e3a", "e3b", "e3end"],
  kk: ["kk0", "kka", "kkb", "kkend"],
  n3: ["n3a", "n3q", "n3end"],
  d3: ["d3a", "d3b", "d3c", "d3d", "d3end"]
};
const seqOf = name => { for (const k in SEQ) { const L = SEQ[k].filter(n => !(OLDER() && SKIP_OLD.has(n)) || n === name), i = L.indexOf(name); if (i >= 0) return { list: L, i }; } return null; };
function drawSteps(name) {
  const home = name === "home", hb = $("homeBtn"), st = $("steps"); document.body.classList.toggle("home-cover", home);
  if (hb) hb.hidden = home;
  const q = seqOf(name); if (!st) return;
  if (!q || home) { st.hidden = true; return; }
  st.hidden = false;
  $("stepDots").innerHTML = q.list.map((_, k) => `<i class="${k < q.i ? "done" : k === q.i ? "now" : ""}"></i>`).join("");
  $("prevBtn").disabled = q.i === 0 && !(S.nav && S.nav.length);
  $("nextBtn").disabled = q.i === q.list.length - 1 || (name === "intro1" && !S.name);
}
function stepGo(dir) {
  const q = seqOf(S.scene); $("sheet").hidden = true;
  if (dir < 0) { if (q && q.i > 0) go(q.list[q.i - 1], true); else goBack(); return; }
  if (!q || q.i >= q.list.length - 1 || (S.scene === "intro1" && !S.name)) return;
  P.ac(); go(q.list[q.i + 1]);
}
const next = (sc, label, to, cls = "") => { const b = document.createElement("button"); b.className = "btn big " + cls; b.textContent = label; b.onclick = () => { P.ac(); go(to); }; sc.appendChild(b); return b; };

SCENES.home = sc => {
  sc.innerHTML = `<div class="cover"><div class="cv-sub">おうちでまなべる</div><h1 class="cv-title">ピアノのえほん</h1>
    <div class="cv-art"><img src="${ART}cover_tree.webp" alt=""><span class="cv-badge">導入編</span></div>
    <div class="cv-brand">みそそっフィ</div></div>`;
  if (!S.name) { const b = next(sc, "はじめる", "intro1"); b.addEventListener("click", () => P.load()); return; }
  /* つづきから はじめる */
  if (S.last && SCENES[S.last] && S.last !== "home") {
    const k = LESSON_OF(S.last), b = next(sc, "", S.last, "cont");
    b.innerHTML = `<small style="display:block;font-size:13px">${k && LESSON_NAME[k] ? LESSON_NAME[k] : ""}</small>▶ つづきから はじめる`; b.addEventListener("click", () => P.load());
  }
  const LIST = [["sk1", "sk", "しろ と くろ", "チャプター1 レッスン1"], ["w2a", "w2", "くろ・しろで えんそう", "チャプター1 レッスン2"], ["lesson1", "l1", "ふたつ と みっつ", "チャプター2 レッスン1"], ["l2a", "l2", "たかい おと・ひくい おと", "チャプター2 レッスン2"], ["g3", "g3", "ふたつ・みっつの きょく", "チャプター2 レッスン3"], ["r4i", "r4", "ふたつで あそぼう・リズムの まねっこ", "チャプター2 レッスン4"], ["e3a", "e3", "みみで リズムの まねっこ", "チャプター3 レッスン1"], ["kk0", "kk", "ショパンで リズムの まねっこ", "くろい けんばんの きょく（試作）"], ["n3a", "n3", "おんぷ", "チャプター3 レッスン2"], ["d3a", "d3", "くろド・おへその ド", "チャプター3 レッスン3"]];
  LIST.forEach(([to, k, t, sub]) => {
    const d = S.done && S.done[k], b = next(sc, "", to, "light lessonbtn");
    b.addEventListener("click", () => { S.nav = []; }, true);
    b.innerHTML = `<small style="display:block;font-size:13px">${sub}</small>${t}${d ? `<span class="donestar">${"★".repeat(d)}</span>` : ""}`; b.addEventListener("click", () => P.load());
    const need = LESSON_AGE[k] || 1; if (S.age && S.age < need) { b.classList.add("later"); b.insertAdjacentHTML("beforeend", `<span class="agetag">${need}さいから</span>`); } });
  if (EASY()) sc.insertAdjacentHTML("beforeend", `<div class="iguide"><b>おうちのひとへ</b>1さいの あいだは、おうちのひとが いっしょに やって あげて ください。しゅうに 1かいでも、ゆるく で だいじょうぶ。たたけなくても「タタ タン タン」と なんとなく いえたら OK です。</div>`);
  const ag = document.createElement("div"); ag.className = "agerow"; ag.innerHTML = `<span class="small">ねんれい</span>` + [1, 2, 3, 4, 5, 6].map(a => `<button type="button" class="${(S.age || 0) === a || (a === 6 && S.age > 6) ? "on" : ""}" data-a="${a}">${a}${a === 6 ? "〜" : ""}</button>`).join("");
  ag.querySelectorAll("button").forEach(x => x.onclick = () => { S.age = +x.dataset.a; save(); ag.querySelectorAll("button").forEach(y => y.classList.toggle("on", y === x)); }); sc.appendChild(ag);
  const r = document.createElement("button"); r.className = "btn light"; r.style.fontSize = "15px"; r.style.minHeight = "44px"; r.textContent = "はじめから（なまえ・とし）"; r.onclick = () => go("intro1"); sc.appendChild(r);
};

/* ===== はじめまして（2026-11-25 アツコさんの順番）：
   なまえ → とし → おんがく すき？ → しろ と くろ → この がっき なにか しってる？ → ふたつ と みっつ（りんご）→ グー と パー → ことりさん・ぞうさんの おてて
   画面の 文字は すくなく、耳で きく。目で 見るのは 色や 絵だけ ===== */
function tapSteps(sc, steps, nextSc) {
  /* steps: [{html, say, onShow}]。画面を タップすると つぎへ */
  let i = 0;
  const box = document.createElement("div"); box.className = "istage"; sc.appendChild(box);
  const gd = document.createElement("div"); gd.className = "iguide"; sc.appendChild(gd);
  const nb = document.createElement("button"); nb.type = "button"; nb.className = "btn"; nb.textContent = "つぎへ"; sc.appendChild(nb);
  const show = () => { const st = steps[i]; box.innerHTML = st.html; box.classList.remove("pop"); void box.offsetWidth; box.classList.add("pop"); gd.innerHTML = st.guide ? `<b>おうちのひとへ</b>${st.guide}` : ""; if (st.say) speak(st.say); if (st.onShow) st.onShow(box); };
  /* 絵を タップ → もういちど いう。つぎへは ボタンだけ（子どもが さわっても とばない） */
  box.onclick = e => { if (e.target.closest(".kbd, .keys")) return; P.ac(); const st = steps[i]; if (st.say) speak(st.say); };
  nb.onclick = () => { P.ac(); if (++i >= steps.length) go(nextSc); else show(); }; show();
}
SCENES.introW = sc => {
  /* しろ と くろ：画面いっぱいの 色だけ */
  const steps = ["w", "k"]; let i = 0;
  const fill = document.createElement("div"); fill.className = "fill"; document.body.appendChild(fill);
  const prev = cleanup; cleanup = () => { fill.remove(); if (prev) prev(); };
  const show = () => { const w = steps[i] === "w"; fill.className = "fill " + (w ? "white" : "black");
    fill.innerHTML = `<div class="grow"></div><div class="iguide">${w ? "<b>おうちのひとへ</b>画面の しろを ゆびさして「しろ」と いっしょに いってください。" : "<b>おうちのひとへ</b>こんどは「くろ」と いっしょに いってください。"}</div><button type="button" class="btn">つぎへ</button>`;
    speak(w ? "まっしろ。これは、しろ、だよ。" : "まっくろ。これは、くろ、だよ。");
    fill.querySelector(".btn").onclick = e => { e.stopPropagation(); P.ac(); if (++i >= steps.length) go("intro4"); else show(); }; };
  fill.onclick = e => { if (e.target.closest(".btn")) return; P.ac(); speak(steps[i] === "w" ? "まっしろ。これは、しろ、だよ。" : "まっくろ。これは、くろ、だよ。"); };
  show();
};
const APPLES = n => `<img class="apples-img" src="${ART}apples${n}.webp" alt="">`;
SCENES.intro23 = sc => {
  tapSteps(sc, [
    { html: APPLES(2), say: "りんごが ふたつ。", guide: "りんごを ゆびさしながら「ひとつ、ふたつ」と いっしょに かぞえてあげてください。" },
    { html: APPLES(3), say: "りんごが みっつ。", guide: "こんどは「ひとつ、ふたつ、みっつ」と いっしょに かぞえてください。" },
    { html: `<div class="kbdslot"></div>`, say: "くろい けんばんにも、ふたつ と みっつが あるよ。さわってみてね。", guide: "お子さまに 画面の くろい けんばんを さわらせてください。ふたつ・みっつが まとめて なります。",
      onShow: box => { const kb = keyboard(48, 2, (m, el) => { if (isBlack(m)) { P.chord(groupOf(m).keys, 0, .7, .2); groupOf(m).keys.forEach(k => { const e = kb.els[k]; e.classList.remove("found"); void e.offsetWidth; e.classList.add("found"); sT(() => e.classList.remove("found"), 500); }); } else P.play(m, 0, .6, .22); });
        kb.classList.add("tall"); box.querySelector(".kbdslot").appendChild(kb); } }
  ], "introGP");
};
SCENES.introGP = sc => {
  let t = null;
  const prev = cleanup; cleanup = () => { clearInterval(t); if (prev) prev(); };
  tapSteps(sc, [
    { html: `<img class="hand-img" src="${ART}hands_gu.webp" alt="">`, say: "グー、できるかな？", guide: "お子さまと いっしょに、手で グーを つくってください（画面は さわりません）。" },
    { html: `<img class="hand-img" src="${ART}hands_pa.webp" alt="">`, say: "パー、できるかな？", guide: "いっしょに、手を パーに ひらいてください。" },
    { html: `<img class="hand-img" id="gp" src="${ART}hands_gu.webp" alt="">`, say: "グー、パー、グー、パー！", guide: "絵に あわせて、グー・パーを いっしょに くりかえしてください。",
      onShow: box => { let k = 0; clearInterval(t); t = sI(() => { const h = box.querySelector("#gp"); if (!h) return clearInterval(t); h.src = ART + (++k % 2 ? "hands_pa.webp" : "hands_gu.webp"); if (k >= 7) clearInterval(t); }, 650); } }
  ], "introLR");
};
SCENES.introLR = sc => {
  /* みぎて・ひだりては ことば でなく、ことりさん（たかい・みぎ）と ぞうさん（ひくい・ひだり）の めじるしで */
  const two = on => `<div class="lr"><img class="zou ${on === "L" ? "up" : ""}" src="${ART}elephant_m.webp" alt=""><img class="tori ${on === "R" ? "up" : ""}" src="${ART}bird_m.webp" alt=""></div>`;
  tapSteps(sc, [
    { html: two("R"), say: "こっちは、ことりさんの おてて。", guide: "お子さまの みぎてを さわって「ことりさんの おてて」と 教えてあげてください。", onShow: () => P.play(84, 0, .6, .2) },
    { html: two("L"), say: "こっちは、ぞうさんの おてて。", guide: "ひだりてを さわって「ぞうさんの おてて」と 教えてあげてください。", onShow: () => P.play(36, 0, .8, .25) },
    { html: two("R"), say: "ことりさんの おてて、あげてね！", guide: "お子さまが みぎてを あげられたら、ほめてあげてください。まちがえても だいじょうぶ。" },
    { html: two("L"), say: "ぞうさんの おてて、あげてね！", guide: "ひだりてを あげられたら、ほめてあげてください。" }
  ], "intro5");
};
SCENES.intro1 = sc => {
  sc.innerHTML = hero("こんにちは！ぼくの なまえは、くりーと。<br>くろねこの くりーと だよ。<br>みんなの なまえは、なにかな？") +
    `<input class="name" id="nm" maxlength="12" placeholder="なまえ" value="${esc(S.name)}" autocomplete="off">
     <div class="sfx"><span class="small">よびかた</span>${["ちゃん", "くん", ""].map(x => `<button type="button" class="btn light${(S.suffix ?? "ちゃん") === x ? " on" : ""}" data-x="${x}">${x || "なし"}</button>`).join("")}</div>
     <p class="small">おうちのひとが いれてあげてね</p><div class="grow"></div>`;
  const b = next(sc, "つぎへ", "intro2"); const nmEl = sc.querySelector("#nm");
  if (S.suffix === undefined) S.suffix = "ちゃん";
  if (LANG !== "ja") { const sf = sc.querySelector(".sfx"); if (sf) sf.remove(); }
  sc.querySelectorAll(".sfx .btn").forEach(x => x.onclick = () => { S.suffix = x.dataset.x; save(); sc.querySelectorAll(".sfx .btn").forEach(y => y.classList.toggle("on", y === x)); });
  const upd = () => { b.disabled = !nmEl.value.trim(); }; nmEl.oninput = upd; upd();
  b.addEventListener("click", () => { S.name = nmEl.value.trim(); save(); }, true);
  const rb = null, pb = null; if (rb) {
  let rec = null;
  rb.onclick = async () => {
    if (rec && rec.state === "recording") { rec.stop(); return; }
    let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch (e) { rb.textContent = "マイクが つかえません"; return; }
    const ch = []; const mt = ["audio/mp4", "audio/webm"].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || "";
    rec = new MediaRecorder(st, mt ? { mimeType: mt } : undefined); rec.ondataavailable = e => e.data.size && ch.push(e.data);
    rec.onstop = async () => { st.getTracks().forEach(t => t.stop()); const bl = new Blob(ch, { type: rec.mimeType || mt }); if (bl.size > 800) { await nameSave(bl); pb.disabled = false; } rb.textContent = "● もういちど 録音"; rb.classList.remove("on"); };
    rec.start(250); rb.textContent = "■ とめる"; rb.classList.add("on"); sT(() => { if (rec.state === "recording") rec.stop(); }, 4000);
  };
  pb.onclick = () => playName(); }
};

SCENES.intro2 = sc => {
  sT(() => playName(), 150); sc.innerHTML = hero(`${esc(nm())}、よろしくね！<br>ぼくは、6さい。<br>みんなは なんさいかな？`) + `<div class="ages"></div><div class="grow"></div>`;
  const box = sc.querySelector(".ages"); let b;
  [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(a => { const x = document.createElement("button"); x.className = "btn light" + (S.age === a ? " on" : ""); x.textContent = a;
    x.onclick = () => { S.age = a; save(); box.querySelectorAll(".btn").forEach(y => y.classList.toggle("on", y === x)); b.disabled = false; }; box.appendChild(x); });
  b = next(sc, "つぎへ", "intro3"); b.disabled = !S.age;
};

SCENES.intro3 = sc => {
  sc.innerHTML = hero("ぼくは、おんがくが だいすき！<br>うたったり、ピアノを ひいたりするんだ。<br>みんなも おんがくは すきかな？") + `<div class="choices"></div><div class="grow"></div>`;
  const box = sc.querySelector(".choices");
  ["だいすき", "すき"].forEach(t => { const x = document.createElement("button"); x.className = "btn light big"; x.textContent = t;
    x.onclick = () => { S.likes = t; save(); P.chord(t === "だいすき" ? [60, 64, 67, 72] : [60, 64, 67], 0, 1.2, 0.22); sT(() => go("introW"), 650); }; box.appendChild(x); });
};

SCENES.intro4 = sc => {
  sc.innerHTML = hero("さっそく みんなといっしょに、したの がっきを ひくよ。<br>ねえみんな、この がっき、なにか わかる？");
  const kb = keyboard(60, 2); sc.appendChild(kb);
  const say = document.createElement("div"); say.className = "say"; (say.textContent = "さわってみてね", voice("さわってみてね")); sc.appendChild(say);
  let n = 0; const grow = document.createElement("div"); grow.className = "grow"; sc.appendChild(grow);
  let b = null;
  kb.keys.addEventListener("pointerdown", () => {
    if (++n === 3) {
      sc.querySelector(".bubble").innerHTML = `<span class="who">くりーと</span>そう、ピアノだよ！<br>ピアノには「くろい けんばん」と「しろい けんばん」が あるよ。`; playVoice("A5");
      (say.textContent = "", voice("")); b = next(sc, "つぎへ", "intro23");
    }
  });
};

SCENES.intro5 = sc => {
  sc.innerHTML = hero("じゃあ これから、たくさん たのしく ぼくと おんがくで あそぼう！<br>ぼくと まいにち、いっしょに あそんでほしいんだ！<br>あそんでくれる？", "dance") + `<div class="choices"></div><div class="grow"></div>`;
  const box = sc.querySelector(".choices");
  ["あそぶ", "すこしあそぶ"].forEach(t => { const x = document.createElement("button"); x.className = "btn big " + (t === "あそぶ" ? "" : "light"); x.textContent = t;
    x.onclick = () => { S.play = t; save(); P.chord([60, 64, 67, 72], 0, 1.4, 0.22); go("sk1"); }; box.appendChild(x); });
};

/* ===== レッスン0：しろ と くろ（1さい半〜） =====
   ① 画面ぜんぶ しろ／くろ → ② 半分ずつ「しろは どっち？」 → ③ しろい ねこ・くろい ねこ
   → ④ けんばん「くろい けんばんは どっち？」 → ⑤ くろい けんばんだけ ノック ノック
   小さい子なので、まちがえても ブーは鳴らさない（やさしい音で、正しい方が光る）。 */
/* ---------- まちがいの かず（レッスンごと）→ おわりに「もういちど」を すすめる ---------- */
const LESSON_OF = sc => /^sk/.test(sc) ? "sk" : /^lesson1/.test(sc) ? "l1" : /^l2/.test(sc) ? "l2" : /^l3/.test(sc) ? "l3" : /^w2/.test(sc) ? "w2" : /^g3/.test(sc) ? "g3" : /^r4/.test(sc) ? "r4" : /^e3/.test(sc) ? "e3" : /^n3/.test(sc) ? "n3" : /^d3/.test(sc) ? "d3" : null;
const LESSON_NAME = { sk: "1-1 しろ と くろ", w2: "1-2 くろ・しろで えんそう", l1: "2-1 ふたつ と みっつ", l2: "2-2 たかい おと・ひくい おと", g3: "2-3 ふたつ・みっつの きょく", r4: "2-4 ふたつで あそぼう・リズムの まねっこ", kk: "ショパンで リズムの まねっこ", e3: "3-1 みみで リズムの まねっこ", n3: "3-2 おんぷ", d3: "3-3 くろド・おへその ド" };
function missOne() { const k = LESSON_OF(S.scene); if (!k) return; S.miss = S.miss || {}; S.miss[k] = (S.miss[k] || 0) + 1; save(); }
function missReset(k) { S.miss = S.miss || {}; S.miss[k] = 0; save(); }
/* めやす（仮）：0〜2こ＝つぎへ、3〜5こ＝もういちど が おすすめ、6こ いじょう＝もういちど やろう */
function lessonResult(sc, k, again, nextSc, nextLabel) {
  const n = (S.miss && S.miss[k]) || 0, lv = n <= 2 ? 3 : n <= 5 ? 2 : 1;
  S.done = S.done || {}; S.done[k] = Math.max(S.done[k] || 0, lv);
  S.hist = S.hist || {}; (S.hist[k] = S.hist[k] || []).push({ d: new Date().toISOString().slice(0, 10), miss: n }); S.hist[k] = S.hist[k].slice(-10); save();
  const msg = lv === 3 ? "ばっちり！ つぎの レッスンに すすめるよ！" : lv === 2 ? "あと すこし！ もういちど やると、もっと じょうずに なるよ。" : "もういちど この レッスンを やってみよう！";
  const box = document.createElement("div"); box.className = "result r" + lv;
  box.innerHTML = `<div class="stars">${"★".repeat(lv)}<span class="off">${"★".repeat(3 - lv)}</span></div><div class="rmsg">${msg}</div><p class="small">コイン ${S.coins}こ</p>`;
  sc.appendChild(box); sT(() => voice(msg), 2600);
  const g = document.createElement("div"); g.className = "grow"; sc.appendChild(g);
  const a = document.createElement("button"), b = nextSc ? document.createElement("button") : null;
  a.textContent = "もういちど やる"; a.onclick = () => go(again);
  if (b) { b.textContent = nextLabel; b.onclick = () => go(nextSc); }
  if (lv === 3 && b) { b.className = "btn big"; a.className = "btn light"; sc.appendChild(b); sc.appendChild(a); }
  else { a.className = "btn big"; sc.appendChild(a); if (b) { b.className = "btn light"; b.style.fontSize = "16px"; sc.appendChild(b); } }
  const h = document.createElement("button"); h.className = "btn light"; h.style.fontSize = "16px"; h.style.minHeight = "48px"; h.textContent = "おうちに もどる"; h.onclick = () => go("home"); sc.appendChild(h);
}
const softNo = () => { missOne(); P.play(55, 0, 0.5, 0.12); };
const VOICE_TEXT = {"A1": "こんにちは！ぼくの なまえは、くりーと。くろねこの くりーと だよ。みんなの なまえは、なにかな？", "A2": "よろしくね！ぼくは、6さい。みんなは なんさいかな？", "A3": "ぼくは、おんがくが だいすき！うたったり、ピアノを ひいたりするんだ。みんなも おんがくは すきかな？", "A4": "さっそく みんなと いっしょに、したの がっきを ひくよ。ねえ みんな、この がっき、なにか わかる？", "A5": "そう、ピアノだよ！ピアノには「くろい けんばん」と「しろい けんばん」が あるよ。", "A6": "じゃあ これから、たくさん たのしく ぼくと おんがくで あそぼう！ぼくと まいにち、いっしょに あそんでほしいんだ！あそんでくれる？", "B1": "まっしろ！これは しろ だよ。", "B2": "まっくろ！これは くろ だよ。", "B3": "しろは どっち？", "B4": "くろは どっち？", "B5": "しろい ねこさんは どっち？", "B6": "くろい ねこさんは どっち？", "B7": "しろい けんばんは どっち？", "B8": "くろい けんばんは どっち？", "B9": "こっちかな？", "B10": "こんどは くろい けんばん だけ、ノック ノック してみよう！コン コン！", "B10k": "コン コン！", "B11": "それは しろ だよ。くろい けんばんは どこかな？", "B12": "じょうず！くろい けんばん だけ ノック できたね！", "B13": "しろ と くろ、わかったね！よく がんばりました！また あした、あおうね！", "C1": "よーく みてみると、くろい けんばんは「ふたつの グループ」と「みっつの グループ」が あるよ。", "C2": "ひくい ところから たかい ところへ、「ふたつ、みっつ」と かぞえてみよう！", "C3": "ふたつ", "C4": "みっつ", "C5": "ふたつの くろい けんばんの グループを ぜんぶ タップしてみよう。まちがわないように よーく みてね。みっつじゃないからね。ふたつだよ！", "C6": "いいね！ふたつだね！", "C7": "ダメダメ〜、それは みっつ だよ。", "C8": "じゃあ、クイズだよ！ひかった くろい けんばんは ふたつ？それとも みっつ？", "C9": "みんなの ピアノで、ふたつの くろい けんばんの グループを みつけてみよう。みつけたら、グーを つくって「たんたん」って かるく ひいてみよう。", "C10": "たん！もういっかい！", "C11": "じょうずに ひけたかな？よく がんばりました！きょうの おんがくの あそびは これで おしまい！また あした、あおうね！", "D1": "こんにちは！くりーと だよ！きょうも いっしょに あそぼう！ふたつの くろい けんばんの グループ、おぼえてるかな？タップしてみて！", "D2": "おぼえてたね！", "D3": "ピアノの みぎの はしっこは たかい おと、ひだりの はしっこは ひくい おと だよ。ひかった ふたつの グループは たかい？ひくい？", "D4": "こんどは みないで、みみで きいてね。ぞうさん？ことりさん？", "D5": "せいかい！ぞうさんの ひくい おと！", "D6": "せいかい！ことりさんの たかい おと！", "D7": "みんなの ピアノで、いちばん たかい ところの ふたつの くろい けんばんを、みぎてで グーを つくって「たんたん！」", "D8": "たかい おとは、ことりさんの ように かわいい おと だったかな？", "D9": "こんどは いちばん ひくい ところの ふたつの くろい けんばんを、ひだりてで グーを つくって「たんたん！」", "D10": "ひくい おとは、ぞうさんの ように、おおきな ふとい おと だったかな？", "D11": "あれ？だいずの おへやから、おかしな おとが きこえるよ…。ちょっと のぞきみに いってみない？", "D12": "まんなかの ふたつの くろい けんばんで、「タ タ タン！」って ノック してね。くりーとの まねっこ だよ。", "D13": "さん、はい！", "D14": "コンコン… あれ？へんじが ないね。もういちど！", "D15": "ドアが すこし あいたよ！もういっかい！", "D16": "だいず、なに してるの？", "D17": "いまは だめ〜！", "D18": "あーっ！だいず、ぬすみぐい してたー！", "D19": "もう、だいずったら！みんな、ノック じょうず だったよ！", "D20": "きょうは、たかい おと と ひくい おと が わかったね！よく がんばりました！また あした、あおうね！", "E1": "おんがくに あわせて、くろい けんばんで グーを つくって「たんたん」しよう！ひかった グループを ひいてね。", "E2": "いち、に、さん、はい！", "E3": "ふたつ！", "E4": "みっつ！", "E5": "みぎて", "E6": "ひだりて", "E7": "りょうて", "E8": "せいかい！", "E9": "いいね！", "E10": "じょうず！", "E11": "ざんねん、もういちど よーく みてね。", "E12": "もういちど よーく きいてね。", "E13": "それは しろい けんばん だよ。", "E14": "それは みっつの グループ だよ。", "F1": "きょうは、くろい けんばん と しろい けんばんで えんそう しよう！さいしょに、しろ と くろ の おさらい だよ。", "F2": "しろい けんばんを タップしてね", "F3": "くろい けんばんを タップしてね", "F4": "それは しろ だよ", "F5": "それは くろ だよ", "F6": "きょうは くろで えんそう しよう！おんがくに あわせて、くろい けんばんを すきなように ひいてね。", "F7": "それは しろ だよ。きょうは くろ！", "F8": "くろで じょうずに えんそう できたね！", "F9": "こんどは しろで えんそう しよう！しろい けんばんを すきなように ひいてね。", "F10": "それは くろ だよ。きょうは しろ！", "F11": "しろで じょうずに えんそう できたね！", "F12": "もっと たくさん ひいてみよう！", "F13": "くろ と しろで、じょうずに えんそう できたね！よく がんばりました！また あした、あおうね！", "F14": "くろい けんばんの きょく だよ。「ふたつ」って いったら ふたつの グループ、「みっつ」って いったら みっつの グループを ひいてね。", "F15": "それは ふたつ だよ", "F16": "ふたつ と みっつ、ばっちり だね！よく がんばりました！また あした、あおうね！", "G1": "ふたつが ひかったら、タップしてね。みっつは ダメ、だよ。", "G17": "ふたつ、いいね！", "I1": "タン", "I2": "タ", "I3": "たーあー", "I3s": "たーあー", "D3q": "ひかった ふたつの グループは たかい？ ひくい？", "D4q": "ぞうさん？ ことりさん？", "L0": "こんにちは！くりーと だよ！きょうも いっしょに あそぼう！", "K1": "りんごが ふたつ。", "K2": "りんごが みっつ。", "K3": "くろい けんばんにも、ふたつ と みっつが あるよ。さわってみてね。", "K4": "グー、できるかな？", "K5": "パー、できるかな？", "K6": "グー、パー、グー、パー！", "K7": "こっちは、ことりさんの おてて。", "K8": "こっちは、ぞうさんの おてて。", "K9": "ことりさんの おてて、あげてね！", "K10": "ぞうさんの おてて、あげてね！", "G2": "ふたつは いいね！", "G3": "みっつは ダメ！", "G4": "みっつは ダメ、がまん できたね！", "G5": "ふたつは いいよ！", "G6": "くりーとの まねっこ だよ。みぎてで、ふたつの くろい けんばんを ひいてね。ワルツに のって、タタ タン タン！", "G7": "こんどは ひだりて だよ。ひだりてで、ふたつの くろい けんばんを ひいてね。", "G8": "きいてね。", "G9": "どうぞ！", "G10": "ぴったり！", "G11": "もういちど きいてね。", "G12": "ちょっと おおかったね。もういちど きいてね。", "G13": "だいじょうぶ、つぎ いこう！", "G14": "ふたつは いい、みっつは ダメ、ばっちり だね！リズムも じょうず！よく がんばりました！また あした、あおうね！", "H1": "くりーとの まねっこ だよ。くりーとが「ターあー」と ひいたら、「さん、はい！」で くろい けんばんを ひいてね。", "H2": "こんどは しろい けんばんで まねっこ！「さん、はい！」で ひいてね。", "H3": "ぴったり あわせて ひけたね！", "G15": "くろい けんばんには、ふたつの グループ と みっつの グループが あったね。おぼえてる？", "G16": "この レッスンでは、ふたつの グループで あそぶよ。みっつは おやすみ。「ふたつは いい、みっつは ダメ」だよ。"};
const VOICE_HAVE = new Set(["A1", "A2", "A3", "A4", "A5", "A6", "B1", "B10", "B10k", "B11", "B12", "B13", "B2", "B3", "B4", "B5", "B6", "B7", "B8", "B9", "C1", "C10", "C11", "C2", "C3", "C4", "C5", "C6", "C7", "C8", "C9", "D1", "D10", "D11", "D12", "D13", "D14", "D15", "D16", "D17", "D18", "D19", "D2", "D20", "D3", "D4", "D5", "D6", "D7", "D8", "D9", "E1", "E10", "E11", "E12", "E13", "E14", "E2", "E3", "E4", "E5", "E6", "E7", "E8", "E9", "F1", "F10", "F11", "F12", "F13", "F14", "F15", "F16", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "G1", "G10", "G11", "G12", "G13", "G14", "G15", "G16", "G17", "G2", "G3", "G4", "G5", "G6", "G7", "G8", "G9", "H1", "H2", "H3", "I1", "I2", "I3", "K1", "K2", "K3", "K4", "K5", "K6", "K7", "K8", "K9", "K10", "I3s", "L0", "D3q", "D4q"]);
/* アツコさんの声：文が台本と同じなら録音を流す。録音がない文は、speak は機械の声、voice は何も言わない。
   声を流している間は、マイクが声を拾わないように止める。 */
const vnorm = t => String(t).split(nm() || "\u0000").join("").split(S.name || "\u0000").join("").replace(/<[^>]+>/g, "").replace(/[\s、。！？!?「」『』（）()…・〜~ー,.]/g, "");
Object.assign(VOICE_TEXT, {"M1": "くりーとの まねっこ だよ。<br>よーく きいて、おなじ リズムで ふたつの くろい けんばんを ひいてね。<br>「タン タン タタ タン」！", "M2": "こんどは ひだりて だよ。<br>よーく きいて、まねっこ してね。", "M3": "みみで きいて、リズムを まねっこ できたね！<br>すごい！", "M5": "おんぷを しょうかい するね！<br>えを タップすると、おとが きこえるよ。", "M6": "おとを きいて、おなじ おんぷを タップしてね！", "M11": "おんぷ、ばっちり！", "M12": "タン・タタ・ター・うん、おぼえたね！<br>よく がんばりました！", "M13": "ふたつの くろい けんばんを みてね。<br>たかい ところ、ひくい ところ… そして、まんなか！", "M14": "ひくい ふたつ", "M15": "たかい ふたつ", "M16": "まんなかの ふたつ！", "M17": "まんなかの ふたつを タップしてね", "M18": "まんなか！", "M19": "もういっかい、まんなかの ふたつ！", "M20": "それは たかい ほう。まんなかは どこかな？", "M21": "それは ひくい ほう。まんなかは どこかな？", "M22": "ふたつの くろい けんばんの ひだりの しろい けんばんが「ド」だよ。<br>「くろ、くろ、ド！」", "M23": "くろ", "M24": "ド！", "M25": "「ド」を ひいてみよう！", "M26": "ド！ じょうず！", "M27": "くろ ふたつの ひだりの しろを さがしてね", "M28": "いろんな たかさの「くろド」を ひいてみよう！<br>たかい ド、ひくい ド…", "M29": "それは ド じゃないよ。くろ ふたつの ひだり！", "M30": "ひくい ド！", "M31": "たかい ド！", "M32": "まんなかの ド！", "M33": "まんなかの「くろド」は、おへその ド だよ。<br>あなたの おへそは どこ？<br>おへそと この ドが、なかよく となりに すわってね。", "M34": "おへその ド！ ばっちり！", "M35": "それは たかい ド。おへその ドは まんなか！", "M36": "それは ひくい ド。おへその ドは まんなか！", "M37": "おへその ドを さがしてね", "M38": "くろ くろ ド！ おへその ド も みつけたね！<br>つぎは この ドから ひいて いこうね！"});   /* チャプター3（日本語は アツコさんの 録音まち） */
const VOICE_BY_TEXT = {}; for (const id in VOICE_TEXT) VOICE_BY_TEXT[vnorm(VOICE_TEXT[id])] = id;
let vAudio = null, vLast = "", vLastAt = 0, pendingSound = null;
/* リンクから ひらいた ときなど、まだ 画面に さわっていないと iPhone は 音を 止める → さいしょに さわった ときに 流す */
document.addEventListener("pointerdown", () => { if (pendingSound) { const f = pendingSound; pendingSound = null; f(); } }, true);
/* ことばごとの こえ：英語・スペイン語は voice/en, voice/es。リズムの「タン・タ・ター」は 日本語の まま */
const VOICE_SHARED = /^I[123]s?$/;
const VOICE_URL = id => (LANG !== "ja" && !VOICE_SHARED.test(id) ? `voice/${LANG}/` : "voice/") + id + ".mp3?v=" + APPV;
const hasVoice = id => (LANG === "ja" || VOICE_SHARED.test(id)) ? VOICE_HAVE.has(id) : VOICE_HAVE_L.has(id);
/* こえの「プレーヤー」：<audio> と おなじ つかいかた（paused・ended・pause()・"ended"）で、なかみは Web Audio。
   iPhone は <audio> を タイマーから ならすと だまって とめて しまう → ピアノと おなじ しくみなら、いちど さわった あとは いつでも なる */
function webVoice(id, muteMs) {
  const a = new EventTarget(); a.paused = false; a.ended = false; a.duration = 0; let src = null, gone = false;
  const fin = ev => { if (a.ended) return; a.ended = true; a.paused = true; a.dispatchEvent(new Event(ev)); };
  a.pause = () => { gone = true; a.paused = true; try { if (src) src.stop(); } catch (e) { } };
  a.play = () => Promise.resolve();
  const start = b => {
    if (gone) return; const c = P.ac(); if (!c) return fin("error");
    src = c.createBufferSource(); src._voice = true; src.buffer = b; const g = c.createGain(); g.gain.value = (window.MisoListen && MisoListen.running) ? 1.6 : 1; src.connect(g); g.connect(c.destination);
    src.onended = () => { if (!gone) fin("ended"); };
    a.duration = b.duration; if (window.MisoListen) MisoListen.mute(muteMs != null ? muteMs : b.duration * 1000 + 300);
    a.dispatchEvent(new Event("loadedmetadata")); src.start();
  };
  (async () => {
    const b = await loadV(id); if (gone) return;
    if (!b) return fin("error");
    const c = P.ac();
    /* まだ いちども 画面に さわっていない（音が ゆるされていない）ときは、さいしょに さわった ときに ながす */
    if (c && c.state !== "running") { try { await Promise.race([c.resume(), wait(400)]); } catch (e) { } }
    if (gone) return;
    if (P.ac() && P.ac().state !== "running") { a.paused = true; pendingSound = () => { if (!gone && vAudio === a) { a.paused = false; start(b); } }; return; }
    start(b);
  })();
  return a;
}
function playVoice(id, muteMs) {
  if (!hasVoice(id)) return false;
  /* まえの セリフが まだ とちゅう（タップされて いない）なら、おわってから ながす */
  if (vAudio && !vAudio.paused && !vAudio.ended && Date.now() - lastTap > 600 && !nameBusy) { const cur = vAudio; cur.addEventListener("ended", () => { if (vAudio === cur) playVoice(id, muteMs); }, { once: true }); return true; }
  if (nameBusy) { vLast = vnorm(VOICE_TEXT[id] || ""); vLastAt = Date.now(); nameBusy.then(() => playVoice(id, muteMs)); return true; }
  try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { }
  if (vAudio) { vAudio.pause(); vAudio = null; }
  vLast = vnorm(VOICE_TEXT[id] || ""); vLastAt = Date.now();
  if (P.ac()) { vAudio = webVoice(id, muteMs); if (window.MisoListen) MisoListen.mute(muteMs != null ? muteMs : 1500); return true; }
  const a = new Audio(VOICE_URL(id)); vAudio = a;
  a.addEventListener("loadedmetadata", () => { if (window.MisoListen) MisoListen.mute((a.duration || 3) * 1000 + 300); });
  if (window.MisoListen) MisoListen.mute(4000);
  a.play().catch(() => { pendingSound = () => a.play().catch(() => { }); }); return true;
}
const playVoiceThen = async (id, maxMs = 7000) => { if (nameBusy) await nameBusy; return await new Promise(ok => { if (!playVoice(id)) return ok(false); const a = vAudio, t = sT(() => ok(true), maxMs); a.addEventListener("stopped", () => { clearTimeout(t); ok(true); }, { once: true }); a.addEventListener("ended", () => { clearTimeout(t); ok(true); }, { once: true }); a.addEventListener("error", () => { clearTimeout(t); ok(false); }, { once: true }); }); };
const voice = (t, force) => { const n = vnorm(t), id = VOICE_BY_TEXT[n]; if (!id) return false; const now = Date.now(); if (n === vLast && now - vLastAt < 1500) return true; vLast = n; vLastAt = now; return playVoice(id); };
const speak = t => { if (voice(t, true)) return; try { if (LANG !== "ja" || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/<[^>]+>/g, "")); u.lang = "ja-JP"; u.rate = 0.9; u.pitch = 1.3; speechSynthesis.speak(u); if (!navigator.userActivation || !navigator.userActivation.hasBeenActive) pendingSound = () => { speechSynthesis.cancel(); speechSynthesis.speak(u); }; } catch (e) { } };
const SK_TAG = `<span class="lesson-tag">チャプター1 ・ レッスン1</span>`;
function dotsEl(n) { const d = document.createElement("div"); d.className = "dots"; d.innerHTML = "<i></i>".repeat(n); return d; }

SCENES.sk1 = sc => {
  missReset("sk");
  const steps = ["w", "k", "w", "k"]; let i = 0;
  const fill = document.createElement("div"); fill.className = "fill"; document.body.appendChild(fill);
  cleanup = () => fill.remove();
  const show = () => {
    const w = steps[i] === "w";
    fill.className = "fill " + (w ? "white" : "black");
    fill.innerHTML = `<div class="fill-word">${w ? "しろ" : "くろ"}</div><div class="fill-cat">${kuri()}<div class="bubble">${w ? "まっしろ！これは しろ だよ。" : "まっくろ！これは くろ だよ。"}</div></div><div class="fill-tap">タップして つぎへ</div>`;
    speak(w ? "まっしろ。これは、しろ、だよ。" : "まっくろ。これは、くろ、だよ。"); P.play(w ? 84 : 48, 0, 0.9, 0.2);
  };
  fill.onclick = () => { P.ac(); if (++i >= steps.length) go("sk2"); else show(); };
  show();
};

function pickScene(sc, opt) {
  /* opt: {intro, n, ask(q)→"w"|"k", draw(box, sides), say(q)} */
  opt = { ...opt, n: OLDER() ? 2 : Math.max(2, byAge(new Array(opt.n).fill(0), 2).length) };
  sc.innerHTML = SK_TAG + hero(opt.intro);
  const stage = document.createElement("div"); stage.className = opt.cls; sc.appendChild(stage);
  const say = document.createElement("div"); say.className = "say"; say.innerHTML = "&nbsp;"; sc.appendChild(say);
  const dots = dotsEl(opt.n); sc.appendChild(dots);
  const grow = document.createElement("div"); grow.className = "grow"; sc.appendChild(grow);
  const qs = []; for (let k = 0; k < opt.n; k++) qs.push(k % 2 ? "k" : "w"); if (Math.random() < .5) qs.reverse();
  let q = 0, lock = false;
  const ask = () => {
    lock = false; const want = qs[q], order = Math.random() < .5 ? ["w", "k"] : ["k", "w"];
    stage.innerHTML = ""; order.forEach(c => { const el = opt.draw(c); el.dataset.c = c; stage.appendChild(el);
      el.onclick = () => {
        if (lock) return;
        if (c === want) {
          lock = true; el.classList.add("yes"); if (q % 2) cheer(say, "せいかい！"); else { say.className = "say ok"; (say.textContent = "せいかい！", voice("せいかい！")); } P.pinpon(); earn(1, el); dots.children[q].classList.add("on");
          if (++q >= opt.n) sT(() => go(opt.next), 1300); else sT(ask, 1300);
        } else { softNo(); say.className = "say"; (say.textContent = "こっちかな？", voice("こっちかな？")); const r = stage.querySelector(`[data-c="${want}"]`); r.classList.remove("hint"); void r.offsetWidth; r.classList.add("hint"); }
      }; });
    const t = (want === "w" ? opt.askW : opt.askK); sc.querySelector(".bubble").innerHTML = `<span class="who">くりーと</span>${t}`; say.innerHTML = "&nbsp;"; speak(t);
  };
  sT(ask, 400);
}

SCENES.sk2 = sc => pickScene(sc, { intro: "", n: 6, cls: "halves", next: "sk3", askW: "しろは どっち？", askK: "くろは どっち？",
  draw: c => { const d = document.createElement("button"); d.className = "half " + (c === "w" ? "white" : "black"); d.setAttribute("aria-label", c === "w" ? "しろ" : "くろ"); return d; } });

SCENES.sk3 = sc => pickScene(sc, { intro: "", n: 4, cls: "pair", next: "sk4", askW: "しろい ねこさんは どっち？", askK: "くろい ねこさんは どっち？",
  draw: c => { const d = document.createElement("button"); d.className = "pick"; d.innerHTML = `<img src="${ART}cat_${c === "w" ? "white" : "black"}.webp" alt="${c === "w" ? "しろい ねこ" : "くろい ねこ"}">`; return d; } });

SCENES.sk4 = sc => pickScene(sc, { intro: "", n: 4, cls: "pair", next: "sk5", askW: "しろい けんばんは どっち？", askK: "くろい けんばんは どっち？",
  draw: c => { const d = document.createElement("button"); d.className = "pick keypick"; d.innerHTML = `<span class="bigkey ${c === "w" ? "kw" : "kb"}"></span>`;
    d.addEventListener("pointerdown", () => P.play(c === "w" ? 60 : 61, 0, 0.8, 0.25)); return d; } });

/* ----- キーボード（ほんものの楽器）で やる：マイクで 聞いて、画面の けんばんと 同じ ように あつかう -----
   小さい子は iPad の 画面を たたくより、おもちゃの キーボードや ピアノを たたく ほうが かんたん。
   黒鍵と白鍵の 音の ちがいを、アプリが 聞き分ける。 */
function realKeysSwitch(sc, kb, onKey, label = "ピアノで やる", hitKey = null) {
  const row = document.createElement("div"); row.className = "mic-switch";
  row.innerHTML = `<button class="btn sky" type="button">🎹 ${label}</button><span class="small mic-state">がめんの けんばんでも できるよ</span><div class="mic-lv"><b></b></div>`;
  const btn = row.querySelector("button"), st = row.querySelector(".mic-state");
  let on = false;
  btn.onclick = async () => {
    if (on) { MisoListen.stop(); on = false; btn.textContent = "🎹 " + label; st.textContent = "がめんの けんばんでも できるよ"; row.classList.remove("on"); return; }
    try {
      MisoListen.opt.low = 28; MisoListen.opt.maxHz = 4200;
      const lv = row.querySelector(".mic-lv b"); await MisoListen.start({ onLevel: x => { lv.style.width = Math.max(0, Math.min(100, Math.round(((x || -90) + 60) * 2))) + "%"; }, onNote: m => { const v = kb.els[m] ? m : kb.low + (m % 12); const el = kb.els[v]; if (el) { el.classList.remove("heard"); void el.offsetWidth; el.classList.add("heard"); } onKey(v, el, true); },
        /* たかさが はっきりしない 音（グーで まとめて たたいた など）：hitKey が ある 場面では その けんばんと して かぞえる */
        onHit: g => { if (hitKey === null) return; const v = (g !== null && isBlack(g)) ? (kb.els[g] ? g : kb.low + (g % 12)) : hitKey; const el = kb.els[v]; if (el) { el.classList.remove("heard"); void el.offsetWidth; el.classList.add("heard"); } onKey(v, el, true); } });
      on = true; row.classList.add("on"); btn.textContent = "🎹 きいているよ（とめる）"; st.textContent = "ピアノを ひいてね";
    } catch (e) { st.textContent = "マイクが つかえなかったよ"; }
  };
  const prev = cleanup; cleanup = () => { if (prev) prev(); MisoListen.stop(); MisoListen.opt.low = 45; MisoListen.opt.maxHz = 2200; };
  return row;
}

SCENES.sk5 = sc => {
  /* くりーとが「コン コン！」→ こどもが 2かい ノック → また くりーとが「コン コン！」…（いわれた かずだけ たたく） */
  const NEED = 8; let n = 0, done = false, lock = true;
  sc.innerHTML = SK_TAG + hero("こんどは くろい けんばん だけ<br>ノック ノック してみよう！<br>コン コン！");
  const say = document.createElement("div"); say.className = "say"; say.innerHTML = "&nbsp;";
  const knocks = document.createElement("div"); knocks.className = "knocks"; knocks.innerHTML = "<i></i>".repeat(NEED);
  const demo = () => {
    lock = true; say.className = "say"; say.textContent = "コン コン！"; playVoice("B10k");
    const k = [61, 63, 66, 68, 70][Math.floor(Math.random() * 5)];
    
    sT(() => { lock = false; say.className = "say"; say.textContent = "どうぞ！"; }, 1100);
  };
  const kb = keyboard(60, 1, (m, el, real) => {
    if (done) return;
    if (lock) { if (!real) P.play(m, 0, 0.6, isBlack(m) ? 0.28 : 0.2); else if (n > 0) { say.className = "say"; say.textContent = "くりーとの ばん だよ。きいてね"; } return; }
    if (isBlack(m)) {
      if (!real) { P.play(m, 0, 0.6, 0.28); knock(); } el.classList.remove("found"); void el.offsetWidth; el.classList.add("found"); sT(() => el.classList.remove("found"), 300);
      knocks.children[n].classList.add("on"); n++; say.className = "say ok"; say.textContent = n % 2 ? "コン！" : "コン コン！";
      if (n >= NEED) { done = true; sT(() => cheer(say, "じょうず！くろい けんばん だけ ノック できたね！"), 400); P.pinpon(); earn(2, kb); sT(() => go("skend"), 2200); }
      else if (n % 2 === 0) { lock = true; sT(demo, 900); }
    } else { if (!real) P.play(m, 0, 0.5, 0.15); say.className = "say"; (say.textContent = "それは しろ だよ。くろい けんばん は どこかな？", voice("それは しろ だよ。くろい けんばん は どこかな？")); }
  });
  kb.classList.add("tall"); sc.appendChild(realKeysSwitch(sc, kb, kb.onKey, undefined, 61)); sc.appendChild(kb); sc.appendChild(say); sc.appendChild(knocks);
  /* さいしょの せつめいが おわったら はじめる */
  sT(() => { if (S.scene === "sk5" && lock && n === 0) { lock = false; say.textContent = "どうぞ！"; } }, 6000);
};
function knock() { const c = P.ac(); if (!c) return; const t = c.currentTime; [0, 0.12].forEach(d => { const o = c.createOscillator(), g = c.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(900, t + d); o.frequency.exponentialRampToValueAtTime(300, t + d + 0.06); g.gain.setValueAtTime(0.25, t + d); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.08); o.connect(g); g.connect(c.destination); o.start(t + d); o.stop(t + d + 0.1); }); }

SCENES.skend = sc => {
  sc.innerHTML = SK_TAG + heroN("しろ と くろ、わかったね！<br>よく がんばりました！<br>また あした、あおうね！", "dance") +
    `<div class="endpic"><img src="${ART}cat_black.webp" alt="" style="max-height:120px"><img src="${ART}cat_white.webp" alt="" style="max-height:120px"></div>
`;
  P.chord([60, 64, 67, 72], 0, 1.6, 0.22);
  lessonResult(sc, "sk", "sk1", "w2a", "つぎの レッスンへ（くろ・しろで えんそう）");
};

/* レッスン1-1：ふたつ と みっつ を見てみる */
SCENES.lesson1 = sc => {
  missReset("l1");
  sc.innerHTML = `<span class="lesson-tag">チャプター2 ・ レッスン1</span>` +
    heroN("よーく みてみると、くろい けんばんは<br>「ふたつの グループ」と<br>「みっつの グループ」が あるよ。") +
    `<p class="small">ひくい ところから たかい ところへ、「ふたつ、みっつ」と かぞえてみよう！</p>`;
  /* さわった けんばんの グループを「ふたつ」「みっつ」と こえで いう（ピアノの おとと どうじに） */
  const kb = keyboard(48, 2, (m, el, real) => {
    if (!isBlack(m)) { if (!real) P.play(m, 0, 0.9); return; }
    const g = groupOf(m); if (!real) P.chord(g.keys, 0, 0.8, 0.2);
    if (!again.disabled) { const id = g.n === 2 ? "C3" : "C4", c = P.ac(); stopVoice(); if (window.MisoListen && MisoListen.running) MisoListen.mute(900); if (VBUF[id] && c) playVAt(id, c.currentTime); else playVoice(id); }
    g.keys.forEach(k => { const e = kb.els[k]; if (e) { e.classList.remove("heard"); void e.offsetWidth; e.classList.add("heard"); } });
  }); sc.appendChild(realKeysSwitch(sc, kb, kb.onKey)); sc.appendChild(kb); loadV("C3"); loadV("C4");
  const row = document.createElement("div"); row.className = "row"; sc.appendChild(row);
  const again = document.createElement("button"); again.className = "btn light"; again.textContent = "もういちど"; row.appendChild(again);
  const hint = document.createElement("div"); hint.className = "iguide"; sc.appendChild(hint);
  const grow = document.createElement("div"); grow.className = "grow"; sc.appendChild(grow);
  let stop = false; cleanup = () => { stop = true; };
  async function show() { hint.innerHTML = "";
    again.disabled = true; kb.querySelectorAll(".tag").forEach(t => t.remove()); Object.values(kb.els).forEach(e => e.classList.remove("glow2", "glow3"));
    /* こえ と ひかる タイミングを そろえる：1つずつ「いいおわってから」つぎへ */
    stopVoice();
    for (const g of groupsIn(48, 2)) {
      if (stop) return; g.keys.forEach(m => kb.els[m].classList.add(g.n === 2 ? "glow2" : "glow3"));
      kb.tag(g.keys, g.n === 2 ? "ふたつ" : "みっつ", "t" + g.n);
      P.chord(g.keys, 0, 0.8, 0.2); await playVoiceThen(g.n === 2 ? "C3" : "C4", 2500); await wait(450);
    }
    if (stop) return; again.disabled = false;
    hint.innerHTML = "<b>おうちのひとへ</b>くろい けんばんを さわると、くりーとが「ふたつ」「みっつ」と いいます。いっしょに いいながら さわってみてください。わかったら「わかった！」へ。";
  }
  again.onclick = show;
  (async () => { await wait(250); if (await playVoiceThen("C1")) { if (stop) return; await playVoiceThen("C2"); } if (!stop) show(); })();
  next(sc, "わかった！", "lesson1find");
};

/* レッスン1-2：ふたつのグループに チェック（タップでさがす） */
SCENES.lesson1find = sc => {
  sc.innerHTML = `<span class="lesson-tag">チャプター2 ・ レッスン1</span>` +
    hero("ふたつの くろいけんばんの グループを ぜんぶ タップしてみよう。<br>まちがわないように よーくみてね。<br>みっつじゃないからね。ふたつだよ！");
  const low = 48, oct = 3, all = groupsIn(low, oct).filter(g => g.n === 2).slice(0, few(3, 2)), found = new Set();
  const say = document.createElement("div"); say.className = "say"; say.innerHTML = "&nbsp;";
  const dots = document.createElement("div"); dots.className = "dots"; dots.innerHTML = all.map(() => "<i></i>").join("");
  const kb = keyboard(low, oct, (m, el, real) => {
    if (!real) gp(m, 0.7, 0.25);
    if (!isBlack(m)) { say.className = "say"; (say.textContent = "くろい けんばんを さがしてね", voice("くろい けんばんを さがしてね")); return; }
    const g = groupOf(m);
    if (g.n === 2) {
      if (found.has(g.id)) return;
      found.add(g.id); g.keys.forEach(k => kb.els[k].classList.add("found"));
      say.className = "say ok"; (say.textContent = "いいね！ふたつだね！", voice("いいね！ふたつだね！")); sT(() => P.pinpon(), 200); earn(1, el);
      dots.querySelectorAll("i").forEach((d, i) => d.classList.toggle("on", i < found.size));
      if (found.size === all.length) sT(() => go("lesson1quiz"), 1300);
    } else {
      g.keys.forEach(k => { const e = kb.els[k]; e.classList.remove("wrong"); void e.offsetWidth; e.classList.add("wrong"); });
      say.className = "say ng"; (say.textContent = "ダメダメ〜、それは みっつ だよ", voice("ダメダメ〜、それは みっつ だよ")); sT(() => (missOne(), P.buzz()), 150);
    }
  });
  sc.appendChild(realKeysSwitch(sc, kb, kb.onKey)); sc.appendChild(kb); sc.appendChild(say); sc.appendChild(dots);
};

/* レッスン1-3：ひかった グループは ふたつ？みっつ？ */
SCENES.lesson1quiz = sc => {
  sc.innerHTML = `<span class="lesson-tag">チャプター2 ・ レッスン1</span>` + hero("じゃあ、クイズだよ！<br>ひかった くろいけんばんは<br>ふたつ？ それとも みっつ？");
  const low = 48, oct = 2, kb = keyboard(low, oct); sc.appendChild(kb);
  const say = document.createElement("div"); say.className = "say"; say.innerHTML = "&nbsp;"; sc.appendChild(say);
  const ch = document.createElement("div"); ch.className = "choices"; sc.appendChild(ch);
  const dots = document.createElement("div"); dots.className = "dots"; sc.appendChild(dots);
  const groups = groupsIn(low, oct), N = 4;
  const order = (OLDER() ? [2, 3] : [2, 3, 3, 2]).sort(() => Math.random() - 0.5).map(n => { const c = groups.filter(g => g.n === n); return c[Math.floor(Math.random() * c.length)]; });
  dots.innerHTML = order.map(() => "<i></i>").join("");
  let q = 0, lock = false;
  const ask = () => { Object.values(kb.els).forEach(e => e.classList.remove("ask", "found", "glow3")); order[q].keys.forEach(k => kb.els[k].classList.add("ask")); P.chord(order[q].keys, 0, 0.8, 0.2); lock = false; say.innerHTML = "&nbsp;"; };
  [["ふたつ", 2], ["みっつ", 3]].forEach(([t, n]) => {
    const b = document.createElement("button"); b.className = "btn big " + (n === 2 ? "sky" : "light"); b.textContent = t; ch.appendChild(b);
    b.onclick = () => {
      if (lock) return; lock = true; const g = order[q];
      if (g.n === n) {
        g.keys.forEach(k => { kb.els[k].classList.remove("ask"); kb.els[k].classList.add(n === 2 ? "found" : "glow3"); });
        if (q % 2) cheer(say, "せいかい！"); else { say.className = "say ok"; (say.textContent = "せいかい！", voice("せいかい！")); } P.pinpon(); earn(1, b); dots.children[q].classList.add("on");
        q++; sT(() => q >= N ? go("lesson1piano") : ask(), 1200);
      } else { say.className = "say ng"; (say.textContent = "ざんねん、もういちど よーくみてね", voice("ざんねん、もういちど よーくみてね")); (missOne(), P.buzz()); sT(() => { lock = false; }, 600); }
    };
  });
  sT(ask, 500);
};

/* レッスン1-4：ほんものの ピアノで グー「タンタン」（マイクで聞く） */
SCENES.lesson1piano = sc => {
  /* 画面の けんばんは さいしょから だして、音も なる。本物の ピアノは「ピアノで やる」（グーの かたまりの 音も かぞえる） */
  sc.innerHTML = `<span class="lesson-tag">チャプター2 ・ レッスン1</span>` +
    hero("みんなの ピアノで、ふたつの くろいけんばんの グループを みつけてみよう。<br>みつけたら、グーを つくって「たんたん」って かるく ひいてみよう。") +
    `<div class="taps"><span>${noteSvg("tan", 34)}たん</span><span>${noteSvg("tan", 34)}たん</span></div>` +
    `<div class="iguide"><b>おうちのひとへ</b>がめんの けんばんで やる ときは、グーでは なく ゆび 1ぽんで ふたつの グループを「たん たん」と 2かい タップします。本物の ピアノでは グーで かるく ひきます。</div>`;
  const say = document.createElement("div"); say.className = "say"; say.innerHTML = "&nbsp;";
  const taps = sc.querySelectorAll(".taps span");
  let hits = 0, lastAt = 0, done = false, usedReal = false;
  const finish = () => { done = true; MisoListen.stop(); cheer(say, "じょうず！ふたつの グループだね！"); P.pinpon(); earn(usedReal ? 3 : 1, taps[1]); sT(() => go("lesson1end"), 1600); };
  const onNote = (m, real) => {
    if (done) return; if (real) usedReal = true; const pc = m % 12, now = performance.now();
    if (pc === 1 || pc === 3) {
      if (now - lastAt < 150) return; lastAt = now; taps[Math.min(hits, 1)].classList.add("on"); hits++;
      if (hits >= 2) { done = true; sT(finish, 500); } else { say.className = "say ok"; (say.textContent = "たん！もういっかい！", voice("たん！もういっかい！")); }
    } else if (pc === 6 || pc === 8 || pc === 10) { say.className = "say ng"; (say.textContent = "それは みっつの グループだよ", voice("それは みっつの グループだよ")); }
    else { say.className = "say ng"; (say.textContent = "それは しろい けんばんだよ", voice("それは しろい けんばんだよ")); }
  };
  const kb = keyboard(48, 2, (m, el, real) => { if (!real) { P.ac(); gp(m, .6, .28); } onNote(m, real); }); kb.classList.add("tall");
  sc.appendChild(realKeysSwitch(sc, kb, kb.onKey, undefined, kb.low + 1)); sc.appendChild(kb); sc.appendChild(say);
};

SCENES.lesson1end = sc => {
  sc.innerHTML = heroN("じょうずに ひけたかな？<br>よく がんばりました！<br>きょうの おんがくの あそびは これで おしまい！<br>また あした、あおうね！", "dance");
  P.chord([60, 64, 67, 72], 0, 1.6, 0.22); sT(() => P.chord([65, 69, 72, 77], 0.9, 1.6, 0.2), 0);
  lessonResult(sc, "l1", "lesson1", "l2a", "つぎの レッスンへ（たかい おと・ひくい おと）");
};

/* ===== レッスン2：たかい おと・ひくい おと と だいずの おへや =====
   本のチャプター1 レッスン2 のとおり：
   ① ふたつのグループの おさらい → ② 目で：たかい？ひくい？ → ③ 耳で：ことりさん？ぞうさん？
   → ④ 本物のピアノで いちばん たかい／ひくい グループを「たんたん」→ ⑤ だいずの おへやを「タタタン」と ノック */
const L2_TAG = `<span class="lesson-tag">チャプター2 ・ レッスン2</span>`;
const imgPick = (src, alt) => `<img src="${ART}${src}" alt="${alt}">`;

SCENES.l2a = sc => {
  missReset("l2");
  sc.innerHTML = L2_TAG + heroN("こんにちは！くりーと だよ！<br>きょうも いっしょに あそぼう！<br>ふたつの くろい けんばんの グループ、おぼえてるかな？<br>タップしてみて！");
  
  const say = document.createElement("div"); say.className = "say"; say.innerHTML = "&nbsp;";
  let ok = false;
  const kb = keyboard(48, 2, (m, el, real) => {
    if (!real) { if (isBlack(m)) P.chord(groupOf(m).keys, 0, 0.9, 0.26); else P.play(m, 0, 0.7, 0.25); } if (ok) return;
    if (!isBlack(m)) { say.className = "say"; (say.textContent = "くろい けんばんだよ", voice("くろい けんばんだよ")); return; }
    const g = groupOf(m);
    if (g.n === 2) { ok = true; g.keys.forEach(k => kb.els[k] && kb.els[k].classList.add("found")); cheer(say, "おぼえてたね！"); sT(() => P.pinpon(), 450); earn(1, el); sT(() => go("l2b"), 1700); }
    else { g.keys.forEach(k => { const e = kb.els[k]; e.classList.remove("wrong"); void e.offsetWidth; e.classList.add("wrong"); }); say.className = "say ng"; (say.textContent = "それは みっつ だよ", voice("それは みっつ だよ")); softNo(); }
  });
  sc.appendChild(realKeysSwitch(sc, kb, kb.onKey, undefined, kb.low + 1)); sc.appendChild(kb); sc.appendChild(say);
};

/* ピアノ全体（88けん）を小さく出して、はしっこの グループを光らせる */
function fullKeyboard() { const kb = keyboard(24, 7); kb.classList.add("full"); return kb; }
function hiLoQuiz(sc, opt) {
  opt = { ...opt, n: few(opt.n, 2) };
  sc.innerHTML = L2_TAG + hero(opt.intro);
  const stage = document.createElement("div"); stage.className = "hl-stage"; sc.appendChild(stage);
  const say = document.createElement("div"); say.className = "say"; say.innerHTML = "&nbsp;"; sc.appendChild(say);
  const ch = document.createElement("div"); ch.className = "pair"; sc.appendChild(ch);
  const dots = dotsEl(opt.n); sc.appendChild(dots);
  const qs = []; for (let k = 0; k < opt.n; k++) qs.push(k % 2 ? "lo" : "hi"); qs.sort(() => Math.random() - .5);
  let q = 0, lock = false;
  const buttons = {};
  /* みぎて・ひだりては すこしずつ：4さい いじょうは「たかい ことりさんの みぎて／ひくい ぞうさんの ひだりて」、ちいさい子は「〜の おてて」 */
  [["lo", "elephant_m.webp", (S.age || 0) >= 4 ? "ひくい ぞうさんの ひだりて" : "ひくい ぞうさんの おてて"], ["hi", "bird_m.webp", (S.age || 0) >= 4 ? "たかい ことりさんの みぎて" : "たかい ことりさんの おてて"]].forEach(([k, img, t]) => {
    const b = document.createElement("button"); b.className = "pick hl"; b.dataset.c = k; b.innerHTML = imgPick(img, t) + `<span>${t.split("（")[0]}</span>`; ch.appendChild(b); buttons[k] = b;
    b.onclick = () => {
      if (lock) return; const want = qs[q];
      if (k === want) {
        lock = true; b.classList.add("yes"); say.className = "say ok"; say.textContent = k === "hi" ? "せいかい！ことりさんの たかい おと！" : "せいかい！ぞうさんの ひくい おと！"; voice(say.textContent);
        P.pinpon(); earn(1, b); dots.children[q].classList.add("on");
        /* 「せいかい！…」を いいおわってから つぎの もんだい（おとが かぶらない） */
        (async () => { await wait(900); await untilQuiet(6000); await wait(350); b.classList.remove("yes"); if (++q >= opt.n) go(opt.next); else ask(); })();
      } else { softNo(); say.className = "say"; say.textContent = "もういちど よーく " + (opt.ear ? "きいてね" : "みてね"); voice(say.textContent); const r = buttons[want]; r.classList.remove("hint"); void r.offsetWidth; r.classList.add("hint"); sT(() => opt.play && opt.play(want), 500); }
    };
  });
  /* つぎの もんだいは いちど けしてから ひからせなおす（おなじ こたえが つづいても「あたらしい もんだい」と わかる） */
  /* もんだいごとに くりーとが もういちど きく。ピアノは けさずに、ひかりだけ けして ひからせなおす */
  const ask = async () => { lock = true; say.innerHTML = "&nbsp;"; const first = !ask.done; ask.done = true;
    if (opt.clear) opt.clear(stage); await wait(450);
    if (opt.askFirst && !first && opt.reask) { await playVoiceThen(opt.reask, 5000); await wait(200); }
    opt.show(stage, qs[q]);
    if (!opt.askFirst && !first && opt.reask) { await wait(250); playVoice(opt.reask); }
    lock = false; };
  /* はじめの せつめいを いいおわってから はじめる */
  (async () => { const stopFx = opt.introFx ? opt.introFx(stage) : null; await wait(900); await untilQuiet(15000); if (stopFx) stopFx(); await wait(300); ask(); })();
}
const untilQuiet = async ms => { const t0 = Date.now(); while (voiceBusy() && Date.now() - t0 < ms) await wait(120); };
/* ことりさん＝たかい ふたつの グループを ♩♩♩♩ かるく、ぞうさん＝ひくい グループを 𝅗𝅥𝅗𝅥 おもく */
function playHiLo(c) {
  if (c === "hi") { [0, .35, .7, 1.05].forEach(t => P.chord([97, 99], t, 0.25, 0.16)); }
  /* いちばん ひくい おとは スマホの スピーカーでは きこえないので、1オクターブ うえを かさねる */
  else { [0, .9].forEach(t => { P.chord([25, 27, 37, 39], t, 0.9, 0.34); P.chord([49, 51], t, 0.9, 0.16); }); }
}

SCENES.l2b = sc => hiLoQuiz(sc, { n: 4, next: "l2c",
  /* せつめいの あいだ：「みぎの はしっこは たかい おと」で みぎはし、「ひだりの はしっこは ひくい おと」で ひだりはしが ひかる */
  reask: "D3q",
  clear: stage => { if (stage.kb) Object.values(stage.kb.els).forEach(e => e.classList.remove("ask")); },
  introFx: stage => { stage.innerHTML = ""; const kb = fullKeyboard(); stage.appendChild(kb); stage.kb = kb; const keys = Object.keys(kb.els).map(Number);
    const hi = keys.filter(k => k >= 96), lo = keys.filter(k => k <= 33); let cur = "";
    const set = w => { if (w === cur) return; cur = w; keys.forEach(k => kb.els[k].classList.remove("ask")); (w === "hi" ? hi : w === "lo" ? lo : []).forEach(k => kb.els[k].classList.add("ask")); };
    const t = sI(() => { const a = vAudio; if (!a || !/D3\.mp3/.test(a.src || "")) return; const x = a.currentTime; set(x < .3 ? "" : x < 3.45 ? "hi" : x < 6.9 ? "lo" : ""); }, 100);
    return () => { clearInterval(t); set(""); }; },
  intro: "ピアノの みぎの はしっこは たかい おと、ひだりの はしっこは ひくい おと だよ。<br>ひかった ふたつの グループは たかい？ ひくい？",
  show: (stage, c) => { let kb = stage.kb; if (!kb) { stage.innerHTML = ""; kb = fullKeyboard(); stage.appendChild(kb); stage.kb = kb; } const keys = c === "hi" ? [97, 99] : [25, 27]; keys.forEach(k => { const e = kb.els[k]; e.classList.remove("ask"); void e.offsetWidth; e.classList.add("ask"); }); } });

SCENES.l2c = sc => hiLoQuiz(sc, { n: 4, next: "l2d", ear: true, play: playHiLo, reask: "D4q", askFirst: true,
  intro: "こんどは みないで、みみで きいてね。<br>ぞうさん？ ことりさん？",
  show: (stage, c) => { stage.innerHTML = `<button class="btn sky big listen-again" type="button">もういちど きく</button>`; stage.querySelector("button").onclick = () => playHiLo(c); sT(() => playHiLo(c), 300); } });

/* ④ 本物のピアノ：いちばん たかい グループを みぎてで、いちばん ひくい グループを ひだりてで「たんたん」 */
SCENES.l2d = sc => {
  const steps = [
    { k: "hi", text: "みんなの ピアノで、いちばん たかい ところの ふたつの くろい けんばんを、みぎてで グーを つくって「たんたん！」", ok: m => m >= 73, img: "bird_m.webp", after: "たかい おとは ことりさんの ように かわいい おと だったかな？" },
    { k: "lo", text: "こんどは いちばん ひくい ところの ふたつの くろい けんばんを、ひだりてで グーを つくって「たんたん！」", ok: m => m <= 51, img: "elephant_m.webp", after: "ひくい おとは ぞうさんの ように、おおきな ふとい おと だったかな？" }];
  let i = 0, hits = 0, lastAt = 0, done = false, screen = null, busy = true;
  /* こえは 1つずつ：いいおわってから つぎ（かさならない） */
  const sayThen = async t => { const id = VOICE_BY_TEXT[vnorm(t)]; stopVoice(); if (window.MisoListen && MisoListen.running) MisoListen.mute(8000); if (id) await playVoiceThen(id, 9000); if (window.MisoListen && MisoListen.running) MisoListen.mute(250); };
  sc.innerHTML = L2_TAG + `<div class="hero"><img class="kuri" id="l2dImg" src="${ART}bird_m.webp" alt=""><div class="bubble" id="l2dB"></div></div>
    <div class="mic" id="mic"><div class="ring"><svg viewBox="0 0 24 24" fill="none" stroke="#4F8DBA" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></div>
    <div class="taps"><span>${noteSvg("tan", 34)}たん</span><span>${noteSvg("tan", 34)}たん</span></div></div><div class="say" id="say">&nbsp;</div><div class="grow"></div>`;
  const say = sc.querySelector("#say"), mic = sc.querySelector("#mic"), taps = sc.querySelectorAll(".taps span");
  const start = document.createElement("button"); start.className = "btn big sky"; start.textContent = "ピアノで きかせてね"; sc.appendChild(start);
  const skip = document.createElement("button"); skip.className = "btn light"; skip.textContent = "ピアノが ないときは こちら"; sc.appendChild(skip);
  const show = async () => { busy = true; const s = steps[i]; if (screen) screenKb(); sc.querySelector("#l2dB").innerHTML = `<span class="who">くりーと</span>${s.text}`; sc.querySelector("#l2dImg").src = ART + s.img; sc.querySelector("#l2dImg").className = "kuri " + (s.k === "hi" ? "kotori-s" : "zou-l"); taps.forEach(t => t.classList.remove("on")); hits = 0;
    await wait(300); await sayThen(s.text); if (S.scene === "l2d") busy = false; };
  const stepDone = async () => {
    busy = true; const s = steps[i]; cheer(say, "じょうず！"); stopVoice(); await wait(500); P.pinpon(); earn(screen ? 1 : 2, mic); await wait(500);
    sc.querySelector("#l2dB").innerHTML = `<span class="who">くりーと</span>${s.after}`; await sayThen(s.after); await wait(400);
    if (S.scene !== "l2d") return;
    if (++i >= steps.length) { done = true; MisoListen.stop(); mic.classList.remove("on"); goTo("l2e"); }
    else { say.innerHTML = "&nbsp;"; show(); }
  };
  start.onclick = async () => {
    start.disabled = true; say.className = "say"; (say.textContent = "きいているよ…", voice("きいているよ…"));
    MisoListen.opt.low = 28; MisoListen.opt.maxHz = 4200;
    try {
      await MisoListen.start({
        onLevel: db => mic.style.setProperty("--lv", Math.max(.8, Math.min(1.25, .8 + (db + 60) / 80))),
        onNote: m => onNote(m)
      });
      mic.classList.add("on"); start.hidden = true;
    } catch (e) { start.disabled = false; say.className = "say ng"; (say.textContent = "マイクが つかえなかったよ", voice("マイクが つかえなかったよ")); }
  };
  function onNote(m) {
          if (done || busy) return; const pc = m % 12, now = performance.now(), s = steps[i];
          if (pc !== 1 && pc !== 3) { say.className = "say ng"; say.textContent = isBlack(m) ? "それは みっつの グループだよ" : "それは しろい けんばんだよ"; return; }
          if (!s.ok(m)) { say.className = "say ng"; say.textContent = s.k === "hi" ? "もっと みぎの、たかい ところだよ" : "もっと ひだりの、ひくい ところだよ"; return; }
          if (now - lastAt < 150) return; lastAt = now; taps[Math.min(hits, 1)].classList.add("on"); hits++;
          if (hits >= 2) stepDone(); else { say.className = "say ok"; say.textContent = "たん！もういっかい！"; stopVoice(); if (window.MisoListen && MisoListen.running) MisoListen.mute(1200); playVoice("C10"); }
  }
  /* ピアノがない日：とばさずに、画面の けんばんで。たかい とき は みぎの はしっこ、ひくい とき は ひだりの はしっこを 見せる */
  function screenKb() {
    if (screen) screen.remove(); const hi = steps[i].k === "hi";
    screen = hi ? keyboard(84, 1, m => { P.play(m, 0, .6, .25); onNote(m); }, 3) : keyboard(24, 2, m => { P.play(m, 0, .6, .25); onNote(m); }); screen.classList.add("tall");
    const cap = document.createElement("div"); cap.className = "small"; cap.style.textAlign = hi ? "right" : "left"; cap.textContent = hi ? "ピアノの みぎの はしっこ →" : "← ピアノの ひだりの はしっこ";
    screen.prepend(cap); mic.after(screen);
  }
  skip.onclick = () => {
    MisoListen.stop(); start.hidden = true; skip.hidden = true; mic.classList.remove("on"); mic.querySelector(".ring").hidden = true;
    screenKb(); say.className = "say"; say.textContent = "がめんの けんばんで やってみよう";
  };
  cleanup = () => { MisoListen.stop(); MisoListen.opt.low = 45; MisoListen.opt.maxHz = 2200; };
  show();
};

/* ⑤ だいずの おへや：まんなかの ふたつの くろい けんばんで「タタタン」と ノック（3かい）→ ドアが あく */
SCENES.l2e = sc => {
  sc.innerHTML = L2_TAG + hero("あれ？ だいずの おへやから、おかしな おとが きこえるよ…<br>ちょっと のぞきみに いってみない？") + `<div class="choices"></div><div class="grow"></div>`;
  
  P.play(79, 0.2, 0.2, 0.12); P.play(76, 0.45, 0.2, 0.12);
  const box = sc.querySelector(".choices");
  ["いく", "ちょっとだけ いく"].forEach((t, i) => { const x = document.createElement("button"); x.className = "btn big " + (i ? "light" : ""); x.textContent = t; x.onclick = () => go("l2f"); box.appendChild(x); });
};

SCENES.l2f = sc => {
  const ROUNDS = 3; let round = 0, taps = [], phase = "demo", tmr = 0;
  sc.innerHTML = L2_TAG + hero("まんなかの ふたつの くろい けんばんで、「タタタン！」って ノック してね。<br>くりーとの まねっこ だよ。") + rhythmStrip(["tata", "tan"]) +
    `<div class="door-wrap"><div class="door" id="door"><div class="knob"></div><div class="plate">だいず</div></div><img class="door-in" src="${ART}calico_cookie.webp" alt="だいず"></div>
`;
  const say = document.createElement("div"); say.className = "say"; say.id = "say"; say.innerHTML = "&nbsp;"; const door = sc.querySelector("#door");
  const dots = dotsEl(ROUNDS); const kb = keyboard(60, 1, (m, el, real) => {
    if (phase !== "you") { if (!real) gp(m, .4, .15); return; }
    if (!(m === 61 || m === 63)) { if (!real) P.play(m, 0, .4, .15); say.className = "say"; (say.textContent = "まんなかの ふたつの くろい けんばん だよ", voice("まんなかの ふたつの くろい けんばん だよ")); return; }
    if (!real) { P.chord([61, 63], 0, .35, .22); knock(); } el.classList.add("found"); sT(() => el.classList.remove("found"), 200);
    taps.push(performance.now()); clearTimeout(tmr); tmr = sT(check, 900);
  });
  /* 押した けんばんは まんなかの ふたつ（ド♯・レ♯）だけ ひかる */
  kb.els[61].classList.add("glow2"); kb.els[63].classList.add("glow2");
  sc.appendChild(realKeysSwitch(sc, kb, kb.onKey, undefined, kb.low + 1)); sc.appendChild(kb); sc.appendChild(say); sc.appendChild(dots);
  /* お手本 → テンポに あわせた「さん、はい！」→ くりーとも いっしょに「タ タ タン！」（♪♪♩ ♩=90） */
  const beat = 60 / 90; ["I1", "I2", "D13", "G8"].forEach(loadV);
  const ttt = (t0, withVoice) => [[0, "I2", .2], [beat / 2, "I2", .2], [beat, "I1", .5]].forEach(([dt, v, d]) => {
    if (withVoice) playVAt(v, t0 + dt); sT(() => { if (withVoice) { knock(); P.chord([61, 63], 0, d, .18); } }, Math.max(0, (t0 + dt - P.ac().currentTime) * 1000)); });
  async function demo() {
    phase = "demo"; taps = []; say.className = "say"; say.textContent = "きいてね。";
    const real = window.MisoListen && MisoListen.running;
    await playVoiceThen("G8", 3000); await wait(200);
    const c = P.ac(), t0 = c.currentTime + .25, t1 = t0 + beat * 2, t2 = t1 + beat * 2;
    if (real) MisoListen.mute((t2 - c.currentTime) * 1000 - 150);
    ttt(t0, true); sT(() => { say.textContent = "タ タ タン！"; }, 250);
    countIn("D13", t1, beat); sT(() => { say.textContent = "さん、はい！"; }, (t1 - c.currentTime) * 1000);
    sT(() => { phase = "you"; say.className = "say ok"; say.textContent = "いっしょに！ タ タ タン！"; }, (t2 - c.currentTime) * 1000 - 200);
    /* がめんで やるときは くりーとも いっしょに こえを だす（ピアノで やるときは マイクが ひろうので こえは ださない） */
    if (!real) [[0, "I2"], [beat / 2, "I2"], [beat, "I1"]].forEach(([dt, v]) => playVAt(v, t2 + dt));
  }
  function check() {
    phase = "check"; const t = taps; taps = [];
    let ok = t.length === 3 || (EASY() && t.length > 0); if (ok && t.length === 3) { const g1 = t[1] - t[0], g2 = t[2] - t[1]; ok = g1 > 120 && g2 > 120 && g1 < 900 && g2 < 900 && Math.max(g1, g2) / Math.min(g1, g2) < 1.9; }
    if (ok) {
      dots.children[round].classList.add("on"); round++; earn(1, door); P.pinpon();
      door.style.setProperty("--open", round / ROUNDS);
      if (round >= ROUNDS) { phase = "end"; say.className = "say ok"; cheer(say, "ガチャ！ ドアが あいたよ！"); sT(() => go("l2g"), 1200); }
      else { say.className = "say ok"; say.textContent = ["コンコン… あれ？ へんじが ないね。もういちど！", "ドアが すこし あいたよ！もういっかい！"][round - 1]; (async () => { await playVoiceThen(round === 1 ? "D14" : "D15", 5000); await wait(400); if (S.scene === "l2f") demo(); })(); }
    } else { softNo(); say.className = "say"; say.textContent = t.length < 3 ? "タ タ タン、みっつ ノック だよ。もういちど！" : "タ タ タン、もういちど きいてね"; sT(demo, 1500); }
  }
  { const prev = cleanup; cleanup = () => { clearTimeout(tmr); if (prev) prev(); }; }
  (async () => { await wait(600); await untilQuiet(12000); await wait(300); if (S.scene === "l2f") demo(); })();
};

SCENES.l2g = sc => {
  sc.innerHTML = L2_TAG + `<div class="peek"><img src="${ART}calico_cookie.webp" alt="クッキーを たべる だいず"></div>` +
    hero("だいず、なに してるの？", "") + `<div class="grow"></div>`;
  const lines = [["だいず", "いまは だめ〜！"], ["くりーと", "あーっ！ だいず、ぬすみぐい してたー！"], ["くりーと", "もう、だいずったら！<br>みんな、ノック じょうず だったよ！"]];
  let k = 0; const b = sc.querySelector(".bubble");
  speak("だいず、なに してるの？");
  const nxt = document.createElement("button"); nxt.className = "btn big"; nxt.textContent = "つぎへ"; sc.appendChild(nxt);
  nxt.onclick = () => {
    if (k >= lines.length) { go("l2end"); return; }
    const [who, t] = lines[k++]; b.innerHTML = `<span class="who">${who}</span>${t}`; speak(t); if (k === 1) { P.play(72, 0, .2, .2); P.play(67, .15, .4, .2); }
  };
};

SCENES.l2end = sc => {
  sc.innerHTML = L2_TAG + heroN("きょうは、たかい おと と ひくい おと が わかったね！<br>よく がんばりました！<br>また あした、あおうね！", "dance") +
    `<div class="endpic"><img src="${ART}elephant_m.webp" alt="" style="max-height:130px"><img src="${ART}bird_m.webp" alt="" style="max-height:110px"></div>
`;
  P.chord([60, 64, 67, 72], 0, 1.6, 0.22);
  lessonResult(sc, "l2", "l2a", "g3", "つぎの レッスンへ（ふたつ・みっつの きょく）");
};

/* ===== レッスン3：ふたつ・みっつの あそびの きょく（はこ だけ。音源と 合図は あとで 入れる） =====
   きょくの データ：
     audio : アツコさんの 音源（mp3）。まだ ない ときは null → アプリの ピアノで 仮の 伴奏
     bpm   : はやさ、 lead: 最初の 合図までの 拍数
     cues  : [拍, グループ(2か3), 手("R"/"L"/"RL")] … どこで「タンタン」するか
   音源が 来たら、ここに ファイル名 と 合図を 書き足す だけで うごく。 */
const L3_SONGS = [
  { id: "demo", title: "ふたつ・みっつ マーチ（かり）", audio: null, bpm: 96, lead: 4,
    cues: [[0, 2, "R"], [2, 2, "R"], [4, 3, "R"], [6, 3, "R"], [8, 2, "L"], [10, 2, "L"], [12, 3, "L"], [14, 3, "L"], [16, 2, "RL"], [18, 3, "RL"], [20, 2, "RL"], [22, 2, "RL"]] }
];
const L3_TAG = `<span class="lesson-tag">チャプター2 ・ レッスン4（じゅんびちゅう）</span>`;
SCENES.l3 = sc => {
  sc.innerHTML = L3_TAG + heroN("おんがくに あわせて、くろい けんばんで グーを つくって「たんたん」しよう！<br>ひかった グループを ひいてね。") +
    `<div class="card small" style="text-align:left">保護者の方へ：このレッスンの曲（音源）は準備中です。今は仮の曲で、しくみだけ試せます。年齢や理解度によっては、このレッスンを飛ばしてチャプター2へ進んでも大丈夫です。</div>`;
  const song = L3_SONGS[0], beat = 60 / song.bpm;
  const say = document.createElement("div"); say.className = "say"; say.innerHTML = "&nbsp;";
  const hand = document.createElement("div"); hand.className = "say"; hand.innerHTML = "&nbsp;";
  let hits = 0, active = null, startAt = 0, timers = [], playing = false;
  const kb = keyboard(48, 2, (m, el, real) => {
    if (!real) P.play(m, 0, .4, .2);
    if (!playing || !active || !isBlack(m)) return;
    const g = groupOf(m); if (g.n !== active.n || active.done) return;
    active.done = true; hits++; g.keys.forEach(k => kb.els[k] && kb.els[k].classList.add("found")); say.className = "say ok"; (say.textContent = "いいね！", voice("いいね！"));
  });
  hand.className = "say"; sc.appendChild(realKeysSwitch(sc, kb, kb.onKey)); sc.appendChild(kb); sc.appendChild(hand); sc.appendChild(say);
  const startBtn = document.createElement("button"); startBtn.className = "btn big"; startBtn.textContent = "はじめる"; sc.appendChild(startBtn);
  const clear = () => Object.values(kb.els).forEach(e => e.classList.remove("glow2", "glow3", "found"));
  function accompaniment(t0) { /* 仮の伴奏：ド・ソの ピアノ（音源が 来たら そちらを 鳴らす） */
    const total = song.lead + song.cues[song.cues.length - 1][0] + 4;
    for (let b = 0; b < total; b++) { P.play(b % 2 ? 43 : 36, t0 + b * beat, beat * .9, .18); if (b % 2 === 0) P.chord([60, 64, 67], t0 + b * beat, beat * .8, .08); }
  }
  startBtn.onclick = () => {
    startBtn.hidden = true; playing = true; hits = 0; P.ac();
    const t0 = 0.3; accompaniment(t0);
    sT(() => playVoice("E2"), Math.max(0, (t0 - 0.15) * 1000));
    for (let b = 0; b < song.lead; b++) timers.push(sT(() => { say.className = "say"; say.textContent = ["いち", "に", "さん", "はい！"][b] || ""; }, (t0 + b * beat) * 1000));
    song.cues.forEach(([cb, n, h], i) => {
      const at = (t0 + (song.lead + cb) * beat) * 1000;
      timers.push(sT(() => {
        clear(); const g = groupsIn(48, 2).filter(x => x.n === n); const pick = h === "L" ? g[0] : h === "R" ? g[g.length - 1] : null;
        (pick ? [pick] : g).forEach(x => x.keys.forEach(k => kb.els[k].classList.add(n === 2 ? "glow2" : "glow3")));
        active = { n, done: false }; say.className = "say"; say.textContent = n === 2 ? "ふたつ！ たんたん" : "みっつ！ たんたん"; playVoice(n === 2 ? "E3" : "E4", 350);
        hand.textContent = h === "R" ? "みぎて" : h === "L" ? "ひだりて" : "りょうて";
      }, at));
    });
    const end = (t0 + (song.lead + song.cues[song.cues.length - 1][0] + 3) * beat) * 1000;
    timers.push(sT(() => {
      playing = false; clear(); hand.innerHTML = "&nbsp;"; const got = Math.min(hits, song.cues.length);
      say.className = "say ok"; say.textContent = `${song.cues.length}かいの うち ${got}かい できたよ！`;
      if (got > 0) earn(Math.ceil(got / 3), say);
      const again = document.createElement("button"); again.className = "btn light"; again.textContent = "もういちど"; again.onclick = () => go("l3"); sc.appendChild(again);
      next(sc, "おうちに もどる", "home");
    }, end));
  };
  const prev = cleanup; cleanup = () => { timers.forEach(clearTimeout); if (prev) prev(); };
};

/* ===== チャプター1 レッスン2：くろで えんそう・しろで えんそう =====
   ① しろ／くろの けんばんを タップ → ② きょうは くろで えんそう（くろい けんばん だけで すきに ひく。くろだけの 伴奏）
   → ③ きょうは しろで えんそう（しろい けんばん だけ。伴奏つき）
   チャプター1は しろ と くろ だけ。ふたつ・みっつは チャプター2 から。 */
const C2_TAG = `<span class="lesson-tag">チャプター1 ・ レッスン2</span>`;
const G3_TAG = `<span class="lesson-tag">チャプター2 ・ レッスン3</span>`;
const C2_BEAT = 60 / 100;
/* 録音が あれば アツコさんの声、なければ 機械の声（マイクを つかっている ときは だまる） */
const sv = t => speak(t);

SCENES.w2a = sc => {
  missReset("w2");
  const INTRO = "きょうは、くろい けんばん と しろい けんばんで えんそう しよう！<br>さいしょに、しろ と くろ の おさらい だよ。";
  sc.innerHTML = C2_TAG + `<div class="hero">${kuri()}${bubble((S.name ? esc(nm()) + "！<br>" : "") + INTRO)}</div>`;
  const say = document.createElement("div"); say.className = "say"; say.innerHTML = "&nbsp;";
  const qs = ["w", "k", "k", "w"].sort(() => Math.random() - .5), dots = dotsEl(qs.length); let q = 0, lock = true;
  const ASK = { w: "しろい けんばんを タップしてね", k: "くろい けんばんを タップしてね" };
  const kb = keyboard(48, 2, (m, el, real) => {
    if (!real) P.play(m, 0, .6, .25); if (lock) return;
    const c = isBlack(m) ? "k" : "w";
    if (c === qs[q]) {
      lock = true; el.classList.add("found"); sT(() => el.classList.remove("found"), 900);
      if (q % 2) cheer(say, "せいかい！"); else { say.className = "say ok"; say.textContent = "せいかい！"; voice("せいかい！"); }
      P.pinpon(); earn(1, el); dots.children[q].classList.add("on");
      if (++q >= qs.length) sT(() => go("w2b"), 1300); else sT(ask, 1300);
    } else { softNo(); say.className = "say ng"; say.textContent = c === "w" ? "それは しろ だよ" : "それは くろ だよ"; sv(say.textContent); }
  });
  const ask = () => { lock = false; MisoListen.mute(2200); sc.querySelector(".bubble").innerHTML = `<span class="who">くりーと</span>${ASK[qs[q]]}`; say.innerHTML = "&nbsp;"; speak(ASK[qs[q]]); };
  kb.classList.add("tall"); sc.appendChild(realKeysSwitch(sc, kb, kb.onKey)); sc.appendChild(kb); sc.appendChild(say); sc.appendChild(dots);
  (async () => { await wait(300); if (S.name) await playName(); if (!(await playVoiceThen("F1", 9000))) { speak(INTRO); await wait(5500); } await wait(300); if (S.scene === "w2a") ask(); })();
};

/* 伴奏：1小節＝4拍。ベース（1・3拍）と 和音（2・4拍）の「ブン チャッ」。
   timers で 1小節ずつ 予約するので、ページを はなれると すぐ 止まる。 */
function backing(bars, prog, onBar) {
  const timers = []; let on = true;
  bars.forEach((_, i) => timers.push(sT(() => {
    if (!on) return; const [bass, ch] = prog[i % prog.length];
    P.play(bass, 0, C2_BEAT * 1.8, .2); P.chord(ch, C2_BEAT, C2_BEAT * .8, .07);
    P.play(bass + 7, C2_BEAT * 2, C2_BEAT * 1.8, .16); P.chord(ch, C2_BEAT * 3, C2_BEAT * .8, .07);
    if (onBar) onBar(i);
  }, i * 4 * C2_BEAT * 1000)));
  return () => { on = false; timers.forEach(clearTimeout); };
}
const PROG_WHITE = [[36, [60, 64, 67]], [41, [60, 65, 69]], [43, [59, 62, 67]], [36, [60, 64, 67]]];       // ド・ファ・ソ・ド
const PROG_BLACK = [[42, [61, 66, 70]], [39, [58, 63, 66]], [42, [61, 66, 70]], [37, [61, 65, 68]]];       // くろい けんばんの ひびき（ソ♭・ミ♭m・ソ♭・レ♭）

function freePlay(sc, o) {
  const BARS = 6, GOAL = 10;
  sc.innerHTML = C2_TAG + `<div class="today ${o.color === "w" ? "tw" : "tk"}">きょうは ${o.color === "w" ? "しろ" : "くろ"}！</div>` + hero(o.intro);
  const say = document.createElement("div"); say.className = "say"; say.innerHTML = "&nbsp;";
  const meter = document.createElement("div"); meter.className = "meter"; meter.innerHTML = "<b></b>";
  let n = 0, playing = false, stop = null, lastWrong = 0;
  const kb = keyboard(48, 2, (m, el, real) => {
    const good = o.color === "w" ? !isBlack(m) : isBlack(m);
    if (!real) P.play(m, 0, good ? .7 : .4, good ? .3 : .15);
    if (!playing) return;
    if (good) {
      n++; meter.firstChild.style.width = Math.min(100, n / GOAL * 100) + "%";
      if (el) { el.classList.remove("found"); void el.offsetWidth; el.classList.add("found"); sT(() => el.classList.remove("found"), 250); }
      if (n === GOAL) { say.className = "say ok"; say.textContent = "じょうず！"; sv("じょうず！"); sT(endPlay, 900); }
    } else {
      const now = Date.now(); if (now - lastWrong < 1200) return; lastWrong = now;
      missOne(); say.className = "say ng"; say.textContent = o.wrong; sv(o.wrong);
      if (el) { el.classList.remove("wrong"); void el.offsetWidth; el.classList.add("wrong"); }
    }
  });
  kb.classList.add("tall", o.color === "w" ? "only-w" : "only-k");
  sc.appendChild(realKeysSwitch(sc, kb, kb.onKey, undefined, (o.color === "w" ? kb.low : kb.low + 1))); sc.appendChild(kb); sc.appendChild(meter); sc.appendChild(say);
  const startBtn = document.createElement("button"); startBtn.className = "btn big"; startBtn.textContent = "はじめる"; sc.appendChild(startBtn);
  startBtn.onclick = () => {
    startBtn.hidden = true; P.ac(); playing = true; n = 0; say.className = "say"; say.textContent = "すきなように ひいてね♪";
    stop = pad(o.color === "w" ? PAD_WHITE : PAD_BLACK);
    endT = sT(endPlay, 18000);
  };
  let endT = 0, ended = false;
  function endPlay() {
      if (ended || !playing) return; ended = true; clearTimeout(endT);
      playing = false; if (stop) stop(); stop = null;
      if (n >= 6) { cheer(say, o.done); P.pinpon(); earn(n >= GOAL ? 2 : 1, meter); }
      else { say.className = "say"; say.textContent = o.more; sv(o.more); }
      const again = document.createElement("button"); again.className = "btn light"; again.textContent = "もういちど ひく"; again.onclick = () => go(S.scene); sc.appendChild(again);
      next(sc, "つぎへ", o.next);
  }
  const prev = cleanup; cleanup = () => { playing = false; if (stop) stop(); if (prev) prev(); };
}

SCENES.w2c = sc => freePlay(sc, { color: "w", prog: PROG_WHITE, next: "w2s2",
  intro: "こんどは しろで えんそう しよう！<br>しろい けんばんを すきなように ひいてね。",
  wrong: "それは くろ だよ。きょうは しろ！", done: "しろで じょうずに えんそう できたね！", more: "もっと たくさん ひいてみよう！" });

SCENES.w2b = sc => freePlay(sc, { color: "k", prog: PROG_BLACK, next: "w2s1",
  intro: "きょうは くろで えんそう しよう！<br>おんがくに あわせて、くろい けんばんを すきなように ひいてね。",
  wrong: "それは しろ だよ。きょうは くろ！", done: "くろで じょうずに えんそう できたね！", more: "もっと たくさん ひいてみよう！" });

/* 音符の 絵（タン＝4分、タタ＝8分ふたつ、ター＝2分）。画面の すみに ちいさく 出して、目でも わかるように */
const APPLE = (function () {
	var R = '#e2453c', RD = '#b8322b';
	var bodyD = 'M55 30 C40 18 14 22 12 50 C10 78 32 100 48 100 C52 100 54 97 55 97 C56 97 58 100 62 100 C78 100 100 78 98 50 C96 22 70 18 55 30Z';
	var body = '<path d="' + bodyD + '" fill="' + R + '" fill-opacity=".28" stroke="' + RD + '" stroke-width="4"/>';
	var shine = '<ellipse cx="34" cy="50" rx="7" ry="13" fill="#fff" fill-opacity=".7" transform="rotate(20 34 50)"/>';
	function stem(dx) { return '<path d="M' + (55 + dx) + ' 31 C' + (55 + dx) + ' 22 ' + (57 + dx) + ' 15 ' + (61 + dx) + ' 10" stroke="#7a4a26" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M' + (60 + dx) + ' 16 C' + (70 + dx) + ' 6 ' + (84 + dx) + ' 8 ' + (88 + dx) + ' 14 C' + (80 + dx) + ' 22 ' + (68 + dx) + ' 22 ' + (60 + dx) + ' 16Z" fill="#6cae4a"/>'; }
	function clip(id, x, y, w, h) { return '<clipPath id="' + id + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/></clipPath>'; }
	var cut = '<line x1="55" y1="28" x2="55" y2="98" stroke="' + RD + '" stroke-width="4"/>';
	var q = '<svg viewBox="0 0 110 110">' + body + shine + stem(0) + '</svg>';
	var e = '<svg viewBox="-6 0 122 110"><defs>' + clip('mga-e1', 0, 0, 55, 110) + clip('mga-e2', 55, 0, 55, 110) + '</defs>' +
		'<g transform="translate(-5 0)" clip-path="url(#mga-e1)">' + body + shine + cut + '<ellipse cx="50" cy="65" rx="3" ry="5" fill="#6b3a1f"/></g>' +
		'<g transform="translate(5 0)" clip-path="url(#mga-e2)">' + body + cut + '<ellipse cx="60" cy="65" rx="3" ry="5" fill="#6b3a1f"/></g>' + stem(5) + '</svg>';
	var qs = [[0, 0, -5, -4], [55, 0, 5, -4], [0, 62, -5, 4], [55, 62, 5, 4]];
	var s4 = '<svg viewBox="-8 -6 126 120"><defs>' + qs.map(function (a, i) { return clip('mga-s' + i, a[0], a[1], 55, 62); }).join('') + '</defs>' +
		qs.map(function (a, i) { return '<g transform="translate(' + a[2] + ' ' + a[3] + ')" clip-path="url(#mga-s' + i + ')">' + body + (i ? '' : shine) + cut + '<line x1="12" y1="62" x2="98" y2="62" stroke="' + RD + '" stroke-width="4"/></g>'; }).join('') + stem(5) + '</svg>';
	var h = '<svg viewBox="0 0 224 110">' + body + shine + stem(0) + '<path d="M100 64 L206 64" stroke="' + RD + '" stroke-width="8" stroke-linecap="round" stroke-opacity=".45"/><path d="M196 52 L210 64 L196 76" stroke="' + RD + '" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".45"/></svg>';
	var GL = '#d9a8a2';
	var r = '<svg viewBox="0 0 110 110"><g fill="none" stroke="' + GL + '" stroke-width="4" stroke-dasharray="7 7"><path d="' + bodyD + '"/></g>' +
		'<path d="M55 31 C55 22 57 15 61 10" stroke="' + GL + '" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M60 16 C70 6 84 8 88 14 C80 22 68 22 60 16Z" fill="none" stroke="' + GL + '" stroke-width="3"/></svg>';
	return { q: q, e: e, h: h, r: r, s: s4 };
})();
const APPLE_OF = { tan: "q", tata: "e", taa: "h", un: "r" };
const appleSvg = (k, h = 40) => `<span class="rapple" style="display:block;height:${h}px;width:${k === "taa" ? h * 2.04 : h}px">${APPLE[APPLE_OF[k] || "q"].replace("<svg ", '<svg width="100%" height="100%" ')}</span>`;
/* りんご（1拍＝りんご1こ）と 音符。noNote：耳で まねする レッスン（音符は 出さない。りんごは 出す：2026-12-24 アツコさん） */
const rhythmStrip = (list, noNote) => `<div class="rstrip">${list.map(k => `<span>${appleSvg(k)}${noNote ? "" : noteSvg(k, 30)}<b>${k === "tan" ? "タン" : k === "tata" ? "タタ" : "ター"}</b></span>`).join("")}</div>`;
/* R4 の ながさ（.5 .5 1 1 など）→ タタ・タン・ター */
const durKinds = D => { const out = []; for (let i = 0; i < D.length; i++) { if (D[i] === .5 && D[i + 1] === .5) { out.push("tata"); i++; } else out.push(D[i] >= 2 ? "taa" : "tan"); } return out; };
const noteSvg = (k, h = 64) => {
  if (k === "un") { const w = h * .45; return `<svg class="nsvg" width="${w}" height="${h}" viewBox="0 0 100 220"><path d="M38 12 L72 58 Q50 80 58 104 L84 140 Q46 120 40 152 Q36 178 66 206 Q14 186 22 150 Q30 128 56 134 L26 96 Q46 76 40 50 Z" fill="currentColor"/></svg>`; }
  const w = k === "tata" ? h * .9 : h * .5, head = (x, fill) => `<ellipse cx="${x}" cy="${h * .82}" rx="${h * .13}" ry="${h * .095}" transform="rotate(-20 ${x} ${h * .82})" fill="${fill ? "currentColor" : "none"}" stroke="currentColor" stroke-width="${h * .045}"/>`;
  const stem = x => `<line x1="${x + h * .115}" y1="${h * .8}" x2="${x + h * .115}" y2="${h * .08}" stroke="currentColor" stroke-width="${h * .05}"/>`;
  let g = "";
  if (k === "tan") g = head(h * .2, true) + stem(h * .2);
  else if (k === "taa") g = head(h * .2, false) + stem(h * .2);
  else { const a = h * .17, b = h * .62; g = head(a, true) + stem(a) + head(b, true) + stem(b) + `<line x1="${a + h * .115}" y1="${h * .1}" x2="${b + h * .115}" y2="${h * .1}" stroke="currentColor" stroke-width="${h * .12}"/>`; }
  return `<svg class="nsvg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${g}</svg>`;
};
/* チャプター2 レッスン3 ふたつ・みっつの きょく：1小節ごとに「ふたつ！」「みっつ！」。光らない → 2拍たっても ひけないと ヒントで 光る */
SCENES.g3 = sc => {
  missReset("g3");
  const CUES = byAge([2, 2, 3, 3, 2, 3, 2, 3, 3, 2], 4);
  sc.innerHTML = G3_TAG + heroN("くろい けんばんの きょく だよ。<br>「ふたつ」って いったら ふたつの グループ、<br>「みっつ」って いったら みっつの グループを ひいてね。");
  const say = document.createElement("div"); say.className = "say"; say.innerHTML = "&nbsp;";
  const dots = dotsEl(CUES.length);
  let active = null, hits = 0, stop = null, timers = [];
  const clear = () => Object.values(kb.els).forEach(e => e.classList.remove("glow2", "glow3", "found"));
  const kb = keyboard(48, 2, (m, el, real) => {
    if (!real) gp(m, .5, .22);
    if (!active || active.done || !isBlack(m)) return;
    const g = groupOf(m);
    if (g.n === active.n) { active.done = true; hits++; dots.children[active.i].classList.add("on"); g.keys.forEach(k => kb.els[k].classList.add("found")); say.className = "say ok"; say.textContent = ["いいね！", "じょうず！", "せいかい！"][hits % 3]; }
    else if (!active.warned) { active.warned = true; missOne(); say.className = "say ng"; say.textContent = g.n === 3 ? "それは みっつ だよ" : "それは ふたつ だよ"; }
  });
  kb.classList.add("tall");
  sc.appendChild(realKeysSwitch(sc, kb, kb.onKey)); sc.appendChild(kb); sc.appendChild(say); sc.appendChild(dots);
  const startBtn = document.createElement("button"); startBtn.className = "btn big"; startBtn.textContent = "はじめる"; sc.appendChild(startBtn);
  /* リズムなしの ひびきの なかで、3びょうごとに「ふたつ！」「みっつ！」 */
  const GAP = 3200;
  startBtn.onclick = () => {
    startBtn.hidden = true; P.ac(); hits = 0; loadV("E3"); loadV("E4");
    stop = pad(PAD_BLACK); say.className = "say"; say.textContent = "♪";
    CUES.forEach((n, ci) => timers.push(sT(() => {
      clear(); active = { n, i: ci, done: false };
      say.className = "say"; say.textContent = n === 2 ? "ふたつ！" : "みっつ！"; playVoice(n === 2 ? "E3" : "E4", 350);
    }, 2000 + ci * GAP)));
    timers.push(sT(() => {
      active = null; clear(); if (stop) stop(); stop = null;
      say.className = "say ok"; say.textContent = `${CUES.length}かいの うち ${hits}かい できたよ！`;
      if (hits >= CUES.length / 2) { earn(hits >= CUES.length * .8 ? 2 : 1, dots); P.pinpon(); }
      const again = document.createElement("button"); again.className = "btn light"; again.textContent = "もういちど ひく"; again.onclick = () => go("g3"); sc.appendChild(again);
      next(sc, "つぎへ", "g3end");
    }, 2000 + CUES.length * GAP + 400));
  };
  const prev = cleanup; cleanup = () => { active = null; timers.forEach(clearTimeout); if (stop) stop(); if (prev) prev(); };
};

/* ===== チャプター1 レッスン2：おんがくに あわせて「はい！」で ひく =====
   有名な 曲（作曲者が なくなって ながい ので 自由に つかえる 曲）を アプリの ピアノで 編曲。
   1小節に 2かい（1拍め・3拍め）「はい！」の 合図。合図に あわせて きめられた 色の けんばんを ひく。
   くろの 曲は ソ♭の 調（くろい けんばんを どこ ひいても きれいに きこえる）、しろの 曲は ドの 調。
   アツコさんの 曲が できたら、ここの データを いれかえる だけで うごく。 */
const SONGS_W2 = {
  /* ベートーヴェン「よろこびの歌」（交響曲第9番より）ソ♭の 調 */
  joy: { title: "よろこびの うた", by: "ベートーヴェン", bpm: 96, color: "k",
    mel: [[70,1],[70,1],[71,1],[73,1], [73,1],[71,1],[70,1],[68,1], [66,1],[66,1],[68,1],[70,1], [70,1.5],[68,.5],[68,2],
          [70,1],[70,1],[71,1],[73,1], [73,1],[71,1],[70,1],[68,1], [66,1],[66,1],[68,1],[70,1], [68,1.5],[66,.5],[66,2]],
    harm: ["I","I","V","V","I","I","V","V","I","I","V","V","I","I","V","I"],
    chords: { I: [42, [58, 61, 66]], V: [37, [56, 61, 65]] } },
  /* きらきら星（モーツァルト「きらきら星変奏曲」の テーマ）ドの 調 */
  star: { title: "きらきらぼし", by: "モーツァルト", bpm: 100, color: "w",
    mel: [[72,1],[72,1],[79,1],[79,1], [81,1],[81,1],[79,2], [77,1],[77,1],[76,1],[76,1], [74,1],[74,1],[72,2],
          [79,1],[79,1],[77,1],[77,1], [76,1],[76,1],[74,2], [79,1],[79,1],[77,1],[77,1], [76,1],[76,1],[74,2],
          [72,1],[72,1],[79,1],[79,1], [81,1],[81,1],[79,2], [77,1],[77,1],[76,1],[76,1], [74,1],[74,1],[72,2]],
    harm: ["C","C","F","C","F","C","G","C","C","G","C","G","C","G","C","G","C","C","F","C","F","C","G","C"],
    chords: { C: [36, [60, 64, 67]], F: [41, [60, 65, 69]], G: [43, [59, 62, 67]] } }
};
/* ながい「ター」：ピアノの 音に やわらかい のばし音を かさねて、2拍 しっかり のびる */
function longTone(m, when, dur, vol = .3) {
  P.play(m, when, dur, vol); const c = P.ac(); if (!c) return;
  const t = c.currentTime + when, f = 440 * Math.pow(2, (m - 69) / 12), g = c.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .06); g.gain.setValueAtTime(.07, t + Math.max(.1, dur - .2)); g.gain.exponentialRampToValueAtTime(.0001, t + dur + .3);
  [[1, "triangle", 1], [2, "sine", .3]].forEach(([h, ty, a]) => { const o = c.createOscillator(), gg = c.createGain(); o.type = ty; o.frequency.value = f * h; gg.gain.value = a; o.connect(gg); gg.connect(g); o.start(t); o.stop(t + dur + .35); });
  g.connect(c.destination);
}
/* こえに あわせて ひく（よびかけ と こたえ）：
   くりーとが「ターあー」と くろ（しろ）を ひく →「さん、はい！」→ こどもが 1かい ひく。タイミングの はんていは しない */
function playAlong(sc, o) {
  const isK = SONGS_W2[o.song].color === "k";
  sc.innerHTML = C2_TAG + `<div class="today ${isK ? "tk" : "tw"}">はい、${isK ? "くろ" : "しろ"}！</div>` + `<div class="hero">${kuri()}${bubble(o.intro)}</div>` +
    `<div class="cue" id="cue"><span>${isK ? "くろ" : "しろ"}</span></div>` +
    `<div class="taarow">${noteSvg("taa", 40)}<div class="taabar" id="taabar"><i></i><b>たーあー</b></div></div>` +
    `<div class="iguide"><b>おうちのひとへ</b>「ターあー」は 2はくの ながい おとです。けんばんを おしたまま、こえに だして「ターあー」と いいながら ひかせてください。</div>`;
  const cueEl = sc.querySelector("#cue"), barEl = sc.querySelector("#taabar"), say = document.createElement("div"); say.className = "say"; say.innerHTML = "&nbsp;";
  /* ながさ バー：2拍で いっぱいに なる（「ターあー」の ながさが 目で わかる） */
  const bar = (delayS, who) => T(() => { barEl.className = "taabar " + who; barEl.style.setProperty("--d", (BEAT * 2) + "s"); void barEl.offsetWidth; barEl.classList.add("run"); }, delayS * 1000);
  const N = byAge(new Array(8).fill(0), 3).length, dots = dotsEl(N), BEAT = 60 / 66;
  let r = 0, turn = false, timers = [], stopPad = null, lastWrong = 0, waitT = 0;
  const T = (f, ms) => timers.push(sT(f, ms));
  const keysOf = isK ? [49, 51, 54, 56, 58, 61, 63, 66, 68, 70] : [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71];
  const kb = keyboard(48, 2, (m, el, real) => {
    const good = isK ? isBlack(m) : !isBlack(m);
    if (!real) { if (good) longTone(m, 0, BEAT * 2); else P.play(m, 0, .3, .12); }
    if (!turn) return;
    if (!good) { const t = Date.now(); if (t - lastWrong > 1500) { lastWrong = t; say.className = "say ng"; say.textContent = isK ? "それは しろ だよ。くろ だよ！" : "それは くろ だよ。しろ だよ！"; } return; }
    turn = false; clearTimeout(waitT); dots.children[r].classList.add("on"); cueEl.classList.remove("go"); cueEl.classList.add("hit");
    if (el) { el.classList.remove("found"); void el.offsetWidth; el.classList.add("found"); sT(() => el.classList.remove("found"), 600); }
    say.className = "say ok"; say.textContent = "いいね！"; earn(1, el || cueEl);
    r++; T(r >= N ? finish : round, 1500);
  });
  kb.classList.add("tall", isK ? "only-k" : "only-w");
  /* はじめるボタンは けんばんの うえ（スクロール しなくても みえる） */
  const startBtn = document.createElement("button"); startBtn.className = "btn big"; startBtn.textContent = "▶ はじめる"; sc.appendChild(startBtn);
  sc.appendChild(realKeysSwitch(sc, kb, kb.onKey, undefined, (isK ? kb.low + 1 : kb.low))); sc.appendChild(kb); sc.appendChild(say); sc.appendChild(dots);
  /* 1かい＝4拍：①②「たーあー」（くりーと）③「さん」④「はい」→ つぎの ①で こどもが ひく。
     ずっと やさしい 拍（コッ・コッ）と ストリングスが ながれる */
  const tick = (when, acc) => { const c = P.ac(); if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.type = "triangle"; o.frequency.value = acc ? 1320 : 990;
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(acc ? .42 : .3, when + .004); g.gain.exponentialRampToValueAtTime(.0001, when + .07); o.connect(g); g.connect(c.destination); o.start(when); o.stop(when + .1); };
  function round() {
    cueEl.classList.remove("hit", "go"); turn = false; say.className = "say";
    const c = P.ac(), t0 = nextBar(), d = t0 - (c ? c.currentTime : 0);
    /* くりーとの ばん：ながい 音（ター）を 1つ（2拍） */
    const m = keysOf[Math.floor(Math.random() * keysOf.length)];
    longTone(m, d, BEAT * 2); playVAt("I3s", t0); T(() => { say.textContent = "たーあー"; }, d * 1000); light(m, d); bar(d, "kuri");
    if (window.MisoListen) MisoListen.mute((d + BEAT * 4 + .15) * 1000);
    /* ③さん ④はい（テンポに あわせて） */
    countIn("D13", t0 + BEAT * 2, BEAT);
    T(() => { say.textContent = "さん、はい！"; }, (d + BEAT * 2) * 1000);
    /* こどもの ばん：バーが のびる あいだ「ターあー」と くちで いいながら ひく。画面で やる ときは くりーとも いっしょに いう */
    bar(d + BEAT * 4, "you");
    if (!(window.MisoListen && MisoListen.running)) playVAt("I3s", t0 + BEAT * 4);
    T(() => { turn = true; cueEl.classList.add("go"); say.textContent = "くちで「ターあー」と いいながら ひいてね";
      waitT = sT(() => { if (turn) { turn = false; say.textContent = "ゆっくりで いいよ。もういちど"; T(round, 1400); } }, 6000); }, (d + BEAT * 4 - .1) * 1000);
  }
  function finish() {
    if (stopPad) stopPad(); stopPad = null; clearInterval(metroT);
    cheer(say, "ぴったり あわせて ひけたね！"); P.pinpon();
    const again = document.createElement("button"); again.className = "btn light"; again.textContent = "もういちど ひく"; again.onclick = () => go(S.scene); sc.appendChild(again);
    next(sc, "つぎへ", o.next);
  }
  let started = false;
  const start = async () => { if (started) return; started = true; startBtn.hidden = true; P.ac(); await Promise.all([loadV("I3s"), loadV("D13")]);
    stopPad = pad(isK ? PAD_BLACK : PAD_WHITE, .07); startMetro(); T(demo, 600); };
  /* メトロノームは ずっと おなじ 拍で ながれつづける（ラウンドごとに かさならない）。ラウンドは つぎの 小節の あたまから */
  let grid0 = 0, nb = 0, metroT = 0;
  function startMetro() { const c = P.ac(); if (!c) return; grid0 = c.currentTime + .25; nb = 0;
    const pump = () => { const c2 = P.ac(); if (!c2) return; while (grid0 + nb * BEAT < c2.currentTime + .25) { const t = grid0 + nb * BEAT; if (t > c2.currentTime - .02) tick(t, nb % 4 === 0); nb++; } };
    pump(); metroT = sI(pump, 50); }
  function nextBar() { const c = P.ac(), now = (c ? c.currentTime : 0) + .12; const k = Math.max(0, Math.ceil((now - grid0) / (4 * BEAT))); return grid0 + k * 4 * BEAT; }
  /* おてほん：くりーとが 2かい「ターあー」（けんばんが ひかって、バーが のびる）→ それから まねっこ */
  function demo() {
    const c = P.ac(), t0 = nextBar(), d = t0 - (c ? c.currentTime : 0); say.className = "say"; say.textContent = "みててね。ながく「ターあー」";
    if (window.MisoListen) MisoListen.mute((d + BEAT * 8 + .2) * 1000);
    [0, 4].forEach(k => { const m = keysOf[Math.floor(keysOf.length / 2) + k / 4]; longTone(m, d + k * BEAT, BEAT * 2); playVAt("I3s", t0 + k * BEAT); light(m, d + k * BEAT); bar(d + k * BEAT, "kuri"); });
    T(() => { say.textContent = "こんどは まねっこ！"; }, (d + BEAT * 6) * 1000);
    T(round, (d + BEAT * 7.5) * 1000);
  }
  const light = (m, delayS) => T(() => { const el = kb.els[m]; if (!el) return; el.classList.add("demo"); sT(() => el.classList.remove("demo"), BEAT * 2000); }, delayS * 1000);
  startBtn.onclick = start;
  /* マイクが ついていても 説明の こえは ながす → おわったら じどうで はじまる */
  (async () => { await wait(400); if (window.MisoListen && MisoListen.running) MisoListen.mute(9000); await playVoiceThen(isK ? "H1" : "H2", 12000); await wait(500); if (S.scene === o.scene) start(); })();
  const prev = cleanup; cleanup = () => { turn = false; clearTimeout(waitT); clearInterval(metroT); timers.forEach(clearTimeout); if (stopPad) stopPad(); if (prev) prev(); };
}
SCENES.w2s1 = sc => playAlong(sc, { scene: "w2s1", song: "joy", next: "w2c",
  intro: "くりーとの まねっこ だよ。<br>くりーとが「ターあー」と ひいたら、<br>「さん、はい！」で くろい けんばんを ひいてね。" });
SCENES.w2s2 = sc => playAlong(sc, { scene: "w2s2", song: "star", next: "w2end",
  intro: "こんどは しろい けんばんで まねっこ！<br>「さん、はい！」で ひいてね。" });

SCENES.w2end = sc => {
  sc.innerHTML = C2_TAG + heroN("くろ と しろで、じょうずに えんそう できたね！<br>よく がんばりました！<br>また あした、あおうね！", "dance") +
    `<div class="endpic"><img src="${ART}cat_black.webp" alt="" style="max-height:110px"><img src="${ART}cat_white.webp" alt="" style="max-height:110px"></div>`;
  P.chord([60, 64, 67, 72], 0, 1.6, 0.2);
  lessonResult(sc, "w2", "w2a", "lesson1", "チャプター2へ（ふたつ と みっつ）");
};
SCENES.g3end = sc => {
  sc.innerHTML = G3_TAG + heroN("ふたつ と みっつ、ばっちり だね！<br>よく がんばりました！<br>また あした、あおうね！", "dance");
  P.chord([54, 58, 61, 66], 0, 1.6, 0.2);
  lessonResult(sc, "g3", "g3", "r4i", "つぎの レッスンへ（ふたつは いい・みっつは ダメ）");
};

/* ===== チャプター2 レッスン4：ふたつは いい、みっつは ダメ ＋ リズムの まねっこ（みぎて → ひだりて） =====
   ① ひかった グループが ふたつなら タップ、みっつなら タップしない（ふたつは いい、みっつは ダメ）
   ② ワルツ（3びょうし）に のって、くりーとの リズムを まねする：みぎてで
   ③ おなじ ことを ひだりてで
   リズムは「よむ」のでは なく「きいて まねする」。よむのは チャプター3 から。 */
const R4_TAG = `<span class="lesson-tag">チャプター2 ・ レッスン4</span>`;
const R4_BEAT = 60 / 80;   /* ちいさい子 むけに ゆっくり */
/* リズム：1小節（3拍）の なかの 音の ながさ（拍）。タン＝4分音符、タ・タ＝8分音符、ター＝2分音符。
   画面には 書かない（耳で きいて まねする）。おなじ リズムを 2かいずつ → ねんれいで へらす */
const R4_PAT = [[1, 1, 1], [2, 1], [.5, .5, 1, 1], [1, .5, .5, 1], [.5, .5, .5, .5, 1]];
const R4_ALL = R4_PAT.flatMap(d => [d, d]);
const R4_SYL = d => d === 2 ? "I3" : d === 1 ? "I1" : "I2";   // ター・タン・タ
/* ワルツの 伴奏 1小節：ブン・チャッ・チャッ */
function waltzBar(at, bass, ch) { P.play(bass, at, R4_BEAT * 1.2, .2); P.chord(ch, at + R4_BEAT, R4_BEAT * .6, .07); P.chord(ch, at + R4_BEAT * 2, R4_BEAT * .6, .07); }
const R4_PROG = [[42, [58, 61, 66]], [37, [56, 61, 65]]];

/* さいしょに：くろい けんばんには ふたつ と みっつ が ある ことを おもいだしてから */
SCENES.r4i = sc => {
  missReset("r4");
  sc.innerHTML = R4_TAG + heroN("くろい けんばんには、<br>ふたつの グループ と みっつの グループが あったね。<br>おぼえてる？");
  const kb = keyboard(48, 2, m => gp(m, .5, .22)); kb.classList.add("tall"); sc.appendChild(kb);
  groupsIn(48, 2).forEach((g, i) => sT(() => { if (S.scene !== "r4i") return; g.keys.forEach(k => kb.els[k].classList.add(g.n === 2 ? "found" : "glow3")); kb.tag(g.keys, g.n === 2 ? "ふたつ" : "みっつ", "t" + g.n); P.chord(g.keys, 0, .6, .15); }, 1200 + i * 900));
  sT(() => { if (S.scene === "r4i") next(sc, "つぎへ", "r4j"); }, 1200 + 4 * 900);
};
SCENES.r4j = sc => {
  sc.innerHTML = R4_TAG + hero("この レッスンでは、<br>ふたつの グループで あそぶよ。<br>みっつは おやすみ。<br>「ふたつは いい、みっつは ダメ」だよ。");
  const kb = keyboard(48, 2, m => gp(m, .5, .22)); kb.classList.add("tall"); sc.appendChild(kb);
  groupsIn(48, 2).forEach(g => { g.keys.forEach(k => kb.els[k].classList.add(g.n === 2 ? "found" : "rest")); kb.tag(g.keys, g.n === 2 ? "ふたつ" : "おやすみ", "t" + g.n); });
  next(sc, "やってみる", "r4a");
};
/* かんかくで おぼえる：ふたつが ひかったら タップして「いいね！」。みっつが ひかったら くりーとが「ダメ！」と × を つけて おわり（えらばせない） */
SCENES.r4a = sc => {
  sc.innerHTML = R4_TAG + hero("ふたつが ひかったら、タップしてね。<br>みっつは ダメ、だよ。");
  const say = document.createElement("div"); say.className = "say"; say.innerHTML = "&nbsp;";
  const seq = byAge([2, 3, 2, 2, 3, 2, 3, 2, 3, 2], 4), N = seq.length, dots = dotsEl(N);
  let q = -1, cur = null, timers = [];
  const groups = groupsIn(48, 2);
  const T = (f, ms) => timers.push(sT(f, ms));
  const clear = () => { Object.values(kb.els).forEach(e => e.classList.remove("ask", "found", "nope")); kb.querySelectorAll(".tag").forEach(t => t.remove()); };
  const kb = keyboard(48, 2, m => {
    gp(m, .5, .22); if (!cur || cur.n !== 2 || cur.done || !isBlack(m)) return;
    const g = groupOf(m); if (g.n !== 2) return;
    cur.done = true; dots.children[q].classList.add("on"); g.keys.forEach(k => { kb.els[k].classList.remove("ask"); kb.els[k].classList.add("found"); }); kb.tag(g.keys, "いいね！", "t2");
    say.className = "say ok"; say.textContent = "ふたつ、いいね！"; sv("ふたつ、いいね！"); P.pinpon(); earn(1, kb.els[g.keys[0]]);
    T(step, 1500);
  });
  kb.classList.add("tall"); sc.appendChild(kb); sc.appendChild(say); sc.appendChild(dots);
  const startBtn = document.createElement("button"); startBtn.className = "btn big"; startBtn.textContent = "はじめる"; sc.appendChild(startBtn);
  function step() {
    clear();
    if (++q >= N) { cur = null; T(() => go("r4b"), 600); return; }
    const pool = groups.filter(g => g.n === seq[q]), g = pool[Math.floor(Math.random() * pool.length)];
    cur = { n: g.n, g, done: false };
    if (g.n === 2) {
      g.keys.forEach(k => kb.els[k].classList.add("ask")); say.className = "say"; say.textContent = "ふたつ！タップしてね";
    } else {
      /* みっつ：くりーとが すぐ ×。こどもは なにも しなくて いい */
      g.keys.forEach(k => kb.els[k].classList.add("nope")); kb.tag(g.keys, "✕ ダメ", "t3");
      say.className = "say ng"; say.textContent = "みっつは ダメ！"; sv("みっつは ダメ！"); P.buzz();
      dots.children[q].classList.add("on"); cur.done = true; T(step, 1800);
    }
  }
  startBtn.onclick = () => { startBtn.hidden = true; P.ac(); step(); };
  const prev = cleanup; cleanup = () => { timers.forEach(clearTimeout); if (prev) prev(); };
};

/* リズムが あっているか：音の かず と、あいだの ながさの わりあい（小さい子 むけに あまめ） */
function rhythmOk(t, d) {
  if (t.length !== d.length) return false;
  if (t.length < 2) return true;
  const gaps = []; for (let i = 1; i < t.length; i++) gaps.push(t[i] - t[i - 1]);
  const exp = d.slice(0, -1), se = exp.reduce((a, b) => a + b, 0), sg = gaps.reduce((a, b) => a + b, 0);
  if (sg / 1000 < se * R4_BEAT * .5 || sg / 1000 > se * R4_BEAT * 1.8) return false;
  return gaps.every((g, i) => Math.abs(g / sg - exp[i] / se) < .075);
}

/* 4びょうしの 伴奏 1小節：ブン・チャッ・ブン・チャッ */
function marchBar(at, bass, ch) { P.play(bass, at, R4_BEAT * 1.2, .2); P.chord(ch, at + R4_BEAT, R4_BEAT * .6, .07); P.play(bass + 7, at + R4_BEAT * 2, R4_BEAT * 1.1, .14); P.chord(ch, at + R4_BEAT * 3, R4_BEAT * .6, .07); }
function rhythmCopy(sc, o) {
  const METER = o.meter || 3;
  sc.innerHTML = (o.tag || R4_TAG) + hero(o.intro) + `<div id="r4strip"></div>`;
  const stripEl = sc.querySelector("#r4strip");
  const LIST = (o.pat || R4_PAT).slice();   /* 5つで じゅうぶん */
  const say = document.createElement("div"); say.className = "say"; say.innerHTML = "&nbsp;";
  const dots = dotsEl(LIST.length);
  let r = 0, taps = [], phase = "wait", timers = [], tries = 0;
  const T = (f, ms) => timers.push(sT(f, Math.max(0, ms)));
  /* みぎては みぎはしが ふたつの グループに なるように（ド〜ミ を たす） */
  const kb = keyboard(o.low, o.hand === "L" ? 2 : 1, (m, el, real) => {
    if (!real) gp(m, .45, .25);
    if (phase !== "you" || !isBlack(m)) return;
    const g = groupOf(m);
    if (g.n === 3) { missOne(); say.className = "say ng"; say.textContent = "みっつは ダメ！"; return; }
    taps.push(performance.now());
  }, o.hand === "L" ? 0 : 3);
  kb.classList.add("tall");
  const cap = document.createElement("div"); cap.className = "small"; cap.style.textAlign = o.hand === "L" ? "left" : "right"; cap.textContent = o.hand === "L" ? "← ひだりての ほう（ひくい ところ）" : "みぎての ほう（たかい ところ）→";
  kb.prepend(cap);
  sc.appendChild(realKeysSwitch(sc, kb, kb.onKey, undefined, kb.low + 1)); sc.appendChild(kb); sc.appendChild(say); sc.appendChild(dots);
  const startBtn = document.createElement("button"); startBtn.className = "btn big"; startBtn.textContent = "はじめる"; sc.appendChild(startBtn);
  const B = R4_BEAT, bar = B * METER;
  const flash = (keys, ms) => T(() => keys.forEach(k => { kb.els[k].classList.add("glow2"); sT(() => kb.els[k].classList.remove("glow2"), 220); }), ms);
  /* 音楽は とめない：4小節で 1かい
     ①トニック：くりーとの おてほん「タタ タン タン」 ②ドミナント：「いち、に、はい！」
     ③トニック：こどもの ばん ④ドミナント：すぐに「ぴったり！」→ そのまま つぎの ①へ */
  const grp = () => groupsIn(o.low, 2).filter(x => x.n === 2)[o.hand === "L" ? 0 : 1];
  let running = false, nextBar = 0, barIdx = 0, sched = 0;
  const say1 = (t, txt, cls = "say") => T(() => { say.className = cls; say.textContent = txt; }, (t - P.ac().currentTime) * 1000);
  function onBar(k, t) {
    const c = P.ac(), rel = x => (x - c.currentTime) * 1000;
    if (k === 0) {
      if (r >= LIST.length) { running = false; P.chord(grp().keys.concat([42, 54]), t - c.currentTime, 1.4, .18); T(async () => { await untilQuiet(4000); await wait(300); if (S.scene === o.scene) goTo(o.next); }, rel(t) + 1800); return false; }
      const D = LIST[r], g = grp(); phase = "demo"; T(() => { stripEl.innerHTML = rhythmStrip(durKinds(D), o.noStrip); }, rel(t) - 300);
      let at = t; D.forEach(d => { P.chord(g.keys, at - c.currentTime, Math.min(d, 1.6) * B * .9, .3); playVAt(R4_SYL(d), at - .04); T(() => flashK(g.keys), rel(at)); at += d * B; });
      if (window.MisoListen) MisoListen.mute(rel(t + bar * 2) - 120);
      say1(t, "きいてね");
    } else if (k === 1) {
      /* ワルツ（3びょうし）は「いち、に、はい！」、4びょうしは「いち、に、さん、はい！」 */
      const cut = (LANG !== "ja" && COUNT_CUTS_L[LANG + "E2"]) || COUNT_CUTS.E2;
      (METER === 4 ? [[0, 0], [1, 1], [2, 2], [3, 3]] : [[0, 0], [1, 1], [2, 3]]).forEach(([beat, ci]) => playVAt("E2", t + beat * B - .05, cut[ci][0], cut[ci][1]));
      say1(t, METER === 4 ? "いち、に、さん、はい！" : "いち、に、はい！");
      T(() => { phase = "you"; taps = []; }, rel(t + bar - B * .4));
    } else if (k === 2) {
      say1(t, "どうぞ！");
    } else if (k === 3) {
      T(() => {
        phase = "check"; const D = LIST[r];
        if (rhythmOk(taps, D) || EASY()) { say.className = "say ok"; say.textContent = "ぴったり！"; stopVoice(); if (window.MisoListen && MisoListen.running) MisoListen.mute(1500); playVoice("G10"); earn(1, dots); dots.children[r].classList.add("on"); tries = 0; r++; }
        else { missOne(); tries++; say.className = "say"; say.textContent = "もういちど きいてね"; stopVoice(); if (window.MisoListen && MisoListen.running) MisoListen.mute(2000); playVoice("G11");
          if (tries >= 3) { tries = 0; dots.children[r].classList.add("on"); r++; } }
      }, rel(t + B * .3));
    }
    return true;
  }
  const flashK = keys => keys.forEach(k => { const e = kb.els[k]; if (!e) return; e.classList.add("glow2"); sT(() => e.classList.remove("glow2"), 220); });
  let cRef = null;
  function tick() {
    const c = P.ac(); if (!running || !c) return;
    /* iPhone：とまった 音の しくみを アプリが つくりなおす（P.revive）と、時計が 0 に もどる。
       まえの 時計の まま まつと「きいてね」で とまって 見えた（2026-12-24 アツコさん）→ あたらしい 時計に あわせなおす */
    if (cRef && c !== cRef) { nextBar = c.currentTime + .3; if (aBuf) { aSrc = c.createBufferSource(); aSrc.buffer = aBuf; aSrc.loop = true; aSrc.loopEnd = Math.min(aBuf.duration, (o.audioBars || 8) * bar); const g = c.createGain(); g.gain.value = aVol; aSrc.connect(g); g.connect(c.destination); aSrc.start(nextBar); } barIdx -= barIdx % 4; }
    cRef = c;
    while (running && nextBar < c.currentTime + 1.0) {
      const k = barIdx % 4, t = nextBar;
      if (!onBar(k, t)) break;
      if (o.backing) { if (!aSrc) o.backing(t - c.currentTime, barIdx); } else (METER === 4 ? marchBar : waltzBar)(t - c.currentTime, ...R4_PROG[k % 2]); nextBar += bar; barIdx++;
    }
    if (running) sched = sT(tick, 150);
  }
  /* o.audio：アツコさんの 演奏（1小節目の 頭から ちょうど o.audioBars 小節。テンポ 80）。あれば それを くりかえし ながし、なければ o.backing の 仮の 音 */
  let aSrc = null, aBuf = null;
  let aVol = o.audioVol || .5;
  const loadAudio = () => (!o.audio ? Promise.resolve() : fetch(o.audio).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && new Promise(ok => P.ac().decodeAudioData(b, x => { aBuf = x; ok(); }, () => ok()))).catch(() => {}))
    .then(() => { if (!aBuf && o.render) return o.render().then(b => { if (b) { aBuf = b; aVol = 1; } }); });
  startBtn.onclick = async () => { startBtn.hidden = true; await Promise.all(["E2", "I1", "I2", "I3", "G10", "G11"].map(loadV).concat([loadAudio()])); const c = P.ac(); running = true; barIdx = 0; nextBar = c.currentTime + .6;
    if (aBuf) { aSrc = c.createBufferSource(); aSrc.buffer = aBuf; aSrc.loop = true; aSrc.loopEnd = Math.min(aBuf.duration, (o.audioBars || 8) * bar); const g = c.createGain(); g.gain.value = aVol; aSrc.connect(g); g.connect(c.destination); aSrc.start(nextBar); }
    tick(); };
  { const p0 = cleanup; cleanup = () => { running = false; clearTimeout(sched); try { if (aSrc) aSrc.stop(); } catch (e) { } if (p0) p0(); }; }
  const prev = cleanup; cleanup = () => { phase = "end"; timers.forEach(clearTimeout); if (prev) prev(); };
}

SCENES.r4b = sc => rhythmCopy(sc, { scene: "r4b", hand: "R", low: 60, next: "r4c",
  intro: "くりーとの まねっこ だよ。<br>みぎてで、ふたつの くろい けんばんを ひいてね。<br>ワルツに のって、タタ タン タン！" });
SCENES.r4c = sc => rhythmCopy(sc, { scene: "r4c", hand: "L", low: 36, next: "r4end",
  intro: "こんどは ひだりて だよ。<br>ひだりてで、ふたつの くろい けんばんを ひいてね。" });

/* ===== くろい けんばんの きょく（ショパン「黒鍵のエチュード」）で リズムの まねっこ（2026-12-24 アツコさん・試作） =====
   黒鍵のエチュードは みぎてが ほとんど くろい けんばん だけ。だから こどもが ふたつの くろい けんばんを ひいても きれいに あう。
   伴奏は アツコさんが ひいた 録音（piano/kokken/kokken-80.mp3・テンポ80・4拍子で 8小節＝曲の 16小節）。まだ ない ときは 楽譜どおりに 打ちこんだ 音。 */
const KK_TAG = `<span class="lesson-tag">くろい けんばんの きょく（ショパン）</span>`;
const KK_PAT = [[1, 1, 1, 1], [.5, .5, 1, .5, .5, 1], [2, 1, 1], [1, 1, 2], [.5, .5, .5, .5, 2], [1, .5, .5, 1, 1]];
/* 仮の 伴奏：ショパン 作品10-5 の はじめの 16小節（2拍子）を そのまま 打ちこんだ もの。
   楽譜：Mutopia Project「chp-10-05」（Peters・Scholtz 1900 の版、CC0）を LilyPond で MIDI に して 取りだした。
   [拍（4分音符）, 音（MIDI）, ながさ（拍）, 1=みぎて 0=ひだりて]。もとの はやさは ♩=116、ここは こどもに あわせて ♩=80。
   レッスンの 1小節（4拍）＝ 曲の 2小節。8小節で 1まわり（16小節の あとは 1小節目に もどる：16小節目は ドミナント） */
const KK_NOTES = [[0.0,54,0.25,0],[0.0,58,0.25,0],[0.0,61,0.25,0],[0.0,66,0.25,0],[0.0,90,0.1667,1],[0.1667,94,0.1667,1],[0.3333,85,0.1667,1],[0.5,54,0.25,0],[0.5,59,0.25,0],[0.5,63,0.25,0],[0.5,66,0.25,0],[0.5,90,0.1667,1],[0.6667,87,0.1667,1],[0.8333,90,0.1667,1],[1.0,54,0.25,0],[1.0,58,0.25,0],[1.0,61,0.25,0],[1.0,66,0.25,0],[1.0,85,0.1667,1],[1.1667,90,0.1667,1],[1.3333,82,0.1667,1],[1.5,85,0.1667,1],[1.6667,78,0.1667,1],[1.8333,82,0.1667,1],[2.0,42,0.25,0],[2.0,54,0.25,0],[2.0,78,0.1667,1],[2.1667,82,0.1667,1],[2.3333,73,0.1667,1],[2.5,59,0.25,0],[2.5,63,0.25,0],[2.5,66,0.25,0],[2.5,78,0.1667,1],[2.6667,75,0.1667,1],[2.8333,78,0.1667,1],[3.0,58,0.25,0],[3.0,61,0.25,0],[3.0,66,0.25,0],[3.0,73,0.1667,1],[3.1667,78,0.1667,1],[3.3333,70,0.1667,1],[3.5,73,0.1667,1],[3.6667,66,0.1667,1],[3.8333,70,0.1667,1],[4.0,37,0.25,0],[4.0,49,0.25,0],[4.0,61,0.1667,1],[4.1667,73,0.1667,1],[4.3333,68,0.1667,1],[4.5,56,0.25,0],[4.5,61,0.25,0],[4.5,65,0.25,0],[4.5,73,0.1667,1],[4.6667,68,0.1667,1],[4.8333,80,0.1667,1],[5.0,56,0.25,0],[5.0,59,0.25,0],[5.0,63,0.25,0],[5.0,68,0.1667,1],[5.1667,80,0.1667,1],[5.3333,75,0.1667,1],[5.5,44,0.25,0],[5.5,80,0.1667,1],[5.6667,75,0.1667,1],[5.8333,87,0.1667,1],[6.0,49,1.5,0],[6.0,75,0.1667,1],[6.1667,87,0.1667,1],[6.3333,80,0.1667,1],[6.5,56,0.25,0],[6.5,59,0.25,0],[6.5,63,0.25,0],[6.5,87,0.1667,1],[6.6667,80,0.1667,1],[6.8333,92,0.1667,1],[7.0,56,0.25,0],[7.0,59,0.25,0],[7.0,61,0.25,0],[7.0,80,0.1667,1],[7.1667,92,0.1667,1],[7.3333,85,0.1667,1],[7.5,92,0.1667,1],[7.6667,85,0.1667,1],[7.8333,97,0.1667,1],[8.0,54,0.25,0],[8.0,58,0.25,0],[8.0,61,0.25,0],[8.0,66,0.25,0],[8.0,90,0.1667,1],[8.1667,94,0.1667,1],[8.3333,85,0.1667,1],[8.5,54,0.25,0],[8.5,59,0.25,0],[8.5,63,0.25,0],[8.5,66,0.25,0],[8.5,90,0.1667,1],[8.6667,87,0.1667,1],[8.8333,90,0.1667,1],[9.0,54,0.25,0],[9.0,58,0.25,0],[9.0,61,0.25,0],[9.0,66,0.25,0],[9.0,85,0.1667,1],[9.1667,90,0.1667,1],[9.3333,82,0.1667,1],[9.5,85,0.1667,1],[9.6667,78,0.1667,1],[9.8333,82,0.1667,1],[10.0,42,0.25,0],[10.0,54,0.25,0],[10.0,78,0.1667,1],[10.1667,82,0.1667,1],[10.3333,73,0.1667,1],[10.5,59,0.25,0],[10.5,63,0.25,0],[10.5,66,0.25,0],[10.5,78,0.1667,1],[10.6667,75,0.1667,1],[10.8333,78,0.1667,1],[11.0,58,0.25,0],[11.0,61,0.25,0],[11.0,66,0.25,0],[11.0,73,0.1667,1],[11.1667,78,0.1667,1],[11.3333,70,0.1667,1],[11.5,73,0.1667,1],[11.6667,66,0.1667,1],[11.8333,70,0.1667,1],[12.0,47,0.25,0],[12.0,63,0.1667,1],[12.1667,75,0.1667,1],[12.3333,68,0.1667,1],[12.5,56,1.0,0],[12.5,63,1.0,0],[12.5,75,0.1667,1],[12.6667,68,0.1667,1],[12.8333,80,0.1667,1],[13.0,75,0.1667,1],[13.1667,80,0.1667,1],[13.3333,75,0.1667,1],[13.5,47,0.25,0],[13.5,87,0.1667,1],[13.6667,80,0.1667,1],[13.8333,92,0.1667,1],[14.0,46,0.5,0],[14.0,53,0.5,0],[14.0,62,0.5,0],[14.0,82,0.1667,1],[14.1667,94,0.1667,1],[14.3333,82,0.1667,1],[14.5,58,0.5,0],[14.5,65,0.5,0],[14.5,74,0.5,0],[14.5,94,0.1667,1],[14.6667,82,0.1667,1],[14.8333,94,0.1667,1],[15.0,82,0.1667,1],[15.1667,94,0.1667,1],[15.3333,82,0.1667,1],[15.5,94,0.1667,1],[15.6667,82,0.1667,1],[15.8333,94,0.1667,1],[16.0,54,0.25,0],[16.0,58,0.25,0],[16.0,61,0.25,0],[16.0,66,0.25,0],[16.0,90,0.1667,1],[16.1667,94,0.1667,1],[16.3333,85,0.1667,1],[16.5,54,0.25,0],[16.5,59,0.25,0],[16.5,63,0.25,0],[16.5,66,0.25,0],[16.5,90,0.1667,1],[16.6667,87,0.1667,1],[16.8333,90,0.1667,1],[17.0,54,0.25,0],[17.0,58,0.25,0],[17.0,61,0.25,0],[17.0,66,0.25,0],[17.0,85,0.1667,1],[17.1667,90,0.1667,1],[17.3333,82,0.1667,1],[17.5,85,0.1667,1],[17.6667,78,0.1667,1],[17.8333,82,0.1667,1],[18.0,42,0.25,0],[18.0,54,0.25,0],[18.0,78,0.1667,1],[18.1667,82,0.1667,1],[18.3333,73,0.1667,1],[18.5,59,0.25,0],[18.5,63,0.25,0],[18.5,66,0.25,0],[18.5,78,0.1667,1],[18.6667,75,0.1667,1],[18.8333,78,0.1667,1],[19.0,58,0.25,0],[19.0,61,0.25,0],[19.0,66,0.25,0],[19.0,73,0.1667,1],[19.1667,78,0.1667,1],[19.3333,70,0.1667,1],[19.5,73,0.1667,1],[19.6667,66,0.1667,1],[19.8333,70,0.1667,1],[20.0,37,0.25,0],[20.0,49,0.25,0],[20.0,61,0.1667,1],[20.1667,73,0.1667,1],[20.3333,68,0.1667,1],[20.5,56,0.25,0],[20.5,61,0.25,0],[20.5,65,0.25,0],[20.5,73,0.1667,1],[20.6667,68,0.1667,1],[20.8333,80,0.1667,1],[21.0,56,0.25,0],[21.0,59,0.25,0],[21.0,63,0.25,0],[21.0,68,0.1667,1],[21.1667,80,0.1667,1],[21.3333,75,0.1667,1],[21.5,44,0.25,0],[21.5,80,0.1667,1],[21.6667,75,0.1667,1],[21.8333,87,0.1667,1],[22.0,49,1.5,0],[22.0,75,0.1667,1],[22.1667,87,0.1667,1],[22.3333,80,0.1667,1],[22.5,56,0.25,0],[22.5,59,0.25,0],[22.5,63,0.25,0],[22.5,87,0.1667,1],[22.6667,80,0.1667,1],[22.8333,92,0.1667,1],[23.0,56,0.25,0],[23.0,59,0.25,0],[23.0,61,0.25,0],[23.0,80,0.1667,1],[23.1667,92,0.1667,1],[23.3333,85,0.1667,1],[23.5,92,0.1667,1],[23.6667,85,0.1667,1],[23.8333,97,0.1667,1],[24.0,54,0.25,0],[24.0,58,0.25,0],[24.0,61,0.25,0],[24.0,66,0.25,0],[24.0,90,0.1667,1],[24.1667,94,0.1667,1],[24.3333,85,0.1667,1],[24.5,54,0.25,0],[24.5,59,0.25,0],[24.5,63,0.25,0],[24.5,66,0.25,0],[24.5,90,0.1667,1],[24.6667,87,0.1667,1],[24.8333,90,0.1667,1],[25.0,54,0.25,0],[25.0,58,0.25,0],[25.0,61,0.25,0],[25.0,66,0.25,0],[25.0,85,0.1667,1],[25.1667,90,0.1667,1],[25.3333,82,0.1667,1],[25.5,85,0.1667,1],[25.6667,78,0.1667,1],[25.8333,82,0.1667,1],[26.0,42,0.25,0],[26.0,54,0.25,0],[26.0,78,0.1667,1],[26.1667,82,0.1667,1],[26.3333,73,0.1667,1],[26.5,59,0.25,0],[26.5,63,0.25,0],[26.5,66,0.25,0],[26.5,78,0.1667,1],[26.6667,75,0.1667,1],[26.8333,78,0.1667,1],[27.0,58,0.25,0],[27.0,61,0.25,0],[27.0,66,0.25,0],[27.0,73,0.1667,1],[27.1667,78,0.1667,1],[27.3333,70,0.1667,1],[27.5,73,0.1667,1],[27.6667,66,0.1667,1],[27.8333,70,0.1667,1],[28.0,48,0.25,0],[28.0,63,0.1667,1],[28.1667,75,0.1667,1],[28.3333,68,0.1667,1],[28.5,56,1.0,0],[28.5,66,1.0,0],[28.5,75,0.1667,1],[28.6667,68,0.1667,1],[28.8333,80,0.1667,1],[29.0,75,0.1667,1],[29.1667,80,0.1667,1],[29.3333,75,0.1667,1],[29.5,44,0.25,0],[29.5,87,0.1667,1],[29.6667,80,0.1667,1],[29.8333,87,0.1667,1],[30.0,49,0.25,0],[30.0,75,0.1667,1],[30.1667,87,0.1667,1],[30.3333,80,0.1667,1],[30.5,56,0.25,0],[30.5,65,0.25,0],[30.5,87,0.1667,1],[30.6667,73,0.1667,1],[30.8333,85,0.1667,1],[31.0,80,0.1667,1],[31.1667,85,0.1667,1],[31.3333,80,0.1667,1],[31.5,92,0.1667,1],[31.6667,85,0.1667,1],[31.8333,97,0.1667,1]];
function kokkenBar(at, idx) {
  const B = R4_BEAT, q0 = (idx % 8) * 4;
  KK_NOTES.forEach(([t, m, d, rh]) => { if (t < q0 || t >= q0 + 4) return; P.play(m, at + (t - q0) * B, Math.max(d * B, .1) * (rh ? 1.4 : 1.1), rh ? .045 : .07); });
}
/* iPhone で 音を たくさん かさねると 音が つまって 止まる（2026-12-24 アツコさん「ダブルで鳴る・フリーズ・ピアノが鳴らない」）
   → 伴奏は さきに 1本の 音（8小節）に して おいて、それを 1つ だけ くりかえし ながす */
let KK_REND = null;
function kokkenRender() {
  if (KK_REND) return KK_REND;
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  KK_REND = Promise.resolve(P.load()).then(() => {
    const keys = Object.keys(P.buf).map(Number); if (!OAC || !keys.length) return null;
    const B = R4_BEAT, loop = 8 * 4 * B, sr = 44100, oc = new OAC(2, Math.ceil((loop + 1.2) * sr), sr);
    KK_NOTES.forEach(([t, m, d, rh]) => {
      let best = keys[0]; keys.forEach(k => { if (Math.abs(k - m) < Math.abs(best - m)) best = k; });
      const src = oc.createBufferSource(), g = oc.createGain(), t0 = t * B, hold = Math.max(.25, Math.max(d * B, .1) * (rh ? 1.4 : 1.1)), v = Math.min(1, (rh ? .045 : .07) * 2.6);
      src.buffer = P.buf[best]; src.playbackRate.value = Math.pow(2, (m - best) / 12);
      g.gain.setValueAtTime(v, t0); g.gain.setValueAtTime(v, t0 + hold); g.gain.exponentialRampToValueAtTime(.0001, t0 + hold + .35);
      src.connect(g); g.connect(oc.destination); src.start(t0); src.stop(t0 + hold + .4);
    });
    return oc.startRendering();
  }).then(b => {
    if (!b) return null;
    /* 8小節めの あとに のこる ひびきを 1小節めの あたまに かさねて、くりかえしの つなぎめを なめらかに */
    const n = Math.round(8 * 4 * R4_BEAT * b.sampleRate);
    for (let ch = 0; ch < b.numberOfChannels; ch++) { const x = b.getChannelData(ch); for (let i = n; i < x.length; i++) x[i - n] += x[i]; }
    return b;
  }).catch(() => null);
  return KK_REND;
}
const KK_AUDIO = { audio: "kokken/kokken-80.mp3", audioBars: 8, render: kokkenRender, backing: kokkenBar, meter: 4, pat: KK_PAT, tag: KK_TAG, noStrip: true };
let kk0Src = null;
SCENES.kk0 = sc => {
  missReset("kk"); kokkenRender();
  sc.innerHTML = KK_TAG + heroN("ショパンの「くろい けんばんの きょく」だよ。<br>みぎては ほとんど くろい けんばん だけで ひく きょく なんだ。<br>きいてみよう！");
  const kb = keyboard(60, 2, m => gp(m, .5, .22)); kb.classList.add("tall"); sc.appendChild(kb);
  const b = document.createElement("button"); b.className = "btn"; b.textContent = "▶ きく";
  b.onclick = async () => { const c = P.ac(); b.disabled = true; const buf = await kokkenRender(); b.disabled = false; if (S.scene !== "kk0" || !buf) return;
    if (kk0Src) { try { kk0Src.stop(); } catch (e) { } }
    const src = c.createBufferSource(); src._voice = true; src.buffer = buf; src.connect(c.destination); src.start(c.currentTime + .05); src.stop(c.currentTime + .05 + 4 * 4 * R4_BEAT); kk0Src = src;
    groupsIn(60, 2).forEach(g => g.keys.forEach(k => { kb.els[k].classList.add("glow2"); sT(() => kb.els[k].classList.remove("glow2"), 6000); })); };
  sc.appendChild(b); next(sc, "やってみる", "kka");
};
SCENES.kka = sc => rhythmCopy(sc, Object.assign({ scene: "kka", hand: "R", low: 60, next: "kkb",
  intro: "ショパンの きょくに あわせて、くりーとの まねっこ！<br>みぎてで、ふたつの くろい けんばんを ひいてね。" }, KK_AUDIO));
SCENES.kkb = sc => rhythmCopy(sc, Object.assign({ scene: "kkb", hand: "L", low: 36, next: "kkend",
  intro: "こんどは ひだりて だよ。<br>ショパンに あわせて、まねっこ してね。" }, KK_AUDIO));
SCENES.kkend = sc => {
  sc.innerHTML = KK_TAG + heroN("ショパンの きょくで、リズムの まねっこ できたね！<br>かっこいい！", "dance");
  P.chord([42, 58, 61, 66], 0, 1.6, .2);
  lessonResult(sc, "kk", "kk0", null, "");
};

SCENES.r4end = sc => {
  sc.innerHTML = R4_TAG + heroN("ふたつは いい、みっつは ダメ、ばっちり だね！<br>リズムも じょうず！<br>よく がんばりました！ また あした、あおうね！", "dance");
  P.chord([42, 58, 61, 66], 0, 1.6, .2);
  lessonResult(sc, "r4", "r4i", null, "");
};

/* ---------- 保護者の方へ ---------- */
/* ===================== チャプター3（2026-12-12 アツコさん） =====================
   3-1 みみで リズムの まねっこ（くろい けんばん ふたつ、4びょうし。画面に 音符は 出さない）
   3-2 おんぷ：タン＝4ぶおんぷ、タタ＝8ぶおんぷ、ター＝2ぶおんぷ、うん＝4ぶきゅうふ → クイズ
   3-3 ふたつの くろい けんばん：たかい・ひくい・はじめての「まんなか」→ くろ くろ ド →
       いろんな たかさの くろド → まんなかの くろド ＝ おへその ド */
const C3_TAG = n => `<span class="lesson-tag">チャプター3 ・ レッスン${n}</span>`;
const E3_PAT = [[1, 1, .5, .5, 1], [.5, .5, .5, .5, 1, 1], [1, .5, .5, 1, 1], [.5, .5, 1, 2], [1, 1, 2]];
SCENES.e3a = sc => { missReset("e3"); rhythmCopy(sc, { scene: "e3a", hand: "R", low: 60, next: "e3b", meter: 4, pat: E3_PAT, tag: C3_TAG(1), noStrip: true,
  intro: "くりーとの まねっこ だよ。<br>よーく きいて、おなじ リズムで ふたつの くろい けんばんを ひいてね。<br>「タン タン タタ タン」！" }); };
SCENES.e3b = sc => rhythmCopy(sc, { scene: "e3b", hand: "L", low: 36, next: "e3end", meter: 4, pat: E3_PAT, tag: C3_TAG(1), noStrip: true,
  intro: "こんどは ひだりて だよ。<br>よーく きいて、まねっこ してね。" });
SCENES.e3end = sc => {
  sc.innerHTML = C3_TAG(1) + heroN("みみで きいて、リズムを まねっこ できたね！<br>すごい！", "dance");
  lessonResult(sc, "e3", "e3a", "n3a", "つぎの レッスンへ");
};

/* --- 3-2 おんぷ --- */
const NOTE_INFO = { tan: ["タン", "しぶおんぷ"], tata: ["タタ", "はちぶおんぷ"], taa: ["ター", "にぶおんぷ"], un: ["うん", "しぶきゅうふ"] };
/* アツコさんの キャラクターガイド（プレブック）の どうが：しぶおんぷさん・にぶおんぷさん・しぶきゅうふさん・おしゃべり */
const NOTE_VIDEOS = { ja: [["しぶおんぷさん", "hxX8Owq6mBc"], ["にぶおんぷさん", "-ElFyRrd5ao"], ["しぶきゅうふさん", "NGOL-ydC0oU"], ["おんぷさんと きゅうふさんの おしゃべり", "tDqHLheKh5Y"]],
  en: [["Mr. Quarter Note", "xMpzZEUz81s"], ["Mrs. Half Note", "B3YbCemp6cc"], ["Mr. Quarter Rest", "-b2RIGGSLHs"], ["The chats of Notes and Rest", "2SK5y-aj0_0"]],
  es: [["El Señor Negra", "A_tYfaSecq8"], ["La Señora Blanca", "mDISu1kGLhk"], ["El Señor Silencio", "RHjH5aAePWI"], ["El Señor Negra y la Señora Blanca", "nYcEhuJdNGI"]] };
function videoSheet(id) {
  const w = document.createElement("div"); w.className = "vsheet";
  w.innerHTML = `<div class="vbox"><iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe><button type="button" class="btn">とじる</button></div>`;
  stopVoice(); w.querySelector(".btn").onclick = () => w.remove(); w.onclick = e => { if (e.target === w) w.remove(); };
  document.body.appendChild(w); const p0 = cleanup; cleanup = () => { w.remove(); if (p0) p0(); };
}
/* おんぷの おと：メトロノーム（4はく）に あわせて 1しょうせつ。タン＝1はくに 1かい、タタ＝1はくに 2かい、ター＝2はく、うん＝こえだけ（てを ひらく） */
function noteSound(k) {
  const c = P.ac(); if (!c) return 0; const B = R4_BEAT, t0 = c.currentTime + .15;
  for (let i = 0; i < 4; i++) { const t = t0 + i * B, o = c.createOscillator(), g = c.createGain(); o.type = "triangle"; o.frequency.value = i ? 990 : 1320;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(i ? .22 : .3, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .06); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + .08); }
  if (k === "tan") for (let i = 0; i < 4; i++) playVAt("I1", t0 + i * B - .03, 0, B * .85);
  else if (k === "tata") for (let i = 0; i < 8; i++) playVAt("I2", t0 + i * B / 2 - .03, 0, B * .45);
  else if (k === "taa") for (let i = 0; i < 2; i++) playVAt("I3s", t0 + i * 2 * B - .03, 0, B * 1.9);
  else if (k === "un") for (let i = 0; i < 4; i++) playVAt("I4", t0 + i * B - .03, 0, B * .85);
  return (t0 - c.currentTime + 4 * B) * 1000;
}
const noteCard = (k, big) => `<button type="button" class="ncard" data-k="${k}">${noteSvg(k, big ? 70 : 56)}<b>${NOTE_INFO[k][0]}</b><small>${NOTE_INFO[k][1]}</small></button>`;
SCENES.n3a = sc => {
  missReset("n3");
  sc.innerHTML = C3_TAG(2) + hero("おんぷを しょうかい するね！<br>えを タップすると、おとが きこえるよ。") +
    `<div class="ncards">${["tan", "tata", "taa", "un"].map(k => noteCard(k, true)).join("")}</div>` +
    `<div class="say" id="nsay">&nbsp;</div>` +
    `<div class="vlist"><div class="small">▶ どうがで みる</div>${(NOTE_VIDEOS[LANG] || NOTE_VIDEOS.ja).map(([t, id]) => `<button type="button" class="btn light vbtn" data-v="${id}">▶ ${t}</button>`).join("")}</div>` +
    `<div class="iguide"><b>おうちのひとへ</b>タン は しぶおんぷ、タタ は はちぶおんぷ、ター は にぶおんぷ、うん は しぶきゅうふ（おとを ださずに おやすみ）です。なまえは おぼえなくて だいじょうぶ。「これが タン だよ」と いっしょに ゆびさして ください。</div>`;
  const say = sc.querySelector("#nsay");
  sc.querySelectorAll(".vbtn").forEach(b => b.onclick = () => videoSheet(b.dataset.v));
  Promise.all(["I1", "I2", "I3s", "I4"].map(loadV));
  sc.querySelectorAll(".ncard").forEach(b => b.onclick = () => { P.ac(); const k = b.dataset.k; noteSound(k);
    sc.querySelectorAll(".ncard").forEach(x => x.classList.toggle("on", x === b));
    say.className = "say"; say.textContent = k === "un" ? "うん は おやすみ。「うん」と いって てを ひらこう" : `これが ${NOTE_INFO[k][0]} だよ`; });
  next(sc, "クイズへ", "n3q");
};
SCENES.n3q = sc => {
  const KS = ["tan", "tata", "taa"], N = Math.max(3, byAge(new Array(6).fill(0), 3).length);
  sc.innerHTML = C3_TAG(2) + hero("おとを きいて、おなじ おんぷを タップしてね！");
  const box = document.createElement("div"); box.className = "ncards"; sc.appendChild(box);
  const say = document.createElement("div"); say.className = "say"; say.innerHTML = "&nbsp;"; sc.appendChild(say);
  const again = document.createElement("button"); again.type = "button"; again.className = "btn light"; again.textContent = "🔊 もういちど きく"; sc.appendChild(again);
  const dots = dotsEl(N); sc.appendChild(dots);
  let q = 0, ans = null, busy = false, last = null;
  const ask = () => {
    if (q >= N) { cheer(say, "おんぷ、ばっちり！"); P.pinpon(); sT(() => go("n3end"), 1500); return; }
    do { ans = KS[Math.floor(Math.random() * 3)]; } while (ans === last); last = ans; busy = false;
    const order = KS.slice().sort(() => Math.random() - .5);
    box.innerHTML = order.map(k => noteCard(k)).join(""); say.className = "say"; say.textContent = "きいてね";
    box.querySelectorAll(".ncard").forEach(b => b.onclick = () => { if (busy) return; P.ac();
      if (b.dataset.k === ans) { busy = true; b.classList.add("ok"); cheer(say, "せいかい！"); voice("せいかい！"); P.pinpon(); earn(1, b); dots.children[q].classList.add("on"); q++; sT(ask, 1500); }
      else { missOne(); b.classList.add("ng"); say.className = "say ng"; say.textContent = "もういちど きいてね"; sT(() => { b.classList.remove("ng"); noteSound(ans); }, 700); } });
    sT(() => noteSound(ans), 500);
  };
  again.onclick = () => { P.ac(); if (ans) noteSound(ans); };
  (async () => { await Promise.all(["I1", "I2", "I3s", "I4"].map(loadV)); await untilQuiet(8000); await wait(300); if (S.scene === "n3q") ask(); })();
};
SCENES.n3end = sc => {
  sc.innerHTML = C3_TAG(2) + heroN("タン・タタ・ター・うん、おぼえたね！<br>よく がんばりました！", "dance");
  lessonResult(sc, "n3", "n3a", "d3a", "つぎの レッスンへ");
};

/* --- 3-3 くろド・おへその ド --- */
const D3_LOW = 48;   /* C3〜E5：しろけん 17こ の まんなかが D4 → まんなかの ふたつの くろが 画面の まんなかに くる */
const lightKeys = (kb, keys, ms = 900, cls = "demo") => keys.forEach(k => { const e = kb.els[k]; if (!e) return; e.classList.add(cls); sT(() => e.classList.remove(cls), ms); });
function d3kb(sc, onKey, hitKey, wide) {
  const kb = keyboard(D3_LOW, 2, onKey, 3); kb.classList.add("tall"); sc.appendChild(realKeysSwitch(sc, kb, kb.onKey, undefined, hitKey)); sc.appendChild(kb);
  /* wide：けんばんを おおきく（よこに スクロール できる）。さいしょは まんなか（D4）が 画面の まんなか */
  if (wide) { kb.classList.add("wide"); const center = () => { kb.scrollLeft = (kb.scrollWidth - kb.clientWidth) / 2; }; requestAnimationFrame(center); sT(center, 200); }
  return kb;
}
const where = m => m < 60 ? "ひくい" : m >= 72 ? "たかい" : "まんなかの";
SCENES.d3a = sc => {
  missReset("d3");
  sc.innerHTML = C3_TAG(3) + hero("ふたつの くろい けんばんを みてね。<br>たかい ところ、ひくい ところ… そして、まんなか！");
  const say = document.createElement("div"); say.className = "say"; say.innerHTML = "&nbsp;";
  let phase = "demo", hits = 0;
  const kb = d3kb(sc, (m, el, real) => {
    if (!real) gp(m, .5, .25); if (phase !== "you") return;
    if (!isBlack(m)) { say.className = "say ng"; say.textContent = "それは しろい けんばんだよ"; return; }
    const g = groupOf(m); if (g.n === 3) { say.className = "say ng"; say.textContent = "それは みっつの グループだよ"; return; }
    if (m === 61 || m === 63) { hits++; lightKeys(kb, [61, 63], 700, "glow2"); cheer(say, "まんなか！"); if (hits >= 2) { phase = "end"; P.pinpon(); earn(1, kb); sT(() => go("d3b"), 1500); } else sT(() => { say.className = "say"; (say.textContent = "もういっかい、まんなかの ふたつ！", voice("もういっかい、まんなかの ふたつ！")); }, 900); }
    else { say.className = "say ng"; say.textContent = m > 63 ? "それは たかい ほう。まんなかは どこかな？" : "それは ひくい ほう。まんなかは どこかな？"; }
  }, 61);
  sc.appendChild(say);
  const demo = [[[49, 51], "ひくい ふたつ"], [[73, 75], "たかい ふたつ"], [[61, 63], "まんなかの ふたつ！"]];
  (async () => { await untilQuiet(10000); await wait(400);
    for (const [keys, txt] of demo) { if (S.scene !== "d3a") return; lightKeys(kb, keys, 1300); P.chord(keys, 0, .9, .22); say.className = "say"; say.textContent = txt; await wait(1700); }
    phase = "you"; (say.textContent = "まんなかの ふたつを タップしてね", voice("まんなかの ふたつを タップしてね")); })();
};
SCENES.d3b = sc => {
  sc.innerHTML = C3_TAG(3) + hero("ふたつの くろい けんばんの ひだりの しろい けんばんが「ド」だよ。<br>「くろ、くろ、ド！」");
  const say = document.createElement("div"); say.className = "say"; say.innerHTML = "&nbsp;";
  let phase = "demo";
  const kb = d3kb(sc, (m, el, real) => {
    if (!real) gp(m, .5, .25); if (phase !== "you") return;
    if (m % 12 === 0) { phase = "end"; lightKeys(kb, [m], 900, "glow2"); cheer(say, "ド！ じょうず！"); P.pinpon(); earn(1, kb); sT(() => go("d3c"), 1500); }
    else { say.className = "say ng"; (say.textContent = "くろ ふたつの ひだりの しろを さがしてね", voice("くろ ふたつの ひだりの しろを さがしてね")); }
  }, 60, true);
  sc.appendChild(say);
  (async () => { await untilQuiet(10000); await wait(400);
    for (const c of [60, 60]) { if (S.scene !== "d3b") return;
      /* みぎの くろ → ひだりの くろ → ひだりの くろの ねもとが ド */
      say.className = "say"; (say.textContent = "くろ", playVoice("M23")); lightKeys(kb, [c + 3], 700); P.play(c + 3, 0, .4, .2); await wait(800);
      (say.textContent = "くろ", playVoice("M23")); lightKeys(kb, [c + 1], 700); P.play(c + 1, 0, .4, .2); await wait(800);
      (say.textContent = "ド！", playVoice("M24")); lightKeys(kb, [c], 1100); P.play(c, 0, .9, .3); await wait(1500); }
    phase = "you"; (say.textContent = "「ド」を ひいてみよう！", voice("「ド」を ひいてみよう！")); })();
};
SCENES.d3c = sc => {
  sc.innerHTML = C3_TAG(3) + hero("いろんな たかさの「くろド」を ひいてみよう！<br>たかい ド、ひくい ド…");
  const say = document.createElement("div"); say.className = "say"; say.innerHTML = "&nbsp;";
  const NEED = Math.max(2, byAge([0, 0, 0], 2).length), got = new Set(); const dots = dotsEl(NEED);
  const kb = d3kb(sc, (m, el, real) => {
    if (!real) P.play(m, 0, .6, .26); if (got.size >= NEED) return;
    if (m % 12 !== 0) { say.className = "say ng"; (say.textContent = "それは ド じゃないよ。くろ ふたつの ひだり！", voice("それは ド じゃないよ。くろ ふたつの ひだり！")); return; }
    lightKeys(kb, [m], 900, "glow2");
    const o = real ? "" : where(m) + " ";
    if (got.has(m)) { say.className = "say"; say.textContent = `${o}ド！ ほかの たかさの ドも ひいてみて`; return; }
    got.add(m); dots.children[got.size - 1].classList.add("on"); cheer(say, `${o}ド！`); earn(1, kb);
    if (got.size >= NEED) { P.pinpon(); sT(() => go("d3d"), 1500); }
  }, 60, true);
  sc.appendChild(say); sc.appendChild(dots);
};
SCENES.d3d = sc => {
  sc.innerHTML = C3_TAG(3) + hero("まんなかの「くろド」は、おへその ド だよ。<br>あなたの おへそは どこ？<br>おへそと この ドが、なかよく となりに すわってね。");
  const say = document.createElement("div"); say.className = "say"; say.innerHTML = "&nbsp;";
  let done = false;
  const kb = d3kb(sc, (m, el, real) => {
    if (!real) P.play(m, 0, .6, .26); if (done) return;
    if (m === 60 || (real && m % 12 === 0)) { done = true; lightKeys(kb, [60], 1200, "glow2"); cheer(say, "おへその ド！ ばっちり！"); P.pinpon(); earn(2, kb); sT(() => go("d3end"), 1800); }
    else if (m % 12 === 0) { say.className = "say ng"; say.textContent = m > 60 ? "それは たかい ド。おへその ドは まんなか！" : "それは ひくい ド。おへその ドは まんなか！"; }
    else { say.className = "say ng"; (say.textContent = "おへその ドを さがしてね", voice("おへその ドを さがしてね")); }
  }, 60, true);
  const mark = document.createElement("div"); mark.className = "heso"; mark.innerHTML = "<span>おへそ<br>↓</span>"; kb.before(mark);
  /* 矢印を まんなかの ド（C4）の まうえに */
  const placeHeso = () => { const e = kb.els[60], sp = mark.firstChild; if (!e || !sp) return; const r = e.getBoundingClientRect(), mr = mark.getBoundingClientRect(); sp.style.left = (r.left + r.width / 2 - mr.left) + "px"; };
  requestAnimationFrame(placeHeso); sT(placeHeso, 300); sT(placeHeso, 600); kb.addEventListener("scroll", placeHeso); window.addEventListener("resize", placeHeso); { const p0 = cleanup; cleanup = () => { window.removeEventListener("resize", placeHeso); if (p0) p0(); }; }
  sc.appendChild(say);
  sc.insertAdjacentHTML("beforeend", `<div class="iguide"><b>おうちのひとへ</b>ピアノの まえに すわるとき、おへそが まんなかの ド（おへその ド）の まえに くるように すわらせて ください。</div>`);
  const pulse = sI(() => { if (!done) lightKeys(kb, [60], 700); }, 1400);
};
SCENES.d3end = sc => {
  sc.innerHTML = C3_TAG(3) + heroN("くろ くろ ド！ おへその ド も みつけたね！<br>つぎは この ドから ひいて いこうね！", "dance");
  lessonResult(sc, "d3", "d3a", null, "");
};

const PARENT = {
  l2: `<h2>保護者の方へ（レッスン2）</h2><p>ここでは、二つの黒鍵盤と同時に、高い・低いの認識をしていきます。三つの鍵盤を選んでいたら、必ず指摘してあげてください。</p><p>高い・低いは、目と耳、両方でわかれば合格です。耳のクイズでは、まず音を聞かせてから選ばせてください。</p><p>だいずのお部屋のノックは「1、2」の代わりです。「さん、はい！」のあとに、タ タ タン とノックします。この段階では、音楽的であることより、わかりやすさを大事にしています。</p>
    <div class="check"><b>保護者チェックシート</b><label><input type="checkbox" data-c="two2"> 二つの黒鍵盤</label><label><input type="checkbox" data-c="hiEye"> 高い：目でわかる</label><label><input type="checkbox" data-c="hiEar"> 高い：耳でわかる（弾いてあげる）</label><label><input type="checkbox" data-c="loEye"> 低い：目でわかる</label><label><input type="checkbox" data-c="loEar"> 低い：耳でわかる（弾いてあげる）</label></div>`,
  sk: `<h2>保護者の方へ（レッスン0：しろ と くろ）</h2><p>1歳半ごろからのレッスンです。まず「しろ」と「くろ」を見分けます。画面いっぱいの白と黒 → 半分ずつ → 白い猫と黒い猫 → 白い鍵盤と黒い鍵盤、と進み、最後に黒い鍵盤だけをノックします。</p><p>まちがえても叱らず、正しい方が光るのを一緒に見てあげてください。お子様がタップできないときは、指をそえて一緒にどうぞ。</p>
    <div class="check"><b>保護者チェックシート</b><label><input type="checkbox" data-c="wk"> 「しろ」「くろ」と言われて指させる</label><label><input type="checkbox" data-c="kkey"> 黒い鍵盤だけを押せる</label></div>`,
  c2: `<h2>保護者の方へ（チャプター1 レッスン2／チャプター2 レッスン3）</h2><p><b>チャプター1 レッスン2</b>：「きょうは くろ」「きょうは しろ」の曲で、決められた色の鍵盤だけを使い、伴奏に合わせて好きなように弾きます。正しい音を探すのではなく、色を守って楽しく弾けたら合格です。ここではまだ、二つ・三つは気にしなくて大丈夫です。</p><p><b>チャプター2 レッスン3</b>：「ふたつ」「みっつ」と言われたグループを、音楽に合わせて弾きます。このあとのレッスンからは「二つはいい、三つはダメ」を徹底していきます。</p>
    <div class="check"><b>保護者チェックシート</b><label><input type="checkbox" data-c="c2k"> 黒い鍵盤だけで弾ける</label><label><input type="checkbox" data-c="c2w"> 白い鍵盤だけで弾ける</label><label><input type="checkbox" data-c="c223"> 「ふたつ」「みっつ」と言われて、そのグループを弾ける</label></div>`,
  r4: `<h2>保護者の方へ（チャプター2 レッスン4）</h2><p>ここから「二つの黒い鍵盤はいい、三つはダメ」を徹底します。三つのグループを弾いていたら、必ず声をかけてあげてください。</p><p>リズムは、まだ楽譜を読みません。くりーとのお手本（ワルツ・3拍子）を聞いて、まねして弾きます。「タタ タン タン」と口で言いながら弾くと、リズムが体に入ります。右手ができたら左手でも同じことをします。</p><p>小さいお子さんは、このリズムのまねっこを何度もくり返してください。楽譜でリズムを読むのはチャプター3からです。</p>
    <div class="check"><b>保護者チェックシート</b><label><input type="checkbox" data-c="r4no3"> 三つのグループを弾かない</label><label><input type="checkbox" data-c="r4R"> 右手でリズムのまねができる</label><label><input type="checkbox" data-c="r4L"> 左手でリズムのまねができる</label><label><input type="checkbox" data-c="r4say"> 「タタ タン タン」と口で言いながら弾ける</label></div>`,
  default: `<h2>保護者の方へ</h2><p>「ピアノのえほん」は、みそそっフィ絶対音感コースで養った音感を基盤にピアノを学んでいきます。ピアノが弾けない保護者の方でも心配はいりません。お子様と一緒に読み進めてください。</p><p>コインは、正解したときと、本物のピアノで弾けたときだけ増えます。</p>`,
  lesson: `<h2>保護者の方へ（レッスン1）</h2><p>ここでは、二つの黒鍵盤の認識をします。三つの鍵盤を選んでいたら、必ず指摘してあげてください。</p><p>レッスン1を何度か繰り返して練習してから、レッスン2へ進みましょう。</p>
    <div class="check"><b>保護者チェックシート</b><label><input type="checkbox" data-c="two"> 二つの黒鍵盤がわかる</label></div>`
};
$("parentBtn").onclick = () => {
  const html = S.scene.startsWith("lesson1") ? PARENT.lesson : S.scene.startsWith("sk") ? PARENT.sk : S.scene.startsWith("l2") ? PARENT.l2 : /^r4/.test(S.scene) ? PARENT.r4 : /^(w2|g3)/.test(S.scene) ? PARENT.c2 : PARENT.default;
  const hist = Object.keys(LESSON_NAME).filter(k => S.hist && S.hist[k] && S.hist[k].length).map(k => `<li>${LESSON_NAME[k]}：${S.hist[k].slice(-5).map(h => `${h.d.slice(5).replace("-", "/")} まちがい${h.miss}`).join("、")}</li>`).join("");
  $("sheetIn").innerHTML = html + (hist ? `<h2 style="margin-top:14px">これまでの きろく</h2><ul>${hist}</ul><p style="font-size:13px">まちがいが 0〜2こ：次へ進んでOK ／ 3〜5こ：もう一度がおすすめ ／ 6こ以上：もう一度やりましょう。お子様には数ではなく ★ で伝えています。</p>` : "") + `<button class="btn" style="width:100%;margin-top:12px" id="closeSheet">とじる</button>`;
  const ck = S.check || {}; $("sheetIn").querySelectorAll("[data-c]").forEach(c => { c.checked = !!ck[c.dataset.c]; c.onchange = () => { S.check = { ...(S.check || {}), [c.dataset.c]: c.checked }; save(); }; });
  $("sheet").hidden = false; $("closeSheet").onclick = () => { $("sheet").hidden = true; };
};
$("homeBtn").onclick = () => { $("sheet").hidden = true; go("home"); };
$("prevBtn").onclick = () => stepGo(-1);
$("nextBtn").onclick = () => stepGo(1);
/* 指で 左右に スライド（けんばんの 上では しない） */
(function () {
  let x0 = 0, y0 = 0, ok = false;
  document.addEventListener("touchstart", e => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; ok = e.touches.length === 1 && !e.target.closest(".kbd, .keys, input, textarea, .sheet, .dragzone"); }, { passive: true });
  document.addEventListener("touchend", e => {
    if (!ok || S.scene === "home") return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) stepGo(dx < 0 ? 1 : -1);
  }, { passive: true });
})();
$("sheet").addEventListener("click", e => { if (e.target.id === "sheet") $("sheet").hidden = true; });

showCoins();
const start = new URLSearchParams(location.search).get("s");
go(start && SCENES[start] ? start : "home");
document.addEventListener("pointerdown", () => P.load(), { once: true });
