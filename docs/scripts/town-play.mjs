import { environment } from './town-check.mjs'
import assert from 'node:assert/strict'
const env = await environment()
let active
try {
  const { page, c, open, click, close, snap, wait, run, state, settled } = (active = await env.tab())
  await page.clock.setFixedTime(new Date('2026-03-14T12:30:00+09:00'))
  await open({ returning: true })
  for (let i = 0; i < 4; i++) {
    const month = ['03', '06', '09', '12'][i]
    await page.clock.setFixedTime(new Date('2026-' + month + '-14T12:30:00+09:00'))
    await page.evaluate(async () => {
      window.townTest.time = (await import('/town/model.js')).calendar()
    })
    await run('events')
    await click('festival')
    await page.waitForTimeout(390)
    await snap('festival-' + i)
    await click('tune:2')
    await click('tune:0')
    await click('spark')
    assert.equal((await state()).bag['season' + i], 1)
    const p = (await state()).points
    await close()
    await run('festival')
    for (let j = 0; j < 3; j++) await click('spark')
    await close()
    assert.equal((await state()).points, p)
    assert.equal((await state()).bag['season' + i], 1)
  }
  await run('events')
  await click('melody')
  await page.waitForTimeout(712)
  await snap('chorus')
  await page.waitForTimeout(3930)
  await click('nextNote')
  for (let i = 0; i < 5; i++) {
    await page.waitForSelector('.note-key.lit')
    const key = await page.getAttribute('.note-key.lit', 'data-note')
    if (!i) {
      await click('tune:' + ((Number(key) + 1) % 3))
      assert.match(await page.locator('#cue').innerText(), /惜しい/)
    }
    await click('tune:' + key)
    await page.waitForTimeout(171)
  }
  await close()
  assert.equal((await state()).bag.thread, 2)
  await run('seek:fish0')
  await wait(() => document.querySelector('#sheet').open)
  await click('catch')
  await page.waitForTimeout(380)
  await snap('cast')
  await click('land')
  assert.equal((await state()).tasks.fish, undefined)
  await click('catch')
  await wait(() => window.townTest.edit?.ready)
  await snap('tug')
  await click('land')
  assert.equal((await state()).tasks.fish, 1)
  await close()
  await run('seek:bug1')
  await wait(() => document.querySelector('#sheet').open)
  await click('catch')
  await page.waitForTimeout(212)
  await snap('net')
  await click('land')
  await click('assistOne')
  assert.ok(Object.keys((await state()).bag).some(k => k.startsWith('bug')))
  await close()
  for (const [width, height] of [
    [320, 568],
    [667, 375]
  ]) {
    await page.setViewportSize({ width, height })
    await run('festival')
    await page.waitForTimeout(320)
    await snap('festival-' + width)
    await click('cancelMode')
    await run('seek:fish0')
    await wait(() => document.querySelector('#sheet').open)
    await click('catch')
    await page.waitForTimeout(330)
    await snap('rod-' + width)
    await click('autoCatch')
    await close()
  }
  await settled()
  await c.close()
  env.validate()
  console.log('PASS four seasons, daily melody, retry, assist and timed catches')
} catch (e) {
  try {
    await active.snap('play-error')
  } catch {}
  throw e
} finally {
  await env.finish()
}
