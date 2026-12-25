import assert from 'node:assert/strict'
import { environment } from './town-check.mjs'
import { requestItem } from '../town/model.js'
import { favorite } from '../town/residents.js'
import { entrance } from '../town/map.js'

const env = await environment()
let active
async function walk() {
  const { page, open, wait, click, snap, close, end, state, settled, run } = (active = await env.tab())
  const checkLandscapeHint = async (width, height, title) => {
    const portrait = page.viewportSize()
    const label = page.locator('#hint .offer strong')
    await label.waitFor({ state: 'visible' })
    assert.equal(await label.textContent(), title)
    await page.setViewportSize({ width, height })
    await page.waitForFunction(w => innerWidth === w && matchMedia('(orientation: landscape)').matches, width)
    // Use full-width kana, like the Japanese iPhone font, even on Windows with proportional Yu Gothic UI.
    const font = await page.addStyleTag({ content: '#hint .offer strong { font-family: Meiryo, "Hiragino Sans", monospace }' })
    const lines = await label.evaluate(el => Math.round(el.offsetHeight / parseFloat(getComputedStyle(el).lineHeight)))
    assert.equal(lines, 1, title + ' should fit on one line at ' + width + 'px')
    const hint = await page.locator('#hint').boundingBox()
    const dock = await page.locator('#dock').boundingBox()
    assert.ok(hint.y + hint.height <= dock.y || hint.x + hint.width <= dock.x, 'Hint overlaps the shortcuts')
    await page.locator('#hint .offer').tap({ trial: true })
    await page.locator('#hint .dismiss').tap({ trial: true })
    await font.evaluate(el => el.remove())
    await page.setViewportSize(portrait)
  }
  await page.clock.setFixedTime(new Date('2026-12-22T13:00:00+09:00'))
  await open()
  assert.equal(await page.locator('.tools button').count(), 2)
  assert.equal(await page.locator('#dock a').count(), 5)
  await click('dismissHint')
  await settled()
  await open()
  assert.equal(await page.locator('#hint').isVisible(), false)
  await click('menu')
  assert.equal(await page.locator('.rooms b').count(), 0)
  assert.equal(await page.locator('.tools [data-cmd="map"]').isVisible(), false)
  assert.equal(await page.locator('#body [data-cmd="settings"]').isVisible(), true)
  assert.match(await page.locator('#body .trail-card').innerText(), /雲の工房/)
  await click('guide')
  assert.equal(await page.locator('#body [data-cmd="map"]').count(), 0)
  assert.doesNotMatch(await page.locator('#body').textContent(), /Mで地図|Cで撮影|Bでもちもの/)
  await click('resumeHint')
  await wait(() => window.townTest.state.bag.cotton === 1)
  await wait(() => Math.abs(window.demo.zoom - 0.68) < 0.001)
  await snap('first-walk')
  await click('follow')
  await wait(() => window.townTest.state.bag.cotton === 2)
  await checkLandscapeHint(568, 320, 'クッションを作る')
  await checkLandscapeHint(720, 570, 'クッションを作る')
  await click('follow')
  await click('weave')
  await wait(() => window.townTest.edit?.name === 'building')
  assert.equal(await page.locator('.nudge:visible').count(), 0)
  await click('morePlacement')
  await click('tint:4')
  await click('morePlacement')
  await click('commit')
  await wait(() => window.demo.items.some(o => o.info.napping))
  await page.waitForTimeout(460)
  await snap('first-cushion')
  await click('follow')
  await wait(() => window.townTest.edit?.name === 'camera')
  await page.waitForTimeout(1100)
  await snap('nap-camera')
  await click('shutter')
  await click('saveShot')
  await wait(() => window.townTest.state.album.length === 1)
  await settled()
  const guest = (await state()).activity.cushion.friend
  assert.equal((await state()).album[0].subject, guest)
  await close()
  await checkLandscapeHint(667, 375, '話しかけてみる')
  await click('follow')
  await wait(() => window.townTest.edit?.lens?.progress === 1)
  await page.waitForTimeout(300)
  assert.equal(await page.locator('#sheet').isVisible(), false)
  assert.equal((await state()).friends[guest].points, 1)
  await snap('first-talk')
  await click('chatAsk')
  await page.waitForSelector('[data-cmd="reply:1"]')
  await click('reply:1')
  await wait(() => window.townTest.edit?.self)
  await page.waitForTimeout(240)
  await snap('first-answer')
  await wait(() => window.townTest.edit && !window.townTest.edit.self)
  await click('cancelMode')
  await wait(() => !window.demo.inConversation)
  await page.waitForTimeout(240)
  assert.equal(await page.locator('#pins .doorstep').count(), 1)
  assert.equal(await page.locator('.tools [data-cmd="map"]').isVisible(), true)
  await run('find:' + guest)
  await wait(() => window.townTest.edit?.lens?.progress === 1)
  assert.equal((await state()).friends[guest].points, 1)
  await page.keyboard.press('Escape')
  await wait(() => !window.demo.inConversation)
  await settled()
  await page.clock.setFixedTime(new Date('2026-12-23T09:50:00+09:00'))
  await open()
  assert.ok(await page.locator('#hint').isVisible())
  assert.equal(await page.locator('#hint strong').textContent(), 'お礼の手紙を読む')
  await click('follow')
  assert.ok(await page.locator('#sheet').isVisible())
  await close()
  await settled()
  await open()
  assert.equal(await page.locator('#hint').isVisible(), false)
  await end()
  console.log('PASS one-tap walk, dismissal, resume, craft, nap, picture, chat, next-day letter')
}

async function house() {
  const { page, open, wait, click, snap, close, end, state, settled, run } = (active = await env.tab())
  await open({ returning: true })
  const door = async () => (await state()).layout.find(o => o.id === 'home')
  const lot = await door()
  assert.equal(lot.area, 'plaza')
  assert.equal((await state()).layout.filter(o => o.id === 'home').length, 1)
  await page.locator('#pins .doorstep').tap()
  await wait(() => window.demo.area === 'room')
  await click('leaveHome')
  await wait(() => window.demo.area === 'plaza')
  await click('map')
  for (const [width,height] of [[390,844],[568,320],[320,568],[390,844]]) {
    await page.setViewportSize({width,height})
    await page.waitForTimeout(260)
    const clear = await page.locator('.trail-dot').evaluate(dot => {
      const a = dot.getBoundingClientRect(), frame = dot.parentElement.getBoundingClientRect()
      const inside = a.left > frame.left && a.right < frame.right && a.top > frame.top && a.bottom < frame.bottom
      return inside && [...document.querySelectorAll('.trail-pin span, .trail-pin svg')].every(el => {
        const b = el.getBoundingClientRect()
        return a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom
      })
    })
    assert.ok(clear, 'Player marker covers a name or icon at ' + width)
  }
  await click('mapDoor:room')
  await wait(() => window.demo.area === 'room')
  await click('homeStyle')
  await page.fill('#plate', '取り消し')
  await click('finishColor:5')
  await close()
  assert.deepEqual((await state()).home, { name: '自分の家', roof: 0, wall: 0, floor: 0 })
  await click('homeStyle')
  await page.fill('#plate', 'ましゅまろ荘')
  const sample = () => page.locator('.sample canvas').evaluate(c => c.toDataURL())
  const roof = await sample()
  await click('finishColor:1')
  assert.notEqual(await sample(), roof)
  await snap('house-roof')
  await click('finishTab:wall')
  const room = await sample()
  await click('finishColor:4')
  assert.notEqual(await sample(), room)
  await click('finishTab:floor')
  const floor = await sample()
  await click('finishColor:2')
  assert.notEqual(await sample(), floor)
  await snap('house-colors')
  await click('keepHome')
  await settled()
  assert.equal(await page.locator('#location').textContent(), 'ましゅまろ荘')
  await click('roomDecor')
  await click('layout:room')
  const bed = (await state()).layout.find(o => o.id === 'bed')
  await click('rearrange:' + bed.uid)
  await click('move:' + bed.uid)
  await click('nudge:east')
  await click('commit')
  await settled()
  assert.equal((await state()).layout.find(o => o.id === 'bed').x, Math.round((bed.x + 0.25) * 4) / 4)
  await open()
  assert.equal(await page.locator('.doorstep').textContent(), 'ましゅまろ荘')
  const appearance = { name: 'ましゅまろ荘', roof: 1, wall: 4, floor: 2 }
  assert.deepEqual((await state()).home, appearance)
  await click('menu')
  await click('build')
  await click('myHome')
  await click('move:' + lot.uid)
  await click('putAway:' + lot.uid)
  await settled()
  assert.equal((await state()).bag.home, 1)
  await run('go:garden')
  await run('place:home')
  await click('commit')
  await settled()
  const moved = await door()
  assert.equal(moved.area, 'garden')
  await run('visitItem:' + moved.uid)
  await wait(() => window.demo.area === 'room')
  assert.deepEqual((await state()).home, appearance)
  await page.waitForTimeout(500)
  await snap('house-room')
  await click('leaveHome')
  await wait(() => window.demo.area === 'garden')
  const point = await page.evaluate(() => window.demo.player)
  const outside = entrance(moved)
  assert.ok(Math.hypot(outside.x - point.x, outside.z - point.z) < 0.01)
  for (const [width, height] of [
    [1360, 864],
    [568, 320],
    [320, 568],
    [390, 844]
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(330)
    const covered = await page.evaluate(() => {
      const w = window.demo
      return [0.1, 1.21, 2.28].some(y => {
        const pt = w.project(w.player, y)
        return document.elementFromPoint(pt.x, pt.y) !== w.renderer.domElement
      })
    })
    assert.equal(covered, false, 'player hidden outside the door at ' + width)
  }
  assert.equal((await state()).layout.find(o => o.id === 'bed').x, Math.round((bed.x + 0.25) * 4) / 4)
  await end()
  console.log('PASS home entry, live preview, discard, save, furniture, storage, relocation and door')
}

async function conversation() {
  const { page, open, wait, click, snap, close, end, state, settled, run } = (active = await env.tab())
  await page.clock.setFixedTime(new Date('2026-12-22T14:00:00+09:00'))
  await open({ returning: true })
  await page.waitForFunction(() => !document.querySelector('#beacon').hidden)
  const rect = await page.locator('#beacon').boundingBox()
  await page.touchscreen.tap(rect.x + rect.width / 2, rect.y + 4)
  await wait(() => window.townTest.state.bag.cotton === 1)
  await run('find:g0')
  await wait(() => window.townTest.edit?.lens?.progress === 1)
  await page.waitForTimeout(350)
  const before = await page.evaluate(() => ({ ...window.demo.player }))
  const zoom = await page.evaluate(() => window.demo.zoom)
  await snap('conversation')
  await click('chatMemo')
  await close()
  await click('chatAsk')
  await click('reply:2')
  await wait(() => window.townTest.edit?.self)
  await wait(() => window.townTest.edit && !window.townTest.edit.self)
  await click('gift:g0')
  await close()
  assert.equal(await page.locator('#mode .speech').isVisible(), true)
  const request = requestItem(await state(), 'g0'),
    best = favorite('g0')
  await page.evaluate(
    ([req, best]) => {
      window.townTest.state.bag[req] = 2
      window.townTest.state.bag[best] = 2
    },
    [request, best]
  )
  await click('gift:g0')
  await click('give:' + best + ':g0')
  assert.equal((await state()).friends.g0.points, 3)
  await click('help:g0')
  await click('fulfill:g0')
  assert.equal((await state()).friends.g0.points, 5)
  assert.equal(await page.locator('.replies [data-cmd="gift:g0"]').count(), 0)
  await snap('chat-thank-you')
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [568, 320],
    [667, 375],
    [844, 390],
    [1280, 800]
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(590)
    const result = await page.evaluate(() => {
      const w = window.demo,
        lens = window.townTest.edit.lens
      const bubble = document.querySelector('.speech').getBoundingClientRect()
      const replies = document.querySelector('.replies').getBoundingClientRect()
      const problems = []
      if (bubble.top < -1 || bubble.left < -1 || bubble.right > innerWidth + 1)
        problems.push('bubble outside screen')
      if (replies.bottom > innerHeight + 1) problems.push('replies outside screen')
      for (const btn of document.querySelectorAll('.replies button')) {
        const r = btn.getBoundingClientRect()
        if (!btn.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
          problems.push('unreachable ' + btn.dataset.cmd)
      }
      const points = [lens.hero, lens.friend].map(actor => {
        const face = w.project(actor.position, 1.21)
        const head = w.project(actor.position, 2.31)
        const foot = w.project(actor.position, 0.1)
        if (
          face.x < innerWidth * 0.17 ||
          face.x > innerWidth * 0.83 ||
          head.y < bubble.bottom ||
          foot.y > replies.top
        )
          problems.push({ face, head, foot, bottom: bubble.bottom, controls: replies.top })
        return face
      })
      if (Math.abs(points[0].x - points[1].x) < Math.min(innerHeight, innerWidth) * 0.29)
        problems.push('too close')
      return problems
    })
    if ([320, 568, 1280].includes(width)) await snap('framing-' + width)
    assert.deepEqual(result, [], width + ' ' + JSON.stringify(result))
  }
  await click('cancelMode')
  await wait(() => !window.demo.inConversation)
  assert.deepEqual(await page.evaluate(() => ({ ...window.demo.player })), before)
  assert.equal(await page.evaluate(() => window.demo.zoom), zoom)
  await settled()
  await end()
  const reduced = (active = await env.tab(true, { reducedMotion: 'reduce' }))
  await reduced.open()
  await reduced.run('find:g0')
  await reduced.wait(() => window.townTest.edit?.lens?.progress === 1)
  assert.equal(await reduced.page.evaluate(() => window.demo.reduced), true)
  await reduced.page.keyboard.press('Escape')
  await reduced.wait(() => !window.demo.inConversation)
  await reduced.end()
  console.log(
    'PASS dialogue turns, close, gifts, requests, original camera, seven window sizes, reduced motion'
  )
}
async function journey() {
  const { page, open, wait, click, snap, close, end, state, settled, run } = (active = await env.tab())
  await open()
  assert.deepEqual(Object.keys((await state()).bag), ['thread'])
  assert.equal(await page.locator('#pins .doorstep').count(),0)
  assert.equal(await page.evaluate(()=>demo.items.filter(o=>o.info.type==='diagnosis').length),5)
  assert.equal(await page.locator('#dock a:visible').count(),5)
  await page.evaluate(()=>townTest.go('room'))
  assert.equal(await page.evaluate(()=>demo.area),'plaza')
  await page.keyboard.press('m')
  assert.equal(await page.locator('#heading').textContent(),'街の思い出')
  assert.equal(await page.locator('#body [data-cmd="map"]').count(),0)
  await close()
  await run('go:woods')
  assert.equal(await page.locator('#heading').textContent(),'街の思い出')
  await close()
  await click('menu')
  for (const [width,height] of [[320,568],[375,667],[390,844],[844,390]]) {
    await page.setViewportSize({width,height})
    await page.waitForTimeout(240)
    assert.ok(await page.locator('#body').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
    assert.equal(await page.locator('#body [data-cmd="myHome"]').count(),0)
    assert.equal(await page.locator('#body [data-cmd="bag"]').count(),0)
  }
  await page.setViewportSize({width:390,height:844})
  await close()
  await run('find:g0')
  await wait(()=>townTest.edit?.name==='chat' && demo.inConversation)
  assert.equal(await page.locator('#mode [data-cmd^="gift:"]').count(),0)
  await click('cancelMode')
  await wait(()=>!demo.inConversation)
  await settled()
  await open()
  await click('follow')
  await wait(()=>townTest.state.bag.cotton===1)
  await click('menu')
  await click('bag')
  assert.equal(await page.locator('#body [data-cmd="shop"]').count(),0)
  await close()
  // This player keeps collecting instead of crafting. The map should still open.
  await page.evaluate(async()=>{
    const { found }=await import('/town/model.js')
    const ctx=window.townTest
    while(ctx.state.points<18)found(ctx.state,'cotton')
    await ctx.save()
  })
  await open()
  assert.equal((await state()).bag.seed6,1)
  await click('map')
  assert.equal(await page.locator('[data-cmd="go:garden"]').count(),1)
  assert.equal(await page.locator('[data-cmd="go:woods"]').count(),0)
  assert.equal(await page.locator('.trail-pin').count(), 8)
  for (const [width, height] of [[320,568],[568,320],[390,844],[844,390]]) {
    await page.setViewportSize({width,height})
    await page.waitForTimeout(240)
    const clear = await page.locator('.trail-pin').evaluateAll(nodes => {
      const zones = nodes.map(el => el.getBoundingClientRect())
      return zones.every(a => a.width >= 44 && a.height >= 44 && zones.every(b =>
        a === b || a.right <= b.left || a.left >= b.right || a.top >= b.bottom || a.bottom <= b.top))
    })
    assert.ok(clear, 'Separate map targets at ' + width + 'x' + height)
  }
  await page.setViewportSize({width:390,height:844})
  await click('mapDoor:school')
  assert.equal(await page.locator('#heading').textContent(),'学校診断の家')
  await close()
  await click('menu')
  await click('playMenu')
  assert.equal(await page.locator('#body [data-cmd="seek:fish0"]').count(),0)
  assert.equal(await page.locator('#body [data-cmd="plots"]').count(),1)
  await snap('early-play-menu')
  await click('collection')
  assert.equal(await page.locator('#body .tabs button.active').getAttribute('data-cmd'),'collection:bug')
  assert.equal(await page.locator('#body [data-cmd="collection:fish"], #body [data-cmd="collection:clothes"]').count(),0)
  assert.equal(await page.locator('#body [data-cmd^="entry:bug"]').count(),6)
  await click('collection:material')
  await click('entry:thread')
  assert.doesNotMatch(await page.locator('#body').innerText(),/商店街|雲の庭/)
  await close()
  await end()
  console.log('PASS new town with five direct links, compact menu, alternate route, no locked gift or fishing actions')
}
const cases = { walk, journey, house, conversation }
try {
  const selected = process.argv.slice(2)
  for (const name of selected.length ? selected : Object.keys(cases)) {
    await cases[name]()
    env.validate()
  }
} catch (error) {
  try {
    await active.snap('guidance-error')
  } catch {}
  throw error
} finally {
  await env.finish()
}
