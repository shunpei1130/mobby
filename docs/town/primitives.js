export { random, seeded } from './random.js'
// Shared, low-poly soft shapes. Static decorations are baked into one draw per group.
import * as T from './three.min.js'
export { T }
export const PI = Math.PI,
  TAU = PI * 2,
  { sin, cos, pow, abs, min, max, hypot } = Math
export const clamp = (x, lo = 0, hi = 1) => max(lo, min(hi, x))
export const group = (parent, x = 0, y = 0, z = 0) => {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent?.add(g)
  return g
}
export function texture(res, paint) {
  const c = document.createElement('canvas')
  c.width = c.height = res
  paint(c.getContext('2d'), res)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
const cache = new Map()
function geometry(key, build) {
  if (!cache.has(key)) {
    const geo = build()
    geo.userData.cached = true
    cache.set(key, geo)
  }
  return cache.get(key)
}
export function mesh(parent, geom, color, x = 0, y = 0, z = 0) {
  const mat = color?.isMaterial ? color : plain
  const obj = new T.Mesh(geom, mat)
  if (!color?.isMaterial) obj.userData.color = color
  obj.position.set(x, y, z)
  parent.add(obj)
  return obj
}
const plain = new T.MeshLambertMaterial({ color: 0xffffff })
export function ball(p, m, x, y, z, a, b = a, c = a, n = a > 0.5 ? 14 : a > 0.18 ? 10 : 7) {
  const g = geometry('s' + n, () => new T.SphereGeometry(1, n, max(4, Math.ceil(n * 0.62))))
  const o = mesh(p, g, m, x, y, z)
  o.scale.set(a, b, c)
  return o
}
export function box(p, m, x, y, z, w, h, d, r = 0.06, segments = 1) {
  return mesh(
    p,
    geometry(['b', w, h, d, r, segments].join(), () =>
      r ? new T.RoundedBoxGeometry(w, h, d, segments, r) : new T.BoxGeometry(w, h, d)
    ),
    m,
    x,
    y,
    z
  )
}
export function cylinder(p, m, x, y, z, r, h, top = r, n = 16) {
  return mesh(
    p,
    geometry(['c', r, h, top, n].join(), () => new T.CylinderGeometry(top, r, h, n)),
    m,
    x,
    y,
    z
  )
}
export function ring(p, m, x, y, z, r, t, horizontal = false, n = 28) {
  const o = mesh(
    p,
    geometry(['r', r, t, n].join(), () => new T.TorusGeometry(r, t, 6, n)),
    m,
    x,
    y,
    z
  )
  if (horizontal) o.rotation.x = PI / 2
  return o
}
export function wire(p, m, points, r = 0.03, n = 12, closed = false) {
  const curve = new T.CatmullRomCurve3(
    points.map(v => new T.Vector3(...v)),
    closed
  )
  return mesh(p, new T.TubeGeometry(curve, n, r, 5, closed), m)
}
export function lathe(p, m, profile, n = 24) {
  return mesh(
    p,
    new T.LatheGeometry(
      profile.map(a => new T.Vector2(...a)),
      n
    ),
    m
  )
}
export function badge(p, m, kind, x, y, z, size) {
  const pts = []
  if (kind === 'heart') {
    for (let i = 0; i < 32; i++) {
      const a = (i * TAU) / 32
      pts.push([sin(a) ** 3, (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a) + 2) / 16])
    }
  } else if (kind === 'moon') {
    for (let i = 0; i <= 23; i++) {
      let a = 0.97 + (4.34 * i) / 23
      pts.push([cos(a), sin(a)])
    }
    for (let i = 1; i < 20; i++) {
      let a = -PI / 2 - (i * PI) / 20
      pts.push([0.56 + 0.86 * cos(a), 0.823 * sin(a)])
    }
  } else if (kind === 'drop')
    pts.push([0, 1], [-0.52, -0.2], [-0.44, -0.64], [0, -0.87], [0.44, -0.64], [0.52, -0.2])
  else
    for (let i = 0; i < 10; i++)
      pts.push([sin((i * PI) / 5) * (i % 2 ? 0.53 : 1), cos((i * PI) / 5) * (i % 2 ? 0.53 : 1)])
  const g = geometry(
    'emblem' + kind,
    () =>
      new T.ExtrudeGeometry(new T.Shape(pts.map(a => new T.Vector2(...a))), {
        depth: 0.2,
        bevelSize: 0.09,
        bevelThickness: 0.11,
        bevelSegments: 2
      })
  )
  const o = mesh(p, g, m, x, y, z)
  o.scale.setScalar(size)
  if (kind === 'moon') o.rotation.z = 0.49
  return o
}
export function eyes(p, x, y, z, s) {
  for (let d of [-1, 1]) {
    ball(p, 0x452839, x + d * 0.145 * s, y, z, 0.04 * s, 0.055 * s, 0.038 * s)
    ball(p, 0xff9988, x + d * 0.235 * s, y - 0.078 * s, z - 0.022 * s, 0.067 * s, 0.035 * s, 0.022 * s)
  }
  wire(
    p,
    0x623b43,
    [
      [x - 0.05 * s, y - 0.032 * s, z],
      [x, y - 0.07 * s, z + 0.01],
      [x + 0.05 * s, y - 0.032 * s, z]
    ],
    0.014 * s,
    5
  )
}
// Object-space flecks stay attached to each piece of felt as the camera moves.
const weave = texture(192, (c, size) => {
  const tile = c.createImageData(size, size)
  let seed = 9311
  for (let i = 0; i < tile.data.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    tile.data[i] = tile.data[i + 1] = tile.data[i + 2] = Math.round(98 + (seed >>> 24) * 0.737)
    tile.data[i + 3] = 255
  }
  c.putImageData(tile, 0, 0)
})
weave.wrapS = weave.wrapT = T.RepeatWrapping
const cloth = new T.MeshLambertMaterial({ vertexColors: true })
// A single small, tiled fabric sample softens the close-up silhouettes.
cloth.onBeforeCompile = shader => {
  shader.uniforms.fibre = { value: weave }
  shader.vertexShader =
    'varying vec3 fabricAt;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfabricAt=position;')
  shader.fragmentShader = 'varying vec3 fabricAt; uniform sampler2D fibre;\n' + shader.fragmentShader
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <colorspace_fragment>',
    `#include <colorspace_fragment>
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 float felt=texture2D(fibre,vec2(fabricAt.x*.61+fabricAt.z*.32,fabricAt.y*.71-fabricAt.z*.22)).r;
  float wool=texture2D(fibre,vec2(fabricAt.z*.18+fabricAt.x*.14,fabricAt.y*.17+fabricAt.x*.04)).r;
  gl_FragColor.rgb+=(grain-.5)*.033+(felt-.556)*.119+(wool-.556)*.064;`
  )
}
export function bake(g, material = cloth) {
  g.updateWorldMatrix(true, true)
  const inv = g.matrixWorld.clone().invert(),
    pos = [],
    norm = [],
    col = [],
    indices = [],
    toRemove = []
  const v = new T.Vector3(),
    a = new T.Matrix4(),
    n = new T.Matrix3(),
    c = new T.Color()
  g.traverse(o => {
    if (!o.isMesh || o.userData.color == null) return
    const geom = o.geometry,
      attrs = geom.attributes,
      base = pos.length / 3
    a.multiplyMatrices(inv, o.matrixWorld)
    n.getNormalMatrix(a)
    c.set(o.userData.color)
    for (let i = 0; i < attrs.position.count; i++) {
      v.fromBufferAttribute(attrs.position, i).applyMatrix4(a)
      pos.push(v.x, v.y, v.z)
      v.fromBufferAttribute(attrs.normal, i).applyMatrix3(n).normalize()
      norm.push(v.x, v.y, v.z)
      const ao = 1 + min(v.y, 0) * 0.19
      col.push(c.r * ao, c.g * ao, c.b * ao)
    }
    const idx = geom.index
    for (let i = 0; i < (idx?.count ?? attrs.position.count); i++)
      indices.push(base + (idx ? idx.getX(i) : i))
    toRemove.push(o)
  })
  for (let o of toRemove) o.removeFromParent()
  if (!pos.length) return g
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  geo.setIndex(indices)
  const o = mesh(g, geo, material)
  o.castShadow = o.receiveShadow = true
  return g
}
export function dispose(g) {
  g.traverse(o => {
    if (o.geometry && !o.geometry.userData.cached && !o.isSprite) o.geometry.dispose()
    if (o.material?.userData.own) {
      o.material.map?.dispose()
      o.material.dispose()
    }
    if (o.isSprite && o.material?.map === shadeMap) o.material.dispose()
  })
  g.removeFromParent()
}
const shadeMap = texture(64, (c, s) => {
  const t = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  t.addColorStop(0, '#fff')
  t.addColorStop(0.52, 'rgba(255,255,255,.62)')
  t.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = t
  c.fillRect(0, 0, s, s)
})
const shadeMat = new T.MeshBasicMaterial({
  map: shadeMap,
  color: 0x503124,
  transparent: true,
  opacity: 0.33,
  depthWrite: false
})
export function shade(p, w, d, x = 0, z = 0, y = 0.023) {
  const o = mesh(
    p,
    geometry('quad', () => new T.PlaneGeometry(1, 1)),
    shadeMat,
    x,
    y,
    z
  )
  o.rotation.x = -PI / 2
  o.scale.set(w, d, 1)
  o.renderOrder = 1
  return o
}
export function owned(mat) {
  mat.userData.own = true
  return mat
}
export function bloom(p, c, x, y, z, s, opacity = 0.65) {
  const m = new T.SpriteMaterial({
    map: shadeMap,
    color: c,
    depthWrite: false,
    transparent: true,
    opacity,
    blending: T.AdditiveBlending
  })
  const o = new T.Sprite(m)
  o.position.set(x, y, z)
  o.scale.setScalar(s)
  p.add(o)
  return o
}
