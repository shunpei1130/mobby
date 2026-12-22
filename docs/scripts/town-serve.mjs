import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { readFile, stat } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
const root = fileURLToPath(new URL('../', import.meta.url))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json'
}
// Used only by the demo server and the isolated static preview export.
function demoMarkup(staticPreview) {
  if (!staticPreview && !['127.0.0.1', 'localhost'].includes(location.hostname)) return
  const banner = document.createElement('div')
  banner.id = 'town-local-preview'
  banner.textContent = '試遊用　登録・LINE連携はデモです。架空の情報でお試しください。'
  banner.style.cssText =
    'text-align:center;color:#fff;background:#644731;font:600 12px/1.45 sans-serif;padding:7px 6px;position:relative;z-index:9000'
  document.body.prepend(banner)
  document.addEventListener('click', e => {
    const link = e.target.closest('#btnLineCheck')
    if (!link) return
    e.preventDefault()
    const retry = document.getElementById('btnResult')
    if (retry?.textContent.includes('LINEから戻ったら')) retry.click()
  })
  const observer = new MutationObserver(() => {
    const link = document.getElementById('btnLineCheck')
    if (!link?.href?.startsWith('https://liff.line.me/')) return
    link.href = '#demo'
    link.removeAttribute('target')
    link.textContent = '試遊用の確認をして結果を見る'
  })
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['href']
  })
}

export function demoPage(html, staticPreview = false) {
  const at = html.toLowerCase().lastIndexOf('</body>')
  if (at < 0) throw Error('Missing page body')
  return (
    html.slice(0, at) +
    '<script>(' +
    demoMarkup.toString() +
    ')(' +
    Boolean(staticPreview) +
    ')</script>' +
    html.slice(at)
  )
}

export function townServer({ demo = false } = {}) {
  return createServer(async (req, res) => {
    try {
      let uri = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
      if (!/^(?:127\.0\.0\.1|localhost)(?::\d+)?$/i.test(req.headers.host || '')) throw Error()
      if (
        demo &&
        req.method === 'POST' &&
        ['/api/lead', '/api/diagnosis', '/api/matsuru-friend'].includes(uri)
      ) {
        // No request data is kept. Other endpoints such as /api/contact never report success.
        req.resume()
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
        res.end(
          JSON.stringify(
            uri === '/api/matsuru-friend'
              ? { s: 'a'.repeat(32), liffId: 'mock-local', friend: true, demo: true }
              : { ok: true, success: true, demo: true }
          )
        )
        return
      }
      if (!['GET', 'HEAD'].includes(req.method) || /^\/api(?:\/|$)/i.test(uri)) {
        res.writeHead(405)
        res.end()
        return
      }
      if (uri.includes('\\') || uri.includes(':') || uri.startsWith('//')) throw Error()
      const offline = demo ? "default-src 'self' 'unsafe-inline' data: blob:; " : ''
      res.setHeader(
        'Content-Security-Policy',
        offline + "connect-src 'self' data: blob:; form-action 'self'"
      )
      res.setHeader('X-Content-Type-Options', 'nosniff')
      if (['/company', '/privacy', '/terms', '/tokusho'].includes(uri)) uri = '/legal' + uri + '.html'
      if (uri === '/img/fav.webp') uri = '/img/favicon/fav.webp'
      let file = path.resolve(root, '.' + uri)
      const rel = path.relative(root, file)
      if (
        path.isAbsolute(rel) ||
        rel.split(path.sep).some(segment => /^(?:\.|(?:node_modules|dist|api|scripts)$)/i.test(segment))
      )
        throw Error()
      if ((await stat(file)).isDirectory()) {
        if (!uri.endsWith('/')) {
          res.writeHead(302, { location: encodeURI(uri + '/') })
          res.end()
          return
        }
        file = path.join(file, 'index.html')
      }
      const mime = types[path.extname(file).toLowerCase()]
      if (!mime) throw Error()
      let bytes = await readFile(file)
      if (
        demo &&
        mime.startsWith('text/html') &&
        /^\/16(?:school|night|love|stan|renai)\/(?:index\.html)?$/.test(uri)
      ) {
        bytes = Buffer.from(demoPage(bytes.toString('utf8')))
      }
      if (/gzip/.test(req.headers['accept-encoding']) && /^text/.test(mime)) {
        bytes = gzipSync(bytes)
        res.setHeader('Content-Encoding', 'gzip')
      }
      res.writeHead(200, {
        'Content-Type': mime,
        'Cache-Control': 'no-cache',
        'Content-Length': bytes.length
      })
      res.end(req.method === 'HEAD' ? undefined : bytes)
    } catch {
      res.writeHead(404)
      res.end('Not found')
    }
  })
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 4297)
  townServer({ demo: process.argv.includes('--demo') }).listen(port, '127.0.0.1', () =>
    console.log('Mobby http://127.0.0.1:' + port + '/')
  )
}
