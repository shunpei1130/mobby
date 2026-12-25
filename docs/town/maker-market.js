import { card, sheet, request, stage, busy, change, pages, failText, figureHead, tag } from './maker-ui.js'
import { workById, buyDesign, validCharm, opens, RECORD_LIMIT } from './maker-model.js'
import { foundingShelf } from './maker-shelf.js'
import { actions, button, html, primary, small, icon, blank, text, note, wrap, splitAt } from './ui.js'
import { uid } from './state.js'

const publicItem=v=>v&&/^[0-9a-f]{28}$/.test(v.id)&&/^[0-9a-f]{28}$/.test(v.author)&&validCharm(v)&&v.price===24
export function makerMarket(ctx) {
  const {state:s,handlers:h,message}=ctx
  let tab='original',index=0,stock=null,selected,doing='',current='',error=''
  const allowed=()=>opens(s,'atelier')
  const already=id=>workById(s,'shop_'+id)
  const mine=id=>Object.values(s.studio.published).includes(id)
  const available=o=>o.original||(!s.studio.blocked.includes(o.author)&&!s.studio.hidden.includes(o.id)&&!mine(o.id))
  const items=()=>tab==='original'?foundingShelf:(stock||[]).filter(available)
  const leave=()=>{current=''}
  const show=()=>{
    if(!allowed())return
    const city=tab==='town',data=items()
    const n=Math.ceil(data.length/9)
    index=Math.min(index,Math.max(0,n-1))
    const pieces=data.slice(index*9,index*9+9)
    const shelf=pieces.map((o,i)=>card('inspectCharm:'+o.id,o,i,already(o.id)?'購入済み':o.price+' コイン',already(o.id)?'is-active':''))
    const empty=error||'みんなの棚はまだ空っぽ。工房で自分の作品を作ってみよう。'
    const bar=wrap('m-tabs',button('makerMarket:original','お店の36点',city?'':'on'),
      button('makerMarket:town','みんなの棚',city?'on':''))
    sheet(ctx,'市場棚',wrap('m-shelf-head',bar,'<b>'+icon('coin')+s.coins+'</b>')+
      (city&&doing==='load'?busy('みんなの棚を見に行くよ'):
        shelf.length?wrap('m-grid',shelf)+pages('makerMarket:'+tab+':',index,n):blank(empty))+
      actions(city?small('reloadShelf','棚を更新','shop'):'',small('myWorks:charm','自分の作品','bag'))+
      (city?note('ほかの街から届いた作品だよ。買うと自分の街に同じものが届くよ。'):
        note('モビーたちが作ったお店の見本だよ。タップすると、ぐるっと回して見られるよ。')),
      '',{pieces,clean:leave})
    current='market'
  }
  const load=async()=>{
    if(doing||!allowed())return
    doing='load';error=''
    show()
    try {
      const data=await request({op:'list'})
      if(!Array.isArray(data.items))throw Error('items')
      stock=data.items.filter(publicItem).map(o=>({...o,original:false}))
    }catch(e){stock=[];error=failText(e)}
    finally {doing='';if(current==='market')show()}
  }
  h.makerMarket=arg=>{
    if(!allowed())return
    const [which,page]=splitAt(arg||'original')
    tab=which==='town'?'town':'original'
    index=Math.max(0,Math.floor(Number(page)||0))
    if(tab==='town'&&!stock&&!doing)return load()
    show()
  }
  h.reloadShelf=load
  h.returnShelf=show
  h.inspectCharm=id=>{
    const v=items().find(o=>o.id===id)
    if(!allowed()||!v)return
    selected=v
    const bought=already(id)
    sheet(ctx,'市場棚',stage(v)+'<strong class="m-work-name">'+html(v.title)+'</strong>'+
      wrap('m-center',tag(v.original?'モビーのお店':'ほかの街の作品'))+
      actions(bought?primary('work:'+bought.id,'もちものを開く','bag'):
        primary('confirmCoin:'+id,v.price+' コインで買う','coin',s.coins<v.price),
        button('returnShelf','棚に戻る'))+
      (bought?note('もう持っているよ。'):note('手持ち '+s.coins+' コイン'+(s.coins<v.price?'。お散歩して集めよう。':'')))+
      (v.original?'':actions(small('blockMaker','この作者を非表示'),small('reportMaker','通報する'))),
      'returnShelf',{model:v,clean:leave})
    current='inspect'
  }
  h.confirmCoin=id=>{
    const v=selected
    if(!v||v.id!==id||already(id)||!available(v)||!allowed()||s.coins<v.price)return
    sheet(ctx,'買ってもいい？',wrap('m-center m-receipt',
      '<b>'+html(v.title)+'</b>','<span>'+s.coins+' → '+(s.coins-v.price)+' コイン</span>',
      note('自分の街のもちものに1つ届くよ。'))+
      actions(primary('buyCharm:'+v.id,v.price+' コインで決定','coin'),button('inspectCharm:'+v.id,'やめる')),
      'inspectCharm:'+v.id,{clean:leave})
    current='confirm'
  }
  h.buyCharm=async id=>{
    if(doing||current!=='confirm'||selected?.id!==id||!available(selected))return
    const item=selected
    doing='purchase'
    try {
      // A cached public shelf may outlive the maker's consent to list a piece.
      if(!item.original){
        sheet(ctx,'市場棚',busy('まだ棚にあるか確認しているよ')+note('確認中に閉じると購入をやめます。'),'',{clean:leave})
        current='buy:'+id
        const check=await request({op:'available',id})
        if(current!=='buy:'+id||selected!==item)return
        if(check.available!==true){
          if(check.available!==false)throw Error('check')
          stock=stock?.filter(v=>v.id!==id)
          show()
          message('棚から下がったよ。コインは使っていないよ。')
          return
        }
      }
      if(s.studio.works.length+Number(!!s.studio.pending)>=RECORD_LIMIT)throw Object.assign(Error('full'),{reason:'full'})
      if(!await change(ctx,n=>buyDesign(n,item))){if(current==='buy:'+id)show();return}
      ctx.sound.reward()
      if(current==='confirm'||current==='buy:'+id)h.work('shop_'+id)
      message('もちものに届いたよ！')
    }catch(e){
      if(current==='buy:'+id)h.inspectCharm(id)
      message(failText(e))
    }finally{doing=''}
  }
  h.listWork=id=>{
    const v=workById(s,id)
    if(!allowed()||!v?.seal||v.kind!=='charm'||v.source==='market')return
    const pub=s.studio.published[id]
    sheet(ctx,pub?'出品を取り下げる？':'みんなの棚に出す？',
      figureHead(9,v.title,pub?'新しく買える人はいなくなるよ。':'ほかの街で24コインで買えるよ。')+
      (pub?text('あなたの手元と、これまでに購入した人の作品は残るよ。'):
        text('作品の名前と立体データをVercel経由でOpenAIに送って審査します。審査を通ると、作品と匿名の作者番号が公開されます。会話や街の情報は載りません。')+
        note('作品は手元に残り、何人でも1人1個ずつ買えます。作者にコインやお金は届きません。同じ端末で出品を取り下げられます。'))+
      actions(primary('commitListing:'+id,pub?'取り下げる':'同意して審査・公開','shop'),button('work:'+id,'やめる')),
      'work:'+id,{clean:leave})
    current='offer:'+id
  }
  h.commitListing=async id=>{
    const work=workById(s,id)
    if(!allowed()||doing||current!=='offer:'+id||!work?.seal||work.source==='market')return
    doing='publish'
    try{
      if(!s.studio.owner)await change(ctx,n=>{n.studio.owner=uid()})
      const {owner,published}=s.studio
      const pub=published[id]
      sheet(ctx,'市場棚',busy(pub?'棚から下ろしているよ':'みんなの棚に並べられるか確認中')+note('閉じても手続きは続くよ。'),'',{clean:leave})
      current='posting'
      const {title,parts,depth,seal}=work
      const result=await request(pub?{op:'remove',owner,id:pub}:{op:'publish',owner,work:{title,parts,depth,seal}})
      if(pub?!result.removed:!/^[a-f0-9]{28}$/.test(result.id))throw Error('result')
      await change(ctx,n=>{
        if(pub)delete n.studio.published[id]
        else n.studio.published[id]=result.id
      })
      stock=null
      if(current==='posting')h.work(id)
      message(pub?'棚から下ろしたよ':'みんなの棚に並んだよ！')
    }catch(e){
      if(current==='posting')h.work(id)
      message(failText(e))
    }finally{doing=''}
  }
  const moderation=report=>{
    if(!selected||selected.original)return
    sheet(ctx,report?'この作品を通報する？':'この作者を非表示にする？',
      text(report?'作品番号を送信して、確認のために棚から下ろすよ。不適切な作品のときだけ使ってね。':
        'この作者の作品を、これから自分の市場棚には表示しないよ。')+
      actions(primary('hideListing:'+(report?'report':'block'),report?'通報して隠す':'非表示にする'),
        button('inspectCharm:'+selected.id,'やめる')),'inspectCharm:'+selected.id,{clean:leave})
    current=report?'report':'block'
  }
  h.blockMaker=()=>moderation(false)
  h.reportMaker=()=>moderation(true)
  h.hideListing=async mode=>{
    if(doing||!selected||selected.original||current!==mode||!['report','block'].includes(mode))return
    doing='hide'
    const {id,author}=selected
    try {
      if(mode==='report')await request({op:'report',id})
      await change(ctx,n=>{
        const field=mode==='report'?'hidden':'blocked'
        const value=mode==='report'?id:author
        if(!n.studio[field].includes(value))n.studio[field].push(value)
      })
      if(current===mode)show()
      message(mode==='report'?'通報を受け付けたよ':'この作者の作品を非表示にしたよ')
    }catch(e){message(failText(e))}
    finally{doing=''}
  }
}
