// Exercise every route with an independent state, no diagnoses or coins, and advancing local dates.
// The regular browser suite covers the gestures. Here we run the same game commands without rendering
// hundreds of repeated transitions or allocating hundreds of full-size photographs.
import { environment } from './town-check.mjs'
import assert from 'node:assert/strict'
const env = await environment()
try {
  const { open, page, end } = await env.tab()
  await open()
  const outcomes = await page.evaluate(async () => {
    const game = await import('/town/model.js')
    const { startLayout } = await import('/town/layout.js')
    const { inventory } = await import('/town/inventory.js')
    const { activitiesUI } = await import('/town/activities.js')
    const { shopStock, clothes } = await import('/town/goods.js')
    const { placementError, routes } = await import('/town/map.js')
    const paths = [
      '釣り',
      '採集',
      '栽培',
      'ものづくり',
      '買い物',
      '街づくり',
      '住民交流',
      '図鑑',
      'イベント',
      '写真',
      'おでかけ'
    ]
    const outcomes = []
    for (const path of paths) {
      const s = game.fresh(startLayout(), game.calendar(new Date(2026, 0, 1, 13)))
      s.coins = 0
      const ctx = {
        state: s,
        handlers: {},
        world: {},
        life: { burst() {} },
        leave() {},
        message() {},
        changed() {}
      }
      inventory(ctx)
      activitiesUI(ctx)
      const mat = s.layout.find(o => o.id === 'rug')
      const others = s.layout.filter(o => o.area === 'room' && o !== mat)
      let cell = 0
      const checkpoints = []
      let days = 0
      for (; days < 190 && s.points < 180; days++) {
        ctx.time = game.calendar(new Date(2026, 0, days + 1, 13))
        game.nextDay(s, ctx.time)
        const before = s.points
        switch (path) {
          case '釣り':
            game.found(s, 'fish1')
            break
          case '採集':
            game.found(s, 'cotton')
            break
          case '栽培':
            if (s.garden.length) game.harvest(s, 0)
            if (!s.garden.length) game.plant(s, 'seed0', 0)
            break
          case 'ものづくり':
            ctx.handlers.scrap()
            break
          case '買い物': {
            const id = shopStock(s.day).find(k => clothes[k])
            if (!id) throw Error('No free try-on')
            ctx.handlers.finishTry(id)
            const first = s.points
            ctx.handlers.finishTry(id)
            if (s.points !== first) throw Error('Duplicate fitting points')
            break
          }
          case '街づくり': {
            let item
            do {
              if (cell >= 28 * 24) throw Error('Not enough valid room layouts')
              item = { ...mat, x: ((cell % 28) - 14) * 0.25, z: (Math.floor(cell / 28) - 12) * 0.25 }
              cell++
            } while (placementError('room', others, item, null, s.points))
            game.commitLayout(s, item)
            break
          }
          case '住民交流':
            game.talk(s, 'g0')
            break
          case '図鑑':
            game.observe(s, 'bug0', ctx.time)
            break
          case 'イベント':
            game.seasonal(s, ctx.time.season)
            break
          case '写真':
            game.recordShot(s, 'p' + days, 'plaza', ctx.time.period, 'hero')
            break
          case 'おでかけ':
            for (let i = 0; i < 3; i++) ctx.encounter({ type: 'trail', id: 'trail' + i, name: '庭の目印' })
            break
        }
        for (const threshold of game.stages)
          if (before < threshold && s.points >= threshold) checkpoints.push(threshold)
        if (days % 20 === 0) game.normalize(structuredClone(s))
      }
      game.normalize(structuredClone(s))
      outcomes.push({
        path,
        points: s.points,
        days,
        checkpoints,
        guides: Object.keys(s.friends).length,
        exit: routes('plaza', s.points).at(-1).id,
        slots: game.buildingSlots(s),
        coins: s.coins
      })
    }
    return outcomes
  })
  assert.equal(outcomes.length, 11)
  for (const result of outcomes) {
    assert.deepEqual(result.checkpoints, [8, 30, 80, 180], result.path)
    assert.equal(result.slots, 3)
    assert.equal(result.exit, 'lookout')
    assert.equal(result.guides, 3)
    assert.equal(result.coins, result.points * 10)
  }
  console.log(
    'PASS 11 single-activity paths from zero coins to the lookout:',
    outcomes.map(o => o.path + ' ' + o.points).join(', ')
  )
  await end()
  env.validate()
} finally {
  await env.finish()
}
