import { BufferAttribute, Color, Matrix4, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { GLOBE_RADIUS } from '../world/relief.js'
import { standUp } from './sphere.js'

// Joins coloured shapes into one geometry, so a whole forest is a single draw call.
// parts: [geometry, colour]
export function paintAndMerge(parts) {
  return mergeGeometries(parts.map(([source, color]) => {
    const g = source.index ? source.toNonIndexed() : source.clone()
    g.deleteAttribute('uv')
    const c = new Color(color), n = g.attributes.position.count
    const colors = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3)
    g.setAttribute('color', new BufferAttribute(colors, 3))
    source.dispose()
    return g
  }))
}

// Matrix for an object standing on the globe.
export function placeOnGlobe(dir, height, { scale = 1, spin = 0, facing } = {}) {
  const q = standUp(dir, facing)
  if (spin) q.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), spin))
  return new Matrix4().compose(dir.clone().multiplyScalar(GLOBE_RADIUS + height), q, new Vector3().setScalar(scale))
}
