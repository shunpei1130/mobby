import { allowEmailRequest, register, signupText } from './_town-registration.js'

let cachedLink
async function lineLink() {
  if (cachedLink?.until > Date.now()) return cachedLink.url
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN
  if (!token) throw Error('LINE unavailable')
  const response = await fetch('https://api.line.me/v2/bot/info', {
    headers: { Authorization: 'Bearer ' + token },
    redirect: 'error', signal: AbortSignal.timeout(5000)
  })
  if (!response.ok) throw Error('LINE unavailable')
  const { basicId } = await response.json()
  if (!/^@[a-z0-9._-]+$/i.test(basicId)) throw Error('LINE unavailable')
  const url = 'https://line.me/R/oaMessage/' + encodeURIComponent(basicId) + '/?' + encodeURIComponent(signupText)
  cachedLink = { url, until: Date.now() + 3600000 }
  return url
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  try {
    if (req.method === 'GET') {
      const url = await lineLink()
      res.setHeader('Cache-Control', 'public, max-age=600, s-maxage=3600')
      return res.status(200).json({ url })
    }
    if (req.method !== 'POST') return res.status(405).json({ ok: false })
    if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '') ||
        req.headers['sec-fetch-site'] === 'cross-site') return res.status(403).json({ ok: false })
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    if (req.body?.notify !== true || email.length > 254 ||
        !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) return res.status(400).json({ ok: false })
    const ip = (req.headers['x-vercel-forwarded-for'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim()
    if (!await allowEmailRequest(ip)) return res.status(429).json({ ok: false })
    await register('email', email)
    return res.status(200).json({ ok: true })
  } catch {
    return res.status(503).json({ ok: false })
  }
}
