import { initialFurniture, furnitureRadius } from './map.js'
import { random, seeded } from './random.js'
const { PI, sin, cos } = Math,
  TAU = PI * 2
// Keep starter IDs stable across versions, including the two garden trees.
const plazaTrees = [
  [-11.4, -4.68, 1.17, 1],
  [11.25, -4.72, 1.06, 3],
  [-12.28, 2.85, 1.15, 0],
  [12.13, 2.95, 1.01, 2],
  [-9.81, -8.09, 1.19, 0],
  [9.7, -8.28, 1.25, 1],
  [-4.75, 4.61, 1.14, 3, 'garden'],
  [4.75, 4.61, 1.12, 2, 'garden'],
  [-1.86, -12.44, 0.97, 1],
  [1.84, -12.28, 1.29, 0],
  [-7.61, 10.03, 0.94, 1],
  [7.09, 10.61, 0.976, 3],
  [4.46, 11.74, 0.93, 2],
  [-3.48, -5.92, 0.84, 2],
  [3.65, -5.89, 0.893, 0]
]
export function startingTrees() {
  const list = plazaTrees.map(([x, z, s, k, area = 'plaza']) => [area, 'tree', x, z, 0, k, s])
  list.push(['garden', 'tree', 0.39, -5.39, 0, 0, 1.24])
  for (const area of ['garden', 'market', 'woods', 'beach', 'trip', 'lookout', 'stroll']) {
    const r = random(seeded(area))
    for (let i = 0; i < 19; i++) {
      const a = (i * TAU) / 19
      if (
        cos(a) > 0.9 ||
        cos(a) < -0.92 ||
        Math.abs(sin(a)) > 0.984 ||
        (area === 'beach' && cos(a) > 0.25) ||
        (area === 'woods' && sin(a) > 0.4 && cos(a) < 0)
      )
        continue
      if ((area === 'market' && i % 2 === 1) || (area === 'beach' && sin(a) < -0.8 && cos(a) > 0)) continue
      list.push([
        area,
        'tree',
        8.43 * sin(a),
        8.62 * cos(a),
        0,
        area === 'beach' ? 1 : Math.floor(r() * 6),
        0.85 + r() * 0.48
      ])
    }
  }
  return list
}
export function startLayout() {
  return [...initialFurniture, ...startingTrees()].map(
    ([idArea, id, x, z, quarter = 0, variant = 0, scale = 1], i) => ({
      uid: 's' + i,
      area: idArea,
      id,
      x,
      z,
      variant,
      scale,
      a: (quarter * PI) / 2,
      r: furnitureRadius(id) * scale,
      type: 'furniture'
    })
  )
}
