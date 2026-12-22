import { createHash } from 'node:crypto'
import { redis } from './_matsuru-redis.js'

export const signupText = 'モビーの街 事前登録'
const prefix = 'mobby:town:prereg:v1'
const hash = value => createHash('sha256').update(value).digest('hex')

// Retain a delivery address only for explicit requests. Never store quiz answers here.
export async function register(channel, address) {
  const record = JSON.stringify({ address, registeredAt: new Date().toISOString() })
  const result = await redis('HSETNX', prefix + ':' + channel, hash(address), record)
  if (result !== 0 && result !== 1) throw Error('Registration unavailable')
}

export async function allowEmailRequest(ip) {
  const key = prefix + ':limit:' + hash(ip) + ':' + Math.floor(Date.now() / 60000)
  const count = await redis('INCR', key)
  if (count === 1) await redis('EXPIRE', key, 120)
  return Number.isInteger(count) && count > 0 && count <= 15
}
