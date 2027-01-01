import { useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useStore } from '../state/useStore.js'
import { goal, motion, stopMotion, turnBy, view, zoomBy } from './view.js'

const AUTO_SPIN = 0.07 // radians per second
const RESUME_AFTER = 2500 // ms without touching

// Drag to turn the globe (with a little glide), wheel or pinch to zoom, arrow keys and +/-.
export function GlobeControls() {
  const { gl, camera, size } = useThree()

  useEffect(() => {
    const el = gl.domElement
    const pointers = new Map()
    let pinch = 0, last = 0

    const spread = () => {
      const [a, b] = [...pointers.values()]
      return Math.hypot(a.x - b.x, a.y - b.y)
    }
    const down = (e) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      stopMotion()
      motion.dragging = true
      last = performance.now()
      if (pointers.size === 2) pinch = spread()
    }
    const move = (e) => {
      const p = pointers.get(e.pointerId)
      if (!p) return
      const dx = e.clientX - p.x, dy = e.clientY - p.y
      p.x = e.clientX; p.y = e.clientY
      if (pointers.size === 2) {
        const now = spread()
        zoomBy((now - pinch) / 260)
        pinch = now
        return
      }
      if (pointers.size > 2) return
      const speed = (3.1 - 1.7 * view.zoom) / Math.min(size.width, size.height)
      const now = performance.now()
      turnBy(dx * speed, dy * speed)
      motion.spinVelocity = 0.6 * motion.spinVelocity + 0.4 * ((dx * speed) / Math.max(0.008, (now - last) / 1000))
      last = now
    }
    const up = (e) => {
      if (!pointers.delete(e.pointerId)) return
      if (pointers.size) { motion.spinVelocity = 0; return }
      motion.dragging = false
      motion.touchedAt = performance.now()
      if (performance.now() - last > 80) motion.spinVelocity = 0
      motion.spinVelocity = Math.min(5, Math.max(-5, motion.spinVelocity))
    }
    const wheel = (e) => { e.preventDefault(); zoomBy(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0012)) }
    const key = (e) => {
      const step = 0.22
      const act = {
        ArrowLeft: () => turnBy(step, 0), ArrowRight: () => turnBy(-step, 0),
        ArrowUp: () => turnBy(0, step), ArrowDown: () => turnBy(0, -step),
        '+': () => zoomBy(0.15), '=': () => zoomBy(0.15), '-': () => zoomBy(-0.15),
      }[e.key]
      if (!act || e.ctrlKey || e.metaKey || e.altKey) return
      e.preventDefault()
      stopMotion()
      act()
    }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    el.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', key)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      el.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', key)
    }
  }, [gl, size])

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    if (!motion.dragging) {
      goal.yaw += motion.spinVelocity * dt
      motion.spinVelocity *= Math.exp(-2.6 * dt)
      const idle = performance.now() - motion.touchedAt > RESUME_AFTER
      if (useStore.getState().autoSpin && idle) goal.yaw += AUTO_SPIN * dt
    }
    const ease = 1 - Math.exp(-(motion.dragging ? 22 : 7) * dt)
    for (const k of ['yaw', 'pitch', 'zoom']) view[k] += (goal[k] - view[k]) * ease

    // Slightly raised camera. On tall screens it steps back so the whole globe stays in the picture.
    const aspect = size.width / size.height
    const back = Math.max(1, 0.92 / aspect)
    const z = view.zoom
    camera.position.set(0, (9.5 + 3 * z) * (1 + (back - 1) * 0.6), (39.5 - 18 * z) * back)
    camera.lookAt(0, -0.6 + 5.1 * z, 0)
  })
  return null
}
