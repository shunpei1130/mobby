import { environment } from './town-check.mjs'
import { profile } from '../town/residents.js'
import assert from 'node:assert/strict'
const demo = process.argv.includes('--demo')
const env = await environment({ demo })
let active
const names = process.argv.slice(2).filter(arg => arg !== '--demo')
async function test(entry) {
  const preview = entry === 'preview'
  const name = preview ? 'stan' : entry === 'female' ? 'school' : entry
  const { c, page, open, state, settled, snap } = (active = await env.tab())
  page.on('dialog', d => d.accept())
  const requests = []
  const link = 'https://line.me/R/oaMessage/%40test/?' + encodeURIComponent('モビーの街 事前登録')
  await page.route(env.base + '/api/town-registration', route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { url: link } })
    requests.push(route.request().postDataJSON())
    return route.fulfill({ json: { ok: true } })
  })
  const url = env.base + '/16' + name + '/index.html'
  if (name === 'stan' && !demo)
    await page.route(env.base + '/api/matsuru-friend', route => {
      const { action } = route.request().postDataJSON()
      const json =
        action === 'start' ? { s: 'a'.repeat(32), liffId: 'mock-local' } : { friend: true, preview }
      return route.fulfill({ json })
    })
  const completed = []
  for (let pass = 0; pass < 2; pass++) {
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    if (demo) assert.ok(await page.locator('#town-local-preview').isVisible())
    if (pass) {
      const reset =
        name === 'renai' ? '[data-love-reset]' : name === 'stan' ? '#btnResultRetry' : '#btnReset'
      await page.waitForSelector(reset, { state: 'attached' })
      await page.evaluate(selector => document.querySelector(selector).click(), reset)
    }
    await page.waitForSelector('#btnStart,[data-love-start],.button--primary.button--full')
    const queued = () =>
      page.evaluate(() =>
        Object.keys(localStorage)
          .filter(k => k.startsWith('mobby.town.arrival.'))
          .map(k => JSON.parse(localStorage.getItem(k)))
      )
    assert.deepEqual(await queued(), [])
    await page.evaluate(() =>
      document.querySelector('#btnStart,[data-love-start],.button--primary.button--full').click()
    )
    await page.waitForTimeout(120)
    if (name === 'school')
      await page.evaluate(
        female => document.querySelector(female ? '#btnFemale' : '#btnMale')?.click(),
        entry === 'female'
      )
    let total = 0
    for (let i = 0; i < 12; i++) {
      const count = await page.evaluate(() => {
        const selects = [...document.querySelectorAll('button.likert-btn,[data-love-answer]')]
        const byId = new Map()
        for (const el of selects) {
          const key = el.dataset.qid ?? el.dataset.q ?? el.dataset.loveAnswer
          if (!key) continue
          if (!byId.has(key)) byId.set(key, [])
          byId.get(key).push(el)
        }
        for (const [key, group] of byId) group.at(-1).click()
        const next = document.querySelector('#btnNext,#btnFinish,[data-love-page-next]')
        if (byId.size && next) next.click()
        return byId.size
      })
      total += count
      if (!count) break
      if (!i) assert.deepEqual(await queued(), [])
      await page.waitForTimeout(125)
    }
    await page.waitForTimeout(330)
    async function inspect() {
      console.log(
        name,
        total,
        await page.evaluate(() => ({
          text: document.body.innerText.slice(-280),
          fields: [...document.querySelectorAll('input,select,button')]
            .filter(a => a.offsetWidth && a.id !== 'navCharacters')
            .slice(-14)
            .map(a => a.id || a.name || a.dataset.age || a.className),
          state: Object.keys(localStorage)
            .map(k => [k.slice(0, 32), localStorage.getItem(k)?.includes('townRun')])
            .slice(0, 8)
        }))
      )
    }
    if (total !== (name === 'stan' ? 24 : 40)) await inspect()
    assert.equal(total, name === 'stan' ? 24 : 40)
    if (!(await queued()).length) {
      await page.evaluate(() => {
        const set = (selector, value) => {
          const el = document.querySelector(selector)
          if (!el) return
          el.value = value
          el.dispatchEvent(new Event('input', { bubbles: true }))
          el.dispatchEvent(new Event('change', { bubbles: true }))
        }
        set('#regName,[name="name"],[name="nickname"]', '動作確認')
        set('#regEmail,[name="email"]', 'local-test@example.invalid')
        const age = document.querySelector('select[name="age"]')
        if (age) set('select[name="age"]', age.options[3].value)
        const ages = document.querySelectorAll('[data-age]')
        if (ages.length) ages[Math.min(4, ages.length - 1)].click()
        for (const box of document.querySelectorAll('input[type=checkbox]')) if (!box.checked) box.click()
        document.querySelector('#btnGateGo,[data-love-gate-form] [type=submit]')?.click()
      })
      if (name === 'stan') {
        if (demo) {
          await page.getByText('試遊用の確認をして結果を見る', { exact: true }).click()
        } else
          await page.evaluate(() => {
            const link = document.querySelector('#btnLineCheck')
            link.addEventListener('click', e => e.preventDefault())
            link.click()
            document.querySelector('#btnResult').click()
          })
        await page.waitForSelector('#btnResultRetry')
      }
      await page.waitForTimeout(460)
    }
    const list = await queued()
    if (preview && !demo) {
      assert.deepEqual(list, [])
      assert.equal(
        await page.evaluate(() =>
          [...Object.values(localStorage), ...Object.values(sessionStorage)].some(v =>
            v.includes('townRun')
          )
        ),
        false
      )
      await c.close()
      console.log('preview ignored')
      return true
    }
    if (!list.length) {
      await inspect()
      await snap('entry-' + entry)
      await c.close()
      return false
    }
    assert.equal(list.length, 1)
    const a = list[0]
    if (pass) {
      assert.equal(a.key, completed[0].key)
      assert.notEqual(a.id, completed[0].id)
    }
    completed.push(a)
    assert.deepEqual(Object.keys(a).sort(), ['at', 'id', 'key'])
    assert.equal(
      a.key.split(':')[0],
      entry === 'female' ? 'school_f' : name === 'school' ? 'school_m' : name === 'renai' ? 'romance' : name
    )
    console.log('complete', entry, total, a.key, profile(a.key)?.name)
    assert.ok(profile(a.key))
    const card = page.locator('town-signup')
    await card.locator('.line').waitFor()
    assert.equal(await card.count(), 1)
    assert.equal(await card.locator('.line').getAttribute('href'), link)
    assert.equal(requests.length, pass)
    const input = card.locator('input')
    if (await input.isVisible()) await input.fill('signup@example.invalid')
    const email = await input.inputValue()
    await card.locator('button[type=submit]').click()
    await card.locator('.success').waitFor()
    assert.deepEqual(requests[pass], { email, notify: true })
    assert.equal(await page.locator('#mobby-town-return, .mobby-followup').count(), 0)
    await page.goto(env.base + '/')
    await page.waitForURL(env.base + '/')
    await page.waitForSelector('#sheet[open]')
    await snap((pass ? 'repeat-' : 'arrived-') + entry)
    assert.deepEqual(await queued(), [])
    await open()
    let s = await state()
    assert.equal(s.friends[a.key].points, pass * 3)
    assert.equal(s.bag['gift' + profile(a.key).index], 1)
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(320)
    await open()
    s = await state()
    assert.equal(s.friends[a.key].points, pass * 3)
    assert.equal(Object.keys(s.friends).length, 4)
    assert.deepEqual(Object.keys(s.done).sort(), completed.map(a => a.id).sort())
  }
  await c.close()
  return true
}
try {
  const unresolved = []
  for (const entry of names.length
    ? names
    : ['school', 'female', 'love', 'renai', 'night', 'stan', ...(demo ? [] : ['preview'])]) {
    if (!(await test(entry))) unresolved.push(entry)
  }
  console.log('Unresolved:', unresolved)
  assert.deepEqual(unresolved, [])
  env.validate()
} catch (err) {
  try {
    await active.snap('entry-error')
  } catch {}
  throw err
} finally {
  await env.finish()
}
