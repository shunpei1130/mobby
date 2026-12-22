import {
  group,
  box,
  cylinder,
  ball,
  ring,
  badge,
  wire,
  shade,
  bloom,
  PI,
  TAU,
  sin,
  cos,
  bake,
  lathe
} from './primitives.js'
import { tree, flower, house, fountain, lamp, fence } from './architecture.js'
import { souvenir } from './souvenir.js'
import { buildingNames } from './map.js'
import { index, furnitureStyle } from './goods.js'
const wood = 0xb47246,
  light = 0xffdda3,
  cream = 0xfff2da,
  green = 0x70bb63
export const dyes = [0xff989e, 0x80d7c5, 0xa9a2f1, 0xffc34d, 0x98cafa, 0xfff1d9, 0xa8cc6b, 0xe79dc7]
export function prop(parent, item, season = 0, home) {
  const { x, z, a = 0, variant = 0, scale = 1 } = item
  const id = furnitureStyle(item.id),
    n = index(item.id)
  const root = group(parent, x, 0, z)
  root.rotation.y = a
  root.scale.setScalar(scale)
  const g = group(root),
    c = dyes[variant % dyes.length],
    alt = dyes[(variant + 3) % 8]
  if (id === 'fountain') {
    const f = fountain(g)
    root.userData.tick = f.userData.tick
    return root
  }
  if (buildingNames[id] && !['stall', 'sns'].includes(id)) {
    const building = house(g, id, home)
    root.userData.tick = building.userData.tick
    return root
  }
  const large = [
    'bench',
    'table',
    'tree',
    'fruit',
    'sofa',
    'bed',
    'stall',
    'shelf',
    'tent',
    'piano',
    'swing'
  ]
  const w = large.includes(id) ? 2.93 : 1.36
  shade(g, w, w * 0.661)
  switch (id) {
    case 'tree':
    case 'fruit': {
      const k =
        season === 3 ? (variant === 2 ? 5 : variant) : season === 2 ? [4, 3, 0, 4][variant % 4] : variant
      tree(g, 0, 0, 1, k)
      if (season === 3) {
        ball(g, 0xfffbef, 0, 2.377, 0, 0.569, 0.216, 0.518)
        for (let d of [-1, 1]) ball(g, 0xffffff, d * 0.565, 1.877, 0.321, 0.347, 0.128, 0.295)
      }
      if (id === 'fruit')
        for (let j = -1; j < 2; j++)
          ball(
            g,
            [0xff6664, 0xffbf45, 0xe98bab][variant % 3],
            j * 0.574,
            1.391 + Math.abs(j) * 0.38,
            j ? 0.628 : 0.971,
            0.133
          )
      break
    }
    case 'bookmark': {
      box(g, light, 0, 0.089, 0, 0.749, 0.155, 0.85)
      box(g, c, 0, 0.183, 0, 0.747, 0.046, 0.853, 0.021)
      box(g, cream, 0.114, 0.221, 0.073, 0.221, 0.044, 0.933, 0.022)
      flower(g, 0.116, 0.254, 0.24, alt, 0.12, true)
      break
    }
    case 'hedge': {
      for (let j = 0; j < 6; j++) {
        const x = -0.592 + j * 0.235
        ball(g, j % 2 ? 0x7bbb59 : 0xa6d257, x, 0.182, 0.104 * sin(j), 0.37, 0.355, 0.348, 9)
        flower(g, x, 0.505, 0.054, j % 2 ? c : cream, 0.151, true)
      }
      break
    }
    case 'plot': {
      box(g, 0xb17646, 0, 0.081, 0, 1.55, 0.182, 1.384, 0.091)
      for (let j = -2; j <= 2; j++) box(g, 0x915d39, j * 0.259, 0.153, 0, 0.227, 0.132, 1.111, 0.066)
      for (let d of [-1, 1]) {
        box(g, light, d * 0.735, 0.181, 0, 0.095, 0.199, 1.45)
        box(g, light, 0, 0.181, d * 0.665, 1.47, 0.199, 0.096)
      }
      cylinder(g, wood, -0.48, 0.481, -0.505, 0.035, 0.516)
      box(g, dyes[n % 8], -0.48, 0.684, -0.505, 0.478, 0.277, 0.053)
      badge(g, cream, 'heart', -0.48, 0.684, -0.467, 0.09)
      break
    }
    case 'lamp': {
      lamp(g, 0, 0, 1)
      const light = bloom(g, 0xffbe59, 0.471, 1.463, 0.151, 1.214, 0.733)
      light.visible = false
      root.userData.tick = (t, dt, bright) => (light.visible = bright)
      break
    }
    case 'fence':
      fence(g, 0, 0, 0, 1.444)
      break
    case 'bench':
    case 'sofa':
    case 'bed':
    case 'table':
    case 'stool':
    case 'piano': {
      const small = id === 'stool',
        high = ['piano', 'table'].includes(id),
        bed = id === 'bed',
        couch = id === 'sofa'
      const wid = small ? 0.831 : 1.734,
        dep = bed ? 1.54 : high ? 1.036 : 0.788,
        height = high ? 0.844 : 0.531
      for (const d of [-1, 1])
        for (const e of [-1, 1])
          cylinder(g, wood, d * wid * 0.384, height * 0.5, e * dep * 0.361, 0.066, height, 0.083, 7)
      if (id === 'bench') {
        for (let j = -1; j <= 1; j++) box(g, 0xe29d62, 0, height, j * 0.259, wid, 0.112, 0.237, 0.036)
        for (let k of [-1, 1]) box(g, wood, k * 0.672, 0.778, -0.332, 0.118, 0.723, 0.095)
        for (let j = 0; j < 2; j++)
          box(g, j ? 0xf1b471 : 0xedab63, 0, 0.823 + j * 0.224, -0.389, wid, 0.192, 0.121)
      } else {
        box(g, wood, 0, height - 0.084, 0, wid, 0.144, dep)
        box(
          g,
          high ? light : c,
          0,
          height + 0.044,
          0,
          wid + 0.05,
          couch ? 0.325 : 0.218,
          dep + 0.033,
          0.107
        )
      }
      if (couch || bed) {
        box(g, c, 0, height + 0.337, -dep * 0.484, wid, 0.734, 0.273, 0.119)
        for (let d of [-1, 1])
          box(g, cream, d * 0.417, height + 0.295, -dep * 0.272, 0.657, 0.264, 0.36, 0.132)
      }
      if (id === 'piano') {
        box(g, c, 0, 1.156, -0.198, wid, 0.784, 0.663)
        for (let j = 0; j < 12; j++)
          box(g, cream, -0.761 + j * 0.138, 1.02, 0.332, 0.125, 0.1, 0.367, 0.024)
        for (let j = 0; j < 11; j++)
          if (j % 4 !== 2) box(g, 0x4b3639, -0.69 + j * 0.138, 1.09, 0.236, 0.059, 0.086, 0.214, 0.023)
      }
      break
    }
    case 'sns':
    case 'shelf': {
      for (let i of [-1, 1]) cylinder(g, wood, i * 0.669, 0.801, 0, 0.09, 1.598)
      box(g, wood, 0, 1.13, 0, 1.743, 1.12, 0.178)
      box(g, light, 0, 1.123, 0.082, 1.564, 0.954, 0.092)
      for (let i = 0; i < 5; i++)
        box(
          g,
          dyes[(i + 3) % 8],
          ((i % 3) - 1) * 0.445 + (i > 2 ? 0.177 : 0),
          i > 2 ? 0.917 : 1.326,
          0.164,
          0.364,
          0.293,
          0.028,
          0.012
        ).rotation.z = sin(i) * 0.189
      box(g, green, 0, 1.74, 0, 1.958, 0.178, 0.609)
      break
    }
    case 'stall': {
      box(g, wood, 0, 0.435, 0, 2.246, 0.877, 1.31)
      box(g, light, 0, 0.883, 0, 2.377, 0.14, 1.47)
      for (let i of [-1, 1]) cylinder(g, wood, 1.04 * i, 1.129, -0.43, 0.072, 2.267)
      for (let j = -3; j <= 3; j++) {
        box(g, j % 2 ? c : cream, j * 0.381, 2.217, 0, 0.398, 0.164, 1.785).rotation.x = 0.157
        ball(g, j % 2 ? c : cream, j * 0.381, 2.018, 0.824, 0.202, 0.218, 0.125)
        ball(g, dyes[(j + 4) % 8], j * 0.249, 1.087, 0.097, 0.17)
      }
      break
    }
    case 'flowers':
    case 'patch':
    case 'plant':
    case 'vase': {
      const tall = id === 'plant' || id === 'vase'
      if (tall) cylinder(g, id === 'plant' ? 0xdf8e65 : c, 0, 0.252, 0, 0.198, 0.513, 0.32)
      for (let j = 0; j < (tall ? 5 : 7); j++) {
        const a = (j * TAU) / (tall ? 5 : 7),
          h = (tall ? 0.869 : 0.189) + 0.089 * cos(a * 5)
        const x1 = sin(a) * (tall ? 0.18 : 0.334),
          z1 = cos(a) * (tall ? 0.18 : 0.296)
        cylinder(g, green, x1, h / 2, z1, 0.017, h, 0.017, 5)
        ball(g, green, x1, h * 0.664, z1, 0.13, 0.048, 0.074).rotation.y = a
        flower(g, x1, h, z1, j % 3 === 0 ? cream : c, 0.139, true)
      }
      break
    }
    case 'cushion': {
      box(g, c, 0, 0.216, 0, 1.094, 0.315, 0.864, 0.156, 2)
      for (let i = -1; i <= 1; i++) ball(g, cream, i * 0.283, 0.327, 0, 0.277, 0.167, 0.324)
      badge(g, alt, 'star', 0, 0.275, 0.426, 0.114)
      break
    }
    case 'rug': {
      const rug = group(g)
      cylinder(rug, c, 0, 0.042, 0, 1.29, 0.064, 1.27, 42)
      ring(rug, cream, 0, 0.081, 0, 1.127, 0.027, true, 46)
      ring(rug, cream, 0, 0.081, 0, 0.913, 0.016, true, 46)
      for (let i = 0; i < 32; i++) {
        const a = (i * PI) / 16
        ball(rug, cream, 1.013 * sin(a), 0.08, 1.013 * cos(a), 0.034, 0.012, 0.034)
        if (i % 2 === 0)
          box(rug, c, 1.331 * sin(a), 0.042, 1.331 * cos(a), 0.135, 0.039, 0.246, 0.019).rotation.y = a
      }
      badge(rug, cream, 'star', 0, 0.093, 0, 0.675).rotation.x = -PI / 2
      rug.scale.z = 0.83
      break
    }
    case 'mat':
    case 'starpath':
    case 'path': {
      box(g, id === 'path' ? 0xf0c693 : c, 0, 0.031, 0, 1.024, 0.057, 1.024, 0.028)
      if (id !== 'path')
        badge(g, cream, id === 'mat' ? 'heart' : 'star', 0, 0.079, 0, 0.347).rotation.x = -PI / 2
      break
    }
    case 'clock': {
      box(g, wood, 0, 0.846, 0, 0.805, 1.623, 0.463)
      box(g, c, 0, 0.829, 0.198, 0.693, 1.457, 0.136)
      for (let i of [-1, 1]) box(g, light, 0.257 * i, 1.759, 0, 0.712, 0.147, 0.697).rotation.z = -i * 0.592
      cylinder(g, cream, 0, 1.22, 0.282, 0.333, 0.082, 0.333, 30).rotation.x = PI / 2
      ring(g, wood, 0, 1.22, 0.319, 0.322, 0.045)
      for (let i = 0; i < 12; i++)
        ball(g, wood, sin((i * PI) / 6) * 0.264, 1.22 + cos((i * PI) / 6) * 0.264, 0.346, 0.019)
      wire(
        g,
        wood,
        [
          [-0.165, 1.322, 0.344],
          [0, 1.22, 0.344],
          [0.074, 1.408, 0.344]
        ],
        0.023,
        5
      )
      cylinder(g, wood, 0, 0.641, 0.309, 0.023, 0.434)
      ball(g, 0xffd348, 0, 0.398, 0.334, 0.142, 0.142, 0.055)
      break
    }
    case 'swing': {
      for (let d of [-1, 1]) {
        for (let k of [-1, 1])
          cylinder(g, wood, d * 0.899, 1.081, k * 0.35, 0.069, 2.286).rotation.x = -k * 0.318
        cylinder(g, light, d * 0.593, 1.333, 0, 0.032, 1.574)
      }
      box(g, wood, 0, 2.166, 0, 2.25, 0.192, 0.223)
      box(g, c, 0, 0.575, 0, 1.45, 0.145, 0.611, 0.069)
      box(g, c, 0, 0.793, -0.257, 1.45, 0.372, 0.13)
      for (let j = 0; j < 5; j++) flower(g, 0.4 * j - 0.8, 2.19, 0.132, j % 2 ? cream : c, 0.166)
      break
    }
    case 'tent': {
      for (const d of [-1, 1]) {
        box(g, d === 1 ? c : alt, d * 0.484, 0.925, 0, 0.127, 2.156, 1.936).rotation.z = d * 0.496
        cylinder(g, wood, d * 0.411, 1.061, 0.927, 0.059, 2.53).rotation.z = d * 0.496
      }
      box(g, cream, 0, 0.113, 0, 1.796, 0.158, 1.815)
      for (let j = -2; j < 3; j++)
        ball(g, j % 2 ? cream : c, j * 0.245, 1.164 + 0.099 * Math.abs(j), 0.991, 0.122)
      break
    }
    case 'mailbox': {
      cylinder(g, wood, 0, 0.601, 0, 0.106, 1.151)
      box(g, c, 0, 1.27, 0, 0.913, 0.866, 0.73, 0.175)
      box(g, wood, 0, 1.395, 0.361, 0.685, 0.123, 0.06)
      badge(g, cream, 'heart', 0, 1.109, 0.369, 0.134)
      ball(g, 0xffdc63, 0, 1.836, 0, 0.189, 0.154, 0.174)
      for (let d of [-1, 1]) ball(g, wood, d * 0.069, 1.863, 0.153, 0.021)
      ball(g, 0xf59d3e, 0, 1.792, 0.167, 0.057, 0.039, 0.044)
      break
    }
    case 'cup':
    case 'cake': {
      cylinder(g, cream, 0, 0.053, 0, 0.52, 0.097, 0.596, 24)
      if (id === 'cup') {
        lathe(g, c, [
          [0, 0.1],
          [0.274, 0.108],
          [0.307, 0.199],
          [0.361, 0.737],
          [0.32, 0.75],
          [0.299, 0.676],
          [0, 0.676]
        ])
        cylinder(g, 0xf5d2a3, 0, 0.72, 0, 0.329, 0.025)
        ring(g, c, 0.359, 0.418, 0, 0.189, 0.056)
        badge(g, cream, 'heart', 0, 0.453, 0.331, 0.147)
      } else {
        cylinder(g, 0xf1ad60, 0, 0.325, 0, 0.454, 0.487, 0.454, 24)
        for (let j = 0; j < 2; j++)
          cylinder(g, j === 0 ? c : cream, 0, 0.362 + 0.197 * j, 0, 0.47, 0.111, 0.469, 24)
        for (let j = 0; j < 8; j++) {
          const a = (j * PI) / 4
          ball(g, cream, sin(a) * 0.375, 0.589, cos(a) * 0.375, 0.134)
          if (j % 2) ball(g, 0xf85366, sin(a) * 0.277, 0.729, cos(a) * 0.277, 0.113, 0.134, 0.113)
        }
      }
      break
    }
    case 'drum': {
      cylinder(g, c, 0, 0.431, 0, 0.573, 0.723, 0.573, 24)
      for (let d of [0, 1]) {
        cylinder(g, cream, 0, 0.077 + d * 0.721, 0, 0.561, 0.076)
        ring(g, wood, 0, 0.078 + d * 0.73, 0, 0.568, 0.044, true)
      }
      for (let j = 0; j < 12; j++) {
        const a = (j * PI) / 6
        wire(
          g,
          cream,
          [
            [0.573 * sin(a), j % 2 ? 0.11 : 0.753, 0.573 * cos(a)],
            [0.59 * sin(a + 0.25), 0.43, 0.59 * cos(a + 0.25)],
            [0.573 * sin(a + 0.523), j % 2 ? 0.751 : 0.111, 0.573 * cos(a + 0.523)]
          ],
          0.022,
          6
        )
      }
      break
    }
    case 'rainbow': {
      for (let i = 0; i < 5; i++) {
        const r = 1.19 - i * 0.135
        const arc = Array.from({ length: 17 }, (_, j) => [
          cos((PI * j) / 16) * r,
          0.166 + sin((PI * j) / 16) * r,
          0
        ])
        wire(g, dyes[(i + variant) % 8], arc, 0.088, 24)
      }
      for (let d of [-1, 1])
        for (let j = -1; j <= 1; j++)
          ball(g, cream, d * 0.881 + j * 0.217, 0.206, 0, 0.246, j ? 0.214 : 0.33, 0.274)
      break
    }
    case 'flag': {
      cylinder(g, wood, 0, 1.167, 0, 0.049, 2.308)
      cylinder(g, c, 0, 0.111, 0, 0.281, 0.234, 0.207)
      ball(g, 0xffcf47, 0, 2.321, 0, 0.095)
      box(g, c, 0.461, 1.897, 0, 0.891, 0.607, 0.082)
      badge(g, cream, n % 2 ? 'star' : 'heart', 0.437, 1.901, 0.052, 0.189)
      break
    }
    case 'snowman': {
      ball(g, cream, 0, 0.557, 0, 0.623)
      ball(g, 0xfffcf1, 0, 1.335, 0, 0.487)
      ring(g, c, 0, 1.021, 0, 0.422, 0.085, true)
      for (let d of [-1, 1]) ball(g, wood, d * 0.179, 1.411, 0.448, 0.047)
      cylinder(g, 0xf29835, 0, 1.275, 0.541, 0.068, 0.264, 0.005).rotation.x = PI / 2
      cylinder(g, c, 0, 1.873, 0, 0.274, 0.331, 0.315)
      break
    }
    case 'fir': {
      cylinder(g, wood, 0, 0.506, 0, 0.186, 1.022)
      for (let i = 0; i < 3; i++) {
        cylinder(
          g,
          [0x349a6d, 0x47b781, 0x68c993][i],
          0,
          0.799 + i * 0.538,
          0,
          1.022 - i * 0.178,
          1.178,
          0.072,
          15
        )
        for (let j = 0; j < 12; j++) {
          const a = (j * PI) / 6,
            r = 0.938 - i * 0.163
          ball(g, j % 3 ? cream : c, r * sin(a), 0.338 + 0.528 * i, r * cos(a), 0.089)
        }
      }
      badge(g, 0xffd64b, 'star', 0, 2.556, 0, 0.278)
      break
    }
    case 'starlight':
    case 'lantern': {
      const h = id === 'starlight' ? 2.114 : 0.972
      const glow = bloom(g, 0xffca5c, 0, h, 0.312, 1.918, 0.821)
      glow.visible = false
      root.userData.tick = (t, dt, bright, still) => {
        glow.visible = bright
        glow.material.opacity = still ? 0.81 : 0.809 + 0.107 * sin(t * 2.123)
      }
      cylinder(g, wood, 0, 0.149, 0, 0.325, 0.3, 0.249)
      cylinder(g, wood, 0, h / 2, 0, 0.079, h)
      if (id === 'starlight') {
        badge(g, 0xffcb39, 'star', 0, h, 0, 0.554)
        badge(g, 0xfff8ce, 'star', 0, h, 0.131, 0.431)
        ring(g, c, 0, h, 0, 0.639, 0.035)
      } else {
        cylinder(g, cream, 0, h, 0, 0.292, 0.622, 0.326, 8)
        for (let j = 0; j < 4; j++)
          cylinder(g, wood, 0.306 * sin((j * PI) / 2), h, 0.306 * cos((j * PI) / 2), 0.022, 0.626)
        cylinder(g, c, 0, h + 0.437, 0, 0.439, 0.288, 0.074, 8)
        cylinder(g, c, 0, h - 0.358, 0, 0.352, 0.112)
        ring(g, wood, 0, h + 0.643, 0, 0.114, 0.023)
      }
      break
    }
    case 'gramophone': {
      box(g, wood, 0, 0.317, 0, 0.934, 0.631, 0.791)
      box(g, light, 0, 0.648, 0, 1.028, 0.126, 0.858)
      cylinder(g, 0x504254, 0, 0.749, 0, 0.362, 0.076)
      cylinder(g, c, 0, 0.795, 0, 0.121, 0.027)
      wire(
        g,
        0xe6ae68,
        [
          [-0.338, 0.714, -0.295],
          [-0.446, 1.066, -0.33],
          [-0.252, 1.224, -0.174]
        ],
        0.059
      )
      const horn = group(g, -0.261, 1.227, -0.199)
      horn.rotation.z = -0.786
      horn.rotation.x = 0.991
      lathe(horn, c, [
        [0.072, 0],
        [0.103, 0.284],
        [0.191, 0.501],
        [0.422, 0.678],
        [0.466, 0.701],
        [0.461, 0.749],
        [0.382, 0.735],
        [0.14, 0.524],
        [0.046, 0.032]
      ])
      ring(horn, 0xffde82, 0, 0.725, 0, 0.457, 0.035, true)
      break
    }
    default:
      souvenir(g, root, id, n, c, alt)
  }
  if (item.id.startsWith('gift')) {
    if ([38, 78].includes(n))
      for (let d of [-1, 1])
        ball(g, alt, d * 0.148, 0.913, -0.167, 0.209, 0.147, 0.124).rotation.z = d * 0.139
    if ([50, 84, 93, 25].includes(n)) box(g, c, 0, 0.877, -0.341, 0.812, 0.614, 0.154, 0.114)
    if ([18, 59].includes(n))
      for (let i = -1; i < 2; i++) flower(g, i * 0.329, 0.25, 0.58, i ? c : alt, 0.178)
    if ([36, 73, 23].includes(n)) box(g, alt, -0.375, 0.897, 0, 0.231, 0.256, 0.158)
    if (n === 64 || n === 70 || n === 89)
      for (let i = -1; i < 2; i++)
        flower(
          g,
          i * 0.17,
          1.114 + 0.243 * cos(i * 2),
          0.112,
          n === 70 ? 0x74beff : n === 89 ? 0xb393ff : 0xff8394,
          0.195
        )
  }
  if (item.id.startsWith('bond')) {
    const motif = group(g, -0.426, 0.251, 0.54)
    cylinder(g, wood, -0.426, 0.119, 0.539, 0.046, 0.263)
    motif.rotation.x = -0.401
    cylinder(motif, dyes[(n + 3) % 8], 0, 0, 0, 0.221, 0.083, 0.221, 18).rotation.x = PI / 2
    ring(motif, cream, 0, 0, 0.043, 0.218, 0.018)
    badge(
      motif,
      dyes[Math.floor(n / 8) % 8],
      ['heart', 'star', 'moon', 'drop'][Math.floor(n / 32)],
      0,
      0,
      0.061,
      0.134
    )
  }
  bake(g)
  return root
}
