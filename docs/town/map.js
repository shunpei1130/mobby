import { plaza } from './edition.js'
import { studioArea } from './maker-model.js'
// A world unit is roughly half the height of Mobby. North is -z.
// The plaza is one continuous island. All distances use the same world units
// as furniture, so a larger island doesn't make the character or the doors taller.
export const islandRadius = 15.2
export const bridge = { z: 7.72, halfWidth: 1.48, halfLength: 1.59 }
export const waterHalfWidth = 1.02
export function riverZ(x) {
  const bank = Math.max(0, Math.abs(x) - bridge.halfWidth)
  return bridge.z + Math.sign(x) * 0.46 * Math.sin(bank * 0.89) - 0.016 * bank * bank
}
// Keep both ramps clear even when a player lays down a rug or a path tile.
export const onBridge = (x, z, pad = 0) =>
  Math.abs(x) < bridge.halfWidth + pad && Math.abs(z - bridge.z) < bridge.halfLength + pad
export function bridgeLift(area, x, z) {
  if (area !== 'plaza' || Math.abs(x) > bridge.halfWidth) return 0
  const ramp = (bridge.halfLength - Math.abs(z - bridge.z)) / 0.31 + 0.5
  return 0.115 * Math.max(0, Math.min(1, ramp))
}
export const houses = [
  { id: 'school', x: 0, z: -9.55, a: 0 },
  { id: 'love', x: -6.92, z: -8.45, a: 0.44 },
  { id: 'stan', x: 6.66, z: -8.75, a: -0.36 },
  { id: 'renai', x: -9.17, z: 3.09, a: 0.91 },
  { id: 'night', x: 9.18, z: 3.42, a: -0.82 }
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
  id, type: 'studio', name: places[id], x: i ? 7.18 : -7.38, z: i ? -2.29 : -2.61, r: 1.34, a: i ? -.54 : .49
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
    ['garden', -13.17, -0.38],
    ['market', 13.17, -0.38],
    ['woods', -4.25, -12.67],
    ['beach', 1.22, 13.45],
    ['lookout', 4.25, -12.67, 180]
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
  ['plaza', 'lamp', -3.72, 4.37],
  ['plaza', 'lamp', 3.72, 4.37, 2],
  ['plaza', 'lamp', -5.33, -1.08],
  ['plaza', 'lamp', 5.29, -0.93, 2],
  ['plaza', 'bench', 3.56, -2.48, -0.24],
  ['plaza', 'bench', -3.56, -2.48, 0.24],
  ['plaza', 'flowers', -4.48, 4.69],
  ['plaza', 'flowers', 4.48, 4.69],
  ...Array.from({ length: 6 }, (_, i) => [
    'garden',
    'plot' + i,
    ((i % 3) - 1) * 2.67,
    Math.floor(i / 3) * 2.32 - 0.62
  ]),
  ['plaza', 'home', -4.38, 10.57, 0.49, 0, 0.92],
  ['plaza', 'hedge', -5.23, 5.21],
  ['plaza', 'hedge', 5.23, 5.21],
  ['plaza', 'hedge', 8.98, 0.56],
  ['plaza', 'hedge', -8.98, 0.56],
  ['plaza', 'fence', -5.01, 12.29, 0.23],
  ['garden', 'fence', -1.74, -5.26],
  ['plaza', 'fence', -9.95, 0.42, 0.08],
  ['plaza', 'fence', 9.95, 0.42, -0.08],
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
  if (area === 'plaza') {
    if (x * x + z * z > (islandRadius - 1.02 - pad) ** 2) return false
    if (z < 3.7 - pad || z > 9.6 + pad || Math.abs(x) <= bridge.halfWidth - pad) return true
    if (onBridge(x, z, pad)) return false
    return Math.abs(z - riverZ(x)) >= waterHalfWidth + pad * 1.14
  }
  if ((x / (9.72 - pad)) ** 2 + (z / (10.08 - pad)) ** 2 > 1) return false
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
// Clip the step to the length of the bridge, then test both rails. Sampling
// alone can miss a few centimetres of railing at either end of a diagonal.
function crossesRail(from, dx, dz, pad) {
  const reach = bridge.halfLength + pad
  let start = 0, end = 1
  if (dz === 0) {
    if (Math.abs(from.z - bridge.z) >= reach) return false
  } else {
    const mid = (bridge.z - from.z) / dz, span = reach / Math.abs(dz)
    start = Math.max(0, mid - span)
    end = Math.min(1, mid + span)
    if (start >= end) return false
  }
  const a = from.x + dx * start, b = from.x + dx * end
  const left = Math.min(a, b), right = Math.max(a, b)
  const inner = bridge.halfWidth - pad, outer = bridge.halfWidth + pad
  return (left < outer && right > inner) || (left < -inner && right > -outer)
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
  if (area === 'woods' && grazes(3.56, -2.66, 3.32)) return false
  if (area === 'woods' || (area === 'plaza' && Math.max(from.z, to.z) > 3.7 - pad &&
    Math.min(from.z, to.z) < 9.6 + pad)) {
    if (area === 'plaza' && crossesRail(from, dx, dz, pad)) return false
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
// One grid traversal can check all the doors during a drag, instead of
// repeating the search for every house on every pointer movement.
const offsets = [
  [1, 0], [0, 1], [-1, 0], [0, -1], [-1, 1], [1, -1], [-1, -1], [1, 1]
]
function search(area, blocks, from, reached) {
  const step = 0.45
  // Even opposite rims of the plaza are fewer than 64 steps apart.
  const key = (x, z) => (x + 64) * 128 + z + 64
  const origin = { x: from.x, z: from.z, i: 0, j: 0, prev: null }
  const queue = [origin], seen = new Set([key(0, 0)])
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i]
    if (reached(cur)) return cur
    for (const [di, dj] of offsets) {
      const a = cur.i + di, b = cur.j + dj, id = key(a, b)
      if (seen.has(id)) continue
      const x = from.x + a * step, z = from.z + b * step
      if (!clearStep(area, blocks, cur, { x, z })) continue
      seen.add(id)
      queue.push({ x, z, i: a, j: b, prev: cur })
    }
  }
  return null
}
export function connected(area, blocks, from, targets) {
  const pending = targets.slice()
  return !pending.length || !!search(area, blocks, from, p => {
    for (let i = pending.length - 1; i >= 0; i--) {
      if ((p.x - pending[i].x) ** 2 + (p.z - pending[i].z) ** 2 <= 0.51 ** 2) pending.splice(i, 1)
    }
    return !pending.length
  })
}
export function pathfind(area, blocks, from, to, radius = 0.45) {
  if (!Number.isFinite(to.x + to.z)) return null
  const end = search(area, blocks, from, cur => distance(cur, to) <= radius)
  if (!end) return null
  const path = []
  for (let n = end; n.prev; n = n.prev) path.push({ x: n.x, z: n.z })
  return smooth(area, blocks, from, path.reverse())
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
  return { x: 0, z: area === 'plaza' ? 5.24 : indoors(area) ? 3.75 : 4.36 }
}
export function placementError(area, blocks, moving, player, points = 0) {
  if (studioArea(area)) return '飾りつけは自分の家や広場で楽しもう'
  const { x, z, r } = moving,
    margin = Math.max(0.35, r)
  if (area === 'plaza' && onBridge(x, z, margin + 0.22)) return '橋の上と出入口はあけておこう'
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
  const goals = [...buildings.map(entrance), ...targets, ...(player ? [player] : [])]
  if (!connected(area, all, spawn, goals)) return '通り抜けられる道を残してね'
  return ''
}
