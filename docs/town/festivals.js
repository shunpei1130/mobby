import { $, button, small, primary, wrap, actions, note, text, preview, thumb } from './ui.js'
import { seasons, keepsakes, festivals } from './goods.js'
import { celebration } from './stage.js'
import { earn, note as remember, receive, seasonal } from './model.js'
import { random } from './random.js'

const events = [
  ['集めた花を輪にするよ。好きな順に3つ咲かせよう。', 'seed', '花を咲かせる'],
  ['雲の川へ、3つの灯籠を浮かべよう。', 'sun', '灯りをともす'],
  ['どの木の実から鳴らそう？ 3つの音で合奏しよう。', 'sound', '木の実を鳴らす'],
  ['空の星を集めて、冬のツリーを飾ろう。', 'stan', '星を飾る']
]
function notes() {
  return [0, 1, 2]
    .map(
      i =>
        '<button type="button" class="note-key" data-cmd="tune:' +
        i +
        '" aria-label="' +
        ['左', '真ん中', '右'][i] +
        'の音" data-note="' +
        i +
        '"><span>' +
        (i + 1) +
        '</span></button>'
    )
    .join('')
}
export function festivalsUI(ctx) {
  const { handlers: h, world: w, state: s, show, changed, life } = ctx
  let game
  h.events = () => {
    const i = ctx.time.season,
      ev = events[i]
    const gathered = s.today['festival:' + i]
    show(
      seasons[i] + 'の' + festivals[i],
      preview(thumb('season' + i)) +
        text(ev[0]) +
        note('季節の記念品は「' + keepsakes[i] + '」。毎年巡ってくるお祭りだよ。') +
        actions(
          primary('festival', gathered ? 'もう一度遊ぶ' : 'お祭りで遊ぶ', ev[1]),
          small('birthdays', 'お誕生日', 'renai')
        ) +
        wrap(
          'paper',
          text('雲の合唱団'),
          note('日替わりのメロディーに挑戦。音を出さなくても、光る順番をたどれば遊べるよ。'),
          actions(primary('melody', '音あそび', 'sound'))
        )
    )
  }
  h.festival = () => start(ctx.time.season)
  h.melody = () => start(4)
  function start(season) {
    const tune = season === 4
    const ev = events[season]
    const rng = random(s.day * 4173)
    const song = Array.from({ length: 5 }, () => Math.floor(rng() * 3))
    const caption = tune ? '雲の合唱団' : festivals[season]
    const btn = tune
      ? small('replay', '聴き直す', 'sound') + small('nextNote', 'ヒント', 'sun')
      : primary('spark', ev[2], ev[1])
    const mode = ctx.enter(
      'festival',
      wrap('bubble', caption + '　<span id="count">0 / ' + (tune ? 5 : 3) + '</span>') +
        notes() +
        '<div id="cue" role="status"></div>' +
        wrap('bar', small('cancelMode', '戻る'), btn)
    )
    const scene = celebration(ctx, season)
    const cue = $('#cue')
    const initial = tune ? '光る順番を覚えよう！' : '好きな順にタップしよう'
    cue.textContent = initial
    game = {
      tune,
      song,
      season,
      count: 0,
      hit: [],
      selected: [],
      active: tune ? -1 : 1,
      elapsed: 0,
      last: -1,
      playing: tune,
      help: s.settings.assist,
      done: false
    }
    mode.cleanup = scene.cleanup
    mode.frame = (time, dt) => {
      if (ctx.dialog.open || game.done) return
      const g = game
      g.elapsed += dt
      if (g.playing) {
        const step = (g.elapsed - 0.36) / 0.82
        const index = Math.floor(step)
        if (index >= song.length) {
          g.playing = false
          g.active = g.help ? song[g.count] : -1
          cue.textContent = g.help ? '光っている雲を順に押してね' : '覚えた順番で演奏しよう！'
        } else if (index >= 0) {
          if (g.last !== index) {
            const key = song[index]
            g.last = index
            g.hit[key] = g.elapsed
            ctx.sound.chime(key)
            cue.textContent = index + 1 + '音目　' + (key + 1) + '番の雲'
          }
          g.active = step - index < 0.754 ? song[index] : -1
        }
      }
      scene.update(g.elapsed, g.selected, g.active, g.hit)
    }
  }
  h.replay = () => {
    if (ctx.edit?.name !== 'festival' || !game.tune) return
    game.last = -1
    game.playing = true
    game.elapsed = 0
    game.hit = []
    game.active = -1
    $('#cue').textContent = 'もう一度、最初から聴こう'
  }
  h.nextNote = () => {
    if (ctx.edit?.name !== 'festival' || !game.tune) return
    game.playing = false
    game.help = true
    game.active = game.song[game.count]
    $('#cue').textContent = '次は' + (game.active + 1) + '番の雲を押してね'
  }
  h.spark = () => {
    if (ctx.edit?.name !== 'festival' || game.tune) return
    h.tune(game.active)
  }
  h.tune = value => {
    if (ctx.edit?.name !== 'festival' || game.done) return
    const g = game,
      key = Number(value)
    if (key < 0 || key > 2 || g.selected.includes(key)) return
    if (g.playing) {
      $('#cue').textContent = 'まだお手本の途中だよ。あと少し！'
      return
    }
    ctx.sound.chime(key)
    g.hit[key] = g.elapsed
    if (g.tune) {
      if (key !== g.song[g.count]) {
        $('#cue').textContent = '惜しい！ ' + (g.count + 1) + '音目からもう一度'
        g.active = g.song[g.count]
        return
      }
      g.count++
      g.active = g.help ? g.song[g.count] : -1
      $('#cue').textContent = g.help && g.count < 5 ? '次は' + (g.active + 1) + '番の雲だよ' : 'その調子！'
    } else {
      g.selected.push(key)
      g.count = g.selected.length
      g.active = [1, 0, 2].find(i => !g.selected.includes(i))
      $('#cue').textContent = [
        'きれいな花が咲いたよ',
        '水面が明るくなったよ',
        'いい音！',
        'もう少しで完成！'
      ][g.season]
    }
    const total = g.tune ? 5 : 3
    $('#count').textContent = g.count + ' / ' + total
    if (g.count < total) return
    g.done = true
    ctx.leave()
    let result,
      next = 'events'
    if (g.tune) {
      const n = earn(s, 'melody', 'melody', true)
      if (n) receive(s, 'thread')
      result = remember(s, n ? '大合唱！ 虹の糸をもらったよ。' : '今日のメロディーを演奏したよ！')
    } else {
      result = seasonal(s, g.season)
      if (s.bag['season' + g.season]) next = 'item:season' + g.season
    }
    life.burst(w, w.player)
    changed(result, next)
  }
}
