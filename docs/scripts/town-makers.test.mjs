import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, calendar, normalize, found, craft, commitLayout, placed, recordShot } from '../town/model.js'
import { inventory } from '../town/inventory.js'
import { startLayout } from '../town/layout.js'
import { beginJourney, permits, visibleInTown } from '../town/steps.js'
import { opens, studios, chooseStudio, addWork, buyDesign, arrangeWork, validStudio, validVolume, validCharm } from '../town/maker-model.js'
import { clearDistrict } from '../town/lots.js'
import { fixtures, roomStands, studioDoors, houses, riverZ, bridge, entrance, routes, startPoint, inBounds, clearStep, pathfind, placementError } from '../town/map.js'
import { foundingShelf } from '../town/maker-shelf.js'

const start = () => fresh(startLayout(), calendar(new Date(2026, 11, 24, 13)))
const resume = s => normalize(JSON.parse(JSON.stringify(s)))
const sample = (id,i=0) => ({...foundingShelf[i], id, kind:'charm', source:'atelier'})
const issue = { id:'issue1', kind:'book', source:'press', title:'森のふしぎ', kicker:'きのこと雨', cover:1,
  pages: ['森の音','こけのベッド','雨やどり'].map(heading=>({heading,text:'モビーと森に出かけよう。'.repeat(8)})) }

for (const first of studios) test(first+' opens at seven only if chosen, and the second key comes with the house', () => {
  let s = beginJourney(start())
  const other = studios.find(k=>k!==first)
  assert.equal(studioDoors.every(o=>visibleInTown(s,o)), true)
  assert.equal(chooseStudio(s, first), false)
  assert.equal(permits(s,'go:'+first), false)
  found(s,'cotton')
  found(s,'cotton')
  craft(s,'cushion')
  assert.equal(s.points,7)
  assert.equal(opens(s,first),false)
  assert.equal(chooseStudio(s,first),true)
  s = resume(s)
  assert.equal(chooseStudio(s,other),false)
  assert.equal(permits(s,'go:'+first),true)
  assert.equal(permits(s,'go:'+other),false)
  const work = first==='press'?issue:sample('first')
  assert.ok(addWork(s,work))
  assert.equal(arrangeWork(s,work.id,'box'),false)
  assert.ok(commitLayout(s,placed('cushion','plaza',1,5)))
  recordShot(s,'nap1','plaza',1,'g0')
  s=resume(s)
  assert.equal(s.points,13)
  assert.equal(permits(s,'go:'+other),true)
  assert.ok(arrangeWork(s,work.id,'box'))
  assert.deepEqual(resume(s).studio.boxed,[work.id])
})

test('all entries are reachable, including an old town with furniture on the new sites', () => {
  const s=start()
  assert.equal(houses.length,5)
  delete s.studio
  for(const [i,o] of [...studioDoors,...roomStands].entries()) {
    const area=i<2?'plaza':'room'
    s.layout.push({...placed('cushion',area,o.x,o.z),uid:'user'+i})
  }
  const ids=s.layout.map(o=>o.uid).sort()
  const t=resume(s)
  assert.deepEqual(t.layout.map(o=>o.uid).sort(),ids)
  for (const k of ['plaza','room',...studios]) {
    assert.equal(clearDistrict(k,fixtures(k).concat(t.layout.filter(o=>o.area===k))),true,k)
  }
  assert.deepEqual(t.layout,resume(t).layout)
  assert.ok(studios.every(k=>opens(t,k)))
})

test('the shop has 36 validated 3D designs, debits once, and never boxes market copies',()=>{
  const s=start()
  assert.equal(new Set(foundingShelf.map(v=>v.id)).size,36)
  assert.equal(new Set(foundingShelf.map(v=>JSON.stringify(v.parts))).size,36)
  assert.ok(foundingShelf.every(validCharm))
  const first=foundingShelf[0], coins=s.coins
  assert.equal(buyDesign(s,{...first,price:0}),false)
  assert.equal(buyDesign(s,{...first,price:coins+1}),false)
  assert.ok(buyDesign(s,first))
  assert.equal(buyDesign(s,first),false)
  assert.equal(s.coins,coins-first.price)
  assert.equal(arrangeWork(s,'shop_'+first.id,'box'),false)
  assert.ok(arrangeWork(s,'shop_'+first.id,'carry'))
  const peer={...first,id:'second',author:'maker'}
  s.studio.blocked=['maker']
  assert.equal(buyDesign(s,peer),false)
  assert.equal(resume(s).studio.works.length,1)
})

test('a card is a reference, a charm has only one location, and a book stays readable',()=>{
  const s=start()
  for(let i=0;i<6;i++)assert.ok(addWork(s,sample('made'+i,i)))
  assert.ok(addWork(s,issue))
  assert.ok(arrangeWork(s,'issue1','box'))
  assert.equal(arrangeWork(s,'issue1','stand'),false)
  assert.equal(arrangeWork(s,'issue1','carry'),false)
  for(let i=0;i<4;i++)assert.ok(arrangeWork(s,'made'+i,'stand'))
  assert.equal(arrangeWork(s,'made4','stand'),false)
  assert.ok(arrangeWork(s,'made1','box'))
  assert.ok(arrangeWork(s,'made1','carry'))
  assert.equal(s.studio.display.length,3)
  assert.ok(arrangeWork(s,'made5','carry'))
  assert.equal(s.studio.carried,'made5')
  assert.ok(arrangeWork(s,'made5','stand'))
  assert.equal(s.studio.carried,'')
  assert.ok(arrangeWork(s,'issue1','box'))
  const saved=resume(s).studio
  assert.deepEqual(saved.boxed,['made1'])
  assert.deepEqual(saved.works[0],issue)
  assert.equal(saved.works.length,7)
  assert.equal(validStudio({...saved,carried:saved.display[0]}),false)
  assert.equal(validStudio({...saved,boxed:['missing']}),false)
})

test('non-finite geometry, commands and unbounded outlines never reach the renderer',()=>{
  const {parts,depth}=sample('test')
  assert.ok(validVolume(parts,depth))
  for (const [i,v] of [[0,'url(x)'],[1,Infinity],[3,-2],[4,NaN],[5,999]]) {
    const bad=structuredClone(parts)
    bad[0][i]=v
    assert.equal(validVolume(bad,depth),false)
  }
  assert.equal(validVolume(parts,depth.slice(1)),false)
  assert.equal(validVolume([['#abcdef',1,2,3,4,5,...Array(66).fill(1)]],[[0,1,2,3,4,5]]),false)
})

test('persisted drawings, dialogs, pending jobs and listings are checked before use',()=>{
  const s=start(),item=sample('example'),c=s.studio
  const pic={parts:item.parts,title:item.title,proof:'f'.repeat(64)}
  const history=[{role:'me',text:'かもめ'},{role:'host',text:'好きな色は？'}]
  c.drafts.atelier={history,chips:['青'],drawing:pic}
  c.pending={...pic,id:'job1'}
  assert.equal(validStudio(c),true)
  assert.deepEqual(resume(s).studio.pending,c.pending)
  assert.equal(validStudio({...c,pending:{...c.pending,proof:''}}),false)
  assert.equal(validStudio({...c,drafts:{press:{history:[null],chips:[]}}}),false)
  assert.equal(validStudio({...c,drafts:{atelier:{history,chips:[],drawing:{...pic,parts:[[]]}}}}),false)
  assert.equal(validStudio({...c,drafts:{press:{history,chips:[],proposal:pic}}}),false)
  assert.equal(validStudio({...c,works:[{...issue,pages:[null,null,null]}]}),false)
  assert.equal(validStudio({...c,published:{missing:'0'.repeat(28)}}),false)
  assert.ok(addWork(s,item))
  assert.equal(validStudio({...c,pending:{...c.pending,id:item.id}}),false)
  c.owner='a'.repeat(32)
  c.published[item.id]='b'.repeat(28)
  assert.equal(validStudio(c),true)
})

test('a migrated plaza leaves player furniture in a former lamp’s destination alone',()=>{
  const s=start()
  delete s.studio
  const lamp=s.layout.find(o=>o.uid==='s3')
  const cushion={...placed('cushion','plaza',lamp.x,lamp.z),uid:'myCushion'}
  s.layout.push(cushion)
  Object.assign(lamp,{x:-2.48,z:-4.2})
  const t=resume(s)
  const movedLamp=t.layout.find(o=>o.uid===lamp.uid)
  assert.deepEqual(t.layout.find(o=>o.uid===cushion.uid),cushion)
  assert.ok(Math.hypot(movedLamp.x-cushion.x,movedLamp.z-cushion.z)>movedLamp.r+cushion.r)
  assert.equal(clearDistrict('plaza',fixtures('plaza').concat(t.layout.filter(o=>o.area==='plaza'))),true)
})

test('the bag links to the bookshelf for pending and finished works after a reload',()=>{
  const s=start()
  const bag=()=>{
    const handlers={}
    let body
    inventory({state:resume(s),handlers,show:(_,content)=>{body=content}})
    handlers.bag()
    return body
  }
  const link=/data-cmd="myWorks"/
  assert.doesNotMatch(bag(),link)
  const {parts,title}=sample('draft')
  s.studio.pending={id:'job1',parts,title,proof:'f'.repeat(64)}
  assert.match(bag(),link)
  s.studio.pending=null
  assert.ok(addWork(s,issue))
  assert.match(bag(),link)
})

test('a walk from the fountain to the front yard must cross the bridge',()=>{
  const area='plaza', layout=startLayout().filter(o=>o.area===area)
  const blocks=fixtures(area).concat(layout), spawn=startPoint(area)
  const south=entrance(layout.find(o=>o.id==='home'))
  assert(south.z>bridge.z+bridge.halfLength)
  assert.ok(clearDistrict(area,blocks))
  for(const door of fixtures(area)){
    for(const other of fixtures(area)){
      if(door!==other)assert(Math.hypot(door.x-other.x,door.z-other.z)>5.5)
    }
    assert.ok(pathfind(area,blocks,south,entrance(door),.51))
  }
  for (const target of routes(area,Infinity))assert.ok(pathfind(area,blocks,south,target,.51))
  const path=pathfind(area,blocks,spawn,south,.51)
  let prev=spawn, crossed=false
  for (const next of path){
    assert.ok(clearStep(area,blocks,prev,next))
    for(let i=0;i<=50;i++){
      const x=prev.x+(next.x-prev.x)*i/50, z=prev.z+(next.z-prev.z)*i/50
      if(Math.abs(z-riverZ(x))<.99){assert(Math.abs(x)<bridge.halfWidth);crossed=true}
    }
    prev=next
  }
  assert(crossed)
  assert(!inBounds(area,3,riverZ(3)))
  assert(!clearStep(area,[],{x:4,z:4},{x:4,z:11}))
  for(const sign of [-1,1]){
    const bank={x:sign*1.176,z:5.7683}, deck={x:sign*.726,z:6.2183}
    assert(!clearStep(area,[],bank,deck))
    assert(!clearStep(area,[],deck,bank))
  }
  assert(placementError(area,blocks,placed('rug',area,0,bridge.z),spawn))
  assert(placementError(area,blocks,placed('lamp',area,0,bridge.z-bridge.halfLength),spawn))
})
test('river upgrade moves only default or obstructed lots, retaining work, room, paving and stored items',()=>{
  const s=start()
  delete s.plazaPlan
  assert.ok(addWork(s,issue))
  assert.ok(arrangeWork(s,issue.id,'box'))
  Object.assign(s.home,{name:'花の家',roof:1})
  s.paving.plaza={'3,-1':4}
  const home=s.layout.find(o=>o.id==='home')
  Object.assign(home,{x:3.53,z:7.3,a:-.573*Math.PI/2,scale:.86,r:1.48*.86})
  const garden={...placed('cushion','plaza',-3,1.25),uid:'picnic'}
  const water={...placed('stool','plaza',4,riverZ(4)),uid:'river'}
  s.layout.push(garden,water)
  s.layout=s.layout.filter(o=>o.uid!=='s5')
  s.bag.bench=1
  const t=resume(s)
  assert.deepEqual(t.layout.map(o=>o.uid),s.layout.map(o=>o.uid))
  assert.deepEqual(t.layout.find(o=>o.uid===garden.uid),garden)
  assert.notEqual(t.layout.find(o=>o.uid===water.uid).z,water.z)
  assert(t.layout.find(o=>o.id==='home').z>bridge.z)
  for(const name of ['home','bag','studio','paving'])assert.deepEqual(t[name],s[name])
  assert.deepEqual(resume(t),t)
  assert(clearDistrict('plaza',fixtures('plaza').concat(t.layout.filter(o=>o.area==='plaza'))))
  Object.assign(home,{x:4,z:-5,a:0})
  assert.deepEqual(resume(s).layout.find(o=>o.id==='home'),home)
})
