import { characters } from './residents.js'
import { buildingNames } from './map.js'
export const materials = {
  cotton: '空のわた',
  wood: 'こもれびの枝',
  pearl: '雲のしずく',
  thread: '虹の糸',
  petal: '花びら',
  crystal: '星のかけら',
  shell: 'さくら貝',
  honey: '花のみつ'
}
export const furnishings = {
  cushion: '雲のクッション',
  bench: '木陰のベンチ',
  lamp: 'はちみつ街灯',
  fountain: '真珠の噴水',
  flowers: '小さな花畑',
  tree: 'まんまるの木',
  fence: '木の柵',
  bed: 'お昼寝ベッド',
  table: 'ティーテーブル',
  stool: '丸いスツール',
  sofa: 'マシュマロソファ',
  piano: '森のピアノ',
  plant: '窓辺の鉢植え',
  vase: '花びらの花瓶',
  shelf: '絵はがき棚',
  rug: '星のラグ',
  path: '石畳',
  starpath: '星のタイル',
  mat: 'ハートのマット',
  swing: 'ふたりのブランコ',
  tent: 'おやすみテント',
  drum: 'パレードの太鼓',
  clock: '木の時計',
  cup: 'ホットミルク',
  cake: 'いちごケーキ',
  mailbox: 'ことりのポスト',
  rainbow: '虹のアーチ',
  lantern: '夜ふかしランタン',
  snowman: 'わた雪だるま',
  gramophone: '空色の蓄音機'
}
export const colors = ['いちご', 'ミント', 'すみれ', 'はちみつ', '青空', 'バニラ', '若葉', '桃']
export const clothes = {
  hat0: '夕焼けリボン',
  hat1: 'わかばの帽子',
  hat2: 'うさぎの耳',
  hat3: 'おひさま王冠',
  hat4: 'ラムネキャップ',
  hat5: 'しろつめ草',
  hat6: '若草のベレー',
  hat7: 'こぐまの耳',
  hat8: '好きのアンテナ',
  hat9: '一番星のピン',
  hat10: '夜空の三日月',
  hat11: '名探偵ハット',
  wrap0: 'いちごマフラー',
  wrap1: 'ミントスカーフ',
  wrap2: 'あじさいの襟',
  wrap3: 'レモンの襟巻き',
  wrap4: '青空のストール',
  wrap5: 'ミルクマフラー'
}
export const hats = [
  'bow',
  'leaf',
  'ears',
  'crown',
  'cap',
  'flower',
  'beret',
  'bear',
  'heart',
  'star',
  'moon',
  'detective'
]
export const fish = [
  'あわ玉メダカ',
  'わた雲フナ',
  'こもれびゴイ',
  'くりーむナマズ',
  'にじいろマス',
  '月のドジョウ',
  'しお風アジ',
  '星砂カレイ',
  'さくらダイ',
  'しずくフグ',
  'はね雲トビウオ',
  '宵のクラゲ'
]
export const bugs = [
  '蜜色ちょう',
  '花まるテントウ',
  'ぽんぽんバチ',
  'しずくトンボ',
  '夢色モルフォ',
  '月あかりガ',
  '木の実ゾウムシ',
  '若葉バッタ',
  'ブローチカナブン',
  '雨宿りカタツムリ',
  '風鈴ゼミ',
  '星くずホタル'
]
export const plants = [
  '白いマーガレット',
  '桜色チューリップ',
  '星のひまわり',
  'わた雲すみれ',
  '水色アネモネ',
  '虹色ダリア',
  '朝つゆリンゴ',
  '夕焼けミカン',
  'ふわ桃'
]
export const seasons = ['春', '夏', '秋', '冬']
export const festivals = ['花びら交換会', '雲の灯籠流し', '木の実の音楽会', '星あかりの夜']
export const keepsakes = ['花かんむりの輪', 'ほたる灯籠', 'どんぐりの太鼓', '星雪のツリー']
export const times = ['朝', '昼', '夕方', '夜']
export const weathers = ['晴れ', 'くもり', '雨', '雪']
export const recipes = {
  cushion: { cotton: 2, thread: 1 },
  bench: { wood: 3 },
  flowers: { petal: 2, honey: 1 },
  lamp: { wood: 2, honey: 2 },
  shelf: { wood: 2, pearl: 1 },
  vase: { petal: 2, pearl: 1 },
  hat0: { thread: 2, petal: 2 },
  wrap4: { cotton: 1, thread: 2 },
  starpath: { shell: 1, crystal: 1 },
  lantern: { crystal: 2, wood: 1 },
  rug: { cotton: 2, thread: 2 },
  rainbow: { pearl: 1, thread: 2, shell: 1 }
}
export const allGoods = {
  bookmark: 'お花のしおり',
  hedge: '花の生け垣',
  ...buildingNames,
  ...materials,
  ...furnishings,
  ...clothes
}
for (const [prefix, arr] of Object.entries({ fish, bug: bugs, plant: plants, season: keepsakes })) {
  arr.forEach((name, i) => {
    allGoods[prefix + i] = name
    if (prefix === 'plant') allGoods['seed' + i] = name + (i < 6 ? 'の種' : 'の苗')
  })
}
for (const p of Object.values(characters)) {
  allGoods['gift' + p.index] = p.gift
  allGoods['bond' + p.index] =
    p.name.replace('モビー', '') +
    'の思い出' +
    ['チェア', '時計', 'ランプ', 'ピアノ', 'ソファ'][p.index % 5]
}
for (let i = 0; i < 9; i++) allGoods['plot' + i] = '小さな畑 ' + (i + 1)
export const title = id => allGoods[id] || id
export function kind(id) {
  if (materials[id]) return 'material'
  if (
    id === 'bookmark' ||
    id.startsWith('plot') ||
    id === 'hedge' ||
    furnishings[id] ||
    buildingNames[id] ||
    /^(gift|bond|season)/.test(id)
  )
    return 'furniture'
  if (clothes[id]) return 'clothes'
  return id.replace(/[0-9]+$/, '')
}
export const index = id => Number(id.match(/\d+$/)?.[0] || 0)
// Explicit shape assignments keep names, models and placement clearances aligned.
export const giftStyles = [
  'spot flag mirror drum newspaper bench chalk vane lantern desk spool frame clock books testtube reading',
  'poster basket tree window frame bread doublecushion mailbox album stool clock chest camera dresser cards telephone',
  'sofa plane lantern album mailbox clock stool cups rainbow lantern switch heart chest stall windmill vase',
  'telescope lightbaton stool gramophone bell board shelf books crown album frame tree flag books globe dome',
  'vase starlight heart umbrella bow mirror vase beacon flag mailbox basket cushion atlas books stool lantern',
  'chandelier stage flag desk stool sofa flag mirror table vase candle frame pearlLamp stool cups cushion',
  'stool shelf lamp'
].flatMap(row => row.split(' '))
export const furnitureStyle = id => {
  const n = index(id)
  if (id.startsWith('plot')) return 'plot'
  if (id.startsWith('bond')) return ['stool', 'clock', 'lamp', 'piano', 'sofa'][n % 5]
  if (id.startsWith('season')) return ['flowers', 'lantern', 'drum', 'fir'][n]
  if (id.startsWith('gift')) return giftStyles[n]
  return id
}
export function price(id) {
  if (kind(id) === 'seed') return 10
  if (materials[id]) return 20
  if (clothes[id]) return 100
  if (['path', 'starpath', 'mat', 'fence', 'cup', 'flowers', 'cake', 'vase', 'rug'].includes(id)) return 40
  return 150 + 50 * (Object.keys(furnishings).indexOf(id) % 4)
}
export function sellPrice(id) {
  const group = kind(id)
  if (['bug', 'fish'].includes(group)) return [20, 20, 20, 60, 100, 60][index(id) % 6]
  if (group === 'plant') return index(id) === 5 ? 60 : 20
  if (materials[id]) return 10
  if (recipes[id]) return Math.floor(Object.values(recipes[id]).reduce((x, y) => x + y) * 6)
  if (furnishings[id] || clothes[id]) return Math.floor(price(id) / 3)
  return 0
}
export const seeds = [0, 1, 2, 3, 4, 6, 7, 8].map(i => 'seed' + i)
export const shopStock = day => {
  const furniture = Object.keys(furnishings),
    wear = Object.keys(clothes)
  return [0, 1, 2, 3]
    .map(i => furniture[(day * 7 + i * 7) % 30])
    .concat([0, 1].map(i => wear[(day * 5 + i * 5) % 18]))
}
export const storeContents = (id, day, book) => {
  const basic = Object.keys(materials)
  if (id === 'tailor') return Object.keys(clothes)
  if (id === 'decor') return Object.keys(furnishings)
  if (id === 'florist') return [...seeds, 'flowers', 'tree', 'plant', 'vase']
  if (id === 'catalog') return book.filter(x => furnishings[x] || clothes[x])
  return [...shopStock(day), ...basic, ...seeds]
}
export function habitat(id) {
  const i = index(id),
    fish = id.startsWith('fish')
  const area = fish ? (i < 6 ? '森の池' : '浜辺') : i < 6 ? '広場・庭' : '森・雲の庭'
  const tag = [
    'いつでも',
    'いつでも',
    'いつでも',
    '雨か雪の日',
    ['春', '夏', '秋', '冬'][(fish ? 0 : 2) + Math.floor(i / 6)],
    '夕方・夜'
  ][i % 6]
  return area + '・' + tag
}
export function candidates(type, area, time) {
  const start = (type === 'fish' ? area === 'beach' : ['woods', 'trip'].includes(area)) ? 6 : 0
  const list = [0, 1, 2]
  if (time.weather >= 2) list.push(3)
  if (time.season === (type === 'fish' ? 0 : 2) + start / 6) list.push(4)
  if (time.period >= 2) list.push(5)
  return list.map(n => type + (start + n))
}
