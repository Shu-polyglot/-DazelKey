// What kind of ground each place has. Shared by the bake script (colours) and
// the app (which props grow where). Pure functions, no three.js.

export const BIOMES = {
  meadow: '#9ccb4a',
  forest: '#5fb04f',
  jungle: '#2f9a58',
  savanna: '#dcc44f',
  desert: '#f4b968',
  tundra: '#a9cfae',
  snow: '#fbf6ec',
}

const RAD = Math.PI / 180

// [lon, lat, half-width in lon degrees, half-height in lat degrees]
const BLOBS = {
  desert: [
    [2, 23, 22, 8.5], [22, 24, 16, 8], [46, 23, 13, 9], [56, 30, 10, 5],
    [70, 27, 5, 4], [62, 42, 12, 4.5], [84, 39, 9, 4], [104, 42.5, 11, 4],
    [133, -25, 14, 7.5], [-112, 33, 7, 7], [-69.5, -23, 3.5, 8],
    [-69, -43, 4, 7], [18, -24, 6, 6],
  ],
  savanna: [
    [5, 12, 26, 4.5], [33, 8, 14, 6], [36, -4, 7, 9], [24, -17, 13, 7],
    [78, 20, 7, 8], [-45, -12, 8, 9], [-101, 37, 7, 9], [145, -21, 6, 8],
    [121, -22, 7, 9], [-4, 39.5, 5, 2.5], [38, 38, 7, 3], [-62, -32, 6, 6],
  ],
  jungle: [
    [-62, -4, 15, 10], [-53, -25, 5, 5], [21, 0, 11, 6], [-8, 6, 7, 3],
    [113, 1, 24, 8], [101, 17, 8, 9], [143, -6, 9, 5], [-85, 13, 9, 6],
    [48, -18, 4, 8], [76, 11, 3, 5],
  ],
}

function hash(x, y, z) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

function valueNoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
  const s = (t) => t * t * (3 - 2 * t)
  const u = s(x - xi), v = s(y - yi), w = s(z - zi)
  const mix = (a, b, t) => a + (b - a) * t
  const row = (dy, dz) => mix(hash(xi, yi + dy, zi + dz), hash(xi + 1, yi + dy, zi + dz), u)
  return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w)
}

// Noise over the sphere itself, so there is no seam and no stretching at the poles.
export function sphereNoise(lon, lat, frequency) {
  const c = Math.cos(lat * RAD)
  const x = c * Math.sin(lon * RAD), y = Math.sin(lat * RAD), z = c * Math.cos(lon * RAD)
  const f = frequency
  return valueNoise(x * f + 9, y * f + 9, z * f + 9) * 0.65 + valueNoise(x * f * 2.1 + 31, y * f * 2.1 + 31, z * f * 2.1 + 31) * 0.35
}

function inBlobs(blobs, lon, lat, wobble) {
  return blobs.some(([x, y, rx, ry]) => {
    const dx = (((lon - x + 540) % 360) - 180) / rx
    const dy = (lat - y) / ry
    return Math.hypot(dx, dy) < 1 + wobble
  })
}

const inGreenland = (lon, lat) => lon > -60 && lon < -18 && lat > 61 && !(lon > -25 && lat < 68)

export function biomeAt(lon, lat) {
  const wobble = (sphereNoise(lon, lat, 9) - 0.5) * 0.9
  const edge = lat + wobble * 7
  if (edge > 72 || lat < -60 || inGreenland(lon, lat)) return 'snow'
  if (edge > 64) return 'tundra'
  for (const kind of ['desert', 'jungle', 'savanna']) {
    if (inBlobs(BLOBS[kind], lon, lat, wobble)) return kind
  }
  if (edge > 50) return 'forest'
  return sphereNoise(lon + 40, lat, 7) > 0.53 ? 'forest' : 'meadow'
}
