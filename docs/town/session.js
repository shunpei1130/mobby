import { arrivals, openTown } from './store.js'
import { fresh, normalize, importRuns, nextDay } from './model.js'
import { startLayout } from './layout.js'
import { $, actions, primary, text } from './ui.js'

export async function session(ctx) {
  const make = () => fresh(startLayout(), ctx.time)
  const status = $('#save-status')
  let store,
    first = false,
    pending = Promise.resolve(),
    locked = false,
    temporary = false
  function warn(str) {
    status.hidden = !str
    status.textContent = str
  }
  try {
    store = await openTown()
    ctx.state = await store.load(() => {
      first = true
      return make()
    }, normalize)
    if (store.recovered) warn('前回の記録から復旧しました')
  } catch (err) {
    temporary = true
    store?.close()
    store = null
    ctx.state = make()
    warn('このブラウザでは街を保存できません。再読み込みでやり直せます。')
  }
  ctx.store = store
  ctx.temporary = temporary
  ctx.save = function (delivered = [], photo = null, candidate = null) {
    ctx.refresh?.()
    ctx.checkLevel?.()
    if (!store || locked) return Promise.resolve(false)
    // Take the snapshot synchronously, even if an earlier update is still pending.
    const snapshot = structuredClone(candidate || ctx.state)
    const ids = Array.from(delivered)
    pending = pending.then(async () => {
      if (locked) return false
      try {
        await store.save(snapshot, ids, photo)
        if (candidate) {
          Object.assign(ctx.state, candidate)
          ctx.refresh?.()
          ctx.checkLevel?.()
        }
        if (first) {
          ctx.initialSave = true
          first = false
        }
        if (!store.recovered) warn('')
        return true
      } catch (e) {
        if (e.conflict) {
          locked = true
          warn('別のタブで街が更新されました')
          ctx.show(
            '別のタブで街が更新されました',
            text('先に保存したタブの街が残っています。この画面での変更は保存されません。') +
              actions(primary('retry', '新しい街を読み込む')),
            ''
          )
        } else {
          warn('保存できませんでした。空き容量を確認して、設定から再試行してください。')
        }
        return false
      }
    })
    if (candidate)
      ctx.committing = pending.finally(() => {
        ctx.committing = null
      })
    return pending
  }
  ctx.whenSaved = () => pending
  ctx.sync = async (init = false, force = false) => {
    if (locked || (document.hidden && !init)) return false
    if (ctx.committing) {
      await ctx.committing
      return ctx.sync(init, force)
    }
    const queue = store ? arrivals() : []
    // New arrivals, souvenirs, rewards and the processed IDs become visible together.
    // Keep the queue intact on failure so the same run can be retried.
    const draft = queue.length ? structuredClone(ctx.state) : ctx.state
    const changed = nextDay(draft, ctx.time)
    const batch = importRuns(draft, queue)
    const written =
      force || first || changed || batch.ids.length
        ? await ctx.save(batch.ids, null, queue.length ? draft : null)
        : true
    if (changed && written) ctx.message('ポストに手紙が届いたよ。メニューから読んでね。')
    if (batch.messages.length && written) {
      if (ctx.world && !ctx.edit) ctx.rebuild()
      if (written && ctx.ready && !ctx.dialog.open && !ctx.edit) ctx.route('arrived')
      else ctx.refresh?.()
    }
    return written
  }
  ctx.handlers.retrySave = async () => {
    if (temporary || locked) {
      location.reload()
      return
    }
    if (await ctx.sync(false, true)) ctx.message('このブラウザに保存しました')
  }
  await ctx.sync(true)
}
