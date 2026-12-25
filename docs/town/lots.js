import { startLayout } from './layout.js'
import { distance, fixtures, doorLike, entrance, walkable, routes, connected, onBridge, startPoint, inBounds } from './map.js'

// Matched by original location, not just ID. Never undo the player's landscaping.
const moved = [
  ['lamp', 2.48, -4.2], ['hedge', 2.81, -6.096], ['fence', 6.9, -4.86],
  ['tree', 7.95, -2.03], ['tree', 7.94, -2.13], ['tree', 6.45, -6.43],
  ['tree', 6.44, -6.38], ['tree', 4.94, -7.38]
]
const goals = (area, blocks) => [...routes(area, Infinity), ...blocks.filter(doorLike).map(entrance)]
export function clearDistrict(area, blocks) {
  const start = startPoint(area)
  const end = goals(area, blocks)
  return walkable(area, blocks, start.x, start.z) &&
    end.every(p => walkable(area, blocks, p.x, p.z, .375)) && connected(area, blocks, start, end)
}
const margin = o => Math.max(.25, o.r)
function fits(area, blocks, item) {
  if (!safeLot(area, item) ||
    blocks.some(b => distance(b, item) < margin(b) + margin(item) + .03)) return false
  return !item.r || clearDistrict(area, [...blocks, item])
}
function relocate(o, area, blocks) {
  // Start at the old site. Reject even a pretty new location if it blocks another door.
  for (let r = .5; r < 29; r += .5) {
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
// Only untouched starter lots move with the new plan. A rotated piece keeps
// its rotation, and an item in storage or another district stays there.
const oldSites = {
  s1: [-2.51, 3.21], s2: [2.51, 3.21, 2], s3: [-2.81, .94], s4: [2.81, .94, 2],
  s5: [3.215, -1.77], s6: [-3.215, -1.77], s7: [-2.57, 4.38], s8: [2.57, 4.38],
  s15: [3.53, 7.3, -.573], s16: [-2.74, 5.49], s17: [2.74, 5.49],
  s18: [5.85, 1.72], s19: [-5.85, 1.72], s20: [-4.31, 6.51, -.28],
  s22: [-6.78, 1.58, .49], s23: [6.78, 1.58, -.49],
  s40: [-8.44, -1.68], s41: [8.44, -1.68], s42: [-7.73, 3.89], s43: [7.62, 4.01],
  s44: [-5.05, -7.63], s45: [5.05, -7.63], s48: [-1.57, -9.1], s49: [2, -9.28],
  s50: [-6.47, 6.07], s51: [6.48, 6.08], s52: [-3.38, 7.32], s53: [-8.6, 1.45], s54: [8.57, 1.48]
}
function safeLot(area, item) {
  const pad = margin(item)
  if (!inBounds(area, item.x, item.z, pad)) return false
  if (area === 'plaza' && onBridge(item.x, item.z, pad + .22)) return false
  return !item.r || (distance(startPoint(area), item) >= item.r + .5 &&
    routes(area, Infinity).every(p => distance(p, item) >= item.r + .82))
}
export function openLots(s) {
  const defaults = new Map(startLayout().map(o => [o.uid, o]))
  const updated = new Set()
  for (const o of s.layout) {
    if (o.area !== 'plaza') continue
    const next = defaults.get(o.uid)
    if (next?.id !== o.id) continue
    const site = oldSites[o.uid]
    const match = site && site[0] === o.x && site[1] === o.z
    const earlier = !s.studio && moved.some(([key, x, z]) => key === o.id && Math.abs(o.x) === x && o.z === z)
    if (!match && !earlier) continue
    if (earlier || o.a === ((site[2] || 0) * Math.PI) / 2) o.a = next.a
    Object.assign(o, { x: next.x, z: next.z, area: next.area, scale: next.scale, r: next.r })
    updated.add(o)
  }
  for (const area of s.studio ? ['plaza'] : ['plaza', 'room']) {
    const fixed = fixtures(area), all = s.layout.filter(o => o.area === area)
    const blocked = o => !safeLot(area, o) || fixed.some(d => distance(d, o) < d.r + margin(o) ||
      distance(entrance(d), o) < .42 + o.r || (doorLike(o) && distance(entrance(o), d) < d.r + .42))
    const pending = [], kept = []
    // Give custom pieces priority over any newly landscaped starter items.
    for (const o of all.sort((a, b) => Number(updated.has(a)) - Number(updated.has(b)))) {
      const conflict = updated.has(o) && kept.some(b => distance(b, o) < margin(b) + margin(o) + .03)
      if (conflict || blocked(o)) pending.push(o)
      else kept.push(o)
    }
    let keep = kept
    if (!clearDistrict(area, fixed.concat(keep))) {
      // Prefer moving a single blocker if a custom fence cuts a route.
      const candidates = keep.filter(o => o.r).sort((a, b) =>
        Number(doorLike(a)) - Number(doorLike(b)) || Number(updated.has(b)) - Number(updated.has(a)))
      const one = candidates.find(o => clearDistrict(area, fixed.concat(keep.filter(b => b !== o))))
      for (const o of one ? [one] : candidates) {
        keep = keep.filter(b => b !== o)
        pending.push(o)
        if (one || clearDistrict(area, fixed.concat(keep))) break
      }
    }
    const blocks = fixed.concat(keep)
    for (const o of pending.sort((a, b) => Number(doorLike(b)) - Number(doorLike(a)))) {
      if (fits(area, blocks, o)) blocks.push(o)
      else if (!relocate(o, area, blocks)) {
        s.bag[o.id] = (s.bag[o.id] || 0) + 1
        s.layout = s.layout.filter(b => b !== o)
      }
    }
  }
}
