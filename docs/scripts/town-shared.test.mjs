import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { houses } from '../town/map.js'
import { residents } from '../town/residents.js'
import { keepsakes } from '../town/keepsakes.js'
import { fresh, importRuns, normalize } from '../town/model.js'

const root = new URL('../town/', import.meta.url)
const manifest = JSON.parse(readFileSync(new URL('town-shared.json', import.meta.url)))
const adapters = ['edition.js', 'model.js', 'roster.js', 'runtime.js', 'site.js', 'store.js']
const siteOnly = ['guide.js', 'passport.js', 'web.css']

test('every shipped town module or asset is classified exactly once', () => {
  const shipped = readdirSync(root).filter(name => /\.(js|css|webp)$/.test(name))
  assert.equal(manifest.schema, 1)
  assert.deepEqual([...manifest.files, ...adapters, ...siteOnly].sort(), shipped.sort())
})

test('shared modules use only other shared modules and the edition interfaces', () => {
  const allowed = new Set([...manifest.files, ...adapters])
  for (const name of manifest.files) {
    if (name.endsWith('.webp') || name === 'three.min.js') continue
    const source = readFileSync(new URL(name, root), 'utf8')
    assert.doesNotMatch(source, /診断|diagnose:|mobby\.online|mobby\.town\.arrival|capacitor:|mobbySimulator/i, name)
    for (const [, dep] of source.matchAll(/(?:from\s*|import\s*\(?\s*)['"]([^'"]+)['"]/g)) {
      assert.ok(dep.startsWith('./') && allowed.has(dep.slice(2)), name + ' -> ' + dep)
    }
  }
})

test('the five original doors and the 96 gift slots survive a Web save roundtrip', () => {
  assert.deepEqual(houses.map(h => h.path), ['16school', '16love', '16stan', '16renai', '16night'])
  assert.equal(keepsakes.length, 96)
  assert.equal(residents.length, keepsakes.length)
  const s = fresh()
  for (const [index, p] of residents.entries()) {
    const run = { id: index.toString(16).padStart(32, '0'), key: p.key }
    const second = { ...run, id: 'a' + run.id.slice(1) }
    importRuns(s, [run, run, second])
    assert.equal(s.bag['gift' + index], 1)
    assert.equal(s.friends[p.key].points, 3)
    assert.deepEqual([p.gift, p.voice], keepsakes[index])
  }
  const saved = JSON.parse(JSON.stringify(s))
  assert.deepEqual(normalize(structuredClone(saved)), saved)
  assert.equal(Object.keys(saved.done).length, 192)
  assert.equal(saved.letters.some(letter => letter.guest), false)
})
