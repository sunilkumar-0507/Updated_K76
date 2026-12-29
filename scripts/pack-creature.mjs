// node scripts/pack-creature.mjs <folder with Blender layers> : compresses the layers into public/creature
import sharp from 'sharp'
import { mkdirSync, statSync, readdirSync } from 'node:fs'
const src = process.argv[2], out = 'public/creature'
mkdirSync(out, { recursive: true })
const eye = (n) => sharp(`${src}/${n}.png`).removeAlpha().resize(256, 256, { fit: 'fill' }).png().toBuffer()
await Promise.all([
  ...['rim', 'face'].flatMap((n) => [['', 1700, 88], ['-sm', 1000, 84]].map(([s, w, quality]) => sharp(`${src}/${n}.png`).removeAlpha().resize(w).webp({ quality, effort: 6, smartSubsample: true }).toFile(`${out}/${n}${s}.webp`))),
  sharp(`${src}/depth.png`).removeAlpha().resize(512).blur(5).webp({ quality: 85 }).toFile(`${out}/depth.webp`),
  (async () => sharp({ create: { width: 512, height: 512, channels: 3, background: '#000' } }).composite([
    { input: await eye('rim-half'), left: 0, top: 0 }, { input: await eye('rim-shut'), left: 256, top: 0 },
    { input: await eye('face-half'), left: 0, top: 256 }, { input: await eye('face-shut'), left: 256, top: 256 }]).webp({ quality: 90 }).toFile(`${out}/lids.webp`))(),
])
for (const f of readdirSync(out)) console.log(f, Math.round(statSync(`${out}/${f}`).size / 1024) + ' KB')
