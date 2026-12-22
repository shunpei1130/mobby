// Read the site's own illustration catalog at review size to compare with the 3D residents.
import { environment } from './town-check.mjs'
import { residents } from '../town/residents.js'
import assert from 'node:assert/strict'
const env = await environment()
try {
  const { page, open, snap } = await env.tab(false)
  await open()
  await page.evaluate(async list => {
    window.demo.stop()
    document.body.innerHTML =
      '<div id="gallery" style="background:white;display:grid;grid-template-columns:repeat(8,1fr);text-align:center"></div>'
    const root = document.querySelector('#gallery')
    for (const [index, item] of list.entries()) {
      const card = document.createElement('div')
      card.innerHTML =
        '<img src="/' +
        item.img +
        '" style="height:113px;width:152px;object-fit:cover;object-position:50% 45%;display:block"><small style="font-size:11px">' +
        index +
        '　' +
        item.name.replace('モビー', '') +
        '</small>'
      root.append(card)
    }
    await Promise.all([...document.images].map(img => img.decode()))
  }, residents)
  await page.setViewportSize({ width: 1280, height: 1690 })
  await snap('portraits')
  assert.equal(await page.locator('#gallery img').count(), 96)
} finally {
  await env.finish()
}
