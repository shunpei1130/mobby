import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { test } from 'node:test'
import handler from '../api/town-registration.js'
import webhook from '../api/line-ai/webhook.js'
import { signupText } from '../api/_town-registration.js'

Object.assign(process.env, {
  MATSURU_REDIS_REST_URL: 'https://redis.invalid', MATSURU_REDIS_REST_TOKEN: 'test',
  LINE_CHANNEL_SECRET: 'test', LINE_CHANNEL_ACCESS_TOKEN: 'test', MOBBY_LINE_AI_SECRET: 'test'
})
const entries = new Map(), replies = []
let unavailable = false, count = 0
global.fetch = async (url, options) => {
  if (url === 'https://api.line.me/v2/bot/info') return Response.json({ basicId: '@test' })
  if (url === 'https://api.line.me/v2/bot/message/reply') {
    replies.push(JSON.parse(options.body).messages[0].text)
    return Response.json({})
  }
  assert.equal(url, 'https://redis.invalid')
  const [cmd, key, field, record] = JSON.parse(options.body)
  if (cmd === 'INCR') return Response.json({ result: ++count })
  if (cmd === 'EXPIRE') return Response.json({ result: 1 })
  assert.equal(cmd, 'HSETNX')
  if (unavailable) return Response.json({ error: 'test' })
  if (entries.has(key + field)) return Response.json({ result: 0 })
  entries.set(key + field, JSON.parse(record))
  return Response.json({ result: 1 })
}
async function call(fn, body, headers = {}, method = 'POST') {
  const res = {
    setHeader() {}, status(code) { this.code = code; return this },
    json(data) { this.body = data; return this }
  }
  await fn({ body, method, headers: { 'content-type': 'application/json', ...headers } }, res)
  return res
}
test('Mobby talk link encodes the exact signup request', async () => {
  const res = await call(handler, null, {}, 'GET')
  assert.equal(res.body.url, 'https://line.me/R/oaMessage/%40test/?' + encodeURIComponent(signupText))
})
test('email opt-in, duplicate, failure and retry', async () => {
  const email = 'Test@example.invalid'
  assert.equal((await call(handler, { email })).code, 400)
  assert.equal((await call(handler, { email: 'bad', notify: true })).code, 400)
  assert.equal((await call(handler, { email, notify: true }, { 'sec-fetch-site': 'cross-site' })).code, 403)
  unavailable = true
  assert.equal((await call(handler, { email, notify: true })).code, 503)
  assert.equal(entries.size, 0)
  unavailable = false
  for (const address of [email, email.toLowerCase()]) {
    assert.equal((await call(handler, { email: address, notify: true })).body.ok, true)
  }
  assert.equal(entries.size, 1)
  assert.equal([...entries.values()][0].address, email.toLowerCase())
  count = 15
  assert.equal((await call(handler, { email, notify: true })).code, 429)
})
test('only signed private LINE requests get confirmation after storage', async () => {
  entries.clear()
  const body = JSON.stringify({ events: [{
    source: { type: 'user', userId: 'Utest' }, type: 'message', replyToken: 'reply',
    message: { type: 'text', text: signupText, id: '123' }
  }] })
  const headers = { 'x-line-signature': createHmac('sha256', 'test').update(body).digest('base64') }
  assert.equal((await call(webhook, body)).code, 401)
  assert.equal(replies.length, 0)
  unavailable = true
  await call(webhook, body, headers)
  assert.match(replies.pop(), /保存できません/)
  assert.equal(entries.size, 0)
  unavailable = false
  for (let i = 0; i < 2; i++) {
    assert.equal((await call(webhook, body, headers)).code, 200)
    assert.match(replies.pop(), /事前登録が完了/)
  }
  assert.equal(entries.size, 1)
  assert.equal([...entries.values()][0].address, 'Utest')
})
