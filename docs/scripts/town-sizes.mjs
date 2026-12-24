import { environment } from './town-check.mjs'
import assert from 'node:assert/strict'
const env = await environment()
try {
  const { c, page, open, click, snap, run } = await env.tab()
  await open({ returning: true })
  await page.waitForTimeout(1900)
  const cases = [
    [320, 568],
    [360, 640],
    [375, 667],
    [390, 844],
    [430, 932],
    [390, 550],
    [568, 320],
    [667, 375],
    [844, 390],
    [768, 1024],
    [1024, 768],
    [1280, 720],
    [1360, 864],
    [1536, 864],
    [1440, 900],
    [1920, 1080]
  ]
  const issues = []
  for (const [width, height] of cases) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(300)
    const report = await page.evaluate(() => {
      const problem = []
      const onPage = (x, y) => x > 0 && y > 0 && x < innerWidth && y < innerHeight
      const overlap = (a, b) => a.top < b.bottom && a.bottom > b.top && a.left < b.right && a.right > b.left
      const controls = [...document.querySelectorAll('#dock a, #hud button')].filter(e => e.offsetWidth)
      const door = document.querySelector('#pins .doorstep')
      if (!door?.offsetWidth) problem.push('missing home label')
      else {
        const box = door.getBoundingClientRect()
        for (const el of document.querySelectorAll('#dock, #dock h2, #hint')) {
          if (el.offsetWidth && overlap(box, el.getBoundingClientRect()))
            problem.push('home label behind ' + (el.id || el.tagName))
        }
        controls.push(door)
      }
      const marker = document.querySelector('#beacon')
      if (!marker.hidden) {
        const rect = marker.getBoundingClientRect()
        if (
          document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) !==
          window.demo.renderer.domElement
        )
          problem.push('marker blocked touch')
      }
      const logo = document.querySelector('#logo')
      for (const el of controls) {
        const r = el.getBoundingClientRect(),
          x = r.x + r.width / 2,
          y = r.y + r.height / 2
        if (!onPage(x, y) || !el.contains(document.elementFromPoint(x, y)))
          problem.push('hidden ' + (el.dataset.cmd || el.innerText))
        if (logo.offsetWidth && overlap(logo.getBoundingClientRect(), r))
          problem.push('logo-over-' + el.dataset.cmd)
      }
      const w = window.demo
      for (const { info } of w.items
        .filter(a => a.info.type === 'diagnosis')
        .concat([{ info: w.player }])) {
        const player = info === w.player
        const pt = w.project(info, player ? 1 : 2)
        const top = w.project(info, player ? 2.18 : 4.45)
        const foot = w.project(info, 0)
        if (!onPage(pt.x, pt.y) || !onPage(top.x, top.y)) problem.push('outside ' + info.id)
        for (const [name, p] of [
          ['head', top],
          ['face', pt],
          ['ground', foot]
        ]) {
          if (!player && name === 'ground') continue
          const occluder = [...document.querySelectorAll('#dock, #dock h2, #logo')].find(el => {
            const b = el.getBoundingClientRect()
            return b.left < p.x && p.x < b.right && b.top < p.y && p.y < b.bottom
          })
          if (occluder)
            problem.push((info.id || 'hero') + ' ' + name + ' behind ' + (occluder.id || occluder.tagName))
          const hover = document.elementFromPoint(p.x, p.y)
          if (hover !== w.renderer.domElement)
            problem.push(
              (info.id || 'hero') +
                ' ' +
                name +
                ' behind ' +
                (hover?.closest('button,a,h1,nav')?.dataset.cmd || hover?.id || hover?.nodeName)
            )
        }
      }
      if (document.documentElement.scrollWidth > innerWidth) problem.push('overflow')
      return problem
    })
    if (report.length) issues.push({ width, height, report })
    if (![360, 375, 844, 1024].includes(width)) await snap('size-' + width + 'x' + height)
  }
  console.log('Screen checks', cases.length, JSON.stringify(issues))
  for (const [width, height] of [
    [320, 568],
    [667, 375],
    [390, 844]
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(320)
    for (const key of [
      'menu',
      'map',
      'bag',
      'settings',
      'library',
      'build',
      'progress',
      'shop:stall',
      'guide',
      'album',
      'myHome',
      'homeStyle',
      'playMenu'
    ]) {
      await run(key)
      if (await page.locator('#sheet').isVisible()) {
        const overflow = await page.locator('#body').evaluate(e => e.scrollWidth - e.clientWidth)
        if (overflow > 1) issues.push({ width, height, key, overflow })
        if (key === 'menu') await snap('size-menu-' + width)
        await click('close')
      }
    }
  }
  await c.close()
  env.validate()
  assert.deepEqual(issues, [])
} finally {
  await env.finish()
}
