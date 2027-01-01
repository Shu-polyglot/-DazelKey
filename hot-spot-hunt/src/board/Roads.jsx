import { useMemo } from 'react'
import { CapsuleGeometry } from 'three'
import { Instances } from '../lib/Instances.jsx'
import { placeOnGlobe } from '../lib/props.js'
import { useSurface } from '../world/surface.js'
import { layout } from './layout.js'

// Dashed roads: a row of little beads lying along each great circle.
export function Roads() {
  const surface = useSurface()
  const geometry = useMemo(() => new CapsuleGeometry(0.045, 0.085, 4, 10).rotateX(Math.PI / 2).scale(1, 0.7, 1), [])
  const matrices = useMemo(
    () => layout.dashes.map(({ dir, along }) => placeOnGlobe(dir, surface.footingAt(dir, 0.08) + 0.02, { facing: along })),
    [surface],
  )
  return <Instances geometry={geometry} matrices={matrices}><meshStandardMaterial color="#fffdf3" roughness={0.45} /></Instances>
}
