import {
  PI,
  TAU,
  sin,
  cos,
  group,
  ball,
  box,
  cylinder,
  wire,
  ring,
  badge,
  bake,
  random
} from './primitives.js'
import { flower } from './architecture.js'
import { bridge, islandRadius, riverZ, waterHalfWidth, houses, studioDoors, entrance } from './map.js'

// Coordinates are in town units, shared with the little map and the walking grid.
// Each path starts in the square and ends on a doorstep or a way out of town.
const trail = (c, points) => {
  c.moveTo(...points[0])
  for (let i = 1; i < points.length; i++) c.bezierCurveTo(...points[i])
}
function paths() {
  const main = new Path2D(),
    lanes = new Path2D(),
    trails = new Path2D()
  main.arc(0, -0.22, 2.74, 0, TAU)
  trail(main, [
    [0, -2.91],
    [0.11, -4.9, -0.18, -6.13, 0, -8.31]
  ])
  trail(main, [
    [0, 2.52],
    [0.33, 4.12, -0.09, 5.39, 0, bridge.z],
    [0, 10.95, 0.82, 11.28, 1.22, 13.8]
  ])
  for (const s of [-1, 1]) {
    const upper = entrance(houses[s < 0 ? 1 : 2])
    const lower = entrance(houses[s < 0 ? 3 : 4])
    const studio = entrance(studioDoors[s < 0 ? 0 : 1])
    trail(main, [
      [s * 2.73, 0.02],
      [s * 4.72, 1.29, s * 6.1, studio.z + 0.27, s * 8.25, -0.38],
      [s * 10.04, -0.93, s * 11.84, 0.48, s * 13.38, -0.38]
    ])
    trail(lanes, [
      [0, -4.83],
      [s * 1.89, -4.72, s * 2.44, -4.07, s * 4.32, -4.7],
      [s * 5.37, -5.04, upper.x, upper.z, upper.x, upper.z - 0.38]
    ])
    trail(trails, [
      [s * 5.5, -6.08],
      [s * 2.13, -8.4, s * 5.17, -10.56, s * 4.27, -12.9]
    ])
    trail(lanes, [
      [s * 1.72, 1.91],
      [s * 3.26, 4.68, s * 5.32, 1.73, lower.x, lower.z]
    ])
    trail(lanes, [
      [studio.x, 0.12],
      [studio.x, -0.32, studio.x, studio.z, studio.x + 0.14 * s, studio.z - 0.42]
    ])
  }
  trail(lanes, [
    [0.12, 10.14],
    [-0.86, 11.57, -1.95, 12.25, -3.14, 11.86]
  ])
  return [main, lanes, trails]
}
const ellipse = (c, x, z, rx, rz, color, angle = 0) => {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, z, rx, rz, angle, 0, TAU)
  c.fill()
}
function steppingStones(c, path, width, r) {
  c.lineCap = c.lineJoin = 'round'
  for (const [delta, color] of [
    [0.29, '#89a54b50'],
    [0.14, '#deae76'],
    [0.065, '#ffe0ac'],
    [0, '#f6ce91']
  ]) {
    c.strokeStyle = color
    c.lineWidth = width + delta
    c.stroke(path)
  }
  c.save()
  c.lineWidth = width - 0.08
  // Use a separate, unscaled hit test for stone centers.
  const probe = document.createElement('canvas').getContext('2d')
  probe.lineWidth = width - 0.22
  probe.lineCap = 'round'
  for (let j = -31; j <= 33; j++) {
    for (let i = -25; i <= 25; i++) {
      const x = (i + 0.5 * (j % 2)) * 0.544 + 0.042 * r()
      const z = j * 0.419 + 0.032 * r()
      if (!probe.isPointInStroke(path, x, z)) continue
      const w = 0.48 + 0.065 * r(),
        h = 0.353 + r() * 0.065
      c.save()
      c.translate(x, z)
      c.rotate((r() - 0.5) * 0.17)
      c.fillStyle = '#dba27396'
      c.beginPath()
      c.roundRect(-w / 2, -h / 2 + 0.038, w, h, 0.112)
      c.fill()
      c.fillStyle = ['#ffdca9', '#ffedbf', '#ffe2b5', '#fff0cb', '#ffdfab'][Math.floor(r() * 5)]
      c.beginPath()
      c.roundRect(-w / 2, -h / 2, w, h, 0.119)
      c.fill()
      if (r() > 0.3) ellipse(c, -0.041, -0.123, 0.147, 0.019, '#fff7d8bd')
      c.restore()
    }
  }
  c.restore()
}
function stream(c, r) {
  const channel = new Path2D()
  for (let i = -80; i <= 80; i++) {
    const x = i * 0.2
    channel.lineTo(x, riverZ(x))
  }
  // Moss, a sandy lip, a dark bank and three bands of turquoise water.
  for (const [d, color] of [
    [0.35, '#659d606e'],
    [0.22, '#ebbb79'],
    [0.14, '#ffe4af'],
    [0.04, '#549c94'],
    [0, '#b3f1d8'],
    [-0.073, '#78ddd2'],
    [-0.22, '#59cfd4'],
    [-0.42, '#52c7d5']
  ]) {
    c.lineWidth = (waterHalfWidth + d) * 2
    c.strokeStyle = color
    c.stroke(channel)
  }
  for (let i = 0; i < 220; i++) {
    const x = r() * 29 - 14.5,
      z = riverZ(x) + (r() - 0.5) * 1.81
    ellipse(c, x, z, 0.05 + r() * 0.21, 0.013 + r() * 0.045, i % 3 ? '#edfff942' : '#147caa21')
  }
  ellipse(c, 0, bridge.z, bridge.halfWidth + 0.39, 1.24, '#237e9b4a')
}
export function plazaLawn(c, r, season) {
  for (const door of [...houses, ...studioDoors]) {
    const art = door.id === 'atelier',
      books = door.id === 'press'
    const tone = art ? '#ffc6a9' : books ? '#b5c2fb' : '#ffe2ad'
    ellipse(c, door.x, door.z + 0.12, 2.68, 2.41, '#91b76166')
    ellipse(c, door.x, door.z + 0.12, 2.55, 2.29, tone + 'bc')
    ellipse(c, door.x, door.z + 0.12, 2.39, 2.12, '#fff3c673')
    for (let i = 0; i < 40; i++) {
      const a = (TAU * i) / 40
      ellipse(c, door.x + 2.47 * sin(a), door.z + 0.12 + 2.21 * cos(a), 0.143, 0.066, '#fffce6ae', -a)
    }
  }
  // Flowering patches, with an open lawn on either side of the fountain.
  const petals =
    season === 2
      ? ['#fff7b2', '#fff3de', '#ffa589']
      : ['#fff6de', '#fffaff', '#ffadb7', '#ffdc69', '#dabfff']
  for (let i = 0; i < 145; i++) {
    const x = 30 * r() - 15,
      z = 30 * r() - 15
    if (Math.hypot(x, z) < 3.5) continue
    const tone = petals[i % petals.length]
    for (let j = 0; j < 5; j++) {
      const u = x + r() * 0.91,
        v = z + r() * 0.86
      ellipse(c, u, v, 0.093, 0.072, '#62994041')
      if (j % 2) ellipse(c, u, v - 0.036, 0.063, 0.054, tone)
      else ellipse(c, u, v, 0.05, 0.155, '#fffebb54', r() * PI)
    }
  }
  ellipse(c, 0, -0.22, 3.55, 3.55, '#efd597')
  ellipse(c, 0, -0.22, 3.37, 3.37, '#fff1c4')
  const [main, lanes, trails] = paths()
  c.lineWidth = 0.86
  c.strokeStyle = '#76a35b35'
  c.stroke(trails)
  c.setLineDash([0.13, 0.474])
  c.lineWidth = 0.462
  c.lineCap = 'round'
  c.strokeStyle = '#fff1c8'
  c.stroke(trails)
  c.setLineDash([])
  steppingStones(c, lanes, 0.8, r)
  steppingStones(c, main, 1.18, r)
  for (let i = 0; i < 32; i++) {
    const a = (TAU * i) / 32
    ellipse(c, 1.81 * sin(a), -0.22 + 1.81 * cos(a), 0.152, 0.091, i % 2 ? '#ffc686' : '#f7ac8c', -a)
  }
  stream(c, r)
}

function footbridge(root) {
  const b = group(root, 0, 0, bridge.z)
  const h = bridge.halfLength,
    w = bridge.halfWidth
  box(b, 0x905940, 0, 0.022, 0, w * 2 + 0.22, 0.112, 2 * h, 0.047)
  for (let j = -5; j <= 5; j++) {
    const z = (2 * h * j) / 11
    box(
      b,
      [0xf3b675, 0xffce91, 0xeb995f][(j + 6) % 3],
      0,
      0.069,
      z,
      2 * w + 0.27,
      0.092,
      (2 * h) / 11 - 0.018,
      0.028
    )
    for (const d of [-1, 1]) cylinder(b, 0xad693c, d * (w - 0.19), 0.118, z, 0.031, 0.016, 0.03, 7)
  }
  for (const s of [-1, 1]) {
    const x = s * (w + 0.006)
    for (const j of [-1, 0, 1]) {
      const z = j * (h - 0.14),
        y = j ? 0.79 : 0.91
      cylinder(b, 0xb66449, x, y / 2, z, 0.116, y, 0.119, 10)
      cylinder(b, 0xffd98a, x, y - 0.074, z, 0.148, 0.12, 0.148, 12)
      ball(b, 0xfff0b2, x, y + 0.04, z, 0.151, 0.14, 0.151, 9)
    }
    for (const dy of [0.31, 0.64])
      wire(
        b,
        dy > 0.5 ? 0xed8963 : 0xb86449,
        [
          [x, dy, -h + 0.11],
          [x, dy + 0.13, 0],
          [x, dy, h - 0.11]
        ],
        dy > 0.5 ? 0.084 : 0.044,
        12
      )
    for (let j = -3; j <= 3; j += 2) {
      const z = j * 0.354
      box(b, 0xffdfa3, x, 0.548, z, 0.066, 0.288, 0.072, 0.028)
    }
  }
}
function floatingDuck(parent, scale) {
  const g = group(parent)
  g.scale.setScalar(scale)
  ball(g, 0xffd55b, 0, 0.189, 0, 0.314, 0.212, 0.236)
  ball(g, 0xffe477, -0.18, 0.421, 0, 0.215, 0.205, 0.195)
  ball(g, 0xff9844, -0.394, 0.383, 0, 0.099, 0.046, 0.102)
  ball(g, 0xffdc69, 0.234, 0.281, 0, 0.111, 0.132, 0.092, 7).rotation.z = -0.68
  for (const d of [-1, 1]) {
    ball(g, 0x693f31, -0.262, 0.461, d * 0.161, 0.029)
    ball(g, 0xffac7b, -0.212, 0.399, d * 0.189, 0.052, 0.021, 0.013)
    ball(g, 0xffea8b, 0.071, 0.197, d * 0.219, 0.147, 0.09, 0.043)
  }
  ring(g, 0xd4fff7, 0, 0.038, 0, 0.357, 0.017, true, 20).scale.set(1.29, 0.83, 1)
  bake(g)
  return g
}
function gardens(root, season, low) {
  const r = random(17243)
  // Small seasonal mounds on the outer bank frame the three northern roofs.
  for (let i = -12; i <= 12; i++) {
    const a = i * 0.117,
      dist = islandRadius - 0.42 + r() * 0.29
    const y = 0.75 + r() * 0.62
    ball(
      root,
      (season === 2 ? [0xe7ab60, 0xebb470] : [0x87c86b, 0x99d476])[i & 1],
      sin(a) * dist,
      -0.51,
      -cos(a) * dist,
      1.31 + r() * 0.52,
      y,
      1.15,
      10
    )
    if (season === 3) ball(root, 0xfffcf1, sin(a) * dist, y - 0.72, -cos(a) * dist, 1.01, 0.344, 0.881, 9)
  }
  const clusters = [
    [-4.72, -7.63, 0xffb7d8],
    [4.67, -8.22, 0xffd44e],
    [-2.19, -9.22, 0xff8579],
    [2.02, -9.72, 0xffb09c],
    [-9.42, -2.36, 0xff8d82],
    [-7.99, -0.83, 0xffbc75],
    [9.17, -2.18, 0xb698f8],
    [8.49, -0.69, 0xb8bcff],
    [-7.35, 2.32, 0xff989c],
    [7.48, 2.47, 0xffdf70],
    [-5.5, 10.97, 0xffd85b],
    [2.43, 10.36, 0xffa5cd],
    [5.97, 9.42, 0xf9dd68],
    [-5.14, 6.23, 0xfff3c8],
    [-2.38, -4.87, 0xff906c],
    [2.38, -4.87, 0xffeda6]
  ]
  for (const [x, z, color] of clusters) {
    ball(root, 0x95ca64, x, 0.036, z, 0.652, 0.189, 0.352, 8)
    for (let i = -1; i <= 1; i++) {
      const scale = 0.14 + r() * 0.073
      ball(root, 0x55ae63, x + i * 0.41, 0.119, z + 0.11, 0.247, 0.169, 0.163, 7)
      if (!low || i !== 0)
        flower(
          root,
          x + i * 0.395,
          0.257 + (i === 0 ? 0.077 : 0),
          z + 0.158,
          i ? color : 0xfff4dd,
          scale,
          true
        )
    }
  }
  // A warm charm trail to the west and a lavender reading garden to the east.
  for (const s of [-1, 1]) {
    const x = s * 9.53,
      z = -1.17
    const g = group(root, x, 0, z)
    g.rotation.y = -s * 0.45
    cylinder(g, 0xa96c42, 0, 0.61, 0, 0.067, 1.22)
    box(g, 0x9b6447, 0, 1.22, 0, 1.04, 0.81, 0.122, 0.126)
    box(g, s < 0 ? 0xffa086 : 0xa69ae8, 0, 1.23, 0.053, 0.949, 0.721, 0.106, 0.108)
    if (s < 0) {
      ring(g, 0xffedaf, 0, 1.423, 0.151, 0.094, 0.034)
      badge(g, 0xfff4b4, 'star', 0, 1.137, 0.156, 0.223)
    } else {
      for (const d of [-1, 1]) {
        const page = group(g, d * 0.154, 1.242, 0.138)
        page.rotation.z = d * 0.132
        box(page, 0xfff4d7, 0, 0, 0, 0.302, 0.378, 0.066, 0.04)
        box(page, 0xc59add, 0, 0.043, 0.04, 0.158, 0.024, 0.024, 0.012)
        box(page, 0xc59add, 0, -0.039, 0.04, 0.158, 0.024, 0.024, 0.012)
      }
    }
  }
}
export function riverside(root, terrain, season, low) {
  const r = random(73381)
  footbridge(terrain)
  gardens(terrain, season, low)
  for (const d of [-1, 1]) {
    for (let j = 0; j < 35; j++) {
      const x = d * (1.87 + j * 0.342)
      const z = riverZ(x)
      const s = j % 2 ? 1 : -1
      const edge = z + s * (waterHalfWidth + 0.119)
      if (Math.hypot(x, edge) > islandRadius - 0.4) continue
      const size = 0.083 + r() * 0.121
      ball(
        terrain,
        [0xffe3bd, 0xe6d0b9, 0xc0c4ac][j % 3],
        x,
        0.043,
        edge,
        size * 1.57,
        size * 0.62,
        size,
        7
      )
      if (j % 5 === 1) {
        for (let t = -1; t <= 1; t++) {
          ball(
            terrain,
            0x71ba74,
            x + t * 0.107,
            0.154,
            edge + 0.062 * s,
            0.055,
            0.24 + r() * 0.088,
            0.05,
            6
          ).rotation.z = -t * 0.47
        }
      }
      if (j % 9 === 3) {
        const padZ = z + 0.592 * s
        cylinder(terrain, 0x50b99c, x, 0.022, padZ, 0.219, 0.034, 0.216, 12)
        flower(terrain, x, 0.078, padZ, 0xffbbcf, 0.119, true)
      }
    }
  }
  const gleam = group(root)
  for (let i = 0; i < 37; i++) {
    const x = (i % 2 ? -1 : 1) * (2 + r() * 10.35)
    ball(gleam, 0xc7ffff, x, 0.021, riverZ(x) + (r() - 0.5) * 1.4, 0.075 + r() * 0.187, 0.013, 0.024, 6)
  }
  bake(gleam)
  const ducks = [floatingDuck(root, 1), floatingDuck(root, 0.68)]
  function tick(t) {
    gleam.position.x = 0.186 * sin(t * 0.81)
    gleam.position.z = 0.051 * cos(t * 1.18)
    ducks.forEach((g, i) => {
      const x = 4.09 + 0.849 * i - 0.98 * sin(t * 0.258 - i * 0.164)
      g.position.set(x, 0.033 + 0.022 * sin(t * 2.1 + i), riverZ(x) + 0.183 * cos(t + i))
      g.rotation.y = 0.54 + 1.22 * (1 - Math.tanh(4 * cos(t * 0.258 - i * 0.164)))
      g.rotation.z = 0.048 * sin(t * 1.46 + i)
    })
  }
  tick(0)
  return tick
}
