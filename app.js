import {paint} from './art.js'
const root=document.querySelector('#app'), $=id=>document.getElementById(id)
const [D,Q,I,M,A,E,S]=await Promise.all('balance quests items monsters areas events story'.split(' ').map(async n=>(await fetch('data/'+n+'.json')).json())).catch(e=>{root.textContent='読込失敗。通信を確認して再読み込みしてください';throw e})
const key=D.storage.key,K=D.combat.skills, find=(arr,id)=>arr.find(x=>x.id===id),item=id=>find(I,id),floor=Math.floor, clone=structuredClone,uid=()=>crypto.randomUUID(),date=()=>new Date().toLocaleDateString('sv-SE'),esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
function initial(){return clone({schemaVersion:1,designVersion:D.designVersion,revision:0,updatedAt:new Date().toISOString(),player:{name:'旅人',xp:0,gold:0,seals:0,sp:0,stats:Object.fromEntries(D.growth.stats.map(k=>[k,10])),inventory:D.player.startItems,equipment:D.player.startEquipment,skills:D.player.startSkills},journal:[],progress:{tutorialSeen:false,clearedNodeIds:[],clearedAreaIds:[],repeatCount:0,active:null},settings:{autoBattle:false,reducedMotion:false}})}
const lv=x=>x<280?D.growth.thresholds.filter(y=>y<=x).length:Math.min(50,5+floor((x-280)/100))
let s,p,g,a,b,m,l,hp,mp,atk,def,raw,page='home',msg='',timer,auto=false,filter='',broken=false
let resetStage=0,resetExpected=null,resetFilename=''
function bind(){
 p=s.player;g=s.progress;a=g.active;b=a?.battle;m=find(M,a?.enemyId);l=lv(p.xp)
 hp=100+6*(l-1);mp=30+2*(l-1)
 let gear=Object.values(p.equipment).filter(Boolean).map(item)
 atk=15+2*(l-1)+floor((Object.values(p.stats).reduce((u,v)=>u+v)-60)/4)+floor((p.stats.STR-10)/5)+gear.reduce((u,v)=>u+v.atk,0)
 def=8+l-1+gear.reduce((u,v)=>u+v.def,0)
}
function record(id){
 let q=find(Q,id),day=date(),today=s.journal.filter(x=>x.rewarded&&x.localDay===day)
 let rewarded=today.length<2&&!today.some(x=>x.questId===id)
 let entry={id:uid(),questId:id,localDay:day,createdAt:new Date().toISOString(),rewarded,note:$('note').value.trim()}
 for(let k of ['fun','effort'])if($(k)?.value)entry[k]=+$(k).value
 s.journal.unshift(entry)
 if(s.journal.length>2000){let i=s.journal.findLastIndex(x=>!x.rewarded||x.localDay!==day);s.journal.splice(i,1)}
 msg=q.title+'を記録した。'
 if(rewarded){
 let n=floor((p.xp+20)/40)-floor(p.xp/40)
 p.xp+=20;p.gold+=10;p.stats[q.stat]++;p.sp+=lv(p.xp)-l;p.seals+=n
 msg+=' ＋20 EXP ／ ＋10 G ／ '+q.stat+' ＋1'+(n?' ／ 探索の印 ＋1':'')+(lv(p.xp)>l?'　レベルアップ！':'')
 }
 page='home'
}
function draw(pool){let r=Math.random()*100;return pool.find(x=>(r-=x.weight)<0)}
function give(id){
 if(!id)return ''
 let i=item(id),count=p.inventory[id]||0
 if(count>=(i.atk!=null?1:99)){p.gold+=10;return ' 重複分 ＋10 G'}
 p.inventory[id]=count+1;return ' '+i.name
}
const area=()=>A[Math.min(g.clearedAreaIds.length,1)]
function enter(id){
 if(a)return
 let ar=area(),node=find(ar.nodes,id),type=id==='practice'?id:id==='repeat'?id:node.boss?'boss':'normal'
 if(type!=='practice'){if(!p.seals)return;p.seals--}
 let event=type==='normal'||type==='repeat'?find(E.events,draw(E.pools[ar.eventPool]).id):null
 let enemyId=type==='practice'?S.tutorial.monster:node?.boss||(event?.type==='battle'?ar.monsters[floor(Math.random()*ar.monsters.length)]:null)
 a=g.active={type,runId:uid(),areaId:ar.id,nodeId:node?.id||null,eventId:event?.id||null,enemyId,chosenLootId:event?.loot?draw(event.loot).item:event?.item||null,choiceId:null,stage:event?.choices?'choice':'event',battle:null,result:null}
 if(enemyId)start()
 page='map'
}
function start(){
 a.stage='battle';a.result=null
 a.battle={turn:1,playerHp:hp,playerMp:mp,enemyHp:find(M,a.enemyId).hp,inventoryBefore:clone(p.inventory),inventoryWorking:clone(p.inventory),log:[]}
}
function finish(choice){
 let message='練習終了。何度でも挑戦できるよ。'
 if(a.type!=='practice'){
 let event=find(E.events,a.eventId),route=event?.choices?.find(x=>x.id===choice)
 let gold=5+(m?.gold||event?.gold||0)+(a.type==='boss'?0:Math.min(3,floor((p.stats.EXPLORE-10)/3)))
 p.gold+=gold
 if(b)p.inventory=b.inventoryWorking
 message=(route?.text||'')+' ＋'+gold+' G'+give(m?draw(m.loot).item:route?.item||a.chosenLootId)
 a.choiceId=choice||null
 if(a.nodeId)g.clearedNodeIds.push(a.nodeId);else g.repeatCount++
 if(a.type==='boss'){message+=give(area().bossExtraItem)+'。'+S.chapters[g.clearedAreaIds.length].clear;g.clearedAreaIds.push(a.areaId)}
 }
 a.stage='result';a.result={outcome:'clear',granted:a.type!=='practice',message};auto=false
}
function lose(reason){a.stage='result';a.result={outcome:'retry',granted:false,message:reason+'。失った持ち物はない。印なしで再挑戦できるよ。'};auto=false}
const heavy=()=>m.boss&&b.turn%3===0
const hit=(x,y,f=1)=>Math.max(1,floor((x-y/2)*f*(.9+.2*Math.random())))
function turn(id){
 let skill=find(K,id),it=item(id),guard=1,dam=0
 if(skill){
 if(b.playerMp<skill.mp||!p.skills.includes(id))return
 b.playerMp-=skill.mp
 let bonus=floor((p.stats[skill.stat]-10)/skill.bonusDivisor)
 if(skill.kind==='damage')dam=hit(atk+bonus,m.def,skill.multiplier)
 else if(id==='ward')guard=Math.max(.25,.4-.03*bonus)
 else b.playerHp=Math.min(hp,b.playerHp+30+bonus)
 }else if(it){
 if(!b.inventoryWorking[id])return
 b.inventoryWorking[id]--
 if(id==='dew')b.playerHp=Math.min(hp,b.playerHp+40);else b.playerMp=Math.min(mp,b.playerMp+15)
 }else if(id==='guard')guard=.5
 else dam=hit(atk,m.def)
 b.enemyHp=Math.max(0,b.enemyHp-dam)
 let taken=b.enemyHp?Math.max(1,floor(hit(m.atk,def,heavy()?1.8:1)*guard)):0
 b.playerHp=Math.max(0,b.playerHp-taken)
 b.log.unshift((skill?.name||it?.name||(guard<1?'防御':'攻撃'))+'　与えた '+dam+' ／ 受けた '+taken)
 if(!b.enemyHp)finish()
 else if(!b.playerHp||b.turn===30)lose(b.playerHp?'引き分け':'戦闘終了')
 else b.turn++
}
function validate(x){
 const check=v=>{if(!v)throw Error('データ不正')},num=(n,max=1e9)=>Number.isSafeInteger(n)&&n>=0&&n<=max,unique=z=>Array.isArray(z)&&new Set(z).size===z.length
 const u=x.player,r=x.progress,t=r.active,inv=z=>{check(z&&typeof z==='object'&&!Array.isArray(z));for(let [id,n] of Object.entries(z))check(item(id)&&num(n,item(id).atk!=null?1:99))}
 check(x.schemaVersion===1&&x.designVersion===D.designVersion&&num(x.revision)&&Number.isFinite(Date.parse(x.updatedAt))&&typeof u.name==='string'&&u.name.length<=40)
 check([u.xp,u.gold,u.sp,r.repeatCount].every(n=>num(n))&&u.xp%20===0&&num(u.seals,floor(u.xp/40)))
 check(Object.keys(u.stats).length===6&&D.growth.stats.every(k=>num(u.stats[k])&&u.stats[k]>=10)&&Object.values(u.stats).reduce((v,w)=>v+w)===60+u.xp/20)
 inv(u.inventory)
 check(Object.keys(u.equipment).length===3&&['weapon','armor','accessory'].every(k=>u.equipment[k]===null||item(u.equipment[k])?.kind===k&&u.inventory[u.equipment[k]]))
 check(unique(u.skills)&&u.skills.every(id=>find(K,id))&&D.player.startSkills.every(id=>u.skills.includes(id))&&u.sp+u.skills.length-2===lv(u.xp)-1)
 check(unique(r.clearedNodeIds)&&unique(r.clearedAreaIds)&&r.clearedAreaIds.every((id,i)=>A[i]?.id===id)&&r.clearedNodeIds.every(id=>A.some((ar,i)=>i<=r.clearedAreaIds.length&&find(ar.nodes,id))))
 for(let ar of A)check(r.clearedAreaIds.includes(ar.id)?ar.nodes.every(n=>r.clearedNodeIds.includes(n.id)):!r.clearedNodeIds.includes(ar.nodes[3].id))
 check(typeof r.tutorialSeen==='boolean'&&typeof x.settings.reducedMotion==='boolean'&&typeof x.settings.autoBattle==='boolean')
 check(Array.isArray(x.journal)&&x.journal.length<=2000&&unique(x.journal.map(j=>j.id)))
 for(let j of x.journal)check(typeof j.id==='string'&&find(Q,j.questId)&&/^\d{4}-\d\d-\d\d$/.test(j.localDay)&&Number.isFinite(Date.parse(j.createdAt))&&typeof j.rewarded==='boolean'&&typeof j.note==='string'&&j.note.length<=280&&[j.fun,j.effort].every(v=>v===undefined||num(v,5)&&v>0))
 if(t!==null){
 check(t.type==='practice'||t.result?.outcome==='clear'||t.areaId===A[Math.min(1,r.clearedAreaIds.length)].id)
 let ar=find(A,t.areaId),en=find(M,t.enemyId),ev=find(E.events,t.eventId),node=find(ar.nodes,t.nodeId),done=t.result?.outcome==='clear'
 check(typeof t.runId==='string'&&['normal','boss','practice','repeat'].includes(t.type)&&['event','choice','battle','result'].includes(t.stage))
 check(t.type==='practice'?t.enemyId===S.tutorial.monster&&!node:t.type==='repeat'?r.clearedAreaIds.length===2:node&&r.clearedNodeIds.includes(node.id)===done)
 if(t.type==='boss')check(en?.boss&&node.boss===en.id&&ar.nodes.slice(0,3).every(n=>r.clearedNodeIds.includes(n.id)))
 if(['normal','repeat'].includes(t.type))check(ev&&find(E.pools[ar.eventPool],ev.id)&&!node?.boss&&(ev.type==='battle'?ar.monsters.includes(en.id):t.enemyId===null))
 check(t.chosenLootId===null||item(t.chosenLootId))
 check(t.eventId===null||ev)
 check(t.choiceId===null||ev?.choices?.some(q=>q.id===t.choiceId))
 if(t.type==='practice'||t.type==='boss')check(t.eventId===null&&t.chosenLootId===null)
 if(ev)check(ev.loot?ev.loot.some(y=>y.item===t.chosenLootId):t.chosenLootId===(ev.item||null))
 if(t.type==='repeat'||t.type==='practice')check(t.nodeId===null)
 if(t.stage==='battle')check(t.battle.playerHp>0&&t.battle.enemyHp>0)
 if(t.stage==='result')check(['retry','clear'].includes(t.result.outcome)&&typeof t.result.message==='string'&&t.result.granted===(done&&t.type!=='practice')&&(done||en))
 else check(t.result===null&&t.stage===(en?'battle':ev.choices?'choice':'event'))
 if(en){
 let z=t.battle;inv(z.inventoryBefore);inv(z.inventoryWorking)
 check(num(z.turn,30)&&z.turn>0&&num(z.playerHp,100+6*(lv(u.xp)-1))&&num(z.playerMp,30+2*(lv(u.xp)-1))&&num(z.enemyHp,en.hp)&&Array.isArray(z.log)&&z.log.length<=30&&z.log.every(y=>typeof y==='string'))
 }else check(t.battle===null)
 }
 check(u.seals+r.clearedNodeIds.length+r.repeatCount+(t&&t.type!=='practice'&&t.result?.outcome!=='clear'?1:0)===floor(u.xp/40))
}
function save(before){
 let saved=false
 try{
 s.revision++;s.updatedAt=new Date().toISOString()
 validate(s)
 let str=JSON.stringify(s)
 while(new Blob([str]).size>1e6&&s.journal.length>2){
 let i=s.journal.findLastIndex(x=>!x.rewarded||x.localDay!==date())
 if(i<0)break
 s.journal.splice(i,1);str=JSON.stringify(s)
 }
 if(new Blob([str]).size>1e6)throw Error('容量')
 if(localStorage.getItem(key)!==raw)throw Error('更新')
 localStorage.setItem(key,str);raw=str;saved=true
 }catch(e){console.warn(e);s=before;auto=false;msg='保存できません。別画面の更新や空き容量を確認して再読込してください。'}
 bind();render()
 return saved
}
function backup(filename='bodyquest-'+date()+'.json'){
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([raw??JSON.stringify(s)],{type:'application/json'}))
 link.href=url;link.download=filename;link.hidden=true
 try{
 document.body.appendChild(link);link.click()
 }finally{
 link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 return filename
}
function clearReset(){resetStage=0;resetExpected=null;resetFilename=''}
function resetCurrent(){
 try{return raw===resetExpected&&localStorage.getItem(key)===resetExpected}catch{return false}
}
function resetStale(){
 clearReset();msg='セーブの状態が変わったか、読み取れませんでした。再読み込みしてからやり直してください。何も初期化していません。';render()
}
function resetAction(op){
 if(page!=='settings'||broken)return
 if(op==='reset-begin'){
 clearReset();resetExpected=raw
 if(!resetCurrent())return resetStale()
 resetStage=1
 }else if(op==='reset-cancel'){
 clearReset();msg='初期化をキャンセルしました。セーブはそのままです。'
 }else if(op==='reset-backup'){
 if(resetStage!==1&&resetStage!==2)return
 if(!resetCurrent())return resetStale()
 try{
 resetFilename=backup('bodyquest-before-reset-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json')
 resetStage=2
 }catch(e){
 console.warn(e);resetStage=1;resetFilename='';msg='バックアップの保存を開始できませんでした。セーブはそのままです。'
 }
 }else if(op==='reset-confirm'){
 if(resetStage!==2||!resetFilename)return
 if(!resetCurrent())return resetStale()
 if(!confirm('バックアップが端末に保存されたことを確認しましたか？ OKを押すと、現在の旅人・行動記録・装備・冒険の進行・設定を初期化します。'))return
 if(!resetCurrent())return resetStale()
 const before=clone(s)
 s=initial();s.revision=before.revision
 clearReset();auto=false;filter='';page='home'
 msg='セーブデータを初期化しました。新しい冒険の始まりです！'
 if(!save(before)){page='settings';render()}
 scrollTo(0,0);return
 }
 render();scrollTo(0,0)
}
async function restore(file){
 if(!file)return
 try{
 if(file.size>1e6)throw Error()
 let next=JSON.parse(await file.text());validate(next)
 if(confirm('Lv.'+lv(next.player.xp)+' ／ 記録'+next.journal.length+'件を復元します。現在のデータを先に保存しますか？'))backup()
 if(!confirm('現在のセーブを選択したファイルで置き換えますか？'))return
 let before=s,wasBroken=broken;next.revision=s.revision;s=next;broken=false;page='home';msg='復元しました';save(before);if(s===before&&wasBroken){broken=true;render();alert('保存できませんでした')}
 }catch{alert('復元できません。形式・容量・バージョンを確認してください。')}
}
try{raw=localStorage.getItem(key);s=raw===null?initial():JSON.parse(raw);validate(s)}catch{broken=true;s=initial()}
bind()
const btn=(label,cmd,off=false,cls='')=>'<button class="'+cls+'" data-c="'+cmd+'" '+(off?'disabled':'')+'>'+label+'</button>',gold=(label,cmd,off)=>btn(label,cmd,off,'gold'),card=str=>'<section>'+str+'</section>',title=str=>'<h1>'+str+'</h1>',scene=(label,enemy='')=>'<div class="scene"><canvas width="200" height="100"></canvas><strong>'+label+'</strong><div class="enemy">'+enemy+'</div></div>',bar=(n,total)=>'<progress max="'+total+'" value="'+n+'"></progress>',row=(x,y)=>'<div class="row"><b>'+x+'</b><span>'+y+'</span></div>',grid=x=>'<div class="grid">'+x+'</div>',details=(label,x)=>'<details><summary>'+label+'</summary>'+x+'</details>'
function home(){
 let base=l<=5?D.growth.thresholds[l-1]:280+(l-5)*100,next=l<5?D.growth.thresholds[l]:base+100
 return scene(area().name)+card(row('Lv.'+l+'　'+esc(p.name),p.xp+' EXP')+bar(l===50?1:p.xp-base,l===50?1:next-base)+'<small>'+(l===50?'最高レベル':'次のレベルまで '+(next-p.xp)+' EXP')+'</small>')+
 (!g.tutorialSeen?card('<h2>灯の精 ルミ</h2>'+S.intro.join('<br>')+btn('案内を閉じる','seen')):'')+
 gold('今日の行動を記録する','go guild')+btn(a?'冒険の続きへ':'地図を開く','go map')+(!a?btn('無料の練習戦　⚔','enter practice'):'')+details('旅の物語',S.premise+'<p>'+S.intro.join('<br>')+'</p>')
}
function guild(){
 let cats={strength:'筋力',activity:'散歩・活動',food:'食事',recovery:'休養',research:'研究'}
 let q=find(Q,filter)
 if(q)return title(q.title)+card(q.description+(q.category==='research'?['fun','effort'].map((k,i)=>'<label>'+(i?'負担':'楽しさ')+'（任意・5が最大）<select id="'+k+'"><option value="">未選択</option>'+[1,2,3,4,5].map(n=>'<option>'+n+'</option>').join('')+'</select></label>').join(''):'')+'<input id="note" maxlength="280" placeholder="ひとこと（任意）" aria-label="メモ">'+gold('実施したことを記録','record '+q.id)+btn('戻る','filter '+q.category))
 return title('冒険者ギルド')+'<p>休養も立派な選択。体調を優先し、ゲームのための追加行動は不要です。</p>'+grid(Object.entries(cats).map(([k,v])=>btn(v,'filter '+k,false,k===filter?'on':'')).join('')+btn('今日は休む','go home'))+
 Q.filter(x=>!filter||x.category===filter).map(x=>btn(x.title+'　›','filter '+x.id)).join('')+'<small>報酬は各日、異なる最初の2件に各20 EXPと10 G。記録だけでもOK。</small>'
}
function map(){
 let ar=area(),ch=S.chapters[ar.chapter-1]
 if(!a)return title('第'+ar.chapter+'章　'+ar.name)+scene('探索の印　'+p.seals)+card(g.clearedAreaIds.length===2?ch.clear:ch.enter)+
 ar.nodes.map(n=>{let done=g.clearedNodeIds.includes(n.id),lock=n.boss&&!ar.nodes.slice(0,3).every(v=>g.clearedNodeIds.includes(v.id));return btn((done?'✓ ':n.boss?'♛ ':'◇ ')+n.name+(lock?'　他の3地点を探索':'') , 'enter '+n.id,done||lock||!p.seals)}).join('')+
 (g.clearedAreaIds.length===2?gold('自由探索','enter repeat',!p.seals):'')+'<p>探索1回に印1個。累計40 EXPごとに1個手に入る。</p>'+btn('無料の練習戦','enter practice')
 if(a.stage==='result')return title(a.result.outcome==='clear'?'旅の成果':'ひと休み')+card(esc(a.result.message)+(a.result.outcome==='retry'?gold('無料で再挑戦','retry'):'')+btn(a.result.outcome==='retry'&&a.type!=='practice'?'ホームで休む':'地図に戻る','close'))
 if(b){
 let icon=['🌱','🐺','🦉','🗿','🌵','🦊','🛡️','🧌'][M.indexOf(m)]
 return scene(m.name,icon)+bar(b.enemyHp,m.hp)+row('敵 HP '+b.enemyHp+'/'+m.hp,'第'+b.turn+'手　'+(heavy()?'⚠ 強攻撃':'通常攻撃'))+
 (m.boss&&b.turn===1?'<small>'+ch.boss+'</small>':'')+
 card(row('HP '+b.playerHp+'/'+hp,'MP '+b.playerMp+'/'+mp)+bar(b.playerHp,hp)+'<small>'+esc(b.log[0]||'行動を選ぼう')+'</small>')+
 grid(btn('⚔ 攻撃','turn attack',auto)+btn('防御','turn guard',auto)+p.skills.map(id=>{let k=find(K,id);return btn(k.name+' '+k.mp+' MP','turn '+id,auto||k.mp>b.playerMp)}).join(''))+
 details('道具・戦闘ログ',I.filter(i=>i.effect).map(i=>btn(i.name+' ×'+(b.inventoryWorking[i.id]||0),'turn '+i.id,auto||!b.inventoryWorking[i.id])).join('')+b.log.map(esc).join('<br>'))+
 grid(gold(auto?'停止':'オート','auto')+btn('撤退','leave'))
 }
 let e=find(E.events,a.eventId)
 return scene(e.title)+card(e.text+(e.choices?e.choices.map(x=>btn(x.label,'resolve '+x.id)).join(''):gold('受け取る','resolve')))
}
function gear(){
 let locked=!!a?.battle&&a.stage!=='result',eq=Object.values(p.equipment)
 return title('旅人の装備')+card(row('攻撃 '+atk+'　防御 '+def,'SP '+p.sp)+grid(Object.entries(p.stats).map(([k,v],i)=>'<span>'+['筋力','活動','食の知恵','回復術','知識','探究'][i]+' '+v+'</span>').join(''))+'<small>ゲーム内の能力値です。</small>')+
 (locked?'戦闘中は装備と購入を休止中':'')+
 card('<h2>持ち物</h2>'+I.filter(i=>p.inventory[i.id]).map(i=>{
 let old=item(p.equipment[i.kind]),on=eq.includes(i.id)
 return '<article>'+i.name+' ×'+p.inventory[i.id]+(i.atk!=null?btn(on?'装備中・外す':'装備　攻 '+(i.atk-(old?.atk||0))+' ／ 防 '+(i.def-(old?.def||0)),'equip '+i.id,locked,on?'on':''):i.effect?'　'+(i.id==='dew'?'HP':'MP')+'＋'+i.amount:'　収集品')+'</article>'}).join(''))+
 card('<h2>技の習得</h2>'+K.map(k=>btn(k.name+(p.skills.includes(k.id)?'　習得済み':'　1 SP'),'skill '+k.id,!p.sp||p.skills.includes(k.id)||locked)).join(''))+
 card('<h2>道具屋</h2>'+I.filter(i=>i.price).map(i=>btn(i.name+'　'+i.price+' G'+(i.atk!=null?'　攻'+i.atk+' 防'+i.def:''),'buy '+i.id,locked||p.gold<i.price||p.inventory[i.id]>=(i.atk!=null?1:99))).join(''))
}
const filesUI='<p>バックアップは個人の記録を含みます。端末内で大切に保管してください。ブラウザのデータ消去で記録が消える場合があります。</p>'+btn('バックアップを保存','export')+'<label>ファイルから復元<input type=file id="restore" accept=".json"></label>'
function resetUI(){
 if(!resetStage)return '<section class="reset-panel"><h2>セーブデータの初期化</h2><p>このゲームの記録を消して、最初から遊べます。</p>'+btn('セーブデータを初期化する','reset-begin',false,'danger')+'</section>'
 const heading=title('セーブデータの初期化')
 if(resetStage===1)return heading+'<section class="reset-panel"><h2>1 / 2　初期化するデータの確認</h2>'+row('Lv.'+l+'　'+esc(p.name),p.xp+' EXP')+'<p>行動記録 '+s.journal.length+'件・ゴールド '+p.gold+' G・探索の印 '+p.seals+'個</p><p>名前・育成・持ち物・装備・技・行動記録・冒険の進行・設定がすべて初期状態になります。他のアプリのデータには影響しません。</p><p>まず、現在のセーブを端末にバックアップします。まだ初期化は行いません。</p>'+gold('バックアップを保存して続ける','reset-backup')+btn('キャンセル','reset-cancel')+'</section>'
 return heading+'<section class="reset-panel"><h2>2 / 2　最終確認</h2><p>バックアップのダウンロードを開始しました。ファイルが保存されたことを確認してください。</p><p class="backup-name">'+esc(resetFilename)+'</p><p>保存したJSONファイルは「ファイルから復元」で読み込めます。ファイルを確認できない場合は、初期化せずにキャンセルしてください。</p>'+btn('バックアップをもう一度保存','reset-backup')+btn('初期化する','reset-confirm',false,'danger')+btn('キャンセル','reset-cancel')+'</section>'
}
function settings(){
 if(resetStage)return resetUI()
 return title('旅の記録・設定')+card('<label>旅人の名前<input id="name" maxlength="40" value="'+esc(p.name)+'"></label>'+btn('名前を保存','rename')+btn('演出軽減 '+(s.settings.reducedMotion?'ON':'OFF'),'motion'))+
 card('端末内保存 ／ Ver.0.1.1'+filesUI)+details('行動の記録（'+s.journal.length+'）',s.journal.map(j=>'<article>'+esc(j.localDay)+'　'+find(Q,j.questId).title+'<br>'+esc(j.note)+(j.fun?' 楽しさ '+j.fun:'')+(j.effort?' 負担 '+j.effort:'')+'</article>').join(''))+resetUI()+'<p>体調を優先し、ゲームのために無理をしないでください。医療判断には使えません。</p>'
}
function render(){
 clearTimeout(timer)
 root.className=s.settings.reducedMotion?'still':''
 let tabs=['home','guild','map','gear']
 root.innerHTML=broken?title('セーブを読み込めません')+filesUI:
 '<header><b>BODY QUEST</b><small>印 '+p.seals+'　'+p.gold+' G</small>'+btn('設定','go settings')+'</header>'+(msg?'<div role="status" class="msg">'+esc(msg)+'</div>':'')+
 ({home,guild,map,gear,settings}[page])()+'<nav>'+tabs.map((k,i)=>btn('<span>'+['⌂','✎','✧','♜'][i]+'</span>'+['ホーム','ギルド','冒険','育成'][i],'go '+k,false,page===k?'on':'')).join('')+'</nav>'
 paint(document.querySelector('canvas'),area().chapter===2)
 if($('restore'))$('restore').onchange=e=>restore(e.target.files[0])
 if(auto&&page==='map'&&a?.stage==='battle')timer=setTimeout(()=>act('turn '+(heavy()?'guard':b.playerHp<hp*.45&&b.playerMp>=8?'mend':b.playerMp>=6?'spark':'attack')),650)
}
function act(cmd){
 let [op,id]=cmd.split(' '),before=clone(s),i=item(id)
 msg=''
 if(op==='export'){
 try{return backup()}catch(e){console.warn(e);msg='バックアップを保存できませんでした。';render();if(broken)alert(msg);return}
 }
 if(op.startsWith('reset-'))return resetAction(op)
 if(op==='auto'){auto=!auto;return render()}
 if(op==='go'||op==='filter'){clearReset();auto=false;filter=id&&op==='filter'?id:'';if(op==='go')page=id;scrollTo(0,0);return render()}
 switch(op){
 case 'seen':g.tutorialSeen=true;break
 case 'record':record(id);break
 case 'enter':enter(id);break
 case 'resolve':finish(id);break
 case 'turn':turn(id);break
 case 'leave':if(!confirm('戦闘から撤退しますか？'))return;lose('撤退');break
 case 'retry':start();break
 case 'close':if(a.result.outcome==='retry'&&a.type!=='practice'){page='home';return render()}g.active=null;break
 case 'skill':p.sp--;p.skills.push(id);break
 case 'equip':p.equipment[i.kind]=p.equipment[i.kind]===id?null:id;break
 case 'buy':p.gold-=i.price;give(id);msg=i.name+'を購入';break
 case 'rename':p.name=$('name').value.trim()||'旅人';msg='保存しました';break
 case 'motion':s.settings.reducedMotion=!s.settings.reducedMotion;break
 }
 save(before)
 if(!['turn','equip','buy','skill'].includes(op)||a?.stage==='result')scrollTo(0,0)
}
let last=0
root.onclick=e=>{let el=e.target.closest('button');if(!el||el.disabled)return;if(el.dataset.c===root.dataset.prev&&Date.now()-last<230)return;last=Date.now();root.dataset.prev=el.dataset.c;act(el.dataset.c)}
render()
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{msg='オフライン準備に失敗しました';render()})
