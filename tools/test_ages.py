# 年齢ごとに 全部の 画面を ひらいて、エラー・ナレーション・けんばんの音 を しらべる
import asyncio, json, sys
from playwright.async_api import async_playwright
INIT = """
window.__ev = { voice: 0, speech: 0, vbuf: 0, play: 0 };
const op = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { if (/voice\\//.test(this.src)) window.__ev.voice++; return op.call(this); };
{ const os = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function () { if (this._voice) window.__ev.vbuf++; return os.apply(this, arguments); }; }
if (window.speechSynthesis) { const sp = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = u => { window.__ev.speech++; try { return sp(u); } catch (e) {} }; }
"""
MIC = "--mic" in sys.argv
async def run(ages):
  async with async_playwright() as p:
    b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
    out = {}
    for age in ages:
      c = await b.new_context(viewport={"width": 390, "height": 844}); await c.add_init_script(INIT); pg = await c.new_page()
      errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:120]))
      await pg.goto("http://localhost:8765/piano/index.html")
      await pg.evaluate(f"localStorage.setItem('miso-piano-v1', JSON.stringify({{name:'a', age:{age}}}))"); await pg.reload(); await pg.wait_for_timeout(800)
      await pg.evaluate("""(()=>{const P=window.MisoPiano;['play','chord'].forEach(k=>{const o=P[k];P[k]=function(){window.__ev.play++;return o.apply(this,arguments)}});})()""")
      if MIC: await pg.evaluate("MisoListen.stop=()=>{};MisoListen.running=true")
      names = await pg.evaluate("Object.values(SEQ).flat()")
      res = []
      for n in names:
        e0 = len(errs)
        await pg.evaluate("window.__ev.voice=0;window.__ev.speech=0;window.__ev.vbuf=0;window.__ev.play=0")
        await pg.evaluate(f"try{{goTo('{n}',false,true)}}catch(e){{}}")
        await pg.wait_for_timeout(2600)
        ev = await pg.evaluate("Object.assign({}, window.__ev, {scene: S.scene, kb: !!document.querySelector('.kbd .b')})")
        tap = None
        if ev['kb']:
          await pg.evaluate("window.__ev.play=0")
          box = await pg.evaluate("(()=>{const k=[...document.querySelectorAll('.kbd .b')].find(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth});if(!k)return null;k.scrollIntoView({block:'center'});const r=k.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height*0.4]})()")
          if box:
            await pg.mouse.click(box[0], box[1]); await pg.wait_for_timeout(400)
            tap = await pg.evaluate("window.__ev.play")
        res.append({"n": n, "at": ev['scene'], "voice": ev['voice'] + ev['vbuf'], "speech": ev['speech'], "tap": tap, "err": errs[e0:]})
      out[age] = res
      await c.close()
    await b.close()
  return out
ages = [int(a) for a in sys.argv[1:] if a.isdigit()] or [1, 2, 3, 4, 5, 6]
o = asyncio.run(run(ages))
json.dump(o, open("/tmp/ages.json", "w"), ensure_ascii=False, indent=0)
names = [r["n"] for r in o[ages[0]]]
print("scene".ljust(14), " ".join(f"{a}歳".ljust(10) for a in ages))
for i, n in enumerate(names):
  row = []
  for a in ages:
    r = o[a][i]; s = ("v" if r["voice"] else ("s" if r["speech"] else "-")) + ("" if r["tap"] is None else ("k" if r["tap"] else "X")) + ("E" if r["err"] else "") + ("→" + r["at"] if r["at"] != n else "")
    row.append(s.ljust(10))
  print(n.ljust(14), " ".join(row))
for a in ages:
  for r in o[a]:
    if r["err"]: print(a, r["n"], r["err"][:2])
