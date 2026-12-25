import { community, recruitment } from './edition.js'
import { places } from './map.js'
import { conversations } from './chat.js'
import { title, kind, colors } from './goods.js'
import { dyes } from './props.js'
import { profile, residents, guides, rank, titles, favorite } from './residents.js'
import { talk, requestItem, birthday, birthdayIn, celebrate, deliver, claimMail } from './model.js'
import {
  button,
  small,
  primary,
  row,
  tabs,
  deck,
  actions,
  tiles,
  info,
  stamp,
  subtitle,
  wrap,
  text,
  preview,
  note,
  portrait,
  blank,
  thumb,
  itemTile,
  icon,
  splitAt
} from './ui.js'

const steps = [0, 3, 8, 16, 30]
const perks = [
  '好きなものがわかる',
  '友だちの挨拶',
  'ふたりでポーズ',
  '特別なお話と家具',
  '思い出の絵はがき'
]
const responses = [
  '拾ったときのこと、あとで聞かせて。',
  '君の選ぶ色、やっぱり好きだな。',
  '今日のこと、手帳に小さく描いておこう。',
  'わあ、どこに飾ろう。窓のそばかな。',
  '大切にするね。ありがとう！'
]
export function neighbors(ctx) {
  const { state: s, handlers: h, show, route, world: w, changed, life, message } = ctx
  let addressBook = 'all'
  const [postCmd, postLabel, postIcon, postDetail] = community.post
  const avatarFor = (id, p) =>
    wrap('duo', portrait(id), community.showCostume ? thumb('actor' + p.index) : '')
  const home = id => life.where(s, ctx.time, id)
  const titleOf = id => titles[rank(s.friends[id].points)]
  const stats = id =>
    info(stamp(titleOf(id) + ' ' + s.friends[id].points, 'renai'), stamp(places[home(id)], 'map'))
  const progress = id => {
    const n = s.friends[id].points,
      stage = rank(n)
    const next = steps[stage + 1]
    return wrap(
      'paper',
      wrap('row', stamp(titleOf(id) + '　' + n, 'renai'), stamp('好物　' + title(favorite(id)))) +
        (next
          ? '<progress value="' +
            n +
            '" max="' +
            next +
            '"></progress>' +
            note('あと' + (next - n) + 'で「' + perks[stage + 1] + '」')
          : note('大親友の絵はがきが届いているよ。')) +
        (ctx.story?.summary(id) || '')
    )
  }
  const say = conversations(ctx, progress)
  h.friends = tab => {
    if (tab) addressBook = tab
    const ids = Object.keys(s.friends)
    const cols = { all: 'みんな', near: 'この場所', new: community.group, staff: '働く仲間' }
    const list = ids
      .filter(
        id =>
          addressBook === 'all' ||
          (addressBook === 'near' && home(id) === w.area) ||
          (addressBook === 'staff' && profile(id).job) ||
          (addressBook === 'new' && !profile(id).job)
      )
      .reverse()
    const count = ids.length - guides.length
    show(
      '街で暮らすモビー',
      info(stamp(community.count(count, residents.length), 'friend'), stamp('働く仲間　3人')) +
        deck(
          row(
            'mail',
            '届いた手紙',
            icon('mail'),
            s.letters.some(m => !m.read) ? '新しいお手紙が届いているよ' : 'これまでのお手紙を読む'
          )
        ) +
        tabs('friends', cols, addressBook) +
        (list.length
          ? deck(
              list.map(id =>
                row(
                  'friend:' + id,
                  profile(id).name,
                  portrait(id),
                  [profile(id).job, places[home(id)], birthday(s, id) ? '今日が誕生日！' : '']
                    .filter(Boolean)
                    .join('  '),
                  stamp(s.friends[id].points, 'renai')
                )
              )
            )
          : blank(
              addressBook === 'new'
                ? community.hint
                : '今はこの場所に住民がいないよ。'
            )) +
        actions(small('birthdays', '誕生日', 'renai'), small(...community.directory))
    )
  }
  h.friend = id => {
    const p = profile(id),
      f = s.friends[id]
    if (!f) return
    const gift = 'gift' + p.index,
      framed = s.stamps.includes(id)
    const avatar = p.img ? avatarFor(id, p) : preview(portrait(id))
    show(
      p.name,
      avatar +
        info(stamp(p.job || community.group), stamp(places[home(id)], 'map')) +
        progress(id) +
        note(p.summary || p.voice) +
        (f.points >= 16 ? wrap('paper', text('「' + p.voice + '」')) : '') +
        actions(
          primary('find:' + id, '会いに行く', 'walk'),
          f.points >= 8 ? button('pair:' + id, 'ふたりで撮る', 'action', 'photo') : ''
        ) +
        actions(
          s.seen.includes(gift) ? small('keepsake:' + gift, p.gift) : '',
          framed ? small('stamp:' + id, '大親友の絵はがき', 'mail') : ''
        ),
      'friends'
    )
  }
  h.find = id => {
    if (!s.friends[id]) return
    const to = home(id)
    const resident = w.area === to && w.items.find(o => o.info.type === 'resident' && o.info.id === id)
    if (resident) {
      ctx.leave()
      ctx.close()
      ctx.focusNPC = id
      w.goTo(resident.info)
    } else ctx.go(to, id)
    if (!w.pending) {
      const npc = w.items.find(o => o.info.type === 'resident' && o.info.id === id)
      if (npc && Math.hypot(npc.info.x - w.player.x, npc.info.z - w.player.z) <= 1.5) route('talk:' + id)
      else message('通り道をあけると、もっと近づけるよ。')
    }
  }
  h.talk = id => {
    const p = profile(id),
      f = s.friends[id]
    if (!f) return
    const first = f.talk !== s.day
    let line = talk(s, id)
    if (f.points >= 30)
      line =
        ['ねえ、ちょっと聞いて。', 'ふたりだけの話だよ。', 'ここ、きみの分も空けておいたよ。'][
          p.index % 3
        ] + line
    else if (f.points >= 3 && f.points < 16)
      line = ['やっほー！　', '待ってたよ。', 'ふふ、また会えた。'][p.index % 3] + line
    if (first && s.activity.cushion?.friend === id && s.activity.photo)
      line = 'ふわぁ……。きみが作ってくれたクッションで、雲に乗る夢を見たよ。'
    if (birthday(s, id) && f.birthday !== s.day) line = '今日は、ぼくの誕生日！　きみと会えてうれしいよ。'
    say(id, line, first ? '親密度 ＋1' : '')
    if (first) {
      ctx.save()
      ctx.sound.reward()
    }
  }
  h.gift = id => {
    const f = s.friends[id]
    if (!f || f.gift === s.day) return
    const valid = Object.keys(s.bag).filter(k => ['material', 'fish', 'bug', 'plant'].includes(kind(k)))
    show(
      profile(id).name + 'に贈る',
      info(stamp('好物　' + title(favorite(id)), 'renai')) +
        (valid.length
          ? tiles(
              valid.map(k =>
                itemTile(k, 'give:' + k + ':' + id, k === favorite(id) ? '好物' : '× ' + s.bag[k])
              )
            )
          : blank('空のわたや貝殻、魚、花などを集めて贈ってみよう。')) +
        note('選んだものを1つ渡します。プレゼントは1人につき1日1回。'),
      'close'
    )
  }
  h.fulfill = id => give(id, requestItem(s, id), true)
  h.give = arg => {
    const [item, id] = splitAt(arg)
    give(id, item, false)
  }
  function give(id, item, help) {
    const result = deliver(s, id, item, help)
    if (!result) return
    const p = profile(id)
    const line = help
      ? '見つけてくれたんだ。これ、ほんの気持ち！'
      : item === favorite(id)
        ? '大好きな' + title(item) + '！　覚えてくれてたんだね。'
        : responses[(p.index + s.day) % responses.length]
    ctx.feedback?.('friend')
    say(id, line, help ? '＋2　お礼 30枚' : item === favorite(id) ? '親密度 ＋2' : '親密度 ＋1')
    ctx.save()
    ctx.sound.reward()
  }
  h.birthdays = () => {
    const next = Object.keys(s.friends)
      .map(id => ({ id, days: birthdayIn(s, id) }))
      .sort((a, b) => a.days - b.days)
    show(
      'お誕生日カレンダー',
      note('街で暮らすモビーの記念日。誕生日に会いに行くと、言葉でお祝いできるよ。') +
        deck(
          next.map(o =>
            row(
              'find:' + o.id,
              profile(o.id).name,
              portrait(o.id),
              o.days ? 'あと' + o.days + '日' : '今日がお誕生日！'
            )
          )
        ),
      'friends'
    )
  }
  h.celebrate = id => {
    const ok = celebrate(s, id)
    if (ok) {
      say(id, 'ありがとう！　いちばんにきみにお祝いしてほしかったんだ。', '親密度 ＋2')
      ctx.feedback?.('friend')
      life.burst(w, ctx.edit.lens.friend.position)
      ctx.save()
      ctx.sound.reward()
    }
  }
  h.stamp = id => {
    const p = profile(id)
    if (!s.stamps.includes(id)) return
    show(
      '大親友の絵はがき',
      wrap(
        'paper center',
        preview(portrait(id)),
        subtitle(p.name + 'より'),
        text(p.voice),
        note('親密度 ' + s.friends[id].points + '　ずっと大親友')
      ),
      'friend:' + id
    )
  }
  h.post = () =>
    show(
      '雲の郵便局',
      deck(
        row('mail', '届いた手紙', icon('mail'), '住民からの贈り物を受け取ろう'),
        row(postCmd, postLabel, icon(postIcon), postDetail)
      ),
      ''
    )
  h.mail = () => {
    const list = s.letters
    const unread = list.filter(a => !a.read).length
    show(
      'ポスト',
      info(stamp('未読　' + unread + '通', 'mail')) +
        (list.length
          ? deck(
              list.map(a =>
                row(
                  'letter:' + a.id,
                  a.subject,
                  recruitment.visitor && a.guest ? portrait(a.guest) : a.gift ? thumb(a.gift) : icon('mail'),
                  a.from,
                  a.read ? '' : '<span class="tag good">新着</span>'
                )
              )
            )
          : blank('街に来た子からの手紙や、今日の思い出がここに届くよ。')) +
        actions(small(...community.mailbox))
    )
  }
  h.letter = id => {
    const l = s.letters.find(a => a.id === id)
    if (!l) return
    const received = claimMail(s, id)
    const sample = colors[l.swatch],
      exists = s.layout.some(o => o.uid === l.cushion)
    const swatch = sample
      ? wrap(
          'card',
          '<i style="background:#' +
            dyes[l.swatch].toString(16).padStart(6, '0') +
            ';border-radius:12px;width:48px;height:42px"></i>',
          wrap(
            'main',
            '今日の色見本　' + sample,
            exists
              ? actions(small('sample:' + l.cushion + ':' + l.swatch, '色を試す', 'craft'))
              : note('クッションの色替えで試してみてね。')
          )
        )
      : ''
    show(
      l.subject,
      wrap('paper', text(l.body), note(l.from + ' より')) +
        swatch +
        (l.work && s.studio.works.some(v => v.id === l.work) ? actions(primary('work:' + l.work, '作品を見る', 'stan')) : '') +
        (l.gift
          ? wrap(
              'card',
              thumb(l.gift),
              text(title(l.gift) + (received ? 'を受け取ったよ！' : '　受け取り済み'))
            )
          : '') +
        ctx.mailActions(l),
      'mail'
    )
    if (received) ctx.save()
  }
  h.arrived = () => {
    const arrivals = s.arrivals.map(a => (typeof a === 'string' ? { id: a, welcome: true } : a))
    const ids = Array.from(new Set(arrivals.map(a => a.id)))
    if (!ids.length) return h.friends('new')
    const list = ids.map(id => {
      const p = profile(id)
      return row('friend:' + id, p.name, portrait(id), p.gift + '　親密度 ' + s.friends[id].points)
    })
    if (ids.length === 1) {
      const id = ids[0],
        p = profile(id),
        gift = 'gift' + p.index,
        newHere = arrivals.some(a => a.welcome)
      const amount = (arrivals.length - Number(newHere)) * 3
      const gained = amount ? stamp('親密度 ＋' + amount, 'renai') : ''
      const intro = wrap(
        'welcome',
        avatarFor(id, p),
        subtitle(p.name),
        info(stamp(newHere ? '今日から街の住民' : 'また会えたね', 'friend'), gained)
      )
      const reward = newHere
        ? deck(row('item:' + gift, p.gift, thumb(gift), '引っ越しの記念品をもらったよ'))
        : progress(id)
      show(
        newHere ? 'ようこそ、モビーの街へ！' : 'もっと仲良くなったよ！',
        intro +
          reward +
          actions(
            primary('find:' + id, '会いに行く', 'walk'),
            newHere
              ? button('place:' + gift, '記念品を飾る', 'action', 'home')
              : button('friend:' + id, '住民メモ', 'action', 'book')
          ),
        ''
      )
    } else
      show(
        '街に新しい思い出が届いたよ',
        deck(list) +
          note('初めての子は記念品を持ってお引っ越し。同じ子とまた出会うと、親密度が3上がるよ。') +
          actions(
            primary('find:' + ids[0], '会いに行く', 'walk'),
            button('souvenirs', '記念品を見る', 'action', 'bag')
          ),
        ''
      )
    ctx.sound.reward()
    s.arrivals = []
    ctx.save()
  }
}
