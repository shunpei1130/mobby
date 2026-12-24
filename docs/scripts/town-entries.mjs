import { environment } from './town-check.mjs'
import assert from 'node:assert/strict'
import { houses } from '../town/map.js'

const env = await environment()
let active
async function entries() {
  const { c, page, open, click, close, wait, snap, settled } = (active = await env.tab())
  await open()
  await click('menu')
  await click('official')
  const routes = await page.locator('#body a').evaluateAll(list => list.map(el => el.getAttribute('href')))
  assert.deepEqual(routes, ['/terms', '/privacy', '/tokusho', '/company'])
  for (const path of routes) {
    const res = await c.request.get(env.base + path)
    assert.equal(res.status(), 200, path)
    assert.match(await res.text(), /<title>/i)
  }
  await close()
  await settled()
  for (const { path } of houses) {
    const url = '/' + path + '/index.html'
    const link = page.locator('#dock a[href="' + url + '"]')
    await link.tap()
    await page.waitForURL(env.base + url)
    await page.waitForFunction(() => window.MobbyTownPass?.answer != null)
    assert.equal(
      await page.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('mobby.town.arrival.'))),
      false
    )
    await page.goBack({ waitUntil: 'domcontentloaded' })
    await wait(() => !!window.townTest)
    assert.equal(await page.evaluate(() => window.townTest.state.points), 0)
  }
  await c.close()
  console.log('PASS legal pages and real taps on every shortcut with history navigation')
}
async function gestures() {
  const { c, page, open, click, run, close, wait, snap } = (active = await env.tab())
  await open({ returning: true })
  const client = await c.newCDPSession(page)
  const touch = (type, coords = []) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: coords.map(([x, y], id) => ({ x, y, id }))
    })
  const start = points => touch('touchStart', points),
    move = points => touch('touchMove', points),
    end = () => touch('touchEnd')
  await start([[198, 524]])
  await move([[268, 528]])
  await page.waitForTimeout(235)
  await end()
  await wait(() => Math.abs(window.demo.zoom - 0.68) < 0.001)
  assert.ok(await page.evaluate(() => window.demo.player.x > 0.25))
  await page.waitForTimeout(455)
  await start([
    [66, 474],
    [324, 474]
  ])
  await move([
    [123, 474],
    [267, 474]
  ])
  await move([
    [163, 474],
    [227, 474]
  ])
  await end()
  await wait(() => window.demo.zoom < 0.2)
  await start([
    [143, 493],
    [247, 493]
  ])
  await move([
    [72, 493],
    [318, 493]
  ])
  await end()
  await wait(() => window.demo.zoom > 0.61)
  assert.equal(await page.evaluate(() => window.townTest.state.bag.cotton || 0), 0)
  await click('overview')
  await wait(() => window.demo.zoom < 0.08)
  await page.waitForTimeout(255)
  const p = await page.evaluate(() => window.demo.project(window.demo.player, 1.22))
  await page.touchscreen.tap(p.x, p.y)
  await wait(() => window.townTest.edit?.name === 'touching' && window.demo.zoom > 0.93)
  await start([[155, 416]])
  await move([[270, 411]])
  await page.waitForTimeout(287)
  await snap('cheeks')
  await end()
  await click('cancelMode')
  await run('settings')
  await click('toggle:low')
  await click('toggle:still')
  await close()
  await wait(() => window.demo.reduced && window.demo.zoom === 0 && !window.demo.renderer.shadowMap.enabled)
  await page.keyboard.down('ArrowLeft')
  await page.waitForTimeout(447)
  await page.keyboard.up('ArrowLeft')
  assert.equal(await page.evaluate(() => window.demo.zoom), 0)
  await open()
  assert.ok(await page.evaluate(() => window.demo.reduced && !window.demo.renderer.shadowMap.enabled))
  await page.keyboard.press('KeyM')
  await wait(() => document.querySelector('#sheet').open)
  await page.keyboard.press('Escape')
  await wait(() => !document.querySelector('#sheet').open)
  await page.keyboard.press('KeyB')
  await wait(() => document.querySelector('#heading').textContent === 'もちもの')
  await close()
  await page.keyboard.press('KeyC')
  await wait(() => window.townTest.edit?.name === 'camera')
  await page.keyboard.press('Escape')
  await wait(() => !window.townTest.edit)
  await c.close()
  console.log('PASS drag, pinch in and out, cheeks, reduced motion, low graphics, keyboard shortcuts')
}
async function fallback() {
  const { page, c, open, run, snap, settled } = (active = await env.tab())
  await open({ returning: true })
  await run('scrap')
  await settled()
  await page.evaluate(() => window.demo.renderer.forceContextLoss())
  await page.waitForSelector('#fallback')
  assert.equal(await page.locator('#sheet').isVisible(), false)
  assert.equal(await page.locator('#dock a:visible').count(), 5)
  await snap('lost-context')
  await Promise.all([page.waitForEvent('load'), page.locator('#fallback button').tap()])
  await page.waitForFunction(() => window.townTest?.state.bag.bookmark === 1)
  await c.close()
  console.log('PASS WebGL context loss, diagnosis links and recovery of the stored town')
}
const checks = { entries, gestures, fallback }
try {
  const args = process.argv.slice(2)
  for (const key of args.length ? args : Object.keys(checks)) {
    await checks[key]()
    env.validate()
  }
} catch (e) {
  try {
    await active.snap('navigation-error')
  } catch {}
  throw e
} finally {
  await env.finish()
}
