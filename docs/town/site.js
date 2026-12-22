import { residents, profile } from './residents.js'
import { houses } from './map.js'
import {
  $,
  button,
  primary,
  tile,
  row,
  tabs,
  wrap,
  actions,
  tiles,
  deck,
  note,
  text,
  subtitle,
  info,
  stamp,
  preview,
  link,
  html,
  icon,
  portrait,
  blank
} from './ui.js'
const cats = {
  school_m: '学校・男子',
  school_f: '学校・女子',
  love: 'メンヘラ',
  stan: '推し活',
  romance: '恋愛',
  night: '夜職'
}
export const facilities = {
  library: ['モビー図鑑', 'book'],
  app: ['スマホアプリ', 'play'],
  contact: ['お問い合わせ', 'mail'],
  sns: ['公式SNS', 'renai']
}
const legal = {
  terms: '利用規約',
  privacy: 'プライバシーポリシー',
  tokusho: '特定商取引法に基づく表記',
  company: '運営者情報'
}
export const houseFor = cat =>
  houses.find(h => h.id === (cat.startsWith('school') ? 'school' : cat === 'romance' ? 'renai' : cat))
export function diagnosisLink(h) {
  const href = $('#dock a[href="/' + h.path + '/index.html"]').getAttribute('href')
  return link(href, icon(h.id) + html(h.id === 'stan' ? '推し活' : h.name) + '診断を始める')
}
export function site(ctx) {
  const { handlers: h, show, route } = ctx
  const nav = () =>
    tiles(
      Object.entries(facilities).map(([key, [title, img]]) => tile(key, title, icon(img))),
      true
    )
  const links = () =>
    wrap(
      'links',
      Object.entries(legal).map(([url, name]) => '<a href="/' + url + '">' + name + '</a>')
    )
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
          subtitle('モビー診断の公式メニュー') +
          nav() +
          links(),
        ''
      )
      return
    }
    if (ctx.edit) ctx.leave()
    if (!ctx.ready) return show('モビー診断', nav() + links(), '')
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
        button('official', 'モビー診断の公式メニュー' + icon('next'), 'site-menu'),
      ''
    )
  }
  h.official = () => show('モビー診断の公式メニュー', nav() + links())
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
  h.diagnose = id => {
    const house = houses.find(x => x.id === id)
    if (!house) return
    show(
      (id === 'stan' ? '推し活' : house.name) + '診断の家',
      wrap('preview ' + id, icon(id)) +
        text(
          'この診断で出会ったモビーが、記念品を持って街にやってくるよ。もう街にいる子なら、もっと仲良くなれるよ。'
        ) +
        actions(diagnosisLink(house)) +
        note('このブラウザで新しく完了した診断だけが対象です。いつでも画面下からも診断できます。'),
      ''
    )
  }
  h.library = (cat = '') => {
    cat = Object.hasOwn(cats, cat) ? cat : 'school_m'
    const list = residents.filter(p => p.cat === cat)
    show(
      'モビー図鑑',
      tabs('library', cats, cat) + tiles(list.map(p => tile('bio:' + p.key, p.name, portrait(p.key))))
    )
  }
  h.bio = id => {
    const p = profile(id)
    if (!p || !p.img) return
    const talk = ctx.ready && ctx.state.friends[id] ? primary('find:' + id, '街で会う', 'friend') : ''
    show(
      p.name,
      preview(portrait(id)) +
        info(stamp(cats[p.cat])) +
        text(p.summary) +
        note(p.catch) +
        actions(talk, diagnosisLink(houseFor(p.cat))),
      'library:' + p.cat
    )
  }
  h.app = () =>
    show(
      'スマホアプリ',
      subtitle('にゃっコレ') +
        wrap(
          'cards',
          ['home', 'deai', 'zukan'].map(
            (file, i) =>
              '<img loading="lazy" src="/assets/nyakkore-site/shot-' +
              file +
              '.webp" alt="' +
              ['ホーム', '出会い', '図鑑'][i] +
              '">'
          )
        ) +
        text('猫との出会いを集めて、自分だけの図鑑を作ろう。') +
        actions(link('https://apps.apple.com/jp/app/id6828308044', 'App Storeで見る', true))
    )
  h.sns = () =>
    show(
      '公式SNS',
      deck(
        link('https://www.instagram.com/mobby.official/', 'Instagram　@mobby.official', true),
        link('https://www.tiktok.com/@mobbyofficial', 'TikTok　@mobbyofficial', true)
      )
    )
  h.contact = () => {
    show(
      'お問い合わせ',
      '<form id="inquiry"><label>返信先のメールアドレス<input name="email" type="email" autocomplete="email" required maxlength="200" placeholder="name@example.com"></label><label>お問い合わせ内容<textarea name="message" rows="5" minlength="2" required maxlength="5000" placeholder="お問い合わせ内容を入力してください"></textarea></label><input name="hp" type="text" autocomplete="off" hidden><p class="note" role="status" id="contact-info"></p><button type="submit" class="action primary spread">送信する</button></form>' +
        links()
    )
    const form = $('#inquiry'),
      send = form.querySelector('button'),
      info = $('#contact-info')
    form.addEventListener('submit', async e => {
      e.preventDefault()
      if (send.disabled) return
      const data = Object.fromEntries(new FormData(form))
      data.message = data.message.trim()
      data.email = data.email.trim()
      if (data.message.length < 2) {
        info.textContent = 'お問い合わせ内容を2文字以上で入力してください。'
        return
      }
      send.disabled = true
      info.textContent = '送信中です。'
      try {
        const r = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        })
        const body = await r.json()
        if (!r.ok || !body.ok) throw Error('contact')
        if (form.isConnected)
          show(
            'お問い合わせ',
            blank('お問い合わせを受け付けました。') + actions(primary('close', '閉じる'))
          )
      } catch {
        info.textContent = '送信できませんでした。通信環境を確認し、時間をおいてもう一度お試しください。'
        send.disabled = false
      }
    })
  }
}
