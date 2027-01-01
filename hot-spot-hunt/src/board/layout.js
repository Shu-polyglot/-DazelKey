// Turns the board data into positions on the globe.
import { Vector3 } from 'three'
import { angleBetween, lonLatToVector, slerp } from '../lib/sphere.js'
import { HOT_SPOTS, JUNCTIONS, ROADS, SPACE_ORDER, TRAVELLERS } from './data.js'

const SPACING = 7.6 // degrees between neighbouring spaces
const DASH = 1.15 // degrees between road dashes
const CLEAR = { hotSpot: 3.9, space: 2.35 } // road stops this far from a centre

export function buildLayout() {
  const nodes = new Map()
  for (const s of HOT_SPOTS) nodes.set(s.id, { ...s, type: 'hotSpot', dir: lonLatToVector(...s.at) })
  for (const j of JUNCTIONS) nodes.set(j.id, { ...j, type: 'space', kind: 'junction', dir: lonLatToVector(...j.at) })

  const spaces = JUNCTIONS.map((j) => nodes.get(j.id))
  const dashes = []
  const roads = new Map()
  let turn = 0
  for (const [from, to] of ROADS) {
    const a = nodes.get(from), b = nodes.get(to)
    const angle = angleBetween(a.dir, b.dir)
    const steps = Math.max(2, Math.round(angle / SPACING))
    const stops = [a]
    for (let i = 1; i < steps; i++) {
      const space = {
        id: `${from}-${to}-${i}`, type: 'space',
        kind: SPACE_ORDER[turn++ % SPACE_ORDER.length], dir: slerp(a.dir, b.dir, i / steps),
      }
      stops.push(space)
      spaces.push(space)
    }
    stops.push(b)
    roads.set(`${from}-${to}`, stops)
    for (let i = 0; i < stops.length - 1; i++) addDashes(stops[i], stops[i + 1], dashes)
  }

  const travellers = TRAVELLERS.map((t) => {
    const [from, to, index] = t.on
    return { ...t, space: roads.get(`${from}-${to}`)[index] }
  })
  return { hotSpots: HOT_SPOTS.map((s) => nodes.get(s.id)), spaces, dashes, roads, travellers }
}

function addDashes(a, b, into) {
  const angle = angleBetween(a.dir, b.dir)
  const start = CLEAR[a.type], length = angle - start - CLEAR[b.type]
  const count = Math.max(1, Math.round(length / DASH))
  for (let i = 0; i < count; i++) {
    const t = (start + (length * (i + 0.5)) / count) / angle
    const dir = slerp(a.dir, b.dir, t)
    into.push({ dir, along: slerp(a.dir, b.dir, t + 0.01).sub(dir).normalize() })
  }
}

export const layout = buildLayout()

// Is this direction at least `degrees` away from roads, spaces and hot spots?
export function isClear(dir, { road, space, hotSpot }) {
  const limit = (deg) => Math.cos((deg * Math.PI) / 180)
  const r = limit(road), s = limit(space), h = limit(hotSpot)
  return !layout.dashes.some((d) => d.dir.dot(dir) > r)
    && !layout.spaces.some((d) => d.dir.dot(dir) > s)
    && !layout.hotSpots.some((d) => d.dir.dot(dir) > h)
}

export const SOUTH = new Vector3(0, -1, 0)
