// Turns Natural Earth coastlines (public domain, via world-atlas) into two textures:
//   relief.png   R = signed distance to shore, G/B = direction away from the shore (east/north)
//   paint.webp   ground colours
// Run with: npm run bake:earth
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createCanvas } from '@napi-rs/canvas'
import { geoArea, geoEquirectangular, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import { BIOMES, biomeAt } from '../src/world/biomes.js'
import { COAST_RANGE } from '../src/world/relief.js'

const W = 2048, H = 1024, SCALE = 2
const INFLATE = 0.28 // degrees of extra land, so thin countries keep a readable shape
const MIN_ISLAND = 0.00006 // steradians; smaller specks are left out
const DEG = 360 / W
const out = new URL('../public/earth/', import.meta.url)

const atlas = JSON.parse(readFileSync(createRequire(import.meta.url).resolve('world-atlas/land-50m.json')))
const land = feature(atlas, atlas.objects.land)
const polygons = land.features.flatMap(({ geometry: g }) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates))
  .filter((coordinates) => geoArea({ type: 'Polygon', coordinates }) > MIN_ISLAND)

// 1. Rasterise at double size, then read coverage.
const big = createCanvas(W * SCALE, H * SCALE)
const ctx = big.getContext('2d')
const projection = geoEquirectangular().translate([W * SCALE / 2, H * SCALE / 2]).scale(W * SCALE / (2 * Math.PI))
ctx.fillStyle = '#fff'
ctx.beginPath()
geoPath(projection, ctx)({ type: 'MultiPolygon', coordinates: polygons })
ctx.fill()
const bw = W * SCALE, bh = H * SCALE
const px = ctx.getImageData(0, 0, bw, bh).data
const solid = new Uint8Array(bw * bh)
for (let i = 0; i < solid.length; i++) solid[i] = px[i * 4 + 3] > 127 ? 1 : 0

// 2. Exact distance transform, with east-west distances shortened by latitude.
function transform(f, n, step, d, v, z) {
  let k = 0
  v[0] = 0; z[0] = -Infinity; z[1] = Infinity
  const w = step * step
  for (let q = 1; q < n; q++) {
    let s
    do {
      const p = v[k]
      s = (f[q] + w * q * q - f[p] - w * p * p) / (2 * w * (q - p))
    } while (s <= z[k] && --k >= 0)
    k++
    v[k] = q; z[k] = s; z[k + 1] = Infinity
  }
  k = 0
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++
    d[q] = w * (q - v[k]) ** 2 + f[v[k]]
  }
}
function distanceTo(value) {
  const FAR = 1e6, step = DEG / SCALE
  const g = new Float32Array(bw * bh)
  {
    const f = new Float64Array(bh), d = new Float64Array(bh), v = new Int32Array(bh), z = new Float64Array(bh + 1)
    for (let x = 0; x < bw; x++) {
      for (let y = 0; y < bh; y++) f[y] = solid[y * bw + x] === value ? 0 : FAR
      transform(f, bh, step, d, v, z)
      for (let y = 0; y < bh; y++) g[y * bw + x] = d[y]
    }
  }
  const pad = bw / 4, n = bw + pad * 2
  const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1)
  for (let y = 0; y < bh; y++) {
    const lat = (90 - (y + 0.5) * step) * Math.PI / 180
    for (let x = 0; x < n; x++) f[x] = g[y * bw + ((x - pad + bw) % bw)]
    transform(f, n, step * Math.max(0.02, Math.cos(lat)), d, v, z)
    for (let x = 0; x < bw; x++) g[y * bw + x] = Math.sqrt(d[x + pad])
  }
  return g
}
const toSea = distanceTo(0), toLand = distanceTo(1)

// 3. Shrink to output size and soften, which rounds the coastline like moulded clay.
let coast = new Float32Array(W * H)
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let sum = 0
  for (let j = 0; j < SCALE; j++) for (let i = 0; i < SCALE; i++) {
    const k = (y * SCALE + j) * bw + x * SCALE + i
    sum += Math.max(-8, Math.min(8, toSea[k] - toLand[k]))
  }
  coast[y * W + x] = sum / SCALE ** 2 + INFLATE
}
function blur(src, sigmaDeg) {
  const pass = (from, horizontal) => {
    const to = new Float32Array(W * H)
    for (let y = 0; y < H; y++) {
      const c = horizontal ? Math.max(0.08, Math.cos((90 - (y + 0.5) * DEG) * Math.PI / 180)) : 1
      const sigma = sigmaDeg / DEG / c, r = Math.ceil(sigma * 2.5)
      const kernel = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma)))
      const total = kernel.reduce((a, b) => a + b)
      for (let x = 0; x < W; x++) {
        let s = 0
        for (let i = -r; i <= r; i++) {
          const k = horizontal ? y * W + ((x + i + W * 4) % W) : Math.min(H - 1, Math.max(0, y + i)) * W + x
          s += from[k] * kernel[i + r]
        }
        to[y * W + x] = s / total
      }
    }
    return to
  }
  return pass(pass(src, true), false)
}
coast = blur(coast, 0.24)
const smooth = blur(coast, 0.2)

// 4. Write both textures.
const relief = createCanvas(W, H), paint = createCanvas(W, H)
const rc = relief.getContext('2d'), pc = paint.getContext('2d')
const ri = rc.createImageData(W, H), pi = pc.createImageData(W, H)
const rgb = Object.fromEntries(Object.entries(BIOMES).map(([k, v]) => [k, [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16))]))
const byte = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255)
for (let y = 0; y < H; y++) {
  const lat = 90 - (y + 0.5) * DEG
  const c = Math.max(0.05, Math.cos(lat * Math.PI / 180))
  for (let x = 0; x < W; x++) {
    const k = y * W + x, o = k * 4, lon = (x + 0.5) * DEG - 180
    const gx = (smooth[y * W + ((x + 1) % W)] - smooth[y * W + ((x + W - 1) % W)]) / (2 * DEG * c)
    const gy = (smooth[Math.max(0, y - 1) * W + x] - smooth[Math.min(H - 1, y + 1) * W + x]) / (2 * DEG)
    const near = Math.abs(coast[k]) < COAST_RANGE ? 1 : 0
    const len = Math.max(1, Math.hypot(gx, gy))
    ri.data[o] = byte(coast[k] / (2 * COAST_RANGE) + 0.5)
    ri.data[o + 1] = byte((gx / len) * near * 0.5 + 0.5)
    ri.data[o + 2] = byte((gy / len) * near * 0.5 + 0.5)
    ri.data[o + 3] = 255
    const col = rgb[biomeAt(lon, lat)]
    for (let i = 0; i < 3; i++) pi.data[o + i] = col[i]
    pi.data[o + 3] = 255
  }
}
rc.putImageData(ri, 0, 0)
pc.putImageData(pi, 0, 0)
const soft = createCanvas(W, H), sc = soft.getContext('2d')
sc.drawImage(paint, 0, 0)
sc.filter = 'blur(2px)'
sc.drawImage(paint, 0, 0)
writeFileSync(new URL('relief.png', out), relief.toBuffer('image/png'))
writeFileSync(new URL('paint.webp', out), soft.toBuffer('image/webp', 92))
console.log(`baked ${polygons.length} land masses`)
