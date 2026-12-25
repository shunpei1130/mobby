import { unlocked } from './steps.js'
import { plaza } from './edition.js'
import { group, ring, bake, dispose, PI, TAU, sin, cos } from './primitives.js'
import { prop, dyes } from './props.js'
import {
  fixtures,
  places,
  buildingNames,
  placementError,
  inBounds,
  islandRadius,
  onBridge,
  indoors,
  distance,
  required
} from './map.js'
import { kind, title, furnitureStyle, colors } from './goods.js'
import { placed, commitLayout, storeItem, buildingSlots, unlock, earn, note as remember } from './model.js'
import {
  $,
  button,
  primary,
  small,
  wrap,
  actions,
  deck,
  info,
  tiles,
  row,
  tabs,
  preview,
  thumb,
  itemTile,
  icon,
  stamp,
  note,
  subtitle,
  blank
} from './ui.js'
import { seeded } from './random.js'
const shopKeys = ['florist', 'tailor', 'decor']
const buildings = {
  home: 'go:room',
  library: 'library',
  app: 'app',
  mail: 'post',
  sns: 'sns',
  stall: 'shop:stall',
  florist: 'shop:florist',
  tailor: 'shop:tailor',
  decor: 'shop:decor',
  mailbox: 'mail',
  fountain: 'events'
}
const styles = ['元の地面', '若草', '石畳', 'さくら', '水色', '木目', '夜空', '砂色']
const round = n => Math.round(n * 4) / 4
const tintable = id =>
  !buildingNames[id] &&
  !['fence', 'path', 'tree', 'lamp', 'bench', 'fountain', 'plot'].includes(furnitureStyle(id))
export function builder(ctx) {
  const { state: s, world: w, handlers: h, show, route, changed, message } = ctx
  let area = w.area
  const from = key => s.layout.find(b => b.uid === key)
  const menu = key => wrap('bar', key)
  const bubble = label => wrap('bubble', label)
  const placedList = () => s.layout.filter(o => o.area === w.area)
  const furniture = () =>
    Object.keys(s.bag)
      .filter(id => kind(id) === 'furniture')
      .reverse()
  function choose(id, prev, guided = false) {
    if (w.area === 'atelier' || w.area === 'press') return message('飾りつけは自分の家や広場で楽しもう')
    const blocks = [...fixtures(w.area), ...placedList().filter(o => o.uid !== prev?.uid)]
    const draft = prev ? { ...prev } : placed(id, w.area, 0, 0)
    const error = () => placementError(w.area, blocks, draft, w.player, s.points)
    // Keep the napping guest in the foreground for the first photo. The player can still move it anywhere.
    if (!prev && id === 'cushion') {
      const towardCenter = w.player.x > 0 ? -1 : 1
      for (const side of [towardCenter, -towardCenter]) {
        draft.x = round(w.player.x + side * 1.78)
        draft.z = round(w.player.z + 1.42)
        if (!error()) break
      }
    }
    if (!prev && (id !== 'cushion' || error())) {
      outer: for (let i = 0; i < 25; i++)
        for (let j = 0; j < 16; j++) {
          draft.x = round(w.player.x + sin(((j + 4) * PI) / 8) * (1.88 + i * 0.42))
          draft.z = round(w.player.z - cos(((j + 4) * PI) / 8) * (1.88 + i * 0.42))
          if (!error()) break outer
        }
    }
    const existing = prev ? w.items.find(({ info }) => info.uid === prev.uid)?.obj : null
    const moves = [],
      colorsOn = tintable(id)
    let ghost, mark, invalid
    const swatches = colorsOn
      ? wrap(
          'actions',
          dyes.map(
            (color, i) =>
              '<button type="button" class="swatch" style="--dye:#' +
              color.toString(16).padStart(6, '0') +
              '" data-cmd="tint:' +
              i +
              '" title="' +
              colors[i] +
              '" aria-label="' +
              colors[i] +
              '"></button>'
          )
        )
      : ''
    function draw(recreate = false) {
      const problem = error()
      if (recreate || !ghost) {
        if (ghost) dispose(ghost)
        ghost = prop(w.root, draft, ctx.time.season, s.home)
        ghost.traverse(o => (o.castShadow = false))
      }
      ghost.position.set(draft.x, 0.058, draft.z)
      ghost.rotation.y = draft.a
      if (!mark || invalid !== !!problem) {
        if (mark) dispose(mark)
        mark = group(w.root)
        invalid = !!problem
        ring(mark, problem ? 0xde4738 : 0x2bcfa3, 0, 0.051, 0, Math.max(0.785, draft.r + 0.22), 0.084, true)
        bake(mark)
      }
      mark.position.set(draft.x, 0, draft.z)
      $('#edit-tip').textContent =
        problem || (guided ? '地面をタップして置き場所を選ぼう' : title(id) + '　地面をタップして移動')
      $('#edit-tip').classList.toggle('bad', !!problem)
      ctx.mode.querySelector('[data-cmd=commit]').disabled = !!problem
      ctx.mode.querySelector('[data-cmd=undo]').disabled = !moves.length
      for (const [i, el] of ctx.mode.querySelectorAll('.swatch').entries())
        el.classList.toggle('active', i === draft.variant)
    }
    let dragOrigin
    function shift(v, pointer) {
      if (!v || (draft.x === round(v.x) && draft.z === round(v.z))) return true
      if (!pointer || pointer !== dragOrigin) moves.push({ ...draft })
      dragOrigin = pointer
      draft.x = round(v.x)
      draft.z = round(v.z)
      draw()
      return true
    }
    const options = {
      place: shift,
      drag: shift,
      draft,
      nudge(dir) {
        const [x, z] = { west: [-0.25, 0], east: [0.25, 0], north: [0, -0.25], south: [0, 0.25] }[dir]
        shift({ x: draft.x + x, z: draft.z + z })
      },
      change(field, value) {
        moves.push({ ...draft })
        draft[field] = value
        draw(field === 'variant')
      },
      undo() {
        if (moves.length) {
          Object.assign(draft, moves.pop())
          draw(true)
        }
      },
      commit() {
        const issue = error()
        if (issue) return message(issue)
        const guest = w.items.find(o => o.info.type === 'resident')?.info.id
        const ok = commitLayout(s, { ...draft }, guest)
        ctx.leave()
        if (!ok) return
        ctx.feedback?.('place')
        ctx.rebuild()
        changed(ok)
        ctx.life.burst(w, draft)
        if (id === 'cushion' && distance(draft, w.player) < 3.6) {
          w.player.a = 0
          w.centerOn((draft.x - w.player.x) * 0.5)
          if (!w.reduced) w.scaleZoom(0.947)
        }
      },
      cleanup() {
        if (ghost) dispose(ghost)
        if (mark) dispose(mark)
        if (existing) existing.visible = true
        w.editCamera(false)
        w.overview()
      }
    }
    const arrows = wrap(
      'nudge',
      Object.entries({ west: '左', north: '上', south: '下', east: '右' }).map(
        ([key, word], i) =>
          '<button type="button" data-cmd="nudge:' +
          key +
          '" aria-label="' +
          word +
          'へ少し移動">' +
          ['←', '↑', '↓', '→'][i] +
          '</button>'
      )
    )
    ctx.enter(
      'building',
      bubble('<span id="edit-tip" role="status"></span>') +
        arrows +
        menu([
          swatches,
          small('cancelMode', guided ? 'あとで' : 'やめる'),
          guided ? small('morePlacement', '色・向き') : '',
          small('undo', 'ひとつ戻す'),
          small('rotate', '回転'),
          prev ? small('putAway:' + prev.uid, '収納') : '',
          button('commit', 'ここに置く', 'small primary', 'check')
        ]),
      options
    )
    if (guided) ctx.mode.firstElementChild.classList.add('guided')
    w.editCamera(true)
    if (existing) existing.visible = false
    draw(true)
  }
  h.nudge = dir => ctx.edit?.nudge?.(dir)
  h.selectPiece = () => {
    ctx.enter(
      'arranging',
      bubble('動かす家具や木、建物をタップしてね') +
        menu([small('cancelMode', '戻る'), small('endPick', '一覧から選ぶ', 'home')]),
      {
        select(item) {
          if (item.type === plaza.type) {
            message(plaza.house + 'はずっとここにあるよ')
            return
          }
          if (item.type === 'furniture') h.move(item.uid)
        },
        cleanup() {
          w.editCamera(false)
          w.overview()
        }
      }
    )
    w.editCamera(true)
  }
  h.endPick = () => {
    ctx.leave()
    h.layout(w.area)
  }
  h.build = () => {
    const items = furniture()
    const available = shopKeys.filter(key => !s.built.includes(key))
    let extra = ''
    if (buildingSlots(s) > 0)
      extra =
        subtitle('お店を選ぼう　あと' + buildingSlots(s) + '軒') +
        tiles(available.map(id => itemTile(id, 'unlock:' + id, '無料')))
    const list = [
      row(
        'myHome',
        '自分の家',
        icon('home'),
        s.home.name === '自分の家' ? '表札・屋根・壁紙・床を選ぶ' : s.home.name + '　おうちの設定'
      ),
      row('selectPiece', '街を見ながら動かす', icon('home'), '木や家具、お店をタップして好きな場所へ'),
      row(
        'layout:' + w.area,
        '置いたものの一覧',
        icon('bag'),
        places[w.area] + '　' + placedList().length + '点'
      ),
      row('paving', '道と地面を塗る', icon('craft'), '指でなぞって、好きな道を作ろう'),
      row('progress', '街の思い出', icon('stan'), s.points + '点・お店と区画の開放')
    ]
    show(
      '街づくり',
      actions(small('craft', '工房', 'craft'), small('shop', '買い物', 'shop')) +
        extra +
        deck(list) +
        subtitle('もちものから飾る') +
        (items.length
          ? tiles(items.map(id => itemTile(id, 'place:' + id, '× ' + s.bag[id])))
          : blank('工房で作った家具や、しまった建物がここに並びます。')) +
        note('5軒の' + plaza.house + 'はいつもの場所にあります。木や噴水、お店はしまってから別の場所にも運べます。')
    )
  }
  h.layout = key => {
    area = places[key] ? key : area
    const list = s.layout.filter(b => b.area === area)
    const exposed = Object.fromEntries(
      Object.entries(places).filter(([k]) => !['atelier', 'press'].includes(k) && (required[k] || 0) <= s.points && unlocked(s, k))
    )
    show(
      '置いたもの',
      tabs('layout', exposed, area) +
        (list.length
          ? tiles(list.map(o => itemTile(o.id, 'rearrange:' + o.uid, '位置を見る')))
          : blank('まだ何も置かれていません。')),
      'build'
    )
  }
  h.rearrange = key => {
    const item = from(key)
    if (!item) return h.build()
    const { id } = item
    const scale = item.area === 'plaza' ? 47 / islandRadius : 4.5
    const mark =
      '<i class="locator" style="left:' +
      (50 + item.x * scale) +
      '%;top:' +
      (50 + item.z * scale) +
      '%">' +
      icon('stan') +
      '</i>'
    show(
      title(id),
      info(stamp(places[item.area], 'map')) +
        wrap('locate', mark) +
        actions(
          primary('move:' + key, '移動・回転', 'home'),
          button('putAway:' + key, '収納する', 'action', 'bag')
        ) +
        actions(small('visitItem:' + key, '近くまで歩く', 'walk')),
      'layout:' + item.area
    )
  }
  h.unlock = id => {
    const ok = unlock(s, id)
    if (ok) changed(ok, 'build')
  }
  h.tourPlace = () => {
    if (s.bag.cushion && ['atelier','press'].includes(w.area)) ctx.go('plaza')
    if (s.bag.cushion) choose('cushion', null, true)
  }
  h.morePlacement = () => {
    const fewer = ctx.mode.firstElementChild.classList.toggle('guided')
    ctx.mode.querySelector('[data-cmd=morePlacement]').textContent = fewer ? '色・向き' : 'シンプル'
  }
  h.place = id => {
    if (!s.bag[id] || kind(id) !== 'furniture') return
    if (indoors(w.area) && (buildingNames[id] || id.startsWith('plot') || id === 'tree'))
      return message('広場や庭など、屋外を選んでね')
    choose(id)
  }
  h.visitItem = key => {
    const item = from(key)
    if (!item) return
    if (w.area !== item.area) ctx.go(item.area)
    else ctx.close()
    w.goTo(item)
  }
  h.sample = arg => {
    const [key, color] = arg.split(':')
    h.move(key)
    if (ctx.edit?.draft?.uid === key) h.tint(color)
  }
  h.move = key => {
    const o = from(key)
    if (!o) return
    if (w.area !== o.area) ctx.go(o.area)
    choose(o.id, o)
  }
  h.putAway = key => {
    const result = storeItem(s, key)
    if (result) {
      ctx.leave()
      ctx.rebuild()
      changed(result)
    }
  }
  h.useItem = key => {
    const o = from(key)
    if (!o) return
    if (o.id.startsWith('plot')) return h.field(key)
    const cmd = buildings[o.id]
    if (cmd) return route(cmd)
    const rest = ['bed', 'sofa', 'bench', 'cushion', 'stool', 'swing', 'tent'].includes(
      furnitureStyle(o.id)
    )
    const music = ['drum', 'piano', 'gramophone'].includes(furnitureStyle(o.id))
    show(
      title(o.id),
      preview(thumb(o.id)) +
        actions(
          rest ? primary('rest:' + key, 'ひと休み', 'night') : '',
          music ? primary('music', '音を鳴らす', 'sound') : '',
          primary('move:' + key, '移動・回転', 'home'),
          button('putAway:' + key, '収納する', 'action', 'bag')
        ),
      'build'
    )
  }
  h.music = () => {
    if (!s.settings.sound) {
      s.settings.sound = true
      ctx.sound.enable(true, true)
      ctx.save()
    }
    ctx.sound.reward()
    message('音をオンにしたよ。設定からいつでも変更できるよ。')
  }
  h.rest = key => {
    const item = from(key)
    if (!item) return
    const before = { ...w.player }
    const style = furnitureStyle(item.id)
    const seat = {
      item,
      pose: ['tent', 'bed', 'cushion'].includes(style) ? 'sleep' : 'sit',
      height: style === 'cushion' ? 0.369 : 0.578
    }
    ctx.enter(
      'rest',
      menu([button('cancelMode', '立ち上がる'), primary('camera', '写真を撮る', 'photo')]),
      {
        seat,
        cleanup: () => {
          Object.assign(w.player, before)
          w.lift(0)
          w.pose(null)
        }
      }
    )
    w.player.x = item.x
    w.player.z = item.z
    w.focus()
    w.player.a = item.a
    w.lift(seat.height)
    w.pose(seat.pose)
  }
  h.tint = n => ctx.edit?.change?.('variant', Number(n))
  h.rotate = () => ctx.edit?.change?.('a', (ctx.edit.draft.a + PI / 4) % TAU)
  h.undo = () => ctx.edit?.undo?.()
  h.commit = () => ctx.edit?.commit?.()
  h.paving = () => {
    const key = w.area,
      blueprint = { ...s.paving[key] },
      moves = []
    let active = 1
    const draw = w.root.userData.paint
    function brush(v) {
      if (!v || !inBounds(key, v.x, v.z)) return true
      const x = Math.round(v.x), z = Math.round(v.z)
      if (key === 'plaza' && (onBridge(x, z, .5) || !inBounds(key, x, z, .51))) return true
      const pos = x + ',' + z
      const previous = blueprint[pos] || 0
      if (previous === active) return true
      moves.push([pos, previous])
      if (active) blueprint[pos] = active
      else delete blueprint[pos]
      draw(pos, active)
      return true
    }
    const draft = {
      place: brush,
      drag: brush,
      style(n) {
        active = n
        for (const [i, el] of ctx.mode.querySelectorAll('[data-cmd^="surface:"]').entries())
          el.classList.toggle('primary', i === n)
      },
      undo() {
        if (!moves.length) return
        const [pos, old] = moves.pop()
        if (old) blueprint[pos] = old
        else delete blueprint[pos]
        draw(pos, old)
      },
      commit() {
        s.paving[key] = blueprint
        const hash = seeded(JSON.stringify(Object.entries(blueprint).sort()))
        const mark = 'road:' + key + ':' + hash
        if (moves.length && Object.keys(blueprint).length && !s.traits[mark]) {
          s.traits[mark] = true
          earn(s, mark, 'paving')
        }
        moves.length = 0
        ctx.leave()
        changed(remember(s, '道を整えたよ'))
      },
      cleanup() {
        while (moves.length) draft.undo()
        w.editCamera(false)
        w.overview()
      }
    }
    ctx.enter(
      'painting',
      bubble('地面をタップするか、指でなぞってね') +
        menu([
          ...styles.map((v, i) => small('surface:' + i, v)),
          small('cancelMode', 'やめる'),
          small('undo', 'ひとつ戻す'),
          button('commit', '確定', 'small primary', 'check')
        ]),
      draft
    )
    w.editCamera(true)
    draft.style(1)
  }
  h.surface = n => ctx.edit?.style?.(Number(n))
}
