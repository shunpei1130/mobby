import { environment } from './town-check.mjs'
import assert from 'node:assert/strict'
import { residents } from '../town/residents.js'
const env = await environment()
const pending = (k, i) => ({ id: i.toString(16).padStart(32, '0'), key: k, at: Date.now() + i })
async function queue(page, batch) {
  await page.evaluate(list => {
    for (const o of list) localStorage.setItem('mobby.town.arrival.' + o.id, JSON.stringify(o))
  }, batch)
}
async function recovery() {
  const { page, open, click, snap, c, run, state, settled } = await env.tab()
  await open({ returning: true })
  await run('scrap')
  await settled()
  await run('scrap')
  await settled()
  assert.equal((await state()).bag.bookmark, 2)
  await page.evaluate(async () => {
    const open = indexedDB.open('mobby-town-v1')
    await new Promise((resolve, reject) => {
      open.onsuccess = () => {
        const tx = open.result.transaction('town', 'readwrite')
        tx.objectStore('town').put({ rev: 44, value: { version: 1, settings: {} } }, 'current')
        tx.oncomplete = resolve
        tx.onabort = reject
      }
    })
  })
  await open()
  assert.equal((await state()).bag.bookmark, 1)
  assert.match(await page.locator('#save-status').innerText(), /復旧/)
  await run('scrap')
  await settled()
  await open()
  assert.equal((await state()).bag.bookmark, 2)
  const second = await c.newPage()
  await second.goto(env.base + '/?qa=1')
  await second.waitForFunction(() => window.townTest != null)
  await run('scrap')
  await settled()
  await second.evaluate(() => window.townTest.route('scrap'))
  await second.evaluate(() => window.townTest.whenSaved())
  assert.match(await second.locator('#save-status').innerText(), /別のタブ/)
  await second.close()
  await open()
  assert.equal((await state()).bag.bookmark, 3)
  await c.close()
  console.log('PASS recover previous generation, multi-tab stale write rejection')
}
async function failure() {
  for (const feature of ['storage', 'webgl']) {
    const { c, page, open, snap } = await env.tab()
    await c.addInitScript(f => {
      if (f === 'storage') {
        Object.defineProperty(window, 'indexedDB', {
          get() {
            throw new Error('blocked')
          }
        })
      } else {
        const orig = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          if (type.startsWith('webgl')) return null
          return orig.call(this, type, ...args)
        }
      }
    }, feature)
    await page.goto(env.base + '/?qa=1')
    await page.waitForSelector(feature === 'storage' ? '#save-status' : '#fallback')
    await snap('no-' + feature)
    assert.equal(await page.locator('#dock a:visible').count(), 5)
    if (feature === 'storage') await page.waitForFunction(() => window.townTest?.ready)
    await page.click('#menu')
    if (feature === 'storage') await page.click('[data-cmd=official]')
    assert.ok(await page.locator('[data-cmd=library]').isVisible())
    if (feature === 'storage')
      assert.ok(
        await page
          .locator('#save-status')
          .innerText()
          .then(x => x.includes('保存できません'))
      )
    await c.close()
  }
  const { page, c } = await env.tab(true, { javaScriptEnabled: false })
  await page.goto(env.base + '/')
  assert.equal(await page.locator('#dock a:visible').count(), 5)
  await c.close()
  console.log('PASS fallback without IndexedDB, WebGL or JavaScript')
}
async function community() {
  const { page, c, open, run, wait, close, state, settled, snap, click } = await env.tab(false)
  await page.goto(env.base + '/16stan/index.html?result=' + encodeURIComponent('こうはみ'))
  await page.waitForSelector('#btnStartFromShared')
  await open({ returning: true })
  assert.equal(Object.keys((await state()).friends).length, 3)
  const a = residents[65],
    b = residents[66]
  const one = pending(a.key, 1),
    repeat = pending(a.key, 2),
    other = pending(b.key, 3)
  await queue(page, [one])
  await open()
  await settled()
  let s = await state()
  assert.equal(s.bag.gift65, 1)
  assert.equal(s.friends[a.key].points, 0)
  await queue(page, [one, repeat, other])
  await open()
  await settled()
  s = await state()
  assert.equal(s.friends[a.key].points, 3)
  assert.equal(s.friends[b.key].points, 0)
  assert.equal(s.bag.gift65, 1)
  assert.equal(s.bag.gift66, 1)
  await close()
  await run('find:' + a.key)
  await wait(() => window.townTest.edit?.name === 'chat' && window.townTest.edit.lens.progress === 1)
  await page.waitForTimeout(320)
  assert.equal((await state()).friends[a.key].points, 4)
  await snap('resident-talk')
  await click('cancelMode')
  await wait(() => !window.demo.inConversation)
  await queue(page, [pending(a.key, 4), pending(a.key, 5)])
  await open()
  await close()
  await run('pair:' + a.key)
  await page.waitForTimeout(1600)
  await snap('together')
  await click('shutter')
  await click('saveShot')
  await wait(() => window.townTest.state.album.length === 1)
  await settled()
  await close()
  const others = residents.filter(p => p !== a && p !== b).map((p, i) => pending(p.key, 10 + i))
  await queue(page, others)
  await open()
  await settled()
  await close()
  s = await state()
  assert.equal(Object.keys(s.friends).length, 99)
  assert.equal(s.album[0].subject, a.key)
  assert.equal(Object.keys(s.done).length, 99)
  for (const p of residents) assert.equal(s.bag['gift' + p.index], 1)
  const checked = await page.evaluate(
    async ids => {
      const ctx = window.townTest
      const { populate } = ctx.life
      const indices = []
      for (const area of ['plaza', 'garden', 'woods', 'beach', 'market']) {
        ctx.go(area)
        const here = ids.filter(id => ctx.life.where(ctx.state, ctx.time, id) === area)
        const rendered = ctx.world.items.filter(o => o.info.type === 'resident')
        if (!here.length || rendered.length > 8) throw Error('population limit')
        indices.push(here.length)
        const last = here.at(-1)
        ctx.go(area, last)
        if (!ctx.world.items.some(o => o.info.type === 'resident' && o.info.id === last)) throw Error(last)
      }
      return indices
    },
    residents.map(p => p.key)
  )
  assert.equal(
    checked.reduce((a, b) => a + b, 0),
    96
  )
  await run('friends')
  await snap('neighbors-96')
  await close()
  await run('go:plaza')
  await page.waitForTimeout(440)
  await snap('crowd')
  await c.close()
  console.log(
    'PASS shared result ignored, new, repeated and different arrivals, visit, pair photo, 96 residents:',
    checked
  )
}
async function quota() {
  const { page, c, open, run, wait, close, state, settled, snap, click } = await env.tab()
  await open({ returning: true })
  const a = residents[65]
  const one = pending(a.key, 1)
  await queue(page, [one])
  const queued = () =>
    page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('mobby.town.arrival.')).length)
  // Trigger failure after preceding writes in the same transaction were enqueued.
  await page.evaluate(async () => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      if (this.name === window.failStore) throw new DOMException('Full', 'QuotaExceededError')
      return put.apply(this, arguments)
    }
    window.failStore = 'town'
    await window.townTest.sync()
  })
  assert.equal(await queued(), 1)
  assert.equal((await state()).friends[a.key], undefined)
  assert.match(await page.locator('#save-status').innerText(), /保存できません/)
  await page.evaluate(() => {
    window.failStore = 'albums'
  })
  await run('retrySave')
  await settled()
  assert.equal((await state()).friends[a.key].points, 0)
  assert.equal(await queued(), 0)
  await close()
  await settled()
  await run('camera')
  await click('shutter')
  await click('saveShot')
  await settled()
  assert.equal((await state()).album.length, 0)
  assert.equal((await state()).points, 0)
  await snap('quota')
  // The town metadata must not have been committed when the image write failed.
  await open()
  assert.equal((await state()).album.length, 0)
  assert.equal((await state()).bag.gift65, 1)
  assert.equal((await state()).friends[a.key].points, 0)
  await run('camera')
  await click('shutter')
  await click('saveShot')
  await wait(() => window.townTest.state.album.length === 1)
  await settled()
  assert.equal((await state()).points, 3)
  await c.close()
  console.log('PASS quarantine incomplete arrivals and album writes, retry once without data loss')
}
async function photoFormats() {
  const { page, c, open, run, click, wait, settled, state } = await env.tab()
  await open({ returning: true })
  await run('camera')
  await click('shutter')
  await click('saveShot')
  await wait(() => window.townTest.state.album.length === 1)
  await settled()
  const id = (await state()).album[0].id
  const inspect = async () => page.evaluate(async id => {
    const store = window.townTest.store
    const info = []
    for (const key of [id, 'tn-' + id]) {
      const image = await store.photo(key)
      const bytes = await image.arrayBuffer()
      const bitmap = await createImageBitmap(image)
      const digest = await crypto.subtle.digest('SHA-256', bytes)
      info.push([image.type, bitmap.width, bitmap.height, Array.from(new Uint8Array(digest))])
      bitmap.close()
    }
    return info
  }, id)
  const first = await inspect()
  assert.ok(first.every(([type, w, h]) => type === 'image/jpeg' && w > 0 && h > 0))
  await open()
  assert.deepEqual(await inspect(), first)
  // Recreate the old format only in this isolated Chromium test database.
  const buffered = await page.evaluate(async id => {
    const db = await new Promise((ok, fail) => {
      const request = indexedDB.open('mobby-town-v1')
      request.onsuccess = () => ok(request.result)
      request.onerror = () => fail(request.error)
    })
    const tx = db.transaction('albums', 'readwrite')
    const photos = tx.objectStore('albums')
    let count = 0
    const done = new Promise((ok, fail) => {
      tx.oncomplete = () => ok(count)
      tx.onabort = () => fail(tx.error)
    })
    for (const key of [id, 'tn-' + id]) {
      const request = photos.get(key)
      request.onsuccess = () => {
        if (request.result instanceof ArrayBuffer) {
          count++
          photos.put(new Blob([request.result], { type: 'image/jpeg' }), key)
        }
      }
    }
    db.close()
    return done
  }, id)
  assert.equal(buffered, 2)
  await open()
  assert.deepEqual(await inspect(), first)
  await run('camera')
  await click('shutter')
  await click('saveShot')
  await wait(() => window.townTest.state.album.length === 2)
  await settled()
  await open()
  assert.equal((await state()).album.length, 2)
  assert.deepEqual(await inspect(), first)
  await c.close()
  console.log('PASS full-size JPEG and thumbnail use buffers, reopen unchanged and coexist with old Blobs')
}
const checks = { community, recovery, failure, quota, photoFormats }
try {
  const args = process.argv.slice(2)
  for (const key of args.length ? args : Object.keys(checks)) {
    await checks[key]()
    env.validate()
  }
} finally {
  await env.finish()
}
