import {
  T,
  PI,
  TAU,
  sin,
  cos,
  random,
  seeded,
  clamp,
  mesh,
  group,
  ball,
  box,
  cylinder,
  ring,
  wire,
  lathe,
  shade,
  badge,
  bake
} from './primitives.js'
import { costume, accessory } from './wardrobe.js'
const charcoal = 0x372b33,
  ivory = 0xfff5da,
  gold = 0xf6b341
const swatches = [0xffbf41, 0xff8b9d, 0xbca4f7, 0x75dac2, 0x78c5ee, 0xffad75, 0xf4cbd6, 0xc4dc79]
const sp = (v, n) => Math.sign(v) * Math.abs(v) ** n
function shell(x, y) {
  const a = sp(cos(y), 0.55)
  return [
    a * sp(sin(x), 0.67) * (0.82 - 0.065 * sin(y)),
    0.815 * sp(sin(y), 0.55),
    a * sp(cos(x), 0.67) * 0.595
  ]
}
function torso(g, color, hero) {
  const geo = new T.SphereGeometry(1, 28, 18),
    v = geo.attributes.position
  for (let i = 0; i < v.count; i++) {
    const a = ((i % 29) / 28) * TAU,
      b = PI / 2 - (Math.floor(i / 29) * PI) / 18
    v.setXYZ(i, ...shell(a, b))
  }
  // Sphere UV seam faces away from the camera.
  geo.computeVertexNormals()
  const o = mesh(g, geo, color)
  o.scale.x = 1
  if (!hero) return
  const rng = random(868),
    verts = [],
    normals = []
  const add = (p, n) => {
    verts.push(...p)
    normals.push(...n)
  }
  for (let i = 0; i < 12600; i++) {
    let a = rng() * TAU,
      b = (rng() - 0.5) * PI
    const p = shell(a, b)
    const n = new T.Vector3(p[0] ** 3, p[1] ** 3, p[2] ** 3 * 3).normalize().toArray()
    const w = 0.004 + rng() * 0.011,
      h = (0.024 + rng() * 0.045) * (p[2] > 0.425 && p[1] < 0.55 && p[1] > -0.607 ? 0.285 : 1)
    const tuft = [n[0] + (rng() - 0.5) * 0.45, n[1] + (rng() - 0.5) * 0.53, n[2] + (rng() - 0.5) * 0.47]
    add([p[0] + w * cos(a), p[1], p[2] - w * sin(a)], n)
    add([p[0] - w * cos(a), p[1], p[2] + w * sin(a)], n)
    add([p[0] + n[0] * h + 0.009 * sin(a * 19), p[1] + n[1] * h - 0.047, p[2] + n[2] * h], tuft)
  }
  const fur = new T.BufferGeometry()
  fur.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  fur.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  mesh(g, fur, color)
}
function hat(p, kind, c, alt) {
  const g = group(p, 0, 0.704, 0)
  if (kind === 'detective') {
    g.rotation.z = -0.055
    g.rotation.x = -0.061
    const felt = lathe(
      g,
      0x735949,
      [
        [0, 0],
        [0.74, 0.01],
        [0.806, 0.046],
        [0.784, 0.098],
        [0.592, 0.093],
        [0.546, 0.317],
        [0.517, 0.462],
        [0.423, 0.488],
        [0.27, 0.422],
        [0, 0.376]
      ],
      36
    )
    const hatGeo = felt.geometry.attributes.position
    for (let i = 0; i < hatGeo.count; i++) {
      const x = hatGeo.getX(i),
        y = hatGeo.getY(i),
        z = hatGeo.getZ(i)
      const tilt =
        y < 0.152
          ? 0.181 * x * x - 0.033 * z * z
          : 0.029 * sin(x * 8) - 0.106 * Math.exp(-Math.abs(x * 6.5)) * Math.max(0, z) * 2
      hatGeo.setY(i, y + tilt)
    }
    felt.geometry.computeVertexNormals()
    lathe(
      g,
      0x332d35,
      [
        [0.618, 0.103],
        [0.589, 0.207],
        [0.576, 0.237]
      ],
      32
    )
    box(g, 0x231d29, 0.491, 0.198, 0.331, 0.193, 0.138, 0.076, 0.034).rotation.y = 0.72
    g.scale.z = 0.88
  } else if (kind === 'flower') {
    for (let i = 0; i < 6; i++)
      ball(g, c, -0.44 + 0.145 * cos((TAU * i) / 6), 0.02 + 0.145 * sin((TAU * i) / 6), 0.31, 0.104)
    ball(g, gold, -0.44, 0.022, 0.398, 0.108)
  } else if (kind === 'bow') {
    for (const d of [-1, 1])
      ball(g, c, 0.44 + d * 0.132, 0.04, 0.34, 0.17, 0.145, 0.1).rotation.z = d * 0.23
    ball(g, alt, 0.44, 0.04, 0.423, 0.085)
  } else if (kind === 'ears') {
    for (const d of [-1, 1]) {
      ball(g, c, d * 0.36, 0.21, 0, 0.17, 0.4, 0.18).rotation.z = -d * 0.15
      ball(g, alt, d * 0.375, 0.23, 0.115, 0.102, 0.29, 0.07).rotation.z = -d * 0.15
    }
  } else if (kind === 'beret') {
    g.rotation.z = 0.164
    ball(g, c, 0, 0.081, 0, 0.69, 0.274, 0.583)
    cylinder(g, c, 0, 0.35, 0, 0.046, 0.113)
    badge(g, alt, 'star', 0.376, 0.103, 0.481, 0.085)
  } else if (kind === 'bear') {
    for (let d of [-1, 1]) {
      ball(g, 0xbd8358, d * 0.479, 0.123, 0, 0.255, 0.264, 0.151)
      ball(g, alt, d * 0.479, 0.117, 0.102, 0.146, 0.154, 0.073)
    }
  } else if (kind === 'crown') {
    cylinder(g, 0xffc13c, 0, 0.1, 0, 0.35, 0.21, 0.41)
    for (let i = 0; i < 6; i++) {
      let a = (i * TAU) / 6
      ball(g, 0xffdd6d, 0.365 * sin(a), 0.205, 0.365 * cos(a), 0.071)
    }
    badge(g, alt, 'heart', 0, 0.114, 0.405, 0.077)
  } else if (kind === 'cap') {
    ball(g, c, 0, 0, 0, 0.677, 0.33, 0.522)
    ball(g, c, 0, 0.02, 0.43, 0.585, 0.062, 0.287)
    ball(g, alt, 0, 0.32, 0, 0.067)
    badge(g, alt, 'star', 0, 0.18, 0.45, 0.092)
  } else if (kind === 'star' || kind === 'moon' || kind === 'heart') {
    wire(
      g,
      charcoal,
      [
        [0, 0.02, 0],
        [0.05, 0.26, 0],
        [0.18, 0.38, 0]
      ],
      0.017,
      6
    )
    badge(g, c, kind, 0.18, 0.395, 0, 0.169)
  } else if (kind === 'leaf') {
    for (let d of [-1, 1]) ball(g, c, d * 0.146, 0.184, 0, 0.225, 0.089, 0.092).rotation.z = d * 0.56
  }
}
import { charm } from './charms.js'
export function mobby(p, { id = 'hero', hatStyle, fur, accent, scarf, pose, detail = true, outfit, pendant } = {}) {
  const hero = id === 'hero',
    hash = seeded(id),
    rng = random(hash),
    color = fur ?? (hero ? 0xffc046 : swatches[hash % 8]),
    trim = accent ?? swatches[(hash + 3) % 8]
  const root = group(p),
    body = group(root, 0, 1.07, 0),
    feet = [],
    arms = []
  const shadow = shade(root, 2.46, 1.43, 0, 0.028)
  shade(root, 1.56, 1.11, 0, 0.105, 0.026)
  torso(body, color, hero)
  if (outfit) costume(body, outfit, shell)
  const left = group(body, -0.353, 0.274, 0.57)
  ball(left, ivory, 0, 0, 0, 0.219, 0.228, 0.116, 20)
  ball(left, 0x291f2a, 0.05, 0.02, 0.104, 0.121, 0.134, 0.064, 16)
  ball(left, 0xffffff, 0.084, 0.06, 0.165, 0.037)
  if (outfit?.glam) {
    for (let j = -2; j <= 2; j++) {
      const angle = j * 0.292
      cylinder(
        left,
        charcoal,
        0.237 * sin(angle),
        0.238 * cos(angle),
        0.019,
        0.013,
        0.084,
        0.009,
        5
      ).rotation.z = -angle
    }
  }
  if (outfit?.sleepy) {
    box(left, color, -0.013, 0.138, 0.147, 0.444, 0.178, 0.061, 0.084)
    box(left, charcoal, 0, 0.055, 0.178, 0.431, 0.032, 0.035, 0.014)
  }
  bake(left)
  const lens = group(body, 0.341, 0.27, 0.57)
  ball(lens, 0x392c30, 0, 0, 0, 0.253, 0.257, 0.143, 22)
  ring(lens, 0xe5b364, 0, 0, 0.095, 0.229, 0.023)
  ring(lens, 0x120f1f, 0, 0, 0.126, 0.184, 0.028)
  ball(lens, 0x38503a, 0, 0, 0.129, 0.174, 0.179, 0.064, 20)
  ball(lens, 0x1d2c20, 0, 0, 0.149, 0.118, 0.118, 0.064, 18)
  ball(lens, 0xaaf5fc, 0.058, 0.06, 0.204, 0.049, 0.047, 0.014)
  ball(lens, ivory, -0.059, 0.08, 0.204, 0.02)
  bake(lens)
  if (hero || id === 'guide') {
    for (const d of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const y = -0.109 + i * 0.028
        wire(
          body,
          [0x665455, 0x857575, 0x908181, 0xb2a09a, 0xc8b6ae][i],
          [
            [0, y, 0.656],
            [d * 0.11, y + 0.031, 0.695],
            [d * 0.236, y - 0.026, 0.707],
            [d * 0.368, y - 0.015, 0.684],
            [d * 0.486, y + 0.075 - 0.017 * i, 0.651]
          ],
          0.047 - i * 0.004,
          10
        )
        if (i < 4)
          wire(
            body,
            [0x4b464c, 0x70676e, 0x766a6b, 0x928789][i],
            [
              [0.02 * d, y + 0.039, 0.739],
              [0.172 * d, y + 0.014, 0.752],
              [0.298 * d, y - 0.043, 0.739],
              [0.447 * d, y + 0.006, 0.673]
            ],
            0.012,
            9
          )
      }
    }
  } else {
    wire(
      body,
      charcoal,
      [
        [-0.11, 0.015, 0.615],
        [0, -0.035, 0.627],
        [0.11, 0.015, 0.615]
      ],
      0.022,
      6
    )
    for (let d of [-1, 1]) ball(body, 0xff867c, d * 0.547, 0.036, 0.529, 0.094, 0.043, 0.045)
  }
  box(body, charcoal, -0.291, -0.367, 0.613, 0.114, 0.361, 0.103, 0.024)
  box(body, charcoal, -0.291, -0.367, 0.613, 0.365, 0.114, 0.103, 0.023)
  for (let d of [-1, 1])
    ball(body, charcoal, 0.301 + d * 0.106, -0.339 + d * 0.041, 0.612, 0.096, 0.096, 0.061, 14)
  for (const d of [-1, 1]) {
    const foot = group(root, d * 0.36, 0.178, 0),
      arm = group(body, d * 0.762, -0.14, 0)
    ball(foot, color, 0, 0, 0.067, 0.237, 0.19, 0.294, 14)
    ball(foot, 0xc88546, 0, -0.134, 0.079, 0.195, 0.054, 0.237, 12)
    ball(arm, color, d * 0.087, -0.15, 0.054, 0.174, 0.287, 0.184, 14)
    arm.rotation.z = 0.32 * d
    if (outfit && d === 1) accessory(arm, outfit)
    if (outfit && ['jacket', 'blazer', 'uniform', 'coat', 'hoodie', 'robe', 'dress'].includes(outfit.cut))
      ball(arm, outfit.cloth, d * 0.084, -0.072, 0.066, 0.207, 0.211, 0.191)
    feet.push(bake(foot))
    arms.push(bake(arm))
  }
  if (scarf != null) {
    const band = ring(body, scarf, 0, -0.605, 0, 0.736, 0.085, true)
    band.scale.y = 0.758
    box(body, scarf, 0.286, -0.688, 0.553, 0.19, 0.3, 0.08, 0.04).rotation.z = 0.14
  }
  hat(
    body,
    hatStyle ??
      (hero || id === 'guide'
        ? 'detective'
        : ['bow', 'flower', 'ears', 'star', 'cap', 'moon', 'leaf', 'crown', 'heart'][hash % 9]),
    trim,
    0xffefaa
  )
  if (!hero && detail && !outfit)
    badge(body, swatches[(hash >>> 5) % 8], 'star', -0.665, -0.244, 0.435, 0.079)
  bake(body)
  const held = hero && pendant ? charm(arms[1], pendant) : null
  if (held) {
    held.position.set(.162, -.152, .196)
    held.scale.setScalar(.668)
  }
  let phase = 0,
    t0 = rng() * 4,
    speed = 0
  function animate(time, dt, walking, action = pose, pull = 0) {
    const t = time + t0
    speed += (Number(!!walking) - speed) * (1 - Math.exp(-dt * 16))
    phase += dt * (walking ? 11.3 : 3.5)
    const step = sin(phase) * speed,
      hop = absSin(phase) * speed
    const snooze = action === 'sleep',
      sit = action === 'sit' || snooze
    const speech = action === 'speak' ? 0.5 + 0.5 * sin(8 * t) : 0
    const nod = action === 'listen' ? Math.max(0, sin(t * 2.25)) ** 4 : 0
    const lift = action === 'jump' ? Math.max(0, sin(time * 6)) * 0.45 : 0
    body.position.y = 1.061 + sin(2.9 * t) * 0.021 + hop * 0.095 + speech * 0.057 + lift - (sit ? 0.18 : 0)
    body.rotation.z = 0.058 * step + 0.023 * sin(t * 1.7) * (1 - speed) + (snooze ? 0.13 : 0)
    body.rotation.x = -0.189 + 0.15 * speed + 0.12 * nod + 0.057 * speech + (snooze ? 0.17 : 0)
    body.scale.set(1 + pull * 0.32, 1 + hop * 0.025 + 0.01 * sin(t * 2.9) - pull * 0.1, 1)
    const blink = snooze ? 0.08 : time < 1.7 ? 1 : clamp(Math.abs((t % 4.1) - 0.12) * 12, 0.08, 1)
    left.scale.y = blink
    for (let i = 0; i < 2; i++) {
      let d = i ? 1 : -1,
        f = feet[i],
        a = arms[i]
      f.position.z = sit ? 0.45 : d * step * 0.26
      f.position.y = 0.176 + Math.max(0, d * cos(phase)) * 0.205 * speed + lift
      f.rotation.x = sit ? -0.78 : d * step * 0.45
      a.rotation.x = d * step * 0.74
      a.rotation.z =
        d *
        (0.34 +
          sin(t * 2.9) * 0.047 +
          (i === 0 ? speech * 0.52 : 0) +
          (action === 'wave' && i === 0 ? 1.98 + 0.44 * sin(t * 10) : action === 'jump' ? 1.5 : 0))
    }
    if (held) {
      const arm = arms[1]
      arm.rotation.z += .737
      arm.rotation.x -= .314
      held.rotation.set(.15 - arm.rotation.x, .176 * sin(2.9*t), -arm.rotation.z + .155*step - .07*sin(3*t), 'ZXY')
    }
    shadow.scale.x = 2.46 - lift
  }
  return { root, body, animate }
}
const absSin = x => Math.abs(sin(x))
