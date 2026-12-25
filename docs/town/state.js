import { guided, awardMilestones, shopStages, permits } from './steps.js'
import { blankStudio, validStudio } from './maker-model.js'
import { openLots } from './lots.js'
import { recruitment } from './edition.js'
import { guides, characters, profile, favorite } from './residents.js'
import { homeOptions } from './finishes.js'
import {
  allGoods,
  colors,
  kind,
  title,
  index,
  recipes,
  materials,
  sellPrice,
  price,
  storeContents,
  furnitureStyle
} from './goods.js'
import { furnitureRadius, places } from './map.js'

export function calendar(d = new Date()) {
  const month = d.getMonth(),
    h = d.getHours(),
    day = Date.UTC(d.getFullYear(), month, d.getDate()) / 86400000
  const season = Math.floor(((month + 10) % 12) / 3)
  const period = h < 5 || h >= 19 ? 3 : h < 10 ? 0 : h < 16 ? 1 : 2
  const value = ((day + Math.floor(h / 4) * 3) * 13) % 11
  const weather = value < 6 ? 0 : value < 9 ? 1 : season === 3 ? 3 : 2
  return { day, h, period, season, weather, month: month + 1, date: d.getDate(), minute: d.getMinutes() }
}
const NPC = id => ({ id, points: 0, met: false, talk: 0, gift: 0, help: 0, birthday: 0 })
export const stages = [8, 30, 80, 180]
export const uid = () =>
  crypto.randomUUID?.() ||
  Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')
export function fresh(layout = [], t = calendar()) {
  return {
    version: 1,
    plazaPlan: 2,
    studio: blankStudio(),
    home: homeOptions(),
    started: t.day,
    day: t.day,
    coins: 120,
    points: 0,
    layout,
    bag: { thread: 1, seed0: 1, seed1: 1, seed6: 1 },
    seen: ['thread', 'seed0', 'seed1', 'seed6', ...new Set(layout.map(o => o.id))],
    friends: Object.fromEntries(guides.map(g => [g.key, NPC(g.key)])),
    ...recruitment.initial(),
    book: [],
    worn: {},
    album: [],
    garden: [],
    tasks: {},
    activity: {},
    history: [],
    bonuses: [],
    letters: [],
    built: [],
    paving: {},
    observations: {},
    collected: {},
    traits: {},
    arrivals: [],
    settings: { sound: false, assist: false, low: false, still: false },
    tips: {},
    noticed: {},
    stamps: [],
    today: {},
    slots: [],
    mailDays: [],
    first: {},
    visits: 0
  }
}
export function normalize(s) {
  const map = v => v && typeof v === 'object' && !Array.isArray(v)
  const item = id => Object.hasOwn(allGoods, id)
  const natural = n => Number.isSafeInteger(n) && n >= 0
  const invalid = () => {
    throw Error('保存内容を確認できません')
  }
  if (!s || s.version !== 1 || !natural(s.coins) || !natural(s.points) || !Number.isInteger(s.day))
    invalid()
  for (const k of [
    'layout',
    'seen',
    'book',
    'album',
    'garden',
    'history',
    'letters',
    'built',
    'arrivals',
    'stamps',
    'slots',
    'mailDays'
  ])
    if (!Array.isArray(s[k])) invalid()
  for (const k of [
    'settings',
    'bag',
    'friends',
    'activity',
    'today',
    'first',
    'tasks',
    'paving',
    'observations',
    'collected',
    'traits',
    'worn',
    'noticed'
  ])
    if (!map(s[k])) invalid()
  if (
    !s.layout.every(
      o =>
        o &&
        item(o.id) &&
        Object.hasOwn(places, o.area) &&
        typeof o.uid === 'string' &&
        o.type === 'furniture' &&
        [o.x, o.z, o.a, o.scale, o.variant, o.r].every(Number.isFinite)
    )
  )
    invalid()
  if (
    !s.seen.every(item) ||
    !s.book.every(item) ||
    !Object.entries(s.bag).every(([id, n]) => item(id) && natural(n))
  )
    invalid()
  if (!s.garden.every(o => o && natural(o.plot) && natural(o.n) && o.n < 9 && Number.isInteger(o.day)))
    invalid()
  if (
    !Object.entries(s.friends).every(
      ([id, f]) => Object.hasOwn(characters, id) && f?.id === id && natural(f.points)
    ) ||
    !guides.every(g => s.friends[g.key])
  )
    invalid()
  if (
    !s.arrivals.every(a => a && Object.hasOwn(s.friends, a.id || a)) ||
    !s.stamps.every(id => Object.hasOwn(s.friends, id))
  )
    invalid()
  if (
    !s.album.every(
      a =>
        a &&
        typeof a.id === 'string' &&
        Object.hasOwn(places, a.area) &&
        (a.subject === 'hero' || Object.hasOwn(s.friends, a.subject))
    )
  )
    invalid()
  if (
    !s.letters.every(
      o =>
        o &&
        typeof o.id === 'string' &&
        typeof o.subject === 'string' &&
        typeof o.body === 'string' &&
        (!o.gift || item(o.gift))
    )
  )
    invalid()
  if (!Object.entries(s.paving).every(([area, v]) => Object.hasOwn(places, area) && map(v))) invalid()
  if (!recruitment.valid(s)) invalid()
  if (s.studio !== undefined && !validStudio(s.studio)) invalid()
  if (s.studio === undefined || s.plazaPlan !== 2) {
    openLots(s)
    s.plazaPlan = 2
    s.studio ??= blankStudio()
  }
  s.home = homeOptions(s.home)
  if (!map(s.tips)) s.tips = {}
  return s
}
export function note(s, text) {
  s.history.unshift(text)
  s.history.length = Math.min(s.history.length, 35)
  return text
}
export function letter(s, subject, body, from = '雲の郵便局', gift) {
  const mail = { id: uid(), subject, body, from, gift, read: false, day: s.day }
  s.letters.unshift(mail)
  return mail
}
export function nextDay(s, t) {
  if (t.day <= s.day) return false
  const gifts = {
    cushion: [
      'クッション、ふかふか！',
      '気持ちよくって、気づいたら朝だったよ。君に似合うと思って、空色の糸を選んだよ。',
      'thread'
    ],
    plant: [
      '小さな芽を見つけたよ',
      'きみの庭をのぞいたら、土がぽこっと盛り上がってたよ。きっともうすぐだね。',
      'seed1'
    ],
    fish: [
      '水辺の観察メモ',
      'あの子、光の粒を追いかけてたよね。今度は時間を変えて、違う魚にも会いに行こう。',
      'pearl'
    ],
    photo: [
      'きみが見つけた景色',
      '昨日の絵はがき、図書館の窓辺に飾りたいな。季節が変わったら同じ場所で撮ってみて。',
      'petal'
    ],
    visit: ['また会えたね', '街に新しいわたが流れ着いたよ。一緒に拾いに行こう。', 'cotton']
  }
  if (!s.mailDays.includes(s.day)) {
    const keys = Object.keys(s.activity).filter(k => gifts[k] && k !== 'visit')
    for (const k of keys.length ? keys : ['visit']) {
      const [subject, body, gift] = gifts[k]
      const nap = s.activity.cushion
      if (k === 'cushion' && nap?.friend && s.friends[nap.friend]) {
        const p = profile(nap.friend),
          swatch = (nap.color + 3 + (p.index % 3)) % 8
        const line =
          '「' +
          colors[nap.color] +
          '」のクッション、気持ちよくていつのまにか眠っちゃった。今度は「' +
          colors[swatch] +
          '」も似合いそう。糸と色見本を送るね。'
        const mail = letter(s, subject, line, p.name, gift)
        mail.swatch = swatch
        mail.cushion = nap.uid
      } else if (k === 'fish' && typeof s.activity.fish === 'string') {
        const id = s.activity.fish
        letter(
          s,
          subject,
          title(id) +
            'が泳いでいたところに、雲が映っていたよ。' +
            ['次は朝の池も見てみよう。', '夕方の水はどんな色かな。', '雨の音に集まる魚もいるんだって。'][
              index(id) % 3
            ],
          'わたぐもさん',
          gift
        )
      } else letter(s, subject, body, k === 'plant' ? 'つぼみさん' : 'わたぐもさん', gift)
    }
    s.mailDays.push(s.day)
  }
  s.day = t.day
  s.tasks = {}
  s.activity = {}
  s.today = {}
  s.slots = []
  s.noticed = {}
  return true
}
export function receive(s, id, n = 1) {
  if (!Object.hasOwn(allGoods, id)) throw Error('不明なアイテム ' + id)
  s.bag[id] = (s.bag[id] || 0) + n
  if (!s.seen.includes(id)) s.seen.push(id)
}
export function use(s, id, n = 1) {
  if (!(s.bag[id] >= n)) return false
  s.bag[id] -= n
  if (!s.bag[id]) delete s.bag[id]
  return true
}
export function earn(s, action, unique = null, once = false) {
  if (once && s.today[action]) return 0
  const bonus = unique && !s.first[unique] ? 2 : 0
  if (unique) s.first[unique] = true
  if (once) s.today[action] = true
  const points = 1 + bonus
  const old = s.points
  s.points += points
  s.coins += points * 10
  if (guided(s)) awardMilestones(s, old, receive, letter)
  else if (stages.some(p => old < p && s.points >= p)) {
    const n = stages.filter(p => p <= s.points).length
    if (n === 2) for (let i = 6; i < 9; i++) receive(s, 'plot' + i)
    letter(
      s,
      n === 4 ? '空の見晴らし台へ' : '新しいお店を開こう',
      n === 4
        ? '広場の北東に雲の階段が現れたよ。街の空を眺めに行こう。'
        : '街の思い出が増えたよ。メニューの「街づくり」から、新しいお店を選んでね。'
    )
  }
  recruitment.afterEarn?.(s, action, unique, letter)
  return points
}
export function grow(s, id, n) {
  const friend = s.friends[id],
    old = friend.points,
    p = profile(id)
  friend.points += n
  if (old < 16 && friend.points >= 16) {
    const gift = 'bond' + p.index
    receive(s, gift)
    letter(s, 'ふたりの小さなお話', p.voice + '　お礼に「' + title(gift) + '」を贈るね。', p.name)
  }
  if (old < 30 && friend.points >= 30) {
    letter(s, '大親友の絵はがき', 'あの日のこと、これからも覚えてるよ。' + p.voice, p.name)
    s.stamps.push(id)
  }
  return note(s, p.name + 'と仲良くなった！  ＋' + n)
}
// Both entry paths grant the same permanent souvenir, exactly once.
export function moveIn(s, id, subject, message) {
  if (Object.hasOwn(s.friends, id)) return false
  const p = profile(id)
  s.friends[id] = NPC(id)
  s.arrivals.push({ id, welcome: true })
  receive(s, 'gift' + p.index)
  letter(s, subject, message, p.name)
  return note(s, p.name + 'が街に来たよ！ 「' + p.gift + '」をもらった。')
}
export function claimMail(s, id) {
  const l = s.letters.find(o => o.id === id)
  if (!l || l.read) return false
  l.read = true
  if (l.gift) receive(s, l.gift)
  return true
}
export function buy(s, id, store) {
  if (!storeContents(store, s.day, s.book).includes(id)) return false
  const cost = price(id)
  if (s.coins < cost) return false
  s.coins -= cost
  receive(s, id)
  if (!s.book.includes(id)) {
    s.book.push(id)
    earn(s, 'buy:' + id, id)
  }
  return note(s, title(id) + 'を買ったよ')
}
export function sell(s, id) {
  const coins = sellPrice(id)
  if (!coins || ((s.worn.hat === id || s.worn.wrap === id) && s.bag[id] === 1) || !use(s, id)) return false
  s.coins += coins
  return note(s, title(id) + 'を売ったよ。＋' + coins + 'コイン')
}
export function craft(s, id) {
  const recipe = recipes[id]
  if (!recipe || !Object.entries(recipe).every(([key, n]) => s.bag[key] >= n)) return false
  for (const [key, n] of Object.entries(recipe)) use(s, key, n)
  receive(s, id)
  earn(s, 'make', id)
  return note(s, title(id) + 'ができた！')
}
export function found(s, id) {
  receive(s, id)
  earn(s, 'find', id)
  if (kind(id) === 'fish') s.activity.fish = id
  return note(s, title(id) + 'を見つけたよ')
}
export function plant(s, id, plot) {
  if (kind(id) !== 'seed' || s.garden.some(x => x.plot === plot) || !use(s, id)) return false
  s.garden.push({ plot, n: index(id), day: s.day, water: 0 })
  s.activity.plant = true
  earn(s, 'sow:' + plot, id, true)
  return note(s, title(id) + 'を植えたよ')
}
export function harvest(s, plot) {
  const row = s.garden.find(p => p.plot === plot)
  if (!row || s.day - row.day < 2) return false
  const n = row.n
  const rare = n < 5 && (s.day + plot + n * 7) % 12 < (row.water ? 5 : 1)
  const result = 'plant' + (rare ? 5 : n)
  s.garden = s.garden.filter(p => p.plot !== plot)
  receive(s, result, 2)
  receive(s, 'seed' + n)
  earn(s, 'harvest', result)
  return note(s, title(result) + 'を収穫！ 次の種や苗も手に入ったよ。')
}
export function talk(s, id) {
  const f = s.friends[id],
    p = profile(id)
  const gone = f.talk ? s.day - f.talk : 0
  f.met = true
  if (f.talk !== s.day) {
    f.days = (f.days || 0) + 1
    f.talk = s.day
    earn(s, 'talk:' + id, 'met:' + id)
    grow(s, id, 1)
  }
  if (gone > 6) return 'おかえり。今日もきみと会えてうれしいな。どこから散歩しようか。'
  if (gone && f.present && f.gift === s.day - 1)
    return 'きのうの' + title(f.present) + '、ありがとう。手に取ったときに、きみの顔が浮かんだよ。'
  const placed = s.layout.find(o => o.id === 'gift' + p.index)
  if (placed && f.days % 3 === 1)
    return (
      'あっ、「' +
      p.gift +
      '」を' +
      places[placed.area] +
      'に飾ってくれたんだね。あそこ、わたしのお気に入り。'
    )
  if (f.days % 3 === 2 || f.points === 16) return p.voice
  return conversation(s, id)
}
export function conversation(s, id) {
  const c = profile(id)
  const lines = [
    'こんなふわふわの道なら、どこまでも歩けそう。',
    '向こうの雲、焼きたてのパンに見えない？',
    'きみと話すの、今日の楽しみにしてたんだ。',
    '花に顔を近づけたら、くしゃみが出ちゃった。',
    '屋根の上の風をつかまえて、リボンにしてみたいな。',
    '今日はどんなものを見つけた？ あとで見せてね。',
    '足音でわかったよ。君が来るとすぐわかるんだ。',
    'ここの道、夕方になると金色に見えるよ。'
  ]
  const day = (s.day + c.index) % 5
  if (!day && s.layout.some(b => b.id === 'cushion'))
    return 'あのクッション、ふわふわでしあわせ。今度は並んで座ろうね。'
  if (day === 1) return title(favorite(id)) + 'が好きなんだ。あの手ざわり、たまらないよね。'
  if (day === 2 && s.friends[id].points >= 3) return c.voice
  return lines[(c.index + s.day) % lines.length]
}
export function requestItem(s, id) {
  const wanted = Object.keys(materials)[(profile(id).index + s.day) % 8]
  return permits(s, 'seek:' + wanted) ? wanted : 'cotton'
}
export function deliver(s, id, item, help = false) {
  const f = s.friends[id],
    field = help ? 'help' : 'gift'
  if (
    !f ||
    f[field] === s.day ||
    (help && requestItem(s, id) !== item) ||
    !['fish', 'bug', 'material', 'plant'].includes(kind(item)) ||
    !use(s, item)
  )
    return false
  f[field] = s.day
  if (!help) f.present = item
  earn(s, field + id, field + id)
  if (help) s.coins += 30
  return grow(s, id, help || item === favorite(id) ? 2 : 1)
}
export function birthdayIn(s, id) {
  // Assign a fixed month and day, including when a leap day passes.
  const day = new Date(s.day * 86400000),
    year = day.getUTCFullYear()
  const stamp = new Date(Date.UTC(2025, 0, 1 + ((profile(id).index * 137 + 77) % 365)))
  const date = y => Date.UTC(y, stamp.getUTCMonth(), stamp.getUTCDate()) / 86400000
  return (date(year) < s.day ? date(year + 1) : date(year)) - s.day
}
export function birthday(s, id) {
  return birthdayIn(s, id) === 0
}
export function celebrate(s, id) {
  const f = s.friends[id]
  if (!birthday(s, id) || f.birthday === s.day) return false
  f.birthday = s.day
  earn(s, 'birthday', id)
  return grow(s, id, 2)
}
export const buildingSlots = s => shopStages(s).filter(p => s.points >= p).length - s.built.length
export function unlock(s, id) {
  if (!['tailor', 'florist', 'decor'].includes(id) || s.built.includes(id) || buildingSlots(s) < 1)
    return false
  s.built.push(id)
  receive(s, id)
  return note(s, title(id) + 'を受け取ったよ。好きな場所に置こう！')
}
export function placed(id, area, x, z, a = 0, variant = 0) {
  const special = id.startsWith('gift') || id.startsWith('bond')
  return {
    uid: uid(),
    id,
    type: 'furniture',
    area,
    x,
    z,
    a,
    variant: special ? index(id) % 8 : variant,
    scale: 1,
    r: furnitureRadius(furnitureStyle(id))
  }
}
export function commitLayout(s, item, friend = 'g0') {
  const prev = s.layout.find(o => o.uid === item.uid)
  if (!prev && !use(s, item.id)) return false
  if (prev) Object.assign(prev, item)
  else s.layout.push(item)
  if (item.id === 'cushion')
    s.activity.cushion = { uid: item.uid, color: item.variant, friend: s.friends[friend] ? friend : 'g0' }
  const stamp = [
    'put',
    item.id,
    item.area,
    item.x.toFixed(1),
    item.z.toFixed(1),
    item.variant,
    item.a.toFixed(2)
  ].join(':')
  if (!s.traits[stamp]) {
    earn(s, stamp, 'build:' + item.id)
    s.traits[stamp] = true
  }
  return note(s, title(item.id) + 'を置いたよ')
}
export function storeItem(s, key) {
  const i = s.layout.findIndex(o => o.uid === key)
  if (i < 0) return false
  const item = s.layout.splice(i, 1)[0]
  receive(s, item.id)
  return note(s, title(item.id) + 'をしまったよ')
}
export function seasonal(s, season) {
  const id = 'season' + season
  if (!s.seen.includes(id)) receive(s, id)
  earn(s, 'festival:' + season, id, true)
  return note(s, '季節の思い出「' + title(id) + '」')
}
export function water(s, plot) {
  const row = s.garden.find(p => p.plot === plot)
  if (!row || row.water === s.day || s.day - row.day >= 2) return false
  row.water = s.day
  earn(s, 'water:' + plot, 'water', true)
  return note(s, 'お水をあげたよ。どんな色に育つかな。')
}
export function observe(s, id, t) {
  const key = id + '-' + t.season + '-' + t.period
  const fresh = !s.observations[key]
  s.observations[key] = true
  if (!s.seen.includes(id)) s.seen.push(id)
  const gained = earn(s, 'observe:' + key, 'obs:' + key, true)
  return note(
    s,
    title(id) + (fresh ? 'の発見を図鑑に追加したよ' : gained ? 'を観察したよ' : 'の観察メモを読んだよ')
  )
}
export function recordShot(s, id, area, period, subject) {
  const mark = 'shot:' + area + ':' + period + ':' + subject
  const points = earn(s, mark, mark, true)
  s.album.unshift({ id, area, day: s.day, period, subject })
  s.activity.photo = true
  return points
}
