import { guided, ready, nextMilestone, permits } from './steps.js'
import { actions, button, deck, icon, primary, row, wrap, html, thumb } from './ui.js'

// Each edition provides the extra destination below the game controls.
export function menu(ctx, { loading, editing, footer }) {
  const { handlers: h, show } = ctx
  ctx.trailCard = () => {
    const s = ctx.state, next = nextMilestone(s)
    if (!next) return guided(s) ? wrap('paper', 'すべての場所に行けるようになったよ！') : ''
    const [at, name, image] = next
    return wrap('trail-card', icon(image), wrap('main',
      '<small>あと' + (at - s.points) + '点で</small><strong>' + html(name) + '</strong>',
      '<progress aria-label="次の楽しみまで" max="' + at + '" value="' + s.points + '"></progress>'))
  }
  const suggestion = () => {
    const tip = ctx.recommend?.(true)
    if (!tip || !permits(ctx.state, tip.cmd)) return ''
    const art = tip.material ? thumb(tip.material) : icon(tip.icon)
    return wrap('trail-hint', row('resumeHint', tip.label, art, tip.kicker))
  }
  h.endEdit = () => {
    ctx.leave()
    h.menu()
  }
  h.menu = () => {
    if (['building', 'painting', 'arranging'].includes(ctx.edit?.name)) {
      const active = ctx.edit.name !== 'arranging'
      const canPlace = active && !ctx.mode.querySelector('[data-cmd="commit"]')?.disabled
      show(
        '街づくり中のメニュー',
        actions(
          primary('close', '街づくりに戻る', 'home'),
          canPlace ? button('finishEdit', '確定する', 'action', 'check') : ''
        ) +
          actions(button('endEdit', active ? '編集をやめてメニューを開く' : 'メニューを開く')) +
          (editing ? editing() : ''),
        ''
      )
      return
    }
    if (ctx.edit) ctx.leave()
    if (!ctx.ready) return loading()
    const s = ctx.state,
      unread = s.letters.filter(m => !m.read).length
    if (!ready(s, 13)) {
      show('メニュー',
        suggestion() +
        button('progress', ctx.trailCard(), 'trail-link') +
        deck(
          ready(s, 7) ? row('makerDoors', 'ものづくりの家', icon('stan'), 'キーホルダーと雑誌') : '',
          ready(s, 4) ? row('bag', 'もちもの', icon('bag'), '拾ったもの・作ったもの') : '',
          ready(s, 10) ? row('camera', '写真を撮る', icon('photo')) + row('album', 'アルバム', icon('book')) : '',
          unread ? row('mail', 'ポスト', icon('mail'), 'お手紙が' + unread + '通届いたよ') : ''
        ) +
        actions(button('guide', '遊び方', 'action', 'walk'), button('settings', '設定', 'action', 'settings')) +
        footer(), '')
      return
    }
    const rooms = [
      ready(s, 18)
        ? ['playMenu', 'あそぶ', ready(s, 23) ? '釣り・虫とり・畑' : '虫とり・畑', 'fish']
        : ['craft', '雲の工房', 'クッション・しおり', 'craft'],
      ready(s, 27)
        ? ['build', '街づくり', '自分の家・家具・道', 'home']
        : ['myHome', '自分の家', '表札・模様替え', 'home'],
      ['bag', 'もちもの', ready(s, 27) ? '着替え・お買い物' : '工房・持ち物', 'bag'],
      ['friends', '住民', unread ? 'お手紙が' + unread + '通届いたよ' : '会いにいく・手紙', 'friend']
    ]
    const tools = [
      ['camera', '撮影', 'photo'],
      ['album', 'アルバム', 'book'],
      ['guide', '遊び方', 'walk'],
      ['settings', '設定', 'settings']
    ]
    show(
      'メニュー',
      (!ready(s, 52) ? button('progress', ctx.trailCard(), 'trail-link') : '') +
      wrap(
        'rooms',
        rooms.map(([cmd, name, desc, img]) =>
          button(
            cmd,
            '<i>' + icon(img) + '</i><b>' + name + '</b><span>' + desc + '</span>',
            'room' + (cmd === 'friends' && unread ? ' dot' : '')
          )
        )
      ) +
        row('makerDoors', 'ものづくりの家', icon('stan'), 'キーホルダー・市場棚・雑誌') +
        wrap(
          'utilities',
          tools.map(([cmd, label, img]) => button(cmd, icon(img) + '<span>' + label + '</span>', 'utility'))
        ) +
        footer(),
      ''
    )
  }
  h.playMenu = () => {
    const items = [
      ['seek:fish0', '釣り', '森の池で浮きが沈んだら引こう', 'fish'],
      ['seek:bug0', '虫とり', '庭の虫に近づいて網を振ろう', 'bug'],
      ['plots', '花と果物', '畑に種をまいて、水やりをしよう', 'seed'],
      ['seek:cotton', '素材集め', '広場で空のわたを拾いにいこう', 'cloud'],
      ['events', 'お祭り', '季節の遊びと限定の飾り', 'stan'],
      ['trip', 'おでかけ', '雲の庭で目印を3つ探そう', 'map']
    ]
    show(
      'あそぶ',
      deck(items.filter(([cmd]) => permits(ctx.state, cmd)).map(([cmd, title, desc, img]) => row(cmd, title, icon(img), desc))) +
        actions(
          button('collection', '街の図鑑', 'action', 'book'),
          button('progress', '街の思い出', 'action', 'stan')
        )
    )
  }
  h.finishEdit = () => {
    ctx.close()
    ctx.edit?.commit?.()
  }
}
