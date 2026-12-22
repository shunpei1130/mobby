// Background objects stay outside the editable floor. Scenery animations share the world clock.
import { finishes } from './finishes.js'
import {
  T,
  PI,
  TAU,
  group,
  cos,
  sin,
  random,
  mesh,
  box,
  ball,
  ring,
  cylinder,
  wire,
  badge,
  bloom,
  bake,
  eyes,
  shade
} from './primitives.js'
import { flower } from './architecture.js'
import { streamX } from './map.js'
const milk = 0xfff2cf,
  tan = 0xedb77e,
  oak = 0xae693f,
  brown = 0x854a2f,
  rose = 0xff8792,
  gold = 0xffcc55,
  blue = 0x81cbef,
  mint = 0x77d0b7
function bunting(g, x0, y, z, len, sag, colors) {
  const cords = []
  const yAt = k => y - sag * sin(k * PI)
  for (let j = 0; j <= 10; j++) cords.push([x0 + (len * j) / 10, yAt(j / 10), z])
  wire(g, oak, cords, 0.022, 13)
  const n = Math.floor(len / 0.61)
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n
    const f = group(g, x0 + k * len, yAt(k), z)
    f.rotation.z = ((-sag * PI) / len) * cos(k * PI)
    const flag = cylinder(f, colors[i % colors.length], 0, -0.218, 0, 0.015, 0.456, 0.251, 4)
    flag.scale.z = 0.22
    ball(f, milk, 0, -0.061, 0.055, 0.044)
  }
}
function windowView(g, x, curtain, period, season) {
  const frame = group(g, x, 2.424, -5.372)
  const night = period === 3
  const sky = [0xffc3aa, 0x80d1f9, 0xffad8d, 0x6167b3][period]
  box(frame, oak, 0, 0, 0, 2.961, 2.493, 0.266, 0.123)
  box(frame, milk, 0, 0, 0.07, 2.733, 2.35, 0.251, 0.123)
  box(frame, sky, 0, 0, 0.16, 2.539, 2.16, 0.117, 0.053)
  if (night) {
    badge(frame, 0xffeb93, 'moon', 0.567, 0.568, 0.222, 0.268)
    for (let i = 0; i < 6; i++)
      badge(frame, 0xfff5c5, 'star', -1 + i * 0.303, 0.36 + sin(i * 1.92) * 0.272, 0.224, 0.076)
  } else {
    ball(frame, 0xffe071, 0.574, 0.537, 0.232, 0.235, 0.235, 0.041)
    for (let i = 0; i < 4; i++)
      ball(frame, 0xfffcf5, -0.81 + i * 0.252, 0.377, 0.238, 0.247, 0.154 + sin(i * 1.11) * 0.132, 0.046)
  }
  const fields = night
    ? [0x628999, 0xa2b5c8]
    : [
        [0x97cb76, 0xff9da1],
        [0x60bd8d, 0x9cdd72],
        [0xe69a51, 0xffd864],
        [0xa3d1dc, 0xf6fcff]
      ][season]
  for (let i = 0; i < 6; i++) {
    const x = -1.06 + i * 0.42
    ball(frame, fields[i % 2], x, -0.833, 0.251, 0.326, 0.364 + 0.143 * sin(i * 1.243), 0.093, 9)
  }
  for (let j of [0, 1]) box(frame, milk, 0, 0, 0.37, j ? 2.59 : 0.093, j ? 0.092 : 2.266, 0.087, 0.034)
  box(frame, oak, 0, -1.234, 0.187, 3.42, 0.162, 0.619)
  box(frame, tan, 0, -1.168, 0.204, 3.453, 0.087, 0.63, 0.041)
  cylinder(frame, oak, 0, 1.449, 0.363, 0.049, 3.859).rotation.z = PI / 2
  for (let d of [-1, 1]) {
    ball(frame, gold, d * 1.96, 1.447, 0.365, 0.123)
    for (let j = 0; j < 4; j++) {
      const rx = 1.106 + j * 0.159
      ring(frame, tan, d * rx, 1.394, 0.364, 0.104, 0.029, false, 9).rotation.y = PI / 2
      const c = j % 2 ? curtain : new T.Color(curtain).lerp(new T.Color(milk), 0.33).getHex()
      wire(
        frame,
        c,
        [
          [d * rx, 1.289, 0.464],
          [d * (1.132 + j * 0.167), 0.923, 0.457],
          [d * (1.238 + j * 0.136), 0.352, 0.458],
          [d * (1.46 + j * 0.068), -0.36, 0.478],
          [d * (1.266 + j * 0.171), -1.336, 0.5]
        ],
        0.13,
        11
      )
      ball(frame, c, d * (1.266 + j * 0.171), -1.327, 0.5, 0.136, 0.099, 0.122)
    }
    box(frame, gold, d * 1.556, -0.347, 0.494, 0.473, 0.14, 0.372)
    flower(frame, d * 1.559, -0.34, 0.737, milk, 0.167)
  }
  const pot = group(frame, x < 0 ? 0.744 : -0.66, -1.068, 0.421)
  cylinder(pot, 0xd67955, 0, 0.132, 0, 0.191, 0.294, 0.226)
  cylinder(pot, 0xffba77, 0, 0.271, 0, 0.244, 0.077)
  for (let i = -1; i <= 1; i++) {
    const f = group(pot, 0, 0.328, 0)
    f.rotation.z = i * 0.483
    ball(f, 0x78b352, 0, 0.147, 0, 0.082, 0.257, 0.072)
    flower(f, 0, 0.32, 0.071, i ? gold : rose, 0.152)
  }
}
export function interior(g, area, season, period, home) {
  const loft = area === 'loft',
    [, curtain, board, wall, stripe] = finishes.wall[loft ? 4 : home?.wall || 0]
  box(g, oak, 0, -0.24, 0, 12.7, 0.44, 11.35, 0.193)
  box(g, loft ? 0xffeadb : wall, 0, 2.13, -5.688, 12.73, 4.48, 0.348, 0.15)
  for (let i = -13; i <= 13; i++) {
    const x = i * 0.467
    box(g, loft ? 0xf8dec8 : stripe, x, 2.59, -5.505, 0.094, 3.223, 0.02, 0)
    box(g, board, x, 0.54, -5.489, 0.462, 1.193, 0.14, 0.05)
  }
  for (let h of [0.122, 1.166, 4.323]) box(g, h > 1.2 ? oak : tan, 0, h, -5.449, 12.77, 0.168, 0.343, 0.069)
  for (let d of [-1, 1]) {
    box(g, board, d * 6.261, 0.52, 0, 0.237, 1.216, 11.38, 0.085)
    box(g, tan, d * 6.261, 1.13, 0, 0.27, 0.144, 11.39, 0.085)
    box(g, tan, d * 6.196, 2.138, -5.404, 0.298, 4.387, 0.295, 0.074)
    box(g, oak, d * 6.196, 0.621, 5.536, 0.308, 1.37, 0.309, 0.082)
    windowView(g, d * 3.369, curtain, period, season)
  }
  bunting(g, -1.72, 4.097, -5.127, 3.44, 0.472, [gold, rose, mint, blue, milk])
  const clock = group(g, 0, 2.363, -5.228)
  for (let i of [-1, 1]) ball(clock, oak, 0.429 * i, 0.426, -0.015, 0.217, 0.26, 0.16)
  cylinder(clock, oak, 0, 0, 0, 0.653, 0.175, 0.653, 32).rotation.x = PI / 2
  cylinder(clock, milk, 0, 0, 0.088, 0.542, 0.07, 0.542, 32).rotation.x = PI / 2
  for (let i = 0; i < 12; i++)
    ball(
      clock,
      i % 3 ? tan : rose,
      0.438 * sin((i * PI) / 6),
      0.438 * cos((i * PI) / 6),
      0.126,
      i % 3 ? 0.029 : 0.051
    )
  const now = new Date()
  for (const [length, angle] of [
    [0.25, ((now.getHours() + now.getMinutes() / 60) * PI) / 6],
    [0.371, (now.getMinutes() * PI) / 30]
  ]) {
    const hand = group(clock, 0, 0, 0.155)
    hand.rotation.z = -angle
    box(hand, brown, 0, length * 0.5, 0, 0.051, length, 0.044, 0.018)
  }
  ball(clock, rose, 0, 0, 0.205, 0.064)
}
export function doorway(p, loc) {
  const loft = loc.id === 'loft'
  const g = group(p)
  if (loft) {
    for (let j = 0; j < 4; j++) {
      box(g, oak, 0, 0.176 * (j + 1), 0.474 - j * 0.334, 1.284, 0.341 * (j + 1), 0.36)
      box(g, tan, 0, 0.343 * (j + 1), 0.474 - j * 0.334, 1.357, 0.078, 0.38)
    }
    for (const d of [-1, 1]) {
      cylinder(g, oak, d * 0.641, 1.191, -0.476, 0.063, 1.643)
      ball(g, 0xffcc7b, d * 0.641, 2.039, -0.476, 0.137)
    }
    badge(g, gold, 'star', 0, 1.87, -0.434, 0.327)
  } else {
    box(g, 0xb85c50, 0, 0.046, 0, 2.211, 0.065, 1.08, 0.032)
    box(g, rose, 0, 0.089, 0, 2.071, 0.029, 0.963, 0.014)
    for (let j = -4; j <= 4; j++)
      for (let d of [-1, 1]) box(g, milk, j * 0.205, 0.08, d * 0.602, 0.079, 0.052, 0.244, 0.021)
    for (let d of [-1, 1])
      box(g, milk, d * 0.142, 0.116, 0.03, 0.439, 0.031, 0.116, 0.013).rotation.y = d * 0.71
  }
  bake(g)
}
export function dock(p) {
  const dock = group(p)
  for (let i = 0; i < 8; i++) {
    box(dock, i % 2 ? 0xe1a868 : 0xe9b579, 0, 0.093, -0.517 + i * 0.246, 2.272, 0.207, 0.231, 0.047)
    for (let d of [-1, 1]) cylinder(dock, brown, d * 0.858, 0.197, -0.517 + i * 0.246, 0.019, 0.014)
  }
  for (let d of [-1, 1]) {
    for (let j of [-0.42, 0.982]) {
      cylinder(dock, oak, d * 1.082, 0.28, j, 0.116, 0.746)
      cylinder(dock, tan, d * 1.082, 0.652, j, 0.139, 0.079)
      ring(dock, milk, d * 1.082, 0.529, j, 0.116, 0.031, true)
    }
    wire(
      dock,
      milk,
      [
        [d * 1.082, 0.496, -0.42],
        [d * 1.082, 0.338, 0.271],
        [d * 1.082, 0.496, 0.982]
      ],
      0.035
    )
  }
  bake(dock)
  const hull = group(p, 0, 0.279, 2.254)
  hull.rotation.y = 0.136
  ball(hull, 0x469aaf, 0, 0.112, 0, 1.992, 0.529, 0.864, 24)
  ball(hull, oak, 0, 0.47, 0, 1.909, 0.199, 0.849, 24)
  ball(hull, tan, 0, 0.544, 0, 1.746, 0.161, 0.784, 24)
  for (const d of [-1, 1]) box(hull, 0xf6c986, d * 1.05, 0.701, 0, 0.43, 0.116, 1.247)
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.58,
      z = 0.841 * Math.sqrt(1 - (x / 1.97) ** 2)
    ball(hull, milk, x, 0.19, z, 0.106, 0.102, 0.063, 8)
  }
  ring(hull, milk, -0.92, 0.429, 0.752, 0.277, 0.076)
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2
    box(hull, rose, -0.92 + 0.277 * sin(a), 0.429 + 0.277 * cos(a), 0.771, 0.129, 0.178, 0.157).rotation.z =
      -a
  }
  const sail = group(hull, 0.827, 0.676, -0.142)
  cylinder(sail, oak, 0, 1.329, 0, 0.057, 2.681)
  ball(sail, gold, 0, 2.764, 0, 0.102)
  box(sail, rose, 0.328, 2.539, 0, 0.622, 0.297, 0.066)
  for (let i = 0; i < 4; i++) {
    const y1 = i * 0.511 + 0.201,
      y2 = y1 + 0.531
    const path = new T.Shape([
      new T.Vector2(-0.084, y1),
      new T.Vector2(-0.084, y2),
      new T.Vector2(-1.271 + 0.494 * y2, y2),
      new T.Vector2(-1.271 + 0.494 * y1, y1)
    ])
    mesh(sail, new T.ExtrudeGeometry(path, { depth: 0.053, bevelEnabled: false }), i % 2 ? milk : 0xffac77)
  }
  badge(sail, 0xffc543, 'star', -0.481, 0.759, 0.096, 0.242)
  bake(hull)
  shade(p, 4.548, 2.013, 0, 2.219, 0.102)
  p.userData.tick = (t, dt, n, still) => {
    if (still) return
    hull.rotation.z = 0.034 * sin(t * 1.43)
    hull.position.y = 0.283 + 0.059 * sin(t * 2.05)
  }
}
function surf(root) {
  const g = group(root)
  const r = random(460)
  for (let i = 0; i < 38; i++) {
    const x = r() * 13.419 - 6.71,
      z = 7.882 + r() * (Math.sqrt(10.23 ** 2 - x * x) - 7.87)
    if (Math.abs(x) < 1.49) continue
    ball(g, i % 4 ? 0xfffee8 : 0x87e4dc, x, 0.044, z, 0.093 + r() * 0.234, 0.019, 0.034, 7)
  }
  for (let d of [-1, 1])
    for (let j = 0; j < 6; j++) {
      const z = 7.703 + j * 0.207,
        x = d * (5.11 - j * 0.285)
      ball(g, j % 2 ? 0x97c4d4 : 0xb7cece, x, 0.086, z, 0.346, 0.157 + r() * 0.282, 0.356)
      if (j === 3) badge(g, 0xf78e78, 'star', x, 0.497, z + 0.062, 0.162).rotation.x = -1.142
    }
  bake(g)
  const foam = group(root)
  for (let i = 0; i < 51; i++) {
    const x = (i - 25) * 0.255,
      z = 7.605 + cos(x * 2.178) * 0.095
    if (Math.abs(x) < 1.27) continue
    ball(foam, i % 5 ? 0xfffdeb : 0xbffff6, x, 0.038, z, 0.231, 0.067, 0.172, 7)
  }
  bake(foam)
  return t => {
    foam.position.z = 0.099 * sin(t * 2.7)
    foam.position.y = 0.018 * sin(t * 1.35)
  }
}
function spring(root) {
  const g = group(root, 3.56, 0.031, -2.66)
  cylinder(g, 0x65d5e7, 0, 0, 0, 3.297, 0.067, 3.297, 52)
  ring(g, 0xb8ecd9, 0, 0.043, 0, 3.279, 0.088, true, 48)
  const r = random(4114)
  for (let i = 0; i < 39; i++) {
    const a = (i * TAU) / 39
    if (sin(a) > 0.05 && sin(a) < 0.76 && cos(a) < 0) continue
    const x = sin(a) * 3.247,
      z = cos(a) * 3.247
    ball(
      g,
      [0xa3b9a9, 0xe6c79a, 0xeeceac, 0xa0b2ac][i % 4],
      x,
      0.071,
      z,
      0.207 + r() * 0.174,
      0.11 + r() * 0.217,
      0.269,
      9
    )
    if (i % 5 === 0) {
      for (let j = -1; j <= 1; j++)
        ball(g, 0x74b349, x + j * 0.102, 0.237, z, 0.076, 0.427, 0.064, 6).rotation.z = -j * 0.261
      cylinder(g, 0xab643e, x, 0.751, z, 0.086, 0.259)
    }
  }
  for (let i = 0; i < 27; i++) {
    const a = i * 2.41,
      d = 2.02 + r() * 0.995,
      x = d * sin(a),
      z = d * cos(a)
    const pad = group(g, x, 0.114, z)
    pad.rotation.y = a
    ball(pad, i % 2 ? 0x91ca69 : 0x61b98e, 0, 0, 0, 0.319, 0.046, 0.268, 8)
    if (i % 4 === 0) {
      flower(pad, 0, 0.13, 0, i % 8 ? 0xff8aa3 : 0xfff4e2, 0.231, true)
      flower(pad, 0, 0.159, 0, 0xffcfb8, 0.149, true)
    }
  }
  for (let i = 0; i < 18; i++) {
    const z = -5.323 - i * 0.212,
      x = streamX(z)
    ball(g, 0x65d5e7, x - 3.56, 0.011, z + 2.66, 0.849, 0.051, 0.502, 14)
    for (const d of [-1, 1])
      ball(
        g,
        i % 2 ? 0xaac092 : 0xb9c0a9,
        x - 3.56 + d * 0.785,
        0.093,
        z + 2.66,
        0.253,
        0.145 + r() * 0.121,
        0.232,
        7
      )
  }
  const fall = group(g, streamX(-8.68) - 3.56, 0, -8.68 + 2.66)
  for (let i = 0; i < 15; i++) {
    const x = -1.14 + r() * 2.28,
      y = 0.331 + r() * 1.02
    ball(fall, [0xc5c6ba, 0x93aba3, 0x829696][i % 3], x, y * 0.436, -0.466 - r() * 0.59, 0.654, y, 0.59, 10)
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.237
    wire(
      fall,
      i % 2 ? 0x87ddef : 0xbcf9ff,
      [
        [x, 1.75, -0.627],
        [x, 1.662, -0.323],
        [x, 1.484, -0.082],
        [x, 0.192, 0.168]
      ],
      0.177,
      10
    )
    ball(fall, 0xfffdeb, x, 0.176, 0.236 + r() * 0.134, 0.206, 0.123 + r() * 0.185, 0.182)
  }
  bake(g)
  const wake = group(root)
  for (let i = 0; i < 48; i++) {
    const a = (i * TAU) / 48,
      d = 2.431 * r()
    ball(
      wake,
      i % 4 ? 0xabebe5 : 0xfffee4,
      3.56 + d * sin(a),
      0.084,
      -2.66 + d * cos(a),
      0.07 + r() * 0.22,
      0.012,
      0.035,
      7
    )
  }
  for (let i = 0; i < 12; i++)
    ball(wake, 0xfffbe9, streamX(-8) + r() - 0.5, 0.133, -8.324 + r() * 2.41, 0.157, 0.041, 0.068, 7)
  bake(wake)
  return t => {
    wake.position.z = 0.112 * sin(2.421 * t)
    wake.position.x = 0.054 * cos(t * 1.613)
  }
}
function balloon(root, x, y, z, theme) {
  const g = group(root, x, y, z)
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10
    ball(g, i % 2 ? milk : theme, 0.63 * sin(a), 2.47, 0.631 * cos(a), 0.455, 1.173, 0.46, 10)
  }
  ball(g, theme, 0, 2.48, 0, 1.023, 1.231, 1.033)
  cylinder(g, gold, 0, 1.464, 0, 0.346, 0.132, 0.39)
  for (let d of [-1, 1]) for (let a of [-1, 1]) cylinder(g, oak, 0.244 * d, 0.956, 0.211 * a, 0.025, 1.054)
  box(g, oak, 0, 0.317, 0, 0.787, 0.47, 0.654)
  box(g, tan, 0, 0.496, 0, 0.864, 0.126, 0.739)
  badge(g, 0xf0827f, 'heart', 0, 0.319, 0.372, 0.155)
  bake(g)
  return g
}
function summit(root) {
  const g = group(root)
  // A tiny skyline, down among the clouds beyond the rail.
  const skyline = group(g, 0, -0.59, -13.91)
  for (let i = -6; i <= 6; i++) {
    const s = group(skyline, i * 1.254, 0.13 + 0.274 * sin(i * 6.215), 0.317 * cos(i * 2))
    const paint = [0x97dad5, 0xdaa0ea, 0xf29377, 0x6aaaca, 0xfdacb8][(i + 7) % 5]
    const h = 1.104 + 0.561 * sin(i * 8.3)
    cylinder(s, 0xefcc98, 0, h * 0.5, 0, 0.473, h)
    for (let d of [-1, 1]) box(s, 0xfff593, d * 0.197, h * 0.65, 0.432, 0.12, 0.191, 0.081)
    cylinder(s, paint, 0, h + 0.346, 0, 0.654, 0.734, 0.112)
    ball(s, paint, 0, h + 0.692, 0, 0.124)
    ball(s, 0xfffaf6, 0, 0.048, 0.656, 0.9, 0.388, 0.673, 9)
  }
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.146
    const x = 9.83 * sin(a),
      z = -9.83 * cos(a)
    cylinder(g, oak, x, 0.692, z, 0.097, 1.434)
    ball(g, tan, x, 1.433, z, 0.156)
    if (i === 5) continue
    const b = a + 0.146
    for (let k = 0; k < 2; k++)
      wire(
        g,
        milk,
        [
          [x, 0.522 + k * 0.627, z],
          [9.83 * sin(a + 0.073), 0.295 + k * 0.627, -9.83 * cos(a + 0.073)],
          [9.83 * sin(b), 0.522 + k * 0.627, -9.83 * cos(b)]
        ],
        0.041,
        6
      )
  }
  bake(g)
  const floats = [
    balloon(root, -5.406, 1.96, -10.427, rose),
    balloon(root, 5.773, 1.873, -11.223, mint),
    balloon(root, 1.92, 3.304, -14.462, gold)
  ]
  floats[2].scale.setScalar(0.665)
  return t =>
    floats.forEach((g, i) => {
      g.position.y = [1.96, 1.87, 3.3][i] + 0.334 * sin(t * 0.82 + i * 4)
      g.rotation.z = 0.071 * sin(t * 0.6 + i * 3)
    })
}
function starlight(root, low) {
  const g = group(root)
  const moon = group(root, 0, 2.293, -10.346)
  badge(moon, 0xffe18e, 'moon', 0, 0, 0, 1.936)
  eyes(moon, -1.148, 0.184, 0.594, 1.628)
  for (let i = -3; i <= 3; i++)
    ball(moon, 0xffe8d4, i * 0.702, -1.422, -0.139, 0.847, 0.57 + 0.384 * cos(i * 3.514), 0.781)
  bloom(moon, 0xffde75, -0.297, 0.285, -0.273, 6.23, 0.46)
  for (let d of [-1, 1])
    for (let i = 0; i < 8; i++) {
      const a = 0.175 + 0.353 * i,
        x = sin(a) * 9.867 * d,
        z = -cos(a) * 9.867
      cylinder(g, oak, x, 0.574, z, 0.094, 1.182)
      ball(g, gold, x, 1.043, z, 0.182, 0.091, 0.182)
      badge(g, i % 2 ? 0xffeaa7 : 0xffc777, 'star', x, 1.445, z, 0.365)
      if (!low || i % 3 === 0) bloom(g, 0xffdc82, x, 1.457, z + 0.22, 1.93, 0.528)
    }
  bake(g)
  bake(moon)
  return t => {
    moon.position.y = 2.431 + 0.187 * sin(t * 0.831)
  }
}
function gateway(root, season, night) {
  const g = group(root, 0, 0, -9.894)
  const colors = [
    [0xffa2b6, 0xffc7cd, milk],
    [mint, blue, gold],
    [0xff985d, gold, 0xdc6951],
    [0xa4b9fb, milk, 0xebc4ff]
  ][season]
  for (let d of [-1, 1]) {
    cylinder(g, oak, 3.572 * d, 1.612, 0, 0.127, 3.27, 0.103)
    ball(g, gold, 3.572 * d, 3.274, 0, 0.174)
  }
  bunting(g, -3.57, 3.121, 0, 7.14, 0.496, colors)
  const lights = []
  for (let i = -4; i <= 4; i++) {
    const o = group(g, i * 0.806, 2.113 + i * i * 0.029, 0)
    lights.push(o)
    const paint = colors[(i + 4) % 3]
    if (season === 0) flower(o, 0, 0, 0, paint, 0.361)
    if (season === 1) {
      cylinder(o, oak, 0, 0.283, 0, 0.172, 0.093)
      ball(o, paint, 0, 0, 0, 0.244, 0.318, 0.244)
      cylinder(o, oak, 0, -0.283, 0, 0.172, 0.093)
      if (night) bloom(o, 0xffce5d, 0, 0, 0.083, 1.269, 0.618)
    }
    if (season === 2) {
      ball(o, 0xc88049, 0, 0, 0, 0.221, 0.342, 0.211)
      ball(o, brown, 0, 0.193, 0, 0.264, 0.137, 0.251)
      cylinder(o, brown, 0, 0.363, 0, 0.047, 0.133)
    }
    if (season === 3) badge(o, paint, 'star', 0, 0, 0, 0.319)
    bake(o)
    wire(
      g,
      oak,
      [
        [o.position.x, o.position.y + 0.23, 0],
        [o.position.x, 2.72 + i * i * 0.026, 0]
      ],
      0.013,
      3
    )
  }
  bake(g)
  return t =>
    lights.forEach((o, i) => {
      o.rotation.z = 0.121 * sin(2 * t + 0.49 * i)
    })
}
export function outdoors(root, area, season, period, low) {
  if (area === 'woods') return spring(root)
  if (area === 'beach') return surf(root)
  if (area === 'trip') return gateway(root, season, period === 3)
  if (area === 'lookout') return summit(root)
  if (area === 'stroll') return starlight(root, low)
}
