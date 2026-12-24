import { storageText } from './edition.js'
import { mobby } from './mobby.js'
import { dispose } from './primitives.js'
import { places } from './map.js'
import { profile } from './residents.js'
import { times } from './goods.js'
import { uid, recordShot } from './model.js'
import {
  $,
  actions,
  button,
  primary,
  small,
  wrap,
  tiles,
  info,
  stamp,
  html,
  note,
  text,
  blank,
  preview
} from './ui.js'

const aspects = [
  ['正方形', 1],
  ['縦長', 0.75],
  ['横長', 1.5]
]
const poses = { wave: '手を振る', jump: 'ジャンプ', sit: '座る', sleep: 'お昼寝', stand: 'そのまま' }
const toBlob = (canvas, quality) =>
  new Promise((resolve, reject) =>
    canvas.toBlob(
      blob => (blob ? resolve(blob) : reject(Error('写真を作れませんでした'))),
      'image/jpeg',
      quality
    )
  )
function frame(w, aspect) {
  const rect = w.renderer.domElement.getBoundingClientRect()
  const maxH = Math.max(150, rect.height - (rect.width > 680 ? 148 : 208))
  const size = Math.min(rect.width * 0.95, maxH * aspect),
    height = size / aspect
  const player = w.project(w.player, 1.05)
  const y = Math.max(18, Math.min(player.y - height * 0.5, maxH - height + 42))
  return { x: (rect.width - size) / 2, y, width: size, height }
}
async function picture(w, box, caption) {
  const src = w.renderer.domElement
  const d = src.width / src.clientWidth
  const out = document.createElement('canvas'),
    thumb = document.createElement('canvas')
  const ratio = Math.min(2, 1600 / Math.max(box.width, box.height))
  out.width = Math.round(box.width * ratio)
  out.height = Math.round(box.height * ratio)
  const c = out.getContext('2d')
  const sky = c.createLinearGradient(0, 0, 0, out.height)
  sky.addColorStop(0, w.skyColors[0])
  sky.addColorStop(1, w.skyColors[1])
  c.fillStyle = sky
  c.fillRect(0, 0, out.width, out.height)
  w.render()
  c.drawImage(src, box.x * d, box.y * d, box.width * d, box.height * d, 0, 0, out.width, out.height)
  if (caption) {
    const size = Math.max(15, Math.round(Math.min(out.width, out.height) * 0.042))
    c.font = '800 ' + size + 'px "Yu Gothic",sans-serif'
    c.textBaseline = 'middle'
    const width = c.measureText(caption).width
    c.fillStyle = '#ffffeae8'
    c.beginPath()
    c.roundRect(size * 0.61, out.height - size * 2.56, width + size * 1.39, size * 1.91, size)
    c.fill()
    c.fillStyle = '#54382c'
    c.fillText(caption, size * 1.307, out.height - size * 1.59)
  }
  thumb.width = 242
  thumb.height = Math.round((242 * out.height) / out.width)
  thumb.getContext('2d').drawImage(out, 0, 0, thumb.width, thumb.height)
  const [blob, thumbnail] = await Promise.all([toBlob(out, 0.93), toBlob(thumb, 0.76)])
  return { id: uid(), blob, thumbnail }
}
function label(shot) {
  const date = new Date(shot.day * 86400000)
  return (
    date.getUTCFullYear() +
    '年' +
    (date.getUTCMonth() + 1) +
    '月' +
    date.getUTCDate() +
    '日　' +
    places[shot.area] +
    'の' +
    times[shot.period]
  )
}
function download(blob, id) {
  const a = document.createElement('a'),
    url = URL.createObjectURL(blob)
  a.href = url
  a.download = 'mobby-' + id + '.jpg'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
export function camera(ctx) {
  const { world: w, handlers: h, state: s, mode, show, route, message } = ctx
  let format = 0,
    caption = true,
    photo = null,
    page = 0,
    pose = 'wave',
    lastSeat = null
  const paginated = 15
  function studio(id, seat = null, nap = null) {
    lastSeat = seat
    pose = seat?.pose || 'wave'
    const friend = id && s.friends[id]?.points >= 8 ? id : null
    if (friend) {
      ctx.go(ctx.life.where(s, ctx.time, friend), friend)
      w.cancel()
    }
    let clone,
      hidden,
      rect,
      restore,
      lens,
      compact = !!nap
    function controls() {
      if (compact)
        return (
          wrap('frame', '') +
          wrap(
            'bar',
            small('cancelMode', '戻る'),
            small('morePhoto', '撮影設定'),
            button('shutter', '撮る', 'small primary big', 'photo')
          )
        )
      return (
        wrap('frame', '') +
        wrap(
          'bar',
          small('cancelMode', '戻る'),
          small('aspect', aspects[format][0]),
          small('pose', poses[pose]),
          small('caption', caption ? '日付あり' : '日付なし'),
          nap ? '' : small('zoomOut', '遠く'),
          nap ? '' : small('zoomIn', '近く'),
          button('shutter', '撮る', 'small primary big', 'photo')
        )
      )
    }
    const edit = ctx.enter('camera', controls(), {
      companion: nap ? nap.guest.info.id : friend,
      nap: !!nap,
      pose,
      cleanup() {
        lens?.release()
        if (clone) dispose(clone.root)
        if (hidden) hidden.obj.visible = true
        if (restore) {
          Object.assign(w.player, restore)
          w.lift(0)
        }
        w.pose(null)
        w.centerOn(0)
      },
      frame(time, dt) {
        const next = frame(w, aspects[format][1])
        if (lens) {
          next.y = Math.max(8, (innerHeight - next.height - (compact ? 76 : 123)) * 0.5)
          lens.crop(next)
          mode.querySelector('[data-cmd=shutter]').disabled = lens.progress < 1
        }
        if (
          !rect ||
          rect.width !== next.width ||
          rect.height !== next.height ||
          Math.abs(rect.y - next.y) > 0.18 ||
          rect.x !== next.x
        ) {
          rect = next
          Object.assign(mode.querySelector('.frame').style, {
            left: rect.x + 'px',
            top: rect.y + 'px',
            width: rect.width + 'px',
            height: rect.height + 'px'
          })
        }
        if (clone) clone.animate(time, dt, false, pose)
      }
    })
    if (nap) {
      lens = w.converse(nap.guest, nap.bed)
      mode.querySelector('[data-cmd=shutter]').disabled = true
    }
    if (friend) {
      hidden = w.items.find(o => o.info.type === 'resident' && o.info.id === friend)
      if (hidden) hidden.obj.visible = false
      clone = mobby(w.root, ctx.life.lookFor(s, friend))
      const dir = w.player.x > 0 ? -1 : 1
      clone.root.position.set(w.player.x + dir * 1.824, 0, w.player.z - 0.12)
      clone.root.scale.setScalar(0.919)
      clone.root.rotation.y = -dir * 0.175
      w.centerOn(0.912 * dir)
      w.focus()
    }
    if (seat) {
      restore = { ...w.player }
      Object.assign(w.player, { x: seat.item.x, z: seat.item.z, a: seat.item.a })
      w.lift(seat.height)
    } else w.player.a = 0
    w.pose(pose)
    edit.expand = () => {
      compact = false
      edit.adjust()
    }
    edit.adjust = () => {
      rect = null
      edit.pose = pose
      mode.innerHTML = controls()
      w.pose(pose)
    }
    edit.take = async () => {
      if (!rect || edit.busy) return
      edit.busy = true
      try {
        const day = ctx.time.month + '月' + ctx.time.date + '日　' + places[w.area]
        const shot = await picture(w, rect, caption ? day : '')
        photo = {
          ...shot,
          area: w.area,
          period: ctx.time.period,
          subject: nap ? nap.guest.info.id : friend || 'hero',
          nap: !!nap
        }
        ctx.leave()
        showPreview(photo)
      } finally {
        edit.busy = false
      }
    }
  }
  h.napCamera = () => {
    const nap = s.activity.cushion,
      bed = nap && s.layout.find(o => o.uid === nap.uid)
    if (!bed) return h.camera()
    if (w.area !== bed.area) ctx.go(bed.area)
    const guest = w.items.find(o => o.info.type === 'resident' && o.info.id === nap.friend)
    if (!guest) return h.camera()
    format = 0
    studio('', null, { bed, guest })
  }
  h.morePhoto = () => ctx.edit?.expand?.()
  h.camera = () => studio('', ctx.edit?.seat)
  h.pair = id => studio(id)
  h.zoomIn = () => w.scaleZoom(w.zoom + 0.22)
  h.zoomOut = () => w.scaleZoom(w.zoom - 0.22)
  h.aspect = () => {
    format = (format + 1) % aspects.length
    ctx.edit?.adjust()
  }
  h.caption = () => {
    caption = !caption
    ctx.edit?.adjust()
  }
  h.pose = () => {
    const list = Object.keys(poses)
    pose = list[(list.indexOf(pose) + 1) % list.length]
    ctx.edit?.adjust()
  }
  h.shutter = () => ctx.edit?.take()
  function showPreview(shot, stored = false) {
    const url = URL.createObjectURL(shot.blob)
    const preview =
      '<img src="' +
      url +
      '" alt="モビーの街の記念写真" style="display:block;object-fit:contain;margin-inline:auto;border-radius:16px;max-width:100%;max-height:48dvh">'
    const peers = stored && s.album.some(a => a.id !== shot.id && a.area === shot.area)
    const buttons = stored
      ? (peers ? small('compareShot', '同じ場所を見比べる', 'photo') : '') + small('deleteShot', '削除')
      : ''
    const nativeShare = ctx.store?.sharePhoto
    const share =
      nativeShare ||
      (navigator.canShare &&
        navigator.canShare({ files: [new File([shot.blob], 'mobby.jpg', { type: 'image/jpeg' })] }))
    show(
      stored ? '思い出の写真' : '写真ができました',
      preview +
        (stored
          ? info(stamp(label(shot)), shot.subject !== 'hero' ? stamp(profile(shot.subject).name) : '')
          : actions(
              primary('saveShot', 'アルバムに残す', 'book'),
              button('redoShot', '撮り直す', 'action', 'photo')
            )) +
        actions(
          nativeShare ? '' : small('exportShot', '画像をダウンロード'),
          share ? small('shareShot', '共有する') : '',
          buttons
        ) +
        note('写真は' + storageText.where + 'にだけ保存されます。'),
      stored ? 'album' : '',
      () => URL.revokeObjectURL(url)
    )
  }
  h.redoShot = () =>
    photo?.nap ? h.napCamera() : studio(photo?.subject === 'hero' ? '' : photo?.subject, lastSeat)
  h.saveShot = async () => {
    if (!photo || photo.saving || s.album.some(a => a.id === photo.id)) return
    if (ctx.temporary) return message('保存が使えません。画像のダウンロードはできます。')
    photo.saving = true
    const shot = photo,
      candidate = structuredClone(s)
    const points = recordShot(candidate, shot.id, shot.area, shot.period, shot.subject)
    const good = await ctx.save({ photo: shot, candidate })
    shot.saving = false
    if (!good) return message('写真を保存できませんでした。空き容量を確認してください。')
    page = 0
    h.album()
    ctx.feedback?.('photo')
    ctx.sound.reward()
    message('アルバムに残したよ' + (points ? '　思い出 ＋' + points : ''))
  }
  h.exportShot = () => {
    if (photo?.blob) download(photo.blob, photo.id)
  }
  h.shareShot = async () => {
    if (!photo?.blob) return
    if (ctx.store?.sharePhoto) {
      try {
        await ctx.store.sharePhoto(photo.blob)
      } catch {
        message('共有シートを開けませんでした。もう一度試してね。')
      }
      return
    }
    const file = new File([photo.blob], 'mobby.jpg', { type: 'image/jpeg' })
    try {
      await navigator.share({ files: [file], title: 'モビーの街' })
    } catch (e) {
      if (e.name !== 'AbortError') message('共有できませんでした。ダウンロードをお試しください。')
    }
  }
  h.album = idx => {
    const urls = []
    let alive = true
    page = Math.min(Math.max(0, Math.ceil(s.album.length / paginated) - 1), Math.max(0, Number(idx || 0)))
    const rows = s.album.slice(page * paginated, (page + 1) * paginated)
    const cards = tiles(
      rows.map(o =>
        button(
          'viewShot:' + o.id,
          '<img style="object-fit:cover;width:100%;height:88px;border-radius:12px" alt="' +
            html(label(o)) +
            '" id="photo-' +
            html(o.id) +
            '"><span>' +
            html(places[o.area]) +
            '</span>',
          'tile'
        )
      )
    )
    show(
      'アルバム　' + s.album.length + '枚',
      (rows.length ? cards : blank('まだ写真はありません。撮った写真をここに残しておけます。')) +
        actions(
          page > 0 ? small('album:' + (page - 1), '前のページ') : '',
          primary('camera', '写真を撮る', 'photo'),
          s.album.length > (page + 1) * paginated ? small('album:' + (page + 1), '次のページ') : ''
        ),
      'menu',
      () => {
        alive = false
        urls.forEach(url => URL.revokeObjectURL(url))
      }
    )
    if (ctx.store)
      for (const o of rows) {
        ctx.store
          .photo('tn-' + o.id)
          .then(blob => {
            if (!alive || !blob) return
            const url = URL.createObjectURL(blob)
            urls.push(url)
            $('#photo-' + o.id).src = url
          })
          .catch(() => {})
      }
  }
  h.viewShot = async id => {
    const shot = s.album.find(o => o.id === id)
    if (!shot || !ctx.store) return
    const blob = await ctx.store.photo(id)
    if (!blob) return message('写真を読み込めませんでした。')
    photo = { ...shot, blob }
    showPreview(photo, true)
  }
  h.compareShot = async index => {
    if (!photo || !ctx.store) return
    const chosen = photo
    const samples = s.album.filter(a => a.id !== chosen.id && a.area === chosen.area)
    if (!samples.length) return
    const n = Number(index) || 0,
      peer = samples[n]
    if (!peer) return
    const blob = await ctx.store.photo(peer.id)
    if (!blob || !ctx.dialog.open || photo !== chosen) return
    const urls = [URL.createObjectURL(chosen.blob), URL.createObjectURL(blob)]
    const gallery = [chosen, peer].map(
      (a, i) =>
        '<figure><img src="' +
        urls[i] +
        '" alt="' +
        html(places[a.area]) +
        '"><figcaption>' +
        html(label(a)) +
        '</figcaption></figure>'
    )
    show(
      '同じ場所を見比べる',
      wrap('comparison', gallery) +
        actions(
          n > 0 ? small('compareShot:' + (n - 1), '新しい写真') : '',
          small('viewShot:' + peer.id, '下の写真を開く'),
          n + 1 < samples.length ? small('compareShot:' + (n + 1), '古い写真') : ''
        ),
      'viewShot:' + chosen.id,
      () => urls.forEach(url => URL.revokeObjectURL(url))
    )
  }
  h.deleteShot = () => {
    if (!photo) return
    show(
      'この写真を削除しますか？',
      text('アルバムから削除すると、この写真は戻せません。') +
        actions(
          button('confirmDelete', '削除する', 'action danger'),
          primary('viewShot:' + photo.id, '残す')
        ),
      'album'
    )
  }
  h.confirmDelete = async () => {
    if (!photo || photo.saving) return
    const candidate = structuredClone(s)
    candidate.album = candidate.album.filter(a => a.id !== photo.id)
    if (await ctx.save({ photo: { id: photo.id }, candidate })) {
      photo = null
      h.album()
      message('写真を削除しました')
    }
  }
}
