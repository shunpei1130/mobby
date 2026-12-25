import { addWork, opens, validDrawing, validVolume, validIssue, RECORD_LIMIT, workById } from './maker-model.js'
import { foundingShelf } from './maker-shelf.js'
import { actions, button, html, primary, small, note, wrap, text } from './ui.js'
import { uid, letter } from './state.js'
import { sheet, change, figureHead, picture, cover, busy, request, tag, failText } from './maker-ui.js'

const samples=[0,7,22].map(i=>foundingShelf[i])
const topics={
  atelier:['ふわふわの動物','好きなおやつ','おまかせで描いて'],
  press:['夜の水族館','旅先で食べたおやつ','星と宇宙','森の小さな生きもの']
}
const host=key=>key==='press'?'しおり':'こはく'
const sketchpad=work=>wrap('m-sketch',tag('下絵'),picture(work,0,426),'<strong>'+html(work.title)+'</strong>')
const initial=(book)=>book?'夢中で見たり、つい調べたりするものはある？ きみにぴったりの雑誌を一緒に考えよう。':
  '手のひらに何をのせてみたい？ まずは絵に描くね。色や形はあとから何度でも変えられるよ。'
const title=key=>key==='press'?'しおりの編集机':'こはくの工房'
const draftOf=(s,key)=>s.studio.drafts[key]||{history:[],chips:topics[key]}
function transcript(d) {
  if(!d.history.length)return ''
  return '<details class="m-transcript"><summary>ここまでの会話</summary>'+
    d.history.map(t=>wrap(t.role==='me'?'m-me':'m-other',html(t.text))).join('')+'</details>'
}
function capacity(s) {
  if(s.studio.works.length+Number(!!s.studio.pending)>=RECORD_LIMIT)throw Object.assign(Error('full'),{reason:'full'})
}
function validateReply(data) {
  if(!data||typeof data.reply!=='string'||!Array.isArray(data.chips)||!data.chips.every(v=>typeof v==='string'))throw Error('reply')
  if(data.drawing && (!validDrawing(data.drawing.parts)||typeof data.drawing.title!=='string'||!data.drawing.proof))throw Error('sketch')
  if(data.proposal && (!Number.isInteger(data.proposal.cover)||data.proposal.cover<0||data.proposal.cover>5||!data.proposal.proof))throw Error('proposal')
}
export function makerChat(ctx) {
  const {state:s,handlers:h,world:w,message}=ctx
  let editing='',recording='',job=false,current='',firstError=''
  const sent=new Map(),errors={},memory={}
  let consent=null, approved=false
  const render=key=>{
    if(!opens(s,key)||w.area!==key)return
    if(key==='atelier'&&s.studio.pending)return h.makerJob()
    const d=draftOf(s,key),book=key==='press',first=!d.history.length
    const reply=d.history.at(-1)?.text||initial(book)
    const waiting=sent.get(key)
    const chips=d.chips?.length?d.chips:topics[key]
    const ideas=first&&!book?wrap('m-examples',samples.map((v,i)=>button('idea:'+i,
      picture(v,i,122)+'<span>'+html(v.title)+'</span>','m-example'))):''
    const pick=book&&d.proposal?wrap('m-proposal',cover(d.proposal),
      actions(primary('getIssue','この雑誌がほしい！','book'))):
      !book&&d.drawing?sketchpad(d.drawing)+actions(primary('makeVolume','これで3Dにする','craft')):''
    const choices=wrap('m-chips',chips.map((t,i)=>button('suggest:'+i,html(t),'m-chip')))
    const placeholder=book?(first?'好きなことを教えてね':'ほかの好みや、気になること'):
      d.drawing?'耳の先に星をのせて…':'三日月を抱いた白いうさぎ…'
    const input=wrap('m-write','<input id="studio-input" maxlength="180" autocomplete="off" enterkeyhint="send" aria-label="モビーへの返事" placeholder="'+placeholder+'" value="'+html(memory[key]??d.retry??'')+'">',
      primary('sayMaker',book?'話す':d.drawing?'直す':'描く'))
    const control=waiting?busy(waiting)+actions(small('close','街で待つ','walk')):
      (errors[key]?wrap('m-alert',html(errors[key])):'')+pick+ideas+choices+input+
      (first?note('送信すると、'+(book?'ここでの会話':'ここでの会話や下絵')+'をOpenAIに送るよ。名前や連絡先は書かないでね。'):'')
    sheet(ctx,title(key),figureHead(book?11:10,host(key)+'より',reply)+control+
      (first?'':transcript(d))+
      (!waiting?actions(small('makerPrivacy','AIと保存について'),first?'':small('startAgain','最初から')):''),
      '',{pieces:d.drawing?[d.drawing]:samples,cls:book?'m-editor':'m-studio',clean:()=>{
        editing=''
        if(current==='chat')current=''
      }})
    editing=key
    current='chat'
    const el=ctx.body.querySelector('#studio-input')
    if(!el)return
    el.oninput=()=>{memory[key]=el.value}
    el.onkeydown=e=>{
      if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();ctx.route('sayMaker')}
    }
  }
  h.makerChat=key=>render(key)
  function fill(str) {
    const el=ctx.body.querySelector('#studio-input')
    if(!el || !str || !editing)return
    el.value=memory[editing]=String(str).slice(0,180)
    el.focus({preventScroll:true})
    el.scrollIntoView({block:'nearest'})
  }
  h.idea=i=>{if(samples[i])fill(samples[i].title+'を、私だけのデザインで描いて')}
  h.suggest=i=>{if(editing)fill((draftOf(s,editing).chips||topics[editing])[i])}
  // Consent is scoped to this run. Never transfer it to another device in a save.
  function askFirst(key,action) {
    if(approved)return false
    const request={key,action}
    sheet(ctx,'AIと一緒に作る？',
      figureHead(key==='press'?11:10,host(key)+'より','好きなものだけ、教えてね。名前や連絡先は書かないでね。')+
      text('作品を作るために、今開いている机での直近の会話や下絵を、Vercelを通じてOpenAIの生成AIに送ります。')+
      note('このあと2軒で制作するときに使います。街の写真や表札は送りません。送信せずにお店の作品を買ったり、持っている雑誌を読んだりできます。')+
      actions(primary('agreeMaker','同意して送る'),button('makerChat:'+key,'送らずに戻る'))+
      note('許可は今回の起動中だけ有効です。3Dの仕上げを頼んだ場合は、次の起動時にも続きから受け取れます。'),
      'makerChat:'+key,{clean:()=>{consent=null}})
    consent=request
    return true
  }
  h.agreeMaker=()=>{
    if(!consent||consent.key!==w.area||!ctx.dialog.open)return
    const {key,action}=consent
    approved=true
    render(key)
    return h[action]()
  }
  h.makerPrivacy=()=>{
    const key=editing||w.area
    sheet(ctx,'AIと保存について',
      text('「描く」「直す」「話す」を押すと、この机での直近の会話と下絵をVercel経由でOpenAIの生成AIに送ります。3D化には下絵、雑誌の制作には会話と企画を使います。')+
      text('名前・住所・連絡先などは書かないでね。AIの答えには間違いがあることがあります。')+
      text('下書きと作品は街に保存します。完成品を市場棚に出すには、別の操作と審査が必要です。')+
      note('中断に備え、3Dの仕上がりをサーバーに最長1日、一時保存します。制作途中の会話は「最初から」で消せます。')+
      actions(primary('makerChat:'+key,'机に戻る'),approved?button('withdrawMaker','送信の許可を取り消す'):''), 'makerChat:'+key)
  }
  h.withdrawMaker=()=>{approved=false;render(w.area)}
  h.startAgain=()=>{
    const key=editing
    if(!key||sent.has(key))return
    sheet(ctx,'下書きを閉じる？',
      text('この机の会話と下書きが消えるよ。完成した作品はそのまま残るよ。')+
      actions(button('makerChat:'+key,'続きを作る'),primary('clearDraft:'+key,'最初から作る')),'makerChat:'+key)
  }
  h.clearDraft=async key=>{
    if(!opens(s,key)||sent.has(key)||w.area!==key)return
    try {
      await change(ctx,n=>{delete n.studio.drafts[key]})
      delete memory[key];delete errors[key]
      render(key)
    }catch(e){message(failText(e))}
  }
  h.sayMaker=async()=>{
    const key=editing
    if (!key||sent.has(key)||!opens(s,key))return
    const content=ctx.body.querySelector('#studio-input')?.value.trim().slice(0,180)
    if(!content){message('好きな言葉を選ぶか、ひとこと書いてね。');return}
    memory[key]=content
    if(askFirst(key,'sayMaker'))return
    const d=draftOf(s,key),book=key==='press'
    sent.set(key,book?'お話を聞いているよ':'色を重ねているよ')
    errors[key]=''
    render(key)
    try{
      const outgoing={op:book?'interview':'sketch',history:d.history,message:content}
      if(!book&&d.drawing)outgoing.drawing=d.drawing
      const answer=await request(outgoing)
      validateReply(answer)
      const history=[...d.history,{role:'me',text:content},{role:'host',text:answer.reply}].slice(-12)
      const updated={history,chips:answer.chips}
      if(book&&answer.proposal)updated.proposal=answer.proposal
      if(!book&&(answer.drawing||d.drawing))updated.drawing=answer.drawing||d.drawing
      await change(ctx,n=>{n.studio.drafts[key]=updated})
      delete memory[key]
      if(editing!==key)message(host(key)+'から返事が届いたよ。')
    }catch(e){
      errors[key]=failText(e)
    }finally{
      sent.delete(key)
      if(editing===key)render(key)
    }
  }
  h.getIssue=async()=>{
    const key='press',d=draftOf(s,key)
    if(editing!==key||!d.proposal||sent.has(key)||askFirst(key,'getIssue'))return
    try{capacity(s)}catch(e){message(failText(e));return}
    sent.set(key,'モビーと誌面を仕立てているよ')
    render(key)
    errors[key]=''
    try{
      const result=await request({op:'issue',history:d.history,proposal:d.proposal})
      const {title,kicker,cover}=d.proposal
      const work={kind:'book',source:'press',id:uid(),day:s.day,title,kicker,cover,pages:result.pages}
      if(!validIssue(work))throw Error('issue')
      if(!await change(ctx,n=>{
        capacity(n)
        if(!addWork(n,work))return false
        delete n.studio.drafts[key]
        letter(n,'新しい号ができたよ','「'+title+'」を本棚に入れておいたよ。好きなときにページを開いてみてね。','しおり').work=work.id
      }))throw Error('storage')
      delete memory[key]
      ctx.sound.reward()
      if(editing===key)h.work(work.id)
      else message('「'+title+'」が本棚に届いたよ')
    }catch(e){errors[key]=failText(e)}
    finally{
      sent.delete(key)
      if(editing===key)render(key)
    }
  }
  h.makeVolume=async()=>{
    const d=draftOf(s,'atelier')
    if(editing!=='atelier'||!d.drawing||sent.has('atelier')||s.studio.pending||askFirst('atelier','makeVolume'))return
    try{
      capacity(s)
      const pending={...d.drawing,id:uid()}
      if(!await change(ctx,n=>{if(n.studio.pending)return false;n.studio.pending=pending}))return
      firstError=''
      h.makerJob()
      await ctx.receivePendant()
    }catch(e){message(failText(e))}
  }
  h.makerJob=()=>{
    const pending=s.studio.pending
    if(!pending)return recording?h.work(recording):h.myWorks('charm')
    if(!navigator.onLine&&!job)firstError=failText()
    sheet(ctx,'キーホルダーの仕上げ',sketchpad(pending)+
      (firstError?wrap('m-alert',html(firstError))+note('下絵と会話を残してあるよ。')+
        actions(primary('retryJob','仕上げを再開','craft'),button('backToSketch','下絵に戻る')):
        busy('丸みと厚みをつけているよ')+note('このまま待っても、散歩に出ても大丈夫。できあがったら手紙でお知らせするね。'))+
      actions(primary('close','街で待つ','walk'),w.area==='atelier'?button('makerMarket:original','市場棚へ','action','shop'):''),
      '',{pieces:[pending],clean:()=>{if(current==='job')current=''}})
    current='job'
    if(!job&&!firstError)ctx.receivePendant()
  }
  h.retryJob=()=>{if(!job){firstError='';h.makerJob()}}
  h.backToSketch=async()=>{
    if(job||!firstError)return
    try{
      await change(ctx,n=>{n.studio.pending=null})
      firstError=''
      if(w.area!=='atelier')ctx.go('atelier')
      render('atelier')
    }catch(e){message(failText(e))}
  }
  ctx.receivePendant=async()=>{
    const pending=s.studio.pending
    if(job||!pending||!ctx.ready||!navigator.onLine){
      if(pending&&!job&&!navigator.onLine)firstError=failText()
      return
    }
    job=true
    try{
      const {id,title,parts,proof}=pending
      const result=await request({op:'volume',drawing:{title,parts,proof}})
      if(!validVolume(parts,result.depth))throw Error('depth')
      const work={id,kind:'charm',title,parts,depth:result.depth,seal:result.seal,source:'atelier',day:s.day}
      const saved=await change(ctx,n=>{
        if(n.studio.pending?.id!==id||workById(n,id)||!addWork(n,work))return false
        n.studio.pending=null
        delete n.studio.drafts.atelier
        letter(n,'工房からのお届けもの','「'+title+'」を仕上げたよ。モビーに持たせてお散歩してみてね。','こはく').work=id
      })
      if(!saved)throw Error('finish')
      delete memory.atelier
      recording=id
      firstError=''
      ctx.sound.reward()
      if(current==='job')h.work(id)
      else message('「'+title+'」ができたよ。ポストにお手紙が届いたよ！',4400)
    }catch(e){
      firstError=failText(e)
      if(current==='job')h.makerJob()
    }finally{job=false}
  }
  addEventListener('online',()=>{ if(s.studio.pending&&!job)ctx.receivePendant() })
}
