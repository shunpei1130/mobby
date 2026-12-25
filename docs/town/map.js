import { plaza } from './edition.js'
import { studioArea } from './maker-model.js'
// A world unit is roughly half the height of Mobby. North is -z.
export const houses = [
  { id: 'school', x: 0, z: -6.62, a: 0 },
  { id: 'love', x: -5.13, z: -3.28, a: 0.45 },
  { id: 'stan', x: 5.13, z: -3.28, a: -0.45 },
  { id: 'renai', x: -5.14, z: 3.64, a: 0.52 },
  { id: 'night', x: 5.14, z: 3.64, a: -0.52 }
].map(o => ({ ...o, ...plaza.buildings[o.id], type: plaza.type, r: 1.52 }))
export const places = {
  plaza: plaza.name,
  atelier: 'キーホルダーハウス',
  press: 'ブックハウス',
  garden: '花と果物の庭',
  market: 'こもれび商店街',
  woods: 'わた雲の森',
  beach: '星砂の浜辺',
  trip: '季節の雲の庭',
  room: '自分の家',
  loft: '屋根裏のアトリエ',
  stroll: '月明かりの小道',
  lookout: '空の見晴らし台'
}
export const studioDoors = ['atelier', 'press'].map((id, i) => ({
  id, type: 'studio', name: places[id], x: i ? 2.1 : -2.1, z: -4.3, r: 1.34, a: i ? -.21 : .21
}))
export const roomStands = [
  { id: 'realbox', type: 'stand', name: '現実世界へBOX', x: 3.35, z: 1.2, a: -.26, r: 1.08 },
  { id: 'display', type: 'stand', name: 'かざり棚', x: -3.65, z: .58, a: .27, r: 1.09 }
]
const counters = (ids,labels) => ids.map((id,i) => ({
  id, name:labels[i], type:'counter', x:i?2.6:-2.6, z:-.763, a:i?-.203:.203, r:1.344
}))
export const roomCounters = {
  atelier: counters(['draw','shelf'], ['工房','市場棚']),
  press: counters(['editBook','read'], ['編集机','本棚'])
}
const plazaDoors = [...houses, ...studioDoors]
export const fixtures = area => area === 'plaza' ? plazaDoors : area === 'room' ? roomStands : roomCounters[area] || []
export const doorLike = o => o.type === plaza.type || o.type === 'studio' || o.type === 'stand' || o.type === 'counter' || !!buildingNames[o.id]
export const edges = {
  atelier: [['plaza', 0, 4.77]],
  press: [['plaza', 0, 4.77]],
  plaza: [
    ['garden', -8.64, 0],
    ['market', 8.64, 0],
    ['woods', -3.63, -8.46],
    ['beach', 0, 8.95],
    ['lookout', 3.63, -8.46, 180]
  ],
  garden: [['plaza', 8.64, 0]],
  market: [['plaza', -8.64, 0]],
  woods: [['plaza', 0, 8.95]],
  beach: [
    ['plaza', 0, -8.89],
    ['trip', 0, 7.1],
    ['stroll', -7.83, 2.34, 80]
  ],
  trip: [['beach', 0, 8.95]],
  room: [
    ['plaza', 0, 4.77],
    ['loft', 4.8, -3.7, 30]
  ],
  loft: [['room', 0, 4.77]],
  stroll: [['beach', 0, 8.95]],
  lookout: [['plaza', 0, 8.95]]
}
export const routes = (area, points = 0) =>
  edges[area]
    .filter(a => !a[3] || points >= a[3])
    .map(([id, x, z]) => ({ id, x, z, type: 'exit', name: places[id], r: 0 }))
export const required = { loft: 30, stroll: 80, lookout: 180 }
export const indoors = area => area === 'room' || area === 'loft' || studioArea(area)
export const initialFurniture = [
  ['plaza', 'fountain', 0, -0.22],
  ['plaza', 'lamp', -2.51, 3.21],
  ['plaza', 'lamp', 2.51, 3.21, 2],
  ['plaza', 'lamp', -2.81, 0.94],
  ['plaza', 'lamp', 2.81, 0.94, 2],
  ['plaza', 'bench', 3.215, -1.77],
  ['plaza', 'bench', -3.215, -1.77],
  ['plaza', 'flowers', -2.57, 4.38],
  ['plaza', 'flowers', 2.57, 4.38],
  ...Array.from({ length: 6 }, (_, i) => [
    'garden',
    'plot' + i,
    ((i % 3) - 1) * 2.67,
    Math.floor(i / 3) * 2.32 - 0.62
  ]),
  ['plaza', 'home', 3.53, 7.3, -0.573, 0, 0.86],
  ['plaza', 'hedge', -2.74, 5.49],
  ['plaza', 'hedge', 2.74, 5.49],
  ['plaza', 'hedge', 5.85, 1.72],
  ['plaza', 'hedge', -5.85, 1.72],
  ['plaza', 'fence', -4.31, 6.51, -0.28],
  ['garden', 'fence', -1.74, -5.26],
  ['plaza', 'fence', -6.78, 1.58, 0.49],
  ['plaza', 'fence', 6.78, 1.58, -0.49],
  ['garden', 'bench', -4.9, -3.6],
  ['market', 'library', -4.65, -3.75],
  ['market', 'app', 0, -6],
  ['market', 'mail', 4.65, -3.75],
  ['market', 'sns', -5.3, 2.6],
  ['market', 'stall', 0, -1.45],
  ['woods', 'bench', -4, 1.4],
  ['room', 'bed', -3.48, -3],
  ['room', 'table', 2.57, -2.88],
  ['room', 'stool', 2.57, -1.423, 0, 1],
  ['room', 'rug', 0, 0.36, 0, 1],
  ['room', 'plant', -5.12, -2.195],
  ['room', 'shelf', -0.57, -4.226, 0, 4],
  ['loft', 'shelf', -4.192, -3.491],
  ['loft', 'piano', 0.569, -3.547, 0, 2],
  ['loft', 'lantern', 2.24, -3.71, 0, 3]
]
export const buildingNames = {
  home: '自分の家',
  library: '図書館',
  mail: '郵便局',
  app: 'ゲームセンター',
  sns: '掲示板',
  stall: '空の屋台',
  tailor: '仕立て屋',
  florist: '花屋',
  decor: '家具屋'
}
export function furnitureRadius(key) {
  if (
    [
      'rainbow',
      'stage',
      'books',
      'bread',
      'plane',
      'chalk',
      'newspaper',
      'board',
      'window',
      'doublecushion',
      'desk',
      'dresser',
      'telephone',
      'umbrella'
    ].includes(key)
  )
    return 0.82
  if (key === 'hedge') return 0.21
  if (key === 'bench' || key.startsWith('plot')) return 0.68
  if (key === 'sns') return 0.68
  if (key === 'stall') return 1.05
  if (buildingNames[key]) return 1.48
  if (key === 'fountain') return 1.48
  if (['bed', 'table', 'sofa', 'tree', 'fruit', 'tent', 'swing', 'shelf', 'piano'].includes(key))
    return 0.84
  if (['flowers', 'rug', 'path', 'mat', 'shell', 'starpath', 'patch'].includes(key)) return 0
  return 0.395
}
// The stream bends around the north-east embankment behind the fishing hole.
export const streamX = z => 3.71 + (-z - 5.32) * 0.359 + 0.303 * Math.sin(-z * 1.37)
export function inBounds(area, x, z, pad = 0) {
  if (!Number.isFinite(x + z)) return false
  if (indoors(area)) return Math.abs(x) <= 6 - pad && Math.abs(z) <= 5.35 - pad
  if ((x / ((area === 'plaza' ? 9.63 : 9.72) - pad)) ** 2 + (z / (10.08 - pad)) ** 2 > 1) return false
  if (area === 'beach' && z > 7.62 - pad) return false
  if (
    area === 'woods' &&
    (Math.hypot(x - 3.56, z + 2.66) < 3.32 + pad ||
      (z < -5.408 + pad && Math.abs(x - streamX(z)) < 0.889 + pad))
  )
    return false
  return true
}
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function walkable(area, blocks, x, z, pad = 0.36) {
  return (
    inBounds(area, x, z, pad) &&
    !blocks.some(b => b.r > 0 && (x - b.x) ** 2 + (z - b.z) ** 2 < (b.r + pad) ** 2)
  )
}
// Test the whole step. A diagonal can graze a round corner between grid points.
export function clearStep(area, blocks, from, to, pad = 0.36) {
  const dx = to.x - from.x,
    dz = to.z - from.z,
    d2 = dx * dx + dz * dz
  function grazes(x, z, r) {
    const u = d2 ? Math.max(0, Math.min(1, ((x - from.x) * dx + (z - from.z) * dz) / d2)) : 0
    return (x - from.x - dx * u) ** 2 + (z - from.z - dz * u) ** 2 < (pad + r) ** 2
  }
  if (!inBounds(area, to.x, to.z, pad)) return false
  if (area === 'woods') {
    if (grazes(3.56, -2.66, 3.32)) return false
    const count = Math.ceil(Math.sqrt(d2) / 0.12)
    for (let i = 1; i < count; i++)
      if (!inBounds(area, from.x + (dx * i) / count, from.z + (dz * i) / count, pad)) return false
  }
  for (const o of blocks) if (o.r > 0 && grazes(o.x, o.z, o.r)) return false
  return true
}
function smooth(area, blocks, from, path) {
  const result = []
  for (let i = 0; i < path.length; ) {
    let end = Math.min(i + 5, path.length - 1)
    while (end > i && !clearStep(area, blocks, from, path[end])) end--
    from = path[end]
    result.push(from)
    i = end + 1
  }
  return result
}
export function pathfind(area, blocks, from, to, radius = 0.45) {
  if (!Number.isFinite(to.x + to.z)) return null
  const step = 0.45
  const key = (x, z) => (x + 50) * 128 + z + 50
  const origin = { x: from.x, z: from.z, i: 0, j: 0, prev: null }
  const queue = [origin],
    seen = new Set([key(0, 0)])
  const offsets = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
    [-1, -1]
  ]
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i]
    if (distance(cur, to) <= radius) {
      const path = []
      for (let n = cur; n.prev; n = n.prev) path.push({ x: n.x, z: n.z })
      return smooth(area, blocks, from, path.reverse())
    }
    for (const [di, dj] of offsets) {
      const a = cur.i + di,
        b = cur.j + dj,
        id = key(a, b)
      if (seen.has(id)) continue
      const x = from.x + a * step,
        z = from.z + b * step
      if (!clearStep(area, blocks, cur, { x, z })) continue
      seen.add(id)
      queue.push({ x, z, i: a, j: b, prev: cur })
    }
  }
  return null
}
export function nearestFree(area, blocks, where) {
  for (let r = 0; r < 24; r += 0.36)
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16,
        x = where.x + Math.sin(a) * r,
        z = where.z + Math.cos(a) * r
      if (walkable(area, blocks, x, z, 0.42)) return { x, z }
    }
  return null
}
export function entrance(b) {
  const a = b.a || 0
  return { x: b.x + Math.sin(a) * (b.r + 0.71), z: b.z + Math.cos(a) * (b.r + 0.71) }
}
export function startPoint(area) {
  return { x: 0, z: area === 'plaza' ? 5.96 : indoors(area) ? 3.75 : 4.36 }
}
export function placementError(area, blocks, moving, player, points = 0) {
  if (studioArea(area)) return '飾りつけは自分の家や広場で楽しもう'
  const { x, z, r } = moving,
    margin = Math.max(0.35, r)
  if (!inBounds(area, x, z, margin + 0.22)) return 'もう少し内側に置いてね'
  if (indoors(area) && buildingNames[moving.id]) return '建物は外に置いてね'
  if (indoors(area) && (['tree', 'fruit', 'patch'].includes(moving.id) || moving.id.startsWith('plot')))
    return 'お庭や広場に植えてね'
  if (blocks.some(b => distance(b, moving) < Math.max(b.r, 0.19) + margin + 0.04))
    return 'ほかのものと重なっているよ'
  if (r && player && distance(moving, player) < r + 0.49) return 'もびりんから少し離してね'
  const targets = routes(area, Infinity),
    all = [...blocks, moving]
  const buildings = all.filter(doorLike)
  const spawn = startPoint(area)
  if (r && distance(spawn, moving) < r + 0.5) return '街の入口をあけておこう'
  if (buildings.some(b => !walkable(area, all, entrance(b).x, entrance(b).z, 0.375)))
    return '玄関の前はあけておこう'
  if (!r) return ''
  if (targets.some(t => distance(t, moving) < r + 0.82)) return '通り道をあけておこう'
  for (const point of [...buildings.map(entrance), ...targets, ...(player ? [player] : [])]) {
    if (!pathfind(area, all, spawn, point, 0.51)) return '通り抜けられる道を残してね'
  }
  return ''
}
