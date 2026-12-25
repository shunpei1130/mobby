import { ready, unlocked, usable } from './steps.js'
import { plaza, storageText } from './edition.js'
import { createWorldWhenReady, onFailure, bindRuntime } from './runtime.js'
import { $, controls, icon, html, button, info } from './ui.js'
import { site } from './site.js'
import { session } from './session.js'
import { calendar, buildingSlots } from './model.js'
import { studioArea } from './maker-model.js'
import { places, required, buildingNames, studioDoors, roomCounters } from './map.js'
import { title } from './goods.js'

import { sound } from './sound.js'
import { welcome } from './welcome.js'

const ctx = controls(),
  h = ctx.handlers
ctx.sound = sound()
site(ctx)
const canvas = $('#world'),
  stick = $('#stick'),
  pins = $('#pins'),
  dock = $('#dock'),
  target = $('#target'),
  homebar = $('#homebar'),
  hint = $('#hint'),
  logo = $('#logo'),
  locationTag = $('#location')
const status = $('#save-status'),
  overview = $('#overview')
const gameModules = Promise.all([import('./world.js'), import('./life.js'), import('./play.js')])
let skyTick,
  pinList = [],
  lastNear,
  viewState,
  lastStep = 0,
  refreshPending = false
const testing = location.hostname === '127.0.0.1' && new URLSearchParams(location.search).get('qa') === '1'

function description(o) {
  if (o.type === 'studio') return o.name + 'へ'
  if (o.type === 'stand' || o.type === 'counter') return o.name + 'を開く'
  if (o.type === plaza.type) return plaza.label(o)
  if (o.type === 'resident') return o.name + 'と話す'
  if (o.type === 'exit') return o.name + 'へ'
  if (o.type === 'drop') return o.name + 'を拾う'
  if (o.type === 'bug') return '虫とり'
  if (o.id === 'fountain') return '季節のお祭り'
  if (o.id === 'home') return '家に入る'
  return o.name || title(o.id)
}
function refresh() {
  const s = ctx.state,
    t = ctx.time
  $('#coins').textContent = s.coins.toLocaleString('ja-JP')
  $('#date').textContent =
    t.month + '月' + t.date + '日 ' + String(t.h).padStart(2, '0') + ':' + String(t.minute).padStart(2, '0')
  $('#weather').innerHTML = icon(['sun', 'cloud', 'love', 'snow'][t.weather])
  $('#menu').classList.toggle(
    'dot',
    s.letters.some(a => !a.read) || buildingSlots(s) > 0 || s.arrivals.length > 0
  )
  document.body.classList.toggle('first-steps', !ready(s, 13))
  ctx.updateOffer()
  lastNear = null
  viewState = ''
}
function resetPins() {
  const w = ctx.world
  pins.replaceChildren()
  pinList = []
  for (const { info: o } of w.items) {
    if (o.disabled) continue
    const maker = ['studio', 'stand', 'counter'].includes(o.type)
    const store = buildingNames[o.id] || (maker && o.name)
    if (!store && o.type !== 'exit' && o.type !== 'resident' && o.type !== 'fish' && o.type !== 'trail')
      continue
    const pin = document.createElement('div')
    const y = o.type === 'counter' ? 4.245 : o.type === 'stand' ? 2.36 : store
      ? ['sns', 'stall'].includes(o.id)
        ? 2.77
        : 4.073
      : o.type === 'resident'
        ? 2.37
        : o.type === 'fish'
          ? 0.777
          : o.type === 'trail'
            ? 2.571
            : 1.725
    const label = o.id === 'home' ? ctx.state.home.name : store || o.name
    const cmd = 'target:' + pinList.length
    pin.innerHTML = button(
      cmd,
      html(o.type === 'fish' ? '釣り' : label),
      o.id === 'home' ? 'pin doorstep' : maker ? 'pin maker-pin' : 'pin'
    )
    pinList.push({ o, pin, y })
    pins.append(pin)
  }
}
function frame(near, time, dt) {
  const { world: w, state: s } = ctx
  if (!ctx.ready) return
  const wide = w.zoom < 0.3
  const area = w.area
  if (!ctx.edit && !ctx.dialog.open && !w.inConversation) {
    if (ctx.afterChat || ctx.levelPending) {
      ctx.afterChat = false
      ctx.checkLevel()
      return
    }
    ctx.near = near
    const moving = w.walking || !!w.pending
    const offer = ctx.offer
    const str = [wide, area, moving, offer?.cmd].join(':')
    if (viewState !== str || lastNear !== near) {
      logo.classList.toggle('gone', !wide || area !== 'plaza')
      overview.hidden = wide
      locationTag.hidden = area === 'plaza'
      locationTag.textContent = area === 'room' ? s.home.name : places[area]
      const follow =
        offer &&
        area !== 'room' && !studioArea(area) &&
        ((wide && area === 'plaza') ||
          (offer.intro &&
            (!near ||
              near.type === 'drop' ||
              near.type === 'studio' ||
              near.id === 'cushion' ||
              near.id === 'home' ||
              (near.type === 'resident' && s.activity.cushion) ||
              (near.type === 'furniture' && !buildingNames[near.id]))))
      homebar.hidden = area !== 'room' || moving || !!(near && !near.frontDoor)
      target.hidden = studioArea(area) || moving || !near || !!follow || !homebar.hidden
      if (!target.hidden) target.querySelector('button').textContent = description(near)
      hint.hidden =
        studioArea(area) || moving || !offer || !target.hidden || area === 'room' || (area !== 'plaza' && !offer.intro)
      viewState = str
      lastNear = near
    }
    ctx.highlight(hint.hidden)
    const focus = w.project(w.player, 1.08)
    const faceWidth = Math.abs(w.project({ x: w.player.x + 1, z: w.player.z }).x - focus.x)
    const visible = []
    for (const { o, pin, y } of pinList) {
      const home = o.id === 'home'
      const at = w.project(o, home && wide ? 0 : y)
      let tight = false
      if (home && wide) {
        at.y += 19
        // Keep the whole nameplate above any bottom bar and the safe area.
        const floor = Math.min(
          hint.hidden || innerWidth > innerHeight ? Infinity : hint.offsetTop,
          dock ? dock.offsetTop - (Math.abs(at.x - innerWidth / 2) < 136 ? 22 : 4) : Infinity,
          innerHeight - (innerWidth > innerHeight ? 88 : 110)
        )
        if (at.y + 18 > floor) {
          const half = pin.firstElementChild.offsetWidth / 2 || Math.min(77, innerWidth * 0.145)
          const side = at.x >= innerWidth * 0.5 ? 1 : -1
          at.x = Math.max(
            half + 7,
            Math.min(innerWidth - half - 7, at.x + side * (half + faceWidth * 1.66))
          )
          at.y = Math.min(floor - 20, at.y - 20)
          tight = true
        }
      }
      const closeToFace =
        Math.abs(at.x - focus.x) < faceWidth * 1.03 + 31 && Math.abs(at.y - focus.y) < faceWidth * 1.39 + 12
      const hide =
        (area === 'plaza' && wide && o.id !== 'home') ||
        (studioArea(area) && o.type === 'exit') ||
        (o === near && !target.hidden) ||
        (o.frontDoor && !homebar.hidden) ||
        visible.length >= (innerWidth < 650 ? 2 : 4) ||
        (!home && !hint.hidden && at.y > innerHeight - 203 && innerHeight > 550 && innerWidth <= 1000) ||
        at.x < (tight ? 28 : 49) ||
        at.x > innerWidth - (tight ? 28 : 49) ||
        at.y < 78 ||
        at.y > innerHeight - (home && wide && innerWidth > innerHeight ? 90 : 109) ||
        closeToFace ||
        (at.x < 160 && at.y < 146) ||
        (at.y < 137 && area !== 'plaza' && Math.abs(at.x - innerWidth / 2) < 124) ||
        visible.some(
          p =>
            Math.abs(at.x - p.x) < Math.min(132, 44 + ((o.name || '').length + p.n) * 5.5) &&
            Math.abs(at.y - p.y) < 32
        ) ||
        (o.type === 'resident' && w.zoom < 0.6 && o.id !== ctx.focusNPC) ||
        (o.type === 'exit' && area === 'plaza' && w.zoom < 0.4)
      if (hide !== pin.hidden) pin.hidden = hide
      if (!hide) visible.push({ ...at, n: (o.name || '').length })
      if (!hide)
        pin.style.transform = 'translate3d(' + Math.round(at.x) + 'px,' + Math.round(at.y) + 'px,0)'
    }
  }
  if (w.inConversation) ctx.afterChat = true
  if (ctx.framing !== w.inConversation) {
    ctx.framing = w.inConversation
    document.body.classList.toggle('framing', ctx.framing)
  }
  skyTick?.(time, dt)
  ctx.edit?.frame?.(time, dt)
  ctx.sound.frame(w, time, ctx.time.period)
  if (time > lastStep + 3) {
    lastStep = time
    if (!ctx.edit && !ctx.dialog.open) ctx.life.addDrops(ctx)
  }
}
function updateClock() {
  if (!ctx.ready) return
  const old = ctx.time,
    t = calendar()
  if (old.day !== t.day || old.period !== t.period || old.weather !== t.weather || old.season !== t.season)
    refreshPending = true
  ctx.time = t
  if (refreshPending && !ctx.edit && !ctx.dialog.open && !ctx.world.walking && !ctx.world.pending) {
    refreshPending = false
    ctx.sync().then(() => {
      ctx.rebuild()
      refresh()
    })
  } else if (t.minute !== old.minute) refresh()
}
function rebuild(area, focusNPC = null) {
  const { world: w, state: s, time: t } = ctx,
    spawn = area ? null : { ...w.player }
  if (!area) area = w.area
  ctx.focusNPC = focusNPC
  const shop = studioArea(area)
  document.body.classList.toggle('inside-maker', shop)
  let bar = $('#maker-bar')
  if (!bar) {
    bar = document.createElement('nav')
    bar.id = 'maker-bar'
    bar.setAttribute('aria-label', 'お店の中')
    homebar.after(bar)
  }
  bar.hidden = !shop
  const tools = { draw: 'craft', shelf: 'shop', editBook: 'book', read: 'bag' }
  bar.innerHTML = !shop ? '' : roomCounters[area].map((o,i) => button('counter:' + o.id,
    o.name, i ? 'action' : 'action primary', tools[o.id])).join('') +
    button('makerExit', '外へ', 'action')
  w.lighting(area === 'stroll' ? 3 : t.period)
  w.setArea(area, s.layout, s.points, t.season, spawn, s.paving[area], s.home, s)
  skyTick = ctx.life.populate(ctx)
  resetPins()
  refresh()
}
function go(area, focus = null) {
  if (!places[area] || !unlocked(ctx.state, area) || ctx.state.points < (required[area] || 0)) return
  ctx.leave()
  ctx.close()
  rebuild(area, focus)
  if (focus) {
    const o = ctx.world.items.find(x => x.info.type === 'resident' && x.info.id === focus)
    if (o) ctx.world.goTo(o.info)
  }
}
function interact(o) {
  if (!ctx.ready || !o || o.disabled || !usable(ctx.state, o) || ctx.edit || ctx.dialog.open) return
  ctx.world.cancel()
  if (o.type === 'studio') ctx.route('makerDoor:' + o.id)
  else if (o.type === 'counter') ctx.route('counter:' + o.id)
  else if (o.type === 'stand') ctx.route(o.id === 'display' ? 'displayWorks' : 'realBox')
  else if (o.type === 'exit' && studioArea(ctx.world.area)) ctx.route('makerExit')
  else if (o.type === plaza.type) ctx.route(plaza.command(o))
  else if (o.frontDoor) ctx.route('leaveHome')
  else if (o.type === 'exit') go(o.id)
  else if (o.type === 'resident') ctx.route('talk:' + o.id)
  else if (o.type === 'furniture') ctx.route('useItem:' + o.uid)
  else ctx.encounter(o)
}
function pointer(p) {
  stick.hidden = !p
  if (p) {
    stick.style.transform = 'translate(' + p.ox + 'px,' + p.oy + 'px)'
    stick.firstElementChild.style.transform = 'translate(' + p.dx * 28 + 'px,' + p.dz * 28 + 'px)'
  }
}
function fail(err) {
  console.error('街を開けませんでした', err)
  ctx.ready = false
  ctx.world?.stop()
  ctx.close()
  ctx.leave()
  pointer(null)
  document.body.classList.remove('loading')
  document.body.classList.add('failed')
  $('#cover').hidden = false
  $('#notice').hidden = true
  $('#fallback').hidden = false
  if (err.storage) $('#fallback p').textContent = err.message
}
async function start() {
  ctx.time = calendar()
  const [[{ createWorld }, life, { play }]] = await Promise.all([gameModules, session(ctx)])
  const s = ctx.state
  const w = await createWorldWhenReady(createWorld, canvas, {
    frame,
    interact,
    message: ctx.message,
    stick: pointer,
    touch: () => ctx.route('touch'),
    pickHighlight: event => ctx.pickHighlight?.(event),
    drag: v => ctx.edit?.drag?.(v),
    placement: v => ctx.edit?.place?.(v),
    selectable: () => Boolean(ctx.edit?.select),
    select: item => {
      if (ctx.edit?.select) {
        ctx.edit.select(item)
        return true
      }
      ctx.focusNPC = item.type === 'resident' ? item.id : null
      return false
    }
  })
  Object.assign(ctx, {
    world: w,
    life,
    refresh,
    rebuild,
    go,
    interact,
    dress: () => w.dress(life.lookFor(s))
  })
  play(ctx)
  welcome(ctx)
  Object.assign(h, {
    overview: () => w.overview(),
    makerExit: () => {
      const door = studioDoors.find(o => o.id === w.area)
      if (!door) return
      go('plaza')
      w.outsideHome(door)
    },
    use: () => interact(ctx.near),
    target: i => {
      const chosen = pinList[i]?.o
      if (chosen) w.goTo(chosen)
    },
    go
  })
  w.quality(s.settings.low)
  w.still(s.settings.still)
  ctx.sound.enable(s.settings.sound)
  ctx.dress()
  rebuild('plaza')
  ctx.ready = true
  w.pose('wave')
  w.start()
  setTimeout(() => {
    if (!ctx.edit) w.pose(null)
  }, 1980)
  requestAnimationFrame(() => {
    if (!ctx.ready) return
    document.body.classList.remove('loading')
    $('#notice').hidden = true
    $('#cover').hidden = true
    ctx.onFirstFrame?.()
    ctx.receivePendant?.()
    if (testing) {
      window.demo = w
      window.townTest = ctx
    }
    if (s.arrivals.length && !ctx.dialog.open) ctx.route('arrived')
    else if (ctx.initialSave) {
      const receipt = document.createElement('span')
      receipt.className = 'first-save'
      receipt.setAttribute('role', 'status')
      receipt.textContent = storageText.where + 'に保存しました'
      $('.wallet').append(receipt)
      const done = () => receipt.remove()
      addEventListener('pointerdown', done, { once: true, passive: true })
      addEventListener('keydown', done, { once: true })
      setTimeout(() => receipt.remove(), 2300)
    }
  })
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault()
    onFailure(ctx, new Error('3D描画が中断されました'), fail)
  })
  bindRuntime(ctx, updateClock)
  setInterval(() => {
    if (!document.hidden) updateClock()
  }, 10000)
}
start().catch(error => onFailure(ctx, error, fail))
