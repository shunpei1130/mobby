// Run in an isolated mobile browser. No paid calls, live listings or user saves.
import { mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { foundingShelf } from '../town/maker-shelf.js'
import { townServer } from './town-serve.mjs'

const engine=process.env.ENGINE||'chromium'
const pw=process.env.PW_MODULE?await import(pathToFileURL(process.env.PW_MODULE)):await import('playwright')
const first=process.argv.includes('--book')?'press':'atelier'
const small=process.argv.includes('--small')
const width=small?320:390,height=small?568:844
const dir='dist/studios-'+[engine,first,width].join('-')
await mkdir(dir,{recursive:true})
const density=1
const secretForTest='0'.repeat(64)
const design=i=>({title:foundingShelf[i].title,parts:foundingShelf[i].parts,proof:secretForTest})
const sketch={drawing:design(0),reply:'ここに星をつける？',chips:['星をひとつ']}
const revised={drawing:design(1),reply:'この色はどう？',chips:['空色にする']}
const finish={...design(1),depth:foundingShelf[1].depth,seal:secretForTest}
const proposal={title:'夜の水族館',kicker:'クラゲの色のひみつ',cover:5,proof:secretForTest}
const issue={pages:['ふわり','きらり','おやすみ'].map(heading=>({heading,text:'モビーと一緒に水族館の水槽をのぞきます。'.repeat(5)}))}
const peer={id:'b'.repeat(28),author:'c'.repeat(28),title:'友だちの星',parts:finish.parts,depth:finish.depth,price:24}
const expired={...peer,id:'e'.repeat(28),title:'もう棚にない品'}
const site=townServer()
await new Promise(r=>site.listen(0,'127.0.0.1',r))
const url='http://127.0.0.1:'+site.address().port
let browser,page
const errors=[],ops=[]
try{
  browser=await pw[engine].launch(engine==='chromium'?{channel:process.env.CHROME_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']}:{} )
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:density,hasTouch:true,isMobile:true,locale:'ja-JP',timezoneId:'Asia/Tokyo',serviceWorkers:'block'})
  const waitnet=async r=>{
    const req=r.request(), path=new URL(req.url())
    if(path.pathname==='/api/town-studio'){
      const headers={'access-control-allow-origin':url,'access-control-allow-headers':'Content-Type','access-control-allow-methods':'POST,OPTIONS'}
      if(req.method()==='OPTIONS')return r.fulfill({status:204,headers})
      const data=req.postDataJSON()
      assert.deepEqual(Object.keys(data).filter(k=>['state','coins','layout','home','email','bag'].includes(k)),[])
      ops.push(data.op)
      let result
      if(data.op==='sketch')result=data.drawing?revised:sketch
      if(data.op==='volume'){
        assert.deepEqual(data.drawing.parts,finish.parts)
        if(ops.filter(a=>a==='volume').length===1) return r.fulfill({status:503,headers,json:{error:'busy'}})
        await new Promise(r=>setTimeout(r,1600))
        result={depth:finish.depth,seal:finish.seal}
      }
      if(data.op==='interview')result=data.history.length?{proposal,reply:'ふわふわ泳ぐクラゲの特集を考えたよ。こんな雑誌はどう？',chips:['もっと知りたい','違う話題も']}:
        {reply:'夜の水族館の、どんなところが好き？',chips:['生き物との出会い','魚たちの光']}
      if(data.op==='issue')result={pages:issue.pages}
      if(data.op==='list')result={items:[peer,expired]}
      if(data.op==='available')result={available:data.id===peer.id}
      if(data.op==='publish')result={id:'aabbcc09876543211234567890ab'}
      if(['remove','report'].includes(data.op))result={removed:true}
      if(!result)throw Error(data.op)
      return r.fulfill({json:result,headers})
    }
    if(path.origin===url||path.protocol==='blob:')return r.continue()
    return r.abort()
  }
  await context.route('**/*',waitnet)
  page=await context.newPage()
  page.setDefaultTimeout(16000)
  page.on('pageerror',e=>{errors.push(e.message);console.log('ERR',e.stack.slice(0,360))})
  // One 503 and a disconnection are intentional. Page errors still fail the test.
  await page.clock.setFixedTime(new Date('2026-12-22T14:20:00+09:00'))
  const ready=()=>page.waitForFunction(()=>window.townTest?.ready,null,{timeout:30000})
  const run=cmd=>page.evaluate(s=>window.townTest.route(s),cmd)
  const tap=async cmd=>{const el=page.locator('[data-cmd="'+cmd+'"]:visible').first();await el.click();await page.waitForTimeout(330)}
  const read=()=>page.evaluate(()=>window.townTest.state)
  const close=()=>page.evaluate(()=>window.townTest.close())
  const settle=()=>page.evaluate(()=>window.townTest.whenSaved())
  const shot=async label=>{
    await page.waitForTimeout(465)
    const trouble=await page.evaluate(()=>{
      const b=document.querySelector('#body')
      const boxes=Array.from(document.querySelectorAll('#sheet[open] .m-page, #sheet[open] .m-card, #sheet[open] .m-door, #maker-bar:not([hidden])'))
      return boxes.filter(x=>x.scrollWidth>x.clientWidth+3).map(x=>[x.className,x.scrollWidth,x.clientWidth]).concat(b.scrollWidth>b.clientWidth+4?['body']:[])
    })
    if(trouble.length)errors.push([label,trouble])
    await page.screenshot({path:dir+'/'+label+'.png'})
  }
  const reboot=async()=>{await settle();await page.reload();await ready();await page.waitForTimeout(420)}
  const input=async msg=>{await page.locator('#studio-input').fill(msg);const before=ops.length;await tap('sayMaker')
    if(await page.locator('[data-cmd=agreeMaker]').isVisible()){
      assert.equal(ops.length,before)
      await shot('consent-'+ops.length)
      await tap('makerChat:'+(await page.evaluate(()=>window.demo.area)))
      assert.equal(ops.length,before)
      assert.equal(await page.locator('#studio-input').inputValue(),msg)
      await tap('sayMaker')
      await tap('agreeMaker')
    }
    await page.locator('#studio-input').waitFor()}
  const points=async n=>page.evaluate(async n=>{const t=window.townTest;t.state.points=n;t.state.tips.skipIntro=true;t.state.noticed.dismissed=true;t.rebuild('plaza');await t.save();t.close()},n)
  await page.goto(url+'/?qa=1')
  await ready()
  await shot('01-plaza')
  assert.equal(ops.length,0)
  await run('makerDoor:'+first)
  await shot('02-door-lock')
  assert.equal((await read()).studio.first,'')
  await close()
  await points(7)
  await tap('menu')
  await tap('makerDoors')
  await shot('03-two-doors')
  await tap('makerDoor:'+first)
  await tap('makerChoose:'+first)
  assert.equal((await read()).studio.first,first)
  await reboot()
  const second=first==='atelier'?'press':'atelier'
  await run('go:'+second)
  assert.equal(await page.evaluate(()=>window.demo.area),'plaza')
  await close()
  const playHouse=async key=>{
    await run('makerDoor:'+key)
    await page.waitForFunction(v=>window.demo.area===v,key)
    await page.waitForTimeout(420)
    await shot('04-'+key)
    if(key==='atelier'){
      await tap('counter:draw')
      await shot('05-chat')
      await input('三日月を抱いて眠っている白いうさぎ。耳は桜色にして。')
      await shot('06-draw')
      assert(!ops.includes('volume'))
      await input('耳の先に小さな金色の星をひとつ飾って。')
      await shot('07-revise')
      assert(!ops.includes('volume'))
      await tap('makeVolume')
      await page.locator('[data-cmd="retryJob"]').waitFor()
      assert.deepEqual((await read()).studio.pending.parts,revised.drawing.parts)
      await shot('08-pending')
      await tap('retryJob')
      await shot('08-job')
      await close()
      await page.waitForFunction(()=>window.townTest.state.studio.works.some(v=>v.kind==='charm'))
      assert.equal(ops.filter(a=>a==='volume').length,2)
      const id=(await read()).studio.works.find(v=>v.kind==='charm').id
      assert((await read()).letters.some(v=>v.work===id))
      await run('work:'+id)
      await shot('09-charm')
      await tap('setWork:carry:'+id)
      await close()
      await shot('10-carry')
      console.log('PASS drawing, revision, consent, background finishing, letter, carry')
    }else{
      await tap('counter:editBook')
      await shot('11-edit')
      await input('夜の水族館')
      assert.equal(await page.locator('[data-cmd=getIssue]').count(),0)
      await input('クラゲの色が変わるのはなぜかな？')
      await shot('12-offer')
      assert(!ops.includes('issue'))
      await tap('getIssue')
      await page.locator('[data-cmd="readIssue:0"]').waitFor()
      await shot('13-cover')
      for(let i=0;i<3;i++){await tap('readIssue:'+i);await shot('14-book-'+i)}
      await close()
      console.log('PASS interview, proposal, issue, all pages')
    }
    await tap('makerExit')
    await settle()
  }
  await playHouse(first)
  await reboot()
  assert.equal((await read()).studio.works.length,1)
  await points(13)
  await playHouse(second)
  await run('makerDoor:atelier')
  await tap('counter:shelf')
  await shot('15-market')
  for(let i=1;i<4;i++) {await tap('makerMarket:original:'+i);await shot('15-market-'+i)}
  await run('makerMarket:original')
  await tap('inspectCharm:original_0')
  await shot('16-seed')
  await tap('confirmCoin:original_0')
  const money=(await read()).coins
  await tap('buyCharm:original_0')
  await run('buyCharm:original_0')
  assert.equal((await read()).coins,money-foundingShelf[0].price)
  await close()
  await tap('counter:shelf')
  await tap('makerMarket:town')
  const beforePeer=(await read()).coins
  await tap('inspectCharm:'+expired.id)
  await tap('confirmCoin:'+expired.id)
  await tap('buyCharm:'+expired.id)
  assert.equal((await read()).coins,beforePeer)
  assert.equal((await read()).studio.works.some(v=>v.id==='shop_'+expired.id),false)
  await tap('inspectCharm:'+peer.id)
  await tap('confirmCoin:'+peer.id)
  await tap('buyCharm:'+peer.id)
  await page.waitForFunction(n=>window.townTest.state.coins===n,beforePeer-24)
  const works=(await read()).studio.works
  const own=works.find(v=>v.source==='atelier').id,book=works.find(v=>v.kind==='book').id
  await run('work:'+own)
  await tap('listWork:'+own)
  await tap('commitListing:'+own)
  await page.waitForFunction(()=>Object.keys(window.townTest.state.studio.published).length===1)
  await tap('listWork:'+own);await tap('commitListing:'+own)
  assert.equal(Object.keys((await read()).studio.published).length,0)
  await tap('setWork:box:'+own)
  await run('work:'+book);await tap('setWork:box:'+book)
  await run('work:shop_original_0')
  assert.equal(await page.locator('[data-cmd="setWork:box:shop_original_0"]').count(),0)
  await tap('setWork:stand:shop_original_0')
  console.log('PASS marketplace, coins, double tap, moderation path, card rules, placement')
  await run('go:room')
  await shot('17-home')
  await run('realBox')
  await shot('18-box')
  assert.equal((await read()).studio.boxed.length,2)
  await tap('openWork:'+book)
  await tap('readIssue:0')
  await close()
  await reboot()
  const saved=(await read()).studio
  assert.deepEqual([saved.works.length,saved.boxed.length,saved.carried,saved.display[0]],[4,2,own,'shop_original_0'])
  const requests=ops.length
  await run('go:room')
  await shot('19-reload')
  await context.setOffline(true)
  await tap('menu')
  await tap('bag')
  await tap('myWorks')
  await tap('openWork:'+book)
  await tap('readIssue:0')
  await shot('20-bag-reader')
  await close()
  console.log('PASS offline menu, inventory, bookshelf and magazine after restart')
  await run('realBox');await tap('openWork:'+own)
  await tap('setWork:box:'+own)
  await close()
  await run('work:'+book);await tap('readIssue:0')
  assert.equal((await read()).studio.boxed.length,1)
  assert.equal(ops.length,requests)
  assert.equal((await read()).studio.carried,own)
  assert.deepEqual(errors,[])
  assert.equal(ops.filter(v=>v==='available').length,2)
  console.log('PASS',dir,'reopen offline, remove card without losing work',ops)
}catch(e){
 if(page){console.log((await page.locator('body').innerText().catch(()=>'' )).slice(-600));await page.screenshot({path:dir+'/err.png',timeout:5000}).catch(()=>{})}
 throw e
}finally{await browser?.close();site.close()}
