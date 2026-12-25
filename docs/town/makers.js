import { ready } from './steps.js'
import { places, roomCounters } from './map.js'
import { chooseStudio, opens, workById, arrangeWork, DISPLAY_SLOTS, studioArea } from './maker-model.js'
import { makerChat } from './maker-chat.js'
import { makerMarket } from './maker-market.js'
import { change, card, cover, figure, figureHead, pages, sheet, stage, failText, tag } from './maker-ui.js'
import { html, wrap, actions, button, primary, small, note, blank, splitAt, icon } from './ui.js'

const descriptions={
  atelier:'AIと下絵を描いて、手のひらサイズのキーホルダーに。市場棚もあるよ。',
  press:'好きなことを話して、モビーと自分だけの雑誌を作ろう。'
}
export function makers(ctx) {
  const { state:s, handlers:h, world:w, message }=ctx
  const collection=()=>s.studio
  let pageIndex=0,filter='all',back='myWorks',selected=''
  const home=()=>ready(s,13)
  const art=key=>figure(key==='press'?7:6)
  const open=key=>opens(s,key)
  const safe=fn=>async v=>{
    try {await fn(v)} catch(e){message(failText(e))}
  }
  h.makerDoors=()=>{
    const choice=ready(s,7)&&!s.studio.first&&!home()
    const prompt=choice?'どちらの鍵をもらう？':!ready(s,7)?'もう少しで開店するよ':'今日はどっちで遊ぶ？'
    sheet(ctx,'ものづくりの家',
      wrap('m-center','<strong>'+prompt+'</strong>',home()?'':note(ready(s,7)?
        '自分の家ができたら、もう1軒も開くよ。':'街の思い出が7点になると、最初の家を選べるよ。'))+
      wrap('m-doors',['atelier','press'].map(key=>button('makerDoor:'+key,
        art(key)+wrap('m-intro','<b>'+places[key]+'</b>','<span>'+descriptions[key]+'</span>',
          tag(open(key)?'入る':choice?'この家を選ぶ':ready(s,7)?'13点で開店':'7点で選べる')),'m-door '+key)))+
      (s.studio.works.length||s.studio.pending?actions(button('myWorks','作品と本棚','action','bag')):'')+
      (!ready(s,7)?actions(primary('progress','街の思い出を見る','stan')):''),'menu')
  }
  h.makerDoor=key=>{
    if(!studioArea(key))return
    if(open(key))return ctx.go(key)
    const mayChoose=ready(s,7)&&!s.studio.first
    sheet(ctx,places[key],
      wrap('m-center m-welcome',art(key),'<strong>'+descriptions[key]+'</strong>',
        note(mayChoose?'最初の鍵はひとつ。自分の家ができる13点で、両方のお店に入れるよ。':
          ready(s,7)?'自分の家ができる13点で、この扉も開くよ。':'わたを2つ集めてクッションを作ってみて。7点で最初の鍵がもらえるよ。'))+
      actions(mayChoose?primary('makerChoose:'+key,'この家を開ける','home'):primary('progress','街の思い出を見る','stan'),
        button('makerDoors','2軒を見る')),'makerDoors')
  }
  h.makerChoose=safe(async key=>{
    if(await change(ctx,n=>chooseStudio(n,key))) {
      ctx.go(key)
      ctx.sound.reward()
    }
  })
  h.counter=id=>{
    if(!roomCounters[w.area]?.some(k=>k.id===id)||!open(w.area))return
    if(id==='shelf')return h.makerMarket('original')
    if(id==='read')return h.myWorks('book')
    return h.makerChat(w.area)
  }
  const labels=work=>[
    work.id===s.studio.carried?'持ち歩き中':'',s.studio.display.includes(work.id)?'展示中':'',
    s.studio.boxed.includes(work.id)?'BOX':'',s.studio.published[work.id]?'出品中':''
  ].filter(Boolean).join(' ・ ')||(work.kind==='book'?'雑誌':work.source==='market'?'市場棚':'工房')
  const buttons=(key,options)=>wrap('m-tabs',options.map(([k,label])=>
    button(key+':'+k,label,k===filter?'on':'')))
  const list=(mode,idx=0)=>{
    const c=collection(), shelf=mode==='displayWorks',box=mode==='realBox'
    if((box||shelf)&&!home())return
    const all=c.works.filter(v=>box?v.source!=='market'&&(filter!=='boxed'||c.boxed.includes(v.id)):shelf?
      v.kind==='charm':filter==='all'||v.kind===filter)
    const size=9, count=Math.ceil(all.length/size)
    pageIndex=Math.max(0,Math.min(idx,count-1))
    const pieces=all.slice(pageIndex*size,(pageIndex+1)*size)
    const title=box?'現実世界へBOX':shelf?'かざり棚':'作品と本棚'
    const hero=box?figureHead(8,'お気に入りの作品カード', '工房や編集机で作った作品を選んでね。入れても、いつもどおり使えるよ。')+
      wrap('m-waiting','<span>現実世界へ送り出す</span>',tag('アップデート待ち')):
      shelf?figureHead(9,'いま飾っているのは '+c.display.length+' / '+DISPLAY_SLOTS+' 個','好きな作品を選んで、棚に飾ろう。'):''
    const empty=box?filter==='boxed'?'まだカードは入っていないよ。':'工房や編集机で、最初の作品を作ってみよう。':
      filter==='book'?'自分の雑誌を作ると、ここに並ぶよ。':'作品を手に入れると、ここに並ぶよ。'
    const panel=box?buttons('realBox',[['boxed','BOXの中 '+c.boxed.length],['own','カードを選ぶ']]):
      shelf?'':buttons('myWorks',[['all','すべて'],['charm','キーホルダー'],['book','雑誌']])
    const commands=pieces.map((o,i)=>card('openWork:'+o.id,o,i,labels(o),
      (shelf&&c.display.includes(o.id))||(box&&c.boxed.includes(o.id))?'is-active':''))
    back=mode+':'+filter+':'+pageIndex
    const journal=filter==='book' || (!open('atelier')&&open('press'))
    const shortcut=journal?'press':'atelier'
    sheet(ctx,title,hero+panel+
      (c.pending&&!box&&!shelf&&filter!=='book'?actions(button('makerJob','工房の仕上がりを確認','action','craft')):'')+
      (pieces.length?wrap('m-grid',commands)+pages(mode+':'+filter+':',pageIndex,count):blank(empty))+
      actions(box&&filter==='boxed'?primary('realBox:own','作品を入れる','bag'):
        !pieces.length||journal?primary(w.area===shortcut?'makerChat:'+shortcut:'makerDoor:'+shortcut,
          w.area===shortcut?(journal?'雑誌を作る':'下絵を描く'):places[shortcut]+'へ',journal?'book':'craft'):
          button('makerDoors','ものづくりの家へ','action','home')),box||shelf?'myHome':'bag',{pieces})
  }
  for(const mode of ['myWorks','realBox','displayWorks'])h[mode]=arg=>{
    const [key,page]=splitAt(arg||'')
    filter=mode==='displayWorks'?'charm':mode==='realBox'?
      (key==='own'||(!key&&!s.studio.boxed.length)?'own':'boxed'):['charm','book'].includes(key)?key:'all'
    list(mode,Math.max(0,Number(page)||0))
  }
  const boxButton=work=>!home()||work.source==='market'?'':button('setWork:box:'+work.id,
    s.studio.boxed.includes(work.id)?'BOXから出す':'BOXに入れる','action','stan')
  function detail(id) {
    const work=workById(s,id)
    if(!work)return h.myWorks()
    selected=id
    const own=work.source!=='market', c=s.studio
    const title='<strong class="m-work-name">'+html(work.title)+'</strong>'
    const wait=own&&home()&&c.boxed.includes(id)?note('現実世界へBOXにカードを入れたよ。'):''
    if(work.kind==='book'){
      return sheet(ctx,'わたしの雑誌',
        wrap('m-front',cover(work))+actions(primary('readIssue:0','表紙を開く','book'),boxButton(work))+wait,back)
    }
    const hold=c.carried===id,onStand=c.display.includes(id),pub=c.published[id]
    sheet(ctx,'キーホルダー',stage(work)+title+
      wrap('m-center',tag(labels(work)))+
      actions(primary('setWork:carry:'+id,hold?'手から外す':c.carried?'持ち替える':'持ち歩く','walk'),
        home()?button('setWork:stand:'+id,onStand?'棚から外す':'家に飾る','action','home'):'')+
      (own&&home()?actions(boxButton(work)):'')+wait+
      (own&&work.seal?actions(small('listWork:'+id,pub?'出品を取り下げる':'市場棚に出品する','shop')):'')+
      (hold?actions(small('close','街に戻る','next')):''),back,{model:work})
  }
  h.work=id=>{back='myWorks';detail(id)}
  h.openWork=detail
  h.setWork=safe(async arg=>{
    const [how,id]=splitAt(arg)
    if(id!==selected)return
    if(!await change(ctx,n=>arrangeWork(n,id,how))) {
      return message('棚には4個まで飾れるよ。ひとつ外してね。')
    }
    ctx.dress()
    if(w.area==='room')ctx.rebuild()
    detail(id)
    if(how==='box') message(s.studio.boxed.includes(id)?'カードをBOXに入れたよ':'カードをBOXから出したよ')
    if(how==='stand'&&s.studio.display.includes(id)) message('自分の家の棚に飾ったよ')
    if(how==='carry'&&s.studio.carried===id) message('一緒にお散歩しよう！')
  })
  h.readIssue=arg=>{
    const work=workById(s,selected)
    const i=Number(arg)
    if(work?.kind!=='book'||!Number.isInteger(i)||!work.pages[i])return
    const p=work.pages[i],n=work.cover
    const art=i===0?n:i===1?12:[13,15,14,15,14,13][n]
    const page=wrap('m-mag m-color'+n+' m-paper-'+i,
      wrap('m-mast','<b>MOBBY</b><span>'+html(work.title)+'</span>'),
      wrap('m-mag-main',tag(['01　はじまり','02　発見','03　おまけ'][i]),figure(art),'<h3>'+html(p.heading)+'</h3>','<p>'+html(p.text)+'</p>'),
      wrap('m-colophon','<span>モビーの街　ブックハウス</span><b>'+(i+1)+' / 3</b>'))
    sheet(ctx,'雑誌を読む',page+
      actions(button(i?'readIssue:'+(i-1):'openWork:'+work.id,i?'前のページ':'表紙に戻る'),
        primary(i===2?'myWorks:book':'readIssue:'+(i+1),i===2?'本棚へ':'次のページ',i===2?'book':'next'))+
      (i===2?actions(boxButton(work)):''),
      'openWork:'+work.id,{cls:'m-reader'})
    const paper=ctx.body.querySelector('.m-mag')
    let x,y
    paper.ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY}
    paper.ontouchend=e=>{
      const dx=e.changedTouches[0].clientX-x
      if(Math.abs(dx)>58&&Math.abs(e.changedTouches[0].clientY-y)<44)h.readIssue(i+(dx<0?1:-1))
    }
  }
  makerChat(ctx)
  makerMarket(ctx)
}
