import { ready, knownRecipe, unlocked, permits } from './steps.js'
import { community } from './edition.js'
import {
  icon,
  button,
  primary,
  small,
  tile,
  itemTile,
  row,
  tabs,
  wrap,
  actions,
  tiles,
  deck,
  blank,
  subtitle,
  note,
  text,
  info,
  stamp,
  preview,
  thumb,
  html
} from './ui.js'
import {
  kind,
  index,
  title,
  clothes,
  price,
  sellPrice,
  recipes,
  habitat,
  storeContents,
  allGoods,
  materials,
  shopStock,
  seasons,
  times
} from './goods.js'

import { buy, sell, craft, receive, earn, note as record } from './model.js'

const types = {
  all: 'すべて',
  material: '素材',
  furniture: '家具・建物',
  clothes: '服',
  seed: '種・苗',
  plant: '花・果物',
  fish: '魚',
  bug: '虫'
}
const shops = { stall: '空の屋台', catalog: '注文帳', tailor: '仕立て屋', florist: '花屋', decor: '家具屋' }
const resources = {
  cotton: ['plaza', 'lookout'], wood: ['woods'], pearl: ['beach', 'stroll'],
  thread: ['market', 'trip'], petal: ['plaza', 'garden', 'market', 'trip'],
  crystal: ['woods', 'trip', 'stroll', 'lookout'], shell: ['beach'], honey: ['garden', 'woods', 'trip']
}
const areas = {
  plaza: '広場', garden: '庭', market: '商店街', woods: 'わた雲の森', beach: '浜辺',
  trip: '雲の庭', stroll: '月明かりの小道', lookout: '見晴らし台'
}
const slot = id => (id.startsWith('hat') ? 'hat' : 'wrap')
export const wear = (s, id) => ({ ...s.worn, [slot(id)]: id })
export function inventory(ctx) {
  const s = ctx.state,
    h = ctx.handlers,
    { show, route, changed, close, message } = ctx
  let bagType = 'all',
    bookType = 'fish',
    shopId = 'stall',
    shopTab = 'daily'
  const quantity = id => s.bag[id] || 0
  const locations = id => {
    if (!resources[id]) return ''
    if (id === 'thread' && !unlocked(s, 'market')) return '広場（糸がなくなると現れるよ）'
    if (!permits(s, 'seek:' + id)) return '街が広がると拾えるよ'
    return resources[id].filter(area => unlocked(s, area)).map(area => areas[area]).join('、')
  }
  const habitatText = id => unlocked(s, 'trip') ? habitat(id) : habitat(id).replace('森・雲の庭', '森')
  const wearing = id => s.worn[slot(id)] === id
  const coins = () => info(stamp(s.coins.toLocaleString('ja-JP') + ' コイン', 'coin'))
  const goods = (ids, cmd, tag) => tiles(ids.map(id => itemTile(id, cmd + ':' + id, tag?.(id))))
  h.bag = t => {
    if (t && types[t]) bagType = t
    if (!ready(s, 27)) bagType = 'all'
    const list = Object.keys(s.bag)
      .filter(id => bagType === 'all' || kind(id) === bagType)
      .reverse()
    show(
      'もちもの',
      actions(
        small('craft', '工房', 'craft'),
        small('shop', 'お店', 'shop'),
        small('wardrobe', '着替え', 'dress')
      ) +
        (s.studio?.works.length || s.studio?.pending ? row('myWorks', '作品と本棚', icon('book'), s.studio.works.length + '点・持ち歩く、飾る、読む') : '') +
        (ready(s, 27) ? tabs('bag', types, bagType) : '') +
        (list.length
          ? goods(list, 'item', id => (wearing(id) ? '着用中' : '× ' + quantity(id)))
          : blank('今は空っぽ。散歩しながら探してみよう。')) +
        (ready(s, 23)
          ? info(stamp(s.coins + ' コイン', 'coin'), stamp('釣り竿・虫取り網・じょうろ', 'seed'))
          : note(ready(s, 18) ? '庭で虫取り網とじょうろを使えるよ。' : '広場で拾ったものを工房に持っていこう。')),
      'menu'
    )
  }
  h.item = id => {
    if (!s.bag[id]) return h.bag()
    const k = kind(id),
      value = sellPrice(id),
      canSell = value && (!wearing(id) || quantity(id) > 1)
    const buttons = []
    if (k === 'furniture') buttons.push(primary('place:' + id, 'ここに置く', 'home'))
    if (k === 'clothes') buttons.push(primary('wear:' + id, wearing(id) ? 'はずす' : '身につける', 'dress'))
    if (k === 'seed') buttons.push(primary('sowAt:' + id, '畑を選ぶ', 'seed'))
    if (k === 'material') buttons.push(primary('craft:' + id, '使えるレシピ', 'craft'))
    if (['material', 'plant', 'fish', 'bug'].includes(k))
      buttons.push(button('friends', '住民に会う', 'action', 'friend'))
    if (canSell) buttons.push(button('sell:' + id, value + ' コインで売る', 'action', 'coin'))
    const reward = id.startsWith('gift') || id.startsWith('bond')
    show(
      title(id),
      preview(thumb(id)) +
        info(stamp(types[k]), stamp('持ち物　' + s.bag[id] + '個')) +
        (reward ? note('住民との大切な記念品。売らずに街やお部屋に飾ってね。') : '') +
        (k === 'fish' || k === 'bug' ? note('見つかる場所　' + habitatText(id)) : '') +
        (k === 'material' ? note('見つかる場所　' + locations(id)) : '') +
        actions(buttons),
      'bag'
    )
  }
  h.sell = id => {
    const result = sell(s, id)
    if (result) changed(result, s.bag[id] ? 'item:' + id : 'bag')
  }
  h.wear = id => {
    if (!s.bag[id] || kind(id) !== 'clothes') return
    const off = wearing(id)
    if (off) delete s.worn[slot(id)]
    else s.worn = wear(s, id)
    ctx.dress()
    ctx.world.focus()
    ctx.world.pose('wave')
    changed(title(id) + (off ? 'を外したよ' : 'を身につけたよ'))
    setTimeout(() => {
      if (!ctx.edit) ctx.world.pose(null)
    }, 1600)
  }
  h.wardrobe = () => {
    const own = Object.keys(s.bag).filter(k => clothes[k])
    show(
      'もびりんのクローゼット',
      (own.length
        ? goods(own, 'wear', id => (wearing(id) ? 'はずす' : '着る'))
        : blank('お店で買った服や工房で作った服がここに並びます。')) +
        actions(button('shop', '服を見に行く', 'action', 'shop')),
      'bag'
    )
  }
  h.craft = material => {
    if (!ready(s, 13)) return s.bag.cushion ? h.item('cushion') : h.tourCraft()
    const now = Object.keys(recipes).filter(k => knownRecipe(s, k) && (!material || recipes[k][material]))
    const fabric = small('scrap', '余り布でしおりを作る', 'book')
    const canMake = k => Object.entries(recipes[k]).every(([part, n]) => quantity(part) >= n)
    now.sort((a, b) => Number(canMake(b)) - Number(canMake(a)))
    show(
      '雲の工房',
      (material ? info(stamp(title(material) + 'を使うレシピ')) : '') +
        (now.length
          ? goods(now, 'recipe', id => (canMake(id) ? '作れるよ' : '材料を見る'))
          : blank('この素材を使うレシピはまだないよ。')) +
        actions(
          material ? small('craft', 'すべてのレシピ') : fabric,
          small('shop:stall', '材料を買う', 'shop')
        ) +
        (!material ? note('しおりは材料がなくても作れるよ。') : '')
    )
  }
  h.scrap = () => {
    const id = 'bookmark'
    receive(s, id)
    s.paint = (s.paint || 0) + 1
    earn(s, 'scrap', id)
    changed(record(s, '余り布のしおりができた！'), 'item:' + id)
  }
  h.tourCraft = () => {
    if (!(s.bag.cotton >= 2 && s.bag.thread)) return h.recipe('cushion')
    show(
      '雲のクッション',
      preview(thumb('cushion')) +
        text('ふわふわのクッションを作って、モビーにお昼寝してもらおう。') +
        info(stamp('空のわた 2つ', 'cloud'), stamp('虹の糸 1本', 'craft')) +
        actions(primary('weave', '作って飾る', 'craft'), button('close', 'あとで')) +
        (!ready(s, 13) && !s.studio.first ? actions(button('weave:studios', '作って、新しいお店を選ぶ', 'action', 'stan')) +
          note('キーホルダーと雑誌。どちらかのお店が開くよ。') : ''),
      ''
    )
  }
  h.weave = next => {
    const made = craft(s, 'cushion')
    if (!made) return h.tourCraft()
    ctx.feedback?.('place')
    ctx.save()
    ctx.sound.reward()
    if (next === 'studios' && ready(s, 7)) h.makerDoors()
    else h.tourPlace()
  }
  h.recipe = id => {
    if (!recipes[id]) return
    const parts = Object.entries(recipes[id]),
      enough = parts.every(([part, n]) => quantity(part) >= n)
    show(
      title(id),
      preview(thumb(id)) +
        subtitle('必要な材料') +
        deck(
          parts.map(([part, n]) =>
            row(
              'seek:' + part,
              title(part),
              thumb(part),
              locations(part),
              '<span class="tag ' +
                (quantity(part) >= n ? 'good' : '') +
                '">' +
                quantity(part) +
                ' / ' +
                n +
                '</span>'
            )
          )
        ) +
        actions(
          primary('make:' + id, '作る', 'craft', !enough),
          small('stock:basic', '材料を買う', 'shop')
        ) +
        (!enough ? note('材料の名前を選ぶと拾いに行けるよ。') : ''),
      'craft'
    )
  }
  h.make = id => {
    const result = craft(s, id)
    if (!result) return message('材料が足りないみたい')
    ctx.feedback?.('place')
    changed(result, 'item:' + id)
  }
  h.shop = key => {
    if (key && shops[key]) {
      shopId = key
      shopTab = 'daily'
    }
    if (!s.built.includes(shopId) && !['stall', 'catalog'].includes(shopId)) shopId = 'stall'
    const all = storeContents(shopId, s.day, s.book)
    const ids =
      shopId !== 'stall'
        ? all
        : shopTab === 'basic'
          ? all.filter(k => materials[k])
          : shopTab === 'seeds'
            ? all.filter(k => kind(k) === 'seed')
            : shopStock(s.day)
    const available = { stall: '屋台', catalog: '注文帳' }
    for (const k of s.built) available[k] = shops[k]
    show(
      shops[shopId],
      coins() +
        tabs('shop', available, shopId) +
        (shopId === 'stall'
          ? tabs('stock', { daily: '今日の6品', basic: '素材', seeds: '種・苗' }, shopTab)
          : '') +
        (ids.length
          ? goods(ids, 'offer', id => price(id) + ' 枚')
          : blank('一度買った家具や服を、ここから注文できるよ。')) +
        actions(small('bag', '持ち物を売る', 'bag'), small('fitting', '無料試着', 'dress')) +
        note('コインは街の中でだけ使えます。')
    )
  }
  h.stock = t => {
    shopId = 'stall'
    shopTab = t
    h.shop()
  }
  h.offer = id => {
    if (!storeContents(shopId, s.day, s.book).includes(id)) return
    const cost = price(id),
      can = s.coins >= cost
    show(
      title(id),
      preview(thumb(id)) +
        info(
          stamp('価格　' + cost + '枚', 'coin'),
          stamp('所持　' + s.coins + '枚'),
          stamp('持っている数　' + quantity(id) + '個')
        ) +
        actions(
          primary('buy:' + id, '買う', 'coin', !can),
          clothes[id] ? button('try:' + id, '試着する', 'action', 'dress') : ''
        ) +
        (!can ? note('散歩中に見つけたものを拾ったり、写真を撮ったりするとコインが増えるよ。') : ''),
      'shop'
    )
  }
  h.buy = id => {
    const result = buy(s, id, shopId)
    if (result) changed(result, 'item:' + id)
    else message('品ぞろえとコインを確認してね。')
  }
  h.fitting = () =>
    show(
      '今日の試着室',
      note('服を選んで、もびりんに似合う組み合わせを探そう。') +
        goods(
          shopStock(s.day).filter(k => clothes[k]),
          'try',
          () => '無料で試着'
        ),
      'shop'
    )
  h.try = id => {
    if (!clothes[id]) return
    const outfit = wear(s, id)
    const w = ctx.world
    ctx.enter(
      'fitting',
      wrap('bubble', html(title(id)) + 'を試着中') +
        wrap(
          'bar',
          button('cancelMode', '脱ぐ'),
          primary('finishTry:' + id, '試着を記録', 'check'),
          button('returnShop', 'お店へ')
        ),
      {
        cleanup: () => {
          w.pose(null)
          ctx.dress()
        }
      }
    )
    w.dress(ctx.life.lookFor({ worn: outfit }))
    w.pose('wave')
    w.focus()
  }
  h.finishTry = id => {
    const outfit = wear(s, id)
    ctx.leave()
    const look = 'try:' + Object.values(outfit).sort().join('+')
    const points = earn(s, look, look, true)
    changed(points ? '試着を記録したよ。思い出 ＋' + points : 'この組み合わせは今日の記録にあるよ', 'shop')
  }
  h.returnShop = () => {
    ctx.leave()
    h.shop()
  }
  h.collection = t => {
    const list = { ...types }
    delete list.all
    if (!unlocked(s, 'market')) {
      delete list.clothes
      delete list.furniture
    }
    if (!unlocked(s, 'woods')) delete list.fish
    if (t && Object.hasOwn(list, t)) bookType = t
    if (!Object.hasOwn(list, bookType)) bookType = 'bug'
    const entries = Object.keys(allGoods).filter(id => {
      if (kind(id) !== bookType || /^(gift|bond)/.test(id)) return false
      if (s.seen.includes(id)) return true
      if (['fish', 'bug', 'material'].includes(bookType)) return permits(s, 'seek:' + id)
      if (bookType === 'plant' || bookType === 'seed')
        return unlocked(s, 'market') || s.seen.includes('seed' + index(id)) || id === 'plant5'
      return !id.startsWith('season') || ready(s, 44)
    })
    const known = entries.filter(k => s.seen.includes(k))
    show(
      '街の図鑑',
      tabs('collection', list, bookType) +
        info(stamp('発見　' + known.length + ' / ' + entries.length, 'book')) +
        tiles(
          entries.map(id => {
            const found = s.seen.includes(id)
            return tile(
              'entry:' + id,
              found ? title(id) : '？？？',
              found ? thumb(id) : '<span class="bignum">?</span>',
              found ? '記録を見る' : 'ヒント'
            )
          })
        ) +
        actions(small('friends', '出会った住民', 'friend'), small('souvenirs', '記念品', 'stan'))
    )
  }
  h.entry = id => {
    const active = s.seen.includes(id),
      type = kind(id)
    const detail = ['fish', 'bug'].includes(type)
      ? habitatText(id)
      : locations(id) ||
        {
          clothes: '屋台・仕立て屋・工房',
          seed: unlocked(s, 'market') ? '屋台・花屋' : '育てた花や果物を収穫すると、次の種や苗も手に入るよ。',
          plant:
            index(id) === 5 ? '花に水をあげると、まれに違う色が咲くよ。' : '畑に種や苗を植えて育てよう。',
          furniture: id.startsWith('season')
            ? '季節のお祭りに参加しよう。'
            : 'お店や工房、街づくりで探そう。'
        }[type]
    const records = Object.keys(s.observations)
      .filter(o => o.startsWith(id + '-'))
      .map(o => {
        const [, a, b] = o.split('-')
        return seasons[a] + 'の' + times[b]
      })
    show(
      active ? title(id) : '発見のヒント',
      (active ? preview(thumb(id)) : '') +
        text(detail || '街を歩いて探してみよう。') +
        (records.length ? note('観察した時間　' + records.join('、')) : '') +
        actions(
          quantity(id) ? button('item:' + id, 'もちものを見る', 'action', 'bag') : '',
          ['fish', 'bug', 'material'].includes(type)
            ? primary('seek:' + id, '探しに行く', 'walk')
            : button('shop:stall', '屋台を見る', 'action', 'shop')
        ),
      'collection'
    )
  }
  h.souvenirs = () => {
    const ids = s.seen.filter(k => /^(gift|bond)/.test(k))
    show(
      '住民との記念品',
      ids.length
        ? goods(ids, 'keepsake', id => (s.bag[id] ? '持っている' : '街に飾っている'))
        : blank(community.keepsakes),
      'collection'
    )
  }
  h.keepsake = id => {
    const item = s.layout.find(o => o.id === id)
    if (item) ctx.go(item.area)
    else h.item(id)
  }
}
