// Turns the client build into real HTML files, one per route, with full SEO tags.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { ROUTES, render, seoFor } from '../.ssr/entry-server.js'

const tpl = readFileSync('dist/index.html', 'utf8')
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const head = (s) => [
  `<title>${esc(s.title)}</title>`,
  `<meta name="description" content="${esc(s.desc)}" />`,
  `<meta name="robots" content="${s.noindex ? 'noindex' : 'index, follow, max-image-preview:large'}" />`,
  s.canonical && `<link rel="canonical" href="${s.canonical}" />`,
  `<meta property="og:site_name" content="K76 Business Solutions" />`,
  `<meta property="og:locale" content="en_IN" />`,
  `<meta property="og:type" content="${s.type || 'website'}" />`,
  `<meta property="og:title" content="${esc(s.title)}" />`,
  `<meta property="og:description" content="${esc(s.desc)}" />`,
  s.canonical && `<meta property="og:url" content="${s.canonical}" />`,
  `<meta property="og:image" content="https://k76.in/og.jpg" />`,
  `<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />`,
  `<meta property="og:image:alt" content="K76 Business Solutions" />`,
  s.date && `<meta property="article:published_time" content="${s.date}" />`,
  `<meta name="twitter:card" content="summary_large_image" />`,
  s.ld.length && `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': s.ld }).replace(/</g, '\\u003c')}</script>`,
].filter(Boolean).join('\n    ')

const page = (route, file) => {
  const html = tpl.replace(/<!--seo-->[\s\S]*<!--\/seo-->/, () => head(seoFor(route))).replace('<!--app-->', () => render(route))
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
}
for (const r of ROUTES) page(r, r === '/' ? 'dist/index.html' : `dist/_pages${r}.html`)
page('/404', 'dist/_pages/404.html')

const today = new Date().toISOString().slice(0, 10)
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${ROUTES.map((r) => `  <url><loc>https://k76.in${r}</loc><lastmod>${seoFor(r).date || today}</lastmod></url>`).join('\n')}\n</urlset>\n`)
rmSync('.ssr', { recursive: true })
console.log(`prerendered ${ROUTES.length} pages + 404`)
