import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import vm from 'node:vm'
import { startLayout } from '../town/layout.js'
import * as M from '../town/model.js'
import {
  places,
  walkable,
  placementError,
  houses,
  routes,
  entrance,
  buildingNames,
  pathfind,
  startPoint
} from '../town/map.js'
import {
  allGoods,
  title,
  materials,
  fish,
  bugs,
  plants,
  furnishings,
  clothes,
  recipes,
  keepsakes,
  shopStock,
  price,
  sellPrice,
  candidates
} from '../town/goods.js'
import { residents, characters, dayArea, guides, profile, favorite } from '../town/residents.js'
import { sprites } from '../town/sprites.js'

const day = M.calendar(new Date(2026, 3, 2, 14, 53))
const start = () => M.fresh(startLayout(), day)
const fixture = n => n.toString(16).padStart(32, '0')
const load = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
const keys = obj => Object.keys(obj)

test('Initial town and 5 static links match all five houses', () => {
  const s = start()
  assert.equal(s.coins, 120)
  assert.equal(s.points, 0)
  assert.deepEqual(
    keys(s.friends),
    guides.map(g => g.key)
  )
  assert.equal(s.bag.thread, 1)
  assert.deepEqual(M.normalize(structuredClone(s)), s)
  const root = load('index.html')
  assert.equal(houses.length, 5)
  assert.deepEqual(
    [...root.matchAll(/href="\/(16[a-z]+)\/index\.html" data-diagnosis-item/g)].map(m => m[1]),
    houses.map(h => h.path)
  )
  for (const h of houses)
    assert.ok(load(h.path + '/index.html').includes('<script src="/town/passport.js" defer>'))
})
test('All 96 primary codes, images, stories and souvenirs are available', () => {
  assert.equal(residents.length, 96)
  for (const field of ['name', 'key', 'voice', 'gift', 'img', 'index']) {
    const list = residents.map(p => p[field])
    assert.equal(list.filter(v => v == null || v === '').length, 0, field)
    assert.equal(new Set(list).size, 96, field)
  }
  for (const p of residents) {
    assert.ok(existsSync(new URL('../' + p.img, import.meta.url)), p.img)
    assert.equal(p, profile(p.key))
    assert.equal(title('gift' + p.index), p.gift)
    assert.ok(materials[favorite(p.key)])
    for (let n = 0; n < 4; n++) assert.ok(places[dayArea(p.key, n, day.day)])
  }
  assert.equal(characters['romance:HLTC'].gift, '星の街灯')
  assert.equal(characters['school_f:がおみそ'].img.split('/').pop(), 'ortp2.webp')
})
test('The 96 resident codes and names match all six original result tables', () => {
  const sources = {
    school_m: '16school/index.html',
    school_f: '16school/index.html',
    love: '16love/chars.js',
    night: '16night/index.html',
    stan: '16stan/characters.js',
    romance: '16renai/assets/loveMobbyDiagnosis-DTWGxZc_.js'
  }
  for (const [cat, file] of Object.entries(sources)) {
    const src = load(file)
    let result
    if (cat === 'romance') {
      result = [...src.matchAll(/\*\*([HS][LF][TA][OC]):\s*([^*]+?)\*\*/g)]
    } else if (cat === 'stan') {
      result = [...src.matchAll(/"([ぁ-ゖ]{4})"\s*:\s*\{\s*displayName:\s*"([^"]+)"/g)]
    } else {
      const key = 'const CHARACTERS' + (cat === 'school_f' ? '_FEMALE' : '') + ' ='
      assert.notEqual(src.indexOf(key), -1)
      result = [
        ...src.slice(src.indexOf(key)).matchAll(/"([ぁ-ゖ]{4})"\s*:\s*\{\s*name:\s*"([^"]+)"/g)
      ].slice(0, 16)
    }
    const table = new Map(result.map(m => [m[1], m[2]]))
    assert.equal(table.size, 16, cat)
    for (const [code, name] of table) assert.equal(profile(cat + ':' + code)?.name, name, cat + ' ' + code)
  }
})
test('Only complete new answers yield minimal arrivals, including a resumed questionnaire', () => {
  const saved = new Map()
  const localStorage = { getItem: k => saved.get(k), setItem: (k, v) => saved.set(k, v) }
  const sandbox = { window: {}, crypto, localStorage, requestAnimationFrame: () => {} }
  vm.runInNewContext(load('town/passport.js'), sandbox)
  const pass = sandbox.window.MobbyTownPass
  const state = { profile: { email: 'test@example.invalid' }, answers: { Q1: 1, Q2: 6 } }
  const done = () => pass.complete(state, 'romance', 'HLTC', [{ id: 'Q1' }, { id: 'Q2' }])
  done()
  assert.equal(saved.size, 0)
  delete state.answers.Q2
  pass.answer(state)
  const old = state.townRun
  done()
  assert.equal(saved.size, 0)
  pass.answer(state)
  assert.equal(state.townRun, old)
  state.answers.Q2 = 7
  done()
  done()
  assert.equal(saved.size, 1)
  assert.deepEqual(keys(JSON.parse([...saved.values()][0])).sort(), ['at', 'id', 'key'])
  delete state.townRun
  pass.answer(state)
  assert.notEqual(state.townRun, old)
  pass.complete(state, 'romance', 'HLTC', ['Q1', 'Q2'])
  assert.equal(saved.size, 2)
})
test('Initial results, repeat, alternate result, deduplication and all 96 together', () => {
  const s = start()
  const a = residents[65],
    b = residents[66]
  const run = (n, p) => ({ id: fixture(n), key: p.key })
  const old = structuredClone(s)
  M.importRuns(s, [null, {}, run(0, guides[0]), { id: fixture(3), key: 'unsupported' }])
  assert.deepEqual(s, old)
  M.importRuns(s, [run(1, a), run(1, a)])
  assert.equal(s.bag.gift65, 1)
  assert.equal(s.friends[a.key].points, 0)
  M.importRuns(s, [run(2, a), run(3, b), run(2, a)])
  assert.equal(s.friends[a.key].points, 3)
  assert.equal(s.bag.gift65, 1)
  assert.equal(s.friends[b.key].points, 0)
  assert.equal(keys(s.friends).length, 5)
  const others = residents.filter(p => p !== a && p !== b).map((p, i) => run(4 + i, p))
  M.importRuns(s, others)
  assert.equal(keys(s.friends).length, 99)
  assert.equal(keys(s.done).length, 97)
  for (const p of residents) assert.equal(s.bag['gift' + p.index], 1)
  assert.deepEqual(s, M.normalize(structuredClone(s)))
  const snapshot = JSON.stringify(s)
  M.importRuns(s, others)
  assert.equal(JSON.stringify(s), snapshot)
})
test('Friendship for talking, favorite gifts, requests, birthdays, stories and keepsakes', () => {
  const s = start(),
    id = 'g0'
  M.talk(s, id)
  M.talk(s, id)
  assert.equal(s.friends[id].points, 1)
  M.receive(s, favorite(id), 2)
  assert.ok(M.deliver(s, id, favorite(id)))
  assert.equal(s.friends[id].points, 3)
  assert.equal(M.deliver(s, id, favorite(id)), false)
  const request = M.requestItem(s, id)
  M.receive(s, request)
  assert.ok(M.deliver(s, id, request, true))
  assert.equal(s.friends[id].points, 5)
  M.grow(s, id, 25)
  M.grow(s, id, 6)
  assert.equal(s.bag.bond96, 1)
  assert.deepEqual(s.stamps, [id])
  M.nextDay(s, { day: s.day + 754 })
  assert.equal(s.friends[id].points, 36)
  assert.equal(M.sell(s, 'bond96'), false)
})
test('First day, offline storage, next-day letter and no time travel duplication', () => {
  const s = start()
  M.found(s, 'cotton')
  M.found(s, 'cotton')
  assert.ok(M.craft(s, 'cushion'))
  assert.equal(M.craft(s, 'cushion'), false)
  const item = M.placed('cushion', 'plaza', 1.75, 5.7)
  assert.ok(M.commitLayout(s, item))
  assert.equal(s.points, 10)
  const old = s.points
  M.commitLayout(s, item)
  assert.equal(s.points, old)
  M.found(s, 'fish1')
  M.recordShot(s, '123', 'plaza', 1, 'hero')
  M.plant(s, 'seed0', 0)
  assert.ok(M.nextDay(s, { day: s.day + 1 }))
  assert.equal(s.letters.filter(l => l.gift).length, 4)
  const mail = s.letters.find(l => l.gift === 'thread')
  assert.equal(mail.from, 'わたぐもさん')
  assert.notEqual(mail.swatch, item.variant)
  assert.equal(M.claimMail(s, mail.id), true)
  assert.equal(M.claimMail(s, mail.id), false)
  assert.equal(s.bag.thread, 1)
  const snapshot = JSON.stringify(s)
  assert.equal(M.nextDay(s, { day: s.day - 4 }), false)
  assert.equal(M.nextDay(s, { day: s.day }), false)
  assert.equal(JSON.stringify(s), snapshot)
  assert.ok(M.storeItem(s, item.uid))
  assert.equal(s.bag.cushion, 1)
})
test('A visitor remembers the cushion and their present. Leap years keep birthdays on the same date.', () => {
  const s = start()
  const item = M.placed('cushion', 'garden', 1.51, 4.74, 0, 2)
  M.receive(s, 'cushion')
  M.commitLayout(s, item, 'g1')
  M.receive(s, 'shell')
  M.talk(s, 'g1')
  M.deliver(s, 'g1', 'shell')
  M.nextDay(s, { day: s.day + 1 })
  const mail = s.letters.find(l => l.cushion === item.uid)
  assert.equal(mail.from, 'つぼみさん')
  assert.notEqual(mail.swatch, item.variant)
  assert.ok(M.talk(s, 'g1').includes('さくら貝'))
  for (const p of residents) {
    const dates = [2027, 2028, 2029].map(year => {
      const day = Date.UTC(year, 0, 1) / 86400000
      return new Date((day + M.birthdayIn({ day }, p.key)) * 86400000).toISOString().slice(5, 10)
    })
    assert.equal(new Set(dates).size, 1)
  }
})
test('Water, non-wilting crops and seed recycling', () => {
  const s = start()
  assert.equal(M.plant(s, 'seed0', 0) !== false, true)
  assert.equal(M.plant(s, 'seed1', 0), false)
  assert.ok(M.water(s, 0))
  assert.equal(M.water(s, 0), false)
  assert.equal(M.harvest(s, 0), false)
  M.nextDay(s, { day: s.day + 1 })
  assert.equal(M.harvest(s, 0), false)
  M.nextDay(s, { day: s.day + 77 })
  assert.ok(M.harvest(s, 0))
  assert.equal(s.bag.seed0, 1)
  assert.equal(s.garden.length, 0)
  assert.equal(s.bag.plant0 || s.bag.plant5, 2)
})
test('Catalog, all 12 recipes, shop rotation, pricing and no double rewards for rebuys', () => {
  assert.deepEqual(
    [
      fish.length,
      bugs.length,
      plants.length,
      keys(materials).length,
      keys(furnishings).length,
      keys(clothes).length,
      keys(recipes).length,
      keepsakes.length
    ],
    [12, 12, 9, 8, 30, 18, 12, 4]
  )
  for (const id of keys(allGoods)) assert.ok(Number.isInteger(sprites[id]), id)
  const stock = new Set()
  for (let i = 0; i < 96; i++) {
    const goods = shopStock(day.day + i)
    assert.equal(new Set(goods).size, 6)
    goods.forEach(k => stock.add(k))
  }
  assert.equal(stock.size, 48)
  for (const [id, parts] of Object.entries(recipes)) {
    const t = start()
    for (let [k, n] of Object.entries(parts)) M.receive(t, k, n)
    assert.ok(M.craft(t, id), id)
    assert.equal(t.bag[id], 1)
    assert.ok(sellPrice(id) < Object.entries(parts).reduce((sum, [k, n]) => sum + n * price(k), 0))
  }
  const s = start()
  assert.ok(M.buy(s, 'thread', 'stall'))
  const points = s.points
  assert.ok(M.sell(s, 'thread'))
  assert.ok(M.buy(s, 'thread', 'stall'))
  assert.equal(s.points, points)
  assert.equal(M.buy(s, 'gift0', 'stall'), false)
  s.coins = 0
  assert.equal(M.buy(s, 'seed1', 'stall'), false)
  M.found(s, 'wood')
  assert.ok(s.coins > 0)
})
test('Seasons, clock, rare species and birthdays cover their whole calendars', () => {
  for (let i = 0; i < 12; i++)
    assert.equal(M.calendar(new Date(2026, i, 11)).season, [3, 3, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3][i])
  assert.deepEqual(
    [4, 5, 9, 10, 15, 16, 18, 19].map(h => M.calendar(new Date(2026, 1, 11, h)).period),
    [3, 0, 0, 1, 1, 2, 2, 3]
  )
  const all = new Set()
  for (let season = 0; season < 4; season++)
    for (const area of ['beach', 'woods', 'garden', 'plaza', 'trip'])
      for (const type of ['fish', 'bug']) {
        for (const id of candidates(type, area, { period: 3, season, weather: 2 })) all.add(id)
      }
  assert.equal(all.size, 24)
  assert.equal(candidates('fish', 'woods', { period: 1, weather: 0, season: 3 }).length, 3)
  const s = start()
  for (const p of residents) {
    const b = Array.from({ length: 365 }, (_, i) => M.birthday({ day: s.day + i }, p.key))
    assert.equal(b.filter(Boolean).length, 1)
  }
  for (let season = 0; season < 4; season++) {
    M.seasonal(s, season)
    M.seasonal(s, season)
    assert.equal(s.bag['season' + season], 1)
  }
})
test('Exploring, fishing, photos or conversations alone can reach 180 without a diagnosis', () => {
  for (const path of ['fish', 'photo', 'talk', 'observe']) {
    const s = start()
    s.coins = 0
    for (let d = 0; d < 184 && s.points < 180; d++) {
      if (path === 'fish') M.found(s, 'fish1')
      if (path === 'photo') {
        M.recordShot(s, 'photo' + d, 'plaza', 1, 'hero')
        assert.equal(M.recordShot(s, 'again' + d, 'plaza', 1, 'hero'), 0)
      }
      if (path === 'talk') M.talk(s, 'g0')
      if (path === 'observe') M.observe(s, 'bug1', day)
      M.nextDay(s, { day: s.day + 1 })
    }
    assert.ok(s.points >= 180, path)
    assert.equal(s.coins, s.points * 10)
    assert.equal(M.buildingSlots(s), 3)
    assert.equal(routes('plaza', s.points).at(-1).id, 'lookout')
    assert.equal(s.bag.plot8, 1)
    for (let shop of ['tailor', 'florist', 'decor']) {
      assert.ok(M.unlock(s, shop))
      assert.equal(M.unlock(s, shop), false)
    }
    assert.equal(keys(s.friends).length, 3)
    assert.equal(M.buildingSlots(s), 0)
  }
})
test('All spawn points, doors and routes are connected in both directions', () => {
  const s = start()
  for (const area of keys(places)) {
    const blocks = s.layout.filter(o => o.area === area)
    if (area === 'plaza') blocks.push(...houses)
    const destinations = [
      ...routes(area, Infinity),
      ...blocks
        .filter(o => buildingNames[o.id] || o.type === 'diagnosis')
        .map(o => ({ ...entrance(o), id: o.id }))
    ]
    const start = startPoint(area)
    assert.ok(walkable(area, blocks, start.x, start.z), area)
    for (const to of destinations)
      for (const from of [start, ...destinations]) {
        assert.ok(pathfind(area, blocks, from, to, 0.51), area + ' to ' + to.id)
      }
  }
})
test('Paths keep full clearance on diagonal steps and along the forest stream', async () => {
  const { streamX, clearStep } = await import('../town/map.js')
  const a = { x: 0, z: 0 },
    b = { x: 0.45, z: 0.45 }
  const obstacles = [{ x: -0.167, z: 0.389, r: 0.04 }]
  assert.equal(clearStep('plaza', obstacles, a, b), false)
  assert.equal(walkable('woods', [], streamX(-7), -7), false)
  const town = start()
  for (const area of keys(places)) {
    const blocks = town.layout.filter(o => o.area === area)
    if (area === 'plaza') blocks.push(...houses)
    for (const target of routes(area, Infinity)) {
      let prev = startPoint(area)
      for (const p of pathfind(area, blocks, prev, target, 0.51)) {
        for (let i = 1; i <= 80; i++)
          assert.ok(
            walkable(area, blocks, prev.x + ((p.x - prev.x) * i) / 80, prev.z + ((p.z - prev.z) * i) / 80),
            area + ' to ' + target.id
          )
        prev = p
      }
    }
  }
})
test('Protected doors, water and route obstruction checks', () => {
  const s = start()
  const blocks = [...houses, ...s.layout.filter(o => o.area === 'plaza')]
  const free = M.placed('lamp', 'plaza', -2, 2)
  assert.equal(placementError('plaza', blocks, free, startPoint('plaza')), '')
  for (const house of houses) {
    assert.ok(placementError('plaza', blocks, { ...free, ...entrance(house) }, startPoint('plaza')))
    assert.ok(placementError('plaza', blocks, { ...free, x: house.x, z: house.z }, startPoint('plaza')))
  }
  assert.ok(placementError('woods', [], { ...free, x: 3.56, z: -2.66 }, startPoint('woods')))
  assert.ok(placementError('room', [], M.placed('tailor', 'room', 1, 1), startPoint('room')))
  const exit = routes('plaza', Infinity).find(r => r.id === 'market')
  assert.ok(placementError('plaza', blocks, { ...free, x: exit.x, z: exit.z }, startPoint('plaza')))
})
test('Corrupt or unknown records cannot silently replace a healthy town', () => {
  assert.throws(() => M.normalize(null))
  for (const broken of [
    { paving: [] },
    { letters: [null] },
    { friends: {} },
    { album: [{}] },
    { bag: { thread: -1 } },
    { garden: [{}] },
    { arrivals: [{ id: '__proto__' }] }
  ]) {
    assert.throws(() => M.normalize({ ...start(), ...broken }))
  }
  assert.throws(() => M.normalize({ ...start(), version: 2 }))
  const s = start()
  s.layout.push({ id: 'not-real' })
  assert.throws(() => M.normalize(s))
})

test('Personal home is unique and has accessible doors. Save upgrades never move existing homes.', async () => {
  const { homeOptions, finishes } = await import('../town/finishes.js')
  const s = M.fresh(startLayout())
  assert.equal(s.layout.filter(o => o.id === 'home').length, 1)
  const home = s.layout.find(o => o.id === 'home')
  assert.equal(home.area, 'plaza')
  assert.equal(
    placementError(
      'plaza',
      [...houses, ...s.layout.filter(o => o.area === 'plaza' && o !== home)],
      home,
      startPoint('plaza')
    ),
    ''
  )
  assert.deepEqual(s.home, homeOptions())
  assert.deepEqual(
    Object.values(finishes).map(v => v.length),
    [6, 6, 6]
  )
  delete s.home
  delete s.tips
  Object.assign(home, { area: 'garden', x: 0, z: -5.3 })
  const upgraded = M.normalize(structuredClone(s))
  assert.deepEqual(upgraded.layout, s.layout)
  assert.deepEqual(upgraded.home, homeOptions())
  assert.deepEqual(upgraded.tips, {})
  upgraded.home = { name: '   ', roof: -1, wall: 8, floor: 2.8 }
  assert.deepEqual(M.normalize(upgraded).home, homeOptions())
  const style = homeOptions({ name: '  ましゅまろ荘  ', roof: 1, wall: 2, floor: 5 })
  assert.equal(style.name, 'ましゅまろ荘')
  upgraded.home = style
  assert.deepEqual(M.normalize(structuredClone(upgraded)).home, style)
})
test('A single suggestion adapts to supplies, a missing thread, a day off, arrivals and an occupied garden', async () => {
  const { recommendation } = await import('../town/welcome.js')
  const s = M.fresh(startLayout(), { day: 20600 })
  assert.equal(recommendation(s).cmd, 'seek:cotton')
  M.receive(s, 'cotton', 2)
  assert.equal(recommendation(s).cmd, 'tourCraft')
  delete s.bag.thread
  assert.equal(recommendation(s).cmd, 'seek:thread')
  s.noticed.dismissed = true
  assert.equal(recommendation(s), null)
  assert.equal(recommendation(s, true).cmd, 'seek:thread')
  s.tips.skipIntro = true
  M.nextDay(s, { day: s.day + 1 })
  assert.equal(recommendation(s).intro, undefined)
  s.noticed.followed = true
  assert.equal(recommendation(s), null)
  s.arrivals = ['g0']
  assert.equal(recommendation(s).cmd, 'arrived')
  s.arrivals = []
  s.garden = [{ plot: 0, n: 0, day: s.day - 2 }]
  s.noticed.followed = false
  for (const f of Object.values(s.friends)) f.birthday = s.day
  assert.equal(recommendation(s).cmd, 'plots')
})
