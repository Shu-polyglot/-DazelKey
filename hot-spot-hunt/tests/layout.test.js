import assert from 'node:assert/strict'
import { test } from 'node:test'
import { layout } from '../src/board/layout.js'
import { angleBetween, lonLatToVector, standUp, vectorToLonLat } from '../src/lib/sphere.js'
import { Vector3 } from 'three'

const all = [...layout.hotSpots, ...layout.spaces]

test('longitude and latitude survive the trip to 3D and back', () => {
  for (const [lon, lat] of [[0, 0], [139, 36], [-157, 21], [-70, -33]]) {
    const back = vectorToLonLat(lonLatToVector(lon, lat, 10))
    assert.ok(Math.abs(back[0] - lon) < 1e-6 && Math.abs(back[1] - lat) < 1e-6)
  }
})

test('pieces stand straight up from the ground', () => {
  for (const { dir } of all) {
    const up = new Vector3(0, 1, 0).applyQuaternion(standUp(dir))
    assert.ok(up.distanceTo(dir) < 1e-6)
  }
})

test('no two spaces overlap', () => {
  const near = []
  all.forEach((a, i) => all.slice(i + 1).forEach((b) => {
    const min = a.type === 'hotSpot' || b.type === 'hotSpot' ? 5.2 : 4.3
    const d = angleBetween(a.dir, b.dir)
    if (d < min) near.push(`${a.id} / ${b.id}: ${d.toFixed(1)}`)
  }))
  assert.deepEqual(near, [])
})

test('every place can be reached from every other', () => {
  const next = new Map()
  for (const stops of layout.roads.values()) for (let i = 1; i < stops.length; i++) {
    for (const [a, b] of [[stops[i], stops[i - 1]], [stops[i - 1], stops[i]]]) next.set(a.id, [...(next.get(a.id) ?? []), b.id])
  }
  const seen = new Set(['paris']), queue = ['paris']
  while (queue.length) for (const n of next.get(queue.pop())) if (!seen.has(n)) { seen.add(n); queue.push(n) }
  assert.equal(seen.size, all.length)
})
