import { useMemo } from 'react'
import { CircleGeometry, LatheGeometry, Vector2 } from 'three'
import { Instances } from '../lib/Instances.jsx'
import { placeOnGlobe } from '../lib/props.js'
import { useSurface } from '../world/surface.js'
import { SPACE_KINDS } from './data.js'
import { createSpaceTexture } from './icons.js'
import { layout } from './layout.js'

export const SPACE_TOP = 0.11 // top of a space above the ground
const RADIUS = 0.31

// A rounded button, long enough below to reach the sea when it sits on a shore.
const button = () => new LatheGeometry(
  [[RADIUS, -0.34], [RADIUS, 0.05], [RADIUS - 0.012, 0.08], [RADIUS - 0.035, 0.102], [RADIUS - 0.06, SPACE_TOP], [0, SPACE_TOP]].map(([x, y]) => new Vector2(x, y)), 36)

export function Spaces() {
  const surface = useSurface()
  const body = useMemo(button, [])
  const top = useMemo(() => new CircleGeometry(RADIUS - 0.045, 36).rotateX(-Math.PI / 2).translate(0, SPACE_TOP + 0.006, 0), [])
  const groups = useMemo(() => Object.keys(SPACE_KINDS).map((kind) => ({
    kind,
    texture: createSpaceTexture(kind),
    matrices: layout.spaces.filter((s) => s.kind === kind).map((s) => placeOnGlobe(s.dir, surface.footingAt(s.dir, RADIUS))),
  })), [surface])
  return groups.map(({ kind, texture, matrices }) => (
    <group key={kind}>
      <Instances geometry={body} matrices={matrices}><meshStandardMaterial color={SPACE_KINDS[kind].color} roughness={0.35} /></Instances>
      <Instances geometry={top} matrices={matrices} castShadow={false}><meshStandardMaterial map={texture} roughness={0.4} /></Instances>
    </group>
  ))
}
