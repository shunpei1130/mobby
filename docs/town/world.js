import { visibleInTown, usable } from './steps.js'
import { plaza } from './edition.js'
import { frameInterval } from './runtime.js'
export { startLayout } from './layout.js'
import { T, group, PI, cos, sin, clamp, dispose, bake, ring } from './primitives.js'
import { mobby } from './mobby.js'
import { twoShot } from './framing.js'
import { focusPass } from './focus-pass.js'
import { makerHouse } from './maker-houses.js'
import { makerCounter, roomStand } from './maker-rooms.js'
import { studioArea } from './maker-model.js'
import { house } from './architecture.js'
import { prop } from './props.js'
import {
  houses,
  islandRadius,
  bridgeLift,
  routes,
  startPoint,
  studioDoors, roomCounters, roomStands, doorLike,
  clearStep,
  nearestFree,
  distance,
  pathfind,
  entrance
} from './map.js'
import { sky, terrain, sign } from './terrain.js'

const palettes = [
  ['#ffcfb3', '#fff3c2', 0xffeddf, 0xd5a49d, 0xffc4a1, 1.92, 1.67],
  ['#79c5f9', '#d6efff', 0xfff9f0, 0xe7c399, 0xffefce, 2.13, 1.76],
  ['#9d9bef', '#ffd5b2', 0xffdfec, 0xc5909d, 0xffbc76, 1.795, 1.879],
  ['#3a4c94', '#998adc', 0xbfcaff, 0xa098cd, 0xffdac2, 1.35, 1.225]
]
export function createWorld(canvas, actions = {}) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    powerPreference: 'high-performance',
    antialias: true,
    preserveDrawingBuffer: false
  })
  renderer.setClearColor(0x000000, 0)
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-12, 12, 12, -12, 0.1, 145)
  const sunlight = new T.DirectionalLight(0xffedc2, 1.72),
    hemi = new T.HemisphereLight(0xfffafe, 0xffd5bb, 1.79)
  const rim = new T.DirectionalLight(0xfff0db, 0.735)
  rim.position.set(2, 3, -4)
  scene.add(sunlight, hemi, rim)
  sunlight.position.set(-8, 14, 7)
  sunlight.castShadow = true
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  sunlight.shadow.mapSize.set(1536, 1536)
  Object.assign(sunlight.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 0.1, far: 46 })
  sunlight.shadow.camera.updateProjectionMatrix()
  sunlight.shadow.bias = -0.00025
  sunlight.shadow.normalBias = 0.025
  const clouds = sky(scene)
  clouds.traverse(o => (o.castShadow = false))
  const prefersStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let reduced = prefersStill,
    locked = false,
    illuminated = false
  const ghost = new T.MeshLambertMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.19,
    depthWrite: false
  })
  const masked = new Set()
  function occlude(obj, hidden) {
    if (masked.has(obj) === hidden) return
    if (hidden) masked.add(obj)
    else masked.delete(obj)
    obj.traverse(part => {
      if (!part.isMesh) return
      if (hidden) {
        if (part.material.vertexColors) {
          part.userData.solid = part.material
          part.material = ghost
        }
      } else if (part.userData.solid) {
        part.material = part.userData.solid
        delete part.userData.solid
      }
    })
  }
  const player = { ...startPoint('plaza'), a: 0 },
    target = new T.Vector3(),
    ray = new T.Raycaster()
  const plane = new T.Plane(new T.Vector3(0, 1, 0), 0)
  const aim = group(scene)
  ring(aim, 0xfffed3, 0, 0.051, 0, 0.34, 0.048, true)
  bake(aim)
  aim.visible = false
  let avatar,
    areaRoot,
    area = 'plaza',
    items = [],
    blocks = [],
    path = [],
    pending = null,
    zoneSkin = 0
  let skyColors = palettes[1],
    focusX = 0,
    lift = 0,
    editing = false,
    time = 0,
    last = 0,
    frame = 0,
    zoom = 0,
    want = 0,
    auto = true,
    width = 1,
    height = 1,
    ratio = 1,
    view = 0,
    pan = 0,
    focus = null,
    conversation = null
  let down = {},
    stick = null,
    pointers = new Map(),
    pinch,
    paused = false,
    walking = false,
    interaction,
    low = false,
    pose,
    pull = 0
  function clearShot() {
    conversation?.clear()
    conversation = null
    pan = 0
  }
  function converse(actor, cushion) {
    clearShot()
    conversation = twoShot(avatar.root, actor, items, player, cushion)
    return conversation
  }
  function dress(options = {}) {
    if (avatar) dispose(avatar.root)
    avatar = mobby(scene, options)
    avatar.root.traverse(o => (o.castShadow = false))
  }
  function lighting(period = 1) {
    illuminated = period >= 2
    skyColors = palettes[period]
    const [sky1, sky2, hc, gc, sc, h, s] = palettes[period]
    hemi.color.set(hc)
    hemi.groundColor.set(gc)
    hemi.intensity = h
    sunlight.color.set(sc)
    sunlight.intensity = s
    canvas.style.background = 'linear-gradient(' + sky1 + ', ' + sky2 + ')'
  }
  function setArea(id, layout, points = 0, season = 0, spawn = null, paving, home, progress) {
    cancel()
    clearShot()
    area = id
    const extent = area === 'plaza' ? islandRadius + 1 : 13
    Object.assign(sunlight.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent })
    sunlight.shadow.camera.updateProjectionMatrix()
    if (studioArea(area)) {
      lighting(1)
      canvas.style.background = area==='press'
        ? 'radial-gradient(ellipse at 49% 47%, #fff6eb 15%, #c9c1f8 62%, #9090df 100%)'
        : 'radial-gradient(ellipse at 49% 47%, #fff9df 15%, #ffd595 59%, #fa9981 100%)'
    }
    clouds.visible = !studioArea(area)
    focusX = 0
    for (const obj of masked) occlude(obj, false)
    if (areaRoot) dispose(areaRoot)
    areaRoot = group(scene)
    terrain(areaRoot, area, season, low, paving, palettes.indexOf(skyColors), home)
    items = []
    function put(o, create) {
      if (!visibleInTown(progress, o)) {
        // Leave room for later construction without building dozens of
        // invisible meshes or forcing a long detour around a little flower bed.
        const bed = prop(areaRoot, { ...o, id: 'flowers', variant: 0, scale: 1.18 }, season, home)
        items.push({ info: { ...o, id: 'flowers', type: 'scenery', r: 0.43, disabled: true }, obj: bed })
        return
      }
      const obj = create()
      obj.position.set(o.x, 0, o.z)
      obj.rotation.y = o.a || 0
      if (!usable(progress, o)) o = { ...o, disabled: true }
      if (!o.disabled) obj.userData.interact = o
      items.push({ info: o, obj })
    }
    if (area === 'plaza') for (let h of houses) put(h, () => house(areaRoot, h.id))
    if (area === 'plaza') for (const o of studioDoors) put(o, () => makerHouse(areaRoot, o.id))
    if (area === 'room' && progress?.studio) for (const o of roomStands) put(o, () => roomStand(areaRoot, o.id, progress))
    if (studioArea(area)) for (const o of roomCounters[area]) put(o, () => makerCounter(areaRoot, o.id))
    for (let o of layout.filter(b => b.area === area)) put(o, () => prop(areaRoot, o, season, home))
    for (let s of routes(area, points)) {
      if (!visibleInTown(progress, s)) continue
      if (area === 'room' && s.id === 'plaza') {
        s.id = layout.find(o => o.id === 'home')?.area || 'plaza'
        s.name = '外'
        s.frontDoor = true
      }
      put(s, () => sign(areaRoot, s, area))
    }
    blocks = items.map(o => o.info).filter(o => o.r > 0)
    const start = spawn || startPoint(area)
    Object.assign(player, nearestFree(area, blocks, start) || start, { a: spawn?.a ?? 0 })
    target.set(player.x, 1.1, player.z)
    if (!spawn) {
      zoom = want = area === 'plaza' || studioArea(area) ? 0 : 0.32
      auto = true
    }
    renderer.shadowMap.needsUpdate = true
  }
  function resize() {
    // During iOS transitions a WebView can briefly have no drawable area.
    if (!canvas.clientWidth || !canvas.clientHeight) return
    width = canvas.clientWidth
    height = canvas.clientHeight
    ratio = width / height
    renderer.setPixelRatio(
      Math.min(
        window.devicePixelRatio || 1,
        low ? 1 : 1.8,
        Math.sqrt((low ? 700000 : 2400000) / (width * height))
      )
    )
    renderer.setSize(width, height, false)
  }
  function camera(dt) {
    // Frame the character above the controls, including short landscape screens.
    zoom += clamp(want - zoom, -dt * 1.085, dt * 1.085)
    const f = clamp(zoom),
      k = f * f * (3 - 2 * f)
    const square = area === 'plaza'
    const overview = editing
      ? square ? Math.max(35.5, 31.2 / ratio) : Math.max(25.4, 21.34 / ratio)
      : square ? Math.max(26.5, 22.82 / ratio) + (height < 420 && ratio > 1 ? .9 : 0)
      : studioArea(area) ? Math.max(12.4, 10.31 / ratio, height < 520 ? 15 : 0)
      : Math.max(
          19.18,
          16.92 / ratio,
          ratio < 1 && height < 680 ? (16 * height) / Math.max(215, height - 245) : 0
        ) + (height < 550 && ratio > 1 ? 2.9 : 0)
    const close = Math.max(5.53, 4.616 / ratio)
    view = overview + (close - overview) * k
    let pitch = (((editing ? 55 : studioArea(area) ? 36 + k*11 : 47) - 23 * k) * PI) / 180
    const front = clamp(k * 1.35)
    // In a wide window, make room for the front yard above the bottom controls.
    const wideFrame = square && !editing ? clamp((ratio - .72) * 3.4) * (1 - front) : 0
    pitch -= wideFrame * .092
    target.x += (player.x - target.x) * (1 - Math.exp(-dt * 8))
    target.z += (player.z - target.z) * (1 - Math.exp(-dt * 8))
    let x = (target.x + focusX) * front,
      z = target.z * front - 0.61 + wideFrame * (height < 550 ? 3.33 : 2.35)
    let y = 1.21 + view * ((ratio > 0.95 ? -0.006 : 0.02) - 0.006 * front)
    // When the player walks beyond the opening view, the camera still
    // follows at overview scale (including with reduced motion enabled).
    if (square && !editing) {
      const safeX = Math.max(0, overview * ratio * .5 - 2.05)
      const safeZ = Math.max(0, overview * (.5 - Math.min(.29, 120 / height)) / sin(pitch) - 2.25)
      x += (1 - front) * (target.x - clamp(target.x, -safeX, safeX))
      z += (1 - front) * (target.z - clamp(target.z, -safeZ, Math.max(5.3, safeZ)))
    }
    if (editing) y += (1 - front) * (-0.78 - y)
    else if (area === 'plaza' && (!locked || conversation) && k < 1) {
      const margin = height <= 720 && ratio >= 0.6 ? 102 : height < 740 ? 177 : 0
      const startZ = startPoint(area).z
      const free = height * (0.5 - ((startZ + 0.61) * sin(pitch) + y * cos(pitch)) / overview)
      y -= ((1 - front) * Math.max(0, margin - free) * view) / (height * cos(pitch))
      if (ratio < 1 && width <= 1000) {
        const feet = height * (0.5 + ((startZ - z) * sin(pitch) + y * cos(pitch)) / view)
        const controls = height < 711 ? 193 : 223
        y -= ((1 - front) * Math.max(0, feet - height + controls) * view) / (height * cos(pitch))
      }
    }
    if (conversation) {
      ;[view, pitch, pan, x, y, z] = conversation.compose(dt, reduced, width, height, view, pitch, x, y, z)
      if (conversation.done) clearShot()
    }
    cam.left = (-view * ratio) / 2
    cam.right = -cam.left
    cam.top = view / 2
    cam.bottom = -view / 2
    cam.position.set(x + sin(pan) * 49 * cos(pitch), y + 49 * sin(pitch), z + cos(pan) * 49 * cos(pitch))
    cam.lookAt(x, y, z)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
  function groundAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect(),
      x = (clientX - rect.left) / rect.width,
      y = (clientY - rect.top) / rect.height
    ray.setFromCamera({ x: x * 2 - 1, y: 1 - y * 2 }, cam)
    return ray.ray.intersectPlane(plane, new T.Vector3())
  }
  function project(at, y = 0) {
    const p = new T.Vector3(at.x, y, at.z).project(cam)
    return { x: ((1 + p.x) * width) / 2, y: ((1 - p.y) * height) / 2 }
  }
  function goTo(to) {
    const isItem = !!to.type
    const pos = doorLike(to) ? entrance(to) : to
    const radius = pos !== to ? 0.52 : isItem ? (to.r || 0) + 1.15 : 0.36
    const route = pathfind(area, blocks, player, pos, radius)
    if (!route) {
      actions.message?.('そこには近づけないみたい')
      return false
    }
    path = route
    pending = isItem ? to : null
    if (!isItem) {
      aim.position.set(pos.x, bridgeLift(area, pos.x, pos.z), pos.z)
      aim.visible = true
    }
    return true
  }
  function pick(evt) {
    const v = groundAt(evt.clientX, evt.clientY)
    if (!v) return
    if (actions.placement?.(v) || (locked && !actions.selectable?.())) return
    if (!locked && actions.pickHighlight?.(evt)) return
    const hits = ray.intersectObjects([avatar.root, areaRoot], true)
    for (const hit of hits) {
      let o = hit.object
      if (!o.visible || o.material?.transparent) continue
      while (o && o !== scene) {
        if (o === avatar.root && !locked) {
          actions.touch?.()
          return
        }
        if (o.userData.interact) {
          const item = o.userData.interact
          if (locked && item.type !== 'furniture' && item.type !== plaza.type) break
          if (actions.select?.(item)) return
          goTo(item)
          return
        }
        o = o.parent
      }
    }
    if (!locked) goTo(v)
  }
  function cancel() {
    walking = false
    path = []
    pending = null
    down = {}
    stick = null
    pointers.clear()
    pinch = null
    aim.visible = false
    actions.stick?.(null)
  }
  function scaleZoom(next) {
    if (conversation && !conversation.returning) return
    want = clamp(next)
    auto = false
    if (reduced) zoom = want
  }
  function key(e) {
    if (paused || locked || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return
    if (e.type === 'keydown' && (e.ctrlKey || e.metaKey || e.altKey || e.isComposing)) return
    const code = e.code
    if (
      code === 'Enter' &&
      interaction &&
      e.type === 'keydown' &&
      !e.repeat &&
      e.target.tagName !== 'BUTTON' &&
      e.target.tagName !== 'A'
    ) {
      actions.interact?.(interaction)
      e.preventDefault()
      return
    }
    if (
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(code)
    ) {
      e.preventDefault()
      down[code] = e.type === 'keydown'
    }
  }
  const pinchDist = () => {
    const [a, b] = [...pointers.values()]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  canvas.addEventListener('pointerdown', e => {
    if (paused) return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, { ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY })
    if (pointers.size === 2) {
      pinch = { d: pinchDist(), zoom: want }
      stick = null
      actions.stick?.(null)
    }
  })
  canvas.addEventListener('pointermove', e => {
    const p = pointers.get(e.pointerId)
    if (!p) return
    p.x = e.clientX
    p.y = e.clientY
    if (pinch) {
      if (pointers.size === 2) scaleZoom(pinch.zoom + (pinchDist() - pinch.d) / 225)
      return
    }
    const x = p.x - p.ox,
      z = p.y - p.oy,
      l = Math.hypot(x, z)
    if (l > 7 || p.drag) {
      p.drag = true
      if (locked) {
        actions.drag?.(groundAt(p.x, p.y), p)
        return
      }
      stick = { x: x / Math.max(l, 36), z: z / Math.max(l, 36) }
      actions.stick?.({ ...p, dx: stick.x, dz: stick.z })
    }
  })
  function end(e) {
    let p = pointers.get(e.pointerId)
    pointers.delete(e.pointerId)
    stick = null
    actions.stick?.(null)
    if (p && !p.drag && !pinch && e.type === 'pointerup' && !paused) pick(e)
    if (!pointers.size) pinch = null
  }
  for (let type of ['pointercancel', 'pointerup', 'lostpointercapture']) canvas.addEventListener(type, end)
  canvas.addEventListener(
    'wheel',
    e => {
      e.preventDefault()
      scaleZoom(want - e.deltaY * 0.001)
    },
    { passive: false }
  )
  canvas.addEventListener('contextmenu', e => e.preventDefault())
  addEventListener('keydown', key)
  addEventListener('keyup', key)
  addEventListener('resize', resize)
  addEventListener('blur', cancel)
  function move(dt) {
    let x =
      stick?.x ||
      Number(down.ArrowRight || down.KeyD || false) - Number(down.ArrowLeft || down.KeyA || false)
    let z =
      stick?.z || Number(down.ArrowDown || down.KeyS || false) - Number(down.ArrowUp || down.KeyW || false)
    const pace = dt * 4.676 * (stick ? Math.min(1, Math.hypot(x, z)) : 1)
    let step = pace
    if (x || z) {
      pending = null
      path = []
      aim.visible = false
    } else if (path.length) {
      const next = path[0]
      x = next.x - player.x
      z = next.z - player.z
      const len = Math.hypot(x, z)
      step = Math.min(step, len)
      if (len <= pace + 0.0001) path.shift()
    } else {
      aim.visible = false
      if (pending) {
        const item = pending
        pending = null
        walking = false
        if (!item.disabled) actions.interact?.(item)
        return
      }
    }
    walking = !!(x || z)
    if (walking) {
      focusX = 0
      if (auto && !reduced) {
        // Stop where tracking has fully settled but both paths remain visible.
        // Pinching, portraits and dialogue still have their own full range.
        want = 0.68
        auto = false
      }
      const len = Math.hypot(x, z)
      const dx = (x / len) * step,
        dz = (z / len) * step
      const canMove = (x, z) => clearStep(area, blocks, player, { x, z })
      if (canMove(player.x + dx, player.z + dz)) {
        player.x += dx
        player.z += dz
      } else if (canMove(player.x + dx, player.z)) player.x += dx
      else if (canMove(player.x, player.z + dz)) player.z += dz
      else {
        path = []
        pending = null
      }
      const delta = Math.atan2(dx, dz) - player.a
      player.a += Math.atan2(sin(delta), cos(delta)) * (1 - Math.exp(-dt * 19))
    }
  }
  function draw(ts) {
    frame = requestAnimationFrame(draw)
    if (document.hidden || (last && ts - last < frameInterval(paused, low))) return
    const dt = Math.min((ts - last) / 1000, 0.083)
    last = ts
    time += dt
    if (!paused && !locked) move(dt)
    avatar.root.position.set(player.x, lift + bridgeLift(area, player.x, player.z), player.z)
    avatar.root.rotation.y = player.a
    avatar.animate(time, dt, walking && !paused, pose, pull)
    if (!reduced) {
      clouds.rotation.y = time * 0.006
      areaRoot.userData.ambient?.(time)
    }
    for (let { obj, info } of items) {
      obj.userData.tick?.(time, dt, illuminated, reduced)
      const dz = info.z - player.z,
        dx = info.x - player.x
      const hide =
        zoom > 0.44 &&
        dz > 0.7 &&
        dz < 7.7 &&
        Math.abs(dx) < info.r + 0.38 &&
        (doorLike(info) || info.id === 'tree')
      occlude(obj, hide && !editing)
    }
    camera(dt)
    let best = Infinity,
      near
    for (let { info } of items) {
      const d = distance(info, player) - (info.r || 0)
      if (
        d < best &&
        d < 1.28 &&
        info.id !== 'tree' &&
        info.id !== 'flowers' &&
        info.id !== 'hedge' &&
        !info.disabled
      ) {
        best = d
        near = info
      }
    }
    interaction = near
    actions.frame?.(near, time, dt)
    render()
  }
  function render() {
    if (!low && conversation && conversation.progress > 0.18) {
      focus ??= focusPass(renderer)
      focus.draw(scene, cam, conversation, width, height, time)
    } else renderer.render(scene, cam)
  }
  resize()
  dress()
  lighting()
  return {
    renderer,
    render,
    scene,
    cam,
    player,
    setArea,
    converse,
    get inConversation() {
      return !!conversation
    },
    dress,
    lighting,
    project,
    goTo,
    cancel,
    scaleZoom,
    groundAt,
    resize,
    get root() {
      return areaRoot
    },
    get zoom() {
      return zoom
    },
    get items() {
      return items
    },
    get area() {
      return area
    },
    get blocks() {
      return blocks
    },
    start() {
      frame = requestAnimationFrame(draw)
    },
    stop() {
      cancelAnimationFrame(frame)
      focus?.dispose()
      focus = null
    },
    editCamera(v) {
      editing = v
      if (v) {
        zoom = want = 0
        auto = false
      } else {
        auto = true
      }
    },
    get skyColors() {
      return skyColors
    },
    centerOn(x) {
      focusX = x
    },
    lift(y) {
      lift = y
    },
    get walking() {
      return walking
    },
    get pending() {
      return pending
    },
    get reduced() {
      return reduced
    },
    still(v) {
      reduced = v || prefersStill
    },
    lock(v) {
      if (v && conversation?.returning) clearShot()
      locked = v
      cancel()
    },
    pause(v) {
      paused = v
      cancel()
    },
    pose(v) {
      pose = v
    },
    pull(v) {
      pull = v
    },
    focus() {
      player.a = 0
      scaleZoom(1)
    },
    outsideHome(door) {
      Object.assign(player, entrance(door), { a: door.a })
      // Start outside with both the front door and our feet above the controls.
      // Also works for homes moved to the edge of the map.
      target.set(player.x, 1.1, player.z)
      zoom = want = 0.67
      auto = true
    },
    overview() {
      focusX = 0
      want = 0
      auto = true
      if (reduced) zoom = 0
    },
    quality(v) {
      low = v
      renderer.shadowMap.enabled = !low
      renderer.shadowMap.needsUpdate = true
      resize()
    }
  }
}
