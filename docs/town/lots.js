import { startLayout } from './layout.js'
import { distance, fixtures, doorLike, entrance, walkable, routes, pathfind, startPoint, inBounds } from './map.js'

// Matched by original location, not just ID. Never undo the player's landscaping.
const moved = [
  ['lamp', 2.48, -4.2], ['hedge', 2.81, -6.096], ['fence', 6.9, -4.86],
  ['tree', 7.95, -2.03], ['tree', 7.94, -2.13], ['tree', 6.45, -6.43],
  ['tree', 6.44, -6.38], ['tree', 4.94, -7.38]
]
const goals = (area, blocks) => [...routes(area, Infinity), ...blocks.filter(doorLike).map(entrance)]
export function clearDistrict(area, blocks) {
  const start = startPoint(area)
  return walkable(area, blocks, start.x, start.z) && goals(area, blocks).every(p =>
    walkable(area, blocks, p.x, p.z, .375) && pathfind(area, blocks, start, p, .51))
}
const margin = o => Math.max(.25, o.r)
function fits(area, blocks, item) {
  if (!inBounds(area, item.x, item.z, margin(item)) ||
    blocks.some(b => distance(b, item) < margin(b) + margin(item) + .03)) return false
  return !item.r || clearDistrict(area, [...blocks, item])
}
function relocate(o, area, blocks) {
  // Start at the old site. Reject even a pretty new location if it blocks another door.
  for (let r = .5; r < 19; r += .5) {
    for (let i = 0; i < 32; i++) {
      const angle = i * Math.PI / 16
      const trial = { ...o, x: Math.round((o.x + Math.cos(angle)*r)*4)/4, z: Math.round((o.z + Math.sin(angle)*r)*4)/4 }
      if (fits(area, blocks, trial)) {
        Object.assign(o, trial)
        blocks.push(o)
        return true
      }
    }
  }
  return false
}
export function openLots(s) {
  const defaults = new Map(startLayout().map(o => [o.uid, o]))
  const displaced = new Set()
  for (const o of s.layout) {
    if (o.area !== 'plaza' || !moved.some(([key, x, z]) => key === o.id && Math.abs(o.x) === x && o.z === z)) continue
    const original = defaults.get(o.uid)
    if (original?.id !== o.id) continue
    const { area, x, z } = original
    if (s.layout.some(b => b !== o && b.area === area && distance(b, original) < margin(b) + margin(o) + .03)) {
      displaced.add(o)
      continue
    }
    Object.assign(o, { x, z, area })
  }
  for (const area of ['plaza', 'room']) {
    const fixed = fixtures(area), all = s.layout.filter(o => o.area === area)
    const reserved = fixed.filter(x => x.type === 'studio' || x.type === 'stand')
    const blocked = o => reserved.some(d => distance(d, o) < d.r + margin(o) ||
      distance(entrance(d), o) < .42 + o.r || (doorLike(o) && distance(entrance(o), d) < d.r + .42))
    const pending = all.filter(o => displaced.has(o) || blocked(o))
    let keep = all.filter(o => !pending.includes(o))
    const byNorth = (a, b) => Number(doorLike(a))-Number(doorLike(b)) || a.z-b.z
    // A furniture wall on a previously valid alternate path can cut off the north exits.
    if (!clearDistrict(area, fixed.concat(keep))) {
      for (const o of keep.filter(o => o.r).sort(byNorth)) {
        keep = keep.filter(b => b !== o)
        pending.push(o)
        if (clearDistrict(area, fixed.concat(keep))) break
      }
    }
    const blocks = fixed.concat(keep)
    for (const o of pending.sort((a,b) => Number(doorLike(b))-Number(doorLike(a)))) {
      if (fits(area, blocks, o)) blocks.push(o)
      else if (!relocate(o, area, blocks)) {
        // An entirely full room can still keep the original item in its inventory.
        s.bag[o.id] = (s.bag[o.id] || 0) + 1
        s.layout = s.layout.filter(b => b !== o)
      }
    }
  }
}
