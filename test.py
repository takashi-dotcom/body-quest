from playwright.sync_api import sync_playwright
import json
with sync_playwright() as pw:
 c=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 ctx=c.new_context(viewport={'width':320,'height':760})
 p=ctx.new_page()
 p.on('pageerror',lambda e:print('ERROR',e))
 p.on('console',lambda m: print(m.text) if m.type=='warning' else None)
 p.goto('http://127.0.0.1:8080/')
 p.wait_for_selector('nav',timeout=4000)
 p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
 ctx.set_offline(True)
 p.reload();p.wait_for_selector('nav',timeout=4000)
 p.evaluate("""()=>{let n=Date.now();Date.now=()=>n+=300;window.tap=x=>{let e=document.querySelector('[data-c="'+x+'"]');if(!e||e.disabled)throw Error(x+' '+document.body.innerText);e.click();if(document.body.innerText.includes('保存できません'))throw Error(document.body.innerText)}}""")
 def tap(*cmd):
  for x in cmd:p.evaluate('x=>tap(x)',x)
 def read():return p.evaluate('JSON.parse(localStorage.getItem("bodyquest.save.v1"))')
 def reload():
  p.reload();p.wait_for_selector('nav');p.evaluate("""()=>{let n=Date.now();Date.now=()=>n+=300;window.tap=x=>document.querySelector('[data-c="'+x+'"]').click()}""")
 tap('enter practice','turn attack','turn attack','turn attack','close')
 assert read()['player']['xp']==0
 for id in ['rest','rest','meal','walk']:tap('go guild','filter '+id,'record '+id)
 assert read()['player']['xp']==40
 for w in [320,375,390,430,960]:
  p.set_viewport_size(dict(width=w,height=740))
  for t in ['home','guild','gear','settings','map']:
   tap('go '+t)
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,t)
 tap('go gear','skill wind','equip trail_blade','equip trail_blade','buy dew')
 for j,id in enumerate(['dawn_gate','dawn_ruin','dawn_hill','dawn_boss','wood_path','wood_lake','wood_tower','wood_boss','repeat']):
  if j:
   p.evaluate('''j=>Date.prototype.toLocaleDateString=()=> "2027-02-0"+j''',j)
   for q in ['sleep','rest']:tap('go guild','filter '+q,'record '+q)
  p.evaluate('n=>Math.random=()=>n',[.1,.35,.6,.1,.8,.99,.4,.1,.95][j])
  tap('go map','enter '+id)
  a=read()['progress']['active']
  if a['stage']=='battle':
   if j==0:
    tap('turn dew')
    p.once('dialog',lambda d:d.accept())
    tap('leave','retry')
    assert read()['progress']['active']['battle']['inventoryWorking']['dew']==3
   for _ in range(30):
    if read()['progress']['active']['stage']=='result':break
    tap('turn attack')
  else:tap('resolve cave' if a['stage']=='choice' else 'resolve')
  assert read()['progress']['active']['result']['outcome']=='clear'
  tap('close')
 assert read()['progress']['repeatCount']==1
 tap('go settings')
 with p.expect_download() as dl:tap('export')
 data=dl.value.path().read_bytes()
 assert json.loads(data)==read()
 p.on('dialog',lambda d:d.accept())
 p.locator('#restore').set_input_files(dict(name='backup.json',mimeType='application/json',buffer=data))
 p.wait_for_selector('text=復元しました',timeout=3000)
 tap('go settings')
 before=read()
 p.locator('#restore').set_input_files(dict(name='bad.json',mimeType='application/json',buffer=b'{}'))
 p.wait_for_timeout(150)
 assert read()==before
 # Reset workflow: backup and review leave the save unchanged.
 tap('reset-begin','reset-cancel')
 assert read()==before
 tap('reset-begin')
 with p.expect_download() as dl:tap('reset-backup')
 before_reset=dl.value.path().read_bytes()
 assert json.loads(before_reset)==before
 assert read()==before
 tap('reset-cancel')
 assert read()==before
 tap('reset-begin')
 with p.expect_download():tap('reset-backup')
 p.evaluate("localStorage.setItem('bodyquest-test-other-app','untouched')")
 tap('reset-confirm')
 fresh=read()
 assert fresh['player']['xp']==0 and fresh['journal']==[] and fresh['progress']['active'] is None
 assert p.evaluate("localStorage.getItem('bodyquest-test-other-app')")=='untouched'
 reload()
 assert read()==fresh
 tap('go settings')
 p.locator('#restore').set_input_files(dict(name='before-reset.json',mimeType='application/json',buffer=before_reset))
 p.wait_for_selector('text=復元しました',timeout=3000)
 restored=read()
 for key in ['player','journal','progress','settings']:assert restored[key]==before[key]
 p.evaluate("localStorage.removeItem('bodyquest-test-other-app')")
 print('PASS',read()['progress'])
