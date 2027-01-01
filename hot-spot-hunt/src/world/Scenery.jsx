import { useMemo } from 'react'
import { CapsuleGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three'
import { isClear } from '../board/layout.js'
import { Instances } from '../lib/Instances.jsx'
import { paintAndMerge, placeOnGlobe } from '../lib/props.js'
import { createRng } from '../lib/rng.js'
import { lonLatToVector, vectorToLonLat } from '../lib/sphere.js'
import { biomeAt } from './biomes.js'
import { useSurface } from './surface.js'

const trunk = (h) => new CylinderGeometry(0.035, 0.05, h, 7).translate(0, h / 2, 0)
const SHAPES = {
  round: () => paintAndMerge([
    [trunk(0.16), '#a8693c'],
    [new SphereGeometry(0.17, 14, 10).scale(1, 0.95, 1).translate(0, 0.28, 0), '#57b548'],
    [new SphereGeometry(0.11, 12, 8).translate(0.08, 0.41, 0.03), '#7ccc55'],
  ]),
  jungle: () => paintAndMerge([
    [trunk(0.22), '#8d5a38'],
    [new SphereGeometry(0.2, 14, 8).scale(1, 0.6, 1).translate(0, 0.28, 0), '#1f8450'],
    [new SphereGeometry(0.14, 12, 8).scale(1, 0.65, 1).translate(-0.03, 0.4, 0), '#3bab62'],
  ]),
  pine: () => paintAndMerge([
    [trunk(0.12), '#8d5a38'],
    [new ConeGeometry(0.17, 0.26, 12).translate(0, 0.22, 0), '#2f8f5b'],
    [new ConeGeometry(0.125, 0.22, 12).translate(0, 0.37, 0), '#43a768'],
  ]),
  cactus: () => paintAndMerge([
    [new CapsuleGeometry(0.05, 0.2, 5, 9).translate(0, 0.14, 0), '#4fa868'],
    [new CapsuleGeometry(0.03, 0.07, 4, 8).translate(0.095, 0.19, 0), '#5fbb78'],
    [new CapsuleGeometry(0.03, 0.05, 4, 8).translate(-0.09, 0.15, 0), '#5fbb78'],
  ]),
  peak: () => paintAndMerge([
    [new ConeGeometry(0.34, 0.52, 9).translate(0, 0.24, 0), '#b98d68'],
    [new ConeGeometry(0.165, 0.25, 9).translate(0, 0.39, 0), '#fffaf0'],
  ]),
}
const GROWS = { meadow: ['round', 0.4], forest: ['round', 0.9], jungle: ['jungle', 1], tundra: ['pine', 0.55], desert: ['cactus', 0.22], savanna: ['round', 0.12] }
// Mountain chains as [lon, lat] lines.
const RANGES = [
  [[74, 34], [80, 31], [86, 29], [94, 29]], [[-77, 4], [-78, -4], [-68, -19], [-70, -32], [-72, -46]],
  [[-124, 56], [-116, 50], [-110, 44], [-106, 37]], [[7, 46], [13, 47]], [[59, 64], [59, 52]],
  [[-6, 32], [4, 35]], [[88, 49], [98, 52]], [[147, -37], [151, -27]],
]
const MAX_PLANTS = 330

function scatter(surface) {
  const rng = createRng(20)
  const placed = []
  const groups = Object.fromEntries(Object.keys(SHAPES).map((k) => [k, []]))
  const roomy = (dir, degrees) => { const c = Math.cos((degrees * Math.PI) / 180); return !placed.some((p) => p.dot(dir) > c) }
  const add = (kind, dir, scale) => {
    placed.push(dir)
    groups[kind].push(placeOnGlobe(dir, surface.heightAt(dir) - 0.015, { scale, spin: rng() * 6.28 }))
  }
  for (const line of RANGES) for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 3)
    for (let k = 0; k < n; k++) {
      const t = k / n
      const dir = lonLatToVector(a[0] + (b[0] - a[0]) * t + rng() - 0.5, a[1] + (b[1] - a[1]) * t + rng() - 0.5)
      if (surface.coastAt(dir) > 0.7 && isClear(dir, { road: 1.9, space: 3.6, hotSpot: 5.4 }) && roomy(dir, 2)) add('peak', dir, 0.8 + rng() * 0.55)
    }
  }
  for (let tries = 0, n = 0; tries < 9000 && n < MAX_PLANTS; tries++) {
    const y = rng() * 2 - 1, a = rng() * Math.PI * 2
    const dir = lonLatToVector((a * 180) / Math.PI, (Math.asin(y) * 180) / Math.PI)
    if (surface.coastAt(dir) < 0.9) continue
    const biome = biomeAt(...vectorToLonLat(dir))
    const [kind, chance] = GROWS[biome] ?? []
    if (!kind || rng() > chance) continue
    if (!isClear(dir, { road: 1.3, space: 2.7, hotSpot: 4.7 }) || !roomy(dir, 1.75)) continue
    add(biome === 'forest' && Math.abs(vectorToLonLat(dir)[1]) > 48 ? 'pine' : kind, dir, 0.85 + rng() * 0.5)
    n++
  }
  return groups
}

export function Scenery() {
  const surface = useSurface()
  const groups = useMemo(() => scatter(surface), [surface])
  const shapes = useMemo(() => Object.fromEntries(Object.entries(SHAPES).map(([k, make]) => [k, make()])), [])
  return Object.keys(SHAPES).map((k) => <Instances key={k} geometry={shapes[k]} matrices={groups[k]} />)
}
