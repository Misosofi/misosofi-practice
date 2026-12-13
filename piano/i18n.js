/* ことばの きりかえ — 画面の 文字を ほんやくする（app.js の あとに よむ）。日本語の ときは なにも しない */
(function () {
  const LI = LANG === "en" ? 0 : LANG === "es" ? 1 : -1;
  const norm = t => String(t).replace(/<[^>]+>/g, "").replace(/[\s、。！？!?「」『』（）()…・〜~ー,.：:→←▶■✕🎹⌂♪]/g, "");
  const MAP = {};
  if (LI >= 0) {
    for (const id in VOICE_TEXT) if (I18N_LINES[id]) MAP[norm(VOICE_TEXT[id])] = I18N_LINES[id][LI];
    for (const k in I18N_UI) MAP[norm(k)] = I18N_UI[k][LI];   /* 画面の 文字の じしょを ゆうせん */
  }
  window.I18N_T = t => { if (LI < 0) return t; const v = MAP[norm(t)]; return v || t; };
  const SEL = ".bubble, .say, button, .btn, .iguide, .small, .today, .cue span, .lesson-tag, .tag, .plate, .fill-word, .fill-tap, .cv-sub, .cv-title, .cv-badge, .cv-brand, .rmsg, .mic-state, .taps span, .pick span, label, h1, h2, h3, .chip, .who";
  const tr = el => {
    if (LI < 0) return;   /* 日本語の ときは さわらない（「36 monedas」が でていた） */
    if (el.dataset.i18n === LANG && el.dataset.i18nSrc === el.innerHTML) return;
    /* 絵や ボタンなどを ふくむ ものは さわらない（なかの 文字だけ べつに ほんやく） */
    for (const c of el.querySelectorAll("*")) { const ok = c.tagName === "BR" || c.tagName === "B" || c.tagName === "SMALL" || (c.tagName === "SPAN" && c.classList.contains("who")); if (!ok) return; }
    const who = el.querySelector(":scope > .who");
    let html = el.innerHTML, prefix = "";
    if (who) { prefix = `<span class="who">Currito</span>`; html = html.replace(who.outerHTML, ""); }
    let key = norm(html);
    /* なまえの よびかけ（〇〇ちゃん！）は はずして さがす */
    const nmv = (typeof nm === "function" && nm()) ? norm(nm()) : "";
    let lead = "";
    if (nmv && key.startsWith(nmv)) { key = key.slice(nmv.length); lead = (typeof S !== "undefined" && S.name ? S.name : "") + "! "; }
    let v = MAP[key];
    if (!v) { const m = html.match(/^(\d+)かいの うち (\d+)かい できたよ！$/); if (m) v = LI === 0 ? `You got ${m[2]} out of ${m[1]}!` : `¡Has acertado ${m[2]} de ${m[1]}!`; }
    if (!v) { const m = norm(html).match(/^コイン(\d+)こ$/); if (m) v = LI === 0 ? `${m[1]} coins` : `${m[1]} monedas`; }
    if (!v) return;
    el.innerHTML = prefix + lead + v; el.dataset.i18n = LANG; el.dataset.i18nSrc = el.innerHTML;
  };
  let pend = false;
  /* 文字の かたまり ごとにも ほんやく（ボタンの なかの 小さい 文字や「おうちのひとへ」など） */
  const trText = () => {
    if (LI < 0) return;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; const list = [];
    while ((n = w.nextNode())) { const t = n.nodeValue; if (!/[\u3040-\u30ff\u4e00-\u9fff]/.test(t)) continue; const e = n.parentElement; if (!e || e.closest("script,style,.lang-sw")) continue; list.push(n); }
    list.forEach(n => { const t = n.nodeValue, v = MAP[norm(t)]; if (!v) return; const lead = (t.match(/^\s*/)[0]) + (/^\s*▶/.test(t) ? "▶ " : ""), tail = t.match(/\s*$/)[0]; n.nodeValue = lead + v + tail; });
  };
  const run = () => { pend = false; document.querySelectorAll(SEL).forEach(tr); trText(); document.querySelectorAll("input[placeholder]").forEach(i => { const v = MAP[norm(i.placeholder)]; if (v) i.placeholder = v; }); addSwitch(); };
  const sched = () => { if (!pend) { pend = true; requestAnimationFrame(run); } };
  /* ホームに ことばの きりかえ */
  function addSwitch() {
    const cov = document.querySelector(".cover"); if (!cov || cov.querySelector(".lang-sw")) return;
    if (!VOICE_HAVE_LS.en.length && LANG === "ja" && !/[?&]lang=1/.test(location.search)) return;   /* こえが そろうまでは かくしておく */
    const d = document.createElement("div"); d.className = "lang-sw";
    [["ja", "日本語"], ["en", "English"], ["es", "Español"]].filter(([k]) => k === "ja" || VOICE_HAVE_LS[k].length).forEach(([k, t]) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.dataset.i18n = LANG; b.dataset.i18nSrc = t; if (k === LANG) b.className = "on";
      b.onclick = () => { try { localStorage.setItem("miso-piano-lang", k); } catch (e) { } location.reload(); }; d.appendChild(b);
    });
    cov.appendChild(d);
  }
  new MutationObserver(sched).observe(document.body, { childList: true, subtree: true, characterData: true });
  if (LI >= 0) document.title = LI === 0 ? "The Piano Picture Book" : "El libro ilustrado del piano";
  sched();
})();
