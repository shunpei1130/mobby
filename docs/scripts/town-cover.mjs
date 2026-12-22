import { environment } from './town-check.mjs'
import sharp from 'sharp'
import { townAsset } from './town-output.mjs'
const env = await environment()
try {
  const shots = [
    ['cover', 1360, 864],
    ['cover-mobile', 720, 1474]
  ]
  const { page, open } = await env.tab(false)
  await page.clock.setFixedTime(new Date('2026-04-12T13:04:00+09:00'))
  for (const [name, width, height] of shots) {
    await page.setViewportSize({ width, height })
    await open()
    await page.evaluate(() => {
      const w = window.demo
      w.lighting(1)
      for (const child of document.querySelector('#town').children)
        if (child.id !== 'world') child.hidden = true
      document.querySelector('#toast').hidden = true
    })
    await page.waitForTimeout(420)
    const pic = await page.screenshot()
    const data = await sharp(pic).webp({ quality: 83 }).toBuffer()
    await townAsset(name + '.webp', data)
    console.log(name, data.length)
  }
} finally {
  await env.finish()
}
