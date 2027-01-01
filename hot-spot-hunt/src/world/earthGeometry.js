import { BufferAttribute, BufferGeometry, Vector3 } from 'three'
import { GLOBE_RADIUS } from './relief.js'

// A cube blown up to a sphere: even triangles everywhere and no pinching at the
// poles. Land is pushed out by its real height, so coasts catch light and shadow.
export function createEarthGeometry(surface, segments) {
  const faces = [
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]],
    [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
    [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  ].map((f) => f.map((v) => new Vector3(...v)))
  const n = segments + 1, count = 6 * n * n
  const position = new Float32Array(count * 3), normal = new Float32Array(count * 3)
  const index = new Uint32Array(6 * segments * segments * 6)
  const dir = new Vector3()
  let v = 0, k = 0
  for (const [out, right, up] of faces) {
    const base = v
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const a = Math.tan(((i / segments) * 2 - 1) * Math.PI / 4), b = Math.tan(((j / segments) * 2 - 1) * Math.PI / 4)
      dir.copy(out).addScaledVector(right, a).addScaledVector(up, b).normalize()
      dir.toArray(normal, v * 3)
      dir.multiplyScalar(GLOBE_RADIUS + surface.heightAt(dir)).toArray(position, v * 3)
      v++
    }
    for (let j = 0; j < segments; j++) for (let i = 0; i < segments; i++) {
      const a = base + j * n + i, b = a + 1, c = a + n, d = c + 1
      index.set([a, b, d, a, d, c], k)
      k += 6
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setAttribute('normal', new BufferAttribute(normal, 3))
  geometry.setIndex(new BufferAttribute(index, 1))
  return geometry
}
