import { opens, studioArea } from './maker-model.js'
// Only new sessions opt in. Existing towns keep all their doors and belongings.
// No real-time gates. A player who takes a different route earns the same keys.
export const milestones = [
  [4, '雲の工房', 'craft', '空のわたで、ふかふかのクッションを作ろう。'],
  [7, '広場の新しい2軒', 'stan', 'キーホルダーと雑誌。好きなほうの家を先に開けよう。'],
  [10, 'カメラと写真館', 'photo', 'お気に入りのひとときをアルバムに残そう。'],
  [13, '自分の家', 'home', '自分の家と、ものづくりの家が2軒とも開いたよ。BOXも見てね。'],
  [18, '花と果物の庭', 'seed', '種と苗が届いたよ。畑にまいたり、虫を探したりしよう。'],
  [23, 'わた雲の森', 'fish', '釣りざおを持って、森の池をのぞいてみよう。'],
  [27, 'こもれび商店街', 'shop', 'お店を選んで、好きな場所に建てよう。道や服も選べるよ。'],
  [30, '屋根裏のアトリエ', 'home', '家の上に、もうひと部屋できたよ。畑も3つ増えたよ。'],
  [38, '星砂の浜辺', 'walk', '波打ち際で貝を拾ったり、海の魚に出会ったりしよう。'],
  [44, 'お祭りの家', 'stan', '噴水のそばで、季節のお祭りが始まったよ。'],
  [52, '季節の雲の庭', 'cloud', '浜辺の船に乗って、雲の庭へおでかけしよう。'],
  [55, '2軒目のお店', 'shop', '新しいお店をもう1軒、街に迎えられるよ。'],
  [80, '月明かりの小道', 'night', '浜辺から小道へ行けるよ。3軒目のお店も選べるよ。'],
  [180, '空の見晴らし台', 'map', '広場の北東に雲の階段が現れたよ。街を眺めに行こう。']
]
const gates = {
  room: 13, garden: 18, woods: 23, market: 27, loft: 30,
  beach: 38, trip: 52, stroll: 80, lookout: 180
}
const venues = { school: 13, love: 4, stan: 18, renai: 10, night: 44 }
const recipes = { cushion: 4, flowers: 18, bench: 23, lamp: 23, lantern: 23, hat0: 27, wrap4: 27, rug: 27 }
const actions = {
  craft: 4, recipe: 4, make: 4, bag: 4, tourCraft: 4, weave: 4, tourPlace: 4,
  map: 13, scrap: 13, playMenu: 18,
  camera: 10, album: 10, napCamera: 10, friends: 10, birthdays: 13,
  help: 13, gift: 13, give: 13, fulfill: 13, sell: 13, build: 13, selectPiece: 13, layout: 13,
  myHome: 13, roomDecor: 13, homeStyle: 13, move: 13, putAway: 13,
  plots: 18, sowAt: 18, field: 18, sow: 18, collection: 18,
  unlock: 27, wardrobe: 27, wear: 27, shop: 27, stock: 27, offer: 27, buy: 27,
  fitting: 27, paving: 27, events: 44, trip: 52
}

export const guided = s => s?.journey === 1
export const ready = (s, at) => !guided(s) || s.points >= at
export const unlocked = (s, area) => studioArea(area) ? opens(s, area) : ready(s, gates[area] || 0)
export const knownRecipe = (s, id) => ready(s, recipes[id] || 38)
export const journeyLevel = s => guided(s) ? milestones.filter(([at]) => at <= s.points).length : 0
export const nextMilestone = s => guided(s) && milestones.find(([at]) => at > s.points)
export const shopStages = s => guided(s) ? [27, 55, 80] : [8, 30, 80]

export function beginJourney(s) {
  s.journey = 1
  for (const id of ['seed0', 'seed1', 'seed6']) delete s.bag[id]
  s.seen = s.seen.filter(id => !['seed0', 'seed1', 'seed6'].includes(id))
  return s
}

export function awardMilestones(s, old, receive, letter) {
  for (const [at, name, , line] of milestones) {
    if (old >= at || s.points < at) continue
    if (at === 18) for (const id of ['seed0', 'seed1', 'seed6']) receive(s, id)
    if (at === 30) for (const id of ['plot6', 'plot7', 'plot8']) receive(s, id)
    if (at >= 13) letter(s, name + 'がひらいたよ', line, 'わたぐもさん')
  }
}

export function visibleInTown(s, o) {
  if (!guided(s)) return true
  if (o.type === 'exit') return unlocked(s, o.id)
  if (o.type === 'venue') {
    if (o.id === 'school' && s.letters.some(m => m.guest)) return true
    return ready(s, venues[o.id] || 0)
  }
  return o.id !== 'home' || ready(s, 13)
}

export function usable(s, o) {
  if (!guided(s)) return true
  if (o.id === 'fountain') return ready(s, 44)
  if (o.type === 'furniture' && o.id !== 'cushion') return ready(s, 13)
  return visibleInTown(s, o)
}

export function permits(s, cmd) {
  if (!guided(s) || !cmd) return true
  const [key, arg = ''] = cmd.split(':')
  if ((key === 'bag' || key === 'friends') && Object.keys(s.friends).length > 3) return true
  if (key === 'go' || key === 'layout') {
    if (!unlocked(s, arg)) return false
  }
  if (key === 'seek') {
    if (/^fish/.test(arg)) return ready(s, Number(arg.slice(4)) >= 6 ? 38 : 23)
    if (/^bug/.test(arg)) return ready(s, Number(arg.slice(3)) >= 6 ? 23 : 18)
    return ready(s, { petal: 18, honey: 18, wood: 23, crystal: 23, shell: 38, pearl: 38 }[arg] || 0)
  }
  if ((key === 'recipe' || key === 'make') && arg && !knownRecipe(s, arg)) return false
  if (key === 'visitHome' && s.letters.some(m => m.guest)) return true
  if (key === 'visitHome') return ready(s, 13)
  return ready(s, actions[key] || 0)
}

export function nextActivity(s) {
  if (!guided(s)) return null
  const p = s.points
  if (p >= 7 && p < 13 && !s.studio?.first) return ['makerDoors', '最初の1軒を選ぶ', 'stan', '噴水の向こうにおいで']
  if (p < 10) return ['seek:cotton', 'わたを探す', 'cloud', '広場を歩いてみよう']
  if (p < 13) return ['camera', '写真を残す', 'photo', 'もうすぐ自分の家ができるよ']
  if (p < 18) return s.home.name === '自分の家'
    ? ['myHome', '家の鍵を使う', 'home', '自分の家ができたよ']
    : ['find:g0', 'おしゃべりする', 'friend', 'わたぐもさんに会おう']
  if (p < 23) return s.garden.length
    ? ['seek:bug0', '虫を探す', 'bug', 'お庭に行ってみよう']
    : ['plots', '種をまく', 'seed', '花と果物の庭がひらいたよ']
  if (p < 27) return ['seek:fish0', '釣りをする', 'fish', 'わた雲の森がひらいたよ']
  if (p < 30) return ['build', 'お店を選ぶ', 'shop', '商店街がひらいたよ']
  if (p < 38) return ['go:loft', '屋根裏に行く', 'home', 'アトリエができたよ']
  if (p < 44) return ['seek:shell', '貝を拾う', 'walk', '星砂の浜辺がひらいたよ']
  if (p < 52) return ['events', 'お祭りに行く', 'stan', '広場で季節の遊びができるよ']
  return null
}
