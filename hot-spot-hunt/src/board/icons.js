import { CanvasTexture, SRGBColorSpace } from 'three'
import { SPACE_KINDS } from './data.js'

const star = (c, x, y, r, points = 5, inner = 0.48) => {
  c.beginPath()
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points - Math.PI / 2, k = i % 2 ? r * inner : r
    c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k)
  }
  c.closePath()
}
const DRAW = {
  stroll(c) { // two shoe prints
    for (const [x, y] of [[98, 142], [158, 110]]) {
      c.beginPath(); c.ellipse(x, y - 16, 19, 29, 0, 0, 7); c.fill()
      c.beginPath(); c.ellipse(x, y + 32, 14, 13, 0, 0, 7); c.fill()
    }
  },
  coins(c) {
    c.lineWidth = 15
    c.beginPath(); c.arc(128, 128, 54, 0, 7); c.stroke()
    star(c, 128, 130, 33); c.fill()
  },
  surprise(c) { // gift
    c.beginPath(); c.roundRect(76, 122, 104, 66, 10); c.fill()
    c.beginPath(); c.roundRect(66, 92, 124, 26, 8); c.fill()
    c.lineWidth = 13
    c.beginPath(); c.ellipse(105, 74, 22, 14, 0.5, 0, 7); c.stroke()
    c.beginPath(); c.ellipse(151, 74, 22, 14, -0.5, 0, 7); c.stroke()
  },
  tailwind(c) {
    c.lineWidth = 21
    for (const x of [72, 124]) { c.beginPath(); c.moveTo(x, 78); c.lineTo(x + 52, 128); c.lineTo(x, 178); c.stroke() }
  },
  toll(c) { c.beginPath(); c.roundRect(68, 112, 120, 32, 14); c.fill() },
  junction(c) { star(c, 128, 128, 74, 4, 0.34); c.fill() }, // compass
}

// Picture for the top of a space.
export function createSpaceTexture(kind) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const c = canvas.getContext('2d'), { color, ink } = SPACE_KINDS[kind]
  c.fillStyle = color
  c.fillRect(0, 0, 256, 256)
  c.strokeStyle = '#ffffff'
  c.lineWidth = 15
  c.beginPath(); c.arc(128, 128, 112, 0, 7); c.stroke()
  c.fillStyle = c.strokeStyle = ink
  c.lineCap = c.lineJoin = 'round'
  DRAW[kind](c)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}
