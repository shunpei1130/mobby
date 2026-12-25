import { finishes, hex, homeOptions } from './finishes.js'
import { places, buildingNames } from './map.js'
import { T, dispose, group, cylinder, bake } from './primitives.js'
import { house } from './architecture.js'
import { prop } from './props.js'
import { terrain } from './terrain.js'
import {
  button,
  small,
  primary,
  html,
  actions,
  icon,
  row,
  deck,
  wrap,
  tiles,
  itemTile,
  blank,
  subtitle,
  thumb,
  preview
} from './ui.js'
import { kind } from './goods.js'

// Reuse the active WebGL renderer and real models. Render just when a selection
// changes. Neither the preview nor a cancelled change touches the saved room.
function drawSample(ctx, canvas, look, outer) {
  const { world: w, state: s, time: t } = ctx
  const scene = new T.Scene()
  const range = outer ? 2.55 : 6.3
  const ratio = canvas.width / canvas.height
  const cam = new T.OrthographicCamera(-range * ratio, range * ratio, range, -range, 0.01, 90)
  const sun = new T.DirectionalLight(0xfff1c6, 2.04)
  sun.position.set(-6, 10, 6)
  scene.add(sun, new T.HemisphereLight(0xfffdf7, 0xffddbf, 2.05))
  if (outer) {
    const ground = group(scene)
    cylinder(ground, 0x98ca72, 0, -0.13, 0, 2.32, 0.26, 2.21, 56)
    bake(ground)
    house(scene, 'home', look)
    cam.position.set(4.6, 6, 12)
    cam.lookAt(0, 1.67, 0)
  } else {
    const room = group(scene)
    terrain(room, 'room', t.season, true, s.paving.room, t.period, look)
    for (const item of s.layout.filter(o => o.area === 'room')) prop(room, item, t.season, look)
    cam.position.set(0, 13, 12)
    cam.lookAt(0, 1.2, 0)
  }
  const target = new T.WebGLRenderTarget(canvas.width, canvas.height)
  target.texture.colorSpace = T.SRGBColorSpace
  const previous = w.renderer.getRenderTarget()
  try {
    w.renderer.setRenderTarget(target)
    w.renderer.render(scene, cam)
    const c = canvas.getContext('2d')
    const image = c.createImageData(canvas.width, canvas.height)
    const pixels = new Uint8Array(image.data.length)
    w.renderer.readRenderTargetPixels(target, 0, 0, canvas.width, canvas.height, pixels)
    const stride = 4 * canvas.width
    for (let y = 0; y < canvas.height; y++)
      image.data.set(pixels.subarray(y * stride, (y + 1) * stride), (canvas.height - 1 - y) * stride)
    c.putImageData(image, 0, 0)
  } finally {
    w.renderer.setRenderTarget(previous)
    target.dispose()
    dispose(scene)
  }
}
export function housing(ctx) {
  const { world: w, state: s, handlers: h, show, body } = ctx
  const lot = () => s.layout.find(o => o.id === 'home')
  const back = () => (w.area === 'room' ? '' : 'myHome')
  let draft, field
  const pages = { roof: '屋根', wall: '壁紙とカーテン', floor: '床' }
  h.myHome = () => {
    const door = lot()
    show(
      s.home.name,
      preview(thumb('home')) +
        actions(
          primary('go:room', '家に帰る', 'home'),
          button('homeStyle', '表札と色を変える', 'action', 'craft')
        ) +
        deck(
          row('realBox', '現実世界へBOX', icon('stan'), 'お気に入りをカードにして残す'),
          row('displayWorks', 'かざり棚', icon('bag'), 'キーホルダーを飾る'),
          row('roomDecor', '部屋の模様替え', icon('bag'), '家具を飾る・移動する・しまう'),
          door
            ? row(
                'move:' + door.uid,
                '家の場所を変える',
                icon('map'),
                '今は「' + places[door.area] + '」にあるよ'
              )
            : row('bag:furniture', '家を置く', icon('bag'), '屋外で、もちものから取り出そう')
        ),
      'build'
    )
  }
  h.leaveHome = () => {
    const door = lot()
    ctx.go(door?.area || 'plaza')
    if (door) w.outsideHome(door)
  }
  h.roomDecor = () => {
    if (w.area !== 'room') ctx.go('room')
    const furniture = Object.keys(s.bag).filter(
      id => kind(id) === 'furniture' && !id.startsWith('plot') && id !== 'tree' && !buildingNames[id]
    )
    show(
      '部屋の模様替え',
      actions(
        primary('selectPiece', '家具を動かす', 'home'),
        button('layout:room', '家具の一覧', 'action', 'bag')
      ) +
        subtitle('もちものから飾る') +
        (furniture.length
          ? tiles(furniture.map(id => itemTile(id, 'place:' + id, '× ' + s.bag[id])))
          : blank('工房で作った家具や、お店で買ったものをここから飾れるよ。')) +
        actions(
          small('craft', '工房', 'craft'),
          small('shop', '買い物', 'shop'),
          small('homeStyle', '表札と色', 'home')
        ),
      ''
    )
  }
  h.homeStyle = () => {
    draft = homeOptions(s.home)
    field = 'roof'
    show(
      '表札と色を変える',
      '<label class="door-name">表札<input id="plate" type="text" enterkeyhint="done" autocomplete="off" maxlength="10" value="' +
        html(draft.name) +
        '" placeholder="自分の家"></label>' +
        '<div class="sample"><canvas width="640" height="350" aria-label="おうちの完成イメージ"></canvas></div>' +
        wrap(
          'finishes',
          Object.entries(pages).map(([key, title]) => button('finishTab:' + key, title, 'finish-tab'))
        ) +
        '<div class="samples"></div><p class="finish-name" aria-live="polite"></p>' +
        actions(button('close', 'やめる'), primary('keepHome', 'これに決める', 'check')),
      back(),
      () => {
        draft = null
      }
    )
    body.querySelector('#plate').addEventListener('keydown', e => {
      if (!e.isComposing && e.key === 'Enter') {
        e.preventDefault()
        e.currentTarget.blur()
      }
    })
    update()
  }
  const update = () => {
    if (!draft) return
    for (const b of body.querySelectorAll('.finish-tab'))
      b.setAttribute('aria-pressed', b.dataset.cmd.endsWith(':' + field))
    const index = draft[field]
    const options = finishes[field]
    body.querySelector('.samples').innerHTML = options
      .map(
        ([name, color], i) =>
          '<button type="button" style="--paint:' +
          hex(color) +
          '" aria-label="' +
          name +
          '" title="' +
          name +
          '" aria-pressed="' +
          (index === i) +
          '" data-cmd="finishColor:' +
          i +
          '">' +
          (index === i ? icon('check') : '') +
          '</button>'
      )
      .join('')
    body.querySelector('.finish-name').textContent = pages[field] + '　' + options[index][0]
    drawSample(ctx, body.querySelector('.sample canvas'), draft, field === 'roof')
  }
  h.finishTab = key => {
    if (!draft || !Object.hasOwn(pages, key)) return
    field = key
    update()
  }
  h.finishColor = value => {
    if (!draft || !finishes[field][value]) return
    draft[field] = Number(value)
    update()
    body.querySelector('[data-cmd="finishColor:' + value + '"]').focus({ preventScroll: true })
  }
  h.keepHome = () => {
    if (!draft) return
    s.home = homeOptions({ ...draft, name: body.querySelector('#plate').value })
    ctx.close()
    ctx.rebuild()
    ctx.save()
    ctx.sound.reward()
    ctx.message('おうちを模様替えしたよ')
  }
}
