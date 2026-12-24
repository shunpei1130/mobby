import { guided, ready, permits, nextActivity } from './steps.js'
import { community, recruitment } from './edition.js'
import { birthday } from './model.js'
import { profile } from './residents.js'
import { $, icon } from './ui.js'

const plan = (cmd, label, icon, kicker = '今日のおすすめ', material = '') => ({
  cmd,
  label,
  icon,
  kicker,
  material
})
const first = (cmd, label, icon, kicker, material) => ({
  ...plan(cmd, label, icon, kicker, material),
  intro: true
})

export function firstWalk(s) {
  const nap = s.activity.cushion
  if (nap && s.layout.some(o => o.uid === nap.uid)) {
    if (!s.activity.photo)
      return first('napCamera', 'お昼寝を撮る', 'photo', 'クッション、気に入ったみたい')
    if (s.friends[nap.friend]?.talk !== s.day)
      return first('find:' + nap.friend, '話しかけてみる', 'friend', 'どんな夢を見たのかな？')
    return null
  }
  if (s.bag.cushion && !s.first['build:cushion'])
    return first('tourPlace', 'クッションを置く', 'home', '好きな場所を選んでね')
  if (s.seen.includes('cushion')) return null
  if (!s.bag.cotton)
    return first('seek:cotton', '光るわたを拾う', 'cloud', '雲のクッションを作ろう', 'cotton')
  if (s.bag.cotton < 2)
    return first('seek:cotton', 'あと1つ拾う', 'cloud', '空のわたが1つ集まったよ', 'cotton')
  // A gift can bring the second cotton before the workshop opens.
  if (!ready(s, 4))
    return first('seek:cotton', 'わたを拾いに行く', 'cloud', 'もうすぐ工房がひらくよ', 'cotton')
  if (!s.bag.thread)
    return first('seek:thread', '虹の糸を拾う', 'walk', 'あと1つで材料がそろうよ', 'thread')
  return first('tourCraft', 'クッションを作る', 'craft', '材料がそろったよ！')
}

export function recommendation(s, force = false) {
  if (!force && s.noticed.dismissed) return null
  if (s.arrivals.length) return plan('arrived', '会いにいく', 'friend', community.arrived)
  const intro = firstWalk(s)
  if (
    intro &&
    permits(s, intro.cmd) &&
    (force || (!s.tips?.skipIntro && (guided(s) || s.started === s.day || s.tips?.started || s.activity.cushion)))
  )
    return intro
  if (guided(s) && !ready(s, 52)) {
    if (s.letters.some(m => m.cushion && !m.read) && (force || !s.noticed.readReminder))
      return plan('mail', 'お礼の手紙を読む', 'mail')
    if (!force && s.noticed.readReminder) return null
    const visitor = recruitment.visitor?.(s)
    if (visitor && (force || visitor.id !== s.noticed.guest)) return first(...community.invitation(visitor))
    const next = nextActivity(s)
    if (next && (force || s.noticed.nextActivity !== next[0])) return plan(...next)
    return null
  }
  if (!force && (s.noticed.followed || (s.started === s.day && !s.tips?.skipIntro && !intro))) return null
  const visitor = recruitment.visitor?.(s)
  if (visitor && (force || visitor.id !== s.noticed.guest))
    return first(...community.invitation(visitor))
  const guest = Object.keys(s.friends).find(id => birthday(s, id) && s.friends[id].birthday !== s.day)
  if (guest) return plan('find:' + guest, '誕生日をお祝いする', 'renai', profile(guest).name)
  if (s.garden.some(p => s.day - p.day >= 2)) return plan('plots', '畑で収穫する', 'seed')
  if (s.letters.some(m => m.cushion && !m.read)) return plan('mail', 'お礼の手紙を読む', 'mail')
  const choices = [
    plan('seek:fish0', '森の池で釣りをする', 'fish'),
    plan('seek:bug0', '庭で虫とりをする', 'bug'),
    plan('events', 'お祭りに行く', 'stan'),
    plan('find:g0', 'わたぐもさんに会う', 'friend'),
    plan('seek:shell', '浜辺で貝を拾う', 'walk'),
    plan('trip', '雲の庭を探検する', 'map'),
    plan('shop', '今日のお店を見る', 'shop')
  ]
  return choices[s.day % choices.length]
}

export function welcome(ctx) {
  const { handlers: h, state: s, world: w } = ctx
  const hint = $('#hint'),
    beacon = $('#beacon')
  const badge = hint.querySelector('.badge'),
    label = hint.querySelector('strong'),
    kicker = hint.querySelector('small')
  ctx.recommend = (force = false) => recommendation(s, force)
  ctx.updateOffer = () => {
    const next = (ctx.offer = ctx.recommend())
    if (!next) {
      hint.hidden = beacon.hidden = true
      return
    }
    label.textContent = next.label
    kicker.textContent = next.kicker
    badge.innerHTML = icon(next.icon)
    hint.classList.toggle('intro', !!next.intro)
  }
  h.follow = () => {
    const tip = ctx.offer
    if (!tip || ctx.edit || w.pending) return
    if (tip.intro) (s.tips ??= {}).started = true
    else if (tip.cmd !== 'arrived') {
      if (tip.cmd === 'mail') s.noticed.readReminder = true
      if (!ready(s, 52)) s.noticed.nextActivity = tip.cmd
      else s.noticed.followed = true
    }
    ctx.save()
    ctx.route(tip.cmd)
  }
  h.dismissHint = () => {
    if (ctx.offer?.intro) (s.tips ??= {}).skipIntro = true
    s.noticed.dismissed = true
    ctx.save()
  }
  h.resumeHint = () => {
    s.noticed.dismissed = false
    s.noticed.followed = false
    delete s.noticed.nextActivity
    s.tips = { ...s.tips, skipIntro: false, started: true }
    ctx.close()
    ctx.save()
    h.follow()
  }
  // Keep drag and pinch gestures on the canvas. Only resolve a completed tap.
  ctx.pickHighlight = event => {
    if (beacon.hidden || hint.hidden || !ctx.offer?.material) return false
    const r = beacon.getBoundingClientRect()
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top - 9 ||
      event.clientY > r.bottom
    )
      return false
    h.follow()
    return true
  }
  let last = ''
  ctx.highlight = hidden => {
    const item =
      !hidden &&
      ctx.offer?.material &&
      w.items.find(({ info }) => info.type === 'drop' && info.id === ctx.offer.material)
    if (!item) {
      beacon.hidden = true
      return
    }
    const p = w.project(item.info, 0.56)
    const avatar = w.project(w.player, 1)
    const unit = Math.abs(w.project(w.player, 0).y - w.project(w.player, 1).y)
    const size = Math.min(98, Math.max(42, unit * 1.46))
    const hide =
      p.x < size / 2 ||
      p.x > innerWidth - size / 2 ||
      p.y < 108 ||
      p.y + size / 2 > hint.offsetTop ||
      (Math.abs(p.x - avatar.x) < size * 0.4 + unit * 0.88 && Math.abs(p.y - avatar.y) < size * 0.45 + unit)
    beacon.hidden = hide
    if (hide) return
    const key = [Math.round(p.x), Math.round(p.y), Math.round(size)].join(':')
    if (key !== last) {
      last = key
      beacon.style.width = beacon.style.height = Math.round(size) + 'px'
      beacon.style.transform =
        'translate3d(' + Math.round(p.x - size / 2) + 'px,' + Math.round(p.y - size / 2) + 'px,0)'
    }
  }
}
