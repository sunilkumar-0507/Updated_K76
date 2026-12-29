// Builds the icon set from the supplied logo (apple-touch-icon.png).
import sharp from 'sharp'
import { writeFileSync } from 'node:fs'
import { LOGO_PATH } from '../src/logo-path.js'
writeFileSync('public/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -565 1600 1600"><path d="M-104-565h1600v1600h-1600z"/><path fill="#fff" fill-rule="evenodd" d="${LOGO_PATH}"/></svg>`)
const src = sharp('apple-touch-icon.png')
await Promise.all([
  src.clone().toFile('public/apple-touch-icon.png'),
  ...[16, 32].map((s) => src.clone().resize(s).toFile(`public/favicon-${s}x${s}.png`)),
  ...[192, 512].map((s) => src.clone().resize(s, s, { kernel: 'lanczos3' }).toFile(`public/icon-${s}.png`)),
])
// ICO container around the 32px PNG
const p = await src.clone().resize(32).png().toBuffer()
const h = Buffer.alloc(22); h.writeUInt16LE(1, 2); h.writeUInt16LE(1, 4); h[6] = 32; h[7] = 32; h.writeUInt16LE(1, 10); h.writeUInt16LE(32, 12); h.writeUInt32LE(p.length, 14); h.writeUInt32LE(22, 18)
writeFileSync('public/favicon.ico', Buffer.concat([h, p]))
