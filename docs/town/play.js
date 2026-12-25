import { guided, ready, journeyLevel, nextMilestone, milestones } from './steps.js'
import { community, storageText } from './edition.js'
import { inventory } from './inventory.js'
import { neighbors } from './neighbors.js'
import { activitiesUI } from './activities.js'
import { builder } from './builder.js'
import { camera } from './camera.js'
import { makers } from './makers.js'
import { housing } from './home.js'
import { buildingSlots, stages } from './model.js'

import { seasons, times, weathers } from './goods.js'
import {
  $,
  button,
  primary,
  small,
  actions,
  icon,
  note,
  text,
  info,
  stamp,
  wrap,
  deck,
  row,
  html,
  subtitle
} from './ui.js'

const levels = [
  '街に飾りがつく。好きなお店を1軒選べる',
  '2軒目のお店、3つの畑と屋根裏のアトリエ',
  '3軒目のお店と、浜辺から続く月明かりの小道',
  '空の見晴らし台。雲の上に自分の場所を作ろう'
]
const options = {
  sound: ['音楽と効果音', '時間帯で変わる音楽、足音、水音', 'sound'],
  assist: ['操作補助', '釣りと虫とりのタイミングを自由にする', 'fish'],
  still: ['動きを減らす', '自動ズームと背景の動きを抑える', 'cloud'],
  low: ['軽い描画', '影と解像度を抑えて、同時に映る住民を減らす', 'settings']
}
export function play(ctx) {
  const { handlers: h, world: w, state: s, show, route, message } = ctx
  const currentLevel = () => guided(s) ? journeyLevel(s) : stages.filter(p => p <= s.points).length
  let activeLevel = currentLevel()
  ctx.checkLevel = () => {
    const level = currentLevel()
    ctx.levelPending = level !== activeLevel && !!ctx.edit
    if (level !== activeLevel && !ctx.edit) {
      activeLevel = level
      ctx.rebuild()
    }
  }
  ctx.changed = (msg, next = '') => {
    if (!msg) return
    ctx.save()
    if (next) route(next)
    else ctx.close()
    message(msg)
    ctx.sound.reward()
  }
  inventory(ctx)
  neighbors(ctx)
  activitiesUI(ctx)
  builder(ctx)
  camera(ctx)
  housing(ctx)
  makers(ctx)
  h.progress = () => {
    if (guided(s)) {
      const unlocked = milestones.filter(([at]) => s.points >= at).reverse()
      const items = unlocked.map(([at, name, img, detail]) => wrap('trail-row',
        icon(img), wrap('main', '<b>' + html(name) + '</b>', note(detail)), stamp(at + '点')))
      const next = nextMilestone(s)
      const offer = ctx.recommend(true)
      show('街の思い出',
        ctx.trailCard() + info(stamp(s.points + '点', 'stan'), stamp(s.coins + ' コイン', 'coin')) +
        note('好きな遊びで思い出が増えるよ。初めての発見はボーナスが2点。') +
        (offer ? deck(row('resumeHint', offer.label, icon(offer.icon), offer.kicker)) : '') +
        (items.length ? subtitle('できるようになったこと') + wrap('paper', items.slice(0, 2)) : '') +
        (items.length > 2 ? '<details class="how"><summary>これまでの思い出</summary>' +
          wrap('paper', items.slice(2)) + '</details>' : '') +
        (s.history.length ? subtitle('最近のできごと') +
          deck(s.history.slice(0, 6).map(str => wrap('line', icon('stan'), html(str)))) : '') +
        actions(next ? small('map', '地図', 'map') : primary('map', '街を見渡す', 'map'),
          buildingSlots(s) ? small('build', 'お店を選ぶ', 'shop') : ''))
      return
    }
    const t = ctx.time,
      next = stages.find(a => a > s.points)
    const list = stages.map((k, i) =>
      wrap(
        'line',
        '<span class="tag ' + (k <= s.points ? 'good' : '') + '">' + k + '点</span>',
        wrap('main', levels[i]),
        k <= s.points ? icon('check') : ''
      )
    )
    show(
      '街の思い出',
      info(
        stamp(seasons[t.season] + 'の' + times[t.period], 'sun'),
        stamp(weathers[t.weather]),
        stamp(s.coins + ' コイン', 'coin')
      ) +
        wrap(
          'paper',
          wrap(
            'row',
            '<span class="bignum">' + s.points + '点</span>',
            next ? '次まであと' + (next - s.points) + '点' : '全区画が開きました！'
          ),
          '<progress value="' + s.points + '" max="' + (next || s.points) + '"></progress>',
          note('好きな遊びで1点、初めての発見はさらに2点。1点につき10コインもらえるよ。')
        ) +
        wrap('paper', list) +
        actions(
          primary('build', buildingSlots(s) ? '新しいお店を選ぶ' : '街を飾る', 'home'),
          small('map', '地図', 'map')
        ) +
        (s.history.length
          ? subtitle('最近のできごと') +
            deck(s.history.slice(0, 12).map(str => wrap('line', icon('stan'), html(str))))
          : '')
    )
  }
  h.settings = () => {
    const entries = Object.entries(options).map(([key, [title, desc, art]]) =>
      row(
        'toggle:' + key,
        title,
        icon(art),
        desc,
        '<span class="tag ' +
          (s.settings[key] ? 'good' : '') +
          '">' +
          (s.settings[key] ? 'オン' : 'オフ') +
          '</span>'
      )
    )
    show(
      '設定',
      deck(entries, ctx.extraSettings?.() || '') +
        subtitle('街とアルバムの保存先') +
        text(
          ctx.temporary
            ? '保存できません。現在は一時的に遊んでいます。'
            : storageText.settings(ctx.store)
        ) +
        note(storageText.warning) +
        actions(
          h.privacy ? small('privacy', 'データとプライバシー') : '',
          small('retrySave', ctx.temporary ? '再読み込み' : '保存を再試行'),
          small('guide', '遊び方', 'walk')
        )
    )
  }
  h.toggle = key => {
    if (!options[key]) return
    const yes = (s.settings[key] = !s.settings[key])
    if (key === 'sound') ctx.sound.enable(yes, true)
    if (key === 'still') {
      w.still(yes)
      w.overview()
    }
    if (key === 'low') {
      w.quality(yes)
      ctx.rebuild()
    }
    ctx.save()
    h.settings()
  }
  h.guide = () => {
    const tip = ctx.recommend(true)
    const details = (title, body) =>
      '<details class="how"><summary>' + title + '</summary>' + note(body) + '</details>'
    show(
      '遊び方',
      text('地面をタップして歩こう。気になるものや住民をタップすると、そばまで行けるよ。') +
        (tip ? deck(row('resumeHint', tip.label, icon(tip.icon), tip.kicker + '　案内を再開する')) : '') +
        details(
          '歩き方とカメラ',
          '指を滑らせたままでも歩けるよ。2本指で拡大・縮小できるよ。近くの住民をタップして、お話してみよう。'
        ) +
        (ready(s, 13) ? details(...community.help) : '') +
        (ready(s, 27) ? details(
          '自分の街を作る',
          '集めた素材は「もちもの」の工房で家具にできるよ。「街づくり」で道を塗ったり、建物を動かしたりしよう。'
        ) : '') +
        details(
          'キーボード操作',
          ['矢印キーかWASDで移動', 'Enterで決定', ready(s, 4) && 'Bでもちもの',
            ready(s, 13) && 'Mで地図', ready(s, 10) && 'Cで撮影', 'Escで閉じます。'].filter(Boolean).join('、')
        ) +
        actions(primary('playMenu', '遊びを選ぶ', 'fish'), button('map', '地図を開く', 'action', 'map'))
    )
  }
  h.touch = () => {
    let dragX = null,
      stretch = 0
    const edit = ctx.enter(
      'touching',
      wrap('bubble', 'もびりんのほっぺを横に引っぱってみてね') +
        '<div class="touch-zone" role="img" aria-label="もびりんのほっぺ"></div>' +
        wrap(
          'bar',
          button('cancelMode', '戻る'),
          small('squeeze', 'むにっ', 'wave'),
          primary('camera', '写真を撮る', 'photo')
        ),
      {
        cleanup: () => {
          w.pull(0)
          w.pose(null)
        },
        frame: (time, dt) => {
          if (dragX === null) stretch *= Math.exp(-dt * 9)
          w.pull(stretch)
        }
      }
    )
    w.focus()
    const target = $('.touch-zone')
    target.addEventListener('pointerdown', e => {
      dragX = e.clientX
      target.setPointerCapture(e.pointerId)
    })
    target.addEventListener('pointermove', e => {
      if (dragX !== null) stretch = Math.min(1, Math.abs(e.clientX - dragX) / 100)
    })
    target.addEventListener('lostpointercapture', () => {
      dragX = null
      ctx.sound.tap()
    })
    edit.squeeze = () => {
      stretch = 1
    }
  }
  h.squeeze = () => ctx.edit?.squeeze?.()
}
