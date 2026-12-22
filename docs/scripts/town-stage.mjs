// Build the static phone demo in an isolated temporary directory. This command
// never deploys it, copies API handlers, or changes any served file in the repo.
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { residents } from '../town/residents.js'
import { demoPage } from './town-serve.mjs'

const site = fileURLToPath(new URL('../', import.meta.url))
const from = name => path.join(site, name)
const sections = ['16school', '16love', '16renai', '16night', '16stan']
const folders = [
  ...sections,
  'shared',
  'glassmorphism.css',
  'img',
  'legal',
  'assets/nyakkore-site',
  'assets/mobby-guide/characters',
  'carousel/after',
  'manga-flow.html',
  'manga/com'
]
const tracked = execFileSync('git', ['-C', site, 'ls-files', '-z', '--', ...folders], { encoding: 'utf8' })
const files = new Set(
  tracked
    .split('\0')
    .filter(
      name =>
        !/(?:^|\/)(?:node_modules|dist|api|mama|buy|scripts)\//.test(name) &&
        (/\.(?:webp|png|jpg|css|js)$/.test(name) ||
          /^(?:16\w+\/index|legal\/\w+|manga-flow)\.html$/.test(name))
    )
)
files.add('index.html')
files.add('town/index.html')
for (const name of fs.readdirSync(from('town')))
  if (/^[\w.-]+\.(?:webp|css|js)$/.test(name)) files.add('town/' + name)
for (const { img } of residents) if (!files.has(img)) throw Error('Missing portrait ' + img)

const config = JSON.parse(fs.readFileSync(from('vercel.json'), 'utf8'))
const rewrites = config.rewrites.filter(
  r =>
    r.destination.startsWith('/img/') ||
    r.destination.startsWith('/legal/') ||
    r.source === '/16school/fav.webp'
)
const aliases = new Set(rewrites.map(r => r.source.slice(1)))
const pages = ['index.html', ...sections.map(section => section + '/index.html'), 'manga-flow.html']
// Catch missing styles and scripts before a link is shared, even if a bare
// questionnaire can complete without loading its visual enhancements.
for (const page of pages) {
  const html = fs.readFileSync(from(page), 'utf8')
  if (!files.has(page)) throw Error('Missing page ' + page)
  const base = new URL(page, 'https://demo.invalid/')
  for (const tag of html.matchAll(/<(?:script|link|img|source)\b[^>]*>/gi)) {
    if (
      /^<link/i.test(tag[0]) &&
      !/\brel=["'](?:stylesheet|modulepreload|icon|apple-touch-icon|preload)["']/i.test(tag[0])
    )
      continue
    const url = tag[0].match(/\b(?:src|href)=["']([^"']+)["']/i)?.[1]
    if (!url || /[{}$]/.test(url)) continue
    const resolved = new URL(url, base)
    if (resolved.origin !== base.origin) continue
    const name = decodeURIComponent(resolved.pathname.slice(1))
    if (!files.has(name) && !aliases.has(name)) throw Error(page + ' needs ' + name)
  }
}

function previewOnly() {
  const read = window.fetch.bind(window)
  window.fetch = (req, options) => {
    const url = new URL(req.url || req, location.href)
    const method = options?.method || req.method || 'GET'
    if (
      url.origin === location.origin &&
      ['/api/lead', '/api/diagnosis', '/api/matsuru-friend'].includes(url.pathname)
    ) {
      const mock = {
        ok: true,
        success: true,
        demo: true,
        s: 'a'.repeat(32),
        liffId: 'mock-local',
        friend: true
      }
      return Promise.resolve(
        new Response(JSON.stringify(mock), { headers: { 'Content-Type': 'application/json' } })
      )
    }
    if (url.pathname.startsWith('/api/') || !['GET', 'HEAD'].includes(method))
      return Promise.resolve(new Response('{"ok":false}', { status: 405 }))
    return read(req, options)
  }
  document.addEventListener(
    'click',
    e => {
      const account = e.target.closest('.mobby-account,[data-line-ai-mobby-issue]')
      if (!account) return
      e.preventDefault()
      e.stopImmediatePropagation()
      const message = account
        .closest('.mobby-accounts,.line-ai-mobby-cta')
        ?.querySelector('[data-line-ai-mobby-status]')
      if (message) message.textContent = '試遊版ではLINEに連携しません。'
    },
    true
  )
  document.addEventListener('DOMContentLoaded', () => {
    const body = document.querySelector('#sheet #body')
    if (!body) return
    new MutationObserver(() => {
      const form = body.querySelector('#inquiry')
      if (!form || form.dataset.preview) return
      form.dataset.preview = '1'
      for (const field of form.querySelectorAll('input,textarea,button')) field.disabled = true
      form.querySelector('#contact-info').textContent = '試遊版ではお問い合わせを送信できません。'
    }).observe(body, { childList: true })
  })
}

const folder = fs.mkdtempSync(path.join(tmpdir(), 'mobby-town-preview-'))
const dest = path.join(folder, 'docs')
let size = 0
function put(name, data) {
  const file = path.resolve(dest, name)
  if (!file.startsWith(dest + path.sep)) throw Error(name)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file + '.tmp', data, { flag: 'wx' })
  fs.renameSync(file + '.tmp', file)
  size += data.length
}
for (const name of files) {
  if (!fs.lstatSync(from(name)).isFile()) throw Error('Invalid source ' + name)
  let data = fs.readFileSync(from(name))
  if (name === 'index.html' || /^16\w+\/index\.html$/.test(name)) {
    let html = data.toString('utf8')
    if (name !== 'index.html') html = demoPage(html, true)
    const match = /<meta\s+charset=[^>]+>/i
    if (!match.test(html)) throw Error('Missing charset ' + name)
    html = html.replace(match, meta => meta + '<script>(' + previewOnly.toString() + ')()</script>')
    data = Buffer.from(html)
  }
  put(name, data)
}
put(
  'vercel.json',
  Buffer.from(
    JSON.stringify({
      rewrites,
      headers: [
        {
          source: '/(.*)',
          headers: [
            { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
            {
              key: 'Content-Security-Policy',
              value:
                "default-src 'self' 'unsafe-inline' data: blob:; connect-src 'self' data: blob:; form-action 'self'"
            }
          ]
        }
      ]
    })
  )
)
console.log(folder)
console.log(files.size + ' files, ' + size + ' bytes')
