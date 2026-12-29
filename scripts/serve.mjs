// Local preview of dist/ that follows the same rules as public/.htaccess.
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, normalize, join } from 'node:path'
const port = +process.argv[2] || 4176
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' }
const MOVED = { '/portfolio': '/services', '/brands': '/services', '/k76-learn': '/', '/k76-land': '/', '/k76-cafe': '/' }
createServer((q, s) => {
  const { pathname, search } = new URL(q.url, 'http://x')
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/'
  if (MOVED[p] || p !== pathname) return s.writeHead(301, { Location: MOVED[p] || p + search }).end()
  let f = join('dist', normalize(decodeURIComponent(p === '/' ? '/index.html' : p))), code = 200
  if (!existsSync(f) || !statSync(f).isFile()) f = join('dist/_pages', `${normalize(p)}.html`)
  if (!existsSync(f)) { f = 'dist/_pages/404.html'; code = 404 }
  s.writeHead(code, { 'Content-Type': T[extname(f)] || 'application/octet-stream' }).end(readFileSync(f))
}).listen(port, () => console.log(`http://localhost:${port}`))
