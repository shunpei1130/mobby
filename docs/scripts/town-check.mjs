import { chromium } from 'playwright'
import { townServer } from './town-serve.mjs'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

export async function environment({ demo = false } = {}) {
  const server = townServer({ demo })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const base = 'http://127.0.0.1:' + server.address().port
  const dir = fileURLToPath(new URL('../dist/town-shots/', import.meta.url))
  await mkdir(dir, { recursive: true })
  const browser = await chromium.launch({ channel: process.env.TOWN_BROWSER || 'chrome' })
  const errors = [],
    bad = [],
    posted = []
  async function tab(mobile = true, extra = {}) {
    const c = await browser.newContext({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      hasTouch: mobile,
      isMobile: mobile,
      locale: 'ja-JP',
      timezoneId: 'Asia/Tokyo',
      ...extra
    })
    await c.route('**/*', r => {
      const req = r.request(),
        u = new URL(req.url())
      if (u.origin !== base) return r.abort()
      if (u.pathname.startsWith('/api/') || !['GET', 'HEAD'].includes(req.method())) {
        posted.push({ method: req.method(), path: u.pathname })
        if (demo) return r.continue()
        return r.fulfill({ json: { ok: true, success: true } })
      }
      return r.continue()
    })
    const page = await c.newPage()
    page.setDefaultTimeout(7500)
    page.on('pageerror', err => {
      errors.push(err.message)
      console.error(err.stack?.slice(0, 640))
    })
    page.on('response', r => {
      if (r.status() >= 400 && /\/town\//.test(r.url())) bad.push(new URL(r.url()).pathname)
    })
    const snap = async file =>
      page.screenshot({ path: dir + file + '.png', timeout: 22000, animations: 'disabled' })
    const state = () => page.evaluate(() => window.townTest.state)
    const click = async cmd => {
      const el = page.locator('[data-cmd="' + cmd + '"]:visible').last()
      await el.click({ timeout: 5000 })
    }
    const wait = async fn => page.waitForFunction(fn, null, { timeout: 9800 })
    const run = cmd => page.evaluate(s => window.townTest.route(s), cmd)
    const settled = () => page.evaluate(() => window.townTest.whenSaved())
    const pick = async (type, id, y = 1) => {
      const point = await page.evaluate(
        ([t, id, y]) => {
          const w = window.demo,
            o = w.items.find(v => v.info.type === t && v.info.id === id)
          if (!o) throw Error('Missing ' + t + ' ' + id)
          return w.project(o.info, y)
        },
        [type, id, y]
      )
      if (mobile) await page.touchscreen.tap(point.x, point.y)
      else await page.mouse.click(point.x, point.y)
    }
    const open = async ({ returning = false } = {}) => {
      await page.goto(base + '/?qa=1')
      await page.waitForFunction(() => !!window.townTest, null, { timeout: 13500 })
      if (returning) {
        // Store a pre-journey town, then reopen through the real migration path.
        await page.evaluate(async () => {
          const ctx = window.townTest
          const { receive } = await import('/town/model.js')
          delete ctx.state.journey
          for (const id of ['seed0', 'seed1', 'seed6']) if (!ctx.state.bag[id]) receive(ctx.state, id)
          if (!(await ctx.save())) throw Error('Could not prepare a returning player')
        })
        await page.reload()
        await page.waitForFunction(() => !!window.townTest, null, { timeout: 13500 })
      }
      await page.waitForTimeout(350)
    }
    const close = async () => {
      if (await page.locator('#sheet').isVisible()) await click('close')
    }
    const end = async () => {
      await settled()
      await c.close()
    }
    return { page, c, open, close, click, pick, wait, run, snap, state, settled, end }
  }
  function validate() {
    assert.deepEqual(errors, [])
    assert.deepEqual([...new Set(bad)], [])
  }
  return {
    tab,
    base,
    dir,
    browser,
    errors,
    bad,
    posted,
    validate,
    async finish() {
      await browser.close()
      server.close()
    }
  }
}
