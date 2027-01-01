import { Matrix4, Quaternion, Vector3 } from 'three'

const RAD = Math.PI / 180

// Longitude 0 faces +z, east is +x, north is +y.
export function lonLatToVector(lon, lat, radius = 1, target = new Vector3()) {
  const c = Math.cos(lat * RAD)
  return target.set(c * Math.sin(lon * RAD), Math.sin(lat * RAD), c * Math.cos(lon * RAD)).multiplyScalar(radius)
}

export function vectorToLonLat(v) {
  const n = v.length() || 1
  return [Math.atan2(v.x, v.z) / RAD, Math.asin(Math.min(1, Math.max(-1, v.y / n))) / RAD]
}

export const angleBetween = (a, b) => a.angleTo(b) / RAD

// Point on the great circle from a to b (unit vectors).
export function slerp(a, b, t, target = new Vector3()) {
  const angle = a.angleTo(b)
  if (angle < 1e-6) return target.copy(a)
  const s = Math.sin(angle)
  return target.set(0, 0, 0)
    .addScaledVector(a, Math.sin((1 - t) * angle) / s)
    .addScaledVector(b, Math.sin(t * angle) / s)
}

// Rotation that stands an object on the ground: its y axis points away from the
// centre of the globe and its z axis points towards `facing` (south by default).
export function standUp(up, facing = new Vector3(0, -1, 0), target = new Quaternion()) {
  const z = facing.clone().addScaledVector(up, -facing.dot(up))
  if (z.lengthSq() < 1e-6) z.set(0, 0, 1).addScaledVector(up, -up.z)
  z.normalize()
  const x = new Vector3().crossVectors(up, z)
  return target.setFromRotationMatrix(new Matrix4().makeBasis(x, up, z))
}
