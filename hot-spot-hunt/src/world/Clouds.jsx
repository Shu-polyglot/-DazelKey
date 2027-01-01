import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { SphereGeometry } from 'three'
import { Instances } from '../lib/Instances.jsx'
import { paintAndMerge, placeOnGlobe } from '../lib/props.js'
import { lonLatToVector } from '../lib/sphere.js'
import { reducedMotion } from '../state/useStore.js'

const AT = [[-35, 38, 1], [70, -18, 0.95], [170, 48, 1.1], [-110, -28, 1.1], [-125, 5, 0.9], [165, 5, 0.9], [10, 76, 1]]

// Small cotton clouds drifting slowly over the sea.
export function Clouds() {
  const ref = useRef()
  const geometry = useMemo(() => paintAndMerge([
    [0, 0, 0, 0.42], [0.42, -0.05, 0.05, 0.3], [-0.42, -0.06, 0, 0.32], [0.14, 0.16, -0.05, 0.3], [-0.76, -0.12, 0.03, 0.2], [0.74, -0.12, 0, 0.18],
  ].map(([x, y, z, r]) => [new SphereGeometry(r, 18, 12).scale(1, 0.78, 1).translate(x, y, z), '#ffffff'])), [])
  const matrices = useMemo(() => AT.map(([lon, lat, scale], i) => placeOnGlobe(lonLatToVector(lon, lat), 1.75 + (i % 3) * 0.2, { scale })), [])
  useFrame((_, dt) => { if (!reducedMotion) ref.current.rotation.y += Math.min(dt, 0.05) * 0.012 })
  return (
    <group ref={ref}>
      <Instances geometry={geometry} matrices={matrices} receiveShadow={false}>
        <meshStandardMaterial color="#ffffff" roughness={0.95} emissive="#dfeeff" emissiveIntensity={0.22} />
      </Instances>
    </group>
  )
}
