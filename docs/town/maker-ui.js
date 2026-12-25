import { html, button, icon, wrap } from './ui.js'
import { studioRequest } from './runtime.js'
import { drawSketch, showTurntable } from './charms.js'

export const figure=i=>'<i aria-hidden="true" class="m-figure" style="--sx:'+((i%4)*100/3)+'%;--sy:'+(Math.floor(i/4)*100/3)+'%"></i>'
export function cover(book,mini=false) {
  const n=book.cover
  return wrap('m-cover m-color'+n+(mini?' mini':''),
    '<span class="m-binding"></span><b lang="en">MOBBY</b>',
    mini ? '' : '<strong>'+html(book.title)+'</strong>',
    figure(n),mini?'':'<span>'+html(book.kicker)+'</span>')
}
export const picture=(work,i=0,size=176)=>work.kind==='book'?cover(work,true):
  '<canvas width="'+size+'" height="'+size+'" class="m-art" data-sketch="'+i+'" aria-hidden="true"></canvas>'
export const tag=t=>'<span class="m-tag">'+html(t)+'</span>'
export function card(cmd,w,i,caption,cls='') {
  return button(cmd,wrap('m-preview',picture(w,i))+'<b>'+html(w.title)+'</b>'+
    (caption?'<span class="m-caption">'+html(caption)+'</span>':''),'m-card '+cls)
}
export const pages=(cmd,index,count)=>count<=1?'':wrap('m-pages',
  button(cmd+Math.max(0,index-1),icon('back')+'前へ','small','',index===0),
  '<b>'+(index+1)+' / '+count+'</b>',
  button(cmd+Math.min(count-1,index+1),'次へ'+icon('next'),'small','',index===count-1))
export const figureHead=(i,heading,detail='')=>wrap('m-lede',figure(i),
  wrap('m-intro','<strong>'+html(heading)+'</strong>',detail?'<span>'+html(detail)+'</span>':''))
export function sheet(ctx,title,markup,parent='',{pieces=[],model,cls='',clean}={}) {
  let stop
  const dismissed=()=>{
    stop?.()
    clean?.()
    delete ctx.dialog.dataset.maker
  }
  ctx.show(title,wrap('m-page '+cls,markup),parent,dismissed)
  ctx.dialog.dataset.maker='yes'
  ctx.body.scrollTop=0
  for(const canvas of ctx.body.querySelectorAll('[data-sketch]')) {
    const item=pieces[+canvas.dataset.sketch]
    if (item) drawSketch(canvas,item)
  }
  if(model)stop=showTurntable(ctx.body.querySelector('.m-spin'),model)
}
export const stage=work=>wrap('m-turntable',
  '<canvas tabindex="0" aria-label="'+html(work.title)+'。指でなぞると回せます" class="m-spin" width="522" height="522"></canvas>',
  '<span>なぞって回す</span>')
export const busy=label=>'<div class="m-busy" role="status"><i></i><i></i><i></i><span>'+html(label)+'</span></div>'
const reasons={
  safety:'そのテーマは作れないみたい。別のモチーフを探してみよう。',
  personal:'連絡先や住所は書かずに、好きなものだけ教えてね。',
  proof:'この下書きは確認できなかったよ。もう一度、好みを伝えてみてね。',
  busy:'いま工房が混んでいるよ。少し待ってまた試してみてね。',
  processing:'仕上げの途中だよ。もう少し待ってね。',
  limit:'いまは制作の受付をお休み中だよ。時間をおいてから試してね。',
  format:'うまく仕上げられなかったよ。もう一度試してみよう。',
  review:'みんなの棚には並べられなかったよ。自分の街では使えるよ。',
  owner:'出品した端末から操作してね。',
  save:'保存できなかったよ。空き容量や設定を確認してね。',
  full:'作品棚がいっぱいだよ。これまでの作品は全部残っているよ。',
  unavailable:'いまはお店の通信が使えないみたい。また少しあとで試してね。'
}
export const failText=e=>reasons[e?.reason]||'通信を完了できなかったよ。接続を確認して、もう一度試してね。'
export async function request(payload) {
  if(!navigator.onLine)throw Error('offline')
  const ctl=new AbortController(),id=setTimeout(()=>ctl.abort(),57500)
  try {return await studioRequest(payload,ctl.signal)} finally {clearTimeout(id)}
}
// Only include the edited fields in requests. Commit a candidate after a successful
// save, so an interrupted purchase cannot leave missing coins or a duplicate item.
export async function change(ctx,fn) {
  while (ctx.committing) await ctx.committing
  if (ctx.temporary) throw Object.assign(Error('save'),{reason:'save'})
  const next=structuredClone(ctx.state)
  if(fn(next)===false)return false
  if(!await ctx.save({candidate:next}))throw Object.assign(Error('save'),{reason:'save'})
  return true
}
