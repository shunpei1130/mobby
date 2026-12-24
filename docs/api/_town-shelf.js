import { getCache } from '@vercel/functions'
import { put, del, list } from '@vercel/blob'
import { validCharm } from '../town/maker-model.js'
import { problem } from './_town-art.js'
const folder='town-studio/'+(process.env.VERCEL_ENV==='production'?'live':'preview')+'/v1/'
const locks=new Map()
// Short lived, per-region cache. The durable copy of a work stays on the device.
// Only curated designs the player has explicitly listed are ever written to Blob.
export function studioStore() {
  const cache=getCache({namespace:folder})
  const get=k=>cache.get(k)
  const set=(k,v,ttl)=>cache.set(k,v,{ttl,name:''})
  const remove=k=>cache.delete(k)
  async function exclusive(k,task){
    const before=locks.get(k)||Promise.resolve()
    const current=before.catch(()=>{}).then(task)
    locks.set(k,current)
    try { return await current } finally { if(locks.get(k)===current)locks.delete(k) }
  }
  const publicKey=id=>folder+'works/'+id+'.json'
  async function lookup(id) {
    const {blobs}=await list({prefix:publicKey(id),limit:1})
    return blobs.find(b=>b.pathname===publicKey(id))
  }
  async function load(blob) {
    if(!blob||blob.size>32768||!/^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i.test(blob.url))return null
    const res=await fetch(blob.url,{redirect:'error',signal:AbortSignal.timeout(4800)})
    if(!res.ok)return null
    const v=await res.json()
    return validCharm(v)&&publicKey(v.id)===blob.pathname&&/^[0-9a-f]{28}$/.test(v.author)&&v.price===24?v:null
  }
  return {
    get,set,remove,exclusive,
    async count(k,ttl) {
      return exclusive(k,async()=>{
        const n=Number(await get(k)||0)+1
        await set(k,n,ttl)
        return n
      })
    },
    async items() {
      const latest=await list({prefix:folder+'works/',limit:500})
      const visible=latest.blobs.sort((a,b)=>new Date(b.uploadedAt)-new Date(a.uploadedAt)).slice(0,48)
      const out=[]
      for(let i=0;i<visible.length;i+=8){
        const batch=await Promise.all(visible.slice(i,i+8).map(async b=>{
          try { return await load(b) } catch { return null }
        }))
        out.push(...batch.filter(Boolean))
      }
      return out
    },
    async item(id) { return load(await lookup(id)) },
    async save(item) {
      await put(publicKey(item.id),JSON.stringify(item),{access:'public',addRandomSuffix:false,
        contentType:'application/json',cacheControlMaxAge:60})
    },
    async unlist(id) {
      const blob=await lookup(id)
      if(blob)await del(blob.url)
    }
  }
}
