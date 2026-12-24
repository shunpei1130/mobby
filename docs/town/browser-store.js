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
// The browser and the standalone app preview have separate databases.
// Preserve existing Blob records while supporting WebKit's ArrayBuffer format.
export async function openBrowserTown(dbName, { buffers = false, protectDeletes = false } = {}) {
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
  async function save(snapshot, photo = null) {
    // Finish conversion before opening the transaction. WebKit can stall when
    // writing a Blob directly into a nonpersistent WebView database.
    const frame = buffers ? await photo?.blob?.arrayBuffer() : photo?.blob
    const preview = buffers ? await photo?.thumbnail?.arrayBuffer() : photo?.thumbnail
    const tx = db.transaction(['town', 'albums'], 'readwrite')
    const ready = txDone(tx)
    try {
      const table = tx.objectStore('town')
      const old = await query(table.get('current'))
      if ((old?.rev ?? 0) !== revision) {
        throw Object.assign(new Error('別のタブで街が更新されました'), { conflict: true })
      }
      // An archive can opt to invalidate rollbacks referencing a removed image.
      if (protectDeletes && photo && !photo.blob) table.put({ rev: revision + 1, value: snapshot }, 'previous')
      else if (old && !broken) table.put(old, 'previous')
      table.put({ rev: revision + 1, value: snapshot }, 'current')
      if (photo) {
        const album = tx.objectStore('albums')
        if (photo.blob) {
          album.put(frame, photo.id)
          if (preview) album.put(preview, 'tn-' + photo.id)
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
  }
  return {
    save,
    load,
    async photo(id) {
      const value = await read('albums', id)
      return value instanceof ArrayBuffer ? new Blob([value], { type: 'image/jpeg' }) : value
    },
    get recovered() {
      return broken
    },
    close: () => db.close()
  }
}
