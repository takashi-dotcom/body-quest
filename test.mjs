import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const load=path=>readFileSync(path,'utf8')
let db=null,root={innerHTML:''},blocked=false
Object.assign(globalThis,{document:{querySelector:q=>q==='#app'?root:null,getElementById:()=>({value:''})},scrollTo(){},confirm:()=>true,localStorage:{getItem:()=>db,setItem:(k,v)=>{if(blocked)throw Error();db=v}},fetch:async p=>({json:()=>JSON.parse(load(p))})})
const code=load('app.js').replace("import {paint} from './art.js'","const paint=()=>{}")
async function boot(){
 return await new (Object.getPrototypeOf(async()=>{}).constructor)(code+'\nreturn {act,validate,lv,get:()=>s,turn,render,restore}')()
}
let app=await boot()
const tap=(...list)=>list.forEach(c=>{app.act(c);assert(!root.innerHTML.includes('保存できません'),c)})
const data=()=>JSON.parse(db),active=()=>data().progress.active
assert.deepEqual([39,40,99,100,179,180,279,280,4780].map(app.lv),[1,2,2,3,3,4,4,5,50])
tap('enter practice','turn attack','turn attack','turn attack','close')
assert.equal(data().player.xp,0)
for(let id of ['rest','rest','meal','walk'])tap('go guild','filter '+id,'record '+id)
assert.equal(data().player.xp,40)
tap('go gear','skill wind','equip trail_blade','equip trail_blade','buy dew')
for(let [j,id] of ['dawn_gate','dawn_ruin','dawn_hill','dawn_boss','wood_path','wood_lake','wood_tower','wood_boss','repeat'].entries()){
 if(j){
 Date.prototype.toLocaleDateString=()=> '2027-02-0'+j
 for(let q of ['sleep','rest'])tap('go guild','filter '+q,'record '+q)
 }
 Math.random=()=>[.1,.35,.6,.1,.8,.99,.4,.1,.95][j]
 tap('go map','enter '+id)
 if(active().stage==='battle'){
 if(!j){
 tap('turn dew');app=await boot();tap('go map');assert.equal(active().battle.turn,2)
 tap('leave','retry');assert.equal(active().battle.inventoryWorking.dew,3)
 tap('turn wind','turn mend')
 }
 for(let n=0;n<30&&active().stage==='battle';n++)tap('turn '+(active().battle.turn%3===0?'guard':active().battle.playerMp>=6?'spark':'attack'))
 }else tap(active().stage==='choice'?'resolve cave':'resolve')
 assert.equal(active().result.outcome,'clear')
 let prior=db;app=await boot();tap('go map');assert.equal(db,prior)
 tap('close')
}
assert.equal(data().progress.repeatCount,1)
for(let mutate of [x=>x.schemaVersion++,x=>x.player.inventory.fake=1,x=>x.player.gold=-1,x=>x.player.skills.push('fake'),x=>x.progress.clearedNodeIds=[]]){
 let x=data();mutate(x);assert.throws(()=>app.validate(x))
}
let prior=db;blocked=true;const warn=console.warn;console.warn=()=>{};app.act('motion');assert.equal(db,prior);blocked=false
let old=await boot();tap('motion');prior=db;old.act('motion');assert.equal(db,prior);console.warn=warn
console.log('PASS',data().progress)
globalThis.confirm=question=>!question.includes('先に保存')
let snapshot=db;tap('motion');await app.restore(new Blob([snapshot]))
assert.equal(data().settings.reducedMotion,JSON.parse(snapshot).settings.reducedMotion)
for(let cat of ['rest','meal','walk','tube','experiment']){
 db=null;app=await boot()
 for(let n=1;n<=16;n++){
 Date.prototype.toLocaleDateString=()=> '2027-03-'+String(n).padStart(2,'0')
 tap('go guild','filter '+cat,'record '+cat)
 }
 assert.equal(data().player.seals,8)
 Math.random=()=>.5
 for(let id of ['dawn_gate','dawn_ruin','dawn_hill','dawn_boss','wood_path','wood_lake','wood_tower','wood_boss']){
 tap('enter '+id)
 if(active().stage==='battle'){
 for(let j=0;j<30&&active().stage==='battle';j++)tap('turn '+(active().battle.turn%3===0?'guard':active().battle.playerMp>=6?'spark':'attack'))
 }else tap('resolve')
 assert.equal(active().result.outcome,'clear');tap('close')
 }
 assert.equal(data().progress.clearedAreaIds.length,2)
}
tap('enter practice')
for(let n=0;n<30&&active().stage==='battle';n++)tap('turn guard')
assert.equal(active().result.outcome,'retry')
tap('retry','auto')
await new Promise(resolve=>setTimeout(resolve,1600))
assert.equal(active().result.outcome,'clear')
console.log('PASS restore, single-category runs, draw, auto')

// Reset regression: exercise the same dispatcher and storage writer as the UI.
let downloadBlocked=false,downloads=[],blobs=new Map(),urlSeq=0
globalThis.document.body={appendChild(){}}
globalThis.document.createElement=tag=>{
 assert.equal(tag,'a')
 return {remove(){},click(){
  if(downloadBlocked)throw Error('download blocked')
  downloads.push({filename:this.download,blob:blobs.get(this.href)})
 }}
}
URL.createObjectURL=blob=>{const u='blob:test-'+(++urlSeq);blobs.set(u,blob);return u}
URL.revokeObjectURL=u=>blobs.delete(u)
const originalTimeout=globalThis.setTimeout
globalThis.setTimeout=(fn,ms,...args)=>{const t=originalTimeout(fn,ms,...args);if(ms===30000)t.unref();return t}
const otherKey='another-app-save',otherValue='untouched'
const otherStorage=new Map([[otherKey,otherValue]])
localStorage.getItem=k=>k==='bodyquest.save.v1'?db:otherStorage.get(k)??null
localStorage.setItem=(k,v)=>{if(blocked)throw Error('storage blocked');if(k==='bodyquest.save.v1')db=v;else otherStorage.set(k,v)}
globalThis.confirm=()=>true
tap('go settings')
const fullSave=db
assert(root.innerHTML.includes('Ver.0.1.1'))
assert(root.innerHTML.includes('セーブデータを初期化する'))
tap('reset-confirm') // direct command must not bypass review or backup
assert.equal(db,fullSave)
tap('reset-begin')
assert(root.innerHTML.includes('1 / 2'))
tap('reset-confirm')
assert.equal(db,fullSave)
assert.equal(downloads.length,0)
tap('reset-cancel')
assert.equal(db,fullSave)
tap('reset-begin')
downloadBlocked=true;console.warn=()=>{};tap('reset-backup');console.warn=warn;downloadBlocked=false
assert(root.innerHTML.includes('保存を開始できませんでした'))
assert(root.innerHTML.includes('1 / 2'))
tap('reset-confirm')
assert.equal(db,fullSave)
tap('reset-backup')
assert(root.innerHTML.includes('2 / 2'))
assert.match(downloads.at(-1).filename,/^bodyquest-before-reset-.*\.json$/)
assert.equal(await downloads.at(-1).blob.text(),fullSave)
assert.equal(db,fullSave)
globalThis.confirm=()=>false
tap('reset-confirm')
assert.equal(db,fullSave)
tap('reset-cancel')
assert.equal(db,fullSave)
globalThis.confirm=()=>true
tap('reset-begin','reset-backup','go home','go settings','reset-confirm')
assert.equal(db,fullSave)
tap('reset-begin','reset-backup')
const otherTab=await boot()
otherTab.act('motion')
const newer=db
app.act('reset-confirm')
assert.equal(db,newer)
assert(root.innerHTML.includes('何も初期化していません'))
app=await boot();tap('go settings','reset-begin','reset-backup')
blocked=true;console.warn=()=>{};app.act('reset-confirm');console.warn=warn;blocked=false
assert(root.innerHTML.includes('保存できません'))
assert.equal(db,newer)
tap('reset-begin','reset-backup')
const resetBackup=downloads.at(-1).blob
assert.equal(await resetBackup.text(),newer)
tap('reset-confirm')
assert(root.innerHTML.includes('セーブデータを初期化しました'))
const fresh=data()
assert.equal(fresh.revision,JSON.parse(newer).revision+1)
assert.deepEqual([fresh.player.xp,fresh.player.gold,fresh.player.seals,fresh.player.sp],[0,0,0,0])
assert.equal(fresh.player.name,'旅人')
assert.deepEqual(Object.values(fresh.player.stats),[10,10,10,10,10,10])
assert.deepEqual(fresh.player.inventory,{trail_blade:1,linen_coat:1,dew:2})
assert.deepEqual(fresh.player.equipment,{weapon:'trail_blade',armor:'linen_coat',accessory:null})
assert.deepEqual(fresh.player.skills,['spark','mend'])
assert.deepEqual(fresh.journal,[])
assert.deepEqual(fresh.progress,{tutorialSeen:false,clearedNodeIds:[],clearedAreaIds:[],repeatCount:0,active:null})
assert.deepEqual(fresh.settings,{autoBattle:false,reducedMotion:false})
assert.equal(otherStorage.get(otherKey),otherValue)
app=await boot()
assert.equal(app.get().player.xp,0)
globalThis.confirm=q=>!q.includes('先に保存')
await app.restore(resetBackup)
const normalize=x=>{const y=structuredClone(x);delete y.revision;delete y.updatedAt;return y}
assert.deepEqual(normalize(data()),normalize(JSON.parse(newer)))
// A start/reload without an explicit reset never deletes the existing save.
const restored=db
app=await boot()
assert.equal(db,restored)
assert.equal(otherStorage.get(otherKey),otherValue)
console.log('PASS reset review, download failure, backup bytes, cancellations, stale tab, storage failure, all initial fields, reload, restore, other-app storage')
