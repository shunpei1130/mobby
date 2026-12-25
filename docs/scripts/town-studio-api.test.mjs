import test from 'node:test'
import assert from 'node:assert/strict'
import { createStudio } from '../api/town-studio.js'
import { generate, drawing, editIssue, fitDepth } from '../api/_town-art.js'
import { randomUUID } from 'node:crypto'
import { fresh } from '../town/state.js'
import { buyDesign, validVolume } from '../town/maker-model.js'

const layers = [
  'oval #ffcc77 50 50 32 29 0',
  'oval #ffd694 29 19 10 17 -22', 'oval #ffd694 71 19 10 17 22',
  'oval #5a3c25 38 47 3 4 0','oval #5a3c25 62 47 3 4 0',
  'arc #754522 50 56 5 1.8 0','poly #ff9988 28 56 5 3 0 -100 0 0 -100 100 0 0 100'
]
const title='空のこぐま'
const parts=drawing(layers)
const depth=fitDepth(parts,parts.map((p,i)=>i===0?[0,24,0,0,0,0]:[40,3,3,-1,0,0]))
const proposal={title:'風の形',kicker:'モビーと雲の観察',cover:2}
const rows=['空を見上げる','流れる雲','雲の形'].map(heading=>({heading,text:'モビーと雲を眺めよう。'.repeat(7),note:'空の色も見てみよう。'}))
function harness() {
  const data=new Map(),store=new Map(),calls=[]
  const db={
    async get(k){return data.get(k)},
    async set(k,v){data.set(k,v)},
    async exclusive(k,fn){return fn()},
    async count(k){const n=(data.get(k)||0)+1;data.set(k,n);return n},
    async item(id){return store.get(id)},
    async items(){return Array.from(store.values())},
    async save(o){store.set(o.id,o)},
    async unlist(id){store.delete(id)}
  }
  const ai=async op=>{
    calls.push(op)
    if(op==='sketch')return {drawing:{title,parts},reply:'どうかな？',chips:['赤','青']}
    if(op==='volume')return {depth}
    if(op==='review')return {approved:true}
    if(op==='interview')return {proposal:{...proposal}}
    if(op==='issue')return {pages:editIssue(proposal,rows)}
    assert.fail(op)
  }
  const service=createStudio({db,ai,secret:randomUUID()})
  return { ask:(body, who='one')=>service(body,who),calls }
}

test('a sketch stays editable, including arbitrary outlines and off-centre details',()=>{
  const star=drawing(['2 oval #45bbaa 69 20 10 15 22','star #ffbc52 63 8 4 4 -4'],{parts})
  assert.deepEqual(star[0],parts[0])
  assert.equal(star[2][0],'#45BBAA')
  assert.equal(star.length,parts.length+1)
  assert.equal(parts[2][0],'#FFD694')
  assert.deepEqual(drawing(['7 delete'],{parts:star}),star.slice(0,-1))
  assert.throws(()=>drawing(['ignore'],{parts}))
  assert.ok(validVolume(parts,depth))
  assert.ok(depth[1][0]<20)
  assert.ok(depth[3][0]>18&&depth[3][0]<26)
  assert.throws(()=>fitDepth(parts,depth.slice(1)))
})

test('a custom illustration keeps its expression and its prop visible without repainting later edits',()=>{
  const parts=drawing([
    'body oval #FFEEDD 50 58 29 26 0','head oval #FFEEEE 50 44 27 25 0',
    'ear oval #FFEEEE 37 29 11 22 -12','ear oval #FFEEEE 63 29 11 22 12',
    'eye arc #401010 48 44 9 4 15','eye arc #401010 52 44 9 4 -15',
    'mouth arc #622422 50 54 7 4 0','held moon #FFCC61 51 49 19 19 0'
  ])
  const [ear,,body,head,left,right,mouth,moon]=parts
  assert.ok(ear[2]<head[2] && head[2]<body[2])
  assert.ok(left[1]+left[3]<right[1]-right[3])
  assert.ok(moon[2]-moon[4]>mouth[2]+mouth[4])
  const updated=drawing(['star #FFCC22 33 10 5 5 14'],{parts})
  assert.deepEqual(updated.slice(0,-1),parts)
})

test('the two editions share finished designs only after review, never ownership or prompts',async()=>{
  const {ask,calls}=harness(),owner=randomUUID(), stranger=randomUUID()
  const {drawing}=await ask({op:'sketch',message:'手のひらにのる子ぐま'})
  assert.deepEqual(calls,['sketch'])
  assert.deepEqual(await ask({op:'list'}),{items:[]})
  const change={...drawing,title:'他の題名'}
  await assert.rejects(ask({op:'volume',drawing:change}),{code:'proof'})
  const done=await ask({op:'volume',drawing})
  assert.deepEqual(await ask({op:'volume',drawing}),done)
  assert.deepEqual(calls,['sketch','volume'])
  const work={title,parts,...done}
  assert.deepEqual(await ask({op:'list'}),{items:[]})
  await assert.rejects(ask({op:'publish',owner,work:{...work,title:'差し替え'}}),{code:'proof'})
  const {id}=await ask({op:'publish',owner,work})
  assert.equal((await ask({op:'publish',owner,work})).id,id)
  assert.deepEqual(calls,['sketch','volume','review'])
  const {items}=await ask({op:'list'},'two')
  assert.equal(items.length,1)
  const [item]=items
  assert.deepEqual(Object.keys(item).sort(),['author','depth','id','parts','price','title'])
  assert.notEqual(item.author,owner)
  assert.equal(item.price,24)
  assert.deepEqual(await ask({op:'available',id},'two'),{available:true})
  await assert.rejects(ask({op:'available',id:'invalid'},'two'),{code:'invalid'})
  const a=fresh(), b=fresh()
  for(const town of [a,b]){
    const coins=town.coins
    assert.ok(buyDesign(town,item))
    assert.equal(buyDesign(town,item),false)
    assert.equal(town.coins,coins-24)
  }
  await assert.rejects(ask({op:'remove',id,owner:stranger},'two'),{code:'owner'})
  await ask({op:'remove',id,owner})
  assert.deepEqual(await ask({op:'available',id},'two'),{available:false})
  assert.deepEqual(await ask({op:'list'}),{items:[]})
  assert.equal(b.studio.works.length,1)
  await ask({op:'publish',owner,work})
  await ask({op:'report',id},'two')
  assert.deepEqual(await ask({op:'list'}),{items:[]})
  await assert.rejects(ask({op:'publish',owner,work}),{code:'review'})
})

test('print needs an offered issue and a private chat is rejected before sending',async()=>{
  const {ask,calls}=harness()
  await assert.rejects(ask({op:'interview',message:'name@example.invalid'}),{code:'personal'})
  await assert.rejects(ask({op:'issue',proposal}),{code:'proof'})
  assert.equal(calls.length,0)
  const offer=await ask({op:'interview',message:'雲の動く速さ'})
  assert.deepEqual(calls,['interview'])
  const {pages}=await ask({op:'issue',proposal:offer.proposal})
  const chars=pages.map(p=>p.text).join('').length
  assert.ok(chars>=250&&chars<=350)
  assert.equal(pages.length,3)
  assert.throws(()=>editIssue(proposal,[]))
  assert.throws(()=>editIssue(proposal,rows.map(row=>({...row,text:'あ'}))))
  assert.deepEqual((await ask({op:'list'})).items,[])
})

test('the generator requests complete layers and profiles and proposes by the second reply',async t=>{
  const before=process.env.AI_GATEWAY_API_KEY
  process.env.AI_GATEWAY_API_KEY='mock'
  t.after(()=>{if(before==null)delete process.env.AI_GATEWAY_API_KEY;else process.env.AI_GATEWAY_API_KEY=before})
  const outputs=[
    {layers,title,reply:'空色かな？',chips:['青','赤']},
    Object.fromEntries(depth.map((v,i)=>['n'+i,v])),
    {...proposal,reply:'どの雲が好き？',chips:['白い雲','夕焼け雲']},
    {...proposal,reply:'どんな表紙にしよう？',chips:['空','海']},
    {pages:rows}
  ]
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    assert.equal(url,'https://ai-gateway.vercel.sh/v1/chat/completions')
    const {response_format:format}=JSON.parse(opts.body)
    assert.equal(format.json_schema.strict,true)
    if(format.json_schema.name==='studio_volume')assert.equal(format.json_schema.schema.required.length,parts.length)
    return Response.json({choices:[{message:{content:JSON.stringify(outputs.shift())}}]})
  })
  const a=await generate('sketch',{message:'空のこぐま',history:[]})
  assert.deepEqual(a.drawing.parts,parts)
  const v=await generate('volume',a.drawing)
  assert.ok(validVolume(parts,v.depth))
  const first=await generate('interview',{message:'雲が好き',history:[]})
  assert.equal(first.proposal,undefined)
  const next=await generate('interview',{message:'淡い雲',history:[{role:'me',text:'雲が好き'}]})
  assert.equal(next.proposal.title,proposal.title)
  const issue=await generate('issue',{proposal:next.proposal,history:[]})
  assert.equal(issue.pages.length,3)
  assert.equal(outputs.length,0)
})
