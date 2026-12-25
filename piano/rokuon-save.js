/* 録音を自動で保存する（録音部屋 rokuon.html と、録音ページ rec-*.html で使う）
   保存する場所：Supabase の recordings／<ログインした人>／rokuon／<IndexedDB 名>／<番号>__<中身のしるし>.<拡張子>
   ・ファイル名に中身のしるし（SHA-256 の頭）を入れるので、録り直しは別のファイルになる。前の録音は上書きも削除もしない。
   ・「保存ずみ」は、保存場所の一覧をもう一度読み、名前と大きさが合ったものだけ。
   受け取り：録音部屋で「受け取りのリンク」を一度作ると、rokuon-all/index.json（全部の録音の、期限つきリンクの一覧）を録るたびに作り直す。
   リンクは同じ場所を指すので、渡すのは最初の1回だけ。リンクを知っている人は録音を聞けるので、公開の場所に書かない。
   録音ページでは <script src="rokuon-save.js" data-db="miso-xxx"></script> を最後に置く。 */
"use strict";
window.MISO_SAVE = (() => {
  const C = window.MISOSOFI_CONFIG;
  let refreshing = null;
  function stored() { let s = null; try { s = JSON.parse(localStorage.getItem("misosofi-auth") || "null"); } catch (e) { } if (s && s.currentSession) s = s.currentSession; return s && s.access_token && s.user ? s : null; }
  /* null＝ログインしていない。電波がないときなどは throw（ログインが切れたのとは分ける） */
  async function session() {
    const s = stored(); if (!C || !s) return null;
    if ((s.expires_at || 0) * 1000 > Date.now() + 60000) return s;
    if (!s.refresh_token) return null;
    refreshing = refreshing || (async () => {
      const r = await fetch(C.supabaseUrl + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: C.supabaseAnonKey, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: s.refresh_token }) });
      if (r.status >= 400 && r.status < 500 && r.status !== 429) return null;
      if (!r.ok) throw new Error("auth " + r.status);
      const n = await r.json(); try { localStorage.setItem("misosofi-auth", JSON.stringify(n)); } catch (e) { } return n;
    })().finally(() => { refreshing = null; });
    return refreshing;
  }
  const head = s => ({ apikey: C.supabaseAnonKey, Authorization: "Bearer " + s.access_token });
  const base = () => C.supabaseUrl + "/storage/v1/object";
  /* フォルダの中の一覧（1000こずつ最後まで） */
  async function list(s, folder, search) {
    const out = [];
    for (let offset = 0; ; offset += 1000) {
      const r = await fetch(base() + "/list/recordings", { method: "POST", headers: { ...head(s), "Content-Type": "application/json" }, body: JSON.stringify({ prefix: `${s.user.id}/${folder}`, limit: 1000, offset, search: search || "", sortBy: { column: "created_at", order: "asc" } }) });
      if (!r.ok) throw new Error("list " + r.status);
      const a = await r.json(); out.push(...a.filter(x => x.metadata)); if (a.length < 1000) return out;
    }
  }
  const ext = b => { const t = b.type || ""; return /mp4|m4a|aac/.test(t) ? "m4a" : /mpeg|mp3/.test(t) ? "mp3" : /wav/.test(t) ? "wav" : /ogg/.test(t) ? "ogg" : /text/.test(t) ? "txt" : /webm/.test(t) ? "webm" : "bin"; };
  const marks = new WeakMap();
  async function mark(b) {
    if (!marks.has(b)) marks.set(b, [...new Uint8Array(await crypto.subtle.digest("SHA-256", await b.arrayBuffer()))].slice(0, 8).map(x => x.toString(16).padStart(2, "0")).join(""));
    return marks.get(b);
  }
  const nameOf = async (id, b) => `${id}__${await mark(b)}.${ext(b)}`;
  /* 保存場所にあるもの：番号 → いちばん新しいファイル */
  const newest = files => { const m = {}; files.forEach(f => { const id = f.name.split("__")[0]; m[id] = f; }); return m; };
  const has = (files, name, b) => files.some(f => f.name === name && Number(f.metadata.size) === b.size);
  /* local＝{番号: Blob}。まだ無いものを上げて、一覧で確かめる。返り値：保存できた番号の Set と、保存場所の一覧 */
  async function sync(s, db, local) {
    const folder = "rokuon/" + db; let files = await list(s, folder), sent = 0, err = null; const names = {};
    for (const id in local) {
      const b = local[id], n = names[id] = await nameOf(id, b); if (has(files, n, b)) continue;
      try {
        const r = await fetch(`${base()}/recordings/${s.user.id}/${folder}/${n}`, { method: "POST", headers: { ...head(s), "Content-Type": (b.type || "application/octet-stream").split(";")[0] }, body: b });
        if (r.ok) sent++; else err = new Error("put " + r.status);
      } catch (e) { err = e; }
    }
    if (sent) files = await list(s, folder);
    const ok = new Set(Object.keys(local).filter(id => has(files, names[id], local[id])));
    err = Object.keys(local).every(id => ok.has(id)) ? null : err || new Error("not saved");
    return { ok, files: newest(files), err, sent };
  }
  async function get(s, db, name) { const r = await fetch(`${base()}/authenticated/recordings/${s.user.id}/rokuon/${db}/${name}`, { headers: head(s) }); if (!r.ok) throw new Error("get " + r.status); return r.blob(); }
  /* ---- 受け取りのリンク ---- */
  const ALL = "rokuon-all", YEAR = 60 * 60 * 24 * 365;
  const post = (s, path, type, body) => fetch(`${base()}/recordings/${s.user.id}/${path}`, { method: "POST", headers: { ...head(s), "Content-Type": type, "cache-control": "max-age=0" }, body });
  const isShared = async s => (await list(s, ALL)).some(f => f.name === "on.txt");
  async function folders(s) {
    const r = await fetch(base() + "/list/recordings", { method: "POST", headers: { ...head(s), "Content-Type": "application/json" }, body: JSON.stringify({ prefix: `${s.user.id}/rokuon`, limit: 1000, offset: 0 }) });
    if (!r.ok) throw new Error("list " + r.status); return (await r.json()).filter(x => !x.metadata).map(x => x.name);
  }
  async function writeIndex(s) {
    const items = [];
    for (const db of await folders(s)) { const m = newest(await list(s, "rokuon/" + db)); for (const id in m) items.push({ db, id, name: m[id].name, at: m[id].created_at, size: Number(m[id].metadata.size), path: `${s.user.id}/rokuon/${db}/${m[id].name}` }); }
    if (items.length) {
      const r = await fetch(base() + "/sign/recordings", { method: "POST", headers: { ...head(s), "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn: YEAR, paths: items.map(x => x.path) }) });
      if (!r.ok) throw new Error("sign " + r.status);
      const u = {}; (await r.json()).forEach(x => { const v = x.signedURL || x.signedUrl; if (v) u[x.path] = C.supabaseUrl + "/storage/v1" + (v.startsWith("/") ? v : "/" + v); });
      items.forEach(x => { x.url = u[x.path]; delete x.path; if (!x.url) throw new Error("sign"); });
    }
    /* 消すのは前の一覧（index.json）だけ。録音は消さない */
    await fetch(`${base()}/recordings/${s.user.id}/${ALL}/index.json`, { method: "DELETE", headers: head(s) });
    const p = await post(s, ALL + "/index.json", "application/json", JSON.stringify({ made: new Date().toISOString(), items })); if (!p.ok) throw new Error("index " + p.status);
  }
  async function share(s) {
    await writeIndex(s);
    const r = await fetch(`${base()}/sign/recordings/${s.user.id}/${ALL}/index.json`, { method: "POST", headers: { ...head(s), "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn: YEAR }) });
    if (!r.ok) throw new Error("sign " + r.status); const j = await r.json(), u = j.signedURL || j.signedUrl; if (!u) throw new Error("sign");
    if (!await isShared(s)) { const o = await post(s, ALL + "/on.txt", "text/plain", "on"); if (!o.ok) throw new Error("on " + o.status); }
    return C.supabaseUrl + "/storage/v1" + (u.startsWith("/") ? u : "/" + u);
  }
  return { session, list, sync, get, isShared, writeIndex, share };
})();

/* ---- 録音ページの中での動き ---- */
(() => {
  const me = document.currentScript, DB = me && me.dataset.db; if (!DB) return;
  const S = window.MISO_SAVE, music = DB === "miso-kyoku";
  const css = document.createElement("style"); css.textContent = ".sv{font-size:13px;font-weight:700;color:#4E8239;margin-top:6px}.svbar{background:#fff;border-radius:14px;padding:10px 12px;margin:0 0 8px;font-size:14px;font-weight:700;line-height:1.6}.svbar.warn{box-shadow:0 0 0 2px #C4503F}.svbar a,.svbar button{display:inline-block;font:inherit;color:#fff;background:#2F6E9C;border:0;border-radius:12px;padding:10px 14px;min-height:44px;margin-top:6px;text-decoration:none}";
  document.head.append(css);
  const bar = document.createElement("div"); bar.className = "svbar"; bar.setAttribute("role", "status"); document.getElementById("list").before(bar);
  const say = (text, warn, act) => { bar.className = "svbar" + (warn ? " warn" : ""); bar.textContent = text; if (act) { bar.append(document.createElement("br"), act); } };
  const button = (t, f) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.onclick = f; return b; };
  const login = () => { const a = document.createElement("a"); a.href = "../index.html"; a.textContent = "練習アプリにログイン"; return a; };
  const localNow = () => { const o = {}; if (music) { for (const id in songs) if (songs[id].blob) o[id] = songs[id].blob; } else for (const id in rows) if (clips[id]) o[id] = clips[id]; return o; };
  const label = (id, on) => { const row = rows[id]; if (!row) return; let e = row.querySelector(".sv"); if (!on) { if (e) e.remove(); return; } if (!e) { e = document.createElement("div"); e.className = "sv"; row.append(e); } e.textContent = "✓ 録音ずみ・保存ずみ"; };
  const $send = document.getElementById("send"); let shared = null, stale = false, idx = 0;
  let ready = false, busy = false, again = false, timer = 0, first = true;
  const later = ms => { clearTimeout(timer); timer = setTimeout(run, ms); };
  async function run() {
    if (!ready) return; if (busy) { again = true; return; } busy = true; again = false;
    try {
      const s = await S.session(), local = localNow();
      if (!s) { for (const id in rows) label(id, false); say(Object.keys(local).length ? "録音は、まだこのスマホの中だけにあります。ログインすると自動で保存します。" : "録音を自動で保存するには、ログインが要ります。", true, login()); return; }
      if (Object.keys(local).length) say("保存しています…");
      const up = { ...local };
      if (music) { const memo = Object.keys(local).sort().map(id => [id, songs[id].title, songs[id].note, songs[id].name].join("\t")).join("\n"); if (memo) up.songs = new Blob([memo], { type: "text/plain" }); }
      const r = await S.sync(s, DB, up);
      /* 別の端末や前に録った分を戻す（この端末に無い番号だけ） */
      if (!music) for (const id in rows) if (!clips[id] && r.files[id]) { say("前に録った分を読みこんでいます…"); try { const b = await S.get(s, DB, r.files[id].name); if (!clips[id] && !(cur && cur.id === id)) { clips[id] = b; await dbPut(id, b); r.ok.add(id); paint(); } } catch (e) { r.err = r.err || e; } }
      const now = localNow(); let n = 0; const all = music ? Object.keys(now).length : Object.keys(rows).length;
      for (const id in rows) { const on = !!now[id] && r.ok.has(id) && (!local[id] || local[id] === now[id]); label(id, on); if (on) n++; else if (now[id]) again = again || !!local[id] && local[id] !== now[id]; }
      if (r.err) say(`${n}こ保存ずみ。保存できていない録音があります。`, true, button("もう一度保存する", run));
      else say(!n ? "録ると、自動で保存します。" : n >= all ? `✓ 全部 録音ずみ・保存ずみ（${n}こ）` : `${n} / ${all} 保存ずみ`);
      if (first) { first = false; next(n, all); }
      if (shared === null || r.sent) shared = await S.isShared(s);
      $send.hidden = shared && !r.err;
      if (r.sent) stale = true; if (stale && shared) { clearTimeout(idx); idx = setTimeout(async () => { try { await S.writeIndex(await S.session()); stale = false; } catch (e) { } }, 3000); }
    } catch (e) { say("保存場所につながりませんでした。録音はこのスマホに残っています。", true, button("もう一度保存する", run)); }
    finally { busy = false; if (again) later(300); }
  }
  /* 続きから：録れている分があれば、まだの1つ目まで送る（自分で動かしたあとは動かさない） */
  let moved = false; ["touchstart", "wheel", "keydown", "mousedown"].forEach(t => addEventListener(t, () => { moved = true; }, { passive: true, once: true }));
  function next(n, all) { if (music || moved) return; const id = Object.keys(rows).find(i => !clips[i]); if (n && n < all && id) rows[id].scrollIntoView({ block: "center" }); }
  const paint = window.refresh;
  window.refresh = function (id) { paint(id); if (ready) { if (music) label(id, false); else for (const k in rows) if (!clips[k]) label(k, false); later(400); } };
  if (music) list.addEventListener("input", () => later(1500));
  addEventListener("online", () => later(200));
  addEventListener("pageshow", e => { if (e.persisted) later(200); });
  /* このスマホの録音を読み終わってから始める */
  (async () => { for (let i = 0; i < 60 && !db; i++) await new Promise(r => setTimeout(r, 50)); if (db) { const a = await dbAll(); if (music) { while (!Object.keys(rows).length) await new Promise(r => setTimeout(r, 50)); } else { for (const id in a) if (!clips[id]) clips[id] = a[id]; paint(); } } ready = true; run(); })();
})();
