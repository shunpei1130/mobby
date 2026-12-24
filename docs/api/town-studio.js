import { createHmac, timingSafeEqual } from 'node:crypto'
import { validDrawing, validCharm } from '../town/maker-model.js'
import { conversation, generate, problem } from './_town-art.js'

// Keep the preview shelf, production shelf and all pre-existing stores disjoint.
// No town, coin balance, freeform prompt, email or raw IP is written to this namespace.
const DAY=86400
const prefix='mobby:studio:v1:'+(process.env.VERCEL_ENV==='production'?'live':'trial')+':'
const device=/^[a-f0-9-]{32,36}$/i
const listing=/^[a-f0-9]{28}$/
const trim=(v,n)=>typeof v==='string'?v.trim().slice(0,n):''
function check(ok) { if(!ok)throw problem('invalid') }
function same(a,b) {
  return typeof a==='string'&&typeof b==='string'&&a.length===b.length&&
    /^[a-f0-9]+$/.test(a)&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
}
const slim=v=>({title:v.title,parts:v.parts,depth:v.depth})
function sketch(v) {
  check(v && typeof v.title==='string' && v.title.trim() && v.title.length<=38 && validDrawing(v.parts))
  return {title:v.title,parts:v.parts}
}
async function store(...cmd) {
  const url=process.env.TOWN_STUDIO_REDIS_REST_URL||process.env.MATSURU_REDIS_REST_URL
  const token=process.env.TOWN_STUDIO_REDIS_REST_TOKEN||process.env.MATSURU_REDIS_REST_TOKEN
  if(!url?.startsWith('https://')||!token)throw problem('storage',503)
  const res=await fetch(url,{method:'POST',signal:AbortSignal.timeout(5000),redirect:'error',
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(cmd)})
  if(!res.ok)throw problem('storage',503)
  const data=await res.json()
  if(data.error||!('result' in data))throw problem('storage',503)
  return data.result
}
async function quota(db,bucket,n,seconds) {
  const key=prefix+'quota:'+bucket+':'+Math.floor(Date.now()/(seconds*1000))
  const count=await db('INCR',key)
  if(count===1)await db('EXPIRE',key,seconds+90)
  if(!Number.isInteger(count)||count>n)throw problem('limit',429)
}
export function createStudio({db=store,ai=generate,secret,apiKey}={}) {
  const key=apiKey||process.env.GEMINI_API_KEY
  const signing=secret||process.env.TOWN_STUDIO_SIGNING_KEY||key
  if(!key||!signing)throw problem('unavailable',503)
  const mac=(use,value)=>createHmac('sha256',signing).update(prefix+use+'\n'+JSON.stringify(value)).digest('hex')
  const authorOf=owner=>{
    check(typeof owner==='string' && device.test(owner))
    return mac('author',owner).slice(0,28)
  }
  const index=prefix+'shelf'
  const itemKey=id=>prefix+'work:'+id
  const cost=async ip=>{
    await quota(db,'caller:'+ip,65,DAY)
    await quota(db,'all',440,DAY)
  }
  return async (body,addr) => {
    const {op}=body
    check(['sketch','volume','interview','issue','list','publish','remove','report'].includes(op))
    const ip=mac('quota',addr).slice(0,24)
    await quota(db,'minute:'+ip,35,60)
    if(op==='list') {
      const ids=await db('ZREVRANGE',index,0,47)
      if(!ids?.length)return {items:[]}
      const list=await db('MGET',...ids.filter(id=>listing.test(id)).map(itemKey))
      return {items:list.filter(Boolean).map(x=>JSON.parse(x)).filter(validCharm)}
    }
    if(op==='remove'||op==='report') {
      check(typeof body.id==='string' && listing.test(body.id))
      const k=itemKey(body.id)
      const item=JSON.parse(await db('GET',k))
      if(!item)return {removed:true}
      if(op==='remove') {
        if(!same(item.author,authorOf(body.owner)))throw problem('owner',403)
      } else {
        // Immediately take the work off the public shelf, retain for review only.
        await quota(db,'reports:'+ip,8,DAY)
        await db('SET',prefix+'review:'+body.id,JSON.stringify(item),'EX',30*DAY)
      }
      await db('DEL',k)
      await db('ZREM',index,body.id)
      return {removed:true}
    }
    if(op==='publish') {
      const work=body.work
      check(work && validCharm(work))
      const design=slim(work)
      if(!same(work.seal,mac('finished',design)))throw problem('proof',403)
      const author=authorOf(body.owner)
      const id=mac('listing',design).slice(0,28)
      if(await db('GET',prefix+'review:'+id))throw problem('review',422)
      const existing=JSON.parse(await db('GET',itemKey(id)))
      if(existing){
        if(!same(existing.author,author))throw problem('owner',403)
        return {id,author}
      }
      await cost(ip)
      const verdict=await ai('review',design,key)
      if(!verdict.approved||/[<>{}@#\\/:]|\d{5}/.test(design.title))throw problem('review',422)
      const item={...design,id,author,price:24}
      const saved=await db('SET',itemKey(id),JSON.stringify(item),'EX',90*DAY,'NX')
      if(!saved)throw problem('busy',409)
      await db('ZADD',index,Date.now(),id)
      await db('ZREMRANGEBYRANK',index,0,-501)
      await db('EXPIRE',index,91*DAY)
      return {id,author}
    }
    if(op==='volume'){
      const pic=sketch(body.drawing)
      if(!same(body.drawing.proof,mac('draft',pic)))throw problem('proof',403)
      const k=prefix+'volume:'+mac('cache',pic)
      const prior=await db('GET',k)
      if(prior)return JSON.parse(prior)
      await cost(ip)
      if(!await db('SET',k+':busy','1','EX',55,'NX'))throw problem('processing',409)
      try {
        const {depth}=await ai(op,pic,key)
        check(validCharm({...pic,depth}))
        const result={depth,seal:mac('finished',{...pic,depth})}
        await db('SET',k,JSON.stringify(result),'EX',DAY)
        return result
      }finally{await db('DEL',k+':busy').catch(()=>{})}
    }
    const input=conversation(body)
    if(op==='issue') {
      const v=body.proposal
      check(v&&typeof v.title==='string'&&typeof v.kicker==='string'&&Number.isInteger(v.cover))
      const proposal={title:v.title,kicker:v.kicker,cover:v.cover}
      if(!same(v.proof,mac('proposal',proposal)))throw problem('proof',403)
      input.proposal=proposal
    }else {
      check(input.message)
      if(op==='sketch'&&body.drawing) {
        input.drawing=sketch(body.drawing)
        if(!same(body.drawing.proof,mac('draft',input.drawing)))throw problem('proof',403)
      }
    }
    await cost(ip)
    const result=await ai(op,input,key)
    if(result.drawing)result.drawing.proof=mac('draft',result.drawing)
    if(result.proposal)result.proposal.proof=mac('proposal',result.proposal)
    return result
  }
}

export default async function studio(req,res) {
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('Vary','Origin')
  const origin=req.headers.origin
  const allowed=origin==='capacitor://localhost'||origin==='https://'+req.headers.host||
    (process.env.NODE_ENV!=='production'&&/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))
  if(!allowed)return res.status(403).json({error:'origin'})
  res.setHeader('Access-Control-Allow-Origin',origin)
  res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers','Content-Type')
  if(req.method==='OPTIONS')return res.status(204).end()
  if(req.method!=='POST')return res.status(405).json({error:'method'})
  if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return res.status(415).json({error:'type'})
  try {
    if(Number(req.headers['content-length'])>32768)throw problem('size',413)
    const body=typeof req.body==='string'?JSON.parse(req.body):req.body
    if(!body||typeof body!=='object'||Array.isArray(body))throw problem('invalid')
    if(Buffer.byteLength(JSON.stringify(body))>32768)throw problem('size',413)
    const addr=trim(req.headers['x-vercel-forwarded-for']||req.headers['x-real-ip']||req.socket?.remoteAddress,128).split(',')[0]
    const result=await createStudio()(body,addr)
    return res.status(200).json(result)
  }catch(err) {
    // Do not print the chat, keys, upstream diagnostics or player identifiers.
    if(err instanceof SyntaxError)return res.status(400).json({error:'invalid'})
    const known=Number.isInteger(err?.status)&&err.status>=400&&err.status<=599&&typeof err.code==='string'
    return res.status(known?err.status:503).json({error:known?err.code:'unavailable'})
  }
}
