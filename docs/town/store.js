const dbName = 'mobby-town-v1'
const prefix = 'mobby.town.arrival.'
const query = req =>
  new Promise((ok, fail) => {
    req.onsuccess = () => ok(req.result)
    req.onerror = () => fail(req.error)
  })
function txDone(tx) {
  return new Promise((ok, fail) => {
    tx.oncomplete = ok
    tx.onabort = () => fail(tx.error || new Error('書き込みを中止しました'))
  })
}
export function arrivals() {
  const list = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const name = localStorage.key(i)
      if (!name?.startsWith(prefix)) continue
      try {
        const data = JSON.parse(localStorage.getItem(name))
        if (/^[a-f0-9]{32}$/.test(data?.id) && name === prefix + data.id && Number.isFinite(data.at))
          list.push(data)
      } catch {}
    }
  } catch {}
  return list.sort((a, b) => a.at - b.at)
}
export async function openTown() {
  const request = indexedDB.open(dbName, 1)
  request.onupgradeneeded = () => {
    for (const name of ['town', 'albums']) request.result.createObjectStore(name)
  }
  const db = await query(request)
  db.onversionchange = () => db.close()
  const read = (store, key) => query(db.transaction(store).objectStore(store).get(key))
  let revision = 0,
    broken = false
  async function load(create, normalize) {
    const current = await read('town', 'current')
    revision = current?.rev ?? 0
    if (current)
      try {
        return normalize(current.value)
      } catch {
        /* validate the backup below */
      }
    const previous = await read('town', 'previous')
    if (!current && !previous) return create()
    if (!previous) throw new Error('記録を開けません')
    broken = true
    return normalize(previous.value)
  }
  async function save(snapshot, delivered = [], photo = null) {
    const tx = db.transaction(['town', 'albums'], 'readwrite')
    const ready = txDone(tx)
    try {
      const table = tx.objectStore('town')
      const old = await query(table.get('current'))
      if ((old?.rev ?? 0) !== revision) {
        throw Object.assign(new Error('別のタブで街が更新されました'), { conflict: true })
      }
      if (old && !broken) table.put(old, 'previous')
      table.put({ rev: revision + 1, value: snapshot }, 'current')
      if (photo) {
        const album = tx.objectStore('albums')
        if (photo.blob) {
          album.put(photo.blob, photo.id)
          if (photo.thumbnail) album.put(photo.thumbnail, 'tn-' + photo.id)
        } else {
          album.delete(photo.id)
          album.delete('tn-' + photo.id)
        }
      }
      await ready
    } catch (error) {
      // A synchronous put() error must also roll back the writes already queued.
      try {
        tx.abort()
      } catch {}
      await ready.catch(() => {})
      throw error
    }
    revision++
    broken = false
    for (const id of delivered) {
      try {
        localStorage.removeItem(prefix + id)
      } catch {}
    }
  }
  return {
    save,
    load,
    photo: id => read('albums', id),
    get recovered() {
      return broken
    },
    close: () => db.close()
  }
}
