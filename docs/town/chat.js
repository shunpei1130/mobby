import { permits } from './steps.js'
import { $, button, html, icon } from './ui.js'
import { birthday, requestItem } from './model.js'
import { profile } from './residents.js'
import { title } from './goods.js'

// Conversations are small, optional exchanges. Only the greeting changes friendship.
const chats = [
  [
    'あの雲、なにに見える？',
    ['焼きたてのパン', 'こんがりしたところ、半分こしよう。'],
    ['うさぎ！', 'ほんとだ、耳がぴょこん。こっちに跳ねてくるよ！']
  ],
  [
    'ねえ、明日いっしょにお散歩するなら、どこがいい？',
    ['森の小道', 'いいね。落ち葉を踏むと、ぱりぱり音がするんだ。'],
    ['海まで', 'じゃあ、小さなびんを持っていこう。貝殻を集めたいな。']
  ],
  [
    'もし雲の上にお店を開くなら、何屋さんにする？',
    ['お花屋さん', 'じゃあ、いちばん最初の花束は、きみに贈るね。'],
    ['お菓子屋さん', 'ふわふわのシュークリームがいいな。味見はまかせて！']
  ],
  [
    '風が吹くとね、この街のどこかで小さな音がするの。なんだろう？',
    ['風鈴かな', 'ちりん、って。そうかも！　耳をすませて歩いてみるね。'],
    ['雲のくしゃみ', 'ふふっ。そしたら、大きなハンカチがいるね。']
  ],
  [
    'きみの好きな時間って、いつ？',
    ['朝いちばん', 'まだ誰も歩いてない道に、ふたりで足跡をつけたいね。'],
    ['星が出る頃', '今度、星を数えようよ。眠くなるまで、ゆっくりね。']
  ]
]
const pillow = [
  'このクッション、いい夢が見られそう。きみならどんな夢を見たい？',
  ['空を飛びたい', 'もし雲の上で会ったら、手を振ってね。'],
  ['一緒にお昼寝', 'ふふっ、じゃあもう少しこっちにおいで。']
]
const option = (cmd, label, style = '') => button(cmd, html(label), 'reply ' + style)
const bye = () => option('cancelMode', 'またね', 'farewell')

export function conversations(ctx, progress) {
  const { state: s, handlers: h, world: w } = ctx
  const current = () => (ctx.edit?.name === 'chat' ? ctx.edit : null)

  function begin(id) {
    const actor = w.items.find(o => o.info.type === 'resident' && o.info.id === id)
    if (!actor) return
    const chat = ctx.enter(
      'chat',
      '<div class="talk-stage"><div class="speech" aria-live="polite" aria-atomic="true"></div><div class="replies" role="group" aria-label="返事を選ぶ"></div></div>',
      { companion: id, turn: 0, pose: 'speak' }
    )
    const lens = w.converse(actor)
    const stage = $('.talk-stage'),
      bubble = stage.querySelector('.speech'),
      replies = stage.querySelector('.replies')
    chat.lens = lens
    chat.nap = actor.info.napping || s.activity.cushion?.friend === id
    let maxShift = 0
    const measure = () => {
      const style = getComputedStyle(stage)
      const top = parseFloat(style.paddingTop)
      const bottom = stage.clientHeight - replies.offsetTop
      maxShift = Math.max(0, (stage.clientWidth - bubble.offsetWidth) * 0.5 - parseFloat(style.paddingLeft))
      lens.reserve(top + bubble.offsetHeight + 22, bottom + 12)
    }
    const observer = new ResizeObserver(measure)
    for (const element of [stage, bubble, replies]) observer.observe(element)
    let previous = ''
    chat.say = (line, options, feeling = '', self = false) => {
      clearTimeout(chat.timer)
      chat.next = null
      chat.self = self
      chat.speakTime = (lens.progress < 0.58 ? 0.4 : 0) + Math.min(2.9, 0.61 + line.length * 0.056)
      chat.pose = w.reduced ? '' : self ? 'listen' : 'speak'
      w.pose(w.reduced ? '' : self ? 'speak' : 'listen')
      stage.classList.toggle('my-turn', self)
      const name = self
        ? '<b>あなた</b>'
        : button('chatMemo', html(profile(id).name) + icon('next'), 'speaker')
      bubble.innerHTML =
        '<div class="speech-head">' +
        name +
        (feeling ? '<span>' + icon('renai') + html(feeling) + '</span>' : '') +
        '</div><p>' +
        html(line) +
        '</p>'
      const viaKey =
        replies.contains(document.activeElement) && document.activeElement?.matches(':focus-visible')
      replies.innerHTML = options
      measure()
      if (viaKey) replies.querySelector('button')?.focus({ preventScroll: true })
    }
    chat.frame = (_, dt) => {
      if (lens.progress < 0.58) return
      if (chat.speakTime > 0 && (chat.speakTime -= dt) <= 0) {
        chat.pose = ''
        w.pose(null)
      }
      const speaker = chat.self ? lens.hero : lens.friend
      const at = w.project(speaker.position, 2.59)
      const ceiling = Math.min(at.y, w.project(lens.friend.position, lens.friend.position.y + 2.23).y)
      const dx = Math.round(at.x - stage.clientWidth / 2)
      const base = Math.round(stage.clientHeight - ceiling + 16)
      const offset = Math.sign(dx) * Math.round(Math.min(maxShift, Math.abs(dx)))
      const key = dx + ':' + base + ':' + offset
      if (previous !== key) {
        bubble.style.left = 'calc(50% + ' + offset + 'px)'
        bubble.style.setProperty('--speaker', dx - offset + 'px')
        bubble.style.bottom = base + 'px'
        previous = key
      }
      if (!stage.classList.contains('ready')) stage.classList.add('ready')
    }
    chat.cleanup = () => {
      clearTimeout(chat.timer)
      observer.disconnect()
      lens.release()
      w.pose(null)
    }
    return chat
  }

  const normalChoices = id => {
    const f = s.friends[id]
    const party = birthday(s, id) && f.birthday !== s.day
    return (
      option('chatAsk', 'おしゃべり', 'friendly') +
      (party
        ? option('celebrate:' + id, 'お祝いする')
        : f.help !== s.day && permits(s, 'help')
          ? option('help:' + id, 'お願い')
          : '') +
      (f.gift !== s.day && permits(s, 'gift') ? option('gift:' + id, '贈りもの') : '') +
      bye()
    )
  }
  function say(id, line, feeling = '') {
    ctx.close()
    const chat = current()?.companion === id ? current() : begin(id)
    if (!chat) return
    chat.line = line
    chat.say(line, normalChoices(id), feeling)
  }
  h.chatMemo = () => {
    const chat = current()
    if (!chat) return
    const id = chat.companion
    ctx.show(
      profile(id).name,
      progress(id) +
        (s.friends[id].points >= 8 ? button('pair:' + id, 'ふたりで撮る', 'action', 'photo') : ''),
      'close'
    )
  }
  h.chatAsk = () => {
    const chat = current()
    if (!chat) return
    const id = chat.companion
    const nap = chat.nap && !chat.turn
    const index = (s.day + profile(id).index + chat.turn) % chats.length
    const custom = !nap && ctx.story?.question(id, chat.turn)
    const question = custom?.lines ?? (nap ? pillow : chats[index])
    chat.topic = custom?.key ?? (nap ? 'pillow' : ['cloud', 'walk', 'shop', 'breeze', 'time'][index])
    chat.turn++
    chat.question = question
    chat.say(
      question[0],
      option('reply:1', question[1][0], 'friendly') + option('reply:2', question[2][0]) + bye()
    )
  }
  h.reply = n => {
    const chat = current()
    const pair = chat?.question?.[n]
    if (!pair || !['1', '2'].includes(String(n))) return
    chat.question = null
    ctx.story?.reply(chat.companion, chat.topic, Number(n))
    chat.say(pair[0], option('continueChat', 'つづき', 'friendly') + bye(), '', true)
    chat.next = () => say(chat.companion, pair[1])
    chat.timer = setTimeout(() => {
      if (current() === chat) chat.next?.()
    }, 1300)
  }
  h.continueChat = () => current()?.next?.()
  h.chatBack = () => {
    const chat = current()
    if (chat) say(chat.companion, chat.line)
  }
  h.help = id => {
    const chat = current()
    if (!chat || chat.companion !== id || s.friends[id].help === s.day) return
    const item = requestItem(s, id)
    chat.say(
      '「' + title(item) + '」をひとつ探してるんだ。見つけたら、わけてくれる？',
      (s.bag[item]
        ? option('fulfill:' + id, 'ひとつ渡す', 'friendly')
        : option('chatSeek', '探しにいく', 'friendly')) +
        option('chatBack', 'もどる') +
        bye()
    )
  }
  h.chatSeek = () => {
    const chat = current()
    if (!chat) return
    const item = requestItem(s, chat.companion)
    ctx.leave()
    ctx.route('seek:' + item)
  }
  return say
}
