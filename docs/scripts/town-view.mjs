import { environment } from './town-check.mjs'

const env = await environment()
try {
  for (const [name, width, height, deviceScaleFactor] of [
    ['desk', 1360, 864, 1],
    ['phone', 390, 844, 2]
  ]) {
    const { page, open, snap, end } = await env.tab(name === 'phone', {
      viewport: { width, height },
      deviceScaleFactor
    })
    await page.clock.setFixedTime(new Date('2026-04-18T13:04:00+09:00'))
    await open()
    await page.keyboard.press('Shift')
    await page.locator('.first-save').waitFor({ state: 'detached' })
    await page.waitForTimeout(425)
    await snap(name)
    console.log(name, await page.evaluate(() => window.demo.renderer.info.render))
    if (name === 'phone') {
      await page.evaluate(() => window.demo.focus())
      await page.waitForTimeout(2000)
      await snap('close')
    }
    await end()
  }
  env.validate()
} finally {
  await env.finish()
}
