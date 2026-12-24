import { beginJourney } from './steps.js'
import { openTown, requiresPersistentStorage } from './store.js'
import { fresh, normalize, nextDay } from './model.js'
import { storageText } from './edition.js'
import { startLayout } from './layout.js'
import { $, actions, primary, text } from './ui.js'

export async function session(ctx) {
  const make = () => beginJourney(fresh(startLayout(), ctx.time))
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
    store?.close()
    // Never replace a failed native save with a fresh browser game.
    if (requiresPersistentStorage()) {
      const message = err.newer ? storageText.newer : storageText.unavailable
      throw Object.assign(new Error(message), { storage: true })
    }
    temporary = true
    store = null
    ctx.state = make()
    warn(storageText.where + 'では街を保存できません。再読み込みでやり直せます。')
  }
  ctx.store = store
  ctx.temporary = temporary
  ctx.save = function ({ photo = null, candidate = null, delivered = [] } = {}) {
    ctx.refresh?.()
    ctx.checkLevel?.()
    if (!store || locked) return Promise.resolve(false)
    // Take the snapshot synchronously, even if an earlier update is still pending.
    const snapshot = structuredClone(candidate || ctx.state)
    const ids = Array.from(delivered)
    pending = pending.then(async () => {
      if (locked) return false
      try {
        await store.save(snapshot, photo)
        if (ids.length) store.inbox.acknowledge(ids)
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
          warn(storageText.conflict)
          ctx.show(
            storageText.conflict,
            text(storageText.detail) +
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
    const queue = store?.inbox?.read() || []
    // New arrivals, souvenirs, rewards and the processed IDs become visible together.
    // Keep the queue intact on failure so the same run can be retried.
    const draft = queue.length ? structuredClone(ctx.state) : ctx.state
    const changed = nextDay(draft, ctx.time)
    const batch = queue.length ? store.inbox.apply(draft, queue) : { ids: [], messages: [] }
    const written =
      force || first || changed || batch.ids.length
        ? await ctx.save({ delivered: batch.ids, candidate: queue.length ? draft : null })
        : true
    if (changed && written) ctx.message('ポストに手紙が届いたよ。メニューから読んでね。')
    if (batch.messages.length && written) {
      if (ctx.world && !ctx.edit) ctx.rebuild()
      if (ctx.ready && !ctx.dialog.open && !ctx.edit) ctx.route('arrived')
      else ctx.refresh?.()
    }
    return written
  }
  ctx.handlers.retrySave = async () => {
    if (temporary || locked) {
      location.reload()
      return
    }
    if (await ctx.sync(false, true)) ctx.message(storageText.where + 'に保存しました')
  }
  await ctx.sync(true)
}
