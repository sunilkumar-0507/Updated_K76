// node scripts/pack-hero.mjs <folder of rendered frames> : encodes the hero loop, its poster and the share image.
// Needs ffmpeg with SVT-AV1 and x264 (set FFMPEG to its path if it is not installed globally) and Chrome (set CHROME to its path).
import sharp from 'sharp'
import puppeteer from 'puppeteer-core'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { LOGO_PATH, LOGO_VIEWBOX } from '../src/logo-path.js'
const src = process.argv[2], out = 'public/hero', first = `${src}/0000.png`
mkdirSync(out, { recursive: true })
const ff = (...a) => execFileSync(process.env.FFMPEG || 'ffmpeg', ['-y', '-v', 'error', '-framerate', '30', '-i', `${src}/%04d.png`, '-an', '-vf', 'scale=out_color_matrix=bt709:out_range=tv',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', ...a], { stdio: ['ignore', 'inherit', 'ignore'] })
ff('-c:v', 'libsvtav1', '-preset', '4', '-crf', '30', '-g', '240', '-pix_fmt', 'yuv420p10le', `${out}/k76-av1.mp4`)
ff('-c:v', 'libx264', '-preset', 'veryslow', '-crf', '21', '-profile:v', 'high', '-pix_fmt', 'yuv420p', `${out}/k76.mp4`)
await sharp(first).webp({ quality: 86, effort: 6 }).toFile(`${out}/k76.webp`)

// The share image is set in the site's own font, so a browser draws it
const data = (f, type) => `data:${type};base64,${readFileSync(f).toString('base64')}`
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const page = await browser.newPage()
await page.setViewport({ width: 1200, height: 630 })
await page.setContent(`<style>@font-face{font-family:A;src:url(${data('public/fonts/archivo.woff2', 'font/woff2')});font-weight:100 900;font-stretch:62% 125%}
*{margin:0}body{background:#000;color:#fff;height:630px;position:relative;overflow:hidden}img{position:absolute;right:-6px;top:-10px;height:640px}svg{position:absolute;left:64px;top:60px;width:190px}
h1{position:absolute;left:64px;bottom:62px;font:800 50px/56px A;font-stretch:125%;letter-spacing:-.035em}</style>
<img src="${data(`${out}/k76.webp`, 'image/webp')}"><svg viewBox="${LOGO_VIEWBOX}"><path fill="#fff" fill-rule="evenodd" d="${LOGO_PATH}"/></svg><h1>Build smarter.<br>Market better.<br>Grow faster.</h1>`)
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: 'public/og.jpg', type: 'jpeg', quality: 90 })
await browser.close()
for (const f of readdirSync(out)) console.log(f, Math.round(statSync(`${out}/${f}`).size / 1024) + ' KB')
