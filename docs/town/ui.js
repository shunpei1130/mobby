import { guided, permits } from './steps.js'
import { icon } from './icons.js'
import { kind, title, furnitureStyle } from './goods.js'
import { profile } from './residents.js'
import { sprites } from './sprites.js'
export { icon }
export const $ = selector => document.querySelector(selector)
export const html = str =>
  String(str).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  )
export const art = (name, label = '') => icon(name) + html(label)
export const button = (cmd, label, cls = 'action', image = '', disabled = false) =>
  '<button type="button" data-cmd="' +
  html(cmd) +
  '" class="' +
  cls +
  '"' +
  (disabled ? ' disabled' : '') +
  '>' +
  (image ? icon(image) : '') +
  label +
  '</button>'
export const primary = (cmd, label, image, disabled) =>
  button(cmd, label, 'action primary', image, disabled)
export const small = (cmd, label, image, disabled) => button(cmd, label, 'small', image, disabled)
export const link = (href, label, external = false) =>
  '<a class="action primary" href="' +
  html(href) +
  '"' +
  (external ? ' target="_blank" rel="noopener noreferrer"' : '') +
  '>' +
  label +
  '</a>'
export const tile = (cmd, label, img, tag = '', cls = '') =>
  button(
    cmd,
    img + '<span>' + html(label) + '</span>' + (tag ? '<span class="count">' + html(tag) + '</span>' : ''),
    'tile ' + cls
  )
export const row = (cmd, name, image, note = '', extra = '') =>
  button(
    cmd,
    image +
      '<span class="main">' +
      html(name) +
      (note ? '<span class="note">' + html(note) + '</span>' : '') +
      '</span>' +
      extra +
      icon('next'),
    'choice'
  )
export const tabs = (cmd, list, active) =>
  '<div class="tabs">' +
  Object.entries(list)
    .map(([k, v]) => button(cmd + ':' + k, v, k === active ? 'active' : ''))
    .join('') +
  '</div>'
export const wrap = (cls, ...items) => '<div class="' + cls + '">' + items.flat().join('') + '</div>'
export const actions = (...items) => wrap('actions', ...items)
export const deck = (...items) => wrap('deck', ...items)
export const tiles = (items, compact = false) => wrap(compact ? 'tiles compact' : 'tiles', items)
export const blank = text => wrap('blank', html(text))
export const note = text => '<p class="note">' + html(text) + '</p>'
export const text = str => '<p>' + html(str) + '</p>'
export const subtitle = str => '<h3>' + html(str) + '</h3>'
export const stamp = (label, i) => '<b>' + (i ? icon(i) : '') + html(label) + '</b>'
export const info = (...items) => wrap('stats', ...items)
export const preview = image => wrap('preview', image)
export const portrait = id => {
  const p = profile(id)
  return p.img ? '<img class="portrait" alt="" loading="lazy" src="/' + html(p.img) + '">' : thumb(id)
}
export function thumb(id) {
  const at = sprites[id] ?? sprites[furnitureStyle(id)]
  if (at == null) return icon(kind(id))
  return (
    '<i aria-hidden="true" class="thumb" style="background-image:url(/town/goods-' +
    Math.floor(at / 100) +
    '.webp);--sx:' +
    ((at % 10) * 100) / 9 +
    '%;--sy:' +
    ((Math.floor(at / 10) % 10) * 100) / 9 +
    '%"></i>'
  )
}
export const itemTile = (id, cmd, tag) => tile(cmd, title(id), thumb(id), tag)
export const splitAt = (s, sep = ':') => {
  const i = s.indexOf(sep)
  return i === -1 ? [s, ''] : [s.slice(0, i), s.slice(i + sep.length)]
}

export function controls() {
  const dialog = $('#sheet'),
    body = $('#body'),
    toast = $('#toast'),
    mode = $('#mode')
  let back = '',
    toastTimer = 0,
    current = '',
    cleanup = null
  const handlers = Object.create(null)
  const ctx = {
    handlers,
    dialog,
    body,
    mode,
    world: null,
    ready: false,
    edit: null,
    near: null,
    focusNPC: null
  }
  for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon)
  function message(str, duration = 2950) {
    if (!str) return
    clearTimeout(toastTimer)
    ;(dialog.open ? dialog : document.body).append(toast)
    toast.hidden = false
    toast.textContent = str
    toastTimer = setTimeout(() => {
      toast.hidden = true
    }, duration)
  }
  function clearPage() {
    if (cleanup) {
      const fn = cleanup
      cleanup = null
      fn()
    }
    toast.hidden = true
  }
  function trimFuture(container) {
    if (!guided(ctx.state)) return
    for (const el of container.querySelectorAll('[data-cmd]'))
      if (!permits(ctx.state, el.dataset.cmd)) el.remove()
    for (const el of container.querySelectorAll('.actions:empty, .rooms:empty, .deck:empty')) el.remove()
  }
  function show(title, markup, parent = 'menu', onClose = null) {
    const scrollTop = body.scrollTop,
      same = current === title && dialog.open
    clearPage()
    cleanup = onClose
    current = title
    back = parent
    $('#heading').textContent = title
    dialog.querySelector('[data-cmd=back]').style.visibility = back ? 'visible' : 'hidden'
    body.innerHTML = markup
    trimFuture(body)
    if (!dialog.open) {
      ctx.world?.pause(true)
      dialog.showModal()
    }
    body.scrollTop = same ? scrollTop : 0
    if (!same) dialog.querySelector('[data-cmd=close]').focus({ preventScroll: true })
  }
  function close() {
    clearPage()
    if (dialog.open) dialog.close()
    back = ''
    current = ''
    ctx.world?.pause(false)
  }
  function leave() {
    if (!ctx.edit) return
    const old = ctx.edit
    ctx.edit = null
    if (old.cleanup) old.cleanup()
    mode.replaceChildren()
    mode.hidden = true
    document.body.classList.remove('inmode', old.name)
    if (ctx.world) {
      ctx.world.lock(false)
      ctx.world.cancel()
    }
  }
  function enter(name, markup, options = {}) {
    close()
    leave()
    ctx.edit = { name, ...options }
    mode.innerHTML = markup
    trimFuture(mode)
    mode.hidden = false
    document.body.classList.add('inmode', name)
    ctx.world?.lock(true)
    return ctx.edit
  }
  function fail(err) {
    console.error(err)
    message('うまくいきませんでした。もう一度お試しください。')
  }
  function route(cmd) {
    if (!cmd) return
    if (ctx.committing) return ctx.committing.then(() => route(cmd))
    const [key, args] = splitAt(cmd)
    if (!handlers[key]) return
    if (!permits(ctx.state, cmd)) {
      if (!ctx.edit && handlers.progress) handlers.progress()
      return
    }
    try {
      const result = handlers[key](args)
      result?.catch?.(fail)
      return result
    } catch (e) {
      fail(e)
    }
  }
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-cmd]')
    if (el && !el.disabled) {
      e.preventDefault()
      ctx.sound?.tap()
      route(el.dataset.cmd)
    }
  })
  dialog.addEventListener('cancel', e => {
    e.preventDefault()
    close()
  })
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
  })
  addEventListener('keydown', e => {
    if (dialog.open || e.repeat || !ctx.ready || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
    if (ctx.edit?.nudge && e.code.startsWith('Arrow')) {
      e.preventDefault()
      route(
        'nudge:' + { ArrowLeft: 'west', ArrowRight: 'east', ArrowUp: 'north', ArrowDown: 'south' }[e.code]
      )
      return
    }
    if (e.code === 'Escape') {
      if (ctx.edit) leave()
      else route('menu')
    }
    if (!ctx.edit && ['KeyB', 'KeyM', 'KeyC'].includes(e.code))
      route({ KeyB: 'bag', KeyM: 'map', KeyC: 'camera' }[e.code])
  })
  Object.assign(handlers, {
    back: () => (back ? route(back) : close()),
    close,
    cancelMode: leave,
    retry: () => location.reload()
  })
  return Object.assign(ctx, { message, show, route, close, enter, leave })
}
