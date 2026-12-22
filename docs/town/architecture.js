import { finishes } from './finishes.js'
import {
  T,
  PI,
  TAU,
  cos,
  sin,
  group,
  ball,
  box,
  cylinder,
  wire,
  lathe,
  shade,
  badge,
  ring,
  bake,
  bloom,
  random,
  seeded
} from './primitives.js'

const cream = 0xffedc2,
  wood = 0xb16c44,
  white = 0xfffaf0,
  trim = 0xffd893,
  dark = 0x804933,
  glass = 0x8bd7d8
const styles = {
  school: [0xe8694e, 0xc84d40, 0xffe3a1],
  love: [0xb398ef, 0x8764c3, 0xffebd7],
  stan: [0x62cdb8, 0x31998e, 0xf8efbf],
  renai: [0xff7593, 0xe34e66, 0xffdfcd],
  night: [0x5665b3, 0x3a4381, 0xdad9ff],
  home: [0xffaf52, 0xdb7335, 0xffe9bd],
  library: [0x76aecb, 0x537898, 0xffedce],
  app: [0x9c9cee, 0x6a62b7, 0xffe2c1],
  mail: [0xee6762, 0xbe4e4c, 0xfde6b2],
  tailor: [0xed95b0, 0xdc667e, 0xffebd0],
  florist: [0x82c862, 0x499858, 0xffefc1],
  decor: [0xf1a35f, 0xc27242, 0xffebbf]
}
export function emblem(p, id, x, y, z, scale = 1) {
  const e = group(p, x, y, z)
  e.scale.setScalar(scale)
  if (id === 'school') {
    cylinder(e, wood, 0, 0, 0, 0.51, 0.14, 0.51, 32).rotation.x = PI / 2
    ring(e, trim, 0, 0, 0.09, 0.471, 0.053)
    cylinder(e, ivory(), 0, 0, 0.083, 0.435, 0.037, 0.435, 32).rotation.x = PI / 2
    for (let i = 0; i < 12; i++)
      ball(e, dark, 0.36 * sin((i * TAU) / 12), 0.36 * cos((i * TAU) / 12), 0.115, 0.023)
    const large = group(e, 0, 0, 0.156),
      short = group(e, 0, 0, 0.171)
    box(large, dark, 0, 0.138, 0, 0.052, 0.339, 0.04, 0.019)
    bake(large)
    box(short, dark, 0, 0.087, 0, 0.069, 0.254, 0.046, 0.022)
    bake(short)
    let last = -1
    e.userData.tick = () => {
      const moment = Math.floor(Date.now() / 60000)
      if (last === moment) return
      const now = new Date()
      last = moment
      large.rotation.z = (-TAU * now.getMinutes()) / 60
      short.rotation.z = (-TAU * (now.getHours() + now.getMinutes() / 60)) / 12
    }
    e.userData.tick()
    ball(e, dark, 0, 0, 0.14, 0.057)
  } else if (id === 'love') {
    ball(e, white, 0, 0.157, 0, 0.35, 0.32, 0.17)
    for (const d of [-1, 1]) ball(e, white, d * 0.327, 0.057, 0, 0.26, 0.228, 0.154)
    box(e, white, 0, 0.004, 0, 0.85, 0.34, 0.26, 0.12)
    const beads = group(e, 0, -0.38, 0.046)
    for (let i = -1; i <= 1; i++)
      badge(beads, 0x82c8f1, 'drop', 0.292 * i, -0.068 * (1 - Math.abs(i)), 0.038, 0.163)
    bake(beads)
    e.userData.tick = (t, dt, bright, still) => {
      if (!still) {
        beads.position.y = -0.41 + sin(t * 3.25) * 0.069
        beads.rotation.z = sin(t * 2.336) * 0.112
      }
    }
  } else if (id === 'renai' || id === 'night' || id === 'stan') {
    const shape = id === 'renai' ? 'heart' : id === 'stan' ? 'star' : 'moon'
    const o = badge(e, id === 'renai' ? 0xffdece : 0xffd456, shape, 0, 0, 0.038, 0.505)
    o.rotation.x = -0.055
    ball(e, 0xfff6cf, -0.218, 0.195, 0.166, 0.073, 0.044, 0.024)
    if (id === 'stan') {
      const light = bloom(e, 0xffe793, 0, 0.34, 0.212, 0.52, 0.93)
      e.userData.tick = (t, dt, bright, still) => {
        if (!still) light.position.set(0.444 * sin(t * 2.32), 0.459 * cos(t * 2.32), 0.242)
      }
    } else if (id === 'renai') {
      bake(e)
      e.userData.tick = (t, dt, bright, still) => {
        if (!still) e.scale.setScalar(scale * (1 + 0.063 * sin(t * 2.44)))
      }
    }
  } else if (id === 'home' || id === 'florist') {
    flower(e, 0, 0, 0.06, id === 'home' ? 0xfff4db : 0xff8f9c, 0.48)
  } else if (id === 'app') {
    ball(e, white, 0, 0.16, 0.02, 0.3, 0.24, 0.15)
    for (let i = -1; i <= 1; i++) ball(e, white, i * 0.3, -0.245 + Math.abs(i) * 0.088, 0.07, 0.132)
  } else if (id === 'mail') {
    box(e, white, 0, 0, 0.015, 1, 0.672, 0.123, 0.07)
    wire(
      e,
      wood,
      [
        [-0.44, 0.25, 0.09],
        [0, -0.016, 0.102],
        [0.44, 0.25, 0.09]
      ],
      0.025
    )
    badge(e, 0xf25769, 'heart', 0, -0.057, 0.119, 0.134)
  } else if (id === 'library') {
    for (let i = -1; i <= 1; i++)
      box(e, [0xffb875, 0xffdead, 0x8be3ca][i + 1], i * 0.295, 0, 0.028, 0.25, 0.8, 0.132).rotation.z =
        i === 1 ? -0.16 : 0
  } else badge(e, cream, id === 'tailor' ? 'heart' : 'star', 0, 0, 0, 0.48)
  return e
}
function ivory() {
  return 0xfffcdf
}
export function flower(p, x, y, z, color, s = 0.13, up = false) {
  const g = group(p, x, y, z)
  if (up) g.rotation.x = -1.09
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5
    ball(g, color, s * 0.652 * sin(a), s * 0.652 * cos(a), 0, 0.37 * s, 0.51 * s, 0.25 * s, 6).rotation.z =
      -a
  }
  ball(g, 0xffbc38, 0, 0, 0.137 * s, 0.415 * s, 0.415 * s, 0.34 * s, 7)
}
function windowAt(b, a) {
  const p = group(b, 1.299 * sin(a), 1.09, 1.299 * cos(a))
  p.rotation.y = a
  box(p, wood, 0, 0, 0.006, 0.61, 0.83, 0.122, 0.06)
  box(p, 0xfff3d9, 0, 0, 0.071, 0.533, 0.765, 0.108, 0.05)
  box(p, 0xffc566, 0, 0, 0.132, 0.423, 0.635, 0.038, 0.018)
  box(p, cream, 0, 0, 0.156, 0.056, 0.687, 0.055, 0.014)
  box(p, cream, 0, 0, 0.154, 0.473, 0.06, 0.049, 0.014)
  box(p, wood, 0, -0.425, 0.107, 0.699, 0.115, 0.342, 0.036)
  for (let i = -1; i <= 1; i++) {
    ball(p, 0x77ac49, i * 0.181, -0.311, 0.218, 0.141, 0.123, 0.098)
    flower(p, i * 0.185, -0.239 + i * 0.032, 0.286, i ? 0xfffbef : 0xfe7782, 0.089)
  }
}
function tower(p) {
  let t = group(p, 0, 3.116, 0.837)
  box(t, cream, 0, 0.245, 0, 1.12, 1.347, 0.915, 0.125)
  for (let i of [-1, 1]) {
    box(t, wood, 0.494 * i, 0.406, 0.455, 0.108, 1.06, 0.085, 0.035)
    box(t, 0xe15a46, 0.31 * i, 1.03, 0, 0.95, 0.212, 1.224, 0.097).rotation.z = -i * 0.613
  }
  cylinder(t, wood, 0, 1.62, 0, 0.038, 0.701)
  ball(t, 0xf6b943, 0, 1.984, 0, 0.071)
  box(t, 0xffc139, 0.283, 1.796, 0.007, 0.54, 0.276, 0.08, 0.038).rotation.z = 0.074
  box(t, cream, 0, 0.118, 0.041, 1.213, 1.19, 0.943, 0.143)
  return emblem(t, 'school', 0, 0.267, 0.526, 1.001)
}
function stitch(p, arr, count, size, color) {
  for (let i = 0; i < count; i++) {
    const a = new T.Vector3(...arr((i + 0.18) / count)),
      b = new T.Vector3(...arr((i + 0.79) / count)),
      v = b.clone().sub(a)
    const q = ball(p, color, ...a.lerp(b, 0.5).toArray(), size, v.length() / 2, size, 5)
    q.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())
  }
}
export function house(parent, id, home) {
  const g = group(parent),
    p = group(g),
    [roof, rim, wall] = id === 'home' ? finishes.roof[home?.roof || 0].slice(1) : styles[id] || styles.home
  const glows = []
  let mark
  shade(g, 4.55, 4.03)
  lathe(
    p,
    wall,
    [
      [0, 0.025],
      [1.24, 0.025],
      [1.329, 0.14],
      [1.358, 0.35],
      [1.326, 1.35],
      [1.282, 1.82],
      [1.2, 2.12],
      [0, 2.21]
    ],
    28
  )
  ring(p, 0xe7ad75, 0, 0.17, 0, 1.307, 0.099, true)
  for (let i = 0; i < 22; i++) {
    const a = (i * TAU) / 22
    box(
      p,
      i % 2 ? 0xf1c086 : 0xffd99d,
      sin(a) * 1.305,
      0.24,
      cos(a) * 1.305,
      0.36,
      0.269,
      0.148,
      0.062
    ).rotation.y = a
  }
  // Plank door with a glazed fanlight, brass handle and two soft steps.
  const door = group(p, 0, 0.047, 1.311)
  box(door, dark, 0, 0.708, 0, 1.014, 1.278, 0.175, 0.08)
  cylinder(door, dark, 0, 1.225, 0, 0.505, 0.171, 0.505, 28).rotation.x = PI / 2
  const doorTone = {
    love: [0xa57ec8, 0xbb96d9],
    stan: [0x64b79e, 0x79c7ac],
    renai: [0xe48580, 0xed9991],
    night: [0x5362ab, 0x6a7bb6],
    home: [0x81b261, 0x90c777]
  }[id] || [0xd7915b, 0xe39e62]
  for (let i = -3; i <= 3; i++) {
    const h = 1.211 + Math.sqrt(0.43 * 0.43 - (i * 0.12) ** 2)
    box(door, doorTone[Math.abs(i % 2)], i * 0.12, h / 2, 0.106, 0.119, h, 0.072, 0.016)
  }
  for (let i of [-1, 1]) box(door, trim, 0.505 * i, 0.687, 0.086, 0.118, 1.193, 0.162, 0.05)
  wire(
    door,
    trim,
    Array.from({ length: 15 }, (_, i) => [
      0.5 * cos((i * PI) / 14),
      1.26 + 0.5 * sin((i * PI) / 14),
      0.088
    ]),
    0.062,
    22
  )
  ball(door, 0xfbe591, 0.282, 0.846, 0.189, 0.078)
  ring(door, 0xffe2aa, 0, 1.3, 0.15, 0.163, 0.043)
  cylinder(door, glass, 0, 1.3, 0.165, 0.138, 0.028, 0.138, 20).rotation.x = PI / 2
  box(door, cream, 0, 1.3, 0.193, 0.037, 0.269, 0.022, 0.008)
  box(door, cream, 0, 1.3, 0.193, 0.269, 0.037, 0.022, 0.008)
  box(door, 0xe5b684, 0, 0.05, 0.26, 1.4, 0.19, 0.77, 0.08)
  box(door, 0xffe7b6, 0, 0.186, 0.14, 1.25, 0.154, 0.444, 0.065)
  for (let a of [-0.938, 0.938, 2.32, -2.32]) {
    windowAt(p, a)
    if (Math.abs(a) < 1) {
      const sparkle = bloom(g, 0xffcd79, 1.544 * sin(a), 1.123, 1.544 * cos(a), 1.439, 0.642)
      glows.push(sparkle)
      sparkle.visible = false
    }
  }
  // Quilted domed roof, with a scalloped rolled hem.
  const hem = 1.927
  ring(p, rim, 0, hem - 0.055, 0, 1.481, 0.144, true)
  lathe(
    p,
    roof,
    [
      [0, 1.83],
      [1.57, 1.83],
      [1.686, 1.98],
      [1.645, 2.217],
      [1.495, 2.55],
      [1.282, 2.894],
      [0.997, 3.158],
      [0.665, 3.359],
      [0.382, 3.443],
      [0, 3.5]
    ],
    32
  )
  for (let i = 0; i < 18; i++) {
    const a = (i * TAU) / 18
    ball(p, roof, 1.516 * sin(a), hem + 0.073, 1.516 * cos(a), 0.304, 0.203, 0.217, 10).rotation.y = a
  }
  for (let k of [-1.91, -0.74, 0.74, 1.91]) {
    stitch(
      p,
      t => {
        let a = t * 1.386
        let r = 1.706 * cos(a)
        return [r * sin(k), 2.045 + 1.47 * sin(a), r * cos(k)]
      },
      12,
      0.021,
      0xffe9b3
    )
  }
  stitch(p, t => [1.679 * sin(TAU * t), 2.155, 1.679 * cos(TAU * t)], 51, 0.019, 0xffedae)
  if (id === 'school') mark = tower(p)
  else {
    const e = group(p, 0, 2.717, 1.497)
    e.rotation.x = -0.41
    mark = emblem(e, id, 0, 0, 0, 1.11)
    if (id === 'renai' || id === 'home') {
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6
        ball(
          p,
          id === 'renai' ? 0x7bbb5c : 0xf8bd37,
          0.31 * sin(a),
          3.475,
          0.31 * cos(a),
          0.156,
          0.078,
          0.389
        ).rotation.y = a
      }
      cylinder(p, 0x88b554, 0, 3.608, 0, 0.095, 0.344, 0.071)
    } else {
      const chimney = group(p, 0.966, 2.873, -0.244)
      chimney.rotation.z = -0.103
      cylinder(chimney, wall, 0, 0.178, 0, 0.239, 0.806)
      cylinder(chimney, trim, 0, 0.602, 0, 0.302, 0.197)
      cylinder(chimney, wood, 0, 0.707, 0, 0.203, 0.02)
    }
  }
  if (id === 'night' || id === 'renai' || id === 'stan') {
    for (let i = 0; i < 17; i++) {
      const a = i * 2.43,
        phi = 0.231 + (i % 5) * 0.22
      if (cos(a) > 0.88) continue
      const t = group(p, 1.698 * cos(phi) * sin(a), 2.064 + 1.46 * sin(phi), 1.698 * cos(phi) * cos(a))
      t.rotation.order = 'YXZ'
      t.rotation.y = a
      t.rotation.x = -phi
      if (id === 'night') badge(t, 0xffdf80, 'star', 0, 0, 0, 0.068)
      else ball(t, 0xffefb1, 0, 0, 0, 0.058, 0.082, 0.032)
    }
  }
  bake(p)
  g.userData.tick = (time, dt, bright, still) => {
    mark?.userData.tick?.(time, dt, bright, still)
    for (const glow of glows) glow.visible = bright
  }
  return g
}
export function fountain(p) {
  const root = group(p),
    g = group(root)
  shade(root, 4.19, 3.875)
  lathe(
    g,
    0xc4e6ce,
    [
      [0, 0.02],
      [1.364, 0.02],
      [1.5, 0.105],
      [1.495, 0.244],
      [1.39, 0.299],
      [0, 0.299]
    ],
    32
  )
  ring(g, cream, 0, 0.171, 0, 1.441, 0.069, true)
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16
    ball(
      g,
      i % 2 ? 0xa2dfda : 0xb7ece3,
      sin(a) * 1.301,
      0.457,
      cos(a) * 1.301,
      0.306,
      0.336,
      0.227
    ).rotation.y = a
  }
  cylinder(g, 0x65cbd9, 0, 0.491, 0, 1.288, 0.192, 1.288, 40)
  const pearl = group(root)
  ball(pearl, 0xede7ff, 0, 0, 0, 0.397, 0.401, 0.397, 24)
  ring(pearl, 0xffdeaa, 0, 0, 0, 0.393, 0.022, true, 38)
  ball(pearl, 0xfff3dc, 0.171, 0.22, 0.23, 0.053)
  ball(pearl, white, -0.12, 0.161, 0.311, 0.098)
  ball(pearl, 0xffddaf, 0.051, 0.199, 0.331, 0.047)
  bake(pearl)
  bloom(pearl, 0xffcd85, 0, 0, 0, 1.78, 0.52)
  for (let r of [0.405, 0.728, 1.03]) ring(g, 0xd9fcff, 0, 0.592, 0, r, 0.023, true, 40)
  bake(g)
  const drops = group(root)
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6
    wire(
      drops,
      0xa7f2f5,
      [
        [0, 0.621, 0],
        [0.196 * sin(a), 1.134, 0.196 * cos(a)],
        [0.423 * sin(a), 1.19, 0.423 * cos(a)],
        [0.754 * sin(a), 0.613, 0.754 * cos(a)]
      ],
      0.024,
      10
    )
    ball(drops, white, 0.754 * sin(a), 0.625, 0.754 * cos(a), 0.071)
  }
  bake(drops)
  const sparkles = group(root)
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    ball(
      sparkles,
      i % 2 ? 0xfffdcd : 0xffffff,
      0.614 * sin(a),
      1.46 + 0.398 * sin(a * 5),
      0.613 * cos(a),
      0.015 + (i % 4) * 0.007
    )
  }
  bake(sparkles)
  sparkles.traverse(o => (o.castShadow = false))
  root.userData.tick = (t, dt, bright, still) => {
    pearl.position.y = 1.567 + (still ? 0 : 0.107 * sin(t * 2.156))
    if (!still) {
      drops.rotation.y = t * 0.374
      sparkles.rotation.y = -t * 0.551
      sparkles.position.y = 0.091 * sin(t * 3)
    }
  }
  return root
}
export function tree(p, x, z, s = 1, kind = 0) {
  const g = group(p, x, 0, z)
  const r = random(seeded([x, z, kind].join(':')))
  cylinder(g, 0x985a3a, 0, 0.703, 0, 0.182, 1.38, 0.11, 9)
  for (const d of [-1, 1])
    wire(
      g,
      wood,
      [
        [0, 0.52, 0],
        [0.235 * d, 0.902, 0],
        [0.389 * d, 1.253, 0]
      ],
      0.068,
      5
    )
  const tone = [0x89bf57, 0x67bb88, 0xbbd464, 0xff9eae, 0xffc665, 0x93cbc8, 0xc5a1e3, 0xfff0d3][kind % 8]
  const pine = kind === 5
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5
    ball(g, tone, 0.48 * sin(a), 1.392 + r() * 0.23, 0.48 * cos(a), 0.621, 0.588, 0.6, 10)
  }
  ball(g, tone, 0, 2.019, 0, 0.805, pine ? 1.076 : 0.817, 0.826, 14)
  for (let i = 0; i < 13; i++) {
    const a = i * 2.416
    const y = r() * 0.96 + 0.03
    const radius = y < 0.38 ? 1.024 : 0.828 * Math.sqrt(1 - (y - 0.421) ** 2)
    const leaf = ball(
      g,
      i % 4 === 0 ? cream : new T.Color(tone).lerp(new T.Color(0xfff1c8), 0.38),
      sin(a) * radius,
      1.546 + y,
      cos(a) * radius,
      0.045,
      0.093,
      0.05,
      6
    )
    leaf.rotation.z = 0.519 + i
  }
  if (kind === 1 || kind === 3 || kind === 5) {
    stitch(
      g,
      t => {
        const a = 0.272 + 2.62 * t
        return [0.814 * cos(a), 2.015 + (pine ? 1.089 : 0.827) * sin(a), 0.051]
      },
      12,
      0.024,
      0xffe5ae
    )
  }
  g.scale.setScalar(s)
  return g
}
export function fence(p, x, z, angle = 0, len = 1.75) {
  const g = group(p, x, 0, z)
  g.rotation.y = angle
  for (let d of [-1, 1]) {
    box(g, 0xc98851, (d * len) / 2, 0.388, 0, 0.153, 0.776, 0.166, 0.046)
    ball(g, 0xffdda2, (d * len) / 2, 0.775, 0, 0.1, 0.069, 0.1)
  }
  wire(
    g,
    0xe5ab72,
    [
      [-len / 2, 0.574, 0],
      [0, 0.441, 0],
      [len / 2, 0.574, 0]
    ],
    0.045,
    6
  )
  return g
}
export function lamp(p, x, z, flip = 1) {
  const g = group(p, x, 0, z)
  cylinder(g, wood, 0, 0.163, 0, 0.161, 0.312, 0.119)
  wire(
    g,
    0xb97241,
    [
      [0, 0.17, 0],
      [0, 1.568, 0],
      [0.052 * flip, 1.856, 0],
      [0.319 * flip, 1.941, 0],
      [0.47 * flip, 1.715, 0]
    ],
    0.066,
    13
  )
  cylinder(g, 0xd47c45, 0.469 * flip, 1.641, 0, 0.243, 0.147, 0.106)
  ball(g, 0xffea97, 0.469 * flip, 1.443, 0, 0.195, 0.226, 0.195)
  return g
}
