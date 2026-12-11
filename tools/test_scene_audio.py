# ぜんぶの ばめんを じゅんばんに ひらいて、エラーと「まえの ばめんの こえが のこっていないか」を しらべる（なおした あとに まいかい うごかす）
import asyncio, json
from playwright.async_api import async_playwright
INIT="""window.__ev=[];
const op=HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play=function(){ window.__ev.push([performance.now()|0, (typeof S!=='undefined'?S.scene:null), 'A:'+(this.src||'').split('/').pop().split('?')[0]]); return op.call(this); };
"""
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"]); c=await b.new_context(viewport={"width":390,"height":844})
    await c.add_init_script(INIT); pg=await c.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    await pg.goto("http://localhost:8765/piano/index.html"); await pg.evaluate("localStorage.setItem('miso-piano-lang','ja');localStorage.setItem('miso-piano-v1',JSON.stringify({name:'a'}))"); await pg.reload(); await pg.wait_for_timeout(600)
    await pg.evaluate("""(()=>{const AS=AudioBufferSourceNode.prototype; const o=AS.start; AS.start=function(w,...r){ if(this._voice){ const c=MisoPiano.ctx; const id=Object.keys(VBUF).find(k=>VBUF[k]===this.buffer); window.__ev.push([performance.now()|0+Math.round(((w||0)-c.currentTime)*1000), S.scene, 'V:'+id, 'sched']); } return o.call(this,w,...r); };})()""")
    names=await pg.evaluate("Object.keys(SCENES).filter(n=>!/^(hello|home)$/.test(n))")
    seq=[]
    for n in names:
      t0=await pg.evaluate("performance.now()|0"); await pg.evaluate(f"goTo('{n}',false,true)"); seq.append((t0,n))
      await pg.wait_for_timeout(1500)
      # ボタンが あれば はじめる
      await pg.evaluate("[...document.querySelectorAll('.scene button')].filter(b=>/はじめる|▶/.test(b.textContent)&&!b.hidden).slice(0,1).forEach(b=>b.click())")
      await pg.wait_for_timeout(1500)
    ev=await pg.evaluate("window.__ev")
    print('errors',errs)
    # 画面が かわった あとに、まえの 画面の こえが なっていないか（A: は 再生時の scene、V: は 予約時の scene と 実際の 時刻）
    bad=[]
    for t,sc,what,*k in ev:
      cur=[n for (t0,n) in seq if t0<=t]
      cur=cur[-1] if cur else None
      if sc!=cur and sc!='hello': bad.append((t,sc,cur,what))
    print(len(ev),'events; mismatched:',len(bad)); print(bad[:30])
    await b.close()
asyncio.run(m())
