// Generates the PWA PNG icons from inline SVG using sharp.
// Run with: npm run icons
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = join(root, 'public')
const iconsDir = join(publicDir, 'icons')
mkdirSync(iconsDir, { recursive: true })

const star = (cx, cy, scale) => {
  // 5-point star path centered roughly at 256,256 in a 512 box, then transformed.
  const d =
    'M256 96l46.4 94 103.6 15.1-75 73.1 17.7 103.2L256 487 163.3 474.4 181 371.2l-75-73.1L209.6 190z'
  return `<path transform="translate(${cx},${cy}) scale(${scale}) translate(-256,-256)" fill="#ffffff" d="${d}"/>`
}

// `pad` controls the rounded-rect inset — maskable icons need a larger safe zone.
function svg({ size, radius, starScale }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fb923c"/>
      <stop offset="1" stop-color="#f59e0b"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="${radius}" fill="url(#g)"/>
  ${star(256, 250, starScale)}
</svg>`
}

const targets = [
  { file: join(iconsDir, 'icon-192.png'), size: 192, opts: { radius: 42, starScale: 0.92 } },
  { file: join(iconsDir, 'icon-512.png'), size: 512, opts: { radius: 112, starScale: 0.92 } },
  // Maskable: fill the whole square (no rounding) and shrink the star into the safe zone.
  {
    file: join(iconsDir, 'icon-512-maskable.png'),
    size: 512,
    opts: { radius: 0, starScale: 0.66 },
  },
  { file: join(publicDir, 'apple-touch-icon.png'), size: 180, opts: { radius: 40, starScale: 0.92 } },
]

for (const t of targets) {
  const markup = svg({ size: 512, radius: t.opts.radius, starScale: t.opts.starScale })
  await sharp(Buffer.from(markup)).resize(t.size, t.size).png().toFile(t.file)
  console.log('wrote', t.file)
}
