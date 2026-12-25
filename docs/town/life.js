import { ready, unlocked } from './steps.js'
import {
  T,
  cos,
  sin,
  group,
  ball,
  box,
  cylinder,
  wire,
  shade,
  ring,
  badge,
  bake,
  random,
  seeded,
  dispose,
  owned,
  clamp
} from './primitives.js'
import { mobby } from './mobby.js'
import { flower } from './architecture.js'
import { design } from './wardrobe.js'
import { dyes } from './props.js'
import { indoors, nearestFree, distance, pathfind } from './map.js'
import { dayArea, profile } from './residents.js'
import { title, candidates, hats, index } from './goods.js'
import { specimen, crop } from './wild.js'

const drops = {
  plaza: [
    ['cotton', -1.59, 4.39],
    ['cotton', 1.38, 3.84],
    ['cotton', -1.79, 2.46],
    ['petal', 3.21, 0.36],
    ['bug', -4.1, 0.487]
  ],
  garden: [
    ['petal', 4.64, -2.27],
    ['honey', 4.45, 2.19],
    ['bug', -4.56, 1.453],
    ['bug', 2.29, -3.3]
  ],
  woods: [
    ['wood', -1.7, 3.23],
    ['wood', 1.44, 2.711],
    ['wood', -3.25, -2.673],
    ['honey', -4.63, 4.29],
    ['crystal', -2, -5.3],
    ['bug', -3.1, 0.11],
    ['bug', -5.34, -1.9]
  ],
  beach: [
    ['shell', -2.29, 4.29],
    ['shell', 4.17, 2.967],
    ['pearl', 3.98, -3.86],
    ['pearl', -5.255, 0.26]
  ],
  trip: [
    ['thread', -0.798, 2.131],
    ['petal', 3.062, -2.72],
    ['honey', -4.973, 2.798],
    ['bug', -4.353, -3.43],
    ['bug', 4.81, 3.867],
    ['crystal', 2.446, 0.693]
  ],
  market: [
    ['thread', 3.32, 2.58],
    ['petal', -2.172, 0.95]
  ],
  stroll: [
    ['crystal', 3.455, 1.33],
    ['pearl', -2.612, -3.806]
  ],
  lookout: [
    ['crystal', -4.611, 2.427],
    ['cotton', 2.03, -3.72]
  ]
}
import { workById } from './maker-model.js'
export const lookFor = (s, who) => {
  if (who) {
    const p = profile(who),
      i = p.index
    const outfit = design(i)
    if (outfit) return { id: who, outfit, hatStyle: 'plain', fur: outfit.fur, accent: outfit.trim }
    return {
      id: who,
      hatStyle: ['leaf', 'flower', 'beret'][i - 96],
      accent: [0x8fbd62, 0xfff8db, 0x8770ae][i - 96],
      fur: [0xffe2a5, 0xf9aabe, 0x9fdddb][i - 96],
      scarf: dyes[i % 8]
    }
  }
  const hat = s.worn.hat
  return {
    pendant: s.studio && workById(s, s.studio.carried),
    hatStyle: hat ? hats[index(hat)] : 'detective',
    accent: hat ? dyes[index(hat) % 8] : undefined,
    scarf: s.worn.wrap ? dyes[index(s.worn.wrap) % 8] : undefined
  }
}
function attach(w, obj, info, y = 0) {
  obj.position.set(info.x, y, info.z)
  obj.userData.interact = info
  obj.traverse(p => (p.castShadow = false))
  w.items.push({ info, obj })
  return obj
}
export function detach(w, o) {
  const i = w.items.findIndex(item => item.info === o)
  if (i < 0) return
  const [{ obj }] = w.items.splice(i, 1)
  dispose(obj)
}
export function where(s, t, id) {
  const nap = s.activity.cushion
  if (nap?.friend === id) {
    const spot = s.layout.find(o => o.uid === nap.uid)
    if (spot) return spot.area
  }
  const p = profile(id)
  if (s.friends[id]?.points >= 8 || t.period === 2) {
    const place = s.layout.find(o => o.id === 'gift' + p.index)
    if (place) return place.area
  }
  const destination = dayArea(id, t.period, s.day)
  return unlocked(s, destination) ? destination : 'plaza'
}
function neighbor(ctx, id, i, occupied) {
  const { state: s, world: w } = ctx
  const p = profile(id),
    r = random(seeded(id + s.day))
  const memory = s.activity.cushion
  const bed = memory?.friend === id && s.layout.find(o => o.area === w.area && o.uid === memory.uid)
  const nap = !!bed
  const gift = s.layout.find(o => o.area === w.area && o.id === 'gift' + p.index)
  const first = (nap && bed) ||
    gift ||
    (i === 0 && { x: -1.77, z: 1.06 }) || { x: (r() - 0.5) * 10, z: (r() - 0.5) * 10 }
  const others = [...w.blocks, ...occupied]
  let point = nearestFree(w.area, others, { x: first.x, z: first.z + (gift || nap ? 1.28 : 0) })
  if (!point || !pathfind(w.area, w.blocks, w.player, point, 1.11)) {
    point = nearestFree(w.area, others, { x: w.player.x + 1.32, z: w.player.z - 0.7 }) || {
      x: w.player.x,
      z: w.player.z
    }
  }
  const info = { type: 'resident', id, name: p.name, r: 0, ...point }
  const a = mobby(w.root, lookFor(s, id))
  a.root.scale.setScalar(i === 0 ? 0.858 : 0.77)
  attach(w, a.root, info)
  occupied.push({ ...point, r: 1.1 })
  const base = { x: point.x, z: point.z }
  let next = 2.2 + r() * 4,
    path = [],
    napping = false,
    heading = 0,
    lead = false
  let dreams
  if (nap) {
    dreams = group(a.root)
    for (let i = 0; i < 2; i++) {
      const z = group(dreams, -0.586 + i * 0.377, 2.27 + i * 0.339, 0)
      z.rotation.z = -0.19 + i * 0.389
      for (const d of [-1, 1]) box(z, 0xfffcce, 0, 0.131 * d, 0, 0.26, 0.064, 0.061, 0.021)
      box(z, 0xfffcce, 0, 0, 0, 0.057, 0.341, 0.06, 0.02).rotation.z = -0.67
      z.scale.setScalar(0.784 + i * 0.217)
    }
    bake(dreams)
    dreams.visible = false
  }
  const before = ctx.focusNPC === id
  a.root.userData.tick = (time, dt, light, still) => {
    if (!lead) {
      next += time
      lead = true
    }
    const near = distance(info, w.player) < 2.18
    const watching = ctx.dialog.open || ctx.edit || w.pending === info
    const seesPlayer = near || w.pending === info
    if (nap && !napping && !watching) {
      const d = distance(info, bed),
        step = dt * 1.27
      if (d < step + 0.03) {
        info.x = bed.x
        info.z = bed.z
        napping = true
      } else {
        info.x += ((bed.x - info.x) * step) / d
        info.z += ((bed.z - info.z) * step) / d
      }
    }
    if (!nap && !watching && !seesPlayer && !still && time > next && !path.length) {
      const to = nearestFree(w.area, w.blocks, { x: base.x + r() * 5 - 2.5, z: base.z + r() * 5 - 2.5 })
      if (to) path = pathfind(w.area, w.blocks, info, to, 0.61) || []
      next = time + 6 + r() * 9
    }
    const walk = !!path.length && !watching && !seesPlayer && !napping
    let angle = 0
    if (walk) {
      const t = path[0],
        d = distance(info, t),
        step = dt * (1.021 + (p.index % 3) * 0.18)
      angle = Math.atan2(t.x - info.x, t.z - info.z)
      if (d <= step) {
        info.x = t.x
        info.z = t.z
        path.shift()
      } else {
        info.x += ((t.x - info.x) * step) / d
        info.z += ((t.z - info.z) * step) / d
      }
    } else if (!napping && seesPlayer && !ctx.edit)
      angle = Math.atan2(w.player.x - info.x, w.player.z - info.z)
    const delta = angle - heading
    heading += Math.atan2(sin(delta), cos(delta)) * (1 - Math.exp(-dt * 6))
    a.root.rotation.y = heading
    a.root.position.set(info.x, napping ? 0.376 : nap ? clamp(1 - distance(info, bed)) * 0.376 : 0, info.z)
    const speaking = ctx.edit?.name === 'chat' && ctx.edit.companion === id
    const napPhoto = ctx.edit?.nap && ctx.edit.companion === id
    const pose = speaking
      ? still
        ? ''
        : ctx.edit.pose
      : napping || napPhoto
        ? 'sleep'
        : ctx.edit?.companion === id
          ? ctx.edit.pose
          : (Math.sin(time * 0.773 + i) > 0.834 || before) && !walk
            ? 'wave'
            : ''
    a.animate(time, dt, Boolean(walk || (nap && !napping && !watching)), pose)
    if (dreams) {
      dreams.visible = (napping || napPhoto) && !speaking
      dreams.position.y = still ? 0 : 0.096 * sin(time * 2.124)
    }
    info.napping = napping
  }
}
export function addDrops(ctx) {
  const { world: w, state: s, time: t } = ctx,
    area = w.area
  const spots = area === 'plaza' && ready(s, 4) && !ready(s, 27) && !s.bag.thread
    ? [...drops.plaza, ['thread', 2.34, 1.59]] : drops[area] || []
  for (const [i, [type, x, z]] of spots.entries()) {
    if (area === 'plaza' && type !== 'cotton' && type !== 'thread' && !ready(s, 18)) continue
    const spot = area + '-' + i
    if (s.collected[spot] > Date.now() || w.items.some(o => o.info.spot === spot)) continue
    const point = nearestFree(area, w.blocks, { x, z })
    if (!point) continue
    let id = type
    if (type === 'bug') {
      const choices = candidates('bug', area, t)
      id = choices[(i + s.day + (s.slots[i] || 0)) % choices.length]
    }
    const obj = group(w.root),
      g = group(obj)
    const info = { type: type === 'bug' ? 'bug' : 'drop', id, name: title(id), r: 0, spot, i, ...point }
    attach(w, obj, info)
    specimen(g, id)
    shade(obj, 1.26, 0.771)
    const stars = group(obj)
    for (let d of [-1, 1])
      badge(stars, 0xffed77, 'star', d * 0.459, 0.801 + d * 0.223, 0.071, type === 'bug' ? 0.111 : 0.151)
    bake(stars)
    obj.traverse(o => (o.castShadow = false))
    obj.userData.tick = (time, dt, bright, still) => {
      g.position.y = (type === 'bug' ? 1.241 : 0.535) + (still ? 0 : sin(time * 2.53 + i) * 0.093)
      if (!still) {
        stars.scale.y = 1 + 0.11 * sin(time * 4 + i)
        g.userData.tick?.(time)
      }
    }
  }
}
function fish(ctx, x, z, a, b) {
  const w = ctx.world
  const free = nearestFree(w.area, w.blocks, { x, z })
  if (!free) return
  a += x - free.x
  b += z - free.z
  x = free.x
  z = free.z
  const o = group(w.root),
    g = group(o)
  const info = { id: 'water', type: 'fish', name: '釣りをする', r: 0, x, z }
  attach(w, o, info)
  specimen(g, 'fish0')
  g.position.set(a, 0.108, b)
  o.traverse(o => (o.castShadow = false))
  o.userData.tick = g.userData.tick
}
function landmark(ctx, x, z, i) {
  const { state: s, world: w } = ctx
  const point = nearestFree(w.area, w.blocks, { x, z })
  if (!point) return
  const obj = group(w.root),
    g = group(obj)
  const id = 'trail' + i
  const info = { type: 'trail', id, name: ['風の鈴', '記憶の花', '月のかけら'][i], r: 0, ...point }
  cylinder(obj, 0xf9d594, 0, 0.45, 0, 0.435, 0.901, 0.357)
  cylinder(obj, 0xffefca, 0, 0.955, 0, 0.524, 0.176)
  const color = dyes[(ctx.time.season * 2 + i) % 8]
  if (s.today[id]) badge(g, 0xffcb4a, 'star', 0, 0, 0, 0.37)
  else if (i === 0) {
    ball(g, color, 0, 0.089, 0, 0.371, 0.36, 0.371)
    cylinder(g, 0xffde8c, 0, -0.095, 0, 0.392, 0.103)
    ball(g, 0xffbd50, 0, -0.237, 0, 0.089)
    box(g, 0xf88488, 0, -0.489, 0, 0.22, 0.405, 0.045).rotation.z = -0.126
    ring(g, 0xffc855, 0, 0.406, 0, 0.127, 0.038)
  } else if (i === 1) {
    flower(g, 0, 0, 0, color, 0.571)
    ball(g, 0x66bb82, 0.294, -0.38, -0.071, 0.318, 0.128, 0.091).rotation.z = 0.831
  } else {
    badge(g, 0xffe479, 'moon', 0, 0, 0, 0.53)
    badge(g, 0xff9c7a, 'star', 0.216, 0.167, 0.048, 0.196)
  }
  bake(g)
  bake(obj)
  attach(w, obj, info)
  obj.userData.tick = (t, dt, light, still) => {
    g.position.y = 1.844 + (still ? 0 : 0.112 * sin(t * 2))
    g.rotation.y = still ? 0 : sin(t) * 0.631
  }
}
function skyDetail(ctx) {
  const { world: w, state: s, time: t } = ctx
  if (indoors(w.area)) return null
  const r = random(32451),
    snow = t.weather === 3,
    rain = t.weather === 2
  const count = s.settings.low ? 44 : rain ? 226 : 111
  const g = group(w.root)
  if (t.period === 3 || w.area === 'stroll') {
    for (let i = 0; i < 99; i++)
      ball(g, 0xfff2b8, r() * 48 - 24, 3 + r() * 10, -9 - r() * 8, 0.031 + r() * 0.058)
  }
  if (s.points >= 8 && w.area === 'plaza') {
    for (let d of [-1, 1]) {
      const x = d * 5.99
      for (let k of [-1, 1]) cylinder(g, 0xb77343, x, 1.466, k * 1.635, 0.044, 2.93)
      wire(
        g,
        0xfff7da,
        [
          [x, 2.913, -1.661],
          [x, 2.711, 0],
          [x, 2.913, 1.665]
        ],
        0.03
      )
      for (let j = -3; j <= 3; j++)
        badge(g, dyes[(j + 3) % 8], 'star', x, 2.543 + j * j * 0.021, j * 0.487, 0.15)
    }
  }
  bake(g)
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) positions.set([r() * 24 - 12, r() * 13, r() * 21 - 11], i * 3)
  const geo = new T.BufferGeometry(),
    attr = new T.BufferAttribute(positions, 3)
  geo.setAttribute('position', attr)
  const particles = new T.Points(
    geo,
    owned(
      new T.PointsMaterial({
        color: rain ? 0xbedfff : snow ? 0xffffff : 0xfff9bd,
        size: rain ? 0.073 : snow ? 0.084 : 0.051,
        transparent: true,
        opacity: rain || snow ? 0.74 : 0.621,
        depthWrite: false
      })
    )
  )
  g.add(particles)
  return (time, dt) => {
    if (w.reduced) return
    for (let i = 0; i < count * 3; i += 3) {
      positions[i + 1] -= dt * (rain ? 7.36 : snow ? 1.12 : 0.217)
      if (positions[i + 1] < 0) positions[i + 1] += 13
      positions[i] += cos(time + i) * dt * (rain ? 0.055 : 0.267)
    }
    attr.needsUpdate = true
  }
}
export function populate(ctx) {
  const { world: w, state: s, time: t } = ctx
  const area = w.area,
    occupied = []
  for (const { info, obj } of w.items)
    if (info.id.startsWith('plot'))
      crop(
        obj,
        s.garden.find(a => a.plot === index(info.id)),
        s.day
      )
  const locals = Object.keys(s.friends).filter(id =>
    where(s, t, id) === area && (ready(s, 13) || !['g1', 'g2'].includes(id) || ctx.focusNPC === id)
  )
  const sleeper = s.activity.cushion?.friend
  if (sleeper && locals.includes(sleeper)) locals.unshift(...locals.splice(locals.indexOf(sleeper), 1))
  if (ctx.focusNPC && locals.includes(ctx.focusNPC))
    locals.unshift(...locals.splice(locals.indexOf(ctx.focusNPC), 1))
  locals.slice(0, s.settings.low ? 4 : 8).forEach((id, i) => neighbor(ctx, id, i, occupied))
  addDrops(ctx)
  if (area === 'woods') {
    fish(ctx, -0.458, -2.88, 1.766, 0.337)
    fish(ctx, 3.744, 1.228, 0.031, -1.595)
  }
  if (area === 'beach') {
    fish(ctx, -2.33, 6.668, -0.127, 1.991)
    fish(ctx, 2.511, 6.631, 0.061, 1.852)
  }
  if (area === 'trip') {
    landmark(ctx, -3.327, -2.352, 0)
    landmark(ctx, 4.361, 0.511, 1)
    landmark(ctx, 1.023, -5.484, 2)
  }
  return skyDetail(ctx)
}
export function burst(w, at, color = 0xffc155) {
  const g = group(w.root, at.x, 1, at.z)
  const bits = []
  for (let i = 0; i < 12; i++) {
    const o = group(g)
    badge(o, i % 2 ? color : 0xfff6cd, i % 3 ? 'star' : 'heart', 0, 0, 0, 0.098)
    bits.push(bake(o))
  }
  let start = performance.now()
  function step() {
    if (!g.parent?.parent) return
    const k = (performance.now() - start) / 890
    if (k >= 1) {
      dispose(g)
      return
    }
    for (let j = 0; j < bits.length; j++) {
      const a = j * 2.4,
        o = bits[j]
      o.position.set(sin(a) * k * 1.229, k * (2.22 + (j % 4) * 0.334) - k * k * 1.188, cos(a) * k)
      o.scale.setScalar(1 - k)
      o.rotation.z = k * 4
    }
    requestAnimationFrame(step)
  }
  if (!w.reduced) step()
  else dispose(g)
}
