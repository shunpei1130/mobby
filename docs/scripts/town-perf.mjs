import { environment } from './town-check.mjs'
import assert from 'node:assert/strict'
// These are Chrome viewport tests. They do not emulate phone hardware or Safari.
const env = await environment()
const samples = Number(process.argv[2] || 5),
  duration = Number(process.argv[3] || 60)
const median = a => a.slice().sort((a, b) => a - b)[Math.floor(a.length / 2)]
const sizes = [
  [390, 844, 3],
  [412, 915, 2.625]
]
async function run(width, height, deviceScaleFactor, last) {
  const { page, c } = await env.tab(true, { viewport: { width, height }, deviceScaleFactor })
  const cdp = await c.newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 80,
    downloadThroughput: 1250000,
    uploadThroughput: 1250000
  })
  await page.addInitScript(() => {
    const m = (window.measurement = {})
    function mark(t) {
      const anchors = document.querySelectorAll('#dock a')
      if (
        !m.links &&
        anchors.length === 5 &&
        [...anchors].every(el => {
          const r = el.getBoundingClientRect()
          return (
            r.width &&
            r.height &&
            el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
          )
        })
      )
        m.links = Math.round(performance.now())
      if (window.demo) {
        if (!m.ready) {
          m.ready = Math.round(performance.now())
          window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD' }))
        }
        if (window.demo.player.x > 0) {
          m.walk = Math.round(performance.now())
          window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyD' }))
          m.bytes = [
            ...performance.getEntriesByType('navigation'),
            ...performance.getEntriesByType('resource')
          ].reduce((a, b) => a + b.transferSize, 0)
          m.requests = performance.getEntriesByType('resource').length
          const r = window.demo.renderer,
            g = r.getContext()
          m.drawCalls = r.info.render.calls
          m.triangles = r.info.render.triangles
          m.buffer = [g.drawingBufferWidth, g.drawingBufferHeight]
          return
        }
      }
      requestAnimationFrame(mark)
    }
    requestAnimationFrame(mark)
  })
  await page.goto(env.base + '/?qa=1', { waitUntil: 'domcontentloaded', timeout: 30000 })
  await page.waitForFunction(() => window.measurement?.walk, undefined, { timeout: 25000 })
  const m = await page.evaluate(() => window.measurement)
  assert.ok(m.links > 0)
  assert.ok(m.bytes > 0)
  console.log(width, JSON.stringify(m))
  if (last && duration > 0) {
    await page.waitForTimeout(1100)
    const result = await page.evaluate(
      seconds =>
        new Promise(resolve => {
          const frames = [],
            w = window.demo
          let start,
            last,
            direction = null,
            turns = 0
          function tick(now) {
            if (!start) start = now
            if (last) frames.push(now - last)
            last = now
            const code = w.player.x > 1.66 ? 'KeyA' : w.player.x < -1.66 ? 'KeyD' : direction || 'KeyD'
            if (code !== direction) {
              if (direction) window.dispatchEvent(new KeyboardEvent('keyup', { code: direction }))
              window.dispatchEvent(new KeyboardEvent('keydown', { code }))
              direction = code
              turns++
            }
            if (now - start < seconds * 1000) return requestAnimationFrame(tick)
            window.dispatchEvent(new KeyboardEvent('keyup', { code: direction }))
            frames.sort((a, b) => a - b)
            const quant = p => +frames[Math.floor(frames.length * p)].toFixed(1)
            resolve({
              seconds,
              turns,
              frames: frames.length,
              fps: +((frames.length * 1000) / (now - start)).toFixed(1),
              medianMs: quant(0.5),
              p95Ms: quant(0.95),
              in33ms: +((100 * frames.filter(x => x <= 33.401).length) / frames.length).toFixed(2),
              calls: w.renderer.info.render.calls,
              triangles: w.renderer.info.render.triangles
            })
          }
          requestAnimationFrame(tick)
        }),
      duration
    )
    console.log(width, 'walking', JSON.stringify(result))
  }
  await c.close()
  return m
}
try {
  for (const args of sizes) {
    const rows = []
    for (let i = 0; i < samples; i++) rows.push(await run(...args, i === samples - 1))
    console.log(
      args[0],
      'median of',
      rows.length,
      JSON.stringify(
        Object.fromEntries(['links', 'ready', 'walk', 'bytes'].map(k => [k, median(rows.map(r => r[k]))]))
      )
    )
  }
  env.validate()
} finally {
  await env.finish()
}
