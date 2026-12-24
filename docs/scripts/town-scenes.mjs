import { environment } from './town-check.mjs'
import assert from 'node:assert/strict'
const env = await environment()
try {
  const { page, open, wait, c, snap, run } = await env.tab()
  await page.clock.setFixedTime(new Date('2026-04-19T12:37:00+09:00'))
  await open({ returning: true })
  await page.evaluate(() => {
    window.townTest.state.points = 180
  })
  const areas = process.argv.slice(2)
  for (const area of areas.length
    ? areas
    : ['room', 'loft', 'beach', 'woods', 'garden', 'market', 'trip', 'stroll', 'lookout', 'plaza']) {
    await run('go:' + area)
    await page.waitForTimeout(1190)
    const info = await page.evaluate(() => {
      const w = window.demo,
        c = window.townTest
      const r = w.renderer.info
      const list = w.items.filter(
        o => o.info.type === 'exit' || o.info.type === 'fish' || o.info.type === 'trail'
      )
      return {
        area: w.area,
        calls: r.render.calls,
        triangles: r.render.triangles,
        geometry: r.memory.geometries,
        textures: r.memory.textures,
        awaiting: !!c.dialog.open,
        reachable: list.map(({ info }) => {
          const result = w.goTo(info)
          w.cancel()
          return [info.id, result]
        })
      }
    })
    console.log(info.area, info.calls, info.triangles, info.geometry, info.textures)
    assert.equal(info.area, area)
    assert.equal(info.awaiting, false)
    assert.ok(
      info.reachable.every(a => a[1]),
      JSON.stringify(info.reachable)
    )
    await snap('scenery-' + area)
    env.validate()
  }
  if (!areas.length) {
    for (const [key, time] of [
      ['dawn', '2026-04-20T07:15:00+09:00'],
      ['sunset', '2026-09-23T17:18:00+09:00'],
      ['night', '2026-12-31T22:19:00+09:00']
    ]) {
      await page.clock.setFixedTime(new Date(time))
      await page.evaluate(async () => {
        const ctx = window.townTest
        ctx.time = (await import('/town/model.js')).calendar()
        ctx.go('plaza')
      })
      await page.waitForTimeout(1590)
      await snap('scenery-' + key)
    }
  }
  await c.close()
  env.validate()
} finally {
  await env.finish()
}
