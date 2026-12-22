import {
  T,
  PI,
  TAU,
  sin,
  cos,
  group,
  bake,
  mesh,
  owned,
  dispose,
  clamp,
  ball,
  box,
  ring,
  wire,
  cylinder,
  badge,
  bloom,
  eyes
} from './primitives.js'
import { flower } from './architecture.js'
import { specimen } from './wild.js'
const milk = 0xfff6dd,
  wood = 0xbc7044,
  cocoa = 0x693b2e,
  leaf = 0x62b66b,
  rose = 0xff8297,
  red = 0xe9514c,
  yellow = 0xffc643,
  water = 0x68d4dd,
  blue = 0x729def
// A camera-facing play area in the same WebGL context, lit by the town's sun.
// One world unit here is a fifth of the scene width. The HTML controls use the same scale.
function stage(ctx, color) {
  const w = ctx.world,
    cam = w.cam,
    mode = ctx.mode
  const g = group(w.scene)
  const scrim = mesh(
    g,
    new T.PlaneGeometry(1, 1),
    owned(
      new T.MeshBasicMaterial({ color: 0x281e38, transparent: true, opacity: 0.46, depthWrite: false })
    ),
    0,
    0,
    -1.61
  )
  const back = group(g, 0, 0, -0.75)
  const outer = group(back)
  outer.scale.y = 0.833
  cylinder(outer, wood, 0, -0.051, -0.137, 2.313, 0.256, 2.313, 64).rotation.x = PI / 2
  cylinder(outer, milk, 0, 0, 0, 2.29, 0.226, 2.29, 64).rotation.x = PI / 2
  cylinder(outer, color, 0, 0, 0.122, 2.151, 0.124, 2.151, 64).rotation.x = PI / 2
  for (let i = 0; i < 62; i++) {
    const a = (i * TAU) / 62
    box(outer, 0xd59565, sin(a) * 2.224, cos(a) * 2.224, 0.121, 0.108, 0.021, 0.044, 0.009).rotation.z = -a
  }
  bake(back)
  let scale, prevW, prevH
  function follow() {
    const width = cam.right - cam.left,
      height = cam.top - cam.bottom
    const unit = Math.min(innerWidth * 0.198, innerHeight * 0.137, 101)
    if (prevW !== innerWidth || prevH !== innerHeight) {
      mode.style.setProperty('--unit', unit + 'px')
      prevW = innerWidth
      prevH = innerHeight
    }
    scale = (height * unit) / innerHeight
    g.scale.setScalar(scale)
    g.quaternion.copy(cam.quaternion)
    g.position.copy(cam.position)
    g.translateZ(-14)
    g.translateY(height * 0.047)
    scrim.scale.set((width / scale) * 1.2, (height / scale) * 1.4, 1)
  }
  function seal() {
    g.traverse(o => {
      o.castShadow = false
      o.receiveShadow = false
    })
    follow()
  }
  return {
    g,
    seal,
    follow,
    cleanup() {
      dispose(g)
      mode.style.removeProperty('--unit')
    }
  }
}
function lineAndFloat(g) {
  const pond = group(g)
  for (let i = 0; i < 19; i++) {
    const a = i * 2.319,
      r = 0.866 + 0.517 * cos(i * 1.681)
    ball(
      pond,
      0xbdf4ec,
      r * 1.368 * sin(a),
      r * cos(a),
      -0.532,
      0.076 + 0.073 * sin(i * 3.14),
      0.023,
      0.039,
      6
    )
  }
  for (let side of [-1, 1]) {
    const x = side * 1.388,
      y = side * 0.578
    for (let j = 0; j < 3; j++)
      ball(
        pond,
        j === 2 ? 0x74b755 : 0x92cc65,
        x + 0.284 * sin(j * 4),
        y + 0.273 * cos(j * 4),
        -0.431,
        0.344,
        0.233,
        0.061,
        9
      )
    flower(pond, x, y, -0.305, milk, 0.238)
  }
  bake(pond)
  const bob = group(g)
  ball(bob, red, 0, 0.118, 0, 0.214, 0.314, 0.184)
  ball(bob, milk, 0, 0.046, 0.012, 0.241, 0.213, 0.202)
  ball(bob, red, 0, 0.224, 0.024, 0.214, 0.192, 0.186)
  cylinder(bob, cocoa, 0, 0.452, 0, 0.031, 0.307)
  ball(bob, red, 0, 0.61, 0, 0.074)
  ball(bob, milk, -0.072, 0.311, 0.186, 0.037, 0.058, 0.028)
  bake(bob)
  const ripples = []
  for (let i = 0; i < 3; i++) {
    const ripple = group(g)
    ring(ripple, i === 1 ? milk : 0xc2f7f0, 0, 0, 0, 0.411, 0.026, false, 34)
    ripples.push(bake(ripple))
  }
  const fish = group(g)
  ball(fish, 0x20879d, 0.043, 0, 0, 0.488, 0.19, 0.094)
  for (let d of [-1, 1]) {
    ball(fish, 0x20879d, -0.413, d * 0.113, 0, 0.242, 0.084, 0.062).rotation.z = -d * 0.416
    ball(fish, 0x20879d, 0.033, d * 0.149, 0.013, 0.144, 0.083, 0.066).rotation.z = d * 0.379
  }
  bake(fish)
  const splash = group(g)
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.455
    ball(splash, milk, sin(a) * 0.681, cos(a) * 0.558 + 0.073, 0.17, 0.045, 0.089, 0.052).rotation.z = -a
  }
  bake(splash)
  return (t, ready, still) => {
    const k = still ? 0 : t
    fish.position.set(
      ready ? -0.099 : 1.119 * sin(k * 1.849),
      ready ? -0.266 : -0.22 + 0.475 * cos(k * 1.34),
      -0.278
    )
    fish.rotation.z = ready ? 0.132 : 0.25 * sin(k * 2)
    fish.rotation.y = ready ? 0 : PI * clamp(0.5 - 4 * cos(k * 1.849))
    bob.position.set(ready ? 0 : 0.081 * cos(k * 2), ready ? -0.392 : 0.068 * sin(k * 3), 0.08)
    bob.rotation.z = ready ? 0.401 : 0.085 * sin(k * 2.821)
    const size = ready ? 1.02 + 0.048 * sin(k * 11) : 0.824 + 0.05 * sin(k * 3)
    for (let i = 0; i < ripples.length; i++) {
      const r = ripples[i],
        scale = size * (1 + i * 0.528)
      r.position.set(bob.position.x, -0.166, 0.391)
      r.scale.set(scale, scale * 0.411, 1)
    }
    splash.visible = ready
    splash.scale.setScalar(size)
  }
}
function meadowAndNet(g, id) {
  const garden = group(g)
  for (let i = 0; i < 14; i++) {
    const a = (i * TAU) / 14,
      x = 1.644 * sin(a),
      y = 1.266 * cos(a)
    ball(garden, i % 2 ? 0x6ab869 : 0x87c766, x, y, -0.442, 0.222, 0.372, 0.091, 7).rotation.z = -a - 0.326
    if (i % 2 === 1) flower(garden, x, y, -0.326, [milk, yellow, rose][i % 3], 0.29)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8
    ball(garden, milk, 0.463 * sin(a), 0.463 * cos(a) - 0.136, -0.364, 0.245, 0.395, 0.162, 10).rotation.z =
      -a
  }
  ball(garden, yellow, 0, -0.136, -0.231, 0.384, 0.384, 0.171)
  bake(garden)
  const insect = group(g)
  specimen(insect, id)
  insect.scale.setScalar(1.437)
  const net = group(g)
  ring(net, 0xdd7150, 0, 0, 0, 0.49, 0.055)
  for (let i = -2; i <= 2; i++) {
    const x = 0.171 * i,
      d = Math.sqrt(0.47 * 0.47 - x * x)
    for (let j = 0; j < 2; j++)
      wire(
        net,
        0xfffbe2,
        j
          ? [
              [x, -d, -0.02],
              [x, 0.042, -0.15],
              [x, d, -0.02]
            ]
          : [
              [-d, x, -0.02],
              [0.042, x, -0.15],
              [d, x, -0.02]
            ],
        0.011,
        5
      )
  }
  cylinder(net, wood, 0, -1.008, 0, 0.069, 1.112)
  net.rotation.z = 0.619
  bake(net)
  return (t, ready, still) => {
    const k = still ? 0 : t
    insect.position.set(
      ready ? 0 : 0.772 * sin(k * 3.646),
      ready ? -0.073 : 0.356 + 0.433 * cos(k * 2.63),
      0.201
    )
    insect.userData.tick?.(ready ? 0 : k)
    net.position.set(ready ? 1.142 : 1.627, ready ? -0.477 : -0.842, 0.438)
    net.rotation.z = ready ? 0.801 : 0.631 + 0.142 * sin(k * 2)
  }
}
export function catching(ctx, id, fish) {
  const board = stage(ctx, fish ? water : 0xc0e985)
  const update = fish ? lineAndFloat(board.g) : meadowAndNet(board.g, id)
  board.seal()
  return {
    cleanup: board.cleanup,
    update(t, ready) {
      board.follow()
      update(t, ready, ctx.world.reduced)
    }
  }
}

const motifs = [rose, yellow, 0x8fc7ff]
function lantern(o, c) {
  for (let j = 0; j < 6; j++) {
    const a = (j - 2.5) * 0.471
    cylinder(o, c, 0, 0.147 * (j - 2.5), 0, 0.315 + 0.099 * cos(a), 0.151, 0.32 + 0.092 * cos(a), 24)
  }
  for (const d of [-1, 1]) cylinder(o, wood, 0, 0.455 * d, 0, 0.321, 0.071)
  ring(o, wood, 0, 0.499, 0, 0.161, 0.026)
  flower(o, 0, 0, 0.429, milk, 0.152)
  bake(o)
}
function acorn(o, c) {
  ball(o, 0xe99754, 0, 0, 0, 0.348, 0.422, 0.297)
  eyes(o, 0, -0.024, 0.293, 1.064)
  ball(o, c, 0, 0.256, 0, 0.417, 0.192, 0.36)
  ball(o, leaf, 0.139, 0.516, 0, 0.207, 0.068, 0.09).rotation.z = 0.538
  cylinder(o, cocoa, 0, 0.407, 0, 0.039, 0.202)
  for (let i of [-1, 1]) ball(o, wood, 0.167 * i, -0.391, 0.033, 0.109, 0.081, 0.091)
  bake(o)
}
function tree(g) {
  cylinder(g, wood, 0, -0.864, -0.294, 0.231, 0.751)
  for (let k = 0; k < 3; k++) {
    const y = -0.431 + k * 0.611,
      r = 1.019 - k * 0.208
    cylinder(g, k % 2 ? 0x57b18c : 0x439d83, 0, y, -0.322, r, 0.961, 0.114, 22).scale.z = 0.519
    for (let j = -3; j <= 3; j++) {
      const a = j * 0.46
      ball(g, milk, sin(a) * r, y - 0.414, -0.323 + 0.502 * r * cos(a), r * 0.277, 0.141, 0.112)
      if (j % 2)
        ball(g, motifs[(j + 3) % 3], sin(a) * r * 0.646, y - 0.167, -0.31 + 0.417 * r * cos(a), 0.069)
    }
  }
  for (let i = 0; i < 17; i++) ball(g, milk, 1.694 * sin(i * 2.423), 1.432 * cos(i * 2.423), -0.36, 0.034)
}
function clouds(g, y) {
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.295
    ball(g, milk, x, y + 0.331 * (x / 1.57) ** 2, -0.249, 0.351, 0.24 + 0.133 * cos(i * 2.31), 0.112)
  }
}
// Three musical clouds or one of four seasonal keepsake scenes.
export function celebration(ctx, season) {
  const board = stage(ctx, [0xc9eca2, 0x6192bf, 0xffde95, 0x6878af, 0x9ddff1][season])
  const g = board.g,
    background = group(g)
  if (season === 0) {
    ring(background, leaf, 0, 0, -0.207, 1.077, 0.142, false, 42)
    for (let j = 0; j < 16; j++) {
      const a = (j * PI) / 8
      ball(background, 0x93c354, 1.121 * sin(a), 1.121 * cos(a), -0.101, 0.153, 0.297, 0.076).rotation.z =
        -a + 0.766
      if (j % 2)
        flower(background, 1.112 * sin(a), 1.112 * cos(a), -0.031, j % 4 === 3 ? milk : 0xffbb7a, 0.22)
    }
  }
  if (season === 1 || season === 4) clouds(background, -1.234)
  if (season === 2) {
    ball(background, 0xe3a959, 0, -0.768, -0.31, 1.625, 0.545, 0.208)
    for (let i = 0; i < 14; i++)
      ball(
        background,
        i % 2 ? 0xdc8053 : 0xea9e45,
        1.657 * sin(i * 1.82),
        1.292 * cos(i * 1.82),
        -0.262,
        0.15,
        0.273,
        0.064
      ).rotation.z = i * 1.653
  }
  if (season === 3) tree(background)
  bake(background)
  const actors = [0, 1, 2].map(i => {
    const actor = group(g)
    const c = motifs[i]
    if (season === 0) {
      flower(actor, 0, 0, 0, c, 0.447)
      ball(actor, leaf, 0.241, -0.266, -0.127, 0.189, 0.076, 0.053).rotation.z = 0.541
    }
    if (season === 1) lantern(actor, c)
    if (season === 2) acorn(actor, c)
    if (season === 3) {
      badge(actor, yellow, 'star', 0, 0, 0, 0.411)
      eyes(actor, 0, 0.012, 0.127, 0.66)
    }
    if (season === 4) {
      for (let j = -1; j <= 1; j++)
        ball(actor, milk, j * 0.232, -Math.abs(j) * 0.077, 0, 0.274, j ? 0.243 : 0.357, 0.29)
      eyes(actor, 0, -0.091, 0.293, 0.919)
      ball(actor, c, 0, 0.253, 0, 0.266, 0.134, 0.235)
      ball(actor, c, 0, 0.418, 0, 0.093)
    }
    bake(actor)
    const light = bloom(actor, 0xffde70, 0, 0, 0.087, 1.734, 0.82)
    const hint = group(actor)
    ring(hint, milk, 0, 0, -0.221, 0.543, 0.024, false, 38)
    bake(hint)
    const button = ctx.mode.querySelector('[data-note="' + i + '"]')
    return { actor, light, hint, button }
  })
  board.seal()
  function update(time, selected, active, hit) {
    board.follow()
    const t = ctx.world.reduced ? 0 : time
    for (const [i, { actor, light, hint, button }] of actors.entries()) {
      const done = selected.includes(i)
      const on = active === i
      const k = ctx.world.reduced ? 1 : clamp((time - (hit[i] ?? -1)) / 0.221)
      const pulse = Math.sin(k * PI)
      let x = (i - 1) * 1.156,
        y = i === 1 ? 0.343 : -0.201
      if (season === 0) {
        x = 1.045 * sin((i * TAU) / 3 - TAU / 3)
        y = 1.045 * cos((i * TAU) / 3 - TAU / 3)
      }
      if (season === 1) y += done ? 0.418 + 0.088 * sin(i + t) : -0.218
      if (season === 2) y = -0.226 + 0.358 * pulse
      if (season === 3 && done) {
        x = (i - 1) * 0.486
        y = i === 1 ? 1.133 : -0.296
      }
      if (season === 4) y = -0.076 + 0.227 * pulse + 0.128 * Number(on)
      // The toy bobs within a fixed touch target, so a tap cannot slip off it.
      const anchor = season === 4 ? -0.076 : season === 2 ? -0.226 : y
      if (!ctx.world.reduced) y += 0.059 * sin(t * 2.181 + i)
      actor.position.set(x, y, 0.493)
      actor.rotation.z = 0.075 * sin(t * (season === 2 ? 3.41 : 1.521) + i * 2.99)
      actor.scale.setScalar(1 + (on ? 0.066 : 0) + (done && season === 3 ? -0.355 : 0) + 0.147 * pulse)
      light.visible = done || on || pulse > 0.11
      hint.visible = on
      const style = button.style
      style.setProperty('--x', x)
      style.setProperty('--y', -anchor)
      button.disabled = done
      button.classList.toggle('lit', on)
      button.classList.toggle('picked', done)
    }
  }
  return { cleanup: board.cleanup, update }
}
