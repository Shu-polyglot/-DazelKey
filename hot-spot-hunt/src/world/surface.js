import { createContext, useContext } from 'react'
import { Vector3 } from 'three'
import { vectorToLonLat } from '../lib/sphere.js'
import { COAST_RANGE, GLOBE_RADIUS, heightFromCoast } from './relief.js'

// Reads the relief picture on the CPU, so objects can be set exactly on the ground.
export function createSurface(image) {
  const canvas = document.createElement('canvas')
  const w = (canvas.width = image.width), h = (canvas.height = image.height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(image, 0, 0)
  const rgba = ctx.getImageData(0, 0, w, h).data
  const red = new Uint8Array(w * h)
  for (let i = 0; i < red.length; i++) red[i] = rgba[i * 4]

  const coastAt = (dir) => {
    const [lon, lat] = vectorToLonLat(dir)
    const x = ((lon + 180) / 360) * w - 0.5, y = ((90 - lat) / 180) * h - 0.5
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0
    const at = (i, j) => red[Math.min(h - 1, Math.max(0, j)) * w + ((i + w) % w)]
    const value = (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy
    return (value / 255 - 0.5) * 2 * COAST_RANGE
  }
  const heightAt = (dir) => heightFromCoast(coastAt(dir))

  // Highest ground under a round foot, so a piece on the shore never sinks into the land.
  const probe = new Vector3(), side = new Vector3(), ahead = new Vector3()
  const footingAt = (dir, footRadius) => {
    let top = heightAt(dir)
    side.set(0, 1, 0).cross(dir)
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0)
    side.normalize()
    ahead.crossVectors(dir, side)
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, r = footRadius / GLOBE_RADIUS
      probe.copy(dir).addScaledVector(side, Math.cos(a) * r).addScaledVector(ahead, Math.sin(a) * r).normalize()
      top = Math.max(top, heightAt(probe))
    }
    return top
  }
  return { coastAt, heightAt, footingAt }
}

export const SurfaceContext = createContext(null)
export const useSurface = () => useContext(SurfaceContext)
