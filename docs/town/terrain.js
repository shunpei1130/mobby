import {
  T,
  PI,
  TAU,
  group,
  cos,
  sin,
  random,
  seeded,
  texture,
  mesh,
  box,
  ball,
  shade,
  cylinder,
  bake,
  owned,
  lathe
} from './primitives.js'
import { flower } from './architecture.js'
import { makerRoom } from './maker-rooms.js'
import { studioArea } from './maker-model.js'
import { indoors, streamX, islandRadius, riverZ, onBridge, inBounds } from './map.js'
import { plazaLawn, riverside } from './meadow.js'
import { interior, outdoors, doorway, dock } from './scenery.js'
import { finishes, hex } from './finishes.js'

function pathFactor(x, z) {
  const r = Math.hypot(x, z)
  return Math.min(
    Math.abs(x),
    Math.abs(z + 0.013),
    Math.abs(r - 2.221),
    Math.abs(Math.abs(x) * 0.62 - Math.abs(z) * 0.785) + Math.max(0, r - 5.68)
  )
}
function lawn(area, season, res, home) {
  const rand = random(seeded(area + season))
  return texture(res, (ctx, n) => {
    const plaza = area === 'plaza'
    const spread = plaza ? islandRadius : 11
    const scale = n / (plaza ? 2 * spread : 21.6)
    ctx.translate(n / 2, n / 2)
    ctx.scale(scale, scale)
    const winter = season === 3,
      beach = area === 'beach',
      room = indoors(area)
    const grass =
      area === 'stroll'
        ? '#8cbabe'
        : area === 'lookout'
          ? '#c6deee'
          : area === 'trip'
            ? ['#efd3bb', '#aae2a4', '#eec27d', '#d1e9fd'][season]
            : beach
              ? '#ffe4a7'
              : winter
                ? '#b9e0ac'
                : season === 2
                  ? '#d8ce70'
                  : season === 1
                    ? '#96d86f'
                    : '#b7df7d'
    ctx.fillStyle = grass
    ctx.fillRect(-spread, -spread, 2 * spread, 2 * spread)
    for (let i = 0; i < (plaza ? 520 : 280); i++) {
      const x = (rand() * 2 - 1) * spread,
        z = (rand() * 2 - 1) * spread
      ctx.fillStyle = rand() > 0.45 ? '#5673490c' : '#ffffbc19'
      ctx.beginPath()
      ctx.arc(x, z, rand() * 1.331, 0, TAU)
      ctx.fill()
    }
    for (let i = 0; i < (plaza ? 19000 : 12200); i++) {
      const x = (rand() * 2 - 1) * spread,
        z = (rand() * 2 - 1) * spread
      ctx.fillStyle = rand() > 0.5 ? '#fffde24d' : '#5d793628'
      ctx.fillRect(x, z, 0.018 + rand() * 0.049, 0.016 + rand() * 0.036)
    }
    if (room) {
      const wood = finishes.floor[area === 'room' ? home?.floor || 0 : 0].slice(1).map(hex)
      for (let i = -19; i < 19; i++)
        for (let j = -4; j < 4; j++) {
          ctx.fillStyle = wood[3]
          ctx.fillRect(j * 4 + (i % 2) * 2, i * 0.626, 4, 0.626)
          ctx.fillStyle = wood[Math.floor(rand() * 3)]
          ctx.beginPath()
          ctx.roundRect(j * 4 + (i % 2) * 2 + 0.009, i * 0.626 + 0.01, 3.98, 0.599, 0.036)
          ctx.fill()
        }
      return
    }
    if (plaza) return plazaLawn(ctx, rand, season)
    if (area === 'market' || area === 'garden') {
      // Warm irregular stone paths separated by fine mortar seams.
      function road(x, z, margin) {
        return Math.abs(x) < margin || Math.abs(z) < margin || Math.abs(Math.hypot(x, z) - 4.93) < margin
      }
      for (let j = -24; j <= 24; j++)
        for (let i = -20; i <= 20; i++) {
          const x = 0.552 * (i + 0.48 * (j % 2)) + 0.045 * rand(),
            z = 0.436 * j + 0.039 * rand()
          if (!road(x, z, 0.826 + 0.183 * rand())) continue
          const hue = Math.floor(rand() * 5)
          ctx.save()
          ctx.translate(x, z)
          ctx.rotate((rand() - 0.5) * 0.09)
          ctx.fillStyle = '#d1a576'
          ctx.beginPath()
          ctx.roundRect(-0.28, -0.213, 0.574, 0.47, 0.132)
          ctx.fill()
          ctx.fillStyle = ['#ffe5b9', '#ffedcc', '#ffdab0', '#fbe0b2', '#fbe2bb'][hue]
          ctx.beginPath()
          ctx.roundRect(-0.276, -0.232, 0.56, 0.44, 0.116)
          ctx.fill()
          ctx.fillStyle = '#fff9ddab'
          ctx.beginPath()
          ctx.roundRect(-0.18, -0.212, 0.33, 0.028, 0.012)
          ctx.fill()
          ctx.restore()
        }
    }
    if (area === 'stroll' || area === 'trip' || area === 'lookout') {
      const walk = area === 'stroll'
      const p =
        area === 'trip'
          ? ['#fe9aab', '#90ddc4', '#eb905b', '#adacf4'][season]
          : walk
            ? '#777ebe'
            : '#edc893'
      for (let j = -18; j <= 18; j++) {
        const z = 0.507 * j,
          x = walk ? sin(z * 0.53) * 1.55 : 0
        for (let i = -1; i < 2; i++) {
          ctx.fillStyle = p
          ctx.beginPath()
          ctx.roundRect(x + i * 0.641 - 0.314, z - 0.241, 0.631, 0.477, 0.179)
          ctx.fill()
          ctx.fillStyle = j % 2 ? '#fff6db88' : '#ffffe955'
          ctx.beginPath()
          ctx.roundRect(x + i * 0.641 - 0.292, z - 0.219, 0.586, 0.411, 0.167)
          ctx.fill()
          if (walk && i === 0 && j % 3 === 0) {
            ctx.fillStyle = '#ffeab3'
            ctx.beginPath()
            for (let l = 0; l < 10; l++) {
              const a = (l * PI) / 5,
                r = l % 2 ? 0.079 : 0.192
              ctx.lineTo(x + r * sin(a), z - r * cos(a))
            }
            ctx.fill()
          }
        }
      }
      if (!walk) {
        const radius = area === 'trip' ? 4.257 : 4.752
        for (let i = 0; i < 48; i++) {
          const a = (i * TAU) / 48
          ctx.save()
          ctx.translate(radius * sin(a), radius * cos(a))
          ctx.rotate(-a)
          ctx.fillStyle = i % 3 ? '#fff7dd' : p
          ctx.beginPath()
          ctx.roundRect(-0.255, -0.425, 0.523, 0.85, 0.192)
          ctx.fill()
          ctx.restore()
        }
      }
    }
    if (area === 'beach') {
      ctx.fillStyle = '#55d2d9'
      ctx.fillRect(-11, 7.44, 22, 4)
      for (let i = 0; i < 110; i++) {
        ctx.fillStyle = rand() > 0.4 ? '#fffce3' : '#9af2ed'
        ctx.beginPath()
        ctx.ellipse(-11 + i * 0.21, 7.58 + rand() * 0.58, 0.29, 0.21, 0, 0, TAU)
        ctx.fill()
      }
    }
  })
}
function fluffyEdge(g, area) {
  const r = random(7812)
  const count = area === 'plaza' ? 60 : 44
  for (let i = 0; i < count; i++) {
    const a = (i * TAU) / count,
      rx = (area === 'plaza' ? islandRadius : 10.5) + r() * 0.389
    const y = -1.247 + r() * 0.692
    const c = [0xfff9f2, 0xe7f4ff, 0xf9fcff, 0xfdf5fb][i % 4]
    ball(g, c, sin(a) * rx, y, cos(a) * rx, 1.05 + r() * 0.765, 0.67 + r() * 0.58, 1.246, 12)
    if (i % 3 === 0)
      ball(g, 0xfdfaff, sin(a) * (rx + 1.023), y - 0.268, cos(a) * (rx + 1.023), 1.328, 0.864, 1.331, 10)
  }
}
function meadow(g, area, season) {
  const r = random(87522)
  const tones =
    season === 3 ? [0xfff8e8, 0xb3d7fc, 0xe4c2ff] : [0xffffeb, 0xff8c98, 0xffdc48, 0xfffceb, 0xa3a2ff]
  for (let i = 0; i < 102; i++) {
    const a = r() * TAU,
      d = 2.358 + (area === 'plaza' ? 11.65 : 7.52) * Math.sqrt(r()),
      x = d * sin(a),
      z = d * cos(a)
    if (
      pathFactor(x, z) < 1.01 ||
      (area === 'plaza' && (Math.abs(z - riverZ(x)) < 1.85 || Math.abs(x) < 2.15 ||
        Math.abs(z) < 1.12 || (Math.abs(x) < 8 && Math.abs(z) < 5.4))) ||
      (area === 'woods' &&
        (Math.hypot(x - 3.56, z + 2.66) < 3.62 || (z < -5 && Math.abs(x - streamX(z)) < 1))) ||
      (area === 'beach' && z > 7)
    )
      continue
    const c = tones[Math.floor(r() * tones.length)]
    for (let j = 0; j < 3; j++) {
      const X = x + (r() - 0.5) * 0.68,
        Z = z + (r() - 0.5) * 0.592
      if (j === 0 && r() > 0.25) flower(g, X, 0.124, Z, c, 0.106 + r() * 0.053, true)
      else {
        const leaf = ball(
          g,
          area === 'beach' ? 0xffefc3 : season === 3 ? 0xaddbc9 : 0x84c559,
          X,
          0.089,
          Z,
          0.048,
          0.14,
          0.048,
          5
        )
        leaf.rotation.z = r() - 0.5
      }
    }
  }
}
function pavingEditor(root, area, tex, initial) {
  const source = tex.image,
    orig = document.createElement('canvas')
  orig.width = source.width
  orig.height = source.height
  orig.getContext('2d').drawImage(source, 0, 0)
  const ctx = source.getContext('2d')
  const width = area === 'plaza' ? islandRadius * 2 : 21.02
  const dx = source.width / (indoors(area) ? 12.6 : width),
    dz = source.height / (indoors(area) ? 11.25 : width)
  function stroke(pos, style) {
    const [a, b] = pos.split(',').map(Number)
    if (area === 'plaza' && (onBridge(a, b, .5) || !inBounds(area, a, b, .51))) return
    const x = source.width * 0.5 + dx * (a - 0.5),
      z = source.height * 0.5 + dz * (b - 0.5)
    ctx.save()
    ctx.translate(x, z)
    ctx.scale(dx, dz)
    ctx.drawImage(orig, x, z, dx, dz, 0, 0, 1, 1)
    if (style) {
      const color = ['#000', '#b5dc84', '#f2c27e', '#fdb4b5', '#9cd3d1', '#a77a57', '#7a84ba', '#d2b285'][
        style
      ]
      ctx.fillStyle = color
      ctx.fillRect(-0.004, -0.004, 1.008, 1.008)
      if (style > 1) {
        for (let i = 0; i < 2; i++)
          for (let j = 0; j < 2; j++) {
            ctx.fillStyle = (i + j) % 2 ? '#fffbec63' : '#fffce745'
            ctx.beginPath()
            ctx.roundRect(i * 0.5 + 0.016, j * 0.5 + 0.016, 0.468, 0.468, style === 5 ? 0.019 : 0.081)
            ctx.fill()
          }
        if (style === 6) {
          ctx.fillStyle = '#ffeda2'
          ctx.beginPath()
          for (let i = 0; i < 10; i++) {
            const a = (i * PI) / 5,
              r = i % 2 ? 0.129 : 0.29
            ctx.lineTo(0.5 + r * sin(a), 0.5 - r * cos(a))
          }
          ctx.fill()
        }
      } else {
        ctx.fillStyle = '#7ab763'
        for (let j = 0; j < 13; j++) ctx.fillRect((j * 0.318) % 1, (j * 0.634) % 1, 0.028, 0.023)
      }
    }
    ctx.restore()
    tex.needsUpdate = true
  }
  for (const [key, value] of Object.entries(initial || {})) stroke(key, value)
  root.userData.paint = stroke
}
export function terrain(scene, area, season = 0, low = false, paving, period = 1, home) {
  const root = group(scene),
    ground = group(root),
    trim = group(root)
  const room = indoors(area)
  const plaza = area === 'plaza'
  const radius = plaza ? islandRadius : 10.51
  const tex = lawn(area, season, plaza ? (low ? 1024 : 1536) : (low ? 768 : 1280), home)
  pavingEditor(scene, area, tex, paving)
  const mat = owned(new T.MeshLambertMaterial({ map: tex }))
  const base = mesh(root, room ? new T.PlaneGeometry(12.6, 11.25) : new T.CircleGeometry(radius, plaza ? 96 : 88), mat)
  base.rotation.x = -PI / 2
  base.receiveShadow = true
  if (room) {
    if (studioArea(area)) scene.userData.ambient = makerRoom(ground, area)
    else interior(ground, area, season, period, home)
  } else {
    // The meadow and the scalloped edge are two independent surfaces.
    lathe(
      ground,
      season === 3 ? 0xbadacb : 0x8fb457,
      [
        [0, -1.09],
        [radius - 1.036, -1.09],
        [radius - .16, -0.686],
        [radius + .02, -0.153],
        [radius, -0.005]
      ],
      64
    )
    fluffyEdge(ground, area)
    meadow(trim, area, season)
    scene.userData.ambient = plaza ? riverside(root, trim, season, low) : outdoors(root, area, season, period, low)
  }
  bake(ground)
  bake(trim)
  return root
}
export function sign(parent, loc, area) {
  const p = group(parent, loc.x, 0, loc.z)
  if (indoors(area)) {
    doorway(p, loc)
    return p
  }
  if (area === 'beach' && loc.id === 'trip') {
    dock(p)
    return p
  }
  const g = group(p)
  cylinder(g, 0xb3734e, 0, 0.504, 0, 0.084, 1.02)
  box(g, 0x935332, 0, 0.933, 0, 1.091, 0.58, 0.165, 0.075)
  box(g, 0xfac486, 0, 0.976, 0.031, 1.06, 0.54, 0.145, 0.065)
  const arrow = group(g, 0, 0.97, 0.132)
  arrow.rotation.z = Math.atan2(-loc.z, loc.x)
  box(arrow, 0x7b492d, 0, 0, 0, 0.52, 0.077, 0.048, 0.02)
  for (let d of [-1, 1])
    box(arrow, 0x7b492d, 0.139, d * 0.079, 0, 0.25, 0.077, 0.05, 0.02).rotation.z = -d * 0.681
  bake(g)
  shade(p, 1.62, 0.63)
  return p
}
export function sky(scene) {
  const g = group(scene)
  const r = random(80816)
  for (let i = 0; i < 22; i++) {
    const a = (i * TAU) / 22,
      d = 15 + r() * 13
    const x = d * sin(a),
      z = d * cos(a),
      y = -3 - r() * 4
    for (let j = -2; j <= 2; j++) {
      const s = 1.517 + r() * 0.761 - 0.275 * Math.abs(j)
      ball(g, i % 3 ? 0xfffaff : 0xf7fcff, x + j * 1.36, y + s * 0.57, z, s, s * 0.741, s * 0.794, 10)
    }
  }
  bake(g)
  return g
}
