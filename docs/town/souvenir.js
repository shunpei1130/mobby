import {
  PI,
  TAU,
  cos,
  sin,
  group,
  ball,
  box,
  ring,
  cylinder,
  wire,
  badge,
  lathe,
  bloom,
  bake
} from './primitives.js'
import { flower } from './architecture.js'
const cream = 0xfff4de,
  tan = 0xebb376,
  wood = 0xad653b,
  gold = 0xfcc352,
  ink = 0x493238,
  mint = 0x71bf90,
  rose = 0xf98196

function furnitureBase(g, c) {
  cylinder(g, c, 0, 0.091, 0, 0.482, 0.171, 0.432)
  cylinder(g, tan, 0, 0.486, 0, 0.102, 0.784)
  ring(g, gold, 0, 0.172, 0, 0.231, 0.048, true)
}
function light(g, root, x, y, z, r = 1.4) {
  const glow = bloom(g, 0xffdc7d, x, y, z, r, 0.771)
  const old = root.userData.tick
  glow.visible = false
  root.userData.tick = (t, dt, bright, still) => {
    old?.(t, dt, bright, still)
    glow.visible = bright
    glow.material.opacity = 0.65 + (still ? 0 : 0.126 * sin(3 * t))
  }
}
function cup(g, c, x, y, z) {
  cylinder(g, c, x, y, z, 0.146, 0.38, 0.188)
  ring(g, c, x + 0.179, y, z, 0.112, 0.033)
  cylinder(g, 0xb17052, x, y + 0.188, z, 0.158, 0.023)
}
function openPages(g, c, n) {
  for (const d of [-1, 1]) {
    const page = group(g, d * 0.299, 0.17, 0)
    page.rotation.z = d * 0.16
    box(page, c, 0, -0.049, 0, 0.656, 0.106, 0.843)
    box(page, cream, 0, 0.029, 0, 0.558, 0.139, 0.777)
    for (let i = 0; i < 3; i++) box(page, 0xbf966b, 0, 0.103, 0.227 - i * 0.062, 0.397, 0.014, 0.023)
    badge(
      page,
      n === 76 ? 0x73bf99 : n === 57 ? 0xa0bac4 : c,
      d === 1 ? 'heart' : 'star',
      0,
      0.113,
      -0.127,
      0.166
    ).rotation.x = -PI / 2
  }
}
function display(g, c, n, kind) {
  const rear = n === 11 ? gold : c
  const art = kind === 'poster' || kind === 'frame'
  const a = group(g, 0, art ? 0.842 : 1.066, 0)
  const w = art ? 1.125 : 1.781
  box(a, rear, 0, 0, 0, w, 1.284, 0.178)
  box(
    a,
    kind === 'chalk' ? 0x377151 : kind === 'window' ? 0x93cfed : cream,
    0,
    0,
    0.118,
    w - 0.181,
    1.093,
    0.063
  )
  for (let d of [-1, 1]) cylinder(g, wood, d * w * 0.345, 0.311, 0, 0.061, 0.616)
  if (kind === 'chalk') {
    for (let i = -2; i < 3; i++)
      wire(
        a,
        cream,
        [
          [-0.62, 0.163 * i, 0.172],
          [-0.442, 0.163 * i + 0.06, 0.172],
          [-0.243, 0.163 * i, 0.172]
        ],
        0.021,
        5
      )
    badge(a, cream, 'heart', 0.353, 0.05, 0.165, 0.274)
  } else if (kind === 'window') {
    box(a, cream, 0, 0, 0.173, 0.064, 1.113, 0.044)
    box(a, cream, 0, 0, 0.173, 1.557, 0.065, 0.044)
    for (let d of [-1, 1]) box(a, c, 0.687 * d, 0, 0.216, 0.246, 1.134, 0.066)
    flower(a, -0.412, -0.357, 0.184, rose, 0.176)
  } else if (kind === 'newspaper') {
    for (let i = -1; i <= 1; i++) {
      box(a, 0xbaa983, i * 0.478, 0, 0.166, 0.414, 0.744, 0.035)
      box(a, cream, i * 0.478, 0, 0.198, 0.395, 0.727, 0.031)
      for (let j = 0; j < 4; j++)
        box(a, ink, i * 0.478, 0.09 - 0.077 * j, 0.224, 0.298, 0.025, 0.012, 0.005)
      box(a, c, i * 0.478, 0.237, 0.221, 0.303, 0.124, 0.026)
    }
  } else if (kind === 'board') {
    for (let j = -3; j <= 3; j++)
      box(
        a,
        [rose, 0xffa673, gold, mint, 0x8dcfd9, 0x809edf, 0xcc9aec][j + 3],
        j * 0.203,
        0,
        0.169,
        0.192,
        0.923,
        0.05
      )
  } else {
    const pictureY = n === 91 ? 0x475880 : n === 58 ? 0x7c7dbd : n === 20 ? 0x96daca : 0xffc7ac
    box(a, pictureY, 0, 0, 0.16, 0.826, 0.883, 0.05)
    if (kind === 'poster') flower(a, 0, 0.092, 0.226, cream, 0.329)
    else {
      badge(
        a,
        n === 11 ? gold : cream,
        n === 20 ? 'heart' : n === 91 ? 'moon' : 'star',
        0,
        0.102,
        0.19,
        0.232
      )
      for (let i = -2; i <= 2; i++)
        box(
          a,
          n === 91 ? 0x29346a : mint,
          i * 0.153,
          -0.299,
          0.206,
          0.137,
          0.137 + 0.158 * Math.abs(cos(i * 2)),
          0.06
        )
    }
  }
}
function shelf(g, c, alt, n, shape) {
  for (let d of [-1, 1]) box(g, c, d * 0.784, 0.911, 0, 0.146, 1.824, 0.689)
  box(g, wood, 0, 0.892, -0.304, 1.643, 1.682, 0.108)
  for (let j = 0; j < 3; j++) {
    box(g, tan, 0, 0.124 + j * 0.805, 0, 1.724, 0.141, 0.729)
    if (j === 2) break
    if (shape === 'books')
      for (let k = -3; k < 4; k++) {
        const h = 0.481 + 0.117 * sin(k * 4 + j + n)
        const tone = [c, cream, alt, rose, mint][(k + 5 + j + n) % 5]
        box(g, tone, k * 0.184, 0.203 + h / 2 + j * 0.805, 0, 0.166, h, 0.456)
        box(g, cream, k * 0.184, 0.348 + j * 0.805, 0.232, 0.112, 0.033, 0.025)
      }
    if (shape === 'bread')
      for (let k = -1; k <= 1; k++) {
        ball(g, 0xe8924a, k * 0.435, 0.329 + j * 0.81, 0, 0.223, 0.196, 0.267)
        for (let f of [-1, 1])
          box(g, 0xffd592, k * 0.435 + 0.056 * f, 0.491 + j * 0.81, 0.077, 0.043, 0.036, 0.186).rotation.y =
            0.365
      }
    if (shape === 'plane')
      for (let k = -1; k <= 1; k++) {
        const plane = group(g, k * 0.446, 0.524 + j * 0.81, 0.15)
        plane.rotation.z = k * 0.26
        for (let d of [-1, 1])
          cylinder(plane, cream, 0.072 * d, 0, 0, 0.124, 0.491, 0.002, 3).rotation.z = d * 0.204
      }
  }
}
export function souvenir(g, root, id, n, c, alt) {
  switch (id) {
    case 'chalk':
    case 'window':
    case 'newspaper':
    case 'frame':
    case 'poster':
    case 'board':
      display(g, c, n, id)
      break
    case 'books':
    case 'bread':
    case 'plane':
      shelf(g, c, alt, n, id)
      break
    case 'spool':
    case 'testtube': {
      if (id === 'spool') {
        cylinder(g, c, 0, 0.487, 0, 0.365, 0.868)
        for (let i = 0; i < 7; i++) ring(g, i % 2 ? c : alt, 0, 0.147 + 0.106 * i, 0, 0.359, 0.059, true)
        for (let y of [0.077, 0.895]) cylinder(g, tan, 0, y, 0, 0.46, 0.133)
      } else {
        for (let d of [-1, 1]) box(g, wood, d * 0.538, 0.367, 0, 0.087, 0.735, 0.434)
        for (let y of [0.071, 0.69]) box(g, tan, 0, y, 0, 1.167, 0.074, 0.4)
        for (let i = -1; i <= 1; i++) {
          const color = [c, 0x8fead6, alt][i + 1]
          cylinder(g, 0xbbe8f6, i * 0.343, 0.677, 0, 0.113, 0.951)
          cylinder(g, color, i * 0.343, 0.463, 0, 0.12, 0.477)
          ring(g, cream, i * 0.343, 1.134, 0, 0.116, 0.033, true)
          ball(g, color, i * 0.343, 0.221, 0, 0.123)
          ball(g, color, i * 0.348, 1.26 + 0.171 * abs(i), 0, 0.053)
        }
      }
      break
    }
    case 'spot':
    case 'switch':
    case 'reading':
    case 'lightbaton':
    case 'candle':
    case 'pearlLamp': {
      furnitureBase(g, c)
      if (id === 'spot') {
        const swivel = group(g, 0, 1.223, 0)
        swivel.rotation.x = PI / 2 - 0.286
        cylinder(swivel, c, 0, 0, 0, 0.333, 0.681, 0.431)
        cylinder(swivel, cream, 0, 0.362, 0, 0.385, 0.057)
        ring(swivel, wood, 0, 0.41, 0, 0.403, 0.045, true)
      } else if (id === 'lightbaton') {
        for (let i = -1; i < 2; i++) {
          const glow = group(g, i * 0.23, 0.791, 0)
          glow.rotation.z = -i * 0.345
          cylinder(glow, tan, 0, 0.077, 0, 0.077, 0.493)
          cylinder(glow, [mint, rose, alt][i + 1], 0, 0.721, 0, 0.143, 0.902)
          ball(glow, cream, 0, 1.18, 0, 0.111)
        }
      } else if (id === 'candle') {
        cylinder(g, 0x75a7e9, 0, 1.127, 0, 0.23, 0.746)
        badge(g, 0xffb750, 'drop', 0, 1.654, 0, 0.23)
      } else if (id === 'reading') {
        wire(
          g,
          wood,
          [
            [0, 0.794, 0],
            [-0.123, 1.325, 0],
            [0.237, 1.555, 0]
          ],
          0.055
        )
        cylinder(g, c, 0.271, 1.445, 0, 0.384, 0.353, 0.143)
        ball(g, cream, 0.26, 1.233, 0, 0.148)
      } else {
        ball(g, id === 'switch' ? alt : cream, 0, 1.288, 0, 0.469)
        ring(g, c, 0, 1.124, 0, 0.447, 0.044, true)
        if (id === 'switch') box(g, wood, 0, 0.291, 0.245, 0.252, 0.21, 0.151)
      }
      light(g, root, 0, 1.32, 0.258)
      break
    }
    case 'atlas':
    case 'album':
    case 'cards': {
      if (id === 'cards')
        for (let d of [-1, 1]) {
          const a = group(g, 0.311 * d, 0.387, 0)
          a.rotation.z = d * 0.078
          box(a, cream, 0, 0, 0, 0.559, 0.672, 0.097)
          box(a, c, 0, 0.056, 0.07, 0.465, 0.469, 0.037)
          badge(a, alt, d === 1 ? 'heart' : 'star', 0, 0.066, 0.1, 0.145)
        }
      else openPages(g, c, n)
      break
    }
    case 'desk':
    case 'dresser':
    case 'telephone': {
      for (let d of [-1, 1]) box(g, wood, 0.731 * d, 0.416, 0, 0.135, 0.931, 0.839)
      box(g, tan, 0, 0.898, 0, 1.776, 0.141, 1.001)
      box(g, c, 0, 0.654, 0, 1.41, 0.276, 0.761)
      for (let d of [-1, 1]) ball(g, gold, d * 0.41, 0.657, 0.401, 0.049)
      if (id === 'dresser') {
        cylinder(g, 0xb4e5ec, 0, 1.492, -0.333, 0.465, 0.112, 0.466, 24).rotation.x = PI / 2
        ring(g, rose, 0, 1.492, -0.271, 0.481, 0.073)
        for (let d of [-1, 1]) cylinder(g, c, 0.596 * d, 1.152, 0.029, 0.099, 0.339)
      } else if (id === 'telephone') {
        box(g, c, 0, 1.145, 0, 0.776, 0.368, 0.58, 0.163)
        wire(
          g,
          alt,
          [
            [-0.367, 1.434, 0],
            [-0.341, 1.543, 0],
            [0, 1.559, 0],
            [0.341, 1.543, 0],
            [0.367, 1.434, 0]
          ],
          0.091
        )
        ring(g, gold, 0, 1.168, 0.293, 0.113, 0.027)
      } else if (n === 83) for (let j = -1; j <= 1; j++) cup(g, j ? c : alt, j * 0.446, 1.155, 0)
      else {
        box(g, cream, -0.216, 0.99, 0, 0.766, 0.044, 0.585)
        cylinder(g, alt, 0.536, 1.193, -0.088, 0.167, 0.415)
        for (let j = -1; j <= 1; j++)
          cylinder(g, j ? mint : gold, 0.536 + j * 0.089, 1.418, -0.088, 0.032, 0.449)
      }
      break
    }
    case 'basket': {
      cylinder(g, tan, 0, 0.328, 0, 0.346, 0.511, 0.476)
      for (let j = 0; j < 5; j++) ring(g, wood, 0, 0.094 + j * 0.101, 0, 0.352 + j * 0.026, 0.022, true)
      ring(g, wood, 0, 0.587, 0, 0.449, 0.046)
      for (let j = -1; j <= 1; j++) {
        if (n === 74) flower(g, j * 0.229, 0.666 + cos(j * 2) * 0.117, 0.196, j ? c : alt, 0.229)
        else ball(g, j ? cream : rose, j * 0.188, 0.597, 0, 0.166)
      }
      break
    }
    case 'doublecushion':
    case 'heart':
    case 'bow': {
      box(g, c, 0, 0.24, 0, 1.103, 0.405, 0.844, 0.176, 2)
      if (id === 'doublecushion')
        for (let d of [-1, 1])
          box(g, d === 1 ? cream : alt, d * 0.276, 0.519, 0, 0.581, 0.278, 0.81, 0.138, 2)
      if (id === 'heart') badge(g, n === 43 ? 0xf76f84 : 0xffb65e, 'heart', 0, 0.754, 0, 0.49)
      if (id === 'bow') {
        for (let d of [-1, 1]) ball(g, alt, d * 0.257, 0.613, 0, 0.271, 0.234, 0.159).rotation.z = 0.237 * d
        ball(g, cream, 0, 0.613, 0.109, 0.146)
      }
      break
    }
    case 'chest': {
      box(g, c, 0, 0.411, 0, 1.222, 0.773, 0.693)
      box(g, alt, 0, 0.851, 0, 1.235, 0.337, 0.74, 0.161)
      for (let d of [-1, 1]) box(g, gold, 0.462 * d, 0.499, 0.354, 0.062, 1, 0.053)
      box(g, gold, 0, 0.729, 0.369, 0.258, 0.29, 0.087)
      ball(g, ink, 0, 0.763, 0.418, 0.046)
      break
    }
    case 'mirror':
    case 'globe':
    case 'dome': {
      furnitureBase(g, c)
      if (id === 'mirror') {
        const color = n === 87 ? gold : n === 69 ? 0x9c9ef6 : c
        cylinder(g, 0xb4e3fa, 0, 1.398, 0, 0.493, 0.114, 0.494, 26).rotation.x = PI / 2
        ring(g, color, 0, 1.398, 0.044, 0.506, 0.068)
        for (let j = 0; j < 2; j++)
          box(g, cream, -0.061 + j * 0.11, 1.532, 0.083, 0.046, 0.331, 0.026, 0.014).rotation.z = -0.48
        if (n === 87 || n === 69) badge(g, gold, n === 87 ? 'star' : 'moon', 0, 1.962, 0.08, 0.192)
      } else {
        const globe = group(g, 0, 1.436, 0)
        ball(globe, id === 'dome' ? 0x5e74be : 0x89cae4, 0, 0, 0, 0.57)
        for (let j = 0; j < 13; j++) {
          const a = j * 2.411,
            y = 0.344 * sin(j * 0.994),
            r = Math.sqrt(0.552 * 0.552 - y * y)
          if (id === 'dome') badge(globe, gold, 'star', r * sin(a), y, r * cos(a), 0.091).rotation.y = a
          else ball(globe, mint, r * sin(a), y, r * cos(a), 0.172, 0.129, 0.085).rotation.y = a
        }
        ring(g, gold, 0, 1.436, 0, 0.628, 0.032)
        bake(globe)
        root.userData.tick = (t, dt, l, still) => {
          if (!still) globe.rotation.y = t * 0.466
        }
      }
      break
    }
    case 'umbrella': {
      furnitureBase(g, c)
      cylinder(g, wood, 0, 1.323, 0, 0.059, 1.484)
      lathe(
        g,
        c,
        [
          [0, 1.532],
          [1.026, 1.478],
          [0.864, 1.791],
          [0.673, 1.918],
          [0, 2.111]
        ],
        10
      )
      for (let i = 0; i < 10; i++) {
        const a = (i * PI) / 5
        ball(g, cream, 1.024 * sin(a), 1.478, 1.024 * cos(a), 0.073)
      }
      break
    }
    case 'camera':
    case 'telescope': {
      for (let i = 0; i < 3; i++) {
        const a = (TAU * i) / 3
        wire(
          g,
          wood,
          [
            [0, 1.147, 0],
            [0.237 * sin(a), 0.593, 0.237 * cos(a)],
            [0.461 * sin(a), 0, 0.461 * cos(a)]
          ],
          0.056,
          5
        )
      }
      if (id === 'camera') {
        box(g, c, 0, 1.315, 0, 1.18, 0.722, 0.487, 0.105)
        cylinder(g, ink, 0, 1.323, 0.267, 0.272, 0.251).rotation.x = PI / 2
        ball(g, 0x5795a6, 0, 1.329, 0.431, 0.191, 0.191, 0.049)
        box(g, cream, 0.344, 1.701, 0, 0.257, 0.124, 0.183)
      } else {
        const scope = group(g, 0, 1.374, 0)
        scope.rotation.z = -1.027
        cylinder(scope, c, 0, 0, 0, 0.144, 1.537, 0.222)
        for (let d of [-1, 1]) cylinder(scope, gold, 0, d * 0.687, 0, d === 1 ? 0.249 : 0.171, 0.116)
        cylinder(scope, ink, 0, 0.768, 0, 0.194, 0.031)
      }
      break
    }
    case 'vane':
    case 'windmill': {
      furnitureBase(g, c)
      cylinder(g, wood, 0, 1.187, 0, 0.057, 1.457)
      const rotor = group(g, 0, 1.871, 0.165)
      if (id === 'vane') {
        ball(rotor, c, 0, 0, 0, 0.404, 0.231, 0.166)
        ball(rotor, rose, 0.327, 0.182, 0, 0.223)
        ball(rotor, ink, 0.396, 0.247, 0.171, 0.039)
        cylinder(rotor, gold, 0.554, 0.169, 0, 0.094, 0.238, 0.009, 6).rotation.z = -PI / 2
        for (let j = -1; j <= 1; j++)
          ball(rotor, alt, -0.394, 0.138 + j * 0.113, 0, 0.162, 0.063, 0.114).rotation.z = -0.481 * j
      } else {
        for (let j = 0; j < 4; j++) {
          const blade = group(rotor)
          blade.rotation.z = (j * PI) / 2
          box(blade, j % 2 ? c : alt, 0.112, 0.325, 0, 0.259, 0.683, 0.108).rotation.z = -0.209
        }
        ball(rotor, gold, 0, 0, 0.109, 0.147)
      }
      bake(rotor)
      root.userData.tick = (t, d, l, still) => {
        if (!still) rotor.rotation[id === 'vane' ? 'y' : 'z'] = t * (id === 'vane' ? 0.672 : 1.621)
      }
      break
    }
    case 'cups': {
      box(g, tan, 0, 0.089, 0, 1.141, 0.099, 0.694)
      for (let d of [-1, 1]) cup(g, n === 94 ? 0x67c5ad : d === 1 ? c : alt, d * 0.262, 0.336, 0)
      break
    }
    case 'bell':
    case 'crown':
    case 'chandelier': {
      furnitureBase(g, c)
      if (id === 'bell') {
        lathe(g, gold, [
          [0, 0.897],
          [0.511, 0.88],
          [0.354, 1.099],
          [0.286, 1.414],
          [0.183, 1.511],
          [0, 1.535]
        ])
        ring(g, gold, 0, 1.601, 0, 0.108, 0.027)
      } else {
        const count = id === 'crown' ? 6 : 8,
          radius = id === 'crown' ? 0.398 : 0.679
        ring(g, gold, 0, 1.017, 0, radius, 0.081, true)
        for (let j = 0; j < count; j++) {
          const x = radius * sin((TAU * j) / count),
            z = radius * cos((TAU * j) / count)
          wire(
            g,
            gold,
            [
              [0, 0.796, 0],
              [x, 1, z],
              [x, 1.363, z]
            ],
            0.043
          )
          ball(g, j % 2 ? cream : c, x, 1.417, z, 0.093, 0.137, 0.094)
          if (id === 'chandelier') badge(g, cream, 'drop', x, 0.845, z, 0.094)
        }
        if (id === 'chandelier') light(g, root, 0, 1.387, 0, 2.311)
      }
      break
    }
    case 'stage':
    case 'beacon': {
      if (id === 'stage') {
        cylinder(g, c, 0, 0.218, 0, 1.063, 0.414, 1.063, 28)
        for (let j = 0; j < 18; j++)
          ball(
            g,
            j % 2 ? cream : alt,
            1.062 * sin((j * TAU) / 18),
            0.217,
            1.062 * cos((j * TAU) / 18),
            0.084
          )
        badge(g, cream, 'star', 0, 0.441, 0, 0.674).rotation.x = -PI / 2
      } else {
        cylinder(g, cream, 0, 0.801, 0, 0.37, 1.58, 0.232)
        for (let j = 0; j < 3; j++)
          cylinder(g, c, 0, 0.185 + j * 0.506, 0, 0.376 - j * 0.044, 0.235, 0.358 - j * 0.044)
        cylinder(g, gold, 0, 1.718, 0, 0.25, 0.377)
        cylinder(g, c, 0, 2.083, 0, 0.409, 0.388, 0.025)
        light(g, root, 0, 1.751, 0.218)
      }
      break
    }
    default:
      throw Error('未登録の記念品 ' + id)
  }
}
const abs = Math.abs
