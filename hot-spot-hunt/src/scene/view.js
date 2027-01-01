// Where the globe is turned to and how close the camera is. Changes every frame,
// so it lives outside React. Components read `view`; controls move `goal`.
import gsap from 'gsap'
import { vectorToLonLat } from '../lib/sphere.js'
import { reducedMotion } from '../state/useStore.js'

const RAD = Math.PI / 180
export const PITCH_LIMIT = 62 * RAD
export const HOME = { yaw: -22 * RAD, pitch: -6 * RAD, zoom: 0 }

export const view = { ...HOME, yaw: HOME.yaw - (reducedMotion ? 0 : 2.4) }
export const goal = { ...HOME }
export const motion = { spinVelocity: 0, dragging: false, touchedAt: -Infinity }

const clampPitch = (p) => Math.min(PITCH_LIMIT, Math.max(-PITCH_LIMIT, p))

export function stopMotion() {
  gsap.killTweensOf(goal)
  motion.spinVelocity = 0
  motion.touchedAt = performance.now()
}

export function turnBy(yaw, pitch) {
  goal.yaw += yaw
  goal.pitch = clampPitch(goal.pitch + pitch)
}

export function zoomBy(amount) {
  goal.zoom = Math.min(1, Math.max(0, goal.zoom + amount))
  motion.touchedAt = performance.now()
}

function travel(yaw, pitch, zoom) {
  stopMotion()
  const turn = 2 * Math.PI
  const nearest = yaw + Math.round((goal.yaw - yaw) / turn) * turn
  gsap.to(goal, { yaw: nearest, pitch: clampPitch(pitch), zoom, duration: reducedMotion ? 0 : 1.3, ease: 'power3.inOut' })
}

// Bring a place to the upper middle of the picture, where standing pieces are seen from the side.
export function focusOn(dir) {
  const [lon, lat] = vectorToLonLat(dir)
  travel(-lon * RAD, (lat - 38) * RAD, 0.72)
}

export const goHome = () => travel(HOME.yaw, HOME.pitch, HOME.zoom)
