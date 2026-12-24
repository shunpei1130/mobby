import { actions, button, deck, icon, primary, row, wrap } from './ui.js'

// Each edition provides the extra destination below the game controls.
export function menu(ctx, { loading, editing, footer }) {
  const { handlers: h, show } = ctx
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
    const rooms = [
      ['playMenu', 'あそぶ', '釣り・虫とり・畑', 'fish'],
      ['build', '街づくり', '自分の家・家具・道', 'home'],
      ['bag', 'もちもの', '着替え・お買い物', 'bag'],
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
      deck(items.map(([cmd, title, desc, img]) => row(cmd, title, icon(img), desc))) +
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
