import { guided, ready, unlocked } from './steps.js'
import { plaza } from './edition.js'
import {
  $,
  button,
  small,
  primary,
  row,
  itemTile,
  wrap,
  actions,
  tiles,
  deck,
  blank,
  note,
  text,
  subtitle,
  info,
  stamp,
  preview,
  thumb,
  icon,
  splitAt
} from './ui.js'
import { places, required } from './map.js'
import { festivalsUI } from './festivals.js'
import { catching } from './stage.js'
import { kind, index, title, candidates, festivals, habitat } from './goods.js'
import { found, observe, water, harvest, plant, earn, receive, note as remember } from './model.js'

const sources = {
  cotton: 'plaza',
  wood: 'woods',
  petal: 'garden',
  thread: 'market',
  honey: 'garden',
  shell: 'beach',
  pearl: 'beach',
  crystal: 'woods'
}
const destinations = [
  'plaza',
  'garden',
  'room',
  'atelier',
  'press',
  'market',
  'woods',
  'beach',
  'trip',
  'loft',
  'stroll',
  'lookout'
]
const activities = {
  plaza: [plaza.house + '・お祭り・採集', 'stan'],
  garden: ['畑で花や果物を育てよう', 'seed'],
  room: ['表札・屋根の色・部屋の模様替え', 'home'],
  atelier: ['小さな工房・市場棚', 'craft'],
  press: ['本づくり・本棚', 'book'],
  market: ['屋台・図書館・掲示板・郵便局・ゲームセンター', 'shop'],
  woods: ['小さな池で釣り・虫とり・木の枝集め', 'bug'],
  beach: ['海釣り・貝拾い・雲の庭への船着き場', 'fish'],
  trip: ['季節の探索と3つの目印', 'cloud'],
  loft: ['増築した部屋を飾ろう', 'home'],
  stroll: ['星と街灯の散歩道', 'night'],
  lookout: ['空にいちばん近い場所で写真を撮ろう', 'photo']
}

export function activitiesUI(ctx) {
  const { handlers: h, world: w, state: s, show, route, changed, message, close, life } = ctx
  let current = null
  function spotFor(id) {
    if (id === 'thread' && !ready(s, 27)) return 'plaza'
    const k = kind(id),
      n = index(id)
    return k === 'fish'
      ? n >= 6
        ? 'beach'
        : 'woods'
      : k === 'bug'
        ? n >= 6
          ? 'woods'
          : 'garden'
        : sources[id]
  }
  h.map = () => {
    const list = destinations.filter(area => unlocked(s, area)).map(area => {
      const open = s.points >= (required[area] || 0),
        [desc, img] = activities[area]
      return row(
        open ? 'go:' + area : 'progress',
        places[area],
        icon(img),
        open
          ? area === 'room' && s.home.name !== '自分の家'
            ? s.home.name + 'に帰る'
            : area === 'plaza' && !ready(s, 44) ? '空のわたを拾おう' : desc
          : '街の思い出 ' + required[area] + '点で開く',
        w.area === area ? '<span class="tag good">現在地</span>' : ''
      )
    })
    show(
      '街の地図',
      actions(
        small('friends', '住民を探す', 'friend'),
        small('plots', '畑を見る', 'seed'),
        small('trip', 'おでかけ', 'cloud')
      ) +
        deck(list) +
        (guided(s) && !ready(s, 180) ? button('progress', ctx.trailCard(), 'trail-link') : '') +
        note('行きたい場所を選ぶと、すぐに移動できます。広場の案内板まで歩いても移動できます。')
    )
  }
  h.seek = id => {
    const area = spotFor(id)
    if (!area) return
    if (!unlocked(s, area)) return h.progress()
    const type = kind(id)
    const eligible = o =>
      type === 'fish'
        ? o.type === 'fish'
        : type === 'bug'
          ? o.type === 'bug'
          : o.type === 'drop' && o.id === id
    if (w.area !== area || !w.items.some(o => eligible(o.info))) ctx.go(area)
    else close()
    if (id === 'thread' && !ready(s, 27)) life.addDrops(ctx)
    const choice =
      w.items.find(o => o.info.id === id && eligible(o.info)) || w.items.find(o => eligible(o.info))
    if (choice) w.goTo(choice.info)
    else message(ready(s, 27) ? 'もう少し待つと、また見つかるよ。屋台にも寄ってみて。' : '少し歩くと、また見つかるよ。')
  }
  function remove(o) {
    s.collected[o.spot] = Date.now() + (o.type === 'bug' ? 11000 : 24000)
    s.slots[o.i] = (s.slots[o.i] || 0) + 1
    life.detach(w, o)
  }
  ctx.encounter = o => {
    if (o.type === 'trail') {
      trail(o)
      return
    }
    if (o.type === 'drop') {
      if (s.collected[o.spot] > Date.now()) return
      remove(o)
      const outcome = found(s, o.id)
      ctx.feedback?.('pickup')
      life.burst(w, o)
      changed(
        o.id === 'cotton' && s.bag.cotton === 1 && !s.seen.includes('cushion')
          ? 'わたぐもさん「それ、雲のクッションにできるよ」'
          : outcome
      )
      return
    }
    if (o.type === 'fish' || o.type === 'bug') {
      const k = o.type,
        fish = k === 'fish'
      const options = candidates(k, w.area, ctx.time)
      const id = fish ? options[(s.day + (s.tasks.fish || 0)) % options.length] : o.id
      current = { o, id }
      const n = fish ? '水面の魚影' : '花のそばの虫'
      show(
        n,
        preview(icon(k)) +
          note(
            fish
              ? '浮きが沈んで「今だ！」が出たら引き上げよう。'
              : '羽を休めて「今だ！」が出たら、網を振ろう。'
          ) +
          actions(
            primary('catch', fish ? '釣り糸を垂らす' : '網を構える', k),
            button('observe', '観察する', 'action', 'book')
          ) +
          note('道具は何度でも使えるよ。設定から操作補助も選べます。'),
        ''
      )
    }
  }
  h.observe = () => {
    if (!current) return
    const { id } = current
    const result = observe(s, id, ctx.time)
    changed(result, 'entry:' + id)
  }
  h.catch = () => {
    if (!current) return
    const fish = current.o.type === 'fish',
      assist = s.settings.assist
    const mark = fish ? '浮きが沈んだら引こう' : '虫が止まったら網を振ろう'
    const cmd = fish ? '引き上げる' : '網を振る'
    let elapsed = 0,
      started = false
    const duration = 1.4 + Math.random() * 1.8
    const edit = ctx.enter(
      'catching',
      '<button class="catch-surface" aria-label="' +
        cmd +
        '" data-cmd="land"></button><div id="cue" role="status">' +
        mark +
        '</div>' +
        wrap(
          'bar',
          small('cancelMode', 'やめる'),
          button('land', cmd, 'action primary big', fish ? 'fish' : 'bug'),
          small('autoCatch', '操作補助')
        ),
      { fish, ready: false }
    )
    const scene = catching(ctx, current.id, fish)
    edit.cleanup = scene.cleanup
    edit.frame = (time, dt) => {
      scene.update(elapsed, edit.ready)
      if (ctx.dialog.open || document.hidden) return
      elapsed += dt
      if (!started && elapsed >= duration) {
        started = edit.ready = true
        $('#cue').classList.add('now')
        ctx.feedback?.('bite')
        $('#cue').textContent = '今だ！　' + cmd
        ctx.sound.reward()
      }
      if (started && elapsed > duration + 2.4 && !assist) miss()
    }
    if (assist) {
      edit.ready = true
      started = true
      $('#cue').classList.add('now')
      $('#cue').textContent = '好きなときに' + cmd
    }
  }
  function miss() {
    ctx.leave()
    show(
      'もう一度やってみよう',
      text('逃げていったよ。道具は何度でも使えるよ。') +
        actions(primary('catch', '再挑戦する'), button('assistOne', '操作補助で捕まえる')),
      ''
    )
  }
  h.autoCatch = () => {
    if (ctx.edit?.name === 'catching') {
      ctx.edit.ready = true
      h.land()
    }
  }
  h.assistOne = () => {
    h.catch()
    h.autoCatch()
  }
  h.land = () => {
    if (ctx.edit?.name !== 'catching' || !current) return
    if (!ctx.edit.ready) return miss()
    const { id, o } = current
    if (o.type === 'bug') remove(o)
    else s.tasks.fish = (s.tasks.fish || 0) + 1
    ctx.leave()
    const fresh = !s.seen.includes(id)
    const result = found(s, id)
    ctx.feedback?.('catch')
    life.burst(w, w.player)
    ctx.save()
    ctx.sound.reward()
    show(
      title(id) + (o.type === 'fish' ? 'を釣った！' : 'を捕まえた！'),
      preview(thumb(id)) +
        info(stamp(fresh ? '初めての発見 ＋3点' : '街の思い出 ＋1点', 'stan')) +
        note(habitat(id)) +
        actions(
          o.type === 'fish' ? primary('another', 'また釣る', 'fish') : primary('close', '散歩に戻る'),
          button('item:' + id, 'もちものを見る', 'action', 'bag')
        ),
      ''
    )
    current = null
  }
  h.another = () => {
    const spot = w.items.find(b => b.info.type === 'fish')
    if (spot) {
      ctx.encounter(spot.info)
      h.catch()
    }
  }
  const plotItems = () => s.layout.filter(o => o.id.startsWith('plot'))
  function plotInfo(plot) {
    const p = s.garden.find(k => k.plot === plot)
    if (!p) return '土をやすませているよ'
    if (s.day - p.day >= 2) return '収穫できるよ'
    return (
      (s.day === p.day ? '種や苗を植えたよ' : '小さな芽が出たよ') +
      (p.water === s.day ? '　水やり済み' : '')
    )
  }
  h.plots = () => {
    const fields = plotItems().sort((a, b) => index(a.id) - index(b.id))
    const list = fields.map(o => {
      const p = s.garden.find(k => k.plot === index(o.id))
      return row(
        'field:' + o.uid,
        title(o.id) + '　' + places[o.area],
        thumb(p ? 'plant' + p.n : o.id),
        plotInfo(index(o.id))
      )
    })
    show(
      '花と果物の畑',
      (list.length ? deck(list) : blank('もちものから畑を取り出して、好きな屋外の場所に置いてね。')) +
        note(
          '翌日には芽が出て、2日後に収穫できます。水をあげると珍しい花の咲く確率が上がります。留守にしても枯れません。'
        ) +
        actions(small('stock:seeds', '種と苗を買う', 'seed'), small('bag:furniture', '収納した畑', 'bag')),
      'map'
    )
  }
  h.sowAt = id => {
    const free = plotItems().filter(o => !s.garden.some(a => a.plot === index(o.id)))
    show(
      title(id),
      free.length
        ? deck(
            free.map(o =>
              row('sow:' + o.uid + ':' + id, title(o.id), thumb(o.id), places[o.area] + 'に植える')
            )
          )
        : blank('空いている畑がないよ。しまった畑は「もちもの」から置けるよ。'),
      'item:' + id
    )
  }
  h.field = key => {
    const o = plotItems().find(f => f.uid === key)
    if (!o) return h.plots()
    const plot = index(o.id),
      p = s.garden.find(k => k.plot === plot)
    const seeds = Object.keys(s.bag).filter(k => kind(k) === 'seed')
    let view = info(stamp(places[o.area]), stamp(plotInfo(plot)))
    if (p) {
      const ready = s.day - p.day >= 2
      view +=
        preview(thumb(ready ? 'plant' + p.n : 'seed' + p.n)) +
        text(title('plant' + p.n)) +
        actions(
          ready
            ? primary('harvest:' + key, '収穫する', 'seed')
            : primary(
                'water:' + key,
                p.water === s.day ? '水やり済み' : '水をあげる',
                'love',
                p.water === s.day
              )
        )
    } else {
      view +=
        (seeds.length
          ? subtitle('何を植えよう？') +
            tiles(seeds.map(id => itemTile(id, 'sow:' + key + ':' + id, '× ' + s.bag[id])))
          : blank('屋台で種や苗を買って、ここに植えてみよう。')) +
        actions(small('stock:seeds', '種と苗を買う', 'shop'))
    }
    show(
      title(o.id),
      view +
        actions(
          small('visitItem:' + key, '畑へ行く', 'walk'),
          small('rearrange:' + key, '畑を移す', 'home')
        ),
      'plots'
    )
  }
  for (const command of ['sow', 'water', 'harvest']) {
    h[command] = arg => {
      const [key, id] = splitAt(arg)
      const o = plotItems().find(b => b.uid === key)
      if (!o) return
      const n = index(o.id)
      const result = command === 'sow' ? plant(s, id, n) : command === 'water' ? water(s, n) : harvest(s, n)
      if (result) {
        if (o.area === w.area) ctx.rebuild()
        changed(result, command === 'harvest' ? 'plots' : 'field:' + key)
      }
    }
  }
  h.trip = () =>
    show(
      '季節の雲の庭',
      text('船着き場から雲の庭へ。隠れた3つの目印を探してみよう。') +
        info(stamp('今日の目印　' + [0, 1, 2].filter(i => s.today['trail' + i]).length + ' / 3', 'stan')) +
        actions(primary('go:trip', '雲の庭へ出発', 'cloud'), button('go:beach', '浜辺へ')),
      'map'
    )
  function trail(o) {
    if (s.today[o.id]) return message('今日はもう見つけたよ。明日もここで待ってるね。')
    const points = earn(s, o.id, o.id + ctx.time.season, true)
    life.burst(w, o)
    const complete = [0, 1, 2].every(i => s.today['trail' + i])
    if (complete) {
      receive(s, 'thread', 2)
      receive(s, 'crystal', 2)
    }
    changed(
      remember(
        s,
        complete
          ? '3つの目印を発見！ 虹の糸と星のかけらを2つずつもらったよ。'
          : o.name + 'を見つけた！　思い出 ＋' + points
      )
    )
  }
  festivalsUI(ctx)
}
