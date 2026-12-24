import { openBrowserTown } from './browser-store.js'
import { importRuns } from './model.js'

const dbName = 'mobby-town-v1'
const prefix = 'mobby.town.arrival.'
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

export const requiresPersistentStorage = () => false

export async function openTown() {
  // Some WebKit builds leave IndexedDB writes pending for canvas Blobs.
  // Buffer new JPEGs before the transaction. Existing Blob records stay readable.
  const store = await openBrowserTown(dbName, { buffers: true })
  store.inbox = {
    read: arrivals,
    apply: importRuns,
    acknowledge(delivered) {
      for (const id of delivered) {
        try {
          localStorage.removeItem(prefix + id)
        } catch {}
      }
    }
  }
  return store
}
