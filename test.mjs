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
