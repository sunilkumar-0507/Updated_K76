// node scripts/pack-hero.mjs <folder of rendered frames> : encodes the hero loop, its poster and the share image.
// Needs ffmpeg with SVT-AV1 and x264 (set FFMPEG to its path if it is not installed globally).
import sharp from 'sharp'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, statSync } from 'node:fs'
import { LOGO_PATH, LOGO_VIEWBOX } from '../src/logo-path.js'
const src = process.argv[2], out = 'public/hero', first = `${src}/0000.png`
mkdirSync(out, { recursive: true })
const ff = (...a) => execFileSync(process.env.FFMPEG || 'ffmpeg', ['-y', '-v', 'error', '-framerate', '30', '-i', `${src}/%04d.png`, '-an', '-vf', 'scale=out_color_matrix=bt709:out_range=tv',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', ...a], { stdio: ['ignore', 'inherit', 'ignore'] })
ff('-c:v', 'libsvtav1', '-preset', '4', '-crf', '30', '-g', '240', '-pix_fmt', 'yuv420p10le', `${out}/k76-av1.mp4`)
ff('-c:v', 'libx264', '-preset', 'veryslow', '-crf', '21', '-tune', 'animation', '-profile:v', 'high', '-pix_fmt', 'yuv420p', `${out}/k76.mp4`)
await sharp(first).webp({ quality: 86, effort: 6 }).toFile(`${out}/k76.webp`)

const [, , vw, vh] = LOGO_VIEWBOX.split(' ')
const text = ['Build smarter.', 'Market better.', 'Grow faster.'].map((t, i) => `<text x="64" y="${450 + i * 56}">${t}</text>`).join('')
const copy = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><svg x="64" y="60" width="190" height="${190 * vh / vw}" viewBox="${LOGO_VIEWBOX}"><path fill="#fff" fill-rule="evenodd" d="${LOGO_PATH}"/></svg><g fill="#fff" font-family="Archivo" font-size="52" font-weight="800" style="font-stretch:125%" letter-spacing="-1.6">${text}</g></svg>`
await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#000' } }).composite([
  { input: await sharp(first).resize(756, 630).toBuffer(), left: 444, top: 0 }, { input: Buffer.from(copy) }]).jpeg({ quality: 88 }).toFile('public/og.jpg')
for (const f of readdirSync(out)) console.log(f, Math.round(statSync(`${out}/${f}`).size / 1024) + ' KB')
