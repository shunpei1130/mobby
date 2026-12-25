import { initialFurniture, furnitureRadius } from './map.js'
import { random, seeded } from './random.js'
const { PI, sin, cos } = Math,
  TAU = PI * 2
const plazaTrees = [
  [-8.44, -1.68, 1.17, 1],
  [8.44, -1.68, 1.06, 3],
  [-7.73, 3.89, 1.15, 0],
  [7.62, 4.01, 1.01, 2],
  [-5.05, -7.63, 1.19, 0],
  [5.05, -7.63, 1.25, 1],
  [-4.75, 4.61, 1.14, 3],
  [4.75, 4.61, 1.12, 2],
  [-1.57, -9.1, 0.97, 1],
  [2, -9.28, 1.29, 0],
  [-6.47, 6.07, 0.94, 1],
  [6.48, 6.08, 0.976, 3],
  [-3.38, 7.32, 0.93, 2],

  [-8.6, 1.45, 0.84, 2],
  [8.57, 1.48, 0.893, 0]
]
export function startingTrees() {
  const list = plazaTrees.map(([x, z, s, k]) => [z === 4.61 ? 'garden' : 'plaza', 'tree', x, z, 0, k, s])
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
