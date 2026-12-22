// Only the two display roots move while we talk. Walking, collisions, and the save
// keep their original coordinates. Their normal ticks restore both roots each frame.
const mix = (a, b, k) => a + (b - a) * k
const limit = (n, min, max) => Math.max(min, Math.min(max, n))
function turn(root, angle, k) {
  const d = angle - root.rotation.y
  root.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * k
}

export function twoShot(hero, actor, items, player, cushion) {
  const friend = actor.obj,
    pos = cushion || actor.info
  const dx = pos.x - player.x,
    dz = pos.z - player.z
  const side = dx < 0 ? -1 : 1
  const yaw = limit(Math.atan2(-dz * side, dx * side), -0.68, 0.68)
  const rightX = Math.cos(yaw),
    rightZ = -Math.sin(yaw)
  const gap = 2.05
  // Let a resting friend stay on their cushion. Otherwise share the small step apart.
  const share = pos.napping || cushion ? 0 : 0.5
  const shiftX = side * gap * rightX - dx,
    shiftZ = side * gap * rightZ - dz
  const bx = pos.x + shiftX * share,
    bz = pos.z + shiftZ * share
  const ax = player.x - shiftX * (1 - share),
    az = player.z - shiftZ * (1 - share)
  const cx = (ax + bx) / 2,
    cz = (az + bz) / 2
  const hidden = []
  const subjects = [hero, friend]
  for (const { info, obj } of items) {
    if (obj === friend || !obj.visible) continue
    if (
      info.id === 'cushion' &&
      (pos.napping || cushion) &&
      Math.hypot(info.x - pos.x, info.z - pos.z) < 0.15
    ) {
      subjects.push(obj)
      continue
    }
    const x = info.x - cx,
      z = info.z - cz
    const along = x * rightX + z * rightZ,
      depth = -x * rightZ + z * rightX
    const size = info.r || 0.4
    if (Math.abs(along) < 2.24 + size && depth > -size * 0.68 - 0.12 && depth < 12 + size) hidden.push(obj)
  }
  let photo = null,
    progress = 0,
    returning = false
  let above = 148,
    below = 85,
    viewHeight = 0,
    focusHeight = 0
  const lens = {
    id: Symbol('shot'),
    hero,
    friend,
    subjects,
    get progress() {
      return progress
    },
    get done() {
      return returning && progress === 0
    },
    get returning() {
      return returning
    },
    reserve(a, b) {
      above = a
      below = b
    },
    crop(rect) {
      photo = rect
    },
    release() {
      returning = true
    },
    clear() {
      for (const o of hidden) o.visible = true
    },
    compose(dt, still, width, height, view, pitch, x, y, z) {
      progress = still ? (returning ? 0 : 1) : limit(progress + dt * (returning ? -1.95 : 1.52), 0, 1)
      const k = progress * progress * (3 - 2 * progress)
      const ease = still || !viewHeight ? 1 : 1 - Math.exp(-dt * 14)
      // Keep both faces, the tail, and the response buttons clear in landscape too.
      const floor = Math.max(64, height - above - below)
      const fit = photo
        ? Math.max((4.92 * height) / photo.width, (3.45 * height) / photo.height)
        : Math.max(4.55, (4.56 * height) / width, (2.65 * height) / floor)
      const pixels = height / fit
      const center = photo
        ? photo.y + photo.height * 0.5
        : limit(height * 0.557, above + 1.39 * pixels, height - below - 1.22 * pixels)
      viewHeight = mix(viewHeight, fit, ease)
      focusHeight = mix(focusHeight, 1.16 + ((center / height - 0.5) * fit) / Math.cos(0.253), ease)
      // Lens easing uses projected size so a start in the map view feels continuous.
      const scale = 1 / mix(1 / view, 1 / viewHeight, k)
      const travel = (k * scale) / viewHeight
      for (const o of hidden) o.visible = k < 0.33
      const h = hero.position,
        b = friend.position
      h.x = mix(h.x, ax, k)
      h.z = mix(h.z, az, k)
      b.x = mix(b.x, bx, k)
      b.z = mix(b.z, bz, k)
      if (cushion) b.y = mix(b.y, 0.376, k)
      turn(hero, yaw + side * (cushion ? 0.15 : 0.64), k)
      turn(friend, yaw - side * (cushion ? 0.08 : 0.63), k)
      return [
        scale,
        mix(pitch, 0.253, k),
        yaw * k,
        mix(x, cx, travel),
        mix(y, focusHeight, travel),
        mix(z, cz, travel)
      ]
    }
  }
  return lens
}
